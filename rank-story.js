/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let distributionRevealed=false;
let profileAll=false, profileSelected=[], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function rankGroup(){return dataset.groups[category].foods;}
function initRankStory(){
  $$('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;current().revealed=distributionRevealed;profileRanges={};profileSelected=[current().selected||current().order[0]];renderRank();});
  $('#reveal').onclick=()=>{distributionRevealed=true;current().revealed=true;renderRank(true);};
  $('#try-again').onclick=()=>{distributionRevealed=false;Object.values(rounds).forEach(r=>r.revealed=false);renderRank(true);};
  $('#all-foods').onclick=()=>{profileAll=!profileAll;profileRanges={};profileSelected=profileSelected.filter(id=>profileFoods().some(f=>f.id===id));drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
}
function renderRank(animate=false){
  if(!current().selected)current().selected=current().order[0];
  if(!profileSelected.length)profileSelected=[current().selected];
  $$('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
  $('#reveal').hidden=current().revealed;$('#try-again').hidden=!current().revealed;
  $('#food-comparison').hidden=!current().revealed;
  $('#swarm-subtitle').textContent=current().revealed?`${metric()[0].toUpperCase()+metric().slice(1)} · grams per 100 g · all 27 foods`:'27 foods · 3 meal-planning groups · one shared scale. Predict first, then reveal.';
  $('#swarm-caption').textContent=current().revealed?'Each dot is one food. Horizontal position = nutrient content; vertical offsets prevent overlap. Ticks below each row mark its median. Source: USDA FoodData Central; selected records, accessed Nov 29, 2026.':'Predict within the selected group, then reveal all three distributions on the shared scale.';
  renderPrediction();drawRankChart(animate);renderSourceTable();if(current().revealed)drawComparison();
}
function selectFood(id){current().selected=id;profileSelected=[id];renderPrediction();drawRankChart();if(current().revealed)drawComparison();}
function reorderFood(id,index){let order=current().order;let old=order.indexOf(id);order.splice(old,1);order.splice(Math.max(0,Math.min(8,index)),0,id);current().selected=id;renderPrediction();drawRankChart(true);$('#chart-readout').textContent=`${name(foodById(id))}, predicted rank ${order.indexOf(id)+1}.`;}
function renderPrediction(){
  const list=$('#prediction-list');list.replaceChildren();
  current().order.forEach((id,i)=>{
    const food=foodById(id),li=document.createElement('li');li.className='prediction-row'+(id===current().selected?' active':'');li.dataset.rankFood=id;li.tabIndex=0;li.setAttribute('aria-label',`${name(food)}, predicted rank ${i+1}. Use up and down arrow keys to reorder.`);
    li.innerHTML=`<span class="rank-index">${i+1}</span><img src="${food.sticker}" alt="" draggable="false"><span class="food-name">${name(food)}</span><span class="rank-arrows"><button aria-label="Move ${name(food)} up" ${i===0?'disabled':''}>↑</button><button aria-label="Move ${name(food)} down" ${i===8?'disabled':''}>↓</button></span>`;
    const buttons=li.querySelectorAll('button');buttons[0].onclick=e=>{e.stopPropagation();reorderFood(id,i-1);};buttons[1].onclick=e=>{e.stopPropagation();reorderFood(id,i+1);};
    li.onclick=()=>{if(!rankingDrag)selectFood(id);};
    li.onkeydown=e=>{if(e.target!==li)return;if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();reorderFood(id,e.key==='Home'?0:e.key==='End'?8:i+(e.key==='ArrowUp'?-1:1));document.querySelector(`[data-rank-food="${id}"]`).focus({preventScroll:true});}else if(e.key==='Enter')selectFood(id);};
    li.onpointerdown=e=>{
      if(e.button!==0||e.target.closest('button'))return;e.preventDefault();const start={x:e.clientX,y:e.clientY};let targetIndex=i;
      current().selected=id;drawRankChart();li.setPointerCapture(e.pointerId);
      li.onpointermove=ev=>{const dx=ev.clientX-start.x,dy=ev.clientY-start.y;if(Math.hypot(dx,dy)<4&&!rankingDrag)return;rankingDrag=true;li.classList.add('drag-active');li.style.transform=`translate(${dx}px,${dy}px)`;
        const others=[...list.children];let min=Infinity;others.forEach((row,j)=>{if(row===li)return;const r=row.getBoundingClientRect(),dist=Math.hypot(ev.clientX-r.x-r.width/2,ev.clientY-r.y-r.height/2);if(dist<min){min=dist;targetIndex=j;}});
        d3.select('#rank-chart').selectAll('.swarm-dot').filter(f=>f.id===id).select('circle').attr('r',9);
      };
      const end=ev=>{li.onpointermove=null;li.onpointerup=null;li.onpointercancel=null;if(li.hasPointerCapture(e.pointerId))li.releasePointerCapture(e.pointerId);if(rankingDrag&&ev.type==='pointerup')reorderFood(id,targetIndex);else {renderPrediction();drawRankChart();}setTimeout(()=>rankingDrag=false,0);};li.onpointerup=end;li.onpointercancel=end;
    };list.append(li);
  });
}
function drawRankChart(animate=false){
  const host=$('#rank-chart');if(!dataset||!host)return;
  const width=Math.max(700,host.clientWidth),height=660,left=115,right=width-35;
  const key=`${metric()}_g_per_100g`,value=f=>f[key],revealed=current().revealed;
  const x=d3.scaleLinear().domain([0,d3.max(foods,value)]).nice().range([left,right]);
  const svg=d3.select(host).selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`All three food groups on a shared ${metric()} scale, grams per 100 g`);
  svg.selectAll('*').remove();
  const ticks=x.ticks(6);
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1',x).attr('x2',x).attr('y1',55).attr('y2',550).attr('stroke','#e6e8ea');
  svg.append('g').attr('class','distribution-axis').attr('transform','translate(0,55)').call(d3.axisTop(x).ticks(6).tickSize(0).tickPadding(10)).call(g=>g.select('.domain').remove());
  svg.append('text').attr('class','distribution-unit').attr('x',left).attr('y',16).text(`${metric()[0].toUpperCase()+metric().slice(1)} (g / 100 g)`);
  const detail=svg.append('g').attr('class','distribution-detail').attr('transform','translate(0,595)');
  const describe=f=>{
    detail.selectAll('*').remove();if(!revealed)return;
    const actual=1+dataset.groups[f.category].foods.filter(other=>value(other)>value(f)).length;
    detail.append('text').attr('x',left).attr('y',0).attr('font-weight',600).text(`${name(f)}  ·  ${fmt(value(f))} g ${metric()}`);
    detail.append('text').attr('x',left).attr('y',24).attr('fill','#61666d').attr('font-size',13).text(f.category===category?`Your rank ${current().order.indexOf(f.id)+1} / actual rank ${actual} in ${category}`:`${f.category} · rank ${actual} within its group`);
  };
  Object.entries(dataset.groups).forEach(([cat,group],row)=>{
    const cy=110+row*170,active=cat===category;
    svg.append('text').attr('class','distribution-group').attr('x',0).attr('y',cy+5).attr('font-weight',active?700:400).text(cat);
    svg.append('text').attr('x',0).attr('y',cy+24).attr('font-size',12).attr('fill','#737980').text('9 foods');
    if(!revealed){svg.append('text').attr('x',left).attr('y',cy+5).attr('fill','#7a8088').attr('font-size',14).text('Values hidden until reveal');return;}
    const ordered=[...group.foods].sort((a,b)=>value(a)-value(b)),placed=[];
    const pos=new Map();ordered.forEach(f=>{const px=x(value(f));const candidates=[0];for(let i=1;i<9;i++)candidates.push(-i*16,i*16);const offset=candidates.find(y=>placed.every(p=>Math.hypot(px-p.x,y-p.y)>=16));placed.push({x:px,y:offset});pos.set(f.id,{x:px,y:cy+offset});});
    const median=d3.median(group.foods,value),max=d3.max(group.foods,value),min=d3.min(group.foods,value);
    svg.append('line').attr('x1',x(median)).attr('x2',x(median)).attr('y1',cy+67).attr('y2',cy+76).attr('stroke',active?'#ae3827':'#697480').attr('stroke-width',2);
    svg.append('text').attr('x',left).attr('y',cy+98).attr('font-size',12).attr('fill','#697480').text(`Range ${fmt(min)}–${fmt(max)} g    /    Median ${fmt(median)} g`);
    const marks=svg.append('g').selectAll('g').data(group.foods).join('g').attr('class','swarm-dot').attr('role','button').attr('tabindex',0).attr('aria-label',f=>`${name(f)}, ${fmt(value(f))} g ${metric()}, ${cat}`).attr('transform',f=>`translate(${pos.get(f.id).x},${pos.get(f.id).y})`);
    marks.append('circle').attr('r',7).attr('fill',active?'#b43c2a':'#abb5bf').attr('stroke',f=>f.id===current().selected?'#202c39':'#fff').attr('stroke-width',f=>f.id===current().selected?2.5:1.5);
    if(animate&&!reduceMotion())marks.attr('opacity',0).transition().duration(500).attr('opacity',1);
    marks.on('mouseenter',(_,f)=>describe(f)).on('focus',(_,f)=>describe(f)).on('mouseleave',()=>describe(foodById(current().selected))).on('click',(_,f)=>{if(cat===category)selectFood(f.id);else{profileAll=true;profileSelected=[f.id];drawComparison();describe(f);}}).on('keydown',(e,f)=>{if(e.key==='Enter'){if(cat===category)selectFood(f.id);else{profileAll=true;profileSelected=[f.id];drawComparison();describe(f);}}});
  });
  if(revealed)describe(foodById(current().selected));
}
function profileFoods(){return profileAll?foods:rankGroup();}
function passes(food){return Object.entries(profileRanges).every(([key,range])=>Number.isFinite(food[key])&&food[key]>=range[0]-1e-8&&food[key]<=range[1]+1e-8);}
function toggleProfile(id){if(profileSelected.includes(id)){if(profileSelected.length>1)profileSelected=profileSelected.filter(x=>x!==id);}else{profileSelected=[...profileSelected.slice(-1),id];}drawComparison();}
function drawComparison(){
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
