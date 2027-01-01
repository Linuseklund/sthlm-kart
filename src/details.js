// Project architectural details from the outside of a mapped wall. Only
// street-facing walls close to the circuit need the extra relief.
export function frontage(road,kit){
 const size=28,key=(x,z)=>Math.floor(x/size)*1000+Math.floor(z/size)
 const cells=new Map()
 for(let i=0;i<road.len;i+=3){
  const p=road.samples[i]
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   const k=key(p.x,p.z)+u*1000+v
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push({...p,margin:road.street[i].width+2.55})
  }
 }
 const {origin,box,cyl}=kit
 return function detail(id,x,z,dx,dz,len,h,H,n,solid){
  if(len<5||h<6)return
  const mx=x+dx/2,mz=z+dz/2,nx=dz/len,nz=-dx/len
  const nearby=cells.get(key(mx,mz))
  if(!nearby?.some(p=>Math.hypot(p.x-mx,p.z-mz)<30&&(p.x-mx)*nx+(p.z-mz)*nz>1))return
  // Keep the chase camera clear along both edges of tight streets.
  const tight=nearby.some(p=>{
   const along=Math.max(0,Math.abs((p.x-mx)*nz-(p.z-mz)*nx)-len/2)
   return Math.hypot(along,(p.x-mx)*nx+(p.z-mz)*nz)<p.margin
  })
  const iron=0x253343,stone=0xffe6c6,tin=0x506167
  origin(mx,0,mz,Math.atan2(nx,nz))
  box(stone,0,h-.19,.18,len,.27,.39)
  box(tin,0,h+.01,.19,len,.11,.44)
  box(0x706354,0,.2,.04,len,.4,.14)
  if(len>11&&H>12){
   if(!tight)for(const side of [-1,1]){
    const a=side*(len*.5-.25)
    cyl(tin,a,h*.5,.16,.17,h,.17)
    for(let i=1;i<h;i+=4)box(iron,a,i,.17,.22,.11,.2)
   }
   for(let j=0;j<Math.ceil(len/18);j++){
    const u=len*((j+.4)/Math.ceil(len/18)-.5)
    box(0x724034,u,H+.64,-1.92,1.05,1.5,.9)
    box(0x423e41,u,H+1.4,-1.92,1.27,.15,1.11)
    for(const s of [-1,1])cyl(tin,u+.25*s,H+1.63,-1.92,.28,.35,.28)
   }
  }
  if(!solid&&id%12>=4&&h>8&&len/n>5&&!(road.k===1&&tight)){
   // Match the projecting shop frames to the ground floor of the facade
   // atlas. Shallow stone trim also fits streets too tight for balconies.
   const scale=(h+.36)*.992/512,top=h-(h+.36)*.004
   const y=pixel=>top-pixel*scale
   const bay=len/n
   const paint=[0x193d35,0x6b2822,0x273249,0x214956,0x6a422c,0x294238][id%6]
   box(stone,0,y(398),.14,len,.18,.34)
   for(let j=0;j<n;j++){
    const u=bay*(j+.5-n/2)
    const col=pixel=>u+(pixel-256)*bay/(512*.992)
    for(const x of [16,113,209,304,399,496]){
     const w=bay*.017
     box(paint,col(x),y(469),.084,w,69*scale,.18)
     box(0xe4c492,col(x),y(434),.12,w+.045,.089,.2)
    }
    box(paint,u,y(433),.098,bay*.94,.1,.22)
    box(0xb78e57,u,y(409),.12,bay*.94,.062,.27)
    for(const x of [249,268])box(0xe9bd75,col(x),y(472),.17,.055,.49,.11)
    if(id%12>=8){
     const rows=3+id%3,cols=id%3===0?4:5
     for(let f=0;f<rows;f++){
      const base=20+(f+.73)*372/rows+10
      for(let m=0;m<cols;m++){
       const x=col(31+(m+.5)*450/cols)
       box(stone,x,y(base),.11,bay*.145,.111,.29)
       if(!tight&&f===rows-1)box(0xffedce,x,y(base-.73*372/rows-5),.15,bay*.148,.15,.34)
      }
     }
    }
   }
  }
  if(tight||solid||id===1347941203||id===1347941204||id===1347941213||id===24210110||h<10)return
  const bay=len/n
  const lintel=Math.max(3.2,(h+.36)*.227-.36)
  box(stone,0,lintel,.16,len,.18,.36)
  box(0x8a755e,0,lintel-.14,.13,len,.09,.26)
  for(let j=0;j<n;j++){
   const u=bay*(j+.5-n/2)
   if(bay>=8&&(id+j)%3===1&&lintel>3.32){
    const cloth=[0x304c47,0x972d26,0x25394f,0x9b5932][id%4]
    const w=bay*.76/17
    for(let a=-8;a<=8;a++){
     const c=a%2||id%2?cloth:stone
     box(c,u+a*w,lintel-.5,.78,w+.008,.08,1.65,0,.36)
     box(c,u+a*w,lintel-.87,1.53,w+.008,.19,.085)
    }
   }
   if(bay>8&&(id+j)%4===2&&h>13){
    // Wrought-iron balconies with projecting stone slabs and a brass rail.
    for(const f of [.34,.59]){
     const y=h*f,w=Math.min(4.5,bay*.42)
     box(stone,u,y,.63,w+.24,.2,1.3)
     box(iron,u,y+.21,1.16,w,.075,.09)
     box(iron,u,y+1.12,1.16,w,.09,.09)
     box(0xd2a65e,u,y+1.19,1.16,w,.05,.1)
     for(const side of [-1,1])box(iron,u+w*.5*side,y+1.12,.58,.08,.08,1.2)
     for(let q=0;q<=14;q++)box(iron,u+w*(q/14-.5),y+.63,1.16,.045,1.06,.045)
     if(f<.5){
      box(0x7d3827,u,y+.89,1.25,1.4,.28,.34)
      for(let q=-3;q<=3;q++)kit.ball(q%2?0xd14240:0x507931,u+q*.2,y+1.11,1.25,.27,.28,.3)
     }
    }
   }
  }
 }
}
