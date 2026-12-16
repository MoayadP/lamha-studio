'use strict';

const LamhaRoom = (() => {
 const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
 function pose(x, y, width, height) {
  const horizontal = clamp(x / Math.max(width, 1) - .5, -.5, .5);
  const vertical = clamp(y / Math.max(height, 1) - .5, -.5, .5);
  return [horizontal * 18, vertical * 12, vertical * -9, horizontal * 12];
 }
 function brief({project, format, goal, email, name=''}, labels) {
  return [labels.title, '', ...(name.trim()?[(labels.name||'Name') + ': ' + name.trim()]:[]), labels.project + ': ' + project.trim(), labels.format + ': ' + format,
   '', labels.goal + ':', goal.trim(), ...(email.trim() ? ['', labels.email + ': ' + email.trim()] : [])].join('\n');
 }
 // The same four projected edges position the real inputs on the 3D sheet.
 function paperMatrix([[x0,y0],[x1,y1],[x2,y2],[x3,y3]], w=440, h=592) {
  const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
  const det=dx1*dy2-dx2*dy1;
  if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
  const g=(dx3*dy2-dx2*dy3)/det,j=(dx1*dy3-dx3*dy1)/det;
  return [(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+j*x3)/h,(y3-y0+j*y3)/h,0,j/h,0,0,1,0,x0,y0,0,1];
 }
 function setup() {
  const footer=document.querySelector('.room-footer');
  const reserveFooter=()=>{
   if(footer)document.body.style.setProperty('--room-footer-height',Math.ceil(footer.getBoundingClientRect().height)+'px');
  };
  if(footer){
   reserveFooter();
   if('ResizeObserver' in window)new ResizeObserver(reserveFooter).observe(footer);
   else window.addEventListener('resize',reserveFooter,{passive:true});
  }

  const form=document.querySelector('#room-form'), art=document.querySelector('#meeting-art'), visual=document.querySelector('.meeting-visual');
  const placard=document.querySelector('.meeting-placard');
  const project=form.elements.project, status=form.querySelector('.room-status');
  const editor=document.querySelector('#meeting-brief');
  const opener=document.querySelector('.scene-brief-button');
  const closer=document.querySelector('.room-close'), paperOpen=document.querySelector('#paper-open');
  const heading=document.querySelector('#contact-heading');
  const tr=(ar,en)=>LamhaLocale.tr(ar,en);
  let paperActive=false, paperOpener=opener;
  function showPaper(e){
   if(paperActive||visual.classList.contains('is-paper-zoomed')||visual.classList.contains('is-screen-zoomed'))return;
   paperActive=true;paperOpener=e.currentTarget;
   for(const control of [opener,paperOpen])control.setAttribute('aria-expanded','true');
   visual.classList.add('is-paper-zoomed');
   if(art.classList.contains('has-3d'))art.dispatchEvent(new CustomEvent('lamha-paper',{detail:true}));
   else revealPaper();
  }
  function revealPaper(){
   if(!paperActive||!editor.hidden)return;
   editor.hidden=false;
   heading.focus({preventScroll:true});
  }
  function paperReturned(){
   visual.classList.remove('is-paper-zoomed');
   (paperOpener===paperOpen&&(!art.classList.contains('has-3d')||paperOpen.classList.contains('is-offscreen'))?opener:paperOpener).focus({preventScroll:true});
  }
  opener.addEventListener('click',showPaper);
  paperOpen.addEventListener('click',showPaper);
  const fromPlan=new URLSearchParams(location.search).get('plan');
  const planFormat={campaign:'mobile',event:'event',game:'game'};
  if(Object.hasOwn(planFormat,fromPlan)){
   form.elements.format.value=planFormat[fromPlan];
   const openPlanBrief=()=>{if(!paperActive)opener.click()};
   if(document.readyState==='complete')openPlanBrief();
   else window.addEventListener('load',openPlanBrief,{once:true});
  }
  art.addEventListener('lamha-paper-ready',revealPaper);
  art.addEventListener('lamha-paper-returned',paperReturned);
  art.addEventListener('webglcontextlost',()=>{if(paperActive)revealPaper();else if(visual.classList.contains('is-paper-zoomed'))paperReturned()},true);
  function hidePaper(){
   if(!paperActive)return;
   paperActive=false;editor.hidden=true;
   for(const control of [opener,paperOpen])control.setAttribute('aria-expanded','false');
   if(art.classList.contains('has-3d'))art.dispatchEvent(new CustomEvent('lamha-paper',{detail:false}));
   else paperReturned();
  }
  closer.addEventListener('click',hidePaper);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&paperActive){e.preventDefault();hidePaper()}});
  const paperLabels={
   name:['اسمك','Your name'],project:['المنتج أو العلامة التجارية','Product or brand'],
   format:['أين ستُعرض التجربة؟','Where will the experience run?'],
   email:['البريد الإلكتروني','Email address'],goal:['شو فكرة الإعلان وشو الهدف منه؟','What’s the ad idea and what should it achieve?']
  };
  function labelPaper(){
   const label=tr('ورقة المشروع','Project brief');
   paperOpen.setAttribute('aria-label',tr('افتح ورقة المشروع','Open the project brief'));
   paperOpen.firstElementChild.textContent=label;
   document.querySelector('#paper-kicker').textContent=label;
   heading.textContent=tr('خبرنا عن مشروعك','Tell us about your project');
   closer.setAttribute('aria-label',tr('الرجوع للغرفة','Back to the room'));
   form.querySelectorAll('[data-paper-label]').forEach(el=>{el.textContent=tr(...paperLabels[el.dataset.paperLabel])});
   form.querySelector('.room-submit').textContent=tr('إرسال الطلب','Send request');
   document.querySelector('#paper-delivery-note').textContent=tr('نسخة تجريبية. ما رح تنرسل أي بيانات.','Preview only. No data will be sent.');
  }
  labelPaper();
  window.addEventListener('lamha-language',labelPaper);
  const screenOpen=document.querySelector('#screen-open'), screenDetails=document.querySelector('#screen-contact');
  const screenBack=screenDetails.querySelector('.screen-return');
  function labelScreen(){
   screenOpen.setAttribute('aria-label',tr('قرّب على شاشة التواصل','Zoom in on the contact screen'));
   screenOpen.querySelector('span').textContent=tr('قرّب على الشاشة','Zoom in');
   screenDetails.setAttribute('aria-label',tr('وسائل التواصل','Contact details'));
   screenBack.querySelector('.screen-return-label').textContent=tr('الرجوع للغرفة','Back to the room');
   screenDetails.querySelectorAll('.screen-label').forEach((el,i)=>{el.textContent=[tr('إنستغرام','Instagram'),tr('الموقع','Location'),tr('الموبايل (تجريبي)','Mobile (example)')][i]});
   screenDetails.querySelector('.screen-location').textContent=tr('دمشق، سوريا','Damascus, Syria');
   const [instagram,map]=screenDetails.querySelectorAll('.screen-row a');
   instagram.setAttribute('aria-label',tr('إنستغرام: @lamha_ads','Instagram: @lamha_ads'));
   map.setAttribute('aria-label',tr('الموقع: دمشق، سوريا','Location: Damascus, Syria'));
   screenDetails.querySelector('.screen-contact-title').textContent=tr('وسائل التواصل','Contact details');
  }
  labelScreen();
  window.addEventListener('lamha-language',labelScreen);
  let screenActive=false;
  function showScreen(){
   if(screenActive||visual.classList.contains('is-walking')||visual.classList.contains('is-paper-zoomed')||visual.classList.contains('is-screen-zoomed'))return;
   screenActive=true;
   visual.classList.add('is-screen-zoomed');
   screenOpen.setAttribute('aria-expanded','true');
   if(art.classList.contains('has-3d')){
    art.dispatchEvent(new CustomEvent('lamha-screen',{detail:true}));
   }else{
    revealScreen();
   }
  }
  function revealScreen(){
   if(!screenActive||!screenDetails.hidden)return;
   screenDetails.hidden=false;
   screenBack.focus({preventScroll:true});
  }
  function hideScreen(){
   if(!screenActive)return;
   screenActive=false;
   screenDetails.hidden=true;
   screenOpen.setAttribute('aria-expanded','false');
   if(art.classList.contains('has-3d'))art.dispatchEvent(new CustomEvent('lamha-screen',{detail:false}));
   else screenReturned();
  }
  function screenReturned(){
   visual.classList.remove('is-screen-zoomed');
   screenOpen.focus({preventScroll:true});
  }
  art.addEventListener('lamha-screen-ready',revealScreen);
  art.addEventListener('lamha-screen-returned',screenReturned);
  art.addEventListener('webglcontextlost',()=>{if(screenActive)revealScreen();else if(visual.classList.contains('is-screen-zoomed'))screenReturned()},true);
  screenOpen.addEventListener('click',showScreen);
  screenBack.addEventListener('click',hideScreen);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&screenActive&&!paperActive){e.preventDefault();hideScreen()}});

  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const setPose=values=>['--mx','--my','--rx','--ry'].forEach((key,i)=>art.style.setProperty(key,values[i]+(i<2?'px':'deg')));
  const reset=()=>setPose([0,0,0,0]);
  function move(e) {
   if(motion.matches || e.pointerType==='touch')return;
   const box=art.getBoundingClientRect();
   setPose(pose(e.clientX-box.left,e.clientY-box.top,box.width,box.height));
  }
  art.addEventListener('pointermove',move,{passive:true});
  art.addEventListener('pointerleave',reset);
  art.addEventListener('pointercancel',reset);
  motion.addEventListener('change',reset);
  project.addEventListener('input',()=>{
   const name=project.value.trim();
   placard.querySelector('strong').textContent=name;
   placard.hidden=!name;
  });
  form.addEventListener('submit',e=>{
   e.preventDefault();
   const goal=form.elements.goal.value;
   if(!project.value.trim()||!goal.trim()){
    status.textContent=tr('أضف اسم العلامة وفكرة المشروع.', 'Add your brand name and project idea.');
    return;
   }
   status.textContent=tr('تمت تجربة الإرسال. ما انبعت أي طلب.','Submission preview complete. No request was sent.');
  });
  form.addEventListener('input',()=>{status.textContent=''});
  window.addEventListener('lamha-language',()=>{status.textContent='';});
 }
 return {pose,brief,paperMatrix,setup};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaRoom;
else document.addEventListener('DOMContentLoaded',LamhaRoom.setup,{once:true});
