'use strict';

const LamhaCity=(()=>{
 const W=960,H=540,world=1760,ground=454,roof=259,top=187;
 const doorX=235,ladderLeft=371,ladderRight=631,wheelX=876,hinge=1004,destination=1353,signX=1570;
 const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
 const toward=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a));
 const ease=a=>a*a*(3-2*a);
 function create(){
  return {x:112,y:ground,vx:0,vy:0,face:1,floor:true,climb:false,camera:0,time:0,walk:0,rule:'',ladder:0,door:0,link:false,cable:0,bridge:false,tilt:0,checkpoint:false,won:false,light:0,fx:[]};
 }
 const lx=s=>ladderLeft+(ladderRight-ladderLeft)*ease(s.ladder);
 function bridgeY(x){return roof+(top-roof)*(x-hinge)/(destination-hinge);}
 function near(s){
  if(s.won)return '';
  if(s.y>ground-90){
   const d=Math.abs(s.x-doorX),l=Math.abs(s.x-lx(s));
   if(d<70&&d<l)return 'door';
   if(l<78)return 'ladder';
  }
  if(Math.abs(s.y-roof)<40&&Math.abs(s.x-wheelX)<66)return 'wheel';
  if(Math.abs(s.y-top)<45&&Math.abs(s.x-signX)<75)return 'sign';
  return '';
 }
 function burst(s,x,y,tone='#ffc5a2',size=10){
  for(let i=0;i<size;i++){const a=i*2.39+s.time;const v=48+i%4*24;s.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-43,life:.36+i%3*.15,age:0,tone});}
 }
 function interact(s,id=near(s)){
  if(s.won||!id||id!==near(s))return '';
  burst(s,s.x,s.y-47,'#ffa487',12);
  if(id==='door'){s.rule=s.rule==='door'?'':'door';return s.rule==='door'?'door':'unbound';}
  if(id==='ladder'){
   if(s.rule==='ladder'&&s.ladder>.95)return 'climb';
   s.rule='ladder';return 'ladder';
  }
  if(id==='wheel'){
   if(!s.link){s.link=true;return 'linked';}
   if(s.cable<.58)return 'connecting';
   s.bridge=true;return 'bridge';
  }
  if(id==='sign'&&s.bridge){s.won=true;return 'won';}
  return '';
 }
 function surfaces(s,x){
  const a=[];
  if(x>=0&&x<=1008)a.push(ground);
  if(x>=604&&x<=hinge+5)a.push(roof);
  if(s.tilt>.97&&x>=hinge-8&&x<=destination+12)a.push(bridgeY(clamp(x,hinge,destination)));
  if(x>=destination-6&&x<=world)a.push(top);
  return a.sort((a,b)=>a-b);
 }
 function tick(s,dt,k={}){
  dt=clamp(dt,0,.033);
  s.time+=dt;
  s.door=toward(s.door,s.rule==='door'?1:0,dt*1.9);
  s.ladder=toward(s.ladder,s.rule==='ladder'?1:0,dt*.94);
  s.cable=toward(s.cable,s.link?1:0,dt*1.8);
  s.tilt=toward(s.tilt,s.bridge?1:0,dt*.94);
  s.light=toward(s.light,s.won?1:0,dt*.67);
  for(const p of s.fx){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=175*dt;}
  s.fx=s.fx.filter(p=>p.age<p.life);
  if(s.won)return '';
  const dx=Number(!!k.right)-Number(!!k.left),dy=Number(!!k.down)-Number(!!k.up);
  if(dx)s.face=dx;
  const nearLadder=Math.abs(s.x-lx(s))<54&&s.y>=roof-2&&s.y<=ground+3;
  if(k.up&&nearLadder&&s.ladder>.93&&s.y>roof+1){s.climb=true;s.vy=0;s.floor=false;}
  if(s.climb){
   if(k.jump){s.climb=false;s.vy=-270;k={...k,jump:false};}
   else{
    s.x=toward(s.x,lx(s),dt*250);
    s.y=clamp(s.y+dy*dt*173,roof,ground);
    s.walk+=Math.abs(dy)*dt*11;
    if(s.y<=roof+.1){s.climb=false;s.y=roof;s.floor=true;s.checkpoint=true;s.vy=0;return 'roof';}
    if(s.y>=ground-.1&&dy>0){s.climb=false;s.floor=true;s.vy=0;}
    return '';
   }
  }
  s.vx=toward(s.vx,dx*249,dt*(dx?1870:2280));
  const oldX=s.x,oldY=s.y;
  const wasFloor=s.floor;
  s.x=clamp(s.x+s.vx*dt,27,world-27);
  // Roof façades are solid on their exposed exterior edge, not a way to jump up underneath.
  if(oldX<596&&s.x>=596&&s.y>roof+5&&s.y<ground-68){s.x=596;s.vx=0;}
  if(s.floor&&k.jump){s.vy=-438;s.floor=false;burst(s,s.x,s.y,'#a88a79',6);}
  if(!k.jump&&wasFloor&&s.floor){
   const oldS=surfaces(s,oldX).find(v=>Math.abs(v-oldY)<3.5);
   const newS=surfaces(s,s.x).find(v=>oldS!==undefined&&Math.abs(v-oldS)<7);
   if(newS!==undefined){s.y=newS;s.vy=0;s.walk+=Math.abs(s.vx)*dt*.037;return '';}
  }
  s.vy+=1170*dt;
  s.y+=s.vy*dt;
  s.floor=false;
  if(s.vy>=0){
   const surface=surfaces(s,s.x).find(v=>oldY<=v+4&&s.y>=v);
   if(surface!==undefined){
    const landing=s.vy>280;
    s.y=surface;s.vy=0;s.floor=true;
    if(landing)burst(s,s.x,s.y,'#a48279',5);
    if(surface===roof&&!s.checkpoint){s.checkpoint=true;return 'roof';}
   }
  }
  if(s.y>H+65){
   s.x=s.checkpoint?wheelX-68:112;s.y=s.checkpoint?roof:ground;s.vx=0;s.vy=0;s.floor=true;s.climb=false;
   return 'fall';
  }
  return '';
 }

 function render(canvas,logo){
  const c=canvas.getContext('2d',{alpha:false});
  const scale=canvas.width/W;
  const colors=['#5e3a4b','#422c3d','#382635','#251d2c'];
  const rng=n=>{const a=Math.sin(n*127.1+317.8)*43758.5453;return a-Math.floor(a);};
  const towers=colors.map((_,j)=>Array.from({length:42},(_,i)=>({x:i*68+(j%2)*37,y:145+rng(i+43*j)*154+j*33,w:34+rng(i+12*j)*56,type:Math.floor(rng(i+17*j)*5),seed:i+j*67})));
  function r(x,y,w,h,fill,rad=0){
   c.fillStyle=fill;if(rad){c.beginPath();c.roundRect(x,y,w,h,rad);c.fill();}else c.fillRect(x,y,w,h);
  }
  function l(points,color,width=1,closed=false){
   c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));if(closed)c.closePath();c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function p(points,fill){c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(q=>c.lineTo(...q));c.closePath();c.fillStyle=fill;c.fill();}
  function dot(x,y,a,fill){c.beginPath();c.arc(x,y,a,0,Math.PI*2);c.fillStyle=fill;c.fill();}
  function ring(x,y,r,stroke,w=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
  function arch(x,y,w,h,base){
   c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w*.5);c.quadraticCurveTo(x,y,x+w/2,y);c.quadraticCurveTo(x+w,y,x+w,y+w*.5);c.lineTo(x+w,y+h);c.closePath();c.fillStyle=base;c.fill();
  }
  function glow(x,y,r,center,edge='#e84b6500'){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,center);g.addColorStop(1,edge);rFill(x-r,y-r,r*2,r*2,g);
  }
  function rFill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  const sky=c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#1c1729');sky.addColorStop(.51,'#623d50');sky.addColorStop(.78,'#b16e66');sky.addColorStop(1,'#563341');
  const stone=c.createLinearGradient(0,166,0,530);stone.addColorStop(0,'#66505a');stone.addColorStop(1,'#2c222e');
  const groundShade=c.createLinearGradient(0,447,0,540);groundShade.addColorStop(0,'#362a32');groundShade.addColorStop(1,'#140f19');
  function skyline(cam,s){
   r(0,0,W,H,sky);
   glow(647-cam*.095,210,310,'#db876166','#d56a5400');
   const moon=646-cam*.095;
   dot(moon,150,55,'#df9f8d');
   c.save();c.beginPath();c.arc(moon,150,55,0,Math.PI*2);c.clip();
   for(let j=0;j<7;j++)r(moon-55,153+j*7,110,1.3,'#894d6040');c.restore();
   for(let i=0;i<80;i++){const x=((rng(i+716)*1410-cam*.12)%1010+1010)%1010,y=42+rng(i+518)*370;dot(x,y,.4+rng(i+161)*1.1,'#fdcbb069');}
   colors.forEach((col,j)=>{
    c.save();c.translate(-cam*(.12+j*.1),0);
    for(const b of towers[j]){
     if(b.x>cam*(.12+j*.1)+W+55)break;
     const baseX=b.x,baseY=b.y,newW=b.w;
     r(baseX,baseY,newW,500-baseY,col);
     if(b.type===0)r(baseX+8,baseY-11,newW-16,15,col);
     if(b.type===1){r(baseX+newW*.36,baseY-12,9,15,col);l([[baseX+newW*.4,baseY-12],[baseX+newW*.4,baseY-36]],col,2);}
     if(b.type===2)p([[baseX+4,baseY],[baseX+newW-6,baseY],[baseX+newW-18,baseY-18],[baseX+14,baseY-18]],col);
     if(b.type===3)arch(baseX+6,baseY-23,newW-12,43,col);
     if(j>0)for(let y=baseY+19;y<Math.min(425,baseY+170);y+=21)for(let x=baseX+10;x<baseX+newW-8;x+=13){
      const on=rng(b.seed+x+y)>.93-j*.025-.49*s.light;
      r(x,y,3.8,7.8,on?(s.won?'#ffc391b6':'#cc8d816b'):'#1a142451',1);
     }
    }
    c.restore();
   });
  }
  function windowAt(x,y,w,h,lit,small=false){
   arch(x-3,y-4,w+6,h+7,'#98747b65');arch(x,y,w,h,lit?'#e4a178':'#211b29');
   c.save();c.globalAlpha=.44;l([[x+w*.5,y+6],[x+w*.5,y+h]],lit?'#662c32':'#95737c',1.8);l([[x,y+h*.63],[x+w,y+h*.63]],lit?'#662c32':'#95737c',1.8);c.restore();
   r(x-5,y+h,w+10,small?4:6,'#ad8e897e',2);
  }
  function facade(x,y,w,h,s,kind=0){
   r(x,y,w,h,stone);
   p([[x,y],[x+w,y],[x+w,y+15],[x+13,y+15],[x+13,y+h],[x,y+h]],'#8f72734d');
   r(x+w-16,y,16,h,'#20192390');
   for(let h1=y+42;h1<y+h;h1+=34){
    l([[x+2,h1],[x+w-15,h1]],'#201a294e',1);
    for(let x1=x+18+((Math.floor(h1/34)%2)*23);x1<x+w-20;x1+=47)l([[x1,h1],[x1,h1+33]],'#221a293d');
   }
   for(let x1=x+38,i=0;x1+w*.03<x+w-32;x1+=84,i++){
    if(kind===1&&i===0)continue;
    windowAt(x1,y+64,34,56,(s.won&&i%3!==1)||i===3);
    if(y+190<444)windowAt(x1+2,y+148,30,51,s.won||i===1,true);
   }
   r(x-7,y-4,w+13,9,'#a17a7b',3);
   r(x-3,y+5,w+8,8,'#2d2130');
   for(let x1=x+5;x1<x+w-10;x1+=43)l([[x1,y+6],[x1,y+11]],'#a98884',1.2);
  }
  function lamp(x,y,lit){
   l([[x,y],[x,y-93],[x+11,y-104],[x+30,y-104]],'#40303d',4);
   p([[x+20,y-108],[x+39,y-108],[x+35,y-98],[x+24,y-98]],lit?'#eeb68d':'#7b5863');
   if(lit)glow(x+30,y-99,67,'#ffc39948','#ffb18a00');
   dot(x+30,y-99,3,lit?'#ffdab2':'#846273');
  }
  function cable(x1,y1,x2,y2,stroke,w=1){
   c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,Math.max(y1,y2)+35,x2,y2);c.strokeStyle=stroke;c.lineWidth=w;c.stroke();
  }
  function roofProps(s){
   r(687,222,72,37,'#372735',3);r(687,222,72,5,'#c29b94',2);
   for(let i=0;i<5;i++)l([[695+i*11,233],[695+i*11,251]],'#79606a',2);
   r(936,214,21,45,'#332732',3);r(932,213,29,6,'#88636e',2);
   for(let i=0;i<7;i++)l([[715+i*26,roof],[715+i*26,roof-29]],'#4d3845',1.7);
   l([[712,roof-29],[893,roof-29]],'#4d3845',2);
   cable(733,217,861,217,'#9b616f');
   r(854,roof-51,43,51,'#251d29',4);r(859,roof-44,32,41,'#6a4b55',3);
   c.save();c.translate(wheelX,roof-45);c.rotate(ease(s.tilt)*2.8);
   ring(0,0,25,s.link?'#ffaf92':'#c99984',4);ring(0,0,19,'#392c34',3);
   for(let i=0;i<4;i++){c.rotate(Math.PI*.5);l([[0,0],[0,20]],s.link?'#ef9b7f':'#a48078',2.4);}
   dot(0,0,5,'#e6907e');c.restore();
   l([[wheelX,roof-10],[934,roof-10],[969,roof-27],[hinge,roof-27]],'#2a1e2b',3);
   if(s.cable>0){
    c.save();c.beginPath();c.rect(wheelX,roof-30,(hinge-wheelX+12)*ease(s.cable),32);c.clip();
    l([[wheelX,roof-10],[934,roof-10],[969,roof-27],[hinge,roof-27]],'#f38c72',3);c.restore();
   }
   const endX=destination-hinge+9,angle=(-1.36)*(1-ease(s.tilt))+Math.atan2(top-roof,endX)*ease(s.tilt),length=Math.hypot(endX,roof-top);
   c.save();c.translate(hinge,roof);c.rotate(angle);
   r(0,-5,length,23,'#392b38',4);r(0,-5,length,7,s.bridge?'#d59a88':'#957377',3);
   for(let i=9;i<length-9;i+=24){l([[i,2],[i+12,14],[i+25,2]],s.bridge?'#a16e72':'#6d535f',1.7);}
   l([[4,-6],[length-3,-6]],'#f2b29a85',1.5);c.restore();
   dot(hinge,roof,15,'#2b2230');ring(hinge,roof,12,'#cb9786',3);dot(hinge,roof,5,s.link?'#f1987e':'#80616d');
  }
  function sign(s){
   const x=signX-100,y=top-134;
   if(s.light>0)glow(signX,y+52,180,'rgba(239,82,74,'+s.light*.45+')');
   for(const a of [x+17,x+182]){r(a,y+83,7,52,'#372a38');l([[a,y+122],[a+22,y+95]],'#5d424e',2);}
   r(x,y,200,94,'#211926',8);r(x+6,y+6,188,82,s.won?'#65323b':'#302332',5);r(x+11,y+10,178,4,s.won?'#fb9581':'#927476',2);
   if(logo.complete&&logo.naturalWidth){
    c.save();c.globalAlpha=.32+.68*s.light;
    if(s.won){c.shadowColor='#ff6a68';c.shadowBlur=18*s.light;}
    c.drawImage(logo,x+43,y+23,114,45);c.restore();
   }
   if(s.won)for(let j=0;j<20;j++){const h=rng(j+31);dot(x+11+j*9.3,y+85,1.2,'#ffb49a');if(h>.7)dot(x+11+j*9.3,y+10,1.5,'#ffb49a');}
  }
  function character(s){
   const speed=Math.min(1,Math.abs(s.vx)/215),stride=Math.sin(s.walk)*(s.climb?6:8*speed),sway=s.floor?Math.abs(stride)*.35:0;
   c.save();c.translate(s.x,s.y);c.scale(s.face,1);
   c.fillStyle='#160f1d83';c.beginPath();c.ellipse(1,2,23,5,0,0,2*Math.PI);if(s.floor)c.fill();
   c.translate(0,-sway);
   l([[-7,-23],[-9+stride*.7,-11],[-8+stride,-2]],'#231a28',8);
   l([[8,-24],[9-stride*.5,-12],[9-stride,-2]],'#301f2d',8);
   r(-12+stride,-6,16,6,'#e5a892',2);r(5-stride,-6,15,6,'#e5a892',2);
   c.beginPath();c.moveTo(6,-53);c.quadraticCurveTo(-15,-53,-22,-29);c.quadraticCurveTo(-28-speed*14,-19+Math.sin(s.time*11)*4,13,-21);c.lineTo(15,-43);c.closePath();c.fillStyle='#a73148';c.fill();
   c.beginPath();c.moveTo(7,-53);c.quadraticCurveTo(-3,-48,-10,-40);c.lineTo(-14,-27);c.quadraticCurveTo(5,-26,15,-32);c.lineTo(15,-41);c.closePath();c.fillStyle='#e65d64';c.fill();
   l([[-4,-53],[-12,-48],[-31-speed*13,-50+Math.sin(s.time*8)*3]],'#eb8279',4);
   l([[13,-39],[18+(s.climb?7:0),s.climb?-50:-25]],'#4b293a',5);dot(18+(s.climb?7:0),s.climb?-50:-25,3.4,'#ffcbb2');
   c.beginPath();c.moveTo(-15,-53);c.quadraticCurveTo(-15,-73,0,-75);c.quadraticCurveTo(19,-73,17,-52);c.lineTo(2,-48);c.closePath();c.fillStyle='#ed766e';c.fill();
   r(-2,-66,18,11,'#3b2535',5);dot(10,-61,2.4,'#ffe8cd');
   l([[-12,-60],[-8,-67],[2,-71]],'#ffac8f',1.4);
   c.restore();
  }
  function cue(x,y,selected){
   if(selected)glow(x,y,32,'#ff80615e');
   ring(x,y,selected?14:7,selected?'#ffd3ab':'#b77d78c9',1.4);
   dot(x,y,selected?3.5:2.6,selected?'#ffd6b2':'#d19182');
  }
  function frame(s,quiet=false,preview=false){
   c.setTransform(scale,0,0,scale,0,0);c.lineJoin='round';c.lineCap='round';
   const cam=preview?0:s.camera;
   skyline(cam,s);
   c.save();c.translate(-cam,0);
   // Cairo-inspired alleys and rooftop terraces, lit from the mauve horizon.
   facade(-52,235,174,225,s);
   facade(147,272,168,190,s);
   facade(603,roof,406,279,s,1);
   facade(destination-1,top,410,364,s);
   r(303,353,300,109,'#42303a');r(302,350,301,7,'#8e6873');
   for(let i=0;i<5;i++)l([[307,373+i*17],[599,373+i*17]],'#241a2960');
   for(const a of [329,478,531])windowAt(a,379,24,39,s.won,true);
   arch(192,336,83,ground-333,'#9b6c71');arch(197,341,72,ground-340,'#211823');
   c.save();c.beginPath();c.rect(198,338,70,117);c.clip();
   const shift=68*ease(s.door);arch(198+shift,343,70,114,'#55323c');
   for(let i=0;i<5;i++)l([[205+i*12+shift,354],[205+i*12+shift,452]],'#8c5657',1.8);
   dot(253+shift,409,3,'#e7a784');c.restore();
   lamp(157,ground,s.won);lamp(550,ground,s.won);lamp(1468,top,s.won);
   cable(120,276,310,315,'#b57b76aa');cable(308,315,603,307,'#b57b7685');
   for(let i=0;i<6;i++)dot(153+i*26,302+i*3,2,s.won?'#ffbd91':'#6d4c59');
   r(0,ground,1009,H-ground,groundShade);
   for(let y=ground+18;y<H;y+=22){l([[0,y],[1007,y]],'#755c5e40');for(let x=9+(y%3)*17;x<1007;x+=44)l([[x,y],[x+10,y+20]],'#765d5e36');}
   r(0,ground-4,1009,6,'#be9285',2);r(319,ground-15,44,12,'#644754',3);
   r(575,ground-30,20,29,'#5d414c',2);l([[575,435],[595,435]],'#3b2a34',3);
   // Steps and rails under the sliding ladder.
   l([[345,ground-3],[651,ground-3]],'#ad7e76',2.5);
   l([[348,ground+3],[650,ground+3]],'#54424a',2);
   const x=lx(s);
   l([[x-18,ground-5],[x-18,roof+7]],'#362532',8);l([[x+17,ground-5],[x+17,roof+7]],'#362532',8);
   l([[x-18,ground-5],[x-18,roof+7]],s.rule==='ladder'?'#ffae84':'#c29083',3.3);
   l([[x+17,ground-5],[x+17,roof+7]],s.rule==='ladder'?'#e48473':'#a67878',3.3);
   for(let y=roof+22;y<ground;y+=19)l([[x-17,y],[x+17,y]],'#b98979',3.4);
   r(x-27,ground-7,54,9,'#332631',3);
   if(s.ladder>.96){r(596,roof-4,66,8,'#c9a095',3);arch(606,roof-52,42,49,'#31212c');r(603,roof-5,49,6,'#bc918a',2);}
   roofProps(s);sign(s);
   const id=near(s);
   if(!s.checkpoint){cue(doorX,327,id==='door');cue(x,roof+32,id==='ladder'||s.rule==='ladder');}
   if(s.checkpoint){cue(wheelX,roof-82,id==='wheel');cue(signX,top-146,id==='sign'||s.won);}
   if(!quiet)for(const fx of s.fx){c.globalAlpha=clamp(1-fx.age/fx.life,0,1);dot(fx.x,fx.y,2.3,fx.tone);}
   c.globalAlpha=1;
   character(s);c.restore();
   const fog=c.createLinearGradient(0,H-80,0,H);fog.addColorStop(0,'#160d1700');fog.addColorStop(1,'#140e1896');
   r(0,H-80,W,80,fog);
   const tint=c.createRadialGradient(W/2,H*.43,W*.29,W/2,H*.53,W*.68);tint.addColorStop(0,'#1a102200');tint.addColorStop(1,'#150e1c75');r(0,0,W,H,tint);
  }
  return frame;
 }

 function mount(root){
  if(!root)return;
  const get=id=>root.querySelector('#city-'+id),canvas=get('canvas'),cover=get('cover'),hud=get('hud'),help=get('help'),ending=get('ending');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),logo=new Image();logo.src='logo.svg';
  let s=create(),mode='ready',raf=0,last=null,jump=false,activeUse='',settle=0,keys=new Set(),held=new Map(),paused=false;
  let frame;try{frame=render(canvas,logo);}catch{}
  const controls={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'jump',KeyE:'use',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Enter:'use'};
  const hints={door:'الباب فتح، بس وراه حيط. جرّب لمستك عالسلّم.',unbound:'رجعت لمستك. جرّبها مع شي تاني.',ladder:'السلّم عم يزحلق للشباك. امشِ لعنده واطلع لفوق.',climb:'اطلع عالسلّم بسهم لفوق أو زر «تسلّق».',roof:'وصلت للسطح. فتّش عالعجلة مشان تعبر.',linked:'وصلت العجلة بالجسر. تفاعل معها مرة تانية لتدوّرها.',connecting:'عم تكتمل الوصلة…',bridge:'الجسر عم ينزل. اعبره ولمّس اللافتة.',fall:'رجعت لآخر مكان آمن. استنّى الجسر ينزل قبل ما تعبر.',won:'المدينة ردّت.'};
  const nearHints={door:'تفاعل مع الباب لتجرّب لمستك.',ladder:'تفاعل مع السلّم ليصير بيتحرّك.',wheel:'تفاعل مع العجلة.',sign:'تفاعل مع اللافتة لتشغّلها.'};
  const label=get('hint'),objective=get('objective'),progress=get('progress');
  function show(next){
   mode=next;root.dataset.state=next;cover.hidden=next!=='ready';hud.hidden=next!=='active';help.hidden=next!=='active';ending.hidden=next!=='won';get('reset').hidden=next!=='active';
  }
  function hint(value){
   if(label.textContent!==value)label.textContent=value;
  }
  function apply(event){
   if(!event)return;
   hint(hints[event]);
   if(event==='roof')objective.textContent='حرّك الجسر لتوصل للّافتة';
   if(event==='bridge')objective.textContent='اعبر الجسر وشغّل اللافتة';
   progress.dataset.progress=s.won?'3':s.bridge?'2':s.checkpoint?'1':'0';
   if(event==='won'){clearInput();settle=motion.matches?.12:1.55;}
  }
  function clearInput(){keys.clear();held.clear();jump=false;}
  function use(){if(mode==='active'&&!s.won)apply(interact(s));}
  function direct(name){
   if(name==='jump')jump=true;
   else if(name==='use')use();
  }
  function cycle(t){
   raf=0;if(mode!=='active'||paused)return;
   const dt=last===null?1/60:clamp((t-last)/1000,0,.033);last=t;
   const input={jump};jump=false;
   for(const key of keys)input[key]=true;
   for(const key of held.values())input[key]=true;
   const priorTilt=s.tilt,before=near(s),event=tick(s,dt,input);
   apply(event);
   const after=near(s);
   if(!event&&after&&after!==activeUse&&after!==before&&nearHints[after]&&!(after==='wheel'&&s.bridge))hint(nearHints[after]);
   if(!event&&s.bridge&&priorTilt<.99&&s.tilt>=.99)hint('الجسر صار جاهز. امشِ لعند لافتة لمحة.');
   activeUse=after;
   const aim=clamp(s.x-W*.45,0,world-W);
   s.camera+= (aim-s.camera)*(motion.matches?1:1-Math.exp(-dt*5.6));
   frame(s,motion.matches);
   if(s.won){settle-=dt;if(settle<=0){
    show('won');get('finish-title').focus({preventScroll:true});return;
   }}
   raf=requestAnimationFrame(cycle);
  }
  function begin(){
   if(raf)cancelAnimationFrame(raf);raf=0;last=null;s=create();settle=0;activeUse='';paused=document.hidden;
   clearInput();hint('قرّب من الباب أو السلّم وجرّب لمستك.');objective.textContent='وصل لسطح المبنى';progress.dataset.progress='0';show('active');
   if(!window.matchMedia('(pointer:coarse)').matches)canvas.focus({preventScroll:true});
   frame(s,motion.matches);if(!paused)raf=requestAnimationFrame(cycle);
  }
  canvas.addEventListener('keydown',e=>{
   const name=controls[e.code];if(!name||mode!=='active')return;
   e.preventDefault();
   if(name==='use'||name==='jump'){if(!e.repeat)direct(name);}
   else keys.add(name);
  });
  window.addEventListener('keyup',e=>keys.delete(controls[e.code]));
  canvas.addEventListener('blur',()=>keys.clear());
  for(const b of root.querySelectorAll('[data-city-key]')){
   const name=b.dataset.cityKey;
   b.addEventListener('pointerdown',e=>{
    if(mode!=='active'||e.button!==0)return;e.preventDefault();
    b.setPointerCapture(e.pointerId);
    if(name==='use'||name==='jump')direct(name);else held.set(e.pointerId,name);
   });
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>held.delete(e.pointerId));
   b.addEventListener('click',e=>{if(e.detail===0&&(name==='jump'||name==='use'))direct(name);});
  }
  document.addEventListener('visibilitychange',()=>{
   paused=document.hidden;clearInput();last=null;
   if(paused&&raf){cancelAnimationFrame(raf);raf=0;}
   if(!paused&&mode==='active'&&!raf)raf=requestAnimationFrame(cycle);
  });
  get('reset').addEventListener('click',begin);
  get('again').addEventListener('click',begin);
  show('ready');
  if(frame){get('start').disabled=false;get('start').addEventListener('click',begin);frame(s,motion.matches,true);logo.addEventListener('load',()=>{if(mode==='ready')frame(s,motion.matches,true);});}
 }
 return {create,tick,near,interact,surfaces,lx,render,mount};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaCity;
else LamhaCity.mount(document.querySelector('#city-game'));
