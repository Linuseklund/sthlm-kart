import {sampleFrame,raceTime} from './frame.js'
import {appendInput,predict,frameAt,raceProtocol} from './realtime.js'
import {dispatch} from './pursuit.js'
import {openingPlaces,showOpening} from './places.js'
import {courseMap,markerPositions} from './map.js'
import {district} from './stockholm.js'
import {route,inputs,stickInput} from './session.js'
import {roads,point,driver,advance,clamp,ranking,clothes,colors,mod,deadline,tick,approaching,driftReady} from './physics.js'
import {scene} from './scene.js'
import {sound} from './sound.js'
const $=id=>document.getElementById(id)
const panel=$('panel'),tools=$('tools'),modal=$('modal'),hud=$('hud')
let installEvent
const installed=()=>window.matchMedia?.('(display-mode: standalone)').matches||window.navigator?.standalone
window.addEventListener?.('beforeinstallprompt',event=>{
 event.preventDefault()
 installEvent=event
})
window.addEventListener?.('appinstalled',()=>{
 installEvent=null
 document.querySelector('[data-a="install"]')?.remove()
 toast('STHLM Kart har installerats!')
})
if(window.isSecureContext&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('/sw.js').catch(e=>console.warn('Offlineversionen kunde inte sparas.',e))
}
const paths={
 install:'M12 2v12m-5-5 5 5 5-5M4 15v5h16v-5',
 sound:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 4q8 8 0 16',
 mute:'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6',
 help:'M7 8a5 5 0 1 1 8 4q-3 1-3 4 M12 20v.2',
 person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2Z',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M17 4q6 4 0 8M20 14q3 1 3 6',
 dice:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2Z M7.5 7.5h.2M12 12h.2M16.5 16.5h.2',
 flag:'M4 22V3q4-2 8 0t9 0v12q-5 2-9 0t-8 0',
 back:'M15 5l-7 7 7 7',close:'M5 5l14 14m0-14L5 19',right:'M8 5l7 7-7 7',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',exit:'M9 4H4v16h5m5-13 6 5-6 5M8 12h12',
 wheel:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM3 10h18M12 21v-9M9 11l3 4 3-4',
}
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${['help','right','back'].includes(n)?3:2.1}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[n]}"/>${n==='flag'?'<path fill="currentColor" stroke="none" d="M4 3h4v4H4zm4 4h4v4H8zm-4 4h4v4H4zm8-8 4 1v4l-4-1zm4 5h5v4h-5zm-4 3 4 1v4l-4-1z"/>':''}</svg>`
const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(a,t,ic,cls='')=>`<button data-a="${a}" class="${cls}">${ic?icon(ic):''}<span>${t}</span></button>`
const circle=(a,n,title,cls='')=>`<button class="circle ${cls}" data-a="${a}" aria-label="${title}" title="${title}">${icon(n)}</button>`
const avatar=(i,select=false)=>`<${select?'button':'span'} style="--pos:${i%2*100}% ${Math.floor(i/2)*100}%" class="face ${select&&look===i?'active':''}" ${select?'data-a="look'+i+'" aria-pressed="'+(look===i)+'"':''} aria-label="${clothes[i]}" title="${clothes[i]}"></${select?'button':'span'}>`
const heading=(t,a='home',extra='')=>`<div class="heading">${circle(a,'back','Tillbaka')}<h2>${t}</h2>${extra}</div>`
const primary=(a,t,ic='flag')=>btn(a,t,ic,'primary')
const attribution='<a class="source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap-bidragsgivare</a>'
const time=t=>[Math.floor(t/60),Math.floor(t%60),Math.floor(t*100%100)].map(n=>String(n).padStart(2,'0')).join(':').replace(/:(\d\d)$/,',$1')
const names=['Alva','Viggo','Elsa','Olle','Siv','Ture','Saga','Malte','Maja','Arvid','Freja','Tage']
let name='',look=0,track=0,mode,screen='home',room,key,world,race,me=0,request=0,timer,toastTimer,offset=0,simTime=0,renderState=[],lastFrame=0,paused=false,waiting=false,syncing=false,lastCount,invite=/^#RUM=([A-HJ-NP-Z2-9]{5})$/.exec(location.hash.toUpperCase())?.[1]||''
let stick=false
try{stick=localStorage.kartSteering==='stick'}catch{}
const steeringChoice=()=>`<div class="steeringChoice" role="group" aria-label="Styrning"><span>Styrning</span><div>
 <button data-a="arrows" aria-pressed="${!stick}">${icon('back')}${icon('right')} Pilar</button>
 <button data-a="stick" aria-pressed="${stick}">${icon('wheel')} Spak</button>
</div></div>`
const steeringPad=()=>stick?
 `<button id="stick" data-key="0" aria-label="Dra åt vänster eller höger för att styra">${icon('back')}<span>${icon('wheel')}</span>${icon('right')}</button>`:
 `<button aria-label="Vänster" data-key="4">${icon('back')}</button><button aria-label="Höger" data-key="8">${icon('right')}</button>`
