
export const openingPlaces=['Stureplan','Stortorget','Slussen','Strandvägen','Odenplan','Stadshuset']
const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
export const showOpening=time=>time< -1.35&&!motion?.matches

// World coordinates use the same local datum as the OSM layers.
const views=[
 [126,5,-673, 174,8,-676, 3,8],
 [61,6,554, 20,11,562, -4,6],
 [124,8,1132, 180,17,1146, 8,4],
 [1095,5,-168, 1024,7,-191, -14,0],
 [-1190,8,-1435, -1271,24,-1394, -7,2],
 [-715,18,484, -843,34,297, -24,-9]
]
export function cityView(camera,k,t){
 const [x,y,z,tx,ty,tz,dx,dz]=views[k]
 const u=Math.min(1,Math.max(0,(t+4)/2.65))
 camera.position.set(x+u*dx,y+u*1.6,z+u*dz)
 camera.lookAt(tx,ty,tz)
 camera.fov=(camera.aspect<1?78:51)-3*u
}
