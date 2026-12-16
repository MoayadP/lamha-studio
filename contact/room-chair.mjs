// Rounded, tapered task-chair frame. The y- and z-curves keep the profile
// shaped around the lumbar area instead of making it a flat rectangle.
const signedPow=(x,p)=>Math.sign(x)*Math.abs(x)**p;
const bell=(n,w)=>Math.exp(-((n/w)**2));
export function backDepth(x,y){
 const v=(y-.76)/.83;
 return .322+.133*v-.069*bell(v-.29,.245)-.070*(x/.34)**2;
}
export function chairProfile(u,part='back'){
 const angle=Math.PI*2*(u%1);
 if(part==='head'){
  const x=.222*signedPow(Math.cos(angle),.64);
  const y=1.770+.101*signedPow(Math.sin(angle),.57)-.009*(x/.222)**2;
  return [x,y,.428-.059*(x/.222)**2+.028*(y-1.77)];
 }
 const s=signedPow(Math.sin(angle),.52),y=1.177+.416*s;
 const x=(.319+.037*s+.024*bell(s+.25,.46))*signedPow(Math.cos(angle),.51);
 return [x,y,backDepth(x,y)];
}
export function chairPanelSample(u,v,part='back'){
 const [px,py]=chairProfile(u,part);
 const head=part==='head',cy=head?1.770:1.177;
 const x=px*v,y=cy+(py-cy)*v;
 const z=head?.428-.059*(x/.222)**2+.028*(y-1.77):backDepth(x,y);
 return {point:[x,y,z],uv:[.5+x/(head?.45:.74),.5+(y-cy)/(head?.22:.86)]};
}
// Dense crossed warp and weft: even the fine gaps retain a charcoal veil.
export const meshCoverage=.84;
export function meshSwatch(x,y){
 const u=x*Math.PI/3,v=y*Math.PI/3;
 const warp=Math.cos(u)**6,weft=Math.cos(v+Math.sin(u)*.27)**6;
 const grain=((x*29+y*17)%11)/10-.5;
 return {tone:57+(warp-weft)*8+6*grain,alpha:Math.round(172+83*Math.min(1,Math.max(warp,weft)*2.65))};
}
