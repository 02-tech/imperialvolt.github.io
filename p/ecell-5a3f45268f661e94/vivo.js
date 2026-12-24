// Deixa a prévia viva: esteira de "mais procurados" rolando sozinha, fotos de Petrópolis trocando e cartões surgindo ao rolar.
// Quem pede menos movimento no aparelho (prefers-reduced-motion) recebe tudo parado.
(()=>{
 const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches
 const MAIS=['conserto-celular','troca-de-tela','boletos','capas','carregadores','fones','copias','peliculas']
 const esteira=document.getElementById('esteira')
 const cartao=id=>{const p=CATALOGO.find(x=>x[0]===id);return p?`<button class="mini" data-a="ver" data-k="${p[0]}"><img src="assets/${p[4]}?v=202612241031" alt=""><span>${p[1]}</span></button>`:''}
 const um=MAIS.map(cartao).join('');esteira.innerHTML=um+(calmo?'':um)
 if(calmo)esteira.classList.add('parada')
 // Fotos de Petrópolis: trocam a cada 5 s com fade.
 const cid=document.querySelector('.cidade'),fotos=(typeof PETROPOLIS!=="undefined"?PETROPOLIS:[])
 for(const f of fotos){const im=document.createElement('img');im.src='assets/'+f[0]+'?v=202612241031';im.alt=f[1];im.loading='lazy';cid.insertBefore(im,cid.querySelector('div'))}
 const ims=[...cid.querySelectorAll('img')];let n=0
 if(!calmo&&ims.length>1)setInterval(()=>{ims[n].classList.remove('on');n=(n+1)%ims.length;ims[n].classList.add('on')},5000)
 // Cartões aparecem suavemente ao entrar na tela.
 if(!calmo&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visto');io.unobserve(e.target)}}),{rootMargin:'0px 0px -40px'})
  const olhar=()=>document.querySelectorAll('article .card:not(.obs)').forEach(c=>{c.classList.add('obs');io.observe(c)})
  new MutationObserver(olhar).observe(document.querySelector('article'),{childList:true});olhar()
 }
})()
