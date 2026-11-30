/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let profileAll=false, profileSelected=[], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function rankGroup(){return dataset.groups[category].foods;}
function initRankStory(){
  $$('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;profileRanges={};profileSelected=[current().selected||current().order[0]];renderRank();});
  $('#reveal').onclick=()=>{current().revealed=true;renderRank(true);};
  $('#try-again').onclick=()=>{current().revealed=false;renderRank(true);};
  $('#all-foods').onclick=()=>{profileAll=!profileAll;profileRanges={};profileSelected=profileSelected.filter(id=>profileFoods().some(f=>f.id===id));drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
}
function renderRank(animate=false){
  if(!current().selected)current().selected=current().order[0];
  if(!profileSelected.length)profileSelected=[current().selected];
  $$('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
  $('#reveal').hidden=current().revealed;$('#try-again').hidden=!current().revealed;
  $('#food-comparison').hidden=!current().revealed;
  $('#swarm-subtitle').textContent=current().revealed?`${metric()[0].toUpperCase()+metric().slice(1)} in 100 g of food · ${category}`:'Your prediction is waiting here. Reveal to see the measured distances.';
  $('#swarm-caption').textContent=current().revealed?'Horizontal position shows grams per 100 g. Vertical spacing only separates nearby foods. Select a sticker to trace its nutrient profile below.':'No nutrient values are shown yet. These positions are a holding area, not a nutrient scale.';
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
        d3.select('#rank-chart').selectAll('.swarm-dot').filter(f=>f.id===id).select('image').attr('transform','translate(0,-10)');
      };
      const end=ev=>{li.onpointermove=null;li.onpointerup=null;li.onpointercancel=null;if(li.hasPointerCapture(e.pointerId))li.releasePointerCapture(e.pointerId);if(rankingDrag&&ev.type==='pointerup')reorderFood(id,targetIndex);else {renderPrediction();drawRankChart();}setTimeout(()=>rankingDrag=false,0);};li.onpointerup=end;li.onpointercancel=end;
    };list.append(li);
  });
}
function drawRankChart(animate=false){
  const host=$('#rank-chart');if(!dataset||!host)return;
  const width=Math.max(740,host.clientWidth);let height=480,baseline=370;
  const group=rankGroup(),revealed=current().revealed;
  const x=d3.scaleLinear().domain([Math.max(0,Math.floor(d3.min(group,nutrient))-1),Math.ceil(d3.max(group,nutrient))+1]).nice().range([60,width-65]);
  const sorted=[...group].sort((a,b)=>nutrient(a)-nutrient(b));const positions=new Map(),placed=[];
  // Deterministic dodge: preserve exact x; stack image/label footprints vertically.
  sorted.forEach(f=>{const px=x(nutrient(f));let lane=0;while(placed.some(p=>p.lane===lane&&Math.abs(p.x-px)<116))lane++;const pos={x:px,y:baseline-38-lane*96,lane};placed.push(pos);positions.set(f.id,pos);});
  if(revealed){baseline=Math.max(370,Math.max(...placed.map(p=>p.lane))*96+130);height=baseline+110;positions.forEach(p=>p.y=baseline-60-p.lane*96);}
  const svg=d3.select(host).selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',revealed?`${category} ${metric()} distribution, grams per 100 g`:'Prediction holding area. Nutrient values hidden.');
  const location=f=>revealed?positions.get(f.id):{x:70+(current().order.indexOf(f.id)%3)*(width-140)/2,y:75+Math.floor(current().order.indexOf(f.id)/3)*100};
  const axis=svg.selectAll('.swarm-axis').data([0]).join('g').attr('class','swarm-axis').attr('transform',`translate(0,${baseline})`);axis.selectAll('*').remove();if(revealed)axis.call(d3.axisBottom(x).ticks(5).tickSize(7));
  svg.selectAll('.axis-label').data([0]).join('text').attr('class','axis-label').attr('x',width/2).attr('y',baseline+65).attr('text-anchor','middle').attr('fill','#702819').attr('font-size',14).text(revealed?`${metric()} · g / 100 g`:'Prediction · values hidden');
  const marks=svg.selectAll('.swarm-dot').data(group,f=>f.id).join(enter=>{const g=enter.append('g').attr('class','swarm-dot').attr('tabindex',0).attr('role','button');g.append('line').attr('class','swarm-guide');g.append('circle').attr('class','swarm-point').attr('r',5);g.append('image').attr('x',-28).attr('y',-58).attr('width',56).attr('height',52);g.append('text').attr('class','swarm-name').attr('text-anchor','middle').attr('y',23);g.append('text').attr('class','swarm-value').attr('text-anchor','middle').attr('y',41);return g;});
  marks.on('click',(_,f)=>selectFood(f.id)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectFood(f.id);}}).attr('aria-label',f=>`${name(f)}, ${revealed?fmt(nutrient(f))+' g '+metric():'predicted rank '+(current().order.indexOf(f.id)+1)}`).attr('aria-pressed',f=>String(f.id===current().selected));
  marks.interrupt().transition().duration(animate&&!reduceMotion()?750:0).attr('transform',f=>{const p=location(f);return `translate(${p.x},${p.y})`;});
  marks.select('image').attr('href',f=>f.sticker).attr('transform',null);
  marks.select('.swarm-point').attr('fill',f=>f.id===current().selected?'#ae3827':'#fff7e8').attr('stroke','#ae3827');
  marks.select('.swarm-name').text(f=>name(f).replace('Ground beef 90/10','Ground beef')).attr('font-weight',f=>f.id===current().selected?700:400);
  marks.select('.swarm-value').text(f=>revealed?`${fmt(nutrient(f))} g`:`#${current().order.indexOf(f.id)+1}`).attr('fill','#ae3827');
  marks.select('.swarm-guide').attr('x1',0).attr('x2',0).attr('y1',48).attr('y2',f=>Math.max(48,baseline-location(f).y)).attr('visibility',revealed?'visible':'hidden');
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
  const rack=$('#profile-stickers');rack.replaceChildren();group.forEach(f=>{const b=document.createElement('button');b.className='profile-sticker';b.dataset.profileFood=f.id;b.innerHTML=`<img src="${f.sticker}" alt=""><span>${name(f)}</span>`;b.onclick=()=>toggleProfile(f.id);rack.append(b);});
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
  $('#shrimp-source').hidden=category!=='Protein';
  const table=document.createElement('table');table.innerHTML='<caption>Selected food records · values per 100 g edible portion</caption><thead><tr><th>Food / source record</th><th>kcal</th><th>Protein (g)</th><th>Fiber (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr></thead>';
  const body=table.createTBody();rankGroup().forEach(food=>{const row=body.insertRow(),cell=row.insertCell(),a=document.createElement('a');a.href=food.source_url;a.target='_blank';a.rel='noopener';a.textContent=food.preparation;cell.append(a);for(const key of ['energy_kcal_per_100g','protein_g_per_100g','fiber_g_per_100g','carbohydrate_g_per_100g','fat_g_per_100g'])row.insertCell().textContent=fmt(food[key]);});$('#data-table').replaceChildren(table);
}
