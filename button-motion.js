'use strict';
(() => {
 const selector=[
  'button','[role="button"]','summary','.pill','.hero nav a','.billboard-cue',
  '.chapter-cta','[data-journey-restart]','.about-header nav a',
  '.plan-proceed','.plans-top nav a','.meeting-door','.room-header nav a',
  '.lamha-footer a'
 ].join(',');
 const labelsToSkip='svg,lamha-ink,lamha-roll,[aria-hidden="true"]';

 function enhance(target) {
  // Animate only the visible badge when a 3D surface owns the click area.
  const surface=target.matches('.meeting-door')?target.querySelector('.meeting-door-caption'):
    target.matches('.screen-hotspot,.paper-hotspot')?target.querySelector('span'):target;
  if(!surface||target.matches('.screen-row a'))return;
  target.setAttribute('data-motion-control','');
  surface.setAttribute('data-motion-surface','');
  if(getComputedStyle(surface).position==='static')surface.setAttribute('data-motion-static','');
  let fill;

  function refresh(){
   if(!fill||fill.parentElement!==surface){
    fill=document.createElement('lamha-ink');
    fill.setAttribute('aria-hidden','true');
    surface.append(fill);
   }
   for(const roll of surface.querySelectorAll('lamha-roll')){
    const next=roll.firstElementChild.textContent;
    if(roll.lastElementChild.textContent!==next)roll.lastElementChild.textContent=next;
   }
   const walker=document.createTreeWalker(surface,NodeFilter.SHOW_TEXT,{
    acceptNode:n=>n.data.trim()&&!n.parentElement.closest(labelsToSkip)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT
   });
   const nodes=[];
   for(let n=walker.nextNode();n;n=walker.nextNode())nodes.push(n);
   for(const n of nodes){
    const roll=document.createElement('lamha-roll');
    const original=document.createElement('lamha-word');
    const echo=document.createElement('lamha-word');
    echo.setAttribute('aria-hidden','true');
    echo.textContent=n.data;
    n.before(roll);
    original.append(n);
    roll.append(original,echo);
   }
  }

  function origin(event){
   const b=surface.getBoundingClientRect();
   const percent=(n,d)=>Math.min(100,Math.max(0,100*n/Math.max(1,d)))+'%';
   surface.style.setProperty('--button-entry-x',percent(event.clientX-b.left,b.width));
   surface.style.setProperty('--button-entry-y',percent(event.clientY-b.top,b.height));
  }
  target.addEventListener('pointerenter',event=>{
   if(event.pointerType==='touch'||target.disabled||target.matches('[aria-disabled="true"]'))return;
   origin(event);
   target.setAttribute('data-motion-hot','');
  });
  target.addEventListener('pointerleave',()=>target.removeAttribute('data-motion-hot'));
  new MutationObserver(refresh).observe(surface,{characterData:true,childList:true,subtree:true});
  refresh();
 }
 // Move existing text nodes so the site's live translations keep their references.
 document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll(selector).forEach(enhance),{once:true});
})();
