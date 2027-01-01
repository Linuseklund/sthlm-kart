import {planters,plazaTrees,bollards} from './streets.js'

export const openingPlaces=['Stureplan','Stortorget','Slussen','Strandvägen','Odenplan','Stadshuset']
const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
export const showOpening=time=>time< -1.35&&!motion?.matches

// Street-level landmarks. Dimensions are compressed to the scale of the circuits.
const iron=0x203042,copper=0x3c7c75,gold=0xf5c15d,ivory=0xffefcf,red=0xbb3025
const pi=Math.PI,tau=2*pi
export function stureplan({place,box,cyl,cap,cone,ball,sign,front,tree,flag}){
 // The flared shelter stands free of the restaurant façades.
 place(22,12.7)
 cyl(0xab9987,0,.24,0,4,.3,4)
 cyl(ivory,0,2.4,0,1.66,4.35,1.66)
 for(let i=0;i<20;i++){
  const a=i*tau/20
  box(0xe4d9c6,.815*Math.sin(a),2.27,.815*Math.cos(a),.046,4.08,.054,a)
 }
 cap(0xd8c9b5,0,4.26,0,3.21,1.23,3.21)
 cap(0xf4ead8,0,5.03,0,5.82,.76,5.82)
 cap(ivory,0,5.57,0,10.64,.52,10.64)
 cyl(0xf9f2e4,0,5.95,0,13.2,.41,13.2)
 cyl(0x9a9285,0,6.21,0,13.29,.125,13.29)
 cyl(0xefe3c9,0,5.67,0,12.85,.18,12.85)
 for(let i=0;i<24;i++){
  const a=i*tau/24
  box(0xcbbfae,4.54*Math.sin(a),5.48,4.54*Math.cos(a),.06,.08,3.79,a,-.125)
  if(i%3===0)cyl(0xffdf8c,5.89*Math.sin(a),5.54,5.89*Math.cos(a),.39,.08,.39)
 }
 // Meeting point, bench and low ring of summer flowers.
 for(const side of [-1,1]){
  box(0x5e4936,side*1.36,.74,0,.55,.18,2.6)
  for(const z of [-1,1])box(iron,side*1.36,.48,z,.15,.65,.15)
 }
 for(const [s,x] of planters){
  place(s,x)
  cyl(0x53433e,0,.59,0,1.56,1,1.56)
  cyl(0x3e773c,0,1.15,0,1.81,.41,1.81)
  for(let n=0;n<10;n++)ball(n%2?red:ivory,.7*Math.cos(n*2.4),1.4,.7*Math.sin(n*2.4),.37,.32,.37)
 }
 // Stureplan's corner restaurant, café terraces and rounded roof turret.
 for(let i=0;i<3;i++){
  place(1+i*17.6,26,-pi/2)
  const h=[21,22.7,21][i]
  box(0xddb787,0,h/2-2,0,17.7,h+4,10)
  front(17.7,h,5.05,[3,0,2][i])
  front(10,h,8.9,0,pi/2);front(10,h,8.9,0,-pi/2)
  box(ivory,0,h,0,18,.59,10.8)
  box(0x374150,0,h+1.6,0,17.5,2.95,9.7)
  for(const x of [-6,-3,0,3,6]){
   box(ivory,x,h+1.4,4.96,1.76,2.33,.24)
   box(iron,x,h+1.4,5.12,1.37,1.89,.1)
  }
  if(i===1){
   for(const x of [-7,7])flag(x,h+1,3)
   sign('STUREGALLERIAN',15,1.34,0,8.74,5.24,'#1c2a35')
  }else{
   for(let j=0;j<20;j++)box(j%2?ivory:0x1d483f,-8.07+j*.85,4.56,6.65,.85,.19,3.25,0,.31)
   sign(i===0?'STUREHOF':'STUREPLAN',10.2,1.2,0,5.96,5.35,'#193d36')
   for(const x of [-6,-2,2,6]){
    cyl(iron,x,.72,8.6,.16,1.3,.16)
    cyl(ivory,x,1.34,8.6,1.68,.14,1.68)
    for(const dir of [-1,1]){
     box(0x3f4339,x+dir*1.25,.54,8.6,.7,.84,.74)
     box(0x7d4834,x+dir*1.55,1.17,8.6,.12,.87,.74)
    }
   }
  }
 }
 place(42,23,-.76)
 cyl(0xf3cb8b,0,10,0,11.4,24,11.4)
 for(let f=0;f<5;f++){
  cyl(ivory,0,4.9+f*3.97,0,11.78,.27,11.78)
  for(let j=-4;j<=4;j++){
   const a=tau*j/14
   box(iron,5.56*Math.sin(a),2.9+f*3.96,5.56*Math.cos(a),1.44,2.71,.19,a)
   box(ivory,5.69*Math.sin(a),2.9+f*3.96,5.69*Math.cos(a),.11,2.75,.12,a)
  }
 }
 cyl(iron,0,22,0,12.6,.76,12.6)
 cone(copper,0,27,0,12.66,10.3,12.66)
 ball(gold,0,32.53,0,.87,1.4,.87)
 cyl(iron,0,17,5.8,5.45,.38,5.45,0,pi/2)
 cyl(ivory,0,17,6.07,4.93,.17,4.93,0,pi/2)
 for(let j=0;j<12;j++){
  const a=tau*j/12
  box(iron,2.05*Math.sin(a),17+2.05*Math.cos(a),6.2,.15,.47,.12,0,0,-a)
 }
 box(iron,.62,17.57,6.3,.18,1.82,.1,0,0,-.8)
 box(iron,-.52,17.37,6.3,.22,1.37,.1,0,0,1.02)
 sign('STUREPLAN',9.5,1.43,0,6.04,5.83,'#233c3c')
 for(const [s,x] of plazaTrees){place(s,x);tree()}
}

