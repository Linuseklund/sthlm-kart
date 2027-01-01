"""Extract a local metric map from BBBike's Stockholm OpenStreetMap PBF."""
import sys,osmium,pickle,shapely
from shapely.geometry import box
from shapely.affinity import affine_transform
X,Y=56860,111400
def xy(lon,lat):return (round((lon-18.07)*X,2),round((59.33-lat)*Y,2))
def inside(x,y):return 18.009<x<18.129 and 59.301<y<59.359
factory=osmium.geom.WKBFactory()
frame=box(18.009,59.301,18.129,59.359)
ways=[];areas=[];nodes=[]
class Map(osmium.SimpleHandler):
 def node(self,n):
  if not inside(n.lon,n.lat):return
  t=n.tags
  if 'name' in t or t.get('natural')=='tree' or t.get('highway') in ('traffic_signals','street_lamp'):nodes.append((n.id,dict(t),xy(n.lon,n.lat)))
 def way(self,w):
  if not ('highway' in w.tags or 'railway' in w.tags or 'natural' in w.tags):return
  try:
   if not any(inside(p.lon,p.lat) for p in w.nodes):return
   ways.append((w.id,dict(w.tags),[xy(p.lon,p.lat) for p in w.nodes]))
  except osmium.InvalidLocationError:pass
 def area(self,a):
  t=a.tags
  if not any(x in t for x in ('building','natural','landuse','leisure','water','area:highway','place','man_made','amenity')):return
  try:
   geom=shapely.from_wkb(factory.create_multipolygon(a))
   if not geom.intersects(frame):return
   geom=affine_transform(geom,[X,0,0,-Y,-X*18.07,Y*59.33])
   areas.append((a.orig_id(),dict(t),geom))
  except (RuntimeError,ValueError):pass
Map().apply_file(sys.argv[1],locations=True)
print(len(ways),len(areas),len(nodes))
pickle.dump((ways,areas,nodes),open(sys.argv[2],'wb'))
