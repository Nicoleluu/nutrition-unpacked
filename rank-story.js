/* D3 distribution + parallel coordinates. Positions encode measurements, never prediction ranks. */
const profileKeys=[['Protein','protein_g_per_100g','g'],['Fiber','fiber_g_per_100g','g'],['Carbohydrate','carbohydrate_g_per_100g','g'],['Fat','fat_g_per_100g','g'],['Energy','energy_kcal_per_100g','kcal']];
const profileColors=['#ae3827','#236e82'];
let distributionRevealed=false,revealMotion=false,revealBusy=false;
let profileBasis='weight', profileCategory='All', profileSelected=['chicken-breast','beef-ribeye'], profileRanges={}, profileHover=null, rankingDrag=false;
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rankingSelection={Protein:['chicken-breast','shrimp','beef-ribeye','whole-egg','edamame'],Vegetables:['kale','brussels-sprouts','broccoli','zucchini','cucumber'],Staples:['sweet-potato','taro','whole-wheat-bread','white-rice','rolled-oats']};
function rankingFoods(cat){return dataset.groups[cat].foods.filter(f=>rankingSelection[cat].includes(f.id));}
function rankGroup(){return rankingFoods(category);}

const categoryOrder=['Protein','Vegetables','Staples'];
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
  $('#ranking-source').textContent='Source: USDA FoodData Central, selected Foundation, SR Legacy and FNDDS records. Accessed November 29–30, 2026. All nutrient values refer to 100 g edible portion. Participant marks come from 30 supplied screenshot records; results describe this sample only.';
  $('#shrimp-source').hidden=false;
  const table=document.createElement('table');table.innerHTML='<caption>Selected food records · values per 100 g edible portion</caption><thead><tr><th>Food / source record</th><th>kcal</th><th>Protein (g)</th><th>Fiber (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr></thead>';
  const body=table.createTBody();foods.forEach(food=>{const row=body.insertRow(),cell=row.insertCell(),a=document.createElement('a');a.href=food.source_url;a.target='_blank';a.rel='noopener';a.textContent=food.preparation;cell.append(a);for(const key of ['energy_kcal_per_100g','protein_g_per_100g','fiber_g_per_100g','carbohydrate_g_per_100g','fat_g_per_100g'])row.insertCell().textContent=fmt(food[key]);});$('#data-table').replaceChildren(table);
}
