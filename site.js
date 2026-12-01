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
function say(message) { $('#sort-status').textContent = message; }
function focusFood(id) { document.querySelector(`[data-food="${id}"]`)?.focus({preventScroll:true}); }
// The sorting scene has its own 15-item selection; ranking keeps the full dataset.
const groceryIds=['chicken-breast','salmon','whole-egg','edamame','shrimp','broccoli','carrot','zucchini','red-bell-pepper','green-beans','white-rice','rolled-oats','whole-wheat-bread','taro','sweet-potato'];
const bagOrder=['edamame','taro','carrot','salmon','rolled-oats','white-rice','broccoli','whole-egg','sweet-potato','shrimp','red-bell-pepper','chicken-breast','whole-wheat-bread','green-beans','zucchini'];
const groceryFoods=()=>bagOrder.map(foodById).filter(Boolean);
function makeToken(food, placed=false) {
  const el=document.createElement(placed?'div':'button');
  el.className='grocery-token'+(placed?' stored':'');el.dataset.food=food.id;
  const atlas=groceryIds.indexOf(food.id);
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
    zone.querySelector('.tray-count').textContent=assigned.length?` · ${assigned.length}`:'';
    zone.querySelector('.tray-foods').replaceChildren(...assigned.map(food=>makeToken(food,true)));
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
$('#reset-sort').onclick=()=>{placements={};selected=null;checked=false;renderSort();say('All 15 foods are back in the shopping bags.');};
$('#check-sort').onclick=()=>{
  if(Object.keys(placements).length!==groceryIds.length)return;
  const correct=groceryFoods().filter(food=>placements[food.id]===food.category).length;
  const changed=groceryFoods().filter(food=>placements[food.id]!==food.category).map(name);
  groceryFoods().forEach(food=>placements[food.id]=food.category);selected=null;checked=true;renderSort();
  say(`${correct} of ${groceryIds.length} matched this project’s meal-planning groups. ${changed.length ? 'Re-grouped: '+changed.join(', ')+'.' : 'All groups matched.'} The shelves now show the reference grouping.`);
  $('#continue').focus({preventScroll:true});
};
$('#continue').onclick=()=>$('#rank-panel').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
fetch('data/chapter-02.json').then(response=>{if(!response.ok)throw Error('Dataset unavailable');return response.json();}).then(data=>{
  if(!window.d3)throw Error('Chart library unavailable');
  dataset=data;const categories=Object.keys(data.groups);const byGroup=categories.map(cat=>data.groups[cat].foods);
  // Interleave groups so the counter does not disclose the reference classification.
  foods=d3.shuffle(byGroup.flat());
  if(foods.length!==30||new Set(foods.map(food=>food.id)).size!==30)throw Error('Incomplete food collection');
  categories.forEach(cat=>{const group=data.groups[cat].foods;rounds[cat]={order:[...group].sort((a,b)=>name(a).localeCompare(name(b))).map(food=>food.id),revealed:false,selected:null,compare:[],snapshot:null};});
  $('#load-status').hidden=true;$('#sort-panel').hidden=false;$('#rank-panel').hidden=false;initRankStory();renderSort();renderRank();if(location.hash==='#sort-panel')requestAnimationFrame(()=>$('#sort-panel').scrollIntoView({block:'start',behavior:'instant'}));
}).catch(error=>{$('#load-status').textContent='The ingredients could not load. Please refresh to try again.';console.error(error);});

let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(dataset){drawRankChart(false);if(current().revealed)drawComparison();}},150);});
