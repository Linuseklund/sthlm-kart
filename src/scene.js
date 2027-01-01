import {resolution} from './resolution.js'
import {cafe,spectator,stureTerrace} from './summer.js'
import {crowns,distantGroves} from './foliage.js'
import {wheels} from './wheels.js'
import {furniture,kerbTrees} from './furniture.js'
import * as T from 'three'
import {daylight,vehicleShade,sky} from './light.js'
import {frontage} from './details.js'
import {cityData} from './cartography.js'
import {buildings,foundations,skyline} from './city.js'
import {streetscape} from './architecture.js'
import {policeCar,vehicle} from './motors.js'
import {streetAt} from './streets.js'
import {cityView,showOpening} from './places.js'
import {stockholm,districts} from './stockholm.js'
import {point,roads,angleDiff,colors,clamp,driftReady} from './physics.js'
let renderer,previous
const PI=Math.PI,TAU=2*PI
const v=(x,y,z)=>new T.Vector3(x,y,z)
const white=0xfff8dd,black=0x182137,red=0xe62927,yellow=0xffc526,blue=0x056ecc
const shapes={box:new T.BoxGeometry(),ball:new T.DodecahedronGeometry(.5),round:new T.SphereGeometry(.5,12,8),tube:new T.CylinderGeometry(.5,.5,1,12),cone:new T.CylinderGeometry(.03,.5,1,8),roof:new T.CylinderGeometry(.32,.54,1,4,1,false,Math.PI/4),cap:new T.CylinderGeometry(.5,.27,1,24)}
const matte=new T.MeshLambertMaterial({flatShading:true})
const gloss=new T.MeshPhongMaterial({shininess:27,specular:0x44424a,flatShading:true})
function batch(parent,cast=true,split=false,material=cast?matte:gloss){
 const groups={},temp=new T.Object3D(),frame=new T.Matrix4(),euler=new T.Euler(),quat=new T.Quaternion()
 function origin(x=0,y=0,z=0,ry=0,rx=0,scale=1){
 frame.compose(v(x,y,z),quat.setFromEuler(euler.set(rx,ry,0,'YXZ')),v(scale,scale,scale))
 }
 function shape(key,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
 temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix()
 const m=temp.matrix.clone().premultiply(frame)
 const span=typeof split==='number'?split:156
 // Group each prop by its anchor so every part disappears together.
 const anchor=typeof split==='number'?frame:m
 const tile=split?':'+Math.floor(anchor.elements[12]/span)+':'+Math.floor(anchor.elements[14]/span):''
 ;(groups[key+tile]??=[]).push([m,new T.Color(c)])
 }
 function add(){
 for(const [key,items] of Object.entries(groups)){
 const mesh=new T.InstancedMesh(shapes[key.split(':')[0]],material,items.length)
 items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 if(typeof split==='number'){
  const [,x,z]=key.split(':')
  mesh.userData.cell=[(+x+.5)*split,(+z+.5)*split]
 }
 mesh.castShadow=cast;mesh.receiveShadow=true;parent.add(mesh)
 }
 }
 return {origin,add,box:shape.bind(null,'box'),ball:shape.bind(null,'ball'),cyl:shape.bind(null,'tube'),round:shape.bind(null,'round'),cone:shape.bind(null,'cone'),cap:shape.bind(null,'cap'),roof:shape.bind(null,'roof')}
}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function sign(parent,str,w,h,pos,angle=0,bg='#113377'){
 const street=bg==='#1c4784'
 const map=texture(512,112,(c,x,y)=>{
 if(street){
  c.fillStyle='#fffcf0';c.fillRect(0,0,x,y)
  c.strokeStyle='#182132';c.lineWidth=7;c.strokeRect(4,4,x-8,y-8)
  c.font='bold 72px sans-serif';c.textAlign='center';c.fillStyle='#182132'
  c.fillText(str,x/2,80,x-38)
  return
 }
 c.scale(x/768,y/144);x=768;y=144
 c.fillStyle=bg;c.fillRect(0,0,x,y);c.strokeStyle='#fff4c9';c.lineWidth=4;c.strokeRect(4,4,x-8,y-8)
 if(str.startsWith('❯')||str.startsWith('❮')){
  const direction=str.startsWith('❯')?1:-1
  c.lineWidth=28;c.strokeStyle='#fff'
  for(const u of [186,384,582]){
   c.beginPath();c.moveTo(u-50*direction,17);c.lineTo(u+50*direction,72);c.lineTo(u-50*direction,127);c.stroke()
  }
  return
 }
 c.fillStyle='white';c.font='bold 95px sans-serif';c.textAlign='center';c.fillText(str,x/2,106,x-60)
 })
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 m.position.copy(pos);m.rotation.y=angle;parent.add(m)
 return m
}
function kart(parent,i,number){
 const car=new T.Group();parent.add(car)
 const {box,ball,cyl,round,add}=batch(car,false)
 const color=colors[i],skin=i===2?0xa35d39:0xffbb88,hair=[0xffb52c,0x572a19,0x24171f,0xc95015][i]
 vehicleShade(car)
 box(black,0,.38,0,1.8,.32,2.77)
 round(color,0,.64,-.12,2.12,.84,3.05)
 box(color,0,.72,1.13,1.65,.55,.49)
 box(yellow,0,.77,1.391,1.65,.09,.03)
 box(black,0,.44,1.42,1.83,.18,.15)
 box(0x252535,0,1,.43,1.13,.77,.3)
 for(const s of [-1,1]){
 // Tubular chassis, coiled rear springs and heat-stained exhaust collars.
 box(0x414759,s*.76,.37,.11,.14,.12,2.52)
 cyl(0xbbc5c6,s*.82,.76,1.18,.084,.6,.084)
 for(let n=0;n<6;n++)cyl(n%2?0xf9b32a:0xcf6515,s*.82,.59+n*.065,1.18,.18,.037,.18)
 for(let n=0;n<3;n++)cyl([0x3c4656,0xc0ad8e,0x6e88a4][n],s*.67,.51,1.41+n*.11,.36,.065,.36,0,PI/2)
 box(color,s*1.01,.67,0,.48,.42,.99)
 box(white,s*1.01,.77,0,.5,.073,1.02)
 box(0x5c6281,s*.63,1.04,1.03,.105,.55,.13)
 cyl(0x99a6ba,s*.67,.51,1.47,.31,.4,.31,0,PI/2)
 cyl(black,s*.67,.51,1.68,.22,.02,.22,0,PI/2)
 box(0x15182b,s*.51,.85,1.39,.42,.21,.076)
 box(0xff3527,s*.51,.85,1.43,.34,.145,.05)
 box(0xffd995,s*.51,.86,1.459,.19,.076,.02)
 }
 box(color,0,1.31,1.04,2.3,.15,.46,0,.12)
 box(yellow,0,1.31,1.282,2.27,.048,.03)
 for(const side of [-1,1]){
  box(color,side*1.14,1.33,1.05,.067,.34,.54,0,.12)
  box(white,side*1.144,1.34,1.33,.069,.083,.05)
  for(const a of [-1,1])box(0xffdf8a,side*.51+a*.135,.85,1.43,.04,.11,.025)
  for(let n=0;n<3;n++)box(0x151623,side*.37,.59+n*.053,1.397,.24,.028,.034)
 }
 // Race roundel on the spoiler. Numbers identify players even in matching outfits.
 for(const d of [-1,1]){
  for(let j=0;j<3;j++)box(j===1?white:yellow,d*(.86-j*.085),1.405,1.043,.05,.024,.44,.28*d,.12)
  cyl(0xd7e9ed,d*1.14,1.334,1.05,.12,.02,.12,0,0,PI/2)
 }
 const numberMap=texture(128,128,c=>{
  c.fillStyle='#122140';c.fillRect(0,0,128,128)
  c.beginPath();c.arc(64,64,58,0,TAU);c.fillStyle='#fff4d7';c.fill()
  c.font='italic 900 106px sans-serif';c.textAlign='center';c.fillStyle='#14223f';c.fillText(String(number),61,103)
 })
 const plate=new T.Mesh(new T.CircleGeometry(.253,24),new T.MeshBasicMaterial({map:numberMap}))
 plate.position.set(0,1.295,1.354);plate.rotation.x=-.19;car.add(plate)
 box(white,0,.83,1.41,.4,.26,.04)
 box(blue,0,.83,1.44,.38,.236,.02)
 box(yellow,-.04,.83,1.46,.06,.24,.02);box(yellow,0,.83,1.46,.38,.058,.02)
 // Embroidered waistcoat, gathered linen sleeves and hands.
 round(color,0,1.4,0,1.04,1.19,.88)
 cyl(white,0,1.83,0,.89,.16,.82)
 for(const s of [-1,1]){
 round(white,s*.58,1.52,-.17,.54,.56,.63)
 round(white,s*.58,1.35,-.49,.4,.42,.62)
 ball(black,s*.48,1.4,-.78,.37,.36,.33)
 box(yellow,s*.3,1.56,.36,.07,.45,.064,0,0,-s*.2)
 }
 for(let j=0;j<6;j++)ball(white,.108*Math.cos(j*TAU/6),1.58+.105*Math.sin(j*TAU/6),.432,.12,.12,.075)
 ball(yellow,0,1.58,.46,.12,.12,.09)
 round(skin,0,2.35,-.09,1.58,1.56,1.56)
 round(hair,0,2.52,.087,1.69,1.55,1.59)
 // Overlapping locks, woven hair ribbons and hand-stitched cap bands.
 const high=[0xffd75a,0x73432a,0x493237,0xef7539][i]
 for(let j=-5;j<=5;j++){
  const a=j*.245
  round(j%3?hair:high,.696*Math.sin(a),2.37+.065*Math.cos(j*2.7),.086+.69*Math.cos(a),.271,.85,.251,0,0,.24*Math.sin(j))
 }
 if(i===1||i===3){
  for(let j=0;j<24;j++){
   const a=j*TAU/24,r=i===1?.801:.948
   box(j%2?yellow:white,r*Math.sin(a),i===1?3.04:2.84,r*Math.cos(a),.078,.078,.023,a,0,.785)
  }
 }
 for(const s of [-1,1]){
 round(skin,s*.748,2.32,-.12,.24,.37,.22)
 round(black,s*.3,2.32,-.81,.16,.22,.088)
 round(white,s*.31,2.36,-.85,.055,.06,.029)
 round(0xf18364,s*.48,2.16,-.68,.22,.095,.1)
 }
 round(skin,0,2.17,-.87,.2,.17,.14)
 if(i===0||i===2){
 for(const s of [-1,1]){
 for(let j=0;j<6;j++)ball(hair,s*(.63+.055*Math.sin(j*2.7)),2.29-j*.135,.36+j*.071,.41-j*.032,.37,.4-j*.031)
 ball(color,s*.64,1.68,.76,.31,.19,.27)
 for(const d of [-1,1]){
  ball(color,s*.64+d*.119,1.72,.88,.205,.157,.119)
  box(color,s*.64+d*.07,1.57,.855,.08,.23,.053,0,0,d*.28)
 }
 ball(yellow,s*.64,1.72,.949,.102,.107,.079)
 }
 }
 if(i===0){
 for(let j=0;j<18;j++){
 const a=j*TAU/18,x=.824*Math.cos(a),z=.824*Math.sin(a)
 ball(0x337834,x,2.76,z,.4,.3,.38)
 for(let k=0;k<5;k++){
 const dx=Math.cos(k*TAU/5)*.117
 ball([red,white,0xff6224,white][j%4],x*1.1+dx*Math.sin(a),2.82+.115*Math.sin(k*TAU/5),z*1.1-dx*Math.cos(a),.19,.19,.18)
 }
 ball(yellow,x*1.19,2.82,z*1.19,.165,.165,.17)
 }
 }else if(i===1){
 cyl(black,0,2.91,0,2.36,.108,2.36)
 cyl(black,0,3.18,0,1.55,.59,1.55)
 cyl(blue,0,3.06,0,1.59,.18,1.59);cyl(yellow,0,3.09,0,1.6,.05,1.6)
 }else if(i===2){
 round(white,0,2.92,.17,1.88,1.24,1.8)
 for(let j=0;j<18;j++)ball(white,.88*Math.cos(j*TAU/18),2.65,.88*Math.sin(j*TAU/18)+.16,.33,.32,.34)
 box(color,0,2.59,.98,.69,.32,.1)
 for(let j=-2;j<=2;j++)box(j%2?red:yellow,j*.119,2.59,1.044,.088,.088,.029,0,0,.785)
 }else{
 round(red,0,3,.06,1.82,1.12,1.78);cyl(red,0,2.78,0,1.89,.33,1.87);cyl(yellow,0,2.76,0,1.9,.05,1.89)
 ball(red,0,3.47,.31,.51,.44,.49)
 }
 add()
 const flames=[],stops=new T.Group()
 car.add(stops)
 for(const s of [-1,1]){
 const flame=new T.Mesh(new T.ConeGeometry(.15,1,6),new T.MeshBasicMaterial({color:0x5ffbff}))
 flame.rotation.x=PI/2;flame.position.set(s*.67,.51,2.1);car.add(flame);flames.push(flame)
 const light=new T.Mesh(new T.BoxGeometry(.37,.16,.036),new T.MeshBasicMaterial({color:0xff2614}))
 light.position.set(s*.51,.85,1.488)
 stops.add(light)
 }
 return {car,flames,stops,slip:0,rollWheels:wheels(car)}
}
function city(parent,r,k,live){
 const span=live?88:0
 const canopy=crowns(parent,texture,span)
 const {box,cyl,cone,roof,cap,ball,round,origin,add}=batch(parent,true,span||true)
 const iron=0x21334a,copper=0x367a71,cream=0xffebc3
 const palette=[[0xffdda2,0xf5c789,0xd99570,0xffdfa8,0xf2e5b7],[0xf5bb50,0xe98954,0xffd477,0xd95634,0xeeb671],[0xd68566,0xe3aa54,0xffbc8c,0xdc6746,0xffdf8d],[0xffe6c6,0xe2c688,0xe5bb8f,0xffd580],[0xe2a687,0xffddaa,0xe8c08f,0xdd8851,0xc3cfb2],[0xe2a266,0xe1cfb9,0xa95d46,0xffcf9a]][k]
 function place(s,x=0,angle=0,slope=false,lift=0){
 const p=point(r,s,x);localFrame={...p,yaw:-p.h+angle};origin(p.x,p.y+lift,p.z,-p.h+angle,slope?p.slope:0);return p
 }
 function localSign(str,w,h,x,y,z,bg){
 const m=localFrame
 const panel=sign(parent,str,w,h,v(x,y,z).applyAxisAngle(v(0,1,0),m.yaw).add(v(m.x,m.y,m.z)),m.yaw,bg)
 if(live)panel.userData.cell=[m.x,m.z].map(a=>(Math.floor(a/span)+.5)*span)
 }
 let localFrame
 function tree(){
  cyl(0x694534,0,2.77,0,.53,6.12,.53)
  cyl(0x524134,0,.22,0,.72,.68,.72)
  for(let j=0;j<6;j++){
   const a=j*2.4
   box(j%2?0x735140:0x58402f,Math.sin(a)*.95,5.55+j*.14,Math.cos(a)*.95,.22,3.54,.22,a,.66)
  }
  ball(0x3c682e,0,8.35,0,5.3,4.9,5.3)
  canopy.place(localFrame.x,localFrame.y,localFrame.z)
 }
 function flag(x,y,z){
 cyl(cream,x,y+3,z,.105,6.3,.105)
 box(blue,x+1.3,y+5.25,z,2.6,1.64,.09)
 box(yellow,x+.94,y+5.25,z,.33,1.65,.109);box(yellow,x+1.3,y+5.25,z,2.61,.33,.11)
 }
 const kit={box,ball,cyl,cone,cap,roof,place,sign:localSign,flag,tree,round,
  origin(x,y,z,yaw=0,scale=1){localFrame={x,y,z,yaw};origin(x,y,z,yaw,0,scale)}}
 buildings(parent,k,palette,texture,frontage(r,kit))
 const horizon=batch(parent,false,false,skyline())
 for(const [x,z,w,d,h,angle] of cityData[k].distant){
  horizon.origin(x,0,z,angle/100)
  horizon.box(palette[Math.abs(x)%palette.length],0,h/2-.4,0,w,h,d)
  horizon.box(0x454451,0,h,0,w,2,d)
 }
 horizon.add()
 if(k===5){
  const parks=batch(parent,false,live,matte)
  distantGroves(r,cityData[k].parks,parks)
  parks.add()
 }
 stockholm(k,kit)
 if(k===0)stureTerrace(kit)
 for(const [x,z] of kerbTrees(r,cityData[k].trees)){kit.origin(x,-.3,z);tree()}
 function clearKerb(s,x){
   const a=r.street[s]
   if(Math.abs(x)>a[x<0?'left':'right'].x+.75)return false
   const mast=point(r,s,x)
   for(let j=-36;j<=36;j++){
    const p=r.samples[(s+j+r.len)%r.len]
    if(Math.hypot(mast.x-p.x,mast.z-p.z)<streetAt(r,s+j).width+1.23)return false
   }
   return true
  }
 for(const [s,name] of districts[k]){
  const a=r.street[s]
  if(a.tunnel||a.narrow||a.bridge&&s!==0)continue
  const side=a.right.x>a.left.x?1:-1
  const offset=[side,-side].flatMap(d=>[1.6,2.7].map(b=>d*(a.width+b))).find(x=>clearKerb(s,x))
  if(offset===undefined)continue
  place(s,offset,-Math.sign(offset)*.41)
  cyl(iron,0,2,0,.14,4,.14)
  localSign(name,Math.max(3.8,name.length*.38),.86,0,3.64,.15,'#1c4784')
 }
 for(const {type,s,x} of r.blocks){
  const side=Math.sign(x)
  if(type==='cafe'){
   place(s,x);cafe(kit,Math.floor(s/48))
  }else if(type==='crowd'){
   place(s,x)
   for(let j=-1;j<=1;j++)spectator(kit,Math.floor(s/48)+j,0,j*1.22,side)
  }else if(type==='bench'||type==='planter'||type==='cycle'){
   place(s,x);furniture(type,side,kit)
  }else if(type==='tree'){
   place(s,x);tree()
  }else if(type==='parked'){
   place(s,x,side<0?PI:0,true,.12)
   vehicle({box,cyl},[0x4a6584,0xe8e5e0,0x5e616a,0x843d31,0x213451,0xa9bbc0][(Math.floor(s/72)+2+side)%6])
  }else if(type==='lamp'){
   place(s,x)
   cyl(iron,0,2.86,0,.127,5.72,.127);cyl(iron,0,.56,0,.35,1.12,.35)
   ball(0xffefb5,0,5.76,0,.7,1,.7);cone(iron,0,6.26,0,.96,.46,.96)
   if(s%70===0&&side<0&&!r.street[s].quay)flag(0,.71,0)
  }
 }
 canopy.finish()
 // Cast-iron manhole covers and inset street drains.
 for(let s=24;s<r.len-8;s+=93){
  const a=r.street[s]
  if(a.width<4||a.bridge||a.tunnel||a.narrow||Math.abs(r.samples[s].turn)>.04)continue
  place(s,s%2?1.14:-1.14,0,true)
  cyl(0x252731,0,.014,0,.86,.025,.86)
  cyl(0x68676a,0,.031,0,.74,.018,.74)
  for(let j=-2;j<=2;j++)box(0x2d303a,0,.044,j*.105,.54-Math.abs(j)*.06,.01,.04)
 }
 // Ground the street furniture with a single batched contact layer.
 const contacts=r.blocks.filter(b=>b.type!=='tram'&&b.type!=='post')
 const soft=texture(64,64,c=>{
  const g=c.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#090e1ac9');g.addColorStop(.52,'#0e122452');g.addColorStop(1,'#10142c00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const layer=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),contacts.length)
 layer.userData.ownGeometry=true
 const stamp=new T.Object3D()
 contacts.forEach(({type,s,x},i)=>{
  const p=point(r,s,x),width=type==='lamp'?1.6:type==='tree'?3.4:type==='parked'?4.7:type==='cafe'?3.6:2.1
  stamp.position.set(p.x,p.y+(r.street[s].junction!==undefined ? .038 : .17),p.z)
  stamp.rotation.set(p.slope-PI/2,-p.h,0,'YXZ')
  stamp.scale.set(width,type==='parked'?7.7:type==='lamp'?width:4.1,1)
  stamp.updateMatrix();layer.setMatrixAt(i,stamp.matrix)
 })
 parent.add(layer)
 // Signals are mapped to their junctions. Move the mast to the kerb.
 for(const s of r.data.signals){
  const a=r.street[s]
  if(a.tunnel||a.narrow||a.bridge)continue
  const preferred=a.left.x>a.right.x?-1:1
  const x=[preferred,-preferred].flatMap(d=>[1.55,2.7].map(b=>d*(a.width+b))).find(x=>clearKerb(s,x))
  if(x===undefined)continue
  place(s,x)
  cyl(iron,0,1.93,0,.115,3.82,.115)
  box(iron,0,3.79,0,.62,1.62,.45)
  for(let j=0;j<3;j++){
   cyl([0x521e23,0x704418,0x00e79b][j],0,4.27-j*.49,.246,.4,.065,.4,0,Math.PI/2)
   box(iron,0,4.49-j*.49,.31,.49,.055,.34)
  }
 }
 // The chevrons mark the exit from the tighter mapped turns.
 for(let s=20;s<r.len-20;s+=5){
  const a=r.street[s],turn=r.samples[s].turn
  if(a.narrow||a.tunnel||Math.abs(turn)<.049)continue
  const offset=-Math.sign(turn)*(a.width+2.55)
  if(!clearKerb(s,offset))continue
  place(s,offset)
  cyl(iron,0,1.71,0,.15,3.42,.15)
  localSign(turn>0?'❯ ❯':'❮ ❮',3.3,1.5,0,3.1,.15,'#1551a1')
  s+=19
 }
 // Stockholm-style streetlights suspended from cross wires.
 for(let i=0;i<r.len;i+=44){
  if(r.street[i].bridge||r.street[i].narrow||r.street[i].tunnel||i===0||k===0&&Math.abs(i-173)<44)continue
  place(i)
  for(const s of [-1,1]){
   box(iron,s*7.7,8.32,0,15.46,.04,.04,0,0,.049*s)
   const pole=s*(r.street[i].width+2.18)
   if(clearKerb(i,pole))cyl(iron,pole,4.3,0,.087,8.6,.087)
  }
  cone(iron,0,7.88,0,1.24,.31,1.24)
  cyl(0xfff1b6,0,7.71,0,1.05,.14,1.05)
 }
 // Paired flagstaffs mark the finish but leave the skyline open.
 place(0)
 for(const side of [-1,1]){
  if(!r.street[0].bridge)cyl(iron,side*r.finishOffset,side<0?3.35:.57,0,.18,side<0?6.7:1.14,.18)
  if(side<0)flag(side*r.finishOffset,1.82,0)
 }
 add()
}
export function scene(canvas,r,me){
 if(!renderer){
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 }
 if(previous)previous()
 const root=new T.Scene(),road=roads[r.track],live=!!r.round||!!r.live
 root.background=new T.Color(0x90dafa)
 const camera=new T.PerspectiveCamera(59,1,.15,live?(r.track===5?425:255):r.track===5?1000:570)
 const {sun,direction,focus}=daylight(root,road,r.track,live)
 const dome=sky(root,direction),ripples=foundations(root,r.track,texture)
 streetscape(root,road,r.track,texture)
 // Only the road, sky, lights and vehicles need to be drawn twice in a chase.
 if(live)for(const obj of root.children)obj.layers.enable(1)
 city(root,road,r.track,live)
 const tiles=root.children.filter(obj=>obj.userData.cell)
 const lastCull=v(Infinity,0,Infinity)
 renderer.shadowMap.needsUpdate=true
 const cars=r.players.map(p=>kart(root,p.look,p.i+1))
 const police=policeCar(root,batch,vehicleShade,sign)
 const mirror=new T.PerspectiveCamera(29,3.5,.16,110)
 if(live){
  mirror.layers.set(1)
  for(const {car} of [...cars,police])car.traverse(obj=>{
   if(obj.isPointLight)obj.layers.disableAll()
   else obj.layers.enable(1)
  })
 }
 const mirrorBox=document.getElementById('mirror')
 let mirrorRect
 const skidMarks=new T.InstancedMesh(new T.PlaneGeometry(.21,1.3),new T.MeshBasicMaterial({color:0x151721,transparent:true,opacity:.58,depthWrite:false}),180)
 skidMarks.count=0;skidMarks.frustumCulled=false;root.add(skidMarks)
 const print=new T.Object3D()
 const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 let rubber=0,lastSkid=-1,viewSpeed=0,kick=0,roll=0,heading,prevS
 const particles=Array.from({length:36},()=>{
 const m=new T.Mesh(new T.OctahedronGeometry(.11),new T.MeshBasicMaterial({color:yellow}));root.add(m);m.visible=false;return m
 })
 const pixelRatio=resolution(live)
 let index=0,aspect,dim=''
 const dest=new T.Vector3(),behind=new T.Vector3()
 function draw(players,dt,now,patrol,time=0){
 const ratio=pixelRatio(innerWidth,innerHeight,devicePixelRatio,dt)
 const size=innerWidth+'x'+innerHeight+'@'+ratio
 if(size!==dim){
 mirrorRect=null;dim=size;aspect=innerWidth/innerHeight
 renderer.setPixelRatio(ratio)
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=aspect
 }
 if(ripples)ripples.offset.set(now*.000026,now*.000009)
 const self=players[me]
 const close=r.track===1?Math.max(0,Math.min(1,((self.s+road.len)%road.len-750)/32,(1158-(self.s+road.len)%road.len)/32)):0
 const limit=Math.max(7.3,streetAt(road,self.s).width)
 const follow=clamp(self.x,-limit,limit)*(1-.84*close)
 const at=point(road,self.s,follow)
 // Look along the exit, with a damped view independent of the kart's tail.
 const reset=prevS===undefined||Math.abs(self.s-prevS)>16
 prevS=self.s
 const mix=rate=>reset?1:1-Math.exp(-dt*rate)
 viewSpeed+=(self.v-viewSpeed)*mix(7)
 kick+=((self.boost&&!reduce?1:0)-kick)*mix(self.boost?13:5)
 const next=point(road,self.s+5+viewSpeed*.32)
 const line=point(road,self.s)
 const bearing=Math.atan2(next.x-line.x,line.z-next.z)
 const aim=at.h+.65*angleDiff(bearing,at.h)+.22*(self.heading||0)
 heading=reset?aim:aim+clamp(angleDiff(heading,aim)*(1-mix(12)),-.34,.34)
 const dist=(aspect<1?10:9.1)+viewSpeed*.019-4.1*close
 // Bound the chase camera to the roadway, even on a tight inside turn.
 const back=streetAt(road,self.s-dist)
 const bound=back.width*.61
 const cam=point(road,self.s-dist,Math.max(-bound,Math.min(bound,follow*.68)))
 const idealX=at.x-dist*Math.sin(heading),idealZ=at.z+dist*Math.cos(heading)
 const blend=Math.min(1,Math.min(1.1,back.width*.26)/Math.max(.01,Math.hypot(idealX-cam.x,idealZ-cam.z)))
 const cx=cam.x+(idealX-cam.x)*blend,cz=cam.z+(idealZ-cam.z)*blend
 const span=Math.hypot(cx-at.x,cz-at.z)
 const y=Math.max(at.y+4.92-at.slope*4-1.6*close,cam.y+3.45-1.2*close)
 camera.position.set(cx,y,cz)
 camera.fov=(aspect<1?76:63)+(reduce?3:viewSpeed*.16+kick*5)+Math.max(0,8.6-span)*4
 const ahead=Math.min(4.9,span*.48)
 camera.lookAt(at.x+ahead*Math.sin(heading)-follow*.13*Math.cos(heading),at.y+3.1+at.slope*ahead-1.1*close,at.z-ahead*Math.cos(heading)-follow*.13*Math.sin(heading))
 roll+=(clamp(-.026*self.steer+self.slide*.0016,-.052,.052)-roll)*mix(9)
 if(!reduce)camera.rotateZ(roll)
 if(!reduce&&self.hit>.12)camera.position.y+=Math.sin(now*.095)*self.hit*.31
 const intro=showOpening(time)
 if(intro)cityView(camera,r.track,time)
 if(live&&camera.position.distanceToSquared(lastCull)>100){
  lastCull.copy(camera.position)
  for(const tile of tiles){
   const [x,z]=tile.userData.cell
   tile.visible=(lastCull.x-x)**2+(lastCull.z-z)**2<154**2
  }
 }
 if(focus(camera.position))renderer.shadowMap.needsUpdate=true
 camera.updateProjectionMatrix();camera.updateMatrixWorld();dome.position.copy(camera.position)
 for(const p of players){
 const state=cars[p.i],{car,flames,stops}=state,q=point(road,p.s,p.x)
 stops.visible=p.braking&&!p.crash&&!p.time
 const carStreet=streetAt(road,p.s)
 const carS=(p.s+road.len)%road.len
 const shrink=r.track===1?Math.min(1,Math.max(0,Math.min((carS-748)/35,(1168-carS)/35))):0
 car.scale.setScalar(1-.48*shrink)
 state.rollWheels(p.v,p.steer,dt)
 const onPath=!carStreet.narrow&&Math.abs(p.x)>carStreet.width
 car.position.set(q.x,q.y+.057+(onPath?.12:0),q.z)
 if(p.crash&&p.damage==='water'){
  const t=(p.impactDuration||1.32)-p.crash,side=Math.sign(p.x)
  const fall=point(road,p.s,p.x+side*Math.min(6,t*8))
  car.position.set(fall.x,Math.max((r.track===2?-15:-3)-2,q.y+.12-22*t*t),fall.z)
 }
 const delta=((p.s-self.s+road.len*4.5)%road.len)-road.len*.5
 const blocksView=delta< -1.35&&delta> -14&&Math.abs(self.x-p.x)<2.1
 car.visible=!p.left&&(!p.time||p.i===me)&&(p.i===me||(!blocksView&&car.position.distanceTo(camera.position)>5.95))
 const tail=p.drift?(p.driftSide||Math.sign(p.steer))*(p.counter?.12:.42):0
 state.slip+=(tail-state.slip)*mix(p.counter?18:11)
 const spin=((p.impactDuration||.72)-p.crash)*3*Math.sign(p.x)
 const yaw=p.crash?spin:clamp((p.heading||0)+state.slip+.08*p.steer-.007*p.slide,-.84,.84)
 car.rotation.set(q.slope,-q.h-yaw,-p.steer*.054,'YXZ')
 car.userData.shade(direction,q,yaw,p.crash&&p.damage==='water')
 if(p.i===me&&(p.drift||Math.abs(p.slide)>4||p.input&2)&&p.v>7&&Math.abs(lastSkid-p.s)>.65){
  lastSkid=p.s
  for(const side of [-1,1]){
   const spot=behind.set(side*.97,0,.94).applyQuaternion(car.quaternion).multiplyScalar(car.scale.x)
   print.position.set(q.x+spot.x,q.y+.047-.94*q.slope+(onPath?.12:0),q.z+spot.z)
   print.rotation.set(q.slope-PI/2,-q.h-Math.atan2(p.dx,p.v),0,'YXZ')
   print.updateMatrix();skidMarks.setMatrixAt(rubber++%180,print.matrix)
  }
  skidMarks.count=Math.min(rubber,180);skidMarks.instanceMatrix.needsUpdate=true
 }
 for(const flame of flames){flame.visible=p.boost>0;flame.scale.y=1+.56*Math.sin(now*.04)}
 if(p.i!==me){
 const tag=document.getElementById('tag'+p.i)
 dest.copy(car.position);dest.y+=3.95;dest.project(camera)
 tag.hidden=intro||!car.visible||Math.abs(dest.x)>1||Math.abs(dest.y)>1||dest.z>1||dest.z<0||car.position.distanceTo(camera.position)>70
 if(!tag.hidden){tag.style.left=(dest.x*.5+.5)*100+'%';tag.style.top=(.5-.5*dest.y)*100+'%'}
 }
 if((p.drift||p.hit||Math.abs(p.slide)>4)&&car.visible){
 for(const side of [-1,1]){
 const m=particles[index++%particles.length]
 m.position.copy(behind.set(side,.4,1.45).applyQuaternion(car.quaternion).add(car.position))
 m.material.color.set(p.hit||p.charge>driftReady?0xffba04:p.drift?0x26dcff:0xced4dc)
 m.visible=true;m.userData.life=.25;m.scale.set(.55,.65,2.1);m.rotation.copy(car.rotation)
 }
 }
 }
 for(const m of particles)if(m.visible){
 m.userData.life-=dt;m.position.y+=dt*1.4;m.visible=m.userData.life>0
 }
 const unit=patrol?.unit,showMirror=unit?.target===me&&unit.s<self.s
 const cop=police.car
 cop.visible=false
 if(unit){
  const pos=point(road,unit.s,unit.x)
  cop.position.set(pos.x,pos.y+.05,pos.z)
  cop.rotation.set(pos.slope,-pos.h,0,'YXZ')
  cop.userData.shade(direction,pos)
  cop.visible=!(showMirror&&unit.s<self.s&&self.s-unit.s<12)
 }
 police.flash(now)
 renderer.render(root,camera)
 mirrorBox.hidden=!showMirror
 if(showMirror){
  // Live second 3D view. No screenshot or pre-rendered police animation.
  mirrorRect??=mirrorBox.getBoundingClientRect()
  const {left,bottom,width,height}=mirrorRect
  mirror.aspect=width/height
  const gap=Math.max(0,self.s-unit.s)
  mirror.fov=Math.max(18,Math.min(52,220/(gap+1)))
  mirror.position.set(at.x,at.y+2.25,at.z)
  mirror.lookAt(cop.position.x,cop.position.y+1.45,cop.position.z)
  mirror.updateProjectionMatrix()
  cars[me].car.visible=false;cop.visible=true;police.flash(now)
  renderer.setViewport(left,innerHeight-bottom,width,height)
  renderer.setScissor(left,innerHeight-bottom,width,height)
  renderer.setScissorTest(true)
  renderer.render(root,mirror)
  renderer.setScissorTest(false)
  renderer.setViewport(0,0,innerWidth,innerHeight)
  cars[me].car.visible=true
 }
 }
 previous=()=>{
 const disposed=new Set()
 root.traverse(o=>{
 if(o.isInstancedMesh){o.dispose();if(o===skidMarks||o.userData.ownGeometry)o.geometry.dispose()}
 else if(o.geometry)o.geometry.dispose()
 if(o.material&&o.material!==matte&&o.material!==gloss&&!disposed.has(o.material)){
  disposed.add(o.material)
  if(o.material.map)o.material.map.dispose()
  o.material.dispose()
 }
 })
 sun.shadow.dispose()
 }
 return {draw}
}
