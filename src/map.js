import {roads,colors,point} from './physics.js'

// Schematic shorelines and park outlines in each circuit's world coordinates.
// Rotate the whole group to north once, including all live position markers.
const atlas=[
 {angle:21, streets:-12,
  water:'M163 62L204 35L235 24V220H113L147 137L152 113L175 97Z',
  parks:'M13 -61L19 -94L43 -129L79 -126L87 -94L64 -57Z M52 99L79 77L126 149L102 168Z',
  roads:'M-75 61L0 0L175 -170M-122 -90L59 105M-98 -22L142 92M28 -162L148 65M-83 -140L167 -49M-130 103L3 -13L87 -55L180 -77M-110 8L10 93L49 175'},
 {angle:180, streets:18,
  water:'M-250 -260H380V245H-250Z M-17 73L-16 -57L-4 -117L23 -156L76 -177L118 -165L171 -112L178 -45L173 76L146 118L16 116Z M193 -37L212 -51L254 -27L248 16L227 37L193 16Z M-13 147L41 136L84 141L90 158L57 168L-15 162Z M-245 179L118 180L176 131L270 101L358 106V230H-243Z M-240 -195L-67 -185L-8 -216L52 -199L90 -213L129 -180L170 -171L222 -131L310 -106V-250H-241Z',
  roads:'M-1 -54L65 -49L117 -28L172 16M-3 -84L73 -67L142 -72L167 -73M14 -126L80 -121L132 -98M51 -155L65 -48L69 80M103 -150L87 -98L101 12L103 122M5 11L54 13L103 45L165 52M15 68L152 76M153 -74L152 180M0 81L-1 178M174 7L215 -2',
  parks:'M105 88L127 87L130 102H106Z M204 -21L229 -10L224 16L201 12Z'},
 {angle:91, streets:-9,
  water:'M-225 -335H55L-5 -244L-51 -203L-55 -137L-21 -87L-18 17L-41 45L-58 152H-225Z M-48 53L40 42L47 71L-48 78Z M-132 36L-78 3L-60 39L-68 116L-109 145L-155 108Z M-99 -169L-73 -153L-75 -104L-89 -83L-105 -115Z',
  parks:'M68 -175L109 -173L140 -129L100 -125Z M64 -6L99 -20L101 -57L49 -31Z M193 35L210 25L233 85L207 88Z',
  roads:'M35 88L137 10L273 -31M86 89L231 48M73 -121L280 -178M119 -236L184 113M18 -213L64 -53L135 113M94 -171L149 29M-3 -25L109 -62L292 -96'},
 {angle:-85,streets:3,
  water:'M-225 -500H35L32 -345L-5 -321L-18 -241L-15 76L-37 204H-225Z M-218 160L-78 165L-38 87L-55 27L-89 -17L-157 -66L-215 -53Z M-118 -230L-59 -210L-46 -167L-105 -150L-171 -176Z',
  parks:'M-86 121L-56 89L-74 31L-99 11L-133 51Z M58 -93L90 -92L89 -31L56 -31Z M17 116L33 88L87 98L80 162Z',
  roads:'M0 45L205 -47M6 -175L178 -205M10 -220L179 -237M-83 70L1 48L173 10M31 -313L44 -170L32 -26L42 117M68 -305L71 158M91 -282L120 102'},
 {angle:76,streets:-12,
  parks:'M23 -160L79 -167L101 -109L78 -64L35 -80Z M-111 -18L-50 -47L-16 -2L-64 61Z M125 74L145 34L179 58L187 132L99 133Z',
  roads:'M-87 63L9 7L128 -29L247 -57M7 68L141 -101L228 -169M0 -253L50 95M15 -245L76 85M-100 -82L219 -128M-82 -137L202 -198M-99 -168L241 -240'},
 {angle:180,streets:11,
  water:'M-150 -139L-80 -125L-4 -148L65 -161L135 -171L239 -186L295 -172L347 -187L497 -169V-7L410 -6L335 -8L296 27L234 25L162 10L109 -20L69 -9L41 14L-51 9L-112 51L-150 27Z M-10 -69L17 -102L52 -98L70 -69L61 -46L28 -33L-3 -38Z M-130 -103L-76 -144L-16 -107L-15 -34L-65 -4L-109 -16Z M258 -140L292 -153L367 -140L402 -119L393 -103L330 -96L268 -117Z M171 -144L231 -163L271 -161L249 -132L202 -128Z M22 15L37 5L69 14L64 25L40 31Z M-145 66L19 58L95 130L263 133L394 66L495 72L495 98L406 88L278 156L91 151L9 76L-146 87Z',
  parks:'M283 41L316 12L363 10L375 58L331 72Z M281 -135L324 -144L390 -118L344 -105L302 -110Z M181 -145L241 -156L234 -134Z',
  roads:'M-120 112L80 85L214 94L349 80M-111 39L107 64L305 114M331 140L289 53L87 36L-52 35M-43 -182L74 -234L239 -249L418 -180M130 -301L149 -196M279 -334L296 -189M-39 103L0 14L36 -90L18 -174'}
]
export function mapView(k){
 const road=roads[k],a=atlas[k].angle*Math.PI/180
 const {cos,sin}=Math,c=cos(a),s=sin(a)
 const xs=[],ys=[]
 for(const {x,z} of road.samples){xs.push(x*c-z*s);ys.push(x*s+z*c)}
 const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
 const scale=280/Math.max(r-l,b-t)
 const dx=180-scale*(l+r)/2,dy=180-scale*(t+b)/2
 return {scale,dx,dy,matrix:`translate(${dx} ${dy}) scale(${scale}) rotate(${atlas[k].angle})`}
}
export function courseMap(k,mode='menu',players=[],me=0){
 const road=roads[k],art=atlas[k],{matrix,scale,dx,dy}=layouts[k]
 const full=mode==='detail',live=mode==='race',id=mode+k
 const pts=road.samples.filter((_,i)=>!(i%3)).map(p=>p.x.toFixed(1)+','+p.z.toFixed(1)).join(' ')
 const line=(stroke,w)=>`<polygon points="${pts}" fill="none" stroke="${stroke}" stroke-width="${w/scale}" stroke-linejoin="round"/>`
 const arrows=[.13,.37,.61,.85].map(f=>{
  const p=road.samples[Math.round(f*road.len)]
  return `<path d="M-6 3L0 -4L6 3" transform="translate(${p.x} ${p.z}) rotate(${p.h*180/Math.PI}) scale(${1/scale})" fill="none" stroke="#634210" stroke-width="3"/>`
 }).join('')
 const markers=players.map((p,i)=>`<circle id="dot${i}" fill="${colors[p.look]}" r="${(me===i?16:12)/scale}" stroke="${me===i?'#ffeb52':'#fff'}" stroke-width="${5/scale}"/>`)
 if(live)markers.push(...markers.splice(me,1))
 return `<svg role="img" aria-label="Bana genom ${road.name}" viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">
 <defs><pattern id="grid${id}" patternTransform="rotate(${art.streets})" width="31" height="22" patternUnits="userSpaceOnUse"><rect width="31" height="22" fill="#263e59" stroke="#415974" stroke-width="2.1"/></pattern></defs>
 <rect width="360" height="360" fill="#243d59"/>
 <g transform="${matrix}">
 <rect x="-500" y="-500" width="1200" height="1200" fill="url(#grid${id})"/>
 <path d="${art.roads}" fill="none" stroke="#587086" stroke-width="3.1"/>
 ${art.water?`<path d="${art.water}" fill-rule="evenodd" stroke="#56acc5" stroke-width="2" fill="#0c729e"/>`:''}
 ${k===3?'<path stroke="#b5cbbe" stroke-width="8" d="M-8 48H-75"/>':''}
 <path d="${art.parks}" fill="#287761" stroke="#459676" stroke-width="2"/>
 ${line('#071932',full?16:live?25:38)}${line(full?'#ffd548':live?'#fff5cf':'currentColor',full?10:live?13:22)}
 ${full?arrows:''}
 ${live?`<circle fill="#ffda16" r="${10/scale}"/><circle id="patrolDot" fill="#0055ff" stroke="white" r="${15/scale}" stroke-width="${6/scale}" display="none"/>${markers.join('')}<g id="bearing"><path transform="scale(${1/scale})" d="M0 -34L-12 -15L0 -20L12 -15Z" fill="#ffeb52" stroke="#071932" stroke-width="4"/></g>`:''}
 </g>
 ${full?mapLabels(k,dx,dy):''}</svg>`
}
function mapLabels(k,x,y){
 const labels=[
 [[234,111,'Humlegården'],[229,186,'Östermalmstorg'],[110,288,'Kungsgatan'],[92,178,'Stureplan']],
 [[178,25,'Slottsbacken'],[187,181,'Stortorget'],[187,342,'Järntorget']],
 [[82,60,'Slussen'],[264,113,'Fjällgatan'],[159,323,'Medborgarplatsen']],
 [[76,94,'Östermalm'],[99,201,'Nybroplan'],[264,270,'Djurgårdsbron']],
 [[68,92,'Odenplan'],[256,74,'Stadsbiblioteket'],[247,196,'Sveavägen']],
 [[194,59,'Kungsholmen'],[162,311,'Södermalm'],[195,185,'Riddarfjärden'],[103,132,'Västerbron'],[255,214,'Centralbron']]
 ][k]
 return `<g transform="translate(${x} ${y})"><circle r="9" stroke="#041833" stroke-width="3" fill="#fff"/><path d="M0 0V-25h20v13H0" stroke="#041833" stroke-width="3" fill="#fff"/><path d="M1 -24h6v6H1zm6 6h6v6H7zm6-6h6v6h-6z" fill="#122442"/></g>
 <path d="M332 12L323 36L332 31L341 36Z" fill="#fff" stroke="#11253c" stroke-width="2"/>
 <g fill="#fff" stroke="#11253c" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-family="Barlow, sans-serif" font-weight="700" font-size="15" text-anchor="middle">
 ${[...labels,[332,52,'N']].map(([x,y,n])=>`<g transform="translate(${x} ${y})"><text>${n}</text><text stroke="none">${n}</text></g>`).join('')}</g>`
}

// Give tightly packed drivers a little separation at the scale of the HUD.
// Displacements are symmetric about the group's true position on the road.
const layouts=roads.map((_,k)=>mapView(k))
export function markerPositions(k,players){
 const dots=players.map(p=>point(roads[k],p.s,p.x))
 const distance=28/layouts[k].scale
 for(let pass=0;pass<4;pass++)for(let i=0;i<dots.length;i++){
  if(players[i].left)continue
  for(let j=0;j<i;j++){
   if(players[j].left)continue
   const a=dots[i],b=dots[j],dx=b.x-a.x,dz=b.z-a.z
   const gap=Math.hypot(dx,dz)
   if(gap>=distance)continue
   const d=(distance-gap)/2
   const x=gap?d*dx/gap:d,z=gap?d*dz/gap:0
   a.x-=x;a.z-=z;b.x+=x;b.z+=z
  }
 }
 return dots
}
