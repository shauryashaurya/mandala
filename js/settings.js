// Versioned, portable drawing files. Only validated fields reach the studio.
(function(root){
    'use strict';
    const G=typeof module!=='undefined'&&module.exports?require('./geometry.js'):root.MandalaGeometry;
    const range=(low,high)=>v=>Number.isFinite(v)&&v>=low&&v<=high;
    const integer=(low,high)=>v=>Number.isInteger(v)&&range(low,high)(v);
    const oneOf=values=>v=>values.includes(v);
    const flag=v=>typeof v==='boolean';
    const color=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
    const theme=integer(0,G.themes.length-1), count=integer(1,6);
    const side=oneOf(['inside','outside']);
    function fields(obj,schema){
        if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Expected a settings object.');
        for(const [key,test] of Object.entries(schema)){
            if(!Object.hasOwn(obj,key)||!test(obj[key]))throw Error('Invalid or missing setting “'+key+'”.');
        }
        if(Object.keys(obj).some(k=>!Object.hasOwn(schema,k)))throw Error('Unexpected settings field.');
        return true;
    }
    const list=(min,max,test)=>v=>Array.isArray(v)&&integer(min,max)(v.length)&&v.every(test);
    const pen=p=>fields(p,{
        enabled:flag,color,color2:color,angle:range(0,1800),radius:range(0,100),width:range(.5,12),
        opacity:range(.05,1),dash:oneOf(['solid','dashed','dotted','dashdot']),
        shade:oneOf(['solid','gradient','fade','bevel'])
    });
    const tool=t=>fields(t,{
        radius:range(1,240),shape:oneOf(G.shapes.map(([key])=>key)),side,rate:range(-4,4),
        phase:range(0,360),eccentricity:range(0,.95),aspect:range(.2,1),exponent:range(2,12),teeth:integer(1,100)
    });
    const body=b=>fields(b,{
        x:range(-200,200),y:range(-200,200),radius:range(1,200),rate:range(-30,30),
        phase:range(-360,360),e:range(0,.99),tilt:range(-180,180)
    });
    const orbits=p=>fields(p,{
        count:integer(2,5),shared:flag,span:range(.01,100),instants:integer(10,3000),
        bend:range(-150,150),detail:integer(2,64),mode:oneOf(['all','selected','adjacent']),
        pairs:v=>fields(v,Object.fromEntries(G.orbits.combinations(5).map(pair=>[pair.join('-'),flag]))),
        history:oneOf(['all','fade']),tail:integer(1,3000),midpoint:flag,envelope:flag,
        tracks:flag,centres:flag,current:flag
    });
    function drawing(s){
        const schema={
            preset:oneOf(['classic','orbit','triangle','star','rectangle','cascade']),
            tools:list(2,5,tool),pens:list(6,6,pen),penCount:count,theme,turns:range(.25,100),
            layout:oneOf(G.layouts),holeCount:integer(6,36),guides:flag,samplesPerTurn:integer(100,3000),
            duration:integer(1,60),zoom:range(25,120),showTools:flag,showHoles:flag,showEducation:flag,
            bg:color,checker:flag,exportSize:oneOf([900,1800,2700,3600]),exportTools:flag
        };
        if(typeof s?.system==='string' && Object.hasOwn(G.systems,s.system)){
            const spec=G.systems[s.system];
            schema.system=oneOf(Object.keys(G.systems));
            schema.example=integer(0,spec.examples.length-1);
            schema.tools=list(0,0,tool);
            schema.params=p=>fields(p,Object.fromEntries(spec.fields.map(([key,,min,max,step=1])=>
                [key,(step===1?integer:range)(min,max)])));
            if(s.system==='orbital'){
                schema.params=orbits;
                schema.bodies=list(5,5,body);
            }
        }else if(s?.guided!==undefined){
            schema.guided=flag;
            schema.recipe=r=>fields(r,{
                family:oneOf(G.gallery.map(g=>g.family)),ring:integer(24,100),wheel:integer(6,99),
                depth:range(20,98),count,theme,openness:range(5,95),side
            }) && r.wheel<r.ring && G.cycle(r.ring,r.wheel).symmetry>=3;
            if(s.symmetry!==undefined)schema.symmetry=integer(3,100);
            if(s.complexity!==undefined)schema.complexity=integer(1,100);
        }
        fields(s,schema);
        if(s.guided){
            const model=G.design(s.recipe);
            if(s.turns!==model.turns || s.tools.length!==2 ||
                s.tools.some((t,i)=>Object.keys(t).some(k=>t[k]!==model.tools[i][k])))
                throw Error('Inconsistent guided gear settings.');
        }
        return true;
    }
    function stringify(state,view){
        return JSON.stringify({format:'Mandala',version:1,state,view},null,2);
    }
    function parse(text){
        const file=JSON.parse(text);
        fields(file,{format:v=>v==='Mandala',version:v=>v===1,state:drawing,
            view:v=>fields(v,{
                progress:range(0,1),camera:c=>fields(c,{x:range(-1e9,1e9),y:range(-1e9,1e9),z:range(.1,16)}),
                activePen:integer(0,file.state.penCount-1),initializedPens:integer(file.state.penCount,6),
                locks:list(0,4,oneOf(['Geometry','Symmetry','Palette','Holes'])),
                gifSize:oneOf([480,720,1080])
            })
        });
        return file;
    }
    const api={parse,stringify};
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else root.MandalaSettings=api;
})(globalThis);
