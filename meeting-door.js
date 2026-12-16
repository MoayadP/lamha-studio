'use strict';
(() => {
 const door=document.querySelector('.meeting-door'),lamp=document.querySelector('.meeting-lamp');
 const entry=door?.closest('.meeting-entry'),aperture=door?.querySelector('.meeting-door-view');
 if(!door||!entry||!aperture)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const links=[door,lamp].filter(Boolean);
 const plan=new URLSearchParams(location.search).get('plan');
 function preservePlan(){
  if(!['campaign','event','game'].includes(plan))return;
  for(const link of links){
   const url=new URL(link.href);
   if(url.searchParams.get('plan')===plan)continue;
   url.searchParams.set('plan',plan);
   link.href=url.pathname+url.search;
  }
 }
 preservePlan();
 window.addEventListener('lamha-language',preservePlan);

 const svg=document.querySelector('.meeting-feed'),route=svg?.closest('.feature-route');
 const cable=svg?.querySelector('path'),panel=document.querySelector('#service-panel');
 const question=document.querySelector('#meeting-neon-mark');
 let update=0,startedAt=null;
 function drawCable(now){
  update=0;
  if(!route||!cable||!panel||!question)return;
  const r=route.getBoundingClientRect(),p=panel.getBoundingClientRect(),e=entry.getBoundingClientRect();
  const mark=question.getBoundingClientRect();
  const rtl=document.documentElement.dir==='rtl',dir=rtl?-1:1;
  const x=p.left+p.width/2-r.left,y=p.bottom-r.top+1;
  // Meet the punctuation at the dot. Keep the final approach on its outer
  // side so the cable never cuts across the adjoining word in either language.
  const end=mark.left+mark.width*(rtl?.48:.50)-r.left;
  const tip=mark.top+mark.height*.79-r.top;
  const outer=Math.max(9,Math.min(r.width-9,end+dir*Math.min(60,mark.width*1.35)));
  const mid=y+(tip-y)*.50,turn=tip-Math.min(32,(tip-y)*.18);
  svg.setAttribute('viewBox',`0 0 ${r.width} ${r.height}`);
  const stroke=parseFloat(route.querySelector('.feature-thread')?.style.getPropertyValue('--feature-frame-width'))||3;
  svg.style.setProperty('--feature-frame-width',stroke+'px');
  cable.setAttribute('d',`M ${x} ${y} C ${x} ${mid}, ${outer} ${mid}, ${outer} ${turn} Q ${outer} ${tip}, ${end} ${tip}`);
  // The visitor has to enter this section before it comes to life. Once
  // started, the cable travels at its own pace even if scrolling stops.
  if(e.top>=innerHeight){
   startedAt=null;
   entry.removeAttribute('data-powered');
  }
  if(startedAt===null&&e.top<=innerHeight*.62&&e.bottom>0)startedAt=now+95;
  const time=startedAt===null?0:Math.max(0,Math.min(1,(now-startedAt)/760));
  const progress=reduce.matches&&startedAt!==null?1:time*time*(3-2*time);
  svg.style.setProperty('--meeting-feed-offset',String((1-progress)*1.003));
  if(progress>=1)entry.setAttribute('data-powered','');
  else if(startedAt!==null)redraw();
 }
 const redraw=()=>{if(!update)update=requestAnimationFrame(drawCable)};
 window.addEventListener('scroll',redraw,{passive:true});
 window.addEventListener('resize',redraw,{passive:true});
 window.addEventListener('lamha-language',redraw);
 reduce.addEventListener('change',redraw);
 if(route&&panel&&'ResizeObserver' in window){
  const observer=new ResizeObserver(redraw);
  for(const node of [route,panel,entry])observer.observe(node);
 }
 const matrix=panel?.closest('.service-matrix');
 matrix?.addEventListener('transitionend',redraw);
 document.fonts?.ready.then(redraw);
 redraw();

 const still=new Image();
 const capture='./contact/media/meeting-room-still.webp?v=dense-mesh';
 let openTimer=0,travelTimer=0,passage=null,opening=false;
 function reset(){
  clearTimeout(openTimer);clearTimeout(travelTimer);
  opening=false;
  passage?.remove();passage=null;
  door.removeAttribute('data-opening');
  aperture.style.removeProperty('--aperture-size');
  aperture.style.removeProperty('--aperture-position');
 }
 function placeImage({left,top}){
  // Match the exact starting crop of the viewport-sized push-in layer.
  const w=innerWidth,h=innerHeight;
  const cover=Math.max(w/still.naturalWidth,h/still.naturalHeight);
  const sx=still.naturalWidth*cover*.94,sy=still.naturalHeight*cover*.94;
  aperture.style.setProperty('--aperture-size',`${sx}px ${sy}px`);
  aperture.style.setProperty('--aperture-position',`${(w-sx)/2-left}px ${(h-sy)/2-top}px`);
 }
 still.src=capture;
 function enter(event){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||reduce.matches)return;
  event.preventDefault();
  if(opening)return;
  opening=true;
  const destination=event.currentTarget.href;
  const box=aperture.getBoundingClientRect();
  if(still.naturalWidth)placeImage(box);
  door.setAttribute('data-opening','');
  openTimer=setTimeout(()=>{
   const {top,right,bottom,left}=aperture.getBoundingClientRect();
   if(bottom<=0||right<=0||top>=innerHeight||left>=innerWidth||!still.naturalWidth){
    location.assign(destination);return;
   }
   passage=document.createElement('div');
   passage.setAttribute('aria-hidden','true');
   passage.className='meeting-passage';
   passage.style.setProperty('--pass-inset',`${Math.max(0,top)}px ${Math.max(0,innerWidth-right)}px ${Math.max(0,innerHeight-bottom)}px ${Math.max(0,left)}px`);
   document.body.append(passage);
   requestAnimationFrame(()=>requestAnimationFrame(()=>passage?.setAttribute('data-push','')));
   travelTimer=setTimeout(()=>{
    try{sessionStorage.setItem('lamha-room-passage',String(Date.now()))}catch{}
    location.assign(destination);
   },750);
  },470);
 }
 for(const link of links)link.addEventListener('click',enter);
 window.addEventListener('pageshow',reset);
})();
