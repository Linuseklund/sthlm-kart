import * as T from 'three'

const stores=['BAGERI','BOKHANDEL','KONDITORI','KAFFE','BLOMMOR','MAT & DELI','KROG','FISKHALL','BISTRO','SÖMMERI','GLASS','HOTELL']
const shopPaint=['#193d35','#6b2822','#273249','#214956','#6a422c','#294238']
function wall(c,n,paint,stories){
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const pale='#ffedcd',shadow='#301a1440',dark='#292832'
 rect(paint,0,0,512,512)
 rect(shadow,0,0,512,18)
 rect(pale,0,5,512,6)
 const cols=n%3===0?4:5
 for(const x of [3,485]){
  rect(shadow,x,0,25,400)
  for(let j=0;j<20;j++)rect('#fff5d366',x,j*20,24,18)
 }
 for(let floor=0;floor<stories;floor++){
  const h=372/stories,w=450/cols
  const y=20+floor*h
  if(n%2===1)rect('#66331339',0,y+h,512,3)
  for(let col=0;col<cols;col++){
   const x=31+col*w+w*.19,ww=w*.62,hh=h*.73
   const frame=n%5===3?'#5a3729':pale
   rect(shadow,x-3,y+11,ww+13,hh+10)
   rect(n%2?'#f7ddb3':paint,x-6,y+6,ww+12,hh+6)
   rect(frame,x,y+9,ww,hh)
   const glass=c.createLinearGradient(0,y,0,y+hh)
   glass.addColorStop(0,dark);glass.addColorStop(.4,'#526e83')
   glass.addColorStop(1,(col+floor+n)%7===0?'#f7bf78':'#314456')
   rect(glass,x+4,y+12,ww-8,hh-7)
   rect('#fffce833',x+5,y+13,ww*.28,hh-10)
   rect(frame,x+ww*.47,y+9,3,hh)
   rect(frame,x,y+hh*.44,ww,3)
   if(n%2)rect(frame,x,y+hh*.75,ww,2)
   rect(pale,x-9,y+8+hh,ww+18,5)
   rect(shadow,x-9,y+13+hh,ww+18,3)
   if(n%3!==0){rect(pale,x-9,y+3,ww+18,5);rect(shadow,x-9,y+8,ww+18,3)}
  }
 }
 rect('#c4ac92',0,394,512,118)
 for(let row=0;row<8;row++)rect(shadow,0,397+row*15,512,2)
 rect(pale,0,394,512,5)
 rect(shadow,0,399,512,6)
 const shop=shopPaint[n%6]
 rect(shop,16,407,480,105)
 for(const x of [23,118,216,309,404]){
  const glass=c.createLinearGradient(0,434,0,510)
  glass.addColorStop(0,'#1b2431');glass.addColorStop(.6,'#42566b');glass.addColorStop(1,'#a46938')
  rect(glass,x,435,84,68)
  rect('#ffe5a7',x+5,438,74,2)
  for(let b=0;b<4;b++)rect('#d7def133',x+6+b*8,442,4,50-b*6)
  rect(shop,x+40,436,3,70)
  if(x===216){rect('#c4a26a',x+7,468,4,15);rect(shop,x,499,84,13)}
 }
 c.fillStyle=pale;c.font='bold 22px serif';c.textAlign='center'
 c.fillText(stores[n].split('').join(' '),256,429,436)
}
export function facades(parent,k,palette,texture){
 // Each district has a shared atlas. All shop fronts are one draw call.
 const tiles=texture(2048,1536,c=>{
  for(let i=0;i<12;i++){
   c.save();c.translate(i%4*512,Math.floor(i/4)*512)
   wall(c,i,'#'+palette[i%palette.length].toString(16).padStart(6,'0'),3+i%3)
   c.restore()
  }
 })
 // Composite the stone frontages into the same atlas as the hand-drawn shops.
 // The race can start before the texture loads, including on slow connections.
 const source=document.getElementById('masonry')
 function decorate(){
  const c=tiles.image.getContext('2d')
  const w=source.naturalWidth/2,h=source.naturalHeight/2
  const order=[[0,3,2,1],[1,1,3,2],[2,1,3,1],[2,0,3,0],[1,3,0,2],[1,2,0,3]][k]
  for(let i=0;i<8;i++){
   const n=i<4?order[i]:order[(i+2)%4]
   const x=i%4*512,y=Math.floor(i/4)*512
   const sx=(n%2)*w+4,sy=Math.floor(n/2)*h+4
   if(i<4)c.drawImage(source,sx,sy,w-8,h-8,x,y,512,512)
   else{
    // One extra storey for the taller blocks. Retain the Swedish shops below.
    c.drawImage(source,sx,sy,w-8,h*.28,x,y,512,147)
    c.drawImage(source,sx,sy+h*.049,w-8,h*.641,x,y+147,512,247)
   }
  }
  tiles.needsUpdate=true
 }
 if(source?.naturalWidth)decorate()
 else if(source?.addEventListener){
  source.addEventListener('load',decorate,{once:true})
  tiles.addEventListener('dispose',()=>source.removeEventListener('load',decorate))
 }
 tiles.anisotropy=4
 const positions=[],uv=[]
 const add=(m,w,h,d,index)=>{
  for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const q=new T.Vector3((x-.5)*w,y*h,d).applyAxisAngle(new T.Vector3(0,1,0),m.yaw)
   positions.push(m.x+q.x,m.y+q.y,m.z+q.z)
   uv.push((index%4+.004+x*.992)/4,1-(Math.floor(index/4)+.996-y*.992)/3)
  }
 }
 function finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map:tiles}))
  mesh.receiveShadow=true;parent.add(mesh)
 }
 return {add,finish}
}
function groundTexture(texture,surface){
 let seed=395
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tex=texture(512,512,c=>{
  c.fillStyle=surface===0?'#565860':'#636268';c.fillRect(0,0,512,512)
  if(surface>0){
   const w=surface===1?32:64,h=surface===1?16:64
   for(let j=0;j<512/h;j++)for(let i=-1;i<512/w;i++){
    const a=surface===1?112+Math.floor(rand()*37):170+Math.floor(rand()*15)
    c.fillStyle='rgb('+a+','+(a-3)+','+(a-8)+')'
    c.fillRect(i*w+(j%2)*w*.5,j*h,w-1,h-1)
   }
  }
  for(let i=0;i<18000;i++){
   c.fillStyle=rand()<.5?'#ffffff1d':'#110e1224'
   c.fillRect(rand()*512,rand()*512,1+rand()*2,1.7)
  }
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
export function streetscape(parent,r,k,texture){
 const layers=Array.from({length:4},()=>({xyz:[],uv:[],rgb:[]}))
 const strip=(i,x1,x2,color,y=0,layer=3,z1=x1,z2=x2)=>{
  const {xyz,uv,rgb}=layers[layer],c=new T.Color(color)
  const vert=(offset,x)=>{
   const a=r.samples[(i+offset+r.len)%r.len]
   xyz.push(a.x+x*Math.cos(a.h),a.y+y,a.z+x*Math.sin(a.h))
   uv.push(x/5,(i+offset)/5);rgb.push(c.r,c.g,c.b)
  }
  vert(0,x1);vert(0,x2);vert(1,z1);vert(1,z1);vert(0,x2);vert(1,z2)
 }
 for(let i=0;i<r.len;i++){
  const a=r.street[i],b=r.street[(i+1)%r.len],w=a.width
  const paving=k===1&&i>210&&i<558
  const hasCrossing=r.junctions.some(n=>i>=n-12&&i<n-9)
  const intersect=a.junction!==undefined
  strip(i,-w,w,0xffffff,0,paving?1:0,-b.width,b.width)
  if(i<2){
   // A flush painted grid marks the finish without an overhead gantry.
   const size=w/Math.floor(w)
   for(let j=-Math.floor(w);j<Math.floor(w);j++)strip(i,j*size,(j+1)*size,(i+j)%2?0xf9f3dc:0x282932,.024)
  }else if(hasCrossing){
   for(let x=-Math.floor(w)+.4;x<w-.7;x+=1.03)strip(i,x,x+.55,0xf5f2dd,.022)
  }else if(!intersect&&!paving&&i%7<3)strip(i,-.074,.074,0xf4efd4,.021)
  for(const side of [-1,1]){
   const x=side*w,xx=side*b.width
   const edge=a.bridge?8.8:a.quay&&side<0?14.5:18
   if(edge===18){
    // Retain a continuous city block behind the curb, including side streets.
    const end=k===2?24:36
    strip(i,side*16,side*end,0x928d82,-.48,3)
   }
   if(k===0&&side>0&&i>=58&&i<=166)strip(i,9,16,0x71a439,.14)
   if(intersect){
    strip(i,x,side*edge,0xffffff,0,0,xx,side*edge)
    if(i===a.junction)strip(i,x+side*2,side*edge,0xd3cfc5,.023)
    continue
   }
   const plaza=k===0&&(i<40||i>r.len-33)||k===1&&i>=354&&i<=446||k===4&&i<60
   strip(i,x,side*edge,plaza?0xe3d9cd:0xffffff,.115,plaza?1:2,xx,side*edge)
   if(plaza){
    for(let d=1.5;d<edge-w-1;d+=3.5)strip(i,x+side*d,x+side*(d+.19),0xe2d6c6,.133,3,xx+side*d,xx+side*(d+.19))
   }else if(!a.bridge&&!a.narrow&&!a.quay&&(k===4||k===2||k===0)&&i>65){
    strip(i,x+side*.35,x+side*1.76,0xb35f50,.132,3,xx+side*.35,xx+side*1.76)
    if(i%5<2)strip(i,x+side*1.77,x+side*1.85,0xf2eee3,.134)
   }
   strip(i,x-side*.2,x,0x44434a,.016,3,xx-side*.2,xx)
   strip(i,x-side*.07,x+side*.21,0xcac0ad,.13,3,xx-side*.07,xx+side*.21)
   if(i>2&&w>6&&!hasCrossing&&i%10<4)strip(i,side*3.1,side*3.22,0xe9e5d7,.018)
   if(side>0&&k===3&&i<224)for(const d of [1.32,2.95])strip(i,d,d+.095,0x333139,.024)
  }
 }
 layers.forEach(({xyz,uv,rgb},i)=>{
  if(!xyz.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({map:i<3?groundTexture(texture,i):null,vertexColors:true,side:T.DoubleSide}))
  m.receiveShadow=true;parent.add(m)
 })
}

export function water(parent,k,texture){
 if(k===0||k===4){
  const plaza=new T.Mesh(new T.PlaneGeometry(1250,1250),new T.MeshLambertMaterial({color:0xb8ab96}))
  plaza.rotation.x=-Math.PI/2
  plaza.position.y=-1.85
  plaza.receiveShadow=true
  parent.add(plaza)
  return null
 }
 let seed=341
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const map=texture(512,512,c=>{
  c.fillStyle='#378caa';c.fillRect(0,0,512,512)
  for(let i=0;i<1950;i++){
   c.fillStyle=rand()<.53?'#064d7626':rand()<.1?'#e7fbffa6':'#b8e3f331'
   c.fillRect(512*rand(),512*rand(),2+rand()*39,1+rand()*3)
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(43,54)
 const lake=new T.Mesh(new T.PlaneGeometry(1250,1250,45,45),new T.MeshLambertMaterial({map}))
 lake.rotation.x=-Math.PI/2
 lake.position.y=k===2?-15:-3
 lake.receiveShadow=true
 parent.add(lake)
 return map
}
