const assert=require('node:assert/strict');
const G=require('../js/geometry.js');
require('../js/renderer.js');
const {mesh,Renderer}=global.MandalaRenderer;
{
 const model=G.systemDesign('hypercube'), data=G.build(model);
 const colors=[];
 const ctx={scale(){},beginPath(){},lineTo(){},stroke(){colors.push(this.strokeStyle)}};
 MandalaRenderer.thumbnail({width:180,getContext:()=>ctx},data,model.pens);
 assert.equal(colors.length,32);
 assert.equal(new Set(colors).size,4);
 const svg=MandalaRenderer.svg(model,data,1,'credit',G);
 assert.deepEqual([...svg.matchAll(/<path [^>]*stroke="([^"]+)"/g)].map(m=>m[1]),colors);
}
const s=G.preset(), b=G.build(s);
for(let i=0;i<b.paths.length;i++){
 const m=mesh(b.paths[i],s.pens[i].width);
 assert.equal(m.length,b.paths[i].length/2*10);
 assert.ok(m.every(Number.isFinite));
 assert.equal(m[4],0);
 assert.equal(m.at(-1),1);
 assert.ok(m.at(-2)>0);
}
{
 const model=G.systemDesign('orbital');
 Object.assign(model.params,{history:'fade',tail:3,bend:25});
 const d=G.build(model);
 const m=MandalaRenderer.strokeMesh(d.paths[0],1,d.strokes);
 assert.ok(m.every(Number.isFinite));
 assert.equal(m.length,(d.paths[0].length+2*d.strokes.ranges.length)*5);
 assert.deepEqual(m.slice(0,5),m.slice(5,10));
 const svg=MandalaRenderer.svg(model,d,.5,'credit',G);
 assert.equal(svg.match(/<path d="M/g).length,3);
}
{
 const {brush,profiles,svg}=MandalaRenderer;
 const model=G.preset(), p=model.pens[0], head={x:550,y:450,t:.5};
 Object.assign(p,{width:10,opacity:1,widthMin:20,fadeMin:0,reach:100,waves:2,turnCount:2,trail:25});
 const values={none:1,ends:.5,grow:.25,shrink:.75,wave:1,turn:1,radius:.25,tip:.25,trail:0};
 for(const [mode] of profiles){
  p.fadeMode=p.widthMode=mode;
  const result=brush(p,.25,475,450,head);
  assert.ok(Math.abs(result.alpha-values[mode])<1e-6,mode);
  assert.ok(Math.abs(result.width-(2+8*values[mode]))<1e-6,mode);
 }
 p.reverse=true;
 assert.deepEqual(brush(p,.5,550,450,head),{alpha:0,width:2});
 p.reverse=false;
 p.fadeMode='radius';
 const output=svg(model,G.build(model),.5,'credit',G);
 assert.doesNotMatch(output,/NaN|undefined|Infinity/);
 assert.ok(new Set([...output.matchAll(/stroke-width="([^"]+)"/g)].map(m=>m[1])).size>10);
}
console.log('GPU mesh layout and metrics: PASS');
let createCanvas;try{({createCanvas}=require('@napi-rs/canvas'));}catch{console.log('Optional Canvas 2D pixel check skipped (install @napi-rs/canvas).');process.exit(0);}
const canvas=createCanvas(900,900),get=canvas.getContext.bind(canvas);
canvas.getContext=(kind,...args)=>kind==='webgl2'?null:get(kind,...args);
const r=new Renderer(canvas);assert.equal(r.kind,'Canvas 2D');
r.upload(b.paths,s.pens);r.draw(0);
let d=canvas.getContext('2d').getImageData(0,0,900,900).data;
assert.ok(d.every(x=>x===0));
r.draw(1);
d=canvas.getContext('2d').getImageData(0,0,900,900).data;
assert.equal(d[3],0);assert.ok(d.some((x,i)=>i%4===3&&x>0));
r.resize(1800);r.draw(.5);
d=canvas.getContext('2d').getImageData(0,0,1800,1800).data;
assert.equal(d[3],0);assert.ok(d.some((x,i)=>i%4===3&&x>0));
console.log('Canvas 2D draw, alpha, clear and resize: PASS');
