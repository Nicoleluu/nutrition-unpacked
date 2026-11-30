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
function makeToken(food) {
  const button = document.createElement('button');
  button.className = 'food-token'; button.dataset.food = food.id;
  button.setAttribute('aria-pressed', String(selected === food.id));
  button.setAttribute('aria-label', `${name(food)}${placements[food.id] ? ', in '+placements[food.id] : ', on the counter'}`);
  button.innerHTML = `<img src="${food.sticker}" alt="" draggable="false"><span>${name(food)}</span>`;
  button.onclick = () => {
    if (suppressClick) return;
    selected = selected === food.id ? null : food.id; renderSort(); focusFood(food.id);
    say(selected ? `${name(food)} selected. Choose a group name, or return it to the counter.` : 'Selection cleared.');
  };
  button.onpointerdown = event => beginDrag(event, button, target => {
    const tray = target?.closest('[data-group]');
    if (tray) assign(food.id, tray.dataset.group);
    else if (target?.closest('.pantry')) assign(food.id, null);
  }, '.tray, .pantry');
  return button;
}
function renderSort() {
  const rack = $('#food-rack'); const scrollTop = rack.scrollTop; rack.replaceChildren();
  foods.filter(food => !placements[food.id]).forEach(food => rack.append(makeToken(food)));
  rack.scrollTop = scrollTop;
  for (const tray of $$('.tray')) {
    const assigned = foods.filter(food => placements[food.id] === tray.dataset.group);
    tray.querySelector('.tray-count').textContent = assigned.length;
    tray.querySelector('.tray-foods').replaceChildren(...assigned.map(makeToken));
    tray.classList.toggle('awaiting', selected !== null);
  }
  const placed = Object.keys(placements).length;
  $('#placed-count').textContent = `${placed} / ${foods.length} placed`;
  $('#sort-progress').value = placed;
  $('#counter-empty').hidden = placed !== foods.length;
  $('#check-sort').disabled = placed !== foods.length;
  $('#check-sort').hidden = checked; $('#continue').hidden = !checked;
  $('#return-food').disabled = !selected || !placements[selected];
}
function assign(id, group) {
  if (group) placements[id] = group; else delete placements[id];
  selected = null; checked = false; renderSort(); focusFood(id);
  say(`${name(foodById(id))} ${group ? 'placed in '+group : 'returned to the counter'}. ${Object.keys(placements).length} of ${foods.length} placed.`);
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
      document.body.append(ghost); frame = requestAnimationFrame(scrollEdge);
    }
    if (!ghost) return;
    e.preventDefault(); lastY = e.clientY; ghost.style.left = `${e.clientX-70}px`; ghost.style.top = `${e.clientY-55}px`;
    const target = document.elementFromPoint(e.clientX,e.clientY)?.closest(targetSelector);
    $$(targetSelector).forEach(node => node.classList.toggle('target',node === target));
  }
  function end(e) {
    const target = ghost ? document.elementFromPoint(e.clientX,e.clientY) : null;
    if (ghost) { ghost.remove(); if (e.type === 'pointerup') onDrop(target); }
    cancelAnimationFrame(frame); $$(targetSelector).forEach(node=>node.classList.remove('target'));
    document.removeEventListener('pointermove',move); document.removeEventListener('pointerup',end); document.removeEventListener('pointercancel',end);
    setTimeout(()=>{suppressClick=false;},0);
  }
  document.addEventListener('pointermove',move,{passive:false}); document.addEventListener('pointerup',end); document.addEventListener('pointercancel',end);
}
$$('[data-assign]').forEach(button=>button.onclick=()=>{if(selected)assign(selected,button.dataset.assign);else say('Select a food first, then choose a group.');});
$('#return-food').onclick=()=>{if(selected)assign(selected,null);};
$('#reset-sort').onclick=()=>{placements={};selected=null;checked=false;renderSort();say('All 27 foods are back on the counter.');};
$('#check-sort').onclick=()=>{
  if(Object.keys(placements).length!==foods.length)return;
  const correct=foods.filter(food=>placements[food.id]===food.category).length;
  const changed=foods.filter(food=>placements[food.id]!==food.category).map(name);
  foods.forEach(food=>placements[food.id]=food.category);selected=null;checked=true;renderSort();
  say(`${correct} of ${foods.length} matched this project’s meal-planning groups. ${changed.length ? 'Re-grouped: '+changed.join(', ')+'.' : 'All groups matched.'} The trays now show the reference grouping.`);
  $('#continue').focus({preventScroll:true});
};
$('#continue').onclick=()=>$('#rank-panel').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
fetch('data/chapter-02.json').then(response=>{if(!response.ok)throw Error('Dataset unavailable');return response.json();}).then(data=>{
  if(!window.d3)throw Error('Chart library unavailable');
  dataset=data;const categories=Object.keys(data.groups);const byGroup=categories.map(cat=>data.groups[cat].foods);
  // Interleave groups so the counter does not disclose the reference classification.
  foods=Array.from({length:9},(_,i)=>byGroup.map((group,j)=>group[(i*4+j*2)%9])).flat();
  if(foods.length!==27||new Set(foods.map(food=>food.id)).size!==27)throw Error('Incomplete food collection');
  categories.forEach(cat=>{const group=data.groups[cat].foods;rounds[cat]={order:[...group].sort((a,b)=>name(a).localeCompare(name(b))).map(food=>food.id),revealed:false,selected:null,compare:[],snapshot:null};});
  $('#load-status').hidden=true;$('#sort-panel').hidden=false;$('#rank-panel').hidden=false;initRankStory();renderSort();renderRank();
}).catch(error=>{$('#load-status').textContent='The ingredients could not load. Please refresh to try again.';console.error(error);});

let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(dataset){drawRankChart(false);if(current().revealed)drawComparison();}},150);});
