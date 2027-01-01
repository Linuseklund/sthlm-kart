// Bake the same environment for the sky, specular mip chain and diffuse SH.
// Source: https://polyhaven.com/a/evening_road_01_puresky (CC0, 2K HDR)
import {readFileSync,writeFileSync,unlinkSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import * as T from 'three'
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
const file=readFileSync(process.argv[2])
const {data,width,height}=new RGBELoader().setDataType(T.FloatType).parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
const pi=Math.PI,rad=pi/180
let peak=0
for(let i=0;i<data.length;i+=4)if(data[i]>data[peak])peak=i
const sunU=(peak/4%width+.5)/width,sourceAngle=pi*(.5-(Math.floor(peak/4/width)+.5)/height)
const elevation=7*rad,azimuth=294*rad
const turn=Math.atan2(-Math.cos(azimuth),Math.sin(azimuth))/(2*pi)
const image=Buffer.alloc(width*height*3)
const sh=new T.SphericalHarmonics3(),v=new T.Vector3(),basis=[]
for(let y=0;y<height;y++){
 const theta=pi*(.5-(y+.5)/height)
 const photoAngle=theta+(sourceAngle-elevation)*Math.cos(theta)/Math.cos(elevation)
 const row=width*Math.min(height-1,Math.max(0,Math.floor(height*(.5-photoAngle/pi))))
 for(let x=0;x<width;x++){
  const u=(x+.5)/width,phi=(u-.5)*2*pi
  const i=4*(row+Math.floor(((u+sunU-turn+1.5)%1)*width))
  const brightness=.22*data[i]+.69*data[i+1]+.09*data[i+2]
  // Compress the solar peak without clipping hues. The sun is evaluated separately.
  for(let c=0;c<3;c++){
   const linear=data[i+c]*[1.13,.97,.94][c]/(.91+brightness)
   image[3*(x+y*width)+c]=Math.round(255*T.ColorManagement.fromWorkingColorSpace(new T.Color(linear,0,0),T.SRGBColorSpace).r)
   if(linear>1)image[3*(x+y*width)+c]=255
  }
  if(theta<=0||x%4||y%4)continue
  v.set(Math.cos(phi)*Math.cos(theta),Math.sin(theta),Math.sin(phi)*Math.cos(theta))
  T.SphericalHarmonics3.getBasisAt(v,basis)
  const weight=Math.cos(theta)*32*pi*pi/(width*height)*Math.min(1,3.8/brightness)
  for(let j=0;j<9;j++)sh.coefficients[j].addScaledVector({x:data[i]*1.09,y:data[i+1]*.96,z:data[i+2]*.94},weight*basis[j])
 }
}
mkdirSync('dist',{recursive:true})
const tmp='dist/sky-'+process.pid+'.rgb'
writeFileSync(tmp,image)
execFileSync('convert',['-size',width+'x'+height,'-depth','8','rgb:'+tmp,'-quality','94','assets/kvall.webp'],{stdio:'inherit'})
unlinkSync(tmp)
writeFileSync('src/geo/sky.json',JSON.stringify({elevation:7,azimuth:294,sh:sh.toArray().map(n=>+n.toFixed(7))})+'\n')
