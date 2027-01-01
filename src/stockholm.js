import {bridgeDeck} from './streets.js'
// Geographic positions are in metres in the projected city map.
export const districts=[
 [[0,'Birger Jarlsgatan'],[87,'Stureplan'],[194,'Sturegatan'],[256,'Humlegården'],[314,'Humlegårdsgatan'],[554,'Östermalmstorg'],[616,'Nybrogatan'],[899,'Ingmar Bergmans gata'],[982,'Birger Jarlsgatan']],
 [[0,'Skeppsbron'],[367,'Slussplan'],[480,'Munkbroleden'],[535,'Kornhamnstorg'],[611,'Stora Nygatan'],[789,'Kåkbrinken'],[889,'Stortorget'],[923,'Trångsund'],[1013,'Storkyrkobrinken'],[1117,'Slottsbacken'],[1328,'Skeppsbron']],
 [[0,'Slussen'],[132,'Katarinavägen'],[635,'Renstiernas gata'],[874,'Folkungagatan'],[1446,'Medborgarplatsen'],[1658,'Götgatan'],[2083,'Peter Myndes backe'],[2204,'Hornsgatan'],[2399,'Slussen']],
 [[0,'Strandvägen'],[776,'Nybroplan'],[813,'Sibyllegatan'],[1347,'Linnégatan'],[1992,'Narvavägen'],[2343,'Djurgårdsbron'],[2375,'Strandvägen']],
 [[0,'Odenplan'],[155,'Karlbergsvägen'],[231,'Odengatan'],[331,'Stadsbiblioteket'],[434,'Sveavägen'],[513,'Surbrunnsgatan'],[794,'Norrtullsgatan'],[889,'Vidargatan'],[1024,'Upplandsgatan']],
 [[0,'Centralbron'],[350,'Riddarholmen'],[826,'Riddarfjärdsavfarten'],[1158,'Guldfjärdsplan'],[1215,'Söder Mälarstrand'],[3220,'Pålsundsbacken'],[3329,'Hornstull'],[3351,'Västerbron'],[4372,'Västerbronedfarten'],[4739,'Gjörwellsgatan'],[4833,'Rålambshovsleden'],[5299,'Rålambshovsparken'],[5457,'Norr Mälarstrand'],[6627,'Stadshuset'],[6956,'Stadshusbron'],[7039,'Klarastrandsleden'],[7195,'Tegelbacken'],[7269,'Vasagatan'],[7370,'Söderkopplet']]
]
export function district(k,s){return districts[k].findLast(a=>a[0]<=s)?.[1]||districts[k][0][1]}

