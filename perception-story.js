/* Two distinct questions: reported ranks per 100 g, then reference protein per 100 kcal. */
let perceptionData=null,perceptionFrame=0,lastPerceptionPosition=null;
const clampStory=v=>Math.max(0,Math.min(1,v));
function initRankStory(){
  distributionRevealed=true;
  window.addEventListener('scroll',()=>{if(!perceptionFrame)perceptionFrame=requestAnimationFrame(()=>{perceptionFrame=0;updatePerception();});},{passive:true});
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{if(perceptionData){drawPerception();updatePerception();}});
  fetch('data/participant-spacing.json').then(r=>{if(!r.ok)throw Error('Response data unavailable');return r.json();}).then(data=>{
    const task=data.tasks.find(t=>t.category==='Protein'&&t.metric==='Protein');
    if(data.n!==30||!task||task.foods.length!==5||task.foods.some(f=>f.responses.length!==30))throw Error('Incomplete response dataset');
    perceptionData=task.foods.map(f=>({...f,rank:1+task.foods.filter(o=>o.value>f.value).length,counts:d3.range(1,6).map(n=>f.responses.filter(r=>r.rank===n).length),density:f.value/foodById(f.id).energy_kcal_per_100g*100}));
    drawPerception();updatePerception();
  }).catch(e=>{$('#perception-question').textContent='The responses could not load. Please refresh to try again.';console.error(e);});
}
function renderRank(){renderSourceTable();}
function drawRankChart(){if(perceptionData){drawPerception();updatePerception();}}
function drawPerception(){
  lastPerceptionPosition=null;
  const small=innerWidth<800,W=small?600:1200,H=600,left=small?140:220,right=small?525:780;
  const rows=[...perceptionData].sort((a,b)=>a.name.localeCompare(b.name));
  const svg=d3.select('#perception-chart').selectAll(':scope > svg').data([null]).join('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','img').attr('aria-label','Five protein foods: 30 participant rankings compared with USDA ranks, followed by protein per 100 kcal. Exact counts and values are in the data table below.');
  svg.selectAll('*').remove();
  const rankScene=svg.append('g').attr('class','rank-scene');
  const densityScene=svg.append('g').attr('class','density-scene');
  function foodArt(g,f,x,y,size){
    const asset=f.id==='beef-ribeye'?'ribeye-v1':f.id==='edamame'?'edamame-unpacked-v2':`${f.id}-unpacked-v1`;
    return g.append('image').attr('href',`assets/illustrations/${asset}.png`).attr('x',x).attr('y',y).attr('width',size).attr('height',size);
  }
  function foodLabel(g,f){
    foodArt(g,f,0,-22,small?36:50);
    const text=g.append('text').attr('class','food-row-name').attr('x',small?42:62).attr('y',-5);
    const parts=f.name.split(' ');if(parts.join(' ').length>12){text.append('tspan').attr('x',small?42:62).text(parts[0]);text.append('tspan').attr('x',small?42:62).attr('dy',23).text(parts.slice(1).join(' '));}else text.attr('y',6).text(f.name);
  }
  const rx=d3.scalePoint().domain([1,2,3,4,5]).range([small?65:85,right]);
  [1,2,3,4,5].forEach(n=>{
    rankScene.append('text').attr('class','rank-column-title').attr('x',rx(n)).attr('y',25).attr('text-anchor','middle').text(`#${n}`);
    rankScene.append('line').attr('class','perception-grid').attr('x1',rx(n)).attr('x2',rx(n)).attr('y1',45).attr('y2',555);
  });
  rankScene.append('text').attr('class','scale-caption').attr('x',rx(1)).attr('y',588).attr('text-anchor','middle').text('Most protein');
  rankScene.append('text').attr('class','scale-caption').attr('x',right).attr('y',588).attr('text-anchor','middle').text('Least protein');
  rows.forEach((f,i)=>{
    const y=100+i*100,g=rankScene.append('g').attr('transform',`translate(0,${y})`);
    g.append('title').text(f.name);
    const truth=g.append('g').attr('class','rank-truth').attr('aria-label',`${f.name}: actual rank ${f.rank}, ${f.value} g protein per 100 g`);
    truth.append('rect').attr('x',rx(f.rank)-(small?54:70)).attr('y',-57).attr('width',small?108:140).attr('height',109).attr('rx',6).attr('fill','#b6d2da').attr('fill-opacity',.65);
    truth.append('title').text(`${f.name}: actual rank #${f.rank} · ${f.value} g protein / 100 g`);
    g.append('line').attr('class','row-guide').attr('x1',rx(1)-56).attr('x2',right+56).attr('y1',52).attr('y2',52);
    f.counts.forEach((count,j)=>{
      const label=`${f.name}: ${count} of 30 participants chose rank ${j+1}. Actual rank: ${f.rank}; ${f.value} g protein per 100 g.`;
      const cell=g.append('g').datum({correct:j+1===f.rank}).attr('class','rank-responses').attr('role','img').attr('tabindex',0).attr('aria-label',label);
      cell.append('title').text(label);
      for(let k=0;k<count;k++)foodArt(cell,f,rx(j+1)+(k%6-2.5)*(small?16:22)-(small?9:11),29-Math.floor(k/6)*16,small?18:22).attr('data-food-id',f.id).attr('class',`response-sticker${j+1===f.rank&&k===0?' chosen-sticker':''}`);
    });
  });
  const max=d3.max(rows,f=>f.density),dx=d3.scaleLinear().domain([0,Math.ceil(max/5)*5]).range([left,right]);
  dx.ticks(4).forEach(v=>{densityScene.append('line').attr('class','perception-grid').attr('x1',dx(v)).attr('x2',dx(v)).attr('y1',45).attr('y2',555);densityScene.append('text').attr('class','scale-caption').attr('x',dx(v)).attr('y',585).attr('text-anchor','middle').text(v);});
  densityScene.append('text').attr('class','scale-caption').attr('x',left).attr('y',25).text('Protein (g) per 100 kcal');
  const ordered=[...rows].sort((a,b)=>b.density-a.density);
  rows.forEach((f,i)=>{
    const d={f,sourceX:rx(f.rank)-2.5*(small?16:22),sourceY:100+i*100+29+(small?9:11),rankY:90+(f.rank-1)*100,densityY:90+ordered.indexOf(f)*100,centerX:small?185:470,finalX:small?30:45,initialSize:small?18:22,left,barWidth:dx(f.density)-left};
    const g=svg.append('g').datum(d).attr('class','moving-food');
    foodArt(g,f,0,0,22).attr('class','moving-sticker');
    g.append('text').attr('class','moving-rank').attr('text-anchor','end').text(`#${f.rank}`);
    const label=g.append('text').attr('class','food-row-name moving-name');
    const words=f.name.split(' ');label.append('tspan').text(words[0]);if(words.length>1)label.append('tspan').attr('dy',22).text(words.slice(1).join(' '));
    g.append('text').attr('class','rank-reference-value moving-protein').attr('y',40).text(`${f.value} g / 100 g`);
    g.append('rect').attr('class','density-bar').attr('x',left).attr('y',-15).attr('height',30).attr('rx',2).attr('fill',f===ordered[0]?'#236e82':'#9bb6bc');
    g.append('text').attr('class','density-value').attr('y',6).text(`${f.density.toFixed(1)} g`);
    g.append('title').text(`${f.name}: ${f.value} g protein / 100 g; ${f.density.toFixed(2)} g protein / 100 kcal`);
  });
  $('#perception-data-table').innerHTML=`<table><caption>30 responses · five foods · protein rankings per 100 g</caption><thead><tr><th>Food</th>${[1,2,3,4,5].map(n=>`<th>#${n} votes</th>`).join('')}<th>Actual rank</th><th>Protein / 100 g</th><th>kcal / 100 g</th><th>Protein / 100 kcal</th></tr></thead><tbody>${rows.map(f=>`<tr><th><a href="${f.source}" target="_blank" rel="noopener">${f.name}</a></th>${f.counts.map(n=>`<td>${n}</td>`).join('')}<td>#${f.rank}</td><td>${f.value} g</td><td>${foodById(f.id).energy_kcal_per_100g}</td><td>${f.density.toFixed(2)} g</td></tr>`).join('')}</tbody></table>`;
  const egg=rows.find(f=>f.id==='whole-egg'),top=[...rows].sort((a,b)=>a.rank-b.rank)[0];
  const cards=[
    ['The question','Who did we think had the most protein?',`Thirty people ranked these five foods by protein per <strong>100 g of food</strong>. First place means the most protein.`],
    ['The guesses','Thirty guesses for each food.',`Each mini food illustration represents one person’s answer. See how the choices spread across the five ranks.`],
    ['The reference','The actual ranks light up.',`Blue backgrounds mark the ranking in the selected USDA records. <strong>${egg.counts[0]} people put whole egg first; the reference places it fifth.</strong>`],
    ['Keep the correct ranks','Let the other guesses fade.',`Only the highlighted rank remains for each food. Now we can see the reference order more clearly.`],
    ['One food, one place','Follow one illustration from each group.',`One sticker grows out of each highlighted cell. It now represents the food, rather than a participant.`],
    ['Equal weight','Most protein to least protein.',`For <strong>100 g of each food</strong>, the order is chicken breast, shrimp, beef ribeye, edamame, then whole egg.`],
    ['Equal energy','Same calories. More protein?',`The foods move aside as bars grow to show protein in <strong>100 kcal</strong>. The order still follows the previous, equal-weight ranking.`],
    ['A new ranking','Watch the order change.',`Now the same five foods rearrange from the most to the least protein <strong>per 100 kcal</strong>.`],
    ['Protein density',`${ordered[0].name} comes out on top.`,`For the same 100 kcal, it supplies <strong>${ordered[0].density.toFixed(1)} g protein</strong>.`, 'A protein-density comparison, not an overall health ranking.']
  ];
  $('.perception-cards').innerHTML=cards.map(([kicker,title,copy,note],i)=>`<div class="perception-card-step" data-phase="${i}"><article class="perception-card"><p class="perception-card-kicker">${i+1} / ${cards.length} · ${kicker}</p><h4>${title}</h4><p>${copy}</p>${note?`<p class="perception-card-note">${note}</p>`:''}</article></div>`).join('');
}

