import * as T from 'three'
import {environment,lightingMap,panorama,soften} from './environment.js'
import {shoulder} from './film.js'
import {variation} from './instances.js'

// Roughness, metallic fraction and weathering profile. Base pigment comes
// from the original atlas, per-vertex colours or instance paint.
export const finishes={
 plaster:[.94,0,1],glass:[.105,0,2],copper:[.58,.42,3],steel:[.31,.91,4],
 stone:[.84,0,5],paint:[.29,.08,6],rubber:[.88,0,7],water:[.16,0,8],
 cloth:[.94,0,9],wood:[.75,0,10],asphalt:[.83,0,11],slate:[.63,.18,12],
 iron:[.55,.65,4],brass:[.32,.82,4],clay:[.88,0,5],leaf:[.72,0,9]
}
const catalog=new Map()
for(const [kind,colors] of Object.entries({
 copper:[0x38847c,0x346861,0x367a71,0x235851],
 glass:[0x263e52,0x50758c,0x638397,0x233d50,0x29354a,0x254557,0x628296],
 iron:[0x203448,0x21334a,0x253343,0x506167,0x363944,0x505568,0x694831,0x273440,0x526372],
 steel:[0x89969f,0x84939a,0x99a8af,0xbcc0c3,0xd5d9de,0xd0d5da,0xa2acb0],
 brass:[0xd69821,0xffd76a,0xd2a65e,0xffc336],rubber:[0x191923,0x1b1b24,0x141721,0x252731],
 wood:[0x694534,0x5e4936,0x735140,0x58402f],slate:[0x414553,0x444146,0x48525c,0x6a483d],
 paint:[0xf5f6fa,0x4a6584,0xe8e5e0,0x5e616a,0x843d31,0x213451,0xa9bbc0]
}))for(const c of colors)catalog.set(c,kind)
export function finishFor(c,fallback){return catalog.get(c)||fallback}
export function packed(type,exposure=1){
 const [rough,metal,id]=finishes[type]
 return [Math.round(rough*255),Math.round(metal*255),id,Math.round(exposure*255)]
}
export function setFinish(geometry,bytes,instanced=false){
 const Attribute=instanced?T.InstancedBufferAttribute:T.BufferAttribute
 geometry.setAttribute('finish',new Attribute(new Uint8Array(bytes),4,true))
}

