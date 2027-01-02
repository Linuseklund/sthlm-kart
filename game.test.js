import {test} from 'node:test'
import assert from 'node:assert/strict'
import {api} from './src/api.js'
import {advance,driver,roads,ranking,approaching} from './src/physics.js'
import {dispatch,pursue} from './src/pursuit.js'
import {openingPlaces,showOpening} from './src/places.js'
import {streetAt} from './src/streets.js'
import {kerbTrees} from './src/furniture.js'
import {Group} from 'three'
import {wheels} from './src/wheels.js'
import {resolution} from './src/resolution.js'
import {cityData,points} from './src/cartography.js'
import {Scene,Vector3} from 'three'
import {daylight} from './src/light.js'
import {courseMap,mapView,markerPositions} from './src/map.js'
import {database} from './local-db.js'
function server(){
 const db=database()
 return async(kind,options={})=>{
 const res=await api(new Request('https://localhost/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,...options})}),db)
 return res.json()
 }
}
test('All tracks support a full race with computer drivers',()=>{
 for(let track=0;track<roads.length;track++){
 const r={t:-3,track,players:[0,1,2,3].map(i=>driver('bot',i,i,true))}
 advance(r,deadline(r))
 for(const p of r.players){assert.ok(p.time>50&&p.time<=deadline(r));assert.equal(p.s,roads[track].laps*roads[track].len)}
 }
})
test('Only gas launches a kart. Steering, braking and recovery cannot accelerate it',()=>{
 for(const track of roads.keys()){
  const p=driver('Ada',0,0),r={track,t:0,players:[p]},start=p.s
  for(const input of [0,4,8,2,16,24]){
   p.input=input;advance(r,r.t+1)
   assert.equal(p.s,start);assert.equal(p.v,0);assert.equal(p.x,-2)
   assert.ok(!p.drift&&!p.boost)
  }
  p.crash=.2;p.input=0;advance(r,r.t+1)
  assert.equal(p.s,start);assert.equal(p.v,0)
  p.input=1;advance(r,r.t+.7);assert.ok(p.v>2.5&&p.v<3.6)
  p.input=2;advance(r,r.t+.7);assert.equal(p.v,0)
 }
})
test('Steer under power for automatic drift, straighten for boost, lift to coast',()=>{
 const p=driver('Ada',0,0),r={track:0,t:0,players:[p]}
 Object.assign(p,{s:196,x:-3,v:28,input:9})
 advance(r,.08);assert.equal(p.drift,false)
 advance(r,.74);assert.ok(p.drift&&p.charge>.54)
 const cancelled=structuredClone(r)
 cancelled.players[0].input=8
 advance(cancelled,.8)
 assert.ok(!cancelled.players[0].drift&&!cancelled.players[0].boost)
 p.input=1;advance(r,.8);assert.ok(p.boost)
 const v=p.v
 p.input=0;advance(r,.9);assert.ok(!p.boost&&p.v<v)
 p.input=2;advance(r,2);assert.equal(p.v,0)
})
test('Steer across a curb, hit a post and resume on gas',()=>{
 const p=driver('Ada',0,0),r={track:0,t:0,players:[p]}
 Object.assign(p,{s:-6,x:roads[0].street[0].width-.75,input:9})
 let furthest=0
 while(r.t<2.6&&!p.crash){
  advance(r,r.t+tick)
  furthest=Math.max(furthest,p.x)
 }
 assert.ok(furthest>roads[0].street[0].width&&p.hit>0)
 assert.equal(p.damage,'post')
 assert.ok(p.v>0&&p.dx<0)
 const contact=p.x
 advance(r,r.t+.1)
 assert.ok(p.x<contact-1&&p.crash>0)
 advance(r,r.t+.4);assert.ok(!p.crash&&p.v>0)
})
test('Contact pushes opponents apart, finish time decides winner',()=>{
 const a=driver('A',1,0),b=driver('B',2,1)
 a.x=-.5;b.x=.5;a.dx=9
 const r={track:0,t:0,players:[a,b]}
 advance(r,.02);assert.ok(b.dx>0&&b.hit&&a.x<-.5)
 a.s=b.s=roads[0].len*roads[0].laps-.1;a.v=12;b.v=27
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
 assert.ok((await call('start',{...users[1],round:0})).error)
 assert.ok((await call('sync',{code,key:'x'})).error)
 const start=await call('start',{...users[0],round:0})
 assert.equal(start.t,-4);assert.equal(start.players.length,4)
 assert.ok(!JSON.stringify(start).includes(host.key))
 now+=3000
 assert.equal((await call('sync',users[0])).players[0].s,-3)
 let states,sawPolice=false
 for(let i=0;i<2500;i++){
 now+=100
 states=await Promise.all(users.map(u=>call('sync',u)))
 for(const s of states)assert.ok(!s.error)
 if(states[0].patrol.unit){
  sawPolice=true
  for(const s of states)assert.deepEqual(s.patrol,states[0].patrol)
 }
 if(states.every(s=>s.stage==='done'))break
 }
 assert.ok(sawPolice)
 for(const s of states){
 assert.equal(s.stage,'done');assert.ok(s.players.every(p=>p.time>0))
 assert.deepEqual(s.players.map(p=>p.time),states[0].players.map(p=>p.time))
 }
 const next=await call('again',{...users[0],track:2})
 assert.equal(next.stage,'lobby');assert.equal(next.track,2)
 await call('leave',users[0])
 const remaining=await call('sync',users[1]);assert.equal(remaining.players.length,3);assert.equal(remaining.host,0)
})
import {tick,deadline} from './src/physics.js'
import {route,inputs,stickInput,steering} from './src/session.js'
import {district,districts} from './src/stockholm.js'
test('A shunt over the line cannot backdate the result',()=>{
 const line=roads[0].laps*roads[0].len
 const front=driver('Ada',0,0),rear=driver('Svea',1,1)
 front.s=line-.1;rear.s=line-1.7;front.x=rear.x=0
 const r={t:60,track:0,players:[front,rear]}
 advance(r,60+2*tick)
 assert.equal(front.s,line)
 assert.equal(front.time,60+tick)
 assert.equal(rear.time,0)
})
test('Finishing time does not vary with display or sync interval',()=>{
 function run(hz){
  const p=driver('Ada',0,0),r={track:0,t:-3,players:[p]}
  p.input=1
  for(let n=1;n<150*hz&&!p.time;n++)advance(r,n/hz-3)
  assert.ok(p.time>0)
  return p.time
 }
 const baseline=run(60)
 for(const hz of [6,25,90,120,144])assert.equal(run(hz),baseline)
})
test('Solo grid of one human and three rivals reaches the finish on every track',()=>{
 assert.equal(roads.length,6)
 const seen=new Set()
 for(const [track,road] of roads.entries()){
  const players=[0,1,2,3].map(i=>driver('Spelare '+i,i,i,i>0))
  players.forEach(p=>p.s=p.i<2?-7:-3)
  const human=players[0],r={track,t:-3.5,players}
  assert.equal(players.filter(p=>p.bot).length,3)
  for(const [s,n] of districts[track]){
   assert.ok(s<road.len)
   assert.equal(district(track,s),n);seen.add(n)
  }
  human.input=1
  advance(r,deadline(r))
  assert.ok(human.time>0&&human.time<=deadline(r),road.name)
  assert.notEqual(ranking(players)[0],human,road.name+' should reward taking corners')
  assert.ok(players.every(p=>p.time>0),road.name)
 }
 for(const s of ['Stureplan','Odenplan','Humlegården','Medborgarplatsen','Slussen','Centralbron','Västerbron'])assert.ok(seen.has(s))
})
test('An idle results poll leaves the new track selected and a missed lobby rebuilds the scene',()=>{
 const done={stage:'done',round:1,me:0,host:0,players:[{},{}]}
 assert.equal(route('tracks',done,done,null),'choose')
 const race={...done,round:3,stage:'race'}
 assert.equal(route('results',done,race,done),'restart')
 assert.equal(route('race',race,race,race),'update')
 assert.equal(route('race',race,{...race,players:[{}, {}, {}]},race),'restart')
 assert.equal(route('race',race,{...race,stage:'lobby'},race),'lobby')
})
test('Two thumbs, slide between buttons, preserve edges while a sync is in flight',()=>{
 const c=inputs()
 c.set(12,1);c.set(19,4)
 const sent=c.packet()
 c.set(12,2);c.set(19,8)
 assert.equal(c.read(),10)
 c.ack(sent.serial)
 assert.deepEqual(c.packet().changes.map(a=>a[1]),[6,10])
 c.set(12,0);assert.equal(c.read(),8)
 c.release();assert.equal(c.read(),0)
})
test('Short taps, reloading with a key, idle disconnection, host handover and old round isolation',async t=>{
 let now=100000
 t.mock.method(Date,'now',()=>now)
 const call=server(),a=await call('create',{name:'Ada',track:5,look:1})
 const code=a.code
 const b=await call('join',{name:'Bo',look:2,code})
 const c=await call('join',{name:'Cecilia',look:3,code})
 const active={code,key:b.key,round:1,input:1}
 await call('start',{code,key:a.key,round:0})
 for(let i=0;i<6;i++){now+=1000;await call('sync',active)}
 const before=await call('sync',{...active,changes:[[0,9],[135,1]]})
 now+=100
 const after=await call('sync',active)
 assert.ok(after.players[1].x>before.players[1].x)
 assert.equal(after.players[1].input,9)
 now+=100
 const reloaded=await call('sync',{code,key:b.key})
 assert.equal(reloaded.me,1)
 assert.equal(reloaded.players[1].input,1)
 assert.equal(reloaded.key,undefined)
 assert.equal(reloaded.players[2].token,undefined)
 assert.equal((await call('sync',{...active,round:0,input:2})).players[1].input,1)
 for(let i=0;i<25;i++){now+=1000;await call('sync',active)}
 const alive=await call('sync',active)
 assert.equal(alive.host,1)
 assert.equal(alive.players[0].left,true)
 assert.equal(alive.players[2].left,true)
 assert.equal(ranking(alive.players)[0].i,1)
 assert.ok((await call('sync',{code,key:c.key})).error)
})
test('Invalid room codes, oversized requests and unknown tracks are rejected',async()=>{
 const call=server()
 for(const code of [[],['ABCDE'],12345,'ABC','AAAAO',null])assert.ok((await call('join',{name:'A',look:1,code})).error)
 assert.ok((await call('create',{name:'N',track:6,look:1})).error)
 assert.ok((await call('create',{name:'N',look:2,track:0,tooLong:'x'.repeat(800)})).error)
})
import {serveGame} from './src/api.js'
test('Direct race sync accepts the game origin only and needs no cookies',async()=>{
 const call=(origin,method)=>serveGame(new Request('https://localhost/api',{method,headers:{origin,'Content-Type':'application/json'},body:method==='POST'?JSON.stringify({kind:'sync',code:'ABCDE'}):undefined}),database())
 const allowed='https://sthlm-kart.vercel.app'
 for(const method of ['OPTIONS','POST']){
  const r=await call(allowed,method)
  assert.equal(r.headers.get('access-control-allow-origin'),allowed)
  assert.equal(r.headers.get('access-control-allow-credentials'),null)
  assert.equal(r.status,method==='OPTIONS'?204:404)
  const other=await call('https://example.org',method)
  assert.equal(other.headers.get('access-control-allow-origin'),null)
 }
})
test('Leaving the road causes contact with scenery or a fall from the bridge',()=>{
 for(const [kind,track] of [['house',0],['tree',0],['parked',0],['water',5]]){
  const road=roads[track]
  const s=road.street.findIndex(a=>a.right.kind===kind&&a.right.x>a.width+.02)
  assert.ok(s>=0,kind)
  const p=driver('Ada',0,0),r={track,t:0,players:[p]}
  Object.assign(p,{s,x:road.street[s].right.x-.01,dx:6,v:18,input:9})
  advance(r,tick)
  assert.equal(p.damage,kind);assert.ok(p.crash>0)
  assert.equal(p.accidents,1)
  if(kind==='water')assert.ok(p.v===0&&p.rebound==null)
  else assert.ok(p.v>0&&p.v<12&&p.dx<0&&p.rebound!=null)
  p.input=1
  advance(r,1.5)
  assert.ok(p.v>0&&p.x<road.street[s].width)
 }
})
test('Lift before a sharp bend to avoid the high speed slide',()=>{
 // A fast approach into the tight turn on Strandvägen, including its exit.
 const track=3,road=roads[track],corner=2375
 const run=input=>{
  const p=driver('Ada',0,0),r={track,t:0,players:[p]}
  Object.assign(p,{s:corner-48,v:51,input,x:0})
  let slip=0
  while(!p.crash&&p.s<corner+20&&r.t<3){
   p.input=input | (p.s>corner-19 && p.s<corner+4 ? (road.samples[corner].turn>0?8:4) : 0)
   advance(r,r.t+tick)
   slip=Math.max(slip,Math.abs(p.slide))
  }
  return {slip,p}
 }
 const gas=run(1),lift=run(0)
 assert.ok(gas.slip>10&&gas.slip>lift.slip*2)
 assert.ok(gas.p.accidents===1&&lift.p.s>=corner+20)
 assert.equal(lift.p.accidents,0)
})
test('A patrol can be outrun, catch the driver, or abandon a disconnected target',()=>{
 const seed=dispatch(11)
 assert.notEqual(seed.next,dispatch(21).next)
 for(const reason of ['escape','caught','left','crash']){
  const p=driver('Ada',0,0),bot=driver('Bot',1,1,true)
  const r={patrol:structuredClone(seed),t:seed.next,players:[p,bot]}
  const update=()=>pursue(r,roads[0],tick)
  p.v=12;bot.v=44;update();assert.equal(r.patrol.unit,null)
  p.v=32;update();assert.equal(r.patrol.unit.target,0)
  const u=r.patrol.unit
  if(reason==='escape')p.s=u.s+70
  if(reason==='caught'){p.s=u.s+3;u.x=p.x}
  if(reason==='left')p.left=true
  if(reason==='crash'){p.crash=.7;u.s=p.s+5}
  update()
  assert.equal(r.patrol.unit,null)
  assert.ok(r.patrol.next>r.t)
  if(reason==='caught')assert.ok(p.v<10&&p.stunned>0)
  else assert.equal(p.v,32)
  if(reason==='crash')assert.equal(r.patrol.notice.message,'')
  if(reason==='escape')assert.equal(r.patrol.notice.message,'Du kom undan!')
 }
})

test('Each opening has a location and gives control back before the final second',()=>{
 assert.equal(openingPlaces.length,roads.length)
 assert.equal(openingPlaces[1],'Stortorget')
 assert.equal(openingPlaces[5],'Stadshuset')
 assert.ok(showOpening(-3))
 assert.equal(showOpening(-1),false)
 assert.equal(showOpening(0),false)
})
test('The race passes the actual Stockholm landmarks and uses their mapped footprints',()=>{
 const anchors=[
  [1347941203,154.5,-682.5,11,45,'Birger Jarlsgatan'],
  [406181935,34,559,3,18,'Stortorget'],
  [103570725,180,1123,43,5,'Katarinavägen'],
  [24210110,391,-346,36,23,'Sibyllegatan'],
  [35275663,-1272,-1392,71,24,'Karlbergsvägen'],
  [29368,-797,304,93,30,'Hantverkargatan']
 ]
 for(const [k,[id,x,z,range,wall,name]] of anchors.entries()){
  const road=roads[k],dist=(a,b)=>Math.hypot(a-x,b-z)
  const d=road.samples.map(p=>dist(p.x,p.z))
  const nearest=d.indexOf(Math.min(...d))
  assert.ok(d[nearest]<range,road.name)
  assert.equal(road.street[nearest].name,name)
  const building=cityData[k].buildings.find(b=>b[0]===id)
  assert.ok(points(building[2]).some(p=>dist(...p)<wall),road.name)
  assert.equal(road.data.limits.length,2*road.len)
  assert.ok(road.street.every(s=>s.width>0&&s.left.x>0&&s.right.x>0))
 }
})
test('The column of Svampen and the tram block the kart at their mapped offsets',()=>{
 for(const [k,s,x,kind] of [[0,173,10.42,'post'],[3,580,12,'tram']]){
  const street=streetAt(roads[k],s)
  assert.equal(street.right.kind,kind)
  assert.ok(street.right.x<x-2&&street.right.x>=street.width)
 }
})
test('Every lane, bridge and sidewalk stays within the sun shadow map',()=>{
 for(const [k,road] of roads.entries()){
  const {sun,direction,focus}=daylight(new Scene(),road,k)
  assert.ok(Math.abs(Math.asin(direction.y)*180/Math.PI-7)<1e-8)
  const p=new Vector3()
  for(const a of road.samples)for(const edge of [-18,18]){
   focus(p.set(a.x,a.y,a.z))
   p.set(a.x+edge*Math.cos(a.h),a.y,a.z+edge*Math.sin(a.h)).applyMatrix4(sun.shadow.matrix)
   assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1&&p.z>0&&p.z<1,road.name)
  }
  sun.shadow.dispose()
 }
})
test('Start grid markers remain distinct and all map sizes follow the race geometry',()=>{
 const drivers=[0,1,2,3].map(i=>driver('Ada',i,i))
 for(const k of roads.keys()){
  const maps=['menu','detail','race'].map(mode=>courseMap(k,mode,mode==='race'?drivers:[],0))
  const line=maps[0].match(/polygon points="([^"]+)"/)[1]
  assert.ok(maps.every(m=>m.includes(line)&&!m.includes('NaN')))
  assert.match(maps[2],/id="bearing"/)
  const dots=markerPositions(k,drivers),{scale}=mapView(k)
  for(const a of dots)for(const b of dots)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)*scale>20)
 }
 assert.match(courseMap(5,'detail'),/Riddarfjärden/)
})
test('A group of four stays inside the minimap along the full circuit',()=>{
 for(const [k,road] of roads.entries()){
  const {scale,dx,dy}=mapView(k)
  const drivers=[0,1,2,3].map(i=>driver('Ada',i,i))
  for(let s=0;s<road.len;s+=7){
   const dots=markerPositions(k,drivers.map(p=>({...p,s:s+p.s})))
   for(const p of dots){
    assert.ok(Math.abs(p.x*scale+dx-180)<=162,road.name)
    assert.ok(Math.abs(p.z*scale+dy-180)<=162,road.name)
   }
  }
 }
})
test('Mapped centreline stays within 1.5 m of source ways and the atlas uses original points',()=>{
 for(const [k,road] of roads.entries()){
  const source=road.data.source,raw=points(source)
  assert.deepEqual(raw[0],raw.at(-1))
  assert.ok(courseMap(k,'detail').includes('points="'+source.map(c=>c/5).join(' ')+'"'))
  const segments=raw.slice(1).map(([x,z],i)=>{
   const [u,v]=raw[i],dx=x-u,dz=z-v
   return {u,v,dx,dz,span:dx*dx+dz*dz}
  })
  let close=0
  for(const {x,z} of road.samples){
   let best=Infinity
   for(const {u,v,dx,dz,span} of segments){
    const t=span?Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/span)):0
    best=Math.min(best,(x-u-t*dx)**2+(z-v-t*dz)**2)
   }
   assert.ok(best<1.5**2,road.name)
   if(best<=1)close++
  }
  assert.ok(close/road.len>.98,road.name)
 }
})
test('Analog steering is progressive, returns to centre and preserves the throttle',()=>{
 const c=inputs()
 assert.equal(stickInput(.09),0)
 assert.equal(steering(5),-1)
 assert.equal(steering(9),1)
 c.set(2,1)
 for(const x of [.2,.45,.6,.7,.85,1]){
  const old=steering(c.read())
  c.set(3,stickInput(x))
  assert.ok(c.read()&1)
  assert.ok(steering(c.read())>old)
  assert.equal(steering(c.read()),-steering(stickInput(-x)))
 }
 assert.equal(steering(c.read()),1)
 assert.equal(c.packet().changes.length,2)
 const sent=c.packet()
 c.set(3,stickInput(.4));c.ack(sent.serial)
 assert.equal(c.packet().changes.length,1)
 c.set(3,0)
 assert.equal(c.read(),1)
})
test('Steering strength affects actual displacement and not only the wheel animation',()=>{
 function turn(x,hold){
  const p=Object.assign(driver('Ada',0,0),{s:10,v:20,input:stickInput(x)|1})
  const r={t:0,track:0,players:[p]}
  advance(r,hold)
  p.input=1
  advance(r,.45)
  return p.x
 }
 assert.ok(turn(.5,.4)>turn(0,.4))
 assert.ok(turn(.5,.4)<turn(1,.4))
 assert.ok(turn(1,.08)<turn(1,.4))
})
test('Brief countersteer pauses drift charge, long reversal or braking cancels boost',()=>{
 const p=Object.assign(driver('Ada',0,0),{s:180,v:23,x:-2,input:9})
 const r={t:0,track:0,players:[p]}
 advance(r,.7)
 const charge=p.charge
 assert.ok(charge>.54)
 p.input=5
 advance(r,.8)
 assert.equal(p.charge,charge)
 assert.ok(p.counter>0&&p.steer<0)
 for(const input of [5,3]){
  const cancelled=structuredClone(r),other=cancelled.players[0]
  other.input=input;advance(cancelled,.97)
  assert.ok(!other.drift&&!other.charge&&!other.boost)
 }
 p.input=1;advance(r,.88)
 assert.ok(p.boost&&!p.drift)
})
test('Room sync preserves partial steering for other drivers and handles centring',async t=>{
 let now=100000
 t.mock.method(Date,'now',()=>now)
 const call=server(),a=await call('create',{name:'Ada',track:3,look:1})
 const code=a.code,b=await call('join',{name:'Bo',look:2,code})
 await call('start',{code,key:a.key,round:0})
 now+=4000
 const input=stickInput(-.5)|1
 const q={code,key:b.key,round:1,input}
 await call('sync',{...q,changes:[[0,1],[60,input]]})
 now+=600
 const shared=await call('sync',{code,key:a.key,round:1,input:0})
 const peer=shared.players[1]
 assert.equal(peer.input,input)
 assert.ok(peer.steer<-.25&&peer.steer>-.45&&peer.v>0)
 const straight=await call('sync',{...q,input:1})
 assert.equal(straight.players[1].input,1)
})
test('A small correction after drift entry cannot keep earning boost',()=>{
 const p=Object.assign(driver('Ada',0,0),{s:180,v:23,input:9})
 const r={t:0,track:0,players:[p]}
 advance(r,.16)
 assert.ok(p.drift)
 const earned=p.charge
 p.input=stickInput(.16)|1
 advance(r,.8)
 assert.equal(p.charge,earned)
 p.input=1
 advance(r,.9)
 assert.equal(p.boost,0)
})
test('Steering changes during sync retain their own duration',t=>{
 let now=0
 t.mock.method(performance,'now',()=>now)
 const c=inputs()
 c.set(2,1);c.set(3,stickInput(.4))
 const sent=c.packet()
 now=280;c.set(3,stickInput(.8))
 now=300;c.set(3,0)
 c.ack(sent.serial)
 assert.deepEqual(c.packet().changes,[[0,stickInput(.8)|1],[20,1]])
})
test('Curve advice stays stable over consecutive metres of the approach',()=>{
 const warnings=[]
 for(let s=9;s<=16;s++){
  const b=approaching(roads[2],s,32)
  warnings.push(b.dir&&b.dist<(32*32-b.entry*b.entry)/34+16?b.dir:0)
 }
 assert.deepEqual(warnings,Array(8).fill(-1))
})
test('Broader courses fit between the original walls with clear bridge and finish edges',()=>{
 const previous=[8.75,8.05,8.28,9.44,8.88,8.82]
 for(const r of roads){
  const mean=r.street.reduce((total,a)=>total+2*a.width,0)/r.len
  assert.ok(mean>=previous[r.k]*1.25,r.name)
  for(const a of r.street){
   for(const side of ['left','right']){
    assert.ok(a.width<=a.pavement[side],r.name)
    if(a[side].kind==='house')assert.ok(a.width<a[side].x+.48)
   }
  }
  assert.equal(r.blocks.filter(b=>b.s===0&&b.type==='post').length,2)
  assert.ok(r.finishOffset>=r.street[0].width+1)
  if(r.street[0].bridge)assert.ok(r.finishOffset+.1<r.street[0].pavement.left)
 }
})
test('Trees clear the racing surface and furniture is supported by pavement',()=>{
 for(const r of roads){
  for(const [x,z] of kerbTrees(r,cityData[r.k].trees)){
   for(let i=0;i<r.len;i++){
    const p=r.samples[i],dx=x-p.x,dz=z-p.z
    assert.ok(dx*dx+dz*dz>=(r.street[i].width+1.6)**2)
   }
  }
  for(const {type,s,x,w,d} of r.blocks){
   if(type==='post'||type==='tram')continue
   for(let i=-Math.ceil(d/2);i<=Math.ceil(d/2);i++){
    const a=streetAt(r,s+i)
    assert.equal(a.junction,undefined)
    assert.ok(a.width<Math.abs(x)-w/2)
    assert.ok(a.pavement[x<0?'left':'right']>=Math.abs(x)+w/2)
   }
  }
 }
})
test('All four kart wheels roll while only the front pair steer',()=>{
 const car=new Group(),update=wheels(car)
 update(0,0,.1)
 const matrices=car.children[0].instanceMatrix.array
 const rest=matrices.slice()
 update(12,0,.1)
 const rolling=matrices.slice()
 update(0,1,.1)
 for(let i=0;i<4;i++){
  const start=16*i,end=start+16
  assert.notDeepEqual(rolling.slice(start,end),rest.slice(start,end))
  const straight=rolling.slice(start,end).every((n,j)=>n===matrices[start+j])
  assert.equal(straight,i%2===1)
 }
})
test('All circuits offer more space to overtake and the Slussen tunnel clears the bridge deck',()=>{
 const previous=[11.57,10.51,11.81,12.67,12.31,12.93]
 for(const r of roads){
  const mean=r.street.reduce((total,a)=>total+2*a.width,0)/r.len
  assert.ok(mean>previous[r.k]+1.5,r.name)
  for(const a of r.street)if(a.tunnel){
   assert.ok(!a.bridge&&a.width<=5)
   assert.ok(a.pavement.right<=5.95&&a.pavement.left<=5.95)
  }
 }
 for(const s of [380,3950]){
  const a=roads[5].street[s]
  assert.ok(a.bridge&&a.width>9&&a.right.x>a.width+1)
 }
})
test('Parked cars clear both sides of hairpins and parasol overhang is driveable',()=>{
 for(const r of roads)for(const {type,s,x,w,d} of r.blocks){
  if(type==='cafe'){
   const a=r.street[s]
   assert.ok(a[x<0?'left':'right'].x>a.width+.5)
  }
  if(type!=='parked')continue
  const p=r.samples[s],c=Math.cos(p.h),sn=Math.sin(p.h)
  for(let i=0;i<r.len;i++){
   const q=r.samples[i]
   if(Math.abs(q.y-p.y)>4)continue
   const dx=q.x-p.x,dz=q.z-p.z
   const across=Math.abs(c*dx+sn*dz-x),along=Math.abs(c*dz-sn*dx)
   if(along<=d/2)assert.ok(across>=r.street[i].width+w/2)
  }
 }
})
test('Adaptive mobile resolution falls on slow frames, recovers and limits pixel count',()=>{
 const ratio=resolution()
 let v=ratio(844,390,3,1/60)
 assert.ok(v<=1.75)
 for(let i=0;i<100;i++)v=ratio(844,390,3,1/19)
 assert.ok(v<1.6)
 for(let i=0;i<1700;i++)v=ratio(844,390,3,1/60)
 assert.equal(v,2)
 assert.equal(ratio(844,390,3,.6),2)
 assert.ok(3840*2160*ratio(3840,2160,2,.016)**2<=1620001)
})

