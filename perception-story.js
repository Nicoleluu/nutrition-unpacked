/* Scroll reveals evidence in layers. Participant positions never move toward truth. */
let perceptionData=null,perceptionTask=1,perceptionFrame=0,perceptionPhase=-1;
const phaseLabels=['The question','Thirty answers','The middle answer','The reference','The difference'];
function initRankStory(){
  distributionRevealed=true;
  document.querySelectorAll('[data-profile-basis]').forEach(b=>b.onclick=()=>{profileBasis=b.dataset.profileBasis;profileRanges={};drawComparison(true);});
  $('#profile-category').onchange=e=>{profileCategory=e.target.value;profileSelected=[];drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
  $('#perception-task').onchange=e=>{perceptionTask=+e.target.value;drawPerception();updatePerception();};
  $('#perception-steps').innerHTML=phaseLabels.map((label,i)=>`<button type="button" data-step="${i}" aria-label="${label}">${i+1}</button>`).join('');
  $$('#perception-steps button').forEach(b=>b.onclick=()=>{
    const story=$('#perception-story'),travel=story.offsetHeight-innerHeight;
    if(reduceMotion()){paintPerception(+b.dataset.step);return;}
    window.scrollTo({top:scrollY+story.getBoundingClientRect().top+travel*(+b.dataset.step/4),behavior:'smooth'});
  });
  window.addEventListener('scroll',()=>{if(!perceptionFrame)perceptionFrame=requestAnimationFrame(()=>{perceptionFrame=0;updatePerception();});},{passive:true});
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>updatePerception());
  fetch('data/participant-spacing.json').then(r=>{if(!r.ok)throw Error('Response data unavailable');return r.json();}).then(data=>{
    if(data.n!==30||data.tasks.length!==6||data.tasks.some(t=>t.foods.length!==5||t.foods.some(f=>f.responses.length!==30)))throw Error('Incomplete response dataset');
    perceptionData=data;
    $('#perception-task').innerHTML=data.tasks.map((t,i)=>`<option value="${i}">${t.category} · ${t.metric}</option>`).join('');$('#perception-task').value=perceptionTask;
    drawPerception();updatePerception();
  }).catch(e=>{$('#perception-question').textContent='The response data could not load. Please refresh to try again.';console.error(e);});
}
function renderRank(){
  $('#food-comparison').hidden=false;renderSourceTable();drawComparison();
}
function drawRankChart(){if(perceptionData){drawPerception();updatePerception();}drawComparison();}
function drawPerception(){
  const task=perceptionData.tasks[perceptionTask],small=innerWidth<650;
  // Fixed row order throughout the reveal; true rankings are disclosed by the markers.
  const rows=[...task.foods].sort((a,b)=>a.name.localeCompare(b.name));
  const W=small?540:900,left=small?132:210,right=W-70,H=small?400:430;
  const x=d3.scaleLinear().domain([0,100]).range([left,right]);
  const svg=d3.select('#perception-chart').selectAll('svg').data([null]).join('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','group').attr('aria-label',`${task.category}: participant positions and reference ${task.metric.toLowerCase()}`);
  svg.selectAll('*').remove();
  svg.append('text').attr('x',left).attr('y',22).attr('class','scale-caption').text('Less');svg.append('text').attr('x',right).attr('y',22).attr('text-anchor','end').attr('class','scale-caption').text('More');
  [0,25,50,75,100].forEach(v=>{svg.append('line').attr('class','perception-grid').attr('x1',x(v)).attr('x2',x(v)).attr('y1',35).attr('y2',H-35);svg.append('text').attr('class','scale-caption').attr('x',x(v)).attr('y',H-12).attr('text-anchor','middle').text(v);});
  rows.forEach((f,i)=>{
    const y=66+i*(small?66:73),mid=d3.median(f.responses,r=>r.position),g=svg.append('g').attr('class','perception-row');
    g.append('image').attr('href',foodById(f.id).sticker).attr('x',0).attr('y',y-22).attr('width',small?38:55).attr('height',44);
    const label=g.append('text').attr('class','food-row-name').attr('x',small?42:65).attr('y',y-3);
    const words=f.name.replace(' (with peel)','').split(' ');let line='';const lines=[];words.forEach(w=>{if((line+' '+w).trim().length>(small?11:17)){lines.push(line);line=w;}else line=(line+' '+w).trim();});if(line)lines.push(line);
    lines.forEach((l,j)=>label.append('tspan').attr('x',small?42:65).attr('dy',j?18:0).text(l));
    g.append('line').attr('class','row-guide').attr('x1',left).attr('x2',right).attr('y1',y).attr('y2',y);
    const lanes=[];[...f.responses].sort((a,b)=>a.position-b.position||a.record.localeCompare(b.record)).forEach(r=>{
      const px=x(r.position);let lane=lanes.findIndex(last=>px-last>5);if(lane<0)lane=lanes.length;lanes[lane]=px;
      // Compressed vertical lanes keep even 30 identical endpoint responses distinct.
      const yy=y-24+(lane%30)*1.55;
      g.append('line').attr('class','response-mark').attr('x1',px-3).attr('x2',px+3).attr('y1',yy).attr('y2',yy).attr('stroke-width',1.1).attr('tabindex',0).attr('role','img').attr('aria-label',`${f.name}, ${r.record}: rank ${r.rank}, relative position ${r.position.toFixed(1)}`).append('title').text(`${r.record} · rank ${r.rank} · position ${r.position.toFixed(1)}`);
    });
    g.append('line').attr('class','difference-mark').attr('x1',x(mid)).attr('x2',x(f.actual)).attr('y1',y+25).attr('y2',y+25).attr('pathLength',1);
    g.append('path').attr('class','median-mark').attr('d',`M${x(mid)},${y-29}l-5,-7h10z`);
    const truth=g.append('g').attr('class','truth-mark');truth.append('line').attr('x1',x(f.actual)).attr('x2',x(f.actual)).attr('y1',y-25).attr('y2',y+20);
    truth.append('circle').attr('cx',x(f.actual)).attr('cy',y+25).attr('r',4);
    truth.append('text').attr('x',x(f.actual)+(f.actual>85?-7:7)).attr('y',y+19).attr('text-anchor',f.actual>85?'end':'start').text(`${f.value} ${task.unit}`);
    g.append('text').attr('class','difference-label').attr('x',right+12).attr('y',y+4).text(`${Math.abs(mid-f.actual).toFixed(0)} pts`);
  });
  $('#perception-question').textContent=`Which ${task.category==='Protein'?'protein foods':task.category==='Vegetables'?'vegetables':'staples'} contain more ${task.metric.toLowerCase()} per 100 g?`;
  $('#perception-data-table').innerHTML=`<table><caption>${task.category} · ${task.metric} · 30 responses</caption><thead><tr><th>Food</th><th>Median position</th><th>Reference position</th><th>Value / 100 g</th><th>Exact rank matches</th></tr></thead><tbody>${rows.map(f=>{const rank=1+rows.filter(o=>o.value>f.value).length;return `<tr><th><a href="${f.source}" target="_blank" rel="noopener">${f.name}</a></th><td>${d3.median(f.responses,r=>r.position).toFixed(1)}</td><td>${f.actual.toFixed(1)}</td><td>${f.value} ${task.unit}</td><td>${f.responses.filter(r=>r.rank===rank).length} / 30</td></tr>`;}).join('')}</tbody></table>`;
  perceptionPhase=-1;
}
function updatePerception(){
  if(!perceptionData)return;
  const el=$('#perception-story'),rect=el.getBoundingClientRect(),travel=el.offsetHeight-innerHeight;
  const p=reduceMotion()?4:Math.max(0,Math.min(4,-rect.top/Math.max(1,travel)*4));paintPerception(p);
}
function paintPerception(p){
  if(!perceptionData)return;
  const clamp=v=>Math.max(0,Math.min(1,v));
  d3.selectAll('#perception-chart .response-mark').attr('opacity',clamp(p)).attr('tabindex',p>.05?0:-1).attr('aria-hidden',p>.05?'false':'true');
  d3.selectAll('#perception-chart .median-mark').attr('opacity',clamp(p-1));
  d3.selectAll('#perception-chart .truth-mark').attr('opacity',clamp(p-2));
  d3.selectAll('#perception-chart .difference-mark').attr('stroke-dasharray',1).attr('stroke-dashoffset',1-clamp(p-3)).attr('opacity',clamp(p-3));
  d3.selectAll('#perception-chart .difference-label').attr('opacity',clamp(p-3));
  $$('.perception-legend span').forEach((el,i)=>{el.style.opacity=String(.25+.75*clamp(p-i));});
  $('.perception-progress span').style.width=`${p*25}%`;
  const phase=Math.min(4,Math.floor(p+.12));if(phase===perceptionPhase)return;perceptionPhase=phase;
  const t=perceptionData.tasks[perceptionTask],ranked=[...t.foods].sort((a,b)=>b.value-a.value),largest=[...t.foods].sort((a,b)=>Math.abs(d3.median(b.responses,r=>r.position)-b.actual)-Math.abs(d3.median(a.responses,r=>r.position)-a.actual))[0];
  const median=d3.median(largest.responses,r=>r.position),gap=Math.abs(median-largest.actual);
  const exact=t.foods.reduce((sum,f)=>sum+f.responses.filter(r=>r.rank===ranked.indexOf(f)+1).length,0);
  const titles=['Same weight. Different expectations.','One mark. One person.','Where does the group meet?','Now bring in the reference.','The gap stays visible.'];
  const copy=[`Five foods, each compared at 100 g. Participants ordered them and adjusted the gaps. Scroll to see the answers.`,`Each row holds 30 responses. Marks spread horizontally when people placed a food differently. Stacked marks keep overlapping answers visible.`,`The brown triangle marks the median relative position. It summarizes the group without erasing disagreement.`,`Blue shows the selected USDA value and its relative position. ${ranked[0].name} ranks highest here, at ${ranked[0].value} ${t.unit} per 100 g.`,`The line connects the group median to the reference. ${largest.name} has the largest median-position gap in this comparison: ${gap.toFixed(0)} points ${median>largest.actual?'above':'below'} the reference.`];
  $('#perception-counter').textContent=`0${phase+1} / 05 · ${phaseLabels[phase]}`;$('#perception-step-title').textContent=titles[phase];$('#perception-step-copy').textContent=copy[phase];
  $('#perception-finding').textContent=phase===4?`${exact} of 150 individual food rankings matched the selected reference rank. Ranking and spacing tell different parts of the story.`:'';
  $$('#perception-steps button').forEach((b,i)=>b.setAttribute('aria-current',i===phase?'step':'false'));
}