export function stockholm(k,{box,ball,cyl,cone,cap,roof,origin,place,sign,flag,tree,round}){
 const steel=0x203448,brass=0xffc336,cream=0xffebc3,stone=0xc6b098,blue=0x1464b0,white=0xfffcf1,red=0xbe4130,copper=0x38847c
 const ivory=cream,iron=steel,tau=2*Math.PI
 function bridge(y,w,color){
  box(color,0,y,0,w,.81,3.8)
  for(const z of [-1.77,1.77]){
   box(color,0,y+1.6,z,w,.16,.17)
   for(let x=-w/2;x<=w/2;x+=1.27)box(color,x,y+1,z,.1,1.3,.12)
  }
 }

 if(k===0){
  // Svampen, OSM 161185703, in front of Bångska palatset.
  origin(154.5,0,-682.5)
 cyl(0xab9987,0,.24,0,4,.3,4)
 cyl(ivory,0,2.4,0,1.66,4.35,1.66)
 for(let i=0;i<20;i++){
  const a=i*tau/20
  box(0xe4d9c6,.815*Math.sin(a),2.27,.815*Math.cos(a),.046,4.08,.054,a)
 }
 cap(0xd8c9b5,0,4.26,0,3.21,1.23,3.21)
 cap(0xf4ead8,0,5.03,0,5.82,.76,5.82)
 cap(ivory,0,5.57,0,10.64,.52,10.64)
 cyl(0xf9f2e4,0,5.95,0,13.2,.41,13.2)
 cyl(0x9a9285,0,6.21,0,13.29,.125,13.29)
 cyl(0xefe3c9,0,5.67,0,12.85,.18,12.85)
 for(let i=0;i<24;i++){
  const a=i*tau/24
  box(0xcbbfae,4.54*Math.sin(a),5.48,4.54*Math.cos(a),.06,.08,3.79,a,-.125)
  if(i%3===0)cyl(0xffdf8c,5.89*Math.sin(a),5.54,5.89*Math.cos(a),.39,.08,.39)
 }
 // Meeting point, bench and low ring of summer flowers.
 for(const side of [-1,1]){
  box(0x5e4936,side*1.36,.74,0,.55,.18,2.6)
  for(const z of [-1,1])box(iron,side*1.36,.48,z,.15,.65,.15)
 }

  // Daneliuska huset, at the narrow end of OSM footprint 184774322.
  origin(126.25,0,-723,.32)
  cyl(0xd0a47c,0,19,0,8.5,13,8.5)
  for(const y of [15,19.5,24.3,25.4])cyl(cream,0,y,0,8.96,.4,8.96)
  for(let n=0;n<12;n++){
   const a=n*Math.PI/6
   for(const y of [17.25,21.88]){
    box(steel,4.15*Math.sin(a),y,4.15*Math.cos(a),1.3,2.77,.15,a)
    box(cream,4.25*Math.sin(a),y,4.25*Math.cos(a),.105,2.77,.16,a)
    box(cream,4.24*Math.sin(a),y+.51,4.24*Math.cos(a),1.4,.15,.17,a)
   }
  }
  cone(0x354151,0,30,0,9.85,10,9.85)
  cyl(iron,0,35,0,.19,3.62,.19);ball(brass,0,36.73,0,.48,.54,.48)
  origin(183.4,0,-665,-1.684)
  sign('STUREGALLERIAN',18,1.8,0,8.4,1.24,'#1c2a35')
  for(const z of [-8,0,8])box(0x1d483f,z,5,1.85,7.88,.21,3.8,0,.24)
  origin(185.6,0,-650,-1.684)
  sign('STUREHOF',11.4,1.56,0,6,1.2,'#183b34')
  for(let i=0;i<18;i++)box(i%2?ivory:0x1d483f,-7+i*.82,4.7,2,.82,.22,4,0,.26)
  flag(0,24,-3)
  for(let i=0;i<8;i++){
   origin(173+i*16,-.25,-840+i*5)
   tree()
  }
 }
 if(k===1){
  // Stepped pediments on the actual Schantzska and Seyfridtzska house fronts.
  for(const [x,z,w,h,color] of [[21.6,567.1,8.25,22,0xb03026],[18.9,560.5,5.6,19.5,0xf5b849],[16.4,554,7.1,22.5,0xc67344]]){
   origin(x,0,z,1.21)
   for(let j=0;j<4;j++){
    box(color,0,h+j*1.04-.9,-.5,w-j*1.25,2.9,1.5)
    box(cream,0,h+j*1.04+.56,-.5,w-j*1.25+.12,.17,1.6)
   }
   for(let j=-1;j<=1;j++){
    box(steel,j*w*.31,1.95,-.13,1.55,3.9,.69)
    for(const d of [-1,1])box(cream,j*w*.31+d*.81,1.94,.07,.13,3.9,.41)
    box(cream,j*w*.31,3.94,.12,1.78,.17,.4)
    for(const y of [.7,2.85])box(0x98633d,j*w*.31,y,.23,1.55,.09,.07)
    box(0x98633d,j*w*.31,1.93,.24,.1,3.86,.08)
    box(brass,j*w*.31+.17,1.49,.28,.066,.46,.085)
    for(let i=0;i<6;i++)box(i%2?white:0x255348,j*w*.31+(i-2.5)*.32,4.3,1,.32,.14,1.6,0,.31)
   }
   if(color===0xb03026)for(let f=0;f<8;f++)for(const a of [-3.88,-1.33,1.33,3.88])box(white,a,5+f*2.08,.32,.47,.4,.32)
   cyl(steel,0,h+1.9,.36,1.44,.2,1.44,0,Math.PI/2)
  }
  origin(-2,0,481)
  box(0xe4ae6a,0,30,0,11,26,12)
  cyl(copper,0,45,0,13,7,13);cone(copper,0,53,0,12,10,12)
  ball(brass,0,58,0,1.37,1.37,1.37)
 }
 if(k===2){
  origin(180,0,1140,-Math.PI/2)
  bridge(22,56,steel)
  box(steel,0,20.94,0,25,1.97,3.3)
  for(let i=-8;i<=8;i++)box(0x99ccde,i*1.4,20.97,1.72,1.18,1.11,.16)
  for(const z of [-1.7,1.7]){
   for(const x of [-19,-15])box(steel,x,12,z,.4,30,.4)
   for(let j=0;j<8;j++)for(const d of [-1,1])box(steel,-17,.3+j*3.4,z,.18,5.32,.19,0,0,d*.87)
  }
  box(0x465465,-17,25,0,5,3,4.6)
  sign('KATARINAHISSEN',13.5,2.1,0,23.43,2.04,'#25384b')
  sign('GONDOLEN',5.9,1.3,-17,25.2,2.4,'#993939')

  origin(176,0,1729,1.81)
  sign('MEDBORGARHUSET',20,2,0,14,4,'#785334')
  origin(203,30,1168,-2.93)
  sign('STOMATOL',23,4,0,4,.2,'#b01216')
  for(let i=-9;i<11;i+=6)box(steel,i,1.5,0,.2,6,.2)
 }
 if(k===3){
  origin(1356,0,-125,-1.286)
  box(stone,0,-.52,0,60,1.02,9.3)
  for(const z of [-4.6,4.6]){
   box(copper,0,.98,z,60,.18,.18)
   box(copper,0,-.32,z,60,.68,.28)
   for(let x=-30;x<=30;x+=1.2)box(copper,x,.5,z,.1,1,.12)
   for(const x of [-26,-11,11,26]){
    box(stone,x,.35,z,1.38,1.6,1.38)
    cyl(steel,x,2.38,z,.28,4.12,.28)
    box(steel,x,4.17,z,2.54,.18,.24)
    for(const d of [-1,1])ball(cream,x+d,4.71,z,.79,1.1,.79)
   }
  }

  origin(391,0,-346,-.46)
  for(let j=0;j<6;j++)box(stone,0,j*.24,9.6-j*.31,36,.26,6)
  for(const x of [-14,-10,-6,-2,2,6,10,14]){
   box(steel,x,6.2,8.3,2.87,10,.63)
   cyl(white,x,7,10,1.17,11,1.17)
   cyl(brass,x,12.58,10,1.65,.82,1.65)
  }
  box(white,0,14,9,37,2.5,3.85)
  box(brass,0,15.36,9,37,.5,4.18)
  sign('DRAMATEN',13.4,2.13,0,14,11,'#73562d')
  for(const x of [-16,16]){ball(copper,x,16.9,9,3.3,4,2.6);ball(copper,x,19.1,9,1.64,1.8,1.56)}

  place(580,12)
  box(steel,0,-1.22,0,8,2.4,78)
  for(const x of [-1.12,1.12])box(stone,x,.12,0,.18,.13,78)
  box(blue,0,1.87,0,3.8,3.41,23)
  box(cream,0,3.61,0,3.94,.4,23.2)
  for(const z of [-10,-7,-4,-1,2,5,8,10])box(steel,0,2.28,z,3.88,1.65,2.55)
  box(white,0,1.19,0,3.99,.21,23.28)
  box(steel,0,2.24,11.58,3.35,1.58,.22)
  for(const x of [-1.3,1.3])ball(cream,x,.84,11.56,.45,.45,.24)
  sign('7  DJURGÅRDEN',3.75,.65,0,3.45,11.75,'#141a29')

  place(580,-42,.06)
  cap(steel,0,-.56,0,10,3.74,33)
  box(white,0,-.32,0,8,1.9,24)
  box(cream,0,.79,0,9,.36,28)
  box(white,0,1.7,0,6,2,15)
  for(let j=-5;j<=5;j++)box(steel,0,.01,j*2,8.15,.85,1.25)
  for(let j=-3;j<=3;j++)box(steel,0,1.9,j*2,6.15,.93,1.5)
  cyl(brass,0,4,0,2.1,4,2.1);cyl(steel,0,5.56,0,2.2,1,2.2)
  flag(0,.92,11)

  for(let s=60;s<744;s+=18){
   place(s,-20)
   tree()
  }
 }
 if(k===4){
  origin(-1261,0,-1399,2.025,1.35)
  box(white,0,9,0,27,19,17)
  box(cream,0,7,-10,23,14,20)
  roof(copper,0,16,-11,32,5,25)
  box(stone,0,1,11,22,1.91,9)
  for(let j=0;j<6;j++)box(stone,0,.31*j,18-j*.56,19,.33,1.43)
  for(const x of [-5.21,0,5.21]){
   box(steel,x,5,8.8,3.86,7,.62)
   cyl(steel,x,8.41,8.8,3.86,.62,3.86,0,Math.PI/2)
   box(0x614437,x,4.24,9.22,3.26,5.46,.31)
   box(brass,x,4.29,9.42,.14,5.4,.11)
  }
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8
   box(steel,8.93*Math.sin(a),21,8.93*Math.cos(a),1.53,4.77,.22,a)
   for(let b=0;b<6;b++){
    const u=(b+.5)*Math.PI/12
    box(0x235851,9.08*Math.sin(a)*Math.cos(u),24+9.5*Math.sin(u),9.08*Math.cos(a)*Math.cos(u),.23,2.56,.16,a,-u)
   }
  }
  cyl(cream,0,21,0,18,7,18)
  cyl(copper,0,24.68,0,19,.78,19)
  round(copper,0,24,0,18,19,18)
  cyl(cream,0,34,0,3.72,4,3.72)
  cone(copper,0,37,0,5.1,3.9,5.1)
  box(brass,0,39.6,0,.26,2.6,.33);box(brass,0,40,0,1.88,.28,.31)
  for(const d of [-1,1]){
   box(cream,12*d,11,7,6,23,6)
   round(copper,12*d,22.72,7,6.86,8,6.86)
   cone(copper,12*d,27,7,2.7,4.4,2.8)
   cyl(steel,12*d,18,10.06,3.38,.29,3.38,0,Math.PI/2)
   cyl(brass,12*d,18,10.22,3.01,.14,3.01,0,Math.PI/2)
   cyl(steel,12*d,18,10.31,2.68,.1,2.68,0,Math.PI/2)
   box(brass,12*d+.44,18.42,10.43,.17,1.37,.12,0,0,-.8)
   box(brass,12*d-.36,18.2,10.43,.18,1,.12,0,0,1.1)
   for(const y of [2,8.5,15.4,21.21,22.64])box(white,12*d,y,7,6.46,.46,6.61)
   for(const y of [5,11.44]){
    box(steel,12*d,y,10.15,2.6,4.6,.25)
    cyl(steel,12*d,y+2.3,10.14,2.6,.24,2.6,0,Math.PI/2)
    box(cream,12*d,y+.52,10.34,.16,5.74,.17)
    box(cream,12*d,y+1.4,10.34,2.6,.16,.17)
   }
   for(const z of [16,20]){
    box(0x643e2a,15*d,1,z,4.4,.28,.97)
    box(0x825532,15*d,1.58,z-.44,4.4,.74,.15)
    for(const x of [-1.6,1.6])box(steel,15*d+x,.42,z,.21,1,.63)
   }
  }
  for(const x of [-7,-3.5,0,3.5,7]){
   cyl(white,x,8,10,1.54,15,1.54)
   for(const y of [2.26,13.4,14])box(cream,x,y,10,2.1,.42,2.1)
   box(steel,x,20,8.48,1.59,3.67,.43)
  }
  box(cream,0,15,10,18,2,3)
  for(const d of [-1,1])box(copper,4.4*d,17,10,10,.64,4,0,0,-d*.34)

  origin(-1165,0,-1423,3.0)
  box(stone,0,-.7,0,31,1.35,15)
  box(0x4789a6,0,2,0,19,4,7)
  for(let i=-9;i<=9;i+=2)box(white,i,2,3.57,.14,4,.2)
  box(white,0,4.23,0,21,.57,9,0,0,-.07)
  sign('ODENPLAN',7.9,1.22,0,3,3.84,'#143972')

  origin(-866,0,-1488,-2.7)
  cyl(0xd67a41,0,17,0,23,15,23)
  cyl(0x633f32,0,24.68,0,23.36,.5,23.36)
  for(let j=0;j<26;j++){
   const a=j*Math.PI/13
   box(steel,11.52*Math.sin(a),20,11.52*Math.cos(a),1.35,3.3,.19,a)
  }

 }
 if(k===5){
  const brick=0xa44932
  origin(-797,0,304,.13,2)
  box(brick,0,17,0,10,35,10)
  for(const y of [26,33,40])box(copper,0,y,0,11,1.07,11)
  for(const i of [-1,1])for(const j of [-1,1])cyl(brick,i*3.95,36.5,j*3.95,1.85,7,1.85)
  for(const side of [-1,1])for(const y of [14,20,29.8])for(let j=-1;j<2;j++){
   const h=y>25?3.8:1.75
   box(steel,j*2.5,y,side*5.09,1.15,h,.22)
   box(steel,side*5.09,y,j*2.5,.22,h,1.15)
   box(stone,j*2.5,y-h/2,side*5.11,1.37,.11,.25)
   box(stone,side*5.11,y-h/2,j*2.5,.25,.11,1.37)
  }
  for(const d of [-1,1]){
   box(copper,0,36.98,4.75*d,1.2,6.12,1.25)
   box(copper,4.75*d,36.98,0,1.25,6.12,1.2)
  }
  roof(copper,0,41.25,0,16.9,3.33,16.9)
  cyl(copper,0,43.68,0,5.09,2.1,5.09)
  cone(copper,0,46.31,0,6.87,4.57,6.87)
  cyl(brass,0,48,0,.28,6,.28)
  for(const [x,y] of [[-1.6,51],[1.6,51],[0,49]]){
   box(brass,x,y,0,2.6,.71,.65)
   for(let j=-1;j<=1;j++)ball(brass,x+j*.96,y+.55,0,.66,1.18,.66)
  }

  origin(-312,0,593,.26,1.34)
  box(0xb46342,-12,21,0,11,36,13)
  for(const s of [-1,1]){
   cone(steel,-12+s*4.4,42,5,2.58,10,2.58)
   box(steel,-12+s*2.15,51,0,.37,26,.42,0,0,s*.164)
  }
  // Iron tracery of Riddarholmskyrkan, tapering towards the gilded orb.
  for(let j=0;j<8;j++){
   const w=4.19-j*.49
   box(steel,-12,39+j*3,0,w*2+.32,.37,w*2+.32)
   for(const side of [-1,1]){
    box(steel,-12+side*w,40.5+j*3,0,.27,3.18,.27,0,0,side*.164)
    box(steel,-12,40.5+j*3,side*w,.27,3.18,.27,-side*.164)
    box(steel,-12,40.5+j*3,0,.24,Math.hypot(w*2-.45,3),.24,0,0,side*Math.atan((w*2-.45)/3))
   }
  }
  ball(brass,-12,64,0,1.25,1.25,1.25)

  for(const [start,end] of [[0,895],[3351,4303],[7445,7577]]){
   for(let i=start;i<end;i+=4){
    place(i,0,0,true)
    box(stone,0,-1.07,0,bridgeDeck.edge*2+.05,1.94,4.48)
    if(i%40<4)for(const d of [-1,1]){
     cyl(steel,d*bridgeDeck.lamp,4.4,0,.15,9,.15)
     box(steel,d*(bridgeDeck.lamp-1.5),8.9,0,3,.18,.18)
     box(cream,d*(bridgeDeck.lamp-2.6),8.8,0,1.4,.15,.57)
    }
   }
  }
  // Passenger ferries on the open stretches of Riddarfjärden.
  for(const [s,x,angle,size] of [[82,52,1.3,.73],[3910,-43,.95,.94],[4060,34,2.1,1],[4180,-65,.32,.82]]){
   const deck=place(s,x)
   origin(deck.x,-.19,deck.z,angle,size)
   cap(steel,0,.25,0,8.6,2.05,29)
   cap(white,0,1.62,0,9.3,.94,30)
   box(cream,0,2.85,0,6.76,1.7,18)
   box(white,0,3.8,0,7.44,.34,21)
   box(white,0,4.87,-3,5.3,1.96,9)
   box(steel,0,5.07,-7.55,4.94,1.12,.14)
   box(white,0,6,-3,5.9,.27,10)
   for(const side of [-1,1]){
    for(let i=-5;i<=5;i++)box(steel,side*3.41,3,i*1.52,.12,1.03,1.23)
    for(let i=-3;i<=2;i++)box(steel,side*2.7,5.07,i*1.37-2.52,.13,1.08,1.14)
    for(let i=0;i<4;i++)cyl(red,side*3.52,2.1,i*4.6-7,.74,.18,.74,0,0,Math.PI/2)
    box(steel,side*3.42,4.78,4.23,.09,.08,9.6)
    for(let i=0;i<6;i++)box(white,side*3.42,4.38,i*1.75,.081,.92,.081)
   }
   cyl(brass,0,5.81,3.12,2.26,4.1,2.26)
   cyl(steel,0,7.65,3.12,2.31,.86,2.31)
   cyl(white,0,8.3,-4,.17,4.7,.17)
   box(steel,0,9.3,-4,3.2,.12,.17)
   flag(0,1.63,11)
  }
  // Pier rows under Centralbron and the two steel spans over Riddarfjärden.
  for(let s=20;s<766;s+=32){
   const deck=place(s)
   for(const side of [-1,1])cyl(stone,side*5,-deck.y/2-1.6,0,2.8,deck.y+1,2.8)
   box(stone,0,-2.36,0,19.5,1.11,4.4)
  }
  for(const [start,end] of [[3814,4008],[4008,4186]]){
   const arch=t=>1.3+4*t*(1-t)*(start===3814?19:8)
   for(let j=0;j<24;j++){
    const step=(end-start)/24,a=arch(j/24),b=arch((j+1)/24)
    const deck=place(start+(j+.5)*step)
    const gap=deck.y-(a+b)/2
    for(const side of [-1,1]){
     box(steel,side*7,-gap,0,1.26,1.56,Math.hypot(step,b-a)+.23,0,Math.atan2(b-a,step))
     if(gap>2)box(steel,side*7,-gap/2,0,.56,gap,.61)
    }
   }
   for(const s of [start,end]){
    const deck=place(s)
    box(stone,0,-deck.y+.76,0,19,3.72,6)
   }
  }
  // The Riddarfjärdsavfarten passes underneath the buildings at Slussen.
  for(let i=919;i<1158;i+=2){
   place(i)
   box(steel,0,6.8,0,14,.46,3.28)
   for(const d of [-1,1]){
    box(0x89817e,d*6.35,3,0,.81,7,3)
    box(0xffc454,d*5.87,1.2,0,.14,.27,3)
    box(0x485561,d*5.87,.42,0,.16,.75,3)
    box(0x536573,d*5.87,5.77,0,.15,.25,3)
    if(i%8===7){
     box(0x526372,d*4,6.49,0,.86,.15,2.69)
     box(white,d*4,6.37,0,.59,.13,2.27)
     box(0x536573,d*5.85,3.54,0,.2,5.98,.17)
     box(0xb7c7ce,d*5.54,6.13,0,1.42,.14,.18,0,0,d*.64)
     box(0xfaf0bc,d*5.74,1.25,0,.11,.44,.28)
     if(i%32===7){
      box(0x194331,d*5.69,3.47,0,.21,.76,1.42)
      box(white,d*5.57,3.47,0,.04,.11,.93)
      for(const q of [-1,1])box(white,d*5.57,3.47+q*.12,-.32,.05,.097,.44,0,q*.61)
     }
    }
   }
  }
 }
}
