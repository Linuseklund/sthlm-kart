// Normalised openings in each of the four stone facades. The upper and
// lower edges follow the lintel and sill in the shared facade atlas.
export const facadeOrder=[[0,3,2,1],[1,1,3,2],[2,1,3,1],[2,0,3,0],[1,3,0,2],[1,2,0,3]]
const masonry=[
 [[60,136,210,284,354],[[35,85],[120,170],[210,265]],17],
 [[50,127,204,278,352],[[33,80],[114,170],[205,265]],18],
 [[60,134,210,284,354],[[32,86],[141,188],[217,268]],19],
 [[50,127,204,278,352],[[33,87],[126,181],[219,271]],18]
]
function rowsFor(variant,k){
 if(variant<8){
  const n=facadeOrder[k][variant<4?variant:(variant+2)%4]
  const [centres,rows,r]=masonry[n]
  const x=centres.map(v=>[(v-r-2.55)/395,(v+r-2.55)/395])
  const coords=variant<4?rows.map(pair=>pair.map(y=>(y-2.55)/395)):
   [rows[0].map(y=>(y-2.55)/112*147/512),...rows.map(pair=>pair.map(y=>(147+(y-22.15)/256.4*247)/512))]
  const store=n===0?[[21,156],[168,245],[259,380]]:[[21,83],[101,157],[180,227],[252,310],[327,384]]
  const ground=variant<4?{a:.774,b:.947,x:store.map(pair=>pair.map(v=>v/400))}:{a:436/512,b:501/512,x:shops}
  return [...coords.map(([a,b])=>({a,b,x})),ground]
 }
 const rows=3+variant%3,cols=variant%3===0?4:5,w=450/cols,h=372/rows
 const x=Array.from({length:cols},(_,i)=>[(31+(i+.19)*w)/512,(31+(i+.81)*w)/512])
 return [...Array.from({length:rows},(_,i)=>({a:(29+i*h)/512,b:(29+(i+.73)*h)/512,x})),{a:436/512,b:501/512,x:shops}]
}
const shops=[23,118,216,309,404].map(x=>[x/512,(x+84)/512])
// Cut the openings out of the street wall. Each pane lies 21 cm behind
// the plaster, with separate jambs, soffit and sloping stone sill.
export function windowWall(k,variant,width,height,at,stone,trim,solid){
 const sx=variant%4,sy=Math.floor(variant/4),scale=x=>(x-.004)/.992
 const rows=solid?solidRows(width,height):rowsFor(variant,k)
 function panel(left,top,right,bottom,depth=0){
  if(bottom<=top||right<=left)return
  const p=(u,v)=>at(u,v,depth)
  if(solid){
   trim.quad(p(right,bottom),p(right,top),p(left,top),p(left,bottom),depth?0x233d50:solid)
   return
  }
  const put=(u,v)=>stone.vertex(...p(u,v),0,(sx+.004+.992*u)/4,1-(sy+.004+.992*v)/3)
  put(right,bottom);put(right,top);put(left,top);put(right,bottom);put(left,top);put(left,bottom)
 }
 let from=0
 for(const row of rows){
  const a=solid?row.a:scale(row.a),b=solid?row.b:scale(row.b)
  panel(0,from,1,a)
  let x=0
  for(const [u,v] of row.x){
   const l=solid?u:scale(u),r=solid?v:scale(v)
   panel(x,a,l,b)
   const d=-Math.min(.21,width*(r-l)*.23)
   panel(l,a,r,b,d)
   const left=at(l,a,0),right=at(r,a,0),foot=at(l,b,0),end=at(r,b,0)
   const tl=at(l,a,d),tr=at(r,a,d),bl=at(l,b,d),br=at(r,b,d)
   trim.quad(left,tl,bl,foot,0xb7a58d)
   trim.quad(right,end,br,tr,0xc0ad95)
   trim.quad(left,right,tr,tl,0x897864)
   const y=b+.025/height
   trim.quad(bl,br,at(r,y,.09),at(l,y,.09),0xffedc9)
   trim.quad(at(l,y,.09),at(r,y,.09),at(r,y+.073/height,.09),at(l,y+.073/height,.09),0xe7d5b9)
   if(solid){
    const c=(l+r)/2,w=.031/width
    trim.quad(at(c-w,a,d+.02),at(c+w,a,d+.02),at(c+w,b,d+.02),at(c-w,b,d+.02),0xf1d8b0)
   }
   x=r
  }
  panel(x,a,1,b);from=b
 }
 panel(0,from,1,1)
}
function solidRows(width,height){
 const n=Math.max(1,Math.floor(width/3.3)),floors=Math.max(1,Math.round(height/4))
 const x=Array.from({length:n},(_,i)=>[(i+.5)/n-.75/width,(i+.5)/n+.75/width])
 return Array.from({length:floors},(_,i)=>({a:(i+.22)/floors,b:(i+.8)/floors,x}))
}
