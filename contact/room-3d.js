import * as T from './vendor/three.module.min.js';
import {finishes,finishTone,finishGrain,glassVertexShader,glassFragmentShader,sunPenumbra,windowOptics,windowBounce,reflectionVertexShader,reflectionFragmentShader} from './room-look.mjs?v=soft-charcoal';

import {backDepth,chairProfile,chairPanelSample,meshSwatch,meshCoverage} from './room-chair.mjs?v=dense-mesh';

const art = document.querySelector('#meeting-art');
const visual = document.querySelector('.meeting-visual');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const roundedMeshes = new Map();

// Build continuous curves and matching normals, including where box faces meet.
function roundedGeometry(w,h,d,r,segments){
  const key=[w,h,d,r,segments].join(':');
  if(roundedMeshes.has(key))return roundedMeshes.get(key);
  const g=new T.BoxGeometry(1,1,1,segments,segments,segments);
  const p=g.attributes.position,n=g.attributes.normal;
  const halfStep=.5/segments, half=[w/2,h/2,d/2];
  const radii=[Math.min(w*.24,r*1.5),Math.min(h*.24,r*1.5),Math.min(d*.47,r)];
  const v=new T.Vector3(),shade=new T.Vector3(),eps=1e-6;
  for(let i=0;i<p.count;i++){
    const px=p.getX(i),py=p.getY(i),pz=p.getZ(i);
    const sx=Math.sign(px),sy=Math.sign(py),sz=Math.sign(pz);
    v.set(sx*Math.max(0,Math.abs(px)-halfStep-eps),sy*Math.max(0,Math.abs(py)-halfStep-eps),sz*Math.max(0,Math.abs(pz)-halfStep-eps)).normalize();
    p.setXYZ(i,sx*(half[0]-radii[0])+v.x*radii[0],sy*(half[1]-radii[1])+v.y*radii[1],sz*(half[2]-radii[2])+v.z*radii[2]);
    shade.set(v.x/radii[0],v.y/radii[1],v.z/radii[2]).normalize();
    n.setXYZ(i,shade.x,shade.y,shade.z);
  }
  g.userData.smoothLighting=true;
  roundedMeshes.set(key,g);
  return g;
}

