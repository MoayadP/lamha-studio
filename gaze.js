'use strict';
const LamhaGaze=(()=>{
 // Centres and radii from the existing SVG face and pupil paths (viewBox units).
 const eyes=[
  {id:'pupil-left',x:103.605,y:419.810,baseX:4.874,baseY:-2.594},
  {id:'pupil-right',x:135.827,y:419.810,baseX:4.874,baseY:-2.594}
 ];
 // The moving cutout overlaps the face boundary at full travel, so
 // no strip of red or clipped mask antialiasing separates it from the backdrop.
 const nearTravel=5.10,maxTravel=7.32;
 function offset(eye,point){
  if(!point)return {x:0,y:0};
  const dx=point.x-eye.x,dy=point.y-eye.y,d=Math.hypot(dx,dy);
  if(!Number.isFinite(d)||d<.001)return {x:0,y:0};
  const u=Math.max(0,Math.min(1,(d-18)/20));
  const k=(nearTravel*Math.tanh(d/9.1)+(maxTravel-nearTravel)*u*u*(3-2*u))/d;
  return {x:dx*k,y:dy*k};
 }
 const beats=[[0,0],[650,0],[995,5.75],[1450,5.75],[1580,-5.75],[2070,-5.75],[2500,0],[2740,0]];
 function waveOffset(ms){
  for(let i=1;i<beats.length;i++){
   const [start,a]=beats[i-1],[end,b]=beats[i];
   if(ms<=end){const u=Math.max(0,(ms-start)/(end-start));return a+(b-a)*u*u*(3-2*u);}
  }
  return 0;
 }
 return {eyes,offset,maxTravel,waveOffset};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaGaze;
