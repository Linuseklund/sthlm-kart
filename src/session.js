// Decide before mutating local state. A results poll must not undo the host's track choice.
export function route(screen,previous,next,race){
 if(screen==='tracks'&&next.stage==='done'&&next.host===next.me&&previous?.round===next.round)return 'choose'
 if(next.stage==='lobby')return 'lobby'
 if(!race||race.round!==next.round||race.me!==next.me||race.players.length!==next.players.length)return 'restart'
 return 'update'
}
export function inputs(){
 const held=new Map(),edges=[]
 let value=0,serial=0
 function set(key,bit){
  if(bit)held.set(key,bit)
  else held.delete(key)
  let next=0
  for(const bit of held.values())next|=bit
  if(next===value)return false
  value=next
  edges.push({seq:++serial,time:performance.now(),value})
  if(edges.length>8)edges.shift()
  return true
 }
 return {set,read:()=>value,has:bit=>[...held.values()].includes(bit),reset(){held.clear();value=0;edges.length=0},
 release(){held.clear();return set(-1,0)},
 packet(){return {serial,input:value,changes:edges.map(e=>[Math.round(e.time-edges[0].time),e.value])}},
 ack(seq){while(edges.length&&edges[0].seq<=seq)edges.shift()},
 pending:()=>edges.length>0}
}
