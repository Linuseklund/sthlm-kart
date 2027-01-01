import {kartSize} from './dimensions.js'
// Half-widths in metres, shared by the physics and bridge models.
export const bridgeDeck={road:9.55,edge:11.1,lamp:10.9,drop:10.75}
const indexAt=(r,s)=>((Math.round(s)%r.len)+r.len)%r.len
export const streetAt=(r,s)=>r.street[indexAt(r,s)]
export const widthAt=(r,s)=>streetAt(r,s).width
export function streetPlan(r,k){
 const {samples,len,data}=r
 r.junctions=data.junctions.filter(s=>s>18&&s<len-18)
 const half={trunk:6,secondary:5.8,tertiary:5.4,residential:4.7,unclassified:5.1,living_street:4.2,pedestrian:3.6}
 let part=0
 r.street=samples.map((p,i)=>{
  if(data.sections[part+1]?.[0]===i)part++
  const [,name,kind,elevated,metres,lanes]=data.sections[part]
  const tunnel=k===5&&i>=918&&i<1158,bridge=k===5&&!!elevated&&!tunnel
  const junction=!bridge&&!tunnel?r.junctions.find(s=>Math.abs(s-i)<8):undefined
  const narrow=k===1&&i>768&&i<1133
  const radius=kartSize.width/2
  const side=j=>{
   const m=(data.limits.charCodeAt(2*i+j)-65)/5
   const x=Math.max(narrow?.42:1.23,m-radius)
   if(tunnel)return {kind:'wall',x:5}
   if(bridge)return {kind:'water',x:bridgeDeck.drop}
   if(x<15)return {kind:'house',x}
   return {kind:'out',x:15}
  }
  const left=side(0),right=side(1)
  // Keep the mapped centreline and give the racing surface more space.
  // Never move a building or widen the medieval alleys to fit the grid.
  const target=metres?Math.max(2.75,metres/2):lanes>=2?Math.max(3.65,lanes*1.72):half[kind]||5.3
  // Reserve space around Svampen and the tram platform at their mapped
  // positions. Ease the extra passing lanes back in beyond each landmark.
  const clearance=k===0&&Math.abs(i-173)<=5?7.45:k===3&&Math.abs(i-580)<=14?7.8:9.85
  const racing=narrow?target:tunnel?5:bridge?bridgeDeck.road:Math.min(clearance,Math.max(7.45,target*1.83))
  const width=Math.min(racing,left.x+radius*.42,right.x+radius*.42)
  return {name,lanes,kind,width,left,right,junction,bridge,tunnel,narrow}
 })
 // Taper approaches to constrained passages and building corners.
 for(const direction of [1,-1])for(let n=0;n<len+48;n++){
  const i=indexAt(r,n*direction),a=r.street[i]
  if(!a.narrow)a.width=Math.min(a.width,streetAt(r,i-direction).width+.22)
 }
 // Save the physical pavement before roadside objects shorten the
 // collision distance. A bench on the pavement must not cut a hole in it.
 for(const a of r.street){
  a.pavement={}
  for(const key of ['left','right']){
   a.pavement[key]=a.bridge?bridgeDeck.edge:a.tunnel?5.95:Math.min(a.width+4.4,a[key].x+1.1)
  }
 }
 r.finishOffset=r.street[0].bridge?bridgeDeck.lamp:Math.max(7.7,r.street[0].width+1.68,streetAt(r,-2).width+1.4,streetAt(r,2).width+1.4)
 r.blocks=[]
 // Check the whole footprint against nearby streets too. Adjacent sections
 // of a hairpin can be separated by dozens of metres along the race line.
 const byCell=new Map()
 const cell=(x,z)=>Math.floor(x/20)*1000+Math.floor(z/20)
 samples.forEach((v,i)=>{
  const key=cell(v.x,v.z)
  if(!byCell.has(key))byCell.set(key,[])
  byCell.get(key).push(i)
 })
 function clear(s,x,w,d){
  const q=samples[s],c=Math.cos(q.h),sn=Math.sin(q.h)
  const px=q.x+x*c,pz=q.z+x*sn,k=cell(px,pz)
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   for(const i of byCell.get(k+1000*u+v)||[]){
    const a=samples[i]
    if(Math.abs(q.y-a.y)>4)continue
    const dx=a.x-px,dz=a.z-pz
    const across=Math.max(0,Math.abs(dx*c+dz*sn)-w/2)
    const along=Math.max(0,Math.abs(dx*sn-dz*c)-d/2)
    if(across*across+along*along<(r.street[i].width+.32)**2)return false
   }
  }
  return true
 }
 function add(type,s,x,w,d){
  if(type!=='tram'&&type!=='post'&&!clear(s,x,w,d))return
  const key=x>0?'right':'left'
  const dist=Math.abs(x)
  const reach=Math.ceil(d/2+1.3)
  for(let n=-reach;n<=reach;n++){
   const a=streetAt(r,s+n)
   // The first pair of bridge lamps double as the starting posts.
   if(type==='post'&&s===0&&a.bridge)continue
   if(s!==0&&type!=='post'&&type!=='tram'&&(a.junction!==undefined||dist+w/2>a.pavement[key]))return
   if(a[key].x<dist+w/2||dist<a.width+1.35||a.narrow||a.tunnel||a.bridge)return
  }
  r.blocks.push({type,s,x,w,d})
  // Reserve the parasol when placing a café, but the kart can pass
  // under the rim. Only the table and seating block its wheels.
  const half=type==='cafe'?.58:w/2,contact=type==='cafe'?3:reach
  for(let n=-contact;n<=contact;n++){
   const a=streetAt(r,s+n)
   a[key]={kind:type,x:Math.max(a.width,dist-half-kartSize.width/2)}
  }
 }
 if(k===0)add('post',173,10.42,3.7,3.7) // Svampen
 if(k===3)add('tram',580,12,4,23)
 for(const sign of [-1,1]){
  for(let s=14;s<len-8;s+=24){
   const a=r.street[s]
   if(a.junction!==undefined||Math.abs(samples[s].turn)>.024)continue
   if(k===0&&s>90&&s<250||k===3&&s<775||k===1&&s>735&&s<1150)continue
   if(s%72===14)add('parked',s,(a.width+2.35)*sign,2.1,4.7)
   else if(s%72===38)add('lamp',s,(a.width+2.35)*sign,.32,.32)
   else if(!k||k===4)add('tree',s,(a.width+3)*sign,.7,.7)
  }
  // Small street furniture sits on the pavement and participates in contact.
  for(let s=26+(sign>0?24:0);s<len-9;s+=48){
   const a=r.street[s]
   if(a.junction!==undefined||Math.abs(samples[s].turn)>.018||a.bridge||a.narrow||a.tunnel)continue
   if(k===0&&Math.abs(s-173)<19||k===3&&s<775&&sign>0)continue
   const row=Math.floor(s/48)
   const type=['planter','cycle','bench','crowd','planter','cafe'][row%6]
   const w=type==='cafe'?3.46:type==='crowd'?1.3:1.04
   const d=type==='cycle'||type==='cafe'?3.46:type==='crowd'?4.08:2.55
   add(type,s,(a.width+2.25)*sign,w,d)
  }
  add('post',0,sign*r.finishOffset,.16,.16)
 }
}