function buildRoom() {
  const gpuCanvas=document.createElement('canvas');
  const gpu=gpuCanvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'default'});
  const renderer = gpu ? new T.WebGLRenderer({canvas:gpuCanvas,context:gpu,alpha:true,antialias:true}) : makeSoftwareRenderer();
  if(gpu){
    renderer.setClearColor(0,0);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.43;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
  }
  const canvas=renderer.domElement;
  canvas.className='meeting-room-canvas';
  canvas.setAttribute('aria-hidden','true');

  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(39,1,.10,60);
  // A slightly top-down three-quarter view; keep the walk camera at its old eye height.
  const restingAngle=.47,restingTilt=.205,walkEyeTilt=.092;
  const ORBIT_RADIUS=6.15,WALK_FOV=80,WALK_SPEED=1.32;
  const target=new T.Vector3(0,1.58,-.40);
  const material=(color,roughness=.74,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const plain=color=>new T.MeshBasicMaterial({color});
  function makeFinish(name,roughness=.92){
    const sheet=document.createElement('canvas');
    const {rgb,size=[768,512]}=finishes[name];
    [sheet.width,sheet.height]=size;
    const context=sheet.getContext('2d'),image=context.createImageData(sheet.width,sheet.height);
    for(let y=0;y<sheet.height;y++)for(let x=0;x<sheet.width;x++){
      const index=(y*sheet.width+x)*4,strength=finishTone(name,x/(sheet.width-1),1-y/(sheet.height-1),x,y);
      image.data[index]=rgb[0]+strength;
      image.data[index+1]=rgb[1]+strength*.94;
      image.data[index+2]=rgb[2]+strength*.84;
      image.data[index+3]=255;
    }
    context.putImageData(image,0,0);
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=material(0xffffff,roughness);mat.map=map;return mat;
  }
  const charcoal=makeFinish('plaster'),sidewall=makeFinish('side'),edges=material(0x756b60),floor=makeFinish('stone',.52);
  const frame=material(0x202327,.58), metal=material(0x3c4041,.48,.30);
  const piping=material(0x484b4a,.76), topWood=material(0xffffff,.41);
  const trim=material(0xad5357,.39,.2), screen=material(0x17141e,.32,.12), baseBlack=material(0x18151a,.72);

  function mesh(geo,mat,parent,x,y,z, shadows=true){
    const o=new T.Mesh(geo,mat);
    o.position.set(x,y,z);o.castShadow=shadows;o.receiveShadow=true;parent.add(o);return o;
  }
  // Optional surface-only highlight: failure cannot replace the main render.
  function windowReflection(base,strength){
    base.material.userData.windowReflection=strength;
    if(!gpu)return;
    const a=windowOptics;
    const gloss=new T.ShaderMaterial({
      vertexShader:reflectionVertexShader,fragmentShader:reflectionFragmentShader,
      uniforms:{aperture:{value:new T.Vector3(a.x,a.y,a.z)},
        opening:{value:new T.Vector2(a.halfHeight,a.halfWidth)},softness:{value:a.softness},strength:{value:strength}},
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false
    });
    base.add(new T.Mesh(base.geometry,gloss));
  }
  function box(parent,mat,x,y,z,w,h,d,shadows=true){
    const cuts=n=>n>3.9?Math.ceil(n/.67):1;
    const geometry=new T.BoxGeometry(w,h,d,cuts(w),cuts(h),cuts(d));
    if(w>3.9||h>3.9||d>3.9)geometry.userData.smoothLighting=true;
    return mesh(geometry,mat,parent,x,y,z,shadows);
  }
  function polished(parent,mat,x,y,z,w,h,d,r=.055){
    return mesh(roundedGeometry(w,h,d,r,Math.max(w,h,d)>2.35?9:5),mat,parent,x,y,z);
  }
  function cylinder(parent,mat,x,y,z,top,bottom,height,segments=16){
    const geometry=new T.CylinderGeometry(top,bottom,height,segments);
    geometry.userData.smoothLighting=true;
    return mesh(geometry,mat,parent,x,y,z);
  }
  function bar(parent,mat,a,b,r=.024){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().add(B).multiplyScalar(.5);
    const o=cylinder(parent,mat,mid.x,mid.y,mid.z,r,r,A.distanceTo(B),12);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o;
  }
  function group(parent,x,y,z,rotation=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);return g;}

  // Parametric surfaces with continuously shaded normals for fabric and foliage.
  function surface(cols,rows,sample){
    const verts=[],tri=[],uvs=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){verts.push(...sample(i/cols,j/rows));uvs.push(i/cols,1-j/rows);}
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
      tri.push(a,c,b,b,c,d);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(tri);
    geo.computeVertexNormals();geo.userData.smoothLighting=true;return geo;
  }
  function curve(parent,mat,points,r,steps=6,sides=5){
    const path=new T.CatmullRomCurve3(points);
    const geo=new T.TubeGeometry(path,steps,r,sides,false);
    geo.userData.smoothLighting=true;
    return mesh(geo,mat,parent,0,0,0,false);
  }

  // Open-front architectural model, with the window to the left and media wall at the back.
  const room=group(scene,0,0,0);
  box(room,baseBlack,0,-.235,0,7.88,.18,7.26);
  box(room,edges,0,-.125,0,8.05,.15,7.42);
  windowReflection(box(room,floor,0,-.04,0,8.06,.08,7.42),.23);
  box(room,charcoal,0,2.025,-3.56,8.06,4.05,.23);
  // Leave the glazing open so the morning key can pass through the window.
  box(room,sidewall,-3.91,.73,-.03,.22,1.46,7.15);
  box(room,sidewall,-3.91,3.835,-.03,.22,.43,7.15);
  box(room,sidewall,-3.91,2.54,-3.15,.22,2.16,.91);
  box(room,sidewall,-3.91,2.54,2.81,.22,2.16,1.47);
  // The wide overview sees the side wall; only first-person needs the front wall.
  const walkEnclosure=group(room,0,0,0);
  walkEnclosure.visible=false;
  box(room,sidewall,4.02,2.025,-.03,.22,4.05,7.23,false);
  box(walkEnclosure,charcoal,0,2.025,3.682,8.05,4.05,.19,false);
  box(room,makeFinish('ceiling',.98),0,4.10,-.01,8.10,.14,7.50,false);
  box(room,frame,3.88,.089,0,.081,.178,7.18,false);
  box(walkEnclosure,frame,0,.089,3.545,7.8,.178,.081,false);
  box(room,edges,0,4.044,-3.55,8.06,.07,.245);
  box(room,edges,-3.91,4.044,-.03,.235,.07,7.19);
  box(room,frame,0,.135,-3.41,7.86,.27,.12);
  box(room,frame,-3.76,.135,0,.10,.27,7.12);
  const rug=makeFinish('rug',.99), rugEdge=material(0x88796a,.96), grout=material(0x797267);
  floor.userData.sunReceiver=true;rug.userData.sunReceiver=true;
  box(room,rugEdge,0,.021,.17,6.43,.04,5.62,false);
  box(room,rug,0,.044,.17,6.33,.012,5.52,false);
  for(let i=-4;i<=4;i++) box(room,grout,i*.83,.003,0,.012,.008,7.18,false);
  for(let i=-2;i<=2;i++) box(room,grout,0,.003,i*1.35,7.8,.008,.012,false);

  const windowWall=group(room,-3.765,2.55,-.34,Math.PI/2);
  // A clear daytime sky behind the glass; no panorama or HDR environment.
  const day=document.createElement('canvas');day.width=1024;day.height=430;
  const skyCtx=day.getContext('2d'),sky=skyCtx.createLinearGradient(0,0,0,430);
  sky.addColorStop(0,'#83b1d6');sky.addColorStop(.52,'#b4d2e8');sky.addColorStop(1,'#e1eaf2');
  skyCtx.fillStyle=sky;skyCtx.fillRect(0,0,1024,430);
  const horizon=skyCtx.createRadialGradient(780,325,15,780,325,410);
  horizon.addColorStop(0,'#fff3dca0');horizon.addColorStop(.52,'#fff3dc38');horizon.addColorStop(1,'#fff9e900');
  skyCtx.fillStyle=horizon;skyCtx.fillRect(0,0,1024,430);
  for(const [x,y,w,h,opacity] of [[85,240,184,24,.23],[218,231,124,19,.12],[550,160,171,13,.24],[725,141,108,10,.21],[885,207,166,19,.19],[430,312,236,14,.20]]){
    skyCtx.save();skyCtx.translate(x,y);skyCtx.rotate(-.08);skyCtx.scale(w,h);
    const cloud=skyCtx.createRadialGradient(0,0,0,0,0,1);
    cloud.addColorStop(0,'rgba(255,255,255,'+opacity+')');cloud.addColorStop(.66,'rgba(255,255,255,'+opacity*.34+')');cloud.addColorStop(1,'#ffffff00');
    skyCtx.fillStyle=cloud;skyCtx.fillRect(-1,-1,2,2);skyCtx.restore();
  }
  const skyTexture=new T.CanvasTexture(day);skyTexture.colorSpace=T.SRGBColorSpace;
  mesh(new T.PlaneGeometry(4.44,1.90),new T.MeshBasicMaterial({map:skyTexture,toneMapped:false}),windowWall,0,.020,.11,false);
  // This shader is a single transparent pane, not a pass over the camera.
  // If a driver cannot draw it, the sky and all room geometry are still intact.
  if(gpu){
    const glazing=new T.ShaderMaterial({vertexShader:glassVertexShader,fragmentShader:glassFragmentShader,transparent:true,depthWrite:false,toneMapped:false});
    mesh(new T.PlaneGeometry(4.44,1.90),glazing,windowWall,0,.020,.134,false);
  }
  for(const x of [-2.29,2.29])box(windowWall,frame,x,.018,.005,.14,2.14,.20);
  for(const y of [-.99,1.03])box(windowWall,frame,0,y,.005,4.73,.14,.20);
  for(const x of [-2.22,-.74,.74,2.22]) box(windowWall,metal,x,.007,.16,.054,1.96,.07);
  for(const y of [-.94,.37,.98])box(windowWall,metal,0,y,.16,4.48,.055,.07);
  box(windowWall,edges,0,-1.03,.105,4.87,.09,.218);
  const linen=makeFinish('linen',.98),fabric=[linen,linen.clone()];
  fabric.forEach(mat=>{mat.side=T.DoubleSide});
  bar(windowWall,metal,[-2.57,1.17,.23],[2.57,1.17,.23],.033);
  for(const [index,side] of [-1,1].entries()){
    const cloth=surface(56,16,(u,v)=>{
      const foldPhase=u*Math.PI*10+.45*v+.24*Math.sin(u*19+v*5+side*.4);
      const folds=Math.sin(foldPhase)*.89+Math.sin(2*foldPhase)*.11;
      const x=side*2.15+(u-.5)*(.53+v*.14)+.033*Math.sin(v*Math.PI)*side;
      const y=1.145-v*2.35+v**8*(.024*Math.sin(u*17*Math.PI)+.011*Math.cos(u*32));
      return [x,y,.300+index*.019+folds*(.035+v*.019)+.012*Math.sin(v*4+u*5)];
    });
    mesh(cloth,fabric[index],windowWall,0,0,0,false);
  }

  const slatFace=makeFinish('slats',.81),slatShade=slatFace.clone();
  slatShade.color.setHex(0xe4d8c9);
  for(let i=0;i<12;i++){
    const x=-3.48+i*.137;
    polished(room,i%2?slatFace:slatShade,x,2.07,-3.404,.058,3.57,.08,.008);
  }
  const screenUnit=group(room,.39,2.46,-3.412);
  const screenOpen=document.querySelector('#screen-open'),screenDetails=document.querySelector('#screen-contact');
  const screenWorld=new T.Vector3(.39,2.46,-3.232),viewPos=new T.Vector3(),viewTarget=new T.Vector3(),projectedCorner=new T.Vector3();
  const frontPose=new T.Vector3(),frontRotation=new T.Quaternion(),aimDirection=new T.Vector3();
  let paperAimed=false;
  const screenCorners=[[-1.47,.7925],[1.47,.7925],[1.47,-.7925],[-1.47,-.7925]];
  box(screenUnit,frame,0,0,0,3.15,1.83,.21);
  box(screenUnit,metal,0,0,.123,3.05,1.73,.038);
  box(screenUnit,screen,0,0,.153,2.97,1.63,.042,false);
  const contactDisplay={width:768,height:414,rowLeft:103,rowWidth:562,rowTop:201,rowHeight:45,rowPitch:49};
  const sign=document.createElement('canvas');sign.width=contactDisplay.width*2;sign.height=contactDisplay.height*2;
  const signContext=sign.getContext('2d');signContext.scale(2,2);
  // Only link hits are overlaid on this texture; it remains visible at every distance.
  for(const [index,row] of Array.from(screenDetails.querySelectorAll('.screen-row')).entries()){
    const data={x:contactDisplay.rowLeft/contactDisplay.width,w:contactDisplay.rowWidth/contactDisplay.width,
      y:(contactDisplay.rowTop+index*contactDisplay.rowPitch)/contactDisplay.height,h:contactDisplay.rowHeight/contactDisplay.height};
    for(const [key,fraction] of Object.entries(data))row.style.setProperty('--display-row-'+key,100*fraction+'%');
  }
  const labelTex=new T.CanvasTexture(sign); labelTex.colorSpace=T.SRGBColorSpace;
  const screenLabel=mesh(new T.PlaneGeometry(2.94,1.585),new T.MeshBasicMaterial({map:labelTex,transparent:true,opacity:.85}),screenUnit,0,0,.179,false);
  const screenLogo=new Image();
  let logoReady=false;
  screenLogo.onload=()=>{logoReady=true;drawScreen();drawPaper();queue()};
  screenLogo.src='../logo.svg';
  const project=document.querySelector('#room-form').elements.project;
  function drawScreen(){
    const ctx=signContext, value=project.value.trim();
    ctx.clearRect(0,0,768,414);
    const g=ctx.createRadialGradient(400,218,10,384,220,460);
    g.addColorStop(0,'#28303a');g.addColorStop(1,'#15141c');
    ctx.fillStyle=g;ctx.fillRect(0,0,768,414);
    ctx.strokeStyle='#753c4a';ctx.lineWidth=2;ctx.strokeRect(29,29,710,356);
    ctx.fillStyle='#df7770';ctx.beginPath();ctx.arc(57,59,5,0,Math.PI*2);ctx.fill();
    const ar=document.documentElement.dir==='rtl';
    if(logoReady){
      const w=198,h=w*screenLogo.naturalHeight/screenLogo.naturalWidth;
      ctx.drawImage(screenLogo,(768-w)/2,91-h/2,w,h);
    }
    ctx.fillStyle='#f0d9ce';
    ctx.font='700 25px Almarai, Arial, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction=ar?'rtl':'ltr';
    ctx.fillText(ar?'وسائل التواصل':'Contact details',384,149,612);
    if(value){
      ctx.font='700 18px Almarai, Arial, sans-serif';ctx.fillStyle='#ffe2d8';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,384,182,590);
    }
    const rows=[['@lamha_ads',ar?'إنستغرام':'Instagram'],[ar?'دمشق، سوريا':'Damascus, Syria',ar?'الموقع':'Location'],['+963 900 000 000',ar?'الموبايل (تجريبي)':'Mobile (example)']];
    for(const [[info,label],index] of rows.map((row,i)=>[row,i])){
      const y=contactDisplay.rowTop+index*contactDisplay.rowPitch;
      ctx.fillStyle='#fff3e60a';ctx.fillRect(contactDisplay.rowLeft,y,contactDisplay.rowWidth,contactDisplay.rowHeight);
      ctx.textBaseline='middle';ctx.textAlign=ar?'right':'left';ctx.direction=ar?'rtl':'ltr';
      ctx.fillStyle='#d5a39d';ctx.font='700 22px Almarai, Arial, sans-serif';ctx.fillText(label,ar?638:130,y+23);
      ctx.textAlign=ar?'left':'right';ctx.direction=index===1&&ar?'rtl':'ltr';
      ctx.fillStyle='#ffe8dc';ctx.font='700 25px Almarai, Arial, sans-serif';ctx.fillText(info,ar?130:638,y+23);
    }
    ctx.direction='inherit';
    labelTex.needsUpdate=true;
  }

  // Light, fine-grained oak veneer drawn locally; no external model or image assets.
  const veneer=document.createElement('canvas');veneer.width=768;veneer.height=1024;
  const wc=veneer.getContext('2d'),woodImage=wc.createImageData(768,1024);
  const sine=Math.sin, grainSpeed=.017;
  for(let y=0;y<1024;y++)for(let x=0;x<768;x++){
    const shifted=x+9*sine(y*.005+x*.019)+2.5*sine(y*.014-x*.072);
    const streak=sine(shifted*.12+1.2*sine(x*.027+y*.002))*1.6+sine(shifted*.58)*.72;
    const pore=Math.pow(.5+.5*sine(shifted*2.67+y*grainSpeed),11)*.48;
    const broad=2.8*sine(x*.031)+2.4*sine(x*.011+y*.0018);
    const noise=finishGrain('oak',x,y), idx=(y*768+x)*4, grain=streak+broad-pore+noise;
    woodImage.data[idx]=153+grain;woodImage.data[idx+1]=119+grain*.84;woodImage.data[idx+2]=88+grain*.62;woodImage.data[idx+3]=255;
  }
  wc.putImageData(woodImage,0,0);
  topWood.userData.sunReceiver=true;
  topWood.map=new T.CanvasTexture(veneer);topWood.map.colorSpace=T.SRGBColorSpace;topWood.map.anisotropy=4;
  const table=group(room,.03,0,.36);
  const slabGeo=roundedGeometry(2.58,4.39,.126,.040,11).clone();
  const slabPos=slabGeo.attributes.position,slabUv=slabGeo.attributes.uv;
  for(let i=0;i<slabPos.count;i++){
    const x=slabPos.getX(i),long=slabPos.getY(i);
    slabPos.setX(i,x*(1-.067*(long/2.195)**2));
    slabUv.setXY(i,.5+x/2.58,.5+long/4.39);
  }
  const slab=mesh(slabGeo,topWood,table,0,1.151,0);slab.rotation.x=Math.PI/2;windowReflection(slab,.31);
  for(const z of [-1.40,1.40]){
    const foot=polished(table,frame,0,.062,z,1.62,.105,.36,.025);
    for(const sign of [-1,1]){
      const leg=polished(table,metal,sign*.59,.575,z,.19,1.01,.185,.028);
      leg.rotation.z=sign*.12;
    }
    polished(table,frame,0,1.056,z,1.79,.16,.205,.025);
  }
  polished(table,frame,0,1.048,0,.27,.12,3,.019);
  const inlay=polished(table,metal,0,1.215,.24,.21,.86,.016,.013);inlay.rotation.x=Math.PI/2;
  const inset=polished(table,frame,0,1.225,.24,.17,.82,.010,.009);inset.rotation.x=Math.PI/2;
  box(table,piping,0,1.232,.22,.066,.005,.018,false);
  // Thin aluminum laptop with a laid-out keyboard, glass trackpad and recessed display.
  const laptop=group(table,.62,1.228,-.55,T.MathUtils.degToRad(68));
  const aluminum=material(0x686f75,.49,.28),lip=material(0x959b9c,.44,.28);
  const graphite=material(0x23292e,.58),padDark=material(0x484e53,.74);
  polished(laptop,aluminum,0,0,0,.62,.028,.409,.012);
  polished(laptop,lip,0,.011,0,.617,.008,.406,.008);
  polished(laptop,aluminum,0,.015,0,.607,.009,.396,.007);
  for(const z of [-.074,-.134])box(laptop,graphite,-.310,.000,z,.002,.006,.028,false);
  for(const x of [-.198,.198])bar(laptop,graphite,[x-.052,.018,-.188],[x+.052,.018,-.188],.013);

  const keysCanvas=document.createElement('canvas');keysCanvas.width=768;keysCanvas.height=312;
  const kc=keysCanvas.getContext('2d');
  kc.fillStyle='#252a2d';kc.fillRect(0,0,768,312);
  const rows=['esc  F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12','` 1 2 3 4 5 6 7 8 9 0 − + ⌫','tab Q W E R T Y U I O P [ ]','caps A S D F G H J K L ; ↵','shift Z X C V B N M , . / shift','ctrl fn alt cmd space cmd alt ← ↓ →'];
  rows.forEach((row,i)=>{
    const labels=row.split(/ +/), weights=labels.map(k=>k==='space'?5.5:/^(shift|caps|tab|↵|⌫)$/.test(k)?1.5:1);
    const unit=750/weights.reduce((a,b)=>a+b,0);let x=9;
    labels.forEach((key,k)=>{
      const w=weights[k]*unit, y=8+i*50;
      kc.fillStyle='#101417';kc.beginPath();kc.roundRect(x+2,y+2,w-5,44,5);kc.fill();
      kc.fillStyle='#3d4347';kc.fillRect(x+8,y+5,w-18,1);
      if(key!=='space'){
        kc.font=(i===0?'11':'15')+'px system-ui';kc.fillStyle='#c1c5c6';kc.textAlign='center';kc.textBaseline='middle';kc.fillText(key,x+w/2,y+23);
      }
      x+=w;
    });
  });
  const keyboardTex=new T.CanvasTexture(keysCanvas);keyboardTex.colorSpace=T.SRGBColorSpace;
  const keyboard=mesh(new T.PlaneGeometry(.526,.176),new T.MeshBasicMaterial({map:keyboardTex,toneMapped:false}),laptop,0,.020,-.063,false);
  keyboard.rotation.x=-Math.PI/2;
  const trackOutline=polished(laptop,padDark,0,.019,.106,.236,.004,.119,.012);trackOutline.receiveShadow=false;
  polished(laptop,aluminum,0,.021,.106,.230,.002,.113,.011).receiveShadow=false;
  for(const x of [-.285,.285])box(laptop,padDark,x,.019,-.066,.018,.002,.163,false);

  const lid=group(laptop,0,.023,-.190);lid.rotation.x=-.25;
  polished(lid,aluminum,0,.190,0,.616,.385,.019,.011);
  box(lid,graphite,0,.189,.010,.592,.359,.007,false);
  const display=document.createElement('canvas');display.width=768;display.height=480;
  const dc=display.getContext('2d');
  const desktop=dc.createLinearGradient(0,0,768,480);
  desktop.addColorStop(0,'#1b2432');desktop.addColorStop(1,'#2c3439');
  dc.fillStyle=desktop;dc.fillRect(0,0,768,480);
  dc.fillStyle='#10161d';dc.fillRect(0,0,768,35);dc.fillRect(0,35,142,445);
  dc.font='600 13px system-ui';dc.fillStyle='#dde4e7';dc.fillText('LAMHA STUDIO',40,23);
  dc.fillStyle='#e65d61';dc.fillRect(20,14,9,9);
  for(let i=0;i<5;i++){
    dc.fillStyle=i===0?'#472b36':'#232d38';dc.fillRect(13,59+i*39,115,31);
    dc.fillStyle=i===0?'#e79a99':'#8497a4';dc.fillRect(23,72+i*39,50-i*3,3);
  }
  dc.fillStyle='#e6ecef';dc.font='600 25px system-ui';dc.fillText('Campaign workspace',169,85);
  for(let i=0;i<2;i++){
    const x=172+i*288;
    dc.fillStyle='#101821';dc.beginPath();dc.roundRect(x,108,264,180,11);dc.fill();
    const hero=dc.createLinearGradient(x,120,x+230,240);hero.addColorStop(0,i?'#6a777e':'#983f4a');hero.addColorStop(1,i?'#37454e':'#442c41');
    dc.fillStyle=hero;dc.fillRect(x+13,123,238,106);
    dc.fillStyle='#f0dddb';dc.fillRect(x+28,157,92,7);dc.fillRect(x+28,171,67,4);
    dc.fillStyle='#93a4ae';dc.fillRect(x+16,250,124,4);dc.fillRect(x+16,262,85,3);
  }
  dc.fillStyle='#131b23';dc.fillRect(172,309,552,129);
  for(let i=0;i<7;i++){
    const h=21+(i*17%42);dc.fillStyle=i%2?'#9b4e56':'#586c77';dc.fillRect(199+22*i,415-h,12,h);
  }
  const gloss=dc.createLinearGradient(10,-20,670,530);gloss.addColorStop(0,'#e1f4ff1b');gloss.addColorStop(.57,'#ffffff00');
  dc.fillStyle=gloss;dc.fillRect(0,0,768,480);
  const displayTex=new T.CanvasTexture(display);displayTex.colorSpace=T.SRGBColorSpace;
  mesh(new T.PlaneGeometry(.566,.336),new T.MeshBasicMaterial({map:displayTex,toneMapped:false}),lid,0,.190,.015,false);
  box(lid,plain(0x526372),0,.365,.016,.009,.006,.002,false);
  const notebook=group(table,-.56,1.227,.97,.27);
  box(notebook,material(0xc19487),0,.005,0,.40,.021,.53);
  box(notebook,material(0x922f41),0,.021,0,.40,.016,.54);
  bar(notebook,metal,[.28,.032,-.21],[.25,.032,.18],.014);
  // The rendered sheet and the clickable surface share the same world coordinates.
  const PAPER_W=.55,PAPER_H=.74, paper=group(table,.49,1.220,1.43);
  const paperWorld=new T.Vector3(.52,1.224,1.79), paperOpen=document.querySelector('#paper-open');
  const paperCanvas=document.createElement('canvas');paperCanvas.width=440;paperCanvas.height=592;
  const paperCtx=paperCanvas.getContext('2d');
  const paperTexture=new T.CanvasTexture(paperCanvas);paperTexture.colorSpace=T.SRGBColorSpace;
  box(paper,material(0xdac6a9),0,-.004,0,PAPER_W,.008,PAPER_H);
  const paperSheet=mesh(new T.PlaneGeometry(PAPER_W,PAPER_H),new T.MeshBasicMaterial({map:paperTexture}),paper,0,.004,0,false);
  paperSheet.rotation.x=-Math.PI/2;
  const pen=group(table,.84,1.232,1.47,.1), penMat=material(0x622930,.37);
  bar(pen,penMat,[0,0,-.12],[0,0,.14],.016);
  bar(pen,metal,[0,0,-.153],[0,0,-.107],.013);
  bar(pen,metal,[0,.010,.095],[0,.010,.135],.007);
  const paperEditor=document.querySelector('#meeting-brief');
  function drawPaper(){
    const ctx=paperCtx,ar=document.documentElement.dir==='rtl',x=ar?392:48;
    ctx.fillStyle='#fff4df';ctx.fillRect(0,0,440,592);
    ctx.strokeStyle='#c9716b';ctx.lineWidth=1;ctx.strokeRect(17.5,17.5,405,557);
    const print=(text,y,size,color,weight=700,at=x,align=ar?'right':'left',dir=ar?'rtl':'ltr',ink=false)=>{
      ctx.font=weight+' '+size+'px '+(ink?'"Lamha Paper Ink", ':'')+'Almarai, Arial, sans-serif';ctx.fillStyle=color;
      ctx.direction=dir;ctx.textAlign=align;ctx.fillText(text,at,y,343);
    };
    if(logoReady){
      const w=91,h=w*screenLogo.naturalHeight/screenLogo.naturalWidth;
      ctx.drawImage(screenLogo,ar?392-w:48,60-h/2,w,h);
    }
    print(ar?'ورقة المشروع':'Project brief',66,15,'#873d46',800,ar?48:392,ar?'left':'right');
    print(ar?'خبرنا عن مشروعك':'Tell us about your project',123,23,'#5e2934',800);
    const form=project.form;
    ['name','project','format','email','goal'].forEach((key,i)=>{
      const element=form.elements[key],y=151+i*58;
      const label=form.querySelector('[data-paper-label="'+key+'"]').textContent;
      print(label,y+16,14,'#71505a');
      const value=key==='format'?element.selectedOptions[0].textContent.trim():element.value.trim();
      const direction=key==='email'?'ltr':([...value].find(ch=>/\p{L}/u.test(ch))?.match(/\p{Script=Arabic}/u)?'rtl':ar?'rtl':'ltr');
      const lines=value.split(/\r?\n/);
      if(value)print(lines[0].slice(0,60),y+42,16.5,'#34334c',400,key==='email'?48:x,key==='email'?'left':ar?'right':'left',direction,true);
      if(i===4&&lines[1])print(lines[1].slice(0,60),y+71,16.5,'#34334c',400,x,ar?'right':'left',direction,true);
      ctx.strokeStyle='#bb9d94';ctx.beginPath();
      ctx.moveTo(48,y+(i===4?51:49));ctx.lineTo(392,y+(i===4?51:49));
      if(i===4){ctx.moveTo(48,y+80);ctx.lineTo(392,y+80)}
      ctx.stroke();
    });
    const button=ar?'إرسال الطلب':'Send request';
    ctx.strokeStyle='#b4656b';ctx.strokeRect(ar?273:48,474,119,33);
    print(button,496,15,'#79343f',800,ar?331:108,'center');
    print(ar?'نسخة تجريبية. ما رح تنرسل أي بيانات.':'Preview only. No data will be sent.',529,13,'#785058',400);
    paperTexture.needsUpdate=true;
  }

  // Glazed ceramic: a true hollow profile, rolled lip, and attached curved handle.
  const mug=group(table,.72,1.215,.83,-.27);
  const ceramic=material(0xe4d8c8,.27), coffee=material(0x422a20,.29), crema=material(0x936444,.42);
  const cupShell=new T.LatheGeometry([
    [0,.007],[.069,.007],[.075,.012],[.079,.024],[.085,.054],[.096,.126],
    [.099,.157],[.099,.168],[.096,.172],[.091,.172],[.087,.168],
    [.087,.155],[.084,.124],[.073,.055],[.065,.033],[0,.033]
  ].map(([r,y])=>new T.Vector2(r,y)),40);
  cupShell.userData.smoothLighting=true;
  mesh(cupShell,ceramic,mug,0,0,0);
  cylinder(mug,coffee,0,.135,0,.085,.084,.004,40);
  const coffeeEdge=mesh(new T.TorusGeometry(.081,.0027,6,40),crema,mug,0,.1375,0,false);
  coffeeEdge.rotation.x=-Math.PI/2;
  curve(mug,ceramic,[[.088,.143,0],[.131,.15,0],[.156,.128,0],[.150,.089,0],[.122,.062,0],[.080,.053,0]]
    .map(p=>new T.Vector3(...p)),.013,22,10);

  // A curved cushioned seat, sculpted lumbar support, and slender bent armrests.
  const seatGeo=surface(26,12,(u,v)=>{
    const a=u*Math.PI*2, x=Math.sin(a)*.335, f=Math.cos(a);
    const shoulder=Math.sin(Math.PI*v)**.25;
    const y=.645+f*.088*shoulder+ .044*(Math.abs(x)/.335)**2*shoulder
      -.035*Math.sin((1-v)*Math.PI*.78)**6;
    return [x*shoulder,y,-.365+.633*v];
  });
  function chairPanel(part){
    const cols=64,rows=14;
    const geometry=surface(cols,rows,(u,v)=>chairPanelSample(u,v,part).point);
    const uv=geometry.attributes.uv;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      uv.setXY(j*(cols+1)+i,...chairPanelSample(i/cols,j/rows,part).uv);
    }
    const contour=Array.from({length:64},(_,i)=>new T.Vector3(...chairProfile(i/64,part)));
    const outline=new T.TubeGeometry(new T.CatmullRomCurve3(contour,true),88,part==='head'?.020:.028,8,true);
    outline.userData.smoothLighting=true;
    return {geometry,outline};
  }
  const chairBack=chairPanel('back'),chairHead=chairPanel('head');
  const armMaterial=material(0x303335,.66,.23),caster=material(0x25282a,.81);
  const chairRim=material(0x303236,.54,.11),chairSpine=material(0x27292c,.69);
  const officeUpholstery=makeFinish('upholstery',.96);officeUpholstery.side=T.DoubleSide;
  const meshSheet=document.createElement('canvas');meshSheet.width=288;meshSheet.height=384;
  const meshContext=meshSheet.getContext('2d'),meshPixels=meshContext.createImageData(288,384);
  for(let y=0;y<384;y++)for(let x=0;x<288;x++){
    const {tone,alpha}=meshSwatch(x,y);
    const q=(y*288+x)*4;
    meshPixels.data[q]=tone;meshPixels.data[q+1]=tone+1;meshPixels.data[q+2]=tone+3;meshPixels.data[q+3]=alpha;
  }
  meshContext.putImageData(meshPixels,0,0);
  const meshMap=new T.CanvasTexture(meshSheet);meshMap.colorSpace=T.SRGBColorSpace;meshMap.anisotropy=4;
  const chairMesh=material(0xffffff,.99);
  chairMesh.map=meshMap;chairMesh.alphaTest=.06;chairMesh.side=T.DoubleSide;
  chairMesh.transparent=true;chairMesh.depthWrite=false;chairMesh.forceSinglePass=true;
  chairMesh.userData.softWeave=true;
  function chair(x,z,rot){
    const c=group(room,x,0,z,rot);
    mesh(seatGeo,officeUpholstery,c,0,0,0);
    for(const framed of [chairBack,chairHead]){
      mesh(framed.geometry,chairMesh,c,0,0,0,false);
      mesh(framed.outline,chairRim,c,0,0,0);
    }
    const steel=material(0x555b5a,.46,.54);
    // Curved support behind the mesh, and a separate, slightly padded headrest.
    const rib=(x,y)=>new T.Vector3(x,y,backDepth(x,y)+.026);
    curve(c,chairSpine,[new T.Vector3(0,.575,.12),new T.Vector3(0,.65,.324),rib(0,.879),rib(0,1.135)],.043,14,9);
    curve(c,chairSpine,[rib(-.27,1.162),rib(-.167,1.035),rib(0,.997),rib(.167,1.035),rib(.27,1.162)],.032,22,10);
    polished(c,chairSpine,0,1.014,.365,.238,.12,.050,.022);
    for(const x of [-.076,.076])bar(c,chairRim,[x,1.539,.421],[x,1.691,.435],.019);
    bar(c,chairSpine,[-.174,1.763,.439],[.174,1.763,.439],.019);
    polished(c,frame,0,.562,.035,.28,.09,.36,.03);
    cylinder(c,steel,0,.383,0,.034,.035,.355,20);
    cylinder(c,frame,0,.265,0,.057,.058,.24,20);
    for(let i=0;i<5;i++){
      const a=i/5*Math.PI*2+.24, cx=Math.cos(a),cz=Math.sin(a);
      curve(c,armMaterial,[new T.Vector3(0,.19,0),new T.Vector3(cx*.17,.157,cz*.17),new T.Vector3(cx*.38,.075,cz*.38)],.025,5,8);
      const wheel=cylinder(c,caster,cx*.38,.049,cz*.38,.052,.052,.040,14);wheel.rotation.z=Math.PI/2;
    }
    for(const sign of [-1,1]){
      const sx=sign;
      curve(c,armMaterial,[new T.Vector3(sx*.22,.59,.19),new T.Vector3(sx*.328,.67,.156),new T.Vector3(sx*.35,.87,.091),new T.Vector3(sx*.344,.883,-.20)],.025,11,8);
      const pad=polished(c,piping,sx*.344,.884,-.074,.095,.051,.365,.036);pad.rotation.y=sx*-.055;
    }
  }
  const chairRows=[-1.02,.36,1.74],chairOffset=1.43;
  for(const z of chairRows){
    chair(chairOffset,z,Math.PI/2);
    chair(-chairOffset,z,-Math.PI/2);
  }
  const botanic=[0x47604c,0x596e49,0x6a7a54,0x3f5844,0x56684a].map(color=>{
    const m=material(color,.77);m.side=T.DoubleSide;return m;
  });
  const petiole=material(0x68724b,.92),woodStem=material(0x55523d,.98),vein=material(0x77815a,.91);
  const bladeShapes=[];
  for(let variant=0;variant<5;variant++){
    const profile=(u,t)=>{
      const rel=u*2-1;
      const belly=Math.sin(Math.PI*t)**(.68+variant*.045)*(1.12-.35*t);
      const x=(.19+variant*.013)*rel*belly*(1+.10*rel*Math.sin(t*7+variant))
        +.055*Math.sin(t*Math.PI)*(variant-2)/2;
      const y=.18*Math.sin(t*Math.PI)-(.11+variant*.025)*t*t
        - Math.abs(rel)**1.4*belly*(.056+.024*Math.sin(t*7+variant))
        +rel*belly*.027*Math.sin(t*5+variant);
      return [x,y,t];
    };
    const shape=surface(6,12,profile);
    const mid=[];
    for(let i=0;i<=7;i++){const pos=profile(.5,i/8);mid.push(new T.Vector3(pos[0],pos[1]+.0025,pos[2]))}
    const rib=new T.TubeGeometry(new T.CatmullRomCurve3(mid),8,.0038,4,false);
    bladeShapes.push({shape,rib});
  }
  const pot=makeFinish('clay',.79),soil=material(0x302620);
  function plant(x,z,scale,phase){
    const g=group(room,x,0,z);
    g.scale.set(scale*.88,scale,scale*.88);
    const vase=new T.LatheGeometry([
      [0,.015],[.145,.015],[.172,.028],[.181,.05],[.20,.14],[.225,.29],
      [.232,.39],[.229,.432],[.216,.446],[.205,.431],[.203,.401],[.192,.375],
    ].map(([r,y])=>new T.Vector2(r,y)),32);
    vase.userData.smoothLighting=true;
    mesh(vase,pot,g,0,0,0);
    cylinder(g,soil,0,.389,0,.207,.19,.035,22);
    const up=new T.Vector3(0,1,0),yawBasis=new T.Matrix4();
    // Three tall stems define the silhouette; shorter shoots fill the lower crown.
    const stems=[
      {height:1.52,spread:.34,leaves:8},{height:1.605,spread:.34,leaves:8},{height:1.69,spread:.34,leaves:8},
      {height:1.14,spread:.18,leaves:6},{height:1.31,spread:.17,leaves:6},{height:.99,spread:.20,leaves:6}
    ];
    for(const [b,{height,spread,leaves}] of stems.entries()){
      const a=phase+b*2.39,dx=Math.cos(a),dz=Math.sin(a);
      const rise=height-.39;
      const points=[[dx*.033,.39,dz*.033],[-dx*.051,.39+rise*.32,-dz*.036],[dx*spread*.5,.39+rise*.67,dz*spread*.5],[dx*spread,height,dz*spread*.94]]
        .map(pos=>new T.Vector3(...pos));
      curve(g,woodStem,points,b<3?.011-b*.0014:.0068,12,6);
      const branch=new T.CatmullRomCurve3(points);
      for(let j=0;j<leaves;j++){
        const t=.22+.72*j/(leaves-1),anchor=branch.getPoint(t);
        const az=a+j*2.38+.30*Math.sin(j*4+b);
        const direction=new T.Vector3(Math.cos(az),.14+Math.sin(j*2.1+b)*.28,Math.sin(az)).normalize();
        const base=anchor.clone().addScaledVector(direction,.078+.025*(j%3));
        curve(g,petiole,[anchor,anchor.clone().lerp(base,.52).addScaledVector(up,.025),base],.0042,4,4);
        const i=(b*3+j)%bladeShapes.length;
        const leaf=group(g,base.x,base.y,base.z);
        const right=up.clone().cross(direction).normalize(),top=direction.clone().cross(right);
        leaf.quaternion.setFromRotationMatrix(yawBasis.makeBasis(right,top,direction));
        leaf.rotateZ(.44*Math.sin(j*3.1+b));
        const size=(.42-.013*j+.047*Math.sin(1+j*2.1+b))*(b<3?1:.76);
        leaf.scale.set(size*(.88+.20*Math.sin(j+b)),size,size);
        mesh(bladeShapes[i].shape,botanic[(b+j*2)%botanic.length],leaf,0,0,0,false);
        if(j%2===0)mesh(bladeShapes[i].rib,vein,leaf,0,0,0,false);
      }
    }
  }
  const cornerPlant={x:3.34,z:-2.93,scale:1.36};
  plant(cornerPlant.x,cornerPlant.z,cornerPlant.scale,.13);

  // The only light is the sun through the window and its diffuse sky bounce.
  scene.add(new T.HemisphereLight(0xd3e7ff,0xcfbfb0,2.48));
  const sunlight=new T.DirectionalLight(0xffedda,3.18);
  sunlight.position.set(-7,6.35,2.10);sunlight.target.position.set(0,2.15,.21);
  sunlight.castShadow=true;
  Object.assign(sunlight.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.35,far:22});
  sunlight.shadow.mapSize.set(1536,1536);
  sunlight.shadow.bias=-.00028;sunlight.shadow.normalBias=.022;sunlight.shadow.radius=4;
  scene.add(sunlight,sunlight.target);
  let width=1,height=1,angle=restingAngle,tilt=restingTilt,desiredAngle=angle,desiredTilt=tilt,frameId=0,drag=null;
  let contextAlive=true,zoom=0,zoomFrom=0,zoomGoal=0,zoomStart=0,zoomReady=false,zoomMode=null;
  const walkButton=document.querySelector('#room-walk'),captureButton=document.querySelector('#room-capture'),walkHint=document.querySelector('#walk-hint'),walkPad=document.querySelector('.walk-pad');
  const walkEyeHeight=()=>target.y+Math.sin(walkEyeTilt)*ORBIT_RADIUS;
  const walkPosition=new T.Vector3(2.83,walkEyeHeight(),3.23),worldView=new T.Vector3(),forwardView=new T.Vector3();
  const keys=new Set(),motionKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
  const walkObstacles=[[-.03,.36,1.43,2.35],...[-1,1].flatMap(side=>chairRows.map(z=>[side*chairOffset,z,.54,.49])),[cornerPlant.x,cornerPlant.z,.49,.49]];
  let walking=false,yaw=-.10,pitch=-.04,lastFrame=0,keepWalkingOnUnlock=false;
  const mouseLike=matchMedia('(any-pointer: fine)');
  const hasLock=()=>document.pointerLockElement===art;
  const canTryLock=()=>mouseLike.matches&&typeof art.requestPointerLock==='function';
  function requestMouse(){
    if(!walking||zoomGoal||hasLock()||!canTryLock())return;
    try{art.requestPointerLock()?.catch(()=>walkLabels())}catch{walkLabels()}
  }
  function releaseMouse(keepWalking=false){
    if(!hasLock())return;
    keepWalkingOnUnlock=keepWalking;
    document.exitPointerLock();
  }
  function noEntry(x,z){
    return x<-3.52||x>3.58||z<-3.12||z>3.38||walkObstacles.some(([cx,cz,w,d])=>Math.abs(x-cx)<w&&Math.abs(z-cz)<d);
  }
  function walkLabels(){
    const ar=document.documentElement.dir==='rtl';
    walkButton.querySelector('span').textContent=walking?(ar?'إيقاف التجوّل':'Stop exploring'):(ar?'تجوّل بالغرفة':'Explore the room');
    if(hasLock()){
      walkHint.textContent=ar?'الأسهم أو WASD للمشي · حرّك الماوس لتلتفت · Esc للخروج':'Arrows or WASD to move · Mouse to look · Esc to leave';
    }else{
      walkHint.textContent=ar?'الأسهم أو WASD للمشي · اسحب لتلتفت':'Arrows or WASD to move · Drag to look around';
    }
    captureButton.hidden=!walking||hasLock()||!canTryLock();
    captureButton.textContent=ar?'التقاط الماوس':'Capture mouse';
    walkPad.setAttribute('aria-label',ar?'أزرار المشي':'Movement controls');
    walkPad.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-label',(ar?['امشِ للأمام','امشِ لليسار','امشِ للخلف','امشِ لليمين']:['Move forward','Move left','Move backward','Move right'])[i]));
  }
  function setWalking(on){
    if(walking===on||on&&(!contextAlive||zoomGoal))return;
    walking=on;keys.clear();drag=null;
    if(on){walkPosition.set(2.83,walkEyeHeight(),3.23);yaw=-.21;pitch=-.04}
    else {releaseMouse();desiredAngle=restingAngle;desiredTilt=restingTilt;screenOpen.classList.remove('is-offscreen')}
    walkButton.setAttribute('aria-pressed',String(walking));walkHint.hidden=!walking;walkPad.hidden=!walking;
    visual.classList.toggle('is-walking',walking);walkLabels();queue();
    if(on)requestMouse();
  }
  function takeStep(dt){
    if(!walking||zoom>0||zoomGoal||!keys.size)return false;
    const forward=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'));
    const strafe=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
    if(!forward&&!strafe)return false;
    const speed=WALK_SPEED*dt/Math.hypot(forward,strafe);
    const x=walkPosition.x+(Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*speed;
    const z=walkPosition.z+(-Math.cos(yaw)*forward+Math.sin(yaw)*strafe)*speed;
    if(!noEntry(x,walkPosition.z))walkPosition.x=x;
    if(!noEntry(walkPosition.x,z))walkPosition.z=z;
    return true;
  }
  function projectPolygon(points){
    const corners=points.map(point=>{
      worldView.copy(point).applyMatrix4(camera.matrixWorldInverse);
      if(worldView.z>=-.14)return null;
      projectedCorner.copy(point).project(camera);
      return [(projectedCorner.x+1)*width/2,(1-projectedCorner.y)*height/2];
    });
    if(corners.some(c=>!c))return null;
    const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]);
    const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
    return {corners,l,t,w,h,visible:l+w>0&&l<width&&t+h>0&&t<height};
  }
  const screenPoints=screenCorners.map(([x,y])=>screenWorld.clone().add(new T.Vector3(x,y,0)));
  const paperPoints=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>paperWorld.clone().add(new T.Vector3(x*PAPER_W*.5,0,z*PAPER_H*.5)));
  function putHotspot(element,prefix,bounds,clip=false){
    const {l,t,w,h,corners}=bounds;
    for(const [key,val] of [['x',l],['y',t],['w',w],['h',h]])element.style.setProperty('--'+prefix+'-'+key,val+'px');
    if(clip)element.style.clipPath='polygon('+corners.map(([x,y])=>`${x-l}px ${y-t}px`).join(',')+')';
  }
  function placeTargets(){
    const screenBounds=walking?null:projectPolygon(screenPoints);
    screenOpen.classList.toggle('is-offscreen',!screenBounds?.visible);
    if(screenBounds){
      // The label stays level below the bezel. The screen itself remains clickable.
      const {corners,l,t,w,h}=screenBounds;
      const center=(corners[2][0]+corners[3][0])/2;
      const bottomCenter=(corners[2][1]+corners[3][1])/2;
      screenOpen.style.setProperty('--screen-button-x',clamp(center,66,width-66)+'px');
      screenOpen.style.setProperty('--screen-button-y',clamp(bottomCenter+3,10,height-52)+'px');
      screenOpen.style.setProperty('--screen-shape','polygon('+corners.map(([x,y])=>`${x-l}px ${y-t}px`).join(',')+')');
      putHotspot(screenOpen,'screen',screenBounds);
      putHotspot(screenDetails,'screen',screenBounds);
    }
    const paperBounds=projectPolygon(paperPoints);
    camera.getWorldDirection(aimDirection);
    const depth=(paperWorld.y-camera.position.y)/aimDirection.y;
    paperAimed=aimDirection.y<-.001&&depth>camera.near&&depth<3.2&&
      Math.abs(camera.position.x+depth*aimDirection.x-paperWorld.x)<PAPER_W*.62&&
      Math.abs(camera.position.z+depth*aimDirection.z-paperWorld.z)<PAPER_H*.60;
    const locked=walking&&hasLock();
    paperOpen.classList.toggle('is-offscreen',locked?!paperAimed:!paperBounds?.visible);
    if(paperBounds){
      putHotspot(paperOpen,'paper',paperBounds,true);
      if(zoomMode==='paper'&&zoom>.78){
        const m=LamhaRoom.paperMatrix(paperBounds.corners);
        if(m)paperEditor.style.setProperty('--paper-transform','matrix3d('+m.join(',')+')');
      }
    }
  }
  const paperUp=new T.Vector3(0,0,-1), overhead=new T.Matrix4(), paperRotation=new T.Quaternion(), nearPaper=new T.Vector3();
  function approachPaper(){
    const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
    const distance=Math.max(PAPER_W/(.91*camera.aspect*2*tan),PAPER_H/(.87*2*tan));
    viewPos.copy(paperWorld);viewPos.y+=distance;
    overhead.lookAt(viewPos,paperWorld,paperUp);
    paperRotation.setFromRotationMatrix(overhead);
    const align=clamp(zoom/.68,0,1),push=clamp((zoom-.68)/.32,0,1);
    const smooth=t=>t*t*(3-2*t);
    nearPaper.copy(viewPos);nearPaper.y=Math.max(camera.position.y,viewPos.y+.32);
    camera.position.lerp(nearPaper,smooth(align)).lerp(viewPos,smooth(push));
    camera.quaternion.slerp(paperRotation,smooth(zoom));
  }
  function render(){
    if(!contextAlive)return;
    walkEnclosure.visible=walking && zoom<.90;
    const closeFov=width<=720?58:42;
    const roomFov=width<=720?64:49;
    const fov=T.MathUtils.lerp(walking?WALK_FOV:roomFov,closeFov,zoom);
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    if(walking){
      camera.position.copy(walkPosition);
      viewTarget.copy(walkPosition).addScaledVector(forwardView.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)),5);
    }else{
      camera.position.set(Math.sin(angle)*Math.cos(tilt)*ORBIT_RADIUS,target.y+Math.sin(tilt)*ORBIT_RADIUS,Math.cos(angle)*Math.cos(tilt)*ORBIT_RADIUS);
      viewTarget.copy(target);
    }
    camera.lookAt(viewTarget);
    if(zoom>0&&zoomMode==='paper')approachPaper();
    else if(zoom>0){
      const vFov=Math.tan(T.MathUtils.degToRad(camera.fov/2));
      const distance=Math.max(2.94/(Math.min(width*.91, 990)/height*2*vFov),1.585/(.66*2*vFov));
      viewPos.set(screenWorld.x,screenWorld.y,screenWorld.z+distance);
      // Align in front of the display before the push-in. Never aim by
      // interpolating a nearby target, which pitches down when walking close.
      const align=clamp(zoom/.48,0,1), push=clamp((zoom-.48)/.52,0,1);
      const smooth=t=>t*t*(3-2*t);
      frontPose.set(screenWorld.x,screenWorld.y,Math.max(camera.position.z,viewPos.z+.58));
      camera.position.lerp(frontPose,smooth(align)).lerp(viewPos,smooth(push));
      camera.quaternion.slerp(frontRotation,smooth(align));
    }
    camera.updateMatrixWorld(true);
    placeTargets();
    if(!gpu){
      const inMotion=walking&&keys.size>0||drag||zoom!==zoomGoal||Math.abs(desiredAngle-angle)+Math.abs(desiredTilt-tilt)>.003;
      renderer.setSize(width,height,inMotion);
    }
    renderer.render(scene,camera);
  }
  function animate(now){
    frameId=0;
    let dt=clamp((now-lastFrame)/1000,0,.14);lastFrame=now;
    let moving=false;
    while(dt>0){const step=Math.min(dt,.035);moving=takeStep(step)||moving;dt-=step}
    const k=reduced.matches?1:gpu?.14:.27;
    angle+=(desiredAngle-angle)*k;tilt+=(desiredTilt-tilt)*k;
    if(zoom!==zoomGoal){
      const phase=reduced.matches?1:clamp((performance.now()-zoomStart)/930,0,1);
      const ease=phase<.5?4*phase**3:1-(-2*phase+2)**3/2;
      zoom=phase===1?zoomGoal:zoomFrom+(zoomGoal-zoomFrom)*ease;
    }
    render();
    if(zoom===1&&!zoomReady){zoomReady=true;art.dispatchEvent(new Event('lamha-'+zoomMode+'-ready'))}
    if(zoom===0&&zoomGoal===0&&zoomMode){
      const previous=zoomMode;zoomMode=null;
      art.dispatchEvent(new Event('lamha-'+previous+'-returned'));
    }
    if(moving||zoom!==zoomGoal||Math.abs(desiredAngle-angle)+Math.abs(desiredTilt-tilt)>.003)queue();
  }
  function queue(){if(!frameId&&contextAlive)frameId=requestAnimationFrame(animate)}
  function resize(){
    width=Math.max(1,art.clientWidth);height=Math.max(1,art.clientHeight);
    const aspect=width/height;
    const small=width<=720;
    target.y=small?1.62:1.67;
    camera.aspect=aspect;
    walkPosition.y=walkEyeHeight();
    camera.updateProjectionMatrix();
    if(gpu)renderer.setSize(width,height,false);
    render();
  }
  function shift(e){
    if(zoom>0||zoomGoal>0||hasLock()||reduced.matches&&!drag)return;
    if(walking){
      if(drag){
        yaw=drag.a-(e.clientX-drag.x)*.006;
        pitch=clamp(drag.t+(e.clientY-drag.y)*.0035,-.46,.44);
        queue();
      }
      return;
    }
    if(drag){
      desiredAngle=clamp(drag.a+(e.clientX-drag.x)*.0028,-.12,.54);
      desiredTilt=clamp(drag.t+(e.clientY-drag.y)*.0015,.018,.31);
    }else if(e.pointerType==='mouse'){
      const r=art.getBoundingClientRect();
      desiredAngle=restingAngle+clamp((e.clientX-r.left)/width-.5,-.5,.5)*.16;
      desiredTilt=restingTilt+clamp((e.clientY-r.top)/height-.5,-.5,.5)*.053;
    }
    queue();
  }
  function stop(e){if(drag?.id===e.pointerId)drag=null;art.classList.remove('is-dragging');queue()}
  art.addEventListener('pointermove',shift,{passive:true});
  art.addEventListener('pointerdown',e=>{
    if(zoom>0||zoomGoal>0||hasLock())return;
    drag={x:e.clientX,y:e.clientY,a:walking?yaw:desiredAngle,t:walking?pitch:desiredTilt,id:e.pointerId};
    art.setPointerCapture(e.pointerId);art.classList.add('is-dragging');
  });
  art.addEventListener('pointerup',stop);art.addEventListener('pointercancel',stop);art.addEventListener('lostpointercapture',stop);
  art.addEventListener('pointerleave',()=>{if(!drag){desiredAngle=restingAngle;desiredTilt=restingTilt;queue()}});
  walkButton.addEventListener('click',()=>setWalking(!walking));
  captureButton.addEventListener('click',requestMouse);
  document.addEventListener('pointerlockchange',()=>{
    const locked=hasLock();
    visual.classList.toggle('is-pointer-locked',locked);
    if(!locked){
      keys.clear();drag=null;
      const remainWalking=keepWalkingOnUnlock;
      keepWalkingOnUnlock=false;
      if(walking&&!remainWalking)setWalking(false);
    }
    walkLabels();queue();
  });
  document.addEventListener('pointerlockerror',()=>{walkLabels()});
  document.addEventListener('mousemove',e=>{
    if(!hasLock()||!walking||zoomGoal)return;
    yaw=(yaw+e.movementX*.0030)%(2*Math.PI);
    pitch=clamp(pitch-e.movementY*.0027,-1.18,1.18);
    queue();
  });
  art.addEventListener('click',()=>{
    if(!hasLock()||!walking||zoomGoal)return;
    if(paperAimed)paperOpen.click();
  });
  window.addEventListener('keydown',e=>{
    if(!walking||e.defaultPrevented||!contextAlive||zoomGoal||!paperEditor.hidden)return;
    if(e.key==='Escape'){setWalking(false);return}
    if(e.code==='KeyE'&&paperAimed&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!(e.target instanceof HTMLInputElement)){e.preventDefault();paperOpen.click();return}
    if(e.metaKey||e.altKey||e.ctrlKey||!motionKeys.has(e.code)||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return;
    e.preventDefault();keys.add(e.code);queue();
  });
  window.addEventListener('keyup',e=>{if(keys.delete(e.code))queue()});
  window.addEventListener('blur',()=>{keys.clear();queue()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()});
  walkPad.querySelectorAll('button').forEach(btn=>{
    const code=btn.dataset.move;
    btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(code);queue()});
    const release=()=>{keys.delete(code);queue()};
    for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,release);
  });
  project.addEventListener('input',()=>{drawScreen();queue()});
  for(const event of ['input','change'])project.form.addEventListener(event,()=>{drawPaper();queue()});
  window.addEventListener('lamha-language',()=>{walkLabels();drawScreen();drawPaper();queue()});
  document.fonts.ready.then(()=>{drawScreen();drawPaper();queue()});
  document.fonts.load('400 16.5px "Lamha Paper Ink"','لمحة Lamha Café Č').then(()=>{drawPaper();queue()}).catch(()=>{});
  function focusObject(event,mode){
    if(event.detail&&mode==='screen'&&walking)return;
    if(event.detail&&zoomMode&&zoomMode!==mode&&zoomGoal)return;
    drag=null;keys.clear();
    if(event.detail){zoomMode=mode;releaseMouse(true)}
    zoomReady=false;zoomFrom=zoom;zoomGoal=event.detail?1:0;zoomStart=performance.now();
    if(!zoomGoal){desiredAngle=restingAngle;desiredTilt=restingTilt}
    queue();
  }
  art.addEventListener('lamha-screen',e=>focusObject(e,'screen'));
  art.addEventListener('lamha-paper',e=>focusObject(e,'paper'));
  new ResizeObserver(resize).observe(art);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();contextAlive=false;setWalking(false);walkButton.hidden=true;paperOpen.hidden=true;art.classList.remove('has-3d');zoom=zoomGoal=0;zoomMode=null;
    if(frameId)cancelAnimationFrame(frameId);frameId=0;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    contextAlive=true;resize();art.classList.add('has-3d');walkButton.hidden=false;paperOpen.hidden=false;queue();
  });
  art.prepend(canvas);
  walkLabels();drawScreen();drawPaper();resize();art.classList.add('has-3d');walkButton.hidden=false;paperOpen.hidden=false;queue();
}

