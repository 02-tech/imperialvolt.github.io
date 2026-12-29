
(function(){
'use strict';
const E=window.VoltzEngine,$=id=>document.getElementById(id);
const levels=JSON.parse($('levels-data').textContent);
let saved={unlocked:1,best:{},sound:false};
try{const v=JSON.parse(localStorage.getItem('iv-voltz-circuito')||'null');if(v&&typeof v==='object')saved=Object.assign(saved,v);}catch(e){}
if(!saved.best||typeof saved.best!=='object')saved.best={};
saved.unlocked=Math.max(1,Math.min(levels.length,Number(saved.unlocked)||1));
let index=0,state,history=[],tiles=[],audio=null,recorded=false;
const board=$('board');
function persist(){try{localStorage.setItem('iv-voltz-circuito',JSON.stringify(saved));}catch(e){}}
function tone(ev){
 if(!saved.sound)return;
 try{
  audio=audio||new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const notes={collect:[660],star:[784,988],light:[523,659,784],portal:[440,880],hit:[180],win:[523,659,784,1047]};
  (notes[ev]||[]).forEach((f,i)=>{
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.09;
   o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);
   o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.17);
  });
 }catch(e){}
}
function load(i){
 index=i;state=E.init(levels[i]);history=[];recorded=false;
 board.replaceChildren();tiles=[];
 board.style.gridTemplateColumns='repeat('+state.w+',minmax(0,1fr))';
 for(let p=0;p<state.cells.length;p++){
  const t=document.createElement('div');t.className='tile';t.dataset.p=p;board.appendChild(t);tiles.push(t);
 }
 $('level-title').textContent='Fase '+(i+1)+' · '+levels[i].name;
 render();
}
function render(){
 const l=levels[index],original=l.map.join('');
 state.cells.forEach((c,p)=>{
  const t=tiles[p];let cls='tile',content='';
  if(c==='#')cls+=' wall';
  else if(c==='e'){cls+=' energy';content='⚡';}
  else if(c==='*'){cls+=' star';content='★';}
  else if(c==='x'){cls+=' hazard';content='✹';}
  else if(c==='T'){cls+=' portal';content='◎';}
  else if(c==='H'||c==='D'){
    const left=state.buildings[p];cls+=left?' house':' lit';
    content='⌂'+(left?'<span class="need">'+left+'</span>':'');
  }
  if(p===state.pos)content+='<img src="/universo/assets/voltz.webp" alt="" draggable="false">';
  if(t.className!==cls)t.className=cls;
  if(t.innerHTML!==content)t.innerHTML=content;
 });
 const remaining=Object.values(state.buildings).filter(v=>v>0).length;
 $('charge').textContent=state.charge+'/2';
 $('moves').textContent=state.moves;
 $('remaining').textContent=remaining;
 $('score').textContent=E.score(state,l,l.par);
 $('message').textContent=state.msg||'Continue iluminando a cidade.';
 $('undo').disabled=!history.length;
 $('sound').textContent='Som: '+(saved.sound?'ligado':'desligado');
 $('sound').setAttribute('aria-pressed',String(!!saved.sound));
 const list=$('levels');list.replaceChildren();
 levels.forEach((lv,i)=>{
  const li=document.createElement('li'),b=document.createElement('button');
  b.type='button';b.disabled=i>=saved.unlocked;
  const best=saved.best[i];
  b.textContent=(i+1)+'. '+lv.name+(best?' — '+'★'.repeat(best.rating)+' · '+best.score+' pts':(i>=saved.unlocked?' — bloqueada':''));
  b.setAttribute('aria-current',String(i===index));
  b.addEventListener('click',()=>load(i));
  li.appendChild(b);list.appendChild(li);
 });
 $('total').textContent=Object.values(saved.best).reduce((a,b)=>a+b.score,0);
 $('victory').hidden=!state.won;
 if(state.won){
  $('win-title').textContent=index===levels.length-1?'Você iluminou toda a cidade!':'Fase concluída!';
  $('win-text').textContent='Você terminou em '+state.moves+' movimentos e ganhou '+ratingText()+'. Pontos: '+E.score(state,l,l.par)+'.';
  $('next').textContent=index===levels.length-1?'Jogar a primeira fase novamente':'Próxima fase →';
 }
}
function ratingText(){const n=E.rating(state,levels[index].par);return n+(n===1?' estrela':' estrelas');}
function doMove(dx,dy){
 const n=E.move(state,dx,dy);if(!n)return;
 history.push(state);state=n;
 if(state.won&&!recorded){
  recorded=true;
  const sc=E.score(state,levels[index],levels[index].par),rt=E.rating(state,levels[index].par);
  const old=saved.best[index];
  saved.best[index]={score:Math.max(sc,old?old.score:0),rating:Math.max(rt,old?old.rating:0)};
  saved.unlocked=Math.max(saved.unlocked,Math.min(levels.length,index+2));
  persist();
 }
 tone(state.event);render();
}
function undo(){if(history.length){state=history.pop();render();}}
document.addEventListener('keydown',ev=>{
 if(ev.altKey||ev.ctrlKey||ev.metaKey)return;
 if(/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))return;
 const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],W:[0,-1],S:[0,1],A:[-1,0],D:[1,0]};
 if(keys[ev.key]){ev.preventDefault();doMove(...keys[ev.key]);}
 else if((ev.key==='z'||ev.key==='Z')&&!ev.repeat){undo();}
});
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>{
 const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[b.dataset.dir];doMove(...d);
}));
let touch=null,suppress=false;
board.addEventListener('pointerdown',ev=>{touch={x:ev.clientX,y:ev.clientY};suppress=false;});
board.addEventListener('pointerup',ev=>{
 if(!touch)return;
 const dx=ev.clientX-touch.x,dy=ev.clientY-touch.y;touch=null;
 if(Math.max(Math.abs(dx),Math.abs(dy))>22){
  suppress=true;
  if(Math.abs(dx)>Math.abs(dy))doMove(dx>0?1:-1,0);else doMove(0,dy>0?1:-1);
 }
});
board.addEventListener('pointercancel',()=>{touch=null;});
board.addEventListener('click',ev=>{
 if(suppress){suppress=false;return;}
 const t=ev.target.closest('.tile');if(!t)return;
 const p=Number(t.dataset.p),dx=p%state.w-state.pos%state.w,dy=Math.floor(p/state.w)-Math.floor(state.pos/state.w);
 if(Math.abs(dx)+Math.abs(dy)===1)doMove(dx,dy);
});
$('undo').addEventListener('click',undo);
$('restart').addEventListener('click',()=>load(index));
$('next').addEventListener('click',()=>{load(index===levels.length-1?0:index+1);board.focus({preventScroll:true});});
$('sound').addEventListener('click',()=>{saved.sound=!saved.sound;persist();render();tone('collect');});
$('reset-progress').addEventListener('click',()=>{
 if(!window.confirm('Apagar seu progresso e suas pontuações neste navegador?'))return;
 saved.unlocked=1;saved.best={};persist();load(0);
});
load(Math.min(saved.unlocked,levels.length)-1);
})();
