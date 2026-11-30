/* A linked ordinal–quantitative diagram, built with D3. The two axes have distinct meanings. */
let rankSvg, rankGeometry, dragState=null, hoverFood=null;
const threadInk='#b43c2a', comparisonInk='#276779';
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function rankGroup(){return dataset.groups[category].foods;}
function actualRank(food){return 1+rankGroup().filter(other=>nutrient(other)>nutrient(food)).length;}
function predictionOrder(){return current().revealed?current().snapshot:current().order;}
function alphabeticalFoods(){return [...rankGroup()].sort((a,b)=>name(a).localeCompare(name(b)));}
function changeOrder(id,position){
  const round=current();if(round.revealed)return;
  const old=round.order.indexOf(id);position=Math.max(0,Math.min(8,position));if(old===position)return;
  round.order.splice(old,1);round.order.splice(position,0,id);round.selected=id;
  drawRankChart(true);updateRankControls();
  $('#chart-readout').textContent=`${name(foodById(id))} is now your number ${position+1}. Actual nutrient values are still hidden.`;
}
function initRankStory(){
  $$('[data-category]').forEach(button=>button.onclick=()=>{category=button.dataset.category;hoverFood=null;dragState=null;renderRank();});
  $('#food-picker').onchange=event=>selectRankFood(event.target.value);
  $('#move-up').onclick=()=>changeOrder(current().selected,current().order.indexOf(current().selected)-1);
  $('#move-down').onclick=()=>changeOrder(current().selected,current().order.indexOf(current().selected)+1);
  $('#reveal').onclick=()=>{const round=current();round.snapshot=[...round.order];round.revealed=true;hoverFood=null;renderRank(true);$('#rank-chart').scrollIntoView({block:'start',behavior:reduceMotion()?'instant':'smooth'});};
  $('#try-again').onclick=()=>{current().revealed=false;hoverFood=null;renderRank(true);};
  for(const selector of ['#compare-a','#compare-b'])$(selector).onchange=()=>{current().compare=[$('#compare-a').value,$('#compare-b').value];drawComparison();paintThreads();};
  $('#closest-pair').onclick=()=>{current().compare=closestPair().map(food=>food.id);renderComparison();$('#food-comparison').scrollIntoView({block:'start',behavior:reduceMotion()?'instant':'smooth'});};
}
function optionsFor(select,chosen){
  select.replaceChildren(...alphabeticalFoods().map(food=>{const option=document.createElement('option');option.value=food.id;option.textContent=name(food);return option;}));select.value=chosen;
}
function renderRank(animate=false){
  const round=current();if(!round.selected)round.selected=round.order[0];
  if(!round.compare.length)round.compare=[round.selected,round.order.find(id=>id!==round.selected)];
  $$('.group-tabs button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)));
  $('#rank-question').innerHTML=round.revealed?'Meet the gap<br>in your intuition.':'Your instinct,<br>drawn out.';
  $('#rank-description').textContent=round.revealed?`Your prediction stays on the left. On the right, the same nine foods find their actual ${metric()} values. Trace a thread to see what changed.`:`Which foods in ${category.toLowerCase()} contain the most ${metric()} per 100 g? Move the food stickers into your predicted order. The threads react as you rearrange; actual values remain hidden.`;
  $('#rank-mode').textContent=round.revealed?'Your prediction meets the data':'Build your prediction';
  $('#rank-instruction').textContent=round.revealed?'Select a food to trace its connection.':'Drag a sticker, or select it and use the move buttons.';
  $('#scale-note').textContent=round.revealed?'Left: equal steps between predicted ranks. Right: a linear nutrient scale, including zero. Line angles are not a numerical error score. Displaced labels have leader lines; dot height always shows the true value.':'Left: your predicted order, from most to least. Right: alphabetical placeholders, not nutrient values. These positions do not hint at the answer.';
  $('#rank-insights').hidden=!round.revealed;$('#food-comparison').hidden=!round.revealed;
  $('#reveal').hidden=round.revealed;$('#try-again').hidden=!round.revealed;
  $('.order-buttons').hidden=round.revealed;
  optionsFor($('#food-picker'),round.selected);updateRankControls();
  drawRankChart(animate);describeSelection();renderSourceTable();
  if(round.revealed){renderInsights();renderComparison();}
}
function updateRankControls(){
  const index=current().order.indexOf(current().selected);$('#food-picker').value=current().selected;
  $('#move-up').disabled=index<=0;$('#move-down').disabled=index>=8;
}
function selectRankFood(id){
  current().selected=id;hoverFood=null;updateRankControls();paintThreads();describeSelection();
  if(current().revealed){current().compare=[id,current().compare.find(other=>other!==id)||current().order.find(other=>other!==id)];renderComparison();}
}
function describeSelection(){
  const food=foodById(current().selected),position=predictionOrder().indexOf(food.id)+1;
  if(!current().revealed){$('#chart-readout').textContent=`${name(food)}: your position ${position} of 9. Drag vertically, use the move buttons, or focus the sticker and press the up/down arrow keys.`;return;}
  const rank=actualRank(food),ties=rankGroup().filter(other=>nutrient(other)===nutrient(food)).length;
  const difference=position<rank?`You placed it ${rank-position} ${rank-position===1?'place':'places'} higher.`:position>=rank+ties?`You placed it ${position-(rank+ties-1)} ${position-(rank+ties-1)===1?'place':'places'} lower.`:'Your placement falls within its actual rank.';
  $('#chart-readout').textContent=`${name(food)} — your position ${position}; actual ${ties>1?'shared ':''}rank ${rank}. ${fmt(nutrient(food))} g ${metric()} per 100 g. ${difference}`;
}
function spreadLabels(items,minY,maxY,gap){
  const labels=[...items].sort((a,b)=>a.y-b.y);labels.forEach((item,index)=>item.labelY=Math.max(item.y,index?labels[index-1].labelY+gap:minY));
  if(labels.at(-1).labelY>maxY){labels.at(-1).labelY=maxY;for(let i=labels.length-2;i>=0;i--)labels[i].labelY=Math.min(labels[i].labelY,labels[i+1].labelY-gap);}
  return new Map(labels.map(item=>[item.id,item.labelY]));
}
function drawRankChart(animate=false){
  const host=$('#rank-chart');if(!host||!dataset)return;
  const compact=host.clientWidth<650,width=compact?Math.max(290,host.clientWidth):1100,height=compact?810:850;
  const top=125,bottom=height-75,step=(bottom-top)/8;
  const left=compact?Math.round(width*.47):345,axis=compact?width-67:765,labelX=compact?width-4:865;
  const scale=d3.scaleLinear().domain([0,d3.max(rankGroup(),nutrient)||1]).nice().range([bottom,top]);
  const alpha=alphabeticalFoods();const order=predictionOrder();
  const endpoints=rankGroup().map(food=>({id:food.id,y:current().revealed?scale(nutrient(food)):top+alpha.findIndex(other=>other.id===food.id)*step}));
  const labels=spreadLabels(endpoints,top,bottom,compact?32:42);
  rankGeometry={compact,width,height,top,bottom,step,left,axis,labelX,scale,labels};
  const root=d3.select(host);rankSvg=root.selectAll('svg').data([category]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`${category}: predicted rank linked to ${current().revealed?'actual '+metric()+' grams per 100 grams':'alphabetical placeholders; nutrient data hidden'}`);
  const svg=rankSvg;
  svg.selectAll('title').data([0]).join('title').text('Your predicted order and the actual nutrient values');
  svg.selectAll('.plot-field').data([0]).join('rect').attr('class','plot-field').attr('x',axis-16).attr('y',top-37).attr('width',width-axis+12).attr('height',bottom-top+73).attr('rx',compact?24:55).attr('fill',current().revealed?'#eceddc':'#eee4c7');
  svg.selectAll('.axis-title-left').data([0]).join('text').attr('class','axis-title-left plot-title').attr('x',compact?8:20).attr('y',38).text('Your prediction');
  svg.selectAll('.axis-sub-left').data([0]).join('text').attr('class','axis-sub-left plot-subtitle').attr('x',compact?8:20).attr('y',62).text('Most → least');
  svg.selectAll('.axis-title-right').data([0]).join('text').attr('class','axis-title-right plot-title').attr('x',compact?axis-26:axis-20).attr('y',38).attr('text-anchor',compact?'middle':'start').text(current().revealed?'Actual values':'Still hidden');
  svg.selectAll('.axis-sub-right').data([0]).join('text').attr('class','axis-sub-right plot-subtitle').attr('x',compact?axis-26:axis-20).attr('y',62).attr('text-anchor',compact?'middle':'start').text(current().revealed?`${metric()} · g / 100 g`:'Alphabetical placeholders');
  const numeric=svg.selectAll('.nutrient-axis').data([0]).join('g').attr('class','nutrient-axis').attr('transform',`translate(${axis},0)`);
  if(current().revealed)numeric.call(d3.axisLeft(scale).ticks(compact?4:5).tickSize(compact?8:15));else numeric.selectAll('*').remove();
  svg.selectAll('.ordinal-spine').data([0]).join('line').attr('class','ordinal-spine').attr('x1',left).attr('x2',left).attr('y1',top).attr('y2',bottom).attr('stroke','#b9956a').attr('stroke-dasharray','2 6');
  svg.selectAll('.axis-footnote').data([0]).join('text').attr('class','axis-footnote plot-subtitle').attr('x',axis).attr('y',height-20).attr('text-anchor','middle').text(current().revealed?'Same height = same amount':'No values revealed yet');
  const duration=animate&&!reduceMotion()?700:0;
  const positionY=food=>dragState?.id===food.id?dragState.y:top+order.indexOf(food.id)*step;
  const targetY=food=>current().revealed?scale(nutrient(food)):top+alpha.findIndex(other=>other.id===food.id)*step;
  const endX=food=>{if(!current().revealed)return axis;const same=rankGroup().filter(other=>nutrient(other)===nutrient(food));return axis+(same.indexOf(food)-(same.length-1)/2)*12;};
  const path=food=>{const y=positionY(food),target=targetY(food),end=endX(food);return `M${left},${y} C${left+(axis-left)*.45},${y} ${axis-(axis-left)*.4},${target} ${end},${target}`;};
  const links=svg.selectAll('.thread').data(rankGroup(),food=>food.id).join(enter=>enter.append('path').attr('class','thread').attr('fill','none').attr('d',path));
  links.interrupt().transition().duration(duration).attr('d',path);
  const targets=svg.selectAll('.actual-mark').data(rankGroup(),food=>food.id).join(enter=>{
    const g=enter.append('g').attr('class','actual-mark').attr('tabindex',0).attr('role','button');
    g.append('path').attr('class','label-leader').attr('fill','none');g.append('circle').attr('class','value-dot').attr('r',4.5);
    g.append('rect').attr('class','label-hit').attr('fill','transparent');g.append('text').attr('class','actual-name');g.append('text').attr('class','actual-number');return g;
  });
  targets.attr('aria-label',food=>`${name(food)}: ${current().revealed?fmt(nutrient(food))+' grams '+metric()+', actual rank '+actualRank(food):'nutrient value hidden'}. Select to trace.`)
    .on('mouseenter',(_,food)=>{if(!dragState){hoverFood=food.id;paintThreads();}}).on('mouseleave',()=>{if(!dragState){hoverFood=null;paintThreads();}}).on('click',(_,food)=>selectRankFood(food.id)).on('keydown',(event,food)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectRankFood(food.id);}});
  targets.select('.value-dot').interrupt().transition().duration(duration).attr('cx',endX).attr('cy',targetY);
  targets.select('.label-leader').interrupt().transition().duration(duration).attr('d',food=>`M${endX(food)+6},${targetY(food)} L${labelX-(compact?42:14)},${labels.get(food.id)}`);
  targets.select('.label-hit').attr('x',compact?labelX-43:labelX-10).attr('y',food=>labels.get(food.id)-18).attr('width',compact?45:width-labelX).attr('height',38);
  targets.select('.actual-name').attr('x',labelX).attr('text-anchor',compact?'end':'start').attr('y',food=>labels.get(food.id)-5).text(food=>compact?'':name(food));
  targets.select('.actual-number').attr('x',labelX).attr('text-anchor',compact?'end':'start').interrupt().transition().duration(duration).attr('y',food=>labels.get(food.id)+(compact?4:14)).text(food=>current().revealed?`${fmt(nutrient(food))}${compact?'':' g · #'+actualRank(food)}`:'?');
  const nodes=svg.selectAll('.prediction-food').data(rankGroup(),food=>food.id).join(enter=>{
    const g=enter.append('g').attr('class','prediction-food').attr('tabindex',0).attr('role','button');
    g.append('rect').attr('class','prediction-hit').attr('rx',6);g.append('text').attr('class','prediction-rank');g.append('image').attr('class','prediction-photo');g.append('text').attr('class','prediction-label');g.append('circle').attr('class','prediction-knot').attr('r',4);return g;
  });
  nodes.attr('aria-label',food=>`${name(food)}, your position ${order.indexOf(food.id)+1}${current().revealed?', actual rank '+actualRank(food):'. Drag or use arrow keys to reorder'}`)
    .attr('aria-pressed',food=>String(current().selected===food.id)).style('touch-action',current().revealed?'pan-y':'none')
    .on('mouseenter',(_,food)=>{if(!dragState){hoverFood=food.id;paintThreads();}}).on('mouseleave',()=>{if(!dragState){hoverFood=null;paintThreads();}})
    .on('click',(_,food)=>selectRankFood(food.id))
    .on('keydown',(event,food)=>{if(!current().revealed&&['ArrowUp','ArrowDown','Home','End'].includes(event.key)){event.preventDefault();const index=current().order.indexOf(food.id);changeOrder(food.id,event.key==='Home'?0:event.key==='End'?8:index+(event.key==='ArrowUp'?-1:1));}else if(event.key==='Enter'||event.key===' '){event.preventDefault();selectRankFood(food.id);}});
  nodes.interrupt().transition().duration(duration).attr('transform',food=>`translate(0,${positionY(food)})`);
  nodes.select('.prediction-hit').attr('x',0).attr('y',-step*.43).attr('width',left-5).attr('height',step*.86);
  nodes.select('.prediction-rank').attr('x',compact?2:12).attr('y',5).text(food=>order.indexOf(food.id)+1);
  nodes.select('.prediction-photo').attr('href',food=>food.sticker).attr('x',compact?16:37).attr('y',compact?-19:-29).attr('width',compact?35:72).attr('height',compact?38:58);
  nodes.select('.prediction-label').attr('x',compact?54:120).each(function(food){
    const text=d3.select(this);text.selectAll('*').remove();const words=name(food).split(' '),lines=[];let line='';const limit=compact?11:24;
    words.forEach(word=>{if(line&&(line+' '+word).length>limit){lines.push(line);line=word;}else line+=(line?' ':'')+word;});if(line)lines.push(line);
    lines.forEach((line,index)=>text.append('tspan').attr('x',compact?54:120).attr('y',index*15-(lines.length-1)*7+4).text(line));
  });
  nodes.select('.prediction-knot').attr('cx',left).attr('cy',0);
  nodes.on('pointerdown',function(event,food){
    if(current().revealed||event.button!==0)return;
    event.preventDefault();
    const element=this,originY=positionY(food);
    const svgY=pointerEvent=>{const point=svg.node().createSVGPoint();point.x=pointerEvent.clientX;point.y=pointerEvent.clientY;return point.matrixTransform(svg.node().getScreenCTM().inverse()).y;};
    const startY=svgY(event);let moved=false;
    current().selected=food.id;hoverFood=null;dragState={id:food.id,y:originY};
    updateRankControls();paintThreads();element.setPointerCapture(event.pointerId);
    element.onpointermove=moveEvent=>{
      if(moveEvent.pointerId!==event.pointerId)return;
      const delta=svgY(moveEvent)-startY;if(Math.abs(delta)>3)moved=true;
      dragState.y=Math.max(top,Math.min(bottom,originY+delta));
      d3.select(element).interrupt().attr('transform',`translate(0,${dragState.y})`);
      svg.selectAll('.thread').filter(other=>other.id===food.id).interrupt().attr('d',path);
      $('#chart-readout').textContent=`${name(food)}: move to position ${Math.round((dragState.y-top)/step)+1}. Values remain hidden.`;
    };
    const finish=finishEvent=>{
      if(finishEvent.pointerId!==event.pointerId)return;
      const index=Math.round((dragState.y-top)/step);dragState=null;
      element.onpointermove=null;element.onpointerup=null;element.onpointercancel=null;
      if(element.hasPointerCapture(event.pointerId))element.releasePointerCapture(event.pointerId);
      if(moved&&finishEvent.type!=='pointercancel')changeOrder(food.id,index);
      drawRankChart(true);describeSelection();
    };
    element.onpointerup=finish;element.onpointercancel=finish;
  });
  paintThreads();
}
function paintThreads(){
  if(!rankSvg)return;const active=hoverFood||current().selected;
  rankSvg.selectAll('.thread').attr('stroke',food=>food.id===active?threadInk:'#92795a').attr('stroke-width',food=>food.id===active?3.2:1.4).attr('opacity',food=>food.id===active?1:.23);
  if(!dragState)rankSvg.selectAll('.thread').filter(food=>food.id===active).raise();
  // Keep food labels and point markers above the crossing lines.
  if(!dragState)rankSvg.selectAll('.actual-mark,.prediction-food').raise();
  rankSvg.selectAll('.prediction-hit').attr('fill',food=>food.id===active?'#fff9e8':'transparent');
  rankSvg.selectAll('.prediction-knot,.value-dot').attr('fill',food=>food.id===active?threadInk:'#8e7456');
  rankSvg.selectAll('.label-leader').attr('stroke',food=>food.id===active?threadInk:'#a68f71').attr('stroke-width',food=>food.id===active?1.5:1).attr('opacity',food=>food.id===active?1:.6);
  rankSvg.selectAll('.actual-name,.actual-number').attr('fill',food=>food.id===active?threadInk:'#614c38');
  rankSvg.selectAll('.prediction-food').attr('aria-pressed',food=>String(food.id===current().selected));
}
function closestPair(){
  const sorted=[...rankGroup()].sort((a,b)=>nutrient(a)-nutrient(b));let pair=[sorted[0],sorted[1]];
  for(let i=1;i<sorted.length;i++)if(nutrient(sorted[i])-nutrient(sorted[i-1])<Math.abs(nutrient(pair[1])-nutrient(pair[0])))pair=[sorted[i-1],sorted[i]];
  return pair;
}
function renderInsights(){
  const order=current().snapshot;let pairs=0,reversed=0;
  for(let i=0;i<order.length;i++)for(let j=i+1;j<order.length;j++){const first=nutrient(foodById(order[i])),second=nutrient(foodById(order[j]));if(first===second)continue;pairs++;if(first<second)reversed++;}
  $('#order-insight').textContent=`${reversed} of ${pairs} comparable food pairs are reversed in your prediction. Pairs with equal nutrient values are excluded. This describes your ordering, not how large the nutrient differences are.`;
  const pair=closestPair(),gap=Math.abs(nutrient(pair[0])-nutrient(pair[1]));
  $('#gap-insight').textContent=gap===0?`${name(pair[0])} and ${name(pair[1])} share ${fmt(nutrient(pair[0]))} g of ${metric()} per 100 g. Their dots sit at the same height, even though their labels are separated.`:`${name(pair[0])} and ${name(pair[1])} are only ${fmt(gap)} g of ${metric()} apart per 100 g. A ranking gives them separate places; the numeric scale shows how close they really are.`;
}
function renderComparison(){optionsFor($('#compare-a'),current().compare[0]);optionsFor($('#compare-b'),current().compare[1]);drawComparison();}
function drawComparison(){
  const [a,b]=current().compare.map(foodById);if(!a||!b)return;
  const rows=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
  const host=$('#nutrition-comparison'),compact=host.clientWidth<650,width=compact?Math.max(280,host.clientWidth):1000,height=compact?680:560,left=compact?25:185,right=compact?width-30:900,rowHeight=compact?111:88,top=95;
  const root=d3.select(host);root.selectAll('*').remove();const svg=root.append('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`Nutrient comparison per 100 g: ${name(a)} and ${name(b)}. Each row has an independent zero-based scale.`);
  svg.append('image').attr('href',a.sticker).attr('x',compact?8:180).attr('y',0).attr('width',65).attr('height',60);
  svg.append('image').attr('href',b.sticker).attr('x',compact?width-75:825).attr('y',0).attr('width',65).attr('height',60);
  rows.forEach(([label,key,unit],index)=>{
    const y=top+index*rowHeight,va=a[key],vb=b[key],max=d3.max(rankGroup(),food=>food[key])||1;
    const x=d3.scaleLinear().domain([0,max]).nice().range([left,right]);
    const g=svg.append('g').attr('tabindex',0).attr('role','group').attr('aria-label',`${label}: ${name(a)} ${fmt(va)} ${unit}; ${name(b)} ${fmt(vb)} ${unit}, per 100 grams.`);
    g.append('text').attr('class','profile-label').attr('x',compact?left:0).attr('y',compact?y-40:y+5).text(label);
    g.append('g').attr('class','profile-axis').attr('transform',`translate(0,${y})`).call(d3.axisBottom(x).tickValues([0,x.domain()[1]]).tickFormat(value=>`${value} ${unit}`).tickSize(5));
    if(Number.isFinite(va)&&Number.isFinite(vb))g.append('line').attr('x1',x(va)).attr('x2',x(vb)).attr('y1',y).attr('y2',y).attr('stroke','#bdac8c').attr('stroke-width',4);
    [[a,va,threadInk,-13],[b,vb,comparisonInk,34]].forEach(([food,value,color,offset],seriesIndex)=>{
      if(!Number.isFinite(value))return;
      g.append('circle').attr('cx',x(value)).attr('cy',y).attr('r',seriesIndex===1?4:7).attr('fill',seriesIndex===1?color:'#fff7e8').attr('stroke',color).attr('stroke-width',2);
      g.append('text').attr('x',x(value)).attr('y',y+offset).attr('text-anchor',value===0?'start':value===x.domain()[1]?'end':'middle').attr('fill',color).attr('class','profile-value').text(`${fmt(value)} ${unit}`);
    });
  });
  $('#comparison-readout').textContent=a.id===b.id?'You selected the same food twice; all values overlap.':`${name(a)} (red outlined dot) and ${name(b)} (blue filled dot). Values use the selected database records, not a universal health score.`;
}
function renderSourceTable(){
  $('#ranking-source').textContent='Source: USDA FoodData Central, selected SR Legacy and FNDDS records. Accessed November 29, 2026. All nutrient values refer to 100 g edible portion. Your prediction is entered on this page and is not a population survey.';
  $('#shrimp-source').hidden=category!=='Protein';
  const table=document.createElement('table');table.innerHTML='<caption>Selected food records · values per 100 g edible portion</caption><thead><tr><th>Food / source record</th><th>kcal</th><th>Protein (g)</th><th>Fiber (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr></thead>';
  const body=table.createTBody();rankGroup().forEach(food=>{const row=body.insertRow(),cell=row.insertCell(),a=document.createElement('a');a.href=food.source_url;a.target='_blank';a.rel='noopener';a.textContent=food.preparation;cell.append(a);for(const key of ['energy_kcal_per_100g','protein_g_per_100g','fiber_g_per_100g','carbohydrate_g_per_100g','fat_g_per_100g'])row.insertCell().textContent=fmt(food[key]);});$('#data-table').replaceChildren(table);
}
