import * as T from 'three'

// A stable seed per feature keeps its finish identical on every phone and lap.
export function variation(seed){
 let x=Math.imul(seed^(seed>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return ((x^(x>>>16))>>>0)/4294967296
}

// One GPU buffer and one draw per model. Pack only the active cells into
// its prefix. Never replace the geometry, material or attributes mid-race.
export function instances(parent,name,model,capacity,material){
 const mesh=new T.InstancedMesh(model,material,capacity)
 mesh.name=name
 mesh.receiveShadow=true
 mesh.frustumCulled=false
 mesh.userData.ownGeometry=true
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
 const {instanceMatrix:matrices,instanceColor:colors}=mesh
 for(const a of [matrices,colors])a.setUsage(T.DynamicDrawUsage)
 mesh.count=0;mesh.visible=false
 parent.add(mesh)
 function flush(count){
  mesh.visible=!!count
  mesh.count=count
  for(const a of [matrices,colors]){
   a.clearUpdateRanges()
   if(count){a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true}
  }
 }
 function load(cells){
  let count=0
  for(const cell of cells){
   if(!cell)continue
   const n=cell.colors.length/3
   if(count+n>capacity)break
   matrices.array.set(cell.matrices,count*16)
   colors.array.set(cell.colors,count*3)
   count+=n
  }
  flush(count)
 }
 return {mesh,load,flush}
}

export function records(){
 const matrices=[],colors=[]
 return {
  add(matrix,color){
   matrix.toArray(matrices,matrices.length)
   color.toArray(colors,colors.length)
  },
  pack(){return {matrices:new Float32Array(matrices),colors:new Float32Array(colors)}}
 }
}

// Open profile extruded along local X. The back lies against the surface.
export function profile(sections){
 const positions=[]
 for(let i=1;i<sections.length;i++){
  const [a,b]=sections[i-1],[c,d]=sections[i]
  positions.push(-.5,a,b,.5,a,b,.5,c,d,-.5,a,b,.5,c,d,-.5,c,d)
 }
 const model=new T.BufferGeometry()
 model.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 model.computeVertexNormals()
 return model
}
