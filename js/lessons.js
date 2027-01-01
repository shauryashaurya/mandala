// Every example below is executable JavaScript. The workshop displays the
// same function it calls, and reads the studio through a narrow live hook.
( function ( root )
{
    'use strict';

    function mount ( { read, sources } )
    {
        const G = MandalaGeometry;
        const $ = id => document.getElementById( id );
        let index = 0, enabled = false, cleanup = () => {};
        let onFrame = null;
        const lessons = [
            {
                label: 'Structure', title: 'Where does the program start?',
                text: 'HTML creates elements in document order. A classic script runs when the parser reaches it. The first scripts publish objects on globalThis. The last script, app.js, keeps its changing state private inside a function. A closure such as read() can still reach that state.',
                task: 'Predict which file must run before app.js can call build(). List the loaded scripts, then open rebuild below and follow the return value into the renderer.',
                action: 'Trace startup', sources: [ 'rebuild', 'build', 'render' ],
                run ()
                {
                    const files = Array.from( document.scripts, s => s.getAttribute('src') );
                    return files.join(' → ') + '\n' + typeof MandalaGeometry.build
                        + ' build() → ' + read().data.paths.length + ' paths → ' + read().renderer.kind;
                }
            },
            {
                label: 'DOM', title: 'Find an element and walk its parents',
                text: 'The browser represents HTML as a tree of objects called the DOM. querySelector returns the first matching element. A # matches an id and a dot matches a class. parentElement takes you one level up. An input’s value property reflects the current edit.',
                task: 'Try #drawing, #scrub and .pen-card. Change the timeline and inspect #scrub again. Compare the live property with the original value attribute. Try a selector that matches nothing.',
                input: [ 'CSS selector', '#drawing' ], action: 'Inspect node', sources: [ 'applyChange' ],
                run ( selector )
                {
                    const node = document.querySelector( selector );
                    if ( !node ) return 'No match. querySelector returned null.';
                    const tree = [];
                    for ( let n = node; n; n = n.parentElement )
                        tree.unshift( n.localName + ( n.id ? '#' + n.id : '' ) );
                    return tree.join(' → ') + '\nChildren = ' + node.children.length
                        + ( 'value' in node ? '\nProperty = ' + node.value + '\nAttribute = ' + node.getAttribute('value') : '' );
                }
            },
            {
                label: 'Events', title: 'Listen once for many controls',
                text: 'An event travels down the DOM tree to its target. Many events then bubble back up. Capture lets a document listener see events on controls even when a handler replaces them. target identifies the original node and currentTarget identifies the listener’s owner.',
                task: 'Start listening, drag the timeline, zoom or open a drawer section. Compare input during a drag with change on release. This local trace retains the last 12 entries, groups repeated events and excludes workshop controls and typed values.',
                action: 'Start listening', sources: [ 'applyChange', 'schedule' ],
                run ( value, print )
                {
                    const log = [];
                    function track ( event )
                    {
                        const el = event.target;
                        if ( el.closest?.('#lessons') ) return;
                        if ( event.type === 'pointermove' && !event.buttons ) return;
                        const button = el.closest?.('button');
                        const name = el.dataset?.key || el.dataset?.lock || el.id
                            || el.closest?.('[data-section]')?.dataset.section
                            || button?.id || button?.textContent || el.nodeName;
                        const label = event.type + ' → ' + name + ' via ' + event.currentTarget.nodeName;
                        if ( log.at(-1)?.label === label ) log.at(-1).count++;
                        else log.push({label, count:1});
                        if ( log.length > 12 ) log.shift();
                        print(log.map( item => item.label + (item.count > 1 ? ' × ' + item.count : '') ).join('\\n'));
                    }
                    const types = [ 'click', 'input', 'change', 'toggle', 'keydown', 'wheel',
                        'pointerdown', 'pointermove', 'pointerup', 'pointercancel',
                        'lostpointercapture', 'fullscreenchange', 'cancel', 'close' ];
                    const controller = new AbortController();
                    for ( const type of types )
                        document.addEventListener(type, track, { capture:true, passive:true, signal:controller.signal });
                    print('Listening on document. Try a control above.');
                    return () => controller.abort();
                }
            },
            {
                label: 'State', title: 'Copy an object before experimenting',
                text: 'const protects a variable binding. Its object can still change. Assigning the same object to another name shares its nested arrays. structuredClone makes a separate copy. A pure calculation can use that copy without changing the live drawing.',
                task: 'Set a different radius percentage. Compare the first pen in the copy and in the studio. Check the first two numbers returned by build(). They form one x,y point.',
                input: [ 'Pen radius or scale (%)', 35, 0, 100 ], action: 'Build a copy', sources: [ 'build', 'holes', 'profile', 'trace' ],
                run ( offset )
                {
                    const original = read().state;
                    const copy = structuredClone( original );
                    copy.pens[0].radius = offset;
                    const path = G.build(copy).paths[0];
                    return 'Original = ' + original.pens[0].radius + '%   Copy = ' + offset
                        + '%\nFirst point = ' + path[0].toFixed(2) + ', ' + path[1].toFixed(2);
                }
            },
            {
                label: 'Functions', title: 'Compute a complete orbit with integers',
                text: 'A function takes arguments and returns a value. The % operator gives a remainder. Repeatedly replace two positive integers with the second number and their remainder until the second is zero. The remaining number is their greatest common divisor.',
                task: 'For a 96-tooth ring try 40, 56 and 63. Predict which pair has the same symmetry. Compare the loop here with the cycle function that returns an object.',
                input: [ 'Wheel teeth', 40, 6, 95 ], action: 'Trace the loop', sources: [ 'cycle', 'poses' ],
                run ( wheel )
                {
                    let a = 96, b = wheel;
                    const trace = [];
                    while ( b )
                    {
                        trace.push( a + ' % ' + b + ' = ' + a%b );
                        [ a,b ] = [ b,a%b ];
                    }
                    return trace.join('\n') + '\n' + 96/a + ' sectors · ' + wheel/a + ' orbits';
                }
            },
            {
                label: 'Canvas', title: 'Turn numbers into a stroke',
                text: 'A canvas stores pixels. Its 2D context keeps drawing settings and a current path. beginPath clears the path, lineTo adds a segment and stroke paints it. Moving the origin to the centre lets us draw with positive and negative coordinates.',
                task: 'Try 5, 12 and 80 vertices. Predict the result before each run. The loop includes the endpoint at 2π so the last line reaches the first point.',
                input: [ 'Vertices', 6, 3, 120 ], canvas: true, action: 'Draw polygon', sources: [ 'render' ],
                run ( count, print, canvas )
                {
                    const ctx = canvas.getContext('2d');
                    ctx.setTransform(1,0,0,1,240,130);
                    ctx.clearRect(-240,-130,480,260);
                    ctx.beginPath();
                    for ( let i = 0; i <= count; i++ )
                    {
                        const a = 2 * Math.PI * i/count;
                        ctx.lineTo(110*Math.cos(a),110*Math.sin(a));
                    }
                    ctx.strokeStyle = '#185d63';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                    return count + ' straight lines · ' + (count+1) + ' points';
                }
            },
            {
                label: 'Sampling', title: 'How smooth is smooth enough?',
                text: 'A continuous equation has infinitely many positions. JavaScript evaluates a finite set, then the renderer connects neighbouring samples. A tight bend needs more points. A Float32Array stores each coordinate in four bytes.',
                task: 'Compare 100 and 850 segments on the same fast-spinning wheel. The orange line is your sample. The dark reference uses 3,000. Try 25 to see how missing a bend changes the shape.',
                input: [ 'Segments per orbit', 100, 10, 3000 ], canvas: true, action: 'Compare paths', sources: [ 'build', 'mesh' ],
                run ( count, print, canvas )
                {
                    const ctx = canvas.getContext('2d');
                    const model = G.preset();
                    model.tools[1].radius = 10;
                    model.turns = model.penCount = 1;
                    ctx.clearRect(0,0,480,260);
                    for ( const n of [3000,count] )
                    {
                        model.samplesPerTurn = n;
                        const path = G.build(model).paths[0];
                        ctx.beginPath();
                        for ( let j = 0; j < path.length; j += 2 )
                            ctx.lineTo(240+(path[j]-450)/3,130+(path[j+1]-450)/3);
                        ctx.strokeStyle = n === count ? '#be5425' : '#104857';
                        ctx.lineWidth = n === count ? 1.5 : 4;
                        ctx.stroke();
                    }
                    return (count+1) + ' points × 2 coordinates × 4 bytes = ' + (count+1)*8 + ' bytes';
                }
            },
            {
                label: 'Timers', title: 'Which callback runs first?',
                text: 'JavaScript finishes the current call stack before a queued callback runs. A resolved promise schedules a microtask. The browser drains microtasks before running the next timer task. A timeout delay is a minimum wait, not a deadline.',
                task: 'Set the delay to zero. Guess the order of timer, promise and synchronous code. Run again at 500 ms and press Stop to cancel the timer.',
                input: [ 'Delay in milliseconds', 250, 0, 5000 ], action: 'Queue callbacks', sources: [ 'schedule', 'stop' ],
                run ( delay, print )
                {
                    const start = performance.now();
                    const log = [];
                    function record ( name )
                    {
                        log.push( name + ' at ' + (performance.now()-start).toFixed(2) + ' ms' );
                        print( log.join('\n') );
                    }
                    const id = setTimeout( () => record('timer'), delay );
                    Promise.resolve().then( () => record('promise') );
                    record('synchronous code');
                    return () => clearTimeout(id);
                }
            },
            {
                label: 'Animation', title: 'Move by elapsed time',
                text: 'requestAnimationFrame schedules one callback before a repaint. Its timestamp lets us compute how far to move even if the frame rate changes. The callback requests the next frame until progress reaches one.',
                task: 'Change the duration and run twice. Does doubling the duration double the distance or halve the speed? Compare the frame counter with the studio’s tick function.',
                input: [ 'Duration in seconds', 3, 1, 15 ], canvas: true, action: 'Animate', sources: [ 'tick', 'stop' ],
                run ( seconds, print, canvas )
                {
                    const ctx = canvas.getContext('2d');
                    let start, id, frames = 0;
                    function move ( now )
                    {
                        start ??= now;
                        const t = Math.min(1,(now-start)/(seconds*1000));
                        ctx.clearRect(0,0,480,260);
                        ctx.fillStyle = '#185d63';
                        ctx.fillRect(20+410*t,115,30,30);
                        print( 'Frame ' + (++frames) + ' · progress ' + t.toFixed(3) );
                        if ( t < 1 ) id = requestAnimationFrame(move);
                    }
                    id = requestAnimationFrame(move);
                    return () => cancelAnimationFrame(id);
                }
            },
            {
                label: 'Hooks', title: 'Subscribe to the studio’s draw loop',
                text: 'A callback is a function passed as a value. A hook is a place where a program calls a supplied function. Here draw() calls the workshop frame hook with the current progress. The callback remembers a local counter through a closure.',
                task: 'Attach the hook, then press Play, Pause or drag the studio timeline. Compare the number of calls with the sample index. Detach with Stop. The artwork continues independently.',
                action: 'Attach hook', sources: [ 'draw', 'tick', 'rebuild' ],
                run ( value, print )
                {
                    let calls = 0;
                    onFrame = progress =>
                    {
                        const { data, playing } = read();
                        const total = data.dots ? data.steps+1 : data.steps;
                        print( 'Draw calls = ' + (++calls) + (data.dots ? '\nSeeds = ' : '\nSample = ')
                            + Math.floor(progress*total) + ' of ' + total + '\nPlaying = ' + playing );
                    };
                    print('Attached. Use Play or move the timeline.');
                    return () => { onFrame = null; };
                }
            },
            {
                label: 'WebGL', title: 'Compare vertices for lines and points',
                text: 'A thick stroke needs an edge on each side. JavaScript emits two vertices per line sample. Each phyllotaxis seed uses one point vertex instead. Each vertex holds x, y, signed edge distance, distance along the line and progress. A vertex shader maps coordinates into clip space. A fragment shader chooses pixel colour and transparency.',
                task: 'Choose a line drawing, change the width and inspect the first pair. Which numbers change sign? In the vertex shader find u_camera. Zoom in and repeat to check whether the mesh itself changed.',
                input: [ 'Stroke width', 4, 1, 12 ], action: 'Inspect vertices', sources: [ 'mesh', 'pointBuffer', 'vertex', 'fragment', 'render' ],
                run ( width )
                {
                    const path = read().data.paths[0];
                    const vertices = read().data.dots ? MandalaRenderer.pointBuffer(path)
                        : read().data.strokes ? MandalaRenderer.strokeMesh(path,width,read().data.strokes)
                        : MandalaRenderer.mesh(path,width);
                    const first = Array.from(vertices.slice(0,10), x => x.toFixed(2));
                    return first.slice(0,5).join('  ') + '\n' + first.slice(5).join('  ')
                        + '\n' + vertices.length/5 + ' vertices · ' + vertices.byteLength + ' bytes';
                }
            },
            {
                label: 'Export', title: 'Compare vector markup with pixels',
                text: 'SVG stores drawing commands in XML. A path starts with M for move and continues with L for line. PNG stores pixels. A Blob holds bytes and can be downloaded. Canvas toBlob works asynchronously, so exportPNG waits for the browser to finish encoding.',
                task: 'Try 0, 25 and 100 percent. Compare the length of the first path and the size of the Blob. Inspect the export functions below to find where each format adds the credit.',
                input: [ 'Progress (%)', 25, 0, 100 ], action: 'Measure SVG', sources: [ 'svg', 'exportPNG' ],
                run ( percent )
                {
                    const { state, data } = read();
                    const xml = MandalaRenderer.svg(state,data,percent/100,document.querySelector('footer').textContent,G);
                    const doc = new DOMParser().parseFromString(xml,'image/svg+xml');
                    if ( data.dots ) return new Blob([xml]).size + ' bytes · '
                        + doc.querySelectorAll('g[id^="pen-"] circle').length + ' seeds';
                    const d = doc.querySelector('g[id^="pen-"] path')?.getAttribute('d') || '';
                    return new Blob([xml]).size + ' bytes · first path ' + d.length + ' characters\n' + d.slice(0,100);
                }
            },
            {
                label: 'Mechanisms', title: 'Solve a linkage in two coordinate systems',
                text: 'Each arm constrains the pen to a circle around a crank pin. The perpendicular bisector of the pins passes through both intersections. Choose one branch and compute its height with the Pythagorean theorem. A rotating sheet records this point in its own coordinates.',
                task: 'Run at 25% of a turn. The pen coordinates rotate in the opposite direction to the sheet. Predict which coordinate changes sign after a quarter turn. Try 50% and 100%, then inspect linkage and trace below.',
                input: [ 'Crank cycle (%)', 25, 0, 100 ], action: 'Compare coordinates', sources: [ 'linkage', 'trace', 'build' ],
                run ( percent )
                {
                    const model = G.systemDesign('rotary');
                    const rotated = G.trace(model,percent/100);
                    model.params.paper = 0;
                    const fixed = G.trace(model,percent/100);
                    const format = xy => xy.map(v=>v.toFixed(2)).join(', ');
                    return 'Fixed paper = ' + format(fixed) + '\nRotating paper = ' + format(rotated);
                }
            }
        ];

        // The example and studio source viewers use textContent. No user
        // expression is evaluated. Inputs only supply data to the examples.
        function stopExample ()
        {
            cleanup();
            cleanup = () => {};
        }

        // Reattach existing nodes so exercises keep their inputs, results,
        // drawings and source selections. Never leave hidden callbacks running.
        const practice=MandalaPractice;
        lessons.push(...practice.exercises);
        const track=document.createElement('select');
        track.id='track';
        track.setAttribute('aria-label','Workshop track');
        track.add(new Option('Live studio experiments',0));
        practice.tracks.forEach(([name],i)=>track.add(new Option((i+1)+' · '+name,i+1)));
        track.onchange=()=>show(lessons.findIndex(l=>(l.track||0)===+track.value));
        $('topics').before(track);
        const disposers=new Map();
        const pages = new Map();
        function show ( i )
        {
            if ( $('labStop') && !$('labStop').hidden ) $('labStop').click();
            else stopExample();
            const host = $('lessonBody');
            if ( host.childElementCount ) pages.set( index, Array.from(host.children) );
            index = i;
            const lesson = lessons[i];
            track.value=lesson.track||0;
            $( 'stepNumber' ).textContent = 'Chapter ' + (i+1) + ' of ' + lessons.length;
            Array.from( $('topics').children ).forEach( ( button, n ) =>
            {
                button.hidden=(lessons[n].track||0)!==+track.value;
                if ( n === i ) button.setAttribute('aria-current','step');
                else button.removeAttribute('aria-current');
            } );
            $('previous').disabled = i === 0;
            $('next').disabled = i === lessons.length-1;
            if ( pages.has(i) )
            {
                host.replaceChildren(...pages.get(i));
                cleanup=disposers.get(i)||(()=>{});
                return;
            }
            if(lesson.track){
                cleanup=practice.exercise(lesson,sources,$('topics').children[i]);
                disposers.set(i,cleanup);
                return;
            }
            $('lessonBody').innerHTML = `
                <div class="lesson-content">
                  <div>
                    <h3></h3><p id="concept"></p><p id="challenge"></p>
                    <form class="experiment">
                      <label id="labLabel" for="labInput"></label><input id="labInput">
                      <button class="primary" id="labRun"></button>
                      <button type="button" id="labStop" hidden>Stop</button>
                    </form>
                    <canvas id="labCanvas" width="480" height="260" aria-label="Exercise drawing" hidden></canvas>
                    <div id="labResult" aria-label="Exercise output"></div>
                  </div>
                  <div><p><strong>Runnable example</strong></p><pre id="example"></pre>
                  <p>read() returns the current studio state. G refers to MandalaGeometry. The workshop passes the input, output function and canvas to each example.</p></div>
                </div>
                <details><summary>Explore the studio source</summary>
                  <label for="sourceName">Function or shader</label>
                  <select id="sourceName"></select><pre id="sourceCode"></pre>
                </details>`;
            $('lessonBody').querySelector('h3').textContent = lesson.title;
            $('concept').textContent = lesson.text;
            $('challenge').textContent = lesson.task;
            $('example').textContent = 'function ' + lesson.run.toString().replace(/\n {16}/g,'\n');
            const input = $('labInput');
            input.hidden = $('labLabel').hidden = !lesson.input;
            if ( lesson.input )
            {
                const [label, initial, min, max] = lesson.input;
                $('labLabel').textContent = label;
                if ( min !== undefined ) Object.assign(input,{type:'number',min,max});
                input.value = initial;
                input.required = true;
            }
            const source = $('sourceName');
            for ( const key of lesson.sources ) source.add(new Option(key,key));
            source.onchange = () => { $('sourceCode').textContent = String(sources[source.value]); };
            source.onchange();
            $('labCanvas').hidden = !lesson.canvas;
            const output = $('labResult');
            const print = value => { output.textContent = value; };
            $('labRun').textContent = lesson.action;
            $('labStop').onclick = () =>
            {
                stopExample();
                $('labStop').hidden = true;
                print(output.textContent + '\nStopped.');
            };
            $('labRun').form.onsubmit = event =>
            {
                event.preventDefault();
                stopExample();
                $('labStop').hidden = true;
                try
                {
                    const value = input.type === 'number' ? input.valueAsNumber : input.value;
                    const result = lesson.run(value,print,$('labCanvas'));
                    if ( typeof result === 'function' )
                    {
                        cleanup = result;
                        $('labStop').hidden = false;
                    }
                    else print(result);
                }
                catch ( error ) { print(error.message); }
            };
        }
        lessons.forEach( ( lesson, i ) =>
        {
            const button = document.createElement('button');
            button.dataset.lesson = lesson.label.toLowerCase();
            button.textContent = (i+1) + ' · ' + lesson.label;
            button.dataset.title=button.textContent;
            button.onclick = () => { if ( index !== i ) show(i); };
            $('topics').append(button);
        } );
        $('previous').onclick = () => show(index-1);
        $('next').onclick = () => show(index+1);
        return {
            frame ( progress ) { onFrame?.(progress); },
            visible ( visible )
            {
                if ( enabled === visible ) return;
                enabled = visible;
                if ( enabled && !$('lessonBody').childElementCount ) show(index);
                if ( enabled && disposers.has(index) ) cleanup=disposers.get(index);
                if ( !enabled && $('labStop') && !$('labStop').hidden ) $('labStop').click();
                else if(!enabled)stopExample();
            }
        };
    }

    root.MandalaLessons = { mount };
} )( globalThis );
