import * as T from 'three'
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
 const map=texture(768,144,(c,x,y)=>{
 c.fillStyle=bg;c.fillRect(0,0,x,y);c.strokeStyle='#ffda27';c.lineWidth=10;c.strokeRect(4,4,x-8,y-8)
 c.fillStyle='white';c.font='italic 900 95px sans-serif';c.textAlign='center';c.fillText(str,x/2,106,x-60)
 })
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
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
function ribbon(parent,r){
 const coords=[],rgb=[]
 const vert=(p,x,y,c)=>{
 coords.push(p.x+x*Math.cos(p.h),p.y+y,p.z+x*Math.sin(p.h))
 rgb.push(c.r,c.g,c.b)
 }
 function strip(a,b,x1,x2,color,y=0){
 const c=new T.Color(color)
 vert(a,x1,y,c);vert(a,x2,y,c);vert(b,x1,y,c)
 vert(b,x1,y,c);vert(a,x2,y,c);vert(b,x2,y,c)
 }
 for(let i=0;i<r.len;i++){
 const a=r.samples[i],b=r.samples[(i+1)%r.len]
 strip(a,b,-7.6,7.6,0x646677)
 for(const s of [-1,1]){
 strip(a,b,7.5*s,(r===roads[5]&&(i<223||i>477&&i<811)?8.8:16)*s,0xbbb2a4,-.02)
 strip(a,b,6.83*s,7.65*s,i%6<3?red:white,.018)
 strip(a,b,6.48*s,6.62*s,white,.019)
 if(i%10<4)strip(a,b,3.2*s,3.32*s,0xd7d1bd,.02)
 if(i===r.len-4||i===r.len-8)strip(a,b,1*s,3*s,white,.023)
 }
 if(i<2)for(let k=-7;k<7;k++)strip(a,b,k,k+1,(i+k)%2?white:black,.028)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
 const m=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 m.receiveShadow=true;parent.add(m)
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
 cyl(0x775140,0,2,0,.64,5,.64)
 const g=pick([0x608e28,0x78a92f,0x4c9f49,0x87b531])
 ball(g,0,5.6,0,5.5,6.2,5.5)
 ball(g,-1.7,4.6,1,3.9,4,4);ball(0x95c539,1,6.8,1,3.8,3.8,3.8)
 }
 function flag(x,y,z){
 cyl(cream,x,y+3,z,.105,6.3,.105)
 box(blue,x+1.3,y+5.25,z,2.6,1.64,.09)
 box(yellow,x+.94,y+5.25,z,.33,1.65,.109);box(yellow,x+1.3,y+5.25,z,2.61,.33,.11)
 }
 function house(w,h,spire=false){
 const wall=pick(palette),top=pick([0x5c4948,copper,0x485267]),d=11
 box(wall,0,h/2-3,0,w,h+6,d)
 box(cream,0,2,0,w+.12,4,d+.13)
 box(cream,0,4.12,0,w+.3,.38,d+.54)
 box(cream,0,h,0,w+.38,.55,d+.57)
 roof(top,0,h+1.75,0,w*1.35,3.3,d*1.39)
 box(top,0,h+3.41,0,w*.88,.25,d*.89)
 box(0xae7054,w*.3,h+3.6,-2,1.05,2,.86)
 for(let j=0;j<Math.floor(w/3);j++){
 const x=(j-(Math.floor(w/3)-1)/2)*3
 box(iron,x,1.65,5.61,2.19,3.25,.12)
 box(0x49677d,x,1.8,5.69,1.82,2.63,.08)
 for(let y=6.25;y<h-1;y+=3.4){
 box(cream,x,y,5.57,1.75,2.65,.18)
 box(pick([0x36536c,0x55758c,0x5782a0]),x,y,5.71,1.43,2.33,.12)
 box(cream,x,y+.31,5.8,1.46,.12,.095)
 box(cream,x,y,5.8,.08,2.33,.095)
 box(cream,x,y-1.28,5.83,2,.16,.48)
 }
 }
 if(rand()>.4){
 const c=pick([red,blue,0x327351])
 for(let i=0;i<12;i++)box(i%2?white:c,((i+.5)/12-.5)*w,3.52,6.48,w/12,.15,1.85,0,.29)
 }
 if(spire){
 cyl(wall,0,h+4,3,6.35,6,6.35)
 cone(copper,0,h+11,3,7,9,7)
 ball(yellow,0,h+15.6,3,.69,.69,.69)
 }
 }
 // Canal, quayside terraces, distant rooftops and skyline.
 box(0x399fca,60,-16,0,1500,2,1500)
 if(k!==2)box(0x36abd4,0,-4,0,1400,1,1400)
 for(let j=0;j<64;j++){
 const a=TAU*j/64
 origin(80+Math.sin(a)*249,-6,-70+Math.cos(a)*249,a+PI)
 box(pick(palette),0,11,0,25,22+rand()*19,17)
 if(j%7===0)cone(copper,0,34,0,12,34,12)
 }
 for(const s of [-1,1]){
 for(let i=0;i<r.len;i+=14){
 const sea=s<0&&(k===1||k===3)&&(i<r.len*(k===1?.37:.55)||i>r.len-75)
 const plaza=!k&&(i<38||i>r.len-49)
 if(reserved(k,i,s))continue
 if(sea){
 if(k===3&&i>=110&&i<=172)continue
 if(i%42===0){
 place(i,-36);box(white,0,-2.18,0,5,2,13);box(0x296aaa,0,-2.8,0,5.1,.69,13.2)
 cyl(white,0,4,0,.17,11,.17);cone(white,0,3.9,0,4.4,10,2.5)}
 }else if(plaza){
 place(i,31*s,-s*PI/2);house(18,19,i===14)
 }else{
 const p=place(i,s*20,-s*PI/2)
 const clearance=r.samples.every((a,j)=>j%3||Math.hypot(p.x-a.x,p.z-a.z)>14.4)
 if(clearance&&!(k===2&&i%56===0))house(13+rand()*2,14+Math.floor(rand()*3)*3.4,i%84===0)
 else {place(i,12*s);tree()}
 }
 if(i%28===0&&!plaza&&!sea){place(i,10.8*s);tree()}
 else if(!plaza){
 place(i,9*s);cyl(iron,0,2.65,0,.145,5.3,.145);cyl(iron,0,.46,0,.42,1,.42)
 ball(0xffefb5,0,5.45,0,.94,1.25,.94);cone(iron,0,6.15,0,1.08,.67,1.08)
 if(i%56===14)flag(0,.61,0)
 }
 }
 for(let i=0;i<r.len;i+=3){
 const p=place(i+1.5,7.77*s,0,true)
 if(k===5&&(i<223||i>477&&i<811))box(copper,0,.49,0,.32,.5,3.2*(1-p.turn*7.77*s))
 else box(i%6?white:red,0,.38,0,.51,.85,3.17*(1-p.turn*7.77*s))
 if(i%9===0&&Math.abs(p.turn)>.016&&p.turn*s<0){
 box(black,0,1.56,0,1.84,1.52,.25)
 for(const d of [-1,1])box(yellow,0,1.56+d*.24,.15,.93,.27,.14,0,0,s*d*.61)
 }
 }
 }
 // Traditional steeples above the old town and the terraces of Södermalm.
 if(k===1||k===2){
 origin(69,0,-67)
 box(0xba674c,0,13,0,21,30,31);roof(iron,0,32,0,30,9,43)
 box(0xac5737,0,21,10,11,43,11);cone(copper,0,55,10,15,30,15);ball(yellow,0,70,10,1,1,1)
 }
 stockholm(k,{box,ball,cyl,cone,cap,roof,origin,place,sign:localSign,flag,tree,round})
 if(k===0){
 // Svampen on Stureplan, with a flared concrete roof and kiosk.
 place(12,14)
 cyl(0xddd4bf,0,2.62,0,2.66,5.3,2.66)
 cap(0xf9eed5,0,5.08,0,7.5,1.45,7.5)
 cyl(white,0,5.93,0,12.4,.51,12.4)
 cyl(0xb7af9d,0,6.25,0,12.49,.17,12.49)
 cyl(iron,0,1.93,0,3.45,2.44,3.45)
 for(let i=0;i<10;i++)cyl(cream,1.77*Math.sin(i*.628),1.98,1.77*Math.cos(i*.628),.11,2.55,.11)
 localSign('STUREPLAN',7.9,1.22,0,5.94,6.32,'#1c4784')
 for(let j=0;j<5;j++){place(j*10-18,-13);tree()}
 }
 place(0)
 for(const s of [-1,1]){
 box(iron,s*7.92,3.9,0,.62,8,.68)
 box(blue,s*7.92,2.72,0,.91,4.7,.91)
 box(yellow,s*7.92,3.28,0,.93,.4,.95)
 flag(s*7.92,6,0)
 }
 box(black,0,7.2,0,16.54,2.26,.78)
 for(let i=0;i<8;i++)for(let j=0;j<4;j++)for(const s of [-1,1])box((i+j)%2?white:black,s*(4.42+i*.49),6.43+j*.51,.406,.5,.51,.04)
 localSign(['STUREPLAN','GAMLA STAN','SÖDERMALM','STRANDVÄGEN','ODENPLAN','CENTRALBRON'][k],8.52,2.07,0,7.2,.46)
 add()
}
function sky(parent){
 const dome=new T.Mesh(new T.SphereGeometry(390,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;void main(){
 vec3 d=normalize(dir);float t=smoothstep(-.05,.72,d.y);
 vec3 c=mix(vec3(.86,.95,1.),vec3(.025,.355,.97),pow(t,.46));
 float l=max(dot(d,normalize(vec3(-.6,.53,-.42))),0.);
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
 root.fog=new T.FogExp2(0xc6e8ff,.0068)
 const camera=new T.PerspectiveCamera(59,1,.15,470)
 const sun=new T.DirectionalLight(0xffefd7,2.14)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-162,right:162,bottom:-182,top:182,near:1,far:630})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.09;sun.shadow.bias=-.00015
 const center=point(road,road.len*.47)
 sun.target.position.set(center.x*.49,0,center.z*.63);sun.position.copy(sun.target.position).add(v(-122,271,-117))
 root.add(new T.HemisphereLight(0xebf6ff,0xffdbcd,1.82),sun,sun.target)
 const dome=sky(root)
 ribbon(root,road);city(root,road,r.track)
 renderer.shadowMap.needsUpdate=true
 const cars=r.players.map(p=>kart(root,p.look))
 const particles=Array.from({length:36},()=>{
 const m=new T.Mesh(new T.OctahedronGeometry(.11),new T.MeshBasicMaterial({color:yellow}));root.add(m);m.visible=false;return m
 })
 let index=0,aspect,dim='',quality=1,frames=0,slow=0
 const dest=new T.Vector3(),behind=new T.Vector3()
 function draw(players,dt,now){
 if(dt>0&&dt<.24&&frames++>=15){
  slow=slow*.94+dt*.06
  if(slow>.035&&quality>.59){quality*=.83;slow=0;dim=''}
 }
 const size=innerWidth+'x'+innerHeight
 if(size!==dim){
 dim=size;aspect=innerWidth/innerHeight
 renderer.setPixelRatio(quality*Math.min(1.6,devicePixelRatio,Math.sqrt(1370000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=aspect
 }
 const self=players[me]
 const at=point(road,self.s,self.x)
 const next=point(road,self.s+8)
 const heading=at.h+angleDiff(next.h,at.h)*.23
 const dist=(aspect<1?9.5:9.1)+self.v*.019
 // Bound the chase camera to the roadway, even on a tight inside turn.
 const cam=point(road,self.s-dist,self.x*.74)
 const idealX=at.x-dist*Math.sin(heading),idealZ=at.z+dist*Math.cos(heading)
 const blend=Math.min(1,1.1/Math.max(.01,Math.hypot(idealX-cam.x,idealZ-cam.z)))
 const cx=cam.x+(idealX-cam.x)*blend,cz=cam.z+(idealZ-cam.z)*blend
 const span=Math.hypot(cx-at.x,cz-at.z)
 const y=Math.max(at.y+4.92-at.slope*4,cam.y+3.45)
 camera.position.set(cx,y,cz)
 camera.fov=(aspect<1?72:56)+self.v*.12+(self.boost?5:0)+Math.max(0,8.6-span)*4
 const ahead=Math.min(4,span*.48)
 camera.lookAt(at.x+ahead*Math.sin(heading)-self.x*.16,at.y+1.4+at.slope*ahead,at.z-ahead*Math.cos(heading)-self.x*.16)
 camera.rotateZ(-.018*self.steer)
 camera.updateProjectionMatrix();camera.updateMatrixWorld();dome.position.copy(camera.position)
 for(const p of players){
 const {car,flames}=cars[p.i],q=point(road,p.s,p.x)
 car.position.set(q.x,q.y+.057,q.z)
 const delta=((p.s-self.s+road.len*4.5)%road.len)-road.len*.5
 const blocksView=delta< -1.35&&delta> -14&&Math.abs(self.x-p.x)<2.1
 car.visible=!p.left&&!p.time&&(p.i===me||(!blocksView&&car.position.distanceTo(camera.position)>5.95))
 car.rotation.set(q.slope,-q.h-p.steer*(p.drift?.49:.155),-p.steer*.054,'YXZ')
 for(const flame of flames){flame.visible=p.boost>0;flame.scale.y=1+.56*Math.sin(now*.04)}
 if(p.i!==me){
 const tag=document.getElementById('tag'+p.i)
 dest.copy(car.position);dest.y+=3.95;dest.project(camera)
 tag.hidden=!car.visible||Math.abs(dest.x)>1||Math.abs(dest.y)>1||dest.z>1||dest.z<0||car.position.distanceTo(camera.position)>70
 if(!tag.hidden){tag.style.left=(dest.x*.5+.5)*100+'%';tag.style.top=(.5-.5*dest.y)*100+'%'}
 }
 if((p.drift||p.hit)&&car.visible){
 for(const side of [-1,1]){
 const m=particles[index++%particles.length]
 m.position.copy(behind.set(side,.4,1.45).applyQuaternion(car.quaternion).add(car.position))
 m.material.color.set(p.hit||p.charge>.54?0xffba04:0x26dcff)
 m.visible=true;m.userData.life=.25;m.scale.set(.55,.65,2.1);m.rotation.copy(car.rotation)
 }
 }
 }
 for(const m of particles)if(m.visible){
 m.userData.life-=dt;m.position.y+=dt*1.4;m.visible=m.userData.life>0
 }
 renderer.render(root,camera)
 }
 previous=()=>{
 root.traverse(o=>{
 if(o.isInstancedMesh)o.dispose()
 else if(o.geometry)o.geometry.dispose()
 if(o.material&&o.material!==matte){if(o.material.map&&o.material.map!==shade)o.material.map.dispose();o.material.dispose()}
 })
 sun.shadow.dispose()
 }
 return {draw}
}
