'use strict';
const q=(sel)=>document.querySelector(sel);
const hero=q('.hero'),brand=q('#brand'),logo=q('.brand-mark'),art=q('.brand-art');
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const pupils=LamhaGaze.eyes.map(eye=>({...eye,face:document.getElementById(eye.id.replace('pupil-','eye-face-')),tone:document.getElementById(eye.id.replace('pupil-','pupil-tone-')),px:-eye.baseX,py:-eye.baseY}));
const pupilCutout=q('#pupil-cutout-path');
let liquid=null,triedLiquid=false;
const logoIsInteractive=()=>!['sign','revealing'].includes(document.documentElement.dataset.boardState);
function enableLiquid(){
 if(triedLiquid)return;
 triedLiquid=true;
 try{liquid=LamhaLiquid.mount(q('#fluid-surface'),logo)}catch{ /* The vector mark remains fully visible. */ }
}
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
let touchTimer=0,touchId=null,eyeFrame=0,eyeAt=null,gazePointer=null,greetingAt=null;
function paintPupils(){
 const shape='M 48 350 H 485 V 585 H 48 Z '+pupils.map(eye=>{
  const x=(eye.x+eye.px-9.61).toFixed(3),y=(eye.y+eye.py).toFixed(3);
  return 'M '+x+' '+y+' a 9.610 9.610 0 1 0 19.220 0 a 9.610 9.610 0 1 0 -19.220 0 Z';
 }).join(' ');
 if(pupilCutout.getAttribute('d')!==shape)pupilCutout.setAttribute('d',shape);
 for(const eye of pupils){
  const x=(eye.x+eye.px).toFixed(3),y=(eye.y+eye.py).toFixed(3);
  if(eye.tone.getAttribute('cx')!==x)eye.tone.setAttribute('cx',x);
  if(eye.tone.getAttribute('cy')!==y)eye.tone.setAttribute('cy',y);
 }
}
function gazeFrame(t){
 eyeFrame=0;
 // Reproject while the 3D logo is settling, even if the pointer has stopped.
 let ctm=null;
 if(gazePointer)try{ctm=logo.getScreenCTM();}catch{}
 const point=gazePointer?toLogo(gazePointer.x,gazePointer.y,ctm):null;
 const wave=greetingAt===null?null:LamhaGaze.waveOffset(t-greetingAt);
 if(greetingAt!==null&&t-greetingAt>=2740)greetingAt=null;
 const targets=pupils.map(eye=>{
  if(wave!==null)return {x:wave,y:0};
  if(!point)return LamhaGaze.offset(eye,null);
  // Calibrate each neutral point against its actually rendered face. This
  // removes the residual CSS perspective offset near the eyes in Chrome/Safari.
  const r=eye.face.getBoundingClientRect(),at=r.width&&r.height?toLogo(r.x+r.width/2,r.y+r.height/2,ctm):null;
  return LamhaGaze.offset(eye,at?{x:eye.x+point.x-at.x,y:eye.y+point.y-at.y}:point);
 });
 const dt=eyeAt===null?16.7:clamp(t-eyeAt,0,50),gain=1-Math.exp(-dt/35);
 let moving=false;
 for(let i=0;i<pupils.length;i++){
  const eye=pupils[i],next=targets[i],dx=next.x-eye.px,dy=next.y-eye.py;
  if(Math.abs(dx)+Math.abs(dy)>.035){eye.px+=dx*gain;eye.py+=dy*gain;moving=true;}
  else{eye.px=next.x;eye.py=next.y;}
 }
 paintPupils();
 if(greetingAt!==null||moving||(gazePointer&&t-gazePointer.at<325)){eyeAt=t;eyeFrame=requestAnimationFrame(gazeFrame);}
 else eyeAt=null;
}
function gaze(point,immediate=false){
 gazePointer=point;
 if(immediate){
  if(eyeFrame)cancelAnimationFrame(eyeFrame);
  eyeFrame=0;eyeAt=null;
  for(const eye of pupils){
   eye.px=logoIsInteractive()?0:-eye.baseX;
   eye.py=logoIsInteractive()?0:-eye.baseY;
  }
  paintPupils();
 }else if(!eyeFrame)eyeFrame=requestAnimationFrame(gazeFrame);
}
function release(immediate=false){
 clearTimeout(touchTimer);touchId=null;
 for(const p of ['--tilt-x','--tilt-y','--shift-x','--shift-y'])art.style.removeProperty(p);
 gaze(null,immediate);liquid?.release();
}
function toLogo(x,y,matrix){
 // Gaze and liquid share the rendered face; tilt uses the stable wrapper.
 // Some browsers do not expose an invertible 3D SVG transform; map to the visible face as a fallback.
 try{
  const ctm=matrix===undefined?logo.getScreenCTM():matrix;
  if(ctm){
   const pt=LamhaLiquid.unproject(ctm,x,y);
   if(pt&&Number.isFinite(pt.x)&&Number.isFinite(pt.y))return pt;
  }
 }catch{}
 const rect=art.getBoundingClientRect(),box=logo.viewBox.baseVal;
 if(!rect.width||!rect.height)return null;
 return {x:box.x+(x-rect.left)*box.width/rect.width,y:box.y+(y-rect.top)*box.height/rect.height};
}
function look(ev,force){
 if(greetingAt!==null||quiet.matches||!logoIsInteractive())return;
 enableLiquid();
 // Use the un-tilted frame for both axes so movement does not feed back into tracking.
 const bounds=brand.getBoundingClientRect();
 if(!bounds.width||!bounds.height)return;
 const x=ev.clientX,y=ev.clientY;
 const nx=clamp(2*(x-bounds.left)/bounds.width-1,-1,1);
 const ny=clamp(2*(y-bounds.top)/bounds.height-1,-1,1);
 art.style.setProperty('--tilt-y',(nx*3.8).toFixed(2)+'deg');
 art.style.setProperty('--tilt-x',(-ny*2.8).toFixed(2)+'deg');
 art.style.setProperty('--shift-x',(nx*3.8).toFixed(2)+'px');
 art.style.setProperty('--shift-y',(ny*2.9).toFixed(2)+'px');
 gaze({x,y,at:performance.now()});
 if(liquid){
  const pt=toLogo(x,y);
  if(pt)liquid.input(pt.x,pt.y,force,{x,y,project:toLogo});
 }
}
hero.addEventListener('pointermove',ev=>{
 if(!logoIsInteractive())return;
 if(!ev.pointerType||ev.pointerType==='mouse')look(ev,false);
 else if(ev.pointerId===touchId){
  clearTimeout(touchTimer);look(ev,false);touchTimer=setTimeout(release,1100);
 }
},{capture:true,passive:true});
hero.addEventListener('pointerdown',ev=>{
 if(!logoIsInteractive())return;
 if(ev.pointerType&&ev.pointerType!=='mouse'){
  release();touchId=ev.pointerId;look(ev,true);touchTimer=setTimeout(release,1100);
 }
},{capture:true,passive:true});
hero.addEventListener('pointerup',ev=>{
 if(ev.pointerId===touchId){touchId=null;liquid?.release();}
},{passive:true});
hero.addEventListener('pointerleave',ev=>{if(logoIsInteractive()&&(!ev.pointerType||ev.pointerType==='mouse'))release();});
hero.addEventListener('pointercancel',ev=>{if(ev.pointerId===touchId)release();});
window.addEventListener('lamha-greeting-start',()=>{
 if(quiet.matches)return;
 release();greetingAt=performance.now();
});
quiet.addEventListener('change',()=>{greetingAt=null;release(true);liquid?.clear();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){greetingAt=null;release(true);liquid?.clear();}});

/* Keep the page readable without scripts, and stop animation for reduced motion. */
if(typeof IntersectionObserver==='function'){
 const reveal=new IntersectionObserver(list=>{
  for(const entry of list)if(entry.isIntersecting){
   entry.target.classList.add('in-view');reveal.unobserve(entry.target);
  }
 },{threshold:.12});
 for(const node of document.querySelectorAll('[data-reveal]'))reveal.observe(node);
 document.documentElement.classList.add('has-motion');
}
for(const art of document.querySelectorAll('.visual')){
 art.addEventListener('pointermove',ev=>{
  if(quiet.matches||ev.pointerType!=='mouse')return;
  const b=art.getBoundingClientRect();
  art.style.setProperty('--shine-x',((ev.clientX-b.left)/b.width*100)+'%');
  art.style.setProperty('--shine-y',((ev.clientY-b.top)/b.height*100)+'%');
 });
}
