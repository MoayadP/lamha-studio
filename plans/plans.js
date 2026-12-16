'use strict';
(() => {
 const buttons=[...document.querySelectorAll('[data-plan]')];
 const examples=[...document.querySelectorAll('[data-example]')];
 const proceed=document.querySelector('.plan-proceed');
 const detail=document.querySelector('#plan-example');
 for(const button of buttons)button.addEventListener('click',()=>{
  const plan=button.dataset.plan;
  for(const other of buttons){
   const active=other===button;
   other.setAttribute('aria-pressed',String(active));
   other.closest('[data-plan-card]').toggleAttribute('data-active',active);
  }
  for(const example of examples)example.hidden=example.dataset.example!==plan;
  proceed.href='../contact/?plan='+encodeURIComponent(plan);
  LamhaLocale.langLinks();
  const r=detail.getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight){
   detail.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
 });
})();

;(() => {
 const rail=document.querySelector('#plans-rail');
 const controls=document.querySelector('.plans-controls');
 if(!rail||!controls)return;
 const prev=controls.querySelector('[data-plans-step="-1"]');
 const next=controls.querySelector('[data-plans-step="1"]');
 const rtl=()=>document.documentElement.dir==='rtl'?-1:1;
 const extent=()=>Math.max(0,rail.scrollWidth-rail.clientWidth);
 const position=()=>Math.max(0,Math.min(extent(),rtl()*rail.scrollLeft));
 const bound=(x,max)=>Math.max(0,Math.min(max,x));
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const viewport=(logical,behavior)=>rail.scrollTo({left:rtl()*bound(logical,extent()),behavior});
 const refresh=()=>{
  const length=extent(),p=position();
  controls.hidden=length<3;
  prev.disabled=p<2;
  next.disabled=length-p<2;
  controls.style.setProperty('--plans-progress',String(.14+.86*(length?p/length:1)));
 };
 function go(step){
  const card=rail.querySelector('.plan-card');
  const advance=card?card.getBoundingClientRect().width+parseFloat(getComputedStyle(rail).columnGap):rail.clientWidth*.8;
  viewport(position()+step*advance,calm.matches?'instant':'smooth');
 }
 prev.addEventListener('click',()=>go(-1));
 next.addEventListener('click',()=>go(1));
 rail.addEventListener('wheel',event=>{
  if(event.defaultPrevented||!event.cancelable||event.ctrlKey||event.metaKey||event.shiftKey||!event.deltaY||Math.abs(event.deltaX)>=Math.abs(event.deltaY))return;
  const before=position(),unit=event.deltaMode===1?18:event.deltaMode===2?rail.clientWidth:1;
  const step=Math.sign(event.deltaY)*Math.min(154,Math.abs(event.deltaY)*unit);
  const after=bound(before+step,extent());
  // Release the normal page scroll at either end, including reverse travel.
  if(Math.abs(after-before)<1)return;
  event.preventDefault();
  viewport(after,'instant');
 },{passive:false});
 rail.addEventListener('scroll',refresh,{passive:true});
 window.addEventListener('resize',refresh,{passive:true});
 window.addEventListener('lamha-language',()=>{viewport(0,'instant');refresh();});
 if('ResizeObserver' in window)new ResizeObserver(refresh).observe(rail);
 refresh();
})();
