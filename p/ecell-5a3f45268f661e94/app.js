const $=s=>document.querySelector(s), money=v=>v==null?'Sob consulta':(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}), valor=p=>p[3]==null&&p[8]?'A partir de '+money(p[8]):money(p[3])
const dialog=$('dialog'), search=$('#busca'), order=$('#ordem')
const SLIDES=[['conserto-celular','Celular com defeito?','A gente conserta.','Pedir orçamento'],['boletos','Mande o boleto,','retire impresso.','Ver impressão'],['capas','Capa nova,','celular protegido.','Ver capas'],['fones','Fone novo,','som o dia todo.','Ver fones']]
let timer
function girar(){clearInterval(timer);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>{if(!dialog.open){slide=(slide+1)%SLIDES.length;hero()}},7000)}
// Assistente de compras: o texto vem do servidor (VPS) e entra sempre como texto, nunca como HTML.
function falar(quem,texto,r){
 const m=document.createElement('div');m.className='msg '+quem;m.textContent=texto;$('#msgs').append(m)
 if(r){
  for(const id of r.produtos||[]){const p=product(id);if(!p)continue
   const c=document.createElement('div');c.className='sugestao';c.innerHTML=photo(p)+'<span><b></b><small></small></span>'+(p[7]?btn('ver','Escolher','azul',p[0]):btn('chat-add','+','azul',p[0],!available(p[0])))
   c.querySelector('b').textContent=p[1];c.querySelector('small').textContent=valor(p);m.append(c)}
  const ops=document.createElement('div');ops.className='ops'
  for(const o of r.opcoes||[]){if(o==='Falar com a equipe')continue;const b=document.createElement('button');b.dataset.a='chat-op';b.dataset.k=o;b.textContent=o;ops.append(b)}
  if(r.wa&&(r.whatsapp||(r.opcoes||[]).includes('Falar com a equipe'))){const a=document.createElement('a');a.href=r.wa;a.target='_blank';a.rel='noopener noreferrer';a.className='azul';a.textContent='Falar com a equipe ↗';ops.append(a)}
  m.append(ops)
 }
 $('#msgs').scrollTop=1e9
}
async function conversar(texto,mostrar=true){
 if(mostrar)falar('eu',texto)
 try{const r=await api('/assistente',{texto});falar('bot',r.texto,r)}
 catch{falar('bot','Não consegui responder agora. Tente de novo ou chame a equipe no WhatsApp.')}
}
document.addEventListener('submit',async e=>{if(e.target.id!=='chat-form')return;e.preventDefault();const i=$('#chat-texto'),t=i.value.trim();if(!t||busy)return;i.value='';busy=true;try{await conversar(t)}finally{busy=false}})
let data,category='Todos',slide=0,cart=JSON.parse(localStorage.ecell213||'{}'),busy=false
const escolha={}
// Chave do carrinho: "sku" ou "sku|modelo" (placa: carro, balcão, parede, metal).
const sk=k=>String(k).split('|')[0]
const product=k=>data.produtos.find(p=>p[0]===sk(k))
const modelo=k=>{const m=String(k).split('|')[1];return m?product(k)?.[7]?.find(x=>x[0]===m):null}
const preco=k=>{const m=modelo(k);return m?m[2]:product(k)[3]}
const nome=k=>product(k)[1]+(modelo(k)?' · modelo '+modelo(k)[1]:'')
const producao=()=>data.modo==='producao'
const btn=(a,t,c='',k='',off=false)=>`<button data-a="${a}" data-k="${k}" class="${c}" ${off?'disabled':''}>${t}</button>`
const photo=p=>`<img src="assets/${p[4]}?v=202612241031" alt="${p[1]}">`
const available=k=>producao()?99:data.saldos[sk(k)]??8
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const erro=()=>producao()?'Não foi possível registrar. Tente de novo ou chame no WhatsApp.':'Não foi possível concluir. Confira o estoque ou o pagamento de teste.'
// Carrinho antigo: chaves que não existem mais no catálogo (ex.: placas antes da junção) são descartadas.
function limparCarrinho(){for(const k of Object.keys(cart))if(!product(k)||(product(k)[7]&&!modelo(k)))delete cart[k];localStorage.ecell213=JSON.stringify(cart)}
// Prévia estática (GitHub Pages): o que no motor #177 vinha do servidor roda aqui no navegador.
// Pedido vira orçamento e é fechado pelo WhatsApp da E-Cell; nada é cobrado no site.
const brl=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
function mensagemWhatsapp(p){
 const linhas=p.itens.map(i=>i.q+' × '+i.nome+(i.valor==null?'':' · '+brl(i.valor*i.q)))
 return ['Olá, E-Cell! Vi a loja no site e quero fazer este pedido.','Pedido #'+p.id.slice(0,8),...linhas,'Total: '+(p.total==null?'a combinar':brl(p.total)),'Podem confirmar o valor e quando fica pronto?'].join('\n')
}
async function api(url,d){
 if(url==='/api')return {produtos:CATALOGO,saldos:{},pedidos:[],modo:'producao'}
 if(url==='/pedido'){
  const itens=d.itens.map(({sku,q})=>{const x=CATALOGO.find(p=>p[0]===sku);if(!x||!Number.isInteger(q)||q<1||q>99)throw Error();return {sku,q,nome:x[1],valor:x[3]}})
  const orc=itens.some(i=>i.valor==null),p={id:d.id,itens,em:Date.now(),modo:'whatsapp',total:orc?null:itens.reduce((a,i)=>a+i.valor*i.q,0),estado:'Orçamento'}
  return {...p,whatsapp:'https://wa.me/'+ECELL.whatsapp+'?text='+encodeURIComponent(mensagemWhatsapp(p))}
 }
 if(url==='/assistente')return {...responder(d.texto),wa:'https://wa.me/'+ECELL.whatsapp+'?text='+encodeURIComponent('Olá, E-Cell! Vim pelo site e queria uma ajuda.')}
 throw Error()
}
// Assistente da E-Cell: entende a necessidade pelas palavras e sugere itens do catálogo. Sem IA paga, sem enviar dados.
const normA=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const NECESSIDADES=[
 [['tela','trincou','quebrou','quebrada','display','touch'],['troca-de-tela','peliculas','capas'],'Para tela quebrada:'],
 [['bateria','descarrega','desliga sozinho','dura pouco'],['troca-de-bateria','carregadores'],'Bateria fraca tem solução:'],
 [['nao carrega','carregar','carregador','cabo','entrada','conector','tomada'],['conector-de-carga','carregadores'],'Se o celular não carrega:'],
 [['conserto','consertar','defeito','nao liga','molhou','agua','caiu','assistencia'],['conserto-celular','troca-de-tela','troca-de-bateria'],'A assistência da E-Cell resolve:'],
 [['boleto','imprimir','impressao','copia','xerox','documento','curriculo','trabalho','pdf','foto'],['boletos','copias','impressao-documentos'],'Impressão e cópias, é só mandar o arquivo:'],
 [['capa','capinha','pelicula','proteger','vidro'],['capas','peliculas'],'Para proteger o celular:'],
 [['fone','musica','bluetooth','ouvido'],['fones'],'Fones com e sem fio:'],
 [['computador','notebook','pc','lento','formatar','teclado','mouse'],['conserto-computador','teclado-mouse'],'Para computador e notebook:'],
 [['controle','tv','televisao'],['controle-remoto'],'Controle remoto para TV:']]
