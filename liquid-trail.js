'use strict';
(() => {
 const enabled=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
 if(!enabled.matches||!document.body.classList.contains('plans-page'))return;
 const trail=document.createElement('canvas'),brush=document.createElement('canvas');
 trail.className='lamha-liquid-trail';
 trail.setAttribute('aria-hidden','true');
 brush.width=brush.height=128;
 const ctx=trail.getContext('2d',{alpha:true}),stamp=brush.getContext('2d');
 if(!ctx||!stamp)return;
 const feather=stamp.createRadialGradient(64,64,0,64,64,64);
 for(const [offset,alpha] of [[0,.23],[.22,.19],[.48,.10],[.72,.035],[.90,.006],[1,0]])
  feather.addColorStop(offset,'rgba(235,62,64,'+alpha+')');
 stamp.fillStyle=feather;
 stamp.fillRect(0,0,128,128);
 document.body.prepend(trail);
 let frame=0,marks=[],last=null,remaining=0,w=0,h=0;
 const lifetime=880,radius=46,spacing=10;
 function clear(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;marks=[];last=null;remaining=0;
  ctx.clearRect(0,0,w,h);
 }
 function resize(){
  clear();
  const scale=Math.min(1.5,devicePixelRatio||1);w=innerWidth;h=innerHeight;
  trail.width=Math.max(1,Math.round(w*scale));trail.height=Math.max(1,Math.round(h*scale));
  ctx.setTransform(scale,0,0,scale,0,0);
 }
 function draw(t){
  frame=0;
  ctx.clearRect(0,0,w,h);
  marks=marks.filter(mark=>t-mark.t<lifetime);
  for(const mark of marks){
   const fade=1-Math.max(0,t-mark.t)/lifetime;
   ctx.globalAlpha=.46*fade**1.6;
   // Deposited coordinates and width never change after the pointer has passed.
   ctx.drawImage(brush,mark.x-radius,mark.y-radius,2*radius,2*radius);
  }
  ctx.globalAlpha=1;
  if(marks.length)frame=requestAnimationFrame(draw);
 }
 function move(e){
  if(e.pointerType!=='mouse'||!enabled.matches||document.hidden)return;
  const x=e.clientX,y=e.clientY,t=performance.now();
  const distance=last?Math.hypot(x-last.x,y-last.y):0;
  if(!last||t-last.t>140||distance>400){
   marks.push({x,y,t});
   remaining=0;
  }else if(distance>0){
   for(let d=spacing-remaining;d<=distance;d+=spacing){
    const p=d/distance;
    marks.push({x:last.x+(x-last.x)*p,y:last.y+(y-last.y)*p,t:last.t+(t-last.t)*p});
   }
   remaining=(remaining+distance)%spacing;
  }
  last={x,y,t};
  if(marks.length>200)marks.splice(0,marks.length-200);
  if(!frame&&marks.length)frame=requestAnimationFrame(draw);
 }
 resize();
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('pointerout',e=>{if(!e.relatedTarget){last=null;remaining=0;}},{passive:true});
 window.addEventListener('resize',resize,{passive:true});
 window.addEventListener('blur',clear);
 enabled.addEventListener('change',clear);
})();
