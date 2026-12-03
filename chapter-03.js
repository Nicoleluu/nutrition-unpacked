/* Independent D3 views; no dependency on chapter 02 completion or ranking state. */
(() => {
'use strict';
const RED='#b73524', INK='#323b43', BLUE='#658998', GRAY='#b7ab98', CREAM='#fff7e8';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tip=d3.select('body').append('div').attr('class','cook-tooltip').attr('role','tooltip').attr('id','cook-tooltip').style('display','none');
const n=v=>Number(v.toFixed(2)).toString();
function text(g,x,y,value,cls='',anchor='start'){return g.append('text').attr('x',x).attr('y',y).attr('class',cls).attr('text-anchor',anchor).text(value);}
function svg(id,h,label){d3.select(id).attr('tabindex',0).attr('aria-label',label+' Scroll horizontally on small screens.');const s=d3.select(id).append('svg').attr('viewBox',`0 0 800 ${h}`).attr('role','img').attr('aria-label',label);s.append('title').text(label);return s;}
function inspect(selection,content){selection.attr('tabindex',0).attr('aria-describedby','cook-tooltip').on('pointerenter.tip focus.tip',function(event,d){const rect=this.getBoundingClientRect();tip.html(content(d)).style('display','block').style('left',Math.max(8,Math.min(innerWidth-305,rect.left+10))+'px').style('top',Math.max(8,Math.min(innerHeight-140,rect.top-75))+'px');}).on('pointerleave.tip blur.tip',()=>tip.style('display','none')).on('keydown.tip',event=>{if(event.key==='Escape')tip.style('display','none');});}
window.addEventListener('scroll',()=>tip.style('display','none'),{passive:true});
fetch('data/chapter-03.json').then(r=>{if(!r.ok)throw Error('data');return r.json();}).then(data=>{
 document.querySelector('#cook-status').hidden=true;
 mass(data.chicken);sweet(data.gi);vitamin(data.vitamin_c);enzyme(data.broccoli_time);tables(data);
}).catch(error=>{document.querySelector('#cook-status').textContent='The cooking studies could not load. Please reload this page.';console.error(error);});
function mass(data){
 const section=document.querySelector('#chicken-study'),stage=section.querySelector('.chicken-stage');
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>v*v*(3-2*v),models=[];
 const base='assets/illustrations/';
 data.records.forEach((d,i)=>{
  const scene=document.createElement('section');scene.className='chicken-scene '+(i?'chicken-roast':'chicken-sous');
  scene.innerHTML=`<h4>${d.method}</h4><p class="chicken-protocol">${d.protocol}</p><div class="chicken-art" aria-hidden="true"><div class="chicken-canvas"><img class="chicken-plate" src="${base}sweet-serving-plate.svg" alt=""><img class="chicken-appliance" src="${base}${i?'sweet-oven-v1':'chicken-bath-v1'}.png" alt=""><div class="chicken-warmth"></div><div class="chicken-juices"></div><div class="chicken-food"><img class="chicken-raw" src="${base}chicken-raw-v1.png" alt=""><img class="chicken-cooked" src="${base}chicken-${i?'roast':'sous'}-v1.png" alt=""></div>${i?'':'<div class="chicken-bag"></div>'}<div class="chicken-heat-waves"><i></i><i></i><i></i></div></div></div>`;
  section.querySelector('.chicken-scenes').append(scene);
  const panel=d3.select('#mass-chart').append('div').attr('class','chicken-weight-panel');
  const chart=panel.append('svg').attr('viewBox','0 0 440 290').attr('role','img').attr('aria-label',`${d.method}: 100 g raw becomes ${100-d.loss} g cooked meat and ${d.loss} g cooking loss.`);
  const keep=100-d.loss,parts=[],arc=d3.arc().innerRadius(0).outerRadius(5.4);let lostIndex=0;
  for(let j=0;j<100;j++){
   const retained=clamp(keep-j),x=35+(j%10)*16,y=36+Math.floor(j/10)*16;
   if(retained>0)parts.push({kind:'keep',mass:retained,x,y,start:0,end:retained*2*Math.PI});
   if(retained<1){parts.push({kind:'loss',mass:1-retained,x,y,tx:285+(lostIndex%5)*16,ty:68+Math.floor(lostIndex/5)*16,start:retained*2*Math.PI,end:2*Math.PI,order:lostIndex});lostIndex++;}
  }
  chart.append('rect').attr('x',23).attr('y',24).attr('width',168).attr('height',168).attr('rx',12).attr('fill','none').attr('stroke','#d7bc95').attr('stroke-dasharray','3 5');
  chart.append('rect').attr('x',273).attr('y',51).attr('width',88).attr('height',112).attr('rx',12).attr('fill','none').attr('stroke','#a08b73').attr('stroke-dasharray','3 5');
  text(chart,107,15,'100 g starting portion','chicken-chart-caption','middle');
  const particles=chart.append('g').selectAll('path').data(parts).join('path').attr('d',v=>arc({startAngle:v.start,endAngle:v.end}));
  const number=text(chart,107,227,'100.0 g','chicken-weight-number','middle');
  const lost=text(chart,317,227,'0.0 g','chicken-loss-number','middle');
  text(chart,107,251,'In the portion','chicken-chart-caption','middle');text(chart,317,251,'Separated as loss','chicken-chart-caption','middle');
  text(chart,220,280,`Final study result: ${keep.toFixed(1)} g cooked + ${d.loss.toFixed(1)} g loss`,'chicken-endpoint','middle');
  models.push({scene,particles,number,lost,d,lostIndex});
 });
 const walkers=document.createElement('div');walkers.className='chicken-walkers';
 walkers.innerHTML=`<p class="walkers-caption">Imagined reactions · not measured satiety</p><div class="walkers-track" aria-hidden="true"><div class="chicken-walker walker-left"><div class="walker-sprite"></div></div><div class="chicken-walker walker-right"><div class="walker-sprite"></div></div></div><p class="walkers-evidence">The study measured cooked weight, not whether either meal makes you feel fuller.</p>`;
 stage.append(walkers);
 const people=[...walkers.querySelectorAll('.chicken-walker')];
 let scheduled=false;
 function draw(progress){
  const p=reduced?(progress<.5?0:1):progress;
  const heat=clamp(p/.65),cook=ease(clamp((heat-.06)/.63)),serve=ease(clamp((heat-.73)/.19));
  const walk=clamp((p-.65)/.30),arrived=walk>=.98;
  walkers.style.opacity=String(clamp((p-.61)/.06));
  people.forEach((person,i)=>{const frame=Math.floor(walk*8)%4;person.style.left=(i?96-38*walk:4+38*walk)+'%';person.style.setProperty('--sprite-frame',String(frame));person.classList.toggle('has-arrived',arrived);});
  models.forEach(({scene,particles,number,lost,d,lostIndex},i)=>{
   scene.style.setProperty('--cooked',cook);scene.style.setProperty('--raw',1-cook);scene.style.setProperty('--food-scale',1-cook*(i?.20:.06));
   scene.style.setProperty('--appliance-x',`${-serve*125}%`);scene.style.setProperty('--appliance-opacity',1-serve);
   scene.style.setProperty('--plate-x',`${(1-serve)*125}%`);scene.style.setProperty('--plate-opacity',serve);
   scene.style.setProperty('--warmth',Math.sin(Math.PI*cook)*.65);scene.style.setProperty('--juices',cook*(1-serve));
   scene.style.setProperty('--wave-y',`${-cook*24}px`);
   scene.style.setProperty('--food-x',`${i?44+6*serve:50}%`);
   scene.style.setProperty('--food-y',`${i?52-2*serve:50}%`);
   let separated=0;
   particles.attr('transform',v=>{
    if(v.kind==='keep')return `translate(${v.x},${v.y})`;
    const local=ease(clamp((cook-v.order/Math.max(1,lostIndex-1)*.30)/.70));
    separated+=v.mass*local;
    return `translate(${v.x+(v.tx-v.x)*local},${v.y+(v.ty-v.y)*local-Math.sin(Math.PI*local)*(38+(v.order%4)*8)})`;
   }).attr('fill',v=>v.kind==='loss'?d3.interpolateRgb(RED,'#7e8c95')(cook):RED);
   number.text(`${(100-separated).toFixed(1)} g`);lost.text(`${separated.toFixed(1)} g`);
  });
  section.querySelector('#mass-stage-title').textContent=cook===0?'Two raw portions. 100 g each.':serve>.5?'Same start. Different cooked weights.':'The meat changes. So does its weight.';
  section.querySelector('#mass-conclusion').textContent=serve>.5?'Sous vide retains 14.8 g more cooked meat per 100 g raw.':cook===0?'Scroll to turn up the heat.':'The gray portion keeps track of what leaves the meat.';
  d3.selectAll('[data-mass-step]').attr('aria-pressed',function(){return String(Number(this.dataset.massStep)===(p>.92?1:p<.06?0:-1));});
 }
 function geometry(){const intro=reduced?0:innerHeight*1.4;return {top:section.getBoundingClientRect().top+scrollY+intro,range:Math.max(1,section.offsetHeight-stage.offsetHeight-intro)};}
 function update(){scheduled=false;const g=geometry();draw(clamp((scrollY-g.top)/g.range));}
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);new ResizeObserver(()=>{models.forEach(({scene})=>{const art=scene.querySelector('.chicken-art'),canvas=scene.querySelector('.chicken-canvas'),w=Math.min(art.clientWidth,art.clientHeight*1.5);canvas.style.width=w+'px';canvas.style.height=w/1.5+'px';});schedule();}).observe(stage);
 d3.selectAll('[data-mass-step]').on('click',function(){const g=geometry();scrollTo({top:g.top+g.range*Number(this.dataset.massStep),behavior:reduced?'instant':'smooth'});});
 update();
}
function sweet(data){
 const section=document.querySelector('#sweet-potato-study'),stage=section.querySelector('.sweet-stage');
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>v*v*(3-2*v);
 // Figure 2 coordinates are approximate readings, not raw participant data.
 const chart=d3.select('#heat-gi-chart').append('svg').attr('viewBox','0 0 800 250').attr('role','img');
 chart.append('title').text('BB00105.10 · Astawan & Widowati (2011), Figure 2');
 const x=d3.scaleLinear().domain([0,120]).range([65,680]),y=d3.scaleLinear().domain([0,70]).range([190,25]);
 chart.append('g').attr('transform','translate(65,0)').call(d3.axisLeft(y).tickValues([0,20,40,60]).tickSize(-615)).call(g=>g.select('.domain').remove()).call(g=>g.selectAll('.tick line').attr('stroke','#e5d8c3'));
 chart.append('g').attr('transform','translate(0,190)').call(d3.axisBottom(x).tickValues([0,30,60,90,120]));
 text(chart,65,14,'Blood glucose change · mg/dL','');
 text(chart,372,230,'Minutes after eating','','middle');
 const clip=chart.append('defs').append('clipPath').attr('id','meal-curve-clip').append('rect').attr('x',60).attr('y',20).attr('height',177);
 const cursor=chart.append('line').attr('y1',25).attr('y2',190).attr('stroke','#a58b70').attr('stroke-dasharray','3 4');
 const curves=data.records.map((d,i)=>{
  const color=i?'#a74430':'#527152',g=chart.append('g').attr('clip-path','url(#meal-curve-clip)');
  g.append('path').datum(d.curve).attr('d',d3.line().x(r=>x(r.minute)).y(r=>y(r.change_mg_dl))).attr('fill','none').attr('stroke',color).attr('stroke-width',3).attr('stroke-dasharray',i?'7 4':null);
  g.selectAll('circle').data(d.curve).join('circle').attr('cx',r=>x(r.minute)).attr('cy',r=>y(r.change_mg_dl)).attr('r',4).attr('fill','#fff7e8').attr('stroke',color).attr('stroke-width',2);
  const marker=chart.append('circle').attr('r',5).attr('fill',color);
  const label=text(chart,698,60+i*28,d.method,'').attr('fill',color).attr('font-weight',700);
  return {d,marker,label,color};
 });
 const result=section.querySelector('.meal-gi-result');
 stage.append(result);
 const scenes=section.querySelector('.heat-scenes'),clock=section.querySelector('.heat-clock-timeline');
 // Precompute scalloped bite masks. Both foods stay anchored while bites disappear.
 const biteMasks=Array.from({length:10},(_,i)=>{
  if(!i)return 'none';
  const edge=94-i*8;
  const holes=Array.from({length:6},(_,j)=>`<circle cx="${edge+(j%2?2:0)}" cy="${j*20}" r="13" fill="black"/>`).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><rect width='100' height='100' fill='white'/><rect x='${edge}' width='100' height='100' fill='black'/>${holes}</svg>`)}")`;
 });
 let progress=0,frame=false,lastBite=-1,lastMeal=null;
 const panels=[...section.querySelectorAll('.heat-panel')];
 function render(p){
  p=Math.round(clamp(p)*10000)/10000;progress=p;const cook=clamp(p/.25),transfer=ease(clamp((p-.25)/.15)),meal=clamp((p-.4)/.5),isMeal=p>=.4;
  const cookMinutes=cook*30,minutes=isMeal?meal*120:cookMinutes;
  section.dataset.phase=isMeal?'meal':p>=.25?'serving':'cooking';
  section.dataset.minutes=minutes.toFixed(1);section.style.setProperty('--meal-transfer',transfer);
  section.classList.toggle('is-heating',cook>0&&p<.25);
  section.classList.toggle('boil-finished',cookMinutes>=30);
  section.querySelector('.sweet-progress span').style.width=`${p*100}%`;
  section.querySelector('.heat-gi').style.opacity=transfer;
  section.querySelector('.heat-gi').setAttribute('aria-hidden',String(transfer<.95));
  section.querySelector('.heat-scenes').style.transform=`translateY(${-transfer*9}svh)`;
  panels.forEach(panel=>{
   panel.querySelector('.heat-appliance').style.transform=`translateX(${-transfer*140}%)`;
   panel.querySelector('.heat-appliance').style.opacity=1-transfer;
   panel.querySelector('.heat-plate').style.transform=`translate(-50%,-50%) translateX(${(1-transfer)*150}%)`;
   panel.querySelector('.heat-plate').style.opacity=transfer;
   const fraction=(panel.classList.contains('heat-steam')?clamp(cookMinutes/30):cook)*3,low=Math.floor(fraction),high=Math.min(3,low+1),mix=fraction-low;
   panel.querySelectorAll('.heat-frame').forEach(img=>{const f=+img.dataset.frame;img.style.opacity=f===low?1:f===high?mix:0;});
  });
  const bite=Math.min(9,Math.floor(meal*10));
  if(bite!==lastBite){lastBite=bite;panels.forEach(panel=>{const food=panel.querySelector('.heat-potato');food.style.maskImage=biteMasks[bite];food.style.webkitMaskImage=biteMasks[bite];food.style.opacity=meal>=.98?0:1;food.setAttribute('aria-label',isMeal?`Illustrative eating sequence, ${bite} bites removed`:`Illustrated sweet potato after ${Math.round(cookMinutes)} minutes of heating`);});}
  // Reset final disappearance when scrolling backwards within the last bite.
  panels.forEach(panel=>panel.querySelector('.heat-potato').style.opacity=meal>=.98?0:1);
  if(isMeal!==lastMeal){lastMeal=isMeal;
   section.querySelector('.clock-label').textContent=isMeal?'TIME AFTER EATING':'COOKING TIME';
   section.querySelector('#sweet-heat-title').textContent=isMeal?'What happens after the first bite?':'One sweet potato. Two transformations.';
   section.querySelector('.heat-phase-toggle').textContent=isMeal?'Replay the cooking':'Skip to the meal';
   section.querySelector('.heat-clock').setAttribute('aria-label',isMeal?'Time after the meal. Select a milestone.':'Cooking time. Select a milestone.');
   section.querySelectorAll('[data-sweet-step]').forEach((b,i)=>{b.textContent=i===0?(isMeal?'0/120':'0'):String(i*(isMeal?30:10));b.setAttribute('aria-label',`${i*(isMeal?30:10)} minutes ${isMeal?'after the meal':'cooking'}`);});
   section.querySelector('[data-sweet-step="0"]').setAttribute('aria-label',isMeal?'0 minutes after the meal':'Raw, 0 cooking minutes');
  }
  section.querySelector('#sweet-time').textContent=p>=.25&&!isMeal?'Time to eat':`${Math.round(minutes)} minutes`;
  section.querySelector('.clock-hand').style.transform=`rotate(${minutes*(isMeal?3:9)}deg)`;
  section.querySelector('.clock-elapsed').style.strokeDasharray=`${minutes*(isMeal?1:3)} 120`;
  section.querySelectorAll('[data-sweet-step]').forEach(b=>{const target=+b.dataset.sweetStep*(isMeal?30:10),active=Math.abs(target-minutes)<2.5||(isMeal&&target===0&&minutes>=119.5);b.setAttribute('aria-pressed',String(active));b.classList.toggle('is-milestone',target>0&&active);});
  const t=meal*120;
  clip.attr('width',Math.max(0,x(t)-60+5));cursor.attr('x1',x(t)).attr('x2',x(t));
  curves.forEach(({d,marker})=>{
   const idx=Math.min(3,Math.floor(t/30)),a=d.curve[idx],b=d.curve[idx+1],v=a.change_mg_dl+(b.change_mg_dl-a.change_mg_dl)*(t-a.minute)/30;
   marker.attr('cx',x(t)).attr('cy',y(v));
  });
  const reveal=ease(clamp((p-.9)/.08));
  result.style.opacity=clamp(reveal*3);result.style.transform=`translateX(-50%) translateY(${(1-reveal)*48}svh) scale(${.32+.68*reveal})`;
  result.setAttribute('aria-hidden',String(reveal<.95));
  scenes.style.opacity=1-reveal;scenes.style.transform=`translateY(${-transfer*9-reveal*7}svh)`;
  scenes.setAttribute('aria-hidden',String(reveal>.95));
  clock.style.opacity=1-reveal;clock.style.transform=`translateX(-50%) translateY(${-reveal*8}svh)`;
  clock.inert=reveal>.95;clock.setAttribute('aria-hidden',String(reveal>.95));
  chart.attr('aria-label',`Blood glucose change through ${Math.round(t)} minutes after eating. Boiled and baked BB00105.10 sweet potato. Approximate Figure 2 readings; lines interpolate between 30-minute measurements.`);

 }
 function geometry(){return {top:section.getBoundingClientRect().top+scrollY,range:Math.max(1,section.offsetHeight-stage.offsetHeight)};}
 function go(p){if(reduced){render(p);return;}const g=geometry();window.scrollTo({top:g.top+g.range*p,behavior:'instant'});render(p);}
 function update(){frame=false;if(reduced)return;const g=geometry();render(clamp((scrollY-g.top)/g.range));}
 function schedule(){if(!frame){frame=true;requestAnimationFrame(update);}}
 section.querySelectorAll('[data-sweet-step]').forEach(button=>button.addEventListener('click',()=>{const minute=+button.dataset.sweetStep*(progress>=.4?30:10);go(progress>=.4?.4+(minute/120)*.5:(minute/30)*.25);}));
 section.querySelector('.heat-phase-toggle').addEventListener('click',()=>go(progress>=.4?0:.4));
 // Explicit final milestone also supports keyboard and reduced-motion readers.
 const end=document.createElement('button');end.type='button';end.className='meal-end-button';end.textContent='See the full response';end.addEventListener('click',()=>go(.98));section.querySelector('.clock-readout').append(end);
 new IntersectionObserver(entries=>section.classList.toggle('heat-in-view',entries.some(e=>e.isIntersecting)),{threshold:0}).observe(stage);
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);render(0);update();
}
function vitamin(data){
 const s=svg('#vitamin-chart',285,'Vitamin C true retention relative to raw broccoli: blanched 88.86 percent, boiled 52.85 percent, steamed 111.21 percent.');
 const x=d3.scaleLinear().domain([0,130]).range([190,735]);
 s.append('g').attr('transform','translate(0,235)').call(d3.axisBottom(x).tickValues([0,25,50,75,100,125]).tickFormat(d=>d+'%'));
 s.append('line').attr('x1',x(100)).attr('x2',x(100)).attr('y1',25).attr('y2',235).attr('stroke',INK).attr('stroke-dasharray','4 4');text(s,x(100),17,'Raw baseline','chart-small','middle');
 const rows=s.selectAll('.vit-row').data(data.records.filter(d=>d.method!=='Raw')).join('g').attr('class','vit-row').attr('transform',(d,i)=>`translate(0,${60+i*65})`);
 rows.each(function(d){const g=d3.select(this),v=d.reported_true_retention_pct;text(g,10,0,d.method,'chart-label');text(g,10,21,`${d.time_min} min`,'chart-small');g.append('line').attr('x1',x(100)).attr('x2',x(v)).attr('stroke',RED).attr('stroke-width',3);g.append('circle').attr('cx',x(v)).attr('r',7).attr('fill',RED);text(g,x(v),-16,`${v}%`,'','middle');g.append('rect').attr('x',0).attr('y',-28).attr('width',780).attr('height',55).attr('fill','transparent');});
 inspect(rows,d=>`<strong>${d.method} · ${d.time_min} min</strong>${d.reported_true_retention_pct}% true retention<br>${d.mg_per_100g.toFixed(2)} mg vitamin C / 100 g<br>Raw: 66.80 mg / 100 g.`);
 text(s,465,279,'Vitamin C true retention (%)','chart-small','middle');
}
function enzyme(data){
 const times=[0,.5,1,2,3],section=document.querySelector('#broccoli-study'),stage=section.querySelector('.broccoli-stage');
 const panels=[{metric:'Relative myrosinase activity',title:'Myrosinase activity',unit:'% of raw activity · approximate',max:100,color:BLUE,top:0},{metric:'Sulforaphane',title:'Sulforaphane',unit:'µmol / 100 g fresh weight',max:3.5,color:RED,top:177}];
 const s=d3.select('#enzyme-chart').append('svg').attr('role','img');s.append('title').text('Myrosinase activity and sulforaphane during steaming, shown on separate scales with shared time.');
 const x=d3.scaleLinear().domain([0,3]),axis=s.append('g'),axisTitle=text(s,0,383,'Steaming time (min)','','middle');
 let width=900,current=-1,pending=false;
 panels.forEach((p,i)=>{
  p.rows=data.records.filter(r=>r.metric===p.metric);p.y=d3.scaleLinear().domain([0,p.max]).range([145,55]);
  p.g=s.append('g').attr('transform',`translate(0,${p.top})`);text(p.g,45,16,p.title,'steam-title');text(p.g,45,36,p.unit,'steam-unit');
  p.read=text(p.g,0,16,'','steam-number','end').attr('fill',p.color);
  p.grid=p.g.append('g');p.clip=s.append('defs').append('clipPath').attr('id',`steam-clip-${i}`).append('rect').attr('y',-10).attr('height',180);
  const traces=p.g.append('g').attr('clip-path',`url(#steam-clip-${i})`);
  p.path=traces.append('path').attr('fill','none').attr('stroke',p.color).attr('stroke-width',2.5).attr('stroke-dasharray','5 4');
  p.errors=traces.selectAll('.steam-error').data(p.rows.filter(r=>r.error_value!=null)).join('path').attr('class','steam-error').attr('stroke',p.color).attr('stroke-width',1.5).attr('fill','none');
  p.dots=traces.selectAll('circle').data(p.rows).join('circle').attr('r',4).attr('fill',CREAM).attr('stroke',p.color).attr('stroke-width',2);
  p.cursor=p.g.append('line').attr('y1',49).attr('y2',145).attr('stroke',p.color).attr('stroke-opacity',.3);
  p.active=p.g.append('circle').attr('r',7).attr('fill',p.color).attr('stroke',CREAM).attr('stroke-width',2);
 });
 const buttons=d3.select('#steam-time-controls').selectAll('button').data(times).join('button').text(t=>t===0?'Raw':t+' min').on('click',(e,t)=>{const g=geometry(),i=times.indexOf(t);window.scrollTo({top:g.top+g.range*(i===0?0:(i+.15)/5*.82),behavior:reduced?'instant':'smooth'});});
 const insights=['Before heating: the reference enzyme activity and the sulforaphane already present.','At 30 seconds, about two-thirds of the enzyme activity remains.','At 1 minute, activity is ≈13%; sulforaphane is highest among these five reported means.','At 2 minutes, little enzyme activity remains; sulforaphane is still present.','At 3 minutes, no enzyme activity was reported. Sulforaphane has not disappeared.'];
 function render(index,animate=true){
  current=index;const time=times[index],duration=animate&&!reduced?650:0;x.range([45,width-38]);s.attr('viewBox',`0 0 ${width} 395`);
  axis.attr('transform','translate(0,337)').call(d3.axisBottom(x).tickValues(times).tickFormat(t=>t===0?'Raw':t));axisTitle.attr('x',(45+width-38)/2);
  panels.forEach(p=>{
   const r=p.rows[index];p.read.attr('x',width-12).text(p.metric==='Sulforaphane'?r.value.toFixed(3):time===3?'0%*':`≈${r.value}%`);
   p.grid.attr('transform','translate(45,0)').call(d3.axisLeft(p.y).tickValues(p.max===100?[0,50,100]:[0,1,2,3]).tickSize(-(width-83))).call(g=>g.select('.domain').remove()).call(g=>g.selectAll('.tick line').attr('stroke','#d7bc95').attr('stroke-opacity',.4));
   p.path.attr('d',d3.line().x(d=>x(d.time_min)).y(d=>p.y(d.value))(p.rows));
   p.errors.attr('d',d=>{const a=x(d.time_min),lo=p.y(d.value-d.error_value),hi=p.y(d.value+d.error_value);return `M${a},${lo}V${hi}M${a-4},${lo}h8M${a-4},${hi}h8`;});
   p.dots.attr('cx',d=>x(d.time_min)).attr('cy',d=>p.y(d.value));
   p.clip.interrupt().transition().duration(duration).ease(d3.easeCubicInOut).attr('width',x(time)+8);
   p.cursor.interrupt().transition().duration(duration).ease(d3.easeCubicInOut).attr('x1',x(time)).attr('x2',x(time));
   p.active.interrupt().transition().duration(duration).ease(d3.easeCubicInOut).attr('cx',x(time)).attr('cy',p.y(r.value));
  });
  buttons.attr('aria-pressed',t=>String(t===time));document.querySelector('#steam-time-label').textContent=time===0?'Raw · before steaming':`${time} min steamed`;
  document.querySelector('#steam-readout').textContent=insights[index];
  s.attr('aria-label',`${time} min: myrosinase approximately ${panels[0].rows[index].value}% of raw; sulforaphane ${panels[1].rows[index].value} µmol per 100 g fresh weight. At 3 minutes, zero means no activity reported.`);
 }
 function geometry(){return {top:section.getBoundingClientRect().top+scrollY,range:Math.max(1,section.offsetHeight-stage.offsetHeight)};}
 function update(){
  pending=false;const g=geometry(),progress=Math.max(0,Math.min(1,(scrollY-g.top)/g.range));
  const cooking=Math.min(1,progress/.82),index=Math.min(4,Math.floor(cooking*5));
  if(index!==current)render(index,false);
  const appearance=reduced?index/4:cooking;
  const transfer=Math.max(0,Math.min(1,(progress-.86)/.12)),serve=transfer*transfer*(3-2*transfer);
  stage.style.setProperty('--broccoli-cooked',appearance);stage.style.setProperty('--broccoli-raw',1-appearance);
  stage.style.setProperty('--broccoli-pot-x',`${-serve*140}%`);stage.style.setProperty('--broccoli-pot-opacity',1-serve);
  stage.style.setProperty('--broccoli-plate-x',`${(1-serve)*140}%`);stage.style.setProperty('--broccoli-plate-opacity',serve);
  stage.style.setProperty('--broccoli-steam',Math.min(1,cooking*5)*(1-serve));
  stage.style.setProperty('--broccoli-vapor-y',`${-appearance*30}px`);
  stage.querySelector('.broccoli-hand').style.transform=`rotate(${times[index]/3*360}deg)`;
 }

 function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
 new ResizeObserver(entries=>{const w=Math.round(entries[0].contentRect.width);if(w&&w!==width){width=w;render(current<0?0:current,false);}schedule();}).observe(document.querySelector('#enzyme-chart'));
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
 const table=d3.select('#broccoli-values').append('table');table.append('caption').text('Reported values at each sampling time');table.append('thead').append('tr').selectAll('th').data(['Time (min)','Activity (% raw, ≈)','Sulforaphane (µmol / 100 g) ±']).join('th').attr('scope','col').text(d=>d);
 table.append('tbody').selectAll('tr').data(times).join('tr').selectAll('td').data((t,i)=>[t,panels[0].rows[i].value,`${panels[1].rows[i].value.toFixed(3)} ± ${panels[1].rows[i].error_value.toFixed(3)}`]).join('td').text(d=>d);
 render(0,false);update();
}
function tables(d){const container=d3.select('#cook-tables');function table(title,headers,rows){const t=container.append('table');t.append('caption').text(title);t.append('thead').append('tr').selectAll('th').data(headers).join('th').attr('scope','col').text(v=>v);t.append('tbody').selectAll('tr').data(rows).join('tr').selectAll('td').data(r=>r).join('td').text(v=>v);}
 table('Chicken · normalized from study means',['Method','Raw (g)','Cooked (g)','Loss (g)'],d.chicken.records.map(r=>[r.method,100,n(100-r.loss),r.loss]));
 table('Sweet potato · roasting time series (Kiribuchi & Kubota, 1976)',['Time (min; 0 = raw)','Water (%)'],d.sweet_potato_time.records.map(r=>[r.time_min,r.value]));
 table('Broccoli · Lee et al.',['Method','Minutes','Vitamin C mg / 100 g','True retention %'],d.vitamin_c.records.map(r=>[r.method,r.method==='Raw'?'—':r.time_min,r.mg_per_100g,r.reported_true_retention_pct]));
 table('Broccoli · Sarvan (2015)',['Time (min; 0 = raw)','Metric','Value','Unit','Reported ±'],d.broccoli_time.records.map(r=>[r.time_min,r.metric,r.value,r.unit,r.error_value??'Not reported']));
}
})();
