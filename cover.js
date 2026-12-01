(() => {
  const section = document.querySelector('.cover-story');
  if (!section) return;
  const stage = section.querySelector('.cover-stage');
  const type = section.querySelector('.cover-type');
  const dish = section.querySelector('.cover-dish');
  const table = section.querySelector('.cover-table');
  const tableImage = table.querySelector('img');
  const arrival = section.querySelector('.cover-arrival');
  const cue = section.querySelector('.cover-scroll');
  const folio = section.querySelector('.cover-folio');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const foodNodes = [...section.querySelectorAll('.cover-food')];
  const rotations = [-20,-38,20,-12];
  const targets = [[-.14,-.09],[.13,.1],[.16,-.12],[-.12,.15]];
  let geometry = [], pending = false;
  const clamp = n => Math.max(0,Math.min(1,n));
  const ease = n => { n=clamp(n); return n*n*(3-2*n); };
  function measure() {
    geometry = foodNodes.map(el => ({x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2,w:el.offsetWidth}));
    render();
  }
  function render() {
    pending=false;
    if(reduced.matches){
      type.style.transform=''; type.style.opacity='';
      table.style.opacity='0';arrival.style.opacity='0';
      foodNodes.forEach(el=>el.style.transform='');
      cue.style.opacity='';cue.style.visibility='';folio.style.opacity='';return;
    }
    const p=clamp(-section.getBoundingClientRect().top/(section.offsetHeight-stage.offsetHeight));
    const move=ease((p-.06)/.83), fade=ease(p/.55);
    type.style.transform=`translateY(${-fade*stage.offsetHeight*.28}px)`;
    type.style.opacity=1-fade;
    dish.style.opacity=ease((p-.32)/.38);
    table.style.opacity=ease((p-.32)/.38);
    dish.style.transform=`translate(-50%,-50%) scale(${.8+.2*move})`;
    arrival.style.opacity=ease((p-.62)/.3);
    cue.style.opacity=1-ease(p/.2);cue.style.visibility=p>.3?'hidden':'visible';
    folio.style.opacity=1-ease(p/.2);
    const size=tableImage.offsetWidth*.45;
    const centerX=stage.offsetWidth*.5-tableImage.offsetWidth*.01;
    const centerY=stage.offsetHeight*.55+tableImage.offsetHeight*.10;
    foodNodes.forEach((el,i)=>{
      const g=geometry[i];if(!g)return;
      const tx=centerX+targets[i][0]*size;
      const ty=centerY+targets[i][1]*size;
      const scale=1+(size*(i===2?.29:.46)/g.w-1)*move;
      el.style.transform=`translate(${(tx-g.x)*move}px,${(ty-g.y)*move}px) rotate(${rotations[i]*(1-move)}deg) scale(${scale})`;
    });
  }
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(render)}},{passive:true});
  addEventListener('resize',measure);reduced.addEventListener('change',measure);
  document.fonts.ready.then(measure);measure();
  tableImage.addEventListener('load',measure);
})();
