(function(root){
'use strict';
function init(level){
 const cells=[], buildings={}, starts=[];
 level.map.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='S')starts.push(y*row.length+x);}));
 const w=level.map[0].length, flat=level.map.join('');
 for(let i=0;i<flat.length;i++){cells.push(flat[i]);if(flat[i]==='H'||flat[i]==='D')buildings[i]=flat[i]==='H'?1:2;}
 return {w:w,h:level.map.length,cells:cells,pos:starts[0],buildings:buildings,charge:0,moves:0,lost:0,won:false,msg:level.hint,portals:cells.map((c,i)=>c==='T'?i:-1).filter(i=>i>=0)};
}
function clone(s){return Object.assign({},s,{cells:s.cells.slice(),buildings:Object.assign({},s.buildings)});}
function move(s,dx,dy){
 const x=s.pos%s.w+dx,y=Math.floor(s.pos/s.w)+dy;
 if(s.won||x<0||y<0||x>=s.w||y>=s.h)return null;
 const n=clone(s);let p=y*s.w+x;
 if(n.cells[p]==='#')return null;
 n.moves++;n.msg='';n.event='move';
 let c=n.cells[p];
 if(c==='T'){p=n.portals[0]===p?n.portals[1]:n.portals[0];n.msg='Passagem pelo portal!';n.event='portal';}
 else if(c==='e'){
   if(n.charge<2){n.charge++;n.cells[p]='.';n.msg='Energia coletada!';n.event='collect';}
   else n.msg='Carga cheia. Entregue a energia a um prédio; esta ficou guardada aqui.';
 }else if(c==='*'){n.cells[p]='.';n.msg='Estrela bônus! +50 pontos.';n.event='star';}
 else if(c==='x'){
   if(n.charge>0){n.charge--;n.lost++;}
   n.msg=n.charge>0?'Curto-circuito! O Voltz perdeu uma energia.':'Curto-circuito! Cuidado com este ponto.';
   if(s.charge===0){n.lost++;}
   n.event='hit';
 }
 n.pos=p;
 if(n.buildings[p]>0){
   const give=Math.min(n.charge,n.buildings[p]);
   n.charge-=give;n.buildings[p]-=give;
   if(n.buildings[p]===0){n.msg='Prédio aceso! +100 pontos.';n.event='light';}
   else n.msg='Este prédio ainda precisa de '+n.buildings[p]+' energia'+(n.buildings[p]>1?'s':'')+'.';
 }
 const remaining=Object.keys(n.buildings).filter(k=>n.buildings[k]>0).length;
 if(remaining===0){n.won=true;n.msg='Cidade iluminada! Missão concluída.';n.event='win';}
 else{
   const need=Object.keys(n.buildings).reduce((a,k)=>a+n.buildings[k],0);
   const avail=n.charge+n.cells.filter(c=>c==='e').length;
   if(avail<need)n.msg+=' Falta energia para concluir. Desfaça um movimento ou reinicie a fase.';
 }
 return n;
}
function score(s,l,par){
 const lit=Object.keys(s.buildings).filter(k=>s.buildings[k]===0).length;
 const initial=l.map.join('').split('*').length-1;
 const stars=initial-s.cells.filter(c=>c==='*').length;
 return Math.max(0,lit*100+stars*50-s.lost*10+(s.won?Math.max(0,100-Math.max(0,s.moves-par)*3):0));
}
function rating(s,par){return s.moves<=par+3?3:s.moves<=par+12?2:1;}
const api={init,move,score,rating};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoltzEngine=api;
})(typeof window!=='undefined'?window:this);
