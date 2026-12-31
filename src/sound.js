let ctx,engine,volume,prev=false
const clips=['police','tires'].map(name=>({name}))
function play(clip,level){
 if(!clip.buffer)return
 if(!clip.source){
  if(!level)return
  clip.source=ctx.createBufferSource()
  clip.source.buffer=clip.buffer
  clip.source.loop=true
  clip.volume=ctx.createGain()
  clip.volume.gain.value=0
  clip.source.connect(clip.volume)
  clip.volume.connect(ctx.destination)
  clip.source.start()
 }
 clip.volume.gain.setTargetAtTime(level,ctx.currentTime,.065)
}
function unlock(){
 if(!sound.enabled||!window.AudioContext)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
 for(const clip of clips)if(!clip.loading){
  clip.loading=fetch('/'+clip.name+'.mp3')
   .then(r=>r.arrayBuffer()).then(raw=>ctx.decodeAudioData(raw))
   .then(buffer=>clip.buffer=buffer).catch(()=>clip.loading=null)
 }
}
function tone(hz,len,type='sine',gain=.08){
 if(!ctx||!sound.enabled)return
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
 o.type=type;o.frequency.value=hz;o.connect(v);v.connect(ctx.destination)
 v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.start();o.stop(t+len)
}
export const sound={enabled:true,unlock,toggle(){this.enabled=!this.enabled;unlock();this.enabled?this.tap():this.stop()},
 tap(){tone(510,.075)},beep(go){tone(go?930:530,go?.54:.17,'triangle',.23)},
 stop(){
  if(engine){engine.stop();engine=null}
  for(const clip of clips)if(clip.source){
   clip.source.stop();clip.source=null;clip.volume.disconnect()
  }
 },
 drive(p,proximity=0){
 if(!this.enabled||!ctx)return
 if(!engine){
 engine=ctx.createOscillator();volume=ctx.createGain()
 engine.type='triangle';engine.connect(volume);volume.connect(ctx.destination);engine.start()
 }
 engine.frequency.setTargetAtTime(38+p.v*3+(p.boost?35:0),ctx.currentTime,.04)
 volume.gain.value=.018+p.v*.0015
 if(p.hit&&!prev)tone(85,.14,'sawtooth',.09)
 play(clips[0],proximity*.32)
 play(clips[1],p.v>7&&(p.drift||Math.abs(p.slide)>4||p.input&2)?Math.min(.26,p.v*.006):0)
 prev=p.hit
 }}
