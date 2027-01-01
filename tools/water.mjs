import {cityData,points} from '../src/cartography.js'
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync,unlinkSync} from 'node:fs'

// Include the complete shorelines, also across the channel beyond the
// street light atlas. A black border prevents edge clamping over land.
const step=3.5
const water=cityData.flatMap(c=>c.water).map(rings=>rings.map(points))
const vertices=water.flat(2)
function span(axis){
 const coords=vertices.map(p=>p[axis])
 const start=Math.floor(Math.min(...coords))-40
 return [start,Math.ceil((Math.max(...coords)+40-start)/step)]
}
const [x0,width]=span(0),[z0,height]=span(1)
const mask=Buffer.alloc(width*height)
for(const rings of water){
 const paths=rings.map(r=>r.map(([x,z])=>[(x-x0)/step,(z-z0)/step]))
 for(let j=0;j<height;j++){
  const cuts=[],y=j+.5
  for(const path of paths)for(let i=0;i<path.length;i++){
   const [x,a]=path[i],[xx,b]=path[(i+1)%path.length]
   if((a>y)!==(b>y))cuts.push(x+(xx-x)*(y-a)/(b-a))
  }
  cuts.sort((a,b)=>a-b)
  for(let n=0;n<cuts.length;n+=2){
   mask.fill(255,j*width+Math.ceil(cuts[n]-.5),j*width+Math.ceil(cuts[n+1]-.5))
  }
 }
}
mkdirSync('dist',{recursive:true})
const tmp='dist/water-'+process.pid+'.gray'
writeFileSync(tmp,mask)
execFileSync('convert',['-size',width+'x'+height,'-depth','8','gray:'+tmp,'-blur','0x.85','-quality','94','assets/vatten.webp'],{stdio:'inherit'})
unlinkSync(tmp)
writeFileSync('src/geo/water.json',JSON.stringify([x0,z0,width*step,height*step])+'\n')
