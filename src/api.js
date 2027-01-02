import {event,commit,raceProtocol} from './realtime.js'
import {inputMask} from './session.js'
import {dispatch} from './pursuit.js'
import {driver,roads,advance,deadline,clamp,tick} from './physics.js'
const validName = s=>typeof s==='string'&&s.trim().length>0&&s.length<=14&&!/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(s)
const validCode=s=>typeof s==='string'&&/^[A-HJ-NP-Z2-9]{5}$/.test(s)
// Short taps that begin and end between two requests still reach the simulation.
// Commands only affect future ticks and can never rewind another player's car.
function controls(r,p,q){
 const changes=q.changes
 const current=Number.isInteger(q.input)?q.input&inputMask:0
 if(r.t<0||!Array.isArray(changes)||changes.length<2||changes.length>8||
    changes.some(a=>!Array.isArray(a)||a.length!==2||!a.every(Number.isInteger))||
    (changes.at(-1)[1]&inputMask)!==current){
  if(current!==(p.queued?.at(-1)?.[1]??p.input)){p.input=current;p.queued=[]}
  return
 }
 p.input=changes[0][1]&inputMask
 p.queued=[]
 let prev=0
 for(const [ms,bit] of changes.slice(1)){
  prev=clamp(ms/1000,prev+tick,.25)
  p.queued.push([r.t+prev,bit&inputMask])
 }
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
const fail=(msg,status=400)=>json({error:msg},status)
const expiry=3600000
function add(r,q,now){
 r.players.push({...driver(q.name.trim(),q.look,r.players.length),token:crypto.randomUUID(),last:now,protocol:q.protocol===raceProtocol?raceProtocol:1})
}
function view(r,i,now,login=false){
 return json({...r,events:undefined,now,me:i,key:login?r.players[i].token:undefined,players:r.players.map(({token,last,serial,session,lastFrame,...p})=>p)})
}
// Append one player's commands and get the shared snapshot in one atomic
// statement. Other phones can append without losing a steering change.
// Only an occasional checkpoint needs a conditional full-state write.
async function drive(db,q){
 const me=q.me
 if(!Number.isInteger(me)||me<0||me>3||typeof q.key!=='string'||!Number.isInteger(q.round))return
 const received=Date.now()
 const row=await db.prepare(`UPDATE rooms
  SET state=json_insert(state,'$.events[#]',json(?)),rev=rev+1,stamp=max(stamp,?)
  WHERE code=? AND stamp>? AND json_extract(state,'$.live')=1 AND json_extract(state,'$.stage')='race'
   AND json_extract(state,'$.round')=? AND json_extract(state,?)=?
   AND json_array_length(state,'$.events')<40
  RETURNING state,rev`).bind(JSON.stringify(event(q,received)),received,q.code,received-expiry,q.round,'$.players['+me+'].token',q.key).first()
 if(!row)return
 const now=Date.now(),r=JSON.parse(row.state),count=r.events.length,prev=r.t
 commit(r,now)
 if(r.stage==='done'||r.t-prev>=.55||count>=18){
  const wrote=await db.prepare('UPDATE rooms SET state=?,rev=rev+1 WHERE code=? AND rev=?').bind(JSON.stringify(r),r.code,row.rev).run()
  if(!wrote.meta.changes&&r.stage==='done')return
 }
 if(r.players[me].left)return fail('Du är inte kvar i rummet.',403)
 return view(r,me,now)
}
export async function api(req,db){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return fail('Ogiltigt anrop.')
 if(!req.body||Number(req.headers.get('content-length'))>800)return fail('För långt anrop.')
 const reader=req.body.getReader(),decoder=new TextDecoder()
 let body='',size=0
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.length
  if(size>800){await reader.cancel();return fail('För långt anrop.')}
  body+=decoder.decode(value,{stream:true})
 }
 body+=decoder.decode()
 let q
 try{q=JSON.parse(body)}catch{return fail('Ogiltig data.')}
 const kind=q?.kind
 if(!['create','join','sync','start','leave','again'].includes(kind))return fail('Okänd åtgärd.')
 const login=kind==='create'||kind==='join'
 if(login&&(!validName(q.name)||![0,1,2,3].includes(q.look)))return fail('Välj namn och dräkt.')
 if(kind==='create'){
  if(!Number.isInteger(q.track)||!roads[q.track])return fail('Välj bana.')
  const now=Date.now()
  await db.prepare('DELETE FROM rooms WHERE stamp < ?').bind(now-expiry).run()
  for(let j=0;j<5;j++){
   const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')
   const r={code,track:q.track,stage:'lobby',players:[],t:0,host:0,round:0}
   add(r,q,now)
   const ins=await db.prepare('INSERT OR IGNORE INTO rooms VALUES(?,0,?,?)').bind(code,now,JSON.stringify(r)).run()
   if(ins.meta.changes)return view(r,0,now,true)
  }
  return fail('Försök skapa rummet igen.',503)
 }
 if(!validCode(q.code))return fail('Rumskoden ska ha fem tecken.')
 if(kind==='sync'&&q.protocol===raceProtocol&&q.live===true){
  const response=await drive(db,q)
  if(response)return response
 }
 for(let attempt=0;attempt<7;attempt++){
  const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(q.code).first()
  const now=Date.now()
  if(!row||row.stamp<now-expiry)return fail('Rummet finns inte längre.',404)
  const r=JSON.parse(row.state),ps=r.players
  const prevHost=ps[r.host]?.token
  if(r.stage==='lobby'){
   r.players=ps.filter(p=>now-p.last<30000)
   r.players.forEach((p,i)=>p.i=i)
   r.host=Math.max(0,r.players.findIndex(p=>p.token===prevHost))
   if(!r.players.length)return fail('Rummet har stängts.',404)
  }
  if(login){
   if(r.stage!=='lobby')return fail('Loppet har redan startat.')
   if(r.players.length>=4)return fail('Rummet är fullt.')
   add(r,q,now)
  }
  const i=login?r.players.length-1:r.players.findIndex(p=>p.token===q.key)
  if(i<0||r.players[i].left)return fail('Du är inte kvar i rummet.',403)
  const p=r.players[i]
  if(r.stage==='lobby'&&kind==='sync')p.protocol=q.protocol===raceProtocol?raceProtocol:1
  if(r.stage==='race'&&r.live){
   if(q.round===r.round&&kind==='sync')r.events.push(event({...q,me:i},now))
   commit(r,now)
   if(p.left)return fail('Anslutningen var borta i över 30 sekunder.',403)
  }else if(r.stage==='race'){
   const t=(now-r.start)/1000
   for(const a of ps){
    if(now-a.last>2000){a.input=0;a.queued=[]}
    if(!a.time&&now-a.last>=30000)a.left=true
   }
   if(p.left)return fail('Anslutningen var borta i över 30 sekunder.',403)
   // Skip countdown time without using up the simulation catch-up budget.
   advance(r,Math.min(t,Math.max(0,r.t)+2))
   if(t-r.t>2)r.t=Math.min(t,deadline(r))
   if(ps.every(a=>a.left||a.time)||t>=deadline(r))r.stage='done'
   if(r.stage==='race'&&q.round===r.round&&!p.time&&kind==='sync')controls(r,p,q)
  }
  p.last=now
  if(kind==='leave'){
   p.left=true
   if(r.stage==='lobby'){
    r.players.splice(i,1)
    r.players.forEach((a,j)=>a.i=j)
    r.host=Math.max(0,r.players.findIndex(a=>a.token===prevHost))
   }else if(i===r.host)r.host=r.players.findIndex(a=>!a.left)
  }
  if(r.stage==='race'&&r.players.every(a=>a.left||a.time))r.stage='done'
  if(!r.players[r.host]||now-r.players[r.host].last>20000)r.host=r.players.findIndex(a=>!a.left&&now-a.last<20000)
  if(kind==='again'||kind==='start'){
   if(q.round!==undefined&&q.round!==r.round)return fail('Rummet har uppdaterats. Försök igen.')
   if(i!==r.host)return fail('Bara värden kan starta.')
   if(kind==='again'&&r.stage!=='done')return fail('Loppet pågår.')
   if(kind==='start'&&r.stage!=='lobby')return fail('Loppet har redan startat.')
   if(kind==='start'&&r.players.length<2)return fail('Vänta på en medspelare.')
   if(kind==='again'){
    if(!Number.isInteger(q.track)||!roads[q.track])return fail('Välj bana.')
    r.track=q.track
   }
   const players=r.players.filter(a=>!a.left&&now-a.last<30000).map((a,j)=>({...driver(a.name,a.look,j),last:a.last,token:a.token,protocol:a.protocol}))
   const me=players.findIndex(a=>a.token===p.token)
   Object.assign(r,{live:kind==='start'&&players.every(p=>p.protocol===raceProtocol),events:[],patrol:dispatch(crypto.getRandomValues(new Uint32Array(1))[0]),stage:kind==='again'?'lobby':'race',players,host:me,t:-4,start:now+4000,round:r.round+1})
  }
  // Spectators and lobby members only need an occasional heartbeat.
  if(kind==='sync'&&r.stage!=='race'&&now-row.stamp<5000){
   const before=JSON.parse(row.state)
   if(before.stage===r.stage&&before.host===r.host&&before.players.length===r.players.length&&before.players[i].protocol===p.protocol&&now-before.players[i].last<4500)return view(r,i,now)
  }
  const result=await db.prepare('UPDATE rooms SET state=?,stamp=?,rev=rev+1 WHERE code=? AND rev=?').bind(JSON.stringify(r),now,q.code,row.rev).run()
  if(result.meta.changes)return kind==='leave'?json({ok:true}):view(r,r.players.findIndex(a=>a.token===p.token),now,login)
 }
 return fail('Försöker igen …',503)
}

// Let the production game send frequent input updates directly to the shared
// race server. No cookies or account credentials are needed to play.
export async function serveGame(req,db){
 const origin=req.headers.get('origin')
 if(origin!=='https://sthlm-kart.vercel.app')return api(req,db)
 const res=req.method==='OPTIONS'?new Response(null,{status:204}):await api(req,db)
 res.headers.set('Access-Control-Allow-Origin',origin)
 res.headers.set('Access-Control-Allow-Methods','POST, OPTIONS')
 res.headers.set('Access-Control-Allow-Headers','Content-Type')
 res.headers.set('Access-Control-Max-Age','86400')
 res.headers.set('Vary','Origin')
 return res
}
