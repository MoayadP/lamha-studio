'use strict';
(() => {
 const form=document.querySelector('#brief-form');
 const stage=document.querySelector('.contact-billboard-stage');
 const shell=document.querySelector('.contact-preview-shell');
 if(!form||!stage||!shell)return;
 const title=stage.querySelector('.contact-screen-name'), logo=stage.querySelector('.contact-screen-content img');
 const format=stage.querySelector('.contact-screen-format'), face=stage.querySelector('.contact-board-face');
 const burst=stage.querySelector('.contact-power-burst'), dot=stage.querySelector('.contact-power-dot');
 const button=shell.querySelector('.contact-test-light'), feedback=shell.querySelector('#contact-light-result');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const modes=[['campaign','عرض على الموبايل'],['event','عرض بفعالية'],['game','لعبة للعلامة']];
 let effects=[], feedbackTimer=0;
 function render(){
  const name=form.elements.project.value.trim().replace(/\s+/g,' '), mode=modes[form.elements.format.selectedIndex];
  title.textContent=name; title.hidden=!name; logo.hidden=!!name;
  stage.dataset.view=mode?.[0]||'none';
  format.textContent=mode?LamhaLocale.tr(mode[1]):''; format.hidden=!mode;
 }
 function pulse(){
  for(const a of effects)a.cancel(); effects=[];
  if(reduced.matches||!face.animate)return;
  effects.push(burst.animate([
   {strokeDashoffset:1,opacity:.2},{strokeDashoffset:.55,opacity:1,offset:.46},{strokeDashoffset:0,opacity:.6,offset:.89},{strokeDashoffset:-.1,opacity:0}
  ],{duration:760,easing:'cubic-bezier(.36,.1,.24,1)'}));
  effects.push(face.animate([
   {filter:'brightness(.94)'},{filter:'brightness(1.47)',offset:.42},{filter:'brightness(1)'}
  ],{duration:790,delay:260,easing:'ease-out'}));
  effects.push(dot.animate([
   {transform:'scale(1)',opacity:.75},{transform:'scale(2.4)',opacity:1,offset:.36},{transform:'scale(1)',opacity:1}
  ],{duration:530,delay:510,easing:'ease-out'}));
 }
 form.elements.project.addEventListener('input',render);
 form.elements.format.addEventListener('change',()=>{render();pulse();});
 window.addEventListener('lamha-language',()=>{
  render();
  if(!feedback.hidden)feedback.textContent=LamhaLocale.tr('ضوّت اللوحة.');
 });
 button.addEventListener('click',()=>{
  pulse();
  clearTimeout(feedbackTimer);
  feedback.textContent=LamhaLocale.tr('ضوّت اللوحة.');
  feedback.hidden=false;
  feedbackTimer=setTimeout(()=>{feedback.hidden=true;},1650);
 });
 // main.js first restores the optional plan from the URL.
 render();
})();
