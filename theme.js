'use strict';
(() => {
 const key='lamha.theme.v2', root=document.documentElement;
 const render=dark=>{
  root.dataset.theme=dark?'dark':'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#161413':'#f2ebe3');
 };
 let dark=true;
 try{dark=localStorage.getItem(key)!=='light';}catch{ /* The toggle still works without storage. */ }
 render(dark);
 document.addEventListener('DOMContentLoaded',()=>{
  const button=document.getElementById('theme-toggle');
  if(!button)return;
  const sync=()=>{
   button.setAttribute('aria-pressed',String(dark));
   button.title=LamhaLocale.tr(dark?'تفعيل الوضع الفاتح':'تفعيل الوضع الداكن');
  };
  sync();button.hidden=false;
  window.addEventListener('lamha-language',sync);
  button.addEventListener('click',()=>{
   dark=!dark;render(dark);sync();
   try{localStorage.setItem(key,dark?'dark':'light');}catch{}
  });
 },{once:true});
})();
