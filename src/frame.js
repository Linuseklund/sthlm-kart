import {step,tick,deadline} from './physics.js'

// Physics stays at 60 Hz. Sample the fractional part of a display frame
// against the next tick without delaying local input or consuming the queue.
// Only continuous pose fields are blended. Events still belong to the race.
const fields=['s','x','steer','heading','slide','v','dx']
export function sampleFrame(race,time,out){
 const f=(time-race.t)/tick
 if(race.t<0||f<=1e-6||f>=1||race.t+tick>deadline(race)+1e-8)return race
 const next=out.players,patrol=race.patrol
 out.t=race.t
 out.track=race.track
 out.patrol=patrol&&{...patrol,unit:patrol.unit&&{...patrol.unit}}
 for(let i=0;i<race.players.length;i++){
  const p=race.players[i]
  Object.assign(next[i],p)
  next[i].queued=p.queued?.length?p.queued.slice():undefined
 }
 step(out,tick)
 for(let i=0;i<next.length;i++){
  const p=race.players[i],q=next[i]
  for(const field of fields)q[field]=p[field]+f*(q[field]-p[field])
 }
 if(patrol?.unit&&out.patrol.unit){
  for(const key of ['s','x'])out.patrol.unit[key]=patrol.unit[key]+f*(out.patrol.unit[key]-patrol.unit[key])
 }else if(patrol)out.patrol.unit=patrol.unit
 return out
}

// Smooth small clock corrections from room sync. Catch up immediately on
// join, after a long pause or once the server starts responding again.
export function raceTime(previous,target,ceiling,dt){
 const expected=previous+dt
 const error=target-expected
 const adjusted=previous<0||Math.abs(error)>.08?target:
  expected+Math.max(-dt*.04,Math.min(dt*.04,error))
 return Math.max(previous,Math.min(adjusted,ceiling))
}
