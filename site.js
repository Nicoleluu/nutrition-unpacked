const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const foods = [
  {id:'chicken-breast',name:'Chicken breast',group:'Protein foods'},
  {id:'sweet-potato',name:'Sweet potato',group:'Staples'},
  {id:'broccoli',name:'Broccoli',group:'Vegetables'}
];
let placements={}, selected=null, checked=false, dragged=false;
function renderSort(){
  $('#food-rack').replaceChildren();
  foods.filter(f=>!placements[f.id]).forEach(f=>{
    const b=document.createElement('button'); b.className='food-token'; b.dataset.food=f.id;
    b.setAttribute('aria-pressed',String(selected===f.id));
    b.innerHTML=`<img class="sticker" src="assets/food/${f.id}.png" alt=""><span>${f.name}</span>`;
    b.onclick=()=>{if(dragged)return;selected=f.id;renderSort();$('#sort-status').textContent=`${f.name} selected. Choose a tray.`;};
    b.onpointerdown=e=>startDrag(e,f,b); $('#food-rack').append(b);
  });
  $$('.tray').forEach(t=>{const fs=foods.filter(f=>placements[f.id]===t.dataset.group);t.classList.toggle('filled',!!fs.length);t.querySelector('.tray-foods').innerHTML=fs.map(f=>`<img class="sticker" src="assets/food/${f.id}.png" alt="${f.name}">`).join('');});
  $('#check-sort').disabled=Object.keys(placements).length!==3;$('#check-sort').hidden=checked;$('#continue').hidden=!checked;
}
function assign(id,group){placements[id]=group;selected=null;checked=false;renderSort();$('#sort-status').textContent=`${Object.keys(placements).length} of 3 ingredients placed. Click a filled tray to pick up its first ingredient.`;}
function startDrag(e,f,b){
  if(e.button!==0)return;const start={x:e.clientX,y:e.clientY};let ghost=null;
  function move(ev){if(!ghost&&Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>8){dragged=true;ghost=b.cloneNode(true);ghost.classList.add('dragging');ghost.style.width='160px';document.body.append(ghost);}if(ghost){ev.preventDefault();ghost.style.left=(ev.clientX-80)+'px';ghost.style.top=(ev.clientY-70)+'px';const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.tray');$$('.tray').forEach(x=>x.classList.toggle('target',x===t));}}
  function end(ev){if(ghost){const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.tray');ghost.remove();if(t&&ev.type!=='pointercancel')assign(f.id,t.dataset.group);}$$('.tray').forEach(x=>x.classList.remove('target'));document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end);setTimeout(()=>dragged=false,0);}
  document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
}
$$('.tray').forEach(t=>t.onclick=()=>{if(selected){assign(selected,t.dataset.group);}else{const f=foods.find(f=>placements[f.id]===t.dataset.group);if(f){delete placements[f.id];selected=f.id;checked=false;renderSort();$('#sort-status').textContent=`${f.name} picked up. Choose a tray.`;}}});
$('#reset-sort').onclick=()=>{placements={};selected=null;checked=false;renderSort();$('#sort-status').textContent='Three ingredients to get started.';};
$('#check-sort').onclick=()=>{const correct=foods.filter(f=>placements[f.id]===f.group).length;foods.forEach(f=>placements[f.id]=f.group);checked=true;renderSort();$('#sort-status').textContent=`${correct} of 3 matched. Shown here: the meal-planning groups. Sweet potato is a starchy staple; these groups do not mean a food contains only one nutrient.`;};
function panel(rank){$('#sort-panel').hidden=rank;$('#rank-panel').hidden=!rank;$('#step-sort').classList.toggle('active',!rank);$('#step-rank').classList.toggle('active',rank);$('#step-sort').setAttribute('aria-pressed',!rank);$('#step-rank').setAttribute('aria-pressed',rank);}
$('#step-sort').onclick=()=>panel(false);$('#step-rank').onclick=()=>panel(true);$('#continue').onclick=()=>panel(true);renderSort();
let data,category='Protein foods',metric='protein',basis='calories',guess=[],revealed=false;
const unit=()=>basis==='calories'?'100 kcal':'100 g';
const value=f=>f[`${metric}_g_per_100g`]*(basis==='calories'?100/f.energy_kcal_per_100g:1);
function resetGuess(){guess=[...data[category]].reverse();revealed=false;renderRank();}
function renderGuess(){
  const list=$('#guess-list');list.replaceChildren();
  guess.forEach((f,i)=>{const li=document.createElement('li');li.draggable=true;li.innerHTML=`<span>${f.food}</span><div class="move-controls"><button aria-label="Move ${f.food} up" ${i===0?'disabled':''}>↑</button><button aria-label="Move ${f.food} down" ${i===guess.length-1?'disabled':''}>↓</button></div>`;
    li.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{const k=i+(j?1:-1);[guess[i],guess[k]]=[guess[k],guess[i]];renderGuess();$('#guess-list').children[k].querySelectorAll('button')[j].focus();});
    li.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i));li.ondragover=e=>e.preventDefault();li.ondrop=e=>{e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain'));if(!Number.isInteger(from)||from<0||from>=guess.length)return;const [f]=guess.splice(from,1);guess.splice(i,0,f);renderGuess();};list.append(li);
  });
}
function renderRank(){
  $$('.group-tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.category===category));$$('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.metric===metric));
  $('#rank-question').textContent=`Which gives you more ${metric}?`;
  $('#rank-description').textContent=`${basis==='calories'?'Same calories. Different amounts of food.':'Same weight. Different amounts of energy.'} Rank these ${category.toLowerCase()} by ${metric} per ${unit()}.`;
  const photo=foods.find(f=>f.group===category);$('#rank-food-image').src=`assets/food/${photo.id}.png`;$('#rank-food-image').alt=photo.name;
  $('#guess-list').hidden=revealed;$('#chart').hidden=!revealed;$('#finding').hidden=!revealed;$('#reveal').hidden=revealed;$('#try-again').hidden=!revealed;
  $('#board-label').textContent=revealed?`${metric[0].toUpperCase()+metric.slice(1)} per ${unit()}`:`Most ${metric}`;
  $('#board-instruction').textContent=revealed?'Hover or focus a bar for details':'Drag to reorder · or use ↑ ↓';$('#board-bottom-label').textContent=revealed?'Grams · raw / uncooked':`Least ${metric}`;$('#chart-readout').textContent='';
  $('#ranking-source').innerHTML='Source: USDA FoodData Central, SR Legacy (April 2018). Accessed November 29, 2026. Nine selected records in this preview. Exact cuts and preparations are listed below.';
  $('#data-table').innerHTML='<table><thead><tr><th>Food & source record</th><th>kcal / 100 g</th><th>Protein g / 100 g</th><th>Fiber g / 100 g</th></tr></thead><tbody>'+data[category].map(f=>`<tr><td><a href="${f.source_url}" target="_blank" rel="noopener">${f.preparation}</a></td><td>${f.energy_kcal_per_100g}</td><td>${f.protein_g_per_100g}</td><td>${f.fiber_g_per_100g}</td></tr>`).join('')+'</tbody></table>';
  if(revealed)drawChart();else renderGuess();
}
function drawChart(){
  const sorted=[...data[category]].sort((a,b)=>value(b)-value(a));const max=d3.max(sorted,value);const w=620,h=285,left=155,right=55,top=20,bottom=55;
  const x=d3.scaleLinear().domain([0,max||1]).nice().range([left,w-right]);const y=d3.scaleBand().domain(sorted.map(f=>f.food)).range([top,h-bottom]).padding(.4);
  const root=d3.select('#chart');root.selectAll('*').remove();const svg=root.append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('role','img').attr('aria-label',`${metric} in grams per ${unit()}, ${category}. ${sorted.map(f=>f.food+': '+value(f).toFixed(1)).join('; ')}`);
  svg.append('g').attr('class','chart-axis').attr('transform',`translate(0,${h-bottom})`).call(d3.axisBottom(x).ticks(4).tickSize(-(h-bottom-top))).call(g=>g.selectAll('.tick line').attr('opacity',.5));
  svg.append('text').attr('x',(left+w-right)/2).attr('y',h-8).attr('text-anchor','middle').attr('class','chart-label').text(`${metric[0].toUpperCase()+metric.slice(1)} (g) per ${unit()}`);
  const rows=svg.selectAll('.food-row').data(sorted).join('g').attr('class','food-row').attr('tabindex',0).attr('role','group').attr('aria-label',f=>`${f.food}: ${value(f).toFixed(2)} grams ${metric} per ${unit()}`).on('mouseenter focus',(_,f)=>{$('#chart-readout').textContent=`${f.food}: ${value(f).toFixed(2)} g ${metric}. ${basis==='calories'?(10000/f.energy_kcal_per_100g).toFixed(0)+' g of food supplies 100 kcal.':f.energy_kcal_per_100g+' kcal per 100 g of food.'}`;});
  rows.append('text').attr('x',left-14).attr('y',f=>y(f.food)+y.bandwidth()/2-2).attr('text-anchor','end').attr('class','chart-label').text(f=>f.food);
  rows.append('text').attr('x',left-14).attr('y',f=>y(f.food)+y.bandwidth()/2+14).attr('text-anchor','end').attr('fill','#626b70').attr('font-size',10).text(f=>`Your guess: #${guess.findIndex(g=>g.food===f.food)+1}`);
  rows.append('rect').attr('x',left).attr('y',f=>y(f.food)+y.bandwidth()/2-8).attr('height',16).attr('rx',3).attr('fill','#52758b').attr('width',f=>Math.max(0,x(value(f))-left));
  rows.append('circle').attr('cx',f=>x(value(f))).attr('cy',f=>y(f.food)+y.bandwidth()/2).attr('r',4).attr('fill','#34586e');
  rows.append('text').attr('x',f=>x(value(f))+10).attr('y',f=>y(f.food)+y.bandwidth()/2+4).attr('class','chart-label').text(f=>value(f).toFixed(1));
  $('#finding-text').textContent=max===0?'All three selected foods contain 0 g of fiber in these records, so they are tied. A useful protein source is not automatically a fiber source.':`${sorted[0].food} leads this selection with ${value(sorted[0]).toFixed(1)} g of ${metric} per ${unit()}. Try switching the comparison basis. This is a nutrient ranking, not an overall health score or a recommended serving size.`;
}
$$('[data-category]').forEach(b=>b.onclick=()=>{if(!data)return;category=b.dataset.category;metric=category==='Protein foods'?'protein':'fiber';resetGuess();});
$$('[data-metric]').forEach(b=>b.onclick=()=>{if(!data)return;metric=b.dataset.metric;renderRank();});$('#basis').onchange=e=>{basis=e.target.value;if(data)renderRank();};
$('#reveal').onclick=()=>{if(!data)return;revealed=true;renderRank();};$('#try-again').onclick=()=>resetGuess();
fetch('data/ranking-preview.json').then(r=>{if(!r.ok)throw Error('Could not load data');return r.json();}).then(d=>{data=d;resetGuess();}).catch(()=>{$('#ranking-source').textContent='The dataset could not be loaded. Please refresh to try again.';$('#reveal').disabled=true;});
