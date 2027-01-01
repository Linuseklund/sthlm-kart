// Decide before mutating local state. A results poll must not undo the host's track choice.
export function route(screen,previous,next,race){
 if(screen==='tracks'&&next.stage==='done'&&next.host===next.me&&previous?.round===next.round)return 'choose'
 if(next.stage==='lobby')return 'lobby'
 if(!race||race.round!==next.round||race.me!==next.me||race.players.length!==next.players.length)return 'restart'
 return 'update'
}
export function inputs(stamp=()=>null){
 const held=new Map(),edges=[]
 let value=0,serial=0,sent=0
 function set(key,bit){
  if(bit)held.set(key,bit)
  else held.delete(key)
  let next=0
  for(const bit of held.values())next|=bit
  if(next===value)return false
  value=next
  // Sample the latest magnitude without queuing a delay for every pixel.
  const prev=edges.at(-1),at=stamp()
  if(prev&&prev.seq>sent&&(at===null||prev.at===at)&&(prev.value&15)===(value&15)){prev.value=value;prev.seq=++serial}
  else edges.push({at,seq:++serial,time:performance.now(),value})
  if(at===null&&edges.length>8)edges.shift()
  if(edges.length>24){
   // Thin only the interior of a smooth joystick motion first. Preserve
   // throttle edges, changes in direction and the duration of a turn.
   let drop=0,best=Infinity
   for(let i=1;i<edges.length-1;i++){
    const a=edges[i-1],b=edges[i],c=edges[i+1]
    if(((a.value^b.value)|(b.value^c.value))&15)continue
    const cost=c.at-a.at+Math.abs(steering(a.value)+steering(c.value)-2*steering(b.value))*8
    if(cost<best){best=cost;drop=i}
   }
   edges.splice(drop,1)
  }
  return true
 }
 return {set,read:()=>value,has:bit=>[...held.values()].includes(bit),reset(){held.clear();value=0;edges.length=0},
 release(){held.clear();return set(-1,0)},
 history:()=>edges.map(e=>[e.at,e.value,e.seq]),
 last:()=>edges.at(-1),
 packet(){
  sent=serial
  const frame=stamp()
  if(frame!==null)return {serial,input:value,frame,changes:this.history()}
  return {serial,input:value,changes:edges.map(e=>[Math.round(e.time-edges[0].time),e.value])}
 },
 ack(seq){while(edges.length&&edges[0].seq<=seq)edges.shift()},
 pending:()=>edges.length>0}
}

// Low four bits stay compatible with digital buttons. Extra bits encode
// one of 31 levels of steering magnitude, with a quiet zone at the centre.
export const inputMask=0x1ff
export function stickInput(x){
 const level=Math.round(31*Math.min(1,Math.max(0,(Math.abs(x)-.09)/.91))**1.25)
 return level?(level<<4)|(x<0?4:8):0
}
export function steering(input){
 const direction=Number(!!(input&8))-Number(!!(input&4))
 return direction*(((input>>4)&31)||31)/31
}
