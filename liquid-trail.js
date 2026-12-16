'use strict';
(() => {
 const enabled=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
 if(!enabled.matches||typeof LamhaLiquid==='undefined')return;
 const hero=document.querySelector('.billboard-runway .hero');
 const root=document.documentElement;
 const overlay=document.createElement('canvas');
 overlay.className='lamha-liquid-trail';
 overlay.setAttribute('aria-hidden','true');
 const ctx=overlay.getContext('2d',{alpha:true});
 if(!ctx)return;
 const ink=LamhaLiquid.makeInk(Math.random,8);
 const pigment=[LamhaLiquid.brush(1,'231,107,101'),LamhaLiquid.brush(.62,'249,158,147'),LamhaLiquid.brush(1,'242,124,114')];
 document.body.prepend(overlay);
 let frame=0,point=null,lastDrop=-Infinity,lastAngle=null,w=0,h=0,visible=false;
 const size=1.48;
 function paintDrop(x,y,r,alpha,tint,stretch=1,angle=0){
  if(alpha<.012)return;
  ctx.globalAlpha=Math.min(1,alpha);
  if(stretch===1)ctx.drawImage(pigment[tint],x-r,y-r,2*r,2*r);
  else{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);
   ctx.drawImage(pigment[tint],-r,-r*stretch,2*r,2*r*stretch);
   ctx.restore();
  }
 }
 function paint(t){
  frame=0;
  ctx.clearRect(0,0,w,h);
  if(document.hidden||!visible){clear();return;}
  const count=ink.visit(t,(x,y,r,a,tint,stretch,angle)=>paintDrop(x*size,y*size,r*size,a*.67,tint,stretch,angle));
  const age=point?Math.max(0,t-point.t):Infinity;
  if(age<265){
   const fade=Math.max(0,1-age/265);
   const r=(17+7*(1-fade))*size;
   paintDrop(point.x,point.y,r,.52*fade,2,1.52,point.angle-Math.PI/2);
   paintDrop(point.x,point.y,r*.65,.24*fade,1,1.75,point.angle-Math.PI/2);
  }
  ctx.globalAlpha=1;
  if(count||age<265)frame=requestAnimationFrame(paint);
 }
 function clear(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;point=null;lastDrop=-Infinity;lastAngle=null;ink.clear();ctx.clearRect(0,0,w,h);
 }
 function checkPage(){
  const allowed=enabled.matches&&!root.hasAttribute('data-site-boot')&&(!hero||(root.dataset.boardState==='open'&&hero.getBoundingClientRect().bottom<=1));
  if(!allowed&&visible)clear();
  visible=allowed;
  overlay.hidden=!visible;
 }
 function resize(){
  clear();
  const scale=Math.min(1.5,devicePixelRatio||1);w=innerWidth;h=innerHeight;
  overlay.width=Math.max(1,Math.round(w*scale));overlay.height=Math.max(1,Math.round(h*scale));
  ctx.setTransform(scale,0,0,scale,0,0);
  checkPage();
 }
 function move(e){
  if(e.pointerType!=='mouse'||!visible||document.hidden||document.pointerLockElement||root.hasAttribute('data-room-loading')||document.querySelector('.meeting-passage,.meeting-visual.is-screen-zoomed,.meeting-visual.is-paper-zoomed'))return;
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  const {clientX:x,clientY:y}=e,t=performance.now();
  const bearing=point&&t-point.t<145?LamhaLiquid.heading(x-point.x,y-point.y):null;
  if(bearing!==null){
   const dist=Math.hypot(x-point.x,y-point.y);
   const fork=lastAngle!==null&&Math.cos(bearing-lastAngle)<.48;
   if(dist>1.3&&(t-lastDrop>100||(fork&&t-lastDrop>56))){
    ink.drop(x/size,y/size,t,bearing,.80);
    lastDrop=t;lastAngle=bearing;
   }
  }
  point={x,y,t,angle:bearing??point?.angle??0};
  if(!frame)frame=requestAnimationFrame(paint);
 }
 resize();
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('scroll',checkPage,{passive:true});
 window.addEventListener('lamha-billboard-open',checkPage);
 window.addEventListener('resize',resize,{passive:true});
 window.addEventListener('blur',clear);
 enabled.addEventListener('change',checkPage);
 document.addEventListener('pointerlockchange',clear);
})();
