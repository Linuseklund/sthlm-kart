import {test} from 'node:test'
import assert from 'node:assert/strict'
import {api} from './src/api.js'
import {advance,driver,roads,ranking,laps} from './src/physics.js'
import {database} from './local-db.js'
function server(){
 const db=database()
 return async(kind,options={})=>{
 const res=await api(new Request('https://localhost/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,...options})}),db)
 return res.json()
 }
}
test('All four tracks support three complete laps with computer drivers',()=>{
 for(let track=0;track<roads.length;track++){
 const r={t:-3,track,players:[0,1,2,3].map(i=>driver('bot',i,i,true))}
 advance(r,140)
 for(const p of r.players){assert.ok(p.time>50&&p.time<140);assert.equal(p.s,laps*roads[track].len)}
 }
})
test('Steer, drift, release for boost, brake, hit barrier',()=>{
 const p=driver('Ada',0,0),r={track:0,t:0,players:[p]}
 p.input=1;advance(r,1.3);assert.ok(p.v>12)
 p.input=25;advance(r,1.96);assert.ok(p.charge>.54)
 p.input=1;advance(r,2);assert.ok(p.boost)
 p.input=2;advance(r,3.2);assert.equal(p.v,0)
 p.input=9;advance(r,5.3);assert.ok(p.x<=6.35&&p.hit>0)
})
test('Contact pushes opponents apart, finish time decides winner',()=>{
 const a=driver('A',1,0),b=driver('B',2,1)
 a.x=-.5;b.x=.5;a.dx=9
 const r={track:0,t:0,players:[a,b]}
 advance(r,.02);assert.ok(b.dx>0&&b.hit&&a.x<-.5)
 a.s=b.s=roads[0].len*laps-.1;a.v=12;b.v=27
 advance(r,.1);assert.equal(ranking(r.players)[0],b)
})
test('Four concurrent clients, authorization, countdown, full race and rematch',async(t)=>{
 t.mock.method(Date,'now',()=>now)
 let now=1000000
 const call=server(),host=await call('create',{name:'Host',look:0,track:0}),code=host.code
 assert.match(code,/^[A-Z2-9]{5}$/)
 const others=await Promise.all([1,2,3].map(look=>call('join',{code,name:'P'+look,look})))
 const users=[host,...others].map(r=>({code,key:r.key,round:1,input:1}))
 assert.ok((await call('join',{code,name:'Extra',look:2})).error)
 assert.ok((await call('start',users[1])).error)
 assert.ok((await call('sync',{code,key:'x'})).error)
 const start=await call('start',users[0])
 assert.equal(start.t,-4);assert.equal(start.players.length,4)
 assert.ok(!JSON.stringify(start).includes(host.key))
 now+=3000
 assert.equal((await call('sync',users[0])).players[0].s,-3)
 let states
 for(let i=0;i<1300;i++){
 now+=100
 states=await Promise.all(users.map(u=>call('sync',u)))
 for(const s of states)assert.ok(!s.error)
 if(states.every(s=>s.stage==='done'))break
 }
 for(const s of states){
 assert.equal(s.stage,'done');assert.ok(s.players.every(p=>p.time>0))
 assert.deepEqual(s.players.map(p=>p.time),states[0].players.map(p=>p.time))
 }
 const next=await call('again',{...users[0],track:2})
 assert.equal(next.stage,'lobby');assert.equal(next.track,2)
 await call('leave',users[0])
 const remaining=await call('sync',users[1]);assert.equal(remaining.players.length,3);assert.equal(remaining.host,0)
})
