export const clothes=['Dalarna','Leksand','Skåne','Jämtland']
export const colors=['#ff403d','#318eff','#05bd8c','#ffab0c']
export const laps=3
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const mod=(a,n)=>(a%n+n)%n
// Coordinates on the XZ plane. Increasing distance points toward -Z on the grid.
export const tracks=[
 {name:'Stureplansrundan',desc:'Svampen · Humlegården',points:[[0,0],[0,-72],[32,-142],[90,-134],[103,-67],[154,-24],[148,44],[105,70],[45,101],[0,62]]},
 {name:'Gamla stan',desc:'Skeppsbron · Snabba kurvor',points:[[0,0],[0,-68],[23,-118],[87,-142],[147,-109],[161,-65],[117,-14],[130,44],[75,90],[14,70],[0,38]]},
 {name:'Södermalm',desc:'Slussen · Medborgarplatsen',points:[[0,0],[0,-95],[-36,-146],[3,-210],[66,-185],[85,-121],[158,-122],[211,-65],[180,-6],[108,-35],[96,50],[30,90],[0,48]]},
 {name:'Strandvägen',desc:'Nybrokajen · Långa rakor',points:[[0,0],[0,-100],[1,-220],[40,-268],[95,-237],[102,-173],[70,-108],[123,-35],[113,49],[42,92],[0,58]]},
 {name:'Vasastan',desc:'Odenplan · Stadsbiblioteket',points:[[0,0],[0,-90],[-5,-165],[45,-207],[139,-209],[181,-161],[143,-94],[98,-71],[135,-3],[107,58],[27,68],[0,38]]},
 {name:'Brovarvet',desc:'Centralbron · Västerbron',points:[[0,0],[0,-92],[2,-191],[36,-259],[128,-276],[222,-256],[249,-175],[250,-49],[241,65],[154,96],[86,69],[17,64]]}
]
function path(track,index){
 const points=track.points,n=points.length,verts=[]
 let length=0,prev
 for(let k=0;k<=n*80;k++){
  const i=Math.floor(k/80),t=k/80-i
  const [x,z]=[0,1].map(axis=>{
   const [a,b,c,d]=[-1,0,1,2].map(j=>points[mod(i+j,n)][axis])
   return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)))
  })
  if(prev)length+=Math.hypot(x-prev.x,z-prev.z)
  verts.push(prev={x,z,length})
 }
 const len=Math.round(length)
 let j=0
 const samples=Array.from({length:len},(_,s)=>{
  const d=s*length/len
  while(verts[j+1].length<d)j++
  const a=verts[j],b=verts[j+1],f=(d-a.length)/(b.length-a.length),angle=2*Math.PI*s/len
  // The upper deck of Västerbron rises over Riddarfjärden.
  const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
  const y=index===5?4+((x>205&&z> -245&&z<91)?13*Math.sin(Math.PI*(z+245)/336)**2:0):index===2?9*Math.sin(angle*2-.5)+3*Math.sin(angle*3):index===3?1.6*Math.sin(angle*3):1.1*Math.sin(angle*2)
  return {x,z,y}
 })
 samples.forEach((v,i)=>{
  const a=samples[mod(i-2,len)],b=samples[(i+2)%len]
  v.h=Math.atan2(b.x-a.x,a.z-b.z)
  v.slope=Math.atan2(b.y-a.y,4)
 })
 samples.forEach((v,i)=>v.turn=angleDiff(samples[(i+5)%len].h,samples[mod(i-5,len)].h)/10)
 return {...track,len,samples}
}
export const angleDiff=(a,b)=>mod(a-b+Math.PI,2*Math.PI)-Math.PI
export const roads=tracks.map(path)
export function point(road,s,side=0){
 const d=mod(s,road.len),i=Math.floor(d),f=d-i
 const a=road.samples[i],b=road.samples[(i+1)%road.len],h=a.h+angleDiff(b.h,a.h)*f
 return {x:a.x+(b.x-a.x)*f+side*Math.cos(h),z:a.z+(b.z-a.z)*f+side*Math.sin(h),y:a.y+(b.y-a.y)*f,h,slope:a.slope,turn:a.turn}
}
export const driver=(name,look,i,bot=false)=>({name,look,bot,i,s:-3-4*Math.floor(i/2),x:i%2?2:-2,v:0,dx:0,steer:0,charge:0,boost:0,drift:false,time:0,input:0,hit:0})
export const ranking=ps=>[...ps].sort((a,b)=>{
 if(a.time||b.time)return (a.time||Infinity)-(b.time||Infinity)
 return Number(!!a.left)-Number(!!b.left)||b.s-a.s
})
export const deadline=r=>Math.min(360,...r.players.filter(p=>p.time).map(p=>p.time+45))
function finish(p,line,time){
 p.time=time;p.s=line;p.v=p.dx=p.boost=p.charge=0;p.drift=false
}
export function step(r,dt){
 const road=roads[r.track],ps=r.players,line=road.len*laps
 r.t+=dt
 for(const p of ps){
  if(p.time||p.left)continue
  const {turn,slope}=point(road,p.s+3)
  while(p.queued?.length&&p.queued[0][0]<=r.t)p.input=p.queued.shift()[1]
  let gas=p.input&1,brake=p.input&2,steer=((p.input&8)?1:0)-((p.input&4)?1:0),drift=p.input&16
  if(p.bot){
   const target=2.8*Math.sin(p.s/24+p.i*3)+turn*45
   steer=clamp((target-p.x)*.46-p.dx*.08+turn*p.v*p.v*.018,-1,1)
   gas=p.v<25.5+p.i*1.15+1.6*Math.sin(r.t+p.i)-Math.abs(turn)*65
  }
  p.hit=Math.max(0,p.hit-dt)
  p.steer+=(steer-p.steer)*Math.min(1,dt*10)
  p.drift=!!drift&&Math.abs(p.steer)>.24&&p.v>8&&!brake
  if(p.drift)p.charge=Math.min(1.7,p.charge+dt)
  else {
   if(p.charge>.54&&!brake)p.boost=.42+p.charge*.44
   p.charge=0
  }
  p.boost=brake?0:Math.max(0,p.boost-dt)
  const max=p.boost?44:32
  p.v=clamp(p.v+dt*(brake?-28:p.boost?28:gas?15-.34*p.v: -6),0,Math.max(max,p.v-17*dt))
  if(p.v>0)p.v=Math.max(0,p.v-dt*(slope*9+Math.abs(p.steer)*(p.drift?1.6:2.4)))
  p.dx+=dt*((p.steer*Math.min(11,p.v*.59)*(p.drift?1.45:1)-p.dx)*(p.drift?4.7:7.6)-turn*p.v*p.v*(p.drift?.58:.93))
  p.x+=dt*p.dx
  // The inside line is shorter.
  const advance=dt*p.v*clamp(1+turn*p.x,.85,1.15)
  p.s+=advance
  if(p.s>=line)finish(p,line,r.t-dt*clamp((p.s-line)/Math.max(1e-8,advance),0,1))
 }
 for(const a of ps)for(const b of ps){
  if(a.i>=b.i||a.left||b.left||a.time||b.time)continue
  const ds=mod(b.s-a.s+road.len/2,road.len)-road.len/2,dx=b.x-a.x
  if(Math.abs(ds)>=2.9||Math.abs(dx)>=2.18)continue
  if(Math.abs(ds)>1.9&&Math.abs(dx)<1.5){
   const [back,front]=ds>0?[a,b]:[b,a]
   const dv=Math.max(0,back.v-front.v)
   back.v-=dv*.67;front.v+=dv*.47
   front.s+=2.9-Math.abs(ds)
   // Resolve contact at the end of this tick, before the next interpolation.
   if(front.s>=line)finish(front,line,r.t)
  }else{
   const sign=dx>=0?1:-1,force=2.18-Math.abs(dx)
   a.x-=sign*force*.51;b.x+=sign*force*.51
   const impulse=Math.max(3,sign*(a.dx-b.dx)*.9)
   a.dx-=sign*impulse;b.dx+=sign*impulse
  }
  a.hit=b.hit=.15
 }
 for(const p of ps)if(Math.abs(p.x)>6.35){
  p.x=Math.sign(p.x)*6.34
  p.v*=Math.abs(p.dx)>2?.76:.963
  p.dx*=-.47;p.boost=p.charge=0;p.hit=.23
 }
}
// Absolute target time preserves the remainder between frames and network updates.
export const tick=1/60
export function advance(r,t){
 if(r.t>=t)return
 if(r.t<0)r.t=Math.min(t,0)
 let limit=Math.min(t,deadline(r))
 const hadWinner=r.players.some(p=>p.time)
 while(r.t+tick<=limit+1e-8){
  step(r,tick)
  if(!hadWinner&&limit-r.t>45&&r.players.some(p=>p.time))limit=Math.min(limit,deadline(r))
 }
}
