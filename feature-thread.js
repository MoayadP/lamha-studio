'use strict';

const LamhaFeatureThread=(()=>{
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const f=n=>n.toFixed(2);
 const pair=(x,y)=>f(x)+' '+f(y);
 const point=p=>pair(p.x,p.y);
 function ribbonPath(w,line,b,origin,ex,ey){
  const mobile=w<=760,edge=Math.max(9,line*.82);
  const r=Math.min(b.width*(mobile?.55:.60),(w-2*edge)/2);
  const cx=clamp(b.left+b.width*.5,edge+r,w-edge-r);
  const cy=Math.min(b.top+b.height*(mobile?.61:.657),ey-r-16);
  const at=d=>{
   const a=d*Math.PI/180;
   return {x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),dx:-Math.sin(a),dy:Math.cos(a)};
  };
  const entry=at(46),exit=at(318);
  const lead=r*(mobile?.32:.54),tail=Math.min(r*.60,Math.max(14,(ey-exit.y)*.26));
  const base=[
   'M '+point(origin),
   'H '+f(origin.left),
   'C '+pair(Math.max(edge,origin.left-r*(mobile?.19:.45)),origin.y)+', '+pair(entry.x-entry.dx*lead,entry.y-entry.dy*lead)+', '+point(entry),
   'A '+pair(r,r)+' 0 1 1 '+point(exit)
  ].join(' ');
  const p=[exit,{x:exit.x+exit.dx*tail,y:exit.y+exit.dy*tail},
   {x:ex-Math.min(r*.22,(ex-exit.x)*.40),y:ey-Math.min(r*.47,(ey-exit.y)*.38)},
   {x:ex,y:ey}];
  return base+' C '+point(p[1])+', '+point(p[2])+', '+point(p[3]);
 }
 function panelFrame(w,box,stroke,radius){
  const n=stroke/2+.5;
  const left=box.left-n,right=box.right+n,top=box.top-n,bottom=box.bottom+n;
  const r=Math.min(radius+n,(bottom-top)/3,(right-left)/4);
  const mid=(left+right)/2;
  const x=clamp(w<=760?left+r+12:w*.515,left+r+8,right-r-8);
  const corner=(cx,cy)=>' A '+pair(r,r)+' 0 0 0 '+pair(cx,cy);
  const rightCorner=(cx,cy)=>' A '+pair(r,r)+' 0 0 1 '+pair(cx,cy);
  const d=[
   'M '+pair(x,top)+' H '+f(left+r)+corner(left,top+r)+' V '+f(bottom-r)+corner(left+r,bottom)+' H '+f(mid+.5),
   'M '+pair(x,top)+' H '+f(right-r)+rightCorner(right,top+r)+' V '+f(bottom-r)+rightCorner(right-r,bottom)+' H '+f(mid-.5)
  ];
  const upright=bottom-top-2*r+Math.PI*r;
  const leftBefore=x-(left+r)+upright,rightBefore=(right-r)-x+upright;
  const bottomStart=Math.max(leftBefore/(leftBefore+mid+.5-left-r),rightBefore/(rightBefore+right-r-mid+.5));
  return {x,top,bottom,d,bottomStart};
 }
 function frameGoal(seamOnScreen,height,frameHeight){
  const from=height*.94,to=Math.max(height*.10,height*.88-frameHeight);
  return clamp((from-seamOnScreen)/Math.max(1,from-to),0,1);
 }
 function finishFrame(progress,start){
  if(progress<=start||start>=1)return progress;
  // Once both tips are on the bottom edge, give the last segment a small lift.
  const t=(progress-start)/(1-start);
  return start+(1-start)*Math.min(1,t+.14*t*t);
 }
 function advance(current,target,dt){
  const time=clamp(dt,0,40),diff=target-current;
  if(Math.abs(diff)<.0008)return target;
  const speed=(diff>0?1.65:.82)*time/1000;
  return current+clamp(diff*(1-Math.exp(-time/(target===1?52:105))),-speed,speed);
 }
 function scrollGoal(top,startY,endY,height){
  // Finish the draw while the pin is low in the viewport, before the
  // reader arrives at the heading. The lead also absorbs easing lag.
  const from=Math.max(0,startY*.35)-height*.87;
  const to=endY-height*.94;
  return clamp((-top-from)/Math.max(1,to-from),0,1);
 }
 return {ribbonPath,panelFrame,frameGoal,finishFrame,advance,scrollGoal};
})();

