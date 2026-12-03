/* A single chicken carries the ranking into two equal starting portions. */
(()=>{
 const rank=document.querySelector('#perception-story'),rankStage=rank.querySelector('.perception-stage');
 const chicken=document.querySelector('#chicken-study'),chickenStage=chicken.querySelector('.chicken-stage');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sources=document.querySelector('#sources');
 ['.perception-method','#ranking-source','#rank-panel > .details'].forEach(s=>{const el=document.querySelector(s);if(el)sources.append(el);});
 const spacer=document.createElement('div');spacer.className='rank-cooking-runway';spacer.setAttribute('aria-hidden','true');rank.append(spacer);
 const makeLayer=()=>{const el=document.createElement('div');el.className='cooking-handoff';el.innerHTML='<h2>What changes when we cook it?</h2><img src="assets/illustrations/chicken-breast-unpacked-v1.png" alt=""><img src="assets/illustrations/chicken-breast-unpacked-v1.png" alt="">';return el;};
 const out=makeLayer(),incoming=makeLayer();rankStage.append(out);chickenStage.append(incoming);
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 let pending=false,region=null;
 function place(img,x,y,w,opacity){Object.assign(img.style,{left:x+'px',top:y+'px',width:w+'px',opacity:String(opacity)});}
 function update(){
  pending=false;if(reduced.matches)return;
  const h=innerHeight,cr=chicken.getBoundingClientRect(),rr=rankStage.getBoundingClientRect();
  const nextRegion=cr.top>h*1.8?'before':cr.top<-h*1.4?'after':'active';
  if(nextRegion!=='active'&&region===nextRegion)return;
  region=nextRegion;
  const exit=clamp((1.8*h-cr.top)/(1.8*h)),fade=ease(exit/.45),move=ease((exit-.08)/.92);
  rankStage.classList.toggle('has-cooking-outro',exit>0);rankStage.style.setProperty('--outro-opacity',1-fade);
  const svg=rank.querySelector('svg');
  if(svg){
   const rows=[...svg.querySelectorAll('.moving-food')];
   const row=rows.find(el=>el.__data__?.f?.id==='chicken-breast'||el.__data__?.id==='chicken-breast');
   // D3 rows retain their bound food record; only read it for matching the carried sticker.
   if(row){
    const r=row.querySelector('.moving-sticker').getBoundingClientRect();
    rows.forEach(el=>{if(exit>0)el.style.opacity=el===row?0:1-fade;else el.style.opacity='';});
    svg.querySelector('.density-scene').style.opacity=exit>0?1-fade:'';
    place(out.children[1],r.left+r.width/2-rr.left+(rr.width/2-(r.left+r.width/2-rr.left))*move,r.top+r.height/2-rr.top+(h*.5-(r.top+r.height/2-rr.top))*move,r.width+(Math.min(240,innerWidth*.28)-r.width)*move,exit>0?1:0);
   }
  }
  out.style.visibility=exit>0&&cr.top>0?'visible':'hidden';out.children[2].style.display='none';out.querySelector('h2').style.opacity=ease((exit-.48)/.3);
  const t=clamp(-cr.top/(h*1.4)),split=ease(t/.7),appear=ease((t-.5)/.45);
  chickenStage.style.visibility=cr.top>0?'hidden':'visible';
  const rect=chickenStage.getBoundingClientRect();
  chickenStage.querySelectorAll(':scope > :not(.cooking-handoff)').forEach(el=>{el.style.opacity=t<1?appear:'';});
  incoming.style.visibility=cr.top<=0&&t<1?'visible':'hidden';incoming.querySelector('h2').style.opacity=1-ease((t-.25)/.25);
  const targets=[...chicken.querySelectorAll('.chicken-food')];
  targets.forEach((food,i)=>{
   const r=food.getBoundingClientRect(),x=r.left+r.width/2-rect.left,y=r.top+r.height/2-rect.top;
   food.style.opacity=t<1?ease((t-.85)/.15):'';
   place(incoming.children[i+1],rect.width/2+(x-rect.width/2)*split,h*.5+(y-h*.5)*split,Math.min(240,innerWidth*.28)+(r.width-Math.min(240,innerWidth*.28))*split,(i?ease(t/.12):1)*(1-ease((t-.85)/.15)));
  });
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule();
})();
