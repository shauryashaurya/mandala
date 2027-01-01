(function(root){
    'use strict';
    // Title, source, then exercises with alternating input and expected output.
    const tracks=[
        ["Values and functions", "applyChange", [
            ["Coercion","Form inputs supply strings. Predict what + does before conversion. Return one more than the numeric input.","return x + 1","Convert with Number before adding.","4",5,"12",13],
            ["Identity","Two variables can refer to the same object. Update the copy and return both widths. Preserve the original.","const a = {width:x}\nconst b = a\nb.width++\nreturn [a.width,b.width]","Spread a into a fresh object.",3,[3,4],6,[6,7]],
            ["Destructuring","Array patterns bind by position. Swap the coordinates, preserving both signs.","const [a,b] = x\nreturn [a,b]","Reverse the names in the returned array.",[4,6],[6,4],[-3,2],[2,-3]],
            ["Defaults","Zero is a valid rotation. Use the fallback 90 only for null or undefined.","return x || 90","Use nullish coalescing (??).",0,0,null,90],
            ["Validation","A finite check excludes infinity and NaN. Return a positive numeric duration or 1 when invalid.","const n = Number(x)\nreturn n","Combine Number.isFinite(n) with a range check.","-2",1,"7",7,"abc",1]
        ]],
        ["Scope and closures", "schedule", [
            ["Block scope","A let binding lives inside its braces. Return the doubled value after the block ends.","if (x > 0) { let y = 2*x }\nreturn y","Declare y before the block and assign inside.",2,4,7,14],
            ["Temporal dead zone","An inner const hides the outer binding from the start of its block. Make y use the outer scale.","const scale = 2\n{\n  const y = x*scale\n  const scale = 4\n  return y\n}","Remove the inner declaration.",5,10,8,16],
            ["Hoisting","Function declarations are initialized on entry. Change the expression to a declaration so this earlier call succeeds.","return square(x)\nconst square = n => n*n","Use function square(n) { return n*n }.",4,16,9,81],
            ["Closure","A returned function retains access to its lexical environment. Make each call advance the same counter.","function make(n) {\n  return () => n+1\n}\nconst next = make(x)\nreturn [next(),next()]","Increment the captured binding with ++n.",2,[3,4],6,[7,8]],
            ["Loop bindings","Each closure needs its own loop index. Predict the value of i after the loop. Return indices from zero.","const jobs=[]\nfor(var i=0;i<x;i++) jobs.push(()=>i)\nreturn jobs.map(f=>f())","let creates a binding per iteration.",3,[0,1,2],2,[0,1]],
            ["Call stack","Recursive calls need a base case. Sum the integers from 1 to x without overflowing the stack.","function sum(n){ return n + sum(n-1) }\nreturn sum(x)","Return zero when n reaches zero.",4,10,6,21]
        ]],
        ["Objects and receivers", "render", [
            ["Receiver","In strict mode a detached method loses its receiver. Return the width using a method call.","const pen={width:x, read(){return this.width}}\nconst read=pen.read\nreturn read()","Call pen.read() instead.",3,3,8,8],
            ["Bind","A callback is invoked later. Bind the receiver before passing the callback to map.","const pen={k:x, scale(v){return this.k*v}}\nreturn [1,2].map(pen.scale)","Use .bind(pen) on the method.",3,[3,6],5,[5,10]],
            ["Call and apply","call passes individual arguments. apply takes an array. Make both calls compute the same translated coordinate.","function move(a,b){return this.x+a+b}\nconst p={x}\nreturn [move.call(p,1,2),move.apply(p,1,2)]","Pass [1,2] as the second argument to apply.",2,[5,5],5,[8,8]],
            ["Arrow context","Arrows capture this lexically. Make the nested read function keep the outer method receiver.","const p={x, get(){\n  function read(){return this.x}\n  return read()\n}}\nreturn p.get()","Replace the inner function with const read = () => this.x.",3,3,8,8],
            ["Prototype chain","An own property shadows a prototype property. Remove the override so the inherited width is visible.","const p=Object.create({width:x})\np.width=0\nreturn p.width","delete p.width removes the own property.",3,3,7,7],
            ["Classes","Instance methods are shared through a prototype. Store the input on the new instance and return twice its radius.","class Ring {\n  constructor(r){ r=r }\n  diameter(){return this.r*2}\n}\nreturn new Ring(x).diameter()","Assign to this.r.",6,12,9,18]
        ]],
        ["Functional patterns", "build", [
            ["Higher-order functions","Functions are values. Pass a function that doubles each input to map.","const twice=n=>n*2\nreturn x.map(twice(1))","Pass the function itself.",[2,3],[4,6],[1,0],[2,0]],
            ["Filter and reduce","Keep positive values and sum them. An initial accumulator handles empty lists.","return x.filter(n=>n<0).reduce((a,n)=>a+n)","Change the predicate and supply 0 to reduce.",[1,-1,4],5,[],0],
            ["Immutable updates","A shallow spread shares nested objects. Return old and new radii after increasing only the copy.","const a={pen:{r:x}}\nconst b={...a}\nb.pen.r++\nreturn [a.pen.r,b.pen.r]","Copy pen as well as the outer object.",2,[2,3],9,[9,10]],
            ["Composition","Order matters in a transform pipeline. Scale by two before translating by ten.","const scale=n=>2*n, shift=n=>n+10\nreturn scale(shift(x))","The innermost call runs first.",5,20,3,16],
            ["Currying","Make a reusable scaling function by supplying the factor first.","const by=(k,n)=>k*n\nreturn x.map(by(3))","Return an arrow from the outer arrow.",[1,2],[3,6],[0,5],[0,15]],
            ["Memoization","A cache should distinguish a stored zero from a missing key. Compute the square once.","const cache=new Map()\nlet calls=0\nfunction f(n){\n if(!cache.get(n)){calls++;cache.set(n,n*n)}\n return cache.get(n)\n}\nf(x);f(x)\nreturn calls","Test cache.has(n).",0,1,3,1],
            ["Generators","A generator is a lazy iterable. Yield even indices below x and spread the iterator.","function* indices(){\n for(let i=0;i<x;i++) yield i\n}\nreturn [...indices()]","Increase i by two per iteration.",5,[0,2,4],4,[0,2]],
            ["Reducer","A reducer describes how each action changes state. Apply signed deltas and clamp after every action at zero.","const step=(z,d)=>z+d\nreturn x.reduce(step,1)","Use Math.max inside step.",[-3,2],2,[1,-5],0]
        ]],
        ["Browser and asynchronous work", "tick", [
            ["DOM preview","Return a description for the isolated preview. Use a button with text equal to the input. Text content treats markup literally.","return {tag:\"span\",text:x}","Change tag to button.","Play",{"tag":"button","text":"Play"},"Pause",{"tag":"button","text":"Pause"}],
            ["Propagation","Events visit ancestors during capture, then the target, then bubble back. Given the path from root to target, list the visit order.","return x.concat(x)","Reverse a copy without the target for the second half.",["root","button"],["root","button","root"],["a","b","c"],["a","b","c","b","a"]],
            ["Microtasks","Promise reactions run after synchronous work. Wait for the queued callback before joining the log.","const log=[]\nPromise.resolve().then(()=>log.push(x))\nlog.push(\"sync\")\nreturn log.join(\"/\")","Insert await Promise.resolve() after the push.",1,"sync/1",2,"sync/2"],
            ["Cancellation","Listeners can outlive a view. Abort the subscription before dispatching a second event.","const c=new AbortController(), t=new EventTarget()\nlet n=0\nt.addEventListener(\"draw\",()=>n+=x,{signal:c.signal})\nt.dispatchEvent(new Event(\"draw\"))\nt.dispatchEvent(new Event(\"draw\"))\nreturn n","Call c.abort() between dispatches.",3,3,6,6],
            ["Exceptions","Rejected promises throw at await. Return the value for valid JSON and null on parse errors.","return await Promise.resolve().then(()=>JSON.parse(x))","Wrap the await in try and catch.","bad",null,"7",7],
            ["Debounce","A trailing debounce replaces a pending timer. Emit only the final value of a synchronous burst.","let timer, out=[]\nfor(const n of x){\n timer=setTimeout(()=>out.push(n),0)\n}\nawait new Promise(done=>setTimeout(done,20))\nreturn out","Call clearTimeout(timer) before scheduling.",[1,2],[2],[2,3,5],[5]],
            ["Throttle","Throttle by elapsed milliseconds. Keep the first event and those at least 10 ms after the last accepted event.","let last=0\nreturn x.filter(t=>{\n if(t-last<10)return false\n last=t; return true\n})","Allow the first event by starting at −Infinity.",[0,3,10],[0,10],[4,8,17],[4,17]]
        ]],
        ["Mathematical graphics", "position", [
            ["Radians","Trigonometric functions expect radians. Return the rounded horizontal position on a radius-10 circle for degrees x.","return Math.round(10*Math.cos(x))","Multiply x by Math.PI/180.",180,-10,90,0],
            ["Sampling interval","A periodic design excludes the repeated endpoint. Sample one turn at x equally spaced instants.","return Array.from({length:x},(_,i)=>i/(x-1))","Divide by the number of instants.",4,[0,0.25,0.5,0.75],2,[0,0.5]],
            ["Precision","Floating point representations introduce small errors. Test proximity to 0.3 within one millionth.","return x[0]+x[1]===0.3","Compare the absolute difference with 1e-6.",[0.1,0.2],true,[0.2,0.2],false],
            ["Matrix rotation","For positive y down, a clockwise quarter turn maps the horizontal unit vector to the vertical one. Rotate x.","const [a,b]=x\nreturn [b,a]","Negate the new horizontal coordinate.",[3,4],[-4,3],[-1,2],[-2,-1]],
            ["Orbital connector","Capstone. Compute a Bézier control point from the midpoint plus half the perpendicular chord vector.","const [[a,b],[c,d]]=x\nreturn [(a+c)/2,(b+d)/2]","Add [−(d−b)/2,(c−a)/2].",[[0,0],[4,0]],[2,2],[[2,1],[2,5]],[0,3]]
        ]],
        ["Canvas and WebGL", "mesh", [
            ["Canvas preview","Return a path of two points starting at [10,10]. Translate the endpoint by the supplied displacement.","return [[10,10],x]","Add 10 to both components of x.",[90,40],[[10,10],[100,50]],[20,80],[[10,10],[30,90]]],
            ["Canvas transforms","A translation followed by scale in the Canvas API gives T × S. Transform each point by scale 2 then translation [4,6].","return x.map(([a,b])=>[2*(a+4),2*(b+6)])","Apply the translation last.",[[1,2]],[[6,10]],[[0,0],[2,4]],[[4,6],[8,14]]],
            ["Typed arrays","A vertex has five floats. Compute its stride in bytes from the element size and x components.","return new Float32Array(x).length","Read byteLength.",5,20,3,12],
            ["Vertex shader","Map 900-unit artboard coordinates to WebGL clip space. Flip the vertical axis.","return x.map(v=>v/450-1)","Negate the result for component 1.",[0,0],[-1,1],[900,900],[1,-1]],
            ["Alpha blending","For source over an opaque destination, combine intensities with complementary weights.","const [src,dst,a]=x\nreturn src*a+dst","Scale dst by 1−a.",[1,1,0.5],1,[1,0,0.25],0.25],
            ["Strip repair","Capstone. A triangle strip draws unwanted bridges. Duplicate the last and first indices at the boundary to create zero-area triangles.","const [a,b]=x\nreturn [...a,...b]","Insert a.at(-1) and b[0] at the join.",[[0,1],[2,3]],[0,1,1,2,2,3],[[4,5],[6,7]],[4,5,5,6,6,7]]
        ]],
        ["Architecture and testing", "rebuild", [
            ["Render pipeline","Coalesce repeated invalidations into one redraw for each distinct frame number, in arrival order.","return x.map(frame=>frame)","A Set remembers insertion order.",[1,1,2],[1,2],[3,3,3],[3]],
            ["Worker messages","Transfer a typed array buffer to a clone. Report original and received byte lengths after ownership changes.","const a=new Uint8Array(x)\nconst b=structuredClone(a)\nreturn [a.byteLength,b.byteLength]","Pass {transfer:[a.buffer]} as the options object.",5,[0,5],8,[0,8]],
            ["Memory","An unbounded cache keeps entries reachable. Keep just the last two unique keys in insertion order.","const m=new Map()\nfor(const key of x){m.set(key,true)}\nreturn [...m.keys()]","When size exceeds two, delete m.keys().next().value.",[1,2,3],[2,3],[1,2,3,4],[3,4]],
            ["Profiling","Averages can hide a slow frame. Count frames whose durations exceed a 60 Hz budget in milliseconds.","return x.filter(ms=>ms>60).length","Use 1000/60 as the threshold.",[10,17,18],2,[1,16],0],
            ["Regression tests","A valid path has complete finite xy pairs. Write the predicate that catches odd lengths and invalid coordinates.","return x.length%2===0","Combine the length test with every(Number.isFinite).",[1,null],false,[1,2],true,[1],false],
            ["Transform pipeline","Capstone. Compose pure operations to filter disabled pens, double each radius, then add 10. Keep the input immutable.","return x.map(p=>p.r)","Filter by enabled before mapping the transformed radius.",[{"r":2,"enabled":true},{"r":4,"enabled":false}],[14],[{"r":5,"enabled":true}],[20]]
        ]]
    ];
    const exercises=[];
    tracks.forEach(([track,source,rows],i)=>{
        for(const [label,task,code,hint,...cases] of rows){
            const tests=[];
            for(let j=0;j<cases.length;j+=2)tests.push([cases[j],cases[j+1]]);
            const key=({'Orbital connector':'connection','Strip repair':'strokeMesh','Vertex shader':'vertex','Alpha blending':'fragment','Canvas transforms':'draw','DOM preview':'applyChange','Reducer':'applyChange','Sampling interval':'trace'})[label]||source;
            exercises.push({label,task,code,hint,tests,key,track:i+1});
        }
    });

    // Only trusted code runs in the opaque frame. A fresh worker receives
    // a copy of each test input. No editor text enters the HTML parser.
    function sandbox(){
        window.onmessage=e=>{
            if(e.source!==parent || !e.ports[0])return;
            const port=e.ports[0], {program,preview}=e.data;
            const url=URL.createObjectURL(new Blob([program],{type:'text/javascript'}));
            const worker=new Worker(url);
            function done(result){
                worker.terminate();
                URL.revokeObjectURL(url);
                port.postMessage(result);
            }
            worker.onerror=event=>{event.preventDefault();done({error:event.message||'Check the JavaScript syntax.'})};
            worker.onmessage=event=>{
                const values=event.data;
                done({values});
                const v=values?.[0];
                if(preview==='DOM preview' && ['button','span'].includes(v?.tag) && typeof v.text==='string'){
                    const node=document.createElement(v.tag);
                    node.textContent=v.text;
                    document.body.append(node);
                }
                if(preview==='Canvas preview' && Array.isArray(v)){
                    const canvas=document.createElement('canvas');
                    canvas.width=240; canvas.height=110;
                    document.body.append(canvas);
                    const ctx=canvas.getContext('2d');
                    ctx.lineWidth=3;
                    for(const pair of v.slice(0,100)){
                        if(Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite))ctx.lineTo(...pair);
                    }
                    ctx.stroke();
                }
            };
        };
    }
    function run(box,code,tests,label,report){
        const frame=document.createElement('iframe'), channel=new MessageChannel();
        frame.setAttribute('sandbox','allow-scripts');
        frame.title='Isolated exercise preview';
        frame.hidden=!['DOM preview','Canvas preview'].includes(label);
        const program='"use strict"; async function solve(x){\n'+code+'\n}\n'+
            'Promise.all('+JSON.stringify(tests.map(t=>t[0]))+'.map(x=>solve(x))).then(v=>postMessage(v)).catch(e=>{throwLater(e)});'+
            'function throwLater(e){setTimeout(()=>{throw e},0)}';
        const finish=result=>{
            clearTimeout(timer);
            channel.port1.close();
            report(result);
        };
        const timer=setTimeout(()=>{frame.remove();finish({error:'Stopped after two seconds. Check loop bounds and recursion.'})},2000);
        channel.port1.onmessage=e=>finish(e.data);
        frame.onload=()=>frame.contentWindow.postMessage({program,preview:label},'*',[channel.port2]);
        frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; worker-src blob:; connect-src \'none\'"><body><script>('+sandbox.toString()+')()</script>';
        box.replaceChildren(frame);
        return ()=>{clearTimeout(timer);channel.port1.close();frame.remove()};
    }
    function exercise(lesson,sources,button){
        const host=document.getElementById('lessonBody');
        host.innerHTML=`<div class="lesson-content"><div>
            <h3></h3><p></p><label>Predict the starter result or error <input id="prediction"></label>
            <details><summary>Hint</summary><p></p></details>
            <details><summary>Studio source</summary><pre></pre></details></div>
            <div><label for="editor">Body of async function solve(x)</label>
            <textarea id="editor" spellcheck="false" rows="8"></textarea>
            <button class="primary" id="checkCode">Run &amp; check</button> <button id="resetCode">Reset code</button>
            <output id="feedback" aria-live="polite"></output><div id="preview"></div></div></div>`;
        const get=s=>host.querySelector(s), editor=get('#editor'), feedback=get('#feedback');
        get('h3').textContent=lesson.label;
        get('p').textContent=lesson.task+' Try x = '+JSON.stringify(lesson.tests[0][0])+'.';
        get('details p').textContent=lesson.hint;
        get('pre').textContent=lesson.key+'\n'+String(sources[lesson.key]);
        editor.value=lesson.code;
        let stop=()=>{};
        const reset=()=>{
            stop();
            feedback.textContent='';
            button.textContent=button.dataset.title;
        };
        editor.oninput=reset;
        get('#resetCode').onclick=()=>{reset();editor.value=lesson.code;get('#prediction').value=''};
        get('#checkCode').onclick=()=>{
            reset();
            feedback.textContent='Running…';
            stop=run(get('#preview'),editor.value,lesson.tests,lesson.label,({error,values})=>{
                if(error){feedback.textContent=error;return}
                try{
                    let passed=true;
                    const rows=lesson.tests.map(([input,expected],i)=>{
                        const value=JSON.stringify(values[i]);
                        const ok=value===JSON.stringify(expected);
                        passed=passed&&ok;
                        return (ok?'✓ ':'✗ ')+JSON.stringify(input)+' → '+value+' · expected '+JSON.stringify(expected);
                    });
                    feedback.textContent=rows.join('\n').slice(0,2000);
                    if(passed)button.textContent='✓ '+button.dataset.title;
                }catch{feedback.textContent='Return a JSON-compatible value.'}
            });
        };
        return ()=>{stop();if(feedback.textContent==='Running…')feedback.textContent='Stopped.'};
    }
    root.MandalaPractice={tracks,exercises,exercise};
})(globalThis);
