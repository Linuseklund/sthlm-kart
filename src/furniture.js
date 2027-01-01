// Street furniture shares the city instance batches and the race's collision plan.
export function furniture(type,side,{box,cyl,ball}){
 const steel=0x20323b,wood=0xb46838,rim=0xb3b6b3,tyre=0x23252c
 if(type==='bench'){
  for(const z of [-.9,.9]){
   box(steel,0,.49,z,.64,.12,.1)
   for(const x of [-.24,.24])box(steel,x,.32,z,.11,.45,.1)
   box(steel,side*.3,.8,z,.09,.75,.1,0,0,-.15*side)
   box(steel,0,.78,z,.68,.069,.09)
   box(steel,-side*.27,.65,z,.07,.29,.085)
  }
  for(let j=-2;j<=2;j++)box(wood,j*.13,.57,0,.115,.07,2.4)
  for(let j=0;j<3;j++)box(wood,side*(.26+j*.022),.85+j*.145,0,.075,.126,2.4,0,0,-.15*side)
 }else if(type==='planter'){
  box(steel,0,.38,0,.94,.52,2.33)
  box(0x485857,0,.64,0,1.03,.12,2.42)
  for(let j=-4;j<=4;j++){
   const x=.14*Math.sin(j*2.7),z=j*.245
   ball(j%2?0x508531:0x36662c,x,.82,z,.7,.63,.61)
   for(const d of [-1,1])ball(j%3?0xdd4442:0xffdd52,x+d*.19,1.02+.1*Math.cos(j*d),z,.23,.22,.21)
  }
 }else if(type==='cycle'){
  for(const z of [-1.4,1.4])cyl(steel,0,.58,z,.09,1,.09)
  box(steel,0,1.06,0,.09,.08,2.85)
  for(const d of [-1,1]){
   const x=.29*d,z=d*.47,paint=d<0?0xc7482b:0x407c93
   for(const wheel of [-.61,.61]){
    for(let j=0;j<10;j++){
     const a=j*Math.PI/5
     box(tyre,x,.5+.36*Math.cos(a),z+wheel+.36*Math.sin(a),.068,.068,.25,0,a)
    }
    for(let j=0;j<4;j++)box(rim,x,.5,z+wheel,.021,.022,.68,0,j*Math.PI/4)
    cyl(steel,x,.5,z+wheel,.11,.12,.11,0,0,Math.PI/2)
   }
   box(paint,x,.51,z-.28,.069,.06,.7)
   box(paint,x,.78,z-.38,.059,.73,.057,0,.66)
   box(paint,x,.82,z+.53,.063,.77,.063,0,-.19)
   box(paint,x,.74,z+.21,.06,.063,.73,0,-.83)
   box(paint,x,1,z+.13,.066,.059,.64)
   box(steel,x,.81,z-.09,.06,.7,.058,0,-.22)
   box(tyre,x,1.14,z-.19,.18,.079,.32)
   box(steel,x,1.21,z+.44,.43,.062,.059)
  }
 }
}

// Widening the asphalt can overtake a mapped trunk. Snap just those
// trees to the new pavement. Check nearby bends as well as the nearest point.
export function kerbTrees(road,trees){
 const nearby=new Map(),cell=(x,z)=>Math.floor(x/16)*1000+Math.floor(z/16)
 road.samples.forEach((p,i)=>{
  const id=cell(p.x,p.z)
  if(!nearby.has(id))nearby.set(id,[])
  nearby.get(id).push({...p,margin:road.street[i].width+1.65})
 })
 const occupied=road.blocks.map(({s,x,w,d})=>{
  const p=road.samples[s],c=Math.cos(p.h),sn=Math.sin(p.h)
  return {x:p.x+x*c,z:p.z+x*sn,c,sn,w:w/2+.5,d:d/2+.5}
 })
 return trees.map(([x,z])=>{
  const id=cell(x,z),points=[]
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const group=nearby.get(id+1000*i+j)
   if(group)points.push(...group)
  }
  for(let pass=0;pass<4;pass++){
   let extra=0,base
   for(const p of points){
    const gap=p.margin-Math.hypot(p.x-x,p.z-z)
    if(gap>extra){base=p;extra=gap}
   }
   if(extra<.01)break
   const a=Math.atan2(z-base.z,x-base.x)
   x+=Math.cos(a)*extra;z+=Math.sin(a)*extra
  }
  return [x,z]
 }).filter(([x,z])=>!occupied.some(b=>{
  const dx=x-b.x,dz=z-b.z
  return Math.abs(dx*b.c+dz*b.sn)<b.w&&Math.abs(dz*b.c-dx*b.sn)<b.d
 }))
}
