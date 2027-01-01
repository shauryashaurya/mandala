(function(root){
    'use strict';
    // One topological order for Previous/Next, with independent branches
    // accessible from the map. Each prerequisite points to an earlier module.
    const modules=[
        {title:"Language basics", needs:[],
         goal:"Follow a value from input to result. Check its type, choose a branch and work through a list.",
         topics:["First function","Dynamic typing","Coercion","Strict equality","Branching","Truthiness","Short circuits","Defaults","Validation","Template strings","Array indexing","Inspecting types","Iteration","Counted loops","Destructuring"]},
        {title:"Functions & scope", needs:[1],
         goal:"Compare function forms and predict when a name is available, including before its declaration.",
         topics:["Parameters","Arrow functions","Block scope","var hoisting","Temporal dead zone","Hoisting","Closure","Independent counters","IIFEs","Loop bindings","Recursion","Call stack"]},
        {title:"Objects & this", needs:[1],
         goal:"Read properties by name or by key, follow shared references and predict the value of this.",
         topics:["Dot and bracket notation","Dynamic keys","Object literals","Missing properties","Object entries","Identity","Receiver","Call and apply","Bind","Arrow context","Prototype chain","Own properties","Classes"]},
        {title:"Functional programming", needs:[2,3],
         goal:"Build a result from small functions. Choose a collection method by the result you need and keep side effects separate.",
         topics:["Pure functions","Higher-order functions","map","filter","find","Some and every","Reduce and fold","Fold direction","Filter and reduce","flatMap","forEach and effects","Immutable updates","Composition","Currying","Partial application","Pipelines","Memoization","Generators"]},
        {title:"DOM & events", needs:[3],
         goal:"Find a node, update its content and follow an event through the document.",
         topics:["Structure","DOM","DOM preview","Events","Propagation","Cancellation"]},
        {title:"Modules, state & tests", needs:[4],
         goal:"Decide what a file exposes, model state changes and test the public behavior.",
         topics:["Module pattern","ES modules","Live imports","State","Reducer","State transitions","Regression tests","Transform pipeline"]},
        {title:"Async control", needs:[5],
         goal:"Predict callback order, handle failures and cancel work that has become obsolete.",
         topics:["Handling errors","Promises","Timers","Microtasks","Exceptions","Async races","Debounce","Throttle"]},
        {title:"Canvas & frames", needs:[5],
         goal:"Connect DOM layout to canvas pixels and update a view on the browser’s frame clock.",
         topics:["Canvas API","Canvas preview","Pixels","Animation","Hooks","Filters"]},
        {title:"Workers & speed", needs:[6,7],
         goal:"Measure slow frames and control the lifetime and ownership of data.",
         topics:["Render pipeline","Profiling","Memory","Typed arrays","Worker messages"]},
        {title:"Browser files", needs:[7,8],
         goal:"Follow a file from browser memory through serialization, export and cleanup.",
         topics:["File input","Export","GIF timing","Object URLs"]}
    ];

    // One question and a concrete example for each step. Longer walkthroughs
    // alternate questions and answers in the same order as the learner sees them.
    const walkthroughs={
        // Language basics
        "First function": ["What does the caller get back?","With x = 3, return x hands back 3. Defining fee gives it a name, but nothing has added it yet."],
        "Dynamic typing": ["What changed when I reassigned value?","The name stayed the same. It held the text \"12\" and then the number 12."],
        "Coercion": ["Why does adding 1 sometimes give 41?","A text field gives you \"4\". The + operator can join text, so \"4\" + 1 makes \"41\"."],
        "Strict equality": ["Are these the same kind of zero?","The text \"0\" can appear in a form. The number 0 can be a score. A strict comparison can tell them apart."],
        "Branching": ["Where does zero go?","Trace x = 0. If the first test accepts it, return ends the function and the second return never runs."],
        "Truthiness": ["Why does \"false\" pass a condition?","It contains five characters. JavaScript checks whether the string is empty, without reading its meaning."],
        "Short circuits": ["When can I stop checking?","To enter a range you need to pass both boundaries. Once a value fails the lower bound, the upper bound cannot rescue it."],
        "Defaults": ["Did the user choose zero or leave it blank?","A volume of 0 means silence. Replacing it with the default volume would undo a deliberate choice."],
        "Validation": ["Is a number always usable?","Converting \"-2\" succeeds. A duration still needs to be positive, so conversion is only the first check."],
        "Template strings": ["Which part is fixed and which part changes?","In a time label, the unit stays the same while the number comes from the current input."],
        "Array indexing": ["Where is the second item?","For [\"red\", \"blue\"], the labels are 0 and 1. The length is 2, one position beyond the last item."],
        "Inspecting types": ["What question can typeof answer?","It can distinguish text from a number. For [] and null it reports the same label, so you need a more specific test."],
        "Iteration": ["What must survive each pass?","After adding 2 and 3, the running total is 5. The next pass needs both that 5 and the next number."],
        "Counted loops": ["How many times will the body run?","With x = 3, count the visits at 0, 1 and 2. A visit at 3 would be a fourth pass."],
        "Destructuring": ["Which value gets each name?","For [4, 6], a gets 4 and b gets 6. You can choose a different order when building the result."],
        // Functions & scope
        "Parameters": ["Who chooses the step?","The caller may supply one. If it leaves that slot empty, the function can choose a default."],
        "Arrow functions": ["What comes back from the braces?","An expression like 3 + 1 computes 4. In a block you must also say which result leaves the function."],
        "Block scope": ["Where can I still use y?","Imagine leaving the braces of the if. A name declared inside with let is now out of reach."],
        "var hoisting": ["What exists before the assignment?","At function entry the name value already exists. Its first value is undefined until the assignment runs."],
        "Temporal dead zone": ["Which scale does JavaScript look for?","The inner declaration claims the name for the whole block. The earlier read reaches that name too soon."],
        "Hoisting": ["What happens at the first line?","Calling square needs a function right away. A declaration provides one on entry. An assignment below return never executes."],
        "Closure": ["Where was I created?","Calling make(2) creates a local variable n holding 2. The arrow is created inside that call and keeps access to its n.","What do I do when called?","The starter reads n and returns n + 1. It leaves n at 2, so the next call also returns 3.","Who calls me later?","solve calls next() twice after make has returned. Passing next to another caller would still give it access to the same n."],
        "Independent counters": ["How many times did make run?","Assigning a to b gives the same counter two names. Calling make again creates a second counter with a separate n."],
        "IIFEs": ["When does setup happen?","Read the last parentheses as “run this now”. Without them, fee holds a function waiting for someone to call it."],
        "Loop bindings": ["When do the jobs read i?","The loop stores functions first. Only after the loop finishes does map ask each function for its value."],
        "Recursion": ["Which call can answer without asking again?","sum(3) needs sum(2), then sum(1). Choose a small input whose answer you already know."],
        "Call stack": ["What happens on the way back?","At depth 2, calls enter 2, 1, 0 and leave 0, 1, 2. The returned function was created at level 0."],
        // Objects & this
        "Dot and bracket notation": ["How many widths are stored?","width and \"line width\" are two keys. The expressions pen.width and pen[\"width\"] both reach the first key."],
        "Dynamic keys": ["Who chooses the key?","For x = \"width\", settings.x asks for the literal key x. The brackets in settings[x] let the input choose."],
        "Object literals": ["Which part of the pair changes?","For a field named height you want {height: 5}. The name comes from the input while the value stays 5."],
        "Missing properties": ["Where could the lookup stop?","If pen is missing there is no object to read width from. If width is 0, the lookup succeeded."],
        "Object entries": ["What does one trip through the loop give me?","For {width: 0}, the first pair contains the text \"width\" and the number 0. Both belong in the label."],
        "Identity": ["How many objects did I create?","Two names can point to one object. Edit through b, then look through a to see whether you shared the change."],
        "Receiver": ["Which object is making the call?","In pen.read(), the call supplies pen as this. In read(), there is no object to the left of the call."],
        "Call and apply": ["How are the numbers packed?","The callee needs two numbers. One calling form lists them separately and the other unpacks a collection."],
        "Bind": ["What will be missing when map calls scale?","map supplies a value for v. The method still needs a pen for this so it can read k."],
        "Arrow context": ["Where does the nested function get this?","The call p.get() supplies p. An arrow created inside get can use that same receiver later."],
        "Prototype chain": ["Which width wins?","The lookup checks the object before its prototype. A local width of 0 still counts as a match."],
        "Own properties": ["Does the key exist even when the switch is off?","The value false tells you the switch is off. It also means somebody defined the setting."],
        "Classes": ["What stays after construction?","The constructor parameter disappears when the call ends. The instance needs its own stored radius for later method calls."],
        // Functional programming
        "Pure functions": ["Can I repeat the call safely?","Two price checks for the same order should agree. Counting calls inside the calculation can make the second price different."],
        "Higher-order functions": ["Am I handing over a function or its answer?","twice is an operation someone can use later. twice(1) has already run and produced the number 2."],
        "map": ["What shape should the answer have?","Three prices in cents become three prices in dollars. Each item gets a new value in the same position."],
        "filter": ["Do I want the test results or the matching items?","For [3, 4], the test gives [false, true]. The list of items that passed is [4]."],
        "find": ["When is it safe to stop searching?","For [-1, 0, 4], the first nonnegative item is 0. There is no need to inspect 4."],
        "Some and every": ["How many successes do I need?","A single working light proves some lights work. A single broken light disproves that every light works."],
        "Reduce and fold": ["What do I carry to the next step?","For [2, 3, 4], start with 1. Multiply by 2 to get 2, then by 3 to get 6, then by 4 to get 24."],
        "Fold direction": ["Which letter arrives first?","Reading [\"a\", \"b\", \"c\"] from the right builds \"c\", then \"cb\", then \"cba\"."],
        "Filter and reduce": ["What does each stage hand to the next?","From [1, -1, 4], keep [1, 4]. A second operation combines those values into 5."],
        "flatMap": ["How many results can one input make?","An input of 2 contributes [2, -2]. Zero contributes nothing. Join the pieces into one list."],
        "forEach and effects": ["Where does the result go?","Each call to send changes the log. Look at that log after the loop to see what happened."],
        "Immutable updates": ["Which objects must be new?","Copying the outer settings still leaves two paths to one pen. Copy the pen too before changing its radius."],
        "Composition": ["Which operation runs first?","Start with 5. Doubling then adding 10 gives 20. Adding 10 then doubling gives 30."],
        "Currying": ["What can I decide now and supply later?","Choose 3 as the multiplier once. The resulting function waits for each number in the list."],
        "Partial application": ["What stays the same across calls?","The prefix stays \"id-\" while map supplies a different value each time. Capture the fixed part once."],
        "Pipelines": ["Where does the calculation meet the browser?","Reading the active pens supplies the data. Once you have the widths, you can compare two calculations without changing the pens."],
        "Memoization": ["What if the stored answer is zero?","A square of 0 is a real answer. Checking whether a key exists prevents computing it again."],
        "Generators": ["When is the next value produced?","Each yield pauses the function. Spreading the generator asks for one value at a time until it finishes."],
        // DOM & events
        "Structure": ["Which file can use which names?","The last script can read objects published by earlier scripts. Follow the order to find where a name first became available."],
        "DOM": ["What does the page know right now?","Move the timeline. Its current value can change while the original value written in the HTML stays the same."],
        "DOM preview": ["What crosses the boundary to the preview?","Your code returns a description. A separate page reads that description and creates the actual button."],
        "Events": ["How does one listener hear many controls?","An input event can travel from a slider to its parent. The parent can inspect the event target to learn which slider changed."],
        "Propagation": ["Which direction is the event traveling?","A parent can observe a click on its way down to the button and on its way back up. The button is the turning point."],
        "Cancellation": ["How long should the listener keep working?","After the first message, the listener has finished its job. A second message tests whether it was really detached."],
        // Modules, state & tests
        "Module pattern": ["What can other code reach?","The returned object exposes add and read. Both methods can reach total, but the caller has no total property to edit."],
        "ES modules": ["Who supplies the name and who uses it?","tools.js publishes double. main.js gives that function the local name twice. Both names refer to the same function."],
        "Live imports": ["What changes when the exporter writes to count?","A saved number stays at its old value. Reading the imported name again gives the latest value from tools.js."],
        "State": ["If I change the draft, will the original move?","A shallow copy shares its nested playback settings. Compare it with a separate deep copy after changing the duration."],
        "Reducer": ["Which result becomes the next input?","If the count reaches zero, the next increase starts from zero. Applying the limit only at the end would produce a different answer."],
        "State transitions": ["What should a late tick do?","After Pause the clock might deliver one more event. The current state tells you whether that event may change progress."],
        "Regression tests": ["Which mistake could still pass my check?","Two measurements make a pair, even when one is null. A useful test checks the contents as well as the length."],
        "Transform pipeline": ["What belongs in the answer?","An inactive item should contribute nothing. Each active item contributes one transformed number."],
        // Async control
        "Handling errors": ["Where does execution resume after a failure?","Parsing invalid text jumps to catch. A valid string of digits reaches the normal return instead."],
        "Promises": ["Do I have a number yet?","A promise represents a result that may arrive later. Wait for its value before doing arithmetic."],
        "Timers": ["Does zero mean right now?","The current call must finish first. A queued promise reaction gets a turn before the timer callback."],
        "Microtasks": ["Which line writes first?","Registering a callback only schedules it. The synchronous push writes to the log before the promise reaction runs."],
        "Exceptions": ["Where can I catch a rejection?","Awaiting the promise inside try lets catch handle a parse failure that happens in the later callback."],
        "Async races": ["Which result belongs on screen?","The latest request represents the current choice. A slower, earlier request can finish last and overwrite it unless you check."],
        "Debounce": ["What counts as the end of a burst?","Every new input restarts a waiting period. Only the last pending callback should survive."],
        "Throttle": ["When did I last accept an event?","With a 10 ms interval, accept 0, skip 3 and accept 10. Skipping 3 should leave the clock anchored at 0."],
        // Canvas & frames
        "Canvas API": ["Does restore erase the previous rectangle?","It changes the settings used for the next paint. Pixels already on the canvas stay where they are."],
        "Canvas preview": ["Am I describing a position or a movement?","Moving 90 pixels right from x = 10 lands at 100. The preview expects the endpoint."],
        "Pixels": ["How much work fits in a frame?","A 60 Hz screen allows about 16.7 ms per frame. Twice the screen density in each direction means four times as many pixels."],
        "Animation": ["What if one frame arrives late?","Using elapsed time lets the next frame catch up. Counting a fixed step per frame would slow the motion down."],
        "Hooks": ["What happens when I stop observing?","The drawing can keep running. Only your callback stops receiving updates."],
        "Filters": ["Which pixels should change?","The two paths have the same coordinates. Compare their edges to see what the filter does when the browser paints them."],
        // Workers & speed
        "Render pipeline": ["How many redraws do I need?","Two changes scheduled for frame 1 can share a redraw. A change for frame 2 needs another one."],
        "Profiling": ["Are both sides of the comparison in milliseconds?","60 is a frequency. Dividing 1,000 ms by 60 gives the time budget for one frame."],
        "Memory": ["Which entry can I let go of?","When a third unique key arrives, evict the oldest one to keep only two entries reachable through the cache."],
        "Typed arrays": ["Am I counting elements or bytes?","Five Float32 values take five slots but occupy twenty bytes."],
        "Worker messages": ["Who owns the bytes after the handoff?","A copy leaves both buffers usable. A transfer gives the receiver the bytes and detaches the original buffer."],
        // Browser files
        "File input": ["When can I read the name property?","The blob yields text. Parsing the text turns it into an object whose fields you can read."],
        "Export": ["Why can byte count and text length differ?","A character such as © takes one UTF-16 code unit but two bytes in a UTF-8 blob."],
        "GIF timing": ["Why vary the delay between frames?","One second has 100 hundredths. Sharing them across 24 frames requires a mix of shorter and longer delays."],
        "Object URLs": ["Who releases the temporary address?","The code that created it should clean up whether the download succeeds or throws. Both paths reach finally."],
    };

    function mapModules(host,open){
        const ns='http://www.w3.org/2000/svg';
        const svg=document.createElementNS(ns,'svg');
        svg.setAttribute('aria-hidden','true');
        svg.innerHTML='<defs><marker id="mapArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#8bafa9"/></marker></defs>';
        host.append(svg);
        const levels=[];
        const nodes=modules.map(({title,needs},i)=>{
            const level=1+Math.max(0,...needs.map(n=>levels[n-1]));
            levels.push(level);
            const button=document.createElement('button');
            button.dataset.module=i+1;
            button.textContent=(i+1)+'. '+title;
            button.onclick=()=>open(i);
            host.append(button);
            return button;
        });
        function layout(){
            if(!host.clientWidth)return;
            const vertical=host.clientWidth<780;
            host.classList.toggle('vertical',vertical);
            nodes.forEach((button,i)=>{
                const group=levels.filter(n=>n===levels[i]);
                const span=6/group.length;
                const lane=1+span*levels.slice(0,i).filter(n=>n===levels[i]).length;
                const band=lane+' / span '+span;
                button.style.gridColumn=vertical?band:levels[i];
                button.style.gridRow=vertical?levels[i]:band;
            });
            svg.querySelectorAll('path.edge').forEach(line=>line.remove());
            const rect=host.getBoundingClientRect();
            const bounds=nodes.map(b=>b.getBoundingClientRect());
            // Give each prerequisite its own arrowhead, including on narrow screens.
            modules.forEach((mod,i)=>mod.needs.forEach((n,j)=>{
                const a=bounds[n-1],b=bounds[i];
                const incoming=(j+1)/(mod.needs.length+1);
                const targets=modules.filter(m=>m.needs.includes(n));
                const outgoing=(targets.indexOf(mod)+1)/(targets.length+1);
                const x=(vertical?a.left+a.width*outgoing:a.right)-rect.left;
                const y=(vertical?a.bottom:a.top+a.height*outgoing)-rect.top;
                const u=(vertical?b.left+b.width*incoming:b.left)-rect.left;
                const v=(vertical?b.top:b.top+b.height*incoming)-rect.top;
                const mx=(x+u)/2,my=(y+v)/2;
                const p=document.createElementNS(ns,'path');
                p.setAttribute('class','edge');
                p.setAttribute('d',vertical?`M${x} ${y} C${x} ${my} ${u} ${my} ${u} ${v}`:
                    `M${x} ${y} C${mx} ${y} ${mx} ${v} ${u} ${v}`);
                p.setAttribute('marker-end','url(#mapArrow)');
                svg.append(p);
            }));
        }
        new ResizeObserver(layout).observe(host);
        layout();
        return nodes;
    }

    function mount({read,sources}){
        const $=id=>document.getElementById(id);
        let index=0,enabled=false,onFrame=null;
        const experiments=[
            {
                article:'HTML/Reference/Elements/script',
                label: 'Structure', title: 'Where does the program start?',
                text: 'HTML creates elements in document order. A classic script runs when the parser reaches it. The first scripts publish objects on globalThis. The last script, app.js, keeps its changing state private inside a function. A closure such as read() can still reach that state.',
                task: 'Read the order of the script tags. Which files are loaded before the event handlers in app.js? Find the handler attached to a control.',
                action: 'Trace startup', sources: [ 'applyChange', 'schedule' ],
                run ()
                {
                    const files = Array.from( document.scripts, s => s.getAttribute('src') );
                    return files.join(' → ') + '\n' + files.length + ' script elements';
                }
            },
            {
                article:'API/Document/querySelector',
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
                article:'API/EventTarget/addEventListener',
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
                        print(log.map( item => item.label + (item.count > 1 ? ' × ' + item.count : '') ).join('\n'));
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
                article:'API/Window/structuredClone',
                label:'State', title:'Which copy shares its settings?',
                text:'A shallow copy shares nested objects. structuredClone makes a separate copy of the data. This lets an editor try a change before committing it to the application.',
                task:'Set a trial duration. Compare the original, a shallow copy and a deep copy. The live controls stay unchanged.',
                input:['Trial duration (s)',20,1,60], action:'Compare copies', sources:['saveDraft','loadDesign'],
                run(seconds){
                    const original = {playback:{duration:read().state.duration}};
                    const shallow = {...original};
                    const deep = structuredClone(original);
                    shallow.playback.duration = seconds;
                    return 'Original ' + original.playback.duration
                        + ' · Shallow ' + shallow.playback.duration
                        + ' · Deep ' + deep.playback.duration;
                }
            },
            {
                article:'API/Window/setTimeout',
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
                article:'API/Window/requestAnimationFrame',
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
                article:'JavaScript/Guide/Closures',
                label: 'Hooks', title: 'Subscribe to the studio’s draw loop',
                text: 'A callback is a function passed as a value. A hook is a place where a program calls a supplied function. Here draw() calls the workshop frame hook with the current progress. The callback remembers a local counter through a closure.',
                task: 'Attach the hook, then press Play, Pause or drag the studio timeline. Compare the number of calls with the progress percentage. Detach with Stop. The artwork continues independently.',
                action: 'Attach hook', sources: [ 'draw', 'tick', 'rebuild' ],
                run ( value, print )
                {
                    let calls = 0;
                    onFrame = progress =>
                    {
                        const { playing } = read();
                        print('Draw calls = ' + (++calls) + '\nProgress = '
                            + Math.round(progress * 100) + '% · Playing = ' + playing);
                    };
                    print('Attached. Use Play or move the timeline.');
                    return () => { onFrame = null; };
                }
            },
            {
                article:'API/Blob',
                label: 'Export', title: 'Compare vector markup with pixels',
                text: 'SVG stores drawing commands in XML. M moves the pen. L draws a line. Extra coordinate pairs after M imply straight lines. PNG stores pixels. A Blob holds bytes and can be downloaded. Canvas toBlob works asynchronously, so exportPNG waits for the browser to finish encoding.',
                task: 'Try 0, 25 and 100 percent. Compare the size of the Blob with the XML length. Zoom and compare Full drawing with Current viewport. Inspect the export functions below to find where each format adds the credit.',
                input: [ 'Progress (%)', 25, 0, 100 ], action: 'Measure SVG', sources: [ 'svg', 'exportPNG' ],
                run ( percent )
                {
                    const { state, data, view } = read();
                    const xml = MandalaRenderer.svg(state,data,percent/100,document.querySelector('footer').textContent,MandalaGeometry,view);
                    return new Blob([xml]).size + ' bytes · ' + xml.length
                        + ' UTF-16 code units\n' + xml.slice(0,100);
                }
            },
            {
                label:'Call stack', title:'Which value survives a return?',
                text:'Each call creates a new execution context with its own local bindings. Nested calls form a stack. A returned function can still read the bindings where it was defined. This is lexical scope.',
                task:'Choose a depth. Follow the calls down and the returns up. Which depth does the last function remember?',
                input:['Depth',3,1,6], action:'Trace calls', sources:['schedule','rebuild'],
                article:'JavaScript/Reference/Execution_model',
                run(depth){
                    const log = [];
                    function visit(level){
                        log.push('Enter ' + level);
                        const readLevel = () => level;
                        const saved = level ? visit(level - 1) : readLevel;
                        log.push('Leave ' + level);
                        return saved;
                    }
                    const readLeaf = visit(depth);
                    log.push('Captured level = ' + readLeaf());
                    return log.join('\n');
                }
            },
            {
                label:'Pipelines', title:'Separate a calculation from its effects',
                text:'A pure function can be replaced by its result for the same inputs. Supply the scale once to create a specialized function. This is partial application. The final print to the screen is a separate effect.',
                task:'Scale the active pen widths, then add one unit. Compare that with adding one first. Change the studio pens and run again.',
                input:['Scale factor',2,1,5], action:'Compare order', sources:['applyChange'],
                article:'JavaScript/Reference/Global_Objects/Array/map',
                run(factor){
                    const { pens, penCount } = read().state;
                    const widths = pens.slice(0, penCount)
                        .filter(p => p.enabled).map(p => p.width);
                    if (!widths.length) return 'Enable a pen first.';
                    const multiply = k => width => k * width;
                    const scale = multiply(factor);
                    const add = width => width + 1;
                    const report = list => list.map(w => w.toFixed(2)).join(', ');
                    return 'Original ' + report(widths)
                        + '\nScale first ' + report(widths.map(scale).map(add))
                        + '\nAdd first ' + report(widths.map(add).map(scale));
                }
            },
            {
                label:'Async races', title:'Which preview should win?',
                text:'Two requests can finish in reverse order. Promise.all keeps the input order of the results, even when completion order differs. A version number prevents stale work from updating the preview.',
                task:'Give the old request 600 ms, then 50 ms. The new request always takes 200 ms. Press Stop to cancel both timers.',
                input:['Old request (ms)',600,0,2000], action:'Run two requests', sources:['stop','schedule'],
                article:'JavaScript/Guide/Using_promises',
                run(delay, print){
                    const controller = new AbortController();
                    const log = [];
                    let latest = 0;
                    function preview(name, ms){
                        const version = ++latest;
                        return new Promise(resolve => {
                            const id = setTimeout(() => {
                                const use = version === latest;
                                log.push(name + (use ? ' shown' : ' ignored'));
                                print(log.join('\n'));
                                resolve(name);
                            }, ms);
                            controller.signal.addEventListener('abort', () => {
                                clearTimeout(id);
                                resolve('cancelled');
                            });
                        });
                    }
                    print('Waiting for previews…');
                    Promise.all([preview('Old', delay), preview('New', 200)])
                        .then(names => {
                            if (!controller.signal.aborted)
                                print(log.join('\n') + '\nResults in request order: ' + names.join(', '));
                        });
                    return () => controller.abort();
                }
            },
            {
                label:'Pixels', title:'How many pixels does a frame need?',
                text:'Layout measures a box in CSS pixels. Painting fills pixels and compositing combines layers. A canvas has its own bitmap size. Matching the device pixel ratio can sharpen it, but doubling both dimensions quadruples the pixel count.',
                task:'Resize the window and compare the live bitmap with a device-sized estimate. Change the target refresh rate to calculate the time available per frame.',
                input:['Target Hz',60,24,240], action:'Measure the canvas', sources:['render','tick'],
                article:'API/Window/devicePixelRatio',
                run(hz){
                    const canvas = read().renderer.canvas;
                    const w = canvas.clientWidth;
                    const h = canvas.clientHeight;
                    const ratio = window.devicePixelRatio;
                    const pixels = Math.round(w * ratio) * Math.round(h * ratio);
                    return 'Layout ' + w + ' × ' + h + ' CSS px'
                        + '\nBitmap ' + canvas.width + ' × ' + canvas.height
                        + '\nAt ratio ' + ratio + ' → ' + pixels + ' pixels'
                        + '\nFrame budget ' + (1000 / hz).toFixed(2) + ' ms';
                }
            },
            {
                article:'API/Canvas_API/Tutorial/Basic_usage',
                label:'Canvas API', title:'What does the context remember?',
                text:'A canvas owns pixels. Its 2D context keeps settings for the next operation. save() records the current settings and restore() brings them back. Neither operation erases pixels already painted.',
                task:'Change the opacity for the middle rectangle. Predict the opacity of the last one after restore().',
                input:['Middle opacity (%)',35,0,100], canvas:true, action:'Compare opacity', sources:['composite'],
                run(percent, print, canvas){
                    const ctx = canvas.getContext('2d');
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.fillStyle = '#185d63';
                    ctx.fillRect(40, 75, 110, 110);
                    ctx.save();
                    ctx.globalAlpha = percent / 100;
                    ctx.fillRect(185, 75, 110, 110);
                    ctx.restore();
                    ctx.fillRect(330, 75, 110, 110);
                    return 'Final opacity = ' + ctx.globalAlpha;
                }
            },
            {
                label:'Filters', title:'What does a filter change?',
                text:'Blur spreads coverage among nearby pixels. A shadow uses the silhouette to place a colored copy behind it. A centered shadow can make a glow. Saving and restoring the context keeps the filter away from later labels.',
                task:'Increase the blur radius. Compare the same path before and after filtering. The drawing coordinates stay fixed.',
                input:['Blur radius (px)',2,0,8], canvas:true, action:'Compare filters', sources:['finishFilter','composite'],
                article:'API/CanvasRenderingContext2D/filter',
                run(blur, print, canvas){
                    const c = canvas.getContext('2d');
                    if (!('filter' in c)) return 'Canvas filters are unavailable in this browser.';
                    const ink = '#185d63';
                    const effects = {blur, shadow:3, glow:4};
                    const filter = MandalaRenderer.finishFilter(effects, 1,
                        [{enabled:true, color:ink}]);
                    c.clearRect(0, 0, 480, 260);
                    for (const x of [120, 360]){
                        c.save();
                        c.filter = x === 120 ? 'none' : filter;
                        c.strokeStyle = ink;
                        c.lineWidth = 5;
                        c.beginPath();
                        c.arc(x, 130, 75, 0, Math.PI * 2);
                        c.stroke();
                        c.restore();
                    }
                    return 'Original on the left. Filtered on the right.';
                }
            },
            {
                label:'GIF timing', title:'Fit 24 frames into 100 ticks',
                text:'SVG stores vector commands and PNG stores pixels. GIF frames use palette indices and delays in hundredths of a second. The studio rounds cumulative time to limit drift. Transparent frames clear their previous area before redrawing. Opaque frames can keep unchanged pixels.',
                task:'Try 24 and 120 pause frames on a 30-second loop. Which frames give way to the pause? Inspect encoder to find the disposal flags.',
                input:['Pause frames',24,0,120], action:'Inspect frame timing', sources:['timing','delay','encoder','exportPNG'],
                article:'API/HTMLCanvasElement/toBlob',
                run(pause){
                    const { frames, drawingFrames } = MandalaGIF.timing(30, pause);
                    const ticks = Array.from({length:frames}, (_, i) => MandalaGIF.delay(i));
                    return drawingFrames + ' drawing + ' + pause + ' held'
                        + '\nFirst delays ' + ticks.slice(0, 12).join(', ')
                        + '\nSeconds ' + ticks.reduce((sum, n) => sum + n, 0) / 100;
                }
            },
            {
                label:'State transitions', title:'Test a playback rule in isolation',
                text:'A reducer takes a state and an action and returns the next state. Keeping clock and drawing calls outside it makes the rule easy to test. This small model lets us ask what should happen when a late tick arrives after Pause.',
                task:'Choose a starting percentage. Play, tick and pause. Check that another tick leaves progress alone. Compare the model with the studio’s tick and stop functions.',
                input:['Starting progress (%)',45,0,99], action:'Test pause', sources:['tick','stop','draw'],
                article:'JavaScript/Reference/Global_Objects/Array/reduce',
                run(progress){
                    function step(state, action){
                        if (action === 'play') return {...state, playing:true};
                        if (action === 'pause') return {...state, playing:false};
                        if (!state.playing) return state;
                        const next = Math.min(100, state.progress + 10);
                        return {progress:next, playing:next < 100};
                    }
                    const initial = {progress, playing:false};
                    const paused = ['play','tick','pause'].reduce(step, initial);
                    const later = step(paused, 'tick');
                    return 'Paused at ' + paused.progress + '%'
                        + '\nLate tick ignored? ' + (later.progress === paused.progress)
                        + '\nOriginal unchanged? ' + (initial.progress === progress);
                }
            }
        ];
        const practice=root.MandalaPractice;
        const library=new Map([...practice.exercises,...experiments].map(item=>[item.label,item]));
        const lessons=modules.flatMap((mod,moduleIndex)=>mod.topics.map((name,position)=>{
            const item=library.get(name);
            if(!item)throw Error('Missing lesson '+name);
            return {...item,walkthrough:walkthroughs[name],moduleIndex,position};
        }));
        const pages=new Map(), remembered=new Map();
        let active;
        const buttons=lessons.map((lesson,i)=>{
            const button=document.createElement('button');
            button.dataset.lesson=lesson.label.toLowerCase();
            button.textContent=(lesson.moduleIndex+1)+'.'+(lesson.position+1)+' '+lesson.label;
            button.dataset.title=button.textContent;
            button.onclick=()=>show(i);
            $('topics').append(button);
            return button;
        });
        function openModule(n){
            show(remembered.get(n)??lessons.findIndex(lesson=>lesson.moduleIndex===n));
        }
        const nodes=mapModules($('moduleMap'),openModule);
        function related(id,label,list){
            const host=$(id);
            host.replaceChildren();
            if(!list.length)return;
            host.append(label+' ');
            for(const n of list){
                const button=document.createElement('button');
                button.textContent=n+'. '+modules[n-1].title;
                button.onclick=()=>openModule(n-1);
                host.append(button);
            }
        }
        function show(i){
            if(active&&i===index)return;
            active?.stop();
            index=i;
            const lesson=lessons[i],n=lesson.moduleIndex,mod=modules[n];
            remembered.set(n,i);
            nodes.forEach((button,j)=>{
                if(j===n)button.setAttribute('aria-current','step');
                else button.removeAttribute('aria-current');
            });
            $('moduleName').textContent=(n+1)+'. '+mod.title;
            $('moduleGoal').textContent=mod.goal;
            $('stepNumber').textContent='Lesson '+(lesson.position+1)+' of '+mod.topics.length;
            related('requirements','Builds on',mod.needs);
            related('branches','Leads to',modules.flatMap((m,j)=>m.needs.includes(n+1)?[j+1]:[]));
            buttons.forEach((button,j)=>{
                button.hidden=lessons[j].moduleIndex!==n;
                if(j===i)button.setAttribute('aria-current','step');
                else button.removeAttribute('aria-current');
            });
            $('previous').disabled=i===0;
            $('next').disabled=i===lessons.length-1;
            if(!pages.has(i))pages.set(i,practice.page(lesson,sources,buttons[i]));
            active=pages.get(i);
            $('lessonBody').replaceChildren(active.host);
        }
        function step(delta){
            show(index+delta);
            buttons[index].focus({preventScroll:true});
            $('moduleName').scrollIntoView({block:'start'});
        }
        $('previous').onclick=()=>step(-1);
        $('next').onclick=()=>step(1);
        return {
            frame(progress){onFrame?.(progress)},
            visible(visible){
                if(enabled===visible)return;
                enabled=visible;
                if(!enabled)active?.stop();
                else if(!active)show(0);
            }
        };
    }
    root.MandalaLessons={mount,modules};
})(globalThis);
