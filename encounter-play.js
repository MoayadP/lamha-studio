'use strict';

const LamhaPlay=(()=>{
 const lights=[{x:781,h:29},{x:948,h:32},{x:1130,h:31}];
 const startX=274, meetAt=566, endX=1320, reach=1266;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const toward=(x,y,n)=>x<y?Math.min(x+n,y):Math.max(x-n,y);
 const create=()=>({x:startX,h:0,v:0,vy:0,face:1,distance:0,ground:true,seated:true,stage:'alley',mask:0,count:0,join:0,bondAge:0,clip:0,age:0,actionBuffer:0,scrollPulse:0});
 function scrollStage(top,bottom,height,compact=false,reduced=false){
  const h=Math.max(1,height), enter=h*.58, full=reduced?0:-h*.25;
  const u=clamp((enter-top)/(enter-full),0,1);
  const p=u*u*(3-2*u);
  return {scale:reduced?1:1-(compact?.12:.22)*(1-p), radius:reduced?0:22*(1-p),
    full:top<=full+1, inView:top<h&&bottom>h*.64};
 }
 // Anchor the panorama in world space. As the camera advances, buildings recede.
 function photoFraming(viewW,viewH,zoom,camX){
  const narrow=viewW/viewH<1.28;
  const cinemaHalf=viewW/(2*(viewH/560*(narrow?1.12:1.02)));
  const worldLeft=256-cinemaHalf-16;
  const worldRight=Math.max(1415+cinemaHalf,1488+Math.min(cinemaHalf,145))+16;
  const width=Math.max(1360,worldRight-worldLeft);
  const half=Math.min(width*.5,viewW/(2*zoom));
  return {width,offset:clamp(camX-worldLeft,half,width-half)};
 }
 // Input follows the visible game, even if an in-page link kept focus.
 function keyboardVisible(top,bottom,height,viewportHeight,alreadyPlaying){
  const shown=Math.min(viewportHeight,bottom)-Math.max(0,top);
  return height>0&&shown>=Math.min(viewportHeight*.58,height*(alreadyPlaying?.36:.60));
 }
 // Fresh input extends only a short walking pulse; wheel distance never queues future steps.
 function scrollInput(s,delta){
  if(delta<-.7)s.scrollPulse=0;
  else if(delta>.7&&(s.stage==='alley'||s.stage==='meet'||s.stage==='street'))s.scrollPulse=.145;
 }
 // The lift cues a quick, eased eye turn, held until the camera enters the screen.
 function audienceScreenFocus(liftAge){
  const u=clamp(liftAge/.63,0,1);
  return u*u*(3-2*u);
 }
 function houseGlow(age,x,offset=0){
  // The glow starts on contact and spreads out from the two joined hands.
  const delay=.39+Math.max(0,Math.abs(x-601)-70)/750+offset;
  const u=clamp((age-delay)/.44,0,1);
  return u*(2-u);
 }
 // The city stays off until the half-second hand-joining animation is complete.
 function cityLighting(bondAge,screenLight=0){
  const u=clamp((bondAge-.5)/.88,0,1);
  const wake=u*u*(3-2*u);
  return {wake,darkness:.78-.66*wake-.08*screenLight,windowAge:Math.max(0,bondAge-.12)};
 }
 function keyName(e){
  const k=(e.key||'').toLowerCase(), code=e.code;
  if(code==='KeyE'||k==='e'||k==='ث')return 'action';
  if(code==='ArrowLeft'||code==='KeyA'||k==='arrowleft'||k==='a')return 'left';
  if(code==='ArrowRight'||code==='KeyD'||k==='arrowright'||k==='d')return 'right';
 }
 function step(s,dt,key){
  dt=clamp(dt,0,1/30);
  if(s.stage==='end')return;
  const manualHeld=!!(key.left||key.right);
  if(manualHeld)s.scrollPulse=0;
  const scrollMoving=s.scrollPulse>0;
  s.scrollPulse=Math.max(0,s.scrollPulse-dt);
  if(s.stage!=='alley')s.bondAge+=dt;
  if(s.stage==='finale'){
   // Compress the pickup and lift only. Resume normal speed as the screen lights up.
   const liftEnd=3, liftRate=3, clipEnd=6.75;
   const liftDt=Math.min(dt,Math.max(0,liftEnd-s.clip)/liftRate);
   s.clip=Math.min(clipEnd,s.clip+liftDt*liftRate+(dt-liftDt));
   if(s.clip>=clipEnd)s.stage='end';
   return;
  }
  if(s.stage==='meet'){
   s.join=Math.min(1,s.join+dt*2);
   if(s.join>=1)s.stage='street';
   return;
  }
  const manual=(+!!key.right)-(+!!key.left);
  const axis=manual||(scrollMoving?1:0);
  if(axis)s.seated=false;
  if(!s.seated)s.age+=dt;
  const alive=s.stage==='street';
  if(axis)s.face=axis;
  const oldX=s.x,walkSpeed=scrollMoving?(alive?148:85):(alive?165:72);
  s.v=toward(s.v,axis*walkSpeed,(axis?(scrollMoving?(alive?720:320):alive?1060:280):1400)*dt);
  s.x=clamp(s.x+s.v*dt,224,alive?endX:meetAt);
  s.distance+=s.x-oldX;
  if(s.x===224||s.x===(alive?endX:meetAt))s.v=0;
  if(!alive&&s.x>=meetAt&&axis>0){s.stage='meet';s.face=1;s.v=0;s.join=0;}
  if(alive){
   for(let i=0;i<lights.length;i++){const o=lights[i];if(!(s.mask&(1<<i))&&Math.abs(s.x-o.x)<27&&Math.abs(s.h+32-o.h)<25){s.mask|=1<<i;s.count++;}}
   s.actionBuffer=(key.action||(scrollMoving&&s.x>=endX-.01)) ? .64 : Math.max(0,s.actionBuffer-dt);
   if(s.actionBuffer>0&&s.x>=reach&&s.ground){s.actionBuffer=0;s.stage='finale';s.clip=0;s.launchX=s.x;}
  }
 }
 // Use the ordinary timeline and world rules; speeding the clock still shows each beat.
 const automaticInput=Object.freeze({right:true,action:true});
 function fastForwardRate(s){return s.stage==='alley'||s.stage==='street'?6.4:1;}
 return {create,step,automaticInput,fastForwardRate,keyName,scrollStage,photoFraming,keyboardVisible,scrollInput,audienceScreenFocus,houseGlow,cityLighting,lights,reach,endX};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaPlay;