if(typeof module!=='undefined'&&module.exports)module.exports=LamhaFeatureThread;
else {
 const svg=document.querySelector('.feature-thread'),path=svg?.querySelector('.feature-ribbon');
 const route=svg?.parentElement,card=route?.querySelector('.feature-movie'),panel=route?.querySelector('#service-panel'),origin=route?.querySelector('#feature-thread-origin');
 const mount=svg?.querySelector('.feature-frame-mount'),frame=mount?.querySelectorAll('.feature-frame-trace');
 if(path&&card&&panel&&origin&&frame?.length===2){
  const {ribbonPath,panelFrame,frameGoal,finishFrame,advance,scrollGoal}=LamhaFeatureThread;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let dirty=true,raf=0,seam=0,startY=0,last=0,progress=0,outline=0,frameHeight=0,bottomStart=1,settling=false;
  function geometry(box){
   dirty=false;
   const b=card.getBoundingClientRect(),target=panel.getBoundingClientRect(),word=origin.getBoundingClientRect();
   const w=box.width,line=document.querySelector('#thread-origin')?.getBoundingClientRect().width||12;
   const stroke=clamp(w*.003,2,4),mirror=document.documentElement.dir==='ltr';
   const span=b=>({left:mirror?box.right-b.right:b.left-box.left,right:mirror?box.right-b.left:b.right-box.left});
   const s=span(word);
   const p=panelFrame(w,{...span(target),top:target.top-box.top,bottom:target.bottom-box.top},stroke,parseFloat(getComputedStyle(panel).borderTopLeftRadius)||17);
   for(const node of [path,mount])mirror?node.setAttribute('transform',`translate(${w} 0) scale(-1 1)`):node.removeAttribute('transform');
   seam=p.top;
   frameHeight=p.bottom-p.top;
   bottomStart=p.bottomStart;
   startY=word.bottom-box.top+Math.max(3,word.height*.045);
   svg.setAttribute('viewBox',`0 0 ${w} ${box.height}`);
   svg.style.setProperty('--feature-frame-width',stroke+'px');
   path.setAttribute('d',ribbonPath(w,line,{left:span(b).left,top:b.top-box.top,width:b.width,height:b.height},{x:s.right-1,y:startY,left:s.left+Math.min(14,word.width*.09)},p.x,seam));
   frame.forEach((f,i)=>f.setAttribute('d',p.d[i]));
  }
  function draw(now){
   raf=0;
   if(reduced.matches){last=0;return;}
   const r=route.getBoundingClientRect();
   if(dirty||settling)geometry(r);
   const goal=scrollGoal(r.top,startY,seam,innerHeight);
   const dt=last?now-last:16.67;
   progress=advance(progress,goal,dt);
   const target=progress>=.998?frameGoal(r.top+seam,innerHeight,frameHeight):0;
   outline=advance(outline,target,dt);
   svg.style.setProperty('--feature-thread-offset',(1.003*(1-progress)).toFixed(5));
   svg.style.setProperty('--feature-frame-offset',(1.003*(1-finishFrame(outline,bottomStart))).toFixed(5));
   if(settling||progress!==goal||outline!==target){last=now;queue();}
   else last=0;
  }
  const queue=()=>{if(!raf)raf=requestAnimationFrame(draw);};
  const invalidate=()=>{dirty=true;queue();};
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',invalidate,{passive:true});
  window.addEventListener('lamha-language',invalidate);
  reduced.addEventListener('change',invalidate);
  const matrix=panel.closest('.service-matrix');
  matrix?.addEventListener('transitionrun',e=>{
   if(e.target===matrix&&e.propertyName==='transform'){settling=true;invalidate();}
  });
  for(const name of ['transitionend','transitioncancel'])matrix?.addEventListener(name,e=>{
   if(e.target===matrix&&e.propertyName==='transform'){settling=false;invalidate();}
  });
  if('ResizeObserver' in window){
   const observer=new ResizeObserver(invalidate);
   for(const node of [route,card,panel,origin])observer.observe(node);
  }
  document.fonts?.ready.then(invalidate);
  invalidate();
 }
}
