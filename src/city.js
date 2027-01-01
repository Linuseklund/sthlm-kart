import {pitchedRoof} from './roof.js'
import {windowWall} from './windows.js'
import * as T from 'three'
import {cityData,points} from './cartography.js'
import {facades,groundTexture} from './architecture.js'

// Partition the extrusions, including courtyards, into batches that can be
// culled independently. Coordinates are shared with the atlas and collision data.
function surface(parent,material,cast=false){
 const positions=[],colors=[],uv=[]
 const color=new T.Color()
 function vertex(x,y,z,c,u=0,v=0){
  positions.push(x,y,z)
  if(material.vertexColors){color.set(c);colors.push(color.r,color.g,color.b)}
  if(material.map)uv.push(u,v)
 }
 function quad(a,b,c,d,paint){
  for(const p of [a,b,c,a,c,d])vertex(...p,paint)
 }
 function top(rings,y,c,texture=false){
  const paths=rings.map(r=>points(r).map(([x,z])=>new T.Vector2(x,z)))
  const triangles=T.ShapeUtils.triangulateShape(paths[0],paths.slice(1)),coords=paths.flat()
  for(const tri of triangles)for(let i=2;i>=0;i--){
   const {x,y:z}=coords[tri[i]]
   vertex(x,y,z,c,texture?x/8:0,texture?z/8:0)
  }
 }
 function finish(){
  if(!positions.length)return
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]]){
   if(data.length)g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  }
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true;mesh.castShadow=cast;parent.add(mesh)
 }
 return {vertex,quad,top,finish}
}
export function foundations(root,k,texture){
 const data=cityData[k],material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 // Extend the granite paving out to the actual buildings and across
 // the squares. Use a single world-space scale for the side streets too.
 const stone=new T.MeshLambertMaterial({map:groundTexture(texture,3),side:T.DoubleSide})
 stone.map.anisotropy=1
 const paving=surface(root,stone)
 const ground=surface(root,material)
 const corners=[[-5000,-4000],[-5000,4000],[5000,4000],[5000,-4000]]
 paving.quad(...corners.map(([x,z])=>[x,-.34,z,x/5,z/5]),0xffffff)
 for(const rings of data.plazas)paving.top(rings,-.16,0xffffff,true)
 paving.finish()
 for(const rings of data.parks)ground.top(rings,-.27,0x71a348)
 for(const [width,bridge,row] of data.streets){
  const path=points(row)
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[a,b]=path[i],dx=a-x,dz=b-z
   const d=Math.hypot(dx,dz)
   if(d<.1)continue
   const w=Math.min(8,width/20),nx=-dz*w/d,nz=dx*w/d
   const y=bridge?-.065:-.135
   ground.quad([x+nx,y,z+nz],[a+nx,y,b+nz],[a-nx,y,b-nz],[x-nx,y,z-nz],0x68676b)
  }
 }
 ground.finish()
 if(!data.water.length)return
 let seed=341
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const map=texture(256,256,c=>{
  c.fillStyle='#226582';c.fillRect(0,0,256,256)
  for(let i=0;i<800;i++){
   c.fillStyle=rand()<.5?'#064d7626':'#b8e3f331'
   c.fillRect(rand()*256,rand()*256,1+rand()*19,1+rand())
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 // Combine two scales of wind ripples with a bright horizon reflection.
 const lake=new T.MeshLambertMaterial({map,side:T.DoubleSide})
 lake.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 waterUV=vMapUv;
   float farSky=pow(1.-abs(normalize(vViewPosition).y),5.);
   float ripples=sin(waterUV.y*45.+sin(waterUV.x*8.))*.5+
                 sin(waterUV.y*97.+waterUV.x*12.+sin(waterUV.x*17.))*.5;
   float sparkle=smoothstep(.72,1.,ripples)*(1.-smoothstep(20.,95.,length(vViewPosition)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.68,.94),.7*farSky)+(.043*ripples+sparkle*.52)*(1.-smoothstep(40.,115.,length(vViewPosition)));
  `)
 }
 const water=surface(root,lake)
 for(const rings of data.water)water.top(rings,-.19,0xffffff,true)
 water.finish()
 return map
}
const masonry=new Map([[29368,0x99422d],[23841420,0xad5237],[8049504,0xc17a42],[34394,0xdea870],
 [31990167,0xcd6b31],[25037620,0xe9b341],[35275663,0xffefd7],[406181935,0xb03026],[406181936,0xe29d3f]])
const portals=new Set([27738968,37265280,176206633,1350678181])
export function buildings(parent,k,palette,texture,detail,ornaments){
 const tiles=facades(parent,k,palette,texture)
 const wall=new T.MeshLambertMaterial({map:tiles})
 // Cool panes pick up sky light at grazing angles. Keep the warm plaster
 // and the brass lettering matte, without drawing a second reflection pass.
 wall.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 tint=diffuseColor.rgb;
   float glass=smoothstep(.011,.078,tint.b-tint.r)*(1.-smoothstep(.21,.6,tint.r));
   vec3 eye=normalize(vViewPosition);
   vec3 reflected=inverseTransformDirection(reflect(-eye,normalize(vNormal)),viewMatrix);
   float gleam=.035+.17*pow(1.-abs(dot(eye,normalize(vNormal))),3.);
   float sky=smoothstep(-.12,.28,reflected.y);
   diffuseColor.rgb+=glass*gleam*mix(vec3(.24,.34,.43),vec3(.69,.85,.96),sky);
  `)
 }
 const trim=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const batches=new Map()
 // Keep only one block's expanded vertex arrays in memory at a time.
 for(const building of cityData[k].buildings){
  const [id,,ring]=building
  if(k===2&&id===103570725||k===4&&id===35275663)continue
  const key=Math.floor(ring[0]/550)+100*Math.floor(ring[1]/550)
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(building)
 }
 for(const block of batches.values()){
  const stone=surface(parent,wall,true),roof=surface(parent,trim,true)
  for(const [id,decimeters,...rings] of block){
   const base=k===5&&portals.has(id)?7:-.36
   const height=Math.max(base+3,id===152108308?4:decimeters/10)
   const h=height-Math.min(2.4,(height-base)*.13)
   const cap=[0x414553,0x346861,0x444146,0x48525c,0x6a483d][id%5]
   const solid=masonry.get(id)
   const variant=id===1347941204?0:id===1347941213?3:id%12
   const sx=variant%4,sy=Math.floor(variant/4)
   if(base>0)roof.top(rings,height,cap)
   else pitchedRoof(rings,h,height,cap,roof,ornaments.chimney)
   for(const row of rings){
    const outline=points(row)
    for(let j=0;j<outline.length;j++){
     const [x,z]=outline[j],[a,b]=outline[(j+1)%outline.length]
     const dx=a-x,dz=b-z,len=Math.hypot(dx,dz)
     if(len<.02)continue
     const nx=dz/len,nz=-dx/len
     const band=(low,high,c,off=0)=>roof.quad([x+nx*off,low,z+nz*off],[x+nx*off,high,z+nz*off],[a+nx*off,high,b+nz*off],[a+nx*off,low,b+nz*off],c)
     if(base>0)band(h,height,cap)
     else{
      // Sweep the cornice along the facade with mitred returns at corners.
      const eave=(i,d,y)=>{
       const u=outline[(i+outline.length-1)%outline.length],v=outline[i%outline.length],w=outline[(i+1)%outline.length]
       const normal=(a,b)=>{
        const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
        return [(b[1]-a[1])/l,(a[0]-b[0])/l]
       }
       const a=normal(u,v),b=normal(v,w),t=d/Math.max(.5,1+a[0]*b[0]+a[1]*b[1])
       return [v[0]+t*(a[0]+b[0]),h+y,v[1]+t*(a[1]+b[1])]
      }
      let l=eave(j,0,-.34),r=eave(j+1,0,-.34)
      for(const [d,dy,c] of [[.13,-.31,0xb09273],[.15,-.21,0xffebce],[.32,-.105,0xe3c7a8],[.34,0,0xffefdc],[0,0,cap]]){
       const a=eave(j,d,dy),b=eave(j+1,d,dy)
       roof.quad(l,a,b,r,c);l=a;r=b
      }
     }
     const n=Math.max(1,Math.round(len/Math.max(9,Math.min(18,h*.73))))
     const near=base<0&&detail(id,x,z,dx,dz,len,h,height,n,solid)
     if(near)ornaments.cornice(id,x,z,dx,dz,len,h)
     if((near&&len/n>=5)||(height<6&&len>3)){
      for(let m=0;m<n;m++){
       const at=(u,v,d)=>[x+dx*(m+1-u)/n+nx*d,h-(h-base)*v,z+dz*(m+1-u)/n+nz*d]
       windowWall(k,variant,len/n,h-base,at,stone,roof,height<6?palette[id%palette.length]:solid,ornaments.windowBars)
      }
      continue
     }
     if(solid||len<1.6||height<6){
      band(base,h,solid||palette[id%palette.length])
      if(solid&&len>2.65){
       const windows=Math.floor(len/3.3),floors=Math.max(1,Math.round((h-base)/4))
       for(let f=0;f<floors;f++)for(let m=0;m<windows;m++){
        const center=(m+.5)/windows,y=base+(f+.55)*(h-base)/floors
        const edge=(u,v,d=.07)=>[x+dx*center-nz*u+nx*d,y+v,z+dz*center+nx*u+nz*d]
        roof.quad(edge(-.75,-1.13),edge(-.75,1.13),edge(.75,1.13),edge(.75,-1.13),0x29354a)
        roof.quad(edge(-.92,-1.26),edge(-.92,-1.12),edge(.92,-1.12),edge(.92,-1.26),0xffe6c6)
        if(k===1||id===29368){
         roof.quad(edge(-.04,-1.12,.1),edge(-.04,1.13,.1),edge(.04,1.13,.1),edge(.04,-1.12,.1),0xeacaaa)
         roof.quad(edge(-.75,.3,.11),edge(-.75,.4,.11),edge(.75,.4,.11),edge(.75,.3,.11),0xeacaaa)
        }
       }
      }
     }else{
      for(let m=0;m<n;m++){
       const put=(u,v)=>stone.vertex(x+dx*(m+u)/n,base+(h-base)*v,z+dz*(m+u)/n,0,(sx+.996-u*.992)/4,1-(sy+.996-v*.992)/3)
       put(0,0);put(0,1);put(1,1);put(0,0);put(1,1);put(1,0)
      }
     }
    }
   }
  }
  stone.finish();roof.finish()
 }
}

// Distant shores use one instanced material. Window frequency follows the
// size of each block, fading out when a pane is smaller than a pixel.
export function skyline(){
 const wall=new T.MeshLambertMaterial()
 wall.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 blockFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float width=mix(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz),abs(normal.x));
   float height=length(instanceMatrix[1].xyz);
   blockFace=vec3(uv*max(vec2(1.),floor(vec2(width/3.5,height/3.6))),height*abs(1.-abs(normal.y)));
  `)
  shader.fragmentShader='varying vec3 blockFace;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 grid=abs(fract(blockFace.xy)-.5);
   vec2 blur=min(vec2(.25),fwidth(blockFace.xy)*.5);
   vec2 glass=1.-smoothstep(vec2(.20,.29)-blur,vec2(.21,.30)+blur,grid);
   float weight=1.-smoothstep(.36,1.,max(blur.x,blur.y)*3.);
   float windowMask=mix(.22,glass.x*glass.y,weight)*step(4.,blockFace.z);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.105,.15),windowMask*.78);
  `)
 }
 return wall
}
