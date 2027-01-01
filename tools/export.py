"""Offline Stockholm build. Source and derived tables: © OpenStreetMap contributors, ODbL 1.0."""
from routes import *
from pathlib import Path
from shapely import orient_polygons as orient
import json,re
out=Path('src/geo');out.mkdir(exist_ok=True)
def shapes(g):
 if g.geom_type=='Polygon': yield g
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from shapes(part)
def write(name,item):
 s=json.dumps(item,separators=(',',':'),ensure_ascii=False)
 print(name,len(s))
 (out/(name+'.json')).write_text(s+'\n')
def numeric(n,default):
 m=re.match(r'(\d+(?:\.\d+)?)',str(n))
 return float(m[1]) if m else default
def coords(g,closed=False):
 p=list(g.coords)
 if closed:p=p[:-1]
 return [round(c*5) for pt in p for c in pt]
def rings(g):
 return [coords(g.exterior,True)]+[coords(p,True) for p in g.interiors if Polygon(p).area>16]
def patches(gs,frame,tol):
 return [rings(p) for g in gs if g.intersects(frame) for p in shapes(g.intersection(frame).simplify(tol)) if p.area>20]
def roadWidth(t):
 return min(22,numeric(t.get('width'),numeric(t.get('lanes'),0)*3.2 or {'pedestrian':4,'residential':7,'living_street':6,'primary':12,'secondary':10,'tertiary':8,'trunk':11}.get(t.get('highway'),6)))
