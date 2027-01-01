const assert=require('node:assert/strict');
const G=require('../js/geometry.js');
const files=require('../js/settings.js');
const gif=require('../js/gif.js');
function encode(s){
    return files.stringify(s,{progress:.43,camera:{x:12,y:-9,z:2},activePen:0,
        initializedPens:s.penCount,locks:['Geometry'],gifSize:720});
}
const models=[
    ...G.collections.flatMap(group=>group.items.map(recipe=>G.design(recipe))),
    ...Object.entries(G.systems).flatMap(([id,spec])=>spec.examples.map((_,i)=>G.systemDesign(id,i))),
    ...['classic','orbit','triangle','rectangle','star','cascade'].map(name=>G.preset(name))
];
// JSON encodes signed zero as zero.
for(const s of models)assert.deepEqual(files.parse(encode(s)).state,JSON.parse(JSON.stringify(s)));
for(const mutate of [
    f=>f.version=3, f=>f.state.penCount=9, f=>f.state.pens[0].color='invalid',
    f=>f.state.tools[0].radius=0, f=>f.state.recipe.ring=0,
    f=>f.state.pens[0].extra='bad',f=>f.view.gifSize=900
]){
    const file=JSON.parse(encode(models[0]));
    mutate(file);
    assert.throws(()=>files.parse(JSON.stringify(file)));
}
const old=JSON.parse(encode(models[0]));
old.format='Mandala';
old.version=1;
delete old.state.gifTransparent;
for(const key of ['gifPause','effectsEnabled','smoothStrength','links','smoothing','cycleColors','finish'])delete old.state[key];
for(const p of old.state.pens)for(const k of ['fadeMode','widthMode','fadeMin','widthMin','waves','reach','trail','reverse'])delete p[k];
delete old.state.exportArea;
assert.deepEqual(files.parse(JSON.stringify(old)).state,models[0]);
const custom=G.preset();
Object.assign(custom.links,{mode:'chords',bend:-48,detail:32});
custom.smoothing=6;
Object.assign(custom,{smoothStrength:6,gifPause:120,effectsEnabled:false});
Object.assign(custom.pens[1],{fadeMode:'turn',widthMode:'trail',reverse:true});
custom.cycleColors=true;
custom.finish={blur:.25,glow:3,shadow:2};
assert.deepEqual(files.parse(encode(custom)).state,custom);
const saved=files.parse(encode({...models[0],gifTransparent:true,exportArea:'viewport'}));
assert.equal(saved.state.gifTransparent,true);
assert.equal(saved.state.exportArea,'viewport');
assert.throws(()=>gif.encoder(900,1,[]));
assert.deepEqual(gif.timing(30,120),{frames:720,drawingFrames:600,seconds:30,pause:120});
for(const n of [-1,121,.5])assert.throws(()=>gif.timing(1,n));
for(let t=1;t<=60;t++){
    const {seconds,frames}=gif.timing(t);
    assert.equal(seconds,Math.min(30,t));
    assert.equal(frames,seconds*24);
    let total=0;
    for(let i=0;i<frames;i++){
        total+=gif.delay(i);
        assert.ok(Math.abs(total-(i+1)*100/24)<=.5);
    }
    assert.equal(total,seconds*100);
}
console.log('Settings round trips, invalid files and GIF timing: PASS');
