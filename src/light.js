import * as T from 'three'

import {shoulder} from './film.js'
import {environment,lightingFor,sunVector,skylight,panorama,soften} from './environment.js'

export function daylight(root,road,k,live=false){
 lightingFor(k)
 const direction=sunVector.clone()
 const sun=new T.DirectionalLight(0xffbf80,3.35)
 // Low-frequency light from the photographed sky, plus ground return.
 const ground=new T.HemisphereLight(0x9caabe,0xf7c69e,.76)
 root.add(skylight(),ground,sun,sun.target)
 // Cache the shadow map over a neighbourhood. Move it only as the kart
 // leaves the central area, snapping to whole texels in the light's frame.
 sun.castShadow=true
 const shadow=sun.shadow,camera=shadow.camera
 const span=live?108:146,pixels=live?1024:1792
 Object.assign(camera,{left:-span,right:span,bottom:-span,top:span,near:1,far:800})
 camera.updateProjectionMatrix()
 shadow.mapSize.set(pixels,pixels)
 shadow.normalBias=.077;shadow.bias=-.00019
 shadow.radius=.008*pixels/(2*span)
 const target=sun.target.position
 const basis=new T.Matrix4().lookAt(direction,new T.Vector3(),new T.Vector3(0,1,0))
 const inv=basis.clone().invert(),pixel=2*span/pixels
 let ready=false
 function focus(p){
  if(ready&&p.distanceToSquared(target)<40*40)return false
  target.copy(p).applyMatrix4(inv).divideScalar(pixel).round().multiplyScalar(pixel).applyMatrix4(basis)
  sun.position.copy(target).addScaledVector(direction,420)
  sun.updateMatrixWorld();sun.target.updateMatrixWorld()
  shadow.updateMatrices(sun);ready=true
  return true
 }
 const start=road.samples[0]
 focus(new T.Vector3(start.x,start.y,start.z))
 root.fog=new T.FogExp2(0xffdebf,live?(k===5?.0035:.0064):k===5?.00188:.0044)
 return {sun,direction,focus}
}

// A moving vehicle doesn't belong in the static shadow map. Project its
// chassis, wheels and driver onto the road and sample the city's shadow
// mask so the cast shadow fades in shade. Contact darkening remains.
export function vehicleShade(car,police=false){
 const span=police?39:23
 const mat=new T.ShadowMaterial({color:0x0b1021,depthWrite:false,transparent:true})
 const ray=new T.Vector2()
 mat.customProgramCacheKey=()=>police?'patrolShade':'kartShade'
 mat.onBeforeCompile=shader=>{
  soften(shader)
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
   vec2 body=vec2(${police?'1.05,2.30':'.63,.88'});
   vec2 wheel=vec2(${police?'1.,1.52':'.59,.525'});
   float ambient=rounded(p,body+.03,.48)*.55;
   float tyre=rounded(abs(p)-wheel,vec2(${police?'.31,.44':'.115,.16'}),.11);
   float t=dot(p,castRay)/max(.001,dot(castRay,castRay));
   float chassis=clamp(t,0.,${police?'1.22':'.28'});
   float top=clamp(t,${police?'1.20,1.94':'.26,.98'});
   float silhouette=rounded(p-castRay*chassis,body,.045+.13*chassis);
   vec2 head=p-castRay*top;
   silhouette=max(silhouette,rounded(head,vec2(${police?'.9,1.63':'.235,.25'}),.035+.13*top));
   float contact=max(ambient,tyre*.85);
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
  ray.set(-local.x,-local.z).divideScalar(Math.max(.103,local.y))
  patch.quaternion.copy(car.quaternion).invert().multiply(frame).multiply(ground)
  patch.position.set(0,police?.026:.035,0)
 }
}

export function sky(parent){
 const material=new T.ShaderMaterial({
  uniforms:environment,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 dir;
  ${panorama}
  ${shoulder}
  void main(){
   vec3 d=normalize(dir);
   vec3 sky=sunset(d,0.);
   float disc=1.-smoothstep(.0041,.0059,distance(d,settingSun));
   gl_FragColor=vec4(highlights(mix(sky,vec3(4.,3.,1.95),disc)),1.);
   #include <colorspace_fragment>
  }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(390,32,16),material)
 dome.renderOrder=10
 parent.add(dome)
 return dome
}
