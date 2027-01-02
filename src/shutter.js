import * as T from 'three'
import {sunVector} from './environment.js'
import {filmUniforms,printFilm,projectSun} from './film.js'

// Fraction of one rendered interval, centred on the current camera pose.
export const shutterFraction=180/360

// Map a pixel's current homogeneous clip coordinates into the last frame.
// Slot 0 is the city. The other four slots track three rivals and a patrol.
export function exposureHistory(actors){
 const last=new T.Matrix4(),current=new T.Matrix4(),inverse=new T.Matrix4()
 const positions=actors.map(()=>new T.Matrix4()),visible=actors.map(()=>false)
 const maps=Array.from({length:5},()=>new T.Matrix4())
 const old=new T.Vector3(),position=new T.Vector3()
 let stamp,lastShot
 function advance(camera,now,shot,cut){
  current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
  const elapsed=now-stamp
  const expose=!cut&&shot===lastShot&&elapsed>0&&elapsed<150
  if(expose)maps[0].multiplyMatrices(last,inverse)
  else maps[0].identity()
  for(let i=0;i<actors.length;i++){
   const car=actors[i],map=maps[i+1]
   // Cars are direct children of the scene. The body is a rigid frame,
   // so equal motion of a rival and the camera cancels in screen space.
   car.updateMatrix()
   position.setFromMatrixPosition(car.matrix)
   old.setFromMatrixPosition(positions[i])
   if(expose&&visible[i]&&car.visible&&old.distanceToSquared(position)<144){
    map.copy(car.matrix).invert().multiply(inverse)
    map.premultiply(positions[i]).premultiply(last)
   }else map.identity()
   positions[i].copy(car.matrix)
   visible[i]=car.visible
  }
  stamp=now;lastShot=shot;last.copy(current)
  return expose
 }
 return {maps,advance}
}

// All vehicle surfaces are opaque. Preserve an ID in the unused alpha
// channel instead of rendering a second scene for silhouettes or velocity.
// Values 1..4 stay below 25% coverage of opaque street against a
// zero-alpha kart, so four-sample MSAA edges can't impersonate a rival.
const idScale=20
function identify(group,id,labels){
 group.traverse(mesh=>{
  if(!mesh.isMesh||mesh.material.transparent)return
  mesh.material.blending=T.NoBlending
  mesh.material.opacity=id/idScale
  labels.set(mesh.material,id/idScale)
 })
}

const fragmentShader=`
 uniform sampler2D frameColor;
 uniform highp sampler2D frameDepth;
 uniform vec2 pixels;
 uniform mat4 previousClip[5];
 uniform float shutter;
 uniform float farDepth;
 const float idScale=${idScale}.;
 uniform int maxPairs;
 varying vec2 uv0;
 ${printFilm}

 vec3 expose(){
  vec4 center=texture2D(frameColor,uv0);
  // Zero is the player's entire kart, driver, lights and exhaust.
  if(shutter==0.||center.a<.025)return center.rgb;
  int id=0;
  if(center.a<.997){
   id=int(floor(idScale*center.a+.5));
   if(id<1||id>4||abs(center.a*idScale-float(id))>.08)return center.rgb;
  }
  float depth=texture2D(frameDepth,uv0).r;
  vec2 ndc=uv0*2.-1.;
  vec4 clip=vec4(ndc,depth*2.-1.,1.);
  // A sky pixel has direction but no distance. A point at the camera
  // far plane would acquire a false translation, especially near edges.
  if(depth>=1.)clip.z=farDepth;
  vec4 before=previousClip[id]*clip;
  if(before.w<=.01)return center.rgb;
  vec2 trail=(before.xy/before.w-ndc)*(.5*shutter);
  float span=length(trail*pixels);
  if(span<.7)return center.rgb;
  int pairs=min(maxPairs,int(ceil(.38*span)));
  vec3 sum=center.rgb;
  float weight=1.;
  // Sample linear light at the midpoints of equal shutter intervals.
  // Reject the player's paint, other vehicles and depth discontinuities.
  float taps=float(2*pairs+1);
  vec2 stepUV=trail/taps;
  // Stratify long streaks to break up duplicate lamp posts and paving.
  // Stable screen-space noise avoids shimmer as the frame count changes.
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float jitter=(noise-.5)*smoothstep(1.4,4.,span/taps);
  for(int i=1;i<=pairs;i++){
   for(int side=-1;side<=1;side+=2){
    vec2 sampleUV=uv0+stepUV*((float(i)+jitter)*float(side));
    if(any(lessThan(sampleUV,vec2(0.)))||any(greaterThan(sampleUV,vec2(1.))))continue;
    vec4 c=textureLod(frameColor,sampleUV,0.);
    if(abs(c.a-center.a)>.012)continue;
    float z=textureLod(frameDepth,sampleUV,0.).r;
    float gap=abs(depth-z)/max(.00008,1.-depth);
    // A passing pole uncovers the street behind it. Let that background
    // soften its contour without borrowing any vehicle pixels.
    float w=1.-smoothstep(.14,.46,gap);
    if(id==0&&z>depth)w=max(w,.58*smoothstep(3.,12.,span));
    sum+=w*c.rgb;
    weight+=w;
   }
  }
  return sum/weight;
 }
 void main(){
  gl_FragColor=vec4(filmColor(expose()),1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=filmGrain(gl_FragColor.rgb);
 }
`

