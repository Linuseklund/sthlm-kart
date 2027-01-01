// The routes are condensed into circuits. All landmarks use their own local frame.
export const districts=[
 [[0,'Stureplan'],[60,'Humlegården'],[224,'Östermalmstorg'],[367,'Norrmalmstorg'],[456,'Biblioteksgatan'],[540,'Kungsgatan'],[682,'Stureplan']],
 [[0,'Skeppsbron'],[163,'Järntorget'],[262,'Västerlånggatan'],[368,'Stortorget'],[453,'Storkyrkan'],[543,'Slottsbacken'],[674,'Skeppsbron']],
 [[0,'Slussen'],[93,'Katarinavägen'],[170,'Fjällgatan'],[335,'Mosebacke'],[544,'Medborgarplatsen'],[625,'Götgatan'],[853,'Slussen']],
 [[0,'Strandvägen'],[226,'Nybroplan'],[346,'Sibyllegatan'],[454,'Östermalm'],[670,'Narvavägen'],[823,'Diplomatstaden'],[934,'Djurgårdsbron']],
 [[0,'Odenplan'],[74,'Odengatan'],[150,'Stadsbiblioteket'],[202,'Sveavägen'],[344,'Rådmansgatan'],[512,'Drottninggatan'],[628,'Observatorielunden'],[781,'Odenplan']],
 [[0,'Centralbron'],[78,'Riddarholmen'],[163,'Söder Mälarstrand'],[421,'Hornstull'],[508,'Västerbron'],[705,'Rålambshovsparken'],[785,'Norr Mälarstrand'],[934,'Stadshuset'],[1054,'Centralbron']]
]
export function district(k,s){
 return districts[k].findLast(a=>a[0]<=s)?.[1]||districts[k][0][1]
}
export function reserved(k,s,side){
 return k===0&&(s>=510&&s<=586||s<=166&&side>0)
 ||k===1&&(s>=365&&s<=444&&side>0||s>=543&&s<=629&&side>0)
 ||k===2&&(s<99||s>866||s>542&&s<=628&&side<0)
 ||k===5&&(s<168||s>482&&s<736||s>=751&&side>0)
 ||k===4&&(s<=64||s>=770||s>=114&&s<=196&&side<0)
 ||k===3&&(side>0&&(s>=221&&s<=306||s<=110))
}
export function stockholm(k,{box,ball,cyl,cone,cap,roof,origin,place,sign,flag,tree,round,front}){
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
  metro(36,-1)
  // Two stepped Kungstornen, framing the overpass on Kungsgatan.
  place(550,0)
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
  if(k===1)origin(257,-3.6,149,2.4)
  else origin(101,-3.6,-9,Math.PI)
  const brick=0xa44932
  if(k===5){
   // Waterfront garden and the continuation of Norr Mälarstrand.
   box(0x9b816b,-24,-1,-22,115,3.8,49)
   box(stone,-24,.96,-22,115,.19,49)
   flag(-43,15,4)
  }
  box(stone,-18,-.59,0,71,2.86,29)
  box(0x729344,-18,.9,1,70,.23,27)
  box(stone,-18,1.04,9,65,.09,3)
  for(const x of [-48,-43,-38,-33,-28,-23,-18,-13,-8]){
   cyl(0x614c39,x,2.7,12,.37,4,.37)
   ball(0x618439,x,5,12,3.8,4,3.8)
  }
  box(brick,-20,7,0,48,15,11)
  box(brick,-20,8,-8,48,17,7)
  roof(copper,-20,17.1,-8,66,4.1,10)
  box(stone,-20,14.6,0,49,.55,12)
  for(let i=0;i<19;i++)box(steel,-42+i*2.15,10,-11.58,1.13,3.13,.31)
  for(const side of [-1,1]){
   for(let f=0;f<5;f++)for(let col=-1;col<=1;col++){
    box(steel,side*5.06,5+f*4,col*2.58, .22,1.94,.97)
    box(steel,col*2.58,5+f*4,side*5.06,.97,1.94,.22)
   }
  }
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
 }
 if(k===1){
  place(587,22,-Math.PI/2)
  box(0xd99860,0,10,0,51,23,11)
  windows(16,5,5.55,5,3)
  for(const x of [-21,0,21]){box(cream,x,10,6,.95,21,1);flag(x,21,0)}
  box(stone,0,21,0,52,1,13)
  // Stortorget's narrow gables and the white stones on the red facade.
  origin(85,-3,8)
  box(0xa89889,0,0,0,54,3,95)
  for(let j=0;j<7;j++){
   place(378+j*9,17,-Math.PI/2)
   const h=[13,16,14,17,15,13,16][j]
   const color=[0xffce61,0xcd6143,0xe29b52,0xac352a,0xf5c053,0xcc7358,0xe2bd67][j]
   box(color,0,h/2-2,0,9.2,h+4,10)
   box(color,0,h/2-3,-5,16,h+4,6)
   windows(3,3,5.11,5.44)
   box(cream,0,h,5.1,9.25,.36,.52)
   for(const side of [-1,1]){
    for(let i=0;i<7;i++)box(i%2?white:(j%2?0x28514a:red),side*2.6+(i-3)*.361,3.54,6.16,.37,.14,1.68,0,.32)
    box(cream,side*2.6,1.7,5.56,.078,3,.1)
    box(cream,side*2.6,1.98,5.56,1.84,.086,.1)
    box(0x683728,side*.4,1.31,5.54,.76,2.37,.13)
    ball(brass,side*.14,1.22,5.69,.13,.13,.13)
    box(0x366338,side*2.6,4.48,5.63,1.69,.34,.47)
    for(const n of [-1,0,1])ball(j%2?red:cream,side*2.6+n*.51,4.73,5.65,.43,.4,.43)
   }
   for(let l=0;l<4;l++){
    box(color,0,h+l*1.04,0,9-l*2,1.06,10)
    box(stone,0,h+l*1.04+.56,0,9.14-l*2,.16,10.3)
   }
   for(const side of [-1,1]){
    for(let n=0;n<3;n++)cyl(color,side*(3.92-n),h+.46+n*1.05,5,.99,.33,.99,0,Math.PI/2)
    box(steel,side*1.36,h+1.08,5.23,.99,1.47,.16)
   }
   for(const x of [-2.6,0,2.6]){
    box(steel,x,1.27,5.41,1.81,2.64,.18)
    cyl(steel,x,2.52,5.41,1.81,.18,1.81,0,Math.PI/2)
    for(let y=5.44;y<=11.7;y+=3.1)box(cream,x,y,5.42,.09,2,.1)
   }
   cyl(brass,0,h+4.41,0,.1,2.56,.1)
   ball(brass,0,h+5.73,0,.48,.48,.48)
   if(j===3)for(let f=0;f<8;f++)for(const x of [-3.88,-1.33,1.33,3.88])box(white,x,2.1+f*1.98,5.12,.47,.4,.32)
   cyl(steel,0,h+2.89,5.14,1.22,.25,1.22,0,Math.PI/2)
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
   place(i,22,-1.45)
   ball(0x75635c,0,-1,0,19,17+Math.sin(i)*4,19)
   box(0xd49459,0,10,0,10,9,9)
   roof(steel,0,15,0,13,3,13)
   for(const d of [-1,1])front(9,14.5,5.05,1,d*Math.PI/2)
   // Step the houses up the cliff, leaving their windows above the rock.
   front(9.92,14.5,4.58,Math.abs(i)%4)
  }
  place(72,20,-.61)
  for(const x of [-6,-2,2,6])box(steel,x,18,0,.18,7,.19)
  sign('STOMATOL',14.2,2.49,0,20,.14,'#bb191a')
  metro(16,1)
  origin(-68,-16,-98,.72)
  box(stone,48,.65,0,116,3.3,25)
  for(let j=0;j<9;j++){
   origin(-68+Math.cos(.72)*j*12,-16,-98-Math.sin(.72)*j*12,.72)
   box(j%2?0xd39b69:cream,0,8,0,12,16+j%3,14)
   windows(4,4,7.11,4.43)
   roof(steel,0,17+j%3,0,16,4,19)
  }
 }
 if(k===3){
  // The green iron span and paired lanterns of Djurgårdsbron.
  origin(-43,-1.34,48)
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
  for(let j=0;j<7;j++){
   origin(-91,-1.5,26+j*13)
   ball(0x68884c,0,-1.78,0,49,6.42,32)
   tree()
  }
  // Dramaten at Nybroplan, marble columns, bronze sculptures and gold frieze.
  place(266,24,-1.59)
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
   box(0xe5ae42,0,-1.42,0,1.25,2.6,2.7)
  }
 }
 if(k===4){
  // Odenplan, Gustav Vasa kyrka with a ribbed copper dome.
  place(45,-36,.68)
  box(stone,0,-1,6,54,1.95,39)
  box(white,0,9,0,27,19,17)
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
  for(let s=0;s<85;s+=17){
   place(s,-77,Math.PI/2)
   box(0xd19c71,0,7,0,17.4,23,11)
   front(17.4,18.5,5.56,s%4)
   roof(steel,0,20,0,24,3.4,16)
  }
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
  // Leave the curved approach to Stadshuset clear on both sides.
  origin(143,-3.6,64,Math.PI)
  box(stone,0,-1,0,124,3.8,56)
  for(let j=0;j<7;j++){
   place(818+j*14,-31,Math.PI/2)
   box(0xe4b16a,0,6,0,14.4,21,10)
   front(14.4,16.5,5.08,j)
   roof(steel,0,18,0,20,3.2,14)
  }
  // The park wraps around the north end of Västerbron.
  for(let i=0;i<8;i++){
   origin(303+i*12,-1.7,37+Math.cos(i)*8)
   ball(0x688948,0,0,0,34,8.5,53)
   if(i>=5)tree()
  }
  // Centralbron, parallel rail viaduct and a commuter train.
  for(let s=0;s<160;s+=4){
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
  // Bridge decks with an open edge and lamp posts.
  for(const [from,to] of [[0,164],[504,708]]){
   for(let s=from;s<to;s+=3){
    place(s,0,0,true)
    box(stone,0,-.72,0,18,1.26,3.62)
    for(const side of [-1,1]){
     if(s%24===from%24){
      cyl(steel,side*8.67,4.15,0,.17,8.3,.17)
      box(steel,side*7.58,8.2,0,2.31,.16,.2)
      box(white,side*6.66,8.06,0,.97,.18,.5)
     }
    }
   }
  }
  // Green steel arches under the deck and their concrete footings.
  for(let s=516;s<=696;s+=3){
   const f=((s-516)%90)/90
   const arch=1+11*(2*f-1)**2
   place(s)
   for(const x of [-7,7]){
    box(green,x,-1.34-arch,0,1.54,1.58,3.76)
    box(green,x,-1-arch/2,0,.74,arch,.63)
   }
   if(f===0)box(stone,0,-12,0,18,22,6)
  }
  // Riddarholmen and the openwork iron spire across the tracks.
  origin(51,-3.6,-79,-1.15)
  box(stone,0,2,0,85,5,45)
  box(0xb46542,0,13,0,44,19,15)
  roof(steel,0,25,0,59,8,21)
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
  for(const x of [-18,-13,-8,-3,2,7,12,17]){
   box(0xc3744d,x,10,7.7,.76,18,1.4)
   cone(steel,x,20,7.7,1.36,3.77,1.6)
  }
  for(const x of [-15.5,-10.5,-5.5,-.5,4.5,9.5,14.5]){
   box(steel,x,12,7.56,2.34,10,.34)
   cyl(steel,x,17,7.56,2.32,.4,2.32,0,Math.PI/2)
   box(stone,x,12.21,7.79,.16,10.69,.13)
  }
  ball(brass,-12,64,0,1.25,1.25,1.25)

  // The wooded strip of Långholmen below Västerbron and the smaller islet
  // of Reimersholme to the south. The deck clears both tree lines.
  for(let j=0;j<12;j++){
   const x=263+j*12,z=-139+Math.sin(j*.37)*9+j*2
   origin(x,-2.61,z)
   ball(0x718e46,0,.46,0,39,5.17,33)
   if(Math.abs(x-338)>21)tree()
  }
  origin(218,-2.7,-144)
  ball(0x72954b,0,.45,0,80,5.21,21)
  for(const x of [-18,0,18]){
   box(0xc87b54,x,4,0,13,6,9)
   roof(steel,x,7.61,0,18,3.8,13)
   for(let i=-2;i<=2;i++)box(cream,x+i*2.35,4.75,-4.57,1.37,2,.22)
   for(let i=-2;i<=2;i++)box(cream,x+i*2.35,4.75,4.57,1.37,2,.22)
  }
  // Low ferry and islands visible on the descent from Västerbron.
  origin(202,-3.4,-45,-1.09)
  cap(steel,0,.57,0,10,3.23,34)
  box(white,0,3.41,0,8,4,25)
  for(let j=-5;j<=5;j++)box(steel,0,4,j*2,8.15,1.22,1.39)
  cyl(brass,0,7,0,2.44,4,2.44);cyl(steel,0,8.68,0,2.52,1,2.52)
  flag(0,4,11)
  for(let j=0;j<13;j++){
   origin(416,0,-240+j*24)
   ball(0x608946,0,-1,0,73,14,42)
   tree()
  }
 }
}