// Tileable, packed mineral grain, run-off, mottling and scratches.
// Generated once and mipmapped so the fine texture settles at a distance.
function wearMap(){
 const n=256,bytes=new Uint8Array(n*n*4)
 function noise(x,y,w,h){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const hash=(u,v)=>variation((u%w)*317+(v%h)*1013+w)
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x),u=x/n,v=y/n
  const cloud=noise(u*8,v*8,8,8)*.62+noise(u*24,v*24,24,24)*.38
  bytes[i]=255*variation(i+11)
  bytes[i+1]=255*(.6*noise(u*96+cloud,v*4,96,4)+.4*noise(u*24,v*3,24,3))
  bytes[i+2]=255*cloud
  bytes[i+3]=255*noise(u*7,v*160,7,160)
 }
 const map=new T.DataTexture(bytes,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
const wear=wearMap()
const vary=`
 varying vec3 streetPosition;
 varying vec3 localPoint;
 varying vec4 surfaceData;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 varying vec3 eyeShadow;
 #endif
`
// March through air and the shallow layer over mapped water. Testing
// samples against the same sun depth as the streets keeps light shafts
// anchored to buildings as the camera moves.
const atmosphere=`
 uniform sampler2D waterMask;
 uniform vec4 waterBox;
 uniform int airSteps;
 uniform float farLimit;
 vec3 throughAir(vec3 lit,vec3 world){
  vec3 ray=world-cameraPosition;
  float metres=max(.01,length(ray));
  // Most foreground pixels are the kart and the first few metres of road.
  // Keep the same extinction curve without tracing these short rays.
  float depth=metres*(.00185+.000003*metres);
  float veil=1.-exp(-depth);
  vec3 foreground=mix(lit,vec3(.46,.48,.54),veil*smoothstep(3.,7.,metres));
  if(metres<9.)return foreground;
  float towards=max(dot(ray/metres,settingSun),0.);
  float halo=pow(towards,8.)+.7*pow(towards,120.);
  float beam=0.,mist=0.,brightMist=0.;
  float phase=fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)));
  float stepSize=1./float(airSteps);
  for(int i=0;i<airSteps;i++){
   float t=(float(i)+.25+.5*phase)*stepSize;
   vec3 p=cameraPosition+t*ray;
   float light=.76;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec3 shadow=mix(eyeShadow,vDirectionalShadowCoord[0].xyz,t);
    if(all(greaterThan(shadow,vec3(0.)))&&all(lessThan(shadow,vec3(1.))))
     light=texture2DCompare(directionalShadowMap[0],shadow.xy,shadow.z-.0004);
   #endif
   beam+=light;
   if(p.y<7.&&p.y>-.6){
    vec2 uv=(p.xz-waterBox.xy)/waterBox.zw;
    float water=textureLod(waterMask,vec2(uv.x,1.-uv.y),0.).r;
    float density=water*exp(-max(0.,p.y+.2)*.49);
    mist+=density;brightMist+=density*light;
   }
  }
  if(mist>.001){
   float clouds=textureLod(wearMap,(cameraPosition.xz+.5*ray.xz)/205.,1.).b;
   float variation=.56+.95*clouds;
   mist*=variation;brightMist*=variation;
  }
  beam*=stepSize;
  vec3 haze=mix(vec3(.39,.455,.565),vec3(.605,.515,.47),beam);
  haze+=vec3(.30,.135,.043)*halo*(.18+.82*beam);
  vec3 vapour=vec3(.38,.47,.56)+vec3(.31,.18,.104)*brightMist/max(.01,mist)*(1.+.55*halo);
  vec3 result=mix(mix(lit,haze,veil),vapour,1.-exp(-mist*stepSize*metres*.012));
  // Hide the far clip, even on the shorter multiplayer draw distance.
  if(metres>farLimit*.62)
   result=mix(result,sunset(ray/metres,0.),smoothstep(farLimit*.62,farLimit*.99,metres));
  return mix(foreground,result,smoothstep(9.,15.,metres));
 }
`
const weathering=`
 float kind=surfaceData.z;
 float pane=1.-step(.4,abs(kind-2.));
 float patina=1.-step(.4,abs(kind-3.));
 float plaster=1.-step(.4,abs(kind-1.));
 float lake=1.-step(.4,abs(kind-8.));
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 vec2 plane=vec2(localPoint.x+localPoint.z*.71,localPoint.y+.19*localPoint.z);
 if(abs(wn.y)>.73&&patina<.5)plane=localPoint.xz;
 vec4 grain=texture2D(wearMap,plane*.68);
 vec4 stains=texture2D(wearMap,plane*.134);
 float relief=grain.r-.5;
 float grime=smoothstep(.55,.85,stains.g+.15*(stains.b-.5));
 float foot=1.-smoothstep(.06,1.55,streetPosition.y);
 float scratch=smoothstep(.75,.95,grain.a)*smoothstep(.5,.8,grain.b);
 roughnessFactor=clamp(surfaceData.x+.105*relief+.065*grime,.085,1.);
 metalnessFactor=surfaceData.y;
 diffuseColor.rgb*=1.+.084*relief+.14*(stains.b-.5);
 if(plaster>.5){
  diffuseColor.rgb*=1.-.17*grime-.22*foot-.12*smoothstep(.7,.88,grain.b);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.30,.23),scratch*.31);
 }
 if(patina>.5){
  float oxide=smoothstep(.23,.71,.64*stains.b+.36*grain.g);
  float run=smoothstep(.57,.84,stains.g*.7+grain.g*.3);
  diffuseColor.rgb=mix(vec3(.028,.104,.085),vec3(.113,.405,.308),oxide);
  diffuseColor.rgb*=1.-.74*run;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.20,.076),.5*scratch);
  roughnessFactor=.39+.34*oxide;metalnessFactor=.65-.41*oxide;
 }
 if(abs(kind-4.)<.4||abs(kind-6.)<.4){
  float abrasion=scratch*(.38+.52*foot);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.32,.28),abrasion*.53);
  roughnessFactor+=.22*abrasion;
 }
 if(abs(kind-5.)<.4||abs(kind-11.)<.4){
  diffuseColor.rgb*=.94+.28*relief+.23*(grain.b-.5)-.14*grime;
  roughnessFactor-=.09*stains.g;
 }
 vec3 bump=vec3(relief,grain.g-.5,grain.b-.5);
 normal=normalize(normal+mat3(viewMatrix)*bump*(.032+.13*plaster+.08*patina+.14*lake));
 vec3 fieldSample=texture2D(cityLight,fieldUv(streetPosition+wn*1.14)).rgb;
 float openSky=mix(fieldSample.r,fieldSample.g,smoothstep(1.,12.,streetPosition.y));
 openSky=mix(openSky,1.,smoothstep(12.,26.,streetPosition.y));
 float cavity=surfaceData.w;
 float ao=(.52+.48*openSky)*cavity;
`
const indirect=`
 reflectedLight.indirectDiffuse*=ao*vec3(.91,.984,1.045);
 vec3 bounce=vec3(1.,.53,.25)*fieldSample.b*.27*(1.-smoothstep(9.,23.,streetPosition.y));
 reflectedLight.indirectDiffuse+=bounce*material.diffuseColor*cavity;
 float gloss=max(metalnessFactor,1.-smoothstep(.5,.75,roughnessFactor));
 if(gloss>.001){
  vec3 eye=normalize(vViewPosition);
  vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  float edge=pow(1.-clamp(dot(eye,normal),0.,1.),5.);
  float horizon=smoothstep(-.26,.15,reflected.y);
  vec3 env=sunset(reflected,clamp(roughnessFactor*7.,.5,6.));
  env=mix(vec3(.13,.105,.094),env,horizon);
  vec3 fresnel=mix(vec3(.044),diffuseColor.rgb,metalnessFactor);
  fresnel=mix(fresnel,vec3(.91),edge);
  reflectedLight.indirectSpecular+=gloss*env*(fresnel*(1.-.81*roughnessFactor)+.19*pane+.31*lake)*ao;
 }
`

export function pbr(type,options={},mixed=false,moving=false){
 const [roughness,metalness,id]=finishes[type]
 const mat=new T.MeshStandardMaterial({roughness,metalness,...options})
 mat.name=type
 mat.customProgramCacheKey=()=>[type,mixed,moving].join('-')
 mat.onBeforeCompile=shader=>{
  soften(shader)
  Object.assign(shader.uniforms,environment,{wearMap:{value:wear}})
  shader.vertexShader=vary+(mixed?'attribute vec4 finish;\n':'')+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 local=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    local=instanceMatrix*local;
   #endif
   streetPosition=(modelMatrix*local).xyz;
   localPoint=${moving?'local.xyz':'streetPosition'};
   surfaceData=${mixed?'finish*vec4(1.,1.,255.,1.)':'vec4('+roughness+','+metalness+','+id+'.0,1.)'};
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    eyeShadow=(directionalShadowMatrix[0]*vec4(cameraPosition,1.)).xyz;
   #endif
  `)
  shader.fragmentShader=vary+panorama+lightingMap+shoulder+'uniform sampler2D wearMap;\n'+shader.fragmentShader
   .replace('void main() {',atmosphere+'\nvoid main() {')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+weathering)
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+indirect)
   .replace('#include <opaque_fragment>','outgoingLight=throughAir(outgoingLight,streetPosition);\n outgoingLight=highlights(outgoingLight);\n#include <opaque_fragment>')
   .replace('#include <fog_fragment>','')
 }
 return mat
}
