// Street cafés and spectators use the same local coordinates and instance
// batches as the rest of the scenery. All dimensions below are metres.
const iron=0x20363b,ivory=0xffeed1,brass=0xe6a43d,wood=0xb36937
const cloth=[0xb32e28,0x195849,0x204e87,0xcb7526]
export function spectator({box,ball,cyl},id,x,z,side,base=.1){
 const shirt=[0xead24c,0x336dbe,0xbf3c2b,0x38866a,0xf2eee2][id%5]
 const skin=[0xf6be87,0xc17b4b,0x874934,0xffcf9a][id%4]
 const hair=[0x473225,0x201c24,0xeda84c,0xa84b28,0x5d331c][id%5]
 for(const d of [-1,1]){
  box(0x243854,x,base+.43,z+d*.14,.25,.78,.22)
  box(ivory,x-side*.05,base+.079,z+d*.14,.34,.15,.22)
  const up=id%3===0||d===1
  box(shirt,x,base+1.24,z+d*.34,.2,.39,.2,0,(up?1:-1)*d*.63)
  box(skin,x-side*.05,base+(up?1.56:.91),z+d*.49,.16,.48,.16,0,d*.21)
  ball(skin,x-side*.06,base+(up?1.82:.68),z+d*.54,.21,.23,.22)
 }
 box(shirt,x,base+1.07,z,.39,.72,.56)
 box(ivory,x,base+1.24,z,.405,.11,.57)
 ball(skin,x,base+1.68,z,.53,.58,.54)
 ball(hair,x+side*.061,base+1.84,z,.58,.4,.59)
 for(const d of [-1,1])ball(iron,x-side*.239,base+1.7,z+d*.1,.059,.084,.057)
 if(id%2){
  cyl(shirt,x,base+1.97,z,.62,.18,.62)
  box(shirt,x-side*.23,base+1.925,z,.54,.055,.51)
 }
 if(id%3===0){
  cyl(wood,x,base+2.17,z+.54,.042,.98,.042)
  box(0x116caa,x,base+2.42,z+.94,.046,.48,.81)
  box(brass,x,base+2.42,z+.82,.054,.49,.103)
  box(brass,x,base+2.42,z+.94,.055,.108,.82)
 }
}
export function cafe(kit,id,base=.12){
 const {box,ball,cyl,cone}=kit,color=cloth[id%4]
 cyl(iron,0,base+.08,0,.62,.16,.62)
 cyl(wood,0,base+1.57,0,.082,3.15,.082)
 cyl(wood,0,base+.85,0,1.08,.12,1.08)
 cyl(ivory,0,base+.92,0,1.12,.059,1.12)
 for(const d of [-1,1]){
  for(const x of [-.205,.205])for(const z of [-.18,.18])box(iron,x,base+.27,d*.91+z,.047,.55,.047)
  box(wood,0,base+.54,d*.91,.51,.076,.52)
  box(color,0,base+.88,d*1.14,.49,.62,.08)
  for(const y of [.72,1.02])box(ivory,0,base+y,d*1.14,.49,.045,.09)
  cyl(iron,.14*d,base+1.04,d*.34,.145,.2,.145)
  cyl(ivory,.14*d,base+1.135,d*.34,.151,.025,.151)
 }
 // Eight canvas panels with a valance, ribs and finial.
 cone(color,0,base+2.87,0,3.46,.82,3.46)
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/4,b=i*Math.PI/4
  box(i%2?ivory:color,1.59*Math.sin(a),base+2.38,1.59*Math.cos(a),1.335,.24,.055,a)
  box(ivory,.86*Math.sin(b),base+2.89,.86*Math.cos(b),.034,.046,1.91,b,.44)
 }
 ball(brass,0,base+3.32,0,.15,.18,.15)
}
export function stureTerrace(kit){
 const {origin,box,cyl,ball,sign}=kit
 // A terrace along the Sturehof frontage, outside the swept racing surface.
 const yaw=-1.4437,x=179.9,z=-661.8
 origin(x,0,z,yaw)
 box(0x6a4834,0,-.09,0,20,.39,4.2)
 for(let i=0;i<20;i++)box(0xab754c,i-9.5,.12,0,.972,.068,4.18)
 for(let i=0;i<4;i++){
  const t=(i-1.5)*5
  origin(x+t*Math.cos(yaw),0,z-t*Math.sin(yaw),yaw)
  cafe(kit,i%2?1:0,.16)
  if(i!==0)spectator(kit,i+4,1.38,.33,-1,.16)
  box(iron,0,.49,1.85,3.4,.72,.51)
  for(let j=-5;j<=5;j++){
   ball(j%2?0x48742f:0x35623f,j*.297,.98,1.85,.56,.67,.55)
   ball(j%2?0xe53e39:ivory,j*.297,1.21,2.01,.25,.21,.22)
  }
 }
 origin(172,0,-665,-1.18)
 for(const x of [-1.47,1.47]){
  cyl(iron,x,1.98,0,.08,4.29,.08)
  ball(brass,x,4.14,0,.21,.21,.21)
 }
 box(iron,0,3.42,0,3.16,1.12,.12)
 sign('STUREPLAN',3,.88,0,3.44,.079,'#123747')
}
