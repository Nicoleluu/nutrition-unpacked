/* Collect the existing source nodes after the chapter handoffs have moved them. */
(()=>{
 const sources=document.querySelector('#sources');
 const outer=document.createElement('details');outer.className='source-directory';
 const title=document.createElement('summary');title.textContent='Source and data';outer.append(title);
 const list=document.createElement('div');list.className='source-topics';outer.append(list);
 function topic(node,label){
  if(!node)return;
  const details=node.matches('details')?node:node.querySelector('details');
  if(!details)return;
  // Keep introductory source paragraphs with their topic, inside its disclosure.
  if(details!==node){
   const paragraphs=[...node.children].filter(child=>child!==details);
   details.querySelector('summary').after(...paragraphs);
  }
  details.querySelector('summary').textContent=label;
  details.classList.add('source-topic');details.removeAttribute('open');list.append(details);
  if(details!==node)node.remove();
 }
 topic(sources.querySelector(':scope > details'),'Food groups & nutrition references');
 topic(sources.querySelector('.perception-method'),'Protein rankings · responses & comparisons');
 const records=sources.querySelector('.details');
 const reference=sources.querySelector('#ranking-source');
 if(records&&reference)records.querySelector('summary').after(reference);
 topic(records,'Food records · nutrient values & limits');
 topic(sources.querySelector('.chicken-study-notes'),'Chicken · cooking weight');
 topic(sources.querySelector('.heat-evidence'),'Sweet potato · blood glucose response');
 const broccoli=sources.querySelector('.broccoli-study-notes');
 const vitamin=sources.querySelector('.broccoli-vitamin');
 if(broccoli&&vitamin)broccoli.querySelector('details').append(vitamin);
 topic(broccoli,'Broccoli · steaming time & nutrients');
 topic(sources.querySelector('.plate-method'),'Your plate · meal ingredients & calculations');
 topic(sources.querySelector('.cook-data'),'Cooking studies · full data & downloads');
 sources.append(outer);
})();
