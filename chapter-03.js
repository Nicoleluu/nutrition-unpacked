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
 mass(data.chicken);sweet(data.sweet_potato,data.gi);vitamin(data.vitamin_c);enzyme(data.broccoli_time);tables(data);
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
function sweet(data,gi){
 const s=svg('#sweet-water',330,'Sweet potato per 100 g: steamed 131 kcal and 65.6 g water; baked 151 kcal and 58.1 g water.');
 const groups=s.selectAll('.cook-waffle').data(data.records).join('g').attr('class','cook-waffle').attr('transform',(d,i)=>`translate(${115+i*365},0)`);
 groups.each(function(d){const g=d3.select(this);text(g,0,30,d.method,'chart-label');text(g,0,66,`${d.energy_kcal} kcal`,'chart-large');text(g,0,88,'per 100 g','chart-small');
 const cells=g.selectAll('.water-cell').data(d3.range(100)).join('g').attr('class','water-cell').attr('transform',i=>`translate(${i%10*17},${104+Math.floor(i/10)*17})`);
 cells.append('rect').attr('width',14).attr('height',14).attr('rx',1).attr('fill',RED).attr('fill-opacity',.8);
 cells.append('rect').attr('width',i=>14*Math.max(0,Math.min(1,d.water_g-i))).attr('height',14).attr('rx',1).attr('fill',BLUE);
 g.append('rect').attr('x',0).attr('y',285).attr('width',10).attr('height',10).attr('fill',BLUE);text(g,17,296,`${d.water_g} g water`);g.append('rect').attr('x',0).attr('y',307).attr('width',10).attr('height',10).attr('fill',RED);text(g,17,318,`${n(100-d.water_g)} g non-water mass`,'chart-small');});
 inspect(groups,d=>`<strong>${d.method} · MEXT reference</strong>${d.water_g} g water per 100 g.<br>${d.energy_kcal} kcal per 100 g, without skin.`);
 const gsvg=svg('#gi-chart',230,'Separate glycemic index experiment: steamed 63 plus or minus 3.6 SEM; baked 64 plus or minus 4.3 SEM.');
 const y=d3.scaleLinear().domain([0,100]).range([165,26]);
 gsvg.append('g').attr('transform','translate(65,0)').call(d3.axisLeft(y).tickValues([0,25,50,75,100]).tickSize(-660)).call(g=>g.select('.domain').remove()).call(g=>g.selectAll('.tick line').attr('stroke','#d7bc95').attr('stroke-opacity',.5));text(gsvg,65,16,'Glycemic index','chart-small');
 const points=gsvg.selectAll('.gi-point').data(gi.records).join('g').attr('class','gi-point').attr('transform',(d,i)=>`translate(${195+i*365},0)`);
 points.each(function(d){const g=d3.select(this);g.append('line').attr('y1',y(d.value-d.sem)).attr('y2',y(d.value+d.sem)).attr('stroke',RED).attr('stroke-width',2);[d.value-d.sem,d.value+d.sem].forEach(v=>g.append('line').attr('x1',-7).attr('x2',7).attr('y1',y(v)).attr('y2',y(v)).attr('stroke',RED));g.append('circle').attr('cy',y(d.value)).attr('r',6).attr('fill',RED);text(g,17,y(d.value)+5,`${d.value} ± ${d.sem}`);text(g,0,193,d.method,'','middle');text(g,0,216,d.protocol,'chart-small','middle');});
 inspect(points,d=>`<strong>${d.method} · GI experiment</strong>GI ${d.value} ± ${d.sem} SEM<br>${d.protocol}<br>Not the samples in the composition panel.`);
 function highlight(method){groups.attr('opacity',d=>!method||d.method===method?1:.3);points.attr('opacity',d=>!method||d.method===method?1:.3);}
 [groups,points].forEach(g=>g.on('pointerenter.pair focus.pair',(e,d)=>highlight(d.method)).on('pointerleave.pair blur.pair',()=>highlight(null)));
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
 const records=data.records,times=[0,.5,1,2,3];
 const panels=[{metric:'Relative myrosinase activity',title:'Myrosinase activity',unit:'% of raw activity · approximate',max:100,color:BLUE,top:30},{metric:'Sulforaphane',title:'Sulforaphane',unit:'µmol / 100 g fresh weight',max:3.5,color:RED,top:246}];
 const s=svg('#enzyme-chart',474,'Two aligned steaming-time charts: myrosinase activity and sulforaphane before chewing. Select a measured time to inspect both.');
 const x=d3.scaleLinear().domain([0,3]).range([100,730]);const cursors=[],dots=[];
 panels.forEach(p=>{const g=s.append('g').attr('transform',`translate(0,${p.top})`),rows=records.filter(d=>d.metric===p.metric),y=d3.scaleLinear().domain([0,p.max]).range([143,32]);
 text(g,100,-10,p.title,'chart-label');text(g,100,11,p.unit,'chart-small');
 g.append('g').attr('transform','translate(100,0)').call(d3.axisLeft(y).ticks(4).tickSize(-630)).call(g=>g.select('.domain').remove()).call(g=>g.selectAll('.tick line').attr('stroke','#d7bc95').attr('stroke-opacity',.5));
 g.append('g').attr('transform','translate(0,143)').call(d3.axisBottom(x).tickValues(times).tickFormat(d=>d===0?'Raw':d+' min'));
 g.append('path').datum(rows).attr('d',d3.line().x(d=>x(d.time_min)).y(d=>y(d.value))).attr('fill','none').attr('stroke',p.color).attr('stroke-width',2.5);
 if(p.metric==='Sulforaphane')g.selectAll('.sf-error').data(rows).join('line').attr('x1',d=>x(d.time_min)).attr('x2',d=>x(d.time_min)).attr('y1',d=>y(d.value-d.error_value)).attr('y2',d=>y(d.value+d.error_value)).attr('stroke',p.color).attr('stroke-width',2);
 const dot=g.selectAll('.time-point').data(rows).join('circle').attr('class','time-point').attr('cx',d=>x(d.time_min)).attr('cy',d=>y(d.value)).attr('r',5).attr('fill',CREAM).attr('stroke',p.color).attr('stroke-width',2);dots.push(dot);
 cursors.push(g.append('line').attr('y1',25).attr('y2',143).attr('stroke',INK).attr('stroke-dasharray','3 5').attr('pointer-events','none'));
 const read=text(g,730,11,'','chart-small','end');p.read=read;
 g.append('rect').attr('class','hit-area').attr('x',85).attr('y',25).attr('width',660).attr('height',125).attr('fill','transparent').on('pointermove',function(event){const pos=x.invert(d3.pointer(event,this)[0]);select(times.reduce((a,b)=>Math.abs(b-pos)<Math.abs(a-pos)?b:a));});
 });
 const buttons=d3.select('#steam-time-controls').selectAll('button').data(times).join('button').text(d=>d===0?'Raw':d+' min').on('click',(event,d)=>select(d));
 function select(time){cursors.forEach(c=>c.attr('x1',x(time)).attr('x2',x(time)));dots.forEach(ds=>ds.attr('r',d=>d.time_min===time?7:5).attr('fill',d=>d.time_min===time?INK:CREAM));buttons.attr('aria-pressed',d=>String(d===time));
 const vals=panels.map(p=>{const d=records.find(r=>r.metric===p.metric&&r.time_min===time);p.read.text(p.metric==='Sulforaphane'?`${d.value.toFixed(3)} ± ${d.error_value.toFixed(3)}`:time===3?'No activity reported':`≈ ${d.value}%`);return d;});
 document.querySelector('#steam-readout').textContent=`${time===0?'Raw':time+' min steamed'}: ${time===3?'no myrosinase activity reported':`myrosinase ≈ ${vals[0].value}% of raw`}; sulforaphane ${vals[1].value.toFixed(3)} µmol / 100 g before chewing.`;
 }select(0);
}
function tables(d){const container=d3.select('#cook-tables');function table(title,headers,rows){const t=container.append('table');t.append('caption').text(title);t.append('thead').append('tr').selectAll('th').data(headers).join('th').attr('scope','col').text(v=>v);t.append('tbody').selectAll('tr').data(rows).join('tr').selectAll('td').data(r=>r).join('td').text(v=>v);}
 table('Chicken · normalized from study means',['Method','Raw (g)','Cooked (g)','Loss (g)'],d.chicken.records.map(r=>[r.method,100,n(100-r.loss),r.loss]));
 table('Sweet potato · MEXT reference entries',['Method','kcal / 100 g','Water g / 100 g'],d.sweet_potato.records.map(r=>[r.method,r.energy_kcal,r.water_g]));
 table('Sweet potato · separate GI experiment',['Method','GI mean','SEM','Protocol'],d.gi.records.map(r=>[r.method,r.value,r.sem,r.protocol]));
 table('Broccoli · Lee et al.',['Method','Minutes','Vitamin C mg / 100 g','True retention %'],d.vitamin_c.records.map(r=>[r.method,r.method==='Raw'?'—':r.time_min,r.mg_per_100g,r.reported_true_retention_pct]));
 table('Broccoli · Sarvan (2015)',['Time (min; 0 = raw)','Metric','Value','Unit','Reported ±'],d.broccoli_time.records.map(r=>[r.time_min,r.metric,r.value,r.unit,r.error_value??'Not reported']));
}
})();
