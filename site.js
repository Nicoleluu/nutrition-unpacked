'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
let dataset, foods = [], placements = {}, selected = null, checked = false;
let category = 'Staples';
const rounds = {};
let suppressClick = false;
const foodById = id => foods.find(food => food.id === id);
const current = () => rounds[category];
const metric = () => dataset.groups[category].metric;
const nutrient = food => food[`${metric()}_g_per_100g`];
const fmt = value => value == null ? 'Not available' : Number(value.toFixed(2)).toString();
const name = food => food.display_name;
function say(message) { $('#sort-status').textContent = message; $('#sort-status').classList.toggle('result-visible',checked); }
function focusFood(id) { document.querySelector(`[data-food="${id}"]`)?.focus({preventScroll:true}); }
// The sorting scene has its own 15-item selection; ranking keeps the full dataset.
const groceryIds=['chicken-breast','beef-ribeye','whole-egg','edamame','shrimp','broccoli','carrot','zucchini','red-bell-pepper','green-beans','white-rice','rolled-oats','whole-wheat-bread','taro','sweet-potato'];
const bagOrder=['edamame','taro','carrot','beef-ribeye','rolled-oats','white-rice','broccoli','whole-egg','sweet-potato','shrimp','red-bell-pepper','chicken-breast','whole-wheat-bread','green-beans','zucchini'];
const groceryFoods=()=>bagOrder.map(foodById).filter(Boolean);
function makeToken(food, placed=false) {
  const el=document.createElement(placed?'div':'button');
  el.className='grocery-token'+(placed?' stored':'');el.dataset.food=food.id;
  const atlas=groceryIds.indexOf(food.id);
  if(food.id==='beef-ribeye')el.classList.add('grocery-ribeye');
  el.style.setProperty('--sprite-x',`${atlas%5*25}%`);el.style.setProperty('--sprite-y',`${Math.floor(atlas/5)*50}%`);
  el.innerHTML=`<span class="grocery-art" aria-hidden="true"></span><span class="grocery-name">${name(food)}</span>`;
  if(placed){el.setAttribute('aria-label',`${name(food)}, in ${placements[food.id]}`);return el;}
  el.type='button';el.setAttribute('aria-pressed',String(selected===food.id));el.setAttribute('aria-label',`${name(food)}, in shopping bag`);
  const slot=bagOrder.indexOf(food.id),bag=Math.floor(slot/5),within=slot%5;
  const coords=[[9,63],[22,64],[6,77],[16,78],[26,77]];
  el.style.left=(coords[within][0]+bag*33.3)+'%';el.style.top=coords[within][1]+'%';
  el.style.setProperty('--tilt',`${[-7,5,-4,3,7][within]}deg`);
  el.onclick=()=>{if(suppressClick)return;selected=selected===food.id?null:food.id;renderSort();focusFood(food.id);say(selected?`${name(food)} selected. Choose Protein, Vegetables, or Staples.`:'Selection cleared.');};
  el.onpointerdown=event=>beginDrag(event,el,target=>{const tray=target?.closest('[data-group]');if(tray)assign(food.id,tray.dataset.group);},'.kitchen-zone');
  return el;
}
function renderSort(){
  const rack=$('#food-rack');rack.replaceChildren(...groceryFoods().filter(food=>!placements[food.id]).map(food=>makeToken(food)));
  for(const zone of $$('.kitchen-zone')){
    const assigned=groceryFoods().filter(food=>placements[food.id]===zone.dataset.group);
    zone.querySelector('.tray-foods').replaceChildren(...assigned.map(food=>makeToken(food,true)));
    // Reserve enough room for original guesses plus any missing reference foods.
    const missing=groceryFoods().filter(food=>food.category===zone.dataset.group&&placements[food.id]!==zone.dataset.group).length;
    const cols=zone.dataset.group==='Staples'?3:zone.dataset.group==='Vegetables'?6:5;
    const rows=Math.max(1,Math.ceil((assigned.length+missing)/cols));
    const available=zone.dataset.group==='Staples'?16.2:zone.dataset.group==='Vegetables'?9:16;
    const tray=zone.querySelector('.tray-foods'),rowHeight=available/rows;
    tray.style.gridAutoRows=`${rowHeight}cqw`;
    tray.style.rowGap='0';
    tray.style.setProperty('--token-max',`${rowHeight*.78}cqw`);
    zone.classList.toggle('awaiting',selected!==null);
    zone.querySelector('.tray-heading').setAttribute('aria-label',`Place selected food in ${zone.dataset.group}`);
  }
  const placed=Object.keys(placements).length;
  $('#placed-count').textContent=`${placed} / ${groceryIds.length} unpacked`;
  $('#sort-progress').value=placed;
  $('#counter-empty').hidden=placed!==groceryIds.length;
  $('#check-sort').disabled=placed!==groceryIds.length;
  $('#check-sort').hidden=checked;$('#continue').hidden=!checked;
}
function assign(id,group){
  if(!groceryIds.includes(id)||placements[id]||!['Protein','Vegetables','Staples'].includes(group))return;
  placements[id]=group;selected=null;checked=false;renderSort();
  const next=$('#food-rack button');(next||$('#check-sort')).focus({preventScroll:true});
  say(`${name(foodById(id))} placed in ${group}. ${groceryIds.length-Object.keys(placements).length} left in the bags.`);
}
// Mouse/pen drag; touch users can select a food then tap a destination without blocking scrolling.
function beginDrag(event, element, onDrop, targetSelector) {
  if (event.button !== 0 || event.pointerType === 'touch' || event.target.closest('.move-controls')) return;
  const origin = {x:event.clientX,y:event.clientY}; let ghost = null, frame = null, lastY = event.clientY;
  function scrollEdge() {
    if (!ghost) return;
    if (lastY < 70) window.scrollBy(0,-12);
    else if (lastY > window.innerHeight-70) window.scrollBy(0,12);
    frame = requestAnimationFrame(scrollEdge);
  }
  function move(e) {
    if (!ghost && Math.hypot(e.clientX-origin.x,e.clientY-origin.y) > 7) {
      suppressClick = true; ghost = element.cloneNode(true); ghost.classList.add('dragging'); ghost.setAttribute('aria-hidden','true');
      ghost.removeAttribute('id'); ghost.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      document.body.append(ghost); if(element.classList.contains('grocery-token'))element.classList.add('lifted'); frame = requestAnimationFrame(scrollEdge);
    }
    if (!ghost) return;
    e.preventDefault(); lastY = e.clientY; ghost.style.left = `${e.clientX-70}px`; ghost.style.top = `${e.clientY-55}px`;
    const target = document.elementFromPoint(e.clientX,e.clientY)?.closest(targetSelector);
    $$(targetSelector).forEach(node => node.classList.toggle('target',node === target));
  }
  function end(e) {
    const target = ghost ? document.elementFromPoint(e.clientX,e.clientY) : null;
    if (ghost) { ghost.remove(); element.classList.remove('lifted'); if (e.type === 'pointerup') onDrop(target); }
    cancelAnimationFrame(frame); $$(targetSelector).forEach(node=>node.classList.remove('target'));
    document.removeEventListener('pointermove',move); document.removeEventListener('pointerup',end); document.removeEventListener('pointercancel',end);
    setTimeout(()=>{suppressClick=false;},0);
  }
  document.addEventListener('pointermove',move,{passive:false}); document.addEventListener('pointerup',end); document.addEventListener('pointercancel',end);
}
$$('[data-assign]').forEach(button=>button.onclick=()=>{if(selected)assign(selected,button.dataset.assign);else say('Select a food first, then choose a group.');});
$$('.kitchen-zone').forEach(zone=>zone.addEventListener('click',e=>{if(selected&&!e.target.closest('button'))assign(selected,zone.dataset.group);}));
let reviewRun=0, reviewPairs=[], reviewObserver;
function clearReview(){
  reviewRun++;reviewObserver?.disconnect();reviewObserver=null;
  for(const animation of $('.kitchen-scene').getAnimations({subtree:true}))animation.cancel();
  $('.review-trails')?.remove();reviewPairs=[];
  $('.kitchen-scene').classList.remove('reviewing','review-focus');
  $$('.kitchen-zone .tray-foods').forEach(tray=>{tray.style.removeProperty('--review-columns');tray.classList.remove('review-tray');});
  $('#reset-sort').disabled=false;
}
function focusReview(id){
  $('.kitchen-scene').classList.toggle('review-focus',!!id);
  for(const pair of reviewPairs){
    const active=pair.id===id;
    [pair.guess,pair.answer,pair.path].forEach(node=>node.classList.toggle('review-active',active));
  }
}
function drawReviewTrails(){
  const scene=$('.kitchen-scene').getBoundingClientRect();
  for(const pair of reviewPairs){
    const a=pair.guess.getBoundingClientRect(),b=pair.answer.getBoundingClientRect();
    const x1=(a.x+a.width/2-scene.x)/scene.width*1000,y1=(a.y+a.height/2-scene.y)/scene.height*1000;
    const x2=(b.x+b.width/2-scene.x)/scene.width*1000,y2=(b.y+b.height/2-scene.y)/scene.height*1000;
    pair.path.setAttribute('d',`M ${x1} ${y1} L ${x2} ${y2}`);
  }
}
$('#reset-sort').onclick=()=>{clearReview();placements={};selected=null;checked=false;renderSort();say('All 15 foods are back in the shopping bags.');};
$('#check-sort').onclick=async()=>{
  if(checked||Object.keys(placements).length!==groceryIds.length)return;
  const changed=groceryFoods().filter(food=>placements[food.id]!==food.category);
  const run=++reviewRun,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  selected=null;checked=true;
  $('#kitchen-entry').scrollIntoView({block:'start',behavior:'instant'});
  $('#check-sort').hidden=true;$('#continue').hidden=true;
  if(!changed.length){say('All 15 matched! Your grouping is correct.');$('#continue').hidden=false;return;}
  const scene=$('.kitchen-scene');scene.classList.add('reviewing');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add('review-trails');svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<defs><marker id="review-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#a54a36"/></marker></defs>';
  scene.append(svg);
  for(const food of changed){
    const guess=scene.querySelector(`.stored[data-food="${food.id}"]`),from=placements[food.id];
    guess.classList.add('review-wrong');
    const answer=makeToken(food,true);answer.classList.add('review-answer','review-pending');
    answer.setAttribute('aria-label',`${name(food)}: your guess ${from}; correct group ${food.category}`);
    guess.setAttribute('aria-label',`${name(food)}: your guess ${from}; correct group ${food.category}`);
    const path=document.createElementNS(svg.namespaceURI,'path');path.classList.add('review-path');path.setAttribute('marker-end','url(#review-arrow)');svg.append(path);
    reviewPairs.push({id:food.id,guess,answer,path,group:food.category});
  }
  say(`${15-changed.length} of 15 matched. Watch the highlighted foods move to their correct groups.`);
  if(!reduced)await new Promise(resolve=>setTimeout(resolve,650));
  if(run!==reviewRun)return;
  // Keep every original grid slot, including wrong guesses. Append answers so correct foods never move.
  for(const pair of reviewPairs){
    pair.guess.classList.remove('review-wrong');pair.guess.classList.add('review-guess');
    const tray=scene.querySelector(`[data-group="${pair.group}"] .tray-foods`);tray.append(pair.answer);
  }
  drawReviewTrails();
  for(const pair of reviewPairs){
    if(run!==reviewRun)return;
    const a=pair.guess.getBoundingClientRect(),b=pair.answer.getBoundingClientRect();
    pair.answer.classList.remove('review-pending');pair.path.classList.add('shown');
    focusReview(pair.id);
    if(!reduced){
      const animation=pair.answer.animate([{transform:`translate(${a.x-b.x}px,${a.y-b.y}px) scale(${a.width/b.width})`,filter:'sepia(1) saturate(4) hue-rotate(320deg)'},{transform:'none',filter:'none'}],{duration:550,easing:'cubic-bezier(.3,0,.2,1)'});
      pair.path.animate([{strokeDashoffset:1000},{strokeDashoffset:0}],{duration:550});
      try{await animation.finished;}catch{return;}
    }
    placements[pair.id]=pair.group;
  }
  if(run!==reviewRun)return;
  focusReview(null);drawReviewTrails();
  for(const pair of reviewPairs)for(const token of [pair.guess,pair.answer]){
    token.tabIndex=0;token.setAttribute('role','button');
    token.onpointerenter=e=>{if(e.pointerType!=='touch')focusReview(pair.id);};token.onpointerleave=()=>focusReview(null);
    token.onfocus=()=>focusReview(pair.id);token.onblur=()=>focusReview(null);
    token.onclick=()=>focusReview(pair.id);
    token.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();token.click();}if(e.key==='Escape')focusReview(null);};
  }
  reviewObserver=new ResizeObserver(drawReviewTrails);reviewObserver.observe(scene);
  scene.querySelectorAll('.tray-foods').forEach(tray=>tray.onscroll=drawReviewTrails);
  say(`${15-changed.length} of 15 matched. Gray shows your guess. Follow the arrows to the correct groups. Tap or focus a food to trace its path.`);
  $('#continue').hidden=false;
};
$('#continue').onclick=()=>$('#rank-panel').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
fetch('data/chapter-02.json').then(response=>{if(!response.ok)throw Error('Dataset unavailable');return response.json();}).then(data=>{
  if(!window.d3)throw Error('Chart library unavailable');
  dataset=data;const categories=Object.keys(data.groups);const byGroup=categories.map(cat=>data.groups[cat].foods);
  // Interleave groups so the counter does not disclose the reference classification.
  foods=d3.shuffle(byGroup.flat());
  if(foods.length!==30||new Set(foods.map(food=>food.id)).size!==30)throw Error('Incomplete food collection');
  categories.forEach(cat=>{const group=data.groups[cat].foods;rounds[cat]={order:[...group].sort((a,b)=>name(a).localeCompare(name(b))).map(food=>food.id),revealed:false,selected:null,compare:[],snapshot:null};});
  $('#load-status').hidden=true;$('#sort-panel').hidden=false;$('#rank-panel').hidden=false;initRankStory();renderSort();renderRank();if(['#sort-panel','#rank-panel','#perception-story'].includes(location.hash))requestAnimationFrame(()=>$(location.hash==='#sort-panel'?'#kitchen-entry':location.hash).scrollIntoView({block:'start',behavior:'instant'}));
}).catch(error=>{$('#load-status').textContent='The ingredients could not load. Please refresh to try again.';console.error(error);});

let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(dataset){drawRankChart(false);}},150);});
