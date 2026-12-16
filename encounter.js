(() => {
 'use strict';
 const c = document.querySelector('#encounter-canvas');
 if (!c) return;
 let ctx=c.getContext('2d'); if(!ctx)return;
 const {travel,foot,joint,stride}=LamhaStride;
 const frame=c.parentElement, stage=frame.closest('.encounter-expand'), $=id=>document.getElementById('encounter-'+id);
 const start=$('start'),again=$('again'),finish=$('quote').parentElement,pad=$('pad'),hud=$('hud'),goal=$('goal'),skip=$('skip'),skipRow=$('skip-row');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const logo=new Image(); logo.src='logo.svg';
 const cityPhoto=new Image();
 cityPhoto.src='encounter-city-block-hq.webp';
 cityPhoto.addEventListener('error',()=>{
  if(!cityPhoto.src.endsWith('.jpg'))cityPhoto.src='encounter-city-block.jpg';
 });
 const windowHalo=document.createElement('canvas'), windowGlass=document.createElement('canvas'), cityShade=document.createElement('canvas');
 windowHalo.width=windowHalo.height=cityShade.width=cityShade.height=128;
 windowGlass.width=4;windowGlass.height=64;
 {
  const halo=windowHalo.getContext('2d'),glass=windowGlass.getContext('2d');
  const shade=cityShade.getContext('2d');
  const sg=shade.createRadialGradient(64,64,5,64,64,64);
  sg.addColorStop(0,'rgba(8,13,29,.95)');sg.addColorStop(.46,'rgba(8,13,29,.57)');sg.addColorStop(1,'rgba(8,13,29,0)');
  shade.fillStyle=sg;shade.fillRect(0,0,128,128);
  const g=halo.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,164,72,.19)');g.addColorStop(1,'rgba(255,164,72,0)');
  halo.fillStyle=g;halo.fillRect(0,0,128,128);
  const t=glass.createLinearGradient(0,0,0,64);
  t.addColorStop(0,'rgba(255,192,109,.56)');t.addColorStop(1,'rgba(242,135,69,.27)');
  glass.fillStyle=t;glass.fillRect(0,0,4,64);
 }
 // The two-line ad and the Lamha mark need clearance for the entire walk cycle.
 const pairGap=92, lamhaMeetX=566+pairGap, lamhaStartX=782;
 const end=19.6, floor=410, screen={x:1488,y:208,w:320,h:174};
 let fastForward=false,t=0,last=0,raf=0,mode='ready',viewW=1000,viewH=560,state=LamhaPlay.create();
 let lockY=null,lastForwardGesture=-Infinity;
 const keys={left:false,right:false,action:false};
 function stopScrollWalk(){state.scrollPulse=0;}
 const clamp=x=>Math.max(0,Math.min(1,x)), lerp=(a,b,u)=>a+(b-a)*u, sm=x=>{x=clamp(x);return x*x*(3-2*x);}, ease=(a,b,x)=>sm((x-a)/(b-a)), fract=x=>x-Math.floor(x), hash=n=>fract(Math.sin(n*127.1+9.2)*43758.5453);
 const gazeAxis=(delta,range)=>Math.max(-1,Math.min(1,delta/range));
 const color=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],k))).join(',')+')';
 function path(pts,fill,stroke,width=1){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
 function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
 function box(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 function ellipse(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
 function stroke(a,b,width,col,bend=0){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo((a[0]+b[0])/2+bend,(a[1]+b[1])/2+Math.abs(bend)*.42,...b);ctx.stroke();}
 function glow(x,y,r,first){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,first);g.addColorStop(1,'transparent');rect(x-r,y-r,r*2,r*2,g);}
 function grad(x,y,a,b){const g=ctx.createLinearGradient(x,y,x,y+Math.max(1,a));g.addColorStop(0,b[0]);g.addColorStop(1,b[1]);return g;}
 const crowd=[
  [115,386,.95],[184,401,1.08],[376,397,1.05],[495,378,.83],[585,394,1.02],
  [740,398,1.06],[823,376,.85],[939,397,1.10],[1055,380,.83],
  [1155,397,1.04],[1267,380,.82],[1420,394,1.02],[1542,386,.91],[1668,399,1.06],[1778,376,.82],[1860,392,1.0]
 ].map(([x,y,s],i)=>({x,y,s,i,phone:i%3===0||i===2,away:i%2===0?-1:1,coat:[[52,58,65],[83,59,48],[60,66,54],[65,75,84],[85,65,66],[64,59,53]][i%6],skin:[[134,92,98],[147,102,108],[121,83,91],[126,89,107],[161,115,117]][i%5]}));
 const towers=Array.from({length:40},(_,i)=>({x:-130+i*61,w:45+hash(i+2)*48,h:35+hash(i+3)*158}));
 const blocks=Array.from({length:14},(_,i)=>({x:-145+i*147,w:112+hash(i+51)*30,h:104+hash(i+72)*108,i}));
 function homeWindow(x,y,w,h,power,heroX,time,seed,screenFocus){
  const inset=2.8, center=x+w/2;
  const look=lerp(gazeAxis(heroX-center,100),gazeAxis(screen.x-center,100),screenFocus);
  if(power>.01)glow(x+w/2,y+h/2,w*1.48,'rgba(255,154,89,'+power*.22+')');
  box(x-1,y-1,w+2,h+2,2.2,'#211b1e','#895f43');
  box(x,y,w,h,1.7,grad(0,y,h,[color([39,35,34],[255,200,119],power),color([22,23,29],[166,91,57],power)]));
  const open=ease(.10,.74,power), gap=lerp(w*.28,3.8,open);
  path([[x+inset,y+inset],[x+w/2-gap*.46,y+inset],[x+gap,y+h-2],[x+inset,y+h-2]],color([57,48,42],[175,103,63],power));
  path([[x+w-inset,y+inset],[x+w/2+gap*.46,y+inset],[x+w-gap,y+h-2],[x+w-inset,y+h-2]],color([55,47,44],[185,117,69],power));
  if(open>.012){
   ctx.save();ctx.beginPath();ctx.rect(x+2,y+2,w-4,h-3);ctx.clip();ctx.globalAlpha=open;
   const two=seed%4===0, offsets=two?[-6,6]:[0];
   for(const [j,ox] of offsets.entries()){
    const hx=x+w*.5+ox+look*2,hy=y+h*.49+(1-open)*11+(j?2:0)+Math.sin(time*1.3+seed)*.35;
    ellipse(hx,y+h+1,7.6,10.4,j?'#674059':'#593747');
    ellipse(hx,hy,5.65,7.45,j?'#be7c72':'#d99175');
    ellipse(hx-.5,hy-4.5,5.8,3.45,j?'#402837':'#4d3040');
    ellipse(hx-4.65,hy-3,1.5,3.9,j?'#402837':'#4d3040');
    // The same eyes switch from the walker to the billboard at the lift.
    if(Math.abs(fract(time*.31+hash(seed+j))-.5)>.013){
     for(const side of [-1,1]){
      const ex=hx+side*2.15+look*.53,ey=hy+.24+side*look*.25;
      ellipse(ex,ey,1.56,1.14,'#fff0c8');ellipse(ex+look*.66,ey+lerp(.27,.53*gazeAxis(screen.y-hy,52),screenFocus),.66,.72,'#3b2533');
     }
    }
   }
   ctx.restore();
  }
  rect(x-2,y+h,w+4,2.3,color([101,69,47],[223,147,87],power));
 }
 function nightscape(camX,lit,time,heroX,bondAge,screenFocus){
  const parallax=(camX-330)*.24;
  rect(-600,-420,3400,1100,grad(0,-95,494,[color([10,21,52],[19,24,57],lit),color([40,65,112],[86,69,106],lit)]));
  glow(630+parallax,268,432,'rgba(108,144,210,.16)');
  for(let i=0;i<64;i++){
   const x=-510+hash(i+155)*3160+parallax,y=35+hash(i+190)*218;
   const size=.32+hash(i+183)*.68;
   if(i%11===0)glow(x,y,7,'rgba(183,218,255,.19)');
   ellipse(x,y,size,size,'rgba(202,225,255,'+(.18+hash(i+150)*.52)+')');
  }
  for(const [j,depth] of [[0,.45],[1,1]]){
   for(const [i,v] of towers.entries()){
    if(i%2!==j)continue;
    const x=v.x+(camX-350)*(.40-j*.18),y=354-v.h*depth-(j?48:0);
    if(Math.abs(x-camX)>1050)continue;
    const tone=j?['#172442','#1c2a49','#202e4c'][i%3]:['#253c63','#263e69','#2d426a'][i%3];
    rect(x,y,v.w,400-y,tone);
    rect(x+v.w*.13,y-8-i%4*3,v.w*.64,12+i%4*3,tone);
    if(i%6===1){rect(x+v.w*.42,y-22,v.w*.14,25,tone);stroke([x+v.w*.49,y-22],[x+v.w*.49,y-34],.9,tone);}
    for(let row=0;row<5;row++)for(let col=0;col<4;col++){
     const seed=hash(i*41+row*13+col*5);
     if(seed<.72)continue;
     rect(x+9+col*(v.w-12)/4,y+12+row*15,2.4,4,'rgba(247,208,156,'+(.09+seed*.12+lit*.28)+')');
    }
   }
  }
  // Old storefronts: carved trim, recessed sash windows and projecting metal awnings.
  const palettes=[[[111,70,43],'#33251f','#513629','#916241'],[[101,64,46],'#32241f','#513830','#8b5a40'],[[91,63,45],'#2d2420','#49362c','#886347'],[[98,67,48],'#2f261f','#4e392b','#90674d']];
  for(const b of blocks){
   const {x,w,h,i}=b;
   if(Math.abs(x+w*.5-camX)>790)continue;
   const y=376-h+(i%5===0?18:0), height=379-y;
   const wake=LamhaPlay.houseGlow(bondAge,x+w*.53), warmth=Math.max(wake*.68,lit*.82);
   const [base,dark,trim,edge]=palettes[i%4];
   const front=color(base,[161,94,58],warmth*.64);
   const shift=9+(i%3)*3,shop=326+i%3*3;
   path([[x+w,y],[x+w+shift,y+10],[x+w+shift,379],[x+w,384]],'#281e20');
   rect(x,y,w,height,grad(x,y,height,[front,dark]));
   rect(x+3,y+8,3,height-11,edge+'55');rect(x+w-9,y+8,6,height-9,'#261e20a1');
   rect(x-5,y-6,w+10,5,'#342520');rect(x-7,y-1,w+14,6,trim);rect(x-6,y+5,w+12,1.2,edge);
   rect(x,y+6,w,4,'#291f1d88');
   if(i%4===0){
    rect(x+13,y-24,29,18,'#372821');rect(x+10,y-26,36,3,'#49362c');
    stroke([x+w-28,y-7],[x+w-17,y-29],1.2,'#262327');
    stroke([x+w-27,y-21],[x+w-8,y-18],1.1,'#262327');
   }else if(i%3===0){rect(x+w*.68,y-14,w*.18,9,'#302622');rect(x+w*.66,y-16,w*.22,3,'#3f2d25');}
   for(let seam=y+14;seam<shop;seam+=9)rect(x+8,seam,w-15,.52,'#d7ad7316');
   for(const p of [.12,.51,.86]){
    rect(x+w*p,y+13,3,shop-y-15,trim+'99');rect(x+w*p-1,y+13,1,shop-y-16,edge+'60');
   }
   for(const [n,p] of [.29,.70].entries()){
    const center=x+w*p;
    for(const [row,wy] of [y+20,Math.min(shop-36,y+height*.48)].entries()){
     if(row===0&&height<120)continue;
     const power=Math.max(lit*.91,LamhaPlay.houseGlow(bondAge,center,n*.09+row*.07+i%3*.034));
     const ww=row?30:24, wh=row?27:23;
     rect(center-ww/2-3,wy-3,ww+6,wh+6,trim);
     homeWindow(center-ww/2,wy,ww,wh,power,heroX,time,i*4+n*2+row,screenFocus);
     if(power<.12){rect(center-ww/2+1,wy+wh*.58,ww-2,1.35,'#825a46');rect(center-.5,wy+1,1,wh-2,'#301e1c');}
    }
   }
   rect(x-4,shop-7,w+9,4,edge);rect(x-4,shop-3,w+9,5,trim);
   const aperture=x+w*.53, shopW=w*.35;
   rect(x+7,shop+5,w-14,378-shop-5,'#221b19');
   ctx.save();ctx.beginPath();ctx.rect(x+8,shop+5,w-16,378-shop-5);ctx.clip();
   const glass=color(i%3===0?[48,68,46]:[55,63,56],i%3===0?[142,178,101]:[184,135,72],.13+warmth*.66);
   if(i%4!==1){
    rect(x+w*.13,shop+10,shopW,42,grad(0,shop+10,42,[glass,'#201e1c']));
    rect(x+w*.13,shop+21,shopW,1.5,edge);
    rect(x+w*.13+shopW*.46,shop+9,1.8,43,'#322822');
    path([[x+w*.15,shop+13],[x+w*.23,shop+13],[x+w*.36,shop+52],[x+w*.30,shop+52]],'#d0d6b222');
   }else{
    rect(x+14,shop+8,shopW+16,42,'#514439');
    for(let y=shop+12;y<376;y+=4)rect(x+14,y,shopW+16,1,'#2c2622');
   }
   rect(aperture,shop+9,w*.31,48,'#493121');
   rect(aperture+3,shop+12,w*.31-6,43,i%3===2?glass:'#1d201f');
   rect(aperture+5,shop+19,w*.31-10,1.3,edge);rect(aperture+w*.25,shop+36,1.4,5,'#b9935a');
   ctx.restore();
   if(i%3!==2){
    path([[x+2,shop+2],[x+w-1,shop+2],[x+w+6,shop+11],[x-5,shop+11]],i%2===0?'#5c4d39':'#65504a');
    for(let s=1;s<6;s++){const vx=x+s*w/6;stroke([vx,shop+2],[vx+(s-3)*1.6,shop+11],.8,'#2b2926');}
    rect(x-5,shop+11,w+11,3,'#342922');
   }
   if(i%3===2){
    box(x+w-13,shop-29,13,19,1,'#332121','#984836');
    const signAlpha=.23+warmth*.59;
    glow(x+w-6,shop-20,21,'rgba(245,87,54,'+(signAlpha*.36)+')');
    path([[x+w-10,shop-25],[x+w-3,shop-24],[x+w-4,shop-14],[x+w-9,shop-16]],null,'rgba(255,111,71,'+signAlpha+')',1);
   }
   rect(x-1,376,w+3,3,'#422e24');
  }
  // Pavement, asphalt and two sets of warm light pools. No foreground objects block the walk.
  rect(-600,379,3500,20,grad(0,379,20,['#584035','#332925']));
  rect(-600,397,3500,280,grad(0,397,172,[color([43,36,42],[90,53,48],lit*.66),'#111a2a']));
  rect(-600,396,3500,2,'#201b20');
  rect(-600,398,3500,1.1,'#81705262');
  for(let i=-6;i<27;i++){
   const x=i*102;
   path([[x,380],[x+7,395]],null,'#18182170',1);
   if(i%3===0)path([[x-25,465],[x+20,465],[x+17,467],[x-27,467]],'#97846925');
   for(let j=0;j<3;j++){
    const seed=hash(i*13+j+281);
    rect(x+seed*100,414+seed*115+(j*6),3+seed*7,.65,'#b19b7f13');
   }
  }
  const lampXs=[-164,120,444,746,1040,1290,1670,1942,2220];
  for(const [i,x] of lampXs.entries()){
   if(Math.abs(x-camX)>760)continue;
   const y=294+(i%3)*9, bend=i%2?7:-7;
   const a=.21+LamhaPlay.houseGlow(bondAge,x)*.10+lit*.10;
   ctx.save();ctx.translate(x,407);ctx.scale(1,.24);glow(0,0,96,'rgba(255,154,66,'+a+')');ctx.restore();
   path([[x-2,397],[x-1,y+9],[x+bend,y+9],[x+3,397]],'#262328');
   stroke([x+2,393],[x+2,y+12],.8,'#796144');
   glow(x+bend,y,56,'rgba(255,117,43,'+(a*.69)+')');
   glow(x+bend,y,24,'rgba(255,176,49,'+(a+.11)+')');
   path([[x+bend-5,y-6],[x+bend+5,y-6],[x+bend+4,y+5],[x+bend-4,y+5]],'#ffc075','#856042',1.25);
   ellipse(x+bend,y-.1,2.65,3.55,'#fff0ad');
   rect(x+bend-6,y-7,12,1.6,'#392820');
  }
  // A sparse overhead wire run frames the street without crossing the characters' faces.
  for(const [i,x] of [-180,418,1018,1790,2390].entries()){
   if(Math.abs(x-camX)>1100)continue;
   const y=176+(i%2)*18;
   rect(x-2,y,4.2,382-y,'#27232b');
   rect(x-13,y+8,27,3,'#24232b');
   for(const dx of [-10,8])rect(x+dx,y+4,3.4,5,'#27252b');
   const to=[418,1018,1790,2390][i];
   if(to){
    ctx.beginPath();ctx.moveTo(x,y+5);ctx.bezierCurveTo(x+(to-x)*.24,y+48,to-(to-x)*.34,y+65,to,176+((i+1)%2)*18+5);ctx.lineWidth=1.3;ctx.strokeStyle='#261f28b5';ctx.stroke();
   }
  }
  for(const [i,x] of [14,590,1156,1824,2292].entries()){
   if(Math.abs(x-camX)>690)continue;
   const lean=i%2?15:-10, top=271-i%3*9;
   path([[x-5,383],[x+lean-3,top],[x+lean+4,top],[x+5,369],[x+14,383]],'#362821');
   stroke([x,367],[x+lean-13,top+8],3.2,'#68533a',lean*.4);
   stroke([x+lean*.7,top+30],[x+lean+23,top-5],2.7,'#3e2d24',-8);
   for(let leaf=0;leaf<11;leaf++){
    const seed=i*41+leaf*7,dx=(hash(seed+47)-.5)*82,dy=(hash(seed+58)-.5)*50;
    const rx=11+hash(seed+3)*17,ry=9+hash(seed+31)*11;
    ellipse(x+lean+dx,top-14+dy,rx,ry,['#272b23','#323722','#3d3f26','#434127','#4a4629'][leaf%5]);
    if(leaf%3===0)ellipse(x+lean+dx-4,top-17+dy,rx*.74,ry*.44,'#62512b66');
   }
  }
 }
 // Regions measured on the supplied 2048 × 877 image.
 // Kind 1 adds a spectator; kind 2 retains the original silhouettes and starts dim.
 const photoWindows=[
  [265,140,45,83,1],[403,141,42,82,1],[402,302,43,91,2],
  [54,311,18,65,2],[114,256,12,25,2],[534,64,54,102,1],[533,279,52,92,2],[639,286,15,111,2],[724,92,49,102,2],
  [882,64,54,112,2],[881,279,55,115,2],[984,288,11,101,2],[1054,92,48,103,2],
  [1236,64,50,106,2],[1236,278,47,105,1],[1388,91,51,98,1],
  [1533,282,19,100,2],[1604,64,51,107,1],[1605,281,55,115,2],[1728,91,53,95,1],
  [1861,111,40,96,1],[1983,115,43,94,1],[1983,310,45,109,1],
 ];
 function photoStreet(camX,lit,time,heroX,bondAge,zoom,screenFocus){
  if(!cityPhoto.complete||!cityPhoto.naturalWidth){
   nightscape(camX,lit,time,heroX,bondAge,screenFocus);return;
  }
  // Keep the street fixed in the world, not drifting forward with the walker.
  const {width,offset}=LamhaPlay.photoFraming(viewW,viewH,zoom,camX);
  const scale=width/2048, x0=camX-offset;
  const y0=397-618*scale, y1=y0+877*scale;
  rect(-850,-450,4200,1250,grad(0,y0,600,['#0d1d46','#151221']));
  rect(-850,y1-1,4200,280,grad(0,y1-1,200,['#15121d','#0d1221']));
  const {wake,darkness,windowAge}=LamhaPlay.cityLighting(bondAge,lit);
  ctx.save();ctx.translate(x0,y0);ctx.scale(scale,scale);
  ctx.imageSmoothingQuality='low';
  // Draw only the visible strip at native resolution. No per-device 3K canvas or readback.
  const half=viewW/(2*zoom*scale), mid=offset/scale;
  const left=Math.max(0,Math.floor(mid-half)-2),right=Math.min(2048,Math.ceil(mid+half)+2);
  ctx.drawImage(cityPhoto,left,0,right-left,877,left,0,right-left,877);
  rect(left,0,right-left,877,'rgba(8,13,29,'+darkness+')');
  if(wake<.995){
   // Dim the luminous patches baked into the original street lamps and shopfronts.
   ctx.globalAlpha=(1-wake)*.93;
   for(const [x,y,rx,ry] of [[81,367,110,120],[790,212,190,224],[1267,432,180,112],[340,510,139,112],[2042,235,148,181]]){
    if(x+rx>left&&x-rx<right)ctx.drawImage(cityShade,x-rx,y-ry,rx*2,ry*2);
   }
   ctx.globalAlpha=1;
  }
  if(lit>.001){
   ctx.save();ctx.beginPath();ctx.rect(0,0,2048,877);ctx.clip();
   const sx=Math.max(25,Math.min(2023,(screen.x-x0)/scale));
   glow(sx,440,630,'rgba(255,132,88,'+lit*.37+')');
   ctx.restore();
  }
  for(const [i,[x,y,w,h,watch]] of photoWindows.entries()){
   const cx=x+w/2, wx=x0+cx*scale;
   if(Math.abs(wx-camX)>790)continue;
   const reveal=LamhaPlay.houseGlow(windowAge,430+cx*.42,(i%3)*.04);
   const power=Math.max(lit*.9,reveal*(watch===2?.37:.89));
   const dim=watch===2?(1-Math.max(reveal,lit))*.93:0;
   if(power<.009&&dim<.009)continue;
   if(power>.009){
    const radius=Math.max(58,w+30);
    ctx.globalAlpha=power;
    ctx.drawImage(windowHalo,cx-radius,y+h*.54-radius,2*radius,2*radius);
    ctx.globalAlpha=1;
   }
   ctx.save();ctx.beginPath();
   ctx.moveTo(x,y+h);ctx.lineTo(x,y+7);
   ctx.quadraticCurveTo(cx,y-7,x+w,y+7);ctx.lineTo(x+w,y+h);ctx.closePath();ctx.clip();
   if(dim>.009)rect(x,y-2,w,h+2,'rgba(21,24,39,'+dim+')');
   // Reuse the pre-rendered glass light rather than blending a new gradient per window.
   if(power>.009){
    ctx.globalAlpha=power;
    ctx.drawImage(windowGlass,x,y,w,h);
    ctx.globalAlpha=1;
   }
   const originalSpectator=watch===2&&y>250&&w>=40;
   const open=watch===1||originalSpectator?ease(.18,.72,reveal):0;
   if(open>.01){
    const aim=lerp(gazeAxis(heroX-wx,94),gazeAxis(screen.x-wx,94),screenFocus);
    const hx=cx+aim*5,hy=y+h*.71+(1-open)*12, headTone=['#d99b72','#b47a5f','#c38f75'][i%3];
    ctx.globalAlpha=open*.85;
    ellipse(hx,y+h+3,14,18,'#52363a');
    ellipse(hx,hy,9.3,11.8,headTone);
    ellipse(hx-3,hy+3,4.9,6.2,'#653e3b32');
    stroke([hx-5,y+h-5],[hx+4,y+h-1],1.1,'#b67e5c');
    ellipse(hx-.7,hy-6,10.15,6.2,'#382832');
    for(const eye of [-1,1]){
     const ex=hx+eye*3.4;
     ellipse(ex,hy+.3,2.4,1.8,'#fff0c8');
     ellipse(ex+aim,hy+.3+lerp(.4,.96*gazeAxis(screen.y-(y0+hy*scale),52),screenFocus),1,1,'#352532');
    }
    ctx.globalAlpha=1;
   }
   rect(cx-.55,y,1.1,h,'rgba(67,36,26,'+power*.71+')');
   if(w>31)rect(x,y+h*.36,w,1.1,'rgba(62,32,28,'+power*.67+')');
   ctx.restore();
  }
  ctx.restore();
 }
 function city(camX,lit,time,heroX,heroY,attention,bondAge,zoom,screenFocus){
  photoStreet(camX,lit,time,heroX,bondAge,zoom,screenFocus);
  const bx=272,by=400;
  box(bx-46,by-34,89,6,2,'#564150');
  box(bx-49,by-20,94,5,2,'#594454');
  stroke([bx-39,by-16],[bx-39,by+3],4,'#352839');stroke([bx+36,by-16],[bx+36,by+3],4,'#352839');
  const sx=screen.x-screen.w/2,sy=screen.y-screen.h/2;
  for(const x of [screen.x-110,screen.x+110]){rect(x-6,sy+screen.h,12,395-sy-screen.h,'#211a2b');rect(x+3,sy+screen.h,2,395-sy-screen.h,'#493348');}
  box(sx-8,sy-8,screen.w+16,screen.h+16,11,'#211827','#765161');
  box(sx,sy,screen.w,screen.h,5,grad(0,sy,screen.h,[color([56,39,64],[245,70,72],lit),color([35,27,48],[139,26,52],lit)]));
  ctx.save();ctx.beginPath();ctx.roundRect(sx,sy,screen.w,screen.h,5);ctx.clip();
  glow(screen.x,screen.y-28,150,'rgba(255,179,161,'+lit*.54+')');
  for(let y=sy+3;y<sy+screen.h;y+=4)rect(sx,y,screen.w,1,'rgba(247,195,189,.08)');
  if(lit>0.015){
   ctx.globalAlpha=lit;
   ctx.font='800 40px EncounterArabic, Arial';ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4e9';ctx.direction=LamhaLocale.isEnglish()?'ltr':'rtl';ctx.fillText(LamhaLocale.tr('إعلان تفاعلي','Interactive ad'),screen.x,screen.y+4,screen.w-36);
   ctx.font='800 11px EncounterArabic, Arial';ctx.fillStyle='#fff4e9';ctx.fillText(LamhaLocale.tr('لمحة'),screen.x,screen.y+47);
  }
  ctx.restore();
  if(lit>.003)glow(screen.x,screen.y,236,'rgba(247,88,84,'+(lit*.18)+')');
  for(const b of crowd){
   if(Math.abs(b.x-camX)>790)continue;
   const dist=Math.abs(b.x-heroX);
   // The closest pedestrians notice first; more distant faces follow after a short beat.
   const look=ease(Math.min(.64,dist/830),Math.min(.64,dist/830)+.27,attention);
   const idleWalk=b.phone?0:Math.sin(time*1.04+b.i*1.7)*11*(1-look);
   const bx=b.x+idleWalk;
   const by=cityPhoto.complete&&cityPhoto.naturalWidth?389+(b.y-376)*.38:b.y;
   const walkerAim=gazeAxis(heroX-bx,46), eyeHeight=by-63*b.s;
   const aim=lerp(walkerAim,gazeAxis(screen.x-bx,46),screenFocus);
   const aimY=lerp(gazeAxis(heroY-eyeHeight,52),gazeAxis(screen.y-eyeHeight,52),screenFocus);
   const idleEye=b.phone ? b.away*.65 : -walkerAim*.88, idleDown=b.phone ? .85 : .34;
   const dir=lerp(idleEye,aim,look),pitch=lerp(idleDown,aimY,look);
   const tilt=lerp(b.phone?b.away*.22:idleEye*.105,aim*.095,look);
   const bob=Math.sin(time*2.08+b.i*3)*1.5*(1-look)*(b.phone?.16:1);
   const step=Math.sin(time*2.08+b.i*3)*5*(1-look)*(b.phone?0:1);
   const warmth=look*.61+lit*.14;
   const face=color(b.skin,[235,166,118],.17+warmth);
   const shade=color(b.skin,[96,65,57],.67-warmth*.22);
   const coat=color(b.coat,[207,141,85],.23*warmth);
   const coatShade=color(b.coat,[26,28,37],.57);
   const trim=color(b.coat,[185,146,101],.42+.25*warmth);
   const hair=['#2a2328','#382723','#2d2726','#292c32'][b.i%4];
   ctx.save();ctx.translate(bx,by);ctx.scale(b.s,b.s);
   ellipse(0,0,15,2.1,'#15141c91');
   const hem=b.i%4===0?-17:b.i%4===2?-24:-21;
   for(const side of [-1,1]){
    const footX=side*(6-step);
    stroke([side*4,hem],[footX,-3],side>0?5.3:4.7,side>0?'#342f38':'#24242e',-side);
    stroke([footX-1,-1.7],[footX+3+dir*2,-1.7],3.05,'#242329');
   }
   const sy=-52+bob, wide=b.i%4===0?10:9;
   path([[-wide,sy+3],[-6,sy],[5,sy],[wide,sy+3],[wide+1,hem],[4,hem+1],[-wide-1,hem]],coat,coatShade,1.15);
   path([[-wide,sy+3],[-5,sy],[1,sy+8],[0,hem],[-wide-1,hem]],coatShade);
   stroke([1,sy+10],[0,hem+.1],.85,trim);
   stroke([3,hem-6],[7,hem-8],.85,trim);
   if(b.i%3===0){stroke([-5,sy+1],[6,sy+4],3.7,trim);stroke([5,sy+3],[7,sy+14],2.7,trim);}
   else{path([[-6,sy],[0,sy+7],[-2,sy+10]],trim);path([[5,sy],[0,sy+7],[3,sy+10]],trim);}
   const phoneX=b.away*18,phoneY=-38;
   const movingHand=[lerp(b.phone?phoneX:b.away*12,walkerAim*15+4,look),lerp(b.phone?phoneY:-29,-34-look*6,look)+bob];
   stroke([-b.away*8,sy+6],[-b.away*12,-28],4.7,coatShade);
   stroke([b.away*8,sy+6],movingHand,5.25,coat,2.5*b.away);
   ellipse(movingHand[0],movingHand[1],2.35,2.6,face);
   if(b.phone&&look<.97){
    ctx.save();ctx.globalAlpha=(1-look)*.91;ctx.translate(phoneX,phoneY+bob);ctx.rotate(b.away*.22);
    glow(0,-2,13,'rgba(166,198,235,.10)');
    box(-2.7,-8,5.4,8.5,1.3,'#819bab','#453f48');ctx.restore();
   }
   ctx.save();ctx.translate(dir*2.7,-64+bob);ctx.rotate(tilt);
   if(look>.07)glow(0,0,24,'rgba(255,173,124,'+look*.13+')');
   const hx=b.i%3===0?8.2:b.i%3===1?9.0:9.6,hy=b.i%4===2?12.3:11.2;
   ellipse(-hx,0,2.35,3.55,shade);ellipse(hx,0,2.35,3.55,face);
   ellipse(0,0,hx,hy,face);
   ellipse(-3.4-dir*.9,4,hx*.49,hy*.56,'rgba(70,40,44,.16)');
   ellipse(-1,-hy*.74,hx+.6,4.7,hair);ellipse(-hx+1-dir,-4,2.4,4.6,hair);
   if(b.i%5===1){box(-hx-1,-hy-1,hx*2+2,5.5,2.1,coatShade);stroke([-hx-2,-hy+4],[hx+2,-hy+3],1.3,trim);}
   else if(b.i%4===2)stroke([-hx+1,-hy*.7],[hx-1,-hy*.82],1.05,'#6b4d43');
   const blinking=Math.abs(fract(time*.29+hash(b.i+50))-.5)<.013;
   const eyeY=-2+pitch*1.6,eyeOpen=(blinking?.18:1)*lerp(1.35,2.58,look);
   for(const side of [-1,1]){
    const ex=side*(3.45-.51*Math.abs(dir))+dir*1.7,ey=eyeY+side*dir*.20;
    stroke([ex-1.95,ey-2.65],[ex+1.95,ey-2.9-.83*look],.92,hair);
    ellipse(ex,ey,lerp(1.8,2.55,look),eyeOpen,color([180,148,142],[255,237,204],look));
    if(!blinking){
     ellipse(ex+dir*lerp(.65,1.1,look),ey+pitch*lerp(.35,.68,look),lerp(.88,1.24,look),Math.min(eyeOpen*.90,1.48),'#261f27');
     if(look>.46)ellipse(ex+dir*.94-.31,ey-.31,.42,.42,'#fff0d6');
    }
   }
   stroke([dir*2,1.1],[dir*2+.4,3.8],.85,shade);
   ctx.beginPath();ctx.moveTo(-2.4+dir*.6,6.6);ctx.quadraticCurveTo(dir*.8,6.55+look*1.7,2.7+dir*.5,6.5-look*.5);ctx.lineWidth=.85;ctx.strokeStyle='#4b3232';ctx.stroke();
   ctx.restore();ctx.restore();
  }
 }
 function actorPose(time){
  const soloA=travel(time,1.64,5.50),soloL=travel(time,2.38,5.38),both=travel(time,6.52,12.85);
  const a=274+292*soloA.p+754*both.p,l=lamhaMeetX+(lamhaStartX-lamhaMeetX)*(1-soloL.p)+754*both.p;
  const carry=ease(12.85,14.4,time),place=ease(14.55,16.05,time);
  return {a:lerp(lerp(a,l+2,ease(.56,1,carry)),screen.x,place),l:l+54*place,carry,place,joy:ease(5.58,7.85,time),
    turn:ease(5.36,6.12,time),soloA,soloL,both,
    distanceA:292*soloA.p+754*both.p,distanceL:(lamhaStartX-lamhaMeetX)*soloL.p+754*both.p};
 }
 function character(o){
  const {x,y,s,lamha,joy,pace,distance,seated,arm,carried}=o;
  const face=o.face===undefined?1:o.face, sign=face<0?-1:1;
  const sad=lamha?0:1-joy;
  const vivid=lamha?'#ff7467':color([149,128,157],[255,205,137],joy);
  const shaded=lamha?'#b7464f':color([99,83,119],[203,114,87],joy);
  const rim=lamha?'#ffd1a0':color([165,151,157],[255,239,178],joy);
  function limb(a,b,width,shade,highlight){
   stroke(a,b,width+1.3,'rgba(40,24,28,.61)');
   stroke(a,b,width,shade);
   if(highlight)stroke([a[0]-.20,a[1]],[b[0]-.20,b[1]],.62,rim);
  }
  const span=lerp(stride,49,sad);
  const z=distance/span*stride,phase=distance/span*Math.PI*2;
  const stepSize=lerp(.96,.54,sad)*pace;
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const bob=seated*7-pace*(1.1+(1-sad*.55)*Math.cos(phase*2));
  const headY=-61+bob+sad*7-(lamha?38:0);
  const headX=face*(sad*6+pace*1.7)+seated*4;
  if(!carried){ellipse(0,2,20+pace*3,3.8,'#21181988');ellipse(1,1,11+pace*3,2,'#19141991');}
  function leg(index){
   const f=index===0?-1:1,walk=foot(z,index),near=index===1;
   const shade=near?vivid:shaded;
   const a=[headX+f*6,headY+5];
   const ankle=[f*5+face*walk.x*stepSize+seated*14+(carried>.9?f*7:0),(carried>.9?-20:-2)+walk.y*stepSize-seated*2];
   const knee=joint(a,ankle,3+seated*8+(walk.planted?0:4)*pace,sign);
   limb(a,knee,near?2.9:2.4,shade,near);limb(knee,ankle,near?2.9:2.4,shade,near);
   ctx.save();ctx.translate(...ankle);ctx.rotate(walk.tilt*face*stepSize);
   stroke([-2*sign,0],[(3+5*Math.abs(face))*sign,0],near?2.8:2.35,shade);ctx.restore();
  }
  function armDraw(near){
   const side=(o.armSide??-1)*(near?1:-1),shade=near?vivid:shaded;
   const a=[headX+side*12,headY+4];
   const walk=foot(z,near?1:0);
   const swing=face*(-walk.x*.56)*stepSize*(1-.59*sad);
   const rest=[a[0]+side*5+swing+seated*10,headY+25-Math.abs(swing)*.20+sad*4-carried*16];
   const hand=arm&&near?[(arm[0]-x)/s,(arm[1]-y)/s]:rest;
   const elbow=joint(a,hand,near&&arm?3.5:2.2,-sign);
   limb(a,elbow,near?2.85:2.45,shade,near);limb(elbow,hand,near?2.85:2.45,shade,near);
   ellipse(hand[0],hand[1],near?2.45:1.75,near?2.35:1.75,shade);
  }
  armDraw(false);leg(0);leg(1);armDraw(true);
  ctx.translate(headX,headY);ctx.scale(.93,.99);
  ctx.rotate(face*sad*.19+seated*.09+Math.sin(phase)*pace*(lamha?.018:.023));
  if(lamha){
   glow(-3,0,52,'rgba(255,88,81,.32)');
   if(logo.complete&&logo.naturalWidth)ctx.drawImage(logo,-42,-23,84,33.5);
   else{ctx.font='800 30px EncounterArabic, Arial';ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#eb3e40';ctx.direction=LamhaLocale.isEnglish()?'ltr':'rtl';ctx.fillText(LamhaLocale.tr('لمحة'),0,-2);}
   // Warm pinlights in the two cut-out eyes; the original logo silhouette stays intact.
   ellipse(-36.4,-15.4,1.25,1.25,'#ffc1a8');ellipse(-28.9,-15.4,1.25,1.25,'#ffc1a8');
  } else {
   glow(0,-5,51,'rgba(255,156,102,'+joy*.46+')');
   ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';
   const label=o.interactive?LamhaLocale.tr('تفاعلي','Interactive'):LamhaLocale.tr('تقليدي','Static');
   ctx.direction=LamhaLocale.isEnglish()?'ltr':'rtl';
   const adInk=color([151,135,156],[255,225,169],joy);
   const line=(text,y,size)=>{
    ctx.font='800 '+size+'px EncounterArabic, Arial';
    ctx.fillStyle='rgba(20,13,27,.65)';ctx.fillText(text,1,y+2,74);
    ctx.lineJoin='round';ctx.lineWidth=1.55;ctx.strokeStyle='rgba(77,44,37,.62)';ctx.strokeText(text,0,y,74);
    ctx.fillStyle=adInk;ctx.fillText(text,0,y,74);
   };
   // Keep the entire two-line head above the stick-leg anchors.
   line(LamhaLocale.tr('إعلان','Ad'),-28,31);
   line(label,-6,LamhaLocale.isEnglish()?17:23);
   ctx.beginPath();ctx.arc(4,27,4,o.interactive?.20:Math.PI*1.14,o.interactive?Math.PI*.83:Math.PI*1.87);ctx.lineWidth=1.6;ctx.strokeStyle=color([145,119,145],[255,229,182],joy);ctx.stroke();
  }
  ctx.restore();
 }
 function playProps(s,time){
  const ally=s.stage!=='alley';
  const l=ally?lerp(lamhaMeetX,s.x+pairGap,sm(s.join)):lamhaMeetX;
  return {a:s.x,l,carry:0,place:0,joy:sm(s.join),turn:ally?sm(s.join):0,
    distanceA:s.distance*s.face,distanceL:(s.distance+37)*s.face,soloA:{speed:clamp(Math.abs(s.v)/(ally?165:72))},soloL:{speed:0},both:{speed:0}};
 }
 function stageObjects(s,time){
  for(const [i,o] of LamhaPlay.lights.entries()){
   if(s.mask&(1<<i))continue;
   const y=floor-o.h,beam='rgba(255,199,112,.25)';
   glow(o.x,y,27,beam);
   ctx.save();ctx.translate(o.x,y);ctx.rotate(Math.sin(time*2.7+i)*.22);
   path([[0,-10],[5,-3],[10,0],[5,4],[0,10],[-5,4],[-10,0],[-5,-3]],'#ffe0a3','#fff0c9',1);ctx.restore();
  }
  const enabled=s.x>=LamhaPlay.reach||s.stage==='finale'||s.stage==='end';
  const x=LamhaPlay.endX+10,y=floor-22;
  box(x-11,y-6,22,29,4,'#39243a','#ae6770');
  if(enabled)glow(x,y,30,'rgba(255,155,100,.46)');
  ellipse(x,y,5,5,enabled?'#ffd090':'#b26f7c');
 }
 function draw(time,s=null){
  const user=s&&s.stage!=='finale'&&s.stage!=='end';
  if(s&&!user)time=12.85+s.clip;
  const who=user?playProps(s,time):actorPose(time);
  if(s&&!user){const n=(s.launchX??1320)-1320;who.a+=n*(1-ease(12.85,13.4,time));who.l+=n*(1-ease(12.85,13.4,time));}
  const lit=user?0:ease(15.85,17.35,time), meet=user?sm(s.join):ease(5.36,5.72,time)*(1-ease(12.85,13.2,time));
  const move=who.soloA.speed,paired=who.both.speed;
  const dolly=user?0:ease(17.06,19.5,time);
  const idleX=user?who.a+(s.stage==='alley'?32:55):lerp(who.a+18,(who.a+who.l)/2,ease(3.0,5.3,time));
  const camX=lerp(idleX,screen.x,dolly),camY=lerp(user?296:276,screen.y,dolly);
  const isSmall=viewW/viewH<1.28;
  const base=(viewH/560)*(user?(isSmall?1.32:1.28):(isSmall?1.12:1.02)),zoom=lerp(base,Math.max(viewW/screen.w,viewH/screen.h)*1.19,dolly);
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#151323';ctx.fillRect(0,0,viewW,viewH);
  ctx.translate(viewW/2,viewH*(isSmall?.51:.50));ctx.scale(zoom,zoom);ctx.translate(-camX,-camY);
  const screenFocus=user?0:LamhaPlay.audienceScreenFocus(s?s.clip:time-12.85);
  const attention=Math.max(user?sm(s.join):ease(5.58,6.68,time),screenFocus);
  city(camX,lit,time,who.a,floor-61-(user?s.h:0),attention,s?s.bondAge:Math.max(0,time-5.22),zoom,screenFocus);
  if(s&&(!user||s.stage==="street"))stageObjects(s,time);
  const groundY=floor-(user?s.h:0);
  const lamhaY=groundY,armsY=groundY;
  const hand=[(who.a+who.l)*.5+(1-meet)*9,armsY-51+Math.sin(who.distanceA/stride*Math.PI*2)*paired*1.4];
  const joinL=meet>.04?[lerp(who.l-17,hand[0],meet),lerp(lamhaY-40,hand[1],meet)]:null;
  const joinA=meet>.04?[lerp(who.a+14,hand[0],meet),lerp(groundY-38,hand[1],meet)]:null;
  const aY=lerp(lerp(groundY,groundY-90,ease(0,.84,who.carry)),screen.y+89,who.place);
  const aScale=lerp(lerp(1,0.82,who.carry),1.0,who.place);
  ctx.save();ctx.globalAlpha=user?1:ease(2.15,3.0,time);
  if(who.carry>.08 && !joinL && who.place<.88){
   const f=ease(12.9,13.7,time);
   character({x:who.l,y:floor,s:1,lamha:true,joy:1,pace:0,distance:who.distanceL,seated:0,arm:[lerp(who.l-12,who.a-7,f),lerp(floor-43,aY-20,f)],carried:0});
   stroke([who.l+12,floor-64],[lerp(who.l+9,who.a+9,f),lerp(floor-46,aY-26,f)],2.8,'#ff7467',4);
  } else character({x:who.l,y:lamhaY,s:1,lamha:true,joy:1,pace:user?(s.stage==="street"&&s.ground?move:0):Math.max(paired,who.soloL.speed),distance:who.distanceL+13,face:user?(s.stage==="street"?s.face:2*who.turn-1):2*who.turn-1,seated:0,arm:joinL,carried:0});
  ctx.restore();
  ctx.save();ctx.globalAlpha=user?1:1-ease(15.56,16.03,time);
  const sit=user?(s.seated?1:1-ease(0,.27,s.age)):1-ease(.8,2.1,time);
  const interactive=s?s.join>=1:time>=5.72;
  character({x:who.a,y:aY-sit*17,s:aScale,lamha:false,interactive,joy:who.joy,pace:user?(s.ground?move:.36):Math.max(move,paired),distance:who.distanceA,seated:sit,face:user?s.face:1,arm:joinA,armSide:1,carried:who.carry});
  ctx.restore();
  if(meet>.02||lit>.02){
   const flare=user?(s.stage==='meet'?meet*.44:0):(ease(5.57,5.75,time)*(1-ease(5.9,7.7,time)))*.5;
   if(meet>.18)glow(hand[0],hand[1],65,'rgba(255,170,113,'+(.09*meet+flare)+')');
   for(let i=0;i<26;i++){
    const u=fract(time*(.19+hash(i+329)*.2)+hash(i+320));
    const radius=7+u*(lit>.18?187:75);
    const anchor=lit>.18?[screen.x,screen.y]:hand;
    const theta=hash(i+300)*Math.PI*2;
    const a=Math.sin(u*Math.PI)*Math.max(lit*.74,meet*.40);
    ellipse(anchor[0]+Math.cos(theta)*radius,anchor[1]+Math.sin(theta)*radius*.56-u*13,.55+hash(i+4)*1.8,.55+hash(i+4)*1.8,'rgba(255,207,146,'+a+')');
   }
  }
  ctx.setTransform(1,0,0,1,0,0);
  const vign=ctx.createRadialGradient(viewW*.5,viewH*.54,viewH*.24,viewW*.5,viewH*.54,Math.max(viewW*.62,viewH*.72));vign.addColorStop(0,'transparent');vign.addColorStop(1,'rgba(13,8,24,.52)');rect(0,0,viewW,viewH,vign);
  if(dolly>.82){ctx.globalAlpha=ease(.83,1,dolly);rect(0,0,viewW,viewH,'#dc373f');ctx.globalAlpha=1;}
 }
 function paint(){draw(t,state);}
 function resize(){const r=frame.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);viewW=Math.max(1,Math.round(r.width*d));viewH=Math.max(1,Math.round(r.height*d));if(c.width!==viewW||c.height!==viewH){c.width=viewW;c.height=viewH;}paint();}
 function setMode(v){mode=v;frame.dataset.mode=v;finish.hidden=v!=='end';pad.hidden=v!=='playing';hud.hidden=v!=='playing';skipRow.hidden=v==='end';}
 function updateHud(){
  const moving=state.stage==='street',near=state.x>=LamhaPlay.reach;
  const label=state.stage==='alley'?'مرّر الصفحة أو استخدم الأسهم للوصول إلى لمحة.':state.stage==='meet'?'التقى إعلان بلمحة.':near?'تابع التمرير أو اضغط E (ث) لتشغيل الشاشة.':'تابع السير مع لمحة نحو الشاشة الكبيرة.';
  const localized=LamhaLocale.tr(label);
  if(goal.textContent!==localized)goal.textContent=localized;
  $('action').disabled=!(moving&&near);
 }
 function scrollInstant(y){window.scrollTo({top:y,behavior:'instant'});}
 function blockScroll(e){if(lockY!==null&&e.cancelable)e.preventDefault();}
 function keepFinalePinned(){if(lockY!==null&&Math.abs(scrollY-lockY)>1)scrollInstant(lockY);}
 function lockFinale(){
  if(!stage||lockY!==null)return;
  const r=stage.getBoundingClientRect(),h=stage.firstElementChild.clientHeight||innerHeight;
  const startY=r.top+scrollY, min=startY+(reduced.matches?0:h*.25), max=startY+r.height-h-2;
  lockY=Math.max(min,Math.min(max,scrollY));
  document.documentElement.classList.add('encounter-scroll-locked');
  window.addEventListener('wheel',blockScroll,{passive:false});
  window.addEventListener('touchmove',blockScroll,{passive:false});
  window.addEventListener('scroll',keepFinalePinned,{passive:true});
  if(Math.abs(scrollY-lockY)>1)scrollInstant(lockY);
 }
 function unfreeze(){
  lockY=null;
  document.documentElement.classList.remove('encounter-scroll-locked');
  window.removeEventListener('wheel',blockScroll);
  window.removeEventListener('touchmove',blockScroll);
  window.removeEventListener('scroll',keepFinalePinned);
 }
 function showEnd(){
  fastForward=false;
  let top=null;
  if(stage){
   top=stage.getBoundingClientRect().top+scrollY;
   stage.setAttribute('data-complete','');
  }
  setMode('end');unfreeze();
  if(top!==null&&Math.abs(scrollY-top)>1)scrollInstant(top);
  paint();$('quote').focus({preventScroll:true});
 }
 function clearKeys(){
  for(const k of Object.keys(keys)){keys[k]=false;$(k).removeAttribute('data-held');}
 }
 function next(now){
  if(mode==='end'||mode==='ready')return;
  const dt=last?Math.min(.075,(now-last)/1000):0;last=now;
  const previousJoin=state.join, previousClip=state.clip;
  const data={...keys};if(dt>0)keys.action=false;
  for(let f=dt;f>0;){
   const rate=fastForward?LamhaPlay.fastForwardRate(state):1;
   const wall=Math.min(f,1/(120*rate)),n=wall*rate;
   LamhaPlay.step(state,n,fastForward?LamhaPlay.automaticInput:data);
   t+=n;f-=wall;data.action=false;
  }
  if(state.stage==='finale'&&mode!=='finale'){clearKeys();lockFinale();setMode('finale');if(reduced.matches)state.clip=6.75;}
  if(previousJoin<.8&&state.join>=.8)window.dispatchEvent(new Event('lamha-city-lights'));
  if(previousClip<3&&state.clip>=3)window.dispatchEvent(new Event('lamha-screen-lights'));
  if(state.stage==='end'){showEnd();return;}
  if(mode==='playing')updateHud();
  paint();raf=requestAnimationFrame(next);
 }
 function run(automatic=false){
  cancelAnimationFrame(raf);clearKeys();stopScrollWalk();fastForward=false;skip.disabled=false;skip.textContent=LamhaLocale.tr('تخطَّ اللعبة');state=LamhaPlay.create();t=0;last=0;
  if(stage?.hasAttribute('data-complete')){
   const top=stage.getBoundingClientRect().top+scrollY;
   stage.removeAttribute('data-complete');
   const h=stage.firstElementChild.clientHeight||innerHeight;
   scrollInstant(top+(reduced.matches?0:h*.25));
  }
  setMode('playing');updateHud();paint();
  if(!automatic||[document.body,document.documentElement,start].includes(document.activeElement))c.focus({preventScroll:true});
  if(!automatic&&!stage)frame.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  raf=requestAnimationFrame(next);
 }
 function keyboardInScope(event){
  const active=document.activeElement, target=event.target;
  const isEditing=el=>el?.isContentEditable||el?.closest?.('input, textarea, select, [role="textbox"], dialog[open]');
  if(isEditing(active)||isEditing(target))return false;
  const r=frame.getBoundingClientRect();
  if(!LamhaPlay.keyboardVisible(r.top,r.bottom,r.height,innerHeight,mode==='playing'))return false;
  return true;
 }
 c.addEventListener('pointerdown',()=>{if(mode==='playing')c.focus({preventScroll:true});});
 document.addEventListener('keydown',e=>{
  if(lockY!==null&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Spacebar'].includes(e.key)&&!(e.target===skip&&e.key===' '))e.preventDefault();
  if(fastForward||(mode!=='playing'&&mode!=='ready')||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const k=LamhaPlay.keyName(e);if(!k||!keyboardInScope(e))return;
  if(e.target?.tagName==='BUTTON'&&e.key===' ')return;
  if(mode==='ready'){
   if(k!=='left'&&k!=='right')return;
   run();
  }
  e.preventDefault();if(!e.repeat||k==='left'||k==='right'||k==='action')keys[k]=true;
 }, {capture:true});
 document.addEventListener('keyup',e=>{const k=LamhaPlay.keyName(e);if(k==='left'||k==='right')keys[k]=false;});
 for(const k of Object.keys(keys)){
  const b=$(k);
  b.addEventListener('pointerdown',e=>{if(fastForward||mode!=='playing'||b.disabled||e.button>0)return;e.preventDefault();b.setPointerCapture(e.pointerId);c.focus({preventScroll:true});keys[k]=true;b.setAttribute('data-held','');});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{if(k==='left'||k==='right')keys[k]=false;b.removeAttribute('data-held');});
  b.addEventListener('click',e=>{if((e.detail!==0&&k!=='action')||b.disabled)return;keys[k]=true;if(k==='left'||k==='right')setTimeout(()=>{keys[k]=false;},140);});
 }
 window.addEventListener('blur',()=>{clearKeys();stopScrollWalk();});
 window.addEventListener('pagehide',unfreeze);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();stopScrollWalk();last=0;}});
 start.addEventListener('click',()=>run());again.addEventListener('click',()=>run());
 skip.addEventListener('click',()=>{
  if(mode==='end'||fastForward)return;
  if(mode==='ready')run();
  clearKeys();stopScrollWalk();fastForward=true;
  skip.disabled=true;skip.textContent=LamhaLocale.tr('جارٍ تخطّي اللعبة…');
  lockFinale();c.focus({preventScroll:true});
 });
 function localizeGame(){
  skip.textContent=LamhaLocale.tr(skip.disabled?'جارٍ تخطّي اللعبة…':'تخطَّ اللعبة');
  if(mode==='playing')updateHud();
  else goal.textContent=LamhaLocale.tr('مرّر الصفحة أو استخدم الأسهم للوصول إلى لمحة.');
  paint();
 }
 window.addEventListener('lamha-language',localizeGame);
 setMode('ready');
 localizeGame();
 if(stage){
  let pending=0,wasPinned=false,touchY=null;
  function geometry(){
   const box=stage.getBoundingClientRect(),h=stage.firstElementChild.clientHeight||innerHeight;
   const pose=LamhaPlay.scrollStage(box.top,box.bottom,h,innerWidth<=740,reduced.matches);
   return {box,h,pose};
  }
  function playableScroll(e,dy){
   if(mode!=='playing'||lockY!==null||e.ctrlKey)return;
   if(dy < -.7){stopScrollWalk();lastForwardGesture=-Infinity;return;}
   if(dy<=.7)return;
   const {box,h,pose}=geometry();
   if(!pose.full||!pose.inView)return;
   lastForwardGesture=performance.now();
   if(!keys.left&&!keys.right)LamhaPlay.scrollInput(state,dy);
   // At the end of the pinned area, more wheel or touch input still walks the
   // character, rather than scrolling the unfinished game out of view.
   if(box.bottom<=h+36&&e.cancelable)e.preventDefault();
  }
  function syncExpansion(){
   pending=0;
   if(stage.hasAttribute('data-complete')){wasPinned=false;return;}
   const {box,h,pose}=geometry();
   stage.style.setProperty('--stage-scale',pose.scale.toFixed(5));
   stage.style.setProperty('--stage-round',pose.radius.toFixed(3)+'px');
   stage.toggleAttribute('data-full',pose.full);
   if(pose.full&&pose.inView&&mode==='ready')run(true);
   const hardFling=mode==='playing'&&wasPinned&&performance.now()-lastForwardGesture<650&&box.bottom<h;
   if(hardFling)scrollInstant(box.bottom+scrollY-h-3);
   else if(!pose.inView&&mode==='playing'){stopScrollWalk();clearKeys();}
   wasPinned=hardFling||(pose.full&&pose.inView);
  }
  function queueExpansion(){if(!pending)pending=requestAnimationFrame(syncExpansion);}
  window.addEventListener('wheel',e=>playableScroll(e,e.deltaY),{passive:false});
  window.addEventListener('touchstart',e=>{touchY=e.touches.length===1?e.touches[0].clientY:null;},{passive:true});
  window.addEventListener('touchmove',e=>{
   const y=e.touches.length===1?e.touches[0].clientY:null;
   if(y!==null&&touchY!==null)playableScroll(e,touchY-y);
   touchY=y;
  },{passive:false});
  for(const name of ['touchend','touchcancel'])window.addEventListener(name,()=>{touchY=null;stopScrollWalk();},{passive:true});
  window.addEventListener('scroll',queueExpansion,{passive:true});
  window.addEventListener('resize',queueExpansion,{passive:true});
  reduced.addEventListener('change',queueExpansion);
  queueExpansion();
 }
 const featureCanvas=document.querySelector('#feature-canvas'), featureCtx=featureCanvas&&featureCanvas.getContext('2d');
 if(featureCtx)window.LamhaEncounter={feature(progress){
  const old=ctx,w=viewW,h=viewH;
  try {ctx=featureCtx;viewW=featureCanvas.width;viewH=featureCanvas.height;draw(lerp(9.7,17,progress));}
  finally {ctx=old;viewW=w;viewH=h;}
 }};
 new ResizeObserver(resize).observe(frame);logo.addEventListener('load',paint);cityPhoto.addEventListener('load',paint);if(document.fonts)document.fonts.load('800 36px EncounterArabic').then(paint);resize();
})();
