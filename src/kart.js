import {pbr,packed,finishFor,setFinish} from './materials.js'
import * as T from 'three'
import {kartSize as size} from './dimensions.js'

// Build one continuous skin between elliptical cross sections. Each station
// gives longitudinal position, half-width, centre height and half-height.
function skin(stations,x,exponent){
 const steps=16,points=[],indices=[]
 const curve=n=>Math.sign(n)*Math.abs(n)**exponent
 stations.forEach(([z,w,y,h],i)=>{
  for(let j=0;j<steps;j++){
   const a=j*2*Math.PI/steps
   points.push(x+w*curve(Math.cos(a)),y+h*curve(Math.sin(a)),z)
   const k=i*steps+j,l=i*steps+(j+1)%steps
   if(i)indices.push(k-steps,l-steps,l,k-steps,l,k)
  }
 })
 const end=(stations.length-1)*steps
 for(let j=1;j<steps-1;j++)indices.push(0,j+1,j,end,end+j,end+j+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
export function chassis(color){
 const positions=[],normals=[],colors=[],codes=[]
 const black=0x141721,rubber=0x252731,steel=0x89969f,gold=0xffbd19,white=0xfff5dc
 function paint(c,geo){
  const g=geo.index?geo.toNonIndexed():geo
  const tone=new T.Color(c),code=packed(finishFor(c,c===0x192442?'cloth':'paint'))
  positions.push(...g.attributes.position.array)
  normals.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++){colors.push(tone.r,tone.g,tone.b);codes.push(...code)}
 }
 function tube(c,r,path){
  const points=path.map(a=>new T.Vector3(...a))
  const line=points.length===2?new T.LineCurve3(...points):new T.CatmullRomCurve3(points)
  paint(c,new T.TubeGeometry(line,points.length===2?1:points.length*3,r,8))
 }
 const body=(c,rows,x=0,e=.52)=>paint(c,skin(rows,x,e))
 const axle=size.wheelbase/2,low=size.clearance+size.tube/2
 tube(steel,.025,[[-.55,.14,axle],[.55,.14,axle]])
 tube(steel,.016,[[-.52,.127,-axle],[.52,.127,-axle]])
 body(black,[[-.76,.18,.068,.011],[-.44,.285,.06,.012],[.38,.26,.061,.013]])
 for(const s of [-1,1]){
  tube(color,size.tube/2,[[.25*s,.139,.60],[.255*s,low+.009,.29],[.267*s,low+.009,-.25],[.18*s,.068,-.69],[0,.068,-.72]])
  tube(steel,.013,[[.29*s,.114,-.59],[.5*s,.125,-.52],[.28*s,.09,-.36]])
  tube(steel,.009,[[.09*s,.145,-.31],[.48*s,.117,-.47]])
  // Curved side pods with a swept-up trailing edge.
  body(color,[[-.342,.067,.137,.045],[-.28,.157,.151,.078],[-.08,.182,.153,.104],[.23,.175,.162,.109],[.33,.137,.164,.093],[.352,.097,.172,.07]],s*.464)
  body(gold,[[-.31,.102,.136,.004],[-.12,.182,.137,.014],[.18,.18,.166,.019],[.335,.14,.181,.014]],s*.47)
  // Moulded seat wings, boots and bent knees.
  tube(black,.026,[[.172*s,.12,-.07],[.19*s,.235,.085],[.175*s,.427,.211],[.112*s,.498,.215]])
  tube(0x192442,.068,[[.084*s,.176,.066],[.13*s,.239,-.138],[.134*s,.154,-.355]])
  body(black,[[-.563,.06,.135,.062],[-.505,.071,.165,.093],[-.37,.058,.149,.06]],.144*s)
 }
 body(black,[[-.105,.169,.146,.039],[.05,.207,.158,.066],[.16,.22,.266,.17],[.212,.188,.328,.202],[.24,.148,.352,.156]])
 // Nose cone wraps around the front cross member, below the driver's shins.
 body(color,[[-size.length/2,.27,.112,.031],[-.906,.464,.134,.075],[-.844,.551,.144,.091],[-.762,.559,.148,.089],[-.695,.414,.135,.061]])
 body(gold,[[-.946,.335,.106,.009],[-.904,.482,.108,.014],[-.844,.555,.108,.015],[-.754,.555,.118,.008]])
 body(color,[[-.874,.081,.22,.035],[-.72,.142,.248,.082],[-.454,.128,.339,.099],[-.34,.102,.39,.066]])
 for(const s of [-1,1]){
  tube(gold,.011,[[s*.096,.186,-.909],[s*.115,.219,-.839],[s*.115,.234,-.773],[s*.094,.24,-.726]])
  tube(white,.009,[[s*.376,.187,-.89],[s*.389,.218,-.84],[s*.391,.22,-.79],[s*.396,.196,-.738]])
 }
 tube(white,.016,[[0,.203,-.886],[0,.285,-.789],[0,.332,-.707],[0,.363,-.634]])
 tube(steel,.014,[[0,.121,-.502],[0,.439,-.256]])
 paint(black,new T.TorusGeometry(.137,.015,8,24).rotateX(-.68).translate(0,.438,-.253))
 for(const s of [-1,1])tube(steel,.012,[[0,.439,-.253],[s*.135,.439,-.253]])
 // Air-cooled engine, horizontal fins, plug lead and bent expansion pipe.
 tube(rubber,.106,[[.309,.212,.176],[.419,.212,.176]])
 for(let j=0;j<8;j++){
  const y=.246+j*.017
  body(j%2?steel:rubber,[[.073,.081,y,.004],[.102,.098,y,.006],[.25,.098,y,.006],[.275,.076,y,.004]],.369)
 }
 tube(black,.012,[[.366,.378,.155],[.34,.434,.15],[.29,.341,.315],[.297,.226,.213]])
 tube(0x694831,.032,[[.365,.298,.225],[.408,.29,.354],[.362,.281,.52],[.182,.319,.605]])
 tube(0x505568,.066,[[.201,.321,.603],[-.245,.34,.637]])
 for(const x of [-.194,.14])tube(steel,.069,[[x,.34-(x+.24)*.04,.637-(x+.24)*.08],[x+.017,.339-(x+.24)*.04,.636-(x+.24)*.08]])
 tube(steel,.034,[[-.24,.34,.637],[-.313,.329,.646],[-.35,.31,.795]])
 tube(black,.026,[[-.35,.31,.79],[-.35,.31,.801]])
 // Ribbed rear protection, curved number panel and contrasting pinstripe.
 body(black,[[.707,.578,.132,.066],[.758,.611,.141,.085],[.839,.608,.14,.08],[.903,.557,.14,.058],[size.length/2,.333,.104,.028]])
 body(color,[[.778,.579,.197,.045],[.847,.598,.201,.049],[.893,.53,.2,.043],[.909,.41,.201,.031]])
 tube(gold,.011,[[-.572,.169,.863],[-.482,.165,.906],[0,.163,.926],[.482,.165,.906],[.572,.169,.863]])
 for(const s of [-1,1]){
  tube(steel,.018,[[s*.399,.14,axle],[s*.399,.149,.551]])
  tube(steel,.014,[[s*.305,.253,.735],[s*.305,.21,.811]])
  tube(steel,.016,[[s*.127,.072,.647],[s*.126,.156,.796],[s*.105,.377,.788]])
  tube(black,.025,[[s*.238,.119,.923],[s*.446,.119,.91],[s*.543,.128,.883]])
  tube(0x9d161e,.021,[[s*.284,.221,.91],[s*.45,.221,.9],[s*.537,.221,.878]])
 }
 body(color,[[.759,.103,.365,.124],[.803,.159,.36,.15],[.848,.146,.346,.137]])
 const geometry=new T.BufferGeometry()
 for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])geometry.setAttribute(name,new T.Float32BufferAttribute(data,3))
 setFinish(geometry,codes)
 return geometry
}
export function mountChassis(car,color,numberMap){
 const shell=new T.Mesh(chassis(color),pbr('paint',{vertexColors:true},true,true))
 shell.receiveShadow=true
 car.add(shell)
 const plate=new T.Mesh(new T.CircleGeometry(.122,32),pbr('paint',{map:numberMap},false,true))
 plate.position.set(0,.35,.85);car.add(plate)
 const front=plate.clone()
 front.scale.setScalar(.78);front.rotation.set(-1.12,Math.PI,0,'YXZ')
 front.position.set(0,.416,-.538);car.add(front)
 const stops=new T.Group()
 for(const side of [-1,1]){
  const lamp=new T.Mesh(new T.CapsuleGeometry(.02,.179,3,7),new T.MeshBasicMaterial({color:0xff3f19}))
  lamp.rotation.set(0,side*.1,Math.PI/2)
  lamp.position.set(side*.404,.221,.919);stops.add(lamp)
 }
 car.add(stops)
 const flame=new T.Mesh(new T.ConeGeometry(.035,.43,8),new T.MeshBasicMaterial({color:0x69edff}))
 flame.rotation.x=Math.PI/2;flame.position.set(-.35,.31,.991);car.add(flame)
 return {flames:[flame],stops}
}
