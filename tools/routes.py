"""Generate closed circuits along actual OSM edges. Races ignore one-way signs."""
import sys,pickle,math,networkx as nx,shapely
from shapely.geometry import LineString,Polygon,Point,box
import numpy as np
from itertools import groupby
ways,areas,nodes=pickle.load(open(sys.argv[1],'rb'))
streets='motorway motorway_link trunk trunk_link primary primary_link secondary secondary_link tertiary tertiary_link unclassified residential pedestrian living_street service'.split()
G=nx.Graph()
for i,t,p in ways:
 h=t.get('highway')
 if h not in streets or t.get('area')=='yes' or t.get('tunnel')=='yes' and t.get('name')!='Riddarfjärdsavfarten' or t.get('access')=='private':continue
 for a,b in zip(p,p[1:]):
  d=math.dist(a,b)
  if d<.01:continue
  G.add_edge(a,b,name=t.get('name','-'),way=i,h=h,d=d,bridge='bridge' in t,weight=d*(2.5 if h=='service' else 1.15 if h=='pedestrian' else 1))
anchors=[
 [(231,-526),(138,-688),(201,-789),(424,-700),(377,-413),(295,-418)],
 [(320,557),(233,913),(130,867),(57,770),(-56,631),(-3,586),(24,572),(18,547),(12,530),(72,468),(253,384)],
 [(145,1159),(724,1378),(784,1610),(197,1762),(38,1183),(129,1093)],
 [(1156,-177),(408,-270),(613,-793),(1213,-552),(1330,-187)],
 [(-1242,-1451),(-1012,-1475),(-829,-1566),(-864,-1638),(-1116,-1510),(-1161,-1595),(-1284,-1534)],
 [(-532,238),(-128,937),(-111,1006),(-495,975),(-2059,1147),(-2162,1206),(-2584,362),(-2198,194),(-963,316),(-803,211),(-721,196)]
]
def nearest(q):return min(G,key=lambda a:math.dist(q,a))
# Connect the two entrances across the mapped pedestrian square.
for a,b in zip([(24,572),(34,559)],[(34,559),(18,547)]):
 a=(34,559) if a==(34,559) else nearest(a);b=(34,559) if b==(34,559) else nearest(b)
 G.add_edge(a,b,name='Stortorget',way=332635708,h='pedestrian',d=math.dist(a,b),bridge=False,weight=math.dist(a,b))
def trace(anchors):
 pts=[nearest(q) for q in anchors]
 line=[]
 for a,b in zip(pts,pts[1:]+pts[:1]):
  line+=nx.shortest_path(G,a,b,weight='weight')[:-1]
 return line+[line[0]]
def report(k,line):
 print(k,round(LineString(line).length),'simple',LineString(line).is_simple)
 entries=[(G[a][b]['name'],a,b,G[a][b]['d']) for a,b in zip(line,line[1:])]
 s=0
 for n,g in groupby(entries,key=lambda t:t[0]):
  v=list(g);print(round(s),n,tuple(map(round,v[0][1])),tuple(map(round,v[-1][2])),round(sum(t[-1] for t in v)));s+=sum(t[-1] for t in v)
 print('duplicates',[(a,b) for a,b in enumerate(line) if b in line[:a]][:5])
if __name__=='__main__':
 for k,q in enumerate(anchors):
  try:report(k,trace(q))
  except nx.NetworkXNoPath as e:print(k,e)
