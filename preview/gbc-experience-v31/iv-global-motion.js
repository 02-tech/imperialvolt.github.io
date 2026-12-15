/* Imperial Volt Motion Engine
   Global Connection v0.1 */
window.IVGlobal = async function(img){
  if(!img || document.hidden ||
     matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  await img.decode();
    if(scrollY>45 || document.hidden ||
       !document.documentElement.classList.contains('iv-boot'))return;

  const host=img.parentElement;
    host.classList.remove('iv-brand-reveal');
  const w=img.clientWidth,h=img.clientHeight;
  if(!w||!h||!window.IVGlobePoints)return;

  const points=window.IVGlobePoints;
  const total=points.length/4;
    const N=Math.min(total,
      IVPerformance.budget(8192,6500,4000));
  const nx=Math.round(Math.sqrt(N*w/h));
  const ny=Math.ceil(N/nx);

  const sample=document.createElement('canvas');
  sample.width=nx;
  sample.height=ny;

  const ctx=sample.getContext('2d');
  const s=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth*s,ih=img.naturalHeight*s;
  const pos=getComputedStyle(img).objectPosition.split(' ');
  const px=parseFloat(pos[0])/100;
  const py=parseFloat(pos[1])/100;

  ctx.drawImage(img,(w-iw)*px*nx/w,(h-ih)*py*ny/h,
    iw*nx/w,ih*ny/h);

  const rgba=ctx.getImageData(0,0,nx,ny).data;
  const data=new Float32Array(N*9);

  for(let i=0;i<N;i++){
    data.set([
      points[Math.floor(i*total/N)*4],
      points[Math.floor(i*total/N)*4+1],
      points[Math.floor(i*total/N)*4+2],
      points[Math.floor(i*total/N)*4+3],
      ((i%nx)+.5)/nx*2-1,
      1-(Math.floor(i/nx)+.5)/ny*2,
      rgba[i*4]/255,
      rgba[i*4+1]/255,
      rgba[i*4+2]/255
    ],i*9);
  }

  const cv=document.createElement('canvas');
  const mobile=matchMedia('(pointer:coarse)').matches;
  const dpr=IVPerformance.resolution(w,h);

  cv.width=Math.round(w*dpr);
  cv.height=Math.round(h*dpr);
  cv.setAttribute('aria-hidden','true');

  Object.assign(cv.style,{
    position:'absolute',
    left:img.offsetLeft+'px',
    top:img.offsetTop+'px',
    width:w+'px',
    height:h+'px',
    pointerEvents:'none',
    zIndex:'-2'
  });

  const gl=cv.getContext('webgl',{
    alpha:true,antialias:false,
    powerPreference:'low-power'
  });

  if(!gl)return;

  const vertex=`
  attribute vec4 aGeo;
  attribute vec2 aPhoto;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uAspect;
  uniform float uDpr;
  uniform float uSize;

  varying vec3 vColor;
  varying float vAlpha;

  void main(){
    float spin=smoothstep(0.,2.1,uTime);
    float lon=aGeo.x-mix(1.3,-.90757,spin);
    float lat=aGeo.y;

    vec3 p=vec3(cos(lat)*sin(lon),
                sin(lat),
                cos(lat)*cos(lon));

    float tilt=.20944;
    p.yz=mat2(cos(tilt),sin(tilt),
             -sin(tilt),cos(tilt))*p.yz;

    float zoom=1.+smoothstep(2.1,3.1,uTime)*2.8;
    vec2 globe=p.xy*vec2(1.,uAspect)*.81*zoom;
    globe.y+=.23;

    float morph=smoothstep(2.9,4.1,uTime);
    float energy=sin(morph*3.14159);

    vec2 drift=vec2(
      sin(aGeo.x*49.+aGeo.y*19.),
      cos(aGeo.y*53.+aGeo.x*31.)
    )*energy*.32;

    vec2 point=mix(globe,aPhoto,morph)+drift;

    gl_Position=vec4(point,0.,1.);
    gl_PointSize=mix(
      (1.8+aGeo.z*.8+aGeo.w)*uDpr,
      uSize,morph
    );

    vec3 sea=vec3(.05,.25,.39);
    vec3 land=vec3(.43,.82,.90);
    vec3 brazil=vec3(.95,.84,.48);

    vec3 color=mix(mix(sea,land,aGeo.z),brazil,aGeo.w);

    vColor=mix(color,aColor,morph);
    vAlpha=mix(smoothstep(-.04,.16,p.z),1.,morph);
  }`;

  const fragment=`
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;

  void main(){
    float d=length(gl_PointCoord-.5);
    float a=1.-smoothstep(.35,.5,d);
    if(a*vAlpha<.015)discard;
    gl_FragColor=vec4(vColor,a*vAlpha);
  }`;

  function shader(type,src){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);
    gl.compileShader(sh);
    
    return sh;
  }

  const vs=shader(gl.VERTEX_SHADER,vertex);
  const fs=shader(gl.FRAGMENT_SHADER,fragment);
  const prog=gl.createProgram();

  gl.attachShader(prog,vs);
  gl.attachShader(prog,fs);
  gl.linkProgram(prog);

  if(!await IVPerformance.waitProgram(gl,prog)){
      console.warn(gl.getProgramInfoLog(prog));
      return;
    }

    if(document.hidden || scrollY>45 ||
       !document.documentElement.classList.contains('iv-boot'))return;

  gl.useProgram(prog);

  const buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);

  for(const [name,size,offset] of [
    ['aGeo',4,0],['aPhoto',2,16],['aColor',3,24]
  ]){
    const a=gl.getAttribLocation(prog,name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,size,gl.FLOAT,false,36,offset);
  }

  const uniform=n=>gl.getUniformLocation(prog,n);
  const time=uniform('uTime');

  gl.uniform1f(uniform('uAspect'),w/h);
  gl.uniform1f(uniform('uDpr'),dpr);
  gl.uniform1f(uniform('uSize'),cv.width/nx*1.45);

  gl.viewport(0,0,cv.width,cv.height);
  gl.clearColor(0,0,0,0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);

  const universe=document.createElement('div');
    universe.className='iv-universe';
    universe.setAttribute('aria-hidden','true');
    host.classList.add('iv-opening');
    host.prepend(universe);
    img.after(cv);

  const original=img.style.opacity;
    img.style.opacity='0';
  let raf=0,last=0,done=false;
  let elapsed=0;
    let approached=false,materialized=false;
    const cue=detail=>document.dispatchEvent(
        new CustomEvent('iv:cinema',{detail})
    );
    cue('start');

  function finish(){
    if(done)return;
    done=true;
    cue('finish');
    cancelAnimationFrame(raf);
    img.style.opacity=original;
    host.classList.remove('iv-opening');
    universe.remove();
    cv.remove();
    observer.disconnect();
    window.removeEventListener('scroll',skip);
    window.removeEventListener('resize',resizeCheck);
    document.removeEventListener('visibilitychange',finish);
    gl.deleteBuffer(buf);
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  }

  const observer=new IntersectionObserver(e=>{
    if(!e[0].isIntersecting)finish();
  });

  function skip(){
      if(scrollY>45)finish();
    }
    observer.observe(host);
    window.addEventListener('scroll',skip,{passive:true});
  function resizeCheck(){
      if(Math.abs(img.clientWidth-w)>8 ||
         Math.abs(img.clientHeight-h)>40)finish();
    }

    window.addEventListener('resize',resizeCheck);
  document.addEventListener('visibilitychange',finish);
  cv.addEventListener('webglcontextlost',finish);

  function frame(now){
    if(last && now-last<(mobile?29:12)){
      raf=requestAnimationFrame(frame);return;
    }
    elapsed+=last?Math.min(now-last,85):0;
    const t=elapsed/1000;

    document.dispatchEvent(new CustomEvent(
        'iv:cinema-progress',{detail:t}
    ));


    if(t>=2.1 && !approached){
        approached=true;
        cue('approach');
    }

    if(t>=2.9 && !materialized){
        materialized=true;
        cue('materialize');
    }

    if(t>=4.65){finish();return;}

    {
      last=now;

      const fade=Math.max(0,Math.min(1,(t-4.1)/.55));

      if(t>=3.8 && host.classList.contains('iv-opening')){
        host.classList.remove('iv-opening');
        host.classList.add('iv-brand-reveal');
      }
    universe.style.opacity=String(1-fade);
    img.style.opacity=String(fade);
      cv.style.opacity=String(1-fade);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time,t);
      gl.drawArrays(gl.POINTS,0,N);
    }

    raf=requestAnimationFrame(frame);
  }

  raf=requestAnimationFrame(frame);
};



