// app.js passes paths sampled by geometry.js and the corresponding pen styles
// to Renderer.upload. Playback calls draw with a fraction of the path, so the
// renderer can reuse the same data across many frames and during PNG export.
//
// mesh expands each path into a triangle strip. WebGL 2 draws a prefix of the
// strip and the fragment shader applies patterns and shading. The Canvas 2D
// fallback strokes the sampled paths directly and approximates the shading.
//
// The wrapper publishes MandalaRenderer on globalThis. The separate stencil
// canvas, playback clock and final PNG composition belong to app.js.
//
// This immediately invoked function expression (IIFE) groups an anonymous
// function in parentheses and calls it with globalThis at the end of the file.
// root is a parameter. The plain strict-mode call sets this to undefined.
// Methods of Renderer get their own receiver when app.js calls them.
( function ( root )
{
    'use strict';

    // Split #RRGGBB into three two-digit hexadecimal integers. slice excludes
    // the end index. Division by 255 maps each channel into the shader's [0, 1]
    // range. An expression-bodied arrow returns the array directly.
    const hex = h => [
        parseInt( h.slice( 1, 3 ), 16 ) / 255,
        parseInt( h.slice( 3, 5 ), 16 ) / 255,
        parseInt( h.slice( 5, 7 ), 16 ) / 255
    ];

    // Backticks preserve line breaks. JavaScript stores these two programs as
    // strings. WebGL compiles their contents as GLSL when a Renderer is created.
    // Keep #version first. Each vertex supplies two coordinates, two stroke
    // measurements and one fraction of the complete path.
    const VS = `#version 300 es
in vec2 a_position;
uniform vec3 u_camera;
uniform float u_dot;
in vec2 a_metric;
in float a_t;
out vec2 v_pos;
out vec2 v_metric;
out float v_t;

void main()
{
    // Convert the 900-unit drawing to clip space and reverse the vertical axis.
    vec2 point = a_position * u_camera.z + u_camera.xy;
    gl_Position = vec4( point.x / 450.0 - 1.0, 1.0 - point.y / 450.0, 0., 1. );
    gl_PointSize = max(1.0, u_dot);

    // The rasterizer interpolates these outputs across each triangle.
    v_pos = a_position;
    v_metric = a_metric;
    v_t = a_t;
}
`;

    // Uniforms keep one value throughout a draw call. Interpolated inputs vary
    // across the stroke. The fragment shader combines those inputs with the pen
    // settings supplied by draw to compute one output color per fragment.
    const FS = `#version 300 es
precision highp float;
in vec2 v_metric;
in float v_t;
uniform vec3 u_color, u_color2;
uniform float u_opacity, u_width, u_dash, u_shade, u_pixel;
uniform float u_dot;
uniform vec2 u_history;
uniform vec3 u_inks[12];
uniform vec2 u_turns;
out vec4 outColor;
in vec2 v_pos;
uniform vec4 u_modes, u_shape;
uniform vec3 u_head;

float intensity(float id, float low){
    float m=abs(id), y=1.;
    if(m==0.)return 1.;
    if(m==1. || m==4. || m==5.){
        float pulses=m==4.?u_shape.x:m==5.?u_shape.y:1.;
        y=sin(3.14159265*v_t*pulses);
        y*=y;
    }
    if(m==2.)y=v_t;
    if(m==3.)y=1.-v_t;
    if(m==6.)y=distance(v_pos,vec2(450.))/u_shape.z;
    if(m==7.)y=1.-distance(v_pos,u_head.xy)/u_shape.z;
    if(m==8.)y=1.-(u_head.z-v_t)/u_shape.w;
    y=clamp(y,0.,1.);
    return mix(low,1.,id<0.?1.-y:y);
}

void main()
{
    // Signed distance across the strip gives a smooth transition at both edges.
    float taper=intensity(u_modes.y,u_modes.w);
    float width=u_width*taper;
    float edge = 1.0 - smoothstep(
        width * .5 - u_pixel * .55,
        width * .5 + u_pixel * .55,
        abs( v_metric.x )
    );
    if ( u_dot > 0.0 )
    {
        float radius = length(gl_PointCoord - vec2(.5));
        edge = 1.0 - smoothstep(.5*taper - .8 / u_dot, .5*taper, radius);
    }

    // Distance along the path repeats the pattern independently of sample density.
    float d = v_metric.y, period = max( 2.0, u_width * 5.5 ), dash = 1.0;

    if ( u_dash == 1.0 )
    {
        dash = 1.0 - smoothstep( period * .65, period * .65 + u_pixel, mod( d, period ) );
    }

    if ( u_dash == 2.0 )
    {
        dash = 1.0 - smoothstep( u_width, u_width + u_pixel, mod( d, max( 4.0, u_width * 3.0 ) ) );
    }

    if ( u_dash == 3.0 )
    {
        dash = ( mod( d, period * 2.0 ) < period
            || ( mod( d, period * 2.0 ) > period * 1.35
                && mod( d, period * 2.0 ) < period * 1.55 ) ) ? 1.0 : 0.0;
    }

    vec3 first = u_color, second = u_color2;
    if (u_turns.x > 0.0) {
        // Each separate connector carries its end fraction. Recover the
        // observation index so color changes agree with point sampling.
        float t = u_turns.y > 0.0 ? (round(v_t*u_turns.y)-1.0)/u_turns.y : v_t;
        int i = int(mod(floor(max(0.0,t)*u_turns.x+0.00001),6.0));
        first=u_inks[i];
        second=u_inks[i+6];
    }
    vec3 c = first;
    float alpha = u_opacity * intensity(u_modes.x,u_modes.z);
    alpha *= clamp(1.0 - (u_history.x - v_t)*u_history.y, 0.0, 1.0);

    if ( u_shade == 1.0 )
    {
        c = mix( first, second, v_t );
    }


    if ( u_shade == 3.0 )
    {
        c = mix( first, second, u_dot > 0.0 ? .3 : clamp( abs( v_metric.x ) / max( .1, u_width * .5 ), 0.0, 1.0 ) );
    }

    outColor = vec4( c, alpha * edge * dash );
}
`;

    // indexOf translates UI strings into the numeric modes tested above.
    // Array order is part of the interface between JavaScript and GLSL.
    const dashNames = [ 'solid', 'dashed', 'dotted', 'dashdot' ];
    const shadeNames = [ 'solid', 'gradient', 'fade', 'bevel' ];

    // Expand each centerline point into two vertices on opposite sides of the
    // stroke. Extra width leaves room for the edge transition in the shader.
    // This function has no WebGL dependency and can be tested directly in Node.
    function mesh ( path, width )
    {
        const n = path.length / 2;
        const out = new Float32Array( n * 10 );
        const half = width / 2 + 1.25;
        let len = 0;

        for ( let i = 0; i < n; i++ )
        {
            const x = path[ 2 * i ];
            const y = path[ 2 * i + 1 ];
            const a = Math.max( 0, i - 1 );
            const b = Math.min( n - 1, i + 1 );

            // Zero is falsy. From the second point onward accumulate the
            // Euclidean distance from the preceding sample for dash placement.
            if ( i )
            {
                len += Math.hypot( x - path[ 2 * a ], y - path[ 2 * a + 1 ] );
            }

            // Estimate the tangent from adjacent samples. Coincident points
            // have no direction, so choose a unit vector before dividing by m.
            let dx = path[ 2 * b ] - path[ 2 * a ];
            let dy = path[ 2 * b + 1 ] - path[ 2 * a + 1 ];
            let m = Math.hypot( dx, dy );

            if ( m < 1e-7 )
            {
                dx = 1;
                dy = 0;
                m = 1;
            }

            // Rotating the unit tangent by a quarter turn gives the normal.
            const nx = -dy / m;
            const ny = dx / m;

            for ( let side = 0; side < 2; side++ )
            {
                const sign = side === 0 ? 1 : -1;
                const k = i * 10 + side * 5;

                // Five consecutive floats form one vertex. Both sides share
                // arc length and progress but have opposite signed offsets.
                out[ k ] = x + nx * half * sign;
                out[ k + 1 ] = y + ny * half * sign;
                out[ k + 2 ] = half * sign;
                out[ k + 3 ] = len;
                out[ k + 4 ] = i / ( n - 1 );
            }
        }

        return out;
    }

    // new Renderer(canvas) creates an object linked to Renderer.prototype
    // and runs the constructor with that object as this. Each instance owns
    // its buffers and canvas. Instances share the method functions on the prototype.
    // Seeds are independent points. Only their order drives the time and
    // colour attributes. No line segments run between consecutive seeds.
    // Duplicate both ends so triangles between independent strips have zero area.
    function strokeMesh(path,width,strokes){
        const out=new Float32Array((path.length+2*strokes.ranges.length)*5);
        let offset=0;
        for(const {start,size,k} of strokes.ranges){
            const strip=mesh(path.subarray(start*2,(start+size)*2),width);
            for(let i=4;i<strip.length;i+=5)strip[i]=(k+1)/strokes.count;
            out.set(strip.subarray(0,5),offset);
            out.set(strip,offset+5);
            out.set(strip.subarray(-5),offset+5+strip.length);
            offset+=strip.length+10;
        }
        return out;
    }
    // Keep these modes in the same order as intensity() in the fragment shader.
    const profiles=[
        ['none','Constant','Keeps the selected value throughout the path.'],
        ['ends','Fade in and out','Starts low, reaches full strength halfway through the entire drawing and fades back down at the end.'],
        ['grow','Build up','Grows steadily from the minimum at the start to full strength at the end.'],
        ['shrink','Taper off','Starts at full strength and tapers down to the minimum at the end.'],
        ['wave','Periodic wave','Repeats a smooth pulse across the entire path. Set the number of pulses below.'],
        ['turn','Per revolution','Pulses once per drive turn. For attractors one pulse spans 1,000 steps.'],
        ['radius','Distance from center','Grows from the artboard center to full strength at the chosen radius.'],
        ['tip','Distance from tip','Strongest near the latest drawn point. Earlier crossings nearby also brighten or thicken.'],
        ['trail','Trailing length','The newest ink is strongest. Older ink falls to the minimum over a percentage of the full timeline.']
    ];
    const modeIndex=name=>Math.max(0,profiles.findIndex(([id])=>id===name));
    const saturate=x=>Math.max(0,Math.min(1,x));
    function intensity(mode,p,t,x,y,head){
        switch(mode){
            case 'ends':return Math.sin(Math.PI*t)**2;
            case 'grow':return t;
            case 'shrink':return 1-t;
            case 'wave':return Math.sin(Math.PI*t*p.waves)**2;
            case 'turn':return Math.sin(Math.PI*t*p.turnCount)**2;
            case 'radius':return saturate(Math.hypot(x-450,y-450)/p.reach);
            case 'tip':return saturate(1-Math.hypot(x-head.x,y-head.y)/p.reach);
            case 'trail':return saturate(1-(head.t-t)*100/p.trail);
            default:return 1;
        }
    }
    function factor(mode,min,p,t,x,y,head){
        if(!mode||mode==='none')return 1;
        const value=intensity(mode,p,t,x,y,head);
        return min/100+(1-min/100)*(p.reverse?1-value:value);
    }
    const variable=p=>p.fadeMode&&p.fadeMode!=='none'||p.widthMode&&p.widthMode!=='none';
    function latest(path,strokes,n){
        const r=strokes?.ranges[n*strokes.per-1];
        const i=r?r.start+r.size-1:Math.max(0,n-1);
        return {x:path[i*2],y:path[i*2+1],t:strokes?n/strokes.count:i/(path.length/2-1)};
    }
    function brush(p,t,x,y,head){
        return {
            width:p.width*factor(p.widthMode,p.widthMin,p,t,x,y,head),
            alpha:p.opacity*factor(p.fadeMode,p.fadeMin,p,t,x,y,head)
        };
    }

    // Canvas and SVG share short runs. Split long straight chords too, so a
    // spatial taper is visible even when the connector has only two vertices.
    function styledRuns(path,p,s,progress,emit){
        const steps=path.length/2-1, end=Math.floor(progress*(s?s.count:steps));
        if(!end||!path.length)return;
        const head=latest(path,s,s?end:end+1);
        const spatial=[p.fadeMode,p.widthMode].some(m=>m==='tip'||m==='radius');
        const periods=Math.max(1,...[p.fadeMode,p.widthMode].map(m=>m==='turn'?p.turnCount:m==='wave'?p.waves:0));
        const chunk=spatial?1:Math.max(1,Math.floor(steps/Math.max(480,periods*32)));
        function segment(i,j,t,ink,opacity,offset){
            const ax=path[2*i],ay=path[2*i+1],dx=path[2*j]-ax,dy=path[2*j+1]-ay;
            const length=Math.hypot(dx,dy);
            const pieces=spatial?Math.min(64,Math.max(1,Math.ceil(length/8))):1;
            for(let k=0;k<pieces;k++){
                const f=(k+.5)/pieces;
                const style=brush(p,t,ax+dx*f,ay+dy*f,head);
                if(style.alpha>0)emit(i,j,k,pieces,ink,opacity*style.alpha,style.width,offset+length*k/pieces);
            }
        }
        if(s){
            visitStrokes(s,p,progress,({start,size,k},color,alpha)=>{
                let distance=0;
                for(let i=start;i<start+size-1;i++){
                    segment(i,i+1,(k+1)/s.count,color,alpha/p.opacity,distance);
                    distance+=Math.hypot(path[2*i+2]-path[2*i],path[2*i+3]-path[2*i+1]);
                }
            });
            return;
        }
        let distance=0;
        for(let i=0;i<end;){
            const j=Math.min(end,i+runLength(p,i,steps,chunk)), t=(i+j)/(2*steps);
            const {color,color2}=inkAt(p,i/steps);
            const f=p.shade==='gradient'?t:p.shade==='bevel'?.3:0;
            const b=hex(color2);
            const ink=f?'rgb('+hex(color).map((v,k)=>Math.round(255*(v+(b[k]-v)*f))).join(',')+')':color;
            segment(i,j,t,ink,1,distance);
            for(;i<j;i++)distance+=Math.hypot(path[2*i+2]-path[2*i],path[2*i+3]-path[2*i+1]);
        }
    }
    function coordinates(path,i,j,k,pieces,point){
        if(pieces===1){
            for(let n=i;n<=j;n++)point(path[2*n],path[2*n+1]);
            return;
        }
        for(let n=k;n<=k+1;n++){
            const t=n/pieces;
            point(path[2*i]*(1-t)+path[2*j]*t,path[2*i+1]*(1-t)+path[2*j+1]*t);
        }
    }


    function inkAt(p,t){
        if(!p.cycle)return p;
        const i=Math.floor(t*p.revolutions+1e-8)%6;
        return {color:p.cycle[i],color2:p.secondary[i]};
    }
    // A color run can end before the next gradient approximation chunk.
    function runLength(p,start,steps,chunk){
        if(!p.cycle||!p.revolutions)return chunk;
        const next=Math.floor(start/steps*p.revolutions+1e-8)+1;
        return Math.min(chunk,Math.max(1,Math.ceil(next*steps/p.revolutions-1e-8)-start));
    }

    // Output radii are in 900-unit artboard coordinates. Apply the filter
    // only to the ink layer so tool lines and the credit remain sharp.
    function finishFilter(f,scale,pens=[]){
        const layers=[];
        if(f.blur)layers.push('blur('+f.blur*scale+'px)');
        if(f.glow){
            const color=pens.find(p=>p.enabled)?.color||'#000000';
            layers.push('drop-shadow(0 0 '+f.glow*scale+'px '+color+')');
        }
        if(f.shadow)layers.push('drop-shadow('+scale*f.shadow*.35+'px '+scale*f.shadow*.6+'px '+scale*f.shadow+'px rgba(16,23,36,.42))');
        return layers.join(' ')||'none';
    }

    function composite(ctx,canvas,model){
        if(model.effectsEnabled===false)return ctx.drawImage(canvas,0,0);
        const filter=finishFilter(model.finish,canvas.width/900,model.pens);
        if(filter==='none')return ctx.drawImage(canvas,0,0);
        ctx.save();
        ctx.filter=filter;
        ctx.drawImage(canvas,0,0);
        ctx.restore();
    }

    function visitStrokes(s,p,progress,draw){
        const end=Math.floor(s.count*progress);
        for(let i=s.tail?Math.max(0,end-s.tail)*s.per:0;i<end*s.per;i++){
            const r=s.ranges[i], t=(r.k+1)/s.count;
            const ink=inkAt(p,r.k/s.count),a=hex(ink.color),b=hex(ink.color2);
            const f=p.shade==='gradient'?t:p.shade==='bevel'?.3:0;
            const color='rgb('+a.map((v,j)=>Math.round(255*(v+(b[j]-v)*f))).join(',')+')';
            const fade=s.tail?1-(end-1-r.k)/s.tail:1;
            draw(r,color,p.opacity*fade);
        }
    }
    function strokeCanvas(ctx,path,s,p,progress){
        visitStrokes(s,p,progress,({start,size},color,alpha)=>{
            ctx.strokeStyle=color;
            ctx.globalAlpha=alpha;
            ctx.beginPath();
            for(let j=start;j<start+size;j++)ctx.lineTo(path[2*j],path[2*j+1]);
            ctx.stroke();
        });
    }

    function pointBuffer ( path )
    {
        const count = path.length/2, vertices = new Float32Array(count*5);
        for ( let i=0; i<count; i++ )
        {
            vertices[5*i] = path[2*i];
            vertices[5*i+1] = path[2*i+1];
            vertices[5*i+4] = i/(count-1);
        }
        return vertices;
    }

    function seeds ( path, pen, count, visit )
    {
        const head=latest(path,null,count);
        for ( let i=0; i<count; i++ )
        {
            const t = i/(path.length/2-1);
            const colors=inkAt(pen,t), a=hex(colors.color), b=hex(colors.color2);
            const f = pen.shade === 'gradient' ? t : pen.shade === 'bevel' ? .3 : 0;
            const ink = 'rgb(' + a.map((v,j)=>Math.round(255*(v+(b[j]-v)*f))).join(',') + ')';
            const style=brush(pen,t,path[2*i],path[2*i+1],head);
            visit(path[2*i],path[2*i+1],style.width/2,ink,style.alpha);
        }
    }

    function drawSeeds ( ctx, path, pen, count )
    {
        ctx.save();
        seeds(path,pen,count,(x,y,r,ink,alpha) =>
        {
            ctx.beginPath();
            ctx.arc(x,y,r,0,2*Math.PI);
            ctx.fillStyle = ink;
            ctx.globalAlpha = alpha;
            ctx.fill();
        });
        ctx.restore();
    }

    function drawGuides ( ctx, { lines, tips } )
    {
        ctx.save();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#20465c';
        ctx.globalAlpha = .52;
        for ( const [x,y,a,b] of lines )
        {
            ctx.beginPath();
            if ( b === undefined ) ctx.arc(x,y,a,0,2*Math.PI);
            else { ctx.moveTo(x,y); ctx.lineTo(a,b); }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for ( const [x,y,ink] of tips )
        {
            ctx.beginPath();
            ctx.fillStyle = ink;
            ctx.arc(x,y,5,0,2*Math.PI);
            ctx.fill();
        }
        ctx.restore();
    }

    class Renderer
    {
        // Initialize one rendering backend. A graphics context is the browser
        // object that accepts drawing commands. It is distinct from the JavaScript
        // execution context created when a function runs.
        constructor ( canvas )
        {
            this.canvas = canvas;
            this.buffers = [];
            this.paths = [];
            this.pens = [];

            // Declare gl outside try so catch can inspect it if setup fails.
            let gl;

            try
            {
                gl = canvas.getContext( 'webgl2',
                    {
                        alpha: true,
                        antialias: true,
                        premultipliedAlpha: true,
                        preserveDrawingBuffer: true
                    }
                );

                if ( !gl )
                {
                    throw Error( 'WebGL2 unavailable' );
                }

                this.gl = gl;

                // This local function closes over gl. Both calls use the context
                // from this constructor invocation. A block-bodied arrow needs
                // an explicit return to hand the shader back to attachShader.
                const shader = ( type, src ) =>
                {
                    const s = gl.createShader( type );
                    gl.shaderSource( s, src );
                    gl.compileShader( s );

                    if ( !gl.getShaderParameter( s, gl.COMPILE_STATUS ) )
                    {
                        throw Error( gl.getShaderInfoLog( s ) );
                    }

                    return s;
                };

                // Linking checks that the vertex outputs match the fragment
                // inputs. A thrown compilation or link error reaches catch below.
                const p = gl.createProgram();
                gl.attachShader( p, shader( gl.VERTEX_SHADER, VS ) );
                gl.attachShader( p, shader( gl.FRAGMENT_SHADER, FS ) );
                gl.linkProgram( p );

                if ( !gl.getProgramParameter( p, gl.LINK_STATUS ) )
                {
                    throw Error( gl.getProgramInfoLog( p ) );
                }

                gl.useProgram( p );
                this.program = p;

                // map preserves attribute order. Object.fromEntries turns the
                // second mapper's [key, location] pairs into named properties,
                // so draw can use this.uni.width without repeating a lookup.
                this.attrs = [ 'a_position', 'a_metric', 'a_t' ].map(
                    k => gl.getAttribLocation( p, k )
                );
                this.uni = Object.fromEntries(
                    [ 'modes','shape','head','color', 'color2', 'opacity', 'width', 'dash', 'shade', 'pixel', 'camera', 'dot', 'history', 'turns', 'inks[0]' ]
                        .map( k => [ k, gl.getUniformLocation( p, 'u_' + k ) ] )
                );

                gl.enable( gl.BLEND );
                gl.blendFuncSeparate( gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA );
                this.kind = 'WebGL 2';
            }
            catch ( e )
            {
                // Once a canvas has acquired WebGL it cannot switch to 2D.
                // A shallow clone preserves the element attributes and starts
                // with no context. Update the instance to point to the new node.
                console.warn( 'Canvas fallback:', e );

                if ( gl )
                {
                    const replacement = canvas.cloneNode();
                    canvas.replaceWith( replacement );
                    this.canvas = replacement;
                }

                this.gl = null;
                this.ctx = this.canvas.getContext( '2d' );
                this.kind = 'Canvas 2D';
            }
        }

        // Save sampled paths by reference. Object spread copies each pen's own
        // enumerable properties into a fresh object. This shallow copy isolates
        // edits to scalar settings. Any nested objects would still be shared.
        upload ( paths, pens, dots = false, strokes = null )
        {
            this.paths = paths;
            this.dots = dots;
            this.strokes = strokes;
            this.pens = pens.map( p => (
                {
                    ...p
                }
            ) );

            // The fallback reads these arrays directly. Only WebGL needs buffers.
            if ( !this.gl )
            {
                return;
            }

            // forEach performs a side effect for each obsolete buffer. map
            // collects the new handles in the same order as the input paths.
            const g = this.gl;
            this.buffers.forEach( b => g.deleteBuffer( b ) );
            this.buffers = paths.map( ( path, i ) =>
            {
                const b = g.createBuffer();
                g.bindBuffer( g.ARRAY_BUFFER, b );
                g.bufferData( g.ARRAY_BUFFER, strokes ? strokeMesh(path,pens[i].width,strokes) : dots ? pointBuffer(path) : mesh( path, pens[ i ].width ), g.STATIC_DRAW );
                return b;
            }
            );
        }

        // Change the backing bitmap dimensions. Assigning either property clears
        // the bitmap, so exportPNG calls draw again after each resize.
        resize ( size )
        {
            this.canvas.width = size;
            this.canvas.height = size;
        }

        // In renderer.draw(progress), the object before the dot supplies this.
        // Calling a detached method with const f = renderer.draw followed by f(1)
        // would leave this undefined. For a callback use renderer.draw.bind(renderer)
        // or an arrow that calls renderer.draw with the intended progress.
        draw ( progress, { x = 0, y = 0, z = 1 } = {} )
        {
            // Object destructuring reads three properties. gl: g gives this.gl
            // the local name g. The unused backend may be null or undefined.
            const
            {
                canvas,
                gl: g,
                ctx
            }
            = this;

            if ( g )
            {
                g.viewport( 0, 0, canvas.width, canvas.height );
                g.clearColor( 0, 0, 0, 0 );
                g.clear( g.COLOR_BUFFER_BIT );
                g.useProgram( this.program );
                g.uniform3f( this.uni.camera, x, y, z );
                g.uniform1f( this.uni.pixel, 900 / ( canvas.width * z ) );
                const s=this.strokes, end=s?Math.floor(progress*s.count):0;
                g.uniform2f(this.uni.history,s?end/s.count:0,s?.tail?s.count/s.tail:0);

                // An arrow has no this binding of its own. It resolves this in
                // draw even though forEach invokes the callback. Returning here
                // skips one path and control goes back to forEach.
                this.paths.forEach( ( path, i ) =>
                {
                    const p = this.pens[ i ];

                    if ( !p.enabled )
                    {
                        return;
                    }

                    // N points form N - 1 segments. Include the starting point
                    // and wait for a complete segment before issuing a draw.
                    const count = this.dots ? Math.floor(path.length/2*progress)
                        : Math.floor( ( path.length / 2 - 1 ) * progress ) + 1;
                    if ( s ? !s.per || !end : count < (this.dots ? 1 : 2) )
                    {
                        return;
                    }

                    const head=latest(path,s,s?end:count), sign=p.reverse?-1:1;
                    g.uniform4f(this.uni.modes,sign*modeIndex(p.fadeMode),sign*modeIndex(p.widthMode),
                        (p.fadeMin||0)/100,(p.widthMin||0)/100);
                    g.uniform4f(this.uni.shape,p.waves||1,p.turnCount||1,p.reach||320,(p.trail||20)/100);
                    g.uniform3f(this.uni.head,head.x,head.y,head.t);
                    g.bindBuffer( g.ARRAY_BUFFER, this.buffers[ i ] );

                    // WebGL uses byte offsets. Five 4-byte floats give a stride
                    // of 20 bytes. Position, metrics and progress start at 0, 8, 16.
                    this.attrs.forEach( ( a, j ) =>
                    {
                        g.enableVertexAttribArray( a );
                        g.vertexAttribPointer(
                            a, j === 2 ? 1 : 2, g.FLOAT, false, 20,
                            j === 0 ? 0 : j === 1 ? 8 : 16
                        );
                    }
                    );

                    g.uniform2f(this.uni.turns,p.revolutions||0,s?.count||0);
                    if(p.cycle)g.uniform3fv(this.uni['inks[0]'],[...p.cycle,...p.secondary].flatMap(hex));
                    g.uniform3fv( this.uni.color, hex( p.color ) );
                    g.uniform3fv( this.uni.color2, hex( p.color2 ) );
                    g.uniform1f( this.uni.opacity, p.opacity );
                    g.uniform1f( this.uni.width, p.width );
                    g.uniform1f( this.uni.dash, dashNames.indexOf( p.dash ) );
                    g.uniform1f( this.uni.shade, shadeNames.indexOf( p.shade ) );
                    g.uniform1f( this.uni.dot, this.dots ? p.width * canvas.width * z / 900 : 0 );
                    if(s){
                        const stride=(path.length+2*s.ranges.length)/s.count;
                        const first=s.tail?Math.max(0,end-s.tail):0;
                        g.drawArrays(g.TRIANGLE_STRIP,first*stride,(end-first)*stride);
                    }
                    else if ( this.dots ) g.drawArrays( g.POINTS, 0, count );
                    else g.drawArrays( g.TRIANGLE_STRIP, 0, count * 2 );
                }
                );
            }
            else
            {
                // Replace the transform on every draw so scale never compounds.
                ctx.setTransform( canvas.width / 900, 0, 0, canvas.height / 900, 0, 0 );
                ctx.clearRect( 0, 0, 900, 900 );
                ctx.transform( z, 0, 0, z, x, y );

                this.paths.forEach( ( path, i ) =>
                {
                    const p = this.pens[ i ];
                    if ( this.dots )
                    {
                        if ( p.enabled ) drawSeeds(ctx,path,p,Math.floor(path.length/2*progress));
                        return;
                    }
                    const n = Math.floor( ( path.length / 2 - 1 ) * progress ) + 1;

                    if ( !p.enabled || (!this.strokes && n < 2) )
                    {
                        return;
                    }

                    // Canvas alternates painted and empty lengths. An empty
                    // array restores a solid stroke after a dashed pen.
                    ctx.lineWidth = p.width;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.setLineDash(
                        p.dash === 'dashed' ? [ p.width * 3.5, p.width * 2 ]
                        : p.dash === 'dotted' ? [ p.width, p.width * 2 ]
                        : p.dash === 'dashdot' ? [ p.width * 4, p.width * 2, p.width, p.width * 2 ]
                        : []
                    );
                    if(variable(p)){
                        ctx.save();
                        ctx.lineCap='butt';
                        styledRuns(path,p,this.strokes,progress,(a,b,k,n,ink,alpha,w,d)=>{
                            ctx.strokeStyle=ink;
                            ctx.lineWidth=w;
                            ctx.globalAlpha=alpha;
                            ctx.lineDashOffset=-d;
                            ctx.beginPath();
                            coordinates(path,a,b,k,n,(x,y)=>ctx.lineTo(x,y));
                            ctx.stroke();
                        });
                        ctx.restore();
                        return;
                    }
                    if(this.strokes)return strokeCanvas(ctx,path,this.strokes,p,progress);
                    ctx.globalAlpha = p.opacity;
                    ctx.strokeStyle = p.color;

                    // Approximate the shader with discrete runs. Base their size
                    // on the full path so the color boundaries stay put as n grows.
                    const shaded = p.shade !== 'solid';
                    const chunk = shaded ? Math.max( 2, Math.ceil( ( path.length / 2 ) / 80 ) ) : n;

                    for ( let start = 0; start < n - 1; start += runLength(p,start,path.length/2-1,chunk) )
                    {
                        const end = Math.min( n - 1, start + runLength(p,start,path.length/2-1,chunk) );
                        const t = start / ( path.length / 2 - 1 );
                        const ink=inkAt(p,t);
                        ctx.strokeStyle=ink.color;


                        if ( p.shade === 'gradient' || p.shade === 'bevel' )
                        {
                            // The mapper closes over b and f. It interpolates one
                            // channel at a time. join produces the CSS RGB list.
                            const a = hex( ink.color );
                            const b = hex( ink.color2 );
                            const f = p.shade === 'bevel' ? .3 : t;
                            ctx.strokeStyle = 'rgb('
                                + a.map( ( v, k ) => Math.round( 255 * ( v + ( b[ k ] - v ) * f ) ) ).join( ',' )
                                + ')';
                        }

                        ctx.beginPath();
                        ctx.moveTo( path[ 2 * start ], path[ 2 * start + 1 ] );

                        for ( let j = start + 1; j <= end; j++ )
                        {
                            ctx.lineTo( path[ 2 * j ], path[ 2 * j + 1 ] );
                        }

                        ctx.stroke();
                    }

                    ctx.globalAlpha = 1;
                }
                );
            }
        }
    }

    // Export the class itself, the mesh builder and the two shader strings.
    // Methods retain access to private helpers such as hex through lexical scope.
    // Vector runs use the fallback's shading convention. Keep sample indices
    // relative to the whole drawing so scrubbing never shifts the gradient.
    function svg ( s, data, progress, credit, G, camera )
    {
        const round = x => +x.toFixed( 3 );
        const out = [ '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="900" height="900">' ];
        // Scale the art and guides together. The credit stays in page coordinates.
        const viewport=s.exportArea==='viewport' && camera;
        if(viewport)out.push('<g transform="matrix('+[camera.z,0,0,camera.z,camera.x,camera.y].join(' ')+')">');
        const last = Math.floor( data.steps * progress );
        data.paths.forEach( ( path, i ) =>
        {
            const p = data.inks?.[i] || s.pens[i];
            if ( data.dots && p.enabled )
            {
                out.push('<g id="pen-' + (i+1) + '">');
                seeds(path,p,Math.floor(path.length/2*progress),(x,y,r,ink,alpha) =>
                    out.push('<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+r+'" fill="'+ink+'" opacity="'+round(alpha)+'"/>'));
                out.push('</g>');
                return;
            }
            if ( !p.enabled || !last ) return;
            const pattern = { dashed: [ 3.5, 2 ], dotted: [ 1, 2 ], dashdot: [ 4, 2, 1, 2 ] }[ p.dash ];
            const dash = pattern ? ' stroke-dasharray="' + pattern.map( x => x * p.width ).join( ' ' ) + '"' : '';
            out.push( '<g id="pen-' + ( i + 1 ) + '" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="' + p.width + '"' + dash + '>' );
            if(variable(p)){
                styledRuns(path,p,data.strokes,progress,(a,b,k,n,ink,alpha,w,offset)=>{
                    let d='M';
                    coordinates(path,a,b,k,n,(x,y)=>d+=round(x)+','+round(y)+' ');
                    out.push('<path d="'+d+'" stroke="'+ink+'" stroke-linecap="butt" opacity="'+round(alpha)+'" stroke-width="'+w+'" stroke-dashoffset="'+round(-offset)+'"/>');
                });
                out.push('</g>');
                return;
            }
            if(data.strokes){
                visitStrokes(data.strokes,p,progress,({start,size},color,alpha)=>{
                    let d='M';
                    for(let j=start;j<start+size;j++) d+=round(path[2*j])+','+round(path[2*j+1])+' ';
                    out.push('<path d="'+d+'" stroke="'+color+'" opacity="'+round(alpha)+'"/>');
                });
                out.push('</g>');
                return;
            }
            const chunk = p.shade === 'solid' ? last : Math.ceil( ( data.steps + 1 ) / 80 );
            let distance = 0;
            for ( let start = 0; start < last; start += runLength(p,start,data.steps,chunk) )
            {
                const t = start / data.steps, offset = distance;
                const opacity = p.opacity;
                const ink=inkAt(p,t);
                let color = ink.color;
                if ( p.shade === 'gradient' || p.shade === 'bevel' )
                {
                    const b = hex( ink.color2 ), f = p.shade === 'bevel' ? .3 : t;
                    color = 'rgb(' + hex( color ).map( ( v, k ) => Math.round( 255 * ( v + ( b[k] - v ) * f ) ) ).join( ',' ) + ')';
                }
                let d = '';
                for ( let j = start; j <= Math.min( start + runLength(p,start,data.steps,chunk), last ); j++ )
                {
                    const k = j * 2;
                    d += ( j === start ? 'M' : 'L' ) + round( path[k] ) + ' ' + round( path[k+1] );
                    if ( pattern && j > start ) distance += Math.hypot( path[k] - path[k-2], path[k+1] - path[k-1] );
                }
                out.push( '<path stroke="' + color + '" stroke-opacity="' + round( opacity ) + '" stroke-dashoffset="' + round( -offset ) + '" d="' + d + '"/>' );
            }
            out.push( '</g>' );
        } );
        if ( s.exportTools && s.system )
        {
            const { lines,tips } = G.systemGuides(s,data,progress);
            out.push('<g id="stencils"><g fill="none" stroke="#20465c" stroke-width="1.6" opacity=".52">');
            for ( const [x,y,a,b] of lines )
                out.push(b === undefined ? '<circle cx="'+x+'" cy="'+y+'" r="'+a+'"/>'
                    : '<path d="M'+x+' '+y+'L'+a+' '+b+'"/>');
            out.push('</g>');
            for ( const [x,y,ink] of tips ) out.push('<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+ink+'"/>');
            out.push('</g>');
        }
        else if ( s.exportTools )
        {
            const poses = data.mechanism.poses( s, G.TAU * s.turns * (data.link ? Math.max(0,Math.floor(progress*data.steps)-1)/data.steps*data.link.span : progress) );
            const screen = x => round( 450 + x * data.scale );
            out.push( '<g id="stencils" font-family="system-ui" font-size="12">' );
            poses.forEach( ( pose, i ) =>
            {
                const t = s.tools[i], r = data.scale * t.radius;
                const color = [ '#50564d', '#536f69', '#946e46', '#76618d', '#9b595d' ][i];
                const points = G.outline( t ).map( pair => pair.map( v => round( v * r ) ).join( ',' ) ).join( ' ' );
                out.push( '<g transform="translate(' + screen( pose.x ) + ' ' + screen( pose.y ) + ')"><g transform="rotate(' + pose.a * 360 / G.TAU + ')" fill="none" stroke="' + color + '" stroke-width="1.5"><polygon opacity=".36" points="' + points + '"/><circle opacity=".17" r="' + r*.1 + '"/><path opacity=".17" d="M' + -r*.12 + ' 0H' + r*.12 + 'M0 ' + -r*.12 + 'V' + r*.12 + '"/></g><text x="5" y="-7" opacity=".78" fill="' + color + '">T' + ( i+1 ) + '</text></g>' );
            } );
            if ( s.showHoles ) s.pens.slice( 0, s.penCount ).forEach( ( p, i ) =>
            {
                const [ x, y ] = data.mechanism.penPosition( s, poses.at( -1 ), p );
                out.push( '<g transform="translate(' + screen(x) + ' ' + screen(y) + ')"><circle r="5" stroke-width="2" stroke="' + p.color + '" fill="#f8f5ef"/>' +
                    ( p.enabled ? '<circle r="2" fill="' + p.color + '"/>' : '' ) + '<text x="8" y="-5" font-size="11">' + ( i+1 ) + '</text></g>' );
            } );
            out.push( '</g>' );
        }
        if(viewport)out.push('</g>');
        out.push( '<text x="884" y="888" text-anchor="end" font-family="system-ui,sans-serif" font-size="11" fill="#2b3036" opacity=".85">' + credit + '</text></svg>' );
        return out.join( '\n' );
    }

    root.MandalaRenderer =
    {
        profiles, brush, latest, intensity,
        drawGuides, pointBuffer, inkAt, finishFilter, composite,
        thumbnail ( canvas, data, pens )
        {
            const c = canvas.getContext( '2d' );
            c.scale( canvas.width/900, canvas.width/900 );
            data.paths.forEach( ( path, i ) =>
            {
                if ( data.dots ) return drawSeeds(c,path,pens[i],path.length/2);
                c.strokeStyle = pens[i].color;
                c.lineWidth = pens[i].width * 1.45;
                c.globalAlpha = pens[i].opacity;
                if(data.strokes)return strokeCanvas(c,path,data.strokes,data.inks[i],1);
                c.beginPath();
                for ( let j = 0; j < path.length; j += 2 ) c.lineTo( path[j], path[j+1] );
                c.stroke();
            } );
        },
        inspector ( canvas, outline, points, pens, guides, layout )
        {
            const c = canvas.getContext( '2d' );
            c.clearRect( 0, 0, 720, 720 );
            c.lineWidth = 3;
            c.strokeStyle = '#185d63';
            c.beginPath();
            outline.forEach( ( [ x,y ] ) => c.lineTo( 360+x*300, 360+y*300 ) );
            c.closePath();
            c.stroke();
            function dot ( x,y,r )
            {
                c.beginPath();
                c.arc( x,y,r,0,2*Math.PI );
            }
            if ( guides )
            {
                c.strokeStyle = '#185d6344';
                for ( const r of [ 75,150,225 ] ) { dot( 360,360,r ); c.stroke(); }
                c.beginPath();
                if ( layout.includes( 'spiral' ) ) points.forEach( ( [x,y] ) => c.lineTo( x,y ) );
                pens.forEach( ( { xy } ) => { c.moveTo( 360,360 ); c.lineTo( ...xy ); } );
                c.stroke();
            }
            c.font = 'bold 22px system-ui';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            points.forEach( ( [x,y], i ) =>
            {
                dot( x,y, layout === 'Radial' ? 4 : 16 );
                c.fillStyle = '#dae5e1';
                c.fill();
                c.fillStyle = '#142f33';
                if ( layout !== 'Radial' || i % 4 === 0 ) c.fillText( i+1, x, y - ( layout === 'Radial' ? 24 : 0 ) );
            } );
            pens.forEach( ( { xy, color } ) =>
            {
                c.strokeStyle = color;
                c.lineWidth = 6;
                dot( ...xy, 19 );
                c.stroke();
            } );
        },
        svg,
        Renderer,
        mesh, strokeMesh,
        VS,
        FS
    };
}
)( globalThis );
