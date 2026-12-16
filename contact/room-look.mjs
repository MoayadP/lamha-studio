// Local, deterministic architectural finishes and the small glazing material.
// The scene still renders directly to the screen; the glass has no frame texture.
export const finishes=Object.freeze({
  plaster:{rgb:[177,164,150]},
  side:{rgb:[183,172,157]},
  ceiling:{rgb:[168,161,152]},
  stone:{rgb:[145,139,130]},
  rug:{rgb:[124,113,102]},
  linen:{rgb:[212,198,178]},
  slats:{rgb:[136,111,86]},
  clay:{rgb:[132,85,56]},
  upholstery:{rgb:[53,54,56],size:[512,512]}
});
const clamp01=n=>Math.max(0,Math.min(1,n));
const smooth=(a,b,x)=>{const f=clamp01((x-a)/(b-a));return f*f*(3-2*f)};
const bell=(n,w)=>Math.exp(-((n/w)**2));
const gauss=(u,v,x,y,sx,sy)=>Math.exp(-(((u-x)/sx)**2+((v-y)/sy)**2));
// Two-scale value noise fixed to the material rather than to camera pixels.
const grainLevels=Object.freeze({plaster:16,side:15,ceiling:9,stone:19,rug:12,linen:9,slats:7,oak:7,clay:11,upholstery:4});
function cellNoise(x,y){
  let h=(Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^0x61c88647)>>>0;
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296-.5;
}
export function finishGrain(name,x,y){
  const level=grainLevels[name]??4;
  const px=x*.24,py=y*.24,ix=Math.floor(px),iy=Math.floor(py);
  const sx=px-ix,sy=py-iy,fx=sx*sx*(3-2*sx),fy=sy*sy*(3-2*sy);
  const a=cellNoise(ix+37,iy-21),b=cellNoise(ix+38,iy-21);
  const c=cellNoise(ix+37,iy-20),d=cellNoise(ix+38,iy-20);
  const near=a+(b-a)*fx,far=c+(d-c)*fx;
  return level*(.68*(near+(far-near)*fy)+.32*cellNoise(x|0,y|0));
}

export function finishTone(name,u,v,x,y){
  const speckle=finishGrain(name,x,y);
  const aggregates=Math.sin(u*44+Math.sin(v*28))*Math.cos(v*37+Math.sin(u*49));
  switch(name){
    case 'plaster':
      return 21*gauss(u,v,.17,.48,.60,.48)-11*smooth(.5,1,u)-10*bell(v,.19)-4*bell(1-v,.14)+speckle+aggregates*1.1;
    case 'side':
      return 13*bell(u-.54,.55)-8*bell(v,.17)+5*Math.sin(Math.PI*v)+speckle+aggregates;
    case 'ceiling':
      return 18*gauss(u,v,.22,.46,.58,.55)-8*smooth(.48,1,u)-5*bell(v,.15)+speckle;
    case 'stone':
      return 11*gauss(u,v,.22,.47,.45,.55)+aggregates*2+speckle-6*smooth(.52,1,u);
    case 'rug': {
      const along=Math.cos(x*Math.PI/2),across=Math.sin(y*Math.PI/2);
      const table=gauss(u,v,.5,.5,.21,.37);
      const legs=gauss(u,v,.5,.27,.15,.043)+gauss(u,v,.5,.73,.15,.043);
      const chairs=(bell(u-.27,.07)+bell(u-.73,.07))*(bell(v-.26,.07)+bell(v-.51,.07)+bell(v-.76,.07));
      return -19*table-17*legs-15*chairs+2*along+1.4*across+speckle+aggregates*1.7;
    }
    case 'clay':
      return speckle+5*bell(v-.86,.17)-5*bell(v,.20);
    case 'upholstery': {
      // Alternating fine warp and weft; restrained contrast reads as cloth
      // in close-up while mipmaps keep the overview free of a heavy grid.
      const a=x*Math.PI/4,b=y*Math.PI/4;
      const threads=.5+.5*Math.cos(a*2),cross=.5+.5*Math.cos(b*2);
      const over=Math.cos(a)*Math.cos(b);
      return (threads+cross-1)*3.2+(threads-cross)*over*3.4+speckle;
    }
    case 'linen':
      return 5*Math.sin(x*Math.PI/2)+3*Math.cos(y*Math.PI/2)+speckle;
    default:
      return 5*Math.sin(u*28+.6*Math.sin(v*22))+3*Math.sin(u*57+v*.78)+speckle;
  }
}