import {predict,frameAt,appendInput,raceProtocol,inputGrace} from './src/realtime.js'
test('Four drivers keep steering through 900 ms of lag and converge on the same finish times',async t=>{
 let now=100000
 t.mock.method(Date,'now',()=>now)
 const call=server(),host=await call('create',{protocol:raceProtocol,name:'A',look:0,track:0})
 const {code}=host,others=await Promise.all([1,2,3].map(look=>call('join',{name:'P'+look,look,code,protocol:raceProtocol})))
 const users=[host,...others].map(({key},me)=>({code,key,me,session:me+1,protocol:raceProtocol,live:true,round:1,input:1}))
 const start=await call('start',{...users[0],round:0})
 assert.equal(start.live,true)
 assert.ok((await call('sync',{...users[0],key:'bad'})).error)
 const sync=(frame,changes=[])=>Promise.all(users.map(u=>call('sync',{...u,frame,changes})))
 now=start.start-500
 const snapshots=await sync(0,[[0,1,1]])
 const commands=[[16,5,2],[29,9,3],[49,1,4],[51,5,5],[51,1,6]]
 const local=snapshots.map(s=>predict(s,commands,.9))
 for(const [i,s] of local.entries()){
  const left=predict(snapshots[i],commands,.47).players[i]
  const right=predict(snapshots[i],commands,.72).players[i]
  assert.ok(left.steer<-.85&&right.steer>.8)
  assert.ok(right.x<snapshots[i].players[i].x-.01&&s.players[i].x>right.x+.02)
  assert.ok(s.players[i].v>2.8&&s.players[i].v<4)
 }
 now=start.start+1250
 const replies=await sync(75,commands)
 for(const [i,s] of replies.entries()){
  const a=local[i].players[i],b=predict(s,[],.9).players[i]
  assert.deepEqual([a.s,a.x,a.steer],[b.s,b.x,b.steer])
  assert.equal(s.players[i].session,undefined)
  assert.equal(s.events,undefined)
 }
 // Retransmission after losing the response cannot apply the tap twice.
 now+=200
 await sync(87,commands)
 now=start.start+900+inputGrace*1000
 const confirmed=await sync(frameAt((now-start.start)/1000))
 for(const [i,s] of confirmed.entries()){
  const a=local[i].players[i],b=s.players[i]
  assert.deepEqual([a.s,a.x,a.steer],[b.s,b.x,b.steer])
 }
 let states
 for(let i=0;i<500;i++){
  now+=500
  states=await sync(frameAt((now-start.start)/1000))
  if(states.every(s=>s.stage==='done'))break
 }
 for(const s of states){
  assert.ok(s.players.every(p=>p.time>0))
  assert.deepEqual(s.players.map(p=>p.time),states[0].players.map(p=>p.time))
 }
 const next=await call('again',{...users[0],track:2})
 assert.equal(next.stage,'lobby')
 assert.equal((await call('start',{...users[0],round:next.round})).live,true)
})
test('Steering between request and reply is replayed with throttle still held',()=>{
 let frame=0
 const controls=inputs(()=>frame)
 controls.set('gas',1)
 const initial=controls.packet()
 const snapshot={t:0,track:3,me:0,players:[driver('Ada',0,0)]}
 snapshot.players[0].v=18
 appendInput(snapshot.players[0],0,1)
 frame=25
 controls.set('thumb',stickInput(-.8))
 frame=38
 controls.set('thumb',0)
 controls.ack(initial.serial)
 assert.deepEqual(controls.history().map(e=>e[0]),[25,38])
 const view=predict(snapshot,controls.history(),1.1)
 assert.equal(view.players[0].input,1)
 assert.ok(view.players[0].x<snapshot.players[0].x-.4)
 assert.equal(snapshot.t,0)
})
test('Mixed versions use the compatible protocol',async()=>{
 const call=server(),{code,key}=await call('create',{protocol:raceProtocol,name:'P',look:0,track:2})
 await call('join',{code,name:'Q',look:1,protocol:raceProtocol-1})
 assert.equal((await call('start',{code,key})).live,false)
})
test('Multiplayer limits GPU load on very slow devices and can recover',()=>{
 const ratio=resolution(true)
 const initial=ratio(844,390,3,0)
 assert.ok(initial<=1.1)
 for(let i=0;i<28;i++)ratio(844,390,3,.25)
 assert.ok(ratio(844,390,3,.25)<initial)
 for(let i=0;i<1500;i++)ratio(844,390,3,.016)
 const restored=ratio(844,390,3,.016)
 assert.ok(restored>initial&&844*390*restored**2<=600001)
})
test('Analog steering under sustained lag preserves the initial throttle and direction',()=>{
 let frame=0
 const c=inputs(()=>frame),snapshot={track:0,t:0,me:0,players:[driver('Ada',0,0)]}
 const full=structuredClone(snapshot)
 c.set(1,1);appendInput(full.players[0],0,1)
 for(frame=1;frame<55;frame++){
  const value=stickInput(-1+Math.abs(frame-27)/30)
  c.set(2,value);appendInput(full.players[0],frame,1|value)
 }
 c.set(2,0);appendInput(full.players[0],frame,1)
 advance(full,1)
 const packet=c.packet()
 assert.equal(packet.changes.length,24)
 assert.deepEqual(packet.changes[0],[0,1,1])
 assert.equal(packet.changes.at(-1)[1],1)
 const predicted=predict(snapshot,packet.changes,1)
 for(const field of ['s','x'])assert.ok(Math.abs(predicted.players[0][field]-full.players[0][field])<.15)
})
import {commit,event} from './src/realtime.js'
test('Early winner stays host while polling results, idle peer disconnects',()=>{
 const players=[0,1,2].map(i=>({...driver('P',i,i),last:100000}))
 const r={host:0,track:0,t:100,start:0,stage:'race',players}
 players[0].time=99
 for(let now=101000;now<=132000;now+=1000){
  r.events=[0,1].map(me=>event({me,input:0,frame:now*.06},now))
  commit(r,now)
  assert.equal(r.host,0)
 }
 assert.equal(players[2].left,true)
 assert.equal(players[0].last,132000)
})

