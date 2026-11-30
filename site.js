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
function panel(rank) {
  if(!dataset)return;
  $('#sort-panel').hidden=rank;$('#rank-panel').hidden=!rank;
  $('#step-sort').classList.toggle('active',!rank);$('#step-rank').classList.toggle('active',rank);
  $('#step-sort').setAttribute('aria-pressed',String(!rank));$('#step-rank').setAttribute('aria-pressed',String(rank));
  if(rank)renderRank();
}
$('#step-sort').onclick=()=>panel(false);$('#step-rank').onclick=()=>panel(true);
$('#continue').onclick=()=>{panel(true);$('#rank-panel').scrollIntoView({block:'start',behavior:'instant'});};
function moveGuess(id,to) {
  const round=current(),from=round.order.indexOf(id);if(from<0||to<0||to>=round.order.length)return;
  round.order.splice(from,1);round.order.splice(to,0,id);renderGuess();showFeature(foodById(id),false);
  $('#chart-readout').textContent=`${name(foodById(id))} moved to position ${to+1} of 9.`;
}
function renderGuess() {
  const list=$('#guess-list');list.replaceChildren();
  current().order.forEach((id,index)=>{
    const food=foodById(id),li=document.createElement('li');li.dataset.rankFood=id;
    li.innerHTML=`<span class="prediction-position">${index+1}</span><img src="${food.sticker}" alt="" draggable="false"><span class="prediction-name">${name(food)}</span><div class="move-controls"><button aria-label="Move ${name(food)} up" ${index===0?'disabled':''}>↑</button><button aria-label="Move ${name(food)} down" ${index===8?'disabled':''}>↓</button></div>`;
    li.querySelectorAll('button').forEach((button,direction)=>button.onclick=()=>{const next=index+(direction?1:-1);moveGuess(id,next);const controls=document.querySelector(`[data-rank-food="${id}"] .move-controls`);const candidates=[...controls.querySelectorAll('button')];(candidates[direction].disabled?candidates[1-direction]:candidates[direction]).focus({preventScroll:true});});
    li.onpointerdown=event=>beginDrag(event,li,target=>{const row=target?.closest('[data-rank-food]');if(row)moveGuess(id,current().order.indexOf(row.dataset.rankFood));},'#guess-list li');
    list.append(li);
  });
}
function renderRank() {
  const round=current(),m=metric();
  $$('.group-tabs button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)));
  $('#rank-mode').textContent=round.revealed?'The reveal':'Your prediction';
  $('#rank-question').textContent=`Which has more ${m}?`;
  $('#rank-description').textContent=`${category}: ${m} in grams per 100 g of food. ${round.revealed?'Here is how the same nine foods compare.':'Arrange all nine foods from most to least. Values stay hidden until you reveal them.'}`;
  $('#board-label').textContent=round.revealed?`${m[0].toUpperCase()+m.slice(1)} per 100 g`:`Most ${m}`;
  $('#board-instruction').textContent=round.revealed?'Select a bar for food details':'Drag a row, or use the move buttons';
  $('#board-bottom-label').textContent=round.revealed?'Equal values share a rank':`Least ${m}`;
  $('#guess-list').hidden=round.revealed;$('#chart').hidden=!round.revealed;$('#finding').hidden=!round.revealed;
  $('#reveal').hidden=round.revealed;$('#try-again').hidden=!round.revealed;
  $('#chart-readout').textContent='';
  const featured=foodById(round.order[0]);showFeature(featured,round.revealed);
  $('#ranking-source').textContent='Source: USDA FoodData Central, selected SR Legacy and FNDDS records. Accessed November 29, 2026. Nine foods in each group; exact records and field-specific sources below.';
  $('#shrimp-source').hidden=category!=='Protein';
  const table=document.createElement('table');table.innerHTML='<thead><tr><th>Food / source record</th><th>kcal</th><th>Protein (g)</th><th>Fiber (g)</th></tr></thead>';
  const caption=table.createCaption();caption.textContent='Values per 100 g edible portion';
  const body=table.createTBody();
  dataset.groups[category].foods.forEach(food=>{const row=body.insertRow();const cell=row.insertCell();const a=document.createElement('a');a.href=food.source_url;a.target='_blank';a.rel='noopener';a.textContent=food.preparation;cell.append(a);for(const key of ['energy_kcal_per_100g','protein_g_per_100g','fiber_g_per_100g'])row.insertCell().textContent=fmt(food[key]);});
  $('#data-table').replaceChildren(table);
  if(round.revealed)drawChart();else renderGuess();
}
function showFeature(food,revealed) {
  $('#rank-food-image').src=food.sticker;$('#rank-food-image').alt=name(food);
  $('#feature-caption').textContent=revealed?`${name(food)} · ${fmt(nutrient(food))} g ${metric()} / 100 g`:name(food);
}
function drawChart() {
  const m=metric(),group=dataset.groups[category].foods;
  const sorted=group.filter(food=>Number.isFinite(nutrient(food))).slice().sort((a,b)=>nutrient(b)-nutrient(a));
  const rank=food=>1+sorted.filter(other=>nutrient(other)>nutrient(food)).length;
  const compact=window.matchMedia('(max-width:650px)').matches;
  const max=d3.max(sorted,nutrient)||1,width=compact?Math.max(260,$('#chart').clientWidth):700,left=compact?40:260,right=58,top=25,bottom=55,rowHeight=compact?98:75,height=top+sorted.length*rowHeight+bottom;
  const x=d3.scaleLinear().domain([0,max]).nice().range([left,width-right]);
  const root=d3.select('#chart');root.selectAll('*').remove();
  const svg=root.append('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`${category}: ${m} grams per 100 g of food, highest to lowest`);
  svg.append('title').text(`${m[0].toUpperCase()+m.slice(1)} per 100 g of food`);
  svg.append('g').attr('class','chart-axis').attr('transform',`translate(0,${height-bottom})`).call(d3.axisBottom(x).ticks(4).tickSize(-(height-bottom-top)));
  svg.append('text').attr('x',(left+width-right)/2).attr('y',height-8).attr('text-anchor','middle').attr('class','chart-label').text(`${m[0].toUpperCase()+m.slice(1)} (g) per 100 g of food`);
  function detail(event,food){showFeature(food,true);$('#chart-readout').textContent=`${name(food)}: ${fmt(nutrient(food))} g ${m}; ${fmt(food.energy_kcal_per_100g)} kcal per 100 g. Actual rank ${rank(food)}; your position ${current().order.indexOf(food.id)+1}.` ;}
  const rows=svg.selectAll('.food-row').data(sorted,food=>food.id).join('g').attr('class','food-row').attr('transform',(_,i)=>`translate(0,${top+i*rowHeight})`).attr('tabindex',0).attr('role','button').attr('aria-label',food=>`${name(food)}: rank ${rank(food)}, ${fmt(nutrient(food))} grams ${m} per 100 grams. Your position ${current().order.indexOf(food.id)+1}. Show details.`).on('mouseenter focus click',detail).on('keydown',(event,food)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();detail(event,food);}});
  rows.append('rect').attr('class','row-hit').attr('width',width).attr('height',rowHeight-4).attr('fill','transparent');
  rows.append('text').attr('x',4).attr('y',compact?64:33).attr('class','chart-label').text(food=>rank(food));
  rows.append('image').attr('href',food=>food.sticker).attr('x',compact?4:26).attr('y',1).attr('width',compact?34:60).attr('height',compact?34:58);
  rows.append('text').attr('x',compact?47:98).attr('y',compact?14:24).attr('class','chart-label').text(name);
  rows.append('text').attr('x',compact?47:98).attr('y',compact?32:44).attr('class','guess-label').text(food=>`Your position: ${current().order.indexOf(food.id)+1}`);
  const bars=rows.append('rect').attr('x',left).attr('y',compact?50:19).attr('height',18).attr('rx',2).attr('fill','#bc3d29').attr('width',0);
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)bars.attr('width',food=>x(nutrient(food))-left);
  else bars.transition().duration(550).attr('width',food=>x(nutrient(food))-left);
  rows.append('text').attr('x',food=>x(nutrient(food))+10).attr('y',compact?64:33).attr('class','chart-label').text(food=>fmt(nutrient(food)));
  const ties=[...new Set(sorted.map(nutrient))].map(value=>sorted.filter(food=>nutrient(food)===value)).filter(group=>group.length>1);
  const tieNote=ties.map(group=>`${group.map(name).join(' and ')} share rank ${rank(group[0])} at ${fmt(nutrient(group[0]))} g. `).join('');
  $('#finding-text').textContent=`${name(sorted[0])} leads these nine foods with ${fmt(nutrient(sorted[0]))} g of ${m} per 100 g. ${tieNote}${category==='Staples'?'Dry grains and fresh roots contain different amounts of water, so this is not a comparison of cooked servings. ':''}This ranks one nutrient, not overall healthfulness.`;
  showFeature(sorted[0],true);
}
$$('[data-category]').forEach(button=>button.onclick=()=>{if(dataset){category=button.dataset.category;renderRank();}});
$('#reveal').onclick=()=>{if(dataset){current().revealed=true;renderRank();$('#chart-readout').textContent='Data revealed. The same nine foods are now ordered by reported nutrient content.';$('#rank-panel').scrollIntoView({block:'start',behavior:'instant'});}};
$('#try-again').onclick=()=>{current().revealed=false;renderRank();};
fetch('data/chapter-02.json').then(response=>{if(!response.ok)throw Error('Dataset unavailable');return response.json();}).then(data=>{
  if(!window.d3)throw Error('Chart library unavailable');
  dataset=data;const categories=Object.keys(data.groups);const byGroup=categories.map(cat=>data.groups[cat].foods);
  // Interleave groups so the counter does not disclose the reference classification.
  foods=Array.from({length:9},(_,i)=>byGroup.map((group,j)=>group[(i*4+j*2)%9])).flat();
  if(foods.length!==27||new Set(foods.map(food=>food.id)).size!==27)throw Error('Incomplete food collection');
  categories.forEach(cat=>{const group=data.groups[cat].foods;rounds[cat]={order:[...group].sort((a,b)=>name(a).localeCompare(name(b))).map(food=>food.id),revealed:false};});
  $('#load-status').hidden=true;$('#sort-panel').hidden=false;$('#step-rank').disabled=false;renderSort();
}).catch(error=>{$('#load-status').textContent='The ingredients could not load. Please refresh to try again.';console.error(error);});

let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(dataset&&!$('#rank-panel').hidden&&current().revealed)drawChart();},150);});
