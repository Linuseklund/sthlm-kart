import {angleDiff,mod,point,clamp} from './physics.js'

// Street furniture uses the local map tangent. For moving vehicles, spread
// changes of direction across the same 18 m window used for tyre grip.
// Average unwrapped angles so crossing north/south never flips the camera.
export function drivingPoint(road,s,side=0){
 const q=point(road,s)
 const i=Math.round(s),f=s-i+.5
 let h=0,x=0,z=0
 for(let d=-9;d<=9;d++){
  const a=road.samples[mod(i+d,road.len)]
  h+=angleDiff(a.h,q.h)*(d===-9?1-f:d===9?f:1)
  if(d>=-4&&d<=4){
   const w=d===-4?1-f:d===4?f:1
   x+=(a.x-q.x)*w
   z+=(a.z-q.z)*w
  }
 }
 q.h+=h/18
 // At large offsets an inside tyre would otherwise travel a negative
 // radius. Spread the offset rotation farther along the street without
 // slowing the wheel or the camera response to steering.
 const wide=clamp((Math.abs(side)-3)/6,0,1)
 let angle=q.h
 if(wide){
  let sum=0
  for(let d=-18;d<=18;d++){
   const a=road.samples[mod(i+d,road.len)]
   sum+=angleDiff(a.h,q.h)*(d===-18?1-f:d===18?f:1)
  }
  angle+=wide*sum/36
 }
 q.x+=x/8+side*Math.cos(angle)
 q.z+=z/8+side*Math.sin(angle)
 return q
}
