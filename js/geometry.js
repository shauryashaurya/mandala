// Mandalas separates the mathematical model from the browser interface. app.js
// edits a preset and passes it to build. The renderer receives sampled paths,
// while the overlay asks poses and penPosition for a single instant in time.
//
// This file defines tool profiles, palettes, preset factories and the transforms
// that place each tool relative to its parent. Noncircular profiles approximate
// contact using polar radii. Both drawing layers share the resulting scale.
//
// The wrapper keeps helpers local. It exposes the same API as MandalaGeometry
// in a classic browser script and as module.exports for the Node tests.
//
// (function (root) { ... })(argument) is an immediately invoked function
// expression (IIFE). The first parentheses group a function value. The second
// pair calls it once per script evaluation and binds the argument to root.
// This plain call has undefined as its strict-mode this. Passing root explicitly
// gives the function a publication target independent of how it was called.
( function ( root )
{
    'use strict';

    // One turn in radians. These bindings belong to the wrapper's lexical scope.
    // Exported functions can still resolve TAU after the wrapper returns.
    const TAU = 2 * Math.PI;

    // An expression-bodied arrow returns its expression implicitly. This pure
    // function depends only on its arguments and leaves the caller's state alone.
    const clamp = ( x, a, b ) => Math.max( a, Math.min( b, x ) );

    // Each pair separates a stable machine-readable value from its display label.
    // app.js unpacks these arrays with the destructuring pattern [value, label].
    const shapes = [
        [ 'circle', 'Circle' ],
        [ 'ellipse', 'Ellipse' ],
        [ 'stadium', 'Stadium' ],
        [ 'superellipse', 'Superellipse' ],
        [ 'roundedRect', 'Rounded rectangle' ],
        [ 'triangle', 'Triangle' ],
        [ 'square', 'Square' ],
        [ 'pentagon', 'Pentagon' ],
        [ 'pentagram', 'Pentagram' ],
        [ 'star', 'Star (six-point)' ],
        [ 'hexagon', 'Hexagon' ]
    ];

    // Each entry contains a group, a name and six inks. Array indexing starts
    // at zero, so themes[0][2][i] selects ink i in the first palette.
    // const prevents rebinding themes. Its nested arrays remain mutable.
    const themes = [
        [ 'Complementary', 'Copper & Teal', [ '#bf3814', '#007884', '#f28708', '#003f67', '#7d1926', '#03b4a4' ] ],
        [ 'Complementary', 'Indigo & Gold', [ '#302799', '#e58b00', '#7550eb', '#9f4900', '#10165f', '#fbc12b' ] ],
        [ 'Complementary', 'Plum & Lime', [ '#991573', '#659600', '#e04394', '#304e0c', '#520964', '#a6c616' ] ],
        [ 'Complementary', 'Coral & Cyan', [ '#dc303f', '#008eac', '#ff7448', '#004578', '#961243', '#0bbcb9' ] ],
        [ 'Complementary', 'Violet & Amber', [ '#6621c5', '#ed9204', '#a04ded', '#994600', '#391376', '#fbc431' ] ],
        [ 'Harmonious', 'Forest Mist', [ '#004638', '#79bc21', '#009b83', '#345b08', '#20c386', '#006560' ] ],
        [ 'Harmonious', 'Ocean Glass', [ '#003b8e', '#04b3bc', '#5849d4', '#006971', '#2395f7', '#131959' ] ],
        [ 'Harmonious', 'Ember', [ '#991133', '#ff9613', '#e93825', '#67102b', '#f55574', '#ca4b00' ] ],
        [ 'Harmonious', 'Lavender Dusk', [ '#442086', '#dd58ad', '#6459df', '#902477', '#b199ff', '#361656' ] ],
        [ 'Harmonious', 'Desert Clay', [ '#9d2d1b', '#ed951d', '#ca4250', '#5c2318', '#f5773c', '#a45907' ] ],
        [ 'Triadic', 'Jewel Box', [ '#b20b54', '#008460', '#e59c00', '#6d0f57', '#14bda1', '#b55300' ] ],
        [ 'Triadic', 'Primary Ink', [ '#d21439', '#124ad2', '#edab00', '#8a1238', '#038dc9', '#ef6413' ] ],
        [ 'Triadic', 'Peacock Carnival', [ '#8e18b2', '#008d95', '#f38806', '#481478', '#0abbad', '#ba4806' ] ],
        [ 'Triadic', 'Vintage Circus', [ '#bb2316', '#2545aa', '#85a309', '#f1693b', '#151e69', '#37722b' ] ],
        [ 'Triadic', 'Orchid Garden', [ '#7925bd', '#008558', '#f1730c', '#c448d9', '#014d4a', '#eca820' ] ],

        // Append new palettes to preserve the numeric theme indices in preset().
        // The first three inks are visible together on the classic rosette.
        [ '<3', 'Cherry Bonbon', [ '#d80d43', '#811480', '#ff910c', '#fa4a93', '#821232', '#f4522b' ] ],
        [ '<3', 'Peach Sorbet', [ '#e24b0b', '#b31968', '#f6ac11', '#792172', '#ff8059', '#d92044' ] ],
        [ '<3', 'Violet Macaron', [ '#6821bd', '#f5681d', '#d01273', '#3e1876', '#f9ae17', '#b346eb' ] ]
    ];

    // Primaries alternate hue and value in the swatches. Keep a gradient
    // within one hue family so its RGB midpoint retains chroma.
    function assignInk(pen,theme,i){
        const ink=themes[theme][2][i];
        const rgb=ink.slice(1).match(/../g).map(v=>parseInt(v,16));
        const lo=Math.min(...rgb), hi=Math.max(...rgb);
        const peak=hi<180?239:hi>220?158:245;
        const direction=i%2?1:2;
        pen.color=ink;
        pen.color2='#'+rgb.map((v,j)=>{
            const neighbour=rgb[(j+direction)%3];
            const channel=(.8*v+.2*neighbour-lo)/(hi-lo);
            return Math.round(8+channel*(peak-8)).toString(16).padStart(2,'0');
        }).join('');
        return pen;
    }

    // Default arguments apply when omitted or explicitly undefined. Parentheses
    // around the object tell the arrow to return a literal instead of opening
    // a statement block. Property shorthand radius means radius: radius.
    const makeTool = ( radius, shape = 'circle', side = 'inside', rate = 1 ) => (
        {
            radius,
            shape,
            side,
            rate,
            phase: 0,
            eccentricity: .65,
            aspect: .6,
            exponent: 4,
            teeth: Math.round( radius / 3 )
        }
    );

    // A factory evaluates its object literal on every call. Two pens can start
    // with identical field values and still be edited independently.
    const makePen = ( i ) => assignInk(
        {
            enabled: true,
            angle: i * 120,
            radius: 78,
            width: 1.55,
            opacity: 0.93,
            dash: 'solid',
            shade: 'solid',
            fadeMode:'none',widthMode:'none',fadeMin:5,widthMin:12,waves:6,trail:20,reach:320,reverse:false
        }
    , 0, i );

    // Construct a fresh model for each reset. The local binding s is constant,
    // but assignments such as s.tools = [...] replace properties on the object.
    // No previous preset shares this model's mutable tools or pens.
    function preset ( name = 'classic' )
    {
        // Array.from reads length from an array-like object and calls the mapper
        // for every index. The unused first parameter is conventionally named _.
        // Array(6).fill(makePen(0)) would share one reference across all slots.
        const s =
        {
            preset: name,
            tools: [ makeTool( 150 ), makeTool( 60 ) ],
            pens: Array.from(
                {
                    length: 6
                },
                ( _, i ) => makePen( i )
            ),
            penCount: 3,
            theme: 0,
            turns: 2,
            layout: 'Classic spiral',
            holeCount: 24,
            guides: true,
            samplesPerTurn: 850,
            duration: 12,
            zoom: 90,
            showTools: true,
            showHoles: true,
            showEducation: true,
            bg: '#f8f5ef',
            checker: false,
            exportSize: 1800,
            exportTools: false,
            exportArea: 'full',
            gifTransparent: false,
            smoothing: 0, smoothStrength:1, effectsEnabled:true, gifPause:0,
            links: {mode:'trace',gap:15,instants:360,bend:0,detail:12,midpoint:false,fade:false,tail:60},
            cycleColors: false,
            finish: {shadow:0,blur:0,glow:0}
        };

        // Strict equality compares the preset key without type conversion.
        // The classic preset keeps the defaults. Each alternative replaces
        // the tool chain and specifies its pen count, turns and palette.
        if ( name === 'orbit' )
        {
            s.tools = [
                makeTool( 150 ),
                makeTool( 50, 'circle', 'outside' ),
                makeTool( 24, 'circle', 'outside', -1 )
            ];
            s.penCount = 4;
            s.turns = 6;
            s.theme = 6;
        }

        if ( name === 'triangle' )
        {
            s.tools = [
                makeTool( 180, 'triangle' ),
                makeTool( 72, 'triangle' )
            ];
            s.penCount = 3;
            s.turns = 4;
            s.theme = 7;
        }

        if ( name === 'star' )
        {
            s.tools = [
                makeTool( 156, 'pentagram' ),
                makeTool( 52, 'star', 'outside' )
            ];
            s.penCount = 5;
            s.turns = 4;
            s.theme = 10;
        }

        if ( name === 'rectangle' )
        {
            s.tools = [
                makeTool( 170, 'roundedRect' ),
                makeTool( 68, 'roundedRect' ),
                makeTool( 28, 'circle', 'inside', -1 )
            ];
            s.penCount = 2;
            s.turns = 8;
            s.theme = 5;
        }

        if ( name === 'cascade' )
        {
            s.tools = [
                makeTool( 180 ),
                makeTool( 90 ),
                makeTool( 45, 'pentagon' ),
                makeTool( 24, 'triangle', 'outside' ),
                makeTool( 12, 'circle', 'inside', -1 )
            ];
            s.penCount = 6;
            s.turns = 8;
            s.theme = 12;
        }

        // forEach calls the arrow synchronously with the element and index.
        // The callback closes over s. Its p parameter refers to the actual pen,
        // so property writes persist even though forEach ignores return values.
        s.pens.forEach( ( p, i ) =>
        {
            p.angle = i * 360 / s.penCount;
            assignInk(p,s.theme,i);
            p.radius = i % 2 === 0 ? 78 : 58;
        }
        );

        return s;
    }

    // Return the distance from the origin to the outline along angle a, as a
    // fraction of the circumradius. The caller supplies the physical scale.
    function profile ( shape, a, tool = {} )
    {
        const x = Math.abs( Math.cos( a ) ), y = Math.abs( Math.sin( a ) );
        const b = tool.aspect ?? .6;
        if ( shape === 'ellipse' )
            return 1 / Math.hypot( x, y / Math.sqrt( 1 - ( tool.eccentricity ?? .65 ) ** 2 ) );
        if ( shape === 'stadium' )
        {
            // Hit the straight side first, or intersect the round end cap.
            const c = 1 - b;
            return y * c >= x * b ? b / y : c * x + Math.sqrt( Math.max( 0, b*b - c*c*y*y ) );
        }
        if ( shape === 'superellipse' )
        {
            const n = tool.exponent ?? 4;
            return ( x ** n + ( y / b ) ** n ) ** ( -1 / n );
        }
        // Early returns finish this call before evaluating the polygon formula.
        if ( shape === 'circle' )
        {
            return 1;
        }

        if ( shape === 'roundedRect' )
        {
            // This block has its own n. The n below belongs to the enclosing
            // function body. Absolute values give all four quadrants symmetry.
            const n = 5;
            return 1 / Math.pow(
                Math.pow( Math.abs( Math.cos( a ) ), n )
                + Math.pow( Math.abs( Math.sin( a ) ), n ),
                1 / n
            ) / Math.pow( 2, 0.5 - 1 / n );
        }

        // Conditional expressions evaluate only the selected branch. A star
        // alternates outer and inner vertices, giving two edges per point.
        const star = shape === 'pentagram' || shape === 'star';
        const n = shape === 'triangle' ? 3
            : shape === 'square' ? 4
            : shape === 'pentagon' ? 5
            : shape === 'hexagon' ? 6
            : shape === 'pentagram' ? 10
            : 12;

        // JavaScript % computes a signed remainder. Adding a turn and taking
        // the remainder again maps negative angles into the same revolution.
        const step = TAU / n;
        const v = ( ( a + Math.PI / 2 ) % TAU + TAU ) % TAU;
        const j = Math.floor( v / step );
        const d = v - j * step;

        // && short-circuits for regular polygons. For a star the remainder
        // alternates between zero (falsy) and one (truthy) at adjacent vertices.
        const r1 = star && j % 2 ? 0.48 : 1;
        const r2 = star && ( j + 1 ) % 2 ? 0.48 : 1;

        // Intersect the ray with the edge joining the two bounding vertices.
        return ( r1 * r2 * Math.sin( step ) )
            / ( r2 * Math.sin( step - d ) + r1 * Math.sin( d ) );
    }

    // Compute world positions and orientations in parent-to-child order.
    // A circular pair uses ideal rolling equations. For other profiles the
    // center distance is a visual approximation of contact between outlines.
    function poses ( s, theta )
    {
        // The origin anchors the first tool. Convert the UI's degrees to the
        // radians expected by Math.sin and Math.cos.
        const out = [
            {
                x: 0,
                y: 0,
                a: s.tools[ 0 ].phase * Math.PI / 180
            }
        ];

        // Each iteration needs the previous result. push appends a new pose to
        // this call's output array without writing into the input tool objects.
        for ( let j = 1; j < s.tools.length; j++ )
        {
            const p = out[ j - 1 ];
            const parent = s.tools[ j - 1 ];
            const child = s.tools[ j ];
            const inside = child.side === 'inside';
            const q = theta * child.rate + child.phase * Math.PI / 180;

            // Add the parent's orientation to move from local to world angles.
            const a = p.a + q;
            const ideal = inside ? parent.radius - child.radius : parent.radius + child.radius;
            const spin = p.a + ( inside ? -1 : 1 ) * ( ideal / child.radius ) * q;

            const pr = parent.radius * profile( parent.shape, q, parent );
            const cr = child.radius * profile( child.shape, a - spin + Math.PI, child );
            const distance = inside ? pr - cr : pr + cr;

            out.push(
                {
                    x: p.x + distance * Math.cos( a ),
                    y: p.y + distance * Math.sin( a ),
                    a: spin
                }
            );
        }

        return out;
    }

    // Rotate a local hole offset with the final tool, then translate it by the
    // tool center. Returning [x, y] lets callers unpack both numbers at once.
    function penPosition ( s, pose, p )
    {
        const a = p.angle * Math.PI / 180;
        const tool = s.tools[ s.tools.length - 1 ];
        const r = tool.radius * p.radius / 100 * profile( tool.shape, a, tool );

        return [
            pose.x + r * Math.cos( pose.a + a ),
            pose.y + r * Math.sin( pose.a + a )
        ];
    }

    // Sample the trajectories first and scale them in a second pass. Every
    // animation frame then uses the same bounds, even at partial progress.
    // One drive turn is the input angle used by the drawing machine.
    // The polar rose sometimes closes after only half a turn.
    function roseTurns(p){
        const g=gcd(p.n,p.d), d=p.d/g;
        return d*(p.n/g%2 && d%2 ? .5 : 1);
    }
    function revolutions(s){
        const p=s.params;
        switch(s.system){
            case 'guilloche':return p.passes;
            case 'rhodonea':return roseTurns(p)*s.turns;
            case 'phyllotaxis':return (p.seeds-1)*p.angle/360;
            case 'orbital':return Math.abs(s.bodies[0].rate)*p.span;
            case 'attractor':return p.steps/1000;
            case 'hypercube':return p.dimensions;
            default:return s.turns;
        }
    }

    // A triangular moving average rounds abrupt changes of direction. Wrap only
    // closed samples, keeping both endpoints of open drawings anchored.
    function smooth(path,passes,closed,strength=1){
        const n=path.length/2-1;
        if(!passes||!strength||n<2)return;
        const temp=new Float32Array(path.length);
        // A triangular kernel of radius one is the original 1:2:1 pass.
        const radius=Math.min(strength,n-1), weight=(radius+1)**2;
        for(let k=0;k<passes;k++){
            temp.set(path);
            for(let i=closed?0:1;i<n;i++){
                let x=0,y=0;
                for(let d=-radius;d<=radius;d++){
                    const j=closed?(i+d+n)%n:clamp(i+d,0,n);
                    const w=radius+1-Math.abs(d);
                    x+=w*temp[2*j];
                    y+=w*temp[2*j+1];
                }
                path[2*i]=x/weight;
                path[2*i+1]=y/weight;
            }
            if(closed)path.set(path.subarray(0,2),2*n);
        }
    }
    function sample(path,u){
        const n=path.length/2-1, x=clamp(u,0,1)*n;
        const i=Math.min(n-1,Math.floor(x)), f=x-i;
        return [0,1].map(j=>(1-f)*path[2*i+j]+f*path[2*i+2+j]);
    }

    function spiroLinks(s,data,closed){
        const p=s.links, active=data.inks.flatMap((pen,i)=>pen.enabled?[i]:[]);
        const between=p.mode==='pens' && active.length>1;
        const gap=between?0:p.gap/100;
        const span=closed?1:1-gap;
        const count=p.instants, extra=p.midpoint?2:0;
        const detail=p.bend?Math.min(p.detail,Math.floor(60000/count)-1-extra):1;
        const stride=detail+1+extra, ranges=[];
        for(let k=0;k<count;k++){
            ranges.push({start:k*stride,size:detail+1,k,type:'stroke'});
            if(extra)ranges.push({start:k*stride+detail+1,size:2,k,type:'midpoint'});
        }
        const source=data.paths;
        const targets=source.map((_,i)=>between?active[active.indexOf(i)+1]:i);
        const paths=source.map((path,i)=>{
            const out=new Float32Array(2*stride*count);
            if(!data.inks[i].enabled || targets[i]===undefined){
                data.inks[i].enabled=false;
                return out;
            }
            const chord=u=>{
                const t=u*span, v=t+gap;
                return orbits.connection(sample(path,t),sample(source[targets[i]],v>1&&closed?v-1:v),p.bend);
            };
            for(let k=0;k<count;k++){
                const c=chord(k/count);
                let j=2*k*stride;
                for(let q=0;q<=detail;q++){
                    out.set(orbits.evaluate(c,q/detail),j);
                    j+=2;
                }
                if(extra){
                    for(const {a,b} of [c,chord((k+1)/count)]){
                        out[j++]=(a[0]+b[0])/2;
                        out[j++]=(a[1]+b[1])/2;
                    }
                }
            }
            return out;
        });
        data.link={between,span,gap,targets,source,sourceSteps:data.steps};
        data.paths=paths;
        data.steps=count;
        data.strokes={count,detail,ranges,per:extra?2:1,tail:p.fade?Math.min(count,p.tail):0};
    }

    function build(s,mechanism=rolling){
        const data=s.system==='orbital'?orbits.build(s):s.system?buildSystem(s):buildSpiro(s,mechanism);
        // Renderer-only ink metadata never enters the editable settings.
        data.inks=s.pens.slice(0,s.penCount).map(p=>({...p}));
        if(!s.system){
            const closed=data.paths.map(path=>Math.hypot(path[0]-path.at(-2),path[1]-path.at(-1))<.001);
            data.paths.forEach((path,i)=>smooth(path,s.smoothing,closed[i],s.smoothStrength));
            if(s.links.mode!=='trace')spiroLinks(s,data,closed.every((v,i)=>v||!data.inks[i].enabled));
        }
        data.revolutions=revolutions(s)*(data.link?.span??1);
        data.inks.forEach(p=>p.turnCount=data.revolutions);
        if(s.cycleColors){
            data.inks.forEach((pen,i)=>{
                pen.cycle=Array.from({length:6},(_,k)=>s.pens[(i+k)%6].color);
                pen.secondary=Array.from({length:6},(_,k)=>s.pens[(i+k)%6].color2);
                pen.revolutions=data.revolutions;
            });
        }
        return data;
    }

    function buildSpiro ( s, mechanism )
    {
        if ( s.system === 'orbital' ) return orbits.build(s);
        if ( s.system ) return buildSystem( s );
        const steps = Math.min( 60000, Math.max( 2, Math.ceil( s.turns * s.samplesPerTurn ) ) );

        // slice copies the selected references. map allocates an independent
        // typed array per pen. Assigning a JavaScript Number to a Float32Array
        // rounds it to single precision. Each point occupies two adjacent slots.
        const pens = s.pens.slice( 0, s.penCount );
        const paths = pens.map( () => new Float32Array( ( steps + 1 ) * 2 ) );
        let extent = 1;
        const bounds = s.tools.map( t => t.radius * ( t.shape === 'superellipse' ? Math.hypot( 1, t.aspect ) : 1 ) );

        // Include both endpoints. Sharing one pose calculation among the pens
        // avoids repeating the entire chain for each hole at this angle.
        for ( let i = 0; i <= steps; i++ )
        {
            const t = TAU * s.turns * i / steps;
            const ps = mechanism.poses( s, t );
            const last = ps.at( -1 );

            for ( let j = 0; j < ps.length; j++ )
            {
                extent = Math.max(
                    extent,
                    Math.abs( ps[ j ].x ) + bounds[ j ],
                    Math.abs( ps[ j ].y ) + bounds[ j ]
                );
            }

            // j comes from forEach. The arrow resolves i and last in the current
            // iteration's lexical environment and extent in the enclosing call.
            pens.forEach( ( p, j ) =>
            {
                const [ x, y ] = mechanism.penPosition( s, last, p );
                paths[ j ][ i * 2 ] = x;
                paths[ j ][ i * 2 + 1 ] = y;

                if ( p.enabled )
                {
                    extent = Math.max( extent, Math.abs( x ), Math.abs( y ) );
                }
            }
            );
        }

        // for...of yields each typed array itself. Rewrite its coordinates in
        // place, centering both axes at 450 in the 900-unit drawing domain.
        const scale = 4.0 * s.zoom / extent;
        for ( const path of paths )
        {
            for ( let i = 0; i < path.length; i++ )
            {
                path[ i ] = 450 + path[ i ] * scale;
            }
        }

        // Keep the opening parenthesis on the return line. A newline immediately
        // after return would trigger automatic semicolon insertion and yield undefined.
        return (
            {
                paths,
                mechanism,
                steps,
                scale,
                extent
            }
        );
    }

    // Reduce the tooth counts. After r/g orbits both terms of the
    // trochoid have completed whole turns, including for outside rolling.
    function gcd ( a, b )
    {
        return b ? gcd( b, a % b ) : a;
    }

    function cycle ( ring, wheel )
    {
        const g = gcd( ring, wheel );
        return { symmetry: ring / g, turns: wheel / g };
    }

    const layouts = [ 'Classic spiral', 'Radial', 'Concentric', 'Golden spiral',
        'Sunflower', 'Geometric', 'Symmetric', 'Custom' ];

    // Radius is a percentage of the local boundary, even for oval carriers.
    function holes ( s )
    {
        if ( s.layout === 'Custom' ) return s.pens.slice( 0, s.penCount );
        const n = s.holeCount;
        return Array.from( { length: n }, ( _, i ) =>
        {
            const u = i / ( n - 1 );
            let angle = 540 * u, radius = 91 - 78 * u;
            switch ( s.layout )
            {
                case 'Radial': angle = 0; break;
                case 'Concentric':
                    angle = ( i % 8 ) * 45;
                    radius = 90 * ( 1 - Math.floor( i / 8 ) / Math.ceil( n / 8 ) );
                    break;
                case 'Golden spiral': radius = 91 / ( ( 1 + Math.sqrt( 5 ) ) / 2 ) ** ( 4 * u ); angle = 360 * u; break;
                case 'Sunflower': radius = 92 * Math.sqrt( ( i + 1 ) / n ); angle = i * 180 * ( 3 - Math.sqrt( 5 ) ); break;
                case 'Geometric': radius = 92 * .14 ** u; angle = i * 60; break;
                case 'Symmetric': radius = 80; angle = i * 360 / n; break;
            }
            return { angle: +( angle % 360 ).toFixed( 2 ), radius: +radius.toFixed( 2 ) };
        } );
    }

    // Each pair is a reduced symmetry/order ratio. Multiplying both
    // counts by the same integer preserves the pattern at a common pitch.
    const families = [
        [ 'Botanical', '5/2 7/3 8/3 9/4 11/5 13/6', 92, 3, 5 ],
        [ 'Rosettes', '6/1 8/5 10/3 12/5 14/5 16/7', 76, 3, 0 ],
        [ 'Lace', '17/8 19/7 23/9 25/11 29/13 32/15', 83, 2, 8 ],
        [ 'Celestial', '3/2 5/3 7/4 9/5 11/7 13/8', 88, 2, 10 ],
        [ 'Guilloché', '13/3 17/4 19/5 23/5 27/7 31/8', 68, 5, 6 ],
        [ 'Minimal', '3/1 4/1 5/1 7/2 9/2 11/3', 70, 1, 3 ]
    ];
    const gallery = families.flatMap( ( [ family, pairs, depth, count, theme ], row ) =>
        pairs.split( ' ' ).map( ( pair, i ) =>
        {
            const [ symmetry, turns ] = pair.split( '/' ).map( Number );
            const factor = Math.floor( 96 / symmetry );
            return { family, ring: symmetry * factor, wheel: turns * factor,
                depth, count, theme: ( theme + i ) % 15, openness: row === 4 ? 15 : 60,
                side: row === 3 ? 'outside' : 'inside' };
        } ) );

    // Featured designs stay available alongside 18 studies for each
    // profile and chain length. Store recipes only, never hundreds of paths.
    const collections = [
        { name: 'Featured', items: gallery },
        ...shapes.map( ( [ shape, name ] ) => ( {
            name, items: Array.from( { length: 18 }, ( _, i ) => ( {
                family: name, shape, index: i, count: 2
            } ) )
        } ) ),
        ...[ 3, 4, 5 ].map( count => ( {
            name: count + ' tools', items: Array.from( { length: 18 }, ( _, i ) => ( {
                family: count + ' tools', count, index: i
            } ) )
        } ) )
    ];

    function study ( recipe )
    {
        const { shape, count, index: i } = recipe;
        const s = preset();
        s.theme = ( i * 7 + count ) % 15;
        s.penCount = 1 + ( i + Math.floor( i/6 ) ) % 3;
        s.showTools = false;
        s.zoom = 100;
        s.layout = 'Custom';
        if ( shape )
        {
            // The selected profile is the track, the wheel, or both.
            // A common scale preserves the ratio even in the stylized model.
            const [ n,d ] = [ [5,2],[7,3],[8,3],[9,4],[12,5],[13,4],
                [5,3],[7,2],[9,5],[11,4],[13,6],[16,5],
                [6,1],[8,5],[10,3],[11,5],[14,5],[17,7] ][i];
            const scale = Math.floor( 192/n );
            s.tools = [ makeTool( n*scale, i < 6 ? 'circle' : shape ),
                makeTool( d*scale, i >= 6 && i < 12 ? 'circle' : shape, i%3 === 2 ? 'outside' : 'inside' ) ];
            s.turns = d;
        }
        else
        {
            // A reduced n/d first pair repeats after d turns. All later
            // wheels halve their parent's radius and use integer rates, so
            // their local motion closes over the same interval.
            const [ n,d ] = [ [5,2],[7,3],[8,5],[9,4],[11,5],[13,6],
                [5,3],[7,4],[8,3],[11,4],[13,5],[17,8],
                [5,2],[7,3],[9,4],[11,5],[13,6],[15,7] ][i];
            const scale = 8 * Math.floor( 30/n );
            s.tools = [ makeTool( n*scale ) ];
            for ( let j = 1; j < count; j++ )
            {
                const radius = j === 1 ? d*scale : s.tools.at(-1).radius/2;
                const profile = i >= 12 && j === 1 ? [ 'ellipse','triangle','square','pentagon','hexagon','superellipse' ][i-12] : 'circle';
                const outside = j === 1 ? i >= 6 && i < 12 : ( i+j ) % 4 === 0;
                // Opposing directions separate the secondary loops.
                const rate = j === 1 ? 1 : ( j%2 ? 1 : -1 ) * ( i%3 + 2 );
                s.tools.push( makeTool( radius, profile, outside ? 'outside' : 'inside', rate ) );
            }
            s.turns = d;
            s.samplesPerTurn = 1200;
        }
        s.tools.forEach( ( t,j ) =>
        {
            t.phase = ( i * 17 + j*31 ) % 360;
            t.teeth = Math.max( 6, t.teeth );
            t.eccentricity = +( .4 + .1 * ( i%6 ) ).toFixed(2);
            t.aspect = +( .4 + .08 * ( i%6 ) ).toFixed(2);
            t.exponent = 3 + i%7;
        } );
        s.pens.forEach( ( p,j ) =>
        {
            p.angle = ( i*23 + j*47 ) % 360;
            p.radius = 94 - i%4*6 - j*12;
            assignInk(p,s.theme,j);
            p.width = i%3 === 0 ? 2 : 1.25;
        } );
        return s;
    }

    function design ( recipe )
    {
        if ( recipe.index !== undefined ) return study( recipe );
        const { ring, wheel, depth, count, theme, openness, side } = recipe;
        const s = preset();
        const { turns, symmetry } = cycle( ring, wheel );
        s.tools = [ ring, wheel ].map( n => ( { ...makeTool( n * 2 ), teeth: n } ) );
        s.tools[ 1 ].side = side;
        Object.assign( s, { guided: true, recipe: { ...recipe }, turns, theme,
            penCount: count, showTools: false, layout: 'Custom', zoom: 100 } );
        s.pens.forEach( ( p, i ) =>
        {
            const u = i / Math.max( 1, count - 1 );
            p.radius = +clamp( depth * ( 1 - u * openness / 120 ), 5, 98 ).toFixed( 2 );
            p.angle = +( u * 160 / symmetry ).toFixed( 2 );
            p.width = symmetry >= 17 || count >= 4 ? 1 : 1.75;
            assignInk(p,theme,i);
        } );
        return s;
    }

    // Use exactly one tooth period per pitch, including small wheels.
    function outline ( t )
    {
        const period = 2 * Math.ceil( 90 / t.teeth ) + 2;
        const n = period * t.teeth;
        return Array.from( { length: n }, ( _, i ) =>
        {
            const a = TAU * i / n;
            const r = profile( t.shape, a, t ) * ( i % period < period / 2 ? 1 : .955 );
            return [ r * Math.cos( a ), r * Math.sin( a ) ];
        } );
    }

    // Shorthand properties publish function references without calling them.
    // A caller can detach build from api because it reads s and lexical bindings
    // and never looks up any data through this.
    // Each row supplies a starting point in the same order as its controls.
    // Angles in the interface use degrees. The sampler works in radians.
    const crankFields = [
        [ 'left', 'Left crank radius', 8, 55 ],
        [ 'right', 'Right crank radius', 8, 55 ],
        [ 'arm', 'Arm length', 135, 210 ],
        [ 'a', 'Left crank rate', 1, 24 ],
        [ 'b', 'Right crank rate', -24, 24 ],
        [ 'phase', 'Right crank phase (°)', 0, 360 ]
    ];
    const frequencies = [
        [ 'a', 'Horizontal frequency', 1, 20 ],
        [ 'b', 'Vertical frequency', 1, 20 ],
        [ 'phase', 'Phase difference (°)', 0, 360 ],
        [ 'height', 'Vertical amplitude (%)', 25, 150 ]
    ];
    // Advance each autonomous flow in order. Reuse its samples for scrubbing.
    const flows=[
        {
            name:'Lorenz', h:.006, start:[1,1,1],
            fields:[['a','σ · coupling',7,15,.1],['b','ρ · forcing',20,45,.1],['c','β · damping',1.8,4,.0001]],
            derivative:([x,y,z],{a,b,c})=>[a*(y-x),x*(b-z)-y,x*y-c*z],
            equations:['dx/dt = $a · (y−x)','dy/dt = x · ($b−z) − y','dz/dt = x · y − $c · z']
        },{
            name:'Rössler', h:.02, start:[.1,0,0],
            fields:[['a','a · spiral growth',.1,.22,.001],['b','b · vertical input',.15,.4,.01],['c','c · folding',4,8,.1]],
            derivative:([x,y,z],{a,b,c})=>[-y-z,x+a*y,b+z*(x-c)],
            equations:['dx/dt = −y−z','dy/dt = x + $a · y','dz/dt = $b + z · (x−$c)']
        },{
            name:'Thomas', h:.08, start:[1.1,1.9,.3],
            fields:[['a','b · damping',.15,.3,.0001]],
            derivative:([x,y,z],{a})=>[Math.sin(y)-a*x,Math.sin(z)-a*y,Math.sin(x)-a*z],
            equations:['dx/dt = sin(y) − $a · x','dy/dt = sin(z) − $a · y','dz/dt = sin(x) − $a · z']
        },{
            name:'Aizawa', h:.014, start:[.1,0,0],
            fields:[['a','a · growth',.8,1.05,.01],['b','b · damping',.6,.85,.01],
                ['c','c · vertical input',.5,.75,.01],['d','d · rotation',2,5,.05],
                ['e','e · coupling',.1,.4,.01],['f','f · asymmetry',0,.2,.01]],
            derivative:([x,y,z],{a,b,c,d,e,f})=>[(z-b)*x-d*y,d*x+(z-b)*y,c+a*z-z**3/3-(x*x+y*y)*(1+e*z)+f*z*x**3],
            equations:['dx/dt = (z−$b) · x − $d · y','dy/dt = $d · x + (z−$b) · y','dz/dt = $c + $a · z − z³/3 − (x²+y²) · (1+$e · z) + $f · z · x³']
        },{
            name:'Halvorsen', h:.006, start:[-.48,-.48,-.1],
            fields:[['a','a · damping',1.25,1.9,.01]],
            derivative:([x,y,z],{a})=>[-a*x-4*y-4*z-y*y,-a*y-4*z-4*x-z*z,-a*z-4*x-4*y-x*x],
            equations:['dx/dt = −$a · x − 4 · y − 4 · z − y²','dy/dt = −$a · y − 4 · z − 4 · x − z²','dz/dt = −$a · z − 4 · x − 4 · y − x²']
        },{
            name:'Chen', h:.003, start:[-9,-5,14],
            fields:[['a','a · coupling',30,40,.1],['b','b · damping',2,4,.01],['c','c · growth',24,30,.1]],
            derivative:([x,y,z],{a,b,c})=>[a*(y-x),(c-a)*x-x*z+c*y,x*y-b*z],
            equations:['dx/dt = $a · (y−x)','dy/dt = ($c−$a) · x − x · z + $c · y','dz/dt = x · y − $b · z']
        }
    ];
    const attractorSpec={
        name:'Attractors',
        hint:'Choose a flow in Starting point. Discard the initial transient, then rotate the projection. Some coefficients produce a repeating orbit or a fixed point.',
        fields:[['steps','Integration steps',1000,60000,100],['discard','Discard initial steps',0,5000,50],
            ['yaw','View rotation (°)',-180,180],['pitch','View tilt (°)',-90,90]],
        examples:[
            ['Lorenz · Butterfly',13000,1000,0,90,10,28,2.6667],
            ['Lorenz · Twin scrolls',16000,800,38,62,10,35,2.9],
            ['Rössler · Ribbon',18000,1200,0,20,.2,.2,5.7],
            ['Rössler · Fold',22000,1600,-30,66,.19,.2,6.2],
            ['Thomas · Lattice',20000,800,45,35,.2082],
            ['Thomas · Drift',24000,1000,-22,62,.185],
            ['Aizawa · Shell',18000,800,0,45,.95,.7,.6,3.5,.25,.1],
            ['Aizawa · Vortex',16000,600,25,6,.95,.7,.6,3.5,.25,.1],
            ['Halvorsen · Pinwheel',18000,900,45,35,1.4],
            ['Halvorsen · Arch',14000,600,0,75,1.4],
            ['Chen · Wings',20000,1000,0,90,35,3,28],
            ['Chen · Double scroll',17000,750,-35,50,35,3,28]
        ]
    };
    const flowFor=example=>flows[Math.floor(example/2)];
    function systemFields(system,example){
        const fields=systems[system].fields;
        return system==='attractor'?[...fields,...flowFor(example).fields]:fields;
    }
    function integrate(point,p,flow){
        const {h,derivative:f}=flow;
        const offset=(k,s)=>point.map((v,i)=>v+s*k[i]);
        const a=f(point,p), b=f(offset(a,h/2),p), c=f(offset(b,h/2),p), d=f(offset(c,h),p);
        return point.map((v,i)=>v+h*(a[i]+2*b[i]+2*c[i]+d[i])/6);
    }
    function trajectory(s){
        const p=s.params, flow=flowFor(s.example);
        let xyz=flow.start;
        const yaw=radians(p.yaw), pitch=radians(p.pitch);
        const points=[], min=[Infinity,Infinity], max=[-Infinity,-Infinity];
        for(let i=-p.discard;i<=p.steps;i++){
            if(i!==-p.discard)xyz=integrate(xyz,p,flow);
            if(xyz.some(v=>!Number.isFinite(v)||Math.abs(v)>1e5))break;
            if(i<0)continue;
            const [x,y]=rotate(xyz,yaw);
            const xy=[x,y*Math.cos(pitch)-xyz[2]*Math.sin(pitch)];
            points.push(xy);
            for(let j=0;j<2;j++){
                min[j]=Math.min(min[j],xy[j]);
                max[j]=Math.max(max[j],xy[j]);
            }
        }
        const truncated=points.length!==p.steps+1;
        if(points.length<2)return {points:[[0,0],[0,0]],center:[0,0],truncated:true};
        const center=min.map((v,j)=>(v+max[j])/2);
        for(const xy of points){xy[0]-=center[0];xy[1]-=center[1]}
        return {points,center,truncated};
    }

    const cubeSpec={
        name:'Hypercube projections',
        hint:'Each extra dimension doubles the vertices. Start with a radial view, then rotate a coordinate plane. For nested cubes, reduce the last axis and raise perspective.',
        fields:[['dimensions','Dimensions',3,10],['spin','First and last axes (°)',-180,180],
            ['tilt','Second and third axes (°)',-180,180],['depth','Perspective (%)',0,65],
            ['last','Last axis length (%)',0,150],['angle','Page rotation (°)',-180,180]],
        examples:[
            ['4D · Tesseract',4,0,0,0,100,0],
            ['5D · Penteract',5,0,0,0,100,0],
            ['3D · Cube',3,0,0,0,100,0],
            ['4D · Nested cubes',4,0,15,38,0,0],
            ['6D · Hexeract',6,0,0,0,100,0],
            ['7D · Seven axes',7,0,0,0,100,0],
            ['8D · Eight axes',8,0,0,0,100,0],
            ['9D · Nine axes',9,0,0,0,100,0],
            ['10D · Ten axes',10,0,0,0,100,0],
            ['5D · Folded star',5,28,-18,21,75,12]
        ]
    };

    // One bit per coordinate. Flipping one bit joins adjacent corners.
    // Visit only the zero end of that bit so each edge appears exactly once.
    function buildCube(s){
        const p=s.params, n=p.dimensions, count=1<<n;
        const axes=Array.from({length:n},(_,i)=>{
            const angle=radians(p.angle)+Math.PI*i/n;
            const length=i===n-1?p.last/100:1;
            return [length*Math.cos(angle),length*Math.sin(angle)];
        });
        const vertices=Array.from({length:count},(_,mask)=>{
            const v=axes.map((_,i)=>mask&(1<<i)?1:-1);
            [v[0],v[n-1]]=rotate([v[0],v[n-1]],radians(p.spin));
            [v[1],v[2]]=rotate([v[1],v[2]],radians(p.tilt));
            // The final coordinate has magnitude at most sqrt(2) after spin.
            // In 3D the second rotation can raise that bound to sqrt(3).
            const divisor=1-p.depth/100*v[n-1]/Math.sqrt(n===3?3:2);
            return [0,1].map(d=>axes.reduce((sum,a,i)=>sum+a[d]*v[i],0)/divisor);
        });
        const ranges=[];
        for(let axis=0;axis<n;axis++){
            const bit=1<<axis;
            for(let a=0;a<count;a++)if(!(a&bit)){
                const k=ranges.length;
                ranges.push({k,start:2*k,size:2,a,b:a|bit,axis});
            }
        }
        const steps=ranges.length;
        const extent=Math.max(...vertices.map(([x,y])=>Math.hypot(x,y)));
        const scale=4*s.zoom/extent;
        const paths=s.pens.slice(0,s.penCount).map(pen=>{
            const points=vertices.map(v=>transformed(v,pen).map(x=>450+x*scale));
            const path=new Float32Array(steps*4);
            for(const {k,a,b} of ranges){
                path.set(points[a],4*k);
                path.set(points[b],4*k+2);
            }
            return path;
        });
        return {paths,scale,extent,steps,cube:{vertices},strokes:{count:steps,detail:1,per:1,tail:0,ranges}};
    }

    const orbits = typeof module !== 'undefined' && module.exports ? require('./orbits.js') : root.MandalaOrbits;
    const systems = {
        orbital: orbits.spec,
        attractor: attractorSpec,
        hypercube:cubeSpec,
        pintograph: {
            name: 'Pintograph', fields: crankFields,
            hint: 'Two crank pins move the ends of equal arms. Their intersection carries the pen. Reverse the right crank with a negative rate.',
            examples: [
                [ 'Shuttle', 43,38,142,5,-7,35 ], [ 'Basket', 50,45,155,8,11,90 ],
                [ 'Clover', 42,40,136,3,-4,18 ], [ 'Ribbon', 52,25,145,7,3,135 ],
                [ 'Woven fan', 46,50,170,13,-17,67 ], [ 'Knot', 38,48,138,4,5,80 ]
            ]
        },
        rotary: {
            name: 'Rotary pintograph', fields: [ ...crankFields, [ 'paper', 'Paper rotation rate', -24, 24 ] ],
            hint: 'The linkage moves above rotating paper. Set the paper rate to zero to compare with a stationary sheet.',
            examples: [
                [ 'Compass', 44,41,140,7,-7,42,1 ], [ 'Filigree', 48,28,146,11,11,95,3 ],
                [ 'Aster', 36,45,138,5,-5,145,2 ], [ 'Orbit', 50,25,155,9,3,30,1 ],
                [ 'Spindle', 44,40,145,13,-13,8,4 ], [ 'Corona', 45,35,154,8,8,45,-3 ]
            ]
        },
        harmonograph: {
            name: 'Harmonograph', turns: 32,
            fields: [ ...frequencies, [ 'detune', 'Vertical detuning', -.2,.2,.001 ],
                [ 'decay', 'Damping per cycle', 0,.2,.001 ],
                [ 'swing', 'Secondary swing (%)', 0,50 ] ],
            hint: 'Damping reduces the amplitude over time. Small differences in frequency gradually shift the crossing points.',
            examples: [
                [ 'Breath', 2,3,30,100,.018,.037,10 ], [ 'Shell', 1,1,65,95,.025,.045,16 ],
                [ 'Butterfly', 3,2,45,80,-.031,.028,0 ], [ 'Chimes', 4,5,90,100,.012,.015,8 ],
                [ 'Drift', 1,2,10,85,.04,.05,24 ], [ 'Pendulum', 3,4,70,110,-.009,.026,0 ]
            ]
        },
        lissajous: {
            name: 'Lissajous figures', fields: frequencies,
            hint: 'One sine wave controls each axis. Try equal frequencies with a 90° phase difference and equal amplitudes to make a circle.',
            examples: [
                [ 'Three by four', 3,4,45,95 ], [ 'Infinity', 1,2,0,65 ],
                [ 'Harp', 7,8,60,100 ], [ 'Lattice', 9,13,15,95 ],
                [ 'Bow', 5,2,35,80 ], [ 'Twist', 4,7,75,100 ]
            ]
        },
        guilloche: {
            name: 'Guilloché',
            fields: [ [ 'waves','Waves per pass', 3,80 ], [ 'passes','Interlaced passes', 2,32 ],
                [ 'depth','Wave depth (%)', 2,70 ], [ 'twist','Tangential swing (°)', 0,18,.1 ] ],
            hint: 'A radial oscillation advances by one extra wave over all passes. Tangential swing folds the engraving into loops.',
            examples: [
                [ 'Medallion', 17,12,22,2.6 ], [ 'Braid', 8,9,18,10 ],
                [ 'Seal', 28,16,13,1.5 ], [ 'Border', 45,7,9,.9 ],
                [ 'Ripple', 12,18,38,0 ], [ 'Ribbon lace', 21,10,28,5 ]
            ]
        },
        roseEngine: {
            name: 'Rose engine',
            fields: [ [ 'lobes','Rosette lobes', 2,48 ], [ 'rock','Rocking travel', 0,55 ],
                [ 'pump','Axial projection', 0,45 ], [ 'phase','Cam phase (°)', 0,360 ], [ 'harmonic','Cam harmonic (%)',0,50 ] ],
            hint: 'A cam rocks the rotating workpiece beneath a fixed cutter. This planar model projects a second oscillation across the first.',
            examples: [
                [ 'Scallop', 12,28,15,0,15 ], [ 'Flute', 20,14,30,40,5 ],
                [ 'Cameo', 7,42,30,100,22 ], [ 'Crown', 16,26,35,180,30 ],
                [ 'Trefoil', 3,48,23,20,44 ], [ 'Brocade', 26,10,18,135,25 ]
            ]
        },
        rhodonea: {
            name: 'Rhodonea curves',
            fields: [ [ 'n','Petal numerator',1,36 ], [ 'd','Petal denominator',1,16 ], [ 'phase','Radial phase (°)',0,360 ] ],
            hint: 'Radius follows cos(nθ/d + phase). Negative radii cross the centre. The reduced fraction determines the shortest complete sweep.',
            examples: [
                [ 'Lotus', 7,1,0 ], [ 'Dahlia', 8,1,90 ], [ 'Star flower', 13,5,0 ],
                [ 'Crocus', 5,2,45 ], [ 'Bloom', 11,4,20 ], [ 'Sunburst', 19,7,90 ]
            ]
        },
        phyllotaxis: {
            name: 'Phyllotaxis',
            fields: [ [ 'seeds','Seeds per pen', 10,5000 ], [ 'angle','Divergence (°)', 0,360,.001 ],
                [ 'power','Radial exponent', .2,1.5,.01 ] ],
            hint: 'Place a separate seed at each angular step. Near 137.508° and exponent 0.5 the seeds spread evenly across a disc.',
            examples: [
                [ 'Sunflower', 950,137.508,.5 ], [ 'Pinecone', 600,137.25,.65 ],
                [ 'Spokes', 720,137.75,.7 ], [ 'Fern', 420,99.5,.8 ],
                [ 'Seeds', 1300,222.492,.5 ], [ 'Vortex', 880,144.4,.55 ]
            ]
        },
        fourier: {
            name: 'Fourier epicycles',
            fields: [ 1,2,3,4 ].flatMap( i => [
                [ 'r'+i, 'Vector '+i+' length',0,150 ], [ 'f'+i, 'Vector '+i+' frequency',-40,40 ],
                [ 'p'+i, 'Vector '+i+' phase (°)',0,360 ]
            ] ),
            hint: 'Add four rotating vectors tip to tail. Negative frequency reverses a vector. Set its length to zero to remove it.',
            examples: [
                [ 'Lantern', 95,1,0, 43,-5,0, 22,7,0, 10,-17,45 ],
                [ 'Snowflake', 95,1,0, 30,-5,180, 24,13,0, 8,-23,0 ],
                [ 'Pinwheel', 80,1,0, 45,6,90, 20,-9,40, 14,16,0 ],
                [ 'Bells', 90,2,0, 45,-3,0, 26,12,90, 12,-18,0 ],
                [ 'Ripple', 96,1,0, 20,-11,0, 18,13,180, 10,25,45 ],
                [ 'Wings', 65,1,0, 60,-1,0, 48,3,90, 12,-7,0 ]
            ]
        }
    };

    function systemDesign ( system, example = 0 )
    {
        const spec = systems[system];
        const row = spec.examples[example];
        const s = preset();
        s.system = system;
        s.example = example;
        s.params = Object.fromEntries( systemFields(system,example).map( ( [key],i ) => [key,row[i+1]] ) );
        s.tools = [];
        s.turns = spec.turns || 1;
        s.zoom = 100;
        s.theme = [0,5,1,8,6,10][example%6];
        s.penCount = system === 'roseEngine' ? 5 : system === 'rhodonea' ? 3 : 1;
        s.samplesPerTurn = 1600;
        s.pens.forEach( ( p,i ) =>
        {
            p.angle = i * (system === 'roseEngine' ? 1.5 : 4);
            p.radius = 100 - i*5;
            p.width = system==='hypercube' ? Math.max(.55,3.5-s.params.dimensions*.4) : system === 'attractor' ? 1 : system === 'phyllotaxis' ? 9 : system === 'guilloche' ? 1 : 1.65;
            p.opacity = system==='hypercube' ? Math.min(.95,3.6/s.params.dimensions) : system==='attractor' ? .68 : .94;
            assignInk(p,s.theme,i);
            p.shade = system==='hypercube' ? 'solid' : 'gradient';
        } );
        if(system==='hypercube')s.cycleColors=true;
        return system === 'orbital' ? orbits.design(s,example) : s;
    }

    const radians = degrees => degrees * TAU / 360;
    const polar = ( r,a ) => [ r*Math.cos(a), r*Math.sin(a) ];
    function rotate ( [x,y], angle )
    {
        const c = Math.cos(angle), d = Math.sin(angle);
        return [ x*c-y*d, y*c+x*d ];
    }

    // The two pin centres are 150 units apart at rest. The field limits
    // guarantee 40 <= pin distance <= 260 < 2*arm, so the same intersection
    // branch exists throughout. Rotate by minus the paper angle to record ink.
    function linkage ( p,t, guides )
    {
        const height = Math.sqrt( p.arm**2 - 75**2 );
        const paper = -(p.paper || 0)*t;
        function pin ( x,r,a )
        {
            const end = [ x+r*Math.cos(a), -height+r*Math.sin(a) ];
            if ( guides )
            {
                const center = rotate([x,-height],paper);
                guides.push( [...center,r], [...center,...rotate(end,paper)] );
            }
            return end;
        }
        const a = pin(-75,p.left,p.a*t);
        const b = pin(75,p.right,p.b*t+radians(p.phase));
        const dx = b[0]-a[0], dy = b[1]-a[1];
        const k = Math.sqrt( p.arm**2 / (dx*dx+dy*dy) - .25 );
        const pen = rotate( [ (a[0]+b[0])/2-dy*k, (a[1]+b[1])/2+dx*k ], paper );
        if ( guides ) guides.push( [...rotate(a,paper),...pen], [...rotate(b,paper),...pen] );
        return pen;
    }

    // Guides are optional. Sampling many points allocates no guide lists.
    // Each primitive is either [cx,cy,r] or [x1,y1,x2,y2].
    function trace ( s, u, guides )
    {
        const base=s.system==='harmonograph'||s.system==='lissajous'?1:s.turns;
        const p = s.params, t = TAU*u*base, phase = radians(p.phase || 0);
        switch ( s.system )
        {
            case 'pintograph':
            case 'rotary':
                return linkage( p,t,guides );
            case 'harmonograph':
            case 'lissajous':
            {
                const time = t*s.turns;
                const decay = Math.exp( -(p.decay || 0)*u*s.turns );
                const swing = p.swing || 0;
                const x = decay*(100*Math.sin(p.a*time+phase)+swing*Math.cos(1.01*time));
                const y = decay*(p.height*Math.sin((p.b+(p.detune || 0))*time)+swing*Math.sin(.99*time));
                if ( guides ) guides.push( [-120,0,120,0], [0,-150,0,150], [x,0,x,y], [0,y,x,y] );
                return [x,y];
            }
            case 'guilloche':
            {
                const wave = (p.waves*p.passes+1)*t;
                const angle = p.passes*t + radians(p.twist)*Math.sin(wave);
                const pen = polar(100+p.depth*Math.cos(wave),angle);
                if ( guides ) guides.push( [0,0,100], [0,0,...pen] );
                return pen;
            }
            case 'roseEngine':
            {
                const cam = p.lobes*t;
                const rock = p.rock*(Math.cos(cam)+p.harmonic*.01*Math.cos(2*cam));
                const shift = p.pump*Math.sin(cam+phase);
                const pen = rotate( [100+rock,shift], -t );
                if ( guides ) guides.push( [0,0,100], [0,0,...polar(100,-t)], [...polar(100,-t),...pen] );
                return pen;
            }
            case 'rhodonea':
            {
                const divisor = gcd(p.n,p.d);
                const n = p.n/divisor, d = p.d/divisor;
                const angle = t*d*(n%2 && d%2 ? .5 : 1);
                const pen = polar(100*Math.cos(angle*n/d+phase),angle);
                if ( guides ) guides.push( [0,0,100], [0,0,...pen] );
                return pen;
            }
            case 'phyllotaxis':
            {
                const i = Math.round( u*(p.seeds-1) );
                const pen = polar(100*((i+.5)/p.seeds)**p.power, radians(i*p.angle));
                if ( guides ) guides.push( [0,0,Math.hypot(...pen)], [0,0,...pen] );
                return pen;
            }
            case 'fourier':
            {
                let x = 0, y = 0;
                for ( let i = 1; i <= 4; i++ )
                {
                    const r = p['r'+i];
                    const [dx,dy] = polar(r,p['f'+i]*t+radians(p['p'+i]));
                    if ( guides && r ) guides.push( [x,y,r], [x,y,x+dx,y+dy] );
                    x += dx;
                    y += dy;
                }
                return [x,y];
            }
        }
        throw Error('Unknown drawing system');
    }

    function transformed ( point, pen )
    {
        return rotate( point, radians(pen.angle) ).map( v => v*pen.radius/100 );
    }

    function systemGuides ( s, data, progress )
    {
        if (s.system === 'orbital') return orbits.guides(s,data,progress);
        if(data.cube){
            const k=Math.floor(progress*data.steps)-1, lines=[], tips=[];
            if(k>=0)data.paths.forEach((path,i)=>{
                if(!s.pens[i].enabled)return;
                const [x,y,a,b]=path.subarray(k*4,k*4+4);
                lines.push([x,y,a,b]);
                if(s.showHoles)tips.push([x,y,s.pens[i].color],[a,b,s.pens[i].color]);
            });
            return {lines,tips};
        }
        const lines = [];
        const i = data.dots ? Math.max(0,Math.floor(progress*(data.steps+1))-1) : Math.floor(progress*data.steps);
        const tip = data.flow ? data.flow.points[i] : trace( s, i/data.steps, lines );
        if(data.flow){
            const r=data.extent*.12;
            lines.push([tip[0]-r,tip[1],tip[0]+r,tip[1]],[tip[0],tip[1]-r,tip[0],tip[1]+r]);
        }
        const active = data.dots && progress*(data.steps+1)<1 ? [] : s.pens.slice(0,s.penCount).filter(p=>p.enabled);
        const pen = active[0] || s.pens[0];
        const screen = ( xy,p ) => transformed(xy,p).map(v=>450+v*data.scale);
        return {
            lines: lines.map( ([x,y,a,b]) => b === undefined
                ? [...screen([x,y],pen),a*data.scale*pen.radius/100]
                : [...screen([x,y],pen),...screen([a,b],pen)] ),
            tips: s.showHoles ? active.map( p => [...screen(tip,p),p.color] ) : []
        };
    }

    function buildSystem ( s )
    {
        if(s.system==='hypercube')return buildCube(s);
        const p = s.params;
        const dots = s.system === 'phyllotaxis';
        const cycles = s.system === 'guilloche' ? p.passes : s.system === 'rhodonea' ? s.turns*p.d/gcd(p.n,p.d) : s.turns;
        const flow=s.system==='attractor'?trajectory(s):null;
        const steps = flow ? flow.points.length-1 : dots ? p.seeds-1 : Math.min(60000,Math.ceil(cycles*s.samplesPerTurn));
        const pens = s.pens.slice(0,s.penCount);
        const paths = pens.map( () => new Float32Array(2*(steps+1)) );
        let extent = 1;
        for ( let i=0; i<=steps; i++ )
        {
            const point = flow ? flow.points[i] : trace(s,i/steps);
            // Normalize against the original curve. Otherwise changing a
            // single layer's scale would be undone by automatic fitting.
            extent = Math.max(extent,Math.abs(point[0]),Math.abs(point[1]));
            pens.forEach( (pen,j) =>
            {
                const [x,y] = transformed(point,pen);
                paths[j][2*i] = x;
                paths[j][2*i+1] = y;
                if ( pen.enabled ) extent = Math.max(extent,Math.abs(x),Math.abs(y));
            } );
        }
        const scale = 4*s.zoom/extent;
        for ( const path of paths )
            for ( let j=0; j<path.length; j++ ) path[j] = 450 + scale*path[j];
        const guideExtent = p.arm ? p.arm+Math.max(p.left,p.right) :
            s.system === 'fourier' ? p.r1+p.r2+p.r3+p.r4 :
            s.system === 'harmonograph' || s.system === 'lissajous' ? 150 : extent;
        return { flow, paths, steps, dots, cycles, scale, extent:Math.max(extent,guideExtent) };
    }

    const rolling = { poses, penPosition };
    const api =
    {
        TAU, clamp, shapes, themes, assignInk, preset, makeTool, makePen, profile, poses, penPosition, build,
        cycle, holes, layouts, gallery, collections, design, outline, rolling,
        systems, systemDesign, trace, linkage, systemGuides, orbits, revolutions, roseTurns, smooth, sample,
        flowFor, systemFields, integrate, trajectory, buildCube, rotate
    };

    // typeof can probe an undeclared global. Short-circuit evaluation skips
    // module.exports in a browser where no CommonJS module binding exists.
    if ( typeof module !== 'undefined' && module.exports )
    {
        module.exports = api;
    }
    else
    {
        root.MandalaGeometry = api;
    }
}
// This argument is evaluated outside the function. The fallback this belongs
// to the surrounding script, distinct from this inside the strict function.
)( typeof globalThis !== 'undefined' ? globalThis : this );
