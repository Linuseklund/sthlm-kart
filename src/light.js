import * as T from 'three'

// Afternoon sun in each circuit's local frame. The city is static, so its
// filtered depth map only needs one render at the start of a race.
const sunlight=[[-.79,.49],[.65,.43],[-.47,.74],[-.7,.48],[.64,.63],[.73,-.46]]
export function daylight(root,road,k){
 const [x,z]=sunlight[k],direction=new T.Vector3(x,1,z).normalize()
 const sun=new T.DirectionalLight(0xffe6c6,2.95)
 const sky=new T.HemisphereLight(0xc0e1ff,0xffd5bd,1.43)
 root.add(sky,sun,sun.target)
 const bounds=new T.Box3()
 for(const {x,y,z} of road.samples)bounds.expandByPoint(new T.Vector3(x,y,z))
 bounds.getCenter(sun.target.position)
 sun.position.copy(sun.target.position).addScaledVector(direction,420)
 sun.castShadow=true
 const shadow=sun.shadow,camera=shadow.camera
 sun.updateMatrixWorld();sun.target.updateMatrixWorld()
 shadow.updateMatrices(sun)
 // Compute extents in light space. Include both pavements, rooflines and the
 // bridge approaches, even when a circuit is off-centre in world coordinates.
 const p=new T.Vector3(),coverage=new T.Box3()
 for(const {x,y,z} of road.samples){
  for(const height of [-12,48])coverage.expandByPoint(p.set(x,y+height,z).applyMatrix4(camera.matrixWorldInverse))
 }
 const size=coverage.getSize(p)
 const marginX=Math.max(42,(345-size.x)/2),marginY=Math.max(42,(345-size.y)/2)
 Object.assign(camera,{left:coverage.min.x-marginX,right:coverage.max.x+marginX,
  bottom:coverage.min.y-marginY,top:coverage.max.y+marginY,near:1,far:800})
 camera.updateProjectionMatrix()
 shadow.mapSize.set(1792,1792)
 shadow.normalBias=.105;shadow.bias=-.00015
 shadow.updateMatrices(sun)
 root.fog=new T.FogExp2(0xfff0da,k===5?.0037:.0049)
 return {sun,direction}
}

// A moving vehicle doesn't belong in the static shadow map. Project its
// chassis, wheels and driver onto the road and sample the city's shadow
// mask so the cast shadow fades in shade. Contact darkening remains.
export function vehicleShade(car,police=false){
 const span=12
 const mat=new T.ShadowMaterial({color:0x0b1021,depthWrite:false,transparent:true})
 const ray=new T.Vector2()
 mat.customProgramCacheKey=()=>police?'patrolShade':'kartShade'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.castRay={value:ray}
  shader.vertexShader='varying vec2 roadPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n roadPoint = vec2(position.x,-position.y);')
  shader.fragmentShader=`
   varying vec2 roadPoint;
   uniform vec2 castRay;
   float rounded(vec2 p,vec2 extent,float blur){
    vec2 d=abs(p)-extent+0.27;
    float dist=length(max(d,0.0))+min(max(d.x,d.y),0.0)-0.27;
    return 1.0-smoothstep(-blur,blur,dist);
   }
  `+shader.fragmentShader.replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',`
   vec2 p=roadPoint;
   vec2 body=vec2(1.05,${police?'2.30':'1.43'});
   vec2 wheel=vec2(1.,${police?'1.52':'.96'});
   float ambient=rounded(p,body+.06,0.98)*.56;
   float tyre=rounded(abs(p)-wheel,vec2(.31,.44),.34);
   vec2 q=p-castRay*.58;
   float silhouette=max(rounded(q,body,.26),rounded(abs(q)-wheel,vec2(.35,.48),.19));
   ${police?`silhouette=max(silhouette,rounded(p-castRay*1.65-vec2(0.,.39),vec2(1.,1.65),.44));`:`
     silhouette=max(silhouette,1.-smoothstep(.42,1.04,length(p-castRay*1.45)));
     silhouette=max(silhouette,1.-smoothstep(.62,1.31,length(p-castRay*2.52))); `}
   float contact=max(ambient,tyre*.78);
   if(contact+silhouette<.002) discard;
   float dark=1.-(1.-contact)*(1.-.5*silhouette*getShadowMask());
   gl_FragColor=vec4(color,opacity*dark);
  `)
 }
 const patch=new T.Mesh(new T.PlaneGeometry(span,span),mat)
 patch.receiveShadow=true
 car.add(patch)
 const frame=new T.Quaternion(),inverse=new T.Quaternion(),angles=new T.Euler(),local=new T.Vector3()
 const ground=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
 car.userData.shade=(light,q,yaw=0,inWater=false)=>{
  patch.visible=!inWater
  if(inWater)return
  // Cancel chassis lean. Steer around the road normal even on a steep hill.
  frame.setFromEuler(angles.set(q.slope,-q.h,0,'YXZ'))
  frame.multiply(inverse.setFromAxisAngle(local.set(0,1,0),-yaw))
  local.copy(light).applyQuaternion(inverse.copy(frame).invert())
  ray.set(-local.x,-local.z).divideScalar(Math.max(.48,local.y))
  patch.quaternion.copy(car.quaternion).invert().multiply(frame).multiply(ground)
  patch.position.set(0,.026,0)
 }
}

// Seamless noise in a small shared texture. Two samples produce diffuse,
// sunlit cloud banks without adding geometry or shading the racetrack.
function cloudNoise(){
 const n=128,bytes=new Uint8Array(n*n)
 let seed=814
 for(let i=0;i<bytes.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  bytes[i]=seed>>>24
 }
 const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}

export function sky(parent,direction){
 const noise=cloudNoise()
 const sky=new T.ShaderMaterial({
  uniforms:{sunDir:{value:direction},clouds:{value:noise}},
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
  uniform vec3 sunDir;
  uniform sampler2D clouds;
  float noiseAt(vec2 uv){return texture2D(clouds,uv).r;}
  void main(){
   vec3 d=normalize(dir);
   float t=smoothstep(-.06,.82,d.y);
   vec3 sky=mix(vec3(.94,.94,.98),vec3(.034,.32,.82),pow(t,.36));
   float l=max(dot(d,sunDir),0.);
   vec3 glow=vec3(1.,.79,.49);
   sky+=glow*(pow(l,6.)*.29+pow(l,85.)*.59+pow(l,600.));
   vec2 p=.015*d.xz/max(.055,d.y);
   float density=.51*noiseAt(p)+.28*noiseAt(p*2.35)+.14*noiseAt(p*5.7)+.07*noiseAt(p*13.);
   float mask=smoothstep(.48,.69,density)*smoothstep(.06,.3,d.y);
   vec3 vapor=mix(vec3(1.,.97,.94),vec3(.69,.78,.9),smoothstep(.64,.83,density));
   gl_FragColor=vec4(mix(sky,vapor+.36*glow*pow(l,5.),.91*mask),1.);
   #include <colorspace_fragment>
  }`
 })
 sky.addEventListener('dispose',()=>noise.dispose())
 const dome=new T.Mesh(new T.SphereGeometry(390,32,16),sky)
 dome.renderOrder=10
 parent.add(dome)
 return dome
}
