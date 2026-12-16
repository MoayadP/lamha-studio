'use strict';

{
 const video=document.querySelector('.feature-movie video');
 if(video){
  const card=video.closest('.feature-movie');
  let nearby=false,override=null,entered=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function sync(){
   if(nearby&&!document.hidden&&(override??!reduced.matches)){
    video.play().catch(()=>{});
   }else{
    video.pause();
   }
   label();
  }
  function label(){video.setAttribute('aria-label',LamhaLocale.tr(video.paused?'تشغيل فيديو لمحة':'إيقاف فيديو لمحة مؤقتًا'));}
  window.addEventListener('lamha-language',label);
  label();
  function toggle(){override=video.paused;sync();}
  video.addEventListener('click',toggle);
  video.addEventListener('keydown',e=>{
   if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle();}
  });
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{override=null;sync();});
  if('IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{
    nearby=entry.isIntersecting;
    if(nearby&&!entered){
     entered=true;
     if(!reduced.matches)card.classList.add('is-entering');
    }
    sync();
   },{threshold:.18}).observe(card);
  }else{
   nearby=true;sync();
  }
 }
}
