
(function(){
document.querySelectorAll('[data-check]').forEach(c=>{
 try{c.checked=localStorage.getItem('iv-'+c.dataset.check)==='1';}catch(e){}
 c.addEventListener('change',()=>{try{localStorage.setItem('iv-'+c.dataset.check,c.checked?'1':'0');}catch(e){}});
});
document.getElementById('print-book').addEventListener('click',()=>window.print());
})();
