(() => {
  const section=document.querySelector('.cover-story');if(!section)return;
  const stage=section.querySelector('.cover-stage'),type=section.querySelector('.cover-type'),table=section.querySelector('.cover-table'),tableImage=table.querySelector('img'),arrival=section.querySelector('.cover-arrival'),cue=section.querySelector('.cover-scroll'),shade=section.querySelector('.cover-shade'),oil=section.querySelector('.cover-oil'),source=section.querySelector('.plate-source');
  const lessons=[...section.querySelectorAll('.plate-lesson')],foods=[...section.querySelectorAll('.cover-food')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),rotations=[-20,-30,18,-12],targets=[[-.18,-.13],[.18,-.15],[-.18,.19],[.18,.19]],sizes=[.47,.43,.36,.40];
  const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)};
  const kitchen=section.querySelector('.kitchen-scroll'),question=section.querySelector('.kitchen-question');
  let geometry=[],pending=false,lastU=null;
  function measure(){lastU=null;geometry=foods.map(el=>({x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2,w:el.offsetWidth}));render()}
  function render(){
    pending=false;const h=reduced.matches?850:stage.offsetHeight,u=reduced.matches?6.1:Math.max(0,-section.getBoundingClientRect().top/h),p=clamp(u),move=ease((p-.05)/.85),fade=ease(p/.6);
    if(u===lastU||(u>8.3&&lastU>8.3))return;lastU=u;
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
    source.style.opacity=ease((u-.9)/.25);source.style.visibility=u>.9?'visible':'hidden';
    // After the whole plate, pose one question and carry two foods into the kitchen.
    const ask=ease((u-6.2)/.45),travel=ease((u-7.05)/1.05),reveal=ease((u-7.45)/.65);
    const depart=travel*h*-.55;
    if(!reduced.matches){
      question.style.opacity=ask*(1-ease((u-7.15)/.55));
      question.querySelector('h2').style.transform=`translateY(${(1-ask)*25}px)`;
      arrival.style.opacity*=1-ask;source.style.opacity*=1-ask;
      table.style.transform=`translateY(${depart}px)`;table.style.opacity*=1-travel;
      oil.style.opacity*=1-travel;oil.style.transform+=` translateY(${depart}px)`;
      kitchen.style.opacity=reveal;kitchen.style.visibility=u>7?'visible':'hidden';
      kitchen.style.transform=`translateY(${(1-travel)*h*.55}px)`;
      kitchen.style.pointerEvents=u>=8.1?'auto':'none';kitchen.inert=u<8.1;
      kitchen.style.setProperty('--controls-opacity',ease((u-7.9)/.25));
      foods.forEach((el,i)=>{
        el.style.zIndex=travel>0?9:3;
        if(i>1){el.style.opacity=1-travel;el.style.transform+=` translateY(${depart}px)`;return;}
        const token=kitchen.querySelector(`[data-food="${i===0?'broccoli':'beef-ribeye'}"] .grocery-art`);
        if(!token){el.style.opacity=1-travel;return;}
        const box=token.getBoundingClientRect(),stageBox=stage.getBoundingClientRect(),g=geometry[i];
        const tx=box.left+box.width/2-stageBox.left,ty=box.top+box.height/2-stageBox.top;
        const startX=cx+targets[i][0]*size,startY=cy+targets[i][1]*size;
        const x=startX+(tx-startX)*travel,y=startY+(ty-startY)*travel;
        const scale=(size*sizes[i]*(1-travel)+box.width*travel)/g.w;
        if(u>6.2)el.style.transform=`translate(${x-g.x}px,${y-g.y}px) scale(${scale})`;
        el.style.opacity=1-ease((travel-.65)/.35);
        const fromX=cx+targets[i][0]*size,fromY=cy+targets[i][1]*size;
        const targetScale=box.width/g.w,fromScale=size*sizes[i]/g.w;
        if(u>6.2)el.style.transform=`translate(${fromX+(tx-fromX)*travel-g.x}px,${fromY+(ty-fromY)*travel-g.y}px) scale(${fromScale+(targetScale-fromScale)*travel})`;
        el.style.opacity=1-ease((u-7.8)/.3);
      });
    }

  }
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(render)}},{passive:true});addEventListener('resize',measure);reduced.addEventListener('change',measure);document.fonts.ready.then(measure);tableImage.addEventListener('load',measure);measure();
})();
