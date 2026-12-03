/* One stationary stage carries the cooked broccoli into the first meal. */
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const broccoli=document.querySelector('#broccoli-study'),out=broccoli.querySelector('.broccoli-stage');
 const chapter=document.querySelector('#your-plate'),scroll=chapter.querySelector('.plate-scroll'),stage=chapter.querySelector('.plate-stage');
 const heading=document.createElement('h2');heading.className='plate-bridge-question';heading.textContent='How can you build a plate that fits your goals?';stage.prepend(heading);
 const sources=document.querySelector('#sources');
 ['.broccoli-study-notes','.broccoli-vitamin','.cook-data'].forEach(selector=>{const node=document.querySelector(selector);if(node)sources.append(node);});
 const layer=document.createElement('div');layer.className='plate-bridge-art';layer.setAttribute('aria-hidden','true');layer.innerHTML='<img class="bridge-dish" src="assets/illustrations/sweet-serving-plate.svg" alt=""><img class="bridge-broccoli" src="assets/illustrations/broccoli-steamed-v1.png" alt="">';stage.append(layer);
 const shade=document.createElement('div');shade.className='plate-bridge-shade';stage.prepend(shade);
 if(reduced.matches)return;
 document.documentElement.classList.add('plate-bridge-enabled');
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
 const dish=chapter.querySelector('#meal-dish'),dishImg=layer.querySelector('.bridge-dish'),foodImg=layer.querySelector('.bridge-broccoli');
 let queued=false,metrics=null,previousRegion='';
 let titleOffset=0,titleScale=1;
 function local(node,parent){const r=node.getBoundingClientRect(),p=parent.getBoundingClientRect();return {x:r.left-p.left,y:r.top-p.top,w:r.width,h:r.height};}
 function fit(r,ratio){const w=Math.min(r.w,r.h*ratio),h=w/ratio;return {x:r.x+(r.w-w)/2,y:r.y+(r.h-h)/2,w,h};}
 function layoutBox(node){let x=0,y=0,n=node;while(n&&n!==stage){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent;}return {x,y,w:node.offsetWidth,h:node.offsetHeight};}
 function measure(){
  const a=local(out.querySelector('.broccoli-art'),out),f=local(out.querySelector('.broccoli-food'),out),b=layoutBox(dish);
  const ox=out.getBoundingClientRect().left-stage.getBoundingClientRect().left;
  // Measure the final layout box, independently of the animated transform.
  titleOffset=stage.offsetHeight*.46-(heading.offsetTop+heading.offsetHeight/2);
  titleScale=Math.min(1.5,(stage.clientWidth*.94)/Math.max(1,heading.offsetWidth));
  // The source SVG is contained in its frame; the destination plate fills its frame.
  const w=Math.min(a.w,a.h*1.5),h=w/1.5;
  const image=out.querySelector('.broccoli-cooked'),ratio=image.naturalWidth/image.naturalHeight||1;
  metrics={plate:{x:ox+a.x+(a.w-w)/2,y:a.y+(a.h-h)/2,w,h},food:fit({...f,x:ox+f.x},ratio),target:fit(b,1.5),targetFood:fit({x:b.x+b.w*(.37-.28/2),y:b.y+b.h*(.64-.42/2),w:b.w*.28,h:b.h*.42},ratio)};
 }
 function place(img,a,b,t){img.style.transform=`translate3d(${a.x+(b.x-a.x)*t}px,${a.y+(b.y-a.y)*t}px,0) scale(${(a.w+(b.w-a.w)*t)/a.w},${(a.h+(b.h-a.h)*t)/a.h})`;img.style.width=a.w+'px';img.style.height=a.h+'px';}
 function update(){
  queued=false;
  const top=scroll.getBoundingClientRect().top,range=stage.offsetHeight*1.8,p=clamp(-top/range),region=top>0?'before':p>=1?'after':'active';
  if(region!=='active'&&region===previousRegion)return;previousRegion=region;
  if(!metrics)measure();
  const fade=ease(p/.22),move=ease((p-.12)/.88),reveal=ease((p-.68)/.32);
  stage.style.visibility=top>0?'hidden':'visible';
  stage.style.setProperty('--plate-arrive',reveal);
  if(region==='active')stage.querySelectorAll('#meal-dish button:not([data-food="broccoli"])').forEach((el,i)=>el.style.setProperty('--ingredient-arrive',ease((p-.56-i*.055)/.2)));
  stage.style.setProperty('--plate-bg',fade);
  stage.style.setProperty('--plate-dim',String(.52*ease(p/.25)*(1-ease((p-.42)/.35))));
  heading.style.opacity=ease((p-.18)/.16);heading.style.color=p<.42?'#fff7e8':`rgb(${Math.round(255+(112-255)*ease((p-.42)/.35))},${Math.round(247+(40-247)*ease((p-.42)/.35))},${Math.round(232+(25-232)*ease((p-.42)/.35))})`;
  const titleMove=ease((p-.38)/.4);
  heading.style.transform=`translateY(${titleOffset*(1-titleMove)}px) scale(${1+(titleScale-1)*(1-titleMove)})`;
  out.style.opacity=1-fade;out.style.transform=top<0?`translateY(${Math.min(-top,range*.22)}px)`:'none';
  out.querySelector('.broccoli-art').style.visibility=top<0?'hidden':'visible';
  layer.style.visibility=top<=0&&p<1?'visible':'hidden';
  place(dishImg,metrics.plate,metrics.target,move);place(foodImg,metrics.food,metrics.targetFood,move);
  dish.style.setProperty('--dish-visible',p>=1?1:0);
  stage.classList.toggle('plate-bridge-active',p<1);
  stage.querySelectorAll('#plate-tabs,.plate-layout').forEach(el=>el.inert=p<.8);
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',()=>{metrics=null;previousRegion='';schedule();});
 addEventListener('plate-ready',()=>{metrics=null;previousRegion='';schedule();});
 addEventListener('load',()=>{metrics=null;previousRegion='';schedule();});
 document.fonts.ready.then(()=>{metrics=null;previousRegion='';schedule();});
 schedule();
})();
