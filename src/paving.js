import {pbr} from './materials.js'
import * as T from 'three'
import {instances,records,variation} from './instances.js'

export const stoneStreet=(a,k,i)=>a.narrow||a.kind==='pedestrian'||k===1&&i>535&&i<611

// Bevelled granite, open underneath. The existing surface is the mortar
// bed and continues the bond into the distance via its mipmapped texture.
function sett(){
 const ring=(x,y,z)=>[[-x,y,-z],[-x,y,z],[x,y,z],[x,y,-z]]
 const base=ring(.5,0,.5),top=ring(.469,1,.444)
 const p=[]
 function face(a,b,c,d){p.push(...a,...b,...c,...a,...c,...d)}
 face(...top)
 for(let i=0;i<4;i++){
  const n=(i+1)%4
  face(base[i],base[n],top[n],top[i])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.computeVertexNormals()
 return g
}

const granites=[0x88847e,0x928982,0x827f7c,0x87858a,0x8e8a82,0x797777]
const cross=.3125,run=.15625
export function pavingInstances(parent,road,live){
 const {len,street,samples,k}=road
 const range=live?12:19
 const stones=instances(parent,'Gatsten',sett(),live?6400:9200,pbr('stone',{flatShading:true}))
 const matrix=new T.Matrix4(),color=new T.Color()
 const right=new T.Vector3(),up=new T.Vector3(),back=new T.Vector3()
 const cache=new Map(),active=[]
 function metre(i){
  const next=(i+1)%len,a=street[i],b=street[next],p=samples[i],q=samples[next]
  const setts=stoneStreet(a,k,i),edge=a.junction===undefined&&!a.narrow&&!a.bridge&&!a.tunnel
  if(!setts&&!edge)return
  const group=records()
  const px=Math.cos(p.h),pz=Math.sin(p.h),qx=Math.cos(q.h),qz=Math.sin(q.h)
  const dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y
  function place(t,offset,drift,w,d,y,seed,paint){
   // Interpolate the same two cross sections as the road mesh. Along
   // the inside of a corner, rows compress with the actual kerb length.
   const ax=px+(qx-px)*t,az=pz+(qz-pz)*t
   const fx=dx+(qx-px)*offset+ax*drift,fz=dz+(qz-pz)*offset+az*drift
   const stretch=fx*az-fz*ax
   if(stretch<.38||stretch>1.8)return
   const jitter=(variation(seed)-.5)*.032
   right.set(ax+jitter*az,0,az-jitter*ax).normalize()
   back.set(-fx,-dy,-fz)
   up.crossVectors(back,right).normalize()
   back.crossVectors(right,up)
   right.multiplyScalar(w*(.954+.031*variation(seed+1)))
   up.multiplyScalar(.006+.004*variation(seed+2))
   back.multiplyScalar(d*stretch*(.927+.047*variation(seed+3)))
   matrix.makeBasis(right,up,back)
   matrix.setPosition(p.x+t*dx+ax*offset,p.y+t*dy+y,p.z+t*dz+az*offset)
   color.set(paint??granites[Math.floor(variation(seed+4)*granites.length)]).multiplyScalar(.82+.31*variation(seed+5))
   group.add(matrix,color)
  }
  if(setts){
   for(let row=Math.ceil(i/run-.5);(row+.5)*run<i+1;row++){
    const t=(row+.5)*run-i,limit=a.width+(b.width-a.width)*t-(edge?.39:.018)
    const phase=row%2?.5:0
    for(let n=Math.ceil(-limit/cross-phase);n+phase<limit/cross;n++){
     const x=(n+phase)*cross
     const w=Math.min(cross,2*(limit-Math.abs(x)))
     if(w<.12)continue
     place(t,x,0,w,run,.0005,row*1999+n*11,null)
    }
   }
  }
  if(edge)for(const side of [-1,1]){
   const curb=side*(b.width-a.width)
   // Real granite gutter and two courses beside the raised kerb.
   for(let n=0;n<4;n++){
    const t=(n+.5)/4,offset=side*a.width+curb*t
    const seed=i*163+n*31+side*13
    if(i%29!==7)place(t,offset-side*.235,curb,.292,.25,.0184,seed,0x625e5e)
    const key=side<0?'left':'right'
    if(a[key].kind==='parked'||a.pavement[key]-a.width<.64||b.pavement[key]-b.width<.64)continue
    for(let j=0;j<2;j++)place(t,offset+side*(.31+j*.19),curb,.184,.25,.1154,seed+7+j*7,j?0xb7ada0:0xa8a098)
   }
  }
  return group.pack()
 }
 let previous,previousRadius
 return function update(distance,low=false){
  const radius=low?8:range
  const local=((distance%len)+len)%len
  const first=Math.floor(local/2)*2
  if(previous===first&&previousRadius===radius)return
  previous=first;previousRadius=radius
  active.length=0
  for(let n=first-5;n<first+radius;n++){
   const i=(n%len+len)%len
   if(!cache.has(i))cache.set(i,metre(i))
   active.push(cache.get(i))
  }
  for(const i of cache.keys())if(((i-first+5)%len+len)%len>=radius+5)cache.delete(i)
  stones.load(active)
 }
}
