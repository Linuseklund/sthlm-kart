// The routes are condensed into circuits. All landmarks use their own local frame.
export const districts=[
 [[0,'Stureplan'],[60,'Humlegården'],[179,'Östermalmstorg'],[346,'Biblioteksgatan'],[466,'Kungsgatan'],[612,'Stureplan']],
 [[0,'Skeppsbron'],[127,'Slottsbacken'],[238,'Storkyrkan'],[368,'Stortorget'],[486,'Järntorget'],[582,'Skeppsbron']],
 [[0,'Slussen'],[93,'Katarinavägen'],[256,'Fjällgatan'],[485,'Mosebacke'],[544,'Medborgarplatsen'],[688,'Götgatan'],[853,'Slussen']],
 [[0,'Strandvägen'],[196,'Djurgårdsbron'],[311,'Diplomatstaden'],[459,'Narvavägen'],[640,'Östermalm'],[780,'Nybroplan']],
 [[0,'Odenplan'],[74,'Odengatan'],[150,'Stadsbiblioteket'],[235,'Sveavägen'],[407,'Surbrunnsgatan'],[626,'Norrtullsgatan'],[776,'Odenplan']],
 [[0,'Centralbron'],[78,'Riddarholmen'],[219,'Söder Mälarstrand'],[421,'Hornstull'],[482,'Västerbron'],[795,'Rålambshovsparken'],[890,'Norr Mälarstrand'],[962,'Stadshuset'],[1076,'Centralbron']]
]
export function district(k,s){
 return districts[k].findLast(a=>a[0]<=s)?.[1]||districts[k][0][1]
}
export function reserved(k,s,side){
 return k===0&&(s>=470&&s<=564||s<=166&&side>0)
 ||k===1&&(s>=365&&s<=444&&side>0||s>=98&&s<=158&&side>0)
 ||k===2&&(s<99||s>866||s>542&&s<=628&&side<0)
 ||k===5&&(s<224||s>476&&s<813||s>=848&&side>0)
 ||k===4&&(s<=64||s>=795||s>=114&&s<=196&&side<0)
 ||k===3&&(side>0&&(s>=770||s<=95))
}
export function stockholm(k,{box,ball,cyl,cone,cap,roof,origin,place,sign,flag,tree,round}){
 const steel=0x203448,brass=0xffc336,cream=0xffebc3,stone=0xc6b098,blue=0x1464b0,white=0xfffcf1,red=0xbe4130,copper=0x38847c
 function windows(w,h,z,y0=3,spacing=2.6){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i-(w-1)/2)*spacing,y=y0+j*3.1
   box(cream,x,y,z,1.52,2.25,.25)
   box(steel,x,y,z+.16,1.2,1.94,.1)
   box(cream,x,y+.31,z+.25,1.21,.1,.08)
  }
 }
 function bridge(y,w,color){
  box(color,0,y,0,w,.81,3.8)
  for(const z of [-1.77,1.77]){
   box(color,0,y+1.6,z,w,.16,.17)
   for(let x=-w/2;x<=w/2;x+=1.27)box(color,x,y+1,z,.1,1.3,.12)
  }
 }
 function metro(s,side){
  place(s,side*9.5,-side*.44)
  cyl(steel,0,2,0,.2,4,.2)
  cyl(blue,0,4.7,0,2.6,.24,2.6,0,Math.PI/2)
  cyl(white,0,4.7,.14,2.29,.08,2.29,0,Math.PI/2)
  box(blue,0,4.62,.21,.45,1.5,.04)
  box(blue,0,5.21,.21,1.56,.39,.04)
 }
 for(const [s,name] of districts[k].slice(1)){
  place(s,-10.65,.52)
  cyl(steel,0,2,0,.14,4,.14)
  sign(name,6.8,1.24,0,3.57,0,'#1c4784')
 }
 if(k===0){
  // The Galleria's stone arch at the edge of Stureplan.
  place(13,23,-1.34)
  box(0xe4b786,0,9,0,26,20,8)
  windows(9,3,4,10)
  box(cream,0,4,4.2,15,8.5,.8)
  box(steel,0,2.7,4.68,8,5.7,.35)
  cyl(steel,0,5,4.73,7.99,.29,7.99,0,Math.PI/2)
  for(let x=-3;x<=3;x++)box(brass,x,2.36,5,.075,4.7,.14)
  sign('STUREGALLERIAN',11.4,1.56,0,6.4,5.11,'#17263c')
  metro(36,-1)
  // Two stepped Kungstornen, framing the overpass on Kungsgatan.
  place(511,0)
  for(const side of [-1,1]){
   const x=side*16
   for(let j=0;j<3;j++){
    const width=15-j*3
    box(0xcb986b,x,14+j*6,0,width,33+j*3,width)
    box(cream,x,30.5+j*7.5,0,width+.56,.61,width+.56)
   }
   for(let f=0;f<10;f++)for(let a=-2;a<=2;a++)box(steel,x+a*2.35,2.4+f*2.88,7.6,1.35,1.85,.26)
   for(let j=-2;j<=2;j++)box(cream,x+j*2.9,37,5.2,.72,13,.83)
   flag(x,45,0)
  }
  bridge(8,28,copper)
  sign('KUNGSGATAN',9.4,1.63,0,8.45,2,'#174576')
 }
 if(k===1||k===5){
  // Brick City Hall, open belfry and three gilded crowns across the water.
  if(k===1)origin(-29,-3.6,-135,.38)
  else origin(118,-3.6,43,Math.PI)
  const brick=0xa44932
  box(brick,-20,7,0,48,15,11)
  roof(copper,-20,16.75,0,62,4.8,15)
  for(let j=0;j<10;j++){
   const x=-42+4*j
   box(steel,x,3,5.66,2.8,6,.47)
   cyl(steel,x,6,5.7,2.8,.4,2.8,0,Math.PI/2)
   box(steel,x,11,5.6,1.65,2.55,.33)
  }
  box(brick,0,17,0,10,35,10)
  for(const y of [26,33,40])box(copper,0,y,0,11,1.07,11)
  for(const i of [-1,1])for(const j of [-1,1])cyl(brick,i*3.95,36.5,j*3.95,1.85,7,1.85)
  for(let j=-1;j<2;j++)box(steel,j*2.5,30,5.09,1.15,3.8,.22)
  cone(copper,0,44,0,14,9,14)
  cyl(brass,0,48,0,.28,6,.28)
  for(const [x,y] of [[-1.6,51],[1.6,51],[0,49]]){
   box(brass,x,y,0,2.6,.71,.65)
   for(let j=-1;j<=1;j++)ball(brass,x+j*.96,y+.55,0,.66,1.18,.66)
  }
 }
 if(k===1){
  place(125,22,-Math.PI/2)
  box(0xd99860,0,10,0,51,23,11)
  windows(16,5,5.55,5,3)
  for(const x of [-21,0,21]){box(cream,x,10,6,.95,21,1);flag(x,21,0)}
  box(stone,0,21,0,52,1,13)
  // Stortorget's narrow gables and the white stones on the red facade.
  for(let j=0;j<7;j++){
   place(378+j*9,17,-Math.PI/2)
   const h=[13,16,14,17,15,13,16][j]
   box([0xffce61,0xcd6143,0xe29b52,0xac352a,0xf5c053,0xcc7358,0xe2bd67][j],0,h/2-2,0,9,h+4,10)
   windows(3,4,5.11)
   for(let l=0;l<4;l++)box(j===3?0xac352a:0xb26b42,0,h+l*.83,0,9-l*2,.88,10)
   if(j===3)for(let f=0;f<8;f++)for(const x of [-3.88,-1.33,1.33,3.88])box(white,x,2.1+f*1.98,5.12,.47,.4,.32)
   cyl(steel,0,h+.76,5.14,1.42,.25,1.42,0,Math.PI/2)
  }
 }
 if(k===2){
  // Katarinahissen and the suspended restaurant above Slussen.
  place(52,0)
  bridge(12,40,steel)
  box(steel,0,10.94,0,25,1.97,3.3)
  for(let i=-8;i<=8;i++)box(0x99ccde,i*1.4,10.97,1.72,1.18,1.11,.16)
  for(const z of [-1.7,1.7]){
   for(const x of [-14,-10])box(steel,x,5,z,.4,23,.4)
   for(let j=0;j<5;j++)for(const d of [-1,1])box(steel,-12,.3+j*3.4,z,.18,5.32,.19,0,0,d*.87)
  }
  box(0x465465,-12,15,0,5,3,4.6)
  sign('KATARINAHISSEN',13.5,2.1,0,13.43,2.04,'#25384b')
  sign('GONDOLEN',5.9,1.3,-12,15.2,2.4,'#993939')
  for(let i=-35;i<99;i+=9){
   place(i,22)
   ball(0x75635c,0,-1,0,19,17+Math.sin(i)*4,19)
   box(0xd49459,0,10,0,10,9,9)
   roof(steel,0,15,0,13,3,13)
   windows(3,2,4.55,9)
  }
  metro(16,1)
  origin(-68,-16,-98,.72)
  for(let j=0;j<9;j++){box(j%2?0xd39b69:cream,j*12,8,0,12,16+j%3,14);roof(steel,j*12,17+j%3,0,16,4,19)}
 }
 if(k===3){
  // Dramaten at Nybroplan, marble columns, bronze sculptures and gold frieze.
  place(836,24,-1.73)
  box(cream,0,9,0,39,20,16)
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
  // A blue city tram on the parallel tracks.
  place(53,12.5)
  box(steel,0,-1.22,0,8,2.4,78)
  for(const x of [-1.12,1.12])box(stone,x,.12,0,.18,.13,78)
  box(blue,0,1.87,0,3.8,3.41,23)
  box(cream,0,3.61,0,3.94,.4,23.2)
  for(const z of [-10,-7,-4,-1,2,5,8,10])box(steel,0,2.28,z,3.88,1.65,2.55)
  box(white,0,1.19,0,3.99,.21,23.28)
  box(steel,0,2.24,11.58,3.35,1.58,.22)
  for(const x of [-1.3,1.3])ball(cream,x,.84,11.56,.45,.45,.24)
  sign('7  DJURGÅRDEN',3.75,.65,0,3.45,11.75,'#141a29')
  // An archipelago ferry moored at Nybrokajen.
  place(137,-26,.2)
  cap(steel,0,-2.86,0,10,3.74,33)
  box(white,0,-.32,0,8,1.9,24)
  box(cream,0,.79,0,9,.36,28)
  box(white,0,1.7,0,6,2,15)
  for(let j=-5;j<=5;j++)box(steel,0,.01,j*2,8.15,.85,1.25)
  for(let j=-3;j<=3;j++)box(steel,0,1.9,j*2,6.15,.93,1.5)
  cyl(brass,0,4,0,2.1,4,2.1);cyl(steel,0,5.56,0,2.2,1,2.2)
  flag(0,.92,11)
 }
 if(k===0){
  // Humlegården. The tree-lined lawn opens up at Linné and Kungliga biblioteket.
  for(let i=58;i<170;i+=7){
   place(i,24)
   box(0x71a439,0,-.7,0,31,1.34,11)
   box(0xe4c491,-8,.04,0,3.8,.08,9)
   if(i<95||i>127){
    place(i,12);tree()
    place(i,22);tree()
   }
  }
  place(111,19,-1.34)
  for(const [w,h,y] of [[6,1,.5],[4.4,1,1.5],[3.3,2.4,3.2]])box(stone,0,y,0,w,h,w)
  cone(copper,0,6.03,0,2.6,4.2,2.6)
  ball(copper,0,8.35,0,1.12,1.3,1.15)
  box(copper,1,7,0,3,.44,.51,0,0,-.14)
  sign('LINNÉ',2.94,.96,0,3,1.72,'#3b5246')
  place(87,37,-1.1)
  box(0xf8d789,0,7,0,36,16,8)
  windows(12,3,4.08,4)
  roof(steel,0,17,0,48,4.2,11)
  sign('KUNGLIGA BIBLIOTEKET',16,1.62,0,13,4.46,'#52483b')
 }
 if(k===2){
  // Medborgarhuset, square and the green line station.
  for(let i=553;i<=624;i+=7){
   place(i,-19)
   box(0xc3b7ac,0,-1.29,0,23,2.5,15)
  }
  place(585,-29,1.03)
  box(0xeeb644,0,8,0,40,22,10)
  box(0xf6cb67,0,10,5.25,18,22,1.4)
  for(let x=-15;x<=15;x+=3){
   box(steel,x,9.25,6.1,1.91,12,.21)
   for(let j=0;j<4;j++)box(cream,x,5+j*3,6.3,1.95,.22,.21)
  }
  sign('MEDBORGARHUSET',16.4,1.98,0,18,6.3,'#76563f')
  for(let j=0;j<5;j++)box(stone,0,j*.41,9-j*.53,23,.44,6)
  for(const x of [-10,-4,4,10]){
   cyl(steel,x,1.6,13,.12,3.5,.12)
   cone(x>0?red:white,x,3.39,13,5.5,1.2,5.5)
   cyl(white,x,1.36,13,2.66,.19,2.66)
  }
  metro(566,-1)
  // Slussbron, golden girders spanning the locks.
  for(let i=878;i<936;i+=2)for(const d of [-1,1]){
   place(i,d*8.34)
   box(0xe5ae42,0,-.31,0,1.25,3.1,2.7)
   cyl(steel,0,1.63,0,.1,.84,.1)
   box(steel,0,2.04,0,.1,.1,2.4)
  }
 }
 if(k===4){
  // Odenplan, Gustav Vasa kyrka with a ribbed copper dome.
  place(34,-37,.82)
  box(stone,0,-1,6,54,1.95,39)
  box(white,0,9,0,27,19,17)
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
   box(brass,12*d,18,10.31,.21,2.54,.21)
   for(let j=0;j<2;j++)box(steel,12*d,5+j*7,10.15,2.6,5,.25)
  }
  for(const x of [-7,-3.5,0,3.5,7]){
   cyl(white,x,8,10,1.82,15,1.82)
   box(steel,x,20,8.48,1.59,3.67,.43)
  }
  box(cream,0,15,10,18,2,3)
  for(const d of [-1,1])box(copper,4.4*d,17,10,10,.64,4,0,0,-d*.34)
  place(8,16,-1.3)
  box(stone,0,-.7,0,31,1.35,15)
  box(0x4789a6,0,2,0,19,4,7)
  for(let i=-9;i<=9;i+=2)box(white,i,2,3.57,.14,4,.2)
  box(white,0,4.23,0,21,.57,9,0,0,-.07)
  sign('ODENPLAN',7.9,1.22,0,3,3.84,'#143972')
  metro(24,1)
  // Asplund's circular reading room on the terracotta library block.
  place(158,-32,1.22)
  box(0xc76c36,0,6,0,37,13,19)
  box(0x6b4439,0,12.6,0,37.5,.53,19.5)
  cyl(0xd67a41,0,17,0,23,15,23)
  cyl(0x633f32,0,24.68,0,23.36,.5,23.36)
  for(let j=0;j<26;j++){
   const a=j*Math.PI/13
   box(steel,11.52*Math.sin(a),20,11.52*Math.cos(a),1.35,3.3,.19,a)
  }
  for(let x=-16;x<=16;x+=4)box(steel,x,7,9.69,2.26,4.23,.25)
  box(steel,0,4,10,5.8,8,1.4)
  sign('STADSBIBLIOTEKET',16,1.92,0,10.85,10.1,'#763c28')
  for(let j=0;j<8;j++)box(stone,0,j*.35,14-j*.38,11,.37,4)
  for(let j=258;j<=340;j+=11){place(j,-14);tree()}
 }
 if(k===5){
  const green=0x307467
  // Centralbron, parallel rail viaduct and a commuter train.
  for(let s=0;s<214;s+=4){
   place(s,16,0,true)
   box(stone,0,-.8,0,9,1.58,4.55)
   for(const side of [-1,1]){
    box(steel,side*1.1,.1,0,.15,.23,4.6)
    box(steel,side*4.1,.4,0,.14,.81,4.6)
   }
   if(s%20===0){
    box(stone,0,-6,0,4,11,3)
    box(steel,3.8,3.5,0,.22,7,.21);box(steel,1,7,0,6,.25,.24)
   }
   if(s>=68&&s<=124){
    box(white,0,2.4,0,3.94,3.78,4.5)
    box(blue,0,1.12,0,4.12,1,4.68)
    box(0x243b59,0,2.9,0,4.1,1.45,3.82)
   }
  }
  // Both spans have open sightlines above the handrail.
  for(const [from,to] of [[0,214],[490,795]]){
   for(let s=from;s<to;s+=3){
    place(s,0,0,true)
    box(stone,0,-.72,0,18,1.26,3.62)
    for(const side of [-1,1]){
     box(green,side*8.46,1.33,0,.21,.17,3.59)
     box(green,side*8.46,.76,0,.15,1.25,.13)
     if(s%24===from%24){
      cyl(steel,side*8.67,4.15,0,.17,8.3,.17)
      box(steel,side*7.58,8.2,0,2.31,.16,.2)
      box(white,side*6.66,8.06,0,.97,.18,.5)
     }
    }
   }
  }
  // Green steel arches under the deck and their concrete footings.
  for(let s=510;s<=780;s+=3){
   const f=((s-510)%135)/135
   const arch=1+11*(2*f-1)**2
   place(s)
   for(const x of [-7,7]){
    box(green,x,-1.34-arch,0,1.54,1.58,3.76)
    box(green,x,-1-arch/2,0,.74,arch,.63)
   }
   if(f===0)box(stone,0,-11,0,18,22,6)
  }
  // Riddarholmen and the openwork iron spire across the tracks.
  origin(57,-3.6,-95,-1.15)
  box(stone,0,2,0,85,5,45)
  box(0xb46542,0,13,0,44,19,15)
  roof(steel,0,25,0,59,8,21)
  box(0xb46342,-12,21,0,11,36,13)
  for(const s of [-1,1]){
   cone(steel,-12+s*4.4,42,5,2.58,10,2.58)
   box(steel,-12,51,0,.57,26,1,0,0,s*.199)
  }
  for(let j=0;j<8;j++)box(steel,-12,39+j*3,0,10.8-j*1.35,.49,1.47)
  ball(brass,-12,64,0,1.25,1.25,1.25)
  for(let j=-4;j<=4;j++)box(steel,j*4,14,7.63,2.15,11,.48)
  // Low ferry and islands visible on the descent from Västerbron.
  origin(197,-3.4,29,-1.09)
  cap(steel,0,.57,0,10,3.23,34)
  box(white,0,3.41,0,8,4,25)
  for(let j=-5;j<=5;j++)box(steel,0,4,j*2,8.15,1.22,1.39)
  cyl(brass,0,7,0,2.44,4,2.44);cyl(steel,0,8.68,0,2.52,1,2.52)
  flag(0,4,11)
  for(let j=0;j<13;j++){
   origin(344,0,-240+j*24)
   ball(0x608946,0,-1,0,73,14,42)
   tree()
  }
 }
}
