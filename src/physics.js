import {streetPlan,streetAt} from './streets.js'
import {pursue} from './pursuit.js'
export const clothes=['Dalarna','Leksand','Skåne','Jämtland']
export const colors=['#ff403d','#318eff','#05bd8c','#ffab0c']
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const mod=(a,n)=>(a%n+n)%n
// Easting and southing in metres relative to 59.33° N, 18.07° E.
// Generated from OpenStreetMap ways by tools/export.py.
import line0 from './geo/path0.json' with {type:'json'}
import line1 from './geo/path1.json' with {type:'json'}
import line2 from './geo/path2.json' with {type:'json'}
import line3 from './geo/path3.json' with {type:'json'}
import line4 from './geo/path4.json' with {type:'json'}
import line5 from './geo/path5.json' with {type:'json'}
export const tracks=[
 {name:'Stureplansrundan',desc:'Svampen · Humlegårdsgatan',data:line0},
 {name:'Gamla stan',desc:'Skeppsbron · Stortorget',data:line1},
 {name:'Södermalm',desc:'Slussen · Medborgarplatsen',data:line2},
 {name:'Strandvägen',desc:'Nybroplan · Djurgårdsbron',data:line3},
 {name:'Vasastan',desc:'Odenplan · Stadsbiblioteket',data:line4},
 {name:'Brovarvet',desc:'Centralbron · Västerbron',data:line5}
]
// Bridge levels and the stacked crossing by Tegelbacken are approximated.
function elevation(k,s,len){
 if(k!==5)return 0
 if(s<895)return 8*clamp((895-s)/125,0,1)
 if(s>=1191&&s<=1241)return .042*Math.sin(Math.PI*(s-1191)/50)**2
 if(s>len-192)return 8*clamp((s-len+192)/122,0,1)
 if(s>=3351&&s<=4303){
  const u=s<3935?(s-3351)/584:(4303-s)/368
  return 26*Math.sin(Math.PI*u/2)**2
 }
 return 0
}
function path(track,index){
 const {line,length:len}=track.data,verts=[]
 let length=0
 for(let i=0;i<line.length;i+=2){
  const x=line[i]/5,z=line[i+1]/5
  if(i)length+=Math.hypot(x-line[i-2]/5,z-line[i-1]/5)
  verts.push({x,z,length})
 }
 let j=0
 const samples=Array.from({length:len},(_,s)=>{
  const d=s*length/len
  while(verts[j+1].length<d)j++
  const a=verts[j],b=verts[j+1],f=(d-a.length)/(b.length-a.length)
  return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:elevation(index,s,len)}
 })
 samples.forEach((v,i)=>{
  const a=samples[mod(i-2,len)],b=samples[(i+2)%len]
  v.h=Math.atan2(b.x-a.x,a.z-b.z)
  v.slope=Math.atan2(b.y-a.y,4)
 })
 samples.forEach((v,i)=>v.turn=angleDiff(samples[(i+5)%len].h,samples[mod(i-5,len)].h)/10)
 return {...track,len,samples,k:index,laps:index===5?1:len>2000?2:3}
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
const roadLimit=k=>Math.max(360,roads[k].len*roads[k].laps/15)
export const deadline=r=>Math.min(roadLimit(r.track),...r.players.filter(p=>p.time).map(p=>p.time+(r.track===5?75:45)))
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
 const road=roads[r.track],ps=r.players,line=road.len*road.laps
 r.t+=dt
 for(const p of ps){
  if(p.time||p.left)continue
  p.hit=Math.max(0,p.hit-dt)
  p.stunned=Math.max(0,(p.stunned||0)-dt)
  if(p.crash>0){
   p.crash=Math.max(0,p.crash-dt)
   if(!p.crash){
    p.x=Math.sign(p.x)*Math.min(2.65,streetAt(road,p.s).width*.45);p.steer=0;p.off=0;p.v=0;p.hit=0
   }
   continue
  }
  const {turn,slope}=point(road,p.s+2)
  const surface=streetAt(road,p.s)
  while(p.queued?.length&&p.queued[0][0]<=r.t)p.input=p.queued.shift()[1]
  let gas=p.input&1,brake=p.input&2,steer=((p.input&8)?1:0)-((p.input&4)?1:0)
  if(p.bot){
   const target=clamp(1.95*Math.sin(p.s/27+p.i*3)+turn*40,-surface.width*.52,surface.width*.52)
   const limit=Math.min(34+p.i*3.1+Math.sin(r.t+p.i),approaching(road,p.s,p.v).speed*.88)
   steer=clamp((target-p.x)*.36-p.dx*.06+turn*p.v*p.v*.014,-1,1)
   gas=p.v<limit; brake=p.v>limit+4
  }
  if(p.stunned){gas=0;steer=0}
  const sidewalk=!surface.junction&&Math.abs(p.x)>surface.width
  p.off=sidewalk?(p.off||0)+dt:0
  p.steer+=(steer-p.steer)*Math.min(1,dt*10)
  // A sustained turn under power starts a drift. Taps still allow lane changes.
  const alley=road.k===1&&p.s>=0&&mod(p.s,road.len)>763&&mod(p.s,road.len)<1138
  if(alley){
   // Narrow, pedestrian-only passages reduce speed and pull racers into single file.
   p.x*=Math.exp(-dt*7);p.dx*=Math.exp(-dt*8)
   p.v=Math.min(p.v,19)
   steer*=.28
  }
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
  if(road.k===1&&streetAt(road,a.s).width<2.8&&Math.abs(ds)<3){
   const [back,front]=ds>0?[a,b]:[b,a]
   back.v=Math.min(back.v,front.v);back.s-=3-Math.abs(ds);continue
  }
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
