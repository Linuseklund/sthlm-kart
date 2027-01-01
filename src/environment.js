import * as T from 'three'
import water from './geo/water.json' with {type:'json'}
import sky from './geo/sky.json' with {type:'json'}
import atlas from './geo/lighting.json' with {type:'json'}
const az=sky.azimuth*Math.PI/180,el=sky.elevation*Math.PI/180
export const sunVector=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))
export const skylight=()=>new T.LightProbe(new T.SphericalHarmonics3().fromArray(sky.sh),.59)

function pixel(r,g,b){
 const map=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1)
 map.needsUpdate=true
 return map
}
export const environment={
 evening:{value:pixel(106,126,160)},cityLight:{value:pixel(255,255,0)},waterMask:{value:pixel(0,0,0)},
 waterBox:{value:new T.Vector4(...water)},airSteps:{value:6},farLimit:{value:570},field:{value:new T.Vector4()},limits:{value:new T.Vector2()},settingSun:{value:sunVector}
}
let loading=false
export function lightingFor(k){
 const [x,z,u,v,w,h]=atlas.bounds[k]
 environment.field.value.set(x,z,u,v)
 environment.limits.value.set(w,h)
 if(loading||typeof document==='undefined')return
 loading=true
 for(const name of ['evening','cityLight','waterMask']){
  const img=document.getElementById(name)
  function upload(){
   const texture=new T.Texture(img)
   if(name==='evening'){
    texture.colorSpace=T.SRGBColorSpace
    texture.wrapS=T.RepeatWrapping
   }
   texture.needsUpdate=true
   environment[name].value.dispose()
   environment[name].value=texture
  }
  if(img?.naturalWidth)upload()
  else img?.addEventListener?.('load',upload,{once:true})
 }
}
export const panorama=`
 uniform sampler2D evening;
 uniform vec3 settingSun;
 vec2 skyUV(vec3 d){
  return vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
 }
 vec3 sunset(vec3 d,float level){
  vec3 clouds=textureLod(evening,skyUV(d),level).rgb;
  float l=max(dot(d,settingSun),0.);
  vec3 light=clouds*vec3(1.,.86,.825);
  light+=vec3(1.,.51,.19)*(.20*pow(l,15.)+.38*pow(l,250.));
  return light;
 }
`
export const lightingMap=`
 uniform sampler2D cityLight;
 uniform vec4 field;
 uniform vec2 limits;
 const float fieldStep=${atlas.step};
 vec2 fieldUv(vec3 p){
  vec2 texel=clamp((p.xz-field.xy)/fieldStep,vec2(1.),limits-1.);
  vec2 uv=(field.zw+texel)/${atlas.size.toFixed(1)};
  return vec2(uv.x,1.-uv.y);
 }
`

// Blocker search followed by a variable-radius filter on the game's
// directional shadow map. World-space penumbra grows with separation.
const contactShadow=`
float getShadow(sampler2D depths,vec2 size,float strength,float bias,float radius,vec4 projected){
 vec3 p=projected.xyz/projected.w;
 if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
 float comparison=p.z+bias;
 vec2 pixelSize=1./size;
 float separation=0.,blockers=0.;
 for(int i=0;i<5;i++){
  vec2 tap=vec2(0.);
  if(i==1)tap=vec2(-1.6,-.6);
  if(i==2)tap=vec2(.6,-1.6);
  if(i==3)tap=vec2(1.6,.6);
  if(i==4)tap=vec2(-.6,1.6);
  float dz=comparison-unpackRGBAToDepth(texture2D(depths,p.xy+tap*pixelSize));
  if(dz>0.){separation+=dz;blockers+=1.;}
 }
 if(blockers<.5)return 1.;
 float gap=separation*799./blockers;
 float spread=clamp(.52+gap*radius,.52,5.6);
 float edge=min(min(p.x,p.y),min(1.-p.x,1.-p.y));
 float coverage=strength*smoothstep(0.,.052,edge);
 if(blockers>4.5&&spread<1.6)return 1.-coverage;
 vec2 axis=vec2(.88,.46);
 float lit=0.;
 for(int i=0;i<9;i++){
  vec2 delta=axis*(float(i)+1.)*.105*spread;
  lit+=texture2DCompare(depths,p.xy+delta*pixelSize,comparison);
  axis=mat2(-.7374,.6755,-.6755,-.7374)*axis;
 }
 return mix(1.,lit/9.,coverage);
}
`
export function soften(shader){
 const chunk=T.ShaderChunk.shadowmap_pars_fragment
 const begin=chunk.indexOf('float getShadow('),end=chunk.indexOf('vec2 cubeToUV',begin)
 if(begin<0||end<0)throw Error('Unexpected Three.js shadow shader')
 shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',chunk.slice(0,begin)+contactShadow+chunk.slice(end))
}
