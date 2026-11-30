/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let distributionRevealed=false,revealMotion=false,revealBusy=false;
let profileBasis='weight', profileCategory='All', profileSelected=[], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rankingSelection={Protein:['chicken-breast','shrimp','beef-ribeye','whole-egg','edamame'],Vegetables:['kale','brussels-sprouts','broccoli','zucchini','cucumber'],Staples:['sweet-potato','taro','whole-wheat-bread','white-rice','rolled-oats']};
function rankingFoods(cat){return dataset.groups[cat].foods.filter(f=>rankingSelection[cat].includes(f.id));}
function rankGroup(){return rankingFoods(category);}
let dotsPaused=false;
function initRankStory(){
  profileSelected=[];Object.entries(rounds).forEach(([cat,r])=>{r.order=rankingFoods(cat).map(f=>f.id);r.steps={};for(const step of ['energy','nutrient']){const state={order:d3.shuffle([...r.order]),confirmed:false,adjusted:false};state.positions=Object.fromEntries(state.order.map((id,i)=>[id,30+i*128]));syncPositionEstimates(state);r.steps[step]=state;}r.revealed=false;r.selected=r.steps.energy.order[0];});
  $('#reveal-all').onclick=async()=>{
    if(revealBusy)return;revealBusy=true;$('#reveal-all').blur();$('#reveal-all').disabled=true;
    const workspace=$('#ranking-workspace');workspace.scrollIntoView({block:'start',behavior:'instant'});
    const oldChart=$('.workspace-charts').getBoundingClientRect(),board=$('.workspace-rankings');
    if(!reduceMotion()){
      const box=board.getBoundingClientRect(),ghost=board.cloneNode(true);ghost.removeAttribute('id');ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));ghost.inert=true;ghost.setAttribute('aria-hidden','true');
      Object.assign(ghost.style,{position:'fixed',left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',zIndex:10,pointerEvents:'none'});document.body.append(ghost);
      ghost.animate([{transform:'none',opacity:1},{transform:'translateX(-110%)',opacity:0}],{duration:600,easing:'cubic-bezier(.4,0,.2,1)'}).finished.finally(()=>ghost.remove());
    }
    distributionRevealed=true;Object.values(rounds).forEach(r=>{r.revealed=true;r.snapshot={energy:{...r.steps.energy.estimates},nutrient:{...r.steps.nutrient.estimates}};});
    revealMotion=true;renderRank();revealMotion=false;workspace.scrollIntoView({block:'start',behavior:'instant'});
    const charts=$('.workspace-charts'),next=charts.getBoundingClientRect();
    if(!reduceMotion())await charts.animate([{transform:`translate(${oldChart.left-next.left}px,${oldChart.top-next.top}px) scale(${oldChart.width/next.width},1)`,opacity:.65},{transform:'none',opacity:1}],{duration:800,easing:'cubic-bezier(.22,1,.36,1)'}).finished.catch(()=>{});
    revealBusy=false;updateRevealControls();workspace.scrollIntoView({block:'start',behavior:'instant'});
  };
  $('#edit-estimates').onclick=()=>{
    if(revealBusy)return;
    distributionRevealed=false;Object.values(rounds).forEach(r=>r.revealed=false);renderRank();
    $('#ranking-workspace').scrollIntoView({block:'start',behavior:'instant'});
    if(!reduceMotion())$('.workspace-rankings').animate([{transform:'translateX(-100%)',opacity:0},{transform:'none',opacity:1}],{duration:500,easing:'cubic-bezier(.22,1,.36,1)'});
  };
  document.querySelectorAll('[data-profile-basis]').forEach(b=>b.onclick=()=>{if(profileBasis===b.dataset.profileBasis)return;profileBasis=b.dataset.profileBasis;profileRanges={};profileHover=null;drawComparison(true);});
  $('#profile-category').onchange=e=>{profileCategory=e.target.value;profileHover=null;profileSelected=profileSelected.filter(id=>profileFoods().some(f=>f.id===id));drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
  $('#motion-toggle').onclick=()=>{dotsPaused=!dotsPaused;$('#rank-chart').classList.toggle('motion-paused',dotsPaused);$('#motion-toggle').textContent=dotsPaused?'Resume dot motion':'Pause dot motion';$('#motion-toggle').setAttribute('aria-pressed',String(dotsPaused));};
}
const categoryOrder=['Protein','Vegetables','Staples'];
const compactWorkspace=()=>window.matchMedia('(min-width:1200px)').matches;
function renderRank(){
  $('#ranking-workspace').classList.toggle('results-mode',distributionRevealed);
  const host=$('#rank-chart');host.innerHTML=categoryOrder.map(cat=>`<section class="rank-pair" data-pair="${cat}"><aside class="prediction-column"><h3>${cat}</h3><p>Drag either column. Higher means more per 100 g; gaps set the difference.</p><div class="dual-rankings">${['energy','nutrient'].map(step=>`<div><h4>${step==='energy'?'Calories':dataset.groups[cat].metric==='protein'?'Protein':'Fiber'}</h4><small>${step==='energy'?'kcal':'g'} / 100 g</small><ol class="free-rank-board" id="prediction-${cat}-${step}" aria-label="${cat} ${step} ranking"></ol></div>`).join('')}</div></aside><figure class="swarm-figure"><h3>${cat}: ${distributionRevealed?'prediction & reality':'your prediction'}</h3><p>Left to right: calories · stack height: ${dataset.groups[cat].metric}</p><div class="named-swarm" id="swarm-${cat}"></div><figcaption>${distributionRevealed?'Hollow dots = your prediction. Filled dots = measured values.':'Starting positions are arbitrary guesses. Drag to change them; no actual food values are shown.'} Each dot = ${cat==='Protein'?'1 g protein':'1 g fiber'} per 100 g. A partially filled dot represents the remaining fraction of a gram; hover for exact values.</figcaption></figure></section>`).join('');
  const boards=document.createElement('div');boards.className='workspace-rankings';const charts=document.createElement('div');charts.className='workspace-charts';host.querySelectorAll('.rank-pair').forEach(pair=>{boards.append(pair.querySelector('aside'));charts.append(pair.querySelector('figure'));});host.replaceChildren(boards,charts);
  const active=category;Object.keys(dataset.groups).forEach(cat=>{category=cat;renderPrediction();});category=active;
  $('#food-comparison').hidden=!distributionRevealed;$('.details').hidden=!distributionRevealed;
  drawRankChart();if(distributionRevealed){drawComparison();renderSourceTable();}else{$('#data-table').replaceChildren();$('#ranking-source').textContent='Prediction stage: all chart values come from your estimates. Actual values and source records appear after Reveal.';}
  updateRevealControls();
}
function updateRevealControls(){
  $('#reveal-all').disabled=revealBusy;$('#reveal-all').hidden=distributionRevealed;$('#edit-estimates').hidden=!distributionRevealed;
  $('.ranking-tools p').textContent=distributionRevealed?'Your prediction is shown in pale gray. Tomato-red dots show the real data. Each dot = 1 g. Predictions and real data use the same calorie scale; partial fills preserve decimals.':'Five foods per group. Drag to rank and adjust the gaps. Higher means more per 100 g. Starting positions are guesses, not actual values.';
  $('#reveal-status').textContent=distributionRevealed?'Your predictions are preserved in hollow dots. Select a food to compare exact values.':'Reveal whenever you are ready. Both columns update the chart immediately.';
}
function selectFood(id){category=foodById(id).category;current().selected=id;renderPrediction();drawRankChart();if(distributionRevealed)drawComparison();}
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
  Object.entries(dataset.groups).forEach(([cat,sourceGroup])=>{const group={...sourceGroup,foods:rankingFoods(cat)};
    const host=$('#swarm-'+cat);if(!host)return;
    const compact=compactWorkspace(),r=rounds[cat],width=Math.max(compact?480:760,host.clientWidth),height=compact?185:400,base=compact?112:238,top=compact?12:30;
    const nutrientMax=cat==='Protein'?30:12,unit=1;
    const axisMax=cat==='Protein'?300:cat==='Vegetables'?100:400;
    const energy=Object.fromEntries(Object.entries(r.steps.energy.estimates).map(([id,v])=>[id,v/100*axisMax])),nutrients=Object.fromEntries(Object.entries(r.steps.nutrient.estimates).map(([id,v])=>[id,v/100*nutrientMax]));
    const oldX=f=>r.snapshot.energy[f.id]/100*axisMax,oldY=f=>r.snapshot.nutrient[f.id]/100*nutrientMax;
    const nutrientKey=group.metric+'_g_per_100g',maxEnergy=d3.max(group.foods,f=>f.energy_kcal_per_100g),maxNutrient=d3.max(group.foods,f=>f[nutrientKey]);
    const actualX=f=>f.energy_kcal_per_100g,actualY=f=>f[nutrientKey];
    const ex=f=>distributionRevealed?actualX(f):energy[f.id],ny=f=>distributionRevealed?actualY(f):nutrients[f.id];
    const hasHeight=true;
    const x=d3.scaleLinear().domain([0,axisMax]).clamp(true).range([70,width-(compact?22:65)]),y=d3.scaleLinear().domain([0,nutrientMax]).range([base,top]);
    const svg=d3.select(host).selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`${cat}: ${distributionRevealed?'actual and predicted':'predicted'} kcal per 100 g horizontally, grams of ${group.metric} per 100 g vertically.`);svg.selectAll('*').remove();
    svg.append('defs').append('marker').attr('id','trail-arrow-'+cat).attr('viewBox','0 -3 6 6').attr('refX',6).attr('refY',0).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto').append('path').attr('d','M0,-3L6,0L0,3').attr('fill','none').attr('stroke','#b43c2a');
    svg.append('g').attr('class','distribution-axis').attr('transform',`translate(0,${base})`).call(d3.axisBottom(x).ticks(5));
    svg.append('text').attr('class','distribution-unit').attr('x',compact?24:70).attr('y',compact?10:14).text(hasHeight?`${group.metric[0].toUpperCase()+group.metric.slice(1)} (g / 100 g) · each dot = ${unit} g · partial fill = fraction`:'Nutrient height: not estimated yet');
    svg.append('text').attr('class','distribution-unit').attr('x',width/2).attr('y',base+29).attr('text-anchor','middle').text('Calories (kcal / 100 g) →');
    const ordered=[...group.foods].sort((a,b)=>ex(a)-ex(b)),labels=new Map();
    const labelTop=base+48;
    const measure=document.createElement('canvas').getContext('2d');measure.font=`${compact?12:13}px "DM Sans"`;
    const widths=ordered.map(f=>measure.measureText(name(f)).width+12),labelXs=ordered.map(f=>x(ex(f)));
    labelXs[0]=Math.max(labelXs[0],widths[0]/2+6);
    for(let i=1;i<labelXs.length;i++)labelXs[i]=Math.max(labelXs[i],labelXs[i-1]+(widths[i-1]+widths[i])/2+6);
    if(labelXs.at(-1)>width-widths.at(-1)/2-6){labelXs[labelXs.length-1]=width-widths.at(-1)/2-6;for(let i=labelXs.length-2;i>=0;i--)labelXs[i]=Math.min(labelXs[i],labelXs[i+1]-(widths[i]+widths[i+1])/2-6);}
    ordered.forEach((f,i)=>labels.set(f.id,{x:labelXs[i],y:labelTop,anchor:'middle'}));
    svg.attr('viewBox',`0 0 ${width} ${labelTop+22}`);
    host.querySelectorAll('.food-tooltip').forEach(el=>el.remove());
    const tips=['guess','actual'].map(state=>{const el=document.createElement('div');el.className='food-tooltip food-tooltip-'+state;el.hidden=true;el.setAttribute('role','tooltip');host.append(el);return el;});
    const hide=()=>{tips.forEach(el=>el.hidden=true);svg.selectAll('.tooltip-leader').remove();svg.classed('has-food-focus',false);svg.selectAll('.stack-food').classed('food-focused',false);};
    const show=f=>{
      svg.classed('has-food-focus',true);svg.selectAll('.stack-food').classed('food-focused',d=>d.id===f.id).filter(d=>d.id===f.id).raise();
      svg.selectAll('.tooltip-leader').remove();tips.forEach(el=>el.hidden=true);
      const rect=svg.node().getBoundingClientRect(),hostRect=host.getBoundingClientRect(),scale=rect.width/width;
      const offsetX=rect.left-hostRect.left+host.scrollLeft,offsetY=rect.top-hostRect.top+host.scrollTop;
      const states=distributionRevealed?[{title:'Your guess',energy:oldX(f),nutrient:oldY(f),tip:tips[0],color:'#87929c'},{title:'Actual',energy:actualX(f),nutrient:actualY(f),tip:tips[1],color:'#b43c2a'}]:[{title:'Your guess',energy:ex(f),nutrient:ny(f),tip:tips[0],color:'#87929c'}];
      const boxes=[];
      states.forEach((state,i)=>{
        const {tip}=state;tip.replaceChildren();const heading=document.createElement('strong');heading.textContent=state.title;const value=document.createElement('span');value.textContent=`${fmt(state.energy)} kcal · ${fmt(state.nutrient)} g ${group.metric}`;tip.append(heading,value);tip.hidden=false;
        const px=offsetX+x(state.energy)*scale,py=offsetY+y(state.nutrient)*scale;
        const w=tip.offsetWidth,h=tip.offsetHeight;
        const preferLeft=states.length===2?state.energy<=states[1-i].energy:px>rect.width/2;
        let left=preferLeft?px-w-12:px+12;
        left=Math.max(8,Math.min(left,Math.max(rect.width,host.clientWidth)-w-8));
        let top=Math.max(2,py-h/2);
        if(boxes.some(b=>left<b.left+b.w+8&&left+w+8>b.left&&top<b.top+b.h+6&&top+h+6>b.top))top=boxes[0].top+boxes[0].h+8;
        tip.style.left=left+'px';tip.style.top=top+'px';boxes.push({left,top,w,h});
        svg.append('line').attr('class','tooltip-leader').attr('pointer-events','none').attr('x1',x(state.energy)).attr('y1',y(state.nutrient)).attr('x2',(Math.max(left,Math.min(px,left+w))-offsetX)/scale).attr('y2',(top+h/2-offsetY)/scale).attr('stroke',state.color).attr('stroke-width',1).attr('opacity',.8);
      });
    };
    const groups=svg.append('g').selectAll('g').data(group.foods).join('g').attr('class','stack-food').attr('role','button').attr('tabindex',0).attr('aria-label',f=>`${name(f)}, ${distributionRevealed?'actual':'estimated'} ${fmt(ex(f))} kcal per 100 g${hasHeight?', '+group.metric+' '+fmt(ny(f))+' g per 100 g':''}`).on('mouseenter',function(_,f){show(f);d3.select(this).raise();}).on('mouseleave',hide).on('blur',hide).on('focus',(_,f)=>show(f)).on('click',(_,f)=>show(f)).on('keydown',(e,f)=>{if(e.key==='Escape')hide();if(e.key==='Enter'||e.key===' '){e.preventDefault();show(f);}});
    groups.each(function(f,foodIndex){
      const g=d3.select(this),active=false,color=distributionRevealed?'#b43c2a':'#20252a',count=Math.ceil(ny(f)/unit-1e-9),oldCount=distributionRevealed?Math.ceil(oldY(f)/unit-1e-9):0;
      g.append('line').attr('x1',x(ex(f))).attr('x2',x(ex(f))).attr('y1',base).attr('y2',y(ny(f))).attr('stroke','transparent').attr('stroke-width',16);
      const circleY=j=>y((j+1)*unit);
      if(distributionRevealed){
        g.append('line').attr('class','prediction-hit').attr('x1',x(oldX(f))).attr('x2',x(oldX(f))).attr('y1',base).attr('y2',y(oldY(f))).attr('stroke','transparent').attr('stroke-width',16);
        const trail=g.append('line').attr('class','estimate-shift').attr('marker-end',`url(#trail-arrow-${cat})`).attr('x1',x(oldX(f))).attr('y1',y(oldY(f))).attr('x2',x(actualX(f))).attr('y2',y(actualY(f))).attr('stroke','#c5cbd1').attr('stroke-dasharray','3 4').attr('pointer-events','none');
        if(revealMotion&&!reduceMotion())trail.attr('x2',x(oldX(f))).attr('y2',y(oldY(f))).transition().delay(300+foodIndex*120).duration(1200).ease(d3.easeCubicInOut).attr('x2',x(actualX(f))).attr('y2',y(actualY(f)));
        g.selectAll('.estimate-ghost').data(d3.range(oldCount)).join('circle').attr('class','estimate-ghost').attr('cx',x(oldX(f))).attr('cy',circleY).attr('r',compact?1.4:2.6).attr('fill','none').attr('stroke','#afb9c2').attr('opacity',active?1:.5).attr('stroke-dasharray',j=>{const fraction=Math.min(1,oldY(f)/unit-j),c=2*Math.PI*(compact?1.4:2.6);return `${c*fraction} ${c*(1-fraction)}`;});}
      if(hasHeight){
        const radius=compact?2:2.6,arc=d3.arc().innerRadius(0).outerRadius(radius).startAngle(0);
        const dots=g.selectAll('.dot-position').data(d3.range(count)).join('g').attr('class','dot-position').attr('transform',j=>`translate(${x(ex(f))},${circleY(j)})`);
        dots.each(function(j){const fraction=Math.max(0,Math.min(1,ny(f)/unit-j));
          const mark=d3.select(this).append('g').attr('class','stack-dot').attr('data-fraction',fraction.toFixed(4)).style('--worm-delay',`${-j*.16-group.foods.indexOf(f)*.37}s`).style('--worm-duration',`${2.8+group.foods.indexOf(f)%4*.3}s`);
          mark.append('circle').attr('r',radius).attr('fill','none').attr('stroke',color).attr('stroke-width',.55).attr('opacity',.45);
          mark.append('path').attr('class','dot-fill').attr('d',arc({endAngle:2*Math.PI*fraction})).attr('fill',color).attr('opacity',.8);
        });
        if(revealMotion&&!reduceMotion())dots.attr('transform',j=>`translate(${x(oldX(f))},${circleY(Math.min(j,Math.max(0,oldCount-1)))})`).transition().delay(300+foodIndex*120).duration(1200).ease(d3.easeCubicInOut).attr('transform',j=>`translate(${x(actualX(f))},${circleY(j)})`);
      }
      g.append('circle').attr('class','stack-anchor').attr('cx',x(ex(f))).attr('cy',base).attr('r',4).attr('fill',hasHeight?'#fff':color).attr('stroke',color);
      const label=labels.get(f.id);g.append('path').attr('d',`M${x(ex(f))},${base+5} L${label.x},${label.y-12}`).attr('stroke',active?'#b43c2a':'#d3d9df').attr('opacity',active?.8:.35).attr('fill','none');
      g.append('text').attr('class','food-direct-label').attr('x',label.x).attr('y',label.y).attr('text-anchor',label.anchor).attr('font-size',compact?12:13).attr('font-weight',400).style('paint-order','stroke').style('stroke','#fff7e8').style('stroke-width','3px').style('stroke-linejoin','round').text(name(f));
    });
  });
}
function profileFoods(){return categoryOrder.flatMap(rankingFoods).filter(f=>profileCategory==='All'||f.category===profileCategory);}
function profileValue(f,key){const v=f[key];return Number.isFinite(v)?profileBasis==='calories'?(f.energy_kcal_per_100g>0?v*100/f.energy_kcal_per_100g:NaN):v:NaN;}
function passes(food){return Object.entries(profileRanges).every(([key,range])=>{const v=profileValue(food,key);return Number.isFinite(v)&&v>=range[0]-1e-8&&v<=range[1]+1e-8;});}
function toggleProfile(id){profileSelected=profileSelected.includes(id)?profileSelected.filter(x=>x!==id):[...profileSelected.slice(-1),id];profileHover=null;drawComparison();}
function drawComparison(animate=false){
  if(!distributionRevealed)return;
  const group=profileFoods(),width=1100,height=485,top=86,bottom=400;
  const keys=[profileKeys[0],profileKeys[3],...(profileBasis==='weight'?[profileKeys[4]]:[]),profileKeys[2],profileKeys[1]];
  const basis=profileBasis==='weight'?'100 g':'100 kcal';
  document.querySelectorAll('[data-profile-basis]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.profileBasis===profileBasis)));
  $('#profile-basis-note').textContent=profileBasis==='weight'?'Equal weight. Compare the nutrients in 100 g of each food.':'Equal energy. Compare nutrients per 100 kcal; the corresponding food weight varies. Ranges reset when the basis changes.';
  const x=d3.scalePoint().domain(keys.map(k=>k[1])).range([65,870]);
  // Fixed domains across category/range filters, computed from all available records in the chosen unit.
  const scales=Object.fromEntries(keys.map(([,key])=>[key,d3.scaleLinear().domain([0,d3.max(foods,f=>profileValue(f,key))||1]).nice().range([bottom,top])]));
  const svg=d3.select('#nutrition-comparison').selectAll('svg').data([0]).join('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('role','group').attr('aria-label',`Food nutrient profiles per ${basis}. Drag on an axis to filter.`);
  const layer=svg.selectAll('.profile-paths').data([0]).join('g').attr('class','profile-paths');
  const line=d3.line().defined(d=>Number.isFinite(d[1]));
  const pathFor=f=>line(keys.map(([,key])=>[x(key),scales[key](profileValue(f,key))]));
  const paths=layer.selectAll('.profile-line').data(group,f=>f.id).join('path').attr('class','profile-line').attr('fill','none').attr('tabindex',0).attr('role','button').attr('aria-label',f=>`Compare ${name(f)}`).attr('stroke-dasharray',f=>profileSelected.indexOf(f.id)===1?'7 3':null)
    .on('mouseenter',(_,f)=>{profileHover=f.id;paint();}).on('mouseleave',()=>{profileHover=null;paint();}).on('focus',(_,f)=>{profileHover=f.id;paint();}).on('blur',()=>{profileHover=null;paint();}).on('click',(_,f)=>toggleProfile(f.id)).on('keydown',(e,f)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleProfile(f.id);}});
  paths.interrupt();if(animate&&!reduceMotion())paths.transition().duration(650).ease(d3.easeCubicInOut).attr('d',pathFor);else paths.attr('d',pathFor);
  svg.selectAll('.parallel-axis,.profile-detail').remove();
  keys.forEach(([label,key,unit])=>{
    const axis=svg.append('g').attr('class','parallel-axis').attr('transform',`translate(${x(key)},0)`);axis.call(d3.axisLeft(scales[key]).ticks(5).tickSize(4));
    axis.append('text').attr('class','axis-name').attr('y',29).attr('text-anchor','middle').text(label==='Energy'?'Calories':label==='Carbohydrate'?'Carbs':label);
    axis.append('text').attr('class','axis-unit').attr('y',49).attr('text-anchor','middle').text(`${unit} / ${basis}`);
    axis.append('text').attr('class','range-label').attr('y',437).attr('text-anchor','middle');
    const brush=d3.brushY().extent([[-18,top],[18,bottom]]).on('brush end',event=>{if(!event.sourceEvent)return;if(event.selection)profileRanges[key]=event.selection.map(scales[key].invert).sort((a,b)=>a-b);else delete profileRanges[key];paint();});
    const bg=axis.append('g').attr('class','parallel-brush').attr('tabindex',0).attr('role','group').attr('aria-label',`${label} range filter. Drag vertically; Escape clears this range.`).call(brush).on('keydown',e=>{if(e.key==='Escape'){delete profileRanges[key];bg.call(brush.move,null);paint();}});
    if(profileRanges[key])bg.call(brush.move,profileRanges[key].map(scales[key]).sort((a,b)=>a-b));
  });
  const detail=svg.append('g').attr('class','profile-detail').attr('pointer-events','none');
  const rack=$('#profile-stickers');rack.replaceChildren();const categoryColors={Protein:'#946552',Vegetables:'#50765b',Staples:'#a18232'};categoryOrder.forEach(cat=>{const members=group.filter(f=>f.category===cat);if(!members.length)return;const section=document.createElement('section');section.className='profile-food-group';section.style.setProperty('--category-color',categoryColors[cat]);const heading=document.createElement('h4');heading.textContent=cat;section.append(heading);members.forEach(f=>{const b=document.createElement('button');b.className='profile-sticker';b.dataset.profileFood=f.id;b.innerHTML=`<img src="${f.sticker}" alt=""><span>${name(f)}</span>`;b.onclick=()=>toggleProfile(f.id);b.onmouseenter=b.onfocus=()=>{profileHover=f.id;paint();};b.onmouseleave=b.onblur=()=>{profileHover=null;paint();};section.append(b);});rack.append(section);});
  function paint(){
    const selected=profileSelected.filter(id=>group.some(f=>f.id===id));
    const color=f=>selected.length?(profileColors[selected.indexOf(f.id)]||'#8d9189'):categoryColors[f.category];
    paths.attr('stroke',color).attr('stroke-width',f=>selected.includes(f.id)||profileHover===f.id?3:1.5).attr('opacity',f=>!passes(f)?.035:profileHover?profileHover===f.id?1:.12:selected.includes(f.id)?1:selected.length?.17:.52);
    paths.filter(f=>selected.includes(f.id)||profileHover===f.id).raise();detail.selectAll('*').remove();
    const display=(profileHover?[profileHover]:selected).map(foodById).filter(f=>passes(f));
    const lastKey=keys.at(-1)[1],ends=display.map(f=>({f,y:scales[lastKey](profileValue(f,lastKey))})).sort((a,b)=>a.y-b.y);
    if(ends.length===2&&ends[1].y-ends[0].y<30){ends[0].y=Math.max(top,ends[0].y-15);ends[1].y=ends[0].y+30;}
    ends.forEach(({f,y:labelY})=>{const actualY=scales[lastKey](profileValue(f,lastKey));detail.append('path').attr('d',`M870,${actualY}L895,${labelY}H904`).attr('stroke',color(f)).attr('fill','none');detail.append('text').attr('x',910).attr('y',labelY+4).attr('class','profile-end-label').attr('fill',color(f)).text(name(f));});
    display.forEach((f,series)=>{keys.forEach(([,key,unit])=>{const v=profileValue(f,key);if(!Number.isFinite(v))return;detail.append('circle').attr('cx',x(key)).attr('cy',scales[key](v)).attr('r',4).attr('fill',color(f));detail.append('text').attr('class','profile-value').attr('x',x(key)+9).attr('y',scales[key](v)+(series?18:-10)).attr('fill',color(f)).text(`${fmt(v)} ${unit}`);});});
    const count=group.filter(passes).length;$('#filter-count').textContent=`${count} of ${group.length} foods match${count===0?' — clear a range to explore again.':''}`;
    svg.selectAll('.parallel-axis').each(function(_,i){const key=keys[i][1],r=profileRanges[key];d3.select(this).select('.range-label').text(r?`${fmt(r[0])}–${fmt(r[1])}`:'Drag to filter');});
    $$('#profile-stickers button').forEach(b=>{const i=selected.indexOf(b.dataset.profileFood);b.setAttribute('aria-pressed',String(i>=0));b.style.setProperty('--food-color',profileColors[i]||'#374936');b.classList.toggle('excluded',!passes(foodById(b.dataset.profileFood)));b.classList.toggle('profile-hovered',profileHover===b.dataset.profileFood);});
    $('#profile-legend').replaceChildren(...selected.map((id,i)=>{const f=foodById(id),el=document.createElement('span');el.className='legend-item';el.style.setProperty('--food-color',profileColors[i]);el.textContent=`${name(f)}${profileBasis==='calories'?` · ${fmt(10000/f.energy_kcal_per_100g)} g of food = 100 kcal`:''}${passes(f)?'':' · outside range'}`;return el;}));
    if(!selected.length)$('#profile-legend').textContent='These 15 foods: category colors show their nutrient profiles. Hover to follow one food; click to compare two.';
  }
  paint();
}
function renderSourceTable(){
  $('#ranking-source').textContent='Source: USDA FoodData Central, selected Foundation, SR Legacy and FNDDS records. Accessed November 29–30, 2026. All nutrient values refer to 100 g edible portion. Your prediction is entered on this page and is not a population survey.';
  $('#shrimp-source').hidden=false;
  const table=document.createElement('table');table.innerHTML='<caption>Selected food records · values per 100 g edible portion</caption><thead><tr><th>Food / source record</th><th>kcal</th><th>Protein (g)</th><th>Fiber (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr></thead>';
  const body=table.createTBody();foods.forEach(food=>{const row=body.insertRow(),cell=row.insertCell(),a=document.createElement('a');a.href=food.source_url;a.target='_blank';a.rel='noopener';a.textContent=food.preparation;cell.append(a);for(const key of ['energy_kcal_per_100g','protein_g_per_100g','fiber_g_per_100g','carbohydrate_g_per_100g','fat_g_per_100g'])row.insertCell().textContent=fmt(food[key]);});$('#data-table').replaceChildren(table);
}
