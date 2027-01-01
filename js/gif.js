// GIF89a writer. Retain only the previous indexed frame and compressed blocks.
(function(root){
    'use strict';
    const sizes=[480,720,1080];
    function timing(duration,pause=0){
        if(!Number.isInteger(duration)||duration<1)throw Error('Invalid duration');
        if(!Number.isInteger(pause)||pause<0||pause>120)throw Error('Invalid pause');
        const drawingFrames=Math.min(720-pause,duration*24);
        const frames=drawingFrames+pause;
        return {seconds:frames/24,frames,drawingFrames,pause};
    }
    // Round the cumulative clock. Rounding each frame would lose 60 ms per 36 frames.
    const clock=i=>Math.round(100*i/24);
    function delay(i){return clock(i+1)-clock(i)}

    // Split the colour distribution of the finished artwork along its widest
    // channel. A stable palette avoids flicker as strokes accumulate.
    // GIF has one transparent index. Keep faint guide lines and antialiased strokes.
    const visibleAlpha=20;
    function palette(rgba,transparent){
        const histogram=new Map();
        for(let i=0;i<rgba.length;i+=4){
            if(transparent && rgba[i+3]<visibleAlpha)continue;
            const rgb=rgba[i]<<16|rgba[i+1]<<8|rgba[i+2];
            histogram.set(rgb,(histogram.get(rgb)||0)+1);
        }
        if(!histogram.size)histogram.set(0,1);
        const points=Array.from(histogram,([rgb,n])=>[rgb>>16,rgb>>8&255,rgb&255,n]);
        function box(list){
            const min=[255,255,255],max=[0,0,0],sum=[0,0,0];
            let count=0;
            for(const v of list){
                count+=v[3];
                for(let j=0;j<3;j++){
                    min[j]=Math.min(v[j],min[j]);
                    max[j]=Math.max(v[j],max[j]);
                    sum[j]+=v[j]*v[3];
                }
            }
            const spans=max.map((v,j)=>v-min[j]), span=Math.max(...spans);
            return {list,axis:spans.indexOf(span),score:span*Math.sqrt(count),
                color:sum.map(v=>Math.round(v/count))};
        }
        const boxes=[box(points)];
        while(boxes.length<255){
            boxes.sort((a,b)=>b.score-a.score);
            const {list,axis,score}=boxes[0];
            if(!score)break;
            list.sort((a,b)=>a[axis]-b[axis]);
            const split=Math.floor(list.length/2);
            boxes.splice(0,1,box(list.slice(0,split)),box(list.slice(split)));
        }
        const colors=new Uint8Array(768);
        boxes.forEach(({color},i)=>colors.set(color,3*(i+1)));
        // Exact lookup for the common background, cached nearest colour for ink.
        const cache=new Map();
        function index(r,g,b){
            const key=r<<16|g<<8|b;
            let best=cache.get(key);
            if(best)return best;
            let distance=Infinity;
            for(let j=3;j<=3*boxes.length;j+=3){
                const dr=r-colors[j],dg=g-colors[j+1],db=b-colors[j+2];
                const d=dr*dr+dg*dg+db*db;
                if(d<distance){best=j/3;distance=d}
            }
            if(cache.size<262144)cache.set(key,best);
            return best;
        }
        return {colors,index};
    }

    // GIF packs codes least significant bit first, in sub-blocks of up to 255 bytes.
    function compress(pixels,size,x,y,w,h){
        const bytes=new Uint8Array(2*w*h+1024);
        let cursor=1,block=0,bits=0,packed=0,width=9,next=258;
        const codes=new Map();
        function byte(v){
            bytes[cursor++]=v;
            if(cursor-block===256){bytes[block]=255;block=cursor++}
        }
        function write(code){
            packed|=code<<bits;
            bits+=width;
            while(bits>=8){byte(packed);packed>>>=8;bits-=8}
            if(next===(1<<width)&&width<12)width++;
        }
        write(256);
        let prefix=-1;
        for(let row=y;row<y+h;row++){
            const start=row*size+x;
            for(let i=start;i<start+w;i++){
                const value=pixels[i];
                if(prefix<0){prefix=value;continue}
                const key=prefix*256+value;
                const found=codes.get(key);
                if(found!==undefined){prefix=found;continue}
                write(prefix);
                if(next<4096)codes.set(key,next++);
                else{write(256);codes.clear();width=9;next=258}
                prefix=value;
            }
        }
        write(prefix);
        write(257);
        if(bits)byte(packed);
        bytes[block]=cursor-block-1;
        if(bytes[block])bytes[cursor++]=0;
        return bytes.slice(0,cursor);
    }

    function encoder(size,duration,reference,transparent=false,pause=0){
        if(!sizes.includes(size)||reference.length!==size*size*4)throw Error('Invalid GIF size');
        const {frames,drawingFrames}=timing(duration,pause);
        const {colors,index}=palette(reference,transparent);
        const word=n=>[n&255,n>>8];
        const text=s=>Array.from(s,c=>c.charCodeAt(0));
        const parts=[new Uint8Array([...text('GIF89a'),...word(size),...word(size),247,transparent?0:1,0]),
            colors,new Uint8Array([33,255,11,...text('NETSCAPE2.0'),3,1,0,0,0])];
        const previous=new Uint8Array(size*size),delta=new Uint8Array(size*size);
        let frame=0;
        function append(rgba){
            if(frame>=frames||rgba.length!==4*previous.length)throw Error('Invalid GIF frame');
            let left=size,top=size,right=-1,bottom=-1;
            for(let i=0,j=0;i<previous.length;i++,j+=4){
                const color=transparent && rgba[j+3]<visibleAlpha?0:index(rgba[j],rgba[j+1],rgba[j+2]);
                if(transparent){
                    delta[i]=color;
                    if(!color)continue;
                }else if(color===previous[i]){delta[i]=0;continue}
                previous[i]=delta[i]=color;
                const x=i%size,y=Math.floor(i/size);
                left=Math.min(left,x);right=Math.max(right,x);
                top=Math.min(top,y);bottom=Math.max(bottom,y);
            }
            // Transparent frames contain all current ink. Disposal 2 clears their
            // rectangle before the next frame, including moving guides and fading trails.
            // Opaque frames retain the previous image and only paint changes.
            if(right<0)left=top=right=bottom=0;
            const w=right-left+1,h=bottom-top+1;
            // Repeat the already encoded final image. Transparent frames clear
            // before repainting, so an empty delay frame would erase the art.
            const image=compress(delta,size,left,top,w,h);
            const end=frame+1===drawingFrames?frames:frame+1;
            while(frame<end){
                parts.push(new Uint8Array([33,249,4,transparent?9:5,...word(delay(frame++)),0,0,
                    44,...word(left),...word(top),...word(w),...word(h),0,8]),image);
            }
        }
        function finish(){
            if(frame!==frames)throw Error('Incomplete GIF');
            return new Blob([...parts,new Uint8Array([59])],{type:'image/gif'});
        }
        return {append,finish,frames,drawingFrames};
    }
    const api={encoder,timing,delay};
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else root.MandalaGIF=api;
})(globalThis);
