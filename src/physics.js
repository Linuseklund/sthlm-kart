import {kartSize} from './dimensions.js'
import {steering} from './session.js'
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
 samples.forEach((v,i)=>{
  v.turn=angleDiff(samples[(i+5)%len].h,samples[mod(i-5,len)].h)/10
  // The kart tracks a bend over its approach and exit, independent of how
  // closely the source map vertices happen to be spaced.
  v.curve=angleDiff(samples[(i+9)%len].h,samples[mod(i-9,len)].h)/18
 })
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
export const driver=(name,look,i,bot=false)=>({name,look,bot,i,s:-3-4*Math.floor(i/2),x:i%2?2:-2,v:0,dx:0,heading:0,steer:0,throttle:0,driftSide:0,counter:0,straight:0,charge:0,boost:0,drift:false,time:0,input:0,hit:0,crash:0,stunned:0,off:0,slide:0,damage:'',accidents:0,rebound:null})
export const ranking=ps=>[...ps].sort((a,b)=>{
 if(a.time||b.time)return (a.time||Infinity)-(b.time||Infinity)
 return Number(!!a.left)-Number(!!b.left)||b.s-a.s
})
const roadLimit=k=>Math.max(360,roads[k].len*roads[k].laps/15)
export const deadline=r=>Math.min(roadLimit(r.track),...r.players.filter(p=>p.time).map(p=>p.time+(r.track===5?75:45)))
function finish(p,line,time){
 p.time=time;p.s=line;p.rebound=null;p.crash=0;p.v=p.dx=p.heading=p.slide=p.boost=p.charge=p.counter=p.straight=p.driftSide=0;p.drift=false
}
function collision(p,road,previous=p.s){
 if(p.time||p.left||p.crash)return
 const surface=streetAt(road,p.s)
 const side=Math.sign(p.x),edge=side>0?surface.right:surface.left
 if(Math.abs(p.x)<edge.x)return
 // A frontal hit against a building corner must stay on the approach
 // side. Clamping to the new cross-section would teleport the kart.
 const frontal=previous!==p.s&&edge.kind!=='water'
 if(frontal)p.s=previous
 else p.x=side*edge.x
 p.damage=edge.kind
 const speed=p.v,impact=clamp((speed-12)/39,0,1)
 p.accidents=(p.accidents||0)+1
 p.heading=p.driftSide=p.counter=p.straight=p.boost=p.charge=p.slide=p.throttle=0
 p.drift=false;p.hit=.35;p.off=0;p.steer=0
 if(edge.kind==='water'){
  p.crash=1.32+impact*.92
  p.v=p.dx=0
 }else{
  // Resolve the normal part of the impact towards the driving surface.
  // A glancing scrape keeps more forward momentum than a hard hit.
  const strike=frontal?1:clamp(Math.abs(p.dx)/16,0,1)
  const inset=1.75+1.4*strike+1.25*impact
  p.v=speed*(.46-.25*strike-.17*impact)
  let destination=Math.max(0,Math.min(surface.width*.64,edge.x-inset))
  const key=side>0?'right':'left'
  for(let offset=0;offset<=Math.ceil(p.v*.53);offset++){
   const ahead=streetAt(road,p.s+offset)
   destination=Math.min(destination,.64*ahead.width,.64*ahead[key].x)
  }
  const travel=Math.abs(p.x)-destination
  p.crash=clamp(.17+travel*.031,.2,.53)
  p.rebound=side*destination
  p.dx=-side*2*travel/p.crash
 }
 p.impactDuration=p.crash
}

// The inward impulse loses speed as the tyres grip. Use the remaining
// time to integrate a quadratic trajectory exactly, without a respawn.
function rebound(p,road,dt){
 const side=Math.sign(p.x),remain=p.crash
 const t=Math.max(0,remain-dt)/remain
 const next=p.rebound+(p.x-p.rebound)*t*t
 p.dx=(next-p.x)/dt
 p.x=next
 // Don't advance through an obstruction while the kart is sliding off it.
 const distance=p.v*dt
 const edge=streetAt(road,p.s+distance)[side>0?'right':'left']
 if(Math.abs(p.x)<edge.x)p.s+=distance
 p.crash=Math.max(0,remain-dt)
 p.braking=!!(p.input&2)
 p.v=Math.max(0,p.v-dt*(p.braking?39:4))
 if(!p.crash){p.rebound=null;p.dx=0}
}

// Build torque from rest and let air resistance rise with speed. Carry
// some revs through a corner, without an instant jump back to full torque.
function engine(p,gas,dt){
 const rise=1.85-1.42*clamp(p.v/25,0,1)
 p.throttle=clamp((p.throttle||0)+(gas?dt/rise:-dt*3),0,1)
 const u=p.throttle
 const torque=3.6+4.55*u*u*(3-2*u)
 return torque-.0024*p.v*p.v
}

