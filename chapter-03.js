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
 mass(data.chicken);sweet(data.sweet_potato_time);vitamin(data.vitamin_c);enzyme(data.broccoli_time);tables(data);
}).catch(error=>{document.querySelector('#cook-status').textContent='The cooking studies could not load. Please reload this page.';console.error(error);});
function mass(data){
 const section=document.querySelector('#chicken-study');
 const stage=section.querySelector('.chicken-stage');
 const panels=d3.select('#mass-chart').selectAll('.mass-particle-panel').data(data.records).join('section').attr('class','mass-particle-panel');
 const models=[];
 panels.each(function(d,index){
  const panel=d3.select(this);panel.append('h4').text(d.method);panel.append('p').attr('class','mass-protocol').text(d.protocol);
  const s=panel.append('svg').attr('viewBox','0 0 440 305').attr('role','img').attr('aria-label',`${d.method}: 100 g raw becomes ${n(100-d.loss)} g cooked meat and ${d.loss} g cooking loss.`);
  s.append('title').text(`${d.method} weight allocation`);
  // Equal-area circular sectors conserve fractional grams exactly.
  const keep=100-d.loss, radius=5.4,spacing=16;
  const arc=d3.arc().innerRadius(0).outerRadius(radius);
  const parts=[];let lostIndex=0;
  for(let i=0;i<100;i++){
   const retained=Math.max(0,Math.min(1,keep-i));
   const x=35+(i%10)*spacing,y=36+Math.floor(i/10)*spacing;
   if(retained>0)parts.push({kind:'keep',mass:retained,x,y,tx:x,ty:y,start:0,end:retained*2*Math.PI});
   if(retained<1){parts.push({kind:'loss',mass:1-retained,x,y,tx:285+(lostIndex%5)*spacing,ty:68+Math.floor(lostIndex/5)*spacing,start:retained*2*Math.PI,end:2*Math.PI,order:lostIndex});lostIndex++;}
  }
  s.append('rect').attr('x',23).attr('y',24).attr('width',168).attr('height',168).attr('rx',12).attr('fill','none').attr('stroke','#d7bc95').attr('stroke-dasharray','3 5');
  text(s,107,15,'100 g starting portion','chart-small','middle');
  const target=s.append('rect').attr('x',273).attr('y',51).attr('width',88).attr('height',112).attr('rx',12).attr('fill','none').attr('stroke','#a08b73').attr('stroke-dasharray','3 5');
  const particles=s.append('g').selectAll('path').data(parts).join('path').attr('d',p=>arc({startAngle:p.start,endAngle:p.end})).attr('fill',RED);
  const remain=text(s,107,231,'100.0 g','mass-number','middle');text(s,107,254,'In the portion','mass-caption','middle');
  const lost=text(s,317,231,'0.0 g','mass-number mass-lost-number','middle');text(s,317,254,'Separated as loss','mass-caption','middle');
  text(s,220,289,`Final study result: ${n(keep)} g cooked + ${d.loss} g loss`,'mass-endpoint','middle');
  models.push({particles,remain,lost,target,loss:d.loss,totalLost:lostIndex});
 });
 const clamp=v=>Math.max(0,Math.min(1,v));let scheduled=false,last=-1;
 function draw(progress){
  const p=reduced?(progress>=.5?1:0):progress;
  if(Math.abs(p-last)<.0001)return;last=p;
  models.forEach(m=>{
   let separated=0;
   m.particles.attr('transform',d=>{
    if(d.kind==='keep')return `translate(${d.x},${d.y})`;
    const delay=d.order/Math.max(1,m.totalLost-1)*.30;
    const local=d3.easeCubicInOut(clamp((p-delay)/.70));
    separated+=d.mass*local;
    const x=d.x+(d.tx-d.x)*local;
    const y=d.y+(d.ty-d.y)*local-Math.sin(Math.PI*local)*(38+(d.order%4)*8);
    return `translate(${x},${y})`;
   }).attr('fill',d=>d.kind==='loss'?d3.interpolateRgb(RED,'#7e8c95')(p):RED);
   m.remain.text(`${(100-separated).toFixed(1)} g`);m.lost.text(`${separated.toFixed(1)} g`);m.target.attr('opacity',.25+.75*p);
  });
  d3.select('.mass-progress span').style('width',`${p*100}%`);
  document.querySelector('#mass-stage-title').textContent=p<.01?'Start with 100 g each.':p>.99?'Same start. Different cooked weights.':'Watch the cooking loss separate.';
  document.querySelector('#mass-conclusion').textContent=p>.99?'Sous vide retains 14.8 g more cooked weight per 100 g raw in this study.':p<.01?'Scroll down to separate the weight. Scroll back to rewind.':'Illustrated allocation in motion — measured final results are shown below each diagram.';
  d3.selectAll('[data-mass-step]').attr('aria-pressed',function(){return String(Number(this.dataset.massStep)===(p>.99?1:p<.01?0:-1));});
 }
 function geometry(){const rect=section.getBoundingClientRect();return {top:rect.top+scrollY,range:Math.max(1,section.offsetHeight-stage.offsetHeight)};}
 function update(){scheduled=false;const g=geometry();draw(clamp((scrollY-g.top+20)/g.range));}
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
 new ResizeObserver(schedule).observe(stage);
 d3.selectAll('[data-mass-step]').on('click',function(){const g=geometry();window.scrollTo({top:g.top-20+g.range*Number(this.dataset.massStep),behavior:reduced?'instant':'smooth'});});
 update();
}
function sweet(data){
 const rows=data.records,section=document.querySelector('#sweet-potato-study'),stage=section.querySelector('.sweet-stage');
 const s=d3.select('#sweet-stage-chart').append('svg').attr('role','img');s.append('title').text('Measured water percentage during roasting: raw 69.4%, 30 min 61.4%, 60 min 61.3%, 90 min 53.8%.');
 const y=d3.scaleLinear().domain([0,100]).range([242,32]),x=d3.scaleLinear().domain([0,90]);
 const composition=s.append('g');composition.append('rect').attr('x',8).attr('y',32).attr('width',40).attr('height',210).attr('fill','#e4bd65');
 const water=composition.append('rect').attr('x',8).attr('width',40).attr('fill',BLUE);
 text(composition,28,265,'100%','roast-small','middle');
 const axisY=s.append('g'),axisX=s.append('g');const title=text(s,110,16,'Water (%)','roast-small');
 const trajectory=s.append('path').attr('fill','none').attr('stroke',BLUE).attr('stroke-width',2).attr('stroke-dasharray','5 5');
 const cursor=s.append('line').attr('y1',32).attr('y2',242).attr('stroke',RED).attr('stroke-dasharray','2 5').attr('opacity',.5);
 const marks=s.selectAll('.roast-point').data(rows).join('g').attr('class','roast-point');marks.append('circle').attr('r',5);marks.append('text').attr('text-anchor','middle').attr('dy',-14).text(d=>d.value+'%');
 const axisTitle=text(s,0,302,'Roasting time (min)','roast-small','middle');
 let width=800,current=-1,frame=false;
 function render(index,animate=true){
  current=index;const row=rows[index],duration=reduced||!animate?0:750;
  x.range([110,width-25]);s.attr('viewBox',`0 0 ${width} 340`).attr('aria-label',`Measured at ${row.time_min} minutes: ${row.value}% water. Composition, not weight loss.`);
  axisY.attr('transform','translate(82,0)').call(d3.axisLeft(y).tickValues([0,25,50,75,100]).tickSize(0)).call(g=>g.select('.domain').remove());
  axisX.attr('transform','translate(0,242)').call(d3.axisBottom(x).tickValues([0,30,60,90]).tickFormat(d=>d===0?'Raw':d));axisTitle.attr('x',(110+width-25)/2);
  const line=d3.line().x(d=>x(d.time_min)).y(d=>y(d.value));
  // The composition column and trajectory share the same percentage scale.
  const waterMotion=water.interrupt().transition().duration(duration).ease(d3.easeCubicInOut).attr('y',y(row.value)).attr('height',242-y(row.value));
  trajectory.interrupt().attr('d',line(rows.slice(0,index+1))).attr('opacity',duration?0:1).transition().duration(duration).attr('opacity',1);
  cursor.interrupt().transition().duration(duration).attr('x1',x(row.time_min)).attr('x2',x(row.time_min));
  marks.interrupt().attr('transform',d=>`translate(${x(d.time_min)},${y(d.value)})`).attr('opacity',(d,i)=>i<=index?1:0);
  marks.select('circle').attr('fill',(d,i)=>i===index?RED:BLUE).attr('r',(d,i)=>i===index?7:5);
  marks.select('text').attr('fill',(d,i)=>i===index?RED:INK);
  document.querySelector('#sweet-time').textContent=index===0?'Raw · before heating':`${row.time_min} min · measured sample`;
  document.querySelector('#sweet-moisture').innerHTML=`${row.value.toFixed(1)}<span>% water</span>`;
  const insights=['Water makes up 69.4% of the raw sample’s weight.','At 30 min, the measured water share is 8.0 percentage points below raw.','30 to 60 min: the reported water share changes by just 0.1 percentage point.','At 90 min, the water share is 15.6 percentage points below raw.'];
  document.querySelector('#sweet-insight').textContent=insights[index];
  document.querySelector('#sweet-motion-note').textContent=duration?'Moving to a measured snapshot. Animation frames are not measurements.':'Scroll to the next measured time. Dashed connections guide the eye; they are not continuous measurements.';
  waterMotion.on('end',()=>{document.querySelector('#sweet-motion-note').textContent='Scroll to the next measured time. Dashed connections guide the eye; they are not continuous measurements.';});
  d3.selectAll('[data-sweet-step]').attr('aria-pressed',function(){return String(+this.dataset.sweetStep===index);});
 }
 // Explicit legend for the complementary composition areas.
 const legend=s.append('g').attr('transform','translate(8,326)');legend.append('rect').attr('width',10).attr('height',10).attr('y',-9).attr('fill',BLUE);text(legend,16,0,'Water','roast-small');legend.append('rect').attr('x',84).attr('width',10).attr('height',10).attr('y',-9).attr('fill','#e4bd65');text(legend,100,0,'Non-water portion','roast-small');
 function geometry(){return {top:section.getBoundingClientRect().top+scrollY,range:Math.max(1,section.offsetHeight-stage.offsetHeight)};}
 function update(){frame=false;const g=geometry(),p=Math.max(0,Math.min(1,(scrollY-g.top+20)/g.range));const index=Math.min(3,Math.floor(p*4));d3.select('.sweet-progress span').style('width',`${p*100}%`);if(index!==current)render(index);}
 function schedule(){if(!frame){frame=true;requestAnimationFrame(update);}}
 d3.selectAll('[data-sweet-step]').on('click',function(){const g=geometry();window.scrollTo({top:g.top-20+g.range*[0,.375,.625,.9][+this.dataset.sweetStep],behavior:reduced?'instant':'smooth'});});
 new ResizeObserver(entries=>{const w=Math.round(entries[0].contentRect.width);if(w&&w!==width){width=w;render(current<0?0:current,false);}schedule();}).observe(document.querySelector('#sweet-stage-chart'));
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);render(0,false);update();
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
 const buttons=d3.select('#steam-time-controls').selectAll('button').data(times).join('button').text(t=>t===0?'Raw':t+' min').on('click',(e,t)=>{const g=geometry(),i=times.indexOf(t);window.scrollTo({top:g.top-12+g.range*(i===0?0:(i+.45)/5),behavior:reduced?'instant':'smooth'});});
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
 function update(){pending=false;const g=geometry(),progress=Math.max(0,Math.min(1,(scrollY-g.top+12)/g.range));d3.select('.broccoli-progress span').style('width',progress*100+'%');const index=Math.min(4,Math.floor(progress*5));if(index!==current)render(index);}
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
