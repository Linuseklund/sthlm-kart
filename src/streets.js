import {reserved} from './stockholm.js'

// Shared centres for the landmark props and their collision footprints.
export const planters=Array.from({length:4},(_,j)=>[8+j*7,-11.2,1.56,1.56])
export const plazaTrees=Array.from({length:4},(_,j)=>[j*10-23,-14,.65,.65])
export const bollards=Array.from({length:16},(_,j)=>[7+j*14,-13.46,.65,.65])
export const isBridge=(k,i)=>k===5&&(i<164||i>=504&&i<708)||k===2&&i>=878&&i<936
const junctions=[
 [42,188,336,448,586],[80,176,302,466,590],[98,268,416,566,704,826],
 [84,198,332,464,634,760],[70,194,336,466,588,712],[252,386,452,834,932,1022]
]
const nearest=(a,b,n)=>Math.abs(a-b)>n/2? n-Math.abs(a-b):Math.abs(a-b)
const indexAt=(r,s)=>((Math.round(s)%r.len)+r.len)%r.len
export const streetAt=(r,s)=>r.street[indexAt(r,s)]
export const widthAt=(r,s)=>streetAt(r,s).width
export function streetPlan(r,k){
 const {samples,len}=r
 r.junctions=junctions[k]
 r.street=samples.map((p,i)=>{
  const bridge=isBridge(k,i),junction=r.junctions.find(s=>Math.abs(s-i)<=7)
  const narrow=k===1?Math.max(0,Math.min(1,(i-205)/50,(565-i)/50)):0
  const width=[6.25,5.9,5.65,6.42,5.95,6.65][k]-narrow*1.72
  // The water lies to the right on Söder Mälarstrand and to the left on Skeppsbron.
  const quay=(k===1||k===3)&&(i<(k===1?202:277)||i>len-75)?-1:k===5&&i>=165&&i<432?1:0
  const limit=bridge?8.8:15
  const edge={kind:bridge?'water':'out',x:limit}
  return {width,bridge,quay,junction,narrow,left:quay===-1?{kind:'water',x:14.5}:edge,right:quay===1?{kind:'water',x:14.5}:edge}
 })
 r.blocks=[]
 // The renderer and simulation use the same roadside objects. Project each
 // oriented footprint onto nearby cross sections, accounting for kart width.
 function add(type,s,x,w,d,extra={}){
  const center=samples[indexAt(r,s)]
  const cs=Math.cos(center.h),sn=Math.sin(center.h)
  const cx=center.x+x*cs,cz=center.z+x*sn
  const samplesMinimum=Math.min(14.4,r.street[indexAt(r,s)].width+9.4)
  if(type==='house'&&samples.some((p,i)=>i%3===0&&Math.hypot(p.x-cx,p.z-cz)<samplesMinimum))return false
  r.blocks.push({type,s,x,w,d,...extra})
  const side=x<0?'left':'right',sign=Math.sign(x)
  for(let n=-Math.ceil(d+9);n<=d+9;n++){
   const j=indexAt(r,s+n),p=samples[j],st=r.street[j]
   const dx=p.x-cx,dz=p.z-cz,c=Math.cos(p.h-center.h),t=Math.sin(p.h-center.h)
   let lo=0,hi=st[side].x
   for(const [delta,rate,half] of [[dx*cs+dz*sn,sign*c,w/2+1.12],[-dx*sn+dz*cs,sign*t,d/2+1.14]]){
    if(Math.abs(rate)<1e-6){if(Math.abs(delta)>half)hi=-1;continue}
    const a=(-half-delta)/rate,b=(half-delta)/rate
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
   }
   if(lo<=hi&&hi>=st.width)st[side]={kind:type,x:Math.max(st.width,lo)}
  }
  return true
 }
 for(const side of [-1,1]){
  for(let i=0;i<len-5;i+=14){
   const sea=side===r.street[i].quay
   const plaza=k===0&&(i<38||i>len-49)
   const corner=r.junctions.some(s=>nearest(i,s,len)<12)
   if(reserved(k,i,side)||corner||isBridge(k,i))continue
   const st=r.street[i]
   if(!sea&&!plaza){
    const dist=st.width+9.9
    if(!add('house',i,dist*side,10,14.4))add('tree',i,12*side,.52,.52)
   }
   if(plaza)continue
   if(!sea&&!(k===2&&i===588)&&i%42===0&&st.narrow<.25)add('tree',i,(st.width+2)*side,.65,.65)
   else if(!sea&&i%42===14&&st.narrow<.2&&Math.abs(samples[i].turn)<.022)add('parked',i,(st.width+2.32)*side,2.1,4.7)
   else add('lamp',i,(st.width+1.68)*side,.3,.3)
  }
 }
 for(let s=25;s<len;s+=197)if(!r.street[s].junction)add('post',s,r.street[s].width+1.25,.1,.1)
 for(const side of [-1,1]){
  for(const s of r.junctions)if(!r.street[s].bridge)add('post',s-10,(r.street[s].width+1.2)*side,.14,.14)
  for(let i=44;i<r.len;i+=44)if(!r.street[i].bridge)add('post',i,side*9.5,.1,.1)
  add('post',0,side*8.6,.18,.18)
 }
 // Landmark fronts, arch supports, the tram and quays.
 const fixed=[
 [...planters,...plazaTrees,[36,-9.5,.2,.2],[22,12.7,2.8,3],[550,16,15,16],[550,-16,15,16]],
 [[587,22,11,45],...[0,1,2,3,4,5,6].map(j=>[378+j*9,17,10,9])],
 [[52,-12,4,4],[16,9.5,.4,.4]],
 [...bollards,[53,12.5,4,23],[266,24,17,28]],
 [[8,16,7,18],[158,-32,20,36]],
 []
 ][k]
 for(const [s,x,w,d] of fixed)add('landmark',s,x,w,d)
}
