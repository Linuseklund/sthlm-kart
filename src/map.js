import {roads,colors,point} from './physics.js'

import {cityData} from './cartography.js'
export function mapView(k){
 const road=roads[k]
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const {x,z} of road.samples){
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
 }
 const scale=280/Math.max(r-l,b-t)
 const dx=180-scale*(l+r)/2,dy=180-scale*(t+b)/2
 return {scale,dx,dy,matrix:`translate(${dx} ${dy}) scale(${scale})`}
}
const cache=new Map()
function base(k,full){
 const id=2*k+Number(full)
 if(cache.has(id))return cache.get(id)
 const art=cityData[k],{scale}=layouts[k]
 const backdrop=art.backdrop.map(row=>'M'+row.join(' ')).join('')
 const polygons=rings=>rings.map(row=>'M'+row.join(' ')+'Z').join('')
 const layer=(data,fill)=>`<path fill="${fill}" fill-rule="evenodd" d="${data.map(polygons).join('')}"/>`
 const ways=bridge=>art.streets.filter(a=>!!a[1]===bridge).map(a=>'M'+a[2].join(' ')).join('')
 const streets=b=>`<path d="${ways(b)}" stroke="#647d90" stroke-width="${Math.max(14,6/scale)}" fill="none"/>`
 const backing=`<g transform="scale(.2)">
 <path d="${backdrop}" stroke="#3c5770" stroke-width="${Math.max(14,5/scale)}" fill="none"/>
 ${layer(art.plazas,'#54697a')}
 ${layer(art.parks,'#307f69')}
 ${full?layer(art.buildings.map(b=>b.slice(2)),'#455c75'):''}
 ${streets(false)}
 ${layer(art.water,'#067eaf')}
 ${streets(true)}
 </g>`
 cache.set(id,backing)
 return backing
}
export function courseMap(k,mode='menu',players=[],me=0){
 const road=roads[k],{matrix,scale,dx,dy}=layouts[k]
 const full=mode==='detail',live=mode==='race'
 const pts=road.data.source.map(c=>c/5).join(' ')
 const line=(stroke,w)=>`<polygon points="${pts}" fill="none" stroke="${stroke}" stroke-width="${w/scale}" stroke-linejoin="round"/>`
 const arrows=[.13,.37,.61,.85].map(f=>{
  const p=road.samples[Math.round(f*road.len)]
  return `<path d="M-6 3L0 -4L6 3" transform="translate(${p.x} ${p.z}) rotate(${p.h*180/Math.PI}) scale(${1/scale})" fill="none" stroke="#634210" stroke-width="3"/>`
 }).join('')
 const markers=players.map((p,i)=>`<circle id="dot${i}" fill="${colors[p.look]}" r="${(me===i?16:12)/scale}" stroke="${me===i?'#ffeb52':'#fff'}" stroke-width="${5/scale}"/>`)
 if(live)markers.push(...markers.splice(me,1))
 return `<svg role="img" aria-label="Bana genom ${road.name}" viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">
 <rect width="360" height="360" fill="#243d59"/>
 <g transform="${matrix}">
 ${base(k,full)}
 ${line('#071932',full?16:live?25:38)}${line(full?'#ffd548':live?'#fff5cf':'currentColor',full?10:live?13:22)}
 ${full?arrows:''}
 ${live?`<circle cx="${road.samples[0].x}" cy="${road.samples[0].z}" fill="#ffda16" r="${10/scale}"/><circle id="patrolDot" fill="#0055ff" stroke="white" r="${15/scale}" stroke-width="${6/scale}" display="none"/>${markers.join('')}<g id="bearing"><path transform="scale(${1/scale})" d="M0 -34L-12 -15L0 -20L12 -15Z" fill="#ffeb52" stroke="#071932" stroke-width="4"/></g>`:''}
 </g>
 ${full?mapLabels(k,dx+road.samples[0].x*scale,dy+road.samples[0].z*scale):''}</svg>`
}
function mapLabels(k,x,y){
 const labels=[
 [[70,27,'Humlegården'],[211,143,'Östermalmstorg'],[111,114,'Stureplan']],
 [[152,25,'Slottsbacken'],[184,145,'Stortorget'],[174,341,'Slussplan']],
 [[77,65,'Slussen'],[254,94,'Katarinavägen'],[164,336,'Medborgarplatsen']],
 [[139,127,'Östermalm'],[122,206,'Nybroplan'],[264,308,'Djurgårdsbron']],
 [[83,275,'Odenplan'],[246,258,'Stadsbiblioteket'],[235,109,'Sveavägen']],
 [[194,84,'Kungsholmen'],[162,311,'Södermalm'],[188,197,'Riddarfjärden'],[111,157,'Västerbron'],[234,174,'Centralbron']]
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
 const {dx:tx,dy:ty,scale}=layouts[k]
 const distance=28/scale
 for(let pass=0;pass<10;pass++)for(let i=0;i<dots.length;i++){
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
  // Keep the entire dot in view even where the field bunches up at the shore.
  const p=dots[i]
  p.x=Math.max(19-tx,Math.min(341-tx,p.x*scale))/scale
  p.z=Math.max(19-ty,Math.min(341-ty,p.z*scale))/scale
 }
 return dots
}
