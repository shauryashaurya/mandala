(function(root){
    'use strict';
    // The curriculum specifies order. Each row holds the reading, prompt,
    // starter, hint and pairs of test inputs and expected values.
    function prepare([label,article,text,task,code,hint,...cases]){
        const tests=[];
        for(let j=0;j<cases.length;j+=2)tests.push([cases[j],cases[j+1]]);
        return {label,article,text,task,code,hint,tests};
    }
    const exercises=[
        ["First function", "JavaScript/Guide/Functions",
            "A function is a reusable block of code. In solve(x), x is a local name for the input. The declaration const fee = 2 gives 2 a name that cannot be reassigned. return ends the call and sends its result to the caller.",
            "Return the input plus a service fee of 2. Run the starter once, then edit the return value and run it again.",
            "const fee = 2\nreturn x",
            "Add fee to x in the return statement.", 3, 5, 8, 10],
        ["Dynamic typing", "JavaScript/Data_structures",
            "Dynamic typing means each value has a type and a variable can hold values of different types. Try let value = \"4\" followed by value = Number(value). The text becomes a number. A const name can only be assigned at initialization. The typeof operator reports a type as text.",
            "The input is text from a form. Convert it to a number and report the type before and after, separated by an arrow.",
            "let value = x\nconst before = typeof value\nvalue = x\nreturn before + \" → \" + typeof value",
            "Change the second assignment to value = Number(x).", "12", "string → number", "0", "string → number"],
        ["Coercion", "JavaScript/Guide/Grammar_and_types",
            "The value of a text field is a string, even when it looks like a number. Coercion is automatic conversion. Adding a number to text converts the number to text and joins the two strings. Number(\"4\") produces the number 4, so adding 1 gives 5.",
            "Return one more than the numeric input. Compare the output before and after conversion.",
            "return x + 1",
            "Convert with Number before adding.", "4", 5, "12", 13],
        ["Strict equality", "JavaScript/Reference/Operators/Strict_equality",
            "An assignment (=) stores a value. A comparison returns true or false. Loose equality (==) can convert the operands, so \"0\" == 0 is true. Strict equality (===) keeps their types distinct.",
            "Accept only the number zero. Try the starter and see which other inputs it accepts.",
            "return x == 0",
            "Change the comparison operator to ===.", 0, true, "0", false, false, false, "", false, null, false],
        ["Truthiness", "JavaScript/Reference/Global_Objects/Boolean",
            "A condition converts a value to a Boolean. Zero, NaN, false, null, undefined and the empty string are falsy. Nonempty strings, including \"false\" and \"0\", are truthy. Boolean(x) makes this conversion explicit.",
            "Return the Boolean that an if condition would see. Compare the string \"false\" with the value false.",
            "return x === true",
            "Use Boolean(x) to test truthiness.", "false", true, false, false, "", false, 0, false, "0", true],
        ["Short circuits", "JavaScript/Reference/Operators/Logical_AND",
            "With a && b, JavaScript evaluates b only if a is truthy. With a || b it evaluates b only if a is falsy. Both operators return the last operand evaluated. The ! operator reverses a truth test.",
            "Keep a value only when it passes both bounds, including 1 and 10. Return a Boolean.",
            "return x >= 1 || x <= 10",
            "Use && between the comparisons.", 0, false, 1, true, 10, true, 11, false],
        ["Defaults", "JavaScript/Reference/Operators/Nullish_coalescing",
            "A missing argument or a variable declared with let but given no initial value has the value undefined. Use null to mark a deliberately empty value. The ?? operator uses its fallback only for null or undefined. The || operator also replaces zero, false and empty text.",
            "Use 90 when the input is missing. Keep an explicit zero.",
            "return x || 90",
            "Try x ?? 90.", 0, 0, null, 90, 12, 12],
        ["Branching", "JavaScript/Guide/Control_flow_and_error_handling",
            "An if statement runs its block only when a condition is true. A comparison such as x > 0 produces a Boolean. An early return lets the remaining code handle the other case.",
            "Return \"ready\" for positive inputs and \"empty\" for everything else.",
            "if (x >= 0) return \"ready\"\nreturn \"empty\"",
            "What happens for exactly zero?", 1, "ready", 0, "empty", -1, "empty"],
        ["Validation", "JavaScript/Reference/Global_Objects/Number/isFinite",
            "Converting text to a number can produce NaN, which means the conversion failed. A finite number can still be outside the allowed range. Check both conditions before accepting the input.",
            "A finite check excludes infinity and NaN. Return a positive numeric duration or 1 when invalid.",
            "const n = Number(x)\nreturn n",
            "Combine Number.isFinite(n) with a range check.", "-2", 1, "7", 7, "abc", 1],
        ["Template strings", "JavaScript/Reference/Template_literals",
            "Backticks create a template literal. JavaScript evaluates each expression inside ${…} and inserts its text. Ordinary quotes leave the placeholder as written.",
            "Produce a label containing the input followed by the unit in seconds.",
            "return \"${x} s\"",
            "Replace the ordinary quotes with backticks.", 3, "3 s", 0, "0 s"],
        ["Array indexing", "JavaScript/Reference/Global_Objects/Array",
            "An array groups values in order. Square brackets select an item by index, starting at 0. The length property counts positions. Reading a missing index normally gives undefined.",
            "Return the last item of each nonempty list. Check the case with just one item.",
            "return x[x.length]",
            "The last index is one less than the length.", ["red","blue"], "blue", [8], 8, [1,3,5], 5],
        ["Inspecting types", "JavaScript/Reference/Operators/typeof",
            "Primitive values include strings, numbers, booleans, undefined, null, bigints and symbols. Objects include arrays. Two surprises are typeof null and typeof [], which both return \"object\". Test null directly and use Array.isArray for arrays.",
            "Label null and arrays separately. Use typeof for the other inputs.",
            "if (x === null) return \"null\"\nreturn typeof x",
            "Before returning typeof x, check Array.isArray(x) and return \"array\" when true.", [1], "array", null, "null", {}, "object", 3, "number", false, "boolean"],
        ["Iteration", "JavaScript/Guide/Loops_and_iteration",
            "An array stores values in order. A for…of loop visits them one at a time. A variable declared with let can hold a running total because it can be reassigned.",
            "Return the sum of all the numbers. An empty list has a total of zero.",
            "let total = 0\nfor (const item of x) {\n  total = item\n}\nreturn total",
            "Include the previous total when you assign the next one.", [2,3,4], 9, [], 0],
        ["Counted loops", "JavaScript/Reference/Statements/for",
            "A for loop initializes its counter once, checks a condition before each pass, then runs an update. Here i++ adds one to i and push appends an item to a list.",
            "Return every index from 0 up to but excluding x. An input of zero should produce no indices.",
            "const indices = []\nfor (let i = 0; i <= x; i++) {\n  indices.push(i)\n}\nreturn indices",
            "Stop when i reaches x.", 3, [0,1,2], 0, []],
        ["Destructuring", "JavaScript/Reference/Operators/Destructuring",
            "An array pattern gives names to positions. In const [first, second] = list, the first name receives the element at index 0. Creating a new array leaves the input unchanged.",
            "Swap the array items, preserving both signs.",
            "const [a,b] = x\nreturn [a,b]",
            "Reverse the names in the returned array.", [4,6], [6,4], [-3,2], [2,-3]],
        ["Parameters", "JavaScript/Reference/Functions/Default_parameters",
            "A parameter is a name in a function definition. An argument is a value passed at a call. A default parameter applies when an argument is missing or undefined. Passing zero or null supplies a value.",
            "Make the omitted step default to 1. Keep an explicit step of zero.",
            "function add(n, step) {\n  return n + step\n}\nreturn [add(x), add(x, 0)]",
            "Declare step = 1 in the parameter list.", 4, [5,4], 0, [1,0]],
        ["Arrow functions", "JavaScript/Reference/Functions/Arrow_functions",
            "A function expression creates a function value you can assign to a name. In n => n + 1 the expression becomes the result. A body enclosed in braces needs an explicit return. Calling the function uses parentheses in either form.",
            "Make both versions return the same number.",
            "const first = n => n + 1\nconst second = n => { n + 1 }\nreturn [first(x), second(x)]",
            "Add return inside the braces.", 3, [4,4], -1, [0,0]],
        ["Block scope", "JavaScript/Reference/Statements/let",
            "Braces create a block. A variable declared with let inside the block is visible only there. Declare a binding in the nearest enclosing block that needs to read it.",
            "A let binding lives inside its braces. Return the doubled value after the block ends.",
            "if (x > 0) { let y = 2*x }\nreturn y",
            "Declare y before the block and assign inside.", 2, 4, 7, 14],
        ["var hoisting", "JavaScript/Reference/Statements/var",
            "Inside a function, a local var name exists from entry and initially holds undefined. Its initializer runs only when execution reaches it. A var declared inside an if block still belongs to the surrounding function.",
            "Run the starter. Why is the first type undefined? Move the assignment earlier so both reads see the input.",
            "const before = typeof value\nvar value = x\nreturn [before, typeof value]",
            "Move the entire var line above the first read.", 2, ["number","number"], "2", ["string","string"]],
        ["Temporal dead zone", "JavaScript/Reference/Statements/let",
            "The temporal dead zone lasts from the start of a scope until a let or const binding is initialized. Reading it early throws ReferenceError, even with typeof. An inner binding hides the outer name for the entire block.",
            "An inner const hides the outer binding from the start of its block. Make y use the outer scale.",
            "const scale = 2\n{\n  const y = x*scale\n  const scale = 4\n  return y\n}",
            "Remove the inner declaration.", 5, 10, 8, 16],
        ["Hoisting", "Glossary/Hoisting",
            "Hoisting describes how declarations affect earlier code in their scope. On entering a function, a local function declaration is already callable, a local var starts as undefined, and let and const are still uninitialized. Assignments run in source order.",
            "Run the early call with const. Then try var and compare the errors. Finally replace the arrow assignment with a function declaration below the call.",
            "return square(x)\nconst square = n => n*n",
            "The const read throws ReferenceError. Calling undefined with var throws TypeError. Try function square(n) { return n*n } below the return.", 4, 16, 9, 81],
        ["Closure", "JavaScript/Guide/Closures",
            "A closure is a function together with access to the variables around it when it was created. It can keep reading and changing those variables after the outer function has returned.",
            "Run the starter. Then make each call save the new value of n, so the first test gives [3, 4].",
            "function make(n) {\n  return () => n + 1\n}\nconst next = make(x)\nreturn [next(), next()]",
            "Use a block inside the arrow. First assign n = n + 1, then return n.", 2, [3,4], 6, [7,8]],
        ["Independent counters", "JavaScript/Guide/Closures",
            "Every call to make creates a fresh n. Two names can point at the same returned function, or you can call make twice to give each counter its own memory.",
            "Make a and b count independently from the same starting value.",
            "function make(n) {\n  return () => ++n\n}\nconst a = make(x)\nconst b = a\nreturn [a(), b(), a()]",
            "Call make again when creating b.", 2, [3,3,4], 0, [1,1,2]],
        ["IIFEs", "Glossary/IIFE",
            "An immediately invoked function expression (IIFE) runs as soon as JavaScript evaluates it. The outer parentheses group the function expression. The final parentheses call it. Local variables stay private unless the function shares them.",
            "Run the setup once. Return the computed fee and the type of the name rate outside the function.",
            "const fee = (function () {\n  const rate = 2\n  return rate * x\n})\nreturn [typeof fee === \"function\" ? \"waiting\" : fee, typeof rate]",
            "Put () immediately after the closing parenthesis of the function expression.", 4, [8,"undefined"], 0, [0,"undefined"]],
        ["Loop bindings", "JavaScript/Guide/Closures",
            "The arrow () => i creates a function that reads i later. Here push stores those functions in an array and map calls each one after the loop. A loop using var shares one binding. A for loop with let gives each iteration its own binding.",
            "Each closure needs its own loop index. Predict the value of i after the loop. Return indices from zero.",
            "const jobs=[]\nfor(var i=0;i<x;i++) jobs.push(()=>i)\nreturn jobs.map(f=>f())",
            "let creates a binding per iteration.", 3, [0,1,2], 2, [0,1]],
        ["Recursion", "JavaScript/Reference/Execution_model",
            "Each nested call waits for its result on the call stack. A recursive function calls itself on a smaller input. A base case returns directly so the waiting calls can finish.",
            "Sum the integers from 1 to x without overflowing the stack.",
            "function sum(n){ return n + sum(n-1) }\nreturn sum(x)",
            "Return zero when n reaches zero.", 4, 10, 6, 21],
        ["Dot and bracket notation", "JavaScript/Reference/Operators/Property_accessors",
            "An object groups values under property keys. In {width: 3}, width is the key and 3 is its value. The expressions pen.width and pen[\"width\"] read the same property. Bracket notation also accepts keys with spaces, such as pen[\"line width\"].",
            "Update width using brackets, then read it both ways. Keep the separate property named line width unchanged.",
            "const pen = {width: 1, \"line width\": 4}\npen[\"line width\"] = x\nreturn [pen.width, pen[\"width\"], pen[\"line width\"]]",
            "Assign x to pen[\"width\"].", 7, [7,7,4], 0, [0,0,4]],
        ["Dynamic keys", "JavaScript/Reference/Operators/Property_accessors",
            "A dot uses the literal name that follows it. Brackets evaluate an expression to find the key. If key holds \"width\", settings[key] reads settings.width, while settings.key looks for a property named \"key\". This is how an object can serve as a dictionary.",
            "Look up the setting whose name was passed as x. Try a key that contains a space.",
            "const settings = {width: 3, \"line color\": \"blue\", x: 0}\nreturn settings.x",
            "Put the variable x inside brackets without quotes.", "width", 3, "line color", "blue", "x", 0],
        ["Object literals", "JavaScript/Reference/Operators/Object_initializer",
            "Braces can create an object. The shorthand {width} means {width: width} when a variable named width exists. A computed key such as {[field]: value} uses the value of field as the property name.",
            "Create a one-property object using x as the key and 5 as its value.",
            "const value = 5\nreturn {x: value}",
            "Put square brackets around x inside the object literal.", "width", {"width":5}, "height", {"height":5}],
        ["Missing properties", "JavaScript/Reference/Operators/Optional_chaining",
            "Reading a missing property normally returns undefined. Reading a property of null or undefined throws. Optional chaining (?.) stops at either value and gives undefined. Combine it with ?? for a fallback.",
            "Return the saved width, including zero. Use 1 when the pen or width is missing.",
            "return x.pen.width || 1",
            "Try x.pen?.width ?? 1.", {"pen":{"width":0}}, 0, {"pen":null}, 1, {}, 1, {"pen":{"width":4}}, 4],
        ["Object entries", "JavaScript/Reference/Global_Objects/Object/entries",
            "Object.entries turns the object's own enumerable string properties into [key, value] pairs. A for…of loop can unpack each pair into two names. This lets one loop process settings without knowing their keys in advance.",
            "Return a list of key=value strings in the order supplied by Object.entries.",
            "const labels = []\nfor (const [key, value] of Object.entries(x)) {\n  labels.push(key)\n}\nreturn labels",
            "Use a template literal inside push, such as `${key}=${value}`.", {"width":0,"visible":false}, ["width=0","visible=false"], {"name":"demo"}, ["name=demo"], {}, []],
        ["Identity", "JavaScript/Guide/Working_with_objects",
            "Two names can refer to one object. Even with const you can change its properties, and both names see the edit. The spread expression {...a} creates a new object with a shallow copy of the properties. Nested objects are still shared.",
            "Two variables can refer to the same object. Update the copy and return both widths. Preserve the original.",
            "const a = {width:x}\nconst b = a\nb.width++\nreturn [a.width,b.width]",
            "Spread a into a fresh object.", 3, [3,4], 6, [6,7]],
        ["Receiver", "JavaScript/Reference/Operators/this",
            "Both pen.read() and pen[\"read\"]() call the method with pen as this. Saving the function in another variable loses that receiver. A plain strict-mode call supplies undefined as this.",
            "In strict mode a detached method loses its receiver. Return the width using a method call.",
            "const pen={width:x, read(){return this.width}}\nconst read=pen.read\nreturn read()",
            "Call pen.read() instead.", 3, 3, 8, 8],
        ["Call and apply", "JavaScript/Reference/Global_Objects/Function/apply",
            "A function can operate on different receivers. call and apply invoke it immediately with a chosen this. They differ in whether the remaining inputs arrive individually or as an array-like value.",
            "Make both calls compute the same result.",
            "function move(a,b){return this.x+a+b}\nconst p={x}\nreturn [move.call(p,1,2),move.apply(p,1,2)]",
            "Pass [1,2] as the second argument to apply.", 2, [5,5], 5, [8,8]],
        ["Bind", "JavaScript/Reference/Global_Objects/Function/bind",
            "bind creates another function with a fixed receiver. A callback is a function handed to other code to call. An array’s map method calls its callback synchronously for each present item.",
            "Bind the receiver before passing the callback to map.",
            "const pen={k:x, scale(v){return this.k*v}}\nreturn [1,2].map(pen.scale)",
            "Use .bind(pen) on the method.", 3, [3,6], 5, [5,10]],
        ["Arrow context", "JavaScript/Reference/Functions/Arrow_functions",
            "An arrow function reads this from the enclosing scope. An ordinary nested function gets its own this from how it is called. This distinction matters inside methods that create callbacks.",
            "Arrows capture this lexically. Make the nested read function keep the outer method receiver.",
            "const p={x, get(){\n  function read(){return this.x}\n  return read()\n}}\nreturn p.get()",
            "Replace the inner function with const read = () => this.x.", 3, 3, 8, 8],
        ["Prototype chain", "JavaScript/Guide/Inheritance_and_the_prototype_chain",
            "Property lookup checks the object first and then walks its prototypes. An own property with the same name hides an inherited one. Removing the own property reveals the inherited value.",
            "An own property shadows a prototype property. Remove the override so the inherited width is visible.",
            "const p=Object.create({width:x})\np.width=0\nreturn p.width",
            "delete p.width removes the own property.", 3, 3, 7, 7],
        ["Own properties", "JavaScript/Reference/Global_Objects/Object/hasOwn",
            "An object can inherit properties from its prototype. Object.hasOwn(object, key) checks whether the object itself defines the key. Checking the value alone misses properties set to false, zero or undefined.",
            "Report whether the settings define x directly. Watch what happens for the inherited method toString.",
            "const settings = {visible: false, width: 3}\nreturn Boolean(settings[x])",
            "Pass settings and x to Object.hasOwn.", "visible", true, "width", true, "toString", false, "missing", false],
        ["Classes", "JavaScript/Guide/Using_classes",
            "new creates an instance and runs its constructor. A parameter lasts for the call, while a property stored on this stays with the instance. Methods on the prototype are shared.",
            "Instance methods are shared through a prototype. Store the input on the new instance and return twice its radius.",
            "class Ring {\n  constructor(r){ r=r }\n  diameter(){return this.r*2}\n}\nreturn new Ring(x).diameter()",
            "Assign to this.r.", 6, 12, 9, 18],
        ["Pure functions", "JavaScript/Guide/Functions",
            "Functional programming builds a calculation by combining functions. A pure function gives the same result for the same inputs and leaves the outside world unchanged. A side effect is an observable change such as updating a shared variable, writing to the page or saving a file.",
            "Add the fee twice in separate calls. Each call should use only its arguments. Leave the shared counter at zero.",
            "let calls = 0\nfunction price(amount, fee) {\n  calls++\n  return amount + calls\n}\nreturn [price(x, 2), price(x, 2), calls]",
            "Remove the write to calls and add fee to amount.", 4, [6,6,0], 0, [2,2,0]],
        ["Higher-order functions", "JavaScript/Reference/Global_Objects/Array/map",
            "JavaScript lets you pass a function as a value. A higher-order function accepts a function or returns one. Here x.map calls the function you give it once per item and collects the results.",
            "Functions are values. Pass a function that doubles each input to map.",
            "const twice=n=>n*2\nreturn x.map(twice(1))",
            "Pass the function itself.", [2,3], [4,6], [1,0], [2,0]],
        ["map", "JavaScript/Reference/Global_Objects/Array/map",
            "map calls your function for each present item. Its return value fills the matching position in a new array. The callback receives the item, index and original array.",
            "Convert each price from cents to dollars. Leave the original list alone.",
            "return x.map((price, index) => index / 100)",
            "Which parameter holds the price?", [125,50], [1.25,0.5], [], [], [0,300], [0,3]],
        ["filter", "JavaScript/Reference/Global_Objects/Array/filter",
            "A predicate answers a yes or no question. filter keeps the original items whose predicate results are truthy, in their original order.",
            "Keep only the even numbers.",
            "return x.map(n => n % 2 === 0)",
            "Use the method that keeps items instead of returning the answers.", [3,4,6], [4,6], [1,3], [], [0], [0]],
        ["find", "JavaScript/Reference/Global_Objects/Array/find",
            "find stops at the first item that passes a test. If none passes, the result is undefined. Use ?? to supply a fallback while preserving zero.",
            "Return the first nonnegative number, or the text missing.",
            "return x.filter(n => n >= 0) ?? \"missing\"",
            "Switch from a list of matches to a single match.", [-1,0,4], 0, [-3], "missing", [9,2], 9],
        ["Some and every", "JavaScript/Reference/Global_Objects/Array/some",
            "some stops as soon as one item passes. every stops as soon as one fails. An empty collection has no matching item and no counterexample.",
            "Return two Booleans. Is any item positive? Are all items positive?",
            "const positive = n => n > 0\nreturn [x.some(positive), x.some(positive)]",
            "Use every for the second question.", [0,1], [true,false], [1,2], [true,true], [], [false,true]],
        ["Reduce and fold", "JavaScript/Reference/Global_Objects/Array/reduce",
            "A fold carries a running result, called the accumulator, through a collection. JavaScript’s reduce folds from left to right. Each call receives the previous result and the current item. Its return becomes the next result.",
            "Multiply the items. Choose a starting value that leaves the first factor unchanged. What will reduce return for an empty list?",
            "return x.reduce((product, n) => product * n, 0)",
            "Multiplying by 1 leaves a number unchanged.", [2,3,4], 24, [], 1, [7,0], 0],
        ["Fold direction", "JavaScript/Reference/Global_Objects/Array/reduceRight",
            "reduceRight visits the last item first. Like reduce, it passes the accumulator first and the current item second. Changing the visit order matters for operations such as string concatenation.",
            "Join the letters in reverse order without modifying x.",
            "return x.reduce((text, letter) => text + letter, \"\")",
            "Switch the direction of the fold.", ["a","b","c"], "cba", [], "", ["x","y"], "yx"],
        ["Filter and reduce", "JavaScript/Reference/Global_Objects/Array/reduce",
            "filter keeps the items that pass a test. reduce carries an accumulator from one item to the next. An explicit initial value also gives an empty input a defined result.",
            "Keep positive values and sum them. An initial accumulator handles empty lists.",
            "return x.filter(n=>n<0).reduce((a,n)=>a+n)",
            "Change the predicate and supply 0 to reduce.", [1,-1,4], 5, [], 0],
        ["flatMap", "JavaScript/Reference/Global_Objects/Array/flatMap",
            "flatMap transforms each item and flattens one array level. Return [] to skip an item, [v] for one result, or [a, b] for two.",
            "Produce a single list containing each positive number and its negative. Skip zero.",
            "return x.map(n => n > 0 ? [n, -n] : [])",
            "Change the array method. The callback already produces the pieces.", [2,0,3], [2,-2,3,-3], [0], []],
        ["forEach and effects", "JavaScript/Reference/Global_Objects/Array/forEach",
            "forEach calls a function for each present item and discards its return value. It works well for actions such as sending a message. Use map when the callback results are the data you want.",
            "Send each item to the supplied log and return the log.",
            "const log = []\nconst send = item => log.push(item)\nreturn x.forEach(send)",
            "Run forEach on its own line. Then return log.", ["a","b"], ["a","b"], [], []],
        ["Immutable updates", "JavaScript/Reference/Operators/Spread_syntax",
            "Spread creates a shallow copy. Nested objects still share identity. To update a nested field independently, copy each object along the path to that field.",
            "A shallow spread shares nested objects. Return old and new radii after increasing only the copy.",
            "const a={pen:{r:x}}\nconst b={...a}\nb.pen.r++\nreturn [a.pen.r,b.pen.r]",
            "Copy pen as well as the outer object.", 2, [2,3], 9, [9,10]],
        ["Composition", "JavaScript/Guide/Functions",
            "Composition feeds the output of one function into another. Read outer(inner(x)) from the inside out. Reversing the order can change the result even if both functions are pure.",
            "Order matters in a transform pipeline. Scale by two before translating by ten.",
            "const scale=n=>2*n, shift=n=>n+10\nreturn scale(shift(x))",
            "The innermost call runs first.", 5, 20, 3, 16],
        ["Currying", "JavaScript/Guide/Closures",
            "Currying turns a function of two arguments into two successive calls. The first call can capture a multiplier. The second receives the value to scale.",
            "Make a reusable scaling function by supplying the factor first.",
            "const by=(k,n)=>k*n\nreturn x.map(by(3))",
            "Return an arrow from the outer arrow.", [1,2], [3,6], [0,5], [0,15]],
        ["Partial application", "JavaScript/Reference/Global_Objects/Function/bind",
            "Partial application fixes some arguments now and leaves others for later. Currying turns a multi-argument function into a chain of one-argument functions. A closure can specialize an existing function without changing its definition.",
            "Fix the prefix once. Pass a one-argument labeling function to map.",
            "function label(prefix, value) {\n  return prefix + value\n}\nconst tag = value => label(value, \"id-\")\nreturn x.map(tag)",
            "Supply the fixed prefix first and the changing value second.", [3,4], ["id-3","id-4"], [], []],
        ["Memoization", "JavaScript/Reference/Global_Objects/Map",
            "Memoization stores results by input so the same work can be reused. A cached value can be zero. Testing whether a key exists is different from checking whether its value is truthy.",
            "A cache should distinguish a stored zero from a missing key. Compute the square once.",
            "const cache=new Map()\nlet calls=0\nfunction f(n){\n if(!cache.get(n)){calls++;cache.set(n,n*n)}\n return cache.get(n)\n}\nf(x);f(x)\nreturn calls",
            "Test cache.has(n).", 0, 1, 3, 1],
        ["Generators", "JavaScript/Guide/Iterators_and_generators",
            "Calling a generator creates an iterator. It runs until yield, pauses, then resumes when another value is requested. Spreading the iterator collects its values into an array.",
            "A generator is a lazy iterable. Yield even indices below x and spread the iterator.",
            "function* indices(){\n for(let i=0;i<x;i++) yield i\n}\nreturn [...indices()]",
            "Increase i by two per iteration.", 5, [0,2,4], 4, [0,2]],
        ["DOM preview", "API/Node/textContent",
            "A DOM element has a tag and content. Assigning textContent displays text literally. The editor runs in a worker, so it returns a description that the preview turns into an element.",
            "Return a description for the preview. Use a button whose text equals the input.",
            "return {tag:\"span\",text:x}",
            "Change tag to button.", "Play", {"tag":"button","text":"Play"}, "Pause", {"tag":"button","text":"Pause"}],
        ["Propagation", "API/Event/bubbles",
            "Capture visits ancestors on the way down to a target. A bubbling event visits them again on the way up. The target appears once in this simplified path. Some events skip bubbling.",
            "Given the path from root to target, return the visit order for a bubbling event.",
            "return x.concat(x)",
            "Reverse a copy without the target for the second half.", ["root","button"], ["root","button","root"], ["a","b","c"], ["a","b","c","b","a"]],
        ["Cancellation", "API/AbortController",
            "An event listener stays subscribed until removed. Registering it with a signal lets one controller detach it. Aborting prevents future calls without undoing earlier ones.",
            "Listeners can outlive a view. Abort the subscription before dispatching a second event.",
            "const c=new AbortController(), t=new EventTarget()\nlet n=0\nt.addEventListener(\"draw\",()=>n+=x,{signal:c.signal})\nt.dispatchEvent(new Event(\"draw\"))\nt.dispatchEvent(new Event(\"draw\"))\nreturn n",
            "Call c.abort() between dispatches.", 3, 3, 6, 6],
        ["Module pattern", "JavaScript/Guide/Closures",
            "A module groups related operations behind a public interface. In a classic script, an IIFE can return an object of functions that share private variables. Mandalas uses this approach to keep working state local across scripts.",
            "Make read report the latest total while keeping total private.",
            "const counter = (() => {\n  let total = 0\n  return {\n    add(n) { total += n },\n    read() { return 0 }\n  }\n})()\ncounter.add(x)\nreturn [counter.read(), typeof counter.total]",
            "The read method can see total through its closure.", 5, [5,"undefined"], -2, [-2,"undefined"]],
        ["ES modules", "JavaScript/Guide/Modules",
            "A browser module has its own scope. A named export shares a binding with another file. The importer can give it a local name with as. In a page, a script with type=\"module\" can import other modules. Here the browser loads two temporary modules locally.",
            "Follow double from the export list to the call to twice in main.js. Fix the calculation, then try putting export directly before the function and removing the export list.",
            "function double(n) {\n  return n + 2\n}\nexport { double }",
            "You can also write export function double(n) { return n * 2 } and remove the export list.", 3, 6, 0, 0],
        ["Live imports", "JavaScript/Reference/Statements/import",
            "A named import reads the current value of an exported variable. Only the exporting module can reassign that binding. A copy taken before a call keeps the old number.",
            "Make set update the exported variable. main.js resets it before each example, saves a copy, then reads the import again after calling set.",
            "export let count = 0\nexport function set(n) {\n  let count = n\n}",
            "Remove let inside set so it updates the outer count.", 4, [0,4], -1, [0,-1]],
        ["Reducer", "JavaScript/Reference/Global_Objects/Array/reduce",
            "A reducer accepts the previous state and one action and returns the next state. A sequence of actions applies the same rule repeatedly. A constraint enforced at each step can change the final result.",
            "A reducer describes how each action changes state. Apply signed deltas and clamp after every action at zero.",
            "const step=(z,d)=>z+d\nreturn x.reduce(step,1)",
            "Use Math.max inside step.", [-3,2], 2, [1,-5], 0],
        ["Regression tests", "JavaScript/Reference/Global_Objects/Array/every",
            "A regression test records behavior that should survive an edit. Choose examples that fail for different reasons. A predicate returns true or false for each example.",
            "Check that a list contains an even number of finite measurements. Reject missing or invalid values.",
            "return x.length%2===0",
            "Combine the length test with every(Number.isFinite).", [1,null], false, [1,2], true, [1], false],
        ["Transform pipeline", "JavaScript/Reference/Global_Objects/Array/map",
            "A data pipeline separates selection from transformation. First narrow the collection, then derive a new result for each retained item. The original data should still be usable afterwards.",
            "Keep enabled items, double each r value and add 10. Keep the input unchanged.",
            "return x.map(p=>p.r)",
            "Filter by enabled before mapping the transformed radius.", [{"r":2,"enabled":true},{"r":4,"enabled":false}], [14], [{"r":5,"enabled":true}], [20]],
        ["Handling errors", "JavaScript/Reference/Statements/try...catch",
            "An exception interrupts the current operation. A surrounding try block passes control to catch, where the error has a name and a message. JSON.parse reads text as data and throws SyntaxError for invalid JSON.",
            "Parse valid JSON and return the error name on invalid input.",
            "try {\n  return JSON.parse(x)\n} catch (error) {\n  return null\n}",
            "Return error.name from catch.", "oops", "SyntaxError", "3", 3, "false", false],
        ["Promises", "JavaScript/Guide/Using_promises",
            "A promise represents a result that may arrive later. An async function always returns a promise. await pauses that function until the promise settles while the browser can keep handling other work.",
            "Wait for the value before adding 1.",
            "const result = Promise.resolve(x)\nreturn result + 1",
            "Use await to read the fulfilled result before adding.", 4, 5, 0, 1],
        ["Microtasks", "API/HTML_DOM_API/Microtask_guide",
            "A promise reaction joins the microtask queue even if its promise has already settled. await yields control. Already queued reactions can run before the function resumes.",
            "Promise reactions run after synchronous work. Wait for the queued callback before joining the log.",
            "const log=[]\nPromise.resolve().then(()=>log.push(x))\nlog.push(\"sync\")\nreturn log.join(\"/\")",
            "Insert await Promise.resolve() after the push.", 1, "sync/1", 2, "sync/2"],
        ["Exceptions", "JavaScript/Guide/Using_promises",
            "A thrown error in a promise callback rejects the resulting promise. Awaiting that rejection throws inside the current function. A nearby catch can translate it to a fallback value.",
            "Rejected promises throw at await. Return the value for valid JSON and null on parse errors.",
            "return await Promise.resolve().then(()=>JSON.parse(x))",
            "Wrap the await in try and catch.", "bad", null, "7", 7],
        ["Debounce", "API/Window/setTimeout",
            "A trailing debounce waits for a quiet interval. Each new input cancels the pending timer and starts another. This avoids repeated work while a user is typing.",
            "A trailing debounce replaces a pending timer. Emit only the final value of a synchronous burst.",
            "let timer, out=[]\nfor(const n of x){\n timer=setTimeout(()=>out.push(n),0)\n}\nawait new Promise(done=>setTimeout(done,20))\nreturn out",
            "Call clearTimeout(timer) before scheduling.", [1,2], [2], [2,3,5], [5]],
        ["Throttle", "API/Performance/now",
            "A throttle admits at most one update during a chosen interval. Compare each timestamp with the last accepted one. A rejected update must not restart the interval.",
            "Throttle by elapsed milliseconds. Keep the first event and those at least 10 ms after the last accepted event.",
            "let last=0\nreturn x.filter(t=>{\n if(t-last<10)return false\n last=t; return true\n})",
            "Allow the first event by starting at −Infinity.", [0,3,10], [0,10], [4,8,17], [4,17]],
        ["Canvas preview", "API/Canvas_API/Tutorial/Basic_usage",
            "A canvas is a bitmap. Its 2D context builds a path from coordinates, then stroke paints it. The isolated preview accepts an array of points and creates that path for you.",
            "Return a pair of points starting at [10,10]. Add each input component to the matching starting coordinate to get the endpoint.",
            "return [[10,10],x]",
            "Add 10 to both components of x.", [90,40], [[10,10],[100,50]], [20,80], [[10,10],[30,90]]],
        ["Render pipeline", "API/Window/requestAnimationFrame",
            "Several events can request the same redraw before the next paint. Combining those requests avoids duplicate work. A Set keeps the first occurrence of each value in insertion order.",
            "Coalesce repeated invalidations into one redraw for each distinct frame number, in arrival order.",
            "return x.map(frame=>frame)",
            "A Set remembers insertion order.", [1,1,2], [1,2], [3,3,3], [3]],
        ["Profiling", "API/Performance/now",
            "The frame budget is the time between refreshes. At 60 Hz the whole browser has about 16.7 ms per frame. Counting individual overruns exposes delays that an average can hide.",
            "Averages can hide a slow frame. Count frames whose durations exceed a 60 Hz budget in milliseconds.",
            "return x.filter(ms=>ms>60).length",
            "Use 1000/60 as the threshold.", [10,17,18], 2, [1,16], 0],
        ["Memory", "JavaScript/Reference/Global_Objects/Map",
            "A cache keeps its entries reachable. A size limit gives the program a point at which to release a reference. A Map iterates in insertion order, so its first key is the oldest insertion.",
            "An unbounded cache keeps entries reachable. Keep just the last two unique keys in insertion order.",
            "const m=new Map()\nfor(const key of x){m.set(key,true)}\nreturn [...m.keys()]",
            "When size exceeds two, delete m.keys().next().value.", [1,2,3], [2,3], [1,2,3,4], [3,4]],
        ["Typed arrays", "JavaScript/Guide/Typed_arrays",
            "A typed array stores values with a fixed byte size in a buffer. length counts elements. byteLength counts storage. A renderer uses the bytes per record to locate the next record.",
            "Return the number of bytes used by x Float32 elements.",
            "return new Float32Array(x).length",
            "Read byteLength.", 5, 20, 3, 12],
        ["Worker messages", "API/Web_Workers_API/Using_web_workers",
            "A worker runs separately from the page. Sending data normally copies it. Transferring an ArrayBuffer moves ownership and detaches the old buffer. structuredClone can demonstrate that handoff locally.",
            "Transfer a typed array buffer to a clone. Report original and received byte lengths after ownership changes.",
            "const a=new Uint8Array(x)\nconst b=structuredClone(a)\nreturn [a.byteLength,b.byteLength]",
            "Pass {transfer:[a.buffer]} as the options object.", 5, [0,5], 8, [0,8]],
        ["File input", "API/Blob",
            "A browser File is a kind of Blob. Its text() method returns a promise for the contents. JSON.parse turns that text into JavaScript values. A local Blob lets you try the same steps without uploading a file.",
            "Read the JSON text from the Blob and return its name field.",
            "const file = new Blob([x])\nconst text = await file.text()\nreturn text",
            "Read the name property of JSON.parse(text).", "{\"name\":\"draft\"}", "draft", "{\"name\":\"copy\"}", "copy"],
        ["Object URLs", "API/URL/createObjectURL_static",
            "An object URL gives a Blob a temporary address for a link or image. Keep it available while the consumer needs the data. Release it with revokeObjectURL when the consumer is finished.",
            "Keep the address during the simulated download, then release it even if the download throws.",
            "const log = []\nfunction download(){\n  log.push(\"use\")\n  if (x) throw Error(\"cancelled\")\n}\ntry { download() }\ncatch { log.push(\"error\") }\nreturn log",
            "Add a finally block after catch that pushes \"release\".", false, ["use","release"], true, ["use","error","release"]]
    ].map(prepare);

    // These short importers are both displayed and executed. Only tools.js is editable.
    const importers={
        'ES modules':`import { double as twice } from "./tools.js"
function solve(x) {
  return twice(x)
}`,
        'Live imports':`import { count, set } from "./tools.js"
function solve(x) {
  set(0)
  const before = count
  set(x)
  return [before, count]
}`
    };

    function reference(lesson){
        const link=document.createElement('a');
        const path=lesson.article;
        const wiki=path.startsWith('wiki/');
        const mdn='https://developer.mozilla.org/en-US/docs/';
        link.href=wiki?'https://en.wikipedia.org/'+path:mdn+(path.startsWith('Glossary/')?'':'Web/')+path;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=(wiki?'Wikipedia':'MDN')+' · '+decodeURIComponent(path.split('/').at(-1)).replaceAll('_',' ')+' ↗';
        return link;
    }

    // Only trusted code runs in the opaque frame. A fresh worker receives
    // a copy of each test input. No editor text enters the HTML parser.
    function sandbox(){
        window.onmessage=e=>{
            if(e.source!==parent || !e.ports[0])return;
            const port=e.ports[0], {program,preview,dependency}=e.data;
            const script=text=>URL.createObjectURL(new Blob([text],{type:'text/javascript'}));
            // A module import from an opaque origin needs a self-contained URL.
            const inline=text=>'data:text/javascript;charset=utf-8,'+encodeURIComponent(text);
            const modules=dependency!==undefined;
            const url=modules?inline(program.replace('./tools.js',()=>inline(dependency))):script(program);
            const worker=new Worker(url,{type:modules?'module':'classic'});
            function done(result){
                worker.terminate();
                if(!modules)URL.revokeObjectURL(url);
                port.postMessage(result);
            }
            worker.onerror=event=>{
                event.preventDefault();
                const hint=modules?'Check your syntax and export the names imported by main.js.':'Check the JavaScript syntax.';
                done({error:event.message||hint});
            };
            worker.onmessage=event=>{
                if(typeof event.data?.error==='string'){done({error:event.data.error||'An empty error was thrown.'});return}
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
        const importer=importers[label];
        const entry=importer||'"use strict"; async function solve(x){\n'+code+'\n}';
        const program=entry+'\n'+
            'Promise.all('+JSON.stringify(tests.map(t=>t[0]))+'.map(x=>solve(x))).then(v=>postMessage(v)).catch(e=>postMessage({error:e instanceof Error ? e.name+": "+e.message : String(e)}));';
        const finish=result=>{
            clearTimeout(timer);
            channel.port1.close();
            report(result);
        };
        const timer=setTimeout(()=>{frame.remove();finish({error:'Stopped after two seconds. Check loop bounds and recursion.'})},2000);
        channel.port1.onmessage=e=>finish(e.data);
        const dependency=importer?code:undefined;
        frame.onload=()=>frame.contentWindow.postMessage({program,preview:label,dependency},'*',[channel.port2]);
        // Allow the self-contained dependency only in the two module exercises.
        const scripts=importer?"'unsafe-inline' data:":"'unsafe-inline'";
        const workers=importer?'data:':'blob:';
        const policy=`default-src 'none'; script-src ${scripts}; worker-src ${workers}; connect-src 'none'`;
        frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="${policy}"><body><script>(${sandbox.toString()})()</script>`;
        box.replaceChildren(frame);
        return ()=>{clearTimeout(timer);channel.port1.close();frame.remove()};
    }
    // Compare JSON data structurally. Object insertion order does not matter,
    // but array order, missing keys and the distinction between null and NaN do.
    function matches(value,expected){
        if(value===expected)return true;
        if(!value||!expected||typeof value!=='object'||typeof expected!=='object')return false;
        if(Array.isArray(expected)){
            return Array.isArray(value)&&value.length===expected.length
                && expected.every((item,i)=>Object.hasOwn(value,i)&&matches(value[i],item));
        }
        const keys=Object.keys(expected);
        return Object.getPrototypeOf(value)===Object.prototype && Object.keys(value).length===keys.length
            && keys.every(key=>Object.hasOwn(value,key)&&matches(value[key],expected[key]));
    }
    // JSON alone turns undefined array elements and non-finite numbers into null.
    function displayValue(value,parents=new WeakSet()){
        if(typeof value==='string')return JSON.stringify(value);
        if(!value || typeof value!=='object')return String(value);
        if(parents.has(value))return '…';
        parents.add(value);
        const format=v=>displayValue(v,parents);
        const result=Array.isArray(value)
            ? '['+value.map(format).join(', ')+']'
            : '{'+Object.entries(value).map(([k,v])=>JSON.stringify(k)+': '+format(v)).join(', ')+'}';
        parents.delete(value);
        return result;
    }
    function exercise(lesson,host,button,sources,prefix){
        host.innerHTML=`<div class="lesson-content"><div>
            <h3></h3><p class="explanation"></p><p class="task"></p>
            <details><summary>Hint</summary><p></p></details>
            <details class="source"><summary>Studio source</summary><pre></pre></details></div>
            <div><label for="${prefix}editor">Edit the body of solve(x)</label>
            <textarea id="${prefix}editor" spellcheck="false" rows="8"></textarea>
            <button class="primary" id="${prefix}checkCode">Run &amp; check</button> <button id="${prefix}resetCode">Reset code</button>
            <output id="${prefix}feedback" aria-live="polite"></output><div id="${prefix}preview"></div></div></div>`;
        const get=s=>host.querySelector(s.replace("#","#"+prefix)), editor=get('#editor'), feedback=get('#feedback');
        get('h3').textContent=lesson.label;
        explain(host,lesson);
        get('.task').textContent=lesson.task+' First input: '+JSON.stringify(lesson.tests[0][0])+'.';
        get('.task').after(reference(lesson));
        get('details p').textContent=lesson.hint;
        if(lesson.key)get('pre').textContent=lesson.key+'\n'+String(sources[lesson.key]);
        else get('.source').remove();
        const importer=importers[lesson.label];
        if(importer){
            const label=get('label'),source=document.createElement('pre');
            const name=document.createElement('strong');
            name.textContent='main.js · calls your module';
            source.textContent=importer;
            label.before(name,source);
            label.textContent='Edit tools.js';
        }
        editor.value=lesson.code;
        let stop=()=>{};
        const reset=()=>{
            stop();
            feedback.textContent='';
            if(button)button.textContent=button.dataset.title;
        };
        editor.oninput=reset;
        get('#resetCode').onclick=()=>{reset();editor.value=lesson.code};
        get('#checkCode').onclick=()=>{
            reset();
            feedback.textContent='Running…';
            stop=run(get('#preview'),editor.value,lesson.tests,lesson.label,({error,values})=>{
                if(error){feedback.textContent=error;return}
                try{
                    let passed=true;
                    const rows=lesson.tests.map(([input,expected],i)=>{
                        const value=displayValue(values[i]);
                        const ok=matches(values[i],expected);
                        passed=passed&&ok;
                        return (ok?'✓ ':'✗ ')+displayValue(input)+' → '+value+' · expected '+displayValue(expected);
                    });
                    feedback.textContent=rows.join('\n').slice(0,2000);
                    if(passed&&button)button.textContent='✓ '+button.dataset.title;
                }catch{feedback.textContent='Return a JSON-compatible value.'}
            });
        };
        return ()=>{stop();if(feedback.textContent==='Running…')feedback.textContent='Stopped.'};
    }

    function explain(host,lesson){
        const intro=host.querySelector('.explanation');
        intro.textContent=lesson.text;
        if(!lesson.walkthrough)return;
        const steps=document.createElement('dl');
        steps.className='walkthrough';
        lesson.walkthrough.forEach((line,i)=>{
            const row=document.createElement(i%2?'dd':'dt');
            row.textContent=line;
            steps.append(row);
        });
        intro.after(steps);
    }

    // Each panel stops work on its own cached page when hidden.
    function page(lesson,sources,button,prefix=''){
        const host=document.createElement('div');
        host.className='workshop-page';
        if(lesson.tests)return {host,stop:exercise(lesson,host,button,sources,prefix)};
        host.innerHTML=`
          <div class="lesson-content">
            <div>
              <h3></h3><p class="explanation"></p><p class="task"></p>
              <form class="experiment">
                <label for="${prefix}labInput"></label><input id="${prefix}labInput">
                <button class="primary" id="${prefix}labRun"></button>
                <button type="button" id="${prefix}labStop" hidden>Stop</button>
              </form>
              <canvas id="${prefix}labCanvas" width="480" height="260" aria-label="Experiment output" hidden></canvas>
              <output id="${prefix}labResult" class="experiment-result"></output>
            </div>
            <div><strong>Runnable example</strong><pre class="example"></pre><p class="context"></p></div>
          </div>
          <details><summary>Explore the studio source</summary>
            <label for="${prefix}sourceName">Studio source</label>
            <select id="${prefix}sourceName"></select><pre id="${prefix}sourceCode"></pre>
          </details>`;
        const get=selector=>host.querySelector(selector);
        const field=id=>get('#'+prefix+id);
        get('h3').textContent=lesson.title;
        explain(host,lesson);
        get('.task').textContent=lesson.task;
        get('.task').after(reference(lesson));
        const example=lesson.run.toString();
        get('.example').textContent='function '+example.replace(/\n {16}/g,'\n');
        get('.context').textContent=[
            example.includes('read()')?'read() gives the current studio state and view.':'',
            example.includes('G.')?'G is MandalaGeometry.':'',
            example.includes('print')?'The workshop supplies print for output.':'',
            lesson.canvas?'canvas is the small preview beside the code.':''
        ].filter(Boolean).join(' ');
        const input=field('labInput'),label=get('label');
        input.hidden=label.hidden=!lesson.input;
        if(lesson.input){
            const [name,value,min,max]=lesson.input;
            label.textContent=name;
            if(min!==undefined)Object.assign(input,{type:'number',min,max});
            input.value=value;
            input.required=true;
        }
        const source=field('sourceName');
        for(const key of lesson.sources)source.add(new Option(key,key));
        source.onchange=()=>field('sourceCode').textContent=String(sources[source.value]);
        source.onchange();
        const canvas=field('labCanvas'),output=field('labResult'),cancel=field('labStop');
        canvas.hidden=!lesson.canvas;
        field('labRun').textContent=lesson.action;
        const print=value=>output.textContent=value;
        let cleanup;
        function stop(){
            if(!cleanup)return;
            cleanup();
            cleanup=null;
            cancel.hidden=true;
            print(output.textContent+'\nStopped.');
        }
        cancel.onclick=stop;
        get('form').onsubmit=event=>{
            event.preventDefault();
            stop();
            try{
                const value=input.type==='number'?input.valueAsNumber:input.value;
                const result=lesson.run(value,print,canvas);
                if(typeof result==='function'){
                    cleanup=result;
                    cancel.hidden=false;
                }else print(result);
            }catch(error){print(error.message)}
        };
        return {host,stop};
    }
    root.MandalaPractice={prepare,exercises,page,matches};
})(globalThis);
