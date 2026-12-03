/* Short scroll-linked captions; original full-width visuals stay in place. */
(()=>{
 const section=document.querySelector('#sweet-potato-study');
 const stage=section.querySelector('.sweet-stage');
 const caption=document.createElement('p');caption.id='sweet-story-caption';caption.className='story-sentence';
 stage.append(caption);
 const broccoli=document.querySelector('#steam-readout');
 document.querySelector('#enzyme-chart').after(broccoli);
 let pending=false,last=-1;
 function update(){
  pending=false;
  const p=Math.max(0,Math.min(1,-section.getBoundingClientRect().top/Math.max(1,section.offsetHeight-stage.offsetHeight)));
  const index=p<.25?0:p<.4?1:p<.9?2:3;
  if(index===last)return;last=index;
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
