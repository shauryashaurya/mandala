(function(root){
    'use strict';
    const G=typeof module!=='undefined' && module.exports?require('./geometry.js'):root.MandalaGeometry;
    const fmt=n=>String(+n.toFixed(5)), point=p=>'('+p.map(fmt).join(', ')+')';
    const forms={
        pintograph:[
            'h = √($arm² − 75²)',
            'A = (−75, −h) + $left E($a t)',
            'B = (75, −h) + $right E($b t + $phase°)',
            'D = B − A',
            'P = R(−$paper t) [(A+B)/2 + √($arm²/|D|² − ¼) J D]'
        ],
        harmonograph:[
            'v = $turns t', 'H = exp(−$decay v / (2π))',
            'x = H [100 sin($a v + $phase°) + $swing cos(1.01 v)]',
            'y = H [$height sin(($b + $detune) v) + $swing sin(0.99 v)]','P = (x,y)'
        ],
        guilloche:['w = ($waves × $passes + 1) t','P = (100 + $depth cos(w)) E($passes t + $twist° sin(w))'],
        roseEngine:['c = $lobes t','r = $rock [cos(c) + $harmonic cos(2c)/100]','P = R(−t) (100+r, $pump sin(c + $phase°))'],
        rhodonea:['a = $factor t','P = 100 cos(a × $n / $d + $phase°) E(a)'],
        phyllotaxis:['P = 100 ((i + ½)/$seeds)^$power E(i × $angle°)'],
        fourier:['P = '+[1,2,3,4].map(i=>'$r'+i+' E($f'+i+' t + $p'+i+'°)').join(' + ')],
        orbital:['θ = 2π × $rate t + $phase°','P = ($x,$y) + $radius R($tilt°) (cos θ, √(1 − $e²) sin θ)']
    };
    forms.rotary=forms.pintograph;
    forms.lissajous=forms.harmonograph;
    function profile(tool,i){
        const {shape,aspect:b,eccentricity:e,exponent:n}=tool;
        const f={
            circle:'1',ellipse:'1 / √(X² + Y²/(1 − '+e+'²))',
            stadium:'b/Y if cY ≥ bX, else cX + √(b² − c²Y²), b = '+b+', c = 1−b',
            superellipse:'(X^'+n+' + (Y/'+b+')^'+n+')^(−1/'+n+')',
            roundedRect:'(X⁵ + Y⁵)^(−1/5) / 2^0.3'
        };
        const sides=({triangle:3,square:4,pentagon:5,hexagon:6,pentagram:10})[shape]||12;
        return 'F'+i+'(v) = '+(f[shape]||'rⱼ rⱼ₊₁ sin(h) / (rⱼ₊₁ sin(h−d) + rⱼ sin(d)), h = 2π/'+sides+
            ', j = floor(((v+π/2) mod 2π)/h), d = (v+π/2) mod h, r = '+
            (['star','pentagram'].includes(shape)?'1 on even vertices, 0.48 on odd':'1'));
    }
    function describe(s,data,pen=0,pair=0,body=0){
        const p=s.pens[pen], q=s.params||{}, id=s.system, st=data.strokes;
        const general=[], current=[];
        const notes=['E(a) = (cos a, sin a). R(a) rotates by a, J(x,y) = (−y,x). Angles use radians unless marked ° (multiply by π/180). Positive y points down.'];
        function add(rows,values){
            for(const row of rows){
                general.push(row.replaceAll('$',''));
                current.push(row.replace(/\$(\w+)/g,(_,key)=>values[key]<0?'('+values[key]+')':String(values[key])));
            }
        }
        if(!id){
            general.push('C₀ = (0,0), α₀ = phase₀','q = rate t + phase, a = αprev + q',
                'α = αprev + σ (Rprev + σ r) q / r','D = Rprev Fprev(q) + σ r F(a − α + π)',
                'C = Cprev + D E(a)','Q = Cfinal + rfinal Ffinal(β) offset E(αfinal + β)');
            notes.push('Apply each tool in order. C is its centre, α its spin, σ is −1 inside or +1 outside. Rprev and r are radii. F scales the contact radius, X = |cos v|, Y = |sin v|. Noncircular contact is approximate.');
            current.push('C0 = (0,0), α0 = '+s.tools[0].phase+'°');
            s.tools.forEach((t,i)=>{
                current.push(profile(t,i));
                if(!i)return;
                const j=i-1, r=t.radius, R=s.tools[j].radius, sign=t.side==='inside'?-1:1;
                current.push('q'+i+' = '+t.rate+' t + '+t.phase+'°, a'+i+' = α'+j+' + q'+i,
                    'α'+i+' = α'+j+' + ('+sign*(R+sign*r)+'/'+r+') q'+i,
                    'D'+i+' = '+R+' F'+j+'(q'+i+') + ('+sign*r+') F'+i+'(a'+i+' − α'+i+' + π)',
                    'C'+i+' = C'+j+' + D'+i+' E(a'+i+')');
            });
            const i=s.tools.length-1;
            current.push('Q = C'+i+' + '+s.tools[i].radius+' F'+i+'('+p.angle+'°) × '+p.radius+'/100 E(α'+i+' + '+p.angle+'°)');
            if(s.guided && i===1 && s.tools.every(t=>t.shape==='circle'))notes.push('Gear alignment repeats after '+G.cycle(s.tools[0].radius,s.tools[1].radius).turns+' revolutions.');
        }else if(st){
            const b=G.orbits.bodiesOf(s);
            add(forms.orbital,b[body]);
            const indices=st.pairs[pair];
            notes.push('P describes body '+(body+1)+'. Rate is signed turns per time unit. e is eccentricity. The ellipse advances uniformly in angle.');
            if(indices){
                for(const [j,i] of indices.entries()){
                    const v=b[i];
                    current.push((j?'B':'A')+' = P'+(i+1)+' = '+point([v.x,v.y])+' + '+v.radius+' R('+v.tilt+'°) (cos w, √(1−'+v.e+'²) sin w), w = 2π × ('+v.rate+') t + '+v.phase+'°');
                }
                add(['K = (A+B)/2 + ($bend/100) J(B−A)','L = (1−v)² A + 2v(1−v) K + v² B'],q);
                if(q.midpoint)add(['M = (A+B)/2'],q);
                if(st.ratio && q.envelope)add(['Envelope = ($m A + B)/($m + 1)'],{m:st.ratio});
                notes.push('A and B are the selected endpoints. v runs from 0 to 1 in '+st.detail+' steps. Zero bend gives a straight chord. For equal circles with signed rate ratio m = B rate / A rate, the envelope touches the extended lines.');
            }else notes.push('Choose a pair to draw a connector.');
            notes.push('t = k × '+q.span+' / '+st.count+', k = 0 … '+(st.count-1)+'. '+(b.every(v=>Math.abs(v.rate*q.span-Math.round(v.rate*q.span))<1e-8)?'All bodies return at the excluded endpoint.':'Body phases do not all repeat over this span.'));
        }else{
            const factor=id==='rhodonea'?data.cycles*((q.n*data.cycles/q.d)%2 && data.cycles%2?.5:1):1;
            add(forms[id],{paper:0,swing:0,detune:0,decay:0,...q,turns:s.turns,factor});
            notes.push(G.systems[id].fields.map(([key,label])=>key+' = '+label).join(' · '));
            if(id==='rhodonea') notes.push('Reduce n/d. The factor equals the reduced denominator, halved when both reduced terms are odd.');
            if(data.dots)notes.push('Discrete seeds i = 0 … '+data.steps+'. Each seed is a separate mark.');
            else notes.push(id==='harmonograph'?'Decay and detuning can prevent closure.':'The selected integer harmonics close over this interval.');
        }
        if(id && (!st||st.pairs.length))add(['Q = ($size/100) R($angle°) '+(st?'L':'P')],{size:p.radius,angle:p.angle});
        if(!st&&!data.dots)notes.push('t = 2π × '+(id?1:s.turns)+' × i / '+data.steps+', i = 0 … '+data.steps+'. Straight segments join consecutive samples.');
        notes.push('Q is the pen position in model units. Artboard coordinates = (450,450) + '+fmt(data.scale)+' Q before camera zoom. Values rounded to five decimals.');
        return {general,current,notes};
    }
    function live(s,data,progress,pen,pair,body){
        const st=data.strokes, n=data.steps;
        if(st){
            const k=Math.floor(progress*n)-1;
            if(k<0)return 'Waiting for first observation';
            const t=k*s.params.span/n, points=G.orbits.bodiesOf(s).map(b=>G.orbits.position(b,t));
            let value='k = '+k+' · t = '+fmt(t)+' · P'+(body+1)+' = '+point(points[body]);
            if(st.pairs[pair]){
                const [i,j]=st.pairs[pair], c=G.orbits.connection(points[i],points[j],s.params.bend);
                value+=' · A = '+point(c.a)+' · K = '+point(c.control)+' · B = '+point(c.b);
            }
            return value;
        }
        const i=data.dots?Math.floor(progress*(n+1))-1:Math.floor(progress*n);
        if(i<0)return 'Waiting for first seed';
        const xy=data.paths[pen].slice(i*2,i*2+2);
        return 'i = '+i+(data.dots?'':' · t = '+fmt(G.TAU*(s.system?1:s.turns)*i/n))+' · Q = '+point(Array.from(xy,x=>(x-450)/data.scale))+' · Artboard '+point([...xy]);
    }
    function mount(read){
        const $=id=>document.getElementById(id), host=$('equations');
        host.innerHTML='<div class="mathHeader"><h2>Equations</h2><div class="mathChoices"></div></div><output id="coordinates"></output>'+
            ['General form','Selected parameters','Variables and sampling','Plain text'].map((name,i)=>
            '<details '+(i===1?'open':'')+'><summary>'+name+'</summary><div></div></details>').join('')+
            '<button id="copyMath">Copy equations</button>';
        const sections=host.querySelectorAll('details div'), picks={}, ns='http://www.w3.org/1998/Math/MathML';
        let next=0;
        // Parse only the small notation used in describe(). Grouping is
        // structural so fractions and radicals scale with their contents.
        function formula(line){
            function node(tag,...items){
                const el=document.createElementNS(ns,tag);
                el.append(...items);
                return el;
            }
            const tokens=line.match(/\d+(?:\.\d+)?|[a-zA-Zα-ω]+\d*|[^\s]/gu);
            let pos=0;
            const powers={'²':'2','⁵':'5'};
            const close={'(':')','[':']'};
            function atom(){
                const token=tokens[pos++];
                if(close[token]){
                    const inner=expression(close[token]);
                    return node('mrow',node('mo',token),inner,node('mo',close[token]));
                }
                if(token==='√'){
                    if(tokens[pos]==='('){pos++;return node('msqrt',expression(')'))}
                    return node('msqrt',atom());
                }
                if(/^\d/.test(token))return node('mn',token);
                if(/^\p{L}/u.test(token)){
                    const name=node('mi',token);
                    if(/^\p{L}\d+$/u.test(token))
                        return node('msub',node('mi',token[0]),node('mn',token.slice(1)));
                    if(['sin','cos','exp','floor'].includes(token)){
                        if(tokens[pos]==='(')return node('mrow',name,atom());
                        const gap=node('mspace');
                        gap.setAttribute('width','0.16em');
                        return node('mrow',name,gap);
                    }
                    return name;
                }
                return node('mo',token==='-'?'−':token);
            }
            function power(){
                let term=atom();
                if(powers[tokens[pos]])term=node('msup',term,node('mn',powers[tokens[pos++]]));
                if(tokens[pos]==='^'){pos++;term=node('msup',term,atom())}
                return term;
            }
            function expression(end){
                const row=node('mrow');
                while(pos<tokens.length){
                    if(tokens[pos]===end){pos++;break}
                    let term=power();
                    while(tokens[pos]==='/' && pos+1<tokens.length){
                        pos++;
                        term=node('mfrac',term,power());
                    }
                    row.append(term);
                }
                return row;
            }
            const math=node('math',expression());
            math.setAttribute('aria-label',line);
            const row=document.createElement('span');
            row.className='formula';
            row.append(math);
            return row;
        }
        function update(){
            if(host.hidden)return;
            const {state:s,data}=read(), st=data.strokes;
            const choices=host.querySelector('.mathChoices');
            function select(key,title,n,label){
                if(!$(key)){
                    const container=document.createElement('label'), input=document.createElement('select');
                    container.append(title+' ',input);
                    input.id=key;
                    input.onchange=()=>{picks[key]=+input.value;update()};
                    choices.append(container);
                }
                const input=$(key);
                input.parentNode.hidden=!n;
                if(!(picks[key]<n))picks[key]=0;
                input.replaceChildren(...Array.from({length:n},(_,i)=>new Option(label(i),i)));
                input.value=picks[key];
            }
            select('mathPen','Pen',s.penCount,i=>i+1+(s.pens[i].enabled?'':' (off)'));
            select('mathBody','Body',st?s.params.count:0,i=>i+1);
            select('mathPair','Pair',st?st.pairs.length:0,i=>st.pairs[i].map(j=>j+1).join(' ↔ '));
            const {general,current,notes}=describe(s,data,picks.mathPen,picks.mathPair,picks.mathBody);
            const name=G.systems[s.system]?.name||'Spirograph';
            host.querySelector('h2').textContent=name+' equations';
            [general,current].forEach((rows,i)=>sections[i].replaceChildren(...rows.map(formula)));
            sections[2].replaceChildren(...notes.map(text=>{
                const p=document.createElement('p');
                p.textContent=text;
                return p;
            }));
            sections[3].textContent=[name,...general,'Selected parameters',...current,...notes].join('\n');
            $('copyMath').textContent='Copy equations';
            next=0;
            frame();
        }
        function frame(){
            if(host.hidden)return;
            const {state,data,progress,playing}=read();
            if(playing && performance.now()<next)return;
            next=performance.now()+100;
            $('coordinates').textContent=live(state,data,progress,picks.mathPen,picks.mathPair,picks.mathBody);
        }
        $('copyMath').onclick=async()=>{
            try{await navigator.clipboard.writeText(sections[3].textContent);$('copyMath').textContent='Copied'}
            catch{
                sections[3].parentNode.open=true;
                window.getSelection().selectAllChildren(sections[3]);
                $('copyMath').textContent='Text selected · use Copy';
            }
        };
        $('mathToggle').onchange=e=>{host.hidden=!e.target.checked;update()};
        return {update,frame};
    }
    const api={describe,live,mount};
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else root.MandalaEquations=api;
})(globalThis);
