/* Scroll reveals evidence in layers. Participant positions never move toward truth. */
let perceptionData=null,perceptionTask=1,perceptionFrame=0,perceptionPhase=-1;
const phaseLabels=['The question','Thirty answers','The middle answer','The reference','The difference'];
function initRankStory(){
  distributionRevealed=true;
  document.querySelectorAll('[data-profile-basis]').forEach(b=>b.onclick=()=>{profileBasis=b.dataset.profileBasis;profileRanges={};drawComparison(true);});
  $('#profile-category').onchange=e=>{profileCategory=e.target.value;profileSelected=[];drawComparison();};
  $('#clear-brush').onclick=()=>{profileRanges={};drawComparison();};
  $('#perception-task').onchange=e=>{perceptionTask=+e.target.value;drawPerception();updatePerception();};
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
  const W=small?420:1200,left=small?120:205,right=W-(small?48:90),H=small?480:570;
  const x=d3.scaleLinear().domain([0,100]).range([left,right]);
  const svg=d3.select('#perception-chart').selectAll('svg').data([null]).join('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','group').attr('aria-label',`${task.category}: participant positions and reference ${task.metric.toLowerCase()}`);
  svg.selectAll('*').remove();
  svg.append('text').attr('x',left).attr('y',22).attr('class','scale-caption').text('Less');svg.append('text').attr('x',right).attr('y',22).attr('text-anchor','end').attr('class','scale-caption').text('More');
  [0,25,50,75,100].forEach(v=>{svg.append('line').attr('class','perception-grid').attr('x1',x(v)).attr('x2',x(v)).attr('y1',35).attr('y2',H-35);svg.append('text').attr('class','scale-caption').attr('x',x(v)).attr('y',H-12).attr('text-anchor','middle').text(v);});
  rows.forEach((f,i)=>{
    const y=85+i*(small?78:100),mid=d3.median(f.responses,r=>r.position),g=svg.append('g').attr('class','perception-row');
    g.append('image').attr('href',foodById(f.id).sticker).attr('x',0).attr('y',y-22).attr('width',small?38:55).attr('height',44);
    const label=g.append('text').attr('class','food-row-name').attr('x',small?42:65).attr('y',y-3);
    const words=f.name.replace(' (with peel)','').split(' ');let line='';const lines=[];words.forEach(w=>{if((line+' '+w).trim().length>(small?11:17)){lines.push(line);line=w;}else line=(line+' '+w).trim();});if(line)lines.push(line);
    lines.forEach((l,j)=>label.append('tspan').attr('x',small?42:65).attr('dy',j?18:0).text(l));
    g.append('line').attr('class','row-guide').attr('x1',left).attr('x2',right).attr('y1',y).attr('y2',y);
    const lanes=[];[...f.responses].sort((a,b)=>a.position-b.position||a.record.localeCompare(b.record)).forEach(r=>{
      const px=x(r.position);let lane=lanes.findIndex(last=>px-last>5);if(lane<0)lane=lanes.length;lanes[lane]=px;
      // Compressed vertical lanes keep even 30 identical endpoint responses distinct.
      const yy=y-28+(lane%30)*2;
      g.append('line').attr('class','response-mark').attr('x1',px-4).attr('x2',px+4).attr('y1',yy).attr('y2',yy).attr('stroke-width',1.4).attr('tabindex',0).attr('role','img').attr('aria-label',`${f.name}, ${r.record}: rank ${r.rank}, relative position ${r.position.toFixed(1)}`).append('title').text(`${r.record} · rank ${r.rank} · position ${r.position.toFixed(1)}`);
    });
    g.append('line').attr('class','difference-mark').attr('x1',x(mid)).attr('x2',x(f.actual)).attr('y1',y+37).attr('y2',y+37).attr('pathLength',1);
    g.append('path').attr('class','median-mark').attr('d',`M${x(mid)},${y-34}l-6,-8h12z`);
    const truth=g.append('g').attr('class','truth-mark');truth.append('line').attr('x1',x(f.actual)).attr('x2',x(f.actual)).attr('y1',y-29).attr('y2',y+37);
    truth.append('circle').attr('cx',x(f.actual)).attr('cy',y+37).attr('r',4);
    truth.append('text').attr('x',x(f.actual)+(f.actual>85?-7:7)).attr('y',y+33).attr('text-anchor',f.actual>85?'end':'start').text(`${f.value} ${task.unit}`);
    g.append('text').attr('class','difference-label').attr('x',right+12).attr('y',y+4).text(`${Math.abs(mid-f.actual).toFixed(0)} pts`);
  });
  $('#perception-question').textContent=`Which ${task.category==='Protein'?'protein foods':task.category==='Vegetables'?'vegetables':'staples'} contain more ${task.metric.toLowerCase()} per 100 g?`;
  $('#perception-data-table').innerHTML=`<table><caption>${task.category} · ${task.metric} · 30 responses</caption><thead><tr><th>Food</th><th>Median position</th><th>Reference position</th><th>Value / 100 g</th><th>Exact rank matches</th></tr></thead><tbody>${rows.map(f=>{const rank=1+rows.filter(o=>o.value>f.value).length;return `<tr><th><a href="${f.source}" target="_blank" rel="noopener">${f.name}</a></th><td>${d3.median(f.responses,r=>r.position).toFixed(1)}</td><td>${f.actual.toFixed(1)}</td><td>${f.value} ${task.unit}</td><td>${f.responses.filter(r=>r.rank===rank).length} / 30</td></tr>`;}).join('')}</tbody></table>`;
  renderPerceptionCards();perceptionPhase=-1;
}
function updatePerception(){
  if(!perceptionData)return;
  const el=$('#perception-story'),rect=el.getBoundingClientRect();
  const p=reduceMotion()?4:Math.max(0,Math.min(4,(-rect.top/innerHeight-.30)/1.05));paintPerception(p);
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
  $$('.perception-card-step').forEach((el,i)=>el.classList.toggle('is-active',i===phase));
}
function renderPerceptionCards(){
  const t=perceptionData.tasks[perceptionTask],ranked=[...t.foods].sort((a,b)=>b.value-a.value),largest=[...t.foods].sort((a,b)=>Math.abs(d3.median(b.responses,r=>r.position)-b.actual)-Math.abs(d3.median(a.responses,r=>r.position)-a.actual))[0];
  const median=d3.median(largest.responses,r=>r.position),gap=Math.abs(median-largest.actual);
  const exact=t.foods.reduce((sum,f)=>sum+f.responses.filter(r=>r.rank===ranked.indexOf(f)+1).length,0);
  const cards=[
    ['Same weight. Different expectations.',`We asked 30 people to rank these five foods, then adjust the gaps between them. Every comparison is per 100 g.`],
    ['These are their answers.',`Each brown mark is one response. Read from left to right: less to more. Spread-out marks mean people placed the food differently.`],
    ['Where does the group meet?',`The brown triangle marks the middle response. The individual answers stay visible, so you can still see the disagreement.`],
    ['Now, the measured values.',`Blue marks the selected USDA reference. ${ranked[0].name} contains the most ${t.metric.toLowerCase()} here: <strong>${ranked[0].value} ${t.unit} per 100 g.</strong>`],
    [`Look at ${largest.name.toLowerCase()}.`,`Its median position is <strong>${gap.toFixed(0)} points ${median>largest.actual?'above':'below'}</strong> the reference—the largest gap in this comparison. Follow the blue line to see the difference.`,`${exact} of 150 food rankings matched the reference rank. Relative spacing and ranking reveal different parts of the story.`]
  ];
  $('.perception-cards').innerHTML=cards.map(([title,copy,note],i)=>`<div class="perception-card-step" data-phase="${i}"><article class="perception-card"><p class="perception-card-kicker">${i+1} / 5 · ${phaseLabels[i]}</p><h4>${title}</h4><p>${copy}</p>${note?`<p class="perception-card-note">${note}</p>`:''}</article></div>`).join('');
}
