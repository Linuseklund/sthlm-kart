import {driver,roads,advance} from './physics.js'
const validName = s=>typeof s==='string'&&s.trim().length>0&&s.length<=14
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
const fail=(msg,status=400)=>json({error:msg},status)
const expiry=3600000
function add(r,q,now){
 r.players.push({...driver(q.name.trim(),q.look,r.players.length),token:crypto.randomUUID(),last:now})
}
function view(r,i,now,login=false){
 return json({...r,now,me:i,key:login?r.players[i].token:undefined,players:r.players.map(({token,last,...p})=>p)})
}
export async function api(req,db){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return fail('Ogiltigt anrop.')
 const body=await req.text()
 if(body.length>800)return fail('För långt anrop.')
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
 if(!/^[A-Z2-9]{5}$/.test(q.code))return fail('Rumskoden ska ha fem tecken.')
 for(let attempt=0;attempt<7;attempt++){
  const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(q.code).first()
  const now=Date.now()
  if(!row||row.stamp<now-expiry)return fail('Rummet finns inte längre.',404)
  const r=JSON.parse(row.state),ps=r.players
  if(r.stage==='lobby'){
   const host=ps[r.host]?.token
   r.players=ps.filter(p=>now-p.last<30000)
   r.players.forEach((p,i)=>p.i=i)
   r.host=Math.max(0,r.players.findIndex(p=>p.token===host))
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
  if(r.stage==='race'){
   const t=(now-r.start)/1000
   for(const a of ps)if(now-a.last>2000)a.input=0
   advance(r,Math.min(t,r.t+2))
   if(t-r.t>2)r.t=t
   const first=Math.min(...ps.filter(a=>a.time).map(a=>a.time))
   if(ps.every(a=>a.left||a.time)||t>first+45||t>360)r.stage='done'
   if(r.stage==='race'&&q.round===r.round)p.input=(q.input|0)&31
  }
  p.last=now
  if(kind==='leave'){
   p.left=true
   if(r.stage==='lobby'){
    r.players.splice(i,1)
    r.players.forEach((a,j)=>a.i=j)
    r.host=0
   }else if(i===r.host)r.host=r.players.findIndex(a=>!a.left)
  }
  if(!r.players[r.host]||now-r.players[r.host].last>20000)r.host=r.players.findIndex(a=>!a.left&&now-a.last<20000)
  if(kind==='again'||kind==='start'){
   if(i!==r.host)return fail('Bara värden kan starta.')
   if(kind==='again'&&r.stage!=='done')return fail('Loppet pågår.')
   if(kind==='start'&&r.stage!=='lobby')return fail('Loppet har redan startat.')
   if(kind==='start'&&r.players.length<2)return fail('Vänta på en medspelare.')
   if(kind==='again'&&Number.isInteger(q.track)&&roads[q.track])r.track=q.track
   const players=r.players.filter(a=>!a.left&&now-a.last<30000).map((a,j)=>({...driver(a.name,a.look,j),last:a.last,token:a.token}))
   const me=players.findIndex(a=>a.token===p.token)
   Object.assign(r,{stage:kind==='again'?'lobby':'race',players,host:me,t:-4,start:now+4000,round:r.round+1})
  }
  const result=await db.prepare('UPDATE rooms SET state=?,stamp=?,rev=rev+1 WHERE code=? AND rev=?').bind(JSON.stringify(r),now,q.code,row.rev).run()
  if(result.meta.changes)return kind==='leave'?json({ok:true}):view(r,r.players.findIndex(a=>a.token===p.token),now,login)
 }
 return fail('Försöker igen …',503)
}
