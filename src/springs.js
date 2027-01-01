import {pbr} from './materials.js'
import * as T from 'three'
import {instances,variation} from './instances.js'

// A tension spring with hooked ends between the two rear mounting tabs.
// Only the transform changes as the kart moves. The chassis stays rigid.
class Coil extends T.Curve {
 getPoint(t,out=new T.Vector3()){
  const spin=Math.min(1,Math.max(0,(t-.09)/.82))
  const angle=spin*14*Math.PI
  const r=.021*Math.min(1,t/.09,(1-t)/.09)
  return out.set(r*Math.cos(angle),.22*t,r*Math.sin(angle))
 }
}
export function springInstances(parent,cars){
 const model=new T.TubeGeometry(new Coil(),66,.004,5)
 const pool=instances(parent,'Fjädrar',model,cars.length*2,pbr('brass',{},false,true))
 const {mesh}=pool
 const axis=new T.Vector3(0,1,0),m=new T.Matrix4()
 const pairs=cars.map(({car},index)=>[-1,1].map(side=>{
  const seed=17*index+side
  const start=new T.Vector3(side*.399,.147,.549),end=new T.Vector3(side*.305,.25,.736)
  const delta=end.clone().sub(start),radius=.96+.08*variation(seed)
  const scale=new T.Vector3(radius,delta.length()/.22,radius)
  const rotation=new T.Quaternion().setFromUnitVectors(axis,delta.normalize())
  rotation.multiply(new T.Quaternion().setFromAxisAngle(axis,variation(seed+1)*.84))
  const matrix=new T.Matrix4().compose(start,rotation,scale)
  const color=new T.Color([0xffc225,0xf2bb43,0xef7221,0xffd14b][index%4]).multiplyScalar(.94+variation(seed+2)*.12)
  return {matrix,color}
 }))
 function update(camera){
  let count=0
  cars.forEach(({car},i)=>{
   if(!car.visible||car.position.distanceToSquared(camera)>18*18)return
   car.updateMatrix()
   for(const {matrix,color} of pairs[i]){
    mesh.setMatrixAt(count,m.multiplyMatrices(car.matrix,matrix))
    mesh.setColorAt(count++,color)
   }
  })
  pool.flush(count)
 }
 return {mesh,update}
}
