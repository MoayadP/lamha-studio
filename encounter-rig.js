'use strict';

const LamhaStride=(()=>{
 const stride=84,stance=.58,half=stance*.5;
 const wrap=x=>x-Math.floor(x);
 const smooth=x=>x*x*(3-2*x);
 // Speed ramps in and out at each end, with an even pace in the middle.
 function travel(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),r=.19,area=1-r;
  const p=u<r?u*u/(2*r):u>1-r?area-(1-u)*(1-u)/(2*r):u-r/2;
  const speed=u<r?u/r:u>1-r?(1-u)/r:1;
  return {p:p/area,speed:smooth(speed)};
 }
 function foot(distance,index){
  const p=wrap(distance/stride+index*.5);
  if(p<stance)return {x:(half-p)*stride,y:0,tilt:0,planted:true};
  const u=(p-stance)/(1-stance);
  return {x:(-half+stance*smooth(u))*stride,y:-11*Math.sin(Math.PI*u)**1.4,tilt:.35*Math.sin(2*Math.PI*u),planted:false};
 }
 function joint(a,b,bend,face){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(1,Math.hypot(dx,dy));
  return [(a[0]+b[0])*.5+dy/d*bend*face,(a[1]+b[1])*.5-dx/d*bend*face];
 }
 return {travel,foot,joint,stride};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaStride;
