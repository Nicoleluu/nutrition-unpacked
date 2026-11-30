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
 const s=svg('#mass-chart',470,'Chicken cooking mass balance: two independent 100 g starting portions split into cooked meat and cooking loss.');
 const defs=s.append('defs');defs.append('pattern').attr('id','mass-hatch').attr('patternUnits','userSpaceOnUse').attr('width',7).attr('height',7).append('path').attr('d','M0,7L7,0').attr('stroke','#b7ab98').attr('stroke-width',2);
 const routes=s.selectAll('.mass-route').data(data.records).join('g').attr('class','mass-route');
 routes.each(function(d,i){const g=d3.select(this),y=65+i*210,h=95,loss=h*d.loss/100,keep=h-loss;
 text(g,16,y-19,d.method,'chart-label');text(g,16,y+4,'100 g raw','chart-small');text(g,16,y+130,d.protocol,'chart-small');
 // Both rows have exactly the same 100 g thickness, then divide without creating mass.
 g.append('path').attr('class','mass-band').attr('d',`M145,${y}H290C410,${y} 435,${y} 575,${y}V${y+keep}C435,${y+keep} 410,${y+keep} 290,${y+keep}H145Z`).attr('fill',RED);
 g.append('path').attr('class','mass-band').attr('d',`M145,${y+keep}H290C410,${y+keep} 435,${y+120} 575,${y+120}V${y+120+loss}C435,${y+120+loss} 410,${y+h} 290,${y+h}H145Z`).attr('fill','url(#mass-hatch)');
 g.append('line').attr('x1',145).attr('x2',145).attr('y1',y).attr('y2',y+h).attr('stroke',INK);
 text(g,595,y+32,`${n(100-d.loss)} g`,'chart-large');text(g,595,y+55,'cooked meat');text(g,595,y+123,`${n(d.loss)} g lost`);});
 inspect(routes,d=>`<strong>${d.method}</strong>${d.protocol}<br>${n(100-d.loss)} g retained + ${n(d.loss)} g cooking loss.<br>Normalized from study means.`);
 routes.on('pointerenter.emphasis focus.emphasis',function(){routes.classed('is-dim',true);d3.select(this).classed('is-dim',false);}).on('pointerleave.emphasis blur.emphasis',()=>routes.classed('is-dim',false));
 const clip=defs.append('clipPath').attr('id','mass-reveal').append('rect').attr('width',800).attr('height',470);
 routes.attr('clip-path','url(#mass-reveal)');
 function replay(){clip.interrupt().attr('width',reduced?800:140);if(!reduced)clip.transition().duration(1250).ease(d3.easeCubicInOut).attr('width',800);}
 document.querySelector('#replay-mass').onclick=replay;
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){replay();observer.disconnect();}},{threshold:.3});observer.observe(document.querySelector('#mass-chart'));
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