let perceptionAwaitingHandoff=false;
function updatePerception(){
  if(!perceptionData)return;
  const rect=$('#perception-story').getBoundingClientRect();
  const intro=Math.max(0,-rect.top/innerHeight);
  const awaitingHandoff=!reduceMotion()&&rect.top>1;
  $('.perception-stage').style.visibility=awaitingHandoff?'hidden':'visible';
  // The overlapping ranking section must not intercept the live kitchen controls.
  $('#explore').style.pointerEvents=awaitingHandoff?'none':'';
  if(awaitingHandoff&&perceptionAwaitingHandoff)return;
  perceptionAwaitingHandoff=awaitingHandoff;
  const p=reduceMotion()?8:Math.max(1,Math.min(8,((intro-3)-.30)/1.05));
  const position=intro<3?`intro:${intro}`:`rank:${p}`;
  if(position===lastPerceptionPosition)return;lastPerceptionPosition=position;
  paintPerception(p);
  paintKitchenBridge(intro);
  alignPerceptionCaptions();
}
function paintPerception(p){
  const reduced=reduceMotion(),ease=v=>d3.easeCubicInOut(clampStory(v));
  const reveal=clampStory(p),highlight=clampStory(p-1),discard=ease(p-2),extract=ease(p-3),gather=ease(p-4),shift=ease(p-5),sort=ease(p-6.5);
  const svg=d3.select('#perception-chart > svg');
  svg.select('.rank-scene').attr('opacity',1-gather).attr('aria-hidden',gather===1?'true':'false');
  svg.selectAll('.rank-responses').attr('opacity',d=>reveal*(d.correct?1-extract:1-discard)).attr('tabindex',gather===1?-1:0);
  svg.selectAll('.chosen-sticker').attr('opacity',p>=3?0:1);
  svg.selectAll('.rank-truth').attr('opacity',highlight*(1-extract));
  svg.selectAll('.rank-scene .perception-grid,.rank-column-title,.row-guide,.rank-scene .scale-caption').attr('opacity',1-discard);
  svg.select('.density-scene').attr('opacity',shift).attr('aria-hidden',shift===0?'true':'false');
  svg.selectAll('.moving-food').each(function(d){
    const g=d3.select(this),center=d.sourceX+(d.centerX-d.sourceX)*gather,cx=center+(d.finalX-center)*shift;
    const rankedY=d.sourceY+(d.rankY-d.sourceY)*gather,y=rankedY+(d.densityY-d.rankY)*sort;
    const size=(d.initialSize+(76-d.initialSize)*extract)*(1-shift)+50*shift;
    g.attr('transform',`translate(0,${y})`).attr('opacity',p>=3?1:0).attr('aria-hidden',p<3?'true':'false');
    g.select('.moving-sticker').attr('x',cx-size/2).attr('y',-size/2).attr('width',size).attr('height',size);
    g.select('.moving-rank').attr('x',cx-52).attr('y',7).attr('opacity',gather*(1-shift));
    g.select('.moving-name').attr('x',cx+45).attr('y',-10).attr('opacity',gather).selectAll('tspan').attr('x',cx+45);
    g.select('.moving-protein').attr('x',cx+45).attr('opacity',gather*(1-shift));
    g.select('.density-bar').attr('width',d.barWidth*shift).attr('opacity',shift);
    g.select('.density-value').attr('x',d.left+d.barWidth*shift+9).attr('opacity',shift);
  });
  $('#perception-title').textContent=p>=5.5?'Same calories. More protein?':p>=4?'The actual protein ranking.':'Did intuition get the ranking right?';
  $('#perception-question').textContent=p>=5.5?'Protein density · grams of protein per 100 kcal':'Protein ranking · equal 100 g portions';
  const legendMarkup=p>=5.5?'<span>Longer bar = more protein per 100 kcal</span>':p>=3.5?'<span>One enlarged illustration = one food</span>':'<span class="votes-key">One mini food = one person</span><span class="reference-key">Blue background = actual rank</span>';
  if($('.perception-legend').innerHTML!==legendMarkup)$('.perception-legend').innerHTML=legendMarkup;
  $('.perception-scale-note').textContent=p>=5.5?'Reference calculation: protein ÷ calories × 100. Compared among these five foods.':p>=3.5?'Reference protein per 100 g. Full participant counts remain in the data table below.':'Rank 1 = most protein · rank 5 = least. Each food has 30 illustrated responses.';
  // Retire the ranking captions with its grid; introduce fresh captions with the bars.
  const captionOpacity=p<5.5?1-discard:ease((p-5.5)/.5);
  ['#perception-question','.perception-legend','.perception-scale-note'].forEach(selector=>{
    $(selector).style.opacity=captionOpacity;
  });
  $('.perception-progress span').style.width=`${p/8*100}%`;
}

