'use strict';
const LamhaScroll=(()=>{
 const sat=n=>Math.min(1,Math.max(0,n));
 const ease=n=>{const t=sat(n);return t*t*(3-2*t);};
 function passage(top,height,vh){
  const progress=sat((vh-top)/(vh+height));
  return {progress,enter:ease(progress/.26),exit:ease((progress-.74)/.26)};
 }
 function sceneProgress(top,height,vh,sticky){
  const span=height-vh;
  return sticky&&span>0?sat(-top/span):passage(top,height,vh).progress;
 }
 const reveal=(top,vh,start=.98,end=.57)=>ease((start-top/vh)/(start-end));
 function panelPose(top,height,vh,wide){
  // Angle from the stage's untransformed position so the same motion survives all game states.
  const enter=reveal(top,vh,wide?1.06:1.04,wide?.16:.36);
  const exit=ease((-top-height*.68)/(height*.32));
  const folded=1-enter;
  return {x:(wide?-25:-11)*folded+8*exit,y:(wide?22:0)*folded,z:(wide?-8:-4)*folded+2*exit,dy:(wide?32:17)*folded-12*exit,sx:1-(wide?.40:.155)*folded-.05*exit,sy:1-(wide?.28:.12)*folded-.03*exit,alpha:1-.39*folded-.3*exit,radius:16+22*folded};
 }
 // Native scroll distance, not time, determines the length already drawn.
 function threadProgress(y,start,end){
  return sat((y-start)/Math.max(1,end-start));
 }
 function titlePose(top,vh,travel){
  const first=reveal(top,vh,.99,.67),second=reveal(top,vh,.96,.62);
  const side=ease((.61-top/vh)/.37);
  return {first:106*(1-first),second:-106*(1-second),x:travel*side};
 }
 function threadShape(x,y,w,hero,targetX,targetY,diameter){
  const gap=Math.max(diameter*1.52,18);
  const tipX=targetX-gap,tipY=targetY;
  const left=Math.min(tipX-28,Math.max(w*.075,Math.min(x-w*.23,tipX-w*.18)));
  const elbow=Math.max(26,Math.min(w*.14,(tipX-left)*.52));
  const drop=Math.max(36,Math.min(96,(targetY-hero)*.28));
  const side=Math.max(12,diameter*1.02),length=Math.max(18,diameter*1.69);
  const angle=Math.atan2(-.42,1),ux=Math.cos(angle),uy=Math.sin(angle);
  const heelX=tipX-ux*length,heelY=tipY-uy*length;
  return {
   shaft:`M ${x} ${y}
    C ${x} ${y+Math.max(28,(hero-y)*.34)} ${left} ${hero-10} ${left} ${hero+Math.max(32,(tipY-hero)*.53)}
    C ${left} ${tipY+drop} ${tipX-elbow} ${tipY+elbow*.42} ${tipX} ${tipY}`,
   arrow:`M ${heelX+uy*side} ${heelY-ux*side} L ${tipX} ${tipY} L ${heelX-uy*side} ${heelY+ux*side}`,
   tipX,tipY
  };
 }
 function mount(){
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const wide=matchMedia('(min-width:761px)');
  const journey=document.querySelector('.scroll-journey'),story=document.querySelector('.scroll-story'),studio=document.querySelector('.studio-scroll');
  const dot=document.querySelector('#thread-origin'),word=document.querySelector('#thread-destination'),svg=document.querySelector('.story-thread');
  const threadPath=svg.querySelector('.thread-shaft'),arrowPath=svg.querySelector('.thread-arrow');
  const studioTitle=studio.querySelector('h2'),playCopy=document.querySelector('.play-copy');
  const playTitle=playCopy.querySelector('h2'),stage=document.querySelector('.signal-stage');
  const bar=document.querySelector('.site-progress');
  function set(el,key,v,suffix=''){
   const value=v.toFixed(3)+suffix;
   if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value);
  }
  let raf=0,last=null,shown=null,route=null;
  function routeGeometry(){
   const base=journey.getBoundingClientRect(), origin=dot.getBoundingClientRect();
   const w=Math.round(journey.clientWidth),h=Math.round(journey.clientHeight);
   const mirror=root.dir==='ltr',logical=px=>mirror?w-px:px;
   const x=logical(origin.left+origin.width*.5-base.left),y=origin.top+origin.height*.5-base.top;
   const hero=story.getBoundingClientRect().top-base.top;
   const title=studioTitle.getBoundingClientRect(),line=word.parentElement.getBoundingClientRect();
   const targetX=logical((mirror?title.left+word.getBoundingClientRect().width:title.right-word.getBoundingClientRect().width)-base.left);
   const targetY=line.top+line.height*.59-base.top;
   route={pageTop:base.top+scrollY,x,y,w,hero,targetX,targetY,diameter:origin.width,lastTarget:null};
   svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
   for(const p of [threadPath,arrowPath])mirror?p.setAttribute('transform',`translate(${w} 0) scale(-1 1)`):p.removeAttribute('transform');
   svg.style.setProperty('--thread-diameter',origin.width+'px');
  }
  function invalidate(){route=null;queue();}
  function render(t){
   raf=0;if(reduced.matches||document.hidden)return;
   const vh=Math.max(1,innerHeight),y=scrollY,dt=last===null?16.7:Math.max(4,Math.min(48,t-last));
   last=t;
   shown=shown===null?y:shown+(y-shown)*(1-Math.exp(-dt/84));
   const residual=y-shown;
   const box=el=>{const b=el.getBoundingClientRect();return {top:b.top+residual,height:b.height};};
   if(!route)routeGeometry();
   const st=box(studioTitle),pl=box(stage);
   const pc=box(playTitle);
   const page=Math.max(1,root.scrollHeight-vh);
   const begin=Math.max(0,route.pageTop+route.y-vh*.5);
   const end=route.pageTop+route.targetY-vh*.39;
   const thread=threadProgress(y,begin,end);
   const maxDrift=wide.matches?Math.min(74,root.clientWidth*.046):12;
   const target=route.targetX+titlePose(st.top-residual,vh,maxDrift).x;
   if(route.lastTarget!==target){
    const paths=threadShape(route.x,route.y,route.w,route.hero,target,route.targetY,route.diameter);
    threadPath.setAttribute('d',paths.shaft);
    arrowPath.setAttribute('d',paths.arrow);
    route.lastTarget=target;
   }
   set(svg,'--thread-offset',1.003*(1-sat(thread/.94)));
   set(svg,'--arrow-offset',1.003*(1-sat((thread-.94)/.06)));
   set(svg,'--arrow-a',ease((thread-.94)/.03));
   function lines(node,b){
    const pose=titlePose(b.top-residual,vh,maxDrift);
    set(node,'--line-y',pose.first,'%');
    set(node,'--line-two-y',pose.second,'%');
    set(node,'--line-shift',(root.dir==='ltr'?-1:1)*pose.x,'px');
    return 1-pose.first/106;
   }
   function copy(el,enter,exit=0){
    set(el,'--copy-y',30*(1-enter)-18*exit,'px');
    set(el,'--copy-a',.38+.62*enter-.28*exit);
   }
   copy(studio,lines(studioTitle,st),passage(st.top,st.height,vh).exit);
   lines(playTitle,pc);
   const panel=panelPose(pl.top,pl.height,vh,wide.matches);
   set(stage,'--panel-x',panel.x,'deg');
   set(stage,'--panel-y',panel.y,'deg');
   set(stage,'--panel-z',panel.z,'deg');
   set(stage,'--panel-dy',panel.dy,'px');
   set(stage,'--panel-sx',panel.sx);
   set(stage,'--panel-sy',panel.sy);
   set(stage,'--panel-a',panel.alpha);
   set(stage,'--panel-radius',panel.radius,'px');
   bar.style.transform='scaleX('+sat(shown/page).toFixed(4)+')';
   if(Math.abs(residual)>.24)queue();
  }
  function queue(){if(!raf&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(render);}
  function sync(){
   root.classList.toggle('scroll-scenes',!reduced.matches);
   if(raf)cancelAnimationFrame(raf);
   raf=0;last=shown=null;
   if(reduced.matches)bar.style.removeProperty('transform');
   else queue();
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',invalidate,{passive:true});
  window.addEventListener('lamha-billboard-open',invalidate);
  window.addEventListener('lamha-language',invalidate);
  document.querySelector('.hero-bottom').addEventListener('animationend',invalidate);
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(invalidate);observer.observe(journey);observer.observe(dot);observer.observe(word);}
  reduced.addEventListener('change',sync);
  wide.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  document.fonts?.ready.then(invalidate);
  sync();
 }
 return {passage,sceneProgress,reveal,panelPose,threadProgress,titlePose,threadShape,mount};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaScroll;
else LamhaScroll.mount();
