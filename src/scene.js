import * as T from 'three'
import {facades,streetscape,water} from './architecture.js'
import {policeCar,vehicle} from './motors.js'
import {streetAt} from './streets.js'
import {stureplan,harbour,cityView,showOpening} from './places.js'
import {stockholm,reserved} from './stockholm.js'
import {point,roads,angleDiff,colors} from './physics.js'
let renderer,previous
const PI=Math.PI,TAU=2*PI
const v=(x,y,z)=>new T.Vector3(x,y,z)
const white=0xfff8dd,black=0x182137,red=0xe62927,yellow=0xffc526,blue=0x056ecc
const shapes={box:new T.BoxGeometry(),ball:new T.DodecahedronGeometry(.5),round:new T.SphereGeometry(.5,12,8),tube:new T.CylinderGeometry(.5,.5,1,12),cone:new T.CylinderGeometry(.03,.5,1,8),roof:new T.CylinderGeometry(.32,.54,1,4,1,false,Math.PI/4),cap:new T.CylinderGeometry(.5,.27,1,24)}
const matte=new T.MeshLambertMaterial({flatShading:true})
function batch(parent,cast=true,split=false){
 const groups={},temp=new T.Object3D(),frame=new T.Matrix4(),euler=new T.Euler(),quat=new T.Quaternion()
 function origin(x=0,y=0,z=0,ry=0,rx=0){
 frame.compose(v(x,y,z),quat.setFromEuler(euler.set(rx,ry,0,'YXZ')),v(1,1,1))
 }
 function shape(key,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
 temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix()
 const m=temp.matrix.clone().premultiply(frame)
 const tile=split&&key==='box'&&Math.max(w,h,d)<60?':'+Math.floor(m.elements[12]/50)+':'+Math.floor(m.elements[14]/50):''
 ;(groups[key+tile]??=[]).push([m,new T.Color(c)])
 }
 function add(){
 for(const [key,items] of Object.entries(groups)){
 const mesh=new T.InstancedMesh(shapes[key.split(':')[0]],matte,items.length)
 items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 mesh.castShadow=cast;mesh.receiveShadow=cast||!split;parent.add(mesh)
 }
 }
 return {origin,add,box:shape.bind(null,'box'),ball:shape.bind(null,'ball'),cyl:shape.bind(null,'tube'),round:shape.bind(null,'round'),cone:shape.bind(null,'cone'),cap:shape.bind(null,'cap'),roof:shape.bind(null,'roof')}
}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const shade=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#090720ef');g.addColorStop(.58,'#100d2090');g.addColorStop(1,'#130d2500')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
function shadow(parent,w,d,y=.04){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 m.rotation.x=-PI/2;m.position.y=y;parent.add(m);return m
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
 c.fillStyle='white';c.font='bold 95px sans-serif';c.textAlign='center';c.fillText(str,x/2,106,x-60)
 })
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 m.position.copy(pos);m.rotation.y=angle;parent.add(m)
}
function kart(parent,i){
 const car=new T.Group();parent.add(car)
 const {box,ball,cyl,round,add}=batch(car,false)
 const color=colors[i],skin=i===2?0xa35d39:0xffbb88,hair=[0xffb52c,0x572a19,0x24171f,0xc95015][i]
 shadow(car,4.1,5.2)
 box(black,0,.38,0,1.8,.32,2.77)
 round(color,0,.64,-.12,2.12,.84,3.05)
 box(color,0,.72,1.13,1.65,.55,.49)
 box(yellow,0,.77,1.391,1.65,.09,.03)
 box(black,0,.44,1.42,1.83,.18,.15)
 box(0x252535,0,1,.43,1.13,.77,.3)
 for(const s of [-1,1]){
 for(const z of [-.97,.94]){
 cyl(0x161624,s*1.03,.47,z,.95,.53,.95,0,0,PI/2)
 cyl(yellow,s*1.306,.47,z,.55,.04,.55,0,0,PI/2)
 cyl(black,s*1.34,.47,z,.27,.055,.27,0,0,PI/2)
 }
 box(color,s*1.01,.67,0,.48,.42,.99)
 box(white,s*1.01,.77,0,.5,.073,1.02)
 box(0x5c6281,s*.63,1.04,1.03,.105,.55,.13)
 cyl(0x99a6ba,s*.67,.51,1.47,.31,.4,.31,0,PI/2)
 cyl(black,s*.67,.51,1.68,.22,.02,.22,0,PI/2)
 box(0xff3d25,s*.51,.85,1.39,.32,.14,.045)
 box(0xffd995,s*.51,.86,1.42,.19,.076,.02)
 }
 box(color,0,1.31,1.04,2.3,.15,.46,0,.12)
 box(yellow,0,1.31,1.282,2.27,.048,.03)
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
 }else{
 round(red,0,3,.06,1.82,1.12,1.78);cyl(red,0,2.78,0,1.89,.33,1.87);cyl(yellow,0,2.76,0,1.9,.05,1.89)
 ball(red,0,3.47,.31,.51,.44,.49)
 }
 add()
 const flames=[]
 for(const s of [-1,1]){
 const flame=new T.Mesh(new T.ConeGeometry(.15,1,6),new T.MeshBasicMaterial({color:0x5ffbff}))
 flame.rotation.x=PI/2;flame.position.set(s*.67,.51,2.1);car.add(flame);flames.push(flame)
 }
 return {car,flames}
}
function city(parent,r,k){
 let seed=127+k
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const {box,cyl,cone,roof,cap,ball,round,origin,add}=batch(parent,true,true)
 const iron=0x21334a,copper=0x367a71,cream=0xffebc3
 const palette=[[0xffdda2,0xf5c789,0xd99570,0xffdfa8,0xf2e5b7],[0xf5bb50,0xe98954,0xffd477,0xd95634,0xeeb671],[0xd68566,0xe3aa54,0xffbc8c,0xdc6746,0xffdf8d],[0xffe6c6,0xe2c688,0xe5bb8f,0xffd580],[0xe2a687,0xffddaa,0xe8c08f,0xdd8851,0xc3cfb2],[0xe2a266,0xe1cfb9,0xa95d46,0xffcf9a]][k]
 function place(s,x=0,angle=0,slope=false){
 const p=point(r,s,x);localFrame={...p,yaw:-p.h+angle};origin(p.x,p.y,p.z,-p.h+angle,slope?p.slope:0);return p
 }
 function localSign(str,w,h,x,y,z,bg){
 const m=localFrame
 sign(parent,str,w,h,v(x,y,z).applyAxisAngle(v(0,1,0),m.yaw).add(v(m.x,m.y,m.z)),m.yaw,bg)
 }
 let localFrame
 function tree(){
 cyl(0x775140,0,3.55,0,.64,7.1,.64)
 for(const side of [-1,1])box(0x684a37,side*.54,5.81,0,.24,2.77,.25,0,0,-side*.5)
 const g=pick([0x578434,0x669935,0x407444,0x80a945])
 ball(g,0,8.35,0,5.7,5.5,5.7)
 ball(g,-1.7,7.5,1,3.9,3.6,4);ball(0x95b843,1,9.85,1,3.8,3.8,3.8)
 ball(0x74a043,1.77,8.35,-1,3.65,4.24,3.83)
 ball(0x54863b,-.8,7.86,-1.86,3.99,3.91,3.88)
 }
 function flag(x,y,z){
 cyl(cream,x,y+3,z,.105,6.3,.105)
 box(blue,x+1.3,y+5.25,z,2.6,1.64,.09)
 box(yellow,x+.94,y+5.25,z,.33,1.65,.109);box(yellow,x+1.3,y+5.25,z,2.61,.33,.11)
 }
 const fronts=facades(parent,k,palette,texture)
 function house(w,h,spire=false,idx=0){
  const wall=palette[idx%palette.length],top=pick([0x534440,copper,0x414653,0x2d3946]),d=10
  box(wall,0,h/2-2,0,w,h+4,d)
  fronts.add(localFrame,w,h,5.04,idx)
  for(const side of [-1,1])fronts.add({...localFrame,yaw:localFrame.yaw+side*PI/2},d,h,w/2+.03,idx)
  box(cream,0,h,0,w+.34,.4,d+.45)
  roof(top,0,h+1.58,0,w*1.35,3.05,d*1.37)
  box(top,0,h+3.1,0,w*.88,.23,d*.89)
  box(0x99583e,w*.25,h+3.44,-1,1.08,2.1,1.3)
  for(const x of [-w*.28,0,w*.28]){
   box(top,x,h+.84,4.23,1.86,1.97,1.84)
   box(cream,x,h+.8,5.16,1.33,1.53,.1)
   box(iron,x,h+.8,5.22,1.04,1.24,.1)
   box(cream,x,h+.8,5.31,.07,1.23,.09)
  }
  for(const x of [-w*.48,w*.48])cyl(top,x,h/2,5.18,.16,h,.16)
  if(idx>=4&&idx%3!==0){
   const c=pick([0x9b2516,0x143952,0x315339])
   for(const s of [-1,1])for(let i=0;i<8;i++){
    const x=(s*.28+(i-3.5)*.045)*w
    box(i%2&&idx%2?white:c,x,h*.14,5.85,w*.045,.1,1.77,0,.26)
    box(i%2&&idx%2?white:c,x,h*.14-.35,6.69,w*.045,.29,.12)
   }
  }
  if(idx>3&&idx%2===0)for(const y of [h*.32,h*.56]){
   box(cream,0,y,5.53,3.6,.19,1.11)
   box(iron,0,y+1,6.09,3.6,.09,.11)
   for(let j=0;j<=9;j++)box(iron,-1.76+j*.39,y+.5,6.09,.053,1,.08)
  }
  if(spire){
   cyl(wall,0,h+3,2,6.35,6,6.35);cone(copper,0,h+10,2,7,9,7)
   ball(yellow,0,h+14.6,2,.7,.7,.7)
  }
 }
 // Canal, quayside terraces, distant rooftops and skyline.
 const cx=k===5?124:80,cz=k===5?-93:-70,radius=k===5?276:235
 const blocks=Math.round(TAU*radius/19)
 for(let j=0;j<blocks;j++){
  const a=TAU*j/blocks,x=cx+Math.sin(a)*radius,z=cz+Math.cos(a)*radius
  const idx=Math.floor(rand()*12),h=19+rand()*15
  origin(x,-4,z,a+PI)
  box(0x958779,0,-6,0,21,15,23)
  box(palette[idx%palette.length],0,h/2-5,0,19.5,h+10,15)
  fronts.add({x,y:-4,z,yaw:a+PI},19.5,h,7.53,idx)
  roof(j%3?iron:copper,0,h+1.5,0,26,3.8,20)
  if(j%7===0)cone(copper,0,h+6,0,10,19,10)
 }
 // A continuous second row closes the sightline at cross-streets and bends.
 for(const side of [-1,1])for(let s=0;s<r.len;s+=18){
  const st=r.street[s]
  if(k===2&&side<0&&s<171)continue
  if(st.bridge||side<0&&st.quay||reserved(k,s,side)||k===5&&side>0)continue
  const a=point(r,s,side*35)
  if(r.samples.some((p,i)=>i%4===0&&Math.hypot(p.x-a.x,p.z-a.z)<26))continue
  const h=14+rand()*11,idx=Math.floor(rand()*12)
  place(s,side*35,-side*PI/2)
  box(palette[idx%palette.length],0,h/2-10,0,21,h+20,11)
  fronts.add(localFrame,21,h,5.55,idx)
  fronts.add({...localFrame,yaw:localFrame.yaw+PI},21,h,5.55,idx)
  for(const d of [-1,1])fronts.add({...localFrame,yaw:localFrame.yaw+d*PI/2},11,h,10.55,idx)
  roof(iron,0,h+1.3,0,29,3.1,15)
 }
 for(const {type,s,x,d} of r.blocks){
  const side=Math.sign(x)
  if(type==='house'){
   place(s,x,-side*PI/2)
   const n=Math.floor(rand()*12)
   const tower=rand()<(k===3?.24:.08)
   house(d,n<4?16.8:15+n%3*2.7,tower,n)
  }else if(type==='tree'){
   place(s,x);tree()
  }else if(type==='parked'){
   place(s,x,side<0?PI:0,true)
   vehicle({box,cyl},pick([0x4a6584,0xe8e5e0,0x5e616a,0x843d31,0x213451,0xa9bbc0]))
  }else if(type==='lamp'){
   place(s,x)
   cyl(iron,0,2.86,0,.127,5.72,.127);cyl(iron,0,.56,0,.35,1.12,.35)
   ball(0xffefb5,0,5.76,0,.7,1,.7);cone(iron,0,6.26,0,.96,.46,.96)
   if(s%70===0&&side<0&&!r.street[s].quay)flag(0,.71,0)
  }
 }
 // Swedish speed signs with a yellow field and red ring.
 const limit=k===1?30:k===5?70:40
 const face=texture(128,128,c=>{
  for(const [color,radius] of [['#c82217',63],['#ffcc11',53]]){
   c.fillStyle=color;c.beginPath();c.arc(64,64,radius,0,TAU);c.fill()
  }
  c.fillStyle='#15202b';c.font='bold 73px sans-serif';c.textAlign='center'
  c.fillText(String(limit),64,90,90)
 })
 const plate=new T.MeshBasicMaterial({map:face})
 for(let s=25;s<r.len;s+=197){
  if(r.street[s].junction)continue
  const p=place(s,r.street[s].width+1.25)
  cyl(iron,0,1.57,0,.1,3.14,.1)
  cyl(iron,0,3.29,-.06,1.55,.09,1.55,-.25,PI/2)
  const m=new T.Mesh(new T.CircleGeometry(.77,24),plate)
  m.position.set(p.x,p.y+3.29,p.z);m.rotation.y=-p.h-.25
  parent.add(m)
 }
 if(!k)for(let i=-42;i<32;i+=16){
  place(i,-24,PI/2);house(17,22,i===-10,(i+42)/16%4)
 }
 if(k===1||k===3)for(let i=-50;i<r.len*(k===1?.37:.55);i+=55){
  if(k===3&&(i>=110&&i<=172||i===5))continue
  place(i,-32);box(white,0,-2.62,0,5,2,13);box(0x296aaa,0,-2.88,0,5.1,.69,13.2)
  cyl(white,0,4,0,.17,12,.17);cone(white,0,3.9,0,4.4,10,2.5)
 }
 function front(w,h,d,index,angle=0){
  fronts.add({...localFrame,yaw:localFrame.yaw+angle},w,h,d,index)
 }
 // Actual side streets, with kerb breaks, zebra crossings and Stockholm street furniture.
 for(const j of r.junctions){
  const a=r.street[j]
  if(a.bridge)continue
  place(j)
  for(const side of [-1,1]){
   const sea=side<0&&a.quay
   if(!sea){
    box(0x595b63,side*27,-.63,0,25,1.1,11)
    for(const z of [-6.65,6.65])box(0xb7af9f,side*27,-.5,z,25,1.1,2.4)
    for(let i=0;i<3;i++)box(cream,side*(20+i*7),-.06,0,3,.04,.16)
   }
  }
  for(const side of [-1,1]){
   place(j-10,(a.width+1.2)*side)
   cyl(iron,0,2.4,0,.14,4.8,.14)
   if(side===-1){
    box(0x174d9d,0,3.94,0,1.7,1.7,.1)
    for(let m=0;m<14;m++)box(white,0,3.31+m*.096,.074,1.52-m*.108,.098,.03)
    ball(iron,0,4.11,.115,.22,.21,.08)
    box(iron,0,3.83,.123,.14,.45,.04,0,0,-.17)
    for(const d of [-1,1])box(iron,.14*d,3.52,.13,.09,.48,.05,0,0,.62*d)
   }else{
    box(0x141d2a,0,4.26,0,.89,2.26,.46)
    for(let n=0;n<3;n++)cyl([0x622128,0x694826,0x22f896][n],0,4.94-.68*n,.29,.56,.15,.56,0,PI/2)
   }
  }
 }
 // Stockholm-style streetlights suspended from cross wires.
 for(let i=0;i<r.len;i+=44){
  if(r.street[i].bridge||i===0)continue
  place(i)
  for(const s of [-1,1]){
   box(iron,s*7.7,8.32,0,15.46,.04,.04,0,0,.049*s)
   cyl(iron,s*9.5,4.3,0,.087,8.6,.087)
  }
  cone(iron,0,7.88,0,1.24,.31,1.24)
  cyl(0xfff1b6,0,7.71,0,1.05,.14,1.05)
 }
 // Traditional steeples above the old town and the terraces of Södermalm.
 if(k===1||k===2){
 origin(69,0,-67)
 box(0xba674c,0,13,0,21,30,31);roof(iron,0,32,0,30,9,43)
 box(0xac5737,0,21,10,11,43,11);cone(copper,0,55,10,15,30,15);ball(yellow,0,70,10,1,1,1)
 }
 const kit={box,ball,cyl,cone,cap,roof,origin,place,sign:localSign,flag,tree,round,front}
 if(k===0)stureplan(kit)
 if(k===3)harbour(kit)
 stockholm(k,kit)
 fronts.finish()
 // Paired flagstaffs mark the finish but leave the skyline open.
 place(0)
 for(const side of [-1,1]){
  cyl(iron,side*8.6,side<0?3.35:.57,0,.18,side<0?6.7:1.14,.18)
  if(side<0)flag(side*8.6,1.82,0)
 }
 add()
}
function sky(parent){
 const dome=new T.Mesh(new T.SphereGeometry(390,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;void main(){
 vec3 d=normalize(dir);float t=smoothstep(-.05,.72,d.y);
 vec3 c=mix(vec3(.86,.95,1.),vec3(.025,.355,.97),pow(t,.46));
 float l=max(dot(d,normalize(vec3(-.67,1.,.455))),0.);
 gl_FragColor=vec4(c+vec3(1.,.86,.52)*(pow(l,14.)*.5+pow(l,480.)),1.);
 #include <colorspace_fragment>
 }`
 }))
 parent.add(dome)
 const clouds=batch(dome,false)
 for(let i=0;i<20;i++){
 const a=i*TAU/20
 clouds.origin(Math.sin(a)*198,39+Math.sin(i*12)*13,Math.cos(a)*198,a)
 for(let j=0;j<5;j++)clouds.round(0xffffff,j*10-20,Math.sin(j*1.14)*4,0,28,12+Math.sin(j*1.5)*7,22)
 }
 clouds.add()
 return dome
}
export function scene(canvas,r,me){
 if(!renderer){
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 }
 if(previous)previous()
 const root=new T.Scene(),road=roads[r.track]
 root.background=new T.Color(0x90dafa)
 root.fog=new T.FogExp2(0xc9e3f7,r.track===5?.0047:.0061)
 const camera=new T.PerspectiveCamera(59,1,.15,470)
 const sun=new T.DirectionalLight(0xfff0d7,2.35)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-162,right:162,bottom:-182,top:182,near:1,far:630})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.09;sun.shadow.bias=-.00015
 const center=point(road,road.len*.47)
 sun.target.position.set(center.x*.49,0,center.z*.63);sun.position.copy(sun.target.position).add(v(-166,246,112))
 root.add(new T.HemisphereLight(0xe5f2ff,0xffdbcd,1.72),sun,sun.target)
 const dome=sky(root),ripples=water(root,r.track,texture)
 streetscape(root,road,r.track,texture);city(root,road,r.track)
 renderer.shadowMap.needsUpdate=true
 const cars=r.players.map(p=>kart(root,p.look))
 const police=policeCar(root,batch,shadow,sign)
 const mirror=new T.PerspectiveCamera(29,3.5,.16,110)
 const mirrorBox=document.getElementById('mirror')
 let mirrorRect
 const skidMarks=new T.InstancedMesh(new T.PlaneGeometry(.21,1.3),new T.MeshBasicMaterial({color:0x151721,transparent:true,opacity:.58,depthWrite:false}),180)
 skidMarks.count=0;skidMarks.frustumCulled=false;root.add(skidMarks)
 const print=new T.Object3D()
 let rubber=0,lastSkid=-1
 const particles=Array.from({length:36},()=>{
 const m=new T.Mesh(new T.OctahedronGeometry(.11),new T.MeshBasicMaterial({color:yellow}));root.add(m);m.visible=false;return m
 })
 let index=0,aspect,dim='',quality=1,frames=0,slow=0
 const dest=new T.Vector3(),behind=new T.Vector3()
 function draw(players,dt,now,patrol,time=0){
 if(dt>0&&dt<.24&&frames++>=15){
  slow=slow*.94+dt*.06
  if(slow>.035&&quality>.59){quality*=.83;slow=0;dim=''}
 }
 const size=innerWidth+'x'+innerHeight
 if(size!==dim){
 mirrorRect=null;dim=size;aspect=innerWidth/innerHeight
 renderer.setPixelRatio(quality*Math.min(1.6,devicePixelRatio,Math.sqrt(1370000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=aspect
 }
 if(ripples)ripples.offset.x=(now*.000009)%1
 const self=players[me]
 const follow=Math.max(-7.3,Math.min(7.3,self.x))
 const at=point(road,self.s,follow)
 const next=point(road,self.s+8)
 const heading=at.h+angleDiff(next.h,at.h)*.23
 const dist=(aspect<1?10:9.1)+self.v*.019
 // Bound the chase camera to the roadway, even on a tight inside turn.
 const cam=point(road,self.s-dist,follow*.68)
 const idealX=at.x-dist*Math.sin(heading),idealZ=at.z+dist*Math.cos(heading)
 const blend=Math.min(1,1.1/Math.max(.01,Math.hypot(idealX-cam.x,idealZ-cam.z)))
 const cx=cam.x+(idealX-cam.x)*blend,cz=cam.z+(idealZ-cam.z)*blend
 const span=Math.hypot(cx-at.x,cz-at.z)
 const y=Math.max(at.y+4.92-at.slope*4,cam.y+3.45)
 camera.position.set(cx,y,cz)
 camera.fov=(aspect<1?77:65)+self.v*.11+(self.boost?5:0)+Math.max(0,8.6-span)*4
 const ahead=Math.min(4,span*.48)
 camera.lookAt(at.x+ahead*Math.sin(heading)-follow*.13*Math.cos(heading),at.y+3.1+at.slope*ahead,at.z-ahead*Math.cos(heading)-follow*.13*Math.sin(heading))
 camera.rotateZ(-.022*self.steer+Math.max(-.038,Math.min(.038,self.slide*.0016||0)))
 if(self.hit>.12)camera.position.y+=Math.sin(now*.095)*self.hit*.31
 const intro=showOpening(time)
 if(intro)cityView(camera,r.track,time)
 camera.updateProjectionMatrix();camera.updateMatrixWorld();dome.position.copy(camera.position)
 for(const p of players){
 const {car,flames}=cars[p.i],q=point(road,p.s,p.x)
 const onPath=Math.abs(p.x)>streetAt(road,p.s).width
 car.position.set(q.x,q.y+.057+(onPath?.12:0),q.z)
 if(p.crash&&p.damage==='water'){
  const t=1.32-p.crash,side=Math.sign(p.x)
  const fall=point(road,p.s,p.x+side*Math.min(6,t*8))
  car.position.set(fall.x,Math.max((r.track===2?-15:-3)-2,q.y+.12-22*t*t),fall.z)
 }
 const delta=((p.s-self.s+road.len*4.5)%road.len)-road.len*.5
 const blocksView=delta< -1.35&&delta> -14&&Math.abs(self.x-p.x)<2.1
 car.visible=!p.left&&!p.time&&(p.i===me||(!blocksView&&car.position.distanceTo(camera.position)>5.95))
 const yaw=p.crash?(p.damage==='water'?1.32-p.crash:.72-p.crash)*3*Math.sign(p.x):p.drift?p.steer*.6:p.steer*.16-(p.slide||0)*.017
 car.rotation.set(q.slope,-q.h-yaw,-p.steer*.054,'YXZ')
 if(p.i===me&&(p.drift||Math.abs(p.slide)>4||p.input&2)&&p.v>7&&Math.abs(lastSkid-p.s)>.65){
  lastSkid=p.s
  for(const side of [-1,1]){
   const spot=point(road,p.s-.92,p.x+side*.97)
   print.position.set(spot.x,spot.y+.047+(onPath?.12:0),spot.z)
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
 m.material.color.set(p.hit||p.charge>.54?0xffba04:p.drift?0x26dcff:0xced4dc)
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
 root.traverse(o=>{
 if(o.isInstancedMesh){o.dispose();if(o===skidMarks)o.geometry.dispose()}
 else if(o.geometry)o.geometry.dispose()
 if(o.material&&o.material!==matte){if(o.material.map&&o.material.map!==shade)o.material.map.dispose();o.material.dispose()}
 })
 sun.shadow.dispose()
 }
 return {draw}
}
