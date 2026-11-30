/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let distributionRevealed=false,revealMotion=false;
let profileAll=false, profileSelected=[], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function rankGroup(){return dataset.groups[category].foods;}
let dotsPaused=false,predictionStep='energy',nutrientVisited=false;
const stateKeys=['order','positions','estimates','confirmed','adjusted'];
function saveStep(){Object.values(rounds).forEach(r=>stateKeys.forEach(k=>r.steps[predictionStep][k]=r[k]));}
function switchStep(step){saveStep();predictionStep=step;if(step==='nutrient')nutrientVisited=true;Object.values(rounds).forEach(r=>{stateKeys.forEach(k=>r[k]=r.steps[step][k]);r.selected=r.order[0];});renderRank();}
function energyReady(){return Object.values(rounds).every(r=>r.steps.energy.confirmed);}
function allReady(){return Object.values(rounds).every(r=>r.steps.energy.confirmed&&r.steps.nutrient.confirmed);}

function initRankStory(){
  profileAll=true;Object.values(rounds).forEach(r=>{r.steps={};for(const step of ['energy','nutrient']){const state={order:d3.shuffle([...r.order]),confirmed:false,adjusted:false};state.positions=Object.fromEntries(state.order.map((id,i)=>[id,30+i*64]));syncPositionEstimates(state);r.steps[step]=state;}stateKeys.forEach(k=>r[k]=r.steps.energy[k]);r.revealed=false;r.selected=r.order[0];});
  $('#step-energy').onclick=()=>switchStep('energy');
  $('#step-nutrient').onclick=()=>{if(energyReady())switchStep('nutrient');};
  $('#next-step').onclick=()=>{if(energyReady())switchStep('nutrient');$('#step-energy').scrollIntoView({block:'start',behavior:reduceMotion()?'instant':'smooth'});};
  $('#reveal-all').onclick=()=>{saveStep();if(!allReady())return;distributionRevealed=true;Object.values(rounds).forEach(r=>{r.revealed=true;r.snapshot={energy:{...r.steps.energy.estimates},nutrient:{...r.steps.nutrient.estimates}};});revealMotion=true;renderRank();revealMotion=false;};
  $('#edit-estimates').onclick=()=>{distributionRevealed=false;Object.values(rounds).forEach(r=>{r.revealed=false;});switchStep('energy');};
  $('#all-foods').onclick=()=>{profileAll=!profileAll;profileRanges={};profileSelected=profileSelected.filter(id=>profileFoods().some(f=>f.id===id));drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
  $('#motion-toggle').onclick=()=>{dotsPaused=!dotsPaused;$('#rank-chart').classList.toggle('motion-paused',dotsPaused);$('#motion-toggle').textContent=dotsPaused?'Resume dot motion':'Pause dot motion';$('#motion-toggle').setAttribute('aria-pressed',String(dotsPaused));};
}
function renderRank(){
  const host=$('#rank-chart');host.innerHTML=Object.keys(dataset.groups).map(cat=>`<section class="rank-pair" data-pair="${cat}"><aside class="prediction-column"><h3>${cat}</h3><p>More ${predictionStep==='energy'?'calories':dataset.groups[cat].metric} at the top. Drag closer or farther apart.</p><ol class="free-rank-board" id="prediction-${cat}" aria-label="${cat} free-position ranking"></ol><label class="confirm-estimate"><input type="checkbox" data-confirm="${cat}" ${rounds[cat].confirmed?'checked':''} ${distributionRevealed?'disabled':''}> These gaps represent my estimate</label><p class="estimate-note" id="estimate-note-${cat}"></p></aside><figure class="swarm-figure"><h3>${cat}: ${distributionRevealed?'estimate vs actual':predictionStep==='energy'?'guess the calories':'guess the '+dataset.groups[cat].metric}</h3><p>${distributionRevealed?'Hollow = your estimate · filled = actual':predictionStep==='energy'?(nutrientVisited?'Horizontal = your calorie estimate · height = your saved nutrient estimate':'Horizontal position = your calorie estimate · height comes next'):'Horizontal = your calorie estimate · height = your nutrient estimate'}</p><div class="named-swarm" id="swarm-${cat}"></div><figcaption>${distributionRevealed?'Hollow dots preserve both of your estimates; filled dots show actual indices. Each dot represents 5 nutrient-index points (rounded); exact indices and per-100 g values appear on selection. Each group and series is normalized separately.':`${predictionStep==='energy'?(nutrientVisited?'Drag to change calorie positions; your nutrient heights are preserved. Each dot represents 5 estimated nutrient-index points (rounded).':'Drag to set calorie positions. Nutrient heights are not guessed yet.'):'Your calorie positions stay fixed while you shape nutrient heights. Each dot represents 5 estimated nutrient-index points (rounded).'} Highest estimate in each group = 100. No answers are shown.`}</figcaption></figure></section>`).join('');
  const active=category;Object.keys(dataset.groups).forEach(cat=>{category=cat;renderPrediction();});category=active;
  if(!profileSelected.length)profileSelected=[current().selected];
  $$('[data-confirm]').forEach(box=>box.onchange=()=>{rounds[box.dataset.confirm].confirmed=box.checked;saveStep();updateRevealControls();});
  $('#food-comparison').hidden=!distributionRevealed;$('.details').hidden=!distributionRevealed;
  drawRankChart();if(distributionRevealed){drawComparison();renderSourceTable();}else{$('#data-table').replaceChildren();$('#ranking-source').textContent='Prediction stage: all positions and indices come from your estimates. Actual values and source records appear after Reveal.';}
  updateRevealControls();
}
function updateRevealControls(){
  saveStep();const count=Object.values(rounds).filter(r=>r.confirmed).length;
  $('#step-energy').setAttribute('aria-pressed',String(predictionStep==='energy'));$('#step-nutrient').setAttribute('aria-pressed',String(predictionStep==='nutrient'));
  $('#step-nutrient').disabled=!energyReady();$('#next-step').disabled=!energyReady();$('#next-step').hidden=distributionRevealed||predictionStep!=='energy';
  $('#reveal-all').disabled=!allReady();$('#reveal-all').hidden=distributionRevealed||predictionStep==='energy';$('#edit-estimates').hidden=!distributionRevealed;
  $('#step-instruction').textContent=distributionRevealed?'Results revealed':predictionStep==='energy'?'First: set left-to-right positions.':'Next: set stack heights. Your calorie guesses are saved.';
  $('#reveal-status').textContent=distributionRevealed?'Both predictions are frozen for comparison.':`${count} of 3 ${predictionStep==='energy'?'calorie':'nutrient'} estimates confirmed. No true values are shown before Reveal.`;
  Object.entries(rounds).forEach(([cat,r])=>{$('#estimate-note-'+cat).textContent=r.adjusted?'Your edited positions':r.confirmed?'Starting gaps accepted as your estimate':'Untouched starting gaps — adjust or explicitly accept.';});
}
function selectFood(id){category=foodById(id).category;current().selected=id;profileSelected=[id];renderPrediction();drawRankChart();if(distributionRevealed)drawComparison();}
const boardTop=30,boardBottom=570,boardZero=600;
function syncPositionEstimates(r){
  r.order.sort((a,b)=>r.positions[a]-r.positions[b]);
  const reference=boardZero-r.positions[r.order[0]];
  r.estimates=Object.fromEntries(r.order.map(id=>[id,Math.round((boardZero-r.positions[id])/reference*10000)/100]));
}
function moveFoodPosition(cat,id,y){
  if(distributionRevealed)return;
  const r=rounds[cat];category=cat;r.positions[id]=Math.max(boardTop,Math.min(boardBottom,y));r.selected=id;r.adjusted=true;r.confirmed=false;syncPositionEstimates(r);
  document.querySelector(`[data-confirm="${cat}"]`).checked=false;
  positionFoodElements(cat);saveStep();drawRankChart();updateRevealControls();
  $('#chart-readout').textContent=`${name(foodById(id))}: your rank ${r.order.indexOf(id)+1}. Spacing saved at this position.`;
}
function positionFoodElements(cat){
  const r=rounds[cat],list=$('#prediction-'+cat),placed=[];
  r.order.forEach((id,i)=>{
    const el=list.querySelector(`[data-rank-food="${id}"]`);if(!el)return;
    const y=r.positions[id];let lane=0;while(placed.some(p=>p.lane===lane&&Math.abs(p.y-y)<48))lane++;
    placed.push({lane,y});el.style.top=`${y-23}px`;el.style.left=`${lane*155}px`;
    el.querySelector('.rank-index').textContent=i+1;el.classList.toggle('active',id===r.selected);
    el.setAttribute('aria-label',`${name(foodById(id))}, predicted rank ${i+1}. Arrow keys move freely; Shift moves farther.`);
  });
}
function renderPrediction(){
  const cat=category,r=rounds[cat],list=$('#prediction-'+cat);list.replaceChildren();
  r.order.forEach(id=>{
    const food=foodById(id),li=document.createElement('li');li.className='prediction-row free-food';li.dataset.rankFood=id;li.tabIndex=0;li.setAttribute('role','button');
    li.innerHTML=`<span class="rank-index"></span><img src="${food.sticker}" alt="" draggable="false"><span class="food-name">${name(food)}</span>`;
    li.onclick=()=>{if(!rankingDrag)selectFood(id);};
    li.onkeydown=e=>{if(distributionRevealed)return;if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();moveFoodPosition(cat,id,e.key==='Home'?boardTop:e.key==='End'?boardBottom:r.positions[id]+(e.key==='ArrowUp'?-1:1)*(e.shiftKey?24:4));}else if(e.key==='Enter')selectFood(id);};
    li.onpointerdown=e=>{
      if(distributionRevealed||e.button!==0)return;e.preventDefault();category=cat;
      const startY=e.clientY,originalY=r.positions[id];let moved=false;
      r.selected=id;positionFoodElements(cat);drawRankChart();li.setPointerCapture(e.pointerId);
      li.onpointermove=ev=>{if(ev.pointerId!==e.pointerId)return;const delta=ev.clientY-startY;if(!moved&&Math.abs(delta)<3)return;moved=true;rankingDrag=true;li.classList.add('drag-active');$('#rank-chart').classList.add('is-ranking');moveFoodPosition(cat,id,originalY+delta);};
      const finish=ev=>{if(ev.pointerId!==e.pointerId)return;li.onpointermove=null;li.onpointerup=null;li.onpointercancel=null;if(li.hasPointerCapture(e.pointerId))li.releasePointerCapture(e.pointerId);
        if(ev.type==='pointercancel'&&moved)moveFoodPosition(cat,id,originalY);
        li.classList.remove('drag-active');$('#rank-chart').classList.remove('is-ranking');positionFoodElements(cat);drawRankChart();setTimeout(()=>rankingDrag=false,0);
      };li.onpointerup=finish;li.onpointercancel=finish;
    };list.append(li);
  });positionFoodElements(cat);
}
function drawRankChart(){
  if(!dataset)return;
  Object.entries(dataset.groups).forEach(([cat,group])=>{
    const host=$('#swarm-'+cat);if(!host)return;
    const r=rounds[cat],width=Math.max(760,host.clientWidth),height=630,base=360,top=105;
    const energy=r.steps.energy.estimates,nutrients=r.steps.nutrient.estimates;
    const nutrientKey=group.metric+'_g_per_100g',maxEnergy=d3.max(group.foods,f=>f.energy_kcal_per_100g),maxNutrient=d3.max(group.foods,f=>f[nutrientKey]);
    const actualX=f=>f.energy_kcal_per_100g/maxEnergy*100,actualY=f=>f[nutrientKey]/maxNutrient*100;
    const ex=f=>distributionRevealed?actualX(f):energy[f.id],ny=f=>distributionRevealed?actualY(f):nutrients[f.id];
    const hasHeight=distributionRevealed||predictionStep==='nutrient'||nutrientVisited;
    const x=d3.scaleLinear().domain([0,100]).range([70,width-65]),y=d3.scaleLinear().domain([0,100]).range([base,top]);
    const svg=d3.select(host).selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`${cat}: ${distributionRevealed?'actual and predicted':'predicted'} calorie index horizontally, ${group.metric} index vertically.`);svg.selectAll('*').remove();
    svg.append('g').attr('class','distribution-axis').attr('transform',`translate(0,${base})`).call(d3.axisBottom(x).ticks(5));
    if(hasHeight)svg.append('g').attr('class','distribution-axis').attr('transform','translate(70,0)').call(d3.axisLeft(y).ticks(5));
    svg.append('text').attr('class','distribution-unit').attr('x',70).attr('y',55).text(hasHeight?`${group.metric[0].toUpperCase()+group.metric.slice(1)} index · each dot = 5 points`:'Nutrient height: not estimated yet');
    svg.append('text').attr('class','distribution-unit').attr('x',width/2).attr('y',408).attr('text-anchor','middle').text('Calorie index · highest in each series = 100');
    if(hasHeight)svg.append('g').selectAll('line').data([20,40,60,80,100]).join('line').attr('x1',70).attr('x2',width-65).attr('y1',y).attr('y2',y).attr('stroke','#edf0f2');
    const ordered=[...group.foods].sort((a,b)=>ex(a)-ex(b)),labels=new Map();
    [0,1].forEach(side=>{const items=ordered.filter((_,i)=>i%2===side),xs=items.map(f=>x(ex(f))),gap=136;for(let i=1;i<xs.length;i++)xs[i]=Math.max(xs[i],xs[i-1]+gap);if(xs.at(-1)>width-72){xs[xs.length-1]=width-72;for(let i=xs.length-2;i>=0;i--)xs[i]=Math.min(xs[i],xs[i+1]-gap);}items.forEach((f,i)=>labels.set(f.id,{x:Math.max(72,xs[i]),y:side?505:450}));});
    const detail=svg.append('g').attr('transform','translate(70,580)');
    const show=f=>{detail.selectAll('*').remove();detail.append('text').attr('font-size',13).text(distributionRevealed?`${name(f)} · ${fmt(f.energy_kcal_per_100g)} kcal · ${fmt(f[nutrientKey])} g ${group.metric} / 100 g`:`${name(f)} · estimated calorie index ${energy[f.id]}${hasHeight?' · '+group.metric+' index '+nutrients[f.id]:''}`);if(distributionRevealed)detail.append('text').attr('y',23).attr('font-size',12).text(`Calorie index ${r.snapshot.energy[f.id]} → ${fmt(actualX(f))}  |  ${group.metric} index ${r.snapshot.nutrient[f.id]} → ${fmt(actualY(f))}`);};show(foodById(r.selected));
    const groups=svg.append('g').selectAll('g').data(group.foods).join('g').attr('class','stack-food').attr('role','button').attr('tabindex',0).attr('aria-label',f=>`${name(f)}, ${distributionRevealed?'actual':'estimated'} calorie index ${fmt(ex(f))}${hasHeight?', '+group.metric+' index '+fmt(ny(f)):''}`).on('mouseenter',function(_,f){show(f);d3.select(this).raise();}).on('mouseleave',()=>show(foodById(r.selected))).on('focus',(_,f)=>show(f)).on('click',(_,f)=>selectFood(f.id)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectFood(f.id);}});
    groups.each(function(f){
      const g=d3.select(this),active=f.id===r.selected,color=active?'#b43c2a':'#526c80',count=Math.round(ny(f)/5),oldCount=distributionRevealed?Math.round(r.snapshot.nutrient[f.id]/5):0;
      const circleY=j=>y((j+1)*5);
      if(distributionRevealed){g.append('line').attr('class','estimate-shift').attr('x1',x(r.snapshot.energy[f.id])).attr('y1',y(r.snapshot.nutrient[f.id])).attr('x2',x(actualX(f))).attr('y2',y(actualY(f))).attr('stroke','#c5cbd1').attr('stroke-dasharray','3 4');g.selectAll('.estimate-ghost').data(d3.range(oldCount)).join('circle').attr('class','estimate-ghost').attr('cx',x(r.snapshot.energy[f.id])).attr('cy',circleY).attr('r',3.5).attr('fill','none').attr('stroke','#afb9c2').attr('opacity',active?1:.5);}
      if(hasHeight){const dots=g.selectAll('.stack-dot').data(d3.range(count)).join('circle').attr('class','stack-dot').attr('cx',x(ex(f))).attr('cy',circleY).attr('r',4.3).attr('fill',color).attr('opacity',active?1:.65);if(revealMotion&&!reduceMotion())dots.attr('cx',x(r.snapshot.energy[f.id])).attr('cy',j=>circleY(Math.min(j,Math.max(0,oldCount-1)))).attr('opacity',0.2).transition().duration(1100).attr('cx',x(actualX(f))).attr('cy',circleY).attr('opacity',active?1:.65);}
      g.append('circle').attr('class','stack-anchor').attr('cx',x(ex(f))).attr('cy',base).attr('r',4).attr('fill',hasHeight?'#fff':color).attr('stroke',color);
      // Exact-value endpoint avoids implying rounded dot counts are precise measurements.
      if(hasHeight)g.append('line').attr('x1',x(ex(f))-6).attr('x2',x(ex(f))+6).attr('y1',y(ny(f))).attr('y2',y(ny(f))).attr('stroke',color).attr('stroke-width',1.5);
      const label=labels.get(f.id);g.append('path').attr('d',`M${x(ex(f))},${base+5} L${label.x},${label.y-12}`).attr('stroke',active?'#b43c2a':'#d3d9df').attr('fill','none');
      const text=g.append('text').attr('class','food-direct-label').attr('x',label.x).attr('y',label.y).attr('text-anchor','middle').attr('font-weight',active?700:400);const words=name(f).split(' ');let first='',second='';words.forEach(w=>{if(!second&&(first+' '+w).length<18)first+=(first?' ':'')+w;else second+=(second?' ':'')+w;});text.append('tspan').text(first);if(second)text.append('tspan').attr('x',label.x).attr('dy',16).text(second);
    });
  });
}
function profileFoods(){return profileAll?foods:rankGroup();}
function passes(food){return Object.entries(profileRanges).every(([key,range])=>Number.isFinite(food[key])&&food[key]>=range[0]-1e-8&&food[key]<=range[1]+1e-8);}
function toggleProfile(id){if(profileSelected.includes(id)){if(profileSelected.length>1)profileSelected=profileSelected.filter(x=>x!==id);}else{profileSelected=[...profileSelected.slice(-1),id];}drawComparison();}
function drawComparison(){
  if(!distributionRevealed)return;
  const group=profileFoods(),width=1050,height=470,top=85,bottom=385;
  $('#all-foods').textContent=profileAll?`Show ${category} only`:'Explore all 27 foods';$('#all-foods').setAttribute('aria-pressed',String(profileAll));
  const x=d3.scalePoint().domain(profileKeys.map(k=>k[1])).range([60,width-75]);
  // Domains remain fixed across group filtering and selection, using all 27 records.
  const scales=Object.fromEntries(profileKeys.map(([,key])=>[key,d3.scaleLinear().domain([0,d3.max(foods,f=>f[key])||1]).nice().range([bottom,top])]));
  const host=d3.select('#nutrition-comparison');host.selectAll('*').remove();const svg=host.append('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label','Nutrient profiles per 100 g. Five independent zero-based axes.');
  const line=d3.line().defined(d=>Number.isFinite(d[1]));
  const paths=svg.append('g').selectAll('path').data(group).join('path').attr('class','profile-line').attr('d',f=>line(profileKeys.map(([,key])=>[x(key),Number.isFinite(f[key])?scales[key](f[key]):NaN]))).on('mouseenter',(_,f)=>{profileHover=f.id;paint();}).on('mouseleave',()=>{profileHover=null;paint();}).on('click',(_,f)=>toggleProfile(f.id));
  profileKeys.forEach(([label,key,unit])=>{
    const axis=svg.append('g').attr('class','parallel-axis').attr('transform',`translate(${x(key)},0)`);axis.call(d3.axisLeft(scales[key]).ticks(4).tickSize(5));
    axis.append('text').attr('class','axis-name').attr('y',30).attr('text-anchor','middle').text(label);axis.append('text').attr('class','axis-unit').attr('y',50).attr('text-anchor','middle').text(`${unit} / 100 g`);
    const brush=d3.brushY().extent([[-16,top],[16,bottom]]).on('brush end',event=>{if(!event.sourceEvent)return;if(event.selection)profileRanges[key]=event.selection.map(scales[key].invert).sort((a,b)=>a-b);else delete profileRanges[key];paint();});
    const bg=axis.append('g').attr('class','parallel-brush').attr('tabindex',0).attr('role','group').attr('aria-label',`${label} range filter. Drag vertically; Escape clears this range.`).call(brush).on('keydown',e=>{if(e.key==='Escape'){delete profileRanges[key];bg.call(brush.move,null);paint();}});
    if(profileRanges[key])bg.call(brush.move,profileRanges[key].map(scales[key]).sort((a,b)=>a-b));
  });
  const detail=svg.append('g').attr('pointer-events','none');
  const rack=$('#profile-stickers');rack.replaceChildren();group.forEach(f=>{const b=document.createElement('button');b.className='profile-sticker';b.dataset.profileFood=f.id;b.innerHTML=`<span>${name(f)}</span>`;b.onclick=()=>toggleProfile(f.id);rack.append(b);});
  function paint(){
    paths.attr('stroke',f=>profileColors[profileSelected.indexOf(f.id)]||'#6a8263').attr('stroke-width',f=>profileSelected.includes(f.id)||profileHover===f.id?3:1.4).attr('opacity',f=>!passes(f)?.05:profileSelected.includes(f.id)||profileHover===f.id?1:.18);
    paths.filter(f=>profileSelected.includes(f.id)||profileHover===f.id).raise();detail.selectAll('*').remove();
    const display=profileHover?[profileHover]:profileSelected;
    display.forEach((id,series)=>{const f=foodById(id);if(!f||!group.some(g=>g.id===id)||!passes(f))return;const color=profileColors[profileSelected.indexOf(id)]||'#374936';profileKeys.forEach(([,key,unit])=>{if(!Number.isFinite(f[key]))return;detail.append('circle').attr('cx',x(key)).attr('cy',scales[key](f[key])).attr('r',4).attr('fill',color);detail.append('text').attr('class','profile-value').attr('x',x(key)+9).attr('y',scales[key](f[key])+(series?18:-10)).attr('fill',color).text(`${fmt(f[key])} ${unit}`);});});
    $('#filter-count').textContent=`${group.filter(passes).length} of ${group.length} foods in range`;
    $$('#profile-stickers button').forEach(b=>{const i=profileSelected.indexOf(b.dataset.profileFood);b.setAttribute('aria-pressed',String(i>=0));b.style.setProperty('--food-color',profileColors[i]||'#374936');b.classList.toggle('excluded',!passes(foodById(b.dataset.profileFood)));});
    $('#profile-legend').replaceChildren(...profileSelected.map((id,i)=>{const s=document.createElement('span');s.className='legend-item';s.style.setProperty('--food-color',profileColors[i]);s.textContent=name(foodById(id))+(passes(foodById(id))?'':' · outside range');return s;}));
  }
  paint();
}
function renderSourceTable(){
  $('#ranking-source').textContent='Source: USDA FoodData Central, selected SR Legacy and FNDDS records. Accessed November 29, 2026. All nutrient values refer to 100 g edible portion. Your prediction is entered on this page and is not a population survey.';
  $('#shrimp-source').hidden=false;
  const table=document.createElement('table');table.innerHTML='<caption>Selected food records · values per 100 g edible portion</caption><thead><tr><th>Food / source record</th><th>kcal</th><th>Protein (g)</th><th>Fiber (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr></thead>';
  const body=table.createTBody();foods.forEach(food=>{const row=body.insertRow(),cell=row.insertCell(),a=document.createElement('a');a.href=food.source_url;a.target='_blank';a.rel='noopener';a.textContent=food.preparation;cell.append(a);for(const key of ['energy_kcal_per_100g','protein_g_per_100g','fiber_g_per_100g','carbohydrate_g_per_100g','fat_g_per_100g'])row.insertCell().textContent=fmt(food[key]);});$('#data-table').replaceChildren(table);
}
