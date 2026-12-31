// A shared race seed keeps dispatch times and pursuit decisions identical
// between the server, its clients and solo simulation.
export function dispatch(seed){
 return {seed,next:8+(seed%8000)/1000,unit:null,notice:null}
}
function random(state){
 state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0
 return state.seed/4294967296
}
export function pursue(r,road,dt){
 const control=r.patrol
 if(!control)return
 if(control.notice?.until<=r.t)control.notice=null
 if(!control.unit){
  if(r.t<control.next)return
  const candidates=r.players.filter(p=>!p.bot&&!p.time&&!p.left&&p.v>20)
  if(!candidates.length)return
  const target=candidates.sort((a,b)=>b.v-a.v||b.s-a.s)[0]
  control.unit={target:target.i,s:target.s-29,x:target.x>0?-2:2,v:target.v+5,until:r.t+13+random(control)*6}
 }
 const u=control.unit,p=r.players[u.target]
 function end(message){
  control.notice={target:u.target,until:r.t+2,message}
  control.unit=null
  control.next=r.t+12+random(control)*14
 }
 if(!p||p.time||p.left||p.crash)return end('')
 const gap=p.s-u.s
 if(gap>65||r.t>u.until)return end('Du kom undan!')
 const bend=Math.abs(road.samples[((Math.floor(u.s+6)%road.len)+road.len)%road.len].turn)
 const goal=Math.min(45,Math.sqrt(31/(bend+.002)),p.v+Math.max(1.6,gap*.38))
 u.v+=Math.max(-25*dt,Math.min(12*dt,goal-u.v))
 u.s+=u.v*dt
 const targetX=Math.max(-4,Math.min(4,p.x))
 u.x+=Math.max(-6*dt,Math.min(6*dt,(targetX-u.x)*dt*2.7))
 if(Math.abs(p.s-u.s)<3.7&&Math.abs(p.x-u.x)<2.1){
  p.v*=.3;p.boost=p.charge=0;p.hit=.32
  p.stunned=.7
  return end('Stoppad av polisen')
 }
 if(u.s>p.s+4.5)end('Du kom undan!')
}
