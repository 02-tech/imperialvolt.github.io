/*
 Imperial Volt Motion Engine
 Photo Reassembly v0.1
 WebGL nativo | sem dependencias externas
*/
window.IVMotion = {
  async reassemble(img, options = {}) {
    if (!img || document.hidden ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try { await img.decode(); } catch { return; }

    const host = img.parentElement;
    const box = img.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight) return;

    const mobile = matchMedia('(pointer:coarse)').matches;
    const budget = IVPerformance.budget(9500,5500,3200);
    const duration = options.duration || 2000;
    const w = img.clientWidth;
    const h = img.clientHeight;
    if (!w || !h) return;

    const nx = Math.max(16, Math.round(Math.sqrt(budget*w/h)));
    const ny = Math.max(16, Math.round(budget/nx));

    const sample = document.createElement('canvas');
    sample.width = nx;
    sample.height = ny;

    const ctx = sample.getContext('2d');
    if (!ctx) return;

    const scale = Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const iw = img.naturalWidth*scale;
    const ih = img.naturalHeight*scale;
    const pos = getComputedStyle(img).objectPosition.split(' ');
    const px = parseFloat(pos[0])/100 || .5;
    const py = parseFloat(pos[1])/100 || .5;

    ctx.drawImage(img,(w-iw)*px*nx/w,(h-ih)*py*ny/h,
      iw*nx/w,ih*ny/h);

    const pixels = ctx.getImageData(0,0,nx,ny).data;
    const data = new Float32Array(nx*ny*5);

    for(let y=0;y<ny;y++){
      for(let x=0;x<nx;x++){
        const i=y*nx+x;
        data.set([
          (x+.5)/nx*2-1,
          1-(y+.5)/ny*2,
          pixels[i*4]/255,
          pixels[i*4+1]/255,
          pixels[i*4+2]/255
        ],i*5);
      }
    }

    const cv=document.createElement('canvas');
    const dpr=IVPerformance.resolution(w,h);

    cv.width=Math.round(w*dpr);
    cv.height=Math.round(h*dpr);

    Object.assign(cv.style,{
      position:'absolute',
      left:img.offsetLeft+'px',
      top:img.offsetTop+'px',
      width:w+'px',
      height:h+'px',
      zIndex:options.logo?'1':'-2',
      pointerEvents:'none',
      opacity:'0'
    });

    cv.setAttribute('aria-hidden','true');

    const gl=cv.getContext('webgl',{
      alpha:true,
      antialias:false,
      powerPreference:'low-power'
    });

    if(!gl)return;

    const vertex=`
      attribute vec2 aPos;
      attribute vec3 aColor;
      uniform float uSpread;
      uniform float uSize;
      varying vec3 vColor;

      float hash(vec2 p){
        return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
      }

      void main(){
        float r=hash(aPos);
        float angle=r*6.283185;
        vec2 drift=vec2(cos(angle),sin(angle));
        vec2 p=aPos+drift*uSpread*(.08+r*.45);

        gl_Position=vec4(p,0.,1.);
        gl_PointSize=uSize*(1.-uSpread*.45);
        vColor=mix(aColor,vec3(.50,.87,1.),uSpread*.22);
      }
    `;

    const fragment=`
      precision mediump float;
      varying vec3 vColor;

      void main(){
        float d=length(gl_PointCoord-.5);
        float a=1.-smoothstep(.34,.5,d);
        gl_FragColor=vec4(vColor,a);
      }
    `;

    function compile(type,source){
      const s=gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      
      return s;
    }

    let vs,fs,program,buffer;

    try{
      vs=compile(gl.VERTEX_SHADER,vertex);
      fs=compile(gl.FRAGMENT_SHADER,fragment);

      program=gl.createProgram();
      gl.attachShader(program,vs);
      gl.attachShader(program,fs);
      gl.linkProgram(program);

      if(!await IVPerformance.waitProgram(gl,program))
        throw new Error('WebGL indisponivel');

      gl.useProgram(program);
      buffer=gl.createBuffer();

      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);

      const a=gl.getAttribLocation(program,'aPos');
      const b=gl.getAttribLocation(program,'aColor');

      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a,2,gl.FLOAT,false,20,0);

      gl.enableVertexAttribArray(b);
      gl.vertexAttribPointer(b,3,gl.FLOAT,false,20,8);

      const spread=gl.getUniformLocation(program,'uSpread');
      const size=gl.getUniformLocation(program,'uSize');

      gl.viewport(0,0,cv.width,cv.height);
      gl.clearColor(0,0,0,0);

      const current=img.getBoundingClientRect();
      if(current.bottom<=0 || current.top>=innerHeight){
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return false;
      }

      img.after(cv);

      let raf=0,last=0,finished=false;
      const start=performance.now();
      let previousProgress=-1;
      const original=img.style.opacity;
      if(options.assemble){
        img.style.opacity='0';
        host.classList.add('iv-ready');
      }

      function finish(){
        if(finished)return;
        finished=true;
        cancelAnimationFrame(raf);
        if(options.scroll)host.classList.remove('iv-ready');
        img.style.opacity=original;
        cv.remove();
        observer.disconnect();
        window.removeEventListener('resize',finish);
    window.removeEventListener('scroll',schedule);
    options.onFinish?.();
        document.removeEventListener('visibilitychange',finish);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }

      const observer=new IntersectionObserver(entries=>{
        if(!entries[0].isIntersecting){
      finish();
      if(options.scroll)host.classList.remove('iv-ready');
    }
      });

      observer.observe(img);

      window.addEventListener('resize',finish);
      document.addEventListener('visibilitychange',finish);
      cv.addEventListener('webglcontextlost',()=>{
        finish();
        host.classList.add('iv-photo-fallback');
      });

      function frame(now){
        const r=img.getBoundingClientRect();
    const t=options.scroll
      ? Math.max(0,Math.min(1,(innerHeight-r.top)/
          Math.min(innerHeight*.75,r.height*.8)))
      : Math.min(1,(now-start)/duration);

        if(!options.scroll && t>=1){finish();return;}
        if(options.scroll && Math.abs(t-previousProgress)<.002)return;
        previousProgress=t;

        if(options.scroll || now-last>=(mobile?30:12)){
          last=now;

          const wave=options.assemble
            ? Math.pow(1-t,1.6)
            : Math.pow(Math.sin(Math.PI*t),1.25);

          const fade=Math.max(0,(t-.76)/.24);
          img.style.opacity=options.assemble
            ? String(fade)
            : String(1-wave*.94);
          cv.style.opacity=options.assemble
            ? String(1-fade)
            : String(Math.min(1,wave*4));

          gl.clear(gl.COLOR_BUFFER_BIT);

          gl.uniform1f(spread,wave);
          gl.uniform1f(size,cv.width/nx*1.32);

          if(fade<1 || !options.assemble)
            gl.drawArrays(gl.POINTS,0,nx*ny);
        }

        if(!options.scroll)raf=requestAnimationFrame(frame);
      }


      function schedule(){
        cancelAnimationFrame(raf);
        raf=requestAnimationFrame(frame);
      }

      if(options.scroll){
        window.addEventListener('scroll',schedule,{passive:true});
        schedule();
      }else{
        raf=requestAnimationFrame(frame);
      }

      return true;
    }catch(e){
      host.classList.remove('iv-ready');
      img.style.removeProperty('opacity');
      cv.remove();
      if(buffer)gl.deleteBuffer(buffer);
      if(program)gl.deleteProgram(program);
      if(vs)gl.deleteShader(vs);
      if(fs)gl.deleteShader(fs);
      console.warn('IVMotion: fotografia original preservada',e);
    }
  }
};
