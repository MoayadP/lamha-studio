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
