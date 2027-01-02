// Start at a conservative mobile resolution. Brief loading hitches and
// switching apps shouldn't lower image quality for the rest of the race.
export function resolution(live=false){
 let ratio=0,limit=0,mean=0,fast=0,frames=0
 return function sample(width,height,dpr,dt,turning=false){
  const next=Math.min(live?1.4:2,dpr,Math.sqrt((live?600000:1620000)/(width*height)))
  if(next!==limit){
   limit=next
   ratio=Math.min(live?1.1:1.7,limit)
   mean=fast=frames=0
  }
  if(dt<=0||(!live&&dt>=.24)||frames++<(live?4:15))return ratio
  dt=Math.min(.12,dt)
  mean=mean*.93+dt*.07
  fast=mean<.021?fast+dt:0
  // Reallocating the colour and depth targets mid-bend drops a frame.
  // Wait for the exit unless the device is already below about 22 fps.
  if(turning&&mean<.045)return ratio
  if(mean>(live?.029:.035)&&ratio>limit*.48){
   ratio=Math.max(limit*.48,ratio*.84)
   mean=fast=0
  }else if(fast>3&&ratio<limit){
   ratio=Math.min(limit,ratio+.15)
   fast=0
  }
  return ratio
 }
}
