// Mandalas runs from index.html, which loads classic scripts after the controls.
// Geometry supplies presets and sampled paths. The renderer draws a fraction of those
// paths with WebGL 2 or Canvas 2D. Lessons runs the browser graphics workshop.
//
// This script owns the editable state, playback clock and DOM bindings. Follow a slider
// edit from applyChange through schedule to rebuild. During playback, tick changes only
// progress and draw reuses the uploaded paths. The stencil has its own canvas so export
// can include it independently of the preview background.
//
// (function () { ... })() - This immediately invoked function expression (IIFE) runs once when the
// browser evaluates the script. Parentheses turn the anonymous function into
// an expression. The final () calls that function with no arguments. Because
// this is a plain call in strict mode, this inside the wrapper is undefined.
//
// Each call creates an execution context. When this one returns, its frame
// leaves the call stack. The browser still holds the registered handlers.
// Each handler is a closure that can resolve names in its defining lexical
// environment. For example, tick and stop read and write the same playing
// binding even though the browser invokes them on separate occasions.
( function ()
{
    'use strict';

    // const fixes a binding for this invocation. The renderer and DOM nodes it refers
    // to remain mutable. The $ helper looks up an element by its exact HTML id.
    const G = MandalaGeometry;
    const R = MandalaRenderer;

    // An arrow with a single expression returns its value implicitly. The
    // method call keeps document as the receiver of getElementById.
    const $ = id => document.getElementById( id );
    const renderer = new R.Renderer( $( 'drawing' ) );
    const overlay = $( 'toolsCanvas' );

    // Use let for values that callbacks replace. Progress is a fraction of the path.
    // raf identifies a playback callback and pending identifies a separate rebuild.
    let starting = G.gallery[ 7 ];
    let state = G.design( starting );
    let initialDesign = structuredClone( state );
    const spareTools = [];
    let initializedPens = state.penCount;
    let alternateMode;
    // Recipe defaults apply until the user explicitly chooses a preference.
    const preferenceKeys = new Set( [ 'showTools', 'showHoles', 'checker', 'bg', 'zoom',
        'effectsEnabled', 'gifPause', 'duration', 'samplesPerTurn', 'exportTools', 'exportSize', 'exportArea', 'gifTransparent', 'guides', 'layout', 'holeCount' ] );
    const preferences = {
        showTools: state.showTools, showHoles: state.showHoles, checker: state.checker,
        effectsEnabled:true, gifPause:0, bg: state.bg, guides: state.guides
    };
    const camera = { x: 0, y: 0, z: 1 };
    const locks = new Set();
    let activePen = 0;
    let data;
    let progress = 1;
    let playing = false;
    let raf = 0;
    let last = 0;
    let frames = 0;
    let fpsTime = 0;
    let workshop;
    let pending = 0;
    let panelOpen = true;
    const credit = document.querySelector( 'footer' ).textContent;
    const root = $( 'settingsBody' );
    const trailHelp='Each new connector dims older ones linearly. Lines disappear after the selected number of instants. Choose Keep all or turn off Fading trail to retain them.';
    function penFades(p,i){
        const key='pens.'+i+'.', modes=[p.fadeMode,p.widthMode];
        function control(mode,label,min,low){
            const profile=R.profiles.find(([id])=>id===p[mode]);
            return select(key+mode,label,state.system==='hypercube'
                ?R.profiles.map(row=>row[0]==='turn'?['turn','Per axis']:row):R.profiles)
                +note(state.system==='hypercube'&&profile[0]==='turn'?'One pulse for each group of parallel edges.':profile[2])
                +(p[mode]==='none'?'':range(key+min,'Minimum '+label.toLowerCase()+' (%)',low,95));
        }
        return '<div class="fade-card"><div class="pen-head">Pen '+(i+1)+'</div>'
            +control('fadeMode','Opacity','fadeMin',0)
            +control('widthMode',state.system==='phyllotaxis'?'Diameter':'Thickness','widthMin',1)
            +(modes.includes('wave')?range(key+'waves','Pulses',1,60):'')
            +(modes.includes('trail')?range(key+'trail','Trail (% of timeline)',1,100):'')
            +(modes.some(m=>m==='tip'||m==='radius')?range(key+'reach','Distance (artboard units)',10,900):'')
            +(modes.every(m=>m==='none')?'':check(key+'reverse','Reverse active fades'))
            +'</div>';
    }
    // Normalize choices before rendering. map creates a new array. Each entry is
    // either an existing [value, label] pair or a scalar used for both fields.
    const opts = ( a ) => a.map( v => Array.isArray( v ) ? v : [ v, v ] );

    // A data-key such as "pens.0.width" describes a route through state. reduce starts
    // with state and returns the next object at each step. Bracket access accepts the
    // string "0" as an array index, so the same lookup handles objects and arrays.
    const pathGet = k => k.split( '.' ).reduce( ( a, b ) => a[ b ], state );

    // Write through a key generated by the settings panel. pop removes the final key
    // from the temporary array. reduce returns a reference to the parent object, so
    // assigning its property also changes the object reachable through state.
    function pathSet ( k, v )
    {
        const p = k.split( '.' );
        const last = p.pop();
        p.reduce( ( a, b ) => a[ b ], state )[ last ] = v;
    }

    // Escape text for the HTML fragments below. Replace ampersands first so later
    // entities keep their leading &. The g flag replaces every match in the string.
    const safe = s => String( s ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( /"/g, '&quot;' );

    // Build a labelled dropdown. The callback destructures each pair into a value
    // and a label. HTML option values are strings, so convert both operands before
    // strict comparison. join('') combines the option strings without commas.
    function select ( k, label, choices )
    {
        return '<div class="field"><label for="' + k
            + '">' + label
            + '</label><select id="' + k
            + '" data-key="' + k
            + '">'
            + opts( choices ).map( ( [ v, n ] ) =>
                '<option value="' + safe( v ) + '" '
                    + ( String( v ) === String( pathGet( k ) ) ? 'selected' : '' ) + '>' + safe( n )
                    + '</option>' ).join( '' )
            + '</select></div>';
    }

    // Give the slider and numeric editor the same key and bounds. A default parameter
    // supplies a step of one when the caller omits it or passes undefined. Both inputs
    // start from the same state value and applyChange keeps them synchronized.
    function range ( k, label, min, max, step = 1 )
    {
        const v = pathGet( k );
        return '<div class="field"><div class="range-head"><label for="' + k
            + '">' + label
            + '</label><input aria-label="' + label + ' (number)" type="number" data-key="' + k
            + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v
            + '"></div><input id="' + k + '" type="range" data-key="' + k
            + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v
            + '"></div>';
    }

    // Render a boolean setting. HTML tests for the presence of checked, so the false
    // branch of the conditional expression must omit the attribute entirely.
    function check ( k, label )
    {
        return '<label class="check">' + label
            + '<input type="checkbox" data-key="' + k + '" ' + ( pathGet( k ) ? 'checked' : '' ) + '></label>';
    }

    // Put the color input inside its label for an implicit accessible association.
    // The stored hex string goes directly into the input's initial value attribute.
    function color ( k, label )
    {
        return '<label class="check">' + label
            + '<input type="color" data-key="' + k + '" value="' + pathGet( k )
            + '"></label>';
    }

    // Mark a built-in explanation with the class syncDisplay uses to hide all notes.
    // The returned string becomes a DOM element only when renderSettings inserts it.
    function note ( t )
    {
        return '<div class="note education">' + t + '</div>';
    }

    // Wrap one group in a native disclosure widget. data-section becomes a string
    // on element.dataset and lets the next render recover this group's open state.
    function section ( id, label, body, open )
    {
        return '<details data-section="' + id + '" ' + ( open ? 'open' : '' ) + '><summary>' + label
            + '</summary><div class="detail-body">' + body
            + '</div></details>';
    }

    // Recreate the controls when the set of tools, pens or colors changes. Assigning
    // innerHTML replaces the descendants of root. The input and change listeners
    // stay attached because they belong to root itself.
    function renderSettings ()
    {
        for ( const e of root.querySelectorAll('details') ) sectionState.set(e.dataset.section,e.open);
        const open = ( id, def ) => sectionState.get(id) ?? def;
        const spec = G.systems[state.system];
        const dots = state.system === 'phyllotaxis';
        const focus = root.contains( document.activeElement ) ? document.activeElement.id : '';

        // Keep each theme's original array index as its option value. Filtering first
        // would renumber the themes within each group and select the wrong palette.
        // Set keeps the first occurrence of each group in insertion order.
        // Spread turns it back into an array for map. Escape the label so
        // the less-than sign in "<3" reaches the browser as literal text.
        const groups = [ ...new Set( G.themes.map( ( [ group ] ) => group ) ) ];
        const groupThemes = groups.map( group =>
            '<optgroup label="' + safe( group )
            + '">'
            + G.themes.map( ( [ g, n ], i ) =>
                g === group
                    ? '<option value="' + i + '" ' + ( state.theme === i ? 'selected' : '' ) + '>' + n
                        + '</option>'
                    : '' ).join( '' )
            + '</optgroup>' ).join( '' );

        // Array indices start at zero. Use i for state paths and i + 1 for the label.
        // Only moving tools need controls for the direction and rate of their orbit.
        const tools = state.tools.map( ( t, i ) =>
            '<div class="tool-card"><div class="tool-head">Tool ' + ( i + 1 ) + ' <span>'
            + ( i === 0 ? 'Fixed base'
                : i === state.tools.length - 1 ? 'Pen carrier' : 'Moving gear' )
            + '</span></div>'
            + select( 'tools.' + i + '.shape', 'Shape', G.shapes )
            + ( t.shape === 'ellipse' ? range( 'tools.' + i + '.eccentricity', 'Eccentricity', 0, .95, .01 ) : '' )
            + ( [ 'stadium', 'superellipse' ].includes( t.shape ) ? range( 'tools.' + i + '.aspect', 'Height / width', .2, 1, .01 ) : '' )
            + ( t.shape === 'superellipse' ? range( 'tools.' + i + '.exponent', 'Squareness', 2, 12, .25 ) : '' )
            + range( 'tools.' + i + '.radius', 'Radius', 8, 240 )
            + range( 'tools.' + i + '.phase', 'Phase (°)', 0, 360 )
            + ( i ? select( 'tools.' + i + '.side', 'Rolling mode',
                [ [ 'inside', 'Inside / hypo' ],
                  [ 'outside', 'Outside / epi' ] ] )
                + range( 'tools.' + i + '.rate', 'Orbit multiplier', -4, 4, .25 ) : '' )
            + range( 'tools.' + i + '.teeth', 'Stencil teeth', 6, 100 )
            + '</div>' ).join( '' );

        // slice excludes its end index and leaves the remaining pen settings in state.
        // Increasing the count later can reveal those same pen objects again.
        const pens = state.pens.slice( 0, state.penCount ).map( ( p, i ) =>
            '<div class="pen-card"><div class="pen-head">Pen ' + ( i + 1 ) + ' '
            + color( 'pens.' + i + '.color', 'Ink' )
            + '</div>'
            + check( 'pens.' + i + '.enabled', 'Draw this point' )
            + range( 'pens.' + i + '.angle', spec ? 'Layer rotation (°)' : 'Hole angle (°)', 0, 360, .01 )
            + range( 'pens.' + i + '.radius', spec ? 'Layer scale (%)' : 'Hole offset (% radius)', spec ? 1 : 0, 100, .01 )
            + range( 'pens.' + i + '.width', dots ? 'Seed diameter' : 'Stroke width', .5, 12, .05 )
            + range( 'pens.' + i + '.opacity', 'Opacity', .05, 1, .01 )
            + ( dots ? '' : select( 'pens.' + i + '.dash', 'Line style',
                [ [ 'solid', 'Solid' ],
                  [ 'dashed', 'Dashed' ],
                  [ 'dotted', 'Dotted' ],
                  [ 'dashdot', 'Dash-dot' ] ] ) )
            + select( 'pens.' + i + '.shade', 'Shading',
                [ [ 'solid', 'Flat' ],
                  [ 'gradient', 'Along-path gradient' ],
                  [ 'bevel', 'Edge shading' ] ] )
            + color( 'pens.' + i + '.color2', 'Secondary ink' )
            + '</div>' ).join( '' );

        root.innerHTML =
            ( spec ? systemControls(spec) : section( 'guide', 'Design mode & ratios', guideControls(), open( 'guide', true ) ) +
            section( 'geom', 'Tools & shapes',
                '<div class="field"><label for="toolCount">Number of tools (including fixed base)</label><select id="toolCount" data-key="toolCount">'
                + [ 2, 3, 4, 5 ].map( n => '<option ' + ( n === state.tools.length ? 'selected' : '' ) + '>' + n
                + '</option>' ).join( '' )
                + '</select></div>'
                + note( 'Editing tools or revolutions switches to Advanced. Stencil teeth are decorative there. Noncircular tools use artistic contact approximations.' )
                + tools,
                open( 'geom', false )
            ) ) +
            section( 'motion', 'Playback & detail',
                motionControls()
                + ( dots || state.system==='hypercube' || state.system==='attractor' || state.system==='orbital' ? '' : range('samplesPerTurn', spec ? 'Samples per cycle' : 'Samples per revolution',100,3000,50) )
                + '<output id="samplingInfo"></output>'
                + range( 'duration', 'Duration (seconds)', 1, 60, 1 )
                + note( state.system==='hypercube' ? 'Play adds one edge at a time, grouped by coordinate axis. A projection can place several vertices on the same spot.' : state.system==='attractor' ? 'Integration steps set the length of the trajectory. Each group of 1,000 steps counts as one cycle for ink and fades.' : dots ? 'Playback places the seeds in order. Seed count sets the number of points.'
                    : state.system==='orbital' ? 'Instants set the number of observations. Curve detail divides each connector into segments. Limit of 60,000 points per pen.'
                    : 'Higher sampling resolves tight bends. The limit is 60,000 segments per pen.' ),
                open( 'motion', false )
            ) +
            section( 'pens', 'Pens & ink',
                select( 'penCount', spec ? 'Pen layers' : 'Drawing points', [ 1, 2, 3, 4, 5, 6 ] )
                + '<div class="field"><label for="theme">Color theme · ' + G.themes.length
                + ' palettes</label><select id="theme" data-key="theme">'
                + groupThemes
                + '</select><div class="swatches">'
                + G.themes[ state.theme ][ 2 ].map( c => '<span style="background:' + c
                + '"></span>' ).join( '' )
                + '</div></div>'
                + note( 'Themes assign six distinct inks with related gradient shades. You can override either color for each pen.' )
                + check('cycleColors',state.system==='hypercube'?'Cycle colors by axis':state.system==='attractor'?'Cycle colors every 1,000 steps':'Cycle colors after each revolution')
                + note('Cycling advances each pen through the six ink pairs, starting at its own color. Width, opacity and shading stay with the pen.')
                + pens,
                open( 'pens', false )
            ) +
            ( spec ? '' : section( 'holes', 'Hole placement',
                select( 'layout', 'Hole layout', G.layouts )
                + ( state.layout === 'Custom' ? '' : range( 'holeCount', 'Available holes', 6, 36 ) )
                + select( 'activePen', state.layout === 'Custom' ? 'Selected pen' : 'Assign to pen', state.pens.slice( 0, state.penCount ).map( ( _, i ) => [ i, 'Pen ' + ( i + 1 ) ] ) )
                + check( 'guides', 'Construction guides' )
                + '<canvas id="inspector" width="720" height="720" aria-label="Carrier and numbered holes"></canvas>'
                + '<output id="holeReadout"></output><div' + ( state.layout === 'Custom' ? ' hidden' : '' ) + '><label for="holeChoice">Choose hole</label><select id="holeChoice"></select></div>'
                + note( 'Select a hole on the wheel or use the list. In Custom, drag to place the selected pen or use its angle and offset controls. Change the pen count in Pens & ink.' ),
                open( 'holes', false ) ) ) +
            (spec?'':section('connections','Connections, bend & smoothing',
                range('smoothing','Smoothing passes',0,16)
                +range('smoothStrength','Smoothing strength',0,16)
                +note('Strength sets how many samples on each side contribute to a weighted average. Passes repeat the average. Zero on either slider preserves the path. Increase sampling first if curves look angular.')
                +select('links.mode','Draw',[['trace','Continuous trace'],['chords','Connect points on each path'],['pens','Connect neighbouring pens']])
                +(state.links.mode==='trace'?note('To adjust Bend and Segments per curved line, choose Connect points on each path or Connect neighbouring pens above.'):
                    (state.links.mode==='pens'?note('Each enabled pen connects to the next using its own ink. With one pen, the connection follows its path.'):'')
                    +(state.links.mode==='chords'||state.pens.slice(0,state.penCount).filter(p=>p.enabled).length<2?
                        range('links.gap','Point separation (% of path)',1,99):'')
                    +range('links.instants','Observation instants',10,3000)
                    +range('links.bend','Bend (% of chord, 0 straight)',-150,150)
                    +range('links.detail','Segments per curved line',2,64)
                    +check('links.midpoint','Trace chord midpoints')
                    +check('links.fade','Fading trail')+note(trailHelp)
                    +(state.links.fade?range('links.tail','Trail length (instants)',1,3000):'')
                    +'<output id="linkInfo"></output>'),
                open('connections',false)))+
            section('fades','Opacity & thickness fades',
                note('Each minimum is a percentage of the pen setting. A low minimum gives stronger contrast. Reverse swaps strong and weak areas. Both fades share pulse, distance and trail controls. Gradients change color independently.')
                +state.pens.slice(0,state.penCount).map(penFades).join(''),open('fades',false))+
            section( 'view', 'Canvas & overlays',
                check( 'showTools', spec ? 'Show construction guides' : 'Show geared stencils' )
                + check( 'showHoles', state.system==='hypercube'?'Show edge endpoints':state.system==='orbital' ? 'Show moving bodies' : spec ? 'Show pen tips on guides' : 'Include holes on stencils' )
                + (state.system==='orbital'?check('params.tracks','Orbit paths')+check('params.centres','Orbit centres')+check('params.current','Latest connections'):'')
                + check( 'checker', 'Checkerboard preview' )
                + color( 'bg', 'Display background' )
                + range( 'zoom', 'Artwork scale (%)', 25, 120 )
                + note( 'The drawing canvas remains transparent. Its display background is CSS only.' ),
                open( 'view', false )
            ) +
            section('finish','Finish effects',
                range('finish.shadow','Shadow radius',0,12,.25)
                +range('finish.blur','Soft blur',0,3,.05)
                +range('finish.glow','Glow radius',0,12,.25)
                +note('Use zero to switch off an effect. Try shadow 2, blur 0.25 and glow 3. The Effects switch controls playback, previews, PNGs and GIFs. SVG keeps the original strokes.'),
                open('finish',false))+
            section( 'export', 'Export options',
                select( 'exportArea', 'Export area · PNG, SVG and GIF', [ [ 'full', 'Full drawing' ], [ 'viewport', 'Current viewport' ] ] )
                + select( 'exportSize', 'PNG dimensions',
                    [ [ '900', '900 × 900' ],
                      [ '1800', '1800 × 1800' ],
                      [ '2700', '2700 × 2700' ],
                      [ '3600', '3600 × 3600' ] ] )
                + check( 'exportTools', spec ? 'Include construction guides' : 'Include stencil overlay' )
                + check( 'gifTransparent', 'Transparent GIF background' )
                + note( 'Current viewport scales the visible area, including zoom and pan, to the output size. PNG and SVG save current progress with transparency. GIF loops the animation for up to 30 seconds.' )
                + '<div class="settings-actions"><button data-save="exportButton">PNG</button><button data-save="exportSVG">SVG</button><button data-save="gifOptions">GIF</button></div>',
                open( 'export', false )
            );
        if ( !spec ) $( 'activePen' ).value = activePen;
        if ( focus ) $( focus )?.focus( { preventScroll: true } );
        updateTitle();
        syncDisplay();
        inspect();
    }

    // Reflect display settings in the existing DOM. The second argument to toggle
    // forces a class on or off. Repeating this call with unchanged state is safe.
    // A CSS background leaves the canvas pixels transparent for PNG export.
    function syncDisplay ()
    {
        $('effects').checked=state.effectsEnabled;
        state.showEducation = $( 'learn' ).checked;
        $( 'lessons' ).hidden = !state.showEducation;
        workshop?.visible( state.showEducation );
        root.querySelectorAll( '.education' ).forEach( e => e.hidden = !state.showEducation );
        $( 'artboard' ).classList.toggle( 'checker', state.checker );
        $( 'artboard' ).style.backgroundColor = state.checker ? '#f4f2ef' : state.bg;
        $( 'durationText' ).textContent = state.duration + ' s';
        const count = state.pens.slice( 0, state.penCount ).filter( p => p.enabled ).length;
        $( 'canvasInfo' ).textContent = ( state.system ? '' : state.tools.length + ' tools · ' ) + count + ( count === 1 ? ' pen' : ' pens' );
    }

    function motionControls(){
        const id=state.system;
        const fixed={
            attractor:'These systems evolve in time without a fixed revolution period.',
            hypercube:'Dimension determines the edge count. Duration sets the speed of construction.',
            guilloche:'The Guilloché pass count sets the number of turns and adjusts the wave phase to close the design.',
            phyllotaxis:'Seed count and divergence determine angular travel. Color changes follow each accumulated 360°.',
            orbital:'Time span and signed rates set each orbit independently. Body 1 supplies the color clock.'
        };
        if(fixed[id])return note(fixed[id]);
        const label=({harmonograph:'Pendulum cycles',lissajous:'Oscillator cycles',pintograph:'Crank drive cycles',
            rotary:'Drive cycles',rhodonea:'Flower repeats',roseEngine:'Workpiece revolutions',fourier:'Base cycles'})[id]||'Revolutions';
        let help='One base cycle runs all the selected integer frequencies. Fractions draw part of the design. Whole repeats retrace it.';
        if(!id)help='Guided ratios set the closing turn count. Editing revolutions switches to Advanced.';
        if(id==='harmonograph')help='Extra cycles give the pendulums more time to drift and decay.';
        if(id==='rhodonea')help='One repeat completes the reduced flower. Color changes follow the polar angle, which may turn several times per flower.';
        return range('turns',label,.25,100,.25)+note(help);
    }

    // Sample the model once and upload matching paths and ink pairs.
    // A continuous path includes both endpoints. Connections use ranges
    // of separate strokes, one group per observation.
    function rebuild ()
    {
        inspect();
        data = G.build( state );
        renderer.upload( data.paths, data.inks, data.dots, data.strokes );
        const cycles = data.cycles || state.turns;
        const actual = data.steps / cycles;
        const limited = state.samplesPerTurn * cycles > data.steps;
        $( 'sampleCount' ).textContent = (data.steps+1).toLocaleString() + (data.dots ? ' seeds / pen' : ' samples / pen');
        $( 'samplingInfo' ).textContent = data.dots ? 'One point per seed' :
            actual.toLocaleString(undefined,{maximumFractionDigits:1})
            + (state.system ? ' segments per cycle · ' : ' segments per turn · ') + data.steps.toLocaleString() + ' per pen'
            + (limited ? ' · Capped at 60,000 segments.' : '');
        if(data.flow)$('samplingInfo').textContent=data.steps+' integration steps'+
            (data.flow.truncated?' · Stopped early. Try a smaller coefficient.':'');
        if(data.link){
            const {count,detail}=data.strokes;
            const text=count+' connections per source pen · '+detail+' segments each'+
                (state.links.bend && detail<state.links.detail?' · Reduced to fit the 60,000 point limit.':'');
            $('sampleCount').textContent=text;
            $('linkInfo').textContent=text;
            $('samplingInfo').textContent=data.link.sourceSteps+' segments per underlying path';
        }
        else if(data.cube){
            const info=state.params.dimensions+'D · '+data.cube.vertices.length+' vertices · '+data.steps+' edges';
            $('sampleCount').textContent=$('samplingInfo').textContent=info;
        }
        else if(data.strokes){
            const {count,pairs,detail,ratio}=data.strokes, p=state.params;
            const info=count+' instants × '+pairs.length+(pairs.length===1?' pair':' pairs')+' · '+detail+(detail===1?' segment':' segments')+' per connector';
            $('sampleCount').textContent=pairs.length?info:'Select at least one pair';
            $('samplingInfo').textContent=info+(count<p.instants || p.bend && detail<p.detail?' · Reduced to fit the point limit.':'');
            root.querySelector('[data-key="params.envelope"]').disabled=!ratio;
            $('orbitInfo').textContent=$('samplingInfo').textContent;
        }
        equations.update();
        draw();
    }

    // Combine repeated slider events into one rebuild before the next repaint.
    // requestAnimationFrame returns a handle immediately. Its callback reads the
    // latest state when it runs and clears the handle to allow another request.
    function schedule ()
    {
        if ( pending )
        {
            return;
        }
        pending = requestAnimationFrame( () =>
        {
            pending = 0;
            rebuild();
        }
        );
    }

    // Finish queued work synchronously before playback or export uses the paths.
    // Cancelling the browser callback first prevents it from repeating this rebuild.
    function flush ()
    {
        if ( pending )
        {
            cancelAnimationFrame( pending );
            pending = 0;
            rebuild();
        }
    }

    // Handle events that bubble up from the settings controls. target identifies the
    // original input even though the listener runs on root. dataset.key selects the
    // state property and the input type determines how to interpret its value.
    // For this ordinary function, addEventListener supplies root as this
    // and e.currentTarget. A nested input can be e.target. An arrow listener
    // would inherit the enclosing this, while e.currentTarget would still
    // identify the node whose listener is currently running.
    function applyChange ( e )
    {
        const el = e.target;
        const k = el.dataset.key;
        if ( !k )
        {
            return;
        }

        // Sliders update while dragging. Wait for change on the other controls so a
        // partially typed number does not trigger a rebuild on each keystroke.
        if ( el.type === 'number' && e.type === 'input' )
        {
            return;
        }
        if ( el.type !== 'range' && e.type === 'input' )
        {
            return;
        }

        // checked is a boolean. value is a string even on a numeric input, so convert
        // numeric fields explicitly before doing arithmetic or comparing indices.
        let v = el.type === 'checkbox' ? el.checked : el.value;
        if ( el.type === 'range' || el.type === 'number' )
        {
            v = Number( v );
            if ( !Number.isFinite( v ) )
            {
                return;
            }
            if ( el.value === '' ) { el.value = pathGet( k ); return; }
            const min = Number( el.min ), step = Number( el.step );
            v = G.clamp( +( min + Math.round( ( v-min ) / step ) * step ).toFixed( 4 ), min, Number( el.max ) );
        }
        else if ( [ 'params.count', 'toolCount', 'penCount', 'theme', 'exportSize' ].includes( k ) )
        {
            v = Number( v );
        }

        if ( preferenceKeys.has( k ) ) preferences[k] = v;
        // Keep temporarily removed tools by index until a new design loads.
        if ( !state.system && guideChange( k, v ) ) return;
        if ( k === 'toolCount' )
        {
            while ( state.tools.length > v ) spareTools.unshift( state.tools.pop() );
            while ( state.tools.length < v )
            {
                state.tools.push( spareTools.shift() || G.makeTool( Math.max( 8, Math.round( state.tools.at( -1 ).radius * .55 ) ) ) );
            }
            renderSettings();
            schedule();
            return;
        }

        // forEach mutates the existing pen objects. Remainder wraps the secondary
        // color index from the last palette entry back to the first.
        if ( k === 'theme' )
        {
            state.theme = v;
            state.pens.forEach( ( p, i ) =>
            {
                G.assignInk(p,v,i);
            }
            );
            renderSettings();
            schedule();
            return;
        }

        // Pen count controls visibility. Keep existing hole assignments.
        if ( k === 'penCount' )
        {
            state.penCount = v;
            activePen = Math.min( activePen, v - 1 );
            if ( state.guided ) state.recipe.count = v;
            // Only initialize new slots once. Temporarily hiding a pen must
            // never overwrite its offset or angle.
            for ( let i = initializedPens; i < v; i++ )
            {
                const p = state.pens[i];
                p.angle = state.system ? i*4 : +( i * 360 / v ).toFixed( 2 );
                if ( !p.radius || p.radius < 10 ) p.radius = 50 + i*5;
            }
            initializedPens = Math.max( initializedPens, v );
            renderSettings();
            schedule();
            return;
        }

        // Update the paired control without replacing the focused DOM node.
        // Setting value from JavaScript does not fire a new input event.
        pathSet( k, v );
        if ( k === 'turns' ) updateTitle();
        if ( k.endsWith('.fadeMode') || k.endsWith('.widthMode') || ['links.mode','links.fade','params.mode','params.shared','params.count','params.history'].includes(k) || k.endsWith( '.shape' ) || (!state.system && state.links.mode==='pens' && k.endsWith('.enabled')) || k === 'layout' ) renderSettings();
        root.querySelectorAll( '[data-key]' ).forEach( x =>
        {
            if ( x !== el && x.dataset.key === k )
            {
                x.value = v;
            }
        }
        );
        if ( el.type === 'number' )
        {
            el.value = v;
        }

        // Resample paths for geometry or pen edits. Visibility changes can reuse
        // the current paths and only need to repaint the overlay and drawing.
        syncDisplay();
        if ( [ 'guides', 'holeCount' ].includes( k ) ) inspect();
        if ( k==='cycleColors' || k==='smoothing' || k==='smoothStrength' || k.startsWith('links.') || k.startsWith('bodies.') || k.startsWith('params.') || k.startsWith( 'tools.' ) || k.startsWith( 'pens.' ) || [ 'turns', 'samplesPerTurn', 'zoom' ].includes( k ) )
        {
            schedule();
        }
        else if ( k.startsWith('finish.') || k === 'showTools' || k === 'showHoles' )
        {
            draw();
        }
    }
    root.addEventListener( 'input', applyChange );
    root.addEventListener( 'change', applyChange );

    // Paint the tool poses on either the preview overlay or an export canvas.
    // setTransform replaces the previous matrix so scaling never accumulates.
    // Clear before checking visibility to erase stencils left by an earlier frame.
    function drawTools ( canvas, include = true, model = state, drawing = data, time = progress, view = camera )
    {
        const c = canvas.getContext( '2d' );
        const side = canvas.width;
        c.setTransform( side / 900, 0, 0, side / 900, 0, 0 );
        c.clearRect( 0, 0, 900, 900 );
        if ( view ) c.transform( view.z, 0, 0, view.z, view.x, view.y );

        // Convert the timeline fraction to radians using the same turn count as build.
        if ( !include || !drawing )
        {
            return;
        }
        if ( model.system ) return R.drawGuides( c, G.systemGuides(model,drawing,time) );
        if(drawing.link)time=Math.max(0,Math.floor(time*drawing.steps)-1)/drawing.steps*drawing.link.span;
        const ps = drawing.mechanism.poses( model, G.TAU * model.turns * time );
        const colors = [ '#50564d', '#536f69', '#946e46', '#76618d', '#9b595d' ];
        for ( let j = 0; j < ps.length; j++ )
        {
            const p = ps[ j ];
            const t = model.tools[ j ];
            const cx = 450 + p.x * drawing.scale;
            const cy = 450 + p.y * drawing.scale;
            const r = t.radius * drawing.scale;

            // save and restore isolate each tool's transform and styles. Draw around
            // a local origin so the rotation acts about this tool's center.
            c.save();
            c.translate( cx, cy );
            c.rotate( p.a );
            c.strokeStyle = colors[ j ];
            c.fillStyle = colors[ j ];
            c.globalAlpha = .36;
            c.lineWidth = 1.5;
            c.beginPath();
            // The inspector and vector export use the same illustrative teeth.
            G.outline( t ).forEach( ( [ x, y ], i ) =>
            {
                i ? c.lineTo( x*r, y*r ) : c.moveTo( x*r, y*r );
            } );
            c.closePath();
            c.stroke();
            c.globalAlpha = .17;
            c.beginPath();
            c.arc( 0, 0, r * .1, 0, G.TAU );
            c.stroke();
            c.beginPath();
            c.moveTo( -r * .12, 0 );
            c.lineTo( r * .12, 0 );
            c.moveTo( 0, -r * .12 );
            c.lineTo( 0, r * .12 );
            c.stroke();
            c.restore();

            // The restored coordinate system keeps tool labels upright as tools turn.
            c.save();
            c.fillStyle = colors[ j ];
            c.globalAlpha = .78;
            c.font = '12px system-ui';
            c.fillText( 'T' + ( j + 1 ), cx + 5, cy - 7 );
            c.restore();
        }

        // at(-1) selects the pen carrier. Destructuring unpacks its world-space
        // pen coordinates before scaling them into the 900-unit drawing area.
        if ( model.showHoles )
        {
            const last = ps.at( -1 );
            model.pens.slice( 0, model.penCount ).forEach( ( p, i ) =>
            {
                const [ wx, wy ] = drawing.mechanism.penPosition( model, last, p );
                const x = 450 + wx * drawing.scale;
                const y = 450 + wy * drawing.scale;
                c.beginPath();
                c.arc( x, y, 5, 0, G.TAU );
                c.fillStyle = '#f8f5ef';
                c.fill();
                c.lineWidth = 2;
                c.strokeStyle = p.color;
                c.stroke();
                if ( p.enabled )
                {
                    c.beginPath();
                    c.arc( x, y, 2, 0, G.TAU );
                    c.fillStyle = p.color;
                    c.fill();
                }
                c.font = '11px system-ui';
                c.fillStyle = '#4b5154';
                c.fillText( String( i + 1 ), x + 8, y - 5 );
            }
            );
        }
    }

    // Render a single frame and update its controls from the same progress value.
    // Round only for display. The timeline uses thousandths and labels use percent,
    // while the renderer receives the full floating-point fraction.
    function draw ()
    {
        if ( !data )
        {
            return;
        }
        renderer.draw( progress, camera );
        renderer.canvas.style.filter=state.effectsEnabled ?
            R.finishFilter(state.finish,renderer.canvas.clientWidth/900,state.pens):'none';
        drawTools( overlay, state.showTools );
        const percent = Math.round( progress * 100 ) + '%';
        $( 'scrub' ).value = Math.round( progress * 1000 );
        $( 'progressLabel' ).textContent = percent;
        if ( !playing ) $( 'fps' ).textContent = '— fps';
        $( 'status' ).textContent = playing ? 'Drawing' : progress === 1 ? 'Complete' : progress === 0 ? 'Ready' : 'Paused';
        $( 'pause' ).disabled = !playing;
        $( 'play' ).disabled = playing;
        workshop?.frame( progress );
        equations.frame();
    }

    // Pause without moving the playhead. Clear the timestamp so the first frame
    // after a resume excludes time spent paused. Redraw to refresh button state.
    // stop() is a plain strict call. As a click listener, stop instead
    // receives the button as this. Neither call depends on the receiver.
    function stop ()
    {
        playing = false;
        cancelAnimationFrame( raf );
        last = 0;
        draw();
    }

    // The browser passes a timestamp in milliseconds. Divide the elapsed time by
    // the duration in milliseconds to advance independently of the refresh rate.
    // A frame request runs once, so only request another while playback continues.
    // Passing tick schedules a new call after this one returns. JavaScript
    // gives each call a fresh now parameter. last is in the wrapper scope,
    // which lets consecutive calls measure the interval between them.
    function tick ( now )
    {
        if ( !playing )
        {
            return;
        }
        if ( last )
        {
            progress = Math.min( 1, progress + ( now - last ) / ( state.duration * 1000 ) );
        }
        last = now;
        frames++;
        if ( !fpsTime )
        {
            fpsTime = now;
        }
        if ( now - fpsTime >= 500 )
        {
            $( 'fps' ).textContent = Math.round( frames * 1000 / ( now - fpsTime ) ) + ' fps';
            frames = 0;
            fpsTime = now;
        }
        if ( progress >= 1 )
        {
            playing = false;
            last = 0;
            draw();
            return;
        }
        draw();
        raf = requestAnimationFrame( tick );
    }

    // Start or resume playback. An arrow function assigned to onclick runs on a
    // later click. Guard against a second click starting a competing frame loop.
    // The arrow inherits the wrapper's this. To access the clicked button
    // inside an arrow, accept the event and read event.currentTarget.
    $( 'play' ).onclick = () =>
    {
        flush();
        if ( playing )
        {
            return;
        }
        if ( progress >= 1 )
        {
            progress = 0;
        }
        playing = true;
        last = 0;
        fpsTime = 0;
        frames = 0;
        draw();
        raf = requestAnimationFrame( tick );
    };

    // Assign the function reference so the browser calls stop on demand.
    // Final also applies pending edits before displaying the complete path.
    $( 'pause' ).onclick = stop;
    $( 'final' ).onclick = () =>
    {
        stop();
        flush();
        progress = 1;
        draw();
    };

    // Read the slider before stop redraws it. The local number survives that
    // redraw and becomes the new playhead position for the paused frame.
    $( 'scrub' ).oninput = e =>
    {
        const next = Number( e.target.value ) / 1000;
        stop();
        progress = next;
        draw();
    };

    // One transition for all drawing choices. Cancel any queued rebuild
    // of the old drawing and leave the camera and drawer alone.
    function loadDesign ( next, recipe = null, position = 1 )
    {
        cancelAnimationFrame( pending );
        pending = 0;
        cancelAnimationFrame( raf );
        last = 0;
        playing = false;
        starting = recipe;
        initialDesign = structuredClone( next );
        state = Object.assign( next, preferences );
        activePen = Math.min( activePen, state.penCount - 1 );
        spareTools.length = 0;
        initializedPens = state.penCount;
        alternateMode = null;
        progress = position;
        renderSettings();
        rebuild();
    }

    // Each system owns its working drawing. Session preferences and the
    // inspection camera are shared. A switch pauses the outgoing animation.
    const drafts = new Map();
    const systemKey = () => state.system || 'spirograph';
    const sectionState = new Map();
    for ( const [id,spec] of Object.entries(G.systems) )
        $('system').add( new Option(spec.name,id) );

    function saveDraft ()
    {
        drafts.set( systemKey(), {
            state, starting, initialDesign, alternateMode, initializedPens,
            spare: spareTools.slice(), activePen, progress
        } );
    }

    function selectSystem ( id )
    {
        if ( id === systemKey() ) return;
        flush();
        saveDraft();
        const draft = drafts.get(id);
        if ( !draft ) loadDesign( G.systemDesign(id) );
        else
        {
            cancelAnimationFrame(raf);
            playing = false;
            last = 0;
            ( { state, starting, initialDesign, alternateMode, initializedPens, activePen, progress } = draft );
            Object.assign(state,preferences);
            spareTools.splice(0,spareTools.length,...draft.spare);
            renderSettings();
            rebuild();
        }
        $('collections').replaceChildren();
        batch++;
    }
    $('system').onchange = e => selectSystem(e.target.value);
    $('examples').onchange = e => loadDesign(G.systemDesign(state.system,+e.target.value));

    function systemControls ( spec )
    {
        if(state.system==='orbital'){
            const p=state.params;
            const group=(id,title,html)=>section(id,title,html,sectionState.get(id)??(id==='orbits'));
            return group('orbits',spec.name,
                note('Observe moving bodies at equal time intervals. Planet examples use rounded periods in Earth years and scaled orbits, starting aligned.')
                +select('params.count','Bodies',[2,3,4,5])+check('params.shared','Use centre of body 1 for all')
                +range('params.span','Time span',.01,100,.01)+range('params.instants','Observation instants',10,3000)
                +select('params.mode','Connect',[['all','All pairs'],['adjacent','Neighbours in order'],['selected','Choose pairs']])
                +(p.mode==='selected'?G.orbits.combinations(p.count).map(([a,b])=>check('params.pairs.'+a+'-'+b,'Body '+(a+1)+' ↔ '+(b+1))).join(''):'')
                +range('params.bend','Bend (% of chord, 0 straight)',-150,150)
                +range('params.detail','Segments per curved line',2,64)
                +'<output id="orbitInfo"></output>'
                +check('params.midpoint','Trace chord midpoints')+check('params.envelope','Trace analytical envelope')
                +note('Envelope requires one straight pair on the same circle with an integer speed ratio of magnitude 2 or more. Enable construction guides in Canvas & overlays to see the orbits.')
                +select('params.history','History',[['all','Keep all'],['fade','Fading trail']])+note(trailHelp)
                +(p.history==='fade'?range('params.tail','Trail length (instants)',1,3000):''))
                +G.orbits.bodiesOf(state).map((_,i)=>{
                    const field=(key,...args)=>range('bodies.'+i+'.'+key,...args);
                    return group('body'+i,'Body '+(i+1),
                        field('radius','Semi-major radius',1,200,.0001)+field('rate','Turns per time unit',-30,30,.0001)
                        +field('phase','Starting phase (°)',-360,360)+field('e','Eccentricity',0,.99,.01)
                        +field('tilt','Orientation (°)',-180,180)
                        +(!p.shared||!i?field('x','Centre x',-200,200)+field('y','Centre y',-200,200):''));
                }).join('');
        }
        const fields = G.systemFields(state.system,state.example).map( ([key,label,min,max,step]) =>
            range('params.'+key,label,min,max,step) ).join('');
        return section( 'machine', state.system==='attractor'?spec.name+' · '+G.flowFor(state.example).name:spec.name, note(spec.hint) + fields,
            sectionState.get('machine') ?? true );
    }

    function systemGallery ()
    {
        const id = state.system;
        const spec = G.systems[id];
        let group;
        $('collections').replaceChildren();
        spec.examples.forEach( ([title],i) =>
        {
            if(!group || (id==='orbital' && i%6===0)){
                if(id==='orbital'){
                    const heading=document.createElement('h3');
                    heading.textContent=spec.examples[i][1];
                    $('collections').append(heading);
                }
                group=document.createElement('div');
                group.className='collection';
                $('collections').append(group);
            }
            const sample = G.systemDesign(id,i);
            sample.samplesPerTurn = 600;
            const button = document.createElement('button'), canvas = document.createElement('canvas');
            canvas.width = canvas.height = 360;
            R.thumbnail(canvas,G.build(sample),sample.pens);
            button.append(canvas,title);
            button.onclick = () => { loadDesign(G.systemDesign(id,i)); $('gallery').close(); };
            group.append(button);
        } );
        $('gallery').scrollTop = 0;
    }

    $( 'preset' ).onchange = e =>
    {
        const name = e.target.value;
        if ( name === 'guided' ) choose( G.gallery[7] );
        else loadDesign( G.preset( name ) );
    };
    $( 'reset' ).onclick = () => loadDesign( structuredClone( initialDesign ), starting );

    // Choose an available preset and palette using zero-based random indices.
    // Math.random returns a value in [0, 1), so flooring the scaled result keeps
    // the index below the array length. Skip the fixed base when varying phase.
    $( 'randomize' ).onclick = () =>
    {
        if ( state.system )
        {
            const count = G.systems[state.system].examples.length;
            const next = (state.example + 1 + Math.floor(Math.random()*(count-1))) % count;
            return loadDesign(G.systemDesign(state.system,next));
        }
        if ( state.guided ) return vary( false );
        const names = [ 'classic', 'orbit', 'triangle', 'star', 'rectangle', 'cascade' ];
        const next = G.preset( names[ Math.floor( Math.random() * names.length ) ] );
        next.theme = Math.floor( Math.random() * G.themes.length );
        next.pens.forEach( ( p, i ) =>
        {
            G.assignInk(p,next.theme,i);
            p.radius = 40 + Math.floor( Math.random() * 61 );
        }
        );
        next.tools.slice( 1 ).forEach( t => t.phase = Math.floor( Math.random() * 360 ) );
        loadDesign( next );
    };

    // Synchronize the panel flag, layout class and accessible expansion state.
    // setAttribute takes text. On narrow screens scroll the revealed controls
    // into view using an options object passed to scrollIntoView.
    function panel ( show )
    {
        panelOpen = show;
        $( 'workspace' ).classList.toggle( 'panel-hidden', !show );
        $( 'togglePanel' ).setAttribute( 'aria-expanded', String( show ) );
        if ( show && innerWidth <= 720 )
        {
            $( 'settings' ).scrollIntoView(
            {
                behavior: 'smooth'
            }
            );
        }
    }

    // Both buttons delegate to panel. The toggle negates the latest flag on
    // each click and the close button always supplies false.
    $( 'togglePanel' ).onclick = () => panel( !panelOpen );
    $( 'closePanel' ).onclick = () => { panel( false ); $( 'togglePanel' ).focus(); };

    $( 'learn' ).onchange = syncDisplay;
    $('effects').onchange=e=>{
        preferences.effectsEnabled=state.effectsEnabled=e.target.checked;
        draw();
    };
    root.addEventListener('click',e=>{
        if(e.target.dataset.save)$(e.target.dataset.save).click();
    });

    function exportCamera(){
        return state.exportArea==='viewport' ? {...camera} : {x:0,y:0,z:1};
    }

    // Capture the visible fraction at export resolution. A separate canvas holds
    // the composed pixels while the browser encodes them. The async function returns
    // a Promise and await suspends this function while the event loop continues.
    async function exportPNG ()
    {
        flush();
        const button = $( 'exportButton' );
        button.disabled = true;
        button.textContent = 'Exporting…';
        const size = state.exportSize;
        const view = exportCamera();
        const old = renderer.canvas.width;
        try
        {
            // Resizing clears the drawing buffer. Redraw before copying its pixels.
            // drawImage copies the canvas bitmap and leaves its CSS background behind.
            renderer.resize( size );
            renderer.draw( progress, view );
            const out = document.createElement( 'canvas' );
            out.width = out.height = size;
            const c = out.getContext( '2d' );
            R.composite(c,renderer.canvas,state);
            if ( state.exportTools )
            {
                const tools = document.createElement( 'canvas' );
                tools.width = tools.height = size;
                drawTools( tools, true, state, data, progress, view );
                c.drawImage( tools, 0, 0 );
            }

            // Scale the font and both margins with the output resolution. Right and
            // bottom alignment make the supplied coordinates the text's lower right.
            const k = size / 900;
            c.font = ( 11 * k ) + 'px system-ui, sans-serif';
            c.textAlign = 'right';
            c.textBaseline = 'bottom';
            c.fillStyle = 'rgba(43,48,54,.85)';
            c.fillText( credit, size - 16 * k, size - 12 * k );

            // Adapt the callback API to a Promise. A null Blob rejects it, which
            // makes await throw into catch. Release the temporary URL after the click
            // so the browser can reclaim the encoded image.
            // The Promise constructor runs its executor immediately. The inner
            // callback keeps resolve and reject available until encoding ends.
            // Restore the live view before yielding to the event loop. The
            // detached canvas owns the snapshot and playback stays responsive.
            renderer.resize( old );
            draw();
            const blob = await new Promise( ( resolve, reject ) =>
                out.toBlob(
                    b => b ? resolve( b ) : reject( Error( 'Could not encode PNG' ) ),
                    'image/png'
                )
            );
            download(blob,'png');
        }
        catch ( e )
        {
            alert( 'Export failed: ' + e.message );
        }
        finally
        {
            if ( renderer.canvas.width !== old ) { renderer.resize( old ); draw(); }
            button.disabled = false;
            button.textContent = '↓ Export PNG';
        }
    }

    // Pass the function itself. Calling it here would start an export on load.
    $( 'exportButton' ).onclick = exportPNG;
    $( 'exportSVG' ).onclick = () =>
    {
        flush();
        const blob = new Blob( [ R.svg( state, data, progress, credit, G, exportCamera() ) ], { type: 'image/svg+xml' } );
        download(blob,'svg');
    };

    function download(blob,extension){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob);
        a.download='Mandalas-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+extension;
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }

    $('exportJSON').onclick=()=>{
        flush();
        const text=MandalaSettings.stringify(state,{
            camera,progress,initializedPens,activePen,locks:[...locks],gifSize:+$('gifSize').value
        });
        download(new Blob([text],{type:'application/json'}),'json');
        $('fileStatus').textContent='Drawing settings exported.';
    };
    $('importJSON').onclick=()=>$('settingsFile').click();
    $('settingsFile').onchange=async event=>{
        const file=event.target.files[0];
        event.target.value='';
        if(!file)return;
        $('importJSON').disabled=true;
        try{
            if(file.size>262144)throw Error('Choose a Mandalas settings file under 256 KB.');
            const {state:next,view}=MandalaSettings.parse(await file.text());
            // Validate the entire file before changing any draft or UI preferences.
            flush();
            const id=next.system||'spirograph';
            if(id!==systemKey())saveDraft();
            drafts.delete(id);
            $('system').value=id;
            $('collections').replaceChildren();
            batch++;
            locks.clear();
            view.locks.forEach(key=>locks.add(key));
            Object.assign(camera,view.camera);
            $('magnification').value=Math.round(camera.z*100)+'%';
            $('gifSize').value=view.gifSize;
            // Existing session defaults must not override the imported drawing.
            for(const key of Object.keys(preferences))preferences[key]=next[key];
            activePen=view.activePen;
            loadDesign(next,next.recipe||(!next.system?{}:null),view.progress);
            initializedPens=view.initializedPens;
            $('fileStatus').textContent='Loaded '+file.name;
        }catch(error){
            $('fileStatus').textContent='Import failed. '+(error instanceof SyntaxError?'Invalid JSON.':error.message);
        }finally{$('importJSON').disabled=false}
    };

    const gifDialog=$('gifDialog');
    // Both entry points edit the same export preferences.
    const gifFields={gifArea:'exportArea',gifTools:'exportTools',gifAlpha:'gifTransparent'};
    for(const [id,key] of Object.entries(gifFields)){
        $(id).onchange=()=>{
            const control=root.querySelector('[data-key="'+key+'"]');
            const prop=control.type==='checkbox'?'checked':'value';
            control[prop]=$(id)[prop];
            control.dispatchEvent(new Event('change',{bubbles:true}));
        };
    }
    let exporting=false;
    function updateGIFTiming(){
        const input=$('gifPause');
        if(!input.validity.valid){
            $('gifInfo').textContent='Enter a whole number from 0 to 120.';
            return;
        }
        state.gifPause=preferences.gifPause=input.valueAsNumber;
        const {seconds,frames,drawingFrames,pause}=MandalaGIF.timing(state.duration,state.gifPause);
        $('gifInfo').textContent=+seconds.toFixed(3)+' seconds · 24 fps · '+frames+' frames'+
            (pause?' · '+drawingFrames+' drawing + '+pause+' paused ('+(pause/24).toFixed(2)+' s)':'')+
            (state.duration*24>drawingFrames?' · Accelerated from '+state.duration+' seconds':'');
    }
    $('gifPause').oninput=updateGIFTiming;
    $('gifOptions').onclick=()=>{
        if(exporting)return;
        for(const [id,key] of Object.entries(gifFields)){
            const input=$(id);
            input[input.type==='checkbox'?'checked':'value']=state[key];
        }
        $('gifPause').value=state.gifPause;
        updateGIFTiming();
        $('gifStatus').textContent='';
        gifDialog.showModal();
    };
    $('cancelGIF').onclick=()=>gifDialog.close();
    $('exportGIF').onclick=async()=>{
        if(exporting)return;
        if(!$('gifPause').reportValidity())return;
        updateGIFTiming();
        flush();
        exporting=true;
        const meter=$('gifProgress'), status=$('gifStatus');
        const size=+$('gifSize').value, snapshot=structuredClone(state), geometry=data;
        const view=exportCamera();
        const {drawingFrames:frames}=MandalaGIF.timing(snapshot.duration,snapshot.gifPause);
        meter.max=frames;
        meter.value=0;
        meter.hidden=false;
        $('gifOptions').disabled=$('gifPause').disabled=$('gifSize').disabled=$('exportGIF').disabled=true;
        for(const id of Object.keys(gifFields))$(id).disabled=true;
        let movie;
        try{
            // A detached renderer keeps the live canvas, playhead and camera independent.
            movie=new R.Renderer(document.createElement('canvas'));
            movie.resize(size);
            movie.upload(geometry.paths,geometry.inks,geometry.dots,geometry.strokes);
            const out=document.createElement('canvas'), tools=document.createElement('canvas');
            out.width=out.height=tools.width=tools.height=size;
            const c=out.getContext('2d',{willReadFrequently:true});
            const k=size/900;
            const [r,g,b]=snapshot.bg.slice(1).match(/../g).map(v=>parseInt(v,16));
            const ink=snapshot.gifTransparent||.299*r+.587*g+.114*b>140?'#2b3036':'#ffffff';
            function pixels(t){
                movie.draw(t,view);
                if(snapshot.gifTransparent)c.clearRect(0,0,size,size);
                else{
                    c.fillStyle=snapshot.bg;
                    c.fillRect(0,0,size,size);
                }
                R.composite(c,movie.canvas,snapshot);
                if(snapshot.exportTools){
                    drawTools(tools,true,snapshot,geometry,t,view);
                    c.drawImage(tools,0,0);
                }
                c.font=Math.max(9,11*k)+'px system-ui, sans-serif';
                c.textAlign='right';
                c.textBaseline='bottom';
                c.fillStyle=ink;
                c.fillText(credit,size-16*k,size-12*k);
                return c.getImageData(0,0,size,size).data;
            }
            const encoder=MandalaGIF.encoder(size,snapshot.duration,pixels(1),snapshot.gifTransparent,snapshot.gifPause);
            let lastYield=0;
            for(let i=0;i<frames;i++){
                if(performance.now()-lastYield>25){
                    status.textContent='Encoding frame '+(i+1)+' of '+frames;
                    await new Promise(resolve=>setTimeout(resolve,0));
                    lastYield=performance.now();
                }
                if(!gifDialog.open)return;
                encoder.append(pixels(i/(frames-1)));
                meter.value=i+1;
            }
            download(encoder.finish(),'gif');
            gifDialog.close();
        }catch(error){
            status.textContent='GIF export failed. '+error.message;
        }finally{
            movie?.gl?.getExtension('WEBGL_lose_context')?.loseContext();
            $('gifOptions').disabled=$('gifPause').disabled=$('gifSize').disabled=$('exportGIF').disabled=exporting=false;
            for(const id of Object.keys(gifFields))$(id).disabled=false;
            meter.hidden=true;
        }
    };


    // Handle Space at document level while leaving focused controls their native
    // keyboard behavior. Prevent page scrolling only when handling the shortcut.
    document.addEventListener( 'keydown', e =>
    {
        if ( !gifDialog.open && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !$( 'gallery' ).open && e.code === 'Space' && ![ 'INPUT', 'SELECT', 'BUTTON', 'TEXTAREA', 'SUMMARY' ].includes( document.activeElement.tagName ) )
        {
            e.preventDefault();
            playing ? stop() : $( 'play' ).click();
        }
    }
    );

    function orders ( n )
    {
        // Coprime denominators keep the chosen rotational order.
        return Array.from( { length: n-1 }, ( _, i ) => i+1 )
            .filter( d => G.cycle( n, d ).symmetry === n && Math.floor( 100/n ) * d >= 6 && d <= 100 );
    }

    // Only list tooth pairs with a single cycle inside the timeline limits.
    function wheelChoices ( ring )
    {
        return Array.from( { length: ring-6 }, ( _, i ) => i+6 ).filter( wheel =>
        {
            const { symmetry, turns } = G.cycle( ring, wheel );
            return symmetry >= 3 && symmetry <= 100 && turns <= 100;
        } );
    }

    function guideControls ()
    {
        const mode = '<label for="mode">Drawing mode</label><select id="mode" data-key="mode"><option>Guided</option><option '
            + ( state.guided ? '' : 'selected' ) + '>Advanced</option></select>';
        if ( !state.guided ) return mode + note( 'Advanced lets you edit each tool and the turn count. Switch modes to revisit your current guided or advanced settings.' );
        const r = state.recipe;
        state.symmetry = G.cycle( r.ring, r.wheel ).symmetry;
        state.complexity = state.turns;
        return mode + '<p id="gearReadout">' + r.ring + ' / ' + r.wheel + ' teeth · closes in ' + state.turns + ( state.turns === 1 ? ' turn</p>' : ' turns</p>' )
            + select( 'recipe.ring', 'Ring teeth', Array.from( { length: 77 }, ( _, i ) => 24+i ).filter( n => wheelChoices( n ).length ) )
            + select( 'recipe.wheel', 'Wheel teeth', wheelChoices( r.ring ) )
            + select( 'symmetry', 'Rotational symmetry', Array.from( { length: 98 }, ( _, i ) => i+3 ) )
            + select( 'complexity', 'Complexity · orbits', orders( state.symmetry ) )
            + select( 'recipe.side', 'Roll', [ [ 'inside', 'Inside' ], [ 'outside', 'Outside' ] ] )
            + range( 'recipe.depth', 'Petal depth', 20, 98 )
            + range( 'recipe.openness', 'Pen spacing · openness', 5, 95 )
            + '<p>Keep during variations</p><div class="locks">' + [ 'Geometry', 'Symmetry', 'Palette', 'Holes' ].map( key =>
                '<label><input type="checkbox" data-lock="' + key + '" ' + ( locks.has( key ) ? 'checked' : '' ) + '>' + key + '</label>' ).join( '' ) + '</div>'
            + note( 'Symmetry and complexity select a matching gear pair. One complete cycle is automatic. Depth and spacing redistribute the active holes.' );
    }

    root.addEventListener( 'change', e =>
    {
        const key = e.target.dataset.lock;
        if ( key ) e.target.checked ? locks.add( key ) : locks.delete( key );
    } );

    function updateTitle ()
    {
        const spec = G.systems[state.system];
        $('preset').hidden = !!spec;
        $('examples').hidden = !spec;
        document.querySelector('.presets label[for="preset"],.presets label[for="examples"]').htmlFor = spec ? 'examples' : 'preset';
        $('browse').textContent = 'Browse ' + (spec ? spec.examples.length : total) + ' designs';
        if ( spec )
        {
            $('examples').replaceChildren(...spec.examples.map(([name],i)=>new Option(name,i)));
            $('examples').value = state.example;
            $('similar').hidden = true;
            $('designInfo').textContent = '';
            return;
        }
        const study = starting?.index !== undefined;
        const turns = state.turns + ( state.turns === 1 ? ' turn' : ' turns' );
        $( 'designInfo' ).textContent = state.guided
            ? state.recipe.family + ' · ' + state.symmetry + '-fold · ' + turns
            : 'Advanced · ' + turns;
        $( 'similar' ).hidden = !state.guided;
        const custom = !state.guided && starting;
        studyOption.textContent = study ? starting.family + ' ' + (starting.index+1) : 'Custom drawing';
        studyOption.hidden = !custom;
        $( 'preset' ).value = custom ? 'study' : state.guided ? 'guided' : state.preset;
    }

    function guideChange ( k, v )
    {
        if ( k === 'activePen' ) { activePen = +v; inspect(); return true; }
        if ( k === 'mode' )
        {
            // Keep separate drafts when moving between constrained and
            // free-form tools. The reset target remains the chosen design.
            const previous = { state, spare: spareTools.splice(0), initializedPens, activePen };
            const target = alternateMode || ( v === 'Guided'
                ? { state: G.design( G.gallery[7] ), spare: [], activePen: 0 }
                : { ...previous, state: { ...structuredClone(state), guided:false } } );
            alternateMode = previous;
            state = Object.assign( target.state, preferences );
            initializedPens = target.initializedPens ?? state.penCount;
            activePen = target.activePen;
            spareTools.push( ...target.spare );
            renderSettings();
            schedule();
            return true;
        }
        if ( !state.guided ) return false;
        if ( k === 'theme' ) state.recipe.theme = v;
        if ( k === 'turns' || k === 'toolCount' || k.startsWith( 'tools.' ) )
        {
            alternateMode = { state: structuredClone(state), spare: [], initializedPens, activePen };
            state.guided = false;
            $( 'mode' ).parentElement.innerHTML = guideControls();
            syncDisplay();
            updateTitle();
            return false;
        }
        const r = state.recipe;
        if ( k === 'symmetry' || k === 'complexity' )
        {
            const n = k === 'symmetry' ? +v : state.symmetry;
            const d = k === 'complexity' ? +v : orders( n ).reduce( ( a, b ) =>
                Math.abs( a/n - r.wheel/r.ring ) <= Math.abs( b/n - r.wheel/r.ring ) ? a : b );
            const factor = Math.floor( 100/n );
            r.ring = n * factor;
            r.wheel = d * factor;
        }
        else if ( k === 'recipe.ring' )
        {
            const target = +v * r.wheel / r.ring;
            r.ring = +v;
            r.wheel = wheelChoices( r.ring ).reduce( ( a,b ) => Math.abs( a-target ) <= Math.abs( b-target ) ? a : b );
        }
        else if ( k === 'recipe.wheel' ) r.wheel = +v;
        else if ( k.startsWith( 'recipe.' ) ) pathSet( k, v );
        else return false;
        const next = G.design( r );
        state.tools = next.tools;
        state.turns = next.turns;
        if ( k === 'recipe.depth' || k === 'recipe.openness' )
        {
            state.pens.forEach( ( p, i ) =>
            {
                p.radius = next.pens[i].radius;
                p.angle = next.pens[i].angle;
            } );
            syncPoints( k );
        }
        else
        {
            renderSettings();
            $( k ).focus( { preventScroll: true } );
        }
        schedule();
        return true;
    }

    function syncPoints ( changed )
    {
        root.querySelectorAll( '[data-key]' ).forEach( el =>
        {
            const key = el.dataset.key;
            if ( key === changed || /^pens\.\d+\.(radius|angle)$/.test( key ) ) el.value = pathGet( key );
        } );
    }

    function choose ( recipe, variation = false )
    {
        const next = G.design( recipe );
        if ( variation )
        {
            if ( locks.has( 'Holes' ) ) Object.assign( next, { layout: state.layout, holeCount: state.holeCount } );
            next.pens.forEach( ( p, i ) =>
            {
                const prev = state.pens[i];
                if ( locks.has( 'Palette' ) ) Object.assign( p, { color: prev.color, color2: prev.color2 } );
                if ( locks.has( 'Holes' ) ) Object.assign( p, { radius: prev.radius, angle: prev.angle, enabled: prev.enabled } );
            } );
        }
        loadDesign( next, { ...recipe } );
    }

    function vary ( nearby )
    {
        const r = state.recipe;
        const pick = list => list[ Math.floor( Math.random() * list.length ) ];
        const choices = G.gallery.filter( item => !nearby || item.family === r.family );
        const next = { ...pick( choices.filter( item => item.ring !== r.ring || item.wheel !== r.wheel ) ) };
        if ( locks.has( 'Geometry' ) ) Object.assign( next, { ring: r.ring, wheel: r.wheel, side: r.side } );
        else if ( locks.has( 'Symmetry' ) )
        {
            const n = state.symmetry, factor = Math.floor( 100/n );
            next.ring = n * factor;
            next.wheel = pick( orders( n ) ) * factor;
        }
        next.theme = locks.has( 'Palette' ) ? state.theme : ( state.theme + 1 + Math.floor( Math.random()*14 ) ) % 15;
        if ( locks.has( 'Holes' ) ) Object.assign( next, { count: state.penCount, depth: r.depth, openness: r.openness } );
        else
        {
            next.depth = G.clamp( next.depth + pick( [ -8, -4, 4, 6 ] ), 20, 98 );
            next.openness += pick( [ -5, 5 ] );
        }
        choose( next, true );
    }

    $( 'similar' ).onclick = () => vary( true );
    $( 'preset' ).prepend( new Option( 'Guided design', 'guided' ) );
    const studyOption = new Option( 'Gallery study', 'study' );
    studyOption.disabled = true;
    $( 'preset' ).add( studyOption );
    const total = G.collections.reduce( ( sum, c ) => sum + c.items.length, 0 );
    $( 'browse' ).textContent = 'Browse ' + total + ' designs';
    G.collections.forEach( ( c,i ) => $( 'collection' ).add( new Option( c.name + ' · ' + c.items.length, i ) ) );
    $( 'dismiss' ).onclick = () => $( 'gallery' ).close();
    $( 'browse' ).onclick = () =>
    {
        $('collection').hidden = !!state.system;
        document.querySelector('label[for="collection"]').hidden = !!state.system;
        $('galleryTitle').textContent = state.system ? G.systems[state.system].name : 'Choose a starting point';
        if ( state.system ) systemGallery();
        $( 'gallery' ).showModal();
        if ( !$( 'collections' ).childElementCount ) showCollection();
    };
    $( 'collection' ).onchange = showCollection;

    // Only allocate canvases for the selected collection. A stale animation
    // frame must never append tiles after a different filter is chosen.
    let batch = 0;
    function showCollection ()
    {
        if ( state.system ) return;
        const ticket = ++batch;
        const host = $( 'collections' );
        host.replaceChildren();
        $( 'gallery' ).scrollTop = 0;
        const { items } = G.collections[ +$( 'collection' ).value ];
        let group;
        function row ( start )
        {
            if ( ticket !== batch ) return;
            const heading = document.createElement( 'h3' );
            const first = items[start];
            heading.textContent = first.index === undefined ? first.family :
                first.shape === 'circle' ? [ 'Classic orbits', 'Interwoven curves', 'Fine loops' ][start/6] :
                first.shape ? [ 'Shaped wheel', 'Shaped track', 'Matching profiles' ][start/6] :
                [ 'Nested orbits', 'Outer orbits', 'Mixed profiles' ][start/6];
            group = document.createElement( 'div' );
            group.className = 'collection';
            host.append( heading, group );
            for ( const recipe of items.slice( start, start+6 ) )
            {
                const button = document.createElement( 'button' ), canvas = document.createElement( 'canvas' );
                const sample = G.design( recipe );
                sample.samplesPerTurn = sample.turns === 1 ? 1000 : 320;
                canvas.width = canvas.height = 360;
                R.thumbnail( canvas, G.build( sample ), sample.pens );
                const title = recipe.index === undefined ? recipe.ring + ' / ' + recipe.wheel + ' teeth' :
                    recipe.family + ' ' + ( recipe.index+1 );
                button.append( canvas, title );
                button.onclick = () => { choose( recipe ); $( 'gallery' ).close(); };
                group.append( button );
            }
            if ( start+6 < items.length ) requestAnimationFrame( () => row( start+6 ) );
        }
        row( 0 );
    }


    function inspect ()
    {
        if ( state.system ) return;
        const canvas = $( 'inspector' );
        const tool = state.tools.at( -1 ), pen = state.pens[activePen];
        const holes = G.holes( state ), choice = $( 'holeChoice' );
        const point = p => G.penPosition( state, { x:0, y:0, a:0 }, p ).map( v => 360 + v * 300/tool.radius );
        const positions = holes.map( point );
        R.inspector( canvas, G.outline( tool ), positions, state.pens.slice( 0, state.penCount ).map( p => ( { xy: point(p), color:p.color } ) ), state.guides, state.layout );
        choice.replaceChildren( new Option( 'Select a hole', '' ), ...holes.map( ( h, i ) =>
            new Option( ( i+1 ) + ' · ' + h.radius + '% · ' + h.angle + '°', i ) ) );
        const selected = state.layout === 'Custom' ? activePen : holes.findIndex( h => h.angle === pen.angle && h.radius === pen.radius );
        choice.value = selected < 0 ? '' : selected;
        $( 'holeReadout' ).textContent = 'Pen ' + ( activePen+1 ) + ' · ' + pen.radius + '% of local radius · ' + pen.angle + '°';
        function assign ( i )
        {
            if ( state.layout === 'Custom' )
            {
                activePen = i;
                $( 'activePen' ).value = i;
            }
            else Object.assign( pen, holes[i] );
            syncPoints();
            inspect();
            schedule();
        }
        choice.onchange = () => { if ( choice.value ) assign( +choice.value ); };
        canvas.onpointerdown = canvas.onpointermove = e =>
        {
            if ( e.type === 'pointerdown' && e.button !== 0 ) return;
            if ( e.type === 'pointerdown' ) canvas.setPointerCapture( e.pointerId );
            else if ( !canvas.hasPointerCapture( e.pointerId ) ) return;
            const [ x, y ] = local( e, canvas, 720 );
            const distances = positions.map( ( [ a, b ] ) => Math.hypot( x-a, y-b ) );
            const closest = Math.min( ...distances );
            if ( state.layout !== 'Custom' || ( e.type === 'pointerdown' && closest < 20 ) )
                return assign( distances.indexOf( closest ) );
            const angle = Math.atan2( y-360, x-360 );
            pen.angle = +( ( angle * 360/G.TAU + 360 ) % 360 ).toFixed( 2 );
            pen.radius = +Math.min( 100, Math.hypot( x-360, y-360 ) / ( 3 * G.profile( tool.shape, angle, tool ) ) ).toFixed( 2 );
            syncPoints();
            schedule();
        };
    }

    // Camera coordinates are measured in the same 900 units as the paths.
    function local ( e, canvas, size )
    {
        const box = canvas.getBoundingClientRect();
        return [ ( e.clientX-box.left ) * size/box.width, ( e.clientY-box.top ) * size/box.height ];
    }
    function resetCamera ()
    {
        Object.assign( camera, { x:0, y:0, z:1 } );
        $( 'magnification' ).value = '100%';
    }
    function zoomAt ( factor, [ x, y ] = [ 450, 450 ], dx = 0, dy = 0 )
    {
        const z = G.clamp( camera.z * factor, .1, 16 );
        camera.x = x + dx + ( camera.x-x ) * z/camera.z;
        camera.y = y + dy + ( camera.y-y ) * z/camera.z;
        camera.z = z;
        $( 'magnification' ).value = Math.round( z * 100 ) + '%';
        draw();
    }
    const board = $( 'artboard' ), pointers = new Map();
    $( 'larger' ).onclick = () => zoomAt( 1.25 );
    $( 'smaller' ).onclick = () => zoomAt( .8 );
    $( 'home' ).onclick = () => { resetCamera(); draw(); };
    $( 'fit' ).onclick = () =>
    {
        flush();
        let radius = state.showTools ? data.extent * data.scale : 0;
        data.paths.forEach( ( path, i ) =>
        {
            if ( state.pens[i].enabled ) for ( const v of path ) radius = Math.max( radius, Math.abs( v-450 ) + state.pens[i].width/2 );
        } );
        resetCamera();
        zoomAt( radius ? 420 / radius : 1 );
    };
    $( 'full' ).onclick = async () =>
    {
        if ( document.fullscreenElement ) await document.exitFullscreen();
        else await $( 'canvasFrame' ).requestFullscreen();
    };
    $( 'full' ).hidden = !document.fullscreenEnabled;
    document.addEventListener( 'fullscreenchange', () =>
    {
        const active = document.fullscreenElement === $( 'canvasFrame' );
        $( 'full' ).setAttribute( 'aria-pressed', String( active ) );
        $( 'full' ).title = active ? 'Exit fullscreen' : 'Enter fullscreen';
    } );
    board.addEventListener( 'wheel', e =>
    {
        e.preventDefault();
        zoomAt( Math.exp( -e.deltaY * .002 ), local( e, board, 900 ) );
    }, { passive:false } );
    board.onpointerdown = e =>
    {
        if ( e.button !== 0 || pointers.size >= 2 ) return;
        board.setPointerCapture( e.pointerId );
        pointers.set( e.pointerId, local( e, board, 900 ) );
    };
    board.onpointerup = board.onpointercancel = board.onlostpointercapture = e => pointers.delete( e.pointerId );
    board.onpointermove = e =>
    {
        const prev = pointers.get( e.pointerId );
        if ( !prev ) return;
        const next = local( e, board, 900 );
        const other = [ ...pointers.values() ].find( p => p !== prev );
        pointers.set( e.pointerId, next );
        const distance = p => Math.max( 1, Math.hypot( p[0]-other[0], p[1]-other[1] ) );
        const midpoint = p => other ? p.map( ( v, i ) => ( v + other[i] )/2 ) : p;
        const [ x, y ] = midpoint( next ), before = midpoint( prev );
        zoomAt( other ? distance(next)/distance(prev) : 1, before, x-before[0], y-before[1] );
    };
    document.addEventListener( 'keydown', e =>
    {
        if ( gifDialog.open || e.ctrlKey || e.metaKey || e.altKey || $( 'gallery' ).open || e.target.matches( 'input,select,textarea' ) ) return;
        const id = { '+':'larger', '=':'larger', '-':'smaller', '0':'home', f:'fit' }[e.key];
        if ( id ) $( id ).click();
    } );

    $( 'rendererBadge' ).textContent = renderer.kind + ( renderer.gl ? ' · GPU' : ' · fallback' );
    // Function declarations are initialized on entry to their enclosing
    // scope. Arrow functions stored in const bindings become usable only
    // after their initializers run. All helpers are ready at this point.
    const equations=MandalaEquations.mount(()=>({state,data,progress,playing}));
    renderSettings();
    rebuild();
    // The workshop reads the current bindings each time, even after a reset.
    workshop = MandalaLessons.mount( {
        read: () => ( { state, data, progress, playing, renderer, view:exportCamera() } ),
        sources: {applyChange, schedule, rebuild, tick, draw, stop, exportPNG, saveDraft, loadDesign,
            render:R.Renderer.prototype.draw, finishFilter:R.finishFilter, composite:R.composite,
            timing:MandalaGIF.timing, delay:MandalaGIF.delay, encoder:MandalaGIF.encoder, svg:R.svg}
    } );
    workshop.visible( $( 'learn' ).checked );
}
)();