import {Box3,Matrix4} from 'three'
import {mountChassis} from './src/kart.js'
import {kartSize} from './src/dimensions.js'
import {pitchedRoof} from './src/roof.js'
import {windowWall} from './src/windows.js'
test('Adult kart, tyres and axles use metres and meet the road plane',()=>{
 const car=new Group()
 const {flames}=mountChassis(car,0xff403d,null)
 car.remove(...flames)
 const close=(actual,target)=>assert.ok(Math.abs(actual-target)<.0002,actual+' expected '+target)
 const frame=new Box3().setFromObject(car)
 close(frame.min.y,kartSize.clearance)
 close(frame.min.z,-.95);close(frame.max.z,.95)
 wheels(car)(0,0,0)
 const tyres=car.children.find(o=>o.isInstancedMesh)
 const bounds=new Box3().setFromObject(car)
 close(bounds.max.x-bounds.min.x,1.4)
 close(bounds.max.z-bounds.min.z,1.9)
 for(let i=0;i<4;i++){
  const m=new Matrix4()
  tyres.getMatrixAt(i,m)
  const wheel=new Box3().setFromBufferAttribute(tyres.geometry.attributes.position).applyMatrix4(m)
  close(wheel.min.y,0)
  close(wheel.max.y,i%2?.28:.254)
  close(Math.abs(m.elements[14]),1.05/2)
  close(Math.abs(m.elements[12]),i%2?.6:.52)
 }
})
test('Kart contact respects measured body width',()=>{
 const a=driver('Ada',0,0),b=driver('Bea',1,1)
 a.x=0;b.x=1.41
 const r={t:0,track:0,players:[a,b]}
 advance(r,tick);assert.equal(a.hit,0)
 b.x=1.39;advance(r,2*tick)
 assert.ok(a.hit>0&&b.x-a.x>=kartSize.width)
})
test('Roof slopes follow map walls and preserve the opening of a courtyard',()=>{
 for(const yard of [false,true]){
  const rings=[[0,0,100,0,100,100,0,100]]
  if(yard)rings.push([30,30,30,70,70,70,70,30])
  const vertices=[],features=[],pots=[]
  pitchedRoof(rings,15,18,0,{vertex:(...v)=>vertices.push(v),quad:(...v)=>features.push(v)},(...p)=>pots.push(p))
  let area=0
  for(let i=0;i<vertices.length;i+=3){
   const [a,b,c]=vertices.slice(i,i+3)
   area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2
  }
  assert.ok(Math.abs(area-(yard?336:400))<1e-5)
  assert.ok(vertices.some(([,y])=>y>15))
  assert.ok(vertices.every(([,y])=>y>=15&&y<=18))
  assert.ok(features.some(q=>q.slice(0,4).every(v=>v[1]===pots[0][1])))
  assert.ok(pots.some(([,y])=>y+.31>18))
 }
})
test('Windows are recessed in the mesh with real reveals and projecting sills',()=>{
 for(let variant=0;variant<12;variant++){
  const panes=[],trim=[]
  const at=(u,v,d)=>[u*12,(1-v)*17,d]
  windowWall(0,variant,12,17,at,{vertex:(...a)=>panes.push(a)},{quad:(...a)=>trim.push(...a.slice(0,4))})
  assert.ok(panes.some(([,y,d])=>y<4&&d<=-.2))
  assert.ok(panes.some(([,y,d])=>y>5&&d<=-.2))
  assert.ok(trim.some(([,,d])=>d>0)&&trim.some(([,,d])=>d<0))
  assert.ok(panes.every(p=>p.slice(0,6).every(Number.isFinite)&&p[6]===(p[2]<0?'glass':'plaster')))
 }
})
import {pavingInstances} from './src/paving.js'
import {springInstances} from './src/springs.js'
import {facadeInstances} from './src/facade-instances.js'
import {PerspectiveCamera} from 'three'