try{name=localStorage.kartname||'';look=Number(localStorage.kartlook)||0}catch{}
function toast(t){
 $('toast').hidden=false;$('toast').textContent=t;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('toast').hidden=true,3200)
}
function nav(){
 tools.innerHTML=circle('sound',sound.enabled?'sound':'mute',sound.enabled?'Stäng av ljud':'Slå på ljud')+(race?circle('exit','exit','Lämna lopp'):circle('help','help','Så spelar du'))
}
function saveRoom(data){
 try{
 if(data)sessionStorage.setItem('kart-room',JSON.stringify(data))
 else sessionStorage.removeItem('kart-room')
 }catch{}
}
function home(){
 saveRoom();syncing=false;panel.removeAttribute('aria-busy');release(false)
 request++;clearTimeout(timer);room=key=race=null;modal.close();screen='home';paused=waiting=false;hud.hidden=true
 document.body.classList.remove('play');sound.stop();nav()
 panel.innerHTML=`<label for="name">Förarnamn</label><div class="field">${icon('person')}<input maxlength="14" id="name" autocomplete="off" placeholder="Skriv ditt namn" value="${esc(name)}"><button data-a="dice" aria-label="Slumpa namn" title="Slumpa namn">${icon('dice')}</button></div>
 <div class="label">Folkdräkt<strong id="region">${clothes[look]}</strong></div>
 <div class="avatars">${clothes.map((_,i)=>avatar(i,true)).join('')}</div>
 ${steeringChoice()}
 ${invite?primary('join','Rum '+invite,'users'):primary('host','Skapa lopp')}<div class="row">${invite?btn('host','Skapa lopp','flag'):btn('join','Gå med','users')}${btn('solo','Kör solo','wheel')}</div>
 ${installed()?'':btn('install','Lägg på hemskärmen','install','install')}`
 $('name').oninput=e=>name=e.target.value
 $('name').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
}
function save(){
 name=name.trim()||names[look]
 try{localStorage.kartname=name;localStorage.kartlook=look}catch{}
}
function choose(){
 screen='tracks'
 panel.innerHTML=heading('Välj bana',room?'leave':'home',btn('atlas','Visa karta',null,'atlasButton'))+roads.map((r,i)=>`<button class="track ${track===i?'active':''}" data-a="track${i}">${courseMap(i)}<div>${r.name}<span class="small">${r.desc}</span></div></button>`).join('')+primary('go',mode==='solo'?'Starta lopp':room?'Nytt lopp':'Skapa rum')+attribution
}
function join(){
 screen='join'
 panel.innerHTML=heading('Gå med')+`<label for="code">Rumskod</label><div class="field">${icon('users')}<input id="code" maxlength="5" autocomplete="off" placeholder="ABCDE" autocapitalize="characters"></div>`+primary('enter','Gå med','users')
 $('code').value=invite
 if(!invite)$('code').focus()
 $('code').onkeydown=e=>{if(e.key==='Enter')handle('enter')}
}
function people(ps,done=false){
 return '<div class="list">'+ps.map((p,i)=>`<div class="person">${done?(i+1)+'.':''}${avatar(p.look)}<span class="name">${esc(p.name)}${p.i===me?' (du)':''}</span><span class="small">${done?p.time?time(p.time):p.left?'Lämnat':room?.stage==='race'?'Kör …':!room&&race.players[me].time?Math.ceil(roads[race.track].len*roads[race.track].laps-p.s)+' m kvar':'Bröt':room.host===p.i?'Värd':clothes[p.look]}</span></div>`).join('')+'</div>'
}
function lobby(){
 screen='lobby'
 const host=me===room.host
 const older=room.players.filter(p=>p.protocol!==raceProtocol)
 const syncLabel=older.length?'Äldre version hos '+older.map(p=>esc(p.name)).join(', ')+'. Öppna spelet igen.':'Direktstyrning'
 panel.innerHTML=heading('Stureplan','exit')+`<div class="small">${roads[room.track].name} · ${roads[room.track].laps} varv · ${syncLabel}</div><div class="invite"><div><div class="small">Rumskod</div><strong>${room.code}</strong></div>${circle('share','copy','Dela länk och rumskod')}</div><div class="label">Förare <strong>${room.players.length} / 4</strong></div>`+people(room.players)+(host?primary('start','Starta lopp'):'<p class="small">Väntar på att värden startar …</p>')
 if(host&&room.players.length<2){panel.lastElementChild.disabled=true;panel.lastElementChild.textContent='Väntar på förare'}
}
const horse=`<svg viewBox="0 0 160 127"><path fill="#ffc21d" stroke="#ffed87" stroke-width="3" d="M37 105h86l8 18H29Z"/><path fill="#ed302b" stroke="#ffce41" stroke-linejoin="round" stroke-width="3" d="M24 99l5-44-11-17 24 7h40l15-36 11 8 10-10 1 15 24 22-12 12-18-8-3 51H91l-6-22H58L45 99Z"/><path fill="#156f8e" stroke="#ffcd1d" stroke-width="5" d="M43 45q21 45 38 0ZM87 37l27 18-3 12-29-20Z"/><circle cx="113" cy="31" r="3" fill="#121730"/><path stroke="#fff4b1" fill="none" stroke-width="4" d="M101 18 91 35m31 14 12-12M32 89h16m44 0h17M53 49l10 8 8-8"/></svg>`
function results(){
 const order=ranking(room?.players||race.players),winner=order[0]
 if(!modal.open)modal.showModal()
 modal.innerHTML=`<div class="win">${winner.time?horse:''}<h2>${winner.time?esc(winner.name)+' vann!':'Tiden är ute'}</h2><p class="small">${roads[race.track].name} · ${roads[race.track].laps} varv</p>${attribution}</div>`+people(order,true)+(room?.stage==='race'?'<p class="small">Väntar på övriga förare …</p>':!room||room.host===me?primary('rematch','Kör igen'):'<p>Väntar på värden …</p>')+'<div class="row">'+btn('leave','Till menyn','exit')+'</div>'
 screen='results';sound.stop()
}
function info(exit=false){
 release();if(race&&!room){paused=true;sound.stop()}
 modal.innerHTML=circle('close','close','Stäng','close')+(exit?`<h2>Lämna loppet?</h2><p>${room?'De andra förarna kan fortsätta tävla.':'Din tid i det här loppet försvinner.'}</p>${race?steeringChoice():''}<div class="row">${btn('leave','Lämna','exit')}${btn('close','Fortsätt')}</div>`:`<h2>Så spelar du</h2><p>Välj namn och folkdräkt. Skapa ett lopp och dela koden med upp till tre vänner, eller kör solo mot tre datorförare.</p><p><b>Styr</b> med pilarna eller dra spaken i sidled. Ju längre du drar, desto mer svänger du. Släpp gasen eller bromsa före skarpa kurvor. Håll in gasen för att bygga fart. Du kan preja andra förare. Om du träffar ett hinder tappar du fart och studsar tillbaka mot gatan.</p><p><b>Drifta</b> genom att hålla in Gas och svänga rejält in i kurvan i fart. Du kan styra emot kort för att räta upp bilen. När texten blir gul släpper du styrningen och fortsätter gasa för att få boost.</p><p><b>Blåljus?</b> Håll undan tills polisen ger upp. Om den hinner ikapp och nuddar dig tappar du fart.</p><p><b>På dator</b> använder du piltangenterna eller WASD.</p><p>Först över mål efter sista varvet vinner dalahästen.</p>${primary('close','Jag fattar!','wheel')}`)
 modal.showModal()
}
modal.oncancel=e=>{e.preventDefault();if(screen!=='results')handle('close')}
function schedule(delay){
 clearTimeout(timer)
 timer=setTimeout(()=>net('sync'),delay)
}
const useDirect=location.origin==='https://sthlm-kart.vercel.app'
const session=crypto.getRandomValues(new Uint32Array(1))[0]
let retryDirect=0,bestDelay=Infinity,lastReply=0,correctionX=0,correctionS=0
function reconcile(snapshot){
 const next=predict(snapshot,controls.history(),simTime)
 const before=race.players[me],after=next.players[me]
 // Only damp corrections from the network. A turn doesn't pass through
 // an interpolation buffer on its way from the player's thumb to the kart.
 correctionX=clamp(correctionX+before.x-after.x,-2,2)
 correctionS=clamp(correctionS+before.s-after.s,-4,4)
 race=next
}
async function net(kind,extra={}){
 const id=++request,start=performance.now(),packet=controls.packet()
 clearTimeout(timer)
 const login=kind==='create'||kind==='join'
 syncing=true
 if(kind!=='sync'){
  waiting=true
  panel.setAttribute('aria-busy','true')
 }
 let received=false
 const direct=kind==='sync'&&useDirect&&start>=retryDirect
 try{
 const endpoint=direct?'https://sthlm-kart-race.eklund-linus.chatgpt.site/api':'/api'
 const res=await fetch(endpoint,{credentials:'omit',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,protocol:raceProtocol,session,me:room?.me,live:room?.live===true,code:room?.code,key,round:room?.round,...packet,...extra}),signal:AbortSignal.timeout(kind==='sync'&&room?.live?2100:6000)})
 const r=await res.json()
 if(id!==request)return
 if(!res.ok){
  if([403,404].includes(res.status)&&room)home()
  if(login&&invite&&kind==='join'){
   invite='';history.replaceState(null,'',location.pathname);home()
  }
  if(res.status!==503||kind!=='sync')toast(r.error)
  return
 }
 controls.ack(packet.serial);received=true
 const old=room,action=route(screen,old,r,race)
 room=r;me=r.me
 if(login){
  key=r.key
  saveRoom({code:r.code,key})
  if(invite){invite='';history.replaceState(null,'',location.pathname)}
 }
 lastReply=performance.now()
 const delay=(lastReply-start)/2
 const clock=r.now+Math.min(450,delay)-lastReply
 if(login||!old?.players){offset=clock;bestDelay=delay}
 else if(delay<=bestDelay*1.6+10){
  const limit=r.live&&race?.t>=0?5:100
  offset+=clamp((clock-offset)*(delay<bestDelay?.55:.18),-limit,limit)
 }
 bestDelay=Math.min(bestDelay+1,delay)
 if(action==='choose')return
 track=r.track
 if(action==='lobby'){
  if(race){race=null;hud.hidden=true;modal.close();document.body.classList.remove('play');sound.stop();nav()}
  if(screen!=='lobby'||JSON.stringify(old?.players)!==JSON.stringify(r.players)||old.host!==r.host)lobby()
 }else{
  if(action==='restart'){
   begin(structuredClone(r))
   if(!race)return
  }else if(r.live)reconcile(r)
  else race=structuredClone(r)
  if(r.stage==='done'||r.players[me].time){
   if(screen!=='results'||old?.stage!==r.stage||old.host!==r.host||old.players.some((p,i)=>p.time!==r.players[i]?.time||p.left!==r.players[i]?.left))results()
  }
 }
 }catch(e){
 if(id===request&&direct){
  retryDirect=performance.now()+8000
  received=true
  return
 }
 if(id===request)toast(room?'Ansluter igen …':'Kunde inte nå servern. Försök igen.');console.warn(e)}
 finally{
 if(id===request){
  syncing=waiting=false;panel.removeAttribute('aria-busy')
  if(room)schedule(!received?(room.live?150:600):room.stage!=='race'?740:screen==='results'?460:controls.pending()?0:room.live?100:70)
 }
 }
}
function leave(){
 if(room)fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'leave',code:room.code,key}),keepalive:true}).catch(()=>{})
 home()
}
async function handle(a){
 sound.unlock()
 if(waiting&&a!=='sound'&&a!=='cancelResume')return
 if(a==='cancelResume'){leave();return}
 if(a==='install'){
  if(installEvent){
   const event=installEvent;installEvent=null
   await event.prompt()
   return
  }
  modal.innerHTML=circle('close','close','Stäng','close')+
   '<img src="/kart-180.png" class="appicon" alt="Röd dalahäst"><h2>STHLM Kart</h2>'+
   '<p><b>iPhone och iPad</b><br>Öppna spelet i Safari. Tryck på Dela, välj Lägg till på hemskärmen och bekräfta med Lägg till.</p>'+
   '<p><b>Android</b><br>Öppna i Chrome. Tryck på ⋮ och välj Lägg till på startskärmen eller Installera app.</p>'+
   '<p class="small">Öppna spelet från ikonen en gång med internet så att sololäget kan sparas för spel offline.</p>'+
   '<div class="row">'+btn('close','Stäng')+'</div>'
  modal.showModal()
  return
 }
 if(a==='sound'){sound.toggle();nav();return}
 sound.tap()
 if(a==='stick'||a==='arrows'){
  stick=a==='stick'
  try{localStorage.kartSteering=a}catch{}
  for(const button of document.querySelectorAll('.steeringChoice button'))button.setAttribute('aria-pressed',button.dataset.a===a)
  if(race)$('steering').innerHTML=steeringPad()
  return
 }
 if(a.startsWith('look')){
 look=+a.at(-1);$('region').textContent=clothes[look]
 document.querySelectorAll('.avatars button').forEach((el,i)=>{el.classList.toggle('active',i===look);el.setAttribute('aria-pressed',i===look)})
 }else if(a.startsWith('track')){track=+a.at(-1);choose()}
 else if(a==='dice')$('name').value=name=names[Math.floor(Math.random()*names.length)]
 else if(a==='atlas'){
  modal.innerHTML=circle('close','close','Stäng kartan','close')+
   `<div class="atlas"><h2>${roads[track].name}</h2>${courseMap(track,'detail')}<p>${roads[track].len} m per varv · ${roads[track].laps} varv</p>${attribution}</div>`
  modal.showModal()
 }
 else if(a==='help')info()
 else if(a==='close'){modal.close();paused=false;lastFrame=performance.now()}
 else if(a==='exit')info(true)
 else if(a==='leave'||a==='home')leave()
 else if(a==='solo'||a==='host'||a==='join'){
 if(a!=='solo'&&window.navigator?.onLine===false){toast('Du är offline. Välj Kör solo eller anslut till internet.');return}
 save();mode=a;track=0
 if(a==='join'&&invite)net('join',{name,look,code:invite});else if(a==='join')join();else choose()
 }else if(a==='go'){
 if(mode==='solo'){
 me=0
 const others=names.filter(n=>n!==name)
 const ps=[driver(name,look,0),...[1,2,3].map(i=>driver(others[(look+i)%4],(look+i)%4,i,true))]
 ps[0].s=ps[1].s=-7;ps[2].s=ps[3].s=-3
 begin({track,t:-3.5,players:ps,patrol:dispatch(crypto.getRandomValues(new Uint32Array(1))[0])})
 }else if(room)net('again',{track})
 else net('create',{name,look,track})
 }else if(a==='enter')net('join',{name,look,code:$('code').value.trim().toUpperCase()})
 else if(a==='start')net('start')
 else if(a==='share'){
 const text='STHLM Kart · Gå med i rum '+room.code+' på '+location.origin+'/#rum='+room.code
 try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Länk och rumskod kopierade!')}}catch(e){if(e.name!=='AbortError')toast(text)}
 }else if(a==='rematch'){
 modal.close();race=null;hud.hidden=true;document.body.classList.remove('play');nav();choose()
 }
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el)handle(el.dataset.a)})
const keys={ArrowUp:1,KeyW:1,ArrowDown:2,KeyS:2,ArrowLeft:4,KeyA:4,ArrowRight:8,KeyD:8}
const controls=inputs(()=>race?.live&&screen==='race'
 ?frameAt(Math.max(simTime,(performance.now()+offset-room.start)/1000)):null),touchPads=new Map(),input=controls.read
