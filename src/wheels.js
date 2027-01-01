import * as T from 'three'

// Merge the tyre, grooves and rim once. The four moving wheels of a kart
// share a draw call, and only the instance transforms change during play.
function buildWheel(){
 const positions=[],normals=[],colors=[]
 const tube=new T.CylinderGeometry(.5,.5,1,16).toNonIndexed()
 const block=new T.BoxGeometry().toNonIndexed()
 function piece(base,paint,x,y,z,w,h,d,angle=0){
  const g=base.clone().scale(w,h,d)
  if(base===tube)g.rotateZ(Math.PI/2)
  else g.rotateX(angle)
  g.translate(x,y,z)
  const c=new T.Color(paint)
  positions.push(...g.attributes.position.array)
  normals.push(...g.attributes.normal.array)
  for(let n=0;n<g.attributes.position.count;n++)colors.push(c.r,c.g,c.b)
 }
 piece(tube,0x141521,0,0,0,.94,.52,.94)
 piece(tube,0x2f3037,.26,0,0,.76,.04,.76)
 piece(tube,0xffc526,.283,0,0,.63,.04,.63)
 piece(tube,0x161b2e,.307,0,0,.52,.02,.52)
 piece(tube,0xffce53,.331,0,0,.17,.071,.17)
 for(let n=0;n<16;n++){
  const a=n*Math.PI/8
  piece(block,0x282932,0,.466*Math.cos(a),.466*Math.sin(a),.46,.025,.073,a)
  if(n%2===0)piece(block,0xefaf29,.324,.16*Math.cos(a),.16*Math.sin(a),.038,.232,.053,a)
 }
 const g=new T.BufferGeometry()
 for(const [name,array] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(array,3))
 return g
}
let geometry
const enamel=new T.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x323137})
export function wheels(car){
 const mesh=new T.InstancedMesh(geometry??=buildWheel(),enamel,4)
 mesh.receiveShadow=true
 car.add(mesh)
 const m=new T.Object3D()
 let spin=0
 return function update(speed,steer,dt){
  spin=(spin-speed*dt/(.47*car.scale.x))%(2*Math.PI)
  let i=0
  for(const side of [-1,1])for(const z of [-.97,.94]){
   m.position.set(side*1.03,.47,z)
   m.rotation.set(spin*side,(side<0?Math.PI:0)-(z<0?steer*.36:0),0,'YXZ')
   m.updateMatrix();mesh.setMatrixAt(i++,m.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
}
