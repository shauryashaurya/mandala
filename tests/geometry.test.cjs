const assert=require('node:assert/strict');
const G=require('../js/geometry.js');
assert.equal(G.themes.length,18);
assert.deepEqual(G.themes.slice(15).map(([group])=>group),['<3','<3','<3']);
assert.equal(new Set(G.themes.map(([,name])=>name)).size,18);
for(const [,name,inks] of G.themes){
 assert.equal(inks.length,6,name);
 for(const ink of inks)assert.match(ink,/^#[0-9a-f]{6}$/i,name);
}
for(const g of ['Complementary','Harmonious','Triadic'])assert.equal(G.themes.filter(t=>t[0]===g).length,5);
for(let i=0;i<G.themes.length;i++){
 const colors=new Set();
 for(let j=0;j<6;j++){
  const pen=G.makePen(j);
  G.assignInk(pen,i,j);
  colors.add(pen.color);
  const channels=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16));
  const second=channels(pen.color2);
  const middle=channels(pen.color).map((v,k)=>(v+second[k])/2);
  assert.ok(Math.max(...middle)-Math.min(...middle)>65,pen.color+' should stay vivid at mid-gradient');
 }
 assert.equal(colors.size,6);
}
for(const name of ['classic','orbit','triangle','star','rectangle','cascade']){
 const s=G.preset(name),b=G.build(s);
 assert.equal(b.paths.length,s.penCount);
 assert.equal(b.paths[0].length,(b.steps+1)*2);
 for(const p of b.paths)assert.ok(p.every(Number.isFinite));
}
const s=G.preset();s.tools=[G.makeTool(150),G.makeTool(60)];let theta=.7;
const p=G.poses(s,theta)[1];assert.ok(Math.abs(p.x-90*Math.cos(theta))<1e-9);assert.ok(Math.abs(p.a+1.5*theta)<1e-9);
s.tools[1].side='outside';assert.ok(Math.abs(G.poses(s,theta)[1].a-3.5*theta)<1e-9);
s.turns=30;s.samplesPerTurn=3000;assert.equal(G.build(s).steps,60000);
console.log('Geometry, profiles, themes and limits: PASS');
assert.equal(G.gallery.length,36);
assert.equal(G.collections.length,1+G.shapes.length+3);
assert.equal(G.collections.flatMap(c=>c.items).length,288);
for(const collection of G.collections.slice(1)){
 const unique=new Set();
 assert.equal(collection.items.length,18);
 for(const recipe of collection.items){
  const model=G.design(recipe);
  assert.equal(model.tools.length,recipe.count);
  assert.ok(model.tools.every(t=>t.radius>=8&&t.radius<=240));
  if(recipe.shape)assert.ok(model.tools.some(t=>t.shape===recipe.shape));
  const {paths}=G.build(model);
  for(const path of paths){
   assert.ok(path.every(Number.isFinite));
   assert.ok(Math.hypot(path[0]-path.at(-2),path[1]-path.at(-1))<.001);
  }
  unique.add(paths[0].slice(0,10).join(','));
 }
 assert.equal(unique.size,18);
}
const long={...G.preset(),turns:100,samplesPerTurn:100};
assert.equal(G.build(long).steps,10000);
assert.equal(G.build({...long,samplesPerTurn:850}).steps,60000);
assert.deepEqual(G.cycle(96,40),{symmetry:12,turns:5});
assert.equal(G.preset().turns,2);
for(const recipe of G.gallery){
 const model=G.design(recipe);
 const {paths,steps}=G.build(model);
 for(const path of paths){
  assert.ok(path.every(Number.isFinite));
  assert.ok(Math.hypot(path[0]-path.at(-2),path[1]-path.at(-1))<.001);
  for(let turn=1;turn<model.turns;turn++){
   const j=2*turn*steps/model.turns;
   assert.ok(Math.hypot(path[0]-path[j],path[1]-path[j+1])>.01);
  }
 }
}
for(const layout of G.layouts){
 const holes=G.holes({...s,layout});
 assert.equal(holes.length,layout==='Custom'?s.penCount:24);
 assert.ok(holes.every(h=>h.angle>=0&&h.angle<=360&&h.radius>=0&&h.radius<=100));
}
for(const shape of ['ellipse','stadium','superellipse']){
 const model=G.preset();
 for(const tool of model.tools)Object.assign(tool,{shape,eccentricity:.95});
 assert.ok(G.build(model).paths.every(path=>path.every(Number.isFinite)));
}
assert.equal(G.profile('ellipse',1,{eccentricity:0}),1);
assert.ok(Math.abs(G.profile('ellipse',Math.PI/2,{eccentricity:.8})-.6)<1e-10);
console.log('Gallery closure, holes and oval profiles: PASS');

