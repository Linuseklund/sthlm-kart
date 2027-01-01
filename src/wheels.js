import {pbr,packed,finishFor,setFinish} from './materials.js'
import * as T from 'three'
import {kartSize as size} from './dimensions.js'

// Revolve a tyre cross-section about the axle, including bead and shoulder.
// One instanced draw handles both sizes, with an independent rolling radius.
function buildWheel(){
 const codes=[]
 const data={position:[],normal:[],color:[]}
 function part(base,tint){
  const g=base.toNonIndexed(),c=new T.Color(tint)
  const code=packed(finishFor(tint,'iron'))
  data.position.push(...g.attributes.position.array)
  data.normal.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++){data.color.push(c.r,c.g,c.b);codes.push(...code)}
 }
 function turn(profile,color){
  const points=profile.map(([x,r])=>new T.Vector2(r,-x))
  part(new T.LatheGeometry(points,24).rotateZ(Math.PI/2),color)
 }
 turn([[.47,.54],[.5,.69],[.486,.86],[.43,.957],[.33,.993],[0,1],[-.33,.993],[-.43,.957],[-.486,.86],[-.5,.69],[-.47,.54]],0x191923)
 turn([[.465,.53],[.487,.565],[.45,.607],[.34,.565],[.31,.45],[.32,.14],[.42,.09],[.42,0]],0xd69821)
 turn([[.499,.695],[.5,.721]],0xffd76a)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  part(new T.CylinderGeometry(.104,.104,.032,8).rotateZ(Math.PI/2).translate(.336,Math.cos(a)*.328,Math.sin(a)*.328),0x241d21)
 }
 const geo=new T.BufferGeometry()
 for(const [name,array] of Object.entries(data))geo.setAttribute(name,new T.Float32BufferAttribute(array,3))
 setFinish(geo,codes)
 return geo
}
let geometry
export function wheels(car){
 const enamel=pbr('rubber',{vertexColors:true},true,true)
 const mesh=new T.InstancedMesh(geometry??=buildWheel(),enamel,4)
 mesh.receiveShadow=true
 car.add(mesh)
 const m=new T.Object3D()
 let travel=0
 return function update(speed,steer,dt){
  travel+=speed*dt
  let i=0
  for(const side of [-1,1])for(const front of [true,false]){
   const radius=front?size.frontRadius:size.rearRadius
   const track=front?size.frontTrack:size.rearTrack
   m.position.set(side*track/2,radius,(front?-1:1)*size.wheelbase/2)
   m.scale.set(front?size.frontTyre:size.rearTyre,radius,radius)
   const angle=Math.atan2(steer*.36,1-side*.18*steer)
   m.rotation.set(-travel/radius*side,(side<0?Math.PI:0)-(front?angle:0),0,'YXZ')
   m.updateMatrix();mesh.setMatrixAt(i++,m.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
}
