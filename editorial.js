'use strict';

const LamhaEditorial=(()=>{
 const sat=n=>Math.min(1,Math.max(0,n));
 const ease=n=>{const t=sat(n);return t*t*(3-2*t);};
 function featurePose(top,height,vh,compact){
  const progress=sat((vh-top)/(vh+height));
  const open=ease((vh-top)/(vh*(compact?.42:.52)));
  const out=ease((-top-height*.68)/(height*.32));
  return {
   camera:448+318*ease((progress-.06)/.87),
   light:ease((progress-.43)/.43),
   clipTop:(compact?5:13)*(1-open)+2*out,
   clipSide:(compact?3:12)*(1-open)+2.5*out,
   y:18-38*progress,
   zoom:1.055+.065*(1-open),
   label:18*(1-open)-22*out
  };
 }
 function mount(){
  const deck=document.querySelector('.feature-figure'),frame=document.querySelector('.feature-window'),canvas=document.querySelector('#feature-canvas');
  if(!deck||!frame||!canvas)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:760px)');
  const renderer=window.LamhaEncounter?.feature;
  let scheduled=0,lastPaint=-1,nearby=true;
  function set(key,value,unit=''){
   const v=value.toFixed(3)+unit;if(frame.style.getPropertyValue(key)!==v)frame.style.setProperty(key,v);
  }
  function queue(){if(!scheduled&&!document.hidden)scheduled=requestAnimationFrame(draw);}
  function draw(){
   scheduled=0;
   const vh=innerHeight;
   if(!nearby)return;
   const b=frame.getBoundingClientRect();
   const pose=featurePose(b.top,b.height,vh,narrow.matches);
   if(!reduced.matches){
    set('--film-top',pose.clipTop,'%');set('--film-side',pose.clipSide,'%');set('--film-y',pose.y,'px');set('--film-zoom',pose.zoom);set('--film-title',pose.label,'px');
   }
   const picture=reduced.matches ? .72 : Math.max(0,Math.min(1,(pose.camera-448)/318));
   if(renderer&&(lastPaint<0||Math.abs(lastPaint-picture)>.002)){
    renderer(picture);lastPaint=picture;
   }
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',()=>{lastPaint=-1;queue();},{passive:true});
  document.addEventListener('visibilitychange',queue);
  reduced.addEventListener('change',()=>{lastPaint=-1;queue();});
  if('IntersectionObserver' in window)new IntersectionObserver(items=>{nearby=items[0].isIntersecting;if(nearby){lastPaint=-1;queue();}},{rootMargin:'180px'}).observe(deck);
  queue();
 }
 return {featurePose,mount};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaEditorial;
else LamhaEditorial.mount();
