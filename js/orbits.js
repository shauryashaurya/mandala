// A connection is a family of separate strokes indexed by observation time.
// This module has no DOM dependencies and can also be required from Node.
(function(root){
    'use strict';
    const tau = Math.PI*2, rad = a => a*tau/360;
    const groups = [
        ['Classical envelopes','Cardioid','Nephroid','Deltoid','Astroid','Five cusps','Seven cusps'],
        ['Planetary dances','Earth & Mars','Earth & Venus','Earth & Mercury','Venus & Mars','Earth & Jupiter','Jupiter & Saturn'],
        ['Harmonic orbits','Three to five','Double weave','Counterpoint','Octave','Crossing rings','Fine lace'],
        ['Multiple centres','Twin fans','Offset ellipses','Mirror','Twin hearts','Inclined','Butterfly'],
        ['Orbital networks','Triangle','Four winds','Pentagon','Chain','Star links','Constellation'],
        ['Curved connections','Crescent','Vortex','Petals','Sail','Fountain','Ribbon']
    ];
    const spec = { name:'Orbital Connections', fields:[], examples:groups.flatMap(([group,...names])=>names.map(name=>[name,group])) };
    // Rounded semimajor axes (AU) and sidereal periods (Earth years).
    // All bodies start in alignment. These are illustrative, undated orbits.
    const planets = [[1,1],[1.524,1.881],[.723,.615],[.387,.241],[5.203,11.863],[9.537,29.447]];
    const body = (radius,rate,phase=0,x=0,y=0,e=0,tilt=0) => ({radius,rate,phase,x,y,e,tilt});
    function design(s,index){
        const i=index%6, family=Math.floor(index/6);
        const p = s.params = { count:2, shared:true, span:1, instants:240, bend:0, detail:12,
            mode:'all', pairs:{}, history:'all', tail:60, midpoint:false, envelope:false,
            tracks:true, centres:true, current:true };
        const m=[2,3,-2,-3,6,8][i];
        let bodies=[body(100,1),body(100,m)];
        if(family===1){
            const [a,b,years]=[[0,1,15],[0,2,8],[0,3,7],[2,1,16],[0,4,24],[4,5,60]][i];
            const scale=100/Math.max(planets[a][0],planets[b][0]);
            bodies=[a,b].map(j=>body(+(scale*planets[j][0]).toFixed(4),+(1/planets[j][1]).toFixed(4)));
            p.span=years;
            p.instants=480;
        }
        if(family===2){
            const [a,b]=[[3,5],[5,9],[5,-7],[1,8],[4,-9],[13,21]][i];
            bodies=[body(100,a),body(48+i*8,b,15*i)];
            p.instants=360;
        }
        if(family===3 || family===5){
            p.shared=family===5 && i<3;
            const offset=p.shared?0:28+6*i;
            bodies=[body(75,1+i%2,0,-offset,-i*3,i%2?.65:0,i*15),
                body(68+4*i,m,20*i,offset,i*3,i>2?.6:0,-i*18)];
            if(family===5)p.bend=[35,-65,75,90,-100,50][i];
        }
        if(family===4){
            p.count=3+i%3;
            p.shared=i<3;
            p.mode=i===3?'adjacent':i===4?'selected':'all';
            p.instants=90;
            bodies=Array.from({length:p.count},(_,j)=>body(100-j*13,(j+1)*(j%2?-1:1),j*53,
                p.shared?0:Math.round(48*Math.cos(j*2)),p.shared?0:Math.round(48*Math.sin(j*2))));
        }
        s.bodies=Array.from({length:5},(_,j)=>bodies[j] || body(60+j*6,j+1,j*30));
        for(const [a,b] of combinations(5))p.pairs[a+'-'+b]=family!==4 || a===0;
        s.pens.forEach(pen=>{pen.width=1.05;pen.opacity=family===4?.35:.6});
        return s;
    }
    function combinations(count){
        const result=[];
        for(let i=0;i<count;i++)for(let j=i+1;j<count;j++)result.push([i,j]);
        return result;
    }
    function selected(p){
        return combinations(p.count).filter(([a,b])=>p.mode==='all' ||
            (p.mode==='adjacent'?b===a+1:p.pairs[a+'-'+b]));
    }
    function position(b,t){
        const a=tau*b.rate*t+rad(b.phase), w=rad(b.tilt);
        const x=b.radius*Math.cos(a), y=b.radius*Math.sqrt(1-b.e*b.e)*Math.sin(a);
        return [b.x+x*Math.cos(w)-y*Math.sin(w), b.y+x*Math.sin(w)+y*Math.cos(w)];
    }
    function connection(a,b,bend){
        // Rotate the chord vector by 90 degrees. This avoids division by
        // length when the two bodies occupy the same point.
        const control=[(a[0]+b[0])/2-bend*(b[1]-a[1])/100,(a[1]+b[1])/2+bend*(b[0]-a[0])/100];
        return {a,b,control};
    }
    function evaluate({a,b,control},v){
        return a.map((x,j)=>(1-v)**2*x+2*v*(1-v)*control[j]+v*v*b[j]);
    }
    function multiplier(a,b){
        if(a.e||b.e||a.x!==b.x||a.y!==b.y||a.radius!==b.radius)return 0;
        const m=b.rate/a.rate, n=a.rate/b.rate;
        if(Number.isInteger(m)&&Math.abs(m)>=2)return m;
        return Number.isInteger(n)&&Math.abs(n)>=2?1/n:0;
    }
    function bodiesOf(s){
        return s.bodies.slice(0,s.params.count).map(b=>s.params.shared?{...b,x:s.bodies[0].x,y:s.bodies[0].y}:b);
    }
    function build(s){
        const p=s.params, bodies=bodiesOf(s), pairs=selected(p);
        const ratio=pairs.length===1 && !p.bend ? multiplier(...pairs[0].map(i=>bodies[i])) : 0;
        const envelope=!!(ratio && p.envelope);
        const extra=Number(p.midpoint)+Number(envelope);
        const max=Math.floor(60000/Math.max(1,pairs.length));
        const count=Math.min(p.instants,Math.floor(max/((p.bend?3:2)+2*extra)));
        const detail=p.bend?Math.min(p.detail,Math.floor(max/count)-1-2*extra):1;
        const ranges=[], coords=[];
        let extent=1, guideExtent=1;
        function append(points,k,pair,type){
            ranges.push({start:coords.length/2,size:points.length,k,pair,type});
            for(const [x,y] of points){coords.push(x,y);extent=Math.max(extent,Math.hypot(x,y))}
        }
        for(const b of bodies)guideExtent=Math.max(guideExtent,Math.hypot(b.x,b.y)+b.radius);
        // Half-open time interval prevents a seam being inked twice.
        for(let k=0;k<count;k++){
            const time=p.span*k/count, next=p.span*(k+1)/count;
            const points=bodies.map(b=>position(b,time));
            pairs.forEach(([i,j],pair)=>{
                const a=points[i], b=points[j], c=connection(a,b,p.bend);
                append(Array.from({length:detail+1},(_,q)=>evaluate(c,q/detail)),k,pair,'stroke');
                if(extra){
                    const line=m=>[time,next].map(t=>{
                        const u=position(bodies[i],t), v=position(bodies[j],t);
                        return u.map((x,d)=>(m*x+v[d])/(m+1));
                    });
                    if(p.midpoint)append(line(1),k,pair,'midpoint');
                    if(envelope)append(line(ratio),k,pair,'envelope');
                }
            });
        }
        if(!pairs.length)extent=guideExtent;
        const scale=4*s.zoom/extent;
        const paths=s.pens.slice(0,s.penCount).map(pen=>{
            const path=new Float32Array(coords.length);
            for(let i=0;i<coords.length;i+=2)path.set(screen(pen,scale,coords[i],coords[i+1]),i);
            return path;
        });
        const strokes={ranges,count,detail,pairs,ratio,per:pairs.length*(1+extra),tail:p.history==='fade'?Math.min(count,p.tail):0};
        return {paths,steps:count,strokes,scale,extent:Math.max(guideExtent,extent)};
    }
    function screen(p,scale,x,y){
        const a=rad(p.angle), k=scale*p.radius/100;
        return [450+k*(x*Math.cos(a)-y*Math.sin(a)),450+k*(x*Math.sin(a)+y*Math.cos(a))];
    }
    function guides(s,data,progress){
        const p=s.params, lines=[],tips=[], {count,pairs}=data.strokes;
        const t=p.span*Math.max(0,Math.floor(progress*count)-1)/count;
        const bodies=bodiesOf(s);
        const pen=s.pens.slice(0,s.penCount).find(p=>p.enabled)||s.pens[0];
        const xy=point=>screen(pen,data.scale,...point);
        const points=bodies.map(b=>xy(position(b,t)));
        bodies.forEach((b,i)=>{
            if(p.tracks){
                const ring={...b,rate:1};
                for(let j=0;j<96;j++)lines.push([...xy(position(ring,j/96)),...xy(position(ring,(j+1)/96))]);
            }
            if(p.centres)lines.push([...xy([b.x,b.y]),3]);
            if(s.showHoles)tips.push([...points[i],s.pens[i].color]);
        });
        if(p.current)for(const [i,j] of pairs){
            const c=connection(points[i],points[j],p.bend);
            for(let q=0;q<data.strokes.detail;q++)lines.push([...evaluate(c,q/data.strokes.detail),...evaluate(c,(q+1)/data.strokes.detail)]);
        }
        return {lines,tips};
    }
    const api={spec,design,build,bodiesOf,position,connection,evaluate,guides,combinations,selected};
    if(typeof module!=='undefined' && module.exports)module.exports=api;
    else root.MandalaOrbits=api;
})(globalThis);