document.addEventListener('DOMContentLoaded',()=>{
  const root=document.documentElement;
  if(!window.IVAudioGate) IVGlobal(document.querySelector('.hero .photo'))
    .catch(console.warn)
    .finally(()=>{
      clearTimeout(window.ivFallback);
      root.classList.remove('iv-boot');
    });

  if(!root.classList.contains('iv-motion'))return;


  const active=new WeakSet();
  const failed=new WeakSet();

  const images=[...document.querySelectorAll(
    '.portrait .photo,.end img'
  )];

  function updatePhotos(){
    for(const img of images){
      const r=img.getBoundingClientRect();
      const host=img.parentElement;

      const progress=Math.max(0,Math.min(1,
        (innerHeight-r.top)/
        Math.min(innerHeight*.75,r.height*.8||1)
      ));

      host.style.setProperty('--iv-photo-alpha',
        Math.max(0,(progress-.65)/.35));

      if(r.bottom<=0 || r.top>=innerHeight)continue;
      if(active.has(img)||failed.has(img))continue;
      if(host.classList.contains('iv-photo-fallback'))continue;

      active.add(img);

      Promise.resolve(window.IVMotion.reassemble(img,{
        assemble:true,
        scroll:true,
        logo:host.classList.contains('end'),
        onFinish:()=>active.delete(img)
      })).then(ok=>{
        if(ok===true)return;

        active.delete(img);

        const r=img.getBoundingClientRect();
        if(r.bottom>0 && r.top<innerHeight && !document.hidden){
          failed.add(img);
          host.classList.add('iv-photo-fallback');
        }
      }).catch(()=>{
        active.delete(img);
        failed.add(img);
        host.classList.add('iv-photo-fallback');
      });
    }
  }

  const photos=new IntersectionObserver(updatePhotos);
  images.forEach(img=>photos.observe(img));

  document.addEventListener('visibilitychange',updatePhotos);

  const elements=[...document.querySelectorAll(
    '.story h2,.story p,.story a,.portrait h2,.portrait p,'+
    '.portrait a,.service h2,.service p,.iv-actions,'+
    '.connect h2,.connect nav a,.credit,.iv-network,.iv-founder-detail'
  )];

  elements.forEach(el=>el.classList.add('iv-reveal','iv-in'));

  let scheduled=false;
  function render(){
    scheduled=false;
    updatePhotos();
    const values=elements.map(el=>{
      const r=el.getBoundingClientRect();
      return Math.max(0,Math.min(1,
        (innerHeight-r.top)/Math.min(240,innerHeight*.3)));
    });

    elements.forEach((el,i)=>{
      el.style.setProperty('--iv-progress',values[i]);
      el.style.setProperty('--iv-offset',((1-values[i])*32)+'px');
    });
  }

  function schedule(){
    if(!scheduled){
      scheduled=true;
      requestAnimationFrame(render);
    }
  }

  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  render();
});


