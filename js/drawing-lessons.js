// Drawing experiments belong to Equations and work with the JavaScript panel closed.
(function(root){
    'use strict';
    function mount(host,read){
        const G=root.MandalaGeometry, R=root.MandalaRenderer;
        const sources={
            build:G.build, poses:G.poses, cycle:G.cycle, render:R.Renderer.prototype.draw,
            trace:G.trace, linkage:G.linkage, sample:G.sample, integrate:G.integrate,
            trajectory:G.trajectory, buildCube:G.buildCube, rotate:G.rotate,
            mesh:R.mesh, strokeMesh:R.strokeMesh, pointBuffer:R.pointBuffer,
            vertex:R.VS, fragment:R.FS, intensity:R.intensity, brush:R.brush,
            position:G.orbits.position, connection:G.orbits.connection, orbital:G.orbits.build
        };
        const experiments=[
            {
                article:'wiki/Greatest_common_divisor',
                label: 'Gear ratios', title: 'How many turns close the curve?',
                text: 'Divide the tooth counts by their greatest common divisor to find the symmetry order and number of turns. The % operator gives a remainder. Repeatedly replace two positive integers with the second number and their remainder until the second is zero. The remaining number is their greatest common divisor.',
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
                article:'wiki/Radian',
                label: 'Polygons', title: 'Turn numbers into a stroke',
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
                article:'wiki/Linear_interpolation',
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
                article:'API/WebGL_API/Tutorial/Getting_started_with_WebGL',
                label: 'Stroke mesh', title: 'Compare vertices for lines and points',
                text: 'A thick stroke needs an edge on each side. JavaScript emits two vertices per line sample. Separate connectors duplicate their boundary vertices to avoid drawing bridges. Each phyllotaxis seed uses one point vertex instead. Each vertex holds x, y, signed edge distance, distance along the line and progress. A vertex shader maps coordinates into clip space. A fragment shader chooses pixel colour and transparency.',
                task: 'Choose a line drawing, change the width and inspect the first pair. Which numbers change sign? In the vertex shader find u_camera. Zoom in and repeat to check whether the mesh itself changed.',
                input: [ 'Stroke width', 4, 1, 12 ], action: 'Inspect vertices', sources: [ 'mesh', 'strokeMesh', 'pointBuffer', 'vertex', 'fragment', 'render' ],
                run ( width )
                {
                    const path = read().data.paths[0];
                    if (!path.length) return 'Choose an orbital pair to generate vertices.';
                    const vertices = read().data.dots ? MandalaRenderer.pointBuffer(path)
                        : read().data.strokes ? MandalaRenderer.strokeMesh(path,width,read().data.strokes)
                        : MandalaRenderer.mesh(path,width);
                    // Skip the repeated boundary vertex of the first independent strip.
                    const start = read().data.strokes ? 5 : 0;
                    const first = Array.from(vertices.slice(start,start+10), x => x.toFixed(2));
                    const label = read().data.dots ? 'Two seed centers' : 'Opposite edges';
                    return label + '\n' + first.slice(0,5).join('  ') + '\n' + first.slice(5).join('  ')
                        + '\n' + vertices.length/5 + ' vertices · ' + vertices.byteLength + ' bytes';
                }
            },
            {
                article:'wiki/Five-bar_linkage',
                label: 'Linkage', title: 'Solve a linkage in two coordinate systems',
                text: 'Each arm constrains the pen to a circle around a crank pin. The perpendicular bisector of the pins passes through both intersections. Choose one branch and compute its height with the Pythagorean theorem. A rotating sheet records this point in its own coordinates.',
                task: 'Use the Compass example at 25% of a turn. The pen coordinates rotate in the opposite direction to the sheet. Predict which coordinate changes sign after a quarter turn. Try 50% and 100%, then inspect linkage and trace below.',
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
            },
            {
                article:'wiki/Linear_interpolation',
                label:'Interpolation', title:'How far does a chord miss the circle?',
                text:'Linear interpolation estimates a point between samples. The middle of a chord lies inside the circle. Smaller steps reduce this error. At very small scales, floating-point rounding also limits precision.',
                task:'Double the segment count from 8 to 16. Compare the midpoint error in artboard units. The orange mark is the estimate.',
                input:['Segments',8,3,100], canvas:true, action:'Measure error', sources:['sample','build'],
                run(count, print, canvas){
                    const c = canvas.getContext('2d');
                    const a = Math.PI / count;
                    const x = 100 * Math.cos(a), y = 100 * Math.sin(a);
                    const path = new Float32Array([x, -y, x, y]);
                    const [mid] = G.sample(path, 0.5);
                    c.clearRect(0, 0, 480, 260);
                    c.save();
                    c.translate(240, 130);
                    c.strokeStyle = '#185d63';
                    c.beginPath();
                    c.arc(0, 0, 100, 0, 2 * Math.PI);
                    c.stroke();
                    c.beginPath();
                    c.moveTo(x, -y);
                    c.lineTo(x, y);
                    c.stroke();
                    c.fillStyle = '#be5425';
                    c.fillRect(mid - 3, -3, 6, 6);
                    c.restore();
                    return 'Midpoint error = ' + (100 - mid).toFixed(5);
                }
            },
            {
                article:'wiki/Runge%E2%80%93Kutta_methods',
                label:'Attractors', title:'Can two nearby paths separate?',
                text:'A derivative gives the direction and speed at one point. The Runge–Kutta method (RK4) combines four slope estimates per step. Two nearby starting points can separate. This experiment uses the selected system and its current coefficients.',
                task:'Compare 200, 2000 and 5000 steps. Distance can shrink again as the paths fold. The two runs differ initially by just 0.00001.',
                input:['Integration steps',2000,1,10000], action:'Compare trajectories', sources:['integrate','trajectory'],
                run(steps){
                    const { example, params } = read().state;
                    const flow = G.flowFor(example);
                    let a = flow.start, b = [...a];
                    b[0] += 0.00001;
                    for (let i = 0; i < steps; i++){
                        a = G.integrate(a, params, flow);
                        b = G.integrate(b, params, flow);
                    }
                    if (![...a,...b].every(Number.isFinite)) return 'Trajectory diverged. Reduce the step count or adjust the coefficients.';
                    const difference = a.map((v, i) => v - b[i]);
                    return 'Time ' + (steps * flow.h).toFixed(3)
                        + '\nDistance ' + Math.hypot(...difference).toPrecision(5);
                }
            },
            {
                article:'wiki/Hypercube',
                label:'Hypercubes', title:'Find every neighbor of one corner',
                text:'Represent a corner by one bit per dimension. XOR (^) flips the bit selected by a mask. One changed bit gives one edge. A rotation matrix mixes two coordinates before the drawing is projected onto the page.',
                task:'Compare 4 and 5 dimensions. Count the neighbors, then explain why the total edge count needs a division by two. Inspect buildCube to find the two rotations.',
                input:['Dimensions',4,3,10], action:'List neighbors', sources:['buildCube','rotate'],
                run(n){
                    const bits = v => v.toString(2).padStart(n, '0');
                    const corner = 1;
                    const lines = [];
                    for (let i = 0; i < n; i++){
                        const neighbor = corner ^ (1 << i);
                        lines.push(bits(corner) + ' → ' + bits(neighbor));
                    }
                    return lines.join('\n') + '\nEdges = ' + (2 ** n * n / 2);
                }
            },
            {
                article:'API/CanvasRenderingContext2D/globalAlpha',
                label:'Trails', title:'Move a fade along a stroke',
                text:'A renderer can vary width and opacity independently. This pen uses both. Its most recent point has full strength, and older points fade toward the selected minimum.',
                task:'Try 10% and 80% trail lengths. The same function drives the Canvas and SVG versions of the studio.',
                input:['Trail length (%)',35,1,100], canvas:true, action:'Draw a trail', sources:['brush','intensity','fragment'],
                run(trail, print, canvas){
                    const c = canvas.getContext('2d');
                    c.clearRect(0, 0, 480, 260);
                    c.save();
                    const pen = {width:32, opacity:1, fadeMin:5, widthMin:15,
                        fadeMode:'trail', widthMode:'trail', trail};
                    const head = {x:440, y:130, t:1};
                    c.fillStyle = '#185d63';
                    for (let i = 0; i <= 400; i++){
                        const x = 40 + i;
                        const style = MandalaRenderer.brush(pen, i/400, x, 130, head);
                        c.globalAlpha = style.alpha;
                        c.fillRect(x, 130 - style.width/2, 1, style.width);
                    }
                    c.restore();
                    return 'Fading across ' + trail * 4 + ' pixels';
                }
            }
        ];
        const exercises=[
        ["Radians", "wiki/Radian",
            "A full turn covers 360 degrees or 2π radians. The cosine of the angle gives the horizontal fraction of a radius.",
            "Trigonometric functions expect radians. Return the rounded horizontal position on a radius-10 circle for degrees x.",
            "return Math.round(10*Math.cos(x))",
            "Multiply x by Math.PI/180.", 180, -10, 90, 0],
        ["Sampling interval", "wiki/Linear_interpolation",
            "A periodic orbit returns to its starting position. Counting both endpoints repeats a connector and doubles its ink. The observation indices run from zero through one less than the count.",
            "For orbital observations, skip the repeated endpoint. A continuous stroke may include it to close the path. Sample one turn at x equally spaced instants.",
            "return Array.from({length:x},(_,i)=>i/(x-1))",
            "Divide by the number of instants.", 4, [0,0.25,0.5,0.75], 2, [0,0.5]],
        ["Precision", "JavaScript/Reference/Global_Objects/Number/EPSILON",
            "Decimal values often have no exact binary representation. A tolerance measures how much error is acceptable in the units of this drawing.",
            "Floating point representations introduce small errors. Test proximity to 0.3 within one millionth.",
            "return x[0]+x[1]===0.3",
            "Compare the absolute difference with 1e-6.", [0.1,0.2], true, [0.2,0.2], false],
        ["Matrix rotation", "wiki/Rotation_matrix",
            "The two components of a point change together under rotation. A quarter turn swaps their roles and changes one sign. On this artboard positive y points down.",
            "For positive y down, a clockwise quarter turn maps the horizontal unit vector to the vertical one. Rotate x.",
            "const [a,b]=x\nreturn [b,a]",
            "Negate the new horizontal coordinate.", [3,4], [-4,3], [-1,2], [-2,-1]],
        ["Orbital connector", "wiki/B%C3%A9zier_curve",
            "A quadratic curve has two endpoints and a control point. Offsetting the control point perpendicular to the chord bends the curve without changing either end.",
            "Capstone. Compute a Bézier control point from the midpoint plus half the perpendicular chord vector.",
            "const [[a,b],[c,d]]=x\nreturn [(a+c)/2,(b+d)/2]",
            "Add [−(d−b)/2,(c−a)/2].", [[0,0],[4,0]], [2,2], [[2,1],[2,5]], [0,3]],
        ["Canvas transforms", "API/Canvas_API/Tutorial/Transformations",
            "Matrix order determines whether a translation also gets scaled. A canvas applies the rightmost transform to a point first.",
            "A translation followed by scale in the Canvas API gives T × S. Transform each point by scale 2 then translation [4,6].",
            "return x.map(([a,b])=>[2*(a+4),2*(b+6)])",
            "Apply the translation last.", [[1,2]], [[6,10]], [[0,0],[2,4]], [[4,6],[8,14]]],
        ["Vertex shader", "API/WebGL_API/Tutorial/Getting_started_with_WebGL",
            "Clip coordinates run from −1 to 1. The artboard runs from 0 to 900 and its y axis points down, so the center maps to (0,0).",
            "Map 900-unit artboard coordinates to WebGL clip space. Flip the vertical axis.",
            "return x.map(v=>v/450-1)",
            "Negate the result for component 1.", [0,0], [-1,1], [900,900], [1,-1]],
        ["Alpha blending", "API/CanvasRenderingContext2D/globalAlpha",
            "Alpha specifies how much of the source covers a pixel. With an opaque background, the uncovered fraction keeps its original intensity.",
            "For source over an opaque destination, combine intensities with complementary weights.",
            "const [src,dst,a]=x\nreturn src*a+dst",
            "Scale dst by 1−a.", [1,1,0.5], 1, [1,0,0.25], 0.25],
        ["Strip repair", "API/WebGL_API/Tutorial/Getting_started_with_WebGL",
            "A triangle strip reuses the previous two vertices. Repeated vertices make the connecting triangles flat, so no ink appears across a gap.",
            "Capstone. A triangle strip draws unwanted bridges. Duplicate the last and first indices at the boundary to create zero-area triangles.",
            "const [a,b]=x\nreturn [...a,...b]",
            "Insert a.at(-1) and b[0] at the join.", [[0,1],[2,3]], [0,1,1,2,2,3], [[4,5],[6,7]], [4,5,5,6,6,7]]
        ].map(root.MandalaPractice.prepare);
        const library=new Map([...experiments,...exercises].map(e=>[e.label,e]));
        // trace() computes the unscaled point before each pen's transform.
        const traces={
            harmonograph:['Harmonograph','Two waves set the coordinates. Damping shrinks their amplitudes over time. Compare positions near the beginning and end.'],
            lissajous:['Lissajous_curve','A separate sine wave controls each axis. Changing the phase shifts the horizontal wave in time.'],
            phyllotaxis:['Phyllotaxis','Each seed index determines both its angle and its distance from the center. Neighboring samples can be far apart.'],
            fourier:['Fourier_series','Each rotating vector starts at the tip of the previous one. Adding their components gives the final tip.'],
            guilloche:['Guilloch%C3%A9','A wave changes the radius while a second motion twists the angle. Each pass shifts the alignment of the peaks.'],
            roseEngine:['Rose_engine_lathe','The cam moves the tool along two axes. Rotating that position back into the frame of the workpiece gives the engraved point.'],
            rhodonea:['Rose_(mathematics)','The cosine sets a signed radius. A negative radius places the point on the opposite side of the origin.']
        };
        function pointLesson(){
            const [article,text]=traces[id];
            return {
                article:'wiki/'+article,title:'Evaluate one point',text,
                task:'Try two percentages, then change one drawing parameter and repeat. P is the nearest sample before pen scaling and rotation.',
                input:['Progress (%)',25,0,100],action:'Evaluate P',sources:['trace'],
                run(percent){
                    const {state,data}=read();
                    const i=Math.round(data.steps*percent/100);
                    const u=i/data.steps;
                    const [x,y]=G.trace(state,u);
                    return 'i = '+i+' of '+data.steps+' · P = ('+x.toFixed(5)+', '+y.toFixed(5)+')';
                }
            };
        }
        const specific={
            spirograph:['Gear ratios','Sampling','Polygons','Interpolation','Orbital connector'],
            pintograph:['Linkage'],rotary:['Linkage'],attractor:['Attractors','Precision'],
            hypercube:['Hypercubes','Matrix rotation'],orbital:['Orbital connector','Sampling interval','Strip repair'],
            phyllotaxis:['Radians','Matrix rotation'],fourier:['Matrix rotation','Radians'],
            lissajous:['Radians','Interpolation'],harmonograph:['Radians','Precision'],
            guilloche:['Interpolation','Radians'],roseEngine:['Matrix rotation','Radians'],
            rhodonea:['Radians','Interpolation']
        };
        const shared=['Stroke mesh','Trails','Canvas transforms','Vertex shader','Alpha blending'];
        const keys={'Orbital connector':'connection','Matrix rotation':'rotate','Sampling interval':'orbital',
            'Vertex shader':'vertex','Alpha blending':'fragment','Strip repair':'strokeMesh',
            'Canvas transforms':'render',Radians:'trace'};
        const pages=new Map(),selected=new Map();
        const menu=host.querySelector('select'), body=host.querySelector('.drawing-body');
        let active,id,lastData;
        function display(){
            active?.stop();
            const name=menu.value;
            selected.set(id,name);
            const key=id+'/'+name;
            if(!pages.has(key)){
                const lesson=name==='Evaluate P'?pointLesson():{...library.get(name),key:keys[name]};
                pages.set(key,root.MandalaPractice.page(lesson,sources,null,'math-'));
            }
            active=pages.get(key);
            body.replaceChildren(active.host);
        }
        function update(){
            const {state,data}=read();
            const next=state.system||'spirograph';
            if(next!==id){
                id=next;
                const names=[...(traces[id]?['Evaluate P']:[]),...specific[id],...shared];
                menu.replaceChildren(...names.map(name=>new Option(name,name)));
                menu.value=selected.get(id)||names[0];
                display();
            }
            if(data!==lastData){
                // Clear only results that depend on the changing model.
                for(const name of ['Evaluate P','Attractors','Stroke mesh']){
                    const output=pages.get(id+'/'+name)?.host.querySelector('.experiment-result');
                    if(output)output.textContent='';
                }
                lastData=data;
            }
        }
        menu.onchange=display;
        host.ontoggle=()=>{if(!host.open)active?.stop()};
        return {update,stop:()=>active?.stop()};
    }
    root.MandalaDrawingLessons={mount};
})(globalThis);