// Carry the actual arrangement out of the kitchen before revealing the votes.
let kitchenEchoSource='';
function paintKitchenBridge(t){
 const stage=$('.perception-stage'),echo=$('.rank-kitchen-echo'),shade=$('.rank-bridge-shade'),copy=$('.rank-bridge-copy'),layer=$('.rank-bridge-foods');
 const reduced=reduceMotion(),active=!reduced&&t<3;
 stage.classList.toggle('has-kitchen-intro',active);
 if(!active){d3.selectAll('#perception-chart .response-sticker').each(function(){if(this.dataset.finalX)d3.select(this).attr('x',this.dataset.finalX).attr('y',this.dataset.finalY).attr('width',this.dataset.finalSize).attr('height',this.dataset.finalSize);});echo.style.display=shade.style.display=copy.style.display=layer.style.display='none';return;}
 echo.style.display=shade.style.display=copy.style.display=layer.style.display='';
 const original=$('.cover-stage .kitchen-scroll');
 if(t<1.85||!echo.firstChild){
  const key=original.innerHTML;
  if(key!==kitchenEchoSource){
   kitchenEchoSource=key;const clone=original.cloneNode(true);
   clone.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
   clone.querySelectorAll('[tabindex]').forEach(e=>e.removeAttribute('tabindex'));
   clone.className='rank-kitchen-copy explore';clone.removeAttribute('style');clone.inert=true;echo.replaceChildren(clone);
  }
 }
 const ids=['beef-ribeye','chicken-breast','edamame','shrimp','whole-egg'];
 if(!layer.children.length)ids.forEach(id=>{const im=document.createElement('img');im.dataset.food=id;im.src=`assets/illustrations/${id==='beef-ribeye'?'ribeye-v1':id==='edamame'?'edamame-unpacked-v2':id+'-unpacked-v1'}.png`;im.alt='';layer.append(im);});
 const ease=v=>d3.easeCubicInOut(clampStory(v)),dark=ease(t/.4),gather=ease((t-.85)/.95),spread=ease((t-1.85)/1.15);
 echo.style.opacity=1-gather;shade.style.opacity=dark*(1-gather);
 copy.querySelector('h3').style.opacity=dark*(1-ease((t-.85)/.4));
 copy.querySelector('p').style.opacity=ease((t-1.3)/.35)*(1-ease((t-1.95)/.4));
 const stageBox=stage.getBoundingClientRect(),svg=$('#perception-chart > svg'),matrix=svg.getScreenCTM(),W=innerWidth<800?600:1200;
 ids.forEach((id,i)=>{
  const im=layer.children[i],source=echo.querySelector(`[data-food="${id}"]:not(.review-guess) .grocery-art`)||original.querySelector(`[data-food="${id}"] .grocery-art`);
  const r=source?.getBoundingClientRect(),targetX=80+i*(W-160)/4,targetY=300;
  const x=matrix.a*targetX+matrix.e-stageBox.left,y=matrix.d*targetY+matrix.f-stageBox.top,size=matrix.a*100;
  const sx=r?r.left+r.width/2-stageBox.left:x,sy=r?r.top+r.height/2-stageBox.top:y,ss=r?r.width:size;
  im.style.width=(ss+(size-ss)*gather)+'px';im.style.left=(sx+(x-sx)*gather)+'px';im.style.top=(sy+(y-sy)*gather)+'px';im.style.opacity=ease((t-.75)/.15)*(1-ease(spread/.25));
 });
 d3.select(svg).select('.rank-scene').attr('opacity',1);
 d3.select(svg).selectAll('.rank-truth').attr('opacity',0);
 d3.select(svg).selectAll('.rank-responses').attr('opacity',spread>0?1:0);
 d3.select(svg).selectAll('.rank-scene .perception-grid,.rank-column-title,.row-guide,.rank-scene .scale-caption').attr('opacity',spread);
 d3.select(svg).selectAll('.response-sticker').each(function(){
  const el=d3.select(this),id=el.attr('data-food-id'),i=ids.indexOf(id);
  if(!this.dataset.finalX){this.dataset.finalX=el.attr('x');this.dataset.finalY=el.attr('y');this.dataset.finalSize=el.attr('width');}
  const fx=+this.dataset.finalX,fy=+this.dataset.finalY,fs=+this.dataset.finalSize;
  const rowY=+this.parentNode.parentNode.getAttribute('transform').match(/,([^)]*)/)[1];
  const size=100+(fs-100)*spread,x=80+i*(W-160)/4-50,y=300-rowY-50;
  el.attr('x',x+(fx-x)*spread).attr('y',y+(fy-y)*spread).attr('width',size).attr('height',size);
 });
}

function alignPerceptionCaptions(){
 const svg=$('#perception-chart > svg'),plot=$('.perception-plot');if(!svg||!plot)return;
 const m=svg.getScreenCTM();if(!m)return;
 const r=plot.getBoundingClientRect(),small=innerWidth<800;
 const left=small?9:29,right=small?581:836;
 plot.style.setProperty('--plot-center',`${m.a*(left+right)/2+m.e-r.left}px`);
 plot.style.setProperty('--plot-caption-width',`${Math.min(r.width,m.a*(right-left)+40)}px`);
 plot.style.setProperty('--plot-top',`${m.d*0+m.f-r.top}px`);
 plot.style.setProperty('--plot-bottom',`${m.d*600+m.f-r.top+8}px`);
 plot.style.setProperty('--plot-legend-height',`${$('.perception-legend').getBoundingClientRect().height}px`);
}
