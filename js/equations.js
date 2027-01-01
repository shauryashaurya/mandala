(function(root){
    'use strict';
    const G=typeof module!=='undefined' && module.exports?require('./geometry.js'):root.MandalaGeometry;
    const fmt=n=>String(+n.toFixed(5)), point=p=>'('+p.map(fmt).join(', ')+')';
    // Keep each equation beside its explanation. Symbols are local to a step:
    // e.g. D can be a distance, a displacement vector or a perspective divisor.
    const step=(formula,text,terms)=>({formula,text,terms});
    const time='drive angle in radians', position='point before pen scaling and rotation';
    const rate='signed rotations per drive turn';
    const waves=step('v = $turns · t','Stretch one sweep of the timeline into the requested number of cycles.',
        {v:'oscillator angle',turns:'number of repeats',t:'angle from 0 to 2π across the timeline'});
    const linkage=[
        step('h = √($arm² − 75²)','Set the crank centers above the origin. The two arms would meet at the origin if attached directly to these centers.',
            {h:'vertical offset',arm:'length of each arm',75:'half the distance between crank centers'}),
        step('A = (−75,−h) + $left · E($a · t)','Move the left pin around its fixed center. The crank radius determines how far the pin travels from the center.',
            {A:'left pin position',h:'vertical offset',left:'left crank radius',a:rate,t:time}),
        step('B = (75,−h) + $right · E($b · t + $phase°)','Move the right pin in the same way, adding its starting angle.',
            {B:'right pin position',h:'vertical offset',right:'right crank radius',b:rate,t:time,phase:'right crank starting angle'}),
        step('D = B − A','Subtract the pin coordinates to find how far and in which direction the arms span.',
            {D:'vector from A to B',A:'left pin',B:'right pin'}),
        step('U = (A+B)/2 + √($arm²/‖D‖² − 1/4) · J(D)','Start halfway between the pins and move perpendicular to their connecting line. The square root puts the pen one arm length from both pins.',
            {U:'chosen arm intersection','A, B':'pin positions',arm:'length of each arm','‖D‖':'distance between pins','J(D)':'perpendicular vector of the same length'})
    ];
    const forms={
        pintograph:[...linkage,step('P = U','The paper stays still, so the arm intersection gives the point on the page.',{P:position,U:'arm intersection'})],
        rotary:[...linkage,step('P = R(−$paper · t) · U','Undo the paper rotation to locate the mark in the paper’s own coordinates.',
            {P:position,U:'arm intersection',paper:'paper turns per drive turn',t:time})],
        harmonograph:[
            waves,
            step('H = exp(−$decay · v / (2 · π))','Reduce the swing as the oscillators lose energy. At zero decay the multiplier stays at one.',
                {H:'remaining amplitude fraction',decay:'damping rate per repeat',v:'oscillator angle',exp:'exponential function, e raised to its argument'}),
            step('x = H · [100 · sin($a · v + $phase°) + $swing · cos(1.01 · v)]','Add a slightly faster secondary swing to the horizontal motion. Damping scales both contributions.',
                {x:'horizontal coordinate',H:'amplitude fraction',a:'horizontal cycles per repeat',v:'oscillator angle',phase:'horizontal starting angle',swing:'secondary amplitude',100:'main horizontal amplitude'}),
            step('y = H · [$height · sin(($b + $detune) · v) + $swing · sin(0.99 · v)]','Detuning shifts the vertical rhythm. A slightly slower secondary swing changes where the strokes cross.',
                {y:'vertical coordinate',H:'amplitude fraction',height:'vertical amplitude, as a percent of 100 units',b:'vertical cycles per repeat',detune:'frequency offset',v:'oscillator angle',swing:'secondary amplitude'}),
            step('P = (x,y)','Take both coordinates at the same instant to place the pen.',{P:position,x:'horizontal displacement',y:'vertical displacement'})
        ],
        lissajous:[waves,step('P = (100 · sin($a · v + $phase°), $height · sin($b · v))','One sine wave moves the pen sideways and the other moves it vertically. Change the phase to shift their crossings.',
            {P:position,v:'oscillator angle','a':'horizontal cycles per repeat',b:'vertical cycles per repeat',phase:'horizontal phase lead',100:'horizontal amplitude',height:'vertical amplitude, as a percent of 100 units'})],
        guilloche:[
            step('w = ($waves · $passes + 1) · t','Add one extra wave over the whole drawing so the peaks shift between passes.',
                {w:'wave angle',waves:'base waves per pass',passes:'turns around the center',t:'angle from 0 to 2π'}),
            step('P = (100 + $depth · cos(w)) · E($passes · t + $twist° · sin(w))','Vary the radius around 100 units while twisting the direction back and forth. The two motions are a quarter wave apart.',
                {P:position,depth:'radial amplitude',w:'wave angle',passes:'turn count',t:'drive angle',twist:'maximum angular displacement'})
        ],
        roseEngine:[
            step('c = $lobes · t','Each lobe drives one rocking cycle as the workpiece turns.',{c:'cam angle',lobes:'cycles per turn',t:'workpiece angle'}),
            step('r = $rock · [cos(c) + ($harmonic/100) · cos(2 · c)]','Mix a second wave at twice the cam frequency into the main rocking motion.',
                {r:'radial displacement',rock:'main rocking amplitude',c:'cam angle',harmonic:'second wave strength in percent'}),
            step('P = R(−t) · (100+r, $pump · sin(c + $phase°))','Add a sideways stroke to the radial motion. Rotate back into the frame of the turning workpiece.',
                {P:position,t:'workpiece angle',r:'radial displacement from 100',pump:'sideways amplitude',c:'cam angle',phase:'sideways starting angle'})
        ],
        rhodonea:[
            step('a = $factor · t','Scale the drive angle to trace one complete rose per repeat. The reduced denominator is halved when both reduced terms are odd.',
                {a:'polar angle',factor:'turns needed for one rose',t:time}),
            step('P = 100 · cos(a · ($n/$d) + $phase°) · E(a)','The cosine makes the pen move in and out along a rotating line. A negative radius places the point on the opposite side.',
                {P:position,a:'polar angle',n:'frequency numerator',d:'frequency denominator',phase:'radial starting angle',100:'maximum radius'})
        ],
        phyllotaxis:[step('P = 100 · ((i + ½)/$seeds)^$power · E(i · $angle°)','Turn by the same angle for every seed and increase its distance from the center. The half step keeps the first seed off the origin.',
            {P:'seed center before the pen transform',i:'seed index starting at zero',seeds:'total seeds',power:'exponent controlling radial spacing',angle:'turn between seeds',100:'outer reference radius'})],
        fourier:[...[1,2,3,4].map(i=>step('V_'+i+' = $r'+i+' · E($f'+i+' · t + $p'+i+'°)',
            'Rotate vector '+i+' from its starting direction. A negative frequency reverses the spin and zero length removes its contribution.',
            {['V'+i]:'displacement of vector '+i,['r'+i]:'length',['f'+i]:rate,['p'+i]:'starting angle',t:time})),
            step('P = V_1 + V_2 + V_3 + V_4','Place the vectors tip to tail. Their final tip traces the contour.',
                {P:position,'V₁ … V₄':'four rotating displacements at the same instant'})]
    };
    function orbit(index,endpoint){
        const suffix=endpoint?'_'+index:'';
        return [
            step('θ'+suffix+' = 2 · π · $rate · t + $phase°','Advance body '+index+' from its starting angle. The sign of the rate chooses the direction.',
                {θ:'orbit angle',rate:'signed turns per time unit',t:'observation time',phase:'starting angle'}),
            step((endpoint?endpoint+' = ':'')+'P'+suffix+' = ($x,$y) + $radius · R($tilt°) · (cos(θ'+suffix+'), √(1 − $e²) · sin(θ'+suffix+'))',
                'Shorten one axis to form an ellipse. Rotate it, then shift it to the orbit center.',
                {P:'position of body '+index,...(endpoint?{[endpoint]:'connector endpoint'}:{}),x:'horizontal center',y:'vertical center',radius:'semi-major axis',tilt:'ellipse rotation',θ:'orbit angle',e:'eccentricity, zero for a circle'})
        ];
    }
    function profile(tool,i){
        const {shape,aspect:b,eccentricity:e,exponent:n}=tool;
        const name='F_'+i+'(v) = ';
        const base={['F'+i]:'radius multiplier for tool '+i,v:'direction in the tool’s own frame'};
        const xy={...base,X:'|cos(v)|',Y:'|sin(v)|'};
        if(shape==='circle')return [step(name+'1','A circle has the same radius in every direction, so the multiplier stays at one.',base)];
        if(shape==='ellipse')return [step(name+'1 / √(X² + Y²/(1 − '+e+'²))',
            'Increasing eccentricity shortens the vertical axis while preserving the horizontal radius.',
            {...xy,e:'eccentricity = '+e})];
        if(shape==='stadium')return [step(name+'b/Y if c · Y ≥ b · X, else c · X + √(b² − c² · Y²), b = '+b+', c = 1−b',
            'Check whether the ray hits a straight side first. Otherwise find the intersection with the rounded end.',
            {...xy,b:'cap radius relative to tool radius',c:'offset of each cap center','≥':'greater than or equal to'})];
        if(shape==='superellipse')return [step(name+'(X^'+n+' + (Y/'+b+')^'+n+')^(−1/'+n+')',
            'Scale the vertical direction by the aspect ratio. Increasing the exponent makes the sides flatter.',
            {...xy,b:'vertical to horizontal ratio = '+b,n:'shape exponent = '+n})];
        if(shape==='roundedRect')return [step(name+'(X⁵ + Y⁵)^(−1/5) / 2^0.3',
            'The fifth power rounds the corners. Dividing by the diagonal scale keeps the outline within the nominal radius.',
            {...xy,'2^0.3':'diagonal scale factor'})];
        const sides=({triangle:3,square:4,pentagon:5,hexagon:6,pentagram:10})[shape]||12;
        const star=['star','pentagram'].includes(shape);
        return [
            step('h = (2 · π)/'+sides+', j = floor(((v+π/2) mod (2 · π))/h), d = (v+π/2) mod h',
                'Split the outline of tool '+i+' into '+sides+' sectors starting at the top. Locate the sector containing the ray.',
                {h:'angle between adjacent vertices',j:'sector index from zero',v:'local direction',d:'angle into the sector',floor:'round down',mod:'remainder after wrapping'}),
            step('l_j = '+(star?'1 if j mod 2 = 0, else 0.48':'1'),
                star?'Alternate outer tips and inner corners. Even indices mark the tips.':'Every vertex is the same distance from the center.',
                {'lⱼ':'vertex radius divided by tool radius',j:'vertex index',...(star?{mod:'remainder after division'}:{})}),
            step(name+'(l_j · l_{j+1} · sin(h)) / (l_{j+1} · sin(h−d) + l_j · sin(d))',
                'Intersect the ray with the edge joining the two neighboring vertices. The distance gives the local radius multiplier.',
                {...base,'lⱼ, lⱼ₊₁':'relative radii at the ends of the edge',h:'sector angle',d:'angle into the sector'})
        ];
    }

    function gearSteps(index,tools){
        const selected=!!tools, i=selected?index:'i', j=selected?index-1:'{i−1}';
        const tool=tools?.[index],parent=tools?.[index-1];
        const sign=tool?.side==='inside'?-1:1;
        const pair=selected?'Tool '+index+' rolls on tool '+(index-1)+'. ':'Tool i rolls on its parent i − 1. ';
        const signText=selected?(sign<0?'inside rolling':'outside rolling'):'−1 inside, +1 outside';
        const value=(label,n)=>selected?label+' = '+n:label;
        const radii=selected?{['r'+(index-1)]:'parent radius = '+parent.radius,['r'+index]:'rolling radius = '+tool.radius}:
            {'rᵢ₋₁, rᵢ':'parent and rolling radii'};
        return [
            step('q_'+i+' = '+(selected?tool.rate:'m_i')+' · t + '+(selected?tool.phase+'°':'φ_i')+', a_'+i+' = α_'+j+' + q_'+i,
                pair+'Combine its local orbit with the orientation of the parent.',
                {q:'orbit angle relative to parent',m:value('orbit multiplier',tool?.rate),t:time,φ:value('starting phase',tool?.phase+'°'),a:'direction from parent in page coordinates',α:'parent orientation'}),
            step('α_'+i+' = α_'+j+' + '+(selected?'('+sign*(parent.radius+sign*tool.radius)+'/'+tool.radius+') · q_'+i:'σ_i · (r_{i−1} + σ_i · r_i) · (q_i/r_i)'),
                'Calculate how far the tool spins as its center orbits. Inside rolling subtracts the radii and reverses the relative spin.',
                {α:'orientation of each tool. Add the relative spin to the parent angle',σ:value(signText,sign),...radii,q:'local orbit angle'}),
            step('D_'+i+' = '+(selected?parent.radius:'r_{i−1}')+' · F_'+j+'(q_'+i+') + '+(selected?'('+sign*tool.radius+')':'σ_i · r_i')+' · F_'+i+'(a_'+i+' − α_'+i+' + π)',
                'Combine the two radii in the directions facing each other. Shape profiles approximate contact for noncircular tools.',
                {D:'signed distance between centers',...radii,F:'radius multiplier at the given local angle',q:'parent contact direction',σ:value(signText,sign),a:'page direction',α:'rolling tool orientation',π:'half turn toward the parent'}),
            step('C_'+i+' = C_'+j+' + D_'+i+' · E(a_'+i+')',
                'Move from the parent center along the line between the tools. This gives the center for the next calculation.',
                {C:'center coordinates of the indexed tool',D:'signed center distance',a:'direction of travel from the parent','E(a)':'unit vector along that direction'})
        ];
    }
    function penStep(index,tool,p){
        const i=tool?index:'n',angle=tool?p.angle+'°':'β';
        return step('Q = C_'+i+' + '+(tool?tool.radius:'r_n')+' · F_'+i+'('+angle+') · '+(tool?'('+p.radius+'/100)':'ρ')+' · E(α_'+i+' + '+angle+')',
            'Start at the final tool center. Turn with the tool and move out to the selected hole to place the pen.',
            {Q:'pen point before smoothing',n:'last tool'+(tool?' = '+index:''),C:'tool center',r:'nominal radius'+(tool?' = '+tool.radius:''),F:'local radius multiplier',β:'hole angle'+(tool?' = '+angle:''),ρ:'fraction of local radius'+(tool?' = '+p.radius+'%':''),α:'tool orientation'});
    }
    function connector(v){
        return [
            step('K = (A+B)/2 + ($bend/100) · J(B−A)','Move the control point sideways from the midpoint. Changing the sign of bend moves it to the other side.',
                {K:'quadratic Bézier control point','A, B':'start and end points',bend:'offset as a percent of chord length',J:'quarter turn of the chord vector'}),
            step('L = (1−'+v+')² · A + 2 · '+v+' · (1−'+v+') · K + '+v+'² · B',
                'Blend three points to trace the connector. At zero bend the curve follows the straight chord.',
                {L:'point along the connector',A:'start',B:'end',K:'control point',[v]:'fraction from 0 at A to 1 at B'})
        ];
    }
    const midpoint=step('M = (A+B)/2','Average the two endpoints. Joining successive averages traces the midpoint path.',{M:'chord midpoint','A, B':'connector endpoints'});

    const cube=[
        step('n = $dimensions','Choose how many independent coordinates describe a corner.',{n:'dimension count',dimensions:'selected number of axes'}),
        step('V = 2^n','Each coordinate can be −1 or +1. Each added axis doubles the corner count.',{V:'number of vertices',n:'dimensions'}),
        step('edges = n · 2^{n−1}','Each vertex has one neighbor per axis. Divide the number of connections by two because each edge has two ends.',{edges:'number of distinct edges',n:'dimensions'}),
        step('w = R_{2,3}($tilt°) · R_{1,n}($spin°) · v','Apply the rightmost rotation first. Each rotation changes only the two coordinates in its subscript.',
            {v:'corner with coordinates ±1',w:'rotated corner',R:'rotation in the indexed plane',n:'last axis',spin:'rotation in axes 1 and n',tilt:'rotation in axes 2 and 3'}),
        step('θ_j = $angle° + (j−1) · π / n','Space the projected axes evenly over half a turn. Negative coordinates use the opposite directions.',
            {'θⱼ':'direction on the page',j:'axis number from 1 to n',angle:'page rotation',n:'dimensions'}),
        step('D = 1 − ($depth/100) · w_n / √$bound','A smaller divisor enlarges a nearby corner. Setting perspective to zero makes every divisor one.',
            {D:'perspective divisor',depth:'perspective strength in percent','wₙ':'last rotated coordinate',bound:'squared depth limit, 3 in 3D and 2 otherwise'}),
        step('P(v) = Σ_{j=1}^n {w_j · ℓ_j · E(θ_j)} / D','Add the contribution of each axis and divide by the perspective factor. Shortening the final axis can produce nested shapes.',
            {'P(v)':'projected corner v',Σ:'sum over axes j = 1 to n','wⱼ':'rotated coordinate','ℓⱼ':'axis length, normally 1','θⱼ':'axis direction',D:'perspective divisor'}),
        step('L = (1−u) · P(v) + u · P(v′)','Flip one coordinate sign to find a neighboring corner. Connect their projections by a straight line.',
            {L:'point on the edge','v, v′':'neighboring corners',P:'projected position',u:'edge fraction from 0 to 1'})
    ];

    const flowText={
        Lorenz:['Pull x toward y at a rate set by the coupling.','Height z changes the drive from x, while the final term draws y toward zero.','The product of x and y drives the height. Damping reduces it.'],
        Rössler:['Both y and z contribute to the sideways motion.','The x term turns the path while the y term controls spiral growth.','A steady input lifts z. The sign of x − c determines whether the z term grows or shrinks.'],
        Thomas:['The sine of y drives x against damping.','The sine of z drives y against damping.','The sine of x drives z, completing the feedback loop.'],
        Aizawa:['Height controls radial growth while the y term turns the path.','Use x to turn the path in the other coordinate. Both horizontal axes share the same growth rate.','Balance vertical growth against the cubic and radial terms. The final term makes the two sides asymmetric.'],
        Halvorsen:['Damp x and couple it to y and z. The squared y term always subtracts.','Cycle the roles of the axes so that z supplies the squared term.','Complete the cycle with x supplying the squared term.'],
        Chen:['The difference between y and x determines how fast x follows y.','Couple x to y through the current height. The final term amplifies y.','The product of x and y drives z while damping draws z toward zero.']
    };
    function flowSteps(flow){
        const slopes=flow.equations.map((row,i)=>{
            const axis='xyz'[i];
            const terms={['d'+axis+'/dt']:'rate of change of '+axis+' over model time t','x, y, z':'current state coordinates'};
            for(const [key,label] of flow.fields)if(row.includes('$'+key))terms[key]=label;
            return step(row,flowText[flow.name][i],terms);
        });
        const state={u:'current state (x, y, z)',F:'three rates of change evaluated together'};
        const advance={...state,h:'model time per integration step'};
        return [...slopes,
            step('k_1 = F(u)','Estimate the direction and speed at the start of the step.',{'k₁':'initial slope vector',...state}),
            step('k_2 = F(u + ($h/2) · k_1)','Move halfway using the initial slope. Evaluate the rates at this trial position.',{'k₂':'first midpoint slope','k₁':'initial slope',...advance}),
            step('k_3 = F(u + ($h/2) · k_2)','Try the midpoint again from the original state using the previous estimate.',{'k₃':'second midpoint slope','k₂':'first midpoint slope',...advance}),
            step('k_4 = F(u + $h · k_3)','Use the refined midpoint slope to predict the end of the step and evaluate the rates there.',{'k₄':'end slope','k₃':'second midpoint slope',...advance}),
            step('u_{next} = u + ($h/6) · (k_1 + 2 · k_2 + 2 · k_3 + k_4)','Advance the state using a weighted average. Each midpoint slope counts twice in this Runge–Kutta step.',
                {'u, uₙₑₓₜ':'current and next state',h:'time increment','k₁ … k₄':'start, two midpoint and end slopes'}),
            step('(X,Y) = R($yaw°) · (x,y)','Rotate the horizontal coordinates before looking at the trajectory from the chosen elevation.',
                {'x, y':'original coordinates','X, Y':'rotated coordinates',yaw:'view rotation about z'}),
            step('P = (X, Y · cos($pitch°) − z · sin($pitch°)) − center','Tilt the view to mix height into the vertical coordinate. Center the projected bounds on the origin.',
                {P:position,'X, Y':'rotated coordinates',z:'height',pitch:'view tilt',center:'midpoint of the projected bounding box'})
        ];
    }

    // Only explicit links leave the offline studio. Nothing is fetched on startup.
    function references(s){
        const titles={
            spirograph:['Hypotrochoid','Epitrochoid'],pintograph:['Five-bar linkage'],
            rotary:['Five-bar linkage','Rotation matrix'],harmonograph:['Harmonograph'],
            lissajous:['Lissajous curve'],guilloche:['Guilloché','Rose engine lathe'],
            roseEngine:['Rose engine lathe'],rhodonea:['Rose (mathematics)'],
            phyllotaxis:['Phyllotaxis'],fourier:['Fourier series'],
            orbital:['Bézier curve','Envelope (mathematics)'],hypercube:['Hypercube','Rotation matrix'],
            attractor:['Attractor','Runge–Kutta methods']
        }[s.system||'spirograph'];
        if(s.system==='attractor'){
            const name=G.flowFor(s.example).name;
            const article={Lorenz:'Lorenz system',Rössler:'Rössler attractor',Thomas:"Thomas' cyclically symmetric attractor"}[name];
            if(article)titles.unshift(article);
        }
        if(!s.system){
            if(s.links.mode!=='trace')titles.push('Bézier curve');
            if(s.smoothing)titles.push('Smoothing');
            if(s.tools.some(t=>t.shape==='superellipse'))titles.push('Superellipse');
        }
        return titles.map(title=>[title,'https://en.wikipedia.org/wiki/'+encodeURIComponent(title.replaceAll(' ','_'))]);
    }

    function styles(p,data,add,notes){
        const st=data.strokes;
        const progress=st?'fraction through the drawing at the end of this observation or edge':'fraction of the path from 0 to 1';
        const modes={
            ends:['sin(π · f)²','Peak halfway and fade toward both ends.',{f:progress}],
            grow:['f','Increase steadily as the path advances.',{f:progress}],
            shrink:['1−f','Decrease steadily as the path advances.',{f:progress}],
            wave:['sin(π · $waves · f)²','Repeat a smooth pulse along the path.',{f:progress,waves:'pulse count'}],
            turn:['sin(π · $cycles · f)²','Repeat one pulse per ink cycle.',{f:progress,cycles:'total cycles in the drawing'}],
            radius:['clip(‖X−O‖/$reach)','Increase with distance from the center until the reach is exceeded.',{X:'artboard point',O:'center (450, 450)',reach:'distance to full strength'}],
            tip:['clip(1−‖X−H‖/$reach)','Favor points close to the latest endpoint, even on an older stroke.',{X:'artboard point',H:'latest endpoint',reach:'distance to zero strength'}],
            trail:['clip(1−100 · (g−f)/$trail)','Fade older points by elapsed drawing progress. A longer trail keeps more of the line visible.',{f:progress,g:'latest visible fraction',trail:'trail length in percent'}]
        };
        for(const [name,mode,min] of [['opacity',p.fadeMode,'fadeMin'],['width',p.widthMode,'widthMin']]){
            if(mode==='none')continue;
            const [formula,text,terms]=modes[mode],symbol='s_{'+name+'}',low='($'+min+'/100)';
            const base=name+'Base',strength='s ('+name+')';
            add([
                step(symbol+' = '+formula,text,{[strength]:'raw fade strength from 0 to 1',...terms}),
                step(name+'(f) = $'+base+' · ['+low+' + (1−'+low+') · '+(p.reverse?'(1−'+symbol+')':symbol)+']',
                    (p.reverse?'Invert the fade. ':'')+'Scale the result between the selected minimum and full '+name+'.',
                    {[name]:name==='width'?(data.dots?'seed diameter':'line thickness'):'ink opacity',f:progress,[base]:'full pen setting',[min]:'minimum as a percent of that setting',[strength]:'fade strength above'})
            ],{...p,cycles:data.revolutions,[base]:p[name]});
        }
        if(p.fadeMode!=='none'||p.widthMode!=='none'){
            notes.push('For fades, f is '+(st?'(k+1)/'+st.count+' for the zero-based edge or observation k':'the sample index divided by the final index')+'. Width and reach use artboard units. Opacity ranges from 0 to 1.');
        }
        if(st?.tail)add([step('history(k) = clip(1−(end−1−k)/$tail)','Multiply opacity by this factor so older observations disappear. The newest one keeps its full opacity.',
            {history:'remaining opacity fraction',k:'observation index from zero',end:'visible observation count',tail:'observations retained'})],{tail:st.tail});
    }

    const drive=s=>['harmonograph','lissajous','guilloche'].includes(s.system)?1:s.turns;
    function activeInk(data,pen,progress){
        const p=data.inks[pen];
        if(!p.cycle||!p.enabled||!progress||data.strokes?.per===0)return null;
        const n=data.steps;
        const i=data.dots?Math.floor(progress*(n+1))-1:Math.floor(progress*n)-1;
        if(i<0)return null;
        const revolution=Math.floor(Math.max(0,i)/n*data.revolutions+1e-8);
        const j=revolution%6;
        return {slot:(pen+j)%6+1,color:p.cycle[j],secondary:p.secondary[j],revolution};
    }
    function describe(s,data,pen=0,pair=0,body=0){
        const p=s.pens[pen], q=s.params||{}, id=s.system, st=data.strokes;
        const general=[], current=[], notes=[];
        function add(rows,values={},selectedOnly=false){
            for(const {formula,text,terms} of rows){
                if(!selectedOnly)general.push(step(formula.replace(/\$(\w+)/g,(_,key)=>key.replace(/^([rfp])(\d+)$/,'$1_$2')),text,terms));
                const local={...terms};
                const line=formula.replace(/\$(\w+)(°?)/g,(_,key,unit)=>{
                    const value=values[key];
                    if(Object.hasOwn(terms,key))local[key]=terms[key]+' = '+value+unit;
                    return (value<0?'('+value+')':String(value))+unit;
                });
                current.push(step(line,text,local));
            }
        }
        if(!id){
            const origin=step('C_0 = (0,0), α_0 = φ_0','Fix the first tool at the origin. Its starting angle sets the orientation for the tools that follow.',
                {'C₀':'fixed center (x, y)','α₀':'fixed orientation','φ₀':'starting phase'});
            general.push(origin,...gearSteps(),penStep());
            const phase=s.tools[0].phase+'°';
            current.push(step('C_0 = (0,0), α_0 = '+phase,origin.text,{...origin.terms,'φ₀':'starting phase = '+phase}));
            s.tools.forEach((tool,i)=>{
                current.push(...profile(tool,i));
                if(i)current.push(...gearSteps(i,s.tools));
            });
            const i=s.tools.length-1;
            current.push(penStep(i,s.tools[i],p));
            notes.push('Tool 0 is fixed. Apply the gear equations in order from tool 1 to n. Noncircular contact is approximate. The rolling radius controls spin and the shape profile adjusts the center distance.');
            notes.push('Advanced controls use 8–240 model units for radius, −4 to 4 for the multiplier and 0°–360° for angles. The pen offset ranges from 0% to 100%.');
            if(s.guided && i===1 && s.tools.every(t=>t.shape==='circle'))notes.push('Gear alignment repeats after '+G.cycle(s.tools[0].radius,s.tools[1].radius).turns+' revolutions.');
            if(s.smoothing){
                add([step('S(i) = Σ_{j=−$radius}^{$radius} {( $radius+1−|j|) · Q(i+j)} / ($radius+1)²',
                    'Average nearby samples, giving closer points more weight. The denominator makes the weights add up to one.',
                    {S:'smoothed point',i:'sample index here, not a gear',j:'offset from that sample',radius:'number of neighbors on each side','|j|':'absolute offset',Q:'input point for this pass',Σ:'sum over all offsets'})],
                    {radius:Math.min(s.smoothStrength,(data.link?.sourceSteps??data.steps)-1)});
                current.push(step('passes = '+s.smoothing,'Feed each smoothed path into the next pass. More passes soften sharp bends.',{passes:'number of smoothing passes'}));
                notes.push('Apply S repeatedly to the sampled coordinates. Closed paths wrap at the seam. Open paths keep both endpoints and clamp samples beyond the ends. The stencils still show the original gear positions.');
            }
            if(data.link){
                const {span,gap,targets,between,sourceSteps}=data.link;
                notes.push('Sample Q at t = 2π × '+s.turns+' × i / '+sourceSteps+'. Let P(u) interpolate the resulting path after smoothing. Each connector is sampled in '+st.detail+' segments.');
                if(!data.inks[pen].enabled)notes.push('This pen has no outgoing connection.');
                else{
                    add([step('u = $span · k / $count','Space connector starts evenly along the usable portion of the path.',
                            {u:'start fraction',span:'usable path fraction',k:'connector index from zero',count:'connector count'}),
                        step('A = P_{$from}(u)','Interpolate between neighboring samples to place the first endpoint.',
                            {A:'first endpoint',P:'sampled pen path',from:'source pen number',u:'start fraction'}),
                        step('B = P_{$to}(v)',between?'Read the other pen at the same instant.':'Advance along the same path by the selected gap.',
                            {B:'second endpoint',P:'sampled pen path',to:'target pen number',v:between?'same fraction as u':'u plus '+gap+(span===1?', wrapping at the end':'')}),
                        ...connector('w')],{span,count:st.count,from:pen+1,to:targets[pen]+1,bend:s.links.bend});
                    notes.push('k = 0 … '+(st.count-1)+', w = 0 … 1. '+(between?'v = u for simultaneous pens.':
                        'v = u + '+gap+(span===1?' modulo 1 on the closed path.':' on the open path.')));
                    if(s.links.midpoint)add([midpoint]);
                }
            }
        }else if(data.cube){
            add(cube,{...q,bound:q.dimensions===3?3:2});
            current.push(step('V = '+data.cube.vertices.length+', edges = '+data.steps+', ℓ_n = '+q.last+'/100',
                'These totals count the corners and lines before projection. Overlapping lines may look like one stroke.',
                {V:'vertex count',edges:'edge count','ℓₙ':'length of the final axis relative to the others'}));
            notes.push('Each coordinate of v is ±1. Flip just one sign to get a neighbor v′. Rotate the indicated coordinate planes, then sum over j = 1 … n. Axis lengths ℓ are 1 except for the last. The depth bound is √3 in 3D and √2 otherwise. Each edge runs from u = 0 to 1.');
        }else if(st){
            const b=G.orbits.bodiesOf(s);
            add(orbit(body+1),b[body]);
            const indices=st.pairs[pair];
            notes.push('P describes body '+(body+1)+'. Rate is signed turns per time unit. e is eccentricity. The ellipse advances uniformly in angle.');
            if(indices){
                indices.forEach((i,j)=>add(orbit(i+1,j?'B':'A'),b[i],true));
                add(connector('v'),q);
                if(q.midpoint)add([midpoint]);
                if(st.ratio && q.envelope)add([step('Envelope = ($m · A + B)/($m + 1)',
                    'Track the point where each extended chord touches the envelope. With opposite rotations the point can lie beyond an endpoint.',
                    {Envelope:'point of tangency',m:'signed rate of B divided by rate of A','A, B':'positions on the two circles'})],{m:st.ratio});
                notes.push('A and B are the selected endpoints. v runs from 0 to 1 in '+st.detail+' steps. Zero bend gives a straight chord. For equal circles with signed rate ratio m = B rate / A rate, the envelope touches the extended lines.');
            }else notes.push('Choose a pair to draw a connector.');
            notes.push('t = k × '+q.span+' / '+st.count+', k = 0 … '+(st.count-1)+'. '+(b.every(v=>Math.abs(v.rate*q.span-Math.round(v.rate*q.span))<1e-8)?'All bodies return at the excluded endpoint.':'Body phases do not all repeat over this span.'));
        }else if(data.flow){
            const flow=G.flowFor(s.example);
            add(flowSteps(flow),{...q,h:flow.h});
            notes.push('u = (x,y,z). F is the vector of the three derivatives above. Each time step h combines slopes at the start, two midpoint estimates and the end.');
            notes.push(flow.name+' · Initial point ('+flow.start.join(', ')+'). Fourth-order Runge–Kutta with step '+flow.h+'. Discard '+q.discard+' steps, then draw '+data.steps+'. Projected bounds center = ('+data.flow.center.map(fmt).join(', ')+').');
        }else{
            const factor=id==='rhodonea'?G.roseTurns(q):1;
            add(forms[id],{paper:0,swing:0,detune:0,decay:0,...q,turns:s.turns,factor});
            if(id==='pintograph'||id==='rotary')notes.push('The crank centers are 150 units apart. A and B are crank pins, ‖D‖ is their distance and U is the chosen arm intersection before paper rotation.');
            if(id==='guilloche'||id==='roseEngine')notes.push('The base radius is 100 model units. Angular controls marked ° are converted to radians before evaluation.');
            if(id==='rhodonea') notes.push('Reduce n/d. The factor equals the reduced denominator, halved when both reduced terms are odd.');
            if(data.dots)notes.push('Discrete seeds i = 0 … '+data.steps+'. Each seed is a separate mark.');
            else notes.push(id==='harmonograph'?'Decay and detuning can prevent closure.':s.turns%1?'A fractional repeat may leave the curve open.':'Whole repeats close for these integer harmonics.');
        }
        if(id && (!st||data.cube||st.pairs.length))add([step('Q = ($size/100) · R($layer°) · '+(st?'L':'P'),
            'Rotate this copy around the origin and scale it for the selected pen. A size of 100% keeps the original dimensions.',
            {Q:'pen position in model units',size:'pen scale in percent',layer:'pen rotation',[st?'L':'P']:st?'point on the line':'untransformed point'})],{size:p.radius,layer:p.angle});
        if(!st&&!data.flow&&!data.dots)notes.push('t = 2π × '+drive(s)+' × i / '+data.steps+', i = 0 … '+data.steps+'. Divide the sample index i by the final index to find progress. Scale that fraction by the total sweep to get t. Straight segments join consecutive samples.');
        if(id){
            if(id!=='orbital')notes.push(...G.systemFields(id,s.example).map(([key,label,min,max])=>key+' — '+label+' ('+min+' to '+max+')'));
            else notes.push('Body coordinates x and y span −200 to 200. Radius spans 1–200 units, rate −30 to 30 turns per unit time, eccentricity 0–0.99 and tilt −180° to 180°. Bend is −150 to 150% of chord length.');
            notes.push('size is the pen scale (1–100%). layer rotates this copy by 0°–360° about the origin.');
        }
        styles(p,data,add,notes);
        if(s.cycleColors){
            const colorStep=step('step = floor(N · f)','Count completed cycles at the start of the current segment or mark.',
                {step:'whole cycles elapsed',N:'total ink cycles',f:'fraction along the ink timeline',floor:'round down'});
            const slot=step('j = 1 + ((pen − 1 + step) mod 6)','Start at the pen’s own slot. Move one slot per cycle and wrap back to the first after six.',
                {j:'palette slot from 1 to 6',pen:'pen number',step:'completed cycles',mod:'remainder after division'});
            const ink=step('ink = palette(j)','Use the pair of colors stored at the selected slot.',{ink:'active primary and secondary colors',palette:'six color pairs',j:'slot number'});
            general.push(colorStep,slot,ink);
            current.push(step('N = '+fmt(data.revolutions),'Use the drawing’s cycle count to time the color changes.',{N:'total ink cycles'}),
                step('j = 1 + (('+pen+' + floor(N · f)) mod 6)',slot.text,{...colorStep.terms,...slot.terms,pen:'pen number = '+(pen+1)}),ink);
            const basis=({hypercube:'edge groups (one cycle per axis)',attractor:'trajectory (one cycle per 1,000 steps)',orbital:'absolute angular travel of body 1',phyllotaxis:'accumulated seed divergence',
                rhodonea:'polar angle',guilloche:'interlaced passes',roseEngine:'workpiece angle'})[id]||'drive phase';
            notes.push('N counts turns of the '+basis+' over the drawn interval. For color, f is the segment, observation or seed index divided by the total segment or observation count (seed count minus one for seeds). Cycle through six primary and secondary pairs. '+s.pens.map((ink,i)=>(i+1)+' '+ink.color+' / '+ink.color2).join(' · '));
            if(p.shade==='gradient')notes.push('Gradient interpolates RGB from the active primary to its secondary using overall path progress.');
        }
        notes.push('Artboard coordinates = (450,450) + '+fmt(data.scale)+' · '+(data.link?'L for connectors':s.smoothing&&!id?'the smoothed position':'Q')+' before camera zoom. The first pair gives the center and the multiplier converts model units to artboard units. Values rounded to five decimals.');
        const all=general.concat(current).map(row=>row.formula).join(' ');
        const notation=['A dot (·) multiplies. A fraction divides the top by the bottom. Positive y points down.'];
        if(/[°π]|sin\(|cos\(|E\(|R\(/.test(all))notation.push('Angles use radians unless marked °.');
        if(!id)notation.push('Gear subscripts count from 0. Tool i rolls on i − 1, and n is the last tool. The selected shape profiles give F for each tool.');
        if(all.includes('π'))notation.push('π radians = 180°.');
        if(all.includes('E('))notation.push('E(a) = (cos a, sin a) points one unit along angle a.');
        if(all.includes('sin(')||all.includes('cos('))notation.push('cos and sin give the horizontal and vertical components of a unit direction.');
        if(all.includes('R('))notation.push('R(a) rotates a point by angle a.');
        if(all.includes('J('))notation.push('J(x, y) = (−y, x) turns a vector 90°.');
        if(all.includes('√'))notation.push('√ takes the square root.');
        if(/[²³⁵^]/.test(all))notation.push('A raised number is a power, so x² means x · x.');
        if(all.includes('|'))notation.push('Single bars | | give absolute value.');
        if(all.includes('‖'))notation.push('Double bars ‖ ‖ measure length.');
        if(all.includes('clip('))notation.push('clip keeps a value between 0 and 1.');
        let readout;
        if(data.cube)readout='Axis names the coordinate that changes. The binary labels identify the two corners. A and B are the projected endpoints.';
        else if(data.link)readout='k counts connectors from zero. A and B are the endpoints on the sampled paths.';
        else if(st)readout='k counts observations from zero. t is model time and P is the selected body position. A and B are endpoints and K sets the bend.';
        else readout=(data.dots?'i counts seeds from zero.':data.flow?'i counts retained steps from zero. t includes the discarded steps.':'i counts samples from zero. t is the drive angle in radians.')+
            ' Q is the '+(!id&&s.smoothing?'smoothed ':'')+'pen position in model units. Artboard gives its coordinates before camera zoom.';
        if(s.cycleColors)readout+=' Ink gives the active palette slot and its two colors.';
        return {general:general.map(r=>r.formula),current:current.map(r=>r.formula),notes,notation,readout,
            guides:[general,current].map(rows=>rows.map(({text,terms})=>({text,terms})))};
    }
    function live(s,data,progress,pen=0,pair=0,body=0){
        const ink=activeInk(data,pen,progress);
        return livePosition(s,data,progress,pen,pair,body)+(ink?' · Ink '+ink.slot+' '+ink.color+' / '+ink.secondary:'');
    }
    function livePosition(s,data,progress,pen,pair,body){
        const st=data.strokes, n=data.steps;
        if(st){
            const k=Math.floor(progress*n)-1;
            if(k<0)return data.cube?'Waiting for first edge':'Waiting for first observation';
            if(data.link||data.cube){
                if(!data.inks[pen].enabled)return 'No outgoing connection';
                const start=st.ranges[k*st.per].start;
                const xy=i=>point([0,1].map(d=>(data.paths[pen][2*i+d]-450)/data.scale));
                if(data.cube){
                    const {axis,a,b}=st.ranges[k];
                    const bits=v=>v.toString(2).padStart(s.params.dimensions,'0');
                    return 'Axis '+(axis+1)+' · '+bits(a)+' → '+bits(b)+' · A = '+xy(start)+' · B = '+xy(start+1);
                }
                return 'k = '+k+' · A = '+xy(start)+' · B = '+xy(start+st.detail);
            }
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
        return 'i = '+i+(data.dots?'':' · t = '+fmt(data.flow?(s.params.discard+i)*G.flowFor(s.example).h:G.TAU*drive(s)*i/n))+' · Q = '+point(Array.from(xy,x=>(x-450)/data.scale))+' · Artboard '+point([...xy]);
    }
    function mount(read){
        const $=id=>document.getElementById(id), host=$('equations');
        host.innerHTML='<div class="mathHeader"><h2>Equations</h2><div class="mathChoices"></div></div><output id="coordinates"></output><p id="readoutKey"></p><p id="mathKey"></p>'+
            ['General form','Selected parameters','Variables and sampling','Plain text'].map((name,i)=>
            '<details '+(i===1?'open':'')+'><summary>'+name+'</summary><div></div></details>').join('')+
            '<button id="copyMath">Copy equations</button><nav id="mathReading" aria-label="Further reading"></nav>'+
            '<details id="drawingLab"><summary>Drawing algorithms &amp; code</summary>'+
            '<label for="drawingTopic">Experiment </label><select id="drawingTopic"></select>'+
            '<div class="drawing-body"></div></details>';
        const lab=root.MandalaDrawingLessons.mount($('drawingLab'),read);
        const sections=host.querySelectorAll(':scope > details:not(#drawingLab) > div'), picks={}, ns='http://www.w3.org/1998/Math/MathML';
        let next=0;
        // Parse only the small notation used in describe(). Grouping is
        // structural so fractions and radicals scale with their contents.
        function formula(line){
            function node(tag,...items){
                const el=document.createElementNS(ns,tag);
                el.append(...items);
                return el;
            }
            // Grouping, indices and powers bind before division. The expression
            // is data only. No formula or user-provided string is evaluated.
            const tokens=line.match(/\d+(?:\.\d+)?|[a-zA-Zα-ω]+|[^\s]/gu);
            let pos=0;
            const powers={'²':'2','³':'3','⁵':'5'};
            const close={'(':')','[':']','{':'}','|':'|','‖':'‖'};
            function atom(){
                const token=tokens[pos++];
                if(Object.hasOwn(close,token)){
                    const inner=expression(close[token]);
                    if(token==='{')return inner;
                    return node('mrow',node('mo',token),inner,node('mo',close[token]));
                }
                if(token==='√'){
                    if(tokens[pos]==='('){pos++;return node('msqrt',expression(')'))}
                    return node('msqrt',atom());
                }
                if(/^\d/.test(token))return node('mn',token);
                if(['if','else'].includes(token))return node('mtext',' '+token+' ');
                if(token==='mod')return node('mo',token);
                if(token==='Σ')return node('mo','∑');
                if(/^\p{L}/u.test(token))return node('mi',token);
                return node('mo',token==='-'?'−':token);
            }
            function power(){
                const sum=tokens[pos]==='Σ';
                let term=atom(),sub,sup;
                if(tokens[pos]==='_'){pos++;sub=atom()}
                if(Object.hasOwn(powers,tokens[pos]))sup=node('mn',powers[tokens[pos++]]);
                else if(tokens[pos]==='^'){pos++;sup=atom()}
                if(sub&&sup)return node(sum?'munderover':'msubsup',term,sub,sup);
                if(sub)return node('msub',term,sub);
                if(sup)return node('msup',term,sup);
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
        function symbolLabel(symbol){
            return symbol.replace(/([FrfpV])(\d)/g,(_,name,i)=>name+'₀₁₂₃₄₅₆₇₈₉'[i]);
        }
        function explained(line,{text,terms}){
            const group=document.createElement('figure'),caption=document.createElement('figcaption');
            const list=document.createElement('dl');
            group.className='equationStep';
            caption.textContent=text;
            for(const [symbol,definition] of Object.entries(terms)){
                const dt=document.createElement('dt'),dd=document.createElement('dd');
                dt.textContent=symbolLabel(symbol);
                dd.textContent=definition;
                list.append(dt,dd);
            }
            group.append(formula(line),list,caption);
            return group;
        }
        function update(){
            if(host.hidden)return;
            lab.update();
            const {state:s,data}=read(), st=data.link||data.cube?null:data.strokes;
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
            const {general,current,notes,guides,notation,readout}=describe(s,data,picks.mathPen,picks.mathPair,picks.mathBody);
            const name=G.systems[s.system]?.name||'Spirograph';
            host.querySelector('h2').textContent=name+' equations';
            $('readoutKey').textContent=readout;
            $('mathKey').textContent=notation.join(' ');
            const plain=[name,readout,...notation];
            [general,current].forEach((rows,i)=>{
                plain.push('',i?'Selected parameters':'General form');
                sections[i].replaceChildren(...rows.map((line,j)=>{
                    const guide=guides[i][j];
                    plain.push('',line,guide.text,...Object.entries(guide.terms).map(([key,value])=>symbolLabel(key)+' — '+value));
                    return explained(line,guide);
                }));
            });
            $('mathReading').replaceChildren(...references(s).map(([title,url])=>{
                const link=document.createElement('a');
                link.href=url;
                link.target='_blank';
                link.rel='noopener noreferrer';
                link.textContent=title+' ↗';
                return link;
            }));
            sections[2].replaceChildren(...notes.map(text=>{
                const p=document.createElement('p');
                p.textContent=text;
                return p;
            }));
            sections[3].textContent=[...plain,'','Variables and sampling',...notes].join('\n');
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
            const ink=activeInk(data,picks.mathPen,progress);
            $('coordinates').style.borderLeftColor=ink?.color||'';
        }
        $('copyMath').onclick=async()=>{
            try{await navigator.clipboard.writeText(sections[3].textContent);$('copyMath').textContent='Copied'}
            catch{
                sections[3].parentNode.open=true;
                window.getSelection().selectAllChildren(sections[3]);
                $('copyMath').textContent='Text selected · use Copy';
            }
        };
        $('mathToggle').onchange=e=>{host.hidden=!e.target.checked;if(host.hidden)lab.stop();else update()};
        return {update,frame};
    }
    const api={describe,live,mount};
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else root.MandalaEquations=api;
})(globalThis);