function activeData(mesh){
 return [mesh.instanceMatrix,mesh.instanceColor].map(a=>a.array.slice(0,mesh.count*a.itemSize))
}
test('Staggered granite is streamed in one draw and stays identical across laps, clients and budgets',()=>{
 const road=roads[1],scene=new Scene(),update=pavingInstances(scene,road,true)
 const mesh=scene.getObjectByName('Gatsten')
 update(576)
 const count=mesh.count,initial=activeData(mesh)
 assert.equal(scene.children.length,1)
 assert.ok(count>1000&&mesh.isInstancedMesh)
 assert.ok(new Set(initial[1]).size>300)
 assert.ok(new Set(initial[0].filter((_,i)=>i%16===0)).size>500)
 update(576,true)
 assert.ok(mesh.count<count)
 update(891)
 update(576+road.len)
 assert.deepEqual(activeData(mesh),initial)
 const other=new Scene()
 pavingInstances(other,road,true)(576)
 assert.deepEqual(activeData(other.children[0]),initial)
 update(-3)
 const wrap=activeData(mesh)
 update(road.len-3)
 assert.deepEqual(activeData(mesh),wrap)
 const odd=new Scene(),sture=pavingInstances(odd,roads[0],true)
 sture(604)
 const one=activeData(odd.children[0])
 sture(800);sture(604+roads[0].len)
 assert.deepEqual(activeData(odd.children[0]),one)
})
test('Window profiles, cornice modules and chimney pots share one model each and leave the view',()=>{
 const scene=new Scene(),f=facadeInstances(scene,true)
 const wall=(u,v,d)=>[12*u,18*(1-v),d]
 const flat={quad(){},vertex(){}}
 windowWall(0,0,12,18,wall,flat,flat,null,f.windowBars)
 f.cornice(42,12,0,-12,0,12,18)
 f.chimney(2,19,0);f.chimney(3,19,0)
 const update=f.finish(),cam=new PerspectiveCamera(65,1.8,.1,500)
 cam.position.set(6,5,16);update(cam)
 assert.equal(scene.children.length,3)
 const bars=scene.getObjectByName('Spröjs'),trim=scene.getObjectByName('Taklister')
 assert.ok(bars.count>=36&&trim.count>14)
 assert.equal(scene.getObjectByName('Skorstenspipor').count,2)
 const m=new Matrix4()
 for(let i=0;i<bars.count;i++){
  bars.getMatrixAt(i,m)
  assert.ok(m.elements[14]<-.1&&m.elements[14]>-.22)
  assert.ok(m.determinant()>0)
 }
 const original=activeData(trim)
 cam.position.set(6,0,-44);update(cam)
 assert.ok(scene.children.every(mesh=>!mesh.visible))
 cam.position.set(6,5,16);update(cam)
 assert.deepEqual(activeData(trim),original)
})
test('One helix geometry follows the rear mounts on four karts',()=>{
 const scene=new Scene(),cars=[0,1,2,3].map(()=>({car:new Group()}))
 const {mesh,update}=springInstances(scene,cars)
 const camera=new Vector3()
 update(camera)
 assert.equal(mesh.count,8)
 const before=new Matrix4(),after=new Matrix4()
 mesh.getMatrixAt(0,before)
 cars[0].car.position.x+=2
 cars[2].car.visible=false
 cars[3].car.position.z=30
 update(camera);mesh.getMatrixAt(0,after)
 assert.equal(mesh.count,4)
 assert.ok(Math.abs(after.elements[12]-before.elements[12]-2)<.00001)
 assert.ok(mesh.geometry.parameters.path.getPoint(.5).length()>.1)
})

