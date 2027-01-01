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
  const bridge=k===5&&!!elevated, tunnel=k===5&&i>=918&&i<1158
  const junction=!bridge&&!tunnel?r.junctions.find(s=>Math.abs(s-i)<8):undefined
  const narrow=k===1&&i>768&&i<1133
  const radius=narrow?.64:1.13
  const side=j=>{
   const m=(data.limits.charCodeAt(2*i+j)-65)/5
   const x=Math.max(narrow?.42:1.23,m-radius)
   if(tunnel)return {kind:'wall',x:5}
   if(bridge)return {kind:'water',x:8.45}
   if(x<15)return {kind:'house',x}
   return {kind:'out',x:15}
  }
  const left=side(0),right=side(1)
  // Keep the mapped centreline and give the racing surface more space.
  // Never move a building or widen the medieval alleys to fit the grid.
  const target=metres?Math.max(2.75,metres/2):lanes>=2?Math.max(3.65,lanes*1.72):half[kind]||5.3
  const racing=narrow?target:tunnel?5.12:bridge?7.25:Math.min(7.65,Math.max(5.55,target*1.38))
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
   a.pavement[key]=a.bridge?8.8:Math.min(a.width+4.4,a[key].x+1.1)
  }
 }
 r.finishOffset=r.street[0].bridge?8.6:Math.max(7.7,r.street[0].width+1.68)
 r.blocks=[]
 function add(type,s,x,w,d){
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
  for(let n=-reach;n<=reach;n++){
   const a=streetAt(r,s+n)
   a[key]={kind:type,x:Math.max(a.width,dist-w/2-1.09)}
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
   const type=['planter','cycle','bench'][Math.floor(s/48)%3]
   add(type,s,(a.width+2.25)*sign,1.04,type==='cycle'?3.45:2.55)
  }
  add('post',0,sign*r.finishOffset,.16,.16)
 }
}
