let ctx,engine,volume,prev=false
function unlock(){
 if(!sound.enabled||!window.AudioContext)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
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
 stop(){if(engine){engine.stop();engine=null}},
 drive(p){
 if(!this.enabled||!ctx)return
 if(!engine){
 engine=ctx.createOscillator();volume=ctx.createGain()
 engine.type='triangle';engine.connect(volume);volume.connect(ctx.destination);engine.start()
 }
 engine.frequency.setTargetAtTime(38+p.v*3+(p.boost?35:0),ctx.currentTime,.04)
 volume.gain.value=.018+p.v*.0015
 if(p.hit&&!prev)tone(85,.14,'sawtooth',.09)
 prev=p.hit
 }}
