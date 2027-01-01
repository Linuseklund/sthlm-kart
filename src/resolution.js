// Start at a conservative mobile resolution. Brief loading hitches and
// switching apps shouldn't lower image quality for the rest of the race.
export function resolution(){
 let ratio=0,limit=0,mean=0,fast=0,frames=0
 return function sample(width,height,dpr,dt){
  const next=Math.min(2,dpr,Math.sqrt(1620000/(width*height)))
  if(next!==limit){
   limit=next
   ratio=Math.min(1.7,limit)
   mean=fast=frames=0
  }
  if(dt<=0||dt>=.24||frames++<15)return ratio
  mean=mean*.93+dt*.07
  fast=mean<.021?fast+dt:0
  if(mean>.035&&ratio>limit*.48){
   ratio=Math.max(limit*.48,ratio*.84)
   mean=fast=0
  }else if(fast>3&&ratio<limit){
   ratio=Math.min(limit,ratio+.15)
   fast=0
  }
  return ratio
 }
}