window.IVReplay=async function(){
    if(window.ivReplaying)return;
    window.ivReplaying=true;
    document.dispatchEvent(new CustomEvent(
        'iv:cinema',{detail:'prepare'}
    ));

    const root=document.documentElement;
    const hero=document.querySelector('.hero');
    const img=hero.querySelector('.photo');
    const reduced=matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    const previous=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';

    try{
        hero.classList.remove('iv-brand-reveal');

        if(!reduced){
            root.classList.add('iv-boot','iv-motion');
        }

        history.replaceState(
            history.state,'',
            location.pathname+location.search
        );

        window.scrollTo(0,0);

        await new Promise(resolve=>{
            requestAnimationFrame(()=>{
                requestAnimationFrame(resolve);
            });
        });

        if(reduced)return;

        clearTimeout(window.ivFallback);

        window.ivFallback=setTimeout(()=>{
            root.classList.remove('iv-boot');
        },12000);

        await IVGlobal(img);

    }catch(error){
        console.warn('IVReplay:',error);
    }finally{
        clearTimeout(window.ivFallback);
        root.classList.remove('iv-boot');
        root.style.scrollBehavior=previous;
        window.ivReplaying=false;
        document.dispatchEvent(new CustomEvent(
            'iv:cinema',{detail:'ready'}
        ));
    }
};
