import {advance,clamp,tick,deadline} from './physics.js'
import {inputMask} from './session.js'

// Peers that predict each other's inputs must agree on the handling model.
export const raceProtocol=3

// All participants use the same fixed-step clock. The server commits a
// little behind it, so taps arriving over mobile data keep their original
// place in a curve. The local view runs at the current tick, never behind.
// One request at a time: an input can wait a full round trip for a
// response plus the next uplink (1.35 s on a 900 ms connection).
export const inputGrace=1.5
export const frameAt=seconds=>Math.max(0,Math.floor(seconds/tick+1e-6))
export function appendInput(p,frame,value){
 const list=p.queued??=[]
 const last=list.at(-1)
 if((last?.[1]??p.input)===value)return
 // Preserve at least one tick for a quick tap between two rendered frames.
 const at=(frame+1)*tick-tick*.001
 if(last&&last[0]>=at-1e-8&&(last[1]&15)===(value&15)){last[1]=value;return}
 const t=Math.max(at,last?last[0]+tick:0)
 list.push([t,value])
}
export function event(q,now){
 const input=Number.isInteger(q.input)?q.input&inputMask:0
 const changes=Array.isArray(q.changes)&&q.changes.length<=24&&q.changes.every(
  pair=>Array.isArray(pair)&&(pair.length===2||pair.length===3)&&pair.every(Number.isSafeInteger)
 )?q.changes.map(([at,v,seq])=>[at,v&inputMask,seq]):[]
 if(changes.at(-1)?.[1]!==input)changes.push([Number.isSafeInteger(q.frame)?q.frame:0,input])
 return [q.me,now,changes,Number.isSafeInteger(q.session)?q.session:null]
}
export function commit(r,now){
 const elapsed=(now-r.start)/1000
 for(const [i,received,changes,session] of r.events){
  const p=r.players[i]
  if(!p||p.left)continue
  if(p.time){p.last=Math.max(received,p.last);continue}
  if(received-p.last>=30000)continue
  if(received-p.last>2000)appendInput(p,frameAt((p.last+2000-r.start)/1000),0)
  p.last=Math.max(received,p.last)
  const high=frameAt((received-r.start)/1000+.1)
  const low=Math.max(frameAt(r.t),high-Math.round((inputGrace+.1)/tick))
  if(session!==p.session){p.session=session;p.serial=0}
  for(const [at,value,seq] of changes){
   if(session!=null&&seq!=null){
    if(seq<=p.serial)continue
    p.serial=seq
   }
   const f=clamp(at,low,Math.max(low,high))
   if(f<(p.lastFrame??-1))continue
   p.lastFrame=f
   if((p.queued?.length||0)>=96)break
   appendInput(p,f,value)
  }
 }
 r.events=[]
 for(const p of r.players){
  if(now-p.last>2000+inputGrace*1000)appendInput(p,frameAt((p.last+2000-r.start)/1000),0)
  if(!p.time&&now-p.last>=30000)p.left=true
 }
 const until=elapsed-inputGrace
 advance(r,Math.min(until,Math.max(0,r.t)+4))
 if(until-r.t>4)r.t=Math.min(until,deadline(r))
 if(r.players.every(p=>p.left||p.time)||until>=deadline(r))r.stage='done'
 if(!r.players[r.host]||r.players[r.host].left||now-r.players[r.host].last>20000){
  r.host=r.players.findIndex(a=>!a.left&&now-a.last<20000)
 }
}

// Replaying from an authoritative snapshot preserves inputs made while
// the request was in flight. Never feed an interpolated pose into physics.
export function predict(snapshot,pending,target){
 const race=structuredClone(snapshot)
 for(const [at,value] of pending)appendInput(race.players[race.me],at,value)
 advance(race,Math.min(target,race.t+5))
 return race
}
