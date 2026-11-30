/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let distributionRevealed=false,revealMotion=false;
let profileAll=false, profileSelected=[], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function rankGroup(){return dataset.groups[category].foods;}
let dotsPaused=false;
function initRankStory(){
  profileAll=true;Object.values(rounds).forEach(r=>{r.steps={};for(const step of ['energy','nutrient']){const state={order:d3.shuffle([...r.order]),confirmed:false,adjusted:false};state.positions=Object.fromEntries(state.order.map((id,i)=>[id,30+i*64]));syncPositionEstimates(state);r.steps[step]=state;}r.revealed=false;r.selected=r.steps.energy.order[0];});
  $('#reveal-all').onclick=()=>{distributionRevealed=true;Object.values(rounds).forEach(r=>{r.revealed=true;r.snapshot={energy:{...r.steps.energy.estimates},nutrient:{...r.steps.nutrient.estimates}};});revealMotion=true;renderRank();revealMotion=false;};
  $('#edit-estimates').onclick=()=>{distributionRevealed=false;Object.values(rounds).forEach(r=>r.revealed=false);renderRank();};
  $('#all-foods').onclick=()=>{profileAll=!profileAll;profileRanges={};profileSelected=profileSelected.filter(id=>profileFoods().some(f=>f.id===id));drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
  $('#motion-toggle').onclick=()=>{dotsPaused=!dotsPaused;$('#rank-chart').classList.toggle('motion-paused',dotsPaused);$('#motion-toggle').textContent=dotsPaused?'Resume dot motion':'Pause dot motion';$('#motion-toggle').setAttribute('aria-pressed',String(dotsPaused));};
}
const categoryOrder=['Protein','Vegetables','Staples'];
const compactWorkspace=()=>window.matchMedia('(min-width:1200px)').matches;
function renderRank(){
  const host=$('#rank-chart');host.innerHTML=categoryOrder.map(cat=>`<section class="rank-pair" data-pair="${cat}"><aside class="prediction-column"><h3>${cat}</h3><p>Drag either column. Higher means more per 100 g; gaps set the difference.</p><div class="dual-rankings">${['energy','nutrient'].map(step=>`<div><h4>${step==='energy'?'Calories':dataset.groups[cat].metric==='protein'?'Protein':'Fiber'}</h4><small>${step==='energy'?'kcal':'g'} / 100 g</small><ol class="free-rank-board" id="prediction-${cat}-${step}" aria-label="${cat} ${step} ranking"></ol></div>`).join('')}</div></aside><figure class="swarm-figure"><h3>${cat}: ${distributionRevealed?'prediction & reality':'your prediction'}</h3><p>Left to right: calories · stack height: ${dataset.groups[cat].metric}</p><div class="named-swarm" id="swarm-${cat}"></div><figcaption>${distributionRevealed?'Hollow dots = your prediction. Filled dots = measured values.':'Starting positions are arbitrary guesses. Drag to change them; no actual food values are shown.'} Each dot = ${cat==='Protein'?'1 g protein':'0.5 g fiber'} per 100 g. Counts are rounded; the short top mark shows the exact value.</figcaption></figure></section>`).join('');
  const boards=document.createElement('div');boards.className='workspace-rankings';const charts=document.createElement('div');charts.className='workspace-charts';host.querySelectorAll('.rank-pair').forEach(pair=>{boards.append(pair.querySelector('aside'));charts.append(pair.querySelector('figure'));});host.replaceChildren(boards,charts);
  const active=category;Object.keys(dataset.groups).forEach(cat=>{category=cat;renderPrediction();});category=active;
  if(!profileSelected.length)profileSelected=[current().selected];
  $('#food-comparison').hidden=!distributionRevealed;$('.details').hidden=!distributionRevealed;
  drawRankChart();if(distributionRevealed){drawComparison();renderSourceTable();}else{$('#data-table').replaceChildren();$('#ranking-source').textContent='Prediction stage: all chart values come from your estimates. Actual values and source records appear after Reveal.';}
  updateRevealControls();
}
function updateRevealControls(){
  $('#reveal-all').disabled=false;$('#reveal-all').hidden=distributionRevealed;$('#edit-estimates').hidden=!distributionRevealed;
  $('#reveal-status').textContent=distributionRevealed?'Your predictions are preserved in hollow dots. Select a food to compare exact values.':'Reveal whenever you are ready. Both columns update the chart immediately.';
}
function selectFood(id){category=foodById(id).category;current().selected=id;profileSelected=[id];renderPrediction();drawRankChart();if(distributionRevealed)drawComparison();}
const boardTop=30,boardBottom=570,boardZero=600;
function syncPositionEstimates(r){
  r.order.sort((a,b)=>r.positions[a]-r.positions[b]);
  const reference=boardZero-boardTop;
  r.estimates=Object.fromEntries(r.order.map(id=>[id,Math.round((boardZero-r.positions[id])/reference*10000)/100]));
}
function moveFoodPosition(cat,step,id,y){
  if(distributionRevealed)return;
  const r=rounds[cat].steps[step];category=cat;rounds[cat].selected=id;r.positions[id]=Math.max(boardTop,Math.min(boardBottom,y));r.selected=id;r.adjusted=true;r.confirmed=false;syncPositionEstimates(r);
  positionFoodElements(cat,step);positionFoodElements(cat,step==='energy'?'nutrient':'energy');drawRankChart();updateRevealControls();
  $('#chart-readout').textContent=`${name(foodById(id))}: your rank ${r.order.indexOf(id)+1}. Spacing saved at this position.`;
}
function positionFoodElements(cat,step){
  const r=rounds[cat].steps[step],list=$('#prediction-'+cat+'-'+step),placed=[];
  r.order.forEach((id,i)=>{
    const el=list.querySelector(`[data-rank-food="${id}"]`);if(!el)return;
    const scale=list.clientHeight/610;const y=r.positions[id]*scale;let lane=0;while(placed.some(p=>p.lane===lane&&Math.abs(p.y-y)<42))lane++;
    placed.push({lane,y});el.style.top=`${y-21}px`;el.style.left=`${Math.min(lane*12,24)}px`;
    el.querySelector('.rank-index').textContent=i+1;el.classList.toggle('active',id===rounds[cat].selected);
    el.setAttribute('aria-label',`${name(foodById(id))}, ${step==='energy'?'calorie':dataset.groups[cat].metric} predicted rank ${i+1}. Arrow keys move freely; Shift moves farther.`);
  });
}
function renderPrediction(){
  const cat=category;for(const step of ['energy','nutrient']){const r=rounds[cat].steps[step],list=$('#prediction-'+cat+'-'+step);list.replaceChildren();
  r.order.forEach(id=>{
    const food=foodById(id),li=document.createElement('li');li.className='prediction-row free-food';li.dataset.rankFood=id;li.tabIndex=0;li.setAttribute('role','button');
    li.innerHTML=`<span class="rank-index"></span><img src="${food.sticker}" alt="" draggable="false"><span class="food-name">${name(food)}</span>`;
    li.onclick=()=>{if(!rankingDrag)selectFood(id);};
    li.onkeydown=e=>{if(distributionRevealed)return;if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();moveFoodPosition(cat,step,id,e.key==='Home'?boardTop:e.key==='End'?boardBottom:r.positions[id]+(e.key==='ArrowUp'?-1:1)*(e.shiftKey?24:4));}else if(e.key==='Enter')selectFood(id);};
    li.onpointerdown=e=>{
      if(distributionRevealed||e.button!==0)return;e.preventDefault();category=cat;
      const startY=e.clientY,originalY=r.positions[id];let moved=false;
      rounds[cat].selected=id;positionFoodElements(cat,step);drawRankChart();li.setPointerCapture(e.pointerId);
      li.onpointermove=ev=>{if(ev.pointerId!==e.pointerId)return;const delta=(ev.clientY-startY)/(list.clientHeight/610);if(!moved&&Math.abs(delta)<3)return;moved=true;rankingDrag=true;li.classList.add('drag-active');$('#rank-chart').classList.add('is-ranking');moveFoodPosition(cat,step,id,originalY+delta);};
      const finish=ev=>{if(ev.pointerId!==e.pointerId)return;li.onpointermove=null;li.onpointerup=null;li.onpointercancel=null;if(li.hasPointerCapture(e.pointerId))li.releasePointerCapture(e.pointerId);
        if(ev.type==='pointercancel'&&moved)moveFoodPosition(cat,step,id,originalY);
        li.classList.remove('drag-active');$('#rank-chart').classList.remove('is-ranking');positionFoodElements(cat,step);drawRankChart();setTimeout(()=>rankingDrag=false,0);
      };li.onpointerup=finish;li.onpointercancel=finish;
    };list.append(li);
  });positionFoodElements(cat,step);
}}
function drawRankChart(){
  if(!dataset)return;
  categoryOrder.forEach(cat=>['energy','nutrient'].forEach(step=>{if($('#prediction-'+cat+'-'+step))positionFoodElements(cat,step);}));
  Object.entries(dataset.groups).forEach(([cat,group])=>{
    const host=$('#swarm-'+cat);if(!host)return;
    const compact=compactWorkspace(),r=rounds[cat],width=Math.max(compact?480:760,host.clientWidth),height=compact?185:400,base=compact?94:220,top=compact?12:30;
    const nutrientMax=cat==='Protein'?30:12,unit=cat==='Protein'?1:0.5;
    const energy=Object.fromEntries(Object.entries(r.steps.energy.estimates).map(([id,v])=>[id,v*4])),nutrients=Object.fromEntries(Object.entries(r.steps.nutrient.estimates).map(([id,v])=>[id,v/100*nutrientMax]));
    const oldX=f=>r.snapshot.energy[f.id]*4,oldY=f=>r.snapshot.nutrient[f.id]/100*nutrientMax;
    const nutrientKey=group.metric+'_g_per_100g',maxEnergy=d3.max(group.foods,f=>f.energy_kcal_per_100g),maxNutrient=d3.max(group.foods,f=>f[nutrientKey]);
    const actualX=f=>f.energy_kcal_per_100g,actualY=f=>f[nutrientKey];
    const ex=f=>distributionRevealed?actualX(f):energy[f.id],ny=f=>distributionRevealed?actualY(f):nutrients[f.id];
    const hasHeight=true;
    const x=d3.scaleLinear().domain([0,400]).range([compact?24:70,width-(compact?22:65)]),y=d3.scaleLinear().domain([0,nutrientMax]).range([base,top]);
    const svg=d3.select(host).selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`${cat}: ${distributionRevealed?'actual and predicted':'predicted'} kcal per 100 g horizontally, grams of ${group.metric} per 100 g vertically.`);svg.selectAll('*').remove();
    svg.append('g').attr('class','distribution-axis').attr('transform',`translate(0,${base})`).call(d3.axisBottom(x).ticks(5));
    svg.append('text').attr('class','distribution-unit').attr('x',compact?24:70).attr('y',compact?10:14).text(hasHeight?`${group.metric[0].toUpperCase()+group.metric.slice(1)} (g / 100 g) · each dot = ${unit} g`:'Nutrient height: not estimated yet');
    svg.append('text').attr('class','distribution-unit').attr('x',width/2).attr('y',compact?123:258).attr('text-anchor','middle').text('Calories (kcal / 100 g) →');
    const ordered=[...group.foods].sort((a,b)=>ex(a)-ex(b)),labels=new Map();
    // Keep the label's X coordinate exactly on its food; only stagger vertically.
    const measure=document.createElement('canvas').getContext('2d');measure.font=`${compact?11:13}px "DM Sans"`;
    const rowEnds=[],labelTop=compact?142:285,rowGap=compact?17:21;
    ordered.forEach(f=>{const px=x(ex(f)),w=measure.measureText(name(f)).width+10;
      const anchor=px-w/2<8?'start':px+w/2>width-8?'end':'middle';
      const left=anchor==='start'?px:anchor==='end'?px-w:px-w/2,right=left+w;
      let row=0;while(rowEnds[row]!==undefined&&left<rowEnds[row]+8)row++;
      rowEnds[row]=right;labels.set(f.id,{x:px,y:labelTop+row*rowGap,anchor});
    });
    const labelBottom=labelTop+(rowEnds.length-1)*rowGap;
    const plotHeight=Math.max(height,labelBottom+(compact?17:80));
    svg.attr('viewBox',`0 0 ${width} ${plotHeight}`);
    const detail=svg.append('g').attr('transform',`translate(${compact?24:70},${compact?210:Math.max(367,labelBottom+32)})`).attr('display',compact?'none':null);
    const show=f=>{if(compact){let readout=host.parentElement.querySelector('.compact-readout');if(!readout){readout=document.createElement('p');readout.className='compact-readout';host.after(readout);}readout.textContent=distributionRevealed?`${name(f)}: ${fmt(oldX(f))} → ${fmt(actualX(f))} kcal · ${fmt(oldY(f))} → ${fmt(actualY(f))} g ${group.metric}`:`${name(f)}: ${fmt(energy[f.id])} kcal · ${fmt(nutrients[f.id])} g ${group.metric} (guess)`;}detail.selectAll('*').remove();detail.append('text').attr('font-size',13).text(distributionRevealed?`${name(f)} · ${fmt(f.energy_kcal_per_100g)} kcal · ${fmt(f[nutrientKey])} g ${group.metric} / 100 g`:`${name(f)} · predicted ${fmt(energy[f.id])} kcal${hasHeight?' · '+group.metric+' '+fmt(nutrients[f.id])+' g':''}`);if(distributionRevealed)detail.append('text').attr('y',23).attr('font-size',12).text(`Calories: ${fmt(oldX(f))} → ${fmt(actualX(f))} kcal  |  ${group.metric}: ${fmt(oldY(f))} → ${fmt(actualY(f))} g`);};show(foodById(r.selected));
    const groups=svg.append('g').selectAll('g').data(group.foods).join('g').attr('class','stack-food').attr('role','button').attr('tabindex',0).attr('aria-label',f=>`${name(f)}, ${distributionRevealed?'actual':'estimated'} ${fmt(ex(f))} kcal per 100 g${hasHeight?', '+group.metric+' '+fmt(ny(f))+' g per 100 g':''}`).on('mouseenter',function(_,f){show(f);d3.select(this).raise();}).on('mouseleave',()=>show(foodById(r.selected))).on('focus',(_,f)=>show(f)).on('click',(_,f)=>selectFood(f.id)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectFood(f.id);}});
    groups.each(function(f){
      const g=d3.select(this),active=f.id===rounds[cat].selected,color=active?'#b43c2a':'#20252a',count=Math.round(ny(f)/unit),oldCount=distributionRevealed?Math.round(oldY(f)/unit):0;
      const circleY=j=>y((j+1)*unit);
      if(distributionRevealed){g.append('line').attr('class','estimate-shift').attr('x1',x(oldX(f))).attr('y1',y(oldY(f))).attr('x2',x(actualX(f))).attr('y2',y(actualY(f))).attr('stroke','#c5cbd1').attr('stroke-dasharray','3 4');g.selectAll('.estimate-ghost').data(d3.range(oldCount)).join('circle').attr('class','estimate-ghost').attr('cx',x(oldX(f))).attr('cy',circleY).attr('r',compact?1.4:2.6).attr('fill','none').attr('stroke','#afb9c2').attr('opacity',active?1:.5);}
      if(hasHeight){const dots=g.selectAll('.stack-dot').data(d3.range(count)).join('circle').attr('class','stack-dot').style('--worm-delay',j=>`${-j*.16-group.foods.indexOf(f)*.37}s`).style('--worm-duration',`${2.8+group.foods.indexOf(f)%4*.3}s`).attr('cx',x(ex(f))).attr('cy',circleY).attr('r',compact?1.4:2.6).attr('fill',color).attr('opacity',active?1:.65);if(revealMotion&&!reduceMotion())dots.attr('cx',x(oldX(f))).attr('cy',j=>circleY(Math.min(j,Math.max(0,oldCount-1)))).attr('opacity',0.2).transition().duration(1100).attr('cx',x(actualX(f))).attr('cy',circleY).attr('opacity',active?1:.65);}
      g.append('circle').attr('class','stack-anchor').attr('cx',x(ex(f))).attr('cy',base).attr('r',4).attr('fill',hasHeight?'#fff':color).attr('stroke',color);
      // Exact-value endpoint avoids implying rounded dot counts are precise measurements.
      if(hasHeight)g.append('line').attr('x1',x(ex(f))-6).attr('x2',x(ex(f))+6).attr('y1',y(ny(f))).attr('y2',y(ny(f))).attr('stroke',color).attr('stroke-width',1.5);
      const label=labels.get(f.id);g.append('path').attr('d',`M${x(ex(f))},${base+5} L${label.x},${label.y-12}`).attr('stroke',active?'#b43c2a':'#d3d9df').attr('opacity',active?.8:.35).attr('fill','none');
      g.append('text').attr('class','food-direct-label').attr('x',label.x).attr('y',label.y).attr('text-anchor',label.anchor).attr('font-size',compact?11:13).attr('font-weight',active?700:400).style('paint-order','stroke').style('stroke','#fff7e8').style('stroke-width','3px').style('stroke-linejoin','round').text(name(f));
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
