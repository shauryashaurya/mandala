const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1100},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve(__dirname,'../index.html'));
 await page.waitForSelector('#sampleCount');assert.match(await page.locator('#sampleCount').textContent(),/4,251/);
 assert.match(await page.locator('#rendererBadge').textContent(),/WebGL 2/);
 // Portable drawings and deterministic, complete GIF frames.
 // Exercise the live math typesetter and the short applied workshops.
 await page.check('#mathToggle');
 await page.locator('#equations summary').first().click();
 await page.click('#drawingLab > summary');
 for(const [name,pattern] of [['Gear ratios',/sectors/],['Sampling',/26 points/],['Interpolation',/Midpoint error/],['Trails',/Fading across/]]){
  await page.selectOption('#drawingTopic',name);
  if(name==='Sampling')await page.fill('#math-labInput','25');
  await page.click('#math-labRun');
  assert.match(await page.textContent('#math-labResult'),pattern);
 }
 assert.ok(await page.locator('#equations msub').count()>10);
 assert.match(await page.textContent('#readoutKey'),/samples from zero/);
 assert.match(await page.textContent('#equations .equationStep:nth-child(2)'),/orbit multiplier/);
 assert.match(await page.textContent('#equations > details:nth-of-type(4)'),/orbit multiplier/);
 await page.locator('#equations .equationStep').nth(2).screenshot({path:path.resolve(__dirname,'../../mandala-equation-desktop.png')});
 await page.setViewportSize({width:375,height:810});
 await page.locator('#equations .equationStep').nth(1).screenshot({path:path.resolve(__dirname,'../../mandala-equation-mobile.png')});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.setViewportSize({width:1440,height:1100});
 assert.doesNotMatch(await page.textContent('#equations'),/Rprev|αprev|Cfinal|undefined/);
 await page.locator('#equations').screenshot({path:path.resolve(__dirname,'../../mandala-math-check.png')});
 await page.locator('#equations summary').first().click();
 for(const id of await page.evaluate(()=>Object.keys(MandalaGeometry.systems))){
  await page.selectOption('#system',id);
  assert.ok(await page.locator('#mathReading a[href^="https://"]').count());
  assert.ok(await page.locator('#equations .formula').evaluateAll(rows=>rows.length && rows.every(row=>{
   const figure=row.closest('figure');
   return figure.querySelector('figcaption')?.textContent && figure.querySelector('dt') && figure.querySelector('dd');
  })),id);
  if(['attractor','hypercube','pintograph'].includes(id)){
   await page.click('#math-labRun');
   assert.match(await page.textContent('#math-labResult'),{attractor:/Distance/,hypercube:/Edges = 32/,pintograph:/Rotating paper/}[id]);
  }
  if(id==='orbital')await page.fill('#math-editor','return x');
  if(await page.inputValue('#drawingTopic')==='Evaluate P'){
   await page.click('#math-labRun');
   assert.match(await page.textContent('#math-labResult'),/P = \(-?\d+\.\d+, -?\d+\.\d+\)/);
  }
  assert.deepEqual(await page.evaluate(()=>{
   const menu=document.querySelector('#drawingTopic'),current=menu.value,bad=[];
   for(const option of menu.options){
    menu.value=option.value;
    menu.dispatchEvent(new Event('change'));
    const body=document.querySelector('.drawing-body');
    if(!body.querySelector('.explanation')?.textContent||!body.querySelector('a[href^="https://"]')||
       [...body.querySelectorAll('pre')].some(el=>/^(?:\w+\n)?undefined$/.test(el.textContent)))bad.push(option.value);
   }
   menu.value=current;
   menu.dispatchEvent(new Event('change'));
   return bad;
  }),[],id);
  assert.doesNotMatch(await page.textContent('#equations'),/undefined|NaN|Infinity/);
  if(id==='pintograph'){
   assert.ok(await page.locator('#equations mfrac').evaluateAll(nodes=>nodes.some(el=>el.lastElementChild.textContent==='‖D‖2')));
  }
  if(id==='hypercube')assert.ok(await page.locator('#equations munderover').count());
  if(id==='lissajous')assert.doesNotMatch((await page.locator('#equations > details:not(#drawingLab)').allTextContents()).join(' '),/detune|swing/);
 }
 assert.equal(await page.locator('#moduleMap .edge').count(),12);
 assert.ok(await page.evaluate(()=>MandalaLessons.modules.every((m,i)=>m.needs.every(n=>n>0&&n<=i))));
 assert.equal(await page.locator('#topics button').count(),95);
 assert.ok(await page.isDisabled('#previous'));
 await page.click('#next');
 assert.equal(await page.getAttribute('#topics [aria-current]','data-lesson'),'dynamic typing');
 await page.click('#previous');
 await page.selectOption('#system','spirograph');
 assert.equal(await page.inputValue('#drawingTopic'),'Trails');
 await page.selectOption('#system','orbital');
 assert.equal(await page.inputValue('#math-editor'),'return x');
 await page.selectOption('#system','spirograph');
 await page.click('#drawingLab > summary');
 await page.uncheck('#mathToggle');
 const moduleAt=n=>page.click('[data-module="'+n+'"]');
 async function chapter(label,p=page){
  const n=await p.evaluate(k=>MandalaLessons.modules.findIndex(m=>m.topics.some(t=>t.toLowerCase()===k))+1,label);
  assert.ok(n,label);
  await p.click('[data-module="'+n+'"]');
  await p.click('[data-lesson="'+label+'"]');
 }
 assert.equal(await page.locator('#moduleMap button').count(),10);
 await page.locator('#lessons').screenshot({path:path.resolve(__dirname,'../../mandala-course.png')});
 await page.click('#branches button');
 assert.equal(await page.getAttribute('#moduleMap [aria-current]','data-module'),'2');
 await page.click('#requirements button');
 assert.equal(await page.getAttribute('#moduleMap [aria-current]','data-module'),'1');
 assert.deepEqual(await page.evaluate(()=>{
  const bad=[];
  for(const node of document.querySelectorAll('#moduleMap button')){
   node.click();
   for(const tab of document.querySelectorAll('#topics button:not([hidden])')){
    tab.click();
    const body=document.querySelector('#lessonBody');
    if(!body.querySelector('.walkthrough dt')?.textContent||!body.querySelector('.walkthrough dd')?.textContent||!body.querySelector('.explanation')?.textContent||!body.querySelector('a[href^="https://developer.mozilla.org/"]')||body.querySelector('#sourceCode')?.textContent==='undefined')bad.push(tab.textContent);
   }
  }
  return bad;
 }),[]);
 for(const [label,pattern] of [['call stack',/Captured level = 0/],['pipelines',/Scale first/],['async races',/Results in request order/],['pixels',/Frame budget/],['filters',/Filtered on the right|unavailable/],['gif timing',/Seconds 30/],['state transitions',/Late tick ignored\? true/]]){
  await chapter(label);
  await page.click('#labRun');
  if(label==='async races')await page.waitForFunction(()=>document.querySelector('#labResult').textContent.includes('request order'));
  assert.match(await page.textContent('#labResult'),pattern);
 }
 async function checkExercise(code,expected){
  if(code)await page.fill('#editor',code);
  await page.click('#checkCode');
  await page.waitForFunction(()=>document.querySelector('#feedback').textContent!=='Running…');
  const result=await page.textContent('#feedback');
  assert.match(result,expected,(await page.textContent('#lessonBody h3'))+' returned '+result);
  if(expected.source==='✓')assert.doesNotMatch(result,/✗/);
 }
 await chapter('closure');
 assert.match(await page.textContent('#topics [aria-current]'),/2\.7 Closure/);
 assert.equal(await page.locator('#lessonBody dt').count(),3);
 await page.locator('#lessons').screenshot({path:path.resolve(__dirname,'../../mandala-closure.png')});
 await checkExercise(null,/\[3, 3\]/);
 await checkExercise('function make(n){return ()=>++n}\nconst next=make(x)\nreturn [next(),next()]',/✓/);
 const examples={
  'independent counters':'const make=n=>()=>++n;const a=make(x),b=make(x);return [a(),b(),a()]',
  'iifes':'const fee=(()=>{const rate=2;return rate*x})();return [fee,typeof rate]',
  'pure functions':'const price=(n,f)=>n+f;return [price(x,2),price(x,2),0]',
  'map':'return x.map(n=>n/100)',
  'filter':'return x.filter(n=>n%2===0)',
  'find':'return x.find(n=>n>=0)??"missing"',
  'some and every':'const p=n=>n>0;return [x.some(p),x.every(p)]',
  'reduce and fold':'return x.reduce((p,n)=>p*n,1)',
  'fold direction':'return x.reduceRight((s,c)=>s+c,"")',
  'flatmap':'return x.flatMap(n=>n>0?[n,-n]:[])',
  'foreach and effects':'const log=[];x.forEach(v=>log.push(v));return log',
  'partial application':'return x.map(n=>"id-"+n)',
  'module pattern':'const c=(()=>{let n=0;return {add:x=>n+=x,read:()=>n}})();c.add(x);return [c.read(),typeof c.total]',
  'es modules':'export function double(n){return n*2}',
  'live imports':'export let count=0;export function set(n){count=n}'
 };
 for(const [name,code] of Object.entries(examples)){
  await chapter(name);
  if(name==='live imports'||name==='es modules')await checkExercise(null,/✗/);
  await checkExercise(code,/✓/);
 }
 await chapter('dynamic typing');
 await checkExercise('let v=x; const t=typeof v; v=Number(v); return t+" → "+typeof v',/✓/);
 await chapter('dot and bracket notation');
 await checkExercise('const p={width:1,"line width":4}; p["width"]=x; return [p.width,p["width"],p["line width"]]',/✓/);
 await chapter('dynamic keys');
 await checkExercise('const settings={width:3,"line color":"blue",x:0}; return settings[x]',/✓/);
 await chapter('hoisting');
 await checkExercise(null,/ReferenceError/);
 await checkExercise('return square(x)\nvar square=n=>n*n',/TypeError/);
 await checkExercise('return square(x)\nfunction square(n){return n*n}',/✓/);
 await chapter('arrow functions');
 await checkExercise(null,/undefined/);
 await checkExercise('return [NaN, null]',/NaN, null/);
 await chapter('first function');
 if(process.argv.includes('--workshop')){
  await page.setViewportSize({width:375,height:810});
  await chapter('reduce and fold');
  await page.locator('#lessons').screenshot({path:path.resolve(__dirname,'../../mandala-workshop-mobile.png')});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('Workshop and drawing algorithms: PASS');
  return;
 }
 await page.reload();
 assert.deepEqual(errors,[]);
 assert.ok(await page.evaluate(()=>document.querySelector('#lessons').nextElementSibling.id==='equations'));
 await page.selectOption('#system','orbital');
 await page.selectOption('#examples','30');
 await page.evaluate(()=>{document.querySelector('[data-section="motion"]').open=true});
 await page.fill('input[type="number"][data-key="duration"]','1');
 await page.locator('input[type="number"][data-key="duration"]').blur();
 await page.fill('#scrub','375');
 await page.click('.files summary');
 const [json]=await Promise.all([page.waitForEvent('download'),page.click('#exportJSON')]);
 const filePath=await json.path();
 await page.selectOption('#system','spirograph');
 await page.setInputFiles('#settingsFile',filePath);
 await page.waitForFunction(()=>document.querySelector('#fileStatus').textContent.startsWith('Loaded'));
 assert.equal(await page.inputValue('#system'),'orbital');
 assert.equal(await page.inputValue('#examples'),'30');
 assert.equal(await page.inputValue('#scrub'),'375');
 await page.setInputFiles('#settingsFile',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await page.waitForFunction(()=>document.querySelector('#fileStatus').textContent.includes('failed'));
 assert.equal(await page.inputValue('#examples'),'30');
 await page.check('#mathToggle');
 await page.locator('#equations').screenshot({path:path.resolve(__dirname,'../../mandala-formulas.png')});
 await page.uncheck('#mathToggle');
 await page.click('#larger');
 for(const size of [480,720,1080]){
   await page.click('#gifOptions');
   assert.deepEqual(await page.locator('#gifSize option').evaluateAll(opts=>opts.map(o=>+o.value)),[480,720,1080]);
   await page.selectOption('#gifSize',String(size));
   await page.fill('#gifPause',size===720?'0':'12');
   await page.selectOption('#gifArea',size===480?'viewport':'full');
   await page.locator('#gifTools').setChecked(size===480);
   await page.locator('#gifAlpha').setChecked(size!==1080);
   assert.equal(await page.inputValue('#exportArea'),size===480?'viewport':'full');
   assert.equal(await page.isChecked('[data-key="exportTools"]'),size===480);
   const [gif]=await Promise.all([page.waitForEvent('download',{timeout:60000}),page.click('#exportGIF')]);
   assert.match(gif.suggestedFilename(),/\.gif$/);
   const base64=require('node:fs').readFileSync(await gif.path()).toString('base64');
   const decoded=await page.evaluate(async encoded=>{
     const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
     const decoder=new ImageDecoder({data:bytes,type:'image/gif'});
     await decoder.tracks.ready;
     const count=decoder.tracks.selectedTrack.frameCount;
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=bytes[6]+256*bytes[7];
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     let total=0,first,last,alpha,guidePixels;
     let completed;
     for(let i=0;i<count;i++){
       const {image}=await decoder.decode({frameIndex:i});
       total+=image.duration;
       if(!i||i===23||i===count-1){
         ctx.clearRect(0,0,canvas.width,canvas.height);
         ctx.drawImage(image,0,0);
         const pixels=ctx.getImageData(0,0,canvas.width,canvas.width).data;
         if(i===23)completed=pixels;
         if(i>23&&!pixels.every((value,index)=>value===completed[index]))throw Error('Hold frame changed');
         alpha=pixels[3];
         if(i===0)guidePixels=pixels.subarray(0,canvas.width*Math.floor(canvas.height*.9)*4).some((v,j)=>j%4===3&&v>0);
         const ink=pixels.reduce((n,v,j)=>n+(j%4===0&&v<220&&pixels[j+3]>0?1:0),0);
         if(i===0)first=ink;else last=ink;
       }
       image.close();
     }
     decoder.close();
     return [canvas.width,count,total,first>0,last>first+100,alpha,guidePixels];
   },base64);
   assert.deepEqual(decoded,[size,size===720?24:36,size===720?1000000:1500000,true,true,size===1080?255:0,size!==720]);
   assert.equal(await page.inputValue('#scrub'),'375');
 }
 await page.fill('input[type="number"][data-key="duration"]','60');
 await page.locator('input[type="number"][data-key="duration"]').blur();
 await page.click('#gifOptions');
 assert.match(await page.textContent('#gifInfo'),/30 seconds · 24 fps · 720 frames/);
 await page.fill('#gifPause','0');
 await page.click('#exportGIF');
 await page.click('#cancelGIF');
 await page.waitForFunction(()=>!document.querySelector('#exportGIF').disabled);
 assert.equal(await page.inputValue('#scrub'),'375');
 await page.reload();
 await page.waitForSelector('#mode');
 // Check all drawing systems on the same offline page. Capture compact
 // preview rows for visual review without adding assets to the project.
 const systems=await page.evaluate(()=>Object.keys(MandalaGeometry.systems));
 assert.equal(systems.length,12);
 const traceSystem=async id=>{
  await page.selectOption('#system',id);
  assert.deepEqual(errors,[],id);
  await page.waitForSelector('[data-section="machine"]');
  const examples=id==='hypercube'?10:id==='attractor'?12:6;
  assert.equal(await page.locator('#examples option').count(),examples);
  assert.equal(await page.locator('#toolCount').count(),0);
  await page.click('#browse');
  assert.deepEqual(errors,[],id);
  await page.waitForSelector('#gallery[open] .collection button',{timeout:5000});
  assert.equal(await page.locator('.collection button').count(),examples);
  await page.locator('#gallery').screenshot({path:path.resolve(__dirname,'../../mandala-'+id+'.png')});
  await page.locator('.collection button').nth(1).click();
  assert.deepEqual(errors,[],id);
  assert.equal(await page.locator('#gallery').isVisible(),false);
  assert.equal(await page.inputValue('#examples'),'1');
  const slider=page.locator('[data-section="machine"] input[type=range]').first();
  await slider.focus(); await page.keyboard.press('ArrowRight');
  await page.fill('#scrub','500');
  await page.evaluate(()=>{
   for(const k of ['view','export'])document.querySelector('[data-section="'+k+'"]').open=true;
  });
  await page.check('[data-key="showTools"]');
  await page.check('[data-key="exportTools"]');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportSVG')]);
  const svg=require('node:fs').readFileSync(await download.path(),'utf8');
  assert.match(svg,/id="stencils"/);
  assert.doesNotMatch(svg,/NaN|Infinity/);
  assert.match(svg,/id="pen-1"/);
  if(id==='hypercube'){
   assert.match(await page.textContent('#sampleCount'),/6D .*64 vertices .*192 edges/);
   assert.equal((svg.split('id="stencils"')[0].match(/<path /g)||[]).length,96);
   await page.check('#mathToggle');
   assert.match(await page.textContent('#coordinates'),/Axis/);
   await page.uncheck('#mathToggle');
  }
  if(id==='phyllotaxis'){
   assert.equal((svg.split('id="stencils"')[0].match(/<circle /g)||[]).length,300);
   assert.doesNotMatch(svg.split('id="stencils"')[0],/<path/);
  }
  await page.uncheck('[data-key="showTools"]');
  await page.uncheck('[data-key="exportTools"]');
 };
 for(const id of systems)if(id!=='orbital')await traceSystem(id);
 await page.selectOption('#system','orbital');
 await page.check('#mathToggle');
 assert.equal(await page.locator('#examples option').count(),36);
 await page.click('#browse');
 assert.equal(await page.locator('.collection button').count(),36);
 await page.keyboard.press('Escape');
 await page.selectOption('#examples','24');
 await page.selectOption('#mathPair','1');
 assert.ok(await page.locator('#equations details[open] math').evaluateAll(rows=>rows.length>0 && rows.every(el=>el.getBoundingClientRect().height<55)));
 await page.locator('.studio').screenshot({path:path.resolve(__dirname,'../../mandala-orbital.png')});
 assert.match(await page.textContent('#coordinates'),/K =/);
 await page.selectOption('#examples','6');
 await page.selectOption('[data-key="params.mode"]','selected');
 await page.uncheck('[data-key="params.pairs.0-1"]');
 await chapter('state');
 await page.click('#labRun');
 assert.match(await page.textContent('#labResult'),/Shallow/);
 await page.waitForFunction(()=>document.querySelector('#sampleCount').textContent.includes('Select'));
 await page.check('[data-key="params.pairs.0-1"]');
 await page.click('#final');
 await page.uncheck('#learn');
 assert.ok(await page.isVisible('#equations'));
 await page.check('#learn');
 await chapter('coercion');
 await page.fill('#editor','return Number(x)+1');
 await page.click('#checkCode');
 await page.waitForFunction(()=>document.querySelector('#feedback').textContent!=='Running…');
 assert.match(await page.textContent('#feedback'),/✓/);
 await page.fill('#editor','while(true){}');
 await page.click('#checkCode');
 await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Stopped after'));
 await page.fill('#editor','return Number(x)+1');
 await chapter('dom preview');
 await page.click('#checkCode');
 await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('expected'));
 assert.equal(await page.frameLocator('#preview iframe').locator('span').textContent(),'Play');
 await chapter('canvas preview');
 await page.fill('#editor','return [[10,10],x.map(v=>v+10)]');
 await page.click('#checkCode');
 await page.frameLocator('#preview iframe').locator('canvas').waitFor();
 await moduleAt(2);
 await moduleAt(1);
 assert.equal(await page.inputValue('#editor'),'return Number(x)+1');
 await chapter('structure');
 await page.uncheck('#mathToggle');
 await page.selectOption('#system','pintograph');
 assert.equal(await page.inputValue('#examples'),'1');
 assert.equal(await page.inputValue('#scrub'),'500');
 assert.equal(await page.inputValue('[data-key="params.left"]'),'51');
 await page.selectOption('#system','spirograph');
 assert.equal(await page.inputValue('#scrub'),'1000');
 assert.equal(await page.inputValue('#mode'),'Guided');
 assert.deepEqual(errors,[]);
 // Spirograph connections share the renderer with orbital strokes.
 await page.evaluate(()=>{
   for(const id of ['fades','connections','pens','finish','motion','export'])
     document.querySelector('[data-section="'+id+'"]').open=true;
 });
 const setNumber=async(key,value)=>{
   const control=page.locator('input[type=number][data-key="'+key+'"]');
   await control.fill(String(value));
   await control.blur();
 };
 await page.selectOption('[data-key="links.mode"]','trace');
 assert.match(await page.innerText('[data-section="connections"]'),/To adjust Bend/);
 await page.selectOption('[data-key="links.mode"]','chords');
 await setNumber('links.bend',30);
 await setNumber('links.detail',10);
 await setNumber('links.instants',120);
 await setNumber('smoothing',5);
 await setNumber('smoothStrength',4);
 await page.selectOption('[data-key="pens.0.fadeMode"]','tip');
 await page.selectOption('[data-key="pens.0.widthMode"]','wave');
 await setNumber('pens.0.waves',9);
 await setNumber('pens.0.reach',270);
 await page.check('[data-key="cycleColors"]');
 await page.check('#mathToggle');
 await page.fill('#scrub','500');
 await page.waitForFunction(()=>document.getElementById('coordinates').textContent.includes('Ink 3'));
 assert.match(await page.textContent('#linkInfo'),/120 connections.*10 segments/);
 assert.match(await page.textContent('#equations'),/palette/);
 await page.selectOption('[data-key="links.mode"]','pens');
 assert.equal(await page.inputValue('input[type=number][data-key="links.bend"]'),'30');
 await page.check('[data-key="links.midpoint"]');
 await page.click('#final');
 await setNumber('duration',1);
 await setNumber('finish.shadow',2);
 await setNumber('finish.blur',.25);
 await setNumber('finish.glow',3);
 const filter=()=>page.locator('#drawing').evaluate(el=>el.style.filter);
 assert.match(await filter(),/blur.*drop-shadow.*drop-shadow/);
 await page.locator('.studio').screenshot({path:path.resolve(__dirname,'../../mandala-links.png')});
 await page.click('#play');
 assert.match(await filter(),/blur/);
 await page.click('#pause');
 await page.fill('#scrub','400');
 assert.match(await filter(),/blur/);
 await page.uncheck('#effects');
 assert.equal(await filter(),'none');
 await page.check('#effects');
 assert.match(await filter(),/blur/);
 await page.selectOption('#exportSize','900');
 async function renderedCount(){
   const [d]=await Promise.all([page.waitForEvent('download'),page.click('#exportButton')]);
   const bytes=require('node:fs').readFileSync(await d.path()).toString('base64');
   return page.evaluate(async encoded=>{
     const image=new Image();
     image.src='data:image/png;base64,'+encoded;
     await image.decode();
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=900;
     const ctx=canvas.getContext('2d');
     ctx.drawImage(image,0,0);
     return ctx.getImageData(0,0,900,850).data.reduce((n,v,i)=>n+(i%4===3&&v>0?1:0),0);
   },bytes);
 }
 const withEffects=await renderedCount();
 async function linkFrames(){
   await page.click('#gifOptions');
   await page.selectOption('#gifSize','480');
   const [movie]=await Promise.all([page.waitForEvent('download'),page.click('#exportGIF')]);
   const bytes=require('node:fs').readFileSync(await movie.path()).toString('base64');
   return page.evaluate(async encoded=>{
     const decoder=new ImageDecoder({data:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),type:'image/gif'});
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=480;
     const ctx=canvas.getContext('2d');
     const counts=[];
     for(const frameIndex of [10,23]){
       const {image}=await decoder.decode({frameIndex});
       ctx.drawImage(image,0,0);
       image.close();
       const pixels=ctx.getImageData(0,0,480,450).data;
       let total=0;
       for(let i=0;i<pixels.length;i+=4)if(pixels[i]<235)total++;
       counts.push(total);
     }
     decoder.close();
     return counts;
   },bytes);
 }
 const filteredFrames=await linkFrames();
 assert.equal(await page.inputValue('#scrub'),'400');
 for(const key of ['finish.shadow','finish.blur','finish.glow'])await setNumber(key,0);
 assert.ok(withEffects>await renderedCount());
 const plainFrames=await linkFrames();
 assert.ok(filteredFrames.every((count,i)=>count>plainFrames[i]),'GIF finishing must affect intermediate and final frames');
 await page.uncheck('#mathToggle');
 await page.reload();
 await page.waitForSelector('#mode');
 assert.equal(await page.textContent('h1'),'Mandalas');
 assert.equal(await page.textContent('footer'),'Mandalas, © Shaurya Agarwal, 2027');
 assert.equal(await page.locator('.eyebrow,.studio-heading').count(),0);
 const field=k=>page.locator('[data-key="'+k+'"]').first();
 const section=async key=>{
  const group=page.locator('[data-section="'+key+'"]');
  if(!await group.evaluate(el=>el.open))await group.locator('summary').click();
 };
 const number=async (k,v)=>{
  await field(k).fill(String(v));
  await field(k).press('Tab');
 };
 await section('view');
 await section('export');
 await section('motion');
 await field('showTools').check();
 await field('checker').check();
 await field('showHoles').uncheck();
 await field('exportTools').check();
 await page.selectOption('#exportSize','2700');
 await number('duration',21);
 await number('zoom',88);
 // Use the same artwork to check scaling and translation independently of file size.
 await page.selectOption('#exportSize','1800');
 await page.click('#smaller');
 async function pngBounds(area){
   await page.selectOption('#exportArea',area);
   const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportButton')]);
   const encoded=require('node:fs').readFileSync(await download.path()).toString('base64');
   return page.evaluate(async base64=>{
     const img=new Image();
     img.src='data:image/png;base64,'+base64;
     await img.decode();
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=img.width;
     const c=canvas.getContext('2d');
     c.drawImage(img,0,0);
     const pixels=c.getImageData(0,0,img.width,img.height-80).data;
     let left=img.width,right=0;
     for(let i=3;i<pixels.length;i+=4){
       if(!pixels[i])continue;
       const x=(i>>2)%img.width;
       left=Math.min(left,x);
       right=Math.max(right,x);
     }
     return [left,right];
   },encoded);
 }
 const fullBounds=await pngBounds('full'),viewBounds=await pngBounds('viewport');
 assert.ok(fullBounds[1]-fullBounds[0]>600);
 viewBounds.forEach((v,i)=>assert.ok(Math.abs(v-(fullBounds[i]*.8+180))<5));
 const [cropped]=await Promise.all([page.waitForEvent('download'),page.click('#exportSVG')]);
 const viewportXml=require('node:fs').readFileSync(await cropped.path(),'utf8');
 assert.deepEqual(await page.evaluate(source=>{
   const svg=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
   const transform=svg.firstElementChild;
   return [transform.getAttribute('transform'),!!transform.querySelector('#stencils'),
      !!transform.querySelector('#pen-1'),svg.lastElementChild.getAttribute('text-anchor')];
 },viewportXml),['matrix(0.8 0 0 0.8 90 90)',true,true,'end']);
 await page.click('#home');
 await page.selectOption('#exportArea','full');
 await page.selectOption('#exportSize','2700');
 await page.click('#larger');
 async function checkPrefs(){
  for(const key of ['showTools','checker','exportTools'])assert.ok(await field(key).isChecked(),key);
  assert.equal(await field('showHoles').isChecked(),false);
  assert.equal(await page.inputValue('#exportSize'),'2700');
  assert.equal(await field('zoom').inputValue(),'88');
  assert.equal(await field('duration').inputValue(),'21');
  assert.equal(await page.textContent('#magnification'),'125%');
  assert.ok(await page.locator('[data-section="view"]').evaluate(el=>el.open));
  assert.ok(await page.evaluate(()=>document.querySelector('#toolsCanvas').getContext('2d').getImageData(0,0,900,900).data.some(v=>v>0)));
 }

 await page.selectOption('#preset','triangle');
 await checkPrefs();
 await page.click('#randomize');
 await checkPrefs();
 await page.click('#reset');
 await checkPrefs();
 await page.selectOption('#preset','guided');
 await page.click('#similar');
 await checkPrefs();
 await page.click('#browse');
 await page.locator('.collection button').first().click();
 await checkPrefs();
 await page.selectOption('#mode','Advanced');
 await section('geom');
 await section('pens');
 await page.selectOption('#toolCount','4');
 await page.selectOption('[data-key="tools.3.shape"]','stadium');
 await page.selectOption('#toolCount','2');
 await page.selectOption('#toolCount','4');
 assert.equal(await page.inputValue('[data-key="tools.3.shape"]'),'stadium');
 await number('pens.0.angle',47);
 await page.selectOption('#penCount','1');
 await page.selectOption('#penCount','4');
 assert.equal(await field('pens.0.angle').inputValue(),'47');
 await page.selectOption('#mode','Guided');
 await page.selectOption('#mode','Advanced');
 assert.equal(await page.inputValue('#toolCount'),'4');
 assert.equal(await field('pens.0.angle').inputValue(),'47');
 await field('showTools').uncheck();
 await page.selectOption('#preset','classic');
 assert.equal(await field('showTools').isChecked(),false);
 await page.reload();
 await page.waitForSelector('#mode');
 await page.screenshot({path:path.resolve(__dirname,'../../mandala-preview.png'),fullPage:true});
 await chapter('structure');
 await page.click('#labRun');
 assert.match(await page.textContent('#labResult'),/geometry.js/);
 await chapter('dom');
 await page.fill('#labInput','#scrub');
 await page.click('#labRun');
 assert.match(await page.textContent('#labResult'),/input#scrub/);
 await chapter('events');
 await page.click('#labRun');
 await page.click('#fit');
 assert.match(await page.textContent('#labResult'),/fit via/);
 assert.match(await page.textContent('#labResult'),/\n/);
 await page.click('#home');
 await page.locator('#artboard').hover();
 await page.mouse.wheel(0,-100);
 await page.waitForFunction(()=>document.querySelector('#labResult').textContent.includes('wheel'));
 await page.click('#home');
 await chapter('dom');
 assert.equal(await page.inputValue('#labInput'),'#scrub');
 await page.uncheck('#learn');
 await page.check('#learn');
 assert.equal(await page.inputValue('#labInput'),'#scrub');
 for(const label of ['state','canvas api','pixels','export']){
  await chapter(label);
  await page.click('#labRun');
  assert.match(await page.textContent('#labResult'),/\d/,label);
  if(label==='canvas api')await page.locator('#lessons').screenshot({path:path.resolve(__dirname,'../../mandala-workshop.png')});
 }
 await chapter('timers');
 await page.fill('#labInput','0');
 await page.click('#labRun');
 await page.waitForFunction(()=>document.querySelector('#labResult').textContent.includes('timer at'));
 assert.match(await page.textContent('#labResult'),/synchronous code.*\npromise.*\ntimer/);
 await chapter('animation');
 await page.click('#labRun');
 await page.waitForFunction(()=>document.querySelector('#labResult').textContent.includes('Frame'));
 await page.click('#labStop');
 await chapter('hooks');
 await page.click('#labRun');
 await page.click('#final');
 assert.match(await page.textContent('#labResult'),/Draw calls/);
 await page.uncheck('#learn');
 await page.check('#learn');
 await chapter('structure');
 await page.click('#browse');
 assert.equal(await page.locator('#collection option').count(),15);
 await page.selectOption('#collection','2');
 await page.waitForFunction(()=>document.querySelectorAll('.collection button').length===18);
 await page.locator('#gallery').screenshot({path:path.resolve(__dirname,'../../mandala-ellipse.png')});
 await page.locator('.collection button').first().click();
 assert.equal(await page.inputValue('[data-key="tools.1.shape"]'),'ellipse');
 await page.click('#browse');
 await page.selectOption('#collection','14');
 await page.locator('.collection button').first().click();
 assert.equal(await page.inputValue('#toolCount'),'5');
 await page.click('[data-section="motion"] summary');
 await page.fill('input[type=number][data-key="turns"]','100');
 await page.keyboard.press('Tab');
 await page.waitForFunction(()=>document.querySelector('#samplingInfo').textContent.includes('Capped'));
 assert.match(await page.textContent('#samplingInfo'),/600 segments/);
 await page.fill('input[type=number][data-key="samplesPerTurn"]','100');
 await page.keyboard.press('Tab');
 await page.waitForFunction(()=>document.querySelector('#sampleCount').textContent.includes('10,001'));
 await number('samplesPerTurn',850);
 await page.click('#browse');
 await page.selectOption('#collection','0');
 await page.waitForFunction(()=>document.querySelectorAll('.collection button').length===36);
 assert.equal(await page.locator('.collection button').count(),36);
 await page.locator('#collections').screenshot({path:path.resolve(__dirname,'../../mandala-gallery.png')});
 await page.locator('.collection').last().scrollIntoViewIfNeeded();
 await page.locator('#gallery').screenshot({path:path.resolve(__dirname,'../../mandala-more.png')});
 await page.locator('.collection button').first().click();
 await page.selectOption('[data-key="recipe.ring"]','96');
 await page.selectOption('[data-key="recipe.wheel"]','63');
 assert.match(await page.textContent('#gearReadout'),/21 turns/);
 await page.selectOption('#symmetry','12');
 await page.selectOption('#complexity','5');
 assert.match(await page.textContent('#gearReadout'),/96 \/ 40/);
 await page.check('[data-lock="Geometry"]');
 await page.click('#similar');
 assert.match(await page.textContent('#gearReadout'),/96 \/ 40/);
 await page.click('[data-section="holes"] summary');
 await page.selectOption('#layout','Classic spiral');
 await page.selectOption('#holeChoice','0');
 await page.waitForFunction(()=>document.getElementById('holeReadout').textContent.includes('91%'));
 await page.click('#larger');
 assert.equal(await page.textContent('#magnification'),'125%');
 await page.fill('#scrub','500');
 const [svg]=await Promise.all([page.waitForEvent('download'),page.click('#exportSVG')]);
 const xml=require('node:fs').readFileSync(await svg.path(),'utf8');
 assert.ok(xml.includes(await page.textContent('footer')));
 assert.equal(await page.evaluate(text=>new DOMParser().parseFromString(text,'image/svg+xml').querySelector('path').getAttribute('d').split('L').length,xml),2126);
 await page.click('#home');
 const [plain]=await Promise.all([page.waitForEvent('download'),page.click('#exportSVG')]);
 assert.equal(require('node:fs').readFileSync(await plain.path(),'utf8'),xml);
 await page.locator('#artboard').hover();
 await page.mouse.wheel(0,-100);
 await page.waitForFunction(()=>document.getElementById('magnification').value!=='100%');
 await page.keyboard.press('0');
 assert.equal(await page.textContent('#magnification'),'100%');
 await page.selectOption('#layout','Custom');
 await page.locator('#inspector').click({position:{x:30,y:70}});
 await page.waitForFunction(()=>!document.getElementById('holeReadout').textContent.includes('91%'));
 await page.click('#reset');
 assert.equal(await page.inputValue('#mode'),'Guided');
 await page.selectOption('#preset','classic');
 await page.locator('#play').click();await page.waitForTimeout(500);await page.locator('#pause').click();
 assert.ok(Number(await page.locator('#scrub').inputValue())<1000);
 await page.locator('#final').click();assert.equal(await page.locator('#scrub').inputValue(),'1000');
 await page.click('[data-section="geom"] summary');
 await page.selectOption('[data-key="tools.1.shape"]','ellipse');
 await page.fill('input[type=number][data-key="tools.1.eccentricity"]','0.8');
 await page.keyboard.press('Tab');
 await page.waitForFunction(()=>document.getElementById('tools.1.eccentricity').value==='0.8');
 await page.locator('#toolCount').selectOption('5');assert.equal(await page.locator('.tool-card').count(),5);
 await page.click('[data-section="pens"] summary');
 await page.locator('#penCount').selectOption('6');assert.equal(await page.locator('.pen-card').count(),6);
 await page.locator('#theme').selectOption('14');
 assert.equal(await page.locator('#theme optgroup[label="<3"] option').count(),3);
 for(const index of [15,16,17]){
  await page.locator('#theme').selectOption(String(index));
  const inks=await page.evaluate(i=>MandalaGeometry.themes[i][2],index);
  assert.deepEqual(await page.locator('.pen-card input[data-key$=".color"]').evaluateAll(inputs=>inputs.map(input=>input.value)),inks);
  const secondary=await page.evaluate(i=>{const p={}; MandalaGeometry.assignInk(p,i,5);return p.color2},index);
  assert.equal(await page.locator('[data-key="pens.5.color2"]').inputValue(),secondary);
 }
 await page.locator('[data-key="pens.0.shade"]').selectOption('gradient');
 await page.locator('[data-key="pens.0.dash"]').selectOption('dashed');
 await page.click('[data-section="export"] summary');
 await page.check('[data-key="exportTools"]');
 const [styled]=await Promise.all([page.waitForEvent('download'),page.click('#exportSVG')]);
 const vector=require('node:fs').readFileSync(await styled.path(),'utf8');
 assert.match(vector,/stroke-dasharray/);
 assert.match(vector,/id="stencils"/);
 assert.equal(await page.evaluate(text=>new DOMParser().parseFromString(text,'image/svg+xml').querySelectorAll('polygon').length,vector),5);
 await page.locator('[data-key="showEducation"]').uncheck();assert.equal(await page.locator('#lessons').isVisible(),false);
 await page.locator('#closePanel').click();assert.equal(await page.locator('#settings').isVisible(),false);
 await page.locator('#togglePanel').click();assert.equal(await page.locator('#settings').isVisible(),true);
 await page.locator('#preset').selectOption('classic');
 const downloadPromise=page.waitForEvent('download');await page.locator('#exportButton').click();const d=await downloadPromise;assert.match(d.suggestedFilename(),/\.png$/);await d.saveAs(path.resolve(__dirname,'../../test-export.png'));
 assert.deepEqual(errors,[]);await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.resolve(__dirname,'../../mandala-mobile.png'),fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.check('#learn');
 await chapter('canvas api');
 await page.fill('#labInput','25');
 await page.click('#labRun');
 await page.locator('#lessons').screenshot({path:path.resolve(__dirname,'../../mandala-workshop-mobile.png')});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.click('#browse');
 await page.selectOption('#collection','14');
 await page.waitForFunction(()=>document.querySelectorAll('.collection button').length===18);
 await page.locator('#gallery').screenshot({path:path.resolve(__dirname,'../../mandala-chain.png')});
 await page.click('#dismiss');
 for(const fallback of [false,true]){
  if(fallback){
   await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     return type==='webgl2'?null:original.call(this,type,...args);
    };
   });
   await page.reload();
   assert.match(await page.textContent('#rendererBadge'),/fallback/);
   await page.click('#larger');
   await page.click('[data-section="holes"] summary');
   await page.selectOption('#layout','Classic spiral');
   await page.locator('#inspector').screenshot({path:path.resolve(__dirname,'../../mandala-inspector.png')});
   await page.locator('#artboard').screenshot({path:path.resolve(__dirname,'../../mandala-fallback.png')});
   await page.evaluate(()=>{document.querySelector('[data-section="motion"]').open=true});
   await page.fill('input[type="number"][data-key="duration"]','45');
   await page.locator('input[type="number"][data-key="duration"]').blur();
   await page.click('#gifOptions');
   await page.selectOption('#gifSize','480');
   const [movie]=await Promise.all([page.waitForEvent('download',{timeout:180000}),page.click('#exportGIF')]);
   const bytes=require('node:fs').readFileSync(await movie.path()).toString('base64');
   assert.deepEqual(await page.evaluate(async encoded=>{
      const decoder=new ImageDecoder({data:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),type:'image/gif'});
      await decoder.tracks.ready;
      const count=decoder.tracks.selectedTrack.frameCount;
      const {image}=await decoder.decode({frameIndex:count-1});
      const result=[count,image.timestamp+image.duration];
      image.close();
      decoder.close();
      return result;
   },bytes),[720,30000000]);
  }
  await section('export');
  for(const size of [900,1800,2700,3600]){
   await page.selectOption('#exportSize',String(size));
   const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportButton')]);
   const png=require('node:fs').readFileSync(await download.path()).toString('base64');
   const result=await page.evaluate(async encoded=>{
    const img=new Image();
    img.src='data:image/png;base64,'+encoded;
    await img.decode();
    const c=document.createElement('canvas'),n=c.width=c.height=img.width,k=n/900;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0);
    const ink=(x,y,w,h)=>ctx.getImageData(x*k,y*k,w*k,h*k).data.some((v,i)=>i%4===3&&v>0);
    return [img.width,img.height,ink(0,0,5,5),ink(675,870,210,20),ink(100,100,700,700)];
   },png);
   assert.deepEqual(result,[size,size,false,true,true]);
  }
  // Exercise both the GL point shader and the Canvas arc path, at mobile size.
  await page.selectOption('#system','phyllotaxis');
  await page.selectOption('#examples','0');
  await page.evaluate(()=>{
   for(const k of ['view','export'])document.querySelector('[data-section="'+k+'"]').open=true;
  });
  await page.uncheck('[data-key="showTools"]');
  await page.uncheck('[data-key="exportTools"]');
  await page.selectOption('#exportSize','900');
  await page.fill('#scrub','500');
  const [seedDownload]=await Promise.all([page.waitForEvent('download'),page.click('#exportButton')]);
  const seedPng=require('node:fs').readFileSync(await seedDownload.path()).toString('base64');
  const pixels=await page.evaluate(async encoded=>{
   const image=new Image();
   image.src='data:image/png;base64,'+encoded;
   await image.decode();
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=900;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(image,0,0);
   return ctx.getImageData(0,0,900,850).data.reduce((n,v,i)=>n+(i%4===3&&v>0?1:0),0);
  },seedPng);
  assert.ok(pixels>18000&&pixels<50000,'half of sunflower seeds: '+pixels);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('.studio').screenshot({path:path.resolve(__dirname,'../../mandala-seeds-'+fallback+'.png')});
  await page.selectOption('#system','orbital');
  await page.selectOption('#examples','30');
  await page.check('#mathToggle');
  await page.check('#learn');
  await chapter('promises',page);
  await page.click('#final');
  await page.locator('.studio').screenshot({path:path.resolve(__dirname,'../../mandala-curves-'+fallback+'.png')});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.uncheck('#mathToggle');
  await chapter('structure',page);
  await page.selectOption('#system','attractor');
  await page.selectOption('#examples','0');
  await page.click('#final');
  const original=await renderedCount();
  await page.evaluate(()=>document.querySelector('[data-section="fades"]').open=true);
  await page.selectOption('[data-key="pens.0.fadeMode"]','trail');
  await page.selectOption('[data-key="pens.0.widthMode"]','turn');
  await setNumber('pens.0.fadeMin',0);
  assert.ok(await renderedCount()<original*.65,'Trailing ink should hide early strokes');
  await page.check('#mathToggle');
  assert.match(await page.textContent('#equations'),/Runge/);
  await page.uncheck('#mathToggle');
  for(const id of [...systems,'spirograph']){
   await page.selectOption('#system',id);
   const headings=await page.locator('#settings summary').allTextContents();
   for(const title of headings)assert.doesNotMatch(title,/^\s*\d/,id);
   assert.deepEqual(headings.slice(-4),['Opacity & thickness fades','Canvas & overlays','Finish effects','Export options']);
   for(const shared of ['Pens & ink','Playback & detail','Finish effects','Canvas & overlays','Export options'])
    assert.ok(headings.includes(shared),id+' missing '+shared);
   await page.click('#final');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
  }
 }
 assert.deepEqual(errors,[]);
 await browser.close();console.log('Browser render, transport, tools, pens, lessons, panel, PNG, mobile: PASS');
})().catch(e=>{console.error(e);process.exit(1)});