// All mechanisms share the same playback ranges and finite coordinate contract.
const machines=Object.entries(G.systems).filter(([id])=>!['orbital','attractor','hypercube'].includes(id));
const equations=require('../js/equations.js');
for(let i=0;i<G.systems.attractor.examples.length;i++){
 const model=G.systemDesign('attractor',i), data=G.build(model);
 assert.equal(data.steps,model.params.steps);
 assert.equal(data.flow.truncated,false);
 assert.ok(data.paths.every(path=>path.every(Number.isFinite)));
 assert.equal(G.systemGuides(model,data,.5).lines.length,2);
 assert.match(equations.describe(model,data).general.join(' '),/dx\/dt/);
}
for(const [i] of G.systems.hypercube.examples.entries()){
 const s=G.systemDesign('hypercube',i), d=G.build(s), n=s.params.dimensions;
 assert.equal(d.steps,n*2**(n-1));
 assert.equal(d.cube.vertices.length,2**n);
 assert.ok(d.paths[0].every(Number.isFinite));
 const seen=new Set();
 for(const {a,b,axis} of d.strokes.ranges){
  assert.equal(a^b,1<<axis);
  assert.ok(a<b);
  seen.add(a+','+b);
 }
 assert.equal(seen.size,d.steps);
 assert.equal(G.systemGuides(s,d,0).lines.length,0);
 assert.equal(G.systemGuides(s,d,1).lines.length,1);
 assert.match(equations.live(s,d,1),/Axis/);
 assert.doesNotMatch(JSON.stringify(equations.describe(s,d)),/NaN|undefined|Infinity|\$/);
}
assert.equal(G.systems.orbital.examples.length,36);
for(let i=0;i<36;i++){
 const model=G.systemDesign('orbital',i), drawing=G.build(model);
 const {ranges,count,per}=drawing.strokes;
 assert.equal(ranges.length,count*per);
 assert.ok(drawing.paths[0].every(Number.isFinite));
 assert.equal(ranges.at(-1).start+ranges.at(-1).size,drawing.paths[0].length/2);
 assert.match(equations.live(model,drawing,.5,0,0,0),/K =/);
}
{
 const model=G.systemDesign('orbital'), p=model.params;
 p.envelope=true;
 assert.equal(G.build(model).strokes.ratio,2);
 Object.assign(p,{count:5,instants:3000,bend:60,detail:64,midpoint:true});
 const drawing=G.build(model);
 assert.equal(drawing.strokes.pairs.length,10);
 assert.ok(drawing.paths[0].length<=120000);
 assert.ok(drawing.strokes.detail>=2);
 p.mode='adjacent';
 assert.equal(G.orbits.selected(p).length,4);
 p.mode='selected';p.pairs={};
 assert.equal(G.build(model).paths[0].length,0);
}
for(const model of [G.preset(),...Object.keys(G.systems).map(id=>G.systemDesign(id))]){
 const d=G.build(model), description=equations.describe(model,d);
 assert.doesNotMatch(JSON.stringify(description),/NaN|undefined|Infinity|\$/);
 assert.ok(equations.live(model,d,1,0,0,0).length>5);
}
assert.equal(machines.length,9);
for(const [id,spec] of machines){
 assert.equal(spec.examples.length,6);
 for(const [index,example] of spec.examples.entries()){
  const model=G.systemDesign(id,index);
  assert.equal(example.length,spec.fields.length+1,id);
  for(const [key,,min,max] of spec.fields)assert.ok(model.params[key]>=min&&model.params[key]<=max,id+' '+key);
  const drawing=G.build(model);
  for(const path of drawing.paths){
   assert.ok(path.every(Number.isFinite),id);
   assert.equal(path.length,(drawing.steps+1)*2);
   if(!['harmonograph','phyllotaxis'].includes(id))
    assert.ok(Math.hypot(path[0]-path.at(-2),path[1]-path.at(-1))<.001,id);
  }
  for(const edge of [2,3]){
   for(const field of spec.fields)model.params[field[0]]=field[edge];
   for(const u of [0,.123,.5,.978,1])assert.ok(G.trace(model,u).every(Number.isFinite),id);
  }
 }
}
for(const id of ['pintograph','rotary']){
 const machine=G.systemDesign(id);
 for(let i=0;i<=100;i++){
  const guides=[];
  G.trace(machine,i/100,guides);
  for(const [x,y,a,b] of guides.slice(-2))
   assert.ok(Math.abs(Math.hypot(x-a,y-b)-machine.params.arm)<1e-8);
 }
}
const fixed=G.systemDesign('pintograph'),rotating=G.systemDesign('rotary');
rotating.params={...fixed.params,paper:1};
const [px,py]=G.trace(fixed,.25),[rx,ry]=G.trace(rotating,.25);
assert.ok(Math.hypot(px+ry,py-rx)<1e-8);
const flower=G.systemDesign('rhodonea');
assert.ok(Math.hypot(...G.trace(flower,1/14))<1e-8);
const seedModel=G.systemDesign('phyllotaxis');
assert.equal(G.build(seedModel).steps+1,seedModel.params.seeds);
const oscillation=G.systemDesign('lissajous');
Object.assign(oscillation.params,{a:1,b:1,height:100,phase:90});
assert.ok(Math.abs(Math.hypot(...G.trace(oscillation,.37))-100)<1e-8);
const pendulum=G.systemDesign('harmonograph');
Object.assign(pendulum.params,{swing:0,detune:0,phase:90,decay:.05});
assert.ok(Math.abs(G.trace(pendulum,1)[0]-100*Math.exp(-.05*pendulum.turns))<1e-8);
const vectors=G.systemDesign('fourier');
Object.assign(vectors.params,{r2:0,r3:0,r4:0});
assert.ok(Math.abs(G.trace(vectors,.25)[1]-vectors.params.r1)<1e-8);
console.log('Nine systems, 54 examples, arm constraints, waves, points and vectors: PASS');

