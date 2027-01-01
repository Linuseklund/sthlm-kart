import {pbr} from './materials.js'
import {stoneStreet} from './paving.js'
import {facadeOrder} from './windows.js'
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
  // Pendant lamps, shelves and merchandise sit behind cool reflected glass.
  for(const dx of [18,61]){
   const y=451+(n+x+dx)%8
   const lamp=c.createRadialGradient(x+dx,y,0,x+dx,y,19)
   lamp.addColorStop(0,'#ffb44cab');lamp.addColorStop(1,'#ffb44c00')
   rect(lamp,x+dx-18,y-16,36,32)
   rect('#2d2424',x+dx-1,436,2,y-437)
   rect('#ffd57e',x+dx-5,y-3,10,5);rect('#fff4cd',x+dx-3,y+1,6,2)
  }
  if(x!==216){
   for(const shelf of [478,492]){
    for(let b=0;b<10;b++){
     const g=(n+x*7+b*3+shelf)%11
     rect(['#a25c3b','#efd29a','#6e8965','#d08841','#cfbc8a'][g%5],x+4+b*7.6,shelf-4-g*.67,5.6,4+g*.67)
    }
    rect('#694328',x+1,shelf,82,3);rect('#e7c68b',x+1,shelf,82,1)
   }
  }
  rect('#ffe5a7',x+5,438,74,2)
  for(let b=0;b<4;b++)rect('#d7def133',x+6+b*8,442,4,50-b*6)
  c.fillStyle='#aedbff26'
  c.beginPath();c.moveTo(x,436);c.lineTo(x+80,436);c.lineTo(x+24,481);c.lineTo(x,485);c.fill()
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
  const order=facadeOrder[k]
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
 return tiles
}
export function groundTexture(texture,surface){
 let seed=395
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tex=texture(512,512,c=>{
  c.fillStyle=surface===0?'#565860':surface===3?'#a29e96':'#636268';c.fillRect(0,0,512,512)
  if(surface>0){
   const w=surface===1?32:64,h=surface===1?16:64
   for(let j=0;j<512/h;j++)for(let i=-1;i<512/w;i++){
    const a=surface===1?112+Math.floor(rand()*37):surface===3?171+Math.floor(rand()*11):170+Math.floor(rand()*15)
    const x=i*w+(j%2)*w*.5,y=j*h
    c.fillStyle='rgb('+a+','+(a-3)+','+(a-8)+')'
    c.beginPath();c.roundRect(x,y,w-1,h-1,surface===1?3:1.5);c.fill()
    c.fillStyle='#ffefd648';c.fillRect(x+3,y,w-7,1.3)
   }
  }else{
   // Aggregate and tyre wear are baked once and filtered with mipmaps.
   for(let i=0;i<180;i++){
    const x=rand()*512,y=rand()*512,r=rand()*46+6
    const wash=c.createRadialGradient(x,y,0,x,y,r)
    wash.addColorStop(0,rand()<.5?'#b49d8019':'#17121d29')
    wash.addColorStop(1,'#10151f00')
    c.fillStyle=wash;c.fillRect(x-r,y-r,r*2,r*2)
   }
   // Repaired seams and short fissures embedded in the aggregate.
   for(let j=0;j<5;j++){
    let x=rand()*410+30,y=rand()*320+15
    c.beginPath();c.moveTo(x,y)
    for(let n=0;n<11;n++){x+=(rand()-.52)*16;y+=3+rand()*11;c.lineTo(x,y)}
    c.strokeStyle='#26253268';c.lineWidth=1.2;c.stroke()
    c.strokeStyle='#30283823';c.lineWidth=4;c.stroke()
   }
   for(const x of [156,362]){
    const fade=c.createLinearGradient(x-48,0,x+48,0)
    fade.addColorStop(0,'#26273500');fade.addColorStop(.5,'#2627352b');fade.addColorStop(1,'#26273500')
    c.fillStyle=fade;c.fillRect(x-48,0,96,512)
   }
  }
  const image=c.getImageData(0,0,512,512)
  const pixels=image.data
  for(let i=0;i<pixels.length;i+=4){
   const grain=(rand()+rand()-1)*(surface?36:55)
   for(let channel=0;channel<3;channel++)pixels[i+channel]+=grain
  }
  c.putImageData(image,0,0)
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
export function streetscape(parent,r,k,texture){
 const layers=new Map()
 const strip=(i,x1,x2,color,y=0,layer=3,z1=x1,z2=x2,top=y)=>{
  const key=layer+4*Math.floor(i/180)
  if(!layers.has(key))layers.set(key,{xyz:[],uv:[],rgb:[]})
  const {xyz,uv,rgb}=layers.get(key),c=new T.Color(color)
  const vert=(offset,x,level=y)=>{
   const a=r.samples[(i+offset+r.len)%r.len]
   xyz.push(a.x+x*Math.cos(a.h),a.y+level,a.z+x*Math.sin(a.h))
   // Soften the foot of the kerb and the outer edge of the pavement.
   const fade=layer===2?(Math.abs(x)>r.street[(i+offset)%r.len].width+.1?.7:.97):1
   uv.push(x/5,(i+offset)/5);rgb.push(c.r*fade,c.g*fade,c.b*fade)
  }
  vert(0,x1);vert(0,x2,top);vert(1,z1);vert(1,z1);vert(0,x2,top);vert(1,z2,top)
 }
 for(let i=0;i<r.len;i++){
  const a=r.street[i],b=r.street[(i+1)%r.len],w=a.width
  const paving=stoneStreet(a,k,i)
  const hasCrossing=r.junctions.some(n=>i>=n-12&&i<n-9)
  const intersect=a.junction!==undefined
  const lanes=w>=8.25&&a.lanes<3?4:a.lanes
  strip(i,-w,w,0xffffff,0,paving?1:0,-b.width,b.width)
  if(i<2){
   // A flush painted grid marks the finish without an overhead gantry.
   const size=w/Math.max(1,Math.floor(w))
   for(let j=-Math.floor(w);j<Math.floor(w);j++)strip(i,j*size,(j+1)*size,(i+j)%2?0xf9f3dc:0x282932,.024)
  }else if(hasCrossing){
   for(let x=-Math.floor(w)+.4;x<w-.7;x+=1.03)strip(i,x,x+.55,0xf5f2dd,.022)
  }else if(!intersect&&!paving&&(a.lanes!==1||w>5.3)&&lanes!==3&&i%7<3)strip(i,-.074,.074,0xf4efd4,.021)
  for(const side of [-1,1]){
   const x=side*w,xx=side*b.width
   const edge=a.pavement[side<0?'left':'right']
   if(intersect&&!a.bridge)continue
   const nextEdge=b.pavement[side<0?'left':'right']
   if(!a.narrow)strip(i,x,side*edge,0xffffff,.115,2,xx,side*nextEdge)
   if(!a.narrow&&a[side<0?'left':'right'].kind==='parked'){
    strip(i,x+side*.37,x+side*3.47,0x73757c,.122,3,xx+side*.37,xx+side*3.47)
   }else if(!a.bridge&&!a.narrow&&edge>w+2.6&&(k===4||k===2)&&i>65){
    strip(i,x+side*.35,x+side*1.76,0xb35f50,.132,3,xx+side*.35,xx+side*1.76)
   }
   if(a.narrow)continue
   // A granite lip with a vertical face, joint and darker gutter. Keep
   // the dashed centre paint and solid edge guides apart on the approaches.
   strip(i,x-side*.39,x,0x44434a,.016,3,xx-side*.39,xx)
   strip(i,x-side*.15,x,0x34343b,.018,3,xx-side*.15,xx)
   strip(i,x-side*.07,x-side*.07,0x827d78,0,3,xx-side*.07,xx-side*.07,.13)
   if(w>5.1&&!paving&&!hasCrossing&&i>2){
    strip(i,x-side*.58,x-side*.46,0xe3e0d4,.021,3,xx-side*.58,xx-side*.46)
   }
   if(!a.bridge&&i%29===7)for(let q=0;q<5;q++){
    const offset=.055+.058*q
    strip(i,x-side*offset,x-side*(offset+.032),0x212433,.023,3,xx-side*offset,xx-side*(offset+.032))
   }
   strip(i,x-side*.07,x+side*.21,i%2?0xcac0ad:0xb9b09f,.13,3,xx-side*.07,xx+side*.21)
   if(i>2&&!intersect&&!paving&&!hasCrossing&&i%7<3&&lanes>=3){
    const t=lanes===3?w/3:w/2
    const nextT=b.width/(lanes===3?3:2)
    strip(i,side*(t-.073),side*(t+.073),0xe9e5d7,.021,3,side*(nextT-.073),side*(nextT+.073))
   }
   if(side<0&&k===3&&i<758)for(const d of [3.18,4.62]){
    strip(i,d-.036,d+.113,0x2d2c32,.024)
    strip(i,d,d+.064,0x939a9e,.027)
   }
  }
 }
 // Direction arrows laid flat along the actual slope before major turns.
 // Use the existing road paint mesh so guides cost no extra draw calls.
 for(let s=32;s<r.len-33;s++){
  const bend=r.samples[s+23].curve
  const a=r.street[s]
  if(Math.abs(bend)<.044||a.width<5||a.narrow||a.tunnel||a.kind==='pedestrian'||a.junction!==undefined)continue
  if(r.junctions.some(n=>Math.abs(s+10-n)<6))continue
  const x=a.width*(a.lanes===3?.65:a.width>8.25?.26:.48)
  const turn=Math.sign(bend)
  strip(s,x-.14,x+.14,0xe9e5d6,.028)
  strip(s+1,x-.14,x+.14,0xe9e5d6,.028)
  strip(s+2,x-.14,x+.14,0xe9e5d6,.028,3,x+turn*.75-.21,x+turn*.75+.21)
  strip(s+3,x+turn*.75-.62,x+turn*.75+.62,0xe9e5d6,.028,3,x+turn*1.5,x+turn*1.5)
  s+=56
 }
 const materials=Array.from({length:4},(_,i)=>pbr(i?'stone':'asphalt',{map:i<3?groundTexture(texture,i):null,vertexColors:true,side:T.DoubleSide}))
 // Finer aggregate and a faint blue-grey sheen at grazing angles.
 const roadShader=materials[0].onBeforeCompile
 materials[0].onBeforeCompile=shader=>{
  roadShader(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 grains=texture2D(map,vMapUv*3.23).rgb;
   diffuseColor.rgb*=clamp(.65+grains*3.5,.75,1.3);
   float sheen=pow(1.-abs(normalize(vViewPosition).y),5.);
   diffuseColor.rgb+=sheen*vec3(.019,.028,.041);
  `)
 }
 layers.forEach(({xyz,uv,rgb},key)=>{
  if(!xyz.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const m=new T.Mesh(geo,materials[key%4])
  m.receiveShadow=true;parent.add(m)
 })
}
