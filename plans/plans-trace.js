'use strict';
(() => {
 const useTrail=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
 if(!useTrail.matches)return;
 const trail=document.createElement('canvas');
 trail.className='plans-pointer-trace';
 trail.setAttribute('aria-hidden','true');
 const ctx=trail.getContext('2d');
 const glow=document.createElement('canvas');
 glow.width=glow.height=96;
 const brush=glow.getContext('2d');
 if(!ctx||!brush)return;
 const tint=brush.createRadialGradient(48,48,0,48,48,48);
 tint.addColorStop(0,'rgba(242,64,69,.31)');
 tint.addColorStop(.24,'rgba(235,62,64,.18)');
 tint.addColorStop(.53,'rgba(213,32,55,.07)');
 tint.addColorStop(.83,'rgba(178,21,48,.009)');
 tint.addColorStop(1,'rgba(178,21,48,0)');
 brush.fillStyle=tint;
 brush.fillRect(0,0,96,96);
 document.body.prepend(trail);
 let frame=0,stamps=[],w=0,h=0,target=null,head=null,last=0,remainder=0;
 const lifetime=670,spacing=5;
 function resize(){
  const scale=Math.min(2,window.devicePixelRatio||1);w=innerWidth;h=innerHeight;
  trail.width=Math.max(1,Math.round(w*scale));trail.height=Math.max(1,Math.round(h*scale));
  ctx.setTransform(scale,0,0,scale,0,0);
 }
 function clear(){
  target=head=null;stamps=[];last=0;remainder=0;
  ctx.clearRect(0,0,w,h);
  if(frame)cancelAnimationFrame(frame);
  frame=0;
 }
 function spread(ax,ay,bx,by,t){
  const length=Math.hypot(bx-ax,by-ay);
  if(!length)return;
  for(let d=spacing-remainder;d<=length;d+=spacing){
   const f=d/length;
   stamps.push({x:ax+(bx-ax)*f,y:ay+(by-ay)*f,t});
  }
  remainder=(remainder+length)%spacing;
  if(stamps.length>180)stamps.splice(0,stamps.length-180);
 }
 function draw(t){
  const dt=last?Math.max(1,Math.min(34,t-last)):16;
  last=t;frame=0;
  let moving=false;
  if(target&&head){
   const dx=target.x-head.x,dy=target.y-head.y;
   moving=Math.hypot(dx,dy)>.8;
   if(moving){
    const ease=1-Math.exp(-dt/31);
    const x=head.x+dx*ease,y=head.y+dy*ease;
    spread(head.x,head.y,x,y,t);
    head={x,y};
   }
  }
  ctx.clearRect(0,0,w,h);
  stamps=stamps.filter(p=>t-p.t<lifetime);
  for(const p of stamps){
   const age=Math.max(0,Math.min(1,(t-p.t)/lifetime));
   const radius=24+age*9;
   ctx.globalAlpha=.38*(1-age)**2;
   ctx.drawImage(glow,p.x-radius,p.y-radius,radius*2,radius*2);
  }
  ctx.globalAlpha=1;
  if(moving||stamps.length)frame=requestAnimationFrame(draw);
  else last=0;
 }
 function move(e){
  if(e.pointerType!=='mouse'||!useTrail.matches||document.hidden)return;
  const x=e.clientX,y=e.clientY;
  if(!head||Math.hypot(x-head.x,y-head.y)>560){head={x,y};remainder=0;}
  target={x,y};
  if(!frame)frame=requestAnimationFrame(draw);
 }
 resize();
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('pointerout',e=>{if(!e.relatedTarget){target=head=null;remainder=0;}},{passive:true});
 window.addEventListener('resize',()=>{clear();resize();},{passive:true});
 window.addEventListener('blur',clear);
 useTrail.addEventListener('change',clear);
})();