import {BufferGeometry,ShaderLib} from 'three'
import {environment,skylight} from './src/environment.js'
import {finishes,packed,pbr,setFinish} from './src/materials.js'
import lightAtlas from './src/geo/lighting.json' with {type:'json'}

test('The sky and the indirect light atlas cover every course at street level',()=>{
 const sh=skylight().sh
 const up=sh.getIrradianceAt(new Vector3(0,1,0),new Vector3())
 const down=sh.getIrradianceAt(new Vector3(0,-1,0),new Vector3())
 assert.ok(up.z>up.x&&up.y>down.y)
 const {size,step,bounds}=lightAtlas
 for(const [k,road] of roads.entries()){
  daylight(new Scene(),road,k,true)
  const [x,z,u,v,w,h]=bounds[k]
  assert.deepEqual(environment.field.value.toArray(),[x,z,u,v])
  assert.deepEqual(environment.limits.value.toArray(),[w,h])
  assert.ok(u+w<=size&&v+h<=size&&u%2===0&&v%2===0)
  for(const sample of road.samples){
   assert.ok(sample.x>x+20&&sample.x<x+w*step-20)
   assert.ok(sample.z>z+20&&sample.z<z+h*step-20)
  }
  for(const [,,a,b,c,d] of bounds.slice(0,k))assert.ok(u+w<=a||a+c<=u||v+h<=b||b+d<=v)
 }
})
test('Paint, glass and masonry keep their physical properties in a shared instance batch',()=>{
 const names=Object.keys(finishes),g=new BufferGeometry()
 setFinish(g,names.flatMap(name=>packed(name,.62)),true)
 const attr=g.attributes.finish
 assert.ok(attr.isInstancedBufferAttribute&&attr.normalized&&attr.count===names.length)
 assert.ok(finishes.glass[0]<finishes.plaster[0]&&finishes.steel[1]>finishes.copper[1])
 for(const [i,name] of names.entries()){
  const [r,m,k]=finishes[name]
  assert.ok(Math.abs(attr.getX(i)-r)<.002&&Math.abs(attr.getY(i)-m)<.002)
  assert.ok(Math.round(attr.getZ(i)*255)===k&&Math.abs(attr.getW(i)-.62)<.002)
 }
})
test('The standard shader includes shadows through the air and water only where mapped',()=>{
 const shader={...ShaderLib.standard,uniforms:{}}
 pbr('plaster',{},true).onBeforeCompile(shader)
 for(const name of ['waterMask','evening','settingSun','cityLight','airSteps'])assert.equal(shader.uniforms[name],environment[name])
 assert.match(shader.vertexShader,/attribute vec4 finish/)
 assert.match(shader.fragmentShader,/textureLod\(waterMask,vec2\(uv.x,1.-uv.y\)/)
 assert.match(shader.fragmentShader,/texture2DCompare\(directionalShadowMap\[0\]/)
 assert.match(shader.fragmentShader,/outgoingLight=throughAir/)
 assert.match(shader.fragmentShader,/gap\*radius/)
})

test('The mist mask contains all mapped shores with a dry margin for texture clamping',()=>{
 const [x,z,width,height]=environment.waterBox.value.toArray()
 for(const city of cityData)for(const rings of city.water)for(const ring of rings){
  for(const [a,b] of points(ring))assert.ok(a-x>=39&&a<x+width-39&&b-z>=39&&b<z+height-39)
 }
})

import {exposureHistory,shutterFraction,shutterPass} from './src/shutter.js'
import {Mesh,MeshBasicMaterial,NoBlending} from 'three'

test('180 degree shutter follows the rendered displacement and scales with depth and frame duration',()=>{
 assert.equal(shutterFraction,.5)
 for(const hz of [30,60,120]){
  const camera=new PerspectiveCamera(65,2,.15,500)
  const h=exposureHistory([])
  camera.updateMatrixWorld()
  assert.equal(h.advance(camera,100,false,false),false)
  const a=new Vector3(3,0,-6),b=new Vector3(3,0,-60)
  const previous=a.clone().project(camera)
  camera.position.x=30/hz
  camera.updateMatrixWorld()
  assert.equal(h.advance(camera,100+1000/hz,false,false),true)
  const travel=p=>{
   const here=p.clone().project(camera)
   const then=here.clone().applyMatrix4(h.maps[0])
   if(p===a)assert.ok(then.distanceTo(previous)<1e-10)
   return then.distanceTo(here)*shutterFraction
  }
  assert.ok(Math.abs(travel(a)/travel(b)-10)<1e-8)
  assert.ok(Math.abs(travel(a)*hz-15*camera.projectionMatrix.elements[0]/6)<1e-8)
 }
})
test('Matched vehicles remain sharp while the camera turns, and cuts or long pauses reset the shutter',()=>{
 const camera=new PerspectiveCamera(61,1.9,.15,425)
 const car=new Group(),h=exposureHistory([car])
 const pose=()=>{
  camera.updateMatrixWorld()
  car.position.set(1,-1,-12).applyMatrix4(camera.matrixWorld)
  car.quaternion.copy(camera.quaternion)
 }
 pose()
 h.advance(camera,100,false,false)
 camera.position.set(2,.3,-1)
 camera.rotation.y=.12
 pose()
 h.advance(camera,120,false,false)
 const p=new Vector3(.3,0,.98)
 assert.ok(p.clone().applyMatrix4(h.maps[1]).distanceTo(p)<1e-9)
 assert.ok(p.clone().applyMatrix4(h.maps[0]).distanceTo(p)>.01)
 car.position.x+=1
 h.advance(camera,140,false,false)
 assert.ok(p.clone().applyMatrix4(h.maps[1]).distanceTo(p)>.01)
 car.visible=false
 h.advance(camera,160,false,false)
 car.visible=true;car.position.x+=.6
 h.advance(camera,180,false,false)
 assert.ok(h.maps[1].equals(new Matrix4()))
 for(const args of [[200,true,false],[220,true,true],[1000,true,false],[1000,true,false]]){
  assert.equal(h.advance(camera,...args),false)
  assert.ok(h.maps.every(m=>m.equals(new Matrix4())))
 }
})
test('The local kart is masked independently of player number, including tyres and lamps but excluding the shadow',()=>{
 const cars=Array.from({length:4},()=>({car:new Group()}))
 for(const {car} of cars){
  mountChassis(car,0xff8822,null)
  wheels(car)
  car.add(new Mesh(undefined,new MeshBasicMaterial({transparent:true,opacity:.57})))
 }
 const patrol=new Mesh(),springs=new Mesh()
 const pass=shutterPass(cars,2,patrol,springs,true)
 for(const [i,{car}] of cars.entries())car.traverse(obj=>{
  if(!obj.isMesh)return
  if(obj.material.transparent)assert.equal(obj.material.opacity,.57)
  else{
   assert.equal(obj.material.blending,NoBlending)
   assert.equal(obj.material.opacity===0,i===2)
   assert.ok(obj.material.opacity<.25)
  }
 })
 assert.equal(springs.material.opacity,0)
 const id=patrol.material.opacity
 assert.ok(id>0&&id<.25)
 pass.mirror({render(){
  assert.equal(patrol.material.opacity,1)
  for(const {car} of cars)car.traverse(o=>{if(o.isMesh&&!o.material.transparent)assert.equal(o.material.opacity,1)})
 }})
 assert.equal(patrol.material.opacity,id)
 pass.dispose()
})
test('Exposure resets on a screen resize, stays at 180 degrees as sample count drops, and uses one city draw',()=>{
 const pass=shutterPass([{car:new Group()}],0,new Group(),new Group(),false)
 const city=new Scene(),camera=new PerspectiveCamera()
 let draws=0,post=0,width=800,target,values
 const renderer={
  getDrawingBufferSize:s=>s.set(width,500),
  setRenderTarget:t=>target=t,
  render(scene){
   if(scene===city){
    draws++
    assert.equal(target.width,width)
    assert.ok(target.depthTexture.isDepthTexture)
   }else{
    post++
    assert.equal(target,null)
    values=scene.children[0].material.uniforms
   }
  }
 }
 pass.draw(renderer,city,camera,10,false,false,false)
 assert.equal(values.shutter.value,0)
 pass.draw(renderer,city,camera,26,false,false,false)
 assert.equal(values.shutter.value,.5)
 const taps=values.maxPairs.value
 pass.draw(renderer,city,camera,34,false,false,false,true)
 assert.ok(values.maxPairs.value<taps)
 assert.equal(values.shutter.value,.5)
 width=690
 pass.draw(renderer,city,camera,42,false,false,true)
 assert.equal(values.shutter.value,0)
 pass.draw(renderer,city,camera,58,false,false,true)
 assert.equal(values.shutter.value,.5)
 assert.ok(values.maxPairs.value<taps)
 assert.equal(draws,5)
 assert.equal(post,5)
 pass.dispose()
})

import {projectSun} from './src/film.js'
import {sunVector} from './src/environment.js'

test('Sun glow follows the 7 degree disc under camera roll, zoom and screen rotation, never camera translation',()=>{
 const camera=new PerspectiveCamera(55,2,.15,600)
 const image=new Vector3()
 for(const aspect of [2,.48]){
  camera.aspect=aspect
  camera.fov=aspect<1?72:54
  camera.updateProjectionMatrix()
  camera.position.set(0,0,0)
  camera.lookAt(sunVector)
  camera.rotateY(.12)
  camera.rotateZ(.18)
  camera.updateMatrixWorld()
  const ref=sunVector.clone().multiplyScalar(400).project(camera)
  projectSun(image,camera,sunVector,500)
  assert.ok(Math.abs(image.x-(ref.x+1)*.5)<1e-8)
  assert.ok(Math.abs(image.y-(ref.y+1)*.5)<1e-8)
  assert.ok(Math.abs(image.z-250/Math.tan(camera.fov*Math.PI/360))<1e-6)
  const copy=image.clone()
  camera.position.set(1200,12,-2300)
  camera.updateMatrixWorld()
  assert.ok(copy.distanceTo(projectSun(image,camera,sunVector,500))<1e-7)
  camera.rotateY(Math.PI)
  camera.updateMatrixWorld()
  assert.equal(projectSun(image,camera,sunVector,500).z,0)
 }
})
test('Reduced motion retains the film pass with stationary grain and zero exposure blur',()=>{
 for(const reduced of [true,false]){
  const pass=shutterPass([{car:new Group()}],0,new Group(),new Group(),true,reduced)
  const city=new Scene(),camera=new PerspectiveCamera()
  camera.lookAt(sunVector);camera.updateMatrixWorld()
  const frames=[]
  const renderer={
   getDrawingBufferSize:s=>s.set(430,850),
   setRenderTarget(){},
   render(scene){
    if(scene===city)return
    const {grainFrame,shutter,sunImage}=scene.children[0].material.uniforms
    assert.ok(sunImage.value.z>0)
    frames.push([grainFrame.value,shutter.value])
   }
  }
  for(const time of [1000,1017,1050])pass.draw(renderer,city,camera,time,false,false,false)
  assert.deepEqual(frames,reduced?[[0,0],[0,0],[0,0]]:[[24,0],[24,.5],[25,.5]])
  pass.dispose()
 }
})

test('Throttle builds progressively from rest, reaches race pace and keeps the original top speed',()=>{
 const p=Object.assign(driver('Test',0,0),{input:1,x:0})
 const r={t:0,track:3,players:[p]}
 let v=0,previous=0
 for(const time of [.25,.5,.75,1,1.25]){
  advance(r,time)
  const gain=p.v-v
  assert.ok(gain>previous)
  previous=gain;v=p.v
  if(time===.5)assert.ok(v*3.6>6&&v*3.6<9)
  if(time===1)assert.ok(v*3.6>15&&v*3.6<19)
 }
 advance(r,2);assert.ok(p.v*3.6>41&&p.v*3.6<47)
 advance(r,4);assert.ok(p.v*3.6>91&&p.v*3.6<99)
 advance(r,4.35);assert.ok(p.v*3.6>100&&p.v*3.6<107)
 advance(r,10.5);assert.equal(p.v,51)
 p.input=2;advance(r,12.1)
 assert.equal(p.v,0);assert.equal(p.throttle,0)
 p.input=1;advance(r,12.6)
 assert.ok(p.v*3.6>6&&p.v*3.6<9)
})
test('Steer through tight corners on every course with either arrows or a three-quarter stick',()=>{
 let count=0
 for(const [track,road] of roads.entries()){
  const bends=[]
  for(const [s,{curve}] of road.samples.entries()){
   if(Math.abs(curve)>.07&&!road.street[s].narrow)bends.push({s,curve})
  }
  const tested=[]
  for(const {s,curve} of bends.sort((a,b)=>Math.abs(b.curve)-Math.abs(a.curve))){
   if(tested.some(n=>Math.abs(n-s)<30))continue
   tested.push(s);count++
   for(const [v,command] of [[38,curve<0?4:8],[34,stickInput(Math.sign(curve)*.75)]]){
    const p=Object.assign(driver('Test',0,0),{s:s-13,x:0,v,throttle:1})
    const r={track,t:0,players:[p]}
    while(p.s<s+12&&r.t<2){
     p.input=1|(p.s<s+6?command:0)
     advance(r,r.t+tick)
     assert.ok(!p.accidents&&Math.abs(p.x)<=streetAt(road,p.s).width,road.name+' '+s)
    }
    assert.ok(p.s>=s+12)
   }
  }
  assert.ok(tested.length)
 }
 assert.ok(count>=25)
})
test('Rebounds return both sides to the street without teleporting past a narrowing or losing brake input',()=>{
 const kinds=new Set()
 for(const [track,road] of roads.entries())for(const side of [-1,1]){
  const key=side<0?'left':'right'
  for(const [s,surface] of road.street.entries()){
   const edge=surface[key]
   if(edge.kind==='water'||surface.narrow)continue
   const special=track===1&&s===741&&side===-1
   const code=key+':'+edge.kind
   if(kinds.has(code)&&!special)continue
   const p=Object.assign(driver('Test',0,0),{s,x:side*edge.x,v:40,dx:side*10,input:1})
   const r={track,t:0,players:[p]}
   advance(r,tick)
   assert.ok(p.crash>0&&p.dx*side<0&&p.v>0&&p.v<40)
   assert.equal(p.damage,edge.kind)
   const braked=structuredClone(r)
   appendInput(braked.players[0],1,2)
   advance(braked,.15)
   assert.ok(braked.players[0].braking&&braked.players[0].v<p.v-3)
   while(p.crash&&r.t<.65){
    const x=p.x
    advance(r,r.t+tick)
    assert.ok(Math.abs(p.x)<=Math.abs(x)&&Math.abs(p.x-x)<1,code)
   }
   assert.ok(!p.crash&&Math.abs(p.x)<streetAt(road,p.s).width)
   advance(r,r.t+.25)
   assert.ok(p.v>0&&p.accidents===1)
   kinds.add(code)
  }
 }
 for(const side of ['left','right'])for(const kind of ['house','lamp','parked','wall'])assert.ok(kinds.has(side+':'+kind))
})
test('Driving straight into the side of a building starts the rebound at the point of contact',()=>{
 const road=roads[0]
 const s=road.street.findIndex((a,i)=>i>0&&a.left.kind==='house'&&road.street[i-1].left.x-a.left.x>5)
 assert.ok(s>0)
 const p=Object.assign(driver('Test',0,0),{s:s-.6,x:-road.street[s].left.x-3,v:27,input:1})
 const x=p.x,r={track:0,t:0,players:[p]}
 advance(r,tick)
 assert.equal(p.damage,'house')
 assert.ok(p.dx>0&&p.crash>0&&Math.abs(p.x-x)<.1)
 advance(r,.6)
 assert.ok(p.x>x+2&&Math.abs(p.x)<streetAt(road,p.s).width)
})
test('A turn pressed during an outstanding 900 ms round trip reaches the same obstacle after replay',()=>{
 const players=Array.from({length:4},(_,i)=>Object.assign(driver('Test',i,i),{last:0,s:100*i,x:2,v:42,input:1,throttle:1}))
 const r={players,track:0,round:1,start:0,host:0,me:0,stage:'race',t:0,events:[]}
 const changes=[[1,9,1],[44,1,2]]
 const local=predict(r,changes,1.8).players[0]
 // A tap just after sending has to wait for the previous response, then
 // travel another half round trip. Meanwhile other drivers keep polling.
 for(const [me,received] of [[1,570],[2,965],[3,1290],[0,1350]]){
  r.events=[event({me,input:1,session:1,frame:54,changes:me?[]:changes},received)]
  commit(r,received)
 }
 const replay=predict(r,[],1.8).players[0]
 assert.equal(local.accidents,1)
 for(const k of ['s','x','v','damage','accidents','steer','rebound'])assert.equal(replay[k],local[k],k)
})
test('A shunt into a facade cannot snap the other player across the road',()=>{
 const players=[1,20].map((v,i)=>Object.assign(driver('Test',i,i),{s:i?739.45:741.4,x:-14.95,v,input:1}))
 const r={players,track:1,t:0}
 advance(r,tick)
 const front=players[0]
 assert.equal(front.damage,'house')
 assert.ok(front.x< -14&&front.dx>0&&front.crash>0)
 for(let i=0;i<36;i++){
  const x=front.x
  advance(r,r.t+tick)
  assert.ok(Math.abs(front.x-x)<1.1)
 }
 assert.ok(!front.crash&&Math.abs(front.x)<streetAt(roads[1],front.s).width)
})
test('Small steering corrections stay precise at speed and a held turn reaches full lock',()=>{
 for(const speed of [15,25,40]){
  const tap=(input,hold)=>{
   const p=Object.assign(driver('Test',0,0),{s:0,v:speed,input:1|input,x:0,throttle:1})
   const r={players:[p],t:0,track:3}
   for(let i=0;i<42;i++){
    if(i===hold)p.input=1
    const before=p.steer
    advance(r,r.t+tick)
    assert.ok(Math.abs(before-p.steer)<.14)
    if(i===0&&input)assert.ok(p.steer>0)
    if(i===23&&hold===24)assert.ok(p.steer>.95)
   }
   assert.ok(p.steer<.03)
   return p.x
  }
  const base=tap(0,0),small=tap(stickInput(.5),6)-base,full=tap(8,6)-base
  assert.ok(small>.05&&small<full*.6)
  assert.ok(full>.25&&full<.75)
  assert.ok(tap(8,24)-base>full*3)
 }
})
import {drivingPoint} from './src/drive-line.js'
import {angleDiff,point} from './src/physics.js'
test('Camera and kart follow a continuous heading through junctions and across the finish',()=>{
 for(const road of roads){
  let a=drivingPoint(road,-1)
  for(let i=0;i<road.len;i++){
   const b=drivingPoint(road,i),c=point(road,i)
   assert.ok(Math.abs(angleDiff(b.h,a.h))<.14)
   assert.ok(Math.hypot(b.x-c.x,b.z-c.z)<streetAt(road,i).width)
   a=b
  }
  assert.deepEqual(drivingPoint(road,road.len),drivingPoint(road,0))
 }
})
test('Inside lanes keep moving forwards as the road narrows and turns',()=>{
 for(const road of roads)for(let s=0;s<road.len;s++){
  if(Math.abs(road.samples[s].curve)<.025)continue
  const w=Math.min(streetAt(road,s).width,streetAt(road,s+1).width)
  for(const x of [-w,-w*.75,w*.75,w]){
   const a=drivingPoint(road,s,x),b=drivingPoint(road,s+.5,x),c=drivingPoint(road,s+1,x)
   for(const [from,to] of [[a,b],[b,c]]){
    const forward=(to.x-from.x)*Math.sin(from.h)-(to.z-from.z)*Math.cos(from.h)
    assert.ok(forward>0&&forward<1,road.name+' '+s+' '+x)
   }
   const edge=drivingPoint(road,s+.5-1e-6,x)
   assert.ok(Math.hypot(edge.x-b.x,edge.z-b.z)<.00001)
  }
 }
})
import {sampleFrame,raceTime} from './src/frame.js'
import {chaseCamera} from './src/chase-camera.js'

test('Fractional frames preserve inputs, race results and the police simulation',()=>{
 const players=[0,1,2,3].map(i=>Object.assign(driver('Test',i,i),{s:12*i,v:27,input:1}))
 const race={players,t:0,track:3,patrol:dispatch(123)}
 race.patrol.next=0
 advance(race,tick)
 appendInput(players[0],1,9)
 const state=structuredClone(race),actual=structuredClone(race)
 advance(actual,2*tick)
 const out={players:players.map(()=>({}))}
 for(const f of [.1,.5,.75,.99]){
  const frame=sampleFrame(race,(1+f)*tick,out)
  for(const [i,p] of players.entries())for(const k of ['s','x','steer','heading','v']){
   const expected=p[k]+f*(actual.players[i][k]-p[k])
   assert.ok(Math.abs(frame.players[i][k]-expected)<1e-8)
  }
  assert.ok(frame.patrol.unit.s>race.patrol.unit.s)
  assert.deepEqual(race,state)
 }
 advance(race,2*tick)
 assert.deepEqual(race,actual)
 assert.equal(sampleFrame(race,race.t,out),race)
})

test('Kart and camera keep moving smoothly through turns across display frequencies',()=>{
 const view=new Vector3()
 for(const hz of [30,45,60,90,120,144])for(const aspect of [.49,2.1]){
  for(const [track,s] of [[0,193],[0,897],[1,1330],[2,2083],[3,778],[3,2377],[4,435],[5,4832]]){
   const road=roads[track],p=Object.assign(driver('Test',0,0),{s:s-21,x:0,v:36,throttle:1})
   const race={players:[p],t:0,track},out={players:[{}]}
   const camera=new PerspectiveCamera(60,aspect,.1,500),follow=chaseCamera(road,camera)
   let prev,rate,prevZoom,prevS
   for(let i=0;i<2*hz&&p.s<s+10;i++){
    const t=i/hz
    p.input=1|(p.s>=s-13&&p.s<s+6?(road.samples[s].curve<0?4:8):0)
    advance(race,t)
    const q=sampleFrame(race,t,out).players[0]
    follow(q,1/hz,t*1000)
    camera.getWorldDirection(view)
    const angle=Math.atan2(view.x,-view.z)
    if(i>0){
     assert.ok(q.s>prevS,road.name+' '+s+' '+hz)
     const now=angleDiff(angle,prev)*hz
     assert.ok(Math.abs(now)<5)
     if(rate!=null)assert.ok(Math.abs(now-rate)<1.1)
     assert.ok(Math.abs(camera.fov-prevZoom)<.65)
     rate=now
    }
    prev=angle;prevS=q.s;prevZoom=camera.fov
   }
   assert.ok(p.s>=s+10&&!p.crash,[s,track,hz,p.s,p.x,p.crash].join(' '))
  }
 }
})

test('Room clock smooths small sync changes without extrapolating through a disconnection',()=>{
 let time=10
 for(let n=1;n<80;n++){
  const t=raceTime(time,10+n/120+(n%2?.005:-.005),13,1/120)
  assert.ok(Math.abs((t-time)*120-1)<.041)
  time=t
 }
 assert.equal(raceTime(13,15,13,1/60),13)
 assert.equal(raceTime(13,15,18,1/60),15)
 assert.equal(raceTime(-4,-2,1,1/60),-2)
})

test('Moderate GPU load waits for the corner exit to resize, serious overload still adapts',()=>{
 const ratio=resolution(true)
 const start=ratio(844,390,3,.016)
 for(let i=0;i<100;i++)assert.equal(ratio(844,390,3,1/30,true),start)
 const after=ratio(844,390,3,1/30,false)
 assert.ok(after<start)
 for(let i=0;i<90;i++)ratio(844,390,3,.09,true)
 assert.ok(ratio(844,390,3,.09,true)<after)
})
test('Portrait framing leaves space for both tyres while drifting on Strandvägen',()=>{
 const road=roads[3],camera=new PerspectiveCamera(60,.46,.15,570)
 const follow=chaseCamera(road,camera),v=new Vector3()
 const p=Object.assign(driver('Test',0,0),{s:2356,x:-streetAt(road,2356).width/2,v:20,throttle:1})
 const r={players:[p],track:3,t:0}
 for(let i=0;i<100&&p.s<2384;i++){
  p.input=1|(p.s>=2364&&p.s<2383?(road.samples[2377].curve<0?4:8):0)
  advance(r,r.t+tick)
  follow(p,tick,r.t*1000)
  camera.updateMatrixWorld();camera.updateProjectionMatrix()
  const at=drivingPoint(road,p.s,p.x)
  v.set(at.x,at.y+.5,at.z).project(camera)
  assert.ok(Math.abs(v.x)<.65)
 }
 assert.ok(p.s>=2384)
})
