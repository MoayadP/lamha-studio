'use strict';
/* Cohesive liquid ribbons and rounded drops, clipped to the logo face.
   The narrow wet edge carries a reflection while the larger body flows. */
const LamhaLiquid = (() => {
 const sat=n=>Math.max(0,Math.min(1,n));
 const ease=n=>{const t=sat(n);return t*t*(3-2*t);};
 const ageLimit=2400, spread=1.65, reachScale=1.42;

 // Invert the projection of the artwork plane (z=0), rather than trying
 // to invert a 3D point with a screen-space depth we don't have.
 function unproject(m,x,y){
  const a=m.m11-x*m.m14,b=m.m21-x*m.m24,c=m.m12-y*m.m14,d=m.m22-y*m.m24;
  const gx=x*m.m44-m.m41,gy=y*m.m44-m.m42,det=a*d-b*c;
  if(!Number.isFinite(det)||Math.abs(det)<1e-8)return null;
  return {x:(gx*d-b*gy)/det,y:(a*gy-gx*c)/det};
 }

 // The renderer's zero angle points down. atan2(dx,dy) maps a real
 // pointer swipe into that convention without a downward fallback.
 function heading(dx,dy){
  return Math.hypot(dx,dy)>.25?Math.atan2(dx,dy):null;
 }

 function makeInk(rng=Math.random,limit=11){
  const clouds=[];
  function drop(x,y,t,angle=null,strength=1){
   const lengths=[.30,.51,.73];
   const folds=[];
   for(let i=0;i<lengths.length;i++){
    const side=rng()<.5?-1:1;
    folds.push({base:lengths[i]+(rng()-.5)*.11,side,l:12+rng()*12,phase:rng()*.46});
    if(i>0)folds.push({base:lengths[i]+rng()*.10,side:-side,l:9+rng()*13,phase:rng()*.42});
   }
   clouds.push({x,y,t,angle,strength,phase:rng()*6.28,depth:42+rng()*16,folds});
   if(clouds.length>limit)clouds.shift();
  }
  function visit(t,paint){
   let count=0;
   for(let i=0;i<clouds.length;i++){
    const c=clouds[i],ms=Math.max(0,t-c.t),age=ms/ageLimit;
    if(age>=1||(c.angle===null&&ms>=510))continue;
    clouds[count++]=c;
    if(c.angle===null){
     // A stationary touch makes a small round drop, not a directional trail.
     const u=ms/510;
     paint(c.x,c.y,5.4+3.1*ease(u),.79*(1-ease(u))*c.strength,2,1,0);
     continue;
    }
    const advance=1-Math.exp(-ms/475),fade=ease(.32+ms/115)*(1-ease((age-.49)/.51))*c.strength;
    const length=3+c.depth*advance*reachScale,drift=ms/1000;
    const sn=Math.sin(c.angle),cs=Math.cos(c.angle);
    const wiggle=v=>Math.sin(v*9.5+c.phase+drift*2.35)*v*(3+3*advance);
    const mark=(side,down,r,a,tint,stretch=1,angle=0)=>paint(
     c.x+sn*down+cs*side*spread,c.y+cs*down-sn*side*spread,
     r*1.40,a*fade,tint,stretch,angle-c.angle);
    // An unbroken, rounded stream with a glossy edge and a swollen leading drop.
    const steps=Math.max(4,Math.ceil(length/1.6));
    for(let j=0;j<=steps;j++){
     const v=j/steps,w=wiggle(v),d=v*length;
     const waist=1-.31*Math.sin(v*Math.PI)**2;
     const r=(3.25+v*2.35+advance*1.0)*waist;
     mark(w,d,r*1.12,.62-v*.10,0);
     if(j%2===0)mark(w-r*.34,d-.38,r*.44,.33,1);
    }
    const tipRadius=3.4+5.9*advance;
    mark(wiggle(1),length-1,tipRadius*1.17,.98,2,1.3);
    mark(wiggle(1)-tipRadius*.26,length-tipRadius*.36,tipRadius*.36,.36,1,1.44,.36);
    // Side vortices evolve progressively from the stem and curl back around
    // broadened tips, producing the mushroom shape of dye dispersing in water.
    for(const f of c.folds){
     const u=ease((advance-f.base*.51-.07-f.phase*.15)/.55);
     if(u<.02)continue;
     const reach=(f.l*u)*(1+.12*Math.sin(drift*2+f.phase));
     const w=wiggle(f.base),d=f.base*length;
     const steps=Math.max(4,Math.ceil(reach*1.2));
     for(let j=0;j<=steps;j++){
      const v=j/steps,loop=Math.sin(v*Math.PI*.92);
      const side=w+f.side*reach*(.77*loop+.30*v);
      const down=d+reach*(v*.68+Math.sin(v*4.25)*.37);
      const r=2.05+u*2.3+v*v*2.1*u;
      mark(side,down,r,(.42+.105*v)*u,0);
      if(j%2===0)mark(side-f.side*.73,down-.77,r*.43,.24*u,1);
      if(j===steps)mark(side,down,3.3+4.2*u,.91*u,2,1.19,f.side*.66);
     }
    }
   }
   clouds.length=count;
   return count;
  }
  return {drop,visit,clear:()=>{clouds.length=0;}};
 }

 // The drops contribute to one density layer. Feathered kernels make the
 // overlapping bodies merge before any colour is applied.
 function brush(weight=1,rgb='255,255,255'){
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const radial=g.createRadialGradient(32,32,0,32,32,31.5);
  for(const [offset,strength] of [[0,1],[.25,.84],[.53,.51],[.76,.20],[.91,.042],[1,0]]){
   radial.addColorStop(offset,'rgba('+rgb+','+(strength*weight)+')');
  }
  g.fillStyle=radial;g.fillRect(0,0,64,64);return c;
 }

 function mount(canvas,svg){
  if(typeof Path2D!=='function')return null;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return null;
  const box=svg.viewBox.baseVal,width=canvas.width,height=canvas.height;
  const sx=width/box.width,sy=height/box.height;
  const mask=document.createElement('canvas');mask.width=width;mask.height=height;
  const m=mask.getContext('2d',{willReadFrequently:true});
  if(!m)return null;
  m.setTransform(sx,0,0,sy,-box.x*sx,-box.y*sy);
  for(const p of svg.querySelectorAll('#exact-brand-shape > path:not([mask])')){
   m.fill(new Path2D(p.getAttribute('d')),p.getAttribute('fill-rule')||'nonzero');
  }
  const pixels=m.getImageData(0,0,width,height).data;
  const wet=(x,y)=>{
   const ix=Math.round(x),iy=Math.round(y);
   return ix>=0&&iy>=0&&ix<width&&iy<height&&pixels[(iy*width+ix)*4+3]>140;
  };
  const pigment=[brush(),brush(.62),brush()];
  const coral=ctx.createLinearGradient(0,height*.12,width*.40,height*.88);
  coral.addColorStop(0,'#f99e93');
  coral.addColorStop(.52,'#f27c72');
  coral.addColorStop(1,'#e76b65');
  const ink=makeInk();
  let frame=0,lastPosition=null,lastDrop=-Infinity,inInk=false,cursor=null,lastBearing=null;
  function tick(t){
   frame=0;
   ctx.clearRect(0,0,width,height);
   if(document.hidden){clear();return;}
   const count=ink.visit(t,(x,y,r,a,tint,stretch,angle)=>{
    if(a<.009)return;
    ctx.globalAlpha=sat(a);
    if(stretch===1)ctx.drawImage(pigment[tint],x-r,y-r,2*r,2*r);
    else{
     ctx.save();ctx.translate(x,y);ctx.rotate(angle);
     ctx.drawImage(pigment[tint],-r,-r*stretch,2*r,2*r*stretch);
     ctx.restore();
    }
   });
   // Draw the live pigment source at the newest pointer position on the
   // very next frame. Older curls continue to sink independently.
   const age=cursor?Math.max(0,t-cursor.t):Infinity;
   const source=age<290?cursor:null;
   if(source){
    const p=source.project?.();
    const x=p?(p.x-box.x)*sx:source.x,y=p?(p.y-box.y)*sy:source.y;
    const r=20.8+(age/290)*2.5,fade=1-ease((age-35)/255);
    // Offset feathered lobes form one broad, tapered mark, not a cursor circle.
    ctx.save();ctx.translate(x,y);ctx.rotate(source.angle);
    ctx.globalAlpha=.83*fade;
    ctx.drawImage(pigment[2],-1.42*r,-.84*r,3.10*r,1.67*r);
    ctx.globalAlpha=.50*fade;
    ctx.drawImage(pigment[0],-1.57*r,-.82*r,2.05*r,1.15*r);
    ctx.globalAlpha=.32*fade;
    ctx.drawImage(pigment[1],-.28*r,-.18*r,1.92*r,.88*r);
    ctx.restore();
   }
   ctx.globalAlpha=1;
   if(count||source){
    ctx.globalCompositeOperation='source-in';ctx.fillStyle=coral;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
    ctx.globalCompositeOperation='source-over';
    frame=requestAnimationFrame(tick);
   }
  }
  function release(){lastPosition=null;inInk=false;cursor=null;lastBearing=null;}
  function clear(){
   if(frame)cancelAnimationFrame(frame);
   frame=0;lastDrop=-Infinity;release();ink.clear();ctx.clearRect(0,0,width,height);
  }
  function input(px,py,force=false,screen){
   const x=(px-box.x)*sx,y=(py-box.y)*sy,now=performance.now();
   const prior=lastPosition;
   lastPosition={x,y,at:now,screen};
   if(wet(x,y)){
    cursor={x,y,t:now,angle:cursor?.angle??-.22,project:screen?()=>screen.project(screen.x,screen.y):null};
    if(!frame)frame=requestAnimationFrame(tick);
   }else cursor=null;

   // Project both ends through the same current plane: a settling tilt
   // cannot skew or invent pointer movement between two samples.
   let x0=prior?.x??x,y0=prior?.y??y;
   if(screen&&prior?.screen){
    const from=screen.project(prior.screen.x,prior.screen.y);
    if(from){x0=(from.x-box.x)*sx;y0=(from.y-box.y)*sy;}
   }
   const dx=x-x0,dy=y-y0,distance=Math.hypot(dx,dy);
   const bearing=heading(dx,dy);
   if(cursor&&bearing!==null)cursor.angle=Math.PI/2-bearing;
   const connected=prior&&now-prior.at<120&&distance<100;
   const samples=connected?Math.max(1,Math.ceil(distance/5)):1;
   for(let j=1;j<=samples;j++){
    const u=j/samples,ox=connected?x0+dx*u:x,oy=connected?y0+dy*u:y;
    const inside=wet(ox,oy);
    if(inside){
     const since=now-lastDrop;
     const turned=bearing!==null&&lastBearing!==null&&Math.cos(bearing-lastBearing)<.47;
     const moving=bearing!==null&&(!inInk&&since>44||since>112&&distance>1.3||turned&&since>40&&distance>=2.5);
     if(force||moving){
      ink.drop(ox,oy,now,bearing,force?1.13:inInk?.76:1);
      lastDrop=now;lastBearing=bearing;
      force=false;
      if(!frame)frame=requestAnimationFrame(tick);
     }
    }
    inInk=inside;
   }
  }
  return {input,release,clear};
 }

 return {heading,unproject,makeInk,brush,mount};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaLiquid;
