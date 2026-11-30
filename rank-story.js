/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let distributionRevealed=false,revealMotion=false;
let profileAll=false, profileSelected=[], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function rankGroup(){return dataset.groups[category].foods;}
let dotsPaused=false;
function initRankStory(){
  profileAll=true;Object.values(rounds).forEach(r=>{r.order=d3.shuffle([...r.order]);r.revealed=false;r.selected=r.order[0];r.estimates=Object.fromEntries(r.order.map((id,i)=>[id,100-i*10]));r.confirmed=false;r.adjusted=false;});
  $('#reveal-all').onclick=()=>{if(!Object.values(rounds).every(r=>r.confirmed))return;distributionRevealed=true;Object.values(rounds).forEach(r=>{r.revealed=true;r.snapshot={...r.estimates};r.predictedOrder=[...r.order];});revealMotion=true;renderRank();revealMotion=false;};
  $('#edit-estimates').onclick=()=>{distributionRevealed=false;Object.values(rounds).forEach(r=>{r.revealed=false;r.confirmed=false;});renderRank();};
  $('#all-foods').onclick=()=>{profileAll=!profileAll;profileRanges={};profileSelected=profileSelected.filter(id=>profileFoods().some(f=>f.id===id));drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
  $('#motion-toggle').onclick=()=>{dotsPaused=!dotsPaused;$('#rank-chart').classList.toggle('motion-paused',dotsPaused);$('#motion-toggle').textContent=dotsPaused?'Resume dot motion':'Pause dot motion';$('#motion-toggle').setAttribute('aria-pressed',String(dotsPaused));};
}
function renderRank(){
  const host=$('#rank-chart');host.innerHTML=Object.keys(dataset.groups).map(cat=>`<section class="rank-pair" data-pair="${cat}"><aside class="prediction-column"><h3>${cat}</h3><p>Rank by ${dataset.groups[cat].metric} per 100 g</p><ol id="prediction-${cat}"></ol><label class="confirm-estimate"><input type="checkbox" data-confirm="${cat}" ${rounds[cat].confirmed?'checked':''} ${distributionRevealed?'disabled':''}> These gaps represent my estimate</label><p class="estimate-note" id="estimate-note-${cat}"></p></aside><figure class="swarm-figure"><h3>${cat}: ${distributionRevealed?'estimate vs actual':'your estimate'}</h3><p>${distributionRevealed?'Hollow = your estimate · filled = actual':'Relative estimate · your top choice = 100 · no answers shown'}</p><div class="named-swarm" id="swarm-${cat}"></div><figcaption>${distributionRevealed?'Each series uses its own highest food as 100. Actual grams refer to 100 g of food; indices compare relative differences, not absolute amounts across groups.':'Only your guesses determine these positions. Reorder foods, then move each slider to adjust the gap; matching estimates are allowed.'}</figcaption></figure></section>`).join('');
  const active=category;Object.keys(dataset.groups).forEach(cat=>{category=cat;renderPrediction();});category=active;
  if(!profileSelected.length)profileSelected=[current().selected];
  $$('[data-confirm]').forEach(box=>box.onchange=()=>{rounds[box.dataset.confirm].confirmed=box.checked;updateRevealControls();});
  $('#food-comparison').hidden=!distributionRevealed;$('.details').hidden=!distributionRevealed;
  drawRankChart();if(distributionRevealed){drawComparison();renderSourceTable();}else{$('#data-table').replaceChildren();$('#ranking-source').textContent='Prediction stage: all positions and indices come from your estimates. Actual values and source records appear after Reveal.';}
  updateRevealControls();
}
function updateRevealControls(){
  const count=Object.values(rounds).filter(r=>r.confirmed).length;$('#reveal-all').disabled=count!==3;$('#reveal-all').hidden=distributionRevealed;$('#edit-estimates').hidden=!distributionRevealed;
  $('#reveal-status').textContent=distributionRevealed?'Your estimates are frozen for comparison.':`${count} of 3 groups confirmed. Check each group when its order and gaps reflect your estimate.`;
  Object.entries(rounds).forEach(([cat,r])=>{$('#estimate-note-'+cat).textContent=r.adjusted?'Your edited estimates':r.confirmed?'Starting gaps accepted as your estimate':'Untouched starting gaps — adjust or explicitly accept.';});
}
function selectFood(id){category=foodById(id).category;current().selected=id;profileSelected=[id];renderPrediction();drawRankChart();if(distributionRevealed)drawComparison();}
function reorderFood(id,index){category=foodById(id).category;if(distributionRevealed)return;const slotValues=current().order.map(id=>current().estimates[id]);let order=current().order;let old=order.indexOf(id);order.splice(old,1);order.splice(Math.max(0,Math.min(8,index)),0,id);current().estimates=Object.fromEntries(order.map((id,i)=>[id,slotValues[i]]));current().adjusted=true;current().confirmed=false;document.querySelector(`[data-confirm="${category}"]`).checked=false;current().selected=id;renderPrediction();drawRankChart();updateRevealControls();$('#chart-readout').textContent=`${name(foodById(id))}, predicted rank ${order.indexOf(id)+1}.`;}
function renderPrediction(){
  const cat=category,list=$('#prediction-'+cat);list.replaceChildren();
  current().order.forEach((id,i)=>{
    const food=foodById(id),li=document.createElement('li');li.className='prediction-row'+(id===current().selected?' active':'');li.dataset.rankFood=id;li.tabIndex=0;li.setAttribute('aria-label',`${name(food)}, predicted rank ${i+1}. Use up and down arrow keys to reorder.`);
    li.innerHTML=`<span class="rank-index">${i+1}</span><img src="${food.sticker}" alt="" draggable="false"><span class="food-name">${name(food)}</span><span class="rank-arrows"><button aria-label="Move ${name(food)} up" ${i===0?'disabled':''}>↑</button><button aria-label="Move ${name(food)} down" ${i===8?'disabled':''}>↓</button></span>`;
    const buttons=li.querySelectorAll('button');buttons[0].onclick=e=>{e.stopPropagation();reorderFood(id,i-1);};buttons[1].onclick=e=>{e.stopPropagation();reorderFood(id,i+1);};
    const gap=document.createElement('label');gap.className='gap-control';gap.innerHTML=`<span>${i===0?'Your reference':'Relative amount'} <output>${current().estimates[id]}</output></span><input type="range" min="0" max="100" step="1" value="${current().estimates[id]}" aria-label="${name(food)} relative estimate" ${i===0||distributionRevealed?'disabled':''}>`;
    const slider=gap.querySelector('input');slider.oninput=()=>{category=cat;const r=current(),idx=r.order.indexOf(id),upper=r.estimates[r.order[idx-1]],lower=idx===8?0:r.estimates[r.order[idx+1]];r.estimates[id]=Number(slider.value);r.order.forEach((other,j)=>{if(j<idx)r.estimates[other]=Math.max(r.estimates[other],r.estimates[id]);if(j>idx)r.estimates[other]=Math.min(r.estimates[other],r.estimates[id]);const row=document.querySelector(`[data-rank-food="${other}"]`);row.querySelector('input').value=r.estimates[other];row.querySelector('output').textContent=r.estimates[other];});r.selected=id;r.adjusted=true;r.confirmed=false;document.querySelector(`[data-confirm="${cat}"]`).checked=false;drawRankChart();updateRevealControls();};gap.onclick=e=>e.stopPropagation();li.append(gap);
    if(distributionRevealed)buttons.forEach(b=>b.disabled=true);
    li.onclick=()=>{if(!rankingDrag)selectFood(id);};
    li.onkeydown=e=>{if(e.target!==li)return;if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();reorderFood(id,e.key==='Home'?0:e.key==='End'?8:i+(e.key==='ArrowUp'?-1:1));document.querySelector(`[data-rank-food="${id}"]`).focus({preventScroll:true});}else if(e.key==='Enter')selectFood(id);};
    li.onpointerdown=e=>{
      if(distributionRevealed||e.button!==0||e.target.closest('button,input,label'))return;category=cat;e.preventDefault();const start={x:e.clientX,y:e.clientY};let targetIndex=i;
      current().selected=id;drawRankChart();li.setPointerCapture(e.pointerId);
      li.onpointermove=ev=>{const dx=ev.clientX-start.x,dy=ev.clientY-start.y;if(Math.hypot(dx,dy)<4&&!rankingDrag)return;rankingDrag=true;$('#rank-chart').classList.add('is-ranking');li.classList.add('drag-active');li.style.transform=`translate(${dx}px,${dy}px)`;
        const others=[...list.children];let min=Infinity;others.forEach((row,j)=>{if(row===li)return;const r=row.getBoundingClientRect(),dist=Math.hypot(ev.clientX-r.x-r.width/2,ev.clientY-r.y-r.height/2);if(dist<min){min=dist;targetIndex=j;}});
        d3.select('#rank-chart').selectAll('.swarm-dot').filter(f=>f.id===id).select('circle').attr('r',9);
      };
      const end=ev=>{li.onpointermove=null;li.onpointerup=null;li.onpointercancel=null;if(li.hasPointerCapture(e.pointerId))li.releasePointerCapture(e.pointerId);if(rankingDrag&&ev.type==='pointerup')reorderFood(id,targetIndex);else {renderPrediction();drawRankChart();}$('#rank-chart').classList.remove('is-ranking');setTimeout(()=>rankingDrag=false,0);};li.onpointerup=end;li.onpointercancel=end;
    };list.append(li);
  });
}
function drawRankChart(){
  if(!dataset)return;
  Object.entries(dataset.groups).forEach(([cat,group])=>{
    const host=$('#swarm-'+cat);if(!host)return;
    const width=Math.max(720,host.clientWidth),height=570,center=265;
    const key=group.metric+'_g_per_100g',round=rounds[cat],actualMax=d3.max(group.foods,f=>f[key]),actual=f=>f[key]/actualMax*100,value=f=>distributionRevealed?actual(f):round.estimates[f.id];
    const domainFoods=group.metric==='fiber'?foods.filter(f=>f.category!=='Protein'):group.foods;
    const x=d3.scaleLinear().domain([0,100]).range([65,width-65]);
    const placed=[],position=new Map();
    [...group.foods].sort((a,b)=>value(a)-value(b)).forEach(f=>{const px=x(value(f)),candidates=[0];for(let i=1;i<10;i++)candidates.push(-i*19,i*19);const offset=candidates.find(y=>placed.every(p=>Math.hypot(px-p.x,y-p.y)>=19));placed.push({x:px,y:offset});position.set(f.id,{x:px,y:center+offset});});
    // Label placement is independent of the point dodge; all true x values stay fixed.
    const ordered=[...group.foods].sort((a,b)=>value(a)-value(b));const labels=new Map();
    [0,1].forEach(side=>{const subset=ordered.filter((_,i)=>i%2===side);const gap=136,lo=72,hi=width-72;const xs=subset.map(f=>x(value(f)));for(let i=1;i<xs.length;i++)xs[i]=Math.max(xs[i],xs[i-1]+gap);if(xs.at(-1)>hi){xs[xs.length-1]=hi;for(let i=xs.length-2;i>=0;i--)xs[i]=Math.min(xs[i],xs[i+1]-gap);}subset.forEach((f,i)=>labels.set(f.id,{x:Math.max(lo,xs[i]),y:side?385:135,side}));});
    const svg=d3.select(host).selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`${cat}, ${distributionRevealed?'estimated and actual':'estimated'} relative index. Highest equals 100.`);svg.selectAll('*').remove();
    svg.append('g').selectAll('line').data(x.ticks(6)).join('line').attr('x1',x).attr('x2',x).attr('y1',175).attr('y2',335).attr('stroke','#edf0f2');
    svg.append('line').attr('x1',65).attr('x2',width-65).attr('y1',center).attr('y2',center).attr('stroke','#d5dbe1');
    svg.append('g').attr('class','distribution-axis').attr('transform','translate(0,465)').call(d3.axisBottom(x).ticks(6).tickSize(5));
    svg.append('text').attr('class','distribution-unit').attr('x',width/2).attr('y',510).attr('text-anchor','middle').text('Relative index · highest in each series = 100');
    const detail=svg.append('text').attr('x',65).attr('y',552).attr('font-size',13).attr('fill','#53606a');
    const show=f=>{detail.text(distributionRevealed?`${name(f)}: estimate ${round.snapshot[f.id]} → actual ${fmt(actual(f))} · ${fmt(f[key])} g / 100 g · actual rank ${1+group.foods.filter(other=>other[key]>f[key]).length}`:`${name(f)}: your rank ${round.order.indexOf(f.id)+1} · your estimate ${round.estimates[f.id]} / 100`);};show(foodById(round.selected));
    const marks=svg.append('g').selectAll('g').data(group.foods).join('g').attr('class','named-food').attr('role','button').attr('tabindex',0).attr('aria-label',f=>`${name(f)}, ${distributionRevealed?'actual index':'estimated index'} ${fmt(value(f))}, your rank ${round.order.indexOf(f.id)+1}`).on('mouseenter',(_,f)=>show(f)).on('mouseleave',()=>show(foodById(round.selected))).on('focus',(_,f)=>show(f)).on('click',(_,f)=>selectFood(f.id)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectFood(f.id);}});
    marks.append('path').attr('d',f=>{const p=position.get(f.id),l=labels.get(f.id);return `M${p.x},${p.y} L${l.x},${l.side?l.y-18:l.y+30}`;}).attr('fill','none').attr('stroke',f=>f.id===round.selected?'#b43c2a':'#bdc6ce').attr('stroke-width',1);
    marks.append('text').attr('x',f=>labels.get(f.id).x).attr('y',f=>labels.get(f.id).y).attr('text-anchor','middle').attr('class','food-direct-label').attr('font-weight',f=>f.id===round.selected?700:400).each(function(f){const words=name(f).split(' '),lines=[];let line='';words.forEach(w=>{if((line+' '+w).length>17&&line){lines.push(line);line=w;}else line+=(line?' ':'')+w;});if(line)lines.push(line);d3.select(this).selectAll('tspan').data(lines).join('tspan').attr('x',labels.get(f.id).x).attr('dy',(_,i)=>i?16:0).text(d=>d);});
    marks.append('text').attr('x',f=>labels.get(f.id).x).attr('y',f=>labels.get(f.id).y+48).attr('text-anchor','middle').attr('class','food-direct-value').text(f=>distributionRevealed?`${fmt(actual(f))} · ${fmt(f[key])} g`:`Estimate ${fmt(value(f))}`);
    if(distributionRevealed){
      marks.append('line').attr('class','estimate-shift').attr('x1',f=>x(round.snapshot[f.id])).attr('x2',f=>position.get(f.id).x).attr('y1',f=>position.get(f.id).y).attr('y2',f=>position.get(f.id).y).attr('stroke','#a7afb8').attr('stroke-width',2);
      marks.append('circle').attr('class','estimate-ghost').attr('cx',f=>x(round.snapshot[f.id])).attr('cy',f=>position.get(f.id).y).attr('r',7).attr('fill','#fff').attr('stroke','#a7afb8').attr('stroke-width',2);
    }
    const anchored=marks.append('g').attr('class','swarm-dot').attr('transform',f=>{const p=position.get(f.id);return `translate(${p.x},${p.y})`;});
    if(revealMotion&&!reduceMotion())anchored.attr('transform',f=>`translate(${x(round.snapshot[f.id])},${position.get(f.id).y})`).transition().duration(1100).ease(d3.easeCubicInOut).attr('transform',f=>`translate(${position.get(f.id).x},${position.get(f.id).y})`);
    anchored.append('circle').attr('class','living-dot').attr('r',7).attr('fill',f=>f.id===round.selected?'#b43c2a':'#71899b').attr('stroke','#fff').attr('stroke-width',1.5).style('--drift-delay',(_,i)=>`${-i*.71}s`).style('--drift-duration',(_,i)=>`${3.8+(i%4)*.6}s`);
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
