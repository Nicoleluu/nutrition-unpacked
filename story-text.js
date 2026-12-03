/* Short scroll-linked captions; original full-width visuals stay in place. */
(()=>{
 // Keep methods available without interrupting the visual story.
 const sources=document.querySelector('#sources');
 [['.chicken-study-notes','Chicken · study conditions & data'],['.heat-evidence','Sweet potato · study data & illustration notes'],['.plate-method','Meal portions, data & sources']].forEach(([selector,label])=>{
  const node=document.querySelector(selector);if(!node)return;
  const summary=node.querySelector('summary');if(summary)summary.textContent=label;
  sources.append(node);
 });
 const section=document.querySelector('#sweet-potato-study');
 const stage=section.querySelector('.sweet-stage');
 const caption=document.createElement('p');caption.id='sweet-story-caption';caption.className='story-sentence';
 section.querySelector('.heat-heading').append(caption);
 const broccoli=document.querySelector('#steam-readout');
 document.querySelector('#enzyme-chart').before(broccoli);
 let pending=false,last=-1;
 function update(){
  pending=false;
  const p=Math.max(0,Math.min(1,-section.getBoundingClientRect().top/Math.max(1,section.offsetHeight-stage.offsetHeight)));
  const index=p<.25?0:p<.4?1:p<.9?2:3;
  if(index===last)return;last=index;
  if(index===0)section.querySelector('.heat-heading').append(caption);
  else section.querySelector('.heat-gi').prepend(caption);
  caption.textContent=[
   'The same sweet potato changes in two different kinds of heat.',
   'Next, compare test portions with the same 50 g of available carbohydrate.',
   'The curves follow blood glucose after eating, measured every 30 minutes.',
   'For this variety and study protocol, boiled GI was 62 and baked GI was 80.'
  ][index];
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);update();
})();
