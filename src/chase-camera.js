import {angleDiff,clamp} from './physics.js'
import {widthAt} from './streets.js'
import {drivingPoint} from './drive-line.js'

// Interpolate between the narrower widths at each boundary of this metre.
// An abrupt change in kerb width must not shift the camera in one frame.
function clearance(road,s){
 const i=Math.round(s),f=s-i+.5,w=widthAt(road,i)
 return (1-f)*Math.min(w,widthAt(road,i-1))+f*Math.min(w,widthAt(road,i+1))
}

export function chaseCamera(road,camera,reduce=false){
 let viewSpeed=0,kick=0,roll=0,heading,prevS,arm,radius,zoom
 return function followKart(self,dt,now){
  const aspect=camera.aspect
  const close=road.k===1?Math.max(0,Math.min(1,((self.s+road.len)%road.len-750)/32,(1158-(self.s+road.len)%road.len)/32)):0
  const limit=Math.max(7.3,clearance(road,self.s))
  const follow=clamp(self.x,-limit,limit)*(1-.84*close)
  const at=drivingPoint(road,self.s,follow)
  // Look along the exit, with a damped view independent of the kart's tail.
  const reset=prevS===undefined||Math.abs(self.s-prevS)>16
  prevS=self.s
  const mix=rate=>reset?1:1-Math.exp(-dt*rate)
  viewSpeed+=(self.v-viewSpeed)*mix(7)
  kick+=((self.boost&&!reduce?1:0)-kick)*mix(self.boost?13:5)
  const next=drivingPoint(road,self.s+5+viewSpeed*.32)
  const line=drivingPoint(road,self.s)
  const bearing=Math.atan2(next.x-line.x,line.z-next.z)
  const aim=at.h+.65*angleDiff(bearing,at.h)+.22*(self.heading||0)
  const change=reset?0:angleDiff(aim,heading)*mix(13)
  heading=reset?aim:heading+change
  const dist=(aspect<1?5.54:4.76)+viewSpeed*.012-1.42*close
  // Bound the chase camera to the roadway, even on a tight inside turn.
  const width=clearance(road,self.s-dist)
  const bound=width*.61
  const cam=drivingPoint(road,self.s-dist,Math.max(-bound,Math.min(bound,follow*.68)))
  // Smooth the camera arm around the kart. Damp distance separately
  // to avoid a sudden zoom on the inside of a corner.
  const trail=Math.atan2(at.x-cam.x,cam.z-at.z)
  const desired=trail+.53*angleDiff(heading,trail)
  arm=reset?desired:arm+angleDiff(desired,arm)*mix(16)
  const length=clamp(Math.hypot(cam.x-at.x,cam.z-at.z),dist-.85,dist+.55)
  radius=reset?length:radius+(length-radius)*mix(8)
  // The trailing point is at most 61% across the road. Ease into the
  // remaining clearance so a wall cannot cut between the kart and camera.
  const dx=at.x-radius*Math.sin(arm)-cam.x,dz=at.z+radius*Math.cos(arm)-cam.z
  const u=Math.hypot(dx,dz)/(.39*width)
  const limitArm=u<=.7?1:(1-.09/(u-.4))/u
  const cx=cam.x+dx*limitArm,cz=cam.z+dz*limitArm
  const span=Math.hypot(cx-at.x,cz-at.z)
  const y=Math.max(at.y+2.21-at.slope*2-.48*close,cam.y+1.57-.4*close)
  camera.position.set(cx,y,cz)
  const targetZoom=(reduce?3:viewSpeed*.16+kick*5)+Math.max(0,4.6-span)*6
  zoom=reset?targetZoom:zoom+(targetZoom-zoom)*mix(10)
  camera.fov=(aspect<1?71:57)+zoom
  // Leave room for the kart at the edge of a narrow portrait view.
  const framing=clamp(aspect,.4,1)
  const ahead=Math.min(3.2,span*.61)*framing
  camera.lookAt(at.x+ahead*Math.sin(heading)-follow*.13*framing*Math.cos(heading),at.y+1.01+at.slope*ahead-.17*close,at.z-ahead*Math.cos(heading)-follow*.13*framing*Math.sin(heading))
  roll+=(clamp(-.026*self.steer+self.slide*.0016,-.052,.052)-roll)*mix(9)
  if(!reduce)camera.rotateZ(roll)
  if(!reduce&&self.hit>.12)camera.position.y+=Math.sin(now*.095)*self.hit*.31
  return {at,reset,turning:Math.abs(change)>.6*dt}
 }
}
