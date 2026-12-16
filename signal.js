'use strict';
const SignalChallenge = (() => {
 const LIMIT=30000,PENALTY=2200;
 const levels=Object.freeze([{width:22,drift:0},{width:13,drift:0},{width:9,drift:21}].map(Object.freeze));
 const wrap=v=>((v%360)+360)%360;
 const offset=(from,to)=>wrap(to-from+180)-180;
 function create(rng=Math.random, reduced=false){
  let state='ready',round=0,score=0,deadline=0,base=240,roundAt=0,freeze=0,lastAttempt=-Infinity,angle=65;
  const choose=(from,min=78,span=205)=>wrap(from+min+Math.floor(rng()*span));
  const target=now=>state==='ready'?base:state!=='active'?freeze:wrap(base+(reduced?0:levels[round].drift)*Math.sin((now-roundAt)*2*Math.PI/4900));
  const remaining=now=>state==='ready'?LIMIT:state==='active'?Math.max(0,deadline-now):state==='won'?Math.max(0,deadline-roundAt):0;
  function snapshot(now){
   return {state,round,score,angle,target:target(now),width:levels[round].width,remaining:remaining(now),limit:LIMIT};
  }
  function begin(now){
   state='active';round=0;score=0;deadline=now+LIMIT;roundAt=now;lastAttempt=-Infinity;
   angle=65;base=choose(angle);return snapshot(now);
  }
  function tick(now){
   if(state==='active'&&remaining(now)<=0){freeze=target(now);score=Math.round(score);state='expired';}
   return snapshot(now);
  }
  function tune(next){if(state==='active')angle=wrap(Math.round(next));}
  function lock(now){
   if(tick(now).state!=='active')return {event:state};
   if(now-lastAttempt<260)return {event:'wait'};
   lastAttempt=now;
   const band=target(now), diff=offset(angle,band),distance=Math.abs(diff),width=levels[round].width;
   if(distance>width){
    deadline-=PENALTY;
    if(tick(now).state==='expired')return {event:'expired'};
    return {event:'miss',direction:diff<0?'left':'right'};
   }
   score+=100+Math.round(100*(1-distance/width));
   if(round===levels.length-1){
    freeze=band;score+=Math.ceil(remaining(now)/1000)*5;state='won';roundAt=now;return {event:'won'};
   }
   round++;roundAt=now;base=choose(angle);return {event:'next'};
  }
  return {begin,tick,tune,lock};
 }
 return {create,wrap,offset};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SignalChallenge;

