import {streetPlan,streetAt} from './streets.js'
import {pursue} from './pursuit.js'
export const clothes=['Dalarna','Leksand','Skåne','Jämtland']
export const colors=['#ff403d','#318eff','#05bd8c','#ffab0c']
export const laps=3
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const mod=(a,n)=>(a%n+n)%n
// Coordinates on the XZ plane. Increasing distance points toward -Z on the grid.
export const tracks=[
 {name:'Stureplansrundan',desc:'Svampen · Humlegården',points:[[0,0],[0,-72],[32,-142],[89,-136],[110,-72],[143,-28],[144,26],[80,63],[27,91],[-35,101],[-51,78],[-20,38]]},
 {name:'Gamla stan',desc:'Skeppsbron · Snabba kurvor',points:[[0,0],[0,-65],[16,-131],[51,-156],[102,-151],[148,-104],[156,-59],[126,-26],[123,19],[152,56],[139,95],[60,101],[12,76]]},
 {name:'Södermalm',desc:'Slussen · Medborgarplatsen',points:[[0,0],[0,-95],[-28,-153],[3,-210],[53,-194],[81,-118],[170,-100],[225,-79],[228,-14],[138,8],[91,14],[85,79],[31,93],[0,48]]},
 {name:'Strandvägen',desc:'Nybroplan · Djurgårdsbron',points:[[0,0],[0,-101],[0,-206],[18,-282],[55,-304],[98,-292],[137,-250],[142,-173],[93,-139],[94,-61],[148,19],[109,87],[26,77],[0,48]]},
 {name:'Vasastan',desc:'Odenplan · Stadsbiblioteket',points:[[0,0],[0,-90],[-5,-165],[26,-198],[98,-197],[166,-177],[164,-120],[121,-76],[106,-17],[142,40],[105,86],[23,68]]},
 {name:'Brovarvet',desc:'Centralbron · Västerbron',points:[[0,0],[0,-85],[1,-141],[32,-181],[137,-188],[242,-206],[306,-199],[334,-163],[338,-52],[335,16],[296,50],[216,49],[122,32],[44,44],[11,35]]}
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
  const y=index===5?4+((x>310&&z> -181&&z<25)?13*Math.sin(Math.PI*(z+181)/206)**2:0):index===2?9*Math.sin(angle*2-.5)+3*Math.sin(angle*3):index===3?1.6*Math.sin(angle*3):1.1*Math.sin(angle*2)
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
roads.forEach(streetPlan)
export function point(road,s,side=0){
 const d=mod(s,road.len),i=Math.floor(d),f=d-i
 const a=road.samples[i],b=road.samples[(i+1)%road.len],h=a.h+angleDiff(b.h,a.h)*f
 return {x:a.x+(b.x-a.x)*f+side*Math.cos(h),z:a.z+(b.z-a.z)*f+side*Math.sin(h),y:a.y+(b.y-a.y)*f,h,slope:a.slope,turn:a.turn}
}
export const driver=(name,look,i,bot=false)=>({name,look,bot,i,s:-3-4*Math.floor(i/2),x:i%2?2:-2,v:0,dx:0,steer:0,charge:0,boost:0,drift:false,time:0,input:0,hit:0,crash:0,stunned:0,off:0,slide:0,damage:'',accidents:0})
export const ranking=ps=>[...ps].sort((a,b)=>{
 if(a.time||b.time)return (a.time||Infinity)-(b.time||Infinity)
 return Number(!!a.left)-Number(!!b.left)||b.s-a.s
})
export const deadline=r=>Math.min(360,...r.players.filter(p=>p.time).map(p=>p.time+45))
function finish(p,line,time){
 p.time=time;p.s=line;p.v=p.dx=p.boost=p.charge=0;p.drift=false
}
function collision(p,road){
 if(p.time||p.left||p.crash)return
 const surface=streetAt(road,p.s)
 const side=Math.sign(p.x),edge=side>0?surface.right:surface.left
 if(Math.abs(p.x)<edge.x)return
 p.x=side*edge.x
 p.damage=edge.kind
 p.crash=edge.kind==='water'?1.32:edge.kind==='out'?.92:.72
 p.accidents=(p.accidents||0)+1
 p.dx=p.v=p.boost=p.charge=p.slide=0
 p.drift=false;p.hit=.35
}
export function approaching(road,s,v){
 let speed=51,dir=0,dist=0
 for(let d=3;d<Math.max(23,v*1.33);d+=3){
  const turn=road.samples[Math.floor(mod(s+d,road.len))].turn
  const safe=Math.sqrt(26/Math.max(.001,Math.abs(turn))+2*17*(d-3))
  if(safe<speed){speed=safe;dir=Math.sign(turn);dist=d}
 }
 return {speed,dir,dist}
}
export function step(r,dt){
 const road=roads[r.track],ps=r.players,line=road.len*laps
 r.t+=dt
 for(const p of ps){
  if(p.time||p.left)continue
  p.hit=Math.max(0,p.hit-dt)
  p.stunned=Math.max(0,(p.stunned||0)-dt)
  if(p.crash>0){
   p.crash=Math.max(0,p.crash-dt)
   if(!p.crash){
    p.x=Math.sign(p.x)*2.65;p.steer=0;p.off=0;p.v=0;p.hit=0
   }
   continue
  }
  const {turn,slope}=point(road,p.s+2)
  const surface=streetAt(road,p.s)
  while(p.queued?.length&&p.queued[0][0]<=r.t)p.input=p.queued.shift()[1]
  let gas=p.input&1,brake=p.input&2,steer=((p.input&8)?1:0)-((p.input&4)?1:0)
  if(p.bot){
   const target=1.95*Math.sin(p.s/27+p.i*3)+turn*40
   const limit=Math.min(29+p.i*2.6+Math.sin(r.t+p.i),approaching(road,p.s,p.v).speed*.88)
   steer=clamp((target-p.x)*.36-p.dx*.06+turn*p.v*p.v*.014,-1,1)
   gas=p.v<limit; brake=p.v>limit+4
  }
  if(p.stunned){gas=0;steer=0}
  const sidewalk=!surface.junction&&Math.abs(p.x)>surface.width
  p.off=sidewalk?(p.off||0)+dt:0
  p.steer+=(steer-p.steer)*Math.min(1,dt*10)
  // A sustained turn under power starts a drift. Taps still allow lane changes.
  const powered=!!gas&&!brake&&!sidewalk
  const intoBend=steer*turn>.008&&steer*p.steer>.72&&p.v>16
  const holding=p.drift&&steer*p.steer>0&&p.v>9
  p.drift=!p.bot&&powered&&!p.boost&&(intoBend||holding)
  if(p.drift)p.charge=Math.min(1.7,p.charge+dt)
  else {
   if(p.charge>.54&&powered&&!steer)p.boost=.42+p.charge*.44
   p.charge=0
  }
  p.boost=powered?Math.max(0,p.boost-dt):0
  const max=p.boost?61:51
  const accel=brake?-39:p.boost?30:p.drift?-6:gas?23-.31*p.v:-17
  p.v=clamp(p.v+dt*(accel-(sidewalk?17:0)),0,Math.max(max,p.v-19*dt))
  if(p.v>0)p.v=Math.max(0,p.v-dt*(slope*9+Math.abs(p.steer)*2.1))
  // Above the grip limit, outward slip accumulates even at full steering lock.
  const demand=Math.abs(turn)*p.v*p.v
  const grip=sidewalk?16:p.drift?43:gas?26:34
  const skid=Math.max(0,demand-grip)
  p.slide=(p.slide||0)*Math.exp(-dt*(skid?2.65:6.5))-Math.sign(turn)*skid*dt*1.48
  p.slide=clamp(p.slide,-32,32)
  const lock=clamp(1-skid/77,.24,1)
  const response=p.drift?5:8
  const steering=p.steer*Math.min(11,p.v*.54)*(p.drift?1.05:1)*lock
  const force=steering+p.slide-turn*p.v*p.v*(p.drift?.056:.113)
  p.dx+=(force-p.dx)*Math.min(1,response*dt)
  p.x+=dt*p.dx
  collision(p,road)
  if(p.crash)continue
  // The inside line is shorter.
  const advance=dt*p.v*clamp(1+turn*p.x,.85,1.15)
  p.s+=advance
  if(p.s>=line)finish(p,line,r.t-dt*clamp((p.s-line)/Math.max(1e-8,advance),0,1))
 }
 for(const a of ps)for(const b of ps){
  if(a.i>=b.i||a.left||b.left||a.time||b.time||a.crash||b.crash)continue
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
 for(const p of ps)collision(p,road)
 pursue(r,road,dt)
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
