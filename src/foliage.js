import {pbr} from './materials.js'
import * as T from 'three'

// One cutout cluster repeated around a volume, with soft normals radiating
// from the crown. The holes between leaves also break up the cast shadow.
export function crowns(root,texture,span=0){
 const width=span||126
 let seed=6841
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const leaves=texture(256,256,c=>{
  for(let i=0;i<96;i++){
   const a=i*2.4,r=89*Math.sqrt(random()),x=128+r*Math.cos(a),y=128+r*Math.sin(a)
   const light=98+Math.floor(random()*75+(128-y)*.37)
   for(let j=0;j<14;j++){
    const u=x+random()*48-24,v=y+random()*42-21
    const l=Math.min(255,light+Math.floor(random()*63))
    c.fillStyle='rgb('+l+','+Math.min(255,l+19)+','+Math.floor(l*.9)+')'
    c.beginPath();c.ellipse(u,v,6+random()*5,3+random()*4,a+j*.56,0,Math.PI*2);c.fill()
   }
  }
 })
 const mat=pbr('leaf',{map:leaves,vertexColors:true,alphaTest:.39,side:T.DoubleSide})
 const vertices=[],normal=[],color=[],texcoords=[]
 for(let i=0;i<36;i++){
  const h=1-(i+.5)/18,a=i*2.39996,u=Math.sqrt(1-h*h)
  const n=new T.Vector3(u*Math.cos(a),h,u*Math.sin(a))
  const center=n.clone().multiplyScalar(2.5+random()*.86)
  const tangent=new T.Vector3(-Math.sin(a),0,Math.cos(a))
  const up=new T.Vector3().crossVectors(n,tangent)
  if(up.y<0){up.negate();tangent.negate()}
  const tint=new T.Color().lerpColors(new T.Color(0x548550),new T.Color(0xfaffac),Math.min(1,.52+h*.5+random()*.17))
  const size=1.65+random()*.62
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   const p=center.clone().addScaledVector(tangent,size*x).addScaledVector(up,size*y)
   vertices.push(p.x,p.y*.94,p.z)
   const dir=p.normalize();dir.y+=.46;dir.normalize()
   normal.push(dir.x,dir.y,dir.z);texcoords.push(.5+.5*x,.5+.5*y)
   color.push(tint.r,tint.g,tint.b)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,data,size] of [['position',vertices,3],['normal',normal,3],['uv',texcoords,2],['color',color,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
 const cells=new Map()
 return {
  place(x,y,z){
   const key=Math.floor(x/width)+':'+Math.floor(z/width)
   if(!cells.has(key))cells.set(key,[])
   const height=.91+random()*.2,breadth=.86+random()*.22
   const matrix=new T.Matrix4().makeRotationY(random()*6.28).scale(new T.Vector3(breadth,height,breadth))
   matrix.setPosition(x,y+8.23+(height-1)*3,z)
   cells.get(key).push([matrix,new T.Color([0x90ba4c,0x82ad48,0xb0c943,0x80b453][Math.floor(random()*4)])])
  },
  finish(){
   for(const [key,list] of cells){
    const mesh=new T.InstancedMesh(geo,mat,list.length)
    list.forEach(([m,tint],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint)})
    mesh.castShadow=mesh.receiveShadow=mesh.userData.ownGeometry=true
    if(span)mesh.userData.cell=key.split(':').map(n=>(+n+.5)*span)
    root.add(mesh)
   }
  }
 }
}

// Give distant parks a treeline where the map has a park boundary but
// no individual tree records. Keep these low-detail crowns off the course.
export function distantGroves(road,parks,batch){
 const occupied=new Set()
 const key=(x,z)=>Math.floor(x/9)*10000+Math.floor(z/9)
 const nearby=new Set()
 for(const p of road.samples){
  const cell=key(p.x,p.z)
  if(nearby.has(cell))continue
  nearby.add(cell)
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)occupied.add(cell+i*10000+j)
 }
 const palette=[0x436d3d,0x59823b,0x6a873e,0x567d40]
 for(const [row] of parks){
  if(row.length<12)continue
  for(let i=0;i<row.length;i+=2){
   const x=row[i]/5,z=row[i+1]/5,id=key(x,z)
   if(occupied.has(id))continue
   occupied.add(id)
   const size=6+Math.abs(id)%5
   batch.ball(palette[Math.abs(id)%4],x,size*.64,z,size*1.12,size*1.18,size)
   batch.ball(0x44643b,x+2,size*.32,z-1,size*.67,size*.76,size*.7)
  }
 }
}