// Uses the same 3D geometry with a depth buffer on browsers without WebGL2.
function makeSoftwareRenderer(){
 const domElement=document.createElement('canvas');
 const ctx=domElement.getContext('2d',{alpha:true});
 let width=1,height=1,picture=ctx.createImageData(1,1),zBuffer=new Float32Array(1);
 const geometryCache=new WeakMap(), clipMat=new T.Matrix4(), world=new T.Vector3(), projected=new T.Vector3(), normal=new T.Vector3();
 const pixelCache=new WeakMap(),shadeCache=new WeakMap(),surfaceLightCache=new WeakMap(),normalMatrix=new T.Matrix3();
 function setSize(w,h,inMotion){
   const ratio=Math.min(inMotion?1:1.20,(inMotion?940:1600)/Math.max(w,h));
   const nextW=Math.max(1,Math.round(w*ratio)),nextH=Math.max(1,Math.round(h*ratio));
   if(width===nextW&&height===nextH&&domElement.width===width&&domElement.height===height)return;
   width=domElement.width=nextW;
   height=domElement.height=nextH;
   picture=ctx.createImageData(width,height);
   zBuffer=new Float32Array(width*height);
 }
 const cross=(ax,ay,bx,by)=>ax*by-ay*bx;
 const byte=n=>Math.min(255,Math.max(0,Math.round(n)));
 const srgb=n=>Math.round((n<=.00313?12.92*n:1.055*Math.pow(n,1/2.4)-.055)*255);
 // Diffuse light from the window and the indirect bounce keeps the shade readable.
 function skyBounce(nx,ny,nz,x,y,z){
   const dx=-3.48-x,dy=2.63-y,dz=-.34-z,dist=Math.hypot(dx,dy,dz);
   const facing=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.max(.5,dist));
   const proximity=1/(1+.075*dist*dist);
   return .97+.22*Math.max(0,ny)+1.24*facing*proximity;
 }
 // Project the same window opening and mullions through the sunlight in the 2D fallback.
 function directSun(x,y,z){
   const dx=x+3.65, wy=y+dx*.60, wz=z+dx*.27+.34;
   const edge=Math.min(wy-1.65,3.47-wy,1.91-Math.abs(wz));
   if(edge<=-.085)return 0;
   const bar=Math.min(Math.abs(wy-2.92),Math.abs(wz-.74),Math.abs(wz+.74));
   const soft=sunPenumbra(edge,bar);
   if(y<.08){
     const dist=(1.206-y)/.60;
     if(Math.abs(x-dist-.03)<1.17&&Math.abs(z-dist*.27-.36)<2.13)return soft*.10;
   }
   return soft;
 }
 function render(scene,camera){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  picture.data.fill(0);zBuffer.fill(Infinity);
  const eye=camera.position;
  const scrims=[];
  scene.traverseVisible(o=>{
   if(!o.isMesh||Array.isArray(o.material))return;
   if(o.material.userData.softWeave)scrims.push({o,d:o.getWorldPosition(new T.Vector3()).distanceToSquared(eye)});
   else paint(o);
  });
  scrims.sort((a,b)=>b.d-a.d).forEach(({o})=>paint(o));
  function paint(o){
   const g=o.geometry, mat=o.material, position=g.attributes.position;
   const count=position.count, indices=g.index?.array, uv=g.attributes.uv;
   let vertices=geometryCache.get(g);
   if(!vertices){vertices=new Float32Array(count*7);geometryCache.set(g,vertices)}
   const flat=mat.isMeshBasicMaterial, rgb=mat.color??new T.Color(0xffffff);
   const mapped=mat.map?.image instanceof HTMLCanvasElement;
   const texR=mapped?srgb(rgb.r)/255:1,texG=mapped?srgb(rgb.g)/255:1,texB=mapped?srgb(rgb.b)/255:1;
   const shapeNormals=g.userData.smoothLighting&&!flat?g.attributes.normal:null;
   let shades=shapeNormals&&!mapped?shadeCache.get(g):null,surfaceLight=shapeNormals&&mapped?surfaceLightCache.get(g):null;
   if(shapeNormals){
    if(mapped&&!surfaceLight){surfaceLight=new Float32Array(count);surfaceLightCache.set(g,surfaceLight)}
    if(!mapped&&!shades){shades=new Float32Array(count*3);shadeCache.set(g,shades)}
    normalMatrix.getNormalMatrix(o.matrixWorld);
   }
   const emissive=mat.emissive, e=mat.emissiveIntensity||0;
   let texture=mapped?pixelCache.get(mat.map.image):null;
   if(mapped&&(!texture||texture.version!==mat.map.version)){
    const source=mat.map.image;
    texture={version:mat.map.version,width:source.width,height:source.height,data:source.getContext('2d').getImageData(0,0,source.width,source.height).data};
    pixelCache.set(source,texture);
   }
   clipMat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
   for(let i=0;i<count;i++){
    const j=i*7;
    world.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
    if(shades||surfaceLight){
     normal.fromBufferAttribute(shapeNormals,i).applyNormalMatrix(normalMatrix);
     const strength=skyBounce(normal.x,normal.y,normal.z,world.x,world.y,world.z);
     if(surfaceLight)surfaceLight[i]=Math.sqrt(strength)*.95;
     else{
      const k=i*3;
      shades[k]=byte(srgb(rgb.r*strength+(emissive?.r??0)*e*.39));
      shades[k+1]=byte(srgb(rgb.g*strength+(emissive?.g??0)*e*.39));
      shades[k+2]=byte(srgb(rgb.b*strength+(emissive?.b??0)*e*.38));
     }
    }
    projected.fromBufferAttribute(position,i).applyMatrix4(clipMat);
    vertices[j]=(projected.x+1)*width*.5;vertices[j+1]=(1-projected.y)*height*.5;vertices[j+2]=projected.z;
    vertices[j+3]=world.x;vertices[j+4]=world.y;vertices[j+5]=world.z;
    const m=clipMat.elements;
    vertices[j+6]=1/(m[3]*position.getX(i)+m[7]*position.getY(i)+m[11]*position.getZ(i)+m[15]);
   }
   const size=indices?.length??count, p=picture.data;
   for(let i=0;i<size;i+=3){
    const ai=indices?indices[i]:i,bi=indices?indices[i+1]:i+1,ci=indices?indices[i+2]:i+2;
    const a=ai*7,b=bi*7,c=ci*7;
    if(vertices[a+6]<=0||vertices[b+6]<=0||vertices[c+6]<=0)continue;
    const ax=vertices[a],ay=vertices[a+1],bx=vertices[b],by=vertices[b+1],cx=vertices[c],cy=vertices[c+1];
    const area=cross(bx-ax,by-ay,cx-ax,cy-ay);
    if(Math.abs(area)<.001||(area>0&&mat.side!==T.DoubleSide))continue;
    const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)));
    const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));
    if(x1<x0||y1<y0)continue;
    const ux=vertices[b+3]-vertices[a+3],uy=vertices[b+4]-vertices[a+4],uz=vertices[b+5]-vertices[a+5];
    const vx=vertices[c+3]-vertices[a+3],vy=vertices[c+4]-vertices[a+4],vz=vertices[c+5]-vertices[a+5];
    normal.set(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx).normalize();
    const nx=normal.x,ny=normal.y,nz=normal.z;
    const x=(vertices[a+3]+vertices[b+3]+vertices[c+3])/3;
    const y=(vertices[a+4]+vertices[b+4]+vertices[c+4])/3;
    const z=(vertices[a+5]+vertices[b+5]+vertices[c+5])/3;
    const value=flat?1:skyBounce(nx,ny,nz,x,y,z);
    const R=byte(srgb(rgb.r*value+(emissive?.r??0)*e*.39));
    const G=byte(srgb(rgb.g*value+(emissive?.g??0)*e*.39));
    const B=byte(srgb(rgb.b*value+(emissive?.b??0)*e*.38));
    const iArea=1/area, za=vertices[a+2],zb=vertices[b+2],zc=vertices[c+2];
    const ibx=(cy-ay)*iArea,icx=(ay-by)*iArea;
    const u0=texture?uv.getX(ai):0,u1=texture?uv.getX(bi):0,u2=texture?uv.getX(ci):0;
    const v0=texture?uv.getY(ai):0,v1=texture?uv.getY(bi):0,v2=texture?uv.getY(ci):0;
    for(let py=y0;py<=y1;py++){
     const dy=py+.5-ay, dx=x0+.5-ax;
     let BaryB=(dx*(cy-ay)-dy*(cx-ax))*iArea;
     let BaryC=((bx-ax)*dy-(by-ay)*dx)*iArea;
     let index=py*width+x0;
     for(let px=x0;px<=x1;px++,index++,BaryB+=ibx,BaryC+=icx){
      const A=1-BaryB-BaryC;
      if(A<-.00001||BaryB<-.00001||BaryC<-.00001)continue;
      const depth=A*za+BaryB*zb+BaryC*zc;
      if(depth>=zBuffer[index])continue;
      const q=index*4;
      if(texture){
       const pa=A*vertices[a+6],pb=BaryB*vertices[b+6],pc=BaryC*vertices[c+6],sum=pa+pb+pc;
       const tx=clamp(Math.round((pa*u0+pb*u1+pc*u2)/sum*(texture.width-1)),0,texture.width-1);
       const ty=clamp(Math.round((1-(pa*v0+pb*v1+pc*v2)/sum)*(texture.height-1)),0,texture.height-1);
       const n=(ty*texture.width+tx)*4;
       const finish=flat?1:surfaceLight?(pa*surfaceLight[ai]+pb*surfaceLight[bi]+pc*surfaceLight[ci])/sum:Math.sqrt(value)*.95;
       if(mat.userData.softWeave){
        // Estimate coverage across neighboring yarns: hard cutouts turn to
        // moiré when the thin mesh is viewed across the meeting table.
        const coverage=meshCoverage+(texture.data[n+3]/255-meshCoverage)*.11;
        p[q]+=(texture.data[n]*finish*.985-p[q])*coverage;
        p[q+1]+=(texture.data[n+1]*finish-p[q+1])*coverage;
        p[q+2]+=(texture.data[n+2]*finish*1.04-p[q+2])*coverage;
        p[q+3]+=(255-p[q+3])*coverage;
        continue;
       }
       if(mat.alphaTest>0&&texture.data[n+3]<mat.alphaTest*255)continue;
       let sun=0,glint=0;
       if(ny>.25&&mat.userData.sunReceiver){
        const wx=(pa*vertices[a+3]+pb*vertices[b+3]+pc*vertices[c+3])/sum;
        const wy=(pa*vertices[a+4]+pb*vertices[b+4]+pc*vertices[c+4])/sum;
        const wz=(pa*vertices[a+5]+pb*vertices[b+5]+pc*vertices[c+5])/sum;
        sun=directSun(wx,wy,wz)*.50*ny;
        if(mat.userData.windowReflection&&ny>.68)glint=windowBounce(wx,wy,wz,eye.x,eye.y,eye.z)*mat.userData.windowReflection*.53;
       }
       const daylight=flat?1:.985,skyTint=flat?1:1.04;
       p[q]=texture.data[n]*(finish*daylight+sun)*texR*(1-glint)+210*glint;
       p[q+1]=texture.data[n+1]*(finish+sun*.88)*texG*(1-glint)+227*glint;
       p[q+2]=texture.data[n+2]*(finish*skyTint+sun*.72)*texB*(1-glint)+248*glint;
      }else if(shades){
       const ra=ai*3, rb=bi*3, rc=ci*3;
       p[q]=A*shades[ra]+BaryB*shades[rb]+BaryC*shades[rc];
       p[q+1]=A*shades[ra+1]+BaryB*shades[rb+1]+BaryC*shades[rc+1];
       p[q+2]=A*shades[ra+2]+BaryB*shades[rb+2]+BaryC*shades[rc+2];
      }else{
       // Soft grounding under the table and seating, rather than a hard flat floor.
       let shade=1,sun=0;
       if(ny>.95 && o.material.userData.officeGround){
        const pa=A*vertices[a+6],pb=BaryB*vertices[b+6],pc=BaryC*vertices[c+6],sum=pa+pb+pc;
        const gx=(pa*vertices[a+3]+pb*vertices[b+3]+pc*vertices[c+3])/sum;
        const gz=(pa*vertices[a+5]+pb*vertices[b+5]+pc*vertices[c+5])/sum;
        const tableShadow=Math.max(0,1-((gx-.05)/1.70)**4)*Math.max(0,1-((gz-.39)/2.42)**6);
        const row=Math.min(Math.abs(gz+1.02),Math.abs(gz-.36),Math.abs(gz-1.74));
        const chairShadow=Math.max(0,1-((Math.abs(gx)-1.43)/.57)**2-(row/.55)**2);
        shade=.98-tableShadow*.23-chairShadow*.23;
        sun=directSun(gx,y,gz)*(.42-chairShadow*.15);
       }
       p[q]=R*(shade+sun);p[q+1]=G*(shade+sun*.88);p[q+2]=B*(shade+sun*.71);
      }
      zBuffer[index]=depth;
      p[q+3]=255;
     }
    }
   }
  }
  ctx.putImageData(picture,0,0);
 }
 return {domElement,setSize,render};
}

try {
  if (art && visual) {
    buildRoom();
    // buildRoom has drawn and attached the first frame, on GPU or software.
    window.dispatchEvent(new Event('lamha-room-first-frame'));
  }
} catch (error) {
  // The existing illustrated room and independent form remain available without WebGL.
  console.warn('Lamha meeting room is using the illustrated fallback.',error);
}