// Smooth closed curves across the seam and leave open endpoints fixed.
const openPath=new Float32Array([0,0,1,8,2,0]);
G.smooth(openPath,1,false);
assert.deepEqual([...openPath],[0,0,1,4,2,0]);
const wide=new Float32Array([0,0,1,0,2,8,3,0,4,0]);
G.smooth(wide,1,false,2);
assert.ok(Math.abs(wide[5]-8/3)<1e-6);
const closedPath=new Float32Array([0,0,1,8,2,0,0,0]);
G.smooth(closedPath,3,true);
assert.deepEqual(closedPath.slice(0,2),closedPath.slice(-2));
for(const id of ['pintograph','rotary','lissajous','roseEngine','rhodonea','fourier']){
 const model=G.systemDesign(id);
 const test=G.trace(model,.375);
 model.turns=1.5;
 assert.deepEqual(G.trace(model,.25),test);
 assert.equal(G.build(model).steps,1.5*G.build({...model,turns:1}).steps);
}
const linked=G.design(G.gallery[7]);
linked.cycleColors=true;
linked.smoothing=5;
Object.assign(linked.links,{mode:'chords',instants:3000,bend:35,detail:64,midpoint:true,fade:true});
const links=G.build(linked);
assert.equal(links.steps,3000);
assert.equal(links.strokes.ranges.length,6000);
assert.ok(links.paths[0].length<=120000);
assert.ok(links.paths.every(path=>path.every(Number.isFinite)));
assert.deepEqual(links.paths[0].slice(0,2),links.link.source[0].slice(0,2));
assert.match(equations.live(linked,links,.5,0),/Ink 3/);
assert.match(equations.describe(linked,links).current.join(' '),/floor/);
linked.links.mode='pens';
linked.pens[1].enabled=false;
const pair=G.build(linked);
assert.equal(pair.link.targets[0],2);
assert.equal(pair.inks[2].enabled,false);
assert.deepEqual(pair.paths[0].slice(pair.strokes.detail*2,pair.strokes.detail*2+2),pair.link.source[2].slice(0,2));
require('../js/renderer.js');
const R=global.MandalaRenderer;
assert.equal(R.inkAt(pair.inks[0],.25).color,linked.pens[1].color);
linked.links.mode='trace';
const vector=R.svg(linked,G.build(linked),1,'credit',G);
assert.equal((vector.match(/<path /g)||[]).length,10);
assert.ok(vector.includes(linked.pens[1].color));
assert.equal(R.finishFilter(linked.finish,1),'none');
console.log('Links, smoothing, cycle intervals, ink runs and SVG: PASS');

