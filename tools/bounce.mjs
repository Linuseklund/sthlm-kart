// Bake sky visibility at street and upper-storey height plus one diffuse
// reflection from sunlit walls. The atlas shares the game's map datum.
import {cityData,points} from '../src/cartography.js'
import {roads} from '../src/physics.js'
import sky from '../src/geo/sky.json' with {type:'json'}
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync,unlinkSync} from 'node:fs'

const size=2048,step=1.6,atlas=Buffer.alloc(size*size*3)
const offsets=[[0,0],[340,0],[690,0],[1350,0],[0,450],[0,740]]
const occupied=new Uint8Array(size*size)
const az=sky.azimuth*Math.PI/180,sx=Math.sin(az),sz=-Math.cos(az)
const rise=Math.tan(sky.elevation*Math.PI/180)*step
const bounds=[]
for(const {k,samples} of roads){
 const boundsOf=field=>[Math.floor(Math.min(...samples.map(v=>v[field])))-76,Math.ceil(Math.max(...samples.map(v=>v[field])))+76]
 const [x0,x1]=boundsOf('x'),[z0,z1]=boundsOf('z')
 const w=Math.ceil((x1-x0)/step),h=Math.ceil((z1-z0)/step)
 const [u,v]=offsets[k]
 if(u+w>size||v+h>size)throw Error('Atlas too small')
 bounds.push([x0,z0,u,v,w,h])
 const roof=new Float32Array(w*h),minimum=new Float32Array(w*h),albedo=new Float32Array(w*h)
 for(const [id,dm,...rings] of cityData[k].buildings){
  const paths=rings.map(r=>points(r).map(([x,z])=>[(x-x0)/step,(z-z0)/step]))
  const rows=paths[0].map(p=>p[1])
  for(let j=Math.max(0,Math.floor(Math.min(...rows)));j<Math.min(h,Math.ceil(Math.max(...rows)));j++){
   const cuts=[],y=j+.5
   for(const path of paths)for(let i=0;i<path.length;i++){
    const [x,a]=path[i],[xx,b]=path[(i+1)%path.length]
    if((a>y)!==(b>y))cuts.push(x+(xx-x)*(y-a)/(b-a))
   }
   cuts.sort((a,b)=>a-b)
   for(let n=0;n<cuts.length;n+=2){
    for(let i=Math.max(0,Math.ceil(cuts[n]-.5));i<Math.min(w,cuts[n+1]-.5);i++){
     const ix=i+j*w
     if(roof[ix]>=dm/10)continue
     roof[ix]=dm/10
     albedo[ix]=[.63,.43,.52,.71,.49][id%5]
    }
   }
  }
 }
 // The lowest height on each vertical wall that can see the sun.
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p=j*w+i
  if(!roof[p])continue
  for(let d=1;d<150;d++){
   const x=i+Math.round(d*sx),z=j+Math.round(d*sz)
   if(x<0||x>=w||z<0||z>=h)break
   minimum[p]=Math.max(minimum[p],roof[x+w*z]-rise*d)
  }
 }
 const rays=Array.from({length:16},(_,n)=>{
  const a=2*Math.PI*n/16,dx=Math.sin(a),dz=Math.cos(a)
  return {weight:Math.max(0,-dx*sx-dz*sz),steps:Array.from({length:26},(_,m)=>{
   const d=1+m+.025*m*m
   return [Math.round(dx*d),Math.round(dz*d),(d*step)**2]
  })}
 })
 const block=(height,d2)=>height<=0?0:height*height/(height*height+d2)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p=i+u+(v+j)*size
  if(occupied[p])throw Error('Overlapping fields '+k)
  occupied[p]=1
  let ground=0,upper=0,bounce=0
  for(const {weight,steps} of rays){
   let a=0,b=0
   for(const [dx,dz,d2] of steps){
    const x=i+dx,z=j+dz
    if(x<0||x>=w||z<0||z>=h)break
    const q=x+z*w,H=roof[q]
    if(!H)continue
    const wall=block(H-1,d2)
    if(wall>a&&minimum[q]<H){
     const visible=wall-Math.max(a,block(minimum[q]-1,d2))
     bounce+=Math.max(0,visible)*albedo[q]*weight
    }
    a=Math.max(a,wall);b=Math.max(b,block(H-12,d2))
    if(b>.97)break
   }
   ground+=a;upper+=b
  }
  atlas[3*p]=Math.round(255*(1-ground/rays.length))
  atlas[3*p+1]=Math.round(255*(1-upper/rays.length))
  atlas[3*p+2]=Math.min(255,Math.round(255*bounce*8/rays.length))
 }
 console.log(k,w,h)
}
mkdirSync('dist',{recursive:true})
const tmp='dist/indirect-'+process.pid+'.rgb'
writeFileSync(tmp,atlas)
execFileSync('convert',['-size',size+'x'+size,'-depth','8','rgb:'+tmp,'-quality','90','assets/ljus.webp'],{stdio:'inherit'})
unlinkSync(tmp)
writeFileSync('src/geo/lighting.json',JSON.stringify({size,step,bounds})+'\n')
