(()=>{'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const section=document.querySelector('.balance-scroll'),stage=document.querySelector('.balance-stage');
const groups=[{label:'Vegetables & fruit',fraction:'½',start:Math.PI,end:Math.PI*2,color:'#dfe6c9',tx:165,ty:210,slots:[[145,277,100],[205,340,95],[115,375,85]],sets:[[['broccoli.png','Broccoli'],['red-bell-pepper.png','Red bell pepper'],['blueberries.svg','Blueberries']],[['spinach.png','Spinach'],['carrot.png','Carrot'],['apple.svg','Apple']]]},{label:'Whole grains',fraction:'¼',start:0,end:Math.PI/2,color:'#efe0b5',tx:410,ty:180,slots:[[410,228,80]],sets:[[['brown-rice.png','Brown rice']],[['whole-wheat-bread.png','Whole-wheat bread']],[['quinoa.png','Quinoa']]]},{label:'Protein',fraction:'¼',start:Math.PI/2,end:Math.PI,color:'#efcfbd',tx:410,ty:335,slots:[[414,391,105]],sets:[[['chicken-breast.png','Chicken breast']],[['salmon.png','Salmon']],[['lentils.svg','Lentils']],[['edamame.png','Edamame']]]}];
let active=-1,pending=false;const variants=[0,0,0];
const s=d3.select('#balance-chart').append('svg').attr('viewBox','0 0 600 520').attr('role','group').attr('aria-label','Approximate food-group proportions: half vegetables and fruit, quarter whole grains, quarter protein. Click revealed sections to change examples.');
s.append('circle').attr('cx',300).attr('cy',270).attr('r',235).attr('fill','#fffdf6').attr('stroke','#d7bc95').attr('stroke-width',2);
s.append('circle').attr('cx',300).attr('cy',270).attr('r',219).attr('fill','#f4e8cc').attr('stroke','#d7bc95');
const arc=d3.arc().innerRadius(0).outerRadius(202);
const segments=s.selectAll('.balance-segment').data(groups).join('g').attr('class','balance-segment').attr('role','button').attr('tabindex',-1).attr('aria-disabled','true');
segments.append('path').attr('transform','translate(300,270)').attr('d',d=>arc({startAngle:d.start,endAngle:d.end})).attr('fill',d=>d.color).attr('stroke','#fffdf6').attr('stroke-width',5);
segments.append('text').attr('class','balance-fraction').attr('x',d=>d.tx).attr('y',d=>d.ty-33).attr('text-anchor','middle').text(d=>d.fraction);
segments.append('text').attr('class','balance-group-label').attr('x',d=>d.tx).attr('y',d=>d.ty).attr('text-anchor','middle').each(function(d,i){const t=d3.select(this);if(i===0){t.append('tspan').attr('x',d.tx).text('Vegetables');t.append('tspan').attr('x',d.tx).attr('dy',24).text('& fruit');}else t.text(d.label);});
segments.append('g').attr('class','balance-foods');
function food(i,announce){const d=groups[i],set=d.sets[variants[i]],g=d3.select(segments.nodes()[i]);g.attr('aria-label',`${d.fraction} ${d.label}. Current examples: ${set.map(x=>x[1]).join(', ')}. Activate to change examples.`);
 const imgs=g.select('.balance-foods').selectAll('image').data(set,x=>x[0]).join(enter=>enter.append('image').attr('opacity',0),update=>update,exit=>exit.remove());
 imgs.attr('href',x=>'assets/food/'+x[0]).attr('x',(x,j)=>d.slots[j][0]-d.slots[j][2]/2).attr('y',(x,j)=>d.slots[j][1]-d.slots[j][2]/2).attr('width',(x,j)=>d.slots[j][2]).attr('height',(x,j)=>d.slots[j][2]).attr('aria-hidden','true').interrupt().transition().duration(reduced?0:350).attr('opacity',1);
 if(announce)document.querySelector('#balance-selection').textContent=`${d.label}: ${set.map(x=>x[1]).join(' + ')}. Same group proportion; not nutritionally equivalent portions.`;
}
function swap(i){if(i>active)return;variants[i]=(variants[i]+1)%groups[i].sets.length;food(i,true);}
segments.on('click',function(e,d){swap(groups.indexOf(d));}).on('keydown',function(e,d){if(e.key==='Enter'||e.key===' '){e.preventDefault();swap(groups.indexOf(d));}});
groups.forEach((d,i)=>food(i,false));
function show(i){if(i===active)return;active=i;segments.attr('tabindex',(d,j)=>j<=i?0:-1).attr('aria-disabled',(d,j)=>String(j>i)).style('pointer-events',(d,j)=>j<=i?'auto':'none').interrupt().transition().duration(reduced?0:550).attr('opacity',(d,j)=>j<=i?1:0);
 d3.selectAll('[data-balance-step]').attr('aria-pressed',function(){return String(+this.dataset.balanceStep===i);}).classed('is-revealed',function(){return +this.dataset.balanceStep<=i;});document.querySelector('.balance-extras').classList.toggle('is-visible',i===2);
 document.querySelector('#balance-selection').textContent=i===2?'One guide, many possible meals. Click a section to try other ingredients.':'Click a revealed section to change its food examples.';
}
function geometry(){return {top:section.getBoundingClientRect().top+scrollY,range:Math.max(1,section.offsetHeight-stage.offsetHeight)};}
function update(){pending=false;const g=geometry(),p=Math.max(0,Math.min(1,(scrollY-g.top+10)/g.range));show(Math.min(2,Math.floor(p*3)));d3.select('.balance-progress span').style('width',p*100+'%');}
function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
d3.selectAll('[data-balance-step]').on('click',function(){const i=+this.dataset.balanceStep,g=geometry();window.scrollTo({top:g.top-10+g.range*(i+.25)/3,behavior:reduced?'instant':'smooth'});});
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);new ResizeObserver(schedule).observe(stage);show(0);update();
})();
