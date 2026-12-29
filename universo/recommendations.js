
(function(){
const byId=id=>document.getElementById(id);
const data={
pagamento:{text:"Comece com um ponto de contato claro no caixa ou no balcão e ofereça opções para compartilhar seus links.",items:["placa","suporte-cardapio-mesa-comercio-nfc","cartao-de-visita-personalizado"],book:"nfc-qr-code-pequenos-negocios"},
presenca:{text:"Escolha entre reunir seus links em uma página, apresentar seus trabalhos ou criar um site completo.",items:["biosite","site-portfolio","site-profissional","loja-virtual"],book:"presenca-digital-plano-30-dias"},
organizar:{text:"Veja peças para organizar cabos, bancadas e objetos do dia a dia.",items:["organizador-cabos-escritorio","suporte-carregador-sem-fio-personalizado","etiqueta-vaso-planta-nfc","prendedor-saco"],book:"casa-trabalho-presentes-conectados"},
presente:{text:"Conheça presentes que podem guardar uma mensagem ou abrir uma lembrança digital.",items:["porta-retrato-mensagem-nfc","bolo-aniversario-presente","medalhao-2027-presente","peca-decorativa-nomes"],book:"casa-trabalho-presentes-conectados"},
pet:{text:"Encontre itens para alimentação, passeio e identificação do seu pet.",items:["comedouro-pet-elevado","suporte-guia-coleira-parede","dispenser-saquinho-pet-personalizado"],book:"casa-trabalho-presentes-conectados"},
tecnico:{text:"Consulte os serviços técnicos da Imperial Volt e explique sua necessidade pelo atendimento.",items:["manutencao-computador","instalacao-perifericos-rede","aula-informatica","instalacao-eletrica"],book:"casa-trabalho-presentes-conectados"}
};
const products=[...document.querySelectorAll('#products .product')];
const need=byId('need');
need.addEventListener('change',()=>{
 const box=byId('recommendation');box.replaceChildren();
 const d=data[need.value];if(!d)return;
 const p=document.createElement('p');p.textContent=d.text;box.appendChild(p);
 const list=document.createElement('div');list.className='related';
 d.items.forEach(slug=>{
  const src=products.find(a=>a.getAttribute('href')==='https://imperialvolt.com/produto/'+slug);
  if(!src)return;
  const a=document.createElement('a');a.href=src.href;a.textContent=src.querySelector('strong').textContent+' →';list.appendChild(a);
 });
 box.appendChild(list);
 const b=JSON.parse(byId('book-'+d.book).textContent);
 const p2=document.createElement('p');p2.style.marginTop='18px';p2.style.marginBottom='0';
 const a=document.createElement('a');a.href='/universo/biblioteca/'+d.book+'/';a.textContent='Leitura gratuita: '+b.title;p2.appendChild(a);box.appendChild(p2);
});
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let filter='';
function apply(){
 const terms=norm(byId('search').value).trim().split(/\s+/).filter(Boolean);
 let n=0;
 products.forEach(p=>{
  const ok=(!filter||p.dataset.cat===filter)&&terms.every(t=>norm(p.dataset.search).includes(t));
  p.hidden=!ok;if(ok)n++;
 });
 byId('count').textContent=n+(n===1?' item encontrado':' itens encontrados');
 byId('empty').hidden=n!==0;
}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
 filter=b.dataset.filter;
 document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 apply();
}));
byId('search').addEventListener('input',apply);
const params=new URLSearchParams(location.search);
if(params.get('busca')){byId('search').value=params.get('busca').slice(0,100);apply();}
})();