// A gentle reflection over the glass itself. No render-target allocation,
// screen-space distortion or extension requirements.
// A small independent GLSL value-noise implementation for glass highlights.
export const surfaceNoiseGLSL=`
  float grainCell(vec2 p) {
    vec3 n=fract(vec3(p.x,p.y,p.x)*vec3(.11369,.13787,.17389));
    n+=dot(n,n.yzx+vec3(19.17));
    return fract((n.x+n.y)*n.z);
  }
  float surfaceNoise(vec2 p) {
    vec2 i=floor(p),f=fract(p);
    vec2 w=f*f*(3.0-2.0*f);
    return mix(mix(grainCell(i),grainCell(i+vec2(1.0,0.0)),w.x),
               mix(grainCell(i+vec2(0.0,1.0)),grainCell(i+vec2(1.0)),w.x),w.y)-.5;
  }
`;
export const glassVertexShader='varying vec2 pane; void main(){pane=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
export const glassFragmentShader=[
  'varying vec2 pane;',
  surfaceNoiseGLSL,
  'void main(){',
  '  vec2 p=(pane-vec2(.72,.58))*vec2(1.0,1.35);',
  '  float bounce=exp(-dot(p,p)*7.0);',
  '  float axis=(pane.x+pane.y*.18-.36)*10.0;',
  '  float strip=exp(-axis*axis);',
  '  float margin=smoothstep(.0,.08,pane.y)*(1.0-smoothstep(.82,1.0,pane.y));',
  '  vec3 reflected=mix(vec3(.64,.80,.96),vec3(1.0,.92,.79),bounce);',
  '  float grain=surfaceNoise(pane*vec2(238.0,98.0));',
  '  gl_FragColor=vec4(reflected,(.032*strip+.105*bounce)*margin*(1.0+.34*grain));',
  '}'
].join('\n');

export function sunPenumbra(edge,mullion){
  return smooth(-.085,.14,edge)*smooth(.010,.102,mullion);
}

// Analytic single-bounce reflection of the real room window. The reflective
// ray intersects a bounded aperture, so it follows the eye, not the viewport.
export const windowOptics=Object.freeze({x:-3.765,y:2.55,z:-.34,halfHeight:.95,halfWidth:2.22,softness:.27});
export function windowBounce(x,y,z,eyeX,eyeY,eyeZ){
  const step=x-eyeX, height=eyeY-y;
  if(step>=-.002||height<=0)return 0;
  const t=(windowOptics.x-x)/step;
  if(t<=0)return 0;
  const dy=Math.abs(y+height*t-windowOptics.y),dz=Math.abs(z+(z-eyeZ)*t-windowOptics.z);
  const a=windowOptics;
  const edge=(half,v)=>1-smooth(half-a.softness,half+a.softness,v);
  return edge(a.halfHeight,dy)*edge(a.halfWidth,dz);
}

export const reflectionVertexShader=`
  varying vec3 surfacePoint;
  varying vec3 surfaceNormal;
  void main() {
    surfacePoint=(modelMatrix*vec4(position,1.0)).xyz;
    surfaceNormal=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`;
export const reflectionFragmentShader=`
  varying vec3 surfacePoint;
  varying vec3 surfaceNormal;
  uniform vec3 aperture;
  uniform vec2 opening;
  uniform float softness;
  uniform float strength;
  ${surfaceNoiseGLSL}
  void main() {
    vec3 n=normalize(surfaceNormal);
    if(n.y < .68) discard;
    vec3 viewDir=normalize(cameraPosition-surfacePoint);
    vec3 reflected=reflect(-viewDir,n);
    if(reflected.x >= -.002 || reflected.y <= 0.0) discard;
    float t=(aperture.x-surfacePoint.x)/reflected.x;
    if(t<=0.0) discard;
    vec2 hit=(surfacePoint+reflected*t).yz-aperture.yz;
    vec2 border=vec2(1.0)-smoothstep(opening-softness,opening+softness,abs(hit));
    float bars=mix(.70,1.0,smoothstep(.02,.23,min(abs(abs(hit.y)-.37),abs(abs(hit.x)-.74))));
    float facing=1.0-clamp(dot(viewDir,n),0.0,1.0);
    float fresnel=.57+.43*facing*facing;
    vec3 tint=mix(vec3(.94,.81,.67),vec3(.55,.74,1.),smoothstep(-.8,.8,hit.x));
    float grain=surfaceNoise(surfacePoint.xz*94.0);
    gl_FragColor=vec4(tint, border.x*border.y*bars*fresnel*strength*(1.0+.48*grain));
    #include <colorspace_fragment>
  }
`;
