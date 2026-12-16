'use strict';
(() => {
 function insideSite(referrer,locationHref){
  if(!referrer)return false;
  try{
   const source=new URL(referrer),here=new URL(locationHref);
   const parent=new URL('../',here);
   const trailingSlash=path=>path.replace(/index\.html$/,'').replace(/\/?$/,'/');
   const herePath=trailingSlash(here.pathname),sourcePath=trailingSlash(source.pathname);
   return source.origin===here.origin&&sourcePath.startsWith(parent.pathname)&&sourcePath!==herePath;
  }catch{return false;}
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={insideSite};
 if(typeof window==='undefined')return;
 const root=document.documentElement;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const local=insideSite(document.referrer,location.href);
 const still=new Image();
 if(local&&!reduce.matches)still.src=new URL('./media/meeting-room-still.webp?v=dense-mesh',location.href);
 function start(done){
  // A visitor who already walked through the homepage door should never see it twice.
  if(!local||reduce.matches||root.hasAttribute('data-room-passage'))return false;
  const screen=document.getElementById('room-arrival');
  const door=screen?.querySelector('.meeting-door'),view=door?.querySelector('.meeting-door-view');
  if(!screen||!door||!view)return false;
  let completed=false;
  const handoff=()=>{if(completed)return;completed=true;screen.hidden=true;done();};
  const paint=()=>{
   if(!still.naturalWidth||reduce.matches){handoff();return;}
   root.setAttribute('data-room-arriving','');
   screen.hidden=false;
   screen.setAttribute('data-room-ready','');
   const {left,top,right,bottom}=view.getBoundingClientRect();
   const w=innerWidth,h=innerHeight;
   const cover=Math.max(w/still.naturalWidth,h/still.naturalHeight);
   const sx=still.naturalWidth*cover*.94,sy=still.naturalHeight*cover*.94;
   view.style.setProperty('--aperture-size',`${sx}px ${sy}px`);
   view.style.setProperty('--aperture-position',`${(w-sx)/2-left}px ${(h-sy)/2-top}px`);
   setTimeout(()=>{
    if(reduce.matches){handoff();return;}
    door.setAttribute('data-opening','');
    setTimeout(()=>{
     const passage=document.createElement('div');
     passage.className='meeting-passage room-arrival-passage';
     passage.setAttribute('aria-hidden','true');
     passage.style.setProperty('--pass-inset',`${Math.max(0,top)}px ${Math.max(0,w-right)}px ${Math.max(0,h-bottom)}px ${Math.max(0,left)}px`);
     document.body.append(passage);
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
      passage.setAttribute('data-push','');
      setTimeout(()=>{
       handoff();
       passage.setAttribute('data-room-fade','');
       setTimeout(()=>passage.remove(),220);
      },750);
     }));
    },470);
   },175);
  };
  if(still.naturalWidth)paint();
  else Promise.race([still.decode?.().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,900))]).then(paint);
  return true;
 }
 window.LamhaRoomEntry={start};
})();
