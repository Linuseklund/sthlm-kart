import * as T from 'three'
import {points} from './cartography.js'

// Clip the roof to the original outer wall and courtyard rings. A convex
// outline has an exact hip at every intersection of adjacent roof planes.
export function pitchedRoof(rings,eave,ridge,paint,surface){
 const paths=rings.map(r=>points(r).map(([x,z])=>new T.Vector2(x,z)))
 const faces=T.ShapeUtils.triangulateShape(paths[0],paths.slice(1))
 const vertices=paths.flat()
 const edges=paths.flatMap(row=>row.map((a,i)=>{
  const b=row[(i+1)%row.length],d=b.clone().sub(a),length=d.length()
  if(length<.0001)return null
  d.divideScalar(length)
  return {a,b,d,length,dist:p=>(p.y-a.y)*d.x-(p.x-a.x)*d.y}
 }).filter(Boolean))
 const pitch=.69
 const convex=paths.length===1&&edges.every(e=>vertices.every(p=>e.dist(p)>-1e-5))
 const places=[]
 function point(p,y){return [p.x,y,p.y]}
 function triangle(a,b,c){
  if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))<1e-7)return
  for(const v of [c,b,a])surface.vertex(...v,paint)
 }
 function clearance(p){
  let nearest=Infinity
  for(const {a,d,length} of edges){
   const u=p.x-a.x,v=p.y-a.y,t=Math.max(0,Math.min(length,u*d.x+v*d.y))
   nearest=Math.min(nearest,(u-t*d.x)**2+(v-t*d.y)**2)
  }
  return Math.sqrt(nearest)
 }
 if(convex){
  // Each face occupies the part where its plane is the lowest one.
  const planes=[...edges.map(e=>p=>eave+pitch*e.dist(p)),()=>ridge]
  for(const plane of planes){
   let poly=vertices
   for(const other of planes){
    if(plane===other||!poly.length)continue
    const next=[]
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length]
     const da=plane(a)-other(a),db=plane(b)-other(b)
     if(da<=0)next.push(a)
     if(da*db<0)next.push(a.clone().lerp(b,da/(da-db)))
    }
    poly=next
   }
   for(let i=2;i<poly.length;i++){
    const at=p=>point(p,plane(p))
    triangle(at(poly[0]),at(poly[i-1]),at(poly[i]))
   }
  }
 }
 for(const face of faces){
  const v=face.map(i=>vertices[i])
  const centre=v[0].clone().add(v[1]).add(v[2]).divideScalar(3)
  const reach=clearance(centre)
  if(reach>1.12)places.push({centre,reach})
  if(convex)continue
  // Concave blocks can wrap around several yards. Both sides of a
  // triangulation edge use the same midpoint and distance to the eaves.
  const peak=p=>point(p,Math.min(ridge,eave+pitch*clearance(p)))
  const apex=peak(centre)
  for(let i=0;i<3;i++){
   const a=v[i],b=v[(i+1)%3],mid=peak(a.clone().lerp(b,.5))
   triangle(point(a,eave),mid,apex)
   triangle(mid,point(b,eave),apex)
  }
 }
 if(eave<6||!places.length)return
 // Seat each stack inside the roof, with stepped brickwork and a metal cap.
 const placed=[]
 for(const {centre,reach} of places.sort((a,b)=>b.reach-a.reach)){
  if(placed.some(p=>centre.distanceTo(p)<13))continue
  placed.push(centre)
  const top=Math.min(ridge,eave+pitch*reach)+1.32
  const {x,y:z}=centre,clay=0x87513d,lead=0x363944
  const ring=(y,w,d)=>[[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]]
  let last=ring(eave,.48,.325)
  for(const [y,w,d,c] of [[top-.23,.48,.325,clay],[top-.14,.54,.39,0xb17b58],[top-.05,.54,.39,clay],[top,.585,.42,lead]]){
   const next=ring(y,w,d)
   for(let i=0;i<4;i++){const j=(i+1)%4;surface.quad(last[i],next[i],next[j],last[j],c)}
   last=next
  }
  surface.quad(...last.reverse(),lead)
  for(const side of (reach>6?[-1,1]:[0])){
   const rim=(i,y,r)=>[x+side*.24+r*Math.sin(i*Math.PI/3),y,z+r*Math.cos(i*Math.PI/3)]
   for(let i=0;i<6;i++){
    surface.quad(rim(i,top,.143),rim(i+1,top,.143),rim(i+1,top+.31,.115),rim(i,top+.31,.115),0xb06843)
    surface.quad(rim(i,top+.31,.115),rim(i+1,top+.31,.115),rim(i+1,top+.31,.078),rim(i,top+.31,.078),0xd19b73)
   }
  }
  if(placed.length===2||reach<6)break
 }
}