attributes={i:t for i,t,_ in ways}
def circuits():
 for k,anc in enumerate(anchors):
  line=trace(anc); raw=LineString(line)
  assert len(line)==len(set(line))+1
  # Each bend follows the OSM centreline, blended over a few metres to keep steering continuous.
  n=round(raw.length)
  pts=shapely.get_coordinates(raw.interpolate(np.arange(n)*raw.length/n))
  blds=[(i,t,g.buffer(0)) for i,t,g in areas if t.get('building','') not in ('','no','roof','construction','ruins','bridge') and g.area>10 and g.distance(raw)<(185 if k!=5 else 230)]
  mask=shapely.union_all([g for i,t,g in blds if g.distance(raw)<24])
  # Limit smoothing to a local 9 metre window. Preserve the source
  # centreline at straights and bound displacement even on right angles.
  w=9
  kernel=np.array([math.exp(-3.8*(i/w)**2) for i in range(-w,w+1)])
  dense=sum(np.roll(pts,i,axis=0)*v for i,v in enumerate(kernel/kernel.sum(),-w))
  displacement=dense-pts
  dense=pts+displacement/np.maximum(1,np.linalg.norm(displacement,axis=1)[:,None]/1.24)
  if k==1:
   # The old-town alleys can be narrower than a pair of full-size karts.
   # Centre the racing line between the mapped walls within those lanes.
   for _ in range(3):
    diff=np.roll(dense,-2,axis=0)-np.roll(dense,2,axis=0)
    normal=np.stack([-diff[:,1],diff[:,0]],axis=-1)/np.linalg.norm(diff,axis=1)[:,None]
    left,right=[np.nan_to_num(shapely.distance(shapely.points(dense),shapely.intersection(shapely.linestrings(np.stack([dense,dense+side*normal*6],axis=1)),mask)),nan=6) for side in (-1,1)]
    shift=np.clip((right-left)/2,-.55,.55)*np.clip(2.4-np.minimum(left,right),0,1)
    dense+=shift[:,None]*normal
    dense=.5*dense+.25*(np.roll(dense,1,axis=0)+np.roll(dense,-1,axis=0))
  # Keep a continuous closed curve after adjusting the medieval lanes.
  smooth=LineString([*dense,dense[0]])
  n=round(smooth.length)
  road=shapely.get_coordinates(smooth.interpolate(np.arange(n)*smooth.length/n))
  # Project the original vertices onto the local portion of the circuit;
  # restricting the search avoids switching decks at grade-separated crossings.
  print('mean offset',round(shapely.distance(raw,shapely.points(road)).mean(),3))
  print(k,'length',n,'simple',smooth.is_simple,'max offset',shapely.distance(raw,shapely.points(road)).max().round(1))
  chunks=[];s=0;junctions=[]
  for a,b in zip(line,line[1:]):
   edge=G[a][b]
   expected=round(s/raw.length*n)
   ids=np.arange(max(0,expected-25),min(n,expected+26))
   idx=int(ids[np.argmin(np.linalg.norm(road[ids]-a,axis=1))])
   if G.degree(a)>2 and (not junctions or idx>junctions[-1]+20):junctions.append(idx)
   tags=attributes.get(edge['way'],{})
   f=[edge['name'],edge['h'],int(edge['bridge']),numeric(tags.get('width'),0),int(numeric(tags.get('lanes'),0))]
   if chunks and chunks[-1][0]==idx:chunks[-1]=[idx,*f]
   elif not chunks or chunks[-1][1:]!=f:chunks.append([idx,*f])
   s+=edge['d']
  print([(c[0],c[1]) for c in chunks])
  # Distance to mapped facades measured along a cross section on either side.
  diff=np.roll(road,-2,axis=0)-np.roll(road,2,axis=0)
  normal=np.stack([-diff[:,1],diff[:,0]],axis=-1)/np.linalg.norm(diff,axis=1)[:,None]
  limits=[]
  for side in [-1,1]:
   rays=shapely.linestrings(np.stack([road,road+side*normal*20],axis=1))
   d=shapely.distance(shapely.points(road),shapely.intersection(rays,mask))
   d=np.nan_to_num(d,nan=25)
   if k==5:d[895:1161]=25
   print('side',side,'min',round(min(d),2),'at',d.argmin(), 'under 1.2m',sum(d<1.2))
   limits.append(d)
  crossings=[];corridor=raw.buffer(123)
  for i,t,p in ways:
   if t.get('highway') not in streets or t.get('area')=='yes' or t.get('tunnel')=='yes':continue
   g=LineString(p)
   if g.distance(raw)>115:continue
   for part in shapely.get_parts(g.intersection(corridor) if g.length>200 else g):
    if part.length>4:crossings.append([round(roadWidth(t)*10),int('bridge' in t),coords(part.simplify(.2))])
  # Carry the mapped plaza and footway outlines through to the street surface.
  plazas=[g.buffer(0) for i,t,g in areas if g.distance(raw)<70 and (t.get('area:highway') in ('pedestrian','footway','sidewalk') or t.get('place')=='square' or t.get('highway')=='pedestrian')]
  signals=[]
  for _,t,p in nodes:
   if t.get('highway')!='traffic_signals' or raw.distance(Point(p))>16:continue
   at=round(smooth.project(Point(p)))%n
   if not signals or all(abs(s-at)>13 for s in signals):signals.append(at)
  buildings=[]
  for i,t,g in blds:
   dist=g.distance(raw)
   if dist>100 and g.area<160:continue
   h=numeric(t.get('height'),numeric(t.get('building:levels'),0)*3.35)
   if not h:h=(12 if k==1 else 16)+i%4*2 if g.area>140 else 7+i%6
   if i==29368:h=21
   if i==8049504:h=22
   if i==31990167:h=13
   if i==24210110:h=23
   if i==103527932:h=30
   if i==23841420:h=23
   if i==34394:h=24
   for piece in shapes(orient(g.simplify(.08 if dist<48 else .5 if dist<100 else 1.25))):
    if piece.area>9:buildings.append([i,round(min(h,55)*10),*rings(piece)])
  # A cheaper second level of detail across the water. Use a rotated rectangle
  # within each block's extent and retain only the larger buildings.
  distant=[]
  if k in (1,2,3,5):
   for i,t,g in areas:
    if t.get('building','') in ('','no','roof','bridge','construction','ruins') or g.area<350:continue
    distance=g.distance(raw)
    if not (230 if k==5 else 185)<=distance<(850 if k==5 else 480):continue
    a,b,c,*_=g.minimum_rotated_rectangle.exterior.coords
    w,d=math.dist(a,b),math.dist(b,c)
    scale=math.sqrt(min(1,g.area/(w*d)))
    h=numeric(t.get('height'),numeric(t.get('building:levels'),0)*3.35) or 15+i%10
    distant.append([round((a[0]+c[0])/2),round((a[1]+c[1])/2),round(scale*w),round(scale*d),round(min(h,72)),round(math.atan2(a[1]-b[1],b[0]-a[0])*100)])
  f=raw.envelope.buffer(1200 if k==5 else 360,join_style=2)
  parks=[g.buffer(0) for i,t,g in areas if t.get('leisure') in ('park','garden') or t.get('landuse') in ('grass','forest','recreation_ground') or t.get('natural') in ('wood','grassland')]
  trees=[list(map(round,p)) for _,t,p in nodes if t.get('natural')=='tree' and 6.5<raw.distance(Point(p))<55]
  if k==5:trees=trees[::2]
  print('buildings',len(buildings),'streets',len(crossings),'trees',len(trees))
  # The east shoreline is the boundary between the Baltic and the mainland.
  coast=shapely.line_merge(shapely.MultiLineString([p for i,t,p in ways if t.get('natural')=='coastline']))
  coasts=[g for g in coast.geoms if g.length>5000]
  sea=Polygon(list(max(coasts,key=lambda g:g.length).coords)).buffer(0)
  for g in coast.geoms:
   if g.length<5000 and g.is_ring:sea=sea.difference(Polygon(g).buffer(0))
  water=[sea]+[g.buffer(0) for _,t,g in areas if t.get('natural')=='water' and g.area>500]
  if k in [1,2,5]:
   # The islands close the shoreline on the western side of the lake.
   islands=[g.buffer(0) for _,t,g in areas if t.get('place') in ('island','islet')]
   water.append(box(-3250,225,199 if k!=5 else 120,1210).difference(shapely.union_all(islands)))
  water=shapely.union_all(water)
  # Arterial roads beyond the 3D corridor give geographic context to the atlas.
  backdrop=[]
  for i,t,p in ways:
   if t.get('highway') not in streets[:(12 if k==5 else 15)] or t.get('area')=='yes':continue
   g=LineString(p)
   if g.length<18 or not f.intersects(g) or g.distance(raw)<100:continue
   backdrop.append(coords(g.simplify(5)))
  print('backdrop',len(backdrop))
  wt=patches([water],f,1.35)
  print('water',len(wt),len(trees))
  limits=np.array(limits).T
  def pack(row):return ''.join(chr(65+int(round(min(v,25)*5))) for v in row)
  db=dict(signals=sorted(signals),source=coords(raw),line=coords(smooth.simplify(.05)),sections=chunks,junctions=junctions,
   limits=''.join(pack(row) for row in limits),length=n)
  write('path'+str(k),db)
  write('city'+str(k),dict(plazas=patches([shapely.union_all(plazas)],corridor,.2),distant=distant,backdrop=backdrop,buildings=buildings,streets=crossings,trees=trees,parks=patches(parks,f,1.25),water=wt))
if __name__=='__main__':circuits()
