const canvas=document.querySelector('#canvas');
const status=document.querySelector('#status');
const foods=[...document.querySelectorAll('.food')];
const initial=foods.map(el=>el.getAttribute('style'));
function move(el,x,y){el.style.left=Math.max(0,Math.min(canvas.clientWidth-el.offsetWidth,x))+'px';el.style.top=Math.max(0,Math.min(canvas.clientHeight-el.offsetHeight-45,y))+'px';}
foods.forEach(el=>{
 let drag=null;
 el.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,left:el.offsetLeft,top:el.offsetTop};el.setPointerCapture(e.pointerId);el.style.zIndex='3';});
 el.addEventListener('pointermove',e=>{if(drag)move(el,drag.left+e.clientX-drag.x,drag.top+e.clientY-drag.y);});
 const release=()=>{if(!drag)return;drag=null;el.style.zIndex='1';status.textContent=el.querySelector('span').textContent+' moved. This changes the layout only, not nutrition values.';};
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 el.addEventListener('keydown',e=>{const d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(d){e.preventDefault();move(el,el.offsetLeft+d[0],el.offsetTop+d[1]);}});
});
document.querySelectorAll('[data-bg]').forEach(el=>{if(el.tagName!=='BUTTON')return;el.addEventListener('click',()=>{canvas.dataset.bg=el.dataset.bg;document.querySelectorAll('.tools [aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));});});
document.querySelector('#reset').addEventListener('click',()=>{foods.forEach((el,i)=>el.setAttribute('style',initial[i]));status.textContent='Positions reset.';});
window.addEventListener('resize',()=>foods.forEach(el=>move(el,el.offsetLeft,el.offsetTop)));
