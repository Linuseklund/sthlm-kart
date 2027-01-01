import * as T from 'three'
export function vehicle(b,color,police=false){
 const {box,cyl}=b
 const blue=0x0955a3,yellow=0xdaec25,glass=0x263e52,tire=0x1b1b24
 box(tire,0,.49,0,2.04,.41,4.59)
 box(color,0,.89,0,2.14,.86,4.72)
 box(color,0,1.56,.41,1.97,.78,3.16)
 box(glass,0,1.57,.41,2.01,.57,3.18)
 box(glass,0,1.55,-1.34,1.92,.88,.13,0,.66)
 box(color,0,1.95,.43,2.02,.14,3.18)
 // Hatch glass, chrome belt line, grille and roof rails.
 box(glass,0,1.58,2.016,1.8,.56,.052)
 box(0x50758c,0,1.72,2.052,1.76,.17,.025)
 box(0x638397,0,1.68,-1.34,1.82,.17,.155,0,.66)
 box(tire,0,.52,2.37,2,.14,.12)
 box(tire,0,.52,-2.37,2,.14,.12)
 for(let j=0;j<3;j++)box(0x84939a,0,.79+j*.093,-2.447,1.04,.025,.02)
 box(0x99a8af,0,1.04,2.379,1.24,.059,.059)
 box(0xd0d5da,0,1.19,2.38,.19,.132,.04)
 box(tire,0,.89,-2.39,1.18,.39,.09)
 box(0xe4e6e5,0,.56,-2.42,.59,.19,.04)
 box(0xfceabd,0,.82,2.38,.59,.18,.04)
 for(const s of [-1,1]){
  for(const z of [-1.52,1.51]){
   cyl(tire,s*1.04,.49,z,.96,.29,.96,0,0,Math.PI/2)
   cyl(0xbcc0c3,s*1.2,.49,z,.62,.04,.62,0,0,Math.PI/2)
   cyl(tire,s*1.23,.49,z,.47,.03,.47,0,0,Math.PI/2)
   for(let j=0;j<3;j++)box(0xd5d9de,s*1.25,.49,z,.035,.065,.51,0,j*Math.PI/3)
  }
  for(const z of [-1.18,.12,1.86])box(color,s*1,1.57,z,.06,.65,.1)
  box(color,s*1.14,1.44,-.86,.24,.17,.24)
  box(0xfff9cd,s*.8,1.06,-2.394,.47,.23,.09)
  box(0xdd3021,s*.84,1.13,2.38,.38,.32,.11)
  box(0xc8d3d9,s*.78,1.2,2.449,.29,.061,.045)
  box(0xe43126,s*.95,1.57,2.04,.13,.61,.094)
  box(0x628296,s*1.009,1.75,.39,.025,.15,3.01)
  box(0xa2acb0,s*1.071,1.28,.25,.02,.05,3.61)
  box(tire,s*1.073,.63,0,.027,.093,2.14)
  for(const z of [-.09,1.24])box(0xe7e3da,s*1.09,1.18,z,.047,.07,.29)
  box(0x273440,s*.78,2.066,.51,.077,.084,2.78)
  if(police){
   for(let i=0;i<6;i++)for(let j=0;j<2;j++)box((j+i)%2?blue:yellow,s*1.084,.78+j*.33,-1.96+i*.78,.045,.33,.79)
   box(yellow,s*.9,1.34,-1.96,.29,.041,.72)
   box(blue,s*.85,1.61,2.05,.26,.59,.06)
  }
 }
 if(police){
  box(blue,0,1.31,-1.87,1.31,.048,.8)
  box(tire,0,2.1,0,1.77,.16,.38)
 }
}
export function policeCar(parent,batch,shadow,sign){
 const car=new T.Group(),b=batch(car,false)
 parent.add(car)
 vehicle(b,0xf5f6fa,true)
 b.add();shadow(car,true)
 sign(car,'POLIS',1.57,.35,new T.Vector3(0,1.32,-2.42),Math.PI,'#154b9b')
 sign(car,'POLIS',1.62,.39,new T.Vector3(0,1.26,2.421),0,'#154b9b')
 const lamps=[]
 for(const s of [-1,1]){
  sign(car,'POLIS',1.62,.46,new T.Vector3(s*1.12,1.11,0),s*Math.PI/2,'#154b9b')
  const mat=new T.MeshBasicMaterial({color:0x0147fd})
  const m=new T.Mesh(new T.BoxGeometry(.78,.24,.4),mat)
  m.position.set(s*.45,2.28,0);car.add(m)
  const lamp=new T.PointLight(0x1978ff,0,7,2)
  lamp.position.set(s*.8,2.6,-.6);car.add(lamp)
  lamps.push({mat,lamp})
 }
 return {car,flash(now){
  lamps.forEach(({mat,lamp},i)=>{
   const lit=Math.sin(now*.012+i*Math.PI)*.5+.5
   mat.color.setRGB(.05+lit*.37,.1+lit*.85,1)
   lamp.intensity=car.visible?lit*18:0
  })
 }}
}