export function shutterPass(cars,me,patrol,springs,live,reduce=false){
 const actors=cars.filter((_,i)=>i!==me).map(state=>state.car)
 actors.push(patrol)
 const labels=new Map()
 actors.forEach((car,i)=>identify(car,i+1,labels))
 identify(cars[me].car,0,labels)
 identify(springs,0,labels)
 // The mirror renders straight to the page. Never send the internal
 // vehicle tags to the browser's alpha compositor.
 function mirror(renderer,root,camera){
  for(const mat of labels.keys())mat.opacity=1
  try{renderer.render(root,camera)}
  finally{for(const [mat,alpha] of labels)mat.opacity=alpha}
 }
 const history=exposureHistory(actors)
 const target=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  colorSpace:T.SRGBColorSpace
 })
 const size=new T.Vector2()
 const uniforms={
  ...filmUniforms(),
  frameColor:{value:target.texture},frameDepth:{value:target.depthTexture},
  pixels:{value:size},previousClip:{value:history.maps},farDepth:{value:1},
  maxPairs:{value:6},shutter:{value:0}
 }
 const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,
  vertexShader:`varying vec2 uv0;
   void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const triangle=new T.Mesh(geometry,material)
 triangle.frustumCulled=false
 const screen=new T.Scene(),lens=new T.Camera()
 screen.add(triangle)
 function draw(renderer,root,camera,now,intro,reset,low,turning=false){
  renderer.getDrawingBufferSize(size)
  const resize=size.x!==target.width||size.y!==target.height
  if(resize){
   target.setSize(size.x,size.y)
   // Avoid an extra pair of large multisample buffers on phones.
   target.samples=!live&&!low&&!(globalThis.devicePixelRatio>1)&&size.x*size.y<=1000000?4:0
  }
  uniforms.farDepth.value=-camera.projectionMatrix.elements[10]
  projectSun(uniforms.sunImage.value,camera,sunVector,size.y)
  uniforms.grainFrame.value=reduce?0:Math.floor(now*24/1000)%4096
  uniforms.shutter.value=!reduce&&history.advance(camera,now,intro,reset||resize)?shutterFraction:0
  // A fast pan moves almost every pixel. Bound texture reads while
  // preserving the full 180-degree exposure and the sharp kart mask.
  uniforms.maxPairs.value=low?2:turning?(live?3:4):live?4:7
  renderer.setRenderTarget(target)
  renderer.render(root,camera)
  renderer.setRenderTarget(null)
  renderer.render(screen,lens)
 }
 return {draw,mirror,dispose(){target.dispose();material.dispose();geometry.dispose()}}
}