// Limit the rate of wheel travel as well as easing into the target.
// Reversing should pass through centre quickly without snapping across it.
function turnWheel(p,target,dt){
 const reversing=p.steer*target<0
 const returning=Math.abs(target)<Math.abs(p.steer)
 const rate=reversing?11.5:returning?8:6.7-1.8*clamp(p.v/44,0,1)
 const response=reversing?16:returning?14:12-.07*p.v
 const delta=(target-p.steer)*(1-Math.exp(-response*dt))
 p.steer+=clamp(delta,-rate*dt,rate*dt)
}
export function approaching(road,s,v,grip=33){
 let speed=61,dir=0,dist=0,entry=61
 const start=Math.floor(mod(s,road.len))
 for(let d=3;d<Math.max(28,v*2.15);d++){
  const turn=road.samples[(start+d)%road.len].curve
  if(Math.abs(turn)<.009)continue
  const corner=Math.sqrt(grip/Math.abs(turn))
  const safe=Math.sqrt(corner*corner+2*17*(d-3))
  if(safe<speed){speed=safe;dir=Math.sign(turn);dist=d;entry=corner}
 }
 return {speed,dir,dist,entry}
}

export const driftReady=.54
function drift(p,dt,steer,powered,turn,soon){
 // Commit to one direction. A short countersteer tucks the tail back in.
 const canSlide=powered&&!p.bot&&!p.boost
 if(!p.drift&&canSlide&&p.v>16&&Math.abs(steer)>.55&&Math.abs(p.steer)>.65*Math.abs(steer)&&steer*p.steer>0&&
    (steer*turn>.014||steer*soon>.022)){
  p.drift=true;p.driftSide=Math.sign(steer)
  p.slide*=.56
 }
 if(!p.drift)return
 // Allow a thumb to cross the gap between buttons before interpreting release.
 p.straight=steer?0:(p.straight||0)+dt
 p.counter=steer*p.driftSide<0?(p.counter||0)+dt:0
 if(!canSlide||p.straight>=.045||p.v<10||p.counter>.21){
  if(p.charge>driftReady&&canSlide&&!steer)p.boost=.42+p.charge*.44
  p.drift=false;p.charge=p.counter=p.straight=p.driftSide=0
 }else if(steer*p.driftSide>=.3)p.charge=Math.min(p.charge+dt,1.55)
}