function responder(t){
 const n=normA(t)
 if(!n||/^(oi|ola|bom dia|boa tarde|boa noite|e ai)\b/.test(n))return {texto:'Oi! Sou o assistente da E-Cell. Me diga o que você precisa: conserto, impressão, capa, carregador…',produtos:[],opcoes:['Meu celular quebrou','Quero imprimir um boleto','Preciso de capa e película','Falar com a equipe']}
 if(/preco|valor|quanto|custa/.test(n))return {texto:'Os preços são confirmados pela loja no WhatsApp, de acordo com o modelo e a quantidade. Coloque os itens no carrinho e envie o pedido.',produtos:[],opcoes:['Falar com a equipe'],whatsapp:true}
 if(/endereco|onde|fica|loja|horario|abre/.test(n))return {texto:'A E-Cell fica no Shopping Mercado Estação, loja 39, R. Paulo Barbosa, 310, Centro de Petrópolis. Telefone (24) 2245-7382.',produtos:[],opcoes:['Falar com a equipe'],whatsapp:true}
 for(const [ch,itens,texto] of NECESSIDADES)if(ch.some(c=>n.includes(c)))return {texto,produtos:itens,opcoes:['Falar com a equipe']}
 return {texto:'Não entendi bem. Você pode escolher abaixo ou falar direto com a loja.',produtos:[],opcoes:['Meu celular quebrou','Quero imprimir um boleto','Falar com a equipe'],whatsapp:true}
}
function hero(){
 const [id,a,b,cta]=SLIDES[slide],p=product(id)
 $('#hero').innerHTML=`<div><small>✦ &nbsp; Em destaque &nbsp; / &nbsp; ${p[2]}</small><h1>${a}<br><em>${b}</em></h1><p>${p[5].split('.')[0]}. &nbsp; <b>${valor(p)+(p[7]?' · '+p[7].length+' modelos':'')}</b></p>${btn('ver',cta+' &nbsp; ↗','amarelo',p[0])}</div>${photo(p)}<span class="acoes">${btn('ant','←')}0${slide+1} / 0${SLIDES.length}${btn('prox','→')}</span>`
}
function render(){
 $('#conta').textContent=Object.values(cart).reduce((a,b)=>a+b,0)
 $('nav').innerHTML=['Todos',...new Set(data.produtos.map(p=>p[2]))].map(x=>btn('categoria',x,x===category?'ativo':'',x)).join('')
 const list=data.produtos.filter(p=>(category==='Todos'||p[2]===category)&&normalize(p.slice(1,3).join(' ')+' '+(p[7]||[]).map(m=>m[1]).join(' ')).includes(normalize(search.value.trim())))
 if(order.selectedIndex)list.sort((a,b)=>a[3]==null?1:b[3]==null?-1:(a[3]-b[3])*(order.selectedIndex===1?1:-1))
 $('article').innerHTML=list.map(p=>`<div class="card">${btn('ver',photo(p)+'<small>'+p[2]+'</small><h3>'+p[1]+'</h3>','foto',p[0])}<div class="linha"><b>${valor(p)+(p[7]?' · '+p[7].length+' modelos':'')}</b>${btn(p[7]?'ver':'mais','<span aria-label="'+(p[7]?'Escolher modelo de ':'Adicionar ')+p[1]+'">+</span>','azul',p[0],!available(p[0]))}</div></div>`).join('')||'<p>Nenhum produto encontrado.</p>'
}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function show(title,html){
 $('#titulo').textContent=title
 $('#painel').innerHTML=html
 $('[role=alert]').textContent=''
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function ver(p){
 let corpo=photo(p)+'<small>'+p[2]+'</small><p>'+p[5]+'</p><p>'+p[6]+'</p>',k=p[0]
 if(p[7]){
  const m=escolha[p[0]]||p[7].find(x=>x[2]!=null)?.[0]||p[7][0][0];k=p[0]+'|'+m
  corpo+='<p><b>Escolha o modelo</b></p><div class="modelos">'+p[7].map(x=>btn('modelo',x[1],x[0]===m?'ativo':'',p[0]+'|'+x[0])).join('')+'</div>'
  corpo+='<p>Modelo '+modelo(k)[1]+': <b>'+money(modelo(k)[2])+'</b></p>'
 }else corpo+='<b>'+valor(p)+'</b>'
 show(p[1],corpo+btn('mais',available(k)?'Adicionar ao carrinho':'Esgotado','azul',k,!available(k)))
}
function basket(review=false){
 const rows=Object.entries(cart),quote=rows.some(([k])=>preco(k)==null),invalid=rows.some(([k,q])=>q>available(k))
 if(!rows.length)return show('Carrinho','<p>Seu carrinho está vazio.</p>'+btn('sair','Explorar a loja','azul'))
 const total=rows.reduce((s,[k,q])=>s+preco(k)*q,0)
 const aviso=producao()
  ?(quote?'<p>Itens sob consulta: a loja confirma o valor pelo WhatsApp.</p>':'<h3>Total &nbsp; '+money(total)+'</h3>')
  :(quote?'<p>O pedido inteiro será registrado como orçamento, sem reserva nem pagamento.</p>':'<h3>Total &nbsp; '+money(total)+'</h3>')
 const final=producao()?'Enviar pedido pelo WhatsApp':(quote?'Registrar orçamento':'Confirmar pedido de teste')
 show(review?'Revisar pedido':'Carrinho',rows.map(([k,q])=>`<div class="item"><b>${nome(k)}</b><div class="linha"><span>${review?'':btn('menos','−','',k)} ${q} un. ${review?'':btn('mais','+','',k,q>=available(k))}</span>${money(preco(k)!=null?preco(k)*q:null)}</div>${review?'':btn('remover','Remover','',k)}</div>`).join('')+
 aviso+(invalid?'<p>Estoque insuficiente. Reduza a quantidade.</p>':'')+
 (review?(producao()?'<p>Você envia o pedido pelo WhatsApp da E-Cell. A loja confirma valor e prazo, e você retira no balcão da loja 39. Nada é cobrado no site.</p>':'<p>Retirada simulada · Sem frete ou cobrança real.</p>')+btn('cesta','Editar carrinho'):'')+
 btn(review?'criar':'revisar',review?final:'Revisar pedido','azul','',invalid))
}
function detail(p){
 if(producao()){
  show('Pedido #'+p.id.slice(0,8),'<p>Pedido registrado. Falta só enviar pelo WhatsApp.</p>'+p.itens.map(i=>'<p>'+i.q+' × '+i.nome+'</p>').join('')+'<h3>'+money(p.total)+'</h3><p>A E-Cell responde com o valor e avisa quando estiver pronto.</p><div id="wa"></div>')
  const link=document.createElement('a');link.href=p.whatsapp;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Enviar no WhatsApp ↗';link.className='azul';$('#wa').replaceChildren(link)
  return
 }
 const local=p.modo==='local'
 show('Pedido #'+p.id.slice(0,8),'<p>'+p.estado+' · '+(local?'Teste local':'Sandbox')+'</p>'+p.itens.map(i=>'<p>'+i.q+' × '+i.nome+'</p>').join('')+'<h3>'+money(p.total)+'</h3>'+
 (p.estado==='Aguardando'?local?'<p>Reserva por 30 minutos. Nenhum valor será cobrado.</p>'+btn('simular','Simular aprovação','azul',p.id)+btn('cancelar','Cancelar pedido','',p.id):
 btn('sandbox','Preparar Mercado Pago de teste','azul',p.id)+'<div id="mp"></div><input id="pag" placeholder="ID do pagamento de teste" inputmode="numeric">'+btn('verificar','Verificar pagamento','azul',p.id):'')+btn('pedidos','Ver pedidos'))
}
async function refresh(){data=await api('/api');limparCarrinho();render()}
search.oninput=order.onchange=render
document.onclick=async e=>{
 const el=e.target.closest('[data-a]');if(!el||busy)return
 const {a,k}=el.dataset,p=k?product(k):null
 busy=true
 try{
 if(a==='sair')dialog.close()
 if(a==='creditos')show('Créditos das fotos','<ul class="creditos">'+CREDITOS.map(c=>'<li><b>'+esc(c.autor)+'</b> · '+esc(c.licenca)+' · <a target="_blank" rel="noopener" href="'+esc(c.pagina)+'">ver no Wikimedia Commons</a></li>').join('')+'</ul><p>Fotos reais de uso livre, publicadas com a licença indicada.</p>')
 if(a==='prox'||a==='ant'){slide=(slide+(a==='prox'?1:SLIDES.length-1))%SLIDES.length;hero();girar()}
 if(a==='chat'){$('#chat').hidden=false;$('#chat-abrir').hidden=true;if(!$('#msgs').children.length)await conversar('oi',false);$('#chat-texto').focus()}
 if(a==='chat-fechar'){$('#chat').hidden=true;$('#chat-abrir').hidden=false}
 if(a==='chat-op')await conversar(k)
 if(a==='chat-add'){cart[k]=Math.min(available(k),(cart[k]||0)+1);localStorage.ecell213=JSON.stringify(cart);delete localStorage.ecellPedido;render();falar('bot','Adicionei '+nome(k)+' ao carrinho. Quando quiser, toque em Carrinho para enviar o pedido.')}
 if(a==='categoria'){category=k;render()}
 if(a==='ver')ver(p)
 if(a==='modelo'){escolha[sk(k)]=k.split('|')[1];ver(p)}
 if(['mais','menos','remover'].includes(a)){
 cart[k]=a==='remover'?0:a==='mais'?Math.min(available(k),(cart[k]||0)+1):cart[k]-1
 if(!cart[k])delete cart[k]
 localStorage.ecell213=JSON.stringify(cart);delete localStorage.ecellPedido;render();basket()
 }
 if(a==='cesta'||a==='revisar')basket(a==='revisar')
 if(a==='criar'){
 const id=localStorage.ecellPedido ||= crypto.randomUUID()
 const result=await api('/pedido',{id,itens:Object.entries(cart).map(([c,q])=>modelo(c)?{sku:sk(c),modelo:modelo(c)[0],q}:{sku:sk(c),q})})
 cart={};delete localStorage.ecell213;delete localStorage.ecellPedido;detail(result);await refresh()
 }
 if(a==='pedidos'&&!producao()){
 await refresh()
 show('Pedidos de teste',data.pedidos.map(o=>'<div class="item">'+btn('pedido','#'+o.id.slice(0,8)+' · '+o.estado,'',o.id)+money(o.total)+'</div>').join('')||'<p>Nenhum pedido registrado.</p>')
 }
 if(a==='pedido')detail(data.pedidos.find(o=>o.id===k))
 if(['simular','cancelar','verificar'].includes(a)&&!producao()){detail(await api('/'+a,{id:k,pagamento:$('#pag')?.value}));await refresh()}
 if(a==='sandbox'&&!producao()){
 const {url}=await api('/sandbox',{id:k})
 const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir sandbox ↗';link.className='azul';$('#mp').replaceChildren(link)
 }
 }catch{if(!dialog.open)show('Loja','');$('[role=alert]').textContent=erro();await refresh().catch(()=>{})}finally{busy=false}
}
refresh().then(()=>{hero();girar()}).catch(()=>$('article').textContent='Loja indisponível. Recarregue a página.')
