(()=>{'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const assets={chicken:'chicken-roast-v1.png',rice:'rice-v1.png',broccoli:'broccoli-steamed-v1.png',pepper:'plate-pepper-v1.png',oil:'oil-v1.png',avocado:'plate-avocado-v1.png',shrimp:'shrimp-unpacked-v1.png',zucchini:'plate-zucchini-v1.png',lentils:'plate-lentils-v1.png',edamame:'plate-edamame-v1.png',sweet_potato:'sweet-roast-90-v1.png'};
// Shared ingredients keep their plate coordinates across all four meals.
const placement={chicken:[38,40,32,120],shrimp:[38,40,29,170],lentils:[38,40,30,150],rice:[63,42,30,150],edamame:[63,42,27,100],broccoli:[37,64,28,100],pepper:[62,65,24,100],zucchini:[62,65,28,150],sweet_potato:[62,65,31,150],avocado:[52,52,21,70],oil:[92,55,14,10]};
function animateNumber(node,value,digits,duration,suffix=''){d3.select(node).interrupt().transition().duration(duration).tween('text',function(){const start=Number.parseFloat(this.textContent)||0,interpolate=d3.interpolateNumber(start,value);return t=>{this.textContent=interpolate(t).toFixed(digits)+suffix;};});}

const copy=[['A familiar starting point.','Roasted chicken, rice and vegetables, with olive oil.'],['More fuel. Similar protein.','More rice, avocado and oil increase the energy on the plate.'],['Keep the protein. Shift the balance.','Shrimp, less rice and oil, and a larger portion of vegetables.'],['Fiber comes from more than greens.','Lentils, edamame and sweet potato share the plate with broccoli.']];
fetch('data/chapter-04.json').then(r=>{if(!r.ok)throw Error('Meal data unavailable');return r.json();}).then(data=>{
 document.querySelector('#plate-status').hidden=true;
 const meals=data.meals,base=meals[0],scroll=document.querySelector('.plate-scroll'),stage=document.querySelector('.plate-stage');let current=-1,queued=false;
 const colors=['#b73524','#658998','#b68e2e'],macros=[['protein_g','Protein',4],['carbohydrate_g','Carbohydrate',4],['fat_g','Fat',9]];
 const svg=d3.select('#meal-chart').append('svg').attr('viewBox','0 0 600 370').attr('role','img');
 const groups=macros.map((m,i)=>{const g=svg.append('g').attr('transform',`translate(0,${i*77})`);g.append('text').attr('x',0).attr('y',18).attr('class','meal-macro-label').text(m[1]);const val=g.append('text').attr('x',595).attr('y',18).attr('text-anchor','end').attr('class','meal-macro-value');return {g,val,m,color:colors[i]};});
 const rulers=[{key:'fiber_g',label:'Fiber',unit:'g',max:30,y:263},{key:'food_weight_g',label:'Food weight',unit:'g',max:800,y:337}];
 rulers.forEach(r=>{r.x=d3.scaleLinear().domain([0,r.max]).range([140,574]);r.g=svg.append('g').attr('transform',`translate(0,${r.y})`);r.g.append('text').attr('y',4).text(r.label);r.g.append('g').call(d3.axisBottom(r.x).ticks(4).tickSize(4));r.g.append('circle').attr('cx',r.x(base.totals[r.key])).attr('r',6).attr('fill','none').attr('stroke','#a99f91').attr('stroke-width',2);r.dot=r.g.append('circle').attr('r',5).attr('fill','#b73524');r.value=r.g.append('text').attr('x',574).attr('y',-15).attr('text-anchor','end').attr('class','meal-macro-value');});
 const tabs=d3.select('#plate-tabs').selectAll('button').data(meals).join('button').text(d=>d.title).on('click',(event,d)=>{const i=meals.indexOf(d),g=geometry();select(i);window.scrollTo({top:g.top+g.range*(i+.1)/4,behavior:reduced?'instant':'smooth'});});
 function highlight(id){svg.selectAll('.meal-energy-dot').attr('opacity',d=>!id||d.food===id?1:.16);d3.selectAll('#plate-ingredients button,#meal-dish button').classed('is-emphasis',function(){return this.dataset.food===id;});}
 function select(index,instant=false){if(current===index)return;current=index;const meal=meals[index],duration=reduced||instant?0:700;highlight(null);
  document.querySelector('#plate-counter').textContent=`${String(index+1).padStart(2,'0')} / 04 meals`;
  document.querySelector('#plate-name').textContent=meal.title;document.querySelector('#plate-description').textContent=copy[index][1];
  animateNumber(document.querySelector('#plate-kcal'),meal.totals.energy_kcal,1,duration);
  tabs.attr('aria-pressed',d=>String(d===meal));
  const list=d3.select('#plate-ingredients').selectAll('li').data(meal.ingredients,d=>d.ingredient_id).join('li');
  list.html('');list.append('button').attr('data-food',d=>d.ingredient_id).text(d=>`${d.name} · ${d.served_weight_g} g`).on('pointerenter focus',(e,d)=>highlight(d.ingredient_id)).on('pointerleave blur',()=>highlight(null));
  const dish=d3.select('#meal-dish').selectAll('button').data(meal.ingredients,d=>d.ingredient_id).join(enter=>{const b=enter.append('button').style('opacity',0).style('left','110%').style('top','50%').style('width',d=>placement[d.ingredient_id][2]+'%').style('height',d=>placement[d.ingredient_id][2]*1.5+'%');b.append('img').attr('alt','');return b;},update=>update,exit=>exit.style('pointer-events','none').interrupt().transition().duration(duration).style('left','-15%').style('opacity',0).remove());
  dish.style('pointer-events',null).attr('data-food',d=>d.ingredient_id).attr('aria-label',d=>`${d.name}, ${d.served_weight_g} grams`).attr('title',d=>`${d.name} · ${d.served_weight_g} g`).classed('meal-oil',d=>d.ingredient_id==='oil').on('pointerenter focus',(e,d)=>highlight(d.ingredient_id)).on('pointerleave blur',()=>highlight(null));
  dish.select('img').attr('src',d=>'assets/illustrations/'+assets[d.ingredient_id]);
  dish.interrupt().transition().duration(duration).ease(d3.easeCubicInOut).style('left',d=>placement[d.ingredient_id][0]+'%').style('top',d=>placement[d.ingredient_id][1]+'%').style('width',d=>{const p=placement[d.ingredient_id];return p[2]*Math.sqrt(d.served_weight_g/p[3])+'%';}).style('height',d=>{const p=placement[d.ingredient_id];return p[2]*1.5*Math.sqrt(d.served_weight_g/p[3])+'%';}).style('opacity',1);
  groups.forEach(({g,val,m,color})=>{animateNumber(val.node(),meal.totals[m[0]],1,duration,' g');let count=0;const dots=[];meal.ingredients.forEach(r=>{const units=r.nutrients[m[0]]*m[2]/10;for(let j=0;j<Math.ceil(units-1e-9);j++){dots.push({id:r.ingredient_id+'-'+j,food:r.ingredient_id,fraction:Math.min(1,units-j),slot:count++});}});
   const arc=d3.arc().innerRadius(0).outerRadius(4.6).startAngle(0);
   g.selectAll('.meal-energy-dot').data(dots,d=>d.id).join(enter=>enter.append('path').attr('class','meal-energy-dot').attr('transform','translate(0,43)').attr('opacity',0),update=>update,exit=>exit.interrupt().transition().duration(duration/2).attr('opacity',0).remove()).attr('fill',color).attr('d',d=>arc({endAngle:d.fraction*Math.PI*2})).interrupt().transition().duration(duration).ease(d3.easeCubicInOut).attr('transform',d=>`translate(${8+(d.slot%40)*14.8},${40+Math.floor(d.slot/40)*13})`).attr('opacity',1);
  });
  rulers.forEach(r=>{r.dot.interrupt().transition().duration(duration).attr('cx',r.x(meal.totals[r.key]));animateNumber(r.value.node(),meal.totals[r.key],r.key==='fiber_g'?1:0,duration,' '+r.unit);});
  const findings=['A reference plate: 533.9 kcal, 44.6 g protein and 6.9 g fiber.','52% more energy, but only 9% more protein than the starting plate.','25% less energy, similar protein, and 73 g more food than the starting plate.','Similar energy, 3.7× the fiber — with 31% less protein than the starting plate.'];document.querySelector('#plate-finding').textContent=findings[index];
  svg.attr('aria-label',`${meal.title}: ${meal.totals.energy_kcal} kcal; ${meal.totals.protein_g.toFixed(1)} g protein; ${meal.totals.carbohydrate_g.toFixed(1)} g carbohydrate; ${meal.totals.fat_g.toFixed(1)} g fat; ${meal.totals.fiber_g.toFixed(1)} g fiber; ${meal.totals.food_weight_g} g food.`);
 }
 function geometry(){const intro=document.documentElement.classList.contains('plate-bridge-enabled')?stage.offsetHeight*1.8:0;return {top:scroll.getBoundingClientRect().top+scrollY+intro,range:Math.max(1,scroll.offsetHeight-stage.offsetHeight-intro-stage.offsetHeight*1.5)};}
 const ending=document.createElement('div');ending.className='plate-outro-gallery';ending.setAttribute('aria-hidden','true');
 const left=stage.querySelector('.plate-left'),dishNode=stage.querySelector('#meal-dish');left.append(ending);
 meals.slice(0,3).forEach((meal,i)=>{
  const plate=document.createElement('div');plate.className='plate-outro-dish';plate.dataset.slot=String(i+1);
  meal.ingredients.forEach(ingredient=>{
   const id=ingredient.ingredient_id,p=placement[id],size=p[2]*Math.sqrt(ingredient.served_weight_g/p[3]);
   const img=document.createElement('img');img.src='assets/illustrations/'+assets[id];img.alt='';
   Object.assign(img.style,{left:p[0]+'%',top:p[1]+'%',width:size+'%',height:size*1.5+'%'});plate.append(img);
  });ending.append(plate);
 });
 const endingCopy=document.createElement('p');endingCopy.className='plate-outro-copy';
 endingCopy.textContent='A balanced plate begins with proportions, but the details matter too. Comparing equal weights can tell a different story from comparing equal calories. Cooking can change what remains in a food and how the body responds to it. And changing the ingredients or portions can build a meal around different goals.';
 stage.querySelector('.plate-layout').append(endingCopy);
 const heading=stage.querySelector('.plate-bridge-question');
 if(heading){const original=document.createElement('span');original.className='plate-question-original';original.textContent=heading.textContent;const final=document.createElement('span');final.className='plate-question-final';final.textContent='A closer look at your plate';heading.replaceChildren(original,final);}
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
 let endGeometry=null,lastEnding=null,endingSettled=false;
 function measureEnding(){const w=left.clientWidth,tile=w*.46;stage.style.setProperty('--plate-outro-center',(left.offsetTop+40+tile/1.52+12)+'px');endGeometry={x:-dishNode.offsetLeft,y:40-dishNode.offsetTop,scale:tile/dishNode.offsetWidth};}
 function updateEnding(){
  const g=geometry(),p=clamp((scrollY-g.top-g.range)/(stage.offsetHeight*1.15)),exit=ease(p/.32),move=ease((p-.12)/.62),arrive=ease((p-.42)/.5);
  if(p===lastEnding&&endGeometry)return;lastEnding=p;
  if(p>0&&!endingSettled){current=-1;select(3,true);endingSettled=true;}else if(p===0)endingSettled=false;
  stage.style.setProperty('--plate-outro-exit',exit);stage.style.setProperty('--plate-outro-arrive',arrive);
  stage.style.setProperty('--plate-outro-title',ease((p-.28)/.3));
  if(!endGeometry)measureEnding();
  dishNode.style.transform=`translate3d(${endGeometry.x*move}px,${endGeometry.y*move}px,0) scale(${1+(endGeometry.scale-1)*move})`;
  ending.querySelectorAll('.plate-outro-dish').forEach((el,i)=>{const t=ease((p-.24-i*.09)/.48);el.style.opacity=t;el.style.transform=`translateY(${reduced?0:(1-t)*110}px)`;});
  const hidden=p>.2;stage.querySelectorAll('#plate-tabs,#plate-ingredients,#meal-dish,.plate-right').forEach(el=>{if(p>0)el.inert=hidden;else if(!stage.classList.contains('plate-bridge-active'))el.inert=false;});
  endingCopy.setAttribute('aria-hidden',String(arrive===0));
  if(heading){heading.querySelector('.plate-question-original').setAttribute('aria-hidden',String(p>.3));heading.querySelector('.plate-question-final').setAttribute('aria-hidden',String(p<=.3));}
 }
 window.addEventListener('resize',()=>{endGeometry=null;schedule();});
 function update(){queued=false;const g=geometry(),p=Math.max(0,Math.min(1,(scrollY-g.top+12)/g.range));select(Math.min(3,Math.floor(p*4)));d3.select('.plate-progress span').style('width',p*100+'%');updateEnding();}
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
 const host=d3.select('#plate-source-table');const t=host.append('table');t.append('thead').append('tr').selectAll('th').data(['Meal','kcal','Protein (g)','Carbs (g)','Fat (g)','Fiber (g)','Weight (g)']).join('th').attr('scope','col').text(d=>d);t.append('tbody').selectAll('tr').data(meals).join('tr').selectAll('td').data(m=>[m.title,...['energy_kcal','protein_g','carbohydrate_g','fat_g','fiber_g','food_weight_g'].map(k=>m.totals[k].toFixed(1))]).join('td').text(d=>d);
 Object.values(data.ingredients).forEach(r=>{const p=host.append('p');p.append('a').attr('href',r.source_url).text(r.name+' · FDC '+r.fdc_id);p.append('span').text(' — '+r.serving_state+'.');});
 select(0);update();window.dispatchEvent(new Event('plate-ready'));
}).catch(e=>{document.querySelector('#plate-status').textContent='Meal data could not load. Please reload to try again.';console.error(e);});
})();