let stickPointer=null
function moveStick(e){
 const pad=$('stick'),rect=pad.getBoundingClientRect()
 const travel=rect.width/2-29
 const x=clamp((e.clientX-rect.left-rect.width/2)/travel,-1,1)
 pad.style.setProperty('--shift',x*travel+'px')
 if(controls.set(e.pointerId,stickInput(x)))changed()
}
function resetStick(){
 if(stickPointer!==null)$('stick')?.style.removeProperty('--shift')
 stickPointer=null
}
function changed(){
 const edge=controls.last()
 if(race?.live&&screen==='race'&&edge)appendInput(race.players[me],edge.at,edge.value)
 for(const button of hud.querySelectorAll('[data-key]'))button.classList.toggle('on',controls.has(+button.dataset.key))
 if(room?.stage==='race'&&screen==='race'&&!syncing)schedule(0)
}
function release(notify=true){
 resetStick();touchPads.clear()
 if(notify){if(controls.release())changed()}
 else controls.reset()
}
window.onblur=()=>release()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){release();sound.stop()}
 else if(room&&!syncing)schedule(0)
})
window.onkeydown=e=>{
 if(!race||modal.open)return
 if(keys[e.code]){e.preventDefault();if(controls.set(e.code,keys[e.code]))changed()}
 if(e.key==='Escape')info(true)
}
window.onkeyup=e=>{if(controls.set(e.code,0))changed()}
hud.onpointerdown=e=>{
 const b=e.target.closest('[data-key]')
 if(b){e.preventDefault();sound.unlock();b.setPointerCapture(e.pointerId)
 if(b.id==='stick'){
  if(stickPointer===null){stickPointer=e.pointerId;moveStick(e)}
  return
 }
 touchPads.set(e.pointerId,{pad:b.closest('.pad'),button:b})
 if(controls.set(e.pointerId,+b.dataset.key))changed()}
}
hud.onpointermove=e=>{
 if(e.pointerId===stickPointer)return moveStick(e)
 const touch=touchPads.get(e.pointerId)
 if(!touch)return
 const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]')
 if(b&&touch.pad.contains(b))touch.button=b
 else if(touch.button){
  // Keep the pedal or arrow down when the thumb slips over its rim.
  const rect=touch.button.getBoundingClientRect()
  if(e.clientX>=rect.left-20&&e.clientX<=rect.right+20&&e.clientY>=rect.top-20&&e.clientY<=rect.bottom+20)return
  touch.button=null
 }
 if(controls.set(e.pointerId,Number(touch.button?.dataset.key)||0))changed()
}
hud.onlostpointercapture=hud.onpointerup=hud.onpointercancel=e=>{
 if(e.pointerId===stickPointer)resetStick()
 touchPads.delete(e.pointerId)
 if(controls.set(e.pointerId,0))changed()
}
// Keep native editing in the name and room fields. Safari can still send
// selection and zoom gestures even when the viewport disallows scaling.
for(const type of ['selectstart','dblclick','gesturestart']){
 document.addEventListener(type,e=>{
  if(!e.target.closest?.('input')&&e.cancelable)e.preventDefault()
 },{passive:false})
}
for(const surface of [hud,$('world')]){
 surface.oncontextmenu=e=>e.preventDefault()
 // Driving uses pointer events, so no synthetic tap is needed here.
 surface.addEventListener('touchend',e=>e.preventDefault(),{passive:false})
}
let frameId,lastMap,preview
function begin(r){
 cancelAnimationFrame(frameId);release(false);race=r;screen='race';renderState=structuredClone(r.players)
 preview={players:r.players.map(()=>({}))}
 modal.close();document.body.classList.add('play');hud.hidden=false;nav()
 hud.innerHTML=`<div id="stats"></div><div id="clock"></div><div id="district"></div><div id="warning" hidden></div><div id="mirror" hidden><span id="chase"></span></div><div id="limit" hidden></div><div id="map">${courseMap(track,'race',race.players,me)}${attribution}</div><div id="count"></div><div id="speed"><b id="kmh"></b> km/h</div><div id="boost" hidden></div>
 ${r.players.map((p,i)=>`<div id="tag${i}" hidden class="tag">${esc(p.name)}</div>`).join('')}
 <div id="controls"><div class="pad" id="steering">${steeringPad()}</div><div class="pad"><button class="brake" data-key="2">Broms</button><button class="gas" data-key="1">Gas</button></div></div>
 <div id="keys">← → Styr &nbsp; ↑ Gas &nbsp; ↓ Broms</div>`
 try{world=scene($('world'),r,me)}catch(err){console.error(err);leave();toast('Kunde inte starta 3D-grafik. Aktivera WebGL i webbläsaren.');return}
 lastCount=null;lastFrame=performance.now();simTime=r.live?r.t:-3.5
 correctionX=correctionS=0;lastMap=-Infinity
 frameId=requestAnimationFrame(frame)
}
function frame(now){
 if(!race||screen==='results')return
 frameId=requestAnimationFrame(frame)
 const dt=Math.max(0,Math.min(.25,(now-lastFrame)/1000));lastFrame=now
 if(paused)return
 const p=race.players[me],road=roads[track]
 if(!race.live){p.input=input();p.queued=[]}
 if(race.live){
  const target=(now+offset-room.start)/1000
  simTime=raceTime(simTime,target,(room.now-room.start)/1000+3,dt)
  const fade=Math.exp(-dt*13)
  correctionX*=fade;correctionS*=fade
 }else if(room)simTime=Math.min((now+offset-room.start)/1000,room.t+.55)
 else simTime+=dt
 advance(race,simTime)
 const view=sampleFrame(race,simTime,preview)
 race.players.forEach((player,i)=>{
 const b=renderState[i],a=view.players[i]
 const k=room&&(!race.live||i!==me)?1-Math.exp(-dt*17):1
 const x=b.x+(a.x-b.x)*k,s=b.s+(a.s-b.s)*k
 Object.assign(b,player,{x,s,heading:a.heading,steer:a.steer,v:a.v,dx:a.dx,slide:a.slide})
 if(race.live&&i===me){
  b.s+=correctionS;b.x+=correctionX
 }
 })
 const {unit,notice}=race.patrol||{}
 const gap=unit?Math.abs(unit.s-p.s):Infinity
 if(now-lastMap>=80){
 lastMap=now
 markerPositions(track,renderState).forEach((v,i)=>{
 const dot=$('dot'+i)
 dot.setAttribute('cx',v.x);dot.setAttribute('cy',v.z);dot.style.display=renderState[i].left?'none':''
 if(i===me)$('bearing').setAttribute('transform',`translate(${v.x} ${v.z}) rotate(${v.h*180/Math.PI})`)
 })
 const dot=$('patrolDot')
 dot.setAttribute('display',unit?'inline':'none')
 if(unit){
  const pos=point(road,unit.s,unit.x)
  dot.setAttribute('cx',pos.x);dot.setAttribute('cy',pos.z)
  if(unit.target===me)$('chase').textContent='POLIS · '+Math.round(gap)+' m'
 }
 }
 world.draw(renderState,dt,now,view.patrol,race.t)
 const bend=approaching(road,p.s,p.v)
 const coast=(p.v*p.v-bend.entry*bend.entry)/34
 const advice=!bend.dir||p.drift||p.time||p.v<7?'':bend.dist<coast-p.v*.12?'Bromsa':
  p.v>bend.entry+1&&bend.dist<coast+p.v*.5?'Släpp gasen':bend.dist<Math.max(11,p.v*.45)&&bend.entry<32?'Sväng':''
 const warning=race.live&&now-lastReply>1650?'Svag anslutning …':p.crash?(p.damage==='water'?'I vattnet!':p.damage==='out'?'Av vägen!':'Krock!'):
  notice?.target===me?notice.message:
  p.off>.12?'Trottoar':!p.drift&&Math.abs(p.slide)>4?'Sladd!':
  advice?(bend.dir<0?'← '+advice:advice+' →'):''
 const label=$('warning')
 label.hidden=!warning
 if(label.textContent!==warning)label.textContent=warning
 const runners=race.players.filter(a=>!a.left||a.time)
 const pos=ranking(runners).indexOf(p)+1
 const intro=showOpening(race.t)
 hud.classList.toggle('intro',intro)
 const place=intro?openingPlaces[track]:district(track,mod(p.s,road.len))
 if($('district').textContent!==place)$('district').textContent=place
 const remaining=Math.ceil(deadline(race)-race.t)
 $('limit').hidden=remaining>(race.track===5?75:45)||remaining<=0||!!p.time
 if(!$('limit').hidden)$('limit').textContent=remaining+' s kvar'
 const stats=`<div><b>${pos}</b>/${runners.length}</div><span>VARV ${clamp(1+Math.floor(p.s/road.len),1,road.laps)}/${road.laps}</span>`
 if($('stats').innerHTML!==stats)$('stats').innerHTML=stats
 $('clock').textContent=time(Math.max(0,p.time||race.t))
 const speed=String(Math.round(p.v*3.6))
 if($('kmh').textContent!==speed)$('kmh').textContent=speed
 const count=race.t<-3?'Redo?':race.t<0?Math.ceil(-race.t):race.t<.8?'Kör!':p.time?'Mål!':''
 if(count!==lastCount){$('count').textContent=count;if(count)sound.beep(count==='Kör!');lastCount=count}
 const boost=$('boost');boost.hidden=!p.drift&&!p.boost
 if(!boost.hidden){
 boost.textContent=p.boost?'Boost!':p.charge>driftReady?'Släpp styrningen!':'Drift '+Math.round(p.charge/driftReady*100)+' %'
 boost.style.color=p.charge>driftReady||p.boost?'#ffda25':'#82e7ff'
 }
 sound.drive(p,unit?Math.max(0,1-gap/85):0)
 if(!room&&(p.time||race.t+tick>deadline(race)+1e-8))results()
}
let saved
try{saved=JSON.parse(sessionStorage.getItem('kart-room'))}catch{}
if(window.navigator?.onLine!==false&&saved?.code&&saved.key&&(!invite||invite===saved.code)){
 room={code:saved.code};key=saved.key;mode='host';screen='resume'
 panel.innerHTML='<h2>Ansluter igen …</h2><div class="row">'+btn('cancelResume','Till menyn','back')+'</div>'
 net('sync')
}else home()