export function harbour({place,box,cyl,cone,front,tree,flag}){
 // Strandvägen. The avenue of lime trees separates the tram from the palace blocks.
 for(let s=0;s<103;s+=20){
  place(s,29,-pi/2)
  const h=21+(s%40===0?2:0)
  box(0xe3aa74,0,h/2-2,0,20.2,h+4,13)
  front(20,h,6.53,s%40===0?2:0)
  for(const side of [-1,1])front(13,h,10.14,0,side*pi/2)
  box(ivory,0,h,0,20.6,.64,13.49)
  box(iron,0,h+1.72,0,20,3.4,12.8)
  for(const x of [-7,0,7]){
   box(0xbd724b,x,h/2+2,6.94,3.26,h-3,1.1)
   for(let f=0;f<4;f++){
    box(iron,x,6.92+f*4,7.54,1.98,2.75,.1)
    box(ivory,x,6.92+f*4,7.62,.12,2.76,.11)
    box(ivory,x,5.35+f*4,7.64,3.49,.31,.54)
   }
   if(s%40===0){
    cone(copper,x,h+4,6.34,6.1,8.4,6.1)
    cyl(gold,x,h+8.8,6.34,.12,3,.12)
   }
  }
  if(s===40)flag(0,h+2,3)
 }
 for(let s=3;s<109;s+=13){place(s,17.7);tree()}
 for(const [s,x] of bollards){
  place(s,x)
  cyl(iron,0,.53,0,.56,.81,.56)
  cyl(iron,0,1.01,0,.87,.2,.87)
  if(s%42===7){
   cyl(ivory,0,2.92,0,.18,5.9,.18)
   flag(0,.24,0)
  }
 }
 // Two contact wires above the blue tram.
 place(51,12.5)
 for(const z of [-49,-17,17,49]){
  cyl(iron,4,3.54,z,.26,7.12,.26)
  box(iron,1.09,6.58,z,6.1,.16,.13)
  box(iron,3,6,z,.11,2.4,.11,0,0,-1.06)
 }
 for(const x of [-1.12,1.12])box(iron,x,6.46,0,.064,.064,98)
 for(const side of [-1,1]){
  box(iron,0,4.44,side*1.1,.14,3.07,.15,0,side*.8)
  box(iron,0,5.81,side*1.1,.14,3.07,.15,0,-side*.8)
 }
 box(iron,0,6.42,0,3.27,.12,.12)
}

// Short establishing views run on the existing countdown, before the grid
// camera takes over. The final two coordinates are the horizontal camera move.
const views=[
 [-5,5,-5, 14,6,-23, 3,5],
 [124,6,-27, 105,8,7, -5,7],
 [-16,11,1, -3,13,-48, 9,-7],
 [-17,6,-6, 12,7,-53, 6,-12],
 [4,6,-8, -31,16,-44, -7,1],
 [197,12,-114, 122,14,-9, -18,-2]
]
export function cityView(camera,k,t){
 const [x,y,z,tx,ty,tz,dx,dz]=views[k]
 const u=Math.min(1,Math.max(0,(t+4)/2.65))
 const portraitStureplan=k===0&&camera.aspect<1
 camera.position.set(x+u*dx-(portraitStureplan?4:0),y+u*1.6,z+u*dz)
 camera.lookAt(tx,ty,tz+(portraitStureplan?2.45:0))
 camera.fov=(portraitStureplan?85:camera.aspect<1?79:49)-3*u
}
