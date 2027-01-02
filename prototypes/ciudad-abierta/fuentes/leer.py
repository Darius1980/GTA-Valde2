import re,glob,math,json,numpy as np
import xml.etree.ElementTree as E
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
import os
C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'crudo','')
X0,Y0=233831,4650999
def utm(lat,lon):
  a=6378137;f=1/298.257222101;k0=.9996;e2=f*(2-f);ep=e2/(1-e2);p=math.radians(lat);l=math.radians(lon+3)
  N=a/math.sqrt(1-e2*math.sin(p)**2);T=math.tan(p)**2;c=ep*math.cos(p)**2;A=math.cos(p)*l
  M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*math.sin(4*p)-(35*e2**3/3072)*math.sin(6*p))
  x=k0*N*(A+(1-T+c)*A**3/6+(5-18*T+T*T+72*c-58*ep)*A**5/120)+500000
  y=k0*(M+N*math.tan(p)*(A*A/2+(5-T+9*c+4*c*c)*A**4/24+(61-58*T+T*T+600*c-330*ep)*A**6/720))
  return x-X0,Y0-y
def osm(f=None):
  r=E.parse(f or C+'osm.osm').getroot();N={n.get('id'):utm(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
  return [({k.get('k'):k.get('v') for k in w.iter('tag')},[N[d.get('ref')] for d in w.findall('nd') if d.get('ref') in N],w.get('id')) for w in r.iter('way')]
def cat(tipo,tag,pat=None):
  R={}
  for f in sorted(glob.glob(pat or C+f'cat_{tipo}_*.gml')):
    s=open(f,encoding='utf8',errors='replace').read()
    for m in re.finditer(r'<(?:\w|-)+:'+tag+r' gml:id="([^"]+)">(.*?)</(?:\w|-)+:'+tag+'>',s,re.S):
      i,b=m.groups()
      if i in R: continue
      ps=[]
      for pp in re.findall(r'<gml:PolygonPatch>(.*?)</gml:PolygonPatch>',b,re.S):
        an=[[(float(v[k])-X0,Y0-float(v[k+1])) for k in range(0,len(v)-1,2)] for v in (q.split() for q in re.findall(r'<gml:posList[^>]*>(.*?)</gml:posList>',pp,re.S))]
        if an: ps.append(Polygon(an[0],an[1:]).buffer(0))
      g=lambda t:(re.search(r'<[\w-]+:'+t+r'[^>/]*>([^<]*)<',b) or [0,''])[1]
      R[i]=dict(p=unary_union(ps),uso=g('currentUse'),pl=g('numberOfFloorsAboveGround'),ano=g('beginning')[:4],cond=g('conditionOfConstruction'),area=g('areaValue'))
  return R
def asc(n):
  L=open(C+n).read().split('\n',6);h=[float(l.split()[1]) for l in L[:5]]
  a=np.array(L[5].split()+L[6].split(),dtype=float) if L[5][:1] not in 'Nn' else np.array(L[6].split(),dtype=float)
  return a.reshape(int(h[1]),int(h[0])),h[2]-X0,Y0-(h[3]+h[1]*h[4]),h[4]  # fila 0 = norte; origen x,z de la esquina NO