function checkGuides({general,current,guides,notation,readout}){
 assert.ok(readout && notation.length);
 for(const [i,lines] of [general,current].entries()){
  assert.equal(guides[i].length,lines.length);
  lines.forEach((line,j)=>{
   const {text,terms}=guides[i][j];
   assert.ok(text && Object.keys(terms).length && Object.values(terms).every(Boolean),line);
  });
 }
}
const gears=equations.describe(linked,G.build(linked));
checkGuides(gears);
assert.match(gears.guides[0][1].terms.m,/multiplier/);
assert.match(gears.guides[0][2].terms.σ,/inside/);
assert.match(gears.guides[0][5].terms.β,/hole/);
assert.match(gears.guides[1][0].terms['φ₀'],/°/);
// Inspect both formula forms for every starting drawing, pen and orbital pair.
for(const state of [
 ...G.collections.flatMap(group=>group.items.map(G.design)),
 ...Object.entries(G.systems).flatMap(([id,spec])=>spec.examples.map((_,i)=>G.systemDesign(id,i)))
]){
 const d=G.build(state);
 for(let pen=0;pen<state.penCount;pen++){
  for(let pair=0;pair<(d.strokes?.pairs?.length||1);pair++){
   const description=equations.describe(state,d,pen,pair);
   checkGuides(description);
   if(d.flow){
    assert.equal(description.guides[0][0].terms['dx/dt'],'rate of change of x over model time t');
    assert.match(description.guides[1][4].terms.h,/time per integration step = /);
   }
   assert.doesNotMatch(JSON.stringify(description),/NaN|undefined|Infinity|\$|Rprev|Cfinal/);
   const rows=description.current.join(' ');
   if(state.system==='lissajous')assert.doesNotMatch(rows,/exp|1\.01|0\.99/);
   if(d.flow)assert.match(rows,/k_4 = F/);
   if(!state.system)assert.match(rows,/· F_0/);
  }
 }
}
for(const [mode] of R.profiles){
 const state=G.preset();
 Object.assign(state.pens[0],{widthMode:mode,fadeMode:mode,reverse:true});
 const d=G.build(state);
 const description=equations.describe(state,d);
 checkGuides(description);
 const rows=description.current.join(' ');
 assert.doesNotMatch(rows,/undefined|NaN|\$/);
 assert.equal(rows.includes('width(f)'),mode!=='none');
 assert.equal(rows.includes('opacity(f)'),mode!=='none');
}
console.log('Formula templates, substitutions and fade modes: PASS');

require('../js/practice.js');
const {matches}=global.MandalaPractice;
assert.ok(matches({text:'Play',tag:'button'},{tag:'button',text:'Play'}));
assert.ok(!matches([2,1],[1,2]));
assert.ok(!matches(NaN,null));
assert.ok(!matches({x:1,y:2},{x:1}));
assert.ok(!matches(new Array(1),[null]));
console.log('Exercise grading: PASS');
