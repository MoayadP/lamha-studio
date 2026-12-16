'use strict';
(() => {
 const useTrail=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
 if(!useTrail.matches)return;
 const trail=document.createElement('canvas');
 trail.className='plans-pointer-trace';
 trail.setAttribute('aria-hidden','true');
 const ctx=trail.getContext('2d');
 if(!ctx)return;
 document.body.prepend(trail);
 let frame=0,stroke=[],scale=1,w=0,h=0;
 const lifetime=255;
 function resize(){
  scale=Math.min(2,window.devicePixelRatio||1);w=innerWidth;h=innerHeight;
  trail.width=Math.max(1,Math.round(w*scale));trail.height=Math.max(1,Math.round(h*scale));
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.lineCap=ctx.lineJoin='round';
 }
 function clear(){stroke=[];ctx.clearRect(0,0,w,h);if(frame)cancelAnimationFrame(frame);frame=0;}
 function draw(t){
  frame=0;ctx.clearRect(0,0,w,h);
  stroke=stroke.filter(p=>t-p.t<lifetime);
  for(let i=1;i<stroke.length;i++){
   const a=stroke[i-1],b=stroke[i];if(b.break)continue;
   const f=Math.max(0,1-(t-b.t)/lifetime);
   const path=()=>{
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
   };
   ctx.lineWidth=7*f+2;ctx.strokeStyle='rgba(235,62,64,'+(f*f*.07)+')';path();
   ctx.lineWidth=1.6*f+.35;ctx.strokeStyle='rgba(235,62,64,'+(f*f*.29)+')';path();
  }
  if(stroke.length>1)frame=requestAnimationFrame(draw);
 }
 function move(e){
  if(e.pointerType!=='mouse'||!useTrail.matches||document.hidden)return;
  const t=performance.now(),prev=stroke.at(-1),x=e.clientX,y=e.clientY;
  if(prev&&Math.hypot(x-prev.x,y-prev.y)<2)return;
  stroke.push({x,y,t,break:!prev||t-prev.t>90||Math.hypot(x-prev.x,y-prev.y)>180});
  if(stroke.length>42)stroke.shift();
  if(!frame)frame=requestAnimationFrame(draw);
 }
 resize();
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('resize',()=>{clear();resize();},{passive:true});
 window.addEventListener('blur',clear);
 useTrail.addEventListener('change',clear);
})();