// Heading is the kart's direction relative to the road in radians. A little
// alignment helps on touch screens, but most of the turn is up to the driver.
function steerKart(p,dt,turn,sidewalk,gas,alley){
 const speed=p.v
 // More steering lock and lateral grip when the driver actually turns.
 // Keep corrections on straights small and allow overspeed to run wide.
 const effort=Math.abs(p.steer)
 const bite=effort*(.32+.68*clamp((50-speed)/10,0,1))
 const bend=clamp((Math.abs(turn)-.012)/.05,0,1)
 const grip=sidewalk?24:p.drift?69+49*bite:(gas?32:39)+39*bite
 const demand=turn*speed*speed
 const skid=Math.max(0,Math.abs(demand)-grip)
 const correcting=p.counter>0
 const assist=alley?.96:.38+.36*clamp(1-speed/24,0,1)
 const rate=turn*speed
 // Avoid cutting the inside on a slow hairpin while allowing quick
 // turns from walking pace and full lock through a fast drift.
 const cornerLock=1.47+1.34*clamp((speed-18)/11,0,1)
 const straightLock=1.8-.65*clamp((speed-12)/32,0,1)
 const lock=Math.min(straightLock+(cornerLock-straightLock)*bend,speed*.3)
 const command=p.steer*lock*(alley?.17:p.drift?.94:1)
 const capacity=grip/Math.max(1,speed)
 const yawRate=clamp(command+assist*rate,-capacity,capacity)
 const align=correcting?8:p.drift?3.9:4.7
 const change=yawRate-rate-align*(p.heading||0)
 p.heading=clamp((p.heading||0)+dt*change,-.76,.76)
 const decay=correcting?10:skid?3.4:7
 p.slide=clamp(p.slide*Math.exp(-dt*decay)-Math.sign(turn)*skid*dt*1.04,-30,30)
 const target=speed*Math.sin(p.heading)+p.slide
 p.dx+=(target-p.dx)*Math.min(1,dt*(correcting?16:p.drift?7:11))
 if(!speed)p.dx=0
 p.x+=dt*p.dx
}
export function step(r,dt){
 const road=roads[r.track],ps=r.players,line=road.len*road.laps
 r.t+=dt
 for(const p of ps){
  if(p.time||p.left)continue
  p.hit=Math.max(0,p.hit-dt)
  p.stunned=Math.max(0,(p.stunned||0)-dt)
  while(p.queued?.length&&p.queued[0][0]<=r.t)p.input=p.queued.shift()[1]
  if(p.crash>0&&p.rebound!=null){
   const distance=p.v*dt
   rebound(p,road,dt)
   if(p.s>=line)finish(p,line,r.t-dt*clamp((p.s-line)/Math.max(1e-8,distance),0,1))
   continue
  }
  if(p.crash>0){
   p.crash=Math.max(0,p.crash-dt)
   if(!p.crash){
    p.x=Math.sign(p.x)*Math.min(2.65,streetAt(road,p.s).width*.45);p.steer=0;p.off=0;p.v=0;p.hit=0
   }
   continue
  }
  const index=Math.floor(mod(p.s,road.len))
  const {curve,slope}=road.samples[index]
  const fraction=p.s-Math.floor(p.s)
  const turn=curve+(road.samples[(index+1)%road.len].curve-curve)*fraction
  const soon=road.samples[(index+6)%road.len].curve
  const surface=streetAt(road,p.s)
  let gas=p.input&1,brake=p.input&2,steer=steering(p.input)
  if(p.bot){
   const target=clamp(1.65*Math.sin(p.s/32+p.i*3)+turn*9,-surface.width*.52,surface.width*.52)
   const limit=Math.min(34+p.i*3.12+Math.sin(r.t+p.i),approaching(road,p.s,p.v,51).speed*.93)
   steer=clamp((target-p.x)*.32-p.dx*.095+(.65*turn+.35*soon)*p.v*.36,-1,1)
   gas=p.v<limit; brake=p.v>limit+4
  }
  p.braking=!!brake
  if(p.stunned){gas=0;steer=0}
  const sidewalk=surface.junction===undefined&&Math.abs(p.x)>surface.width
  p.off=sidewalk?(p.off||0)+dt:0
  turnWheel(p,steer,dt)
  // A sustained turn under power starts a drift. Taps still allow lane changes.
  const alley=road.k===1&&p.s>=0&&mod(p.s,road.len)>763&&mod(p.s,road.len)<1138
  if(alley){
   // Narrow, pedestrian-only passages reduce speed and pull racers into single file.
   p.x*=Math.exp(-dt*7);p.dx*=Math.exp(-dt*8)
   p.v=Math.min(p.v,19)
  }
  const powered=!!gas&&!brake&&!sidewalk
  drift(p,dt,steer,powered&&!alley,turn,soon)
  p.boost=powered?Math.max(0,p.boost-dt):0
  const max=p.boost?61:51
  const drive=engine(p,gas&&!brake,dt)
  const scrub=clamp((p.v-22)/16,0,1)*Math.abs(p.steer)*clamp(Math.abs(turn)*23,0,1)
  const accel=brake?-39:p.boost?30:p.drift?-6-10*scrub:gas?drive-9*scrub:-17
  p.v=clamp(p.v+dt*(accel-(sidewalk?Math.min(17,p.v*1.1):0)),0,Math.max(max,p.v-19*dt))
  if(p.v>0)p.v=Math.max(0,p.v-dt*(slope*9+Math.abs(p.steer)*2.1))
  steerKart(p,dt,turn,sidewalk,gas,alley)
  collision(p,road)
  if(p.crash)continue
  // The inside line is shorter.
  const advance=dt*p.v*Math.cos(p.heading)*clamp(1+turn*p.x,.85,1.15)
  const previous=p.s
  p.s+=advance
  if(p.s<line)collision(p,road,previous)
  else finish(p,line,r.t-dt*clamp((p.s-line)/Math.max(1e-8,advance),0,1))
 }
 for(const a of ps)for(const b of ps){
  if(a.i>=b.i||a.left||b.left||a.time||b.time||a.crash||b.crash)continue
  const ds=mod(b.s-a.s+road.len/2,road.len)-road.len/2,dx=b.x-a.x
  if(road.k===1&&streetAt(road,a.s).width<2.8&&Math.abs(ds)<3){
   const [back,front]=ds>0?[a,b]:[b,a]
   const previous=back.s
   back.v=Math.min(back.v,front.v);back.s-=3-Math.abs(ds)
   collision(back,road,previous)
   continue
  }
  if(Math.abs(ds)>=kartSize.length||Math.abs(dx)>=kartSize.width)continue
  if(Math.abs(ds)>kartSize.length*.65&&Math.abs(dx)<kartSize.width*.7){
   const [back,front]=ds>0?[a,b]:[b,a]
   const dv=Math.max(0,back.v-front.v)
   back.v-=dv*.67;front.v+=dv*.47
   const previous=front.s
   front.s+=kartSize.length-Math.abs(ds)
   // Resolve contact at the end of this tick, before the next interpolation.
   if(front.s>=line)finish(front,line,r.t)
   else collision(front,road,previous)
  }else{
   const sign=dx>=0?1:-1,force=kartSize.width-Math.abs(dx)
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
