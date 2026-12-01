(() => {
  const section=document.querySelector('.cover-story');if(!section)return;
  const stage=section.querySelector('.cover-stage'),type=section.querySelector('.cover-type'),table=section.querySelector('.cover-table'),tableImage=table.querySelector('img'),arrival=section.querySelector('.cover-arrival'),cue=section.querySelector('.cover-scroll'),shade=section.querySelector('.cover-shade'),oil=section.querySelector('.cover-oil'),source=section.querySelector('.plate-source'),controls=section.querySelector('.plate-controls');
  const lessons=[...section.querySelectorAll('.plate-lesson')],buttons=[...controls.querySelectorAll('button')],foods=[...section.querySelectorAll('.cover-food')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),rotations=[-20,-30,18,-12],targets=[[-.18,-.13],[.18,-.15],[-.18,.19],[.18,.19]],sizes=[.47,.43,.36,.40];
  const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)};
  let geometry=[],pending=false;
  function measure(){geometry=foods.map(el=>({x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2,w:el.offsetWidth}));render()}
  function render(){
    pending=false;const h=reduced.matches?850:stage.offsetHeight,u=reduced.matches?6.1:Math.max(0,-section.getBoundingClientRect().top/h),p=clamp(u),move=ease((p-.05)/.85),fade=ease(p/.6);
    type.style.opacity=1-fade;type.style.transform=`translateY(${-fade*h*.25}px)`;
    table.style.opacity=ease((p-.25)/.55);arrival.style.opacity=ease((p-.65)/.35);cue.style.opacity=1-ease(p/.2);cue.style.visibility=p>.3?'hidden':'visible';
    const tableY=stage.offsetWidth<=700?.56:.52;
    const w=tableImage.offsetWidth,ih=tableImage.offsetHeight,size=w*.45,cx=stage.offsetWidth*.5-w*.01,cy=h*tableY+ih*.10;
    foods.forEach((el,i)=>{const g=geometry[i];if(!g)return;const tx=cx+targets[i][0]*size,ty=cy+targets[i][1]*size,scale=1+(size*sizes[i]/g.w-1)*move;el.style.transform=`translate(${(tx-g.x)*move}px,${(ty-g.y)*move}px) rotate(${rotations[i]*(1-move)}deg) scale(${scale})`});
    const phase=(u-1.35)/.85,index=phase>=0&&phase<5?Math.floor(phase):-1,local=phase-Math.floor(phase),strength=index<0?0:Math.min(ease(local/.16),ease((1-local)/.16));
    const oilX=cx-w*.36,oilY=h*tableY-ih*.445;
    const spots=[[cx-size*.18,cy,size*.30,size*.44],[cx+size*.18,cy+size*.19,size*.27,size*.26],[cx+size*.18,cy-size*.15,size*.29,size*.23],[oilX,oilY,w*.15,ih*.30],[stage.offsetWidth*.5+w*.34,h*tableY-ih*.28,w*.13,ih*.22]];
    if(index>=0){const [x,y,rx,ry]=spots[index];shade.style.setProperty('--sx',x+'px');shade.style.setProperty('--sy',y+'px');shade.style.setProperty('--rx',rx+'px');shade.style.setProperty('--ry',ry+'px')}
    shade.style.opacity=strength;section.classList.toggle('inspecting',strength>.4);
    lessons.forEach((el,i)=>{el.classList.toggle('active',i===index);el.style.opacity=i===index?strength:0;el.setAttribute('aria-hidden',String(!reduced.matches&&i!==index))});
    const oilIn=ease((u-3.9)/.3);oil.style.width=w*.35+'px';oil.style.height=ih*.525+'px';oil.style.left=oilX-w*.175+'px';oil.style.top=oilY-ih*.2625+'px';oil.style.opacity=oilIn;oil.style.transform=`translateX(${-(1-oilIn)*w*.3}px) rotate(-8deg)`;
    [source,controls].forEach(el=>{el.style.opacity=ease((u-.9)/.25);el.style.visibility=u>.9?'visible':'hidden'});buttons.forEach((b,i)=>{if(i===(index<0?5:index))b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{const top=section.getBoundingClientRect().top+scrollY+(i===5?5.9:1.35+i*.85+.4)*stage.offsetHeight;scrollTo({top,behavior:reduced.matches?'instant':'smooth'})}));
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(render)}},{passive:true});addEventListener('resize',measure);reduced.addEventListener('change',measure);document.fonts.ready.then(measure);tableImage.addEventListener('load',measure);measure();
})();
