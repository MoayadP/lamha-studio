// Authored in the exact user-space coordinates of the original /logo.svg.
export const box={x:80,y:387,w:361,h:144};
export const chapters=Object.freeze([
  {id:'about-lam',start:.170,show:.198,stop:.247,end:.339,slot:{x:413.7,y:452,w:14.1,h:19}},
  {id:'about-meem',start:.379,show:.416,stop:.482,end:.570,slot:{x:325,y:472,w:30,h:27}},
  {id:'about-haa',start:.588,show:.635,stop:.702,end:.776,slot:{x:214,y:472,w:33,h:39}},
  {id:'about-taa',start:.792,show:.843,stop:.912,end:1,slot:{x:103.5,y:471,w:31.5,h:30}}
]);
const guide=[
  [0,260.5,459,'wide'],[.090,420.8,400,'entry'],
  [.162,420.75,443,'lam'],[.234,420.75,460,'lam'],[.296,420.75,464,'lam'],
  [.350,398,512,'bridge'],[.395,361,491,'bridge'],
  [.451,340,485.5,'meem'],[.534,339.7,485.5,'meem'],
  [.585,286,515,'bridge'],[.631,256,489,'bridge'],
  [.670,230.5,491.5,'haa'],[.741,230.7,491.5,'haa'],
  [.787,181,514,'bridge'],[.830,147,487,'bridge'],
  [.879,119.25,486,'taa'],[1,119.25,486,'taa']
];
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const derivative=(values,i)=>{
  if(i===0||i===guide.length-1)return 0;
  const before=(values[i]-values[i-1])/(guide[i][0]-guide[i-1][0]);
  const after=(values[i+1]-values[i])/(guide[i+1][0]-guide[i][0]);
  return before*after>0?2*before*after/(before+after):0;
};
function pathAt(p,values){
  if(p<=0)return values[0];if(p>=1)return values.at(-1);
  const a=guide.findIndex((g,i)=>i<guide.length-1&&p>=g[0]&&p<guide[i+1][0]);
  const b=a+1,seg=guide[b][0]-guide[a][0],u=(p-guide[a][0])/seg,v=1-u;
  return v*v*(1+2*u)*values[a]+u*u*(3-2*u)*values[b]+v*v*u*seg*derivative(values,a)-u*u*v*seg*derivative(values,b);
}
const xs=guide.map(g=>g[1]),ys=guide.map(g=>g[2]);
export function railAt(p){return [pathAt(p,xs),pathAt(p,ys)]}
export function cameraAt(p,w,h){
  p=clamp(p);
  const mobile=w<=700;
  const fit=Math.min(w*.87/box.w,h*.64/box.h,3.25);
  const desired=Math.min(mobile?w*.87:w*.53,610);
  const fitted=chapter=>{const r=chapter.slot;return Math.min(desired/r.w,h*.79/r.h)};
  const scales={
    wide:fit,entry:Math.max(fit,Math.min(w/66,h/47)),bridge:Math.max(fit,Math.min(w/91,h/71)),
    lam:fitted(chapters[0]),meem:fitted(chapters[1]),haa:fitted(chapters[2]),taa:fitted(chapters[3])
  };
  const [x,y]=railAt(p),size=Math.exp(pathAt(p,guide.map(g=>Math.log(scales[g[3]]))));
  return {x,y,size,tx:w*.50-(x-box.x)*size,ty:h*.47-(y-box.y)*size};
}
export function projectSlot(slot,camera){
  return {x:camera.tx+(slot.x-box.x)*camera.size,y:camera.ty+(slot.y-box.y)*camera.size,
    w:slot.w*camera.size,h:slot.h*camera.size};
}
export function chapterAt(p){let index=-1;for(let i=0;i<chapters.length;i++)if(p>=chapters[i].start)index=i;return index}
// Follow the native scroll target on every frame, with only a short visual ease.
export function followScroll(position,target,elapsed){
  const delta=target-position;
  if(Math.abs(delta)<.00015)return target;
  return position+delta*(1-Math.exp(-clamp(elapsed,0,40)/54));
}
function setup(){
  const journey=document.querySelector('#journey'),stage=journey.querySelector('.journey-stage');
  const world=stage.querySelector('.journey-world'),intro=stage.querySelector('.journey-intro');
  const panels=chapters.map(({id})=>document.getElementById(id));
  const links=[...stage.querySelectorAll('.journey-chapters a:not([data-journey-restart])')];
  const reduce=matchMedia('(prefers-reduced-motion: reduce), (max-width: 324px), (max-height: 460px), (max-height: 540px) and (orientation: landscape)');
  let resetOnReload=performance.getEntriesByType('navigation')[0]?.type==='reload';
  if(resetOnReload)history.scrollRestoration='manual';
  let mode=false,w=1,h=1,length=1,p=0,want=0,raf=0,last=0,active=-2,focusNext=-1;
  function select(index){
    active=index;stage.dataset.chapter=String(index);
    stage.classList.toggle('has-entered',index>=0);
    for(let i=0;i<panels.length;i++){
      panels[i].classList.toggle('is-active',i===index);
      if(i===index)links[i].setAttribute('aria-current','location');
      else links[i].removeAttribute('aria-current');
    }
  }
  function draw(){
    const c=cameraAt(p,w,h),index=chapterAt(p);
    const view=[box.x-c.tx/c.size,box.y-c.ty/c.size,w/c.size,h/c.size];
    world.setAttribute('viewBox',view.map(v=>v.toFixed(4)).join(' '));
    stage.style.setProperty('--intro',1-ease((p-.015)/.125));
    stage.style.setProperty('--chapter-nav',ease((p-.15)/.08));
    intro.classList.toggle('is-past',p>.145);
    if(index!==active)select(index);
    for(let i=0;i<panels.length;i++){
      const panel=panels[i],chapter=chapters[i];
      const rect=projectSlot(chapter.slot,c);
      const alpha=i===index?ease((p-chapter.show)/.027)*(chapter.end===1?1:1-ease((p-chapter.end+.025)/.025)):0;
      panel.style.setProperty('--slot-x',rect.x.toFixed(2)+'px');
      panel.style.setProperty('--slot-y',rect.y.toFixed(2)+'px');
      panel.style.setProperty('--slot-w',rect.w.toFixed(2)+'px');
      panel.style.setProperty('--slot-h',rect.h.toFixed(2)+'px');
      panel.style.setProperty('--chapter-alpha',alpha.toFixed(3));
      const readable=alpha>.015;
      panel.classList.toggle('is-readable',readable);
      panel.inert=!readable;
    }
    if(focusNext===index&&Math.abs(want-p)<.012&&index>=0){
      const onLink=document.activeElement?.matches('.journey-chapters a,.about-skip');
      if(onLink||document.activeElement===document.body)panels[index].focus({preventScroll:true});
      focusNext=-1;
    }
  }
  function tick(now){
    raf=0;
    const dt=last?Math.min(40,now-last):16;last=now;
    p=followScroll(p,want,dt);
    draw();
    if(p!==want)raf=requestAnimationFrame(tick);
    else last=0;
  }
  function read(immediate=false){
    if(!mode)return;
    const top=journey.getBoundingClientRect().top;
    want=clamp(-top/length);
    if(immediate){p=want;draw()}
    else if(!raf)raf=requestAnimationFrame(tick);
  }
  function resize(){
    w=stage.clientWidth||1;h=stage.clientHeight||1;
    length=Math.max(1,journey.offsetHeight-h);
    read(active===-2);
    if(active!==-2)draw();
  }
  function jump(id){
    const i=chapters.findIndex(c=>c.id===id);
    if(i<0||!mode)return false;
    focusNext=i;
    const y=window.scrollY+journey.getBoundingClientRect().top+length*chapters[i].stop;
    // Explicit chapter shortcuts go straight to their reading position.
    window.scrollTo({top:y,behavior:'instant'});
    read(true);
    return true;
  }
  function restart(focus=false){
    focusNext=-1;
    if(raf)cancelAnimationFrame(raf);
    raf=0;last=0;
    if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
    window.scrollTo({top:0,behavior:'instant'});
    read(true);
    if(focus)intro.querySelector('h1').focus({preventScroll:true});
  }
  for(const a of document.querySelectorAll('[data-journey-restart]')){
    a.addEventListener('click',e=>{e.preventDefault();restart(true)});
  }
  for(const a of document.querySelectorAll('a[href^="#about-"]:not([data-journey-restart])')){
    a.addEventListener('click',e=>{if(jump(a.hash.slice(1)))e.preventDefault()});
  }
  function syncMotion(){
    mode=!reduce.matches;
    document.body.classList.toggle('has-journey',mode);
    if(mode){active=-2;resize();if(!resetOnReload&&location.hash)jump(location.hash.slice(1))}
    else{
      if(raf)cancelAnimationFrame(raf);
      raf=0;last=0;
      world.setAttribute('viewBox',[box.x,box.y,box.w,box.h].join(' '));
      intro.classList.remove('is-past');
      for(const panel of panels){panel.inert=false;panel.classList.remove('is-active','is-readable')}
      for(const link of links)link.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll',()=>read(),{passive:true});
  addEventListener('resize',resize,{passive:true});
  addEventListener('pageshow',e=>{
    if(!e.persisted&&resetOnReload){
      resetOnReload=false;restart();history.scrollRestoration='auto';return;
    }
    if(!e.persisted&&location.hash&&jump(location.hash.slice(1)))return;
    read(true);
  });
  reduce.addEventListener('change',syncMotion);
  syncMotion();
  if(resetOnReload)restart();
}
if(typeof document!=='undefined')setup();
