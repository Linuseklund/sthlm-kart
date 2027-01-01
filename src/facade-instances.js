import {pbr} from './materials.js'
import * as T from 'three'
import {instances,profile,records,variation} from './instances.js'

function moulding(){
 // One repeating length of crown moulding. Stepped fascia over an
 // individual tapered dentil. The continuous underlying eave closes corners.
 const band=profile([[-.16,.22],[-.127,.34],[-.102,.378],[-.06,.378],[-.045,.348],[-.021,.365],[0,.365],[.004,.27]])
 const tooth=profile([[-.312,.078],[-.312,.203],[-.24,.249],[-.213,.302],[-.146,.302],[-.14,.135]])
 tooth.scale(.41,1,1)
 const p=[...band.attributes.position.array,...tooth.attributes.position.array]
 for(const s of [-1,1]){
  const x=s*.205
  const side=[[x,-.312,.078],[x,-.312,.203],[x,-.24,.249],[x,-.213,.302],[x,-.146,.302],[x,-.14,.135]]
  for(let i=1;i<5;i++)p.push(...side[0],...side[s<0?i:i+1],...side[s<0?i+1:i])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
 return g
}
function pot(){
 const rim=[[.145,0],[.104,.238],[.127,.248],[.127,.303],[.118,.317],[.08,.317],[.078,.238],[.083,.015]]
 return new T.LatheGeometry(rim.map(p=>new T.Vector2(...p)),10)
}

export function facadeInstances(parent,live){
 const plaster=pbr('plaster',{flatShading:true})
 const pools={
  bars:instances(parent,'Spröjs',profile([[-.5,0],[-.37,1],[.37,1],[.5,0]]),live?3200:5200,pbr('wood',{flatShading:true})),
  trim:instances(parent,'Taklister',moulding(),live?1200:2000,plaster),
  pots:instances(parent,'Skorstenspipor',pot(),450,pbr('clay'))
 }
 const cells=new Map(),span=16,key=(x,z)=>x*10000+z
 const temp=new T.Object3D(),color=new T.Color()
 function add(kind,x,y,z,yaw,roll,w,h,d,paint,tint){
  const i=Math.floor(x/span),j=Math.floor(z/span),id=key(i,j)
  let cell=cells.get(id)
  if(!cell){
   cell={x:(i+.5)*span,z:(j+.5)*span}
   cells.set(id,cell)
  }
  const group=cell[kind]??=records()
  temp.position.set(x,y,z);temp.rotation.set(0,yaw,roll,'YXZ')
  temp.scale.set(w,h,d);temp.updateMatrix()
  group.add(temp.matrix,color.set(paint).multiplyScalar(tint))
 }
 function windowBars(at,l,r,a,b,d,width,height,paint,transom,shop){
  const [x,y,z]=at((r+l)/2,(a+b)/2,d+.004),left=at(l,a,d+.004)
  const angle=Math.atan2(left[2]-z,x-left[0])
  const seed=Math.round(x*101)*421+Math.round(y*100)*53+Math.round(z*113)
  const w=(r-l)*width,h=(b-a)*height
  const gauge=Math.min(shop?.074:.052,w*.089,h*.1)*(.93+variation(seed)*.14)
  const tint=.79+.2*variation(seed+1)
  const skew=(variation(seed+2)-.5)*.006
  add('bars',x,y,z,angle,Math.PI/2+skew,h*.995,gauge,.052,paint,tint)
  add('bars',x,y+h*(.5-transom),z,angle,-skew,w*.993,gauge*.86,.043,paint,tint+.035)
 }
 function cornice(id,x,z,dx,dz,len,h){
  if(len<1.6)return
  const step=.48+.16*variation(id),n=Math.max(1,Math.round((len-.66)/step))
  const yaw=Math.atan2(dz,-dx),seed=(id+Math.round(x*32)+Math.round(z*107))|0
  const paint=[0xffe6c6,0xffefd9,0xecd7ba,0xf4debc][id%4]
  for(let i=0;i<n;i++){
   const k=seed+3*i,t=(.33+(len-.66)*(i+.5)/n)/len
   add('trim',x+t*dx,h,z+t*dz,yaw,(variation(k)-.5)*.008,
    (len-.66)/n*.997,.991+.024*variation(k+1),.993+.021*variation(k+2),paint,.86+.13*variation(k+3))
  }
 }
 function chimney(x,y,z){
  const seed=Math.round(x*112)+Math.round(z*90),w=.92+.15*variation(seed)
  add('pots',x,y,z,variation(seed+1)*Math.PI,(variation(seed+2)-.5)*.042,
   w,.88+variation(seed+3)*.28,w,0xb76945,.75+.4*variation(seed+4))
 }
 function finish(){
  for(const cell of cells.values())for(const kind in pools){
   if(cell[kind])cell[kind]=cell[kind].pack()
  }
  const last=new T.Vector3(Infinity,0,Infinity)
  const view=new T.Vector3(),bearing=new T.Vector3()
  let previousRange
  return function update(camera,low=false){
   const {position}=camera
   camera.getWorldDirection(view)
   view.y=0;view.normalize()
   const range=low?38:live?51:72
   if(last.distanceToSquared(position)<16&&view.dot(bearing)>.984&&range===previousRange)return
   last.copy(position);bearing.copy(view);previousRange=range
   // Leave a margin of one cell around the view for sharp bends.
   const tangent=Math.tan(camera.fov*Math.PI/360)*camera.aspect+.3
   const i=Math.floor(position.x/span),j=Math.floor(position.z/span)
   const nearby=[]
   for(let a=i-5;a<=i+5;a++)for(let b=j-5;b<=j+5;b++){
    const cell=cells.get(key(a,b))
    if(!cell)continue
    const dx=cell.x-position.x,dz=cell.z-position.z
    const ahead=dx*view.x+dz*view.z
    if(ahead< -16||Math.abs(dx*view.z-dz*view.x)>Math.max(ahead,0)*tangent+20)continue
    cell.distance=dx*dx+dz*dz
    if(cell.distance<range*range)nearby.push(cell)
   }
   nearby.sort((a,b)=>a.distance-b.distance)
   for(const kind in pools)pools[kind].load(nearby.map(cell=>cell[kind]))
  }
 }
 return {windowBars,cornice,chimney,finish}
}
