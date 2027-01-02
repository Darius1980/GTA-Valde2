# Zona ampliada: 2 km alrededor del pueblo (A) y la de Otero de Bodas (B). Genera val_santa_maria_campo.js, otero_campo.js, campo_foto.js y otero_foto.js.
# No toca los datos del centro (val_santa_maria.js). Las casas son del Catastro; las naves sueltas que quedan fuera de lo descargado, de la foto.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from leer import *
import io,base64,random
from PIL import Image
from scipy import ndimage as ND
from shapely import contains_xy,distance,points
from shapely.strtree import STRtree
from shapely.ops import split
Image.MAX_IMAGE_PIXELS=None;random.seed(11);rng=np.random.default_rng(11)
AQ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','');L2=2000;YB=800.;PASO=5;N=801
# crudo/pueblos lo llena descargar_pueblos.py
PU=C+'pueblos/';W={i:(t,p,i) for f in(None,PU+'todo_osm_0.osm',PU+'todo_osm_1.osm',PU+'todo_osm_2.osm') for t,p,i in reversed(osm(f))};W=list(W.values());m5=asc('mdt05.asc');s5=asc('mds05.asc');cA=box(-L2,-L2,L2,L2);BC,BL=(3500,2300),2300;cB=box(BC[0]-BL,BC[1]-BL,BC[0]+BL,BC[1]+BL);caja=unary_union([cA,cB]);nucleo=box(-600,-600,600,600)
def muestra(a,x,z): return ND.map_coordinates(a[0],[(np.asarray(z)-a[2])/a[3]-.5,(np.asarray(x)-a[1])/a[3]-.5],order=1,mode='nearest')
# relieve de todo el rectángulo. Fuera de A la malla de 5 m viene en metros enteros: se apoya en la de 25 m, que trae decimales
NX,NZ=1561,1321;ex_=np.arange(NX)*PASO-2000.;ez_=np.arange(NZ)*PASO-2000.;X,Z=np.meshgrid(ex_,ez_);m25=asc('mdt25.asc')
def cubica(a,x,z): return ND.map_coordinates(a[0],[(z-a[2])/a[3]-.5,(x-a[1])/a[3]-.5],order=3,mode='nearest')
t5=(np.asarray(Image.open(PU+'todo_mdt05.tif')).astype(float),-2000.,-2000.,5.);b25=cubica(m25,X,Z);H=b25+ND.gaussian_filter(muestra(t5,X,Z)-b25,2)
enA=(abs(X)<=L2)&(abs(Z)<=L2);viejo=muestra(m5,X,Z);cx_,cz_=np.clip(X,-L2,L2),np.clip(Z,-L2,L2);dA=np.hypot(X-cx_,Z-cz_);fa=np.clip(1-dA/200,0,1);fa=fa*fa*(3-2*fa)
ia=((cz_+2000)/5).round().astype(int),((cx_+2000)/5).round().astype(int);H=np.where(enA,viejo,H+(viejo[ia]-H[ia])*fa)-YB
mT=(H+YB,-2002.5,-2002.5,5.);H10=H[:N,:N][::2,::2].copy()
lineas=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='LineString' and p.length>1]
o1=lambda *p:[(-1000+a/1.8,1200+b/1.8) for a,b in p]
o2=lambda *p:[(a*2-2000,1300+b*2) for a,b in p]
o3=lambda *p:[(-2000+a/1.2,-2000+b/1.2) for a,b in p]
# --- calles: OSM y, donde OSM no llega, dibujadas sobre la ortofoto
AN={'carretera':7.4,'asfalto':5,'calle':4.2,'camino':2.9};V=[]
for t,p,i in W:
  if 'highway' not in t or len(p)<2 or t['highway']=='path': continue
  k={'trunk':'carretera','trunk_link':'carretera','tertiary':'asfalto','residential':'calle'}.get(t['highway'],'camino')
  V.append([k,t.get('name') or ('N-631' if k=='carretera' else ''),LineString(p),bool(t.get('bridge')) and k=='camino'])
MANO=[('carretera','N-631',o3((390,200),(360,165),(332,140),(345,98),(378,0))),('camino','',o3((332,140),(285,155),(265,200),(235,233),(180,222),(130,195),(95,205),(40,270),(0,300)))]
V+=[[k,n,LineString(p),False] for k,n,p in MANO]
# la N-631 llega en trozos: se unen (y se cierra el hueco del puente, que no está en la descarga) para que su perfil sea continuo
from shapely.ops import linemerge
nac=[v for v in V if v[0]=='carretera' and v[1]=='N-631'];ext=[q for v in nac for q in(v[2].coords[0],v[2].coords[-1])];cer=lambda x,z:min(ext,key=lambda q:math.hypot(q[0]-x,q[1]-z))
j=linemerge([v[2] for v in nac]+[LineString([cer(-1606,-1317),cer(-1637,-1352)]),LineString([cer(-1675,-1833),cer(-1676,-1834)][:1]+[(-1675.2,-1833.6)])]);V=[v for v in V if v not in nac]+[['carretera','N-631',l,False] for l in getattr(j,'geoms',[j])]
# --- embalse
agua=unary_union([Polygon(p).buffer(0) for t,p,i in W if t.get('natural')=='water' and len(p)>3]).intersection(caja).simplify(.5)
aguas=[p for p in getattr(agua,'geoms',[agua]) if p.area>2000];agua=unary_union(aguas);NIV=784.0-YB+.1
# --- perfil suavizado de una línea
def perfil(l,sg=12):
  n=max(3,int(l.length/4)+1);e=np.linspace(0,l.length,n);P=np.array([l.interpolate(q).coords[0] for q in e]);y=muestra(mT,P[:,0],P[:,1])-YB;return e,P,y,ND.gaussian_filter1d(y,sg/(l.length/(n-1)),mode='nearest')
vias=[];puentes=[];fij=[]  # fij: (puntos, alturas, semiancho)
for k,nom,l,pu in V:
  for q in lineas(l.intersection(caja)):
    if k=='camino': q0=[q] if pu else lineas(q.difference(agua))
    else: q0=[q]
    for s in q0:
      e,P,y,ys=perfil(s,14 if k=='carretera' else 8)
      seco=~contains_xy(agua.buffer(4),P[:,0],P[:,1]) if k!='camino' else np.full(len(e),not pu)
      if k!='camino' and not seco.all():
        if seco.sum()<2: continue
        ys=np.interp(e,e[seco],y[seco]);ys=np.maximum(ys,NIV+2.2);ys=ND.gaussian_filter1d(ys,3,mode='nearest')
      if pu: ys=np.interp(e,[0,e[-1]],[y[0],y[-1]])
      i=0
      while i<len(e):
        if seco[i]: i+=1;continue
        j=i
        while j+1<len(e) and not seco[j+1]: j+=1
        a,b=max(0,i-2),min(len(e)-1,j+2);puentes.append(dict(hw=AN[k]/2+(1.1 if k=='carretera' else .5),t=k,p=[[round(float(P[q_][0]),2),round(float(P[q_][1]),2),round(float(ys[q_]),2)] for q_ in range(a,b+1)]));i=j+1
      if k!='camino' and not pu: fij.append((P[seco],ys[seco],AN[k]/2+1.6))
      for w in lineas(s.difference(nucleo)): vias.append(dict(tipo=k,nombre=nom,ancho=6.2 if k=='calle' else AN[k],puntos=[[round(x,1),round(z,1)] for x,z in w.simplify(.25).coords]))
# --- vía del AVE
R=[LineString(p if p[0][0]>p[-1][0] else p[::-1]) for t,p,i in W if t.get('railway')=='rail']
A,B=R[0],R[1];cen=[]
for e in np.arange(0,A.length,20).tolist()+[A.length]:
  a=A.interpolate(e);b=B.interpolate(B.project(a));cen.append(((a.x+b.x)/2,(a.y+b.y)/2))
cen.append((-1196-565,-2000-500));rl=LineString(cen).intersection(box(-2700,-2500,6500,2500));e,P,y,ys=perfil(rl,40)  # sigue fuera de la zona, para que no acabe a la vista
m25=(ND.gaussian_filter(m25[0],.8),)+m25[1:];f_=np.clip((P[:,0]-5700)/100,0,1);y=y*(1-f_)+(muestra(m25,P[:,0],P[:,1])-YB)*f_;ys=ND.gaussian_filter1d(y,10,mode='nearest')
iv=next(i for i in range(len(e)) if P[i][0]<-1000);pen=np.polyfit(e[iv-110:iv-10],y[iv-110:iv-10],1);print('pendiente AVE',pen[0],'viaducto desde',P[iv]);ys[iv-10:]=pen[0]*e[iv-10:]+pen[1];ys=ND.gaussian_filter1d(ys,4,mode='nearest')
fij.append((P[:iv],ys[:iv],8.5));ave=dict(iv=iv,p=[[round(float(P[i][0]),2),round(float(P[i][1]),2),round(float(ys[i]),2)] for i in range(len(e))])
# --- explanar carreteras y vía; excavar el fondo del embalse
pes=np.zeros_like(H);obj=np.zeros_like(H)
from scipy.spatial import cKDTree
for P_,y_,hw in fij:
  if len(P_)<2: continue
  d,i=cKDTree(P_).query(np.c_[X.ravel(),Z.ravel()],distance_upper_bound=hw+9,workers=-1);ok=np.isfinite(d);w=np.clip(1-(d[ok]-hw-1)/7,0,1);w=w*w*(3-2*w);f=np.flatnonzero(ok);mas=w>pes.ravel()[f];f=f[mas];pes.ravel()[f]=w[mas];obj.ravel()[f]=y_[i[ok][mas]]
dc=np.maximum(abs(X),abs(Z));pes*=np.clip((dc-610)/80,0,1);H=H*(1-pes)+obj*pes
den=contains_xy(agua,X,Z);borde=distance(points(X[den],Z[den]),agua.boundary);H[den]=np.minimum(H[den],NIV-.1-np.minimum(6,borde*.3));fu=~den&enA&(dc<2000);H[fu]=np.maximum(H[fu],NIV+.12)
HT=H;H=HT[:N,:N]
u=np.arange(N)/2.;H10i=ND.map_coordinates(np.round(H10*20)/20,np.meshgrid(u,u,indexing='ij'),order=1);res=H-H10i;print('residuo',np.percentile(res,[0,1,50,99,100]));r8=np.clip(np.round(res*12),-127,127).astype(np.int8);Hf=H10i+r8/12.
nB=2*BL//5+1;i0=(BC[0]-BL+2000)//5;j0=(BC[1]-BL+2000)//5;HB=HT[j0:j0+nB,i0:i0+nB];hb20=np.round(HB[::4,::4]*20).astype('<i2');u=np.arange(nB)/4.
HBi=ND.map_coordinates(hb20/20.,np.meshgrid(u,u,indexing='ij'),order=1);rB=np.clip(np.round((HB-HBi)*12),-127,127).astype(np.int8);print('residuo B',np.abs(HB-HBi).max())
HT[j0:j0+nB,i0:i0+nB]=HBi+rB/12.;HT[:N,:N]=Hf
alt=lambda x,z:float(ND.map_coordinates(HT,[[(z+2000)/5],[(x+2000)/5]],order=1,mode='nearest')[0])
# foto de B a 1 m
def fotoB():
  m=Image.new('RGB',(4608,4608));ox,oz=BC[0]-2304,BC[1]-2304
  for x in range(-2000,6500,1700):
    for z in range(-2000,4600,1650): m.paste(Image.open(PU+f'todo_foto_{x}_{z}.jpg').convert('RGB'),(x-ox,z-oz))
  return m
imB=fotoB();aB=np.asarray(imB).astype(np.float32);OB=(BC[0]-2304,BC[1]-2304)
# --- casas: tejados de la foto, con altura del LiDAR
im=Image.open(C+'orto_media.jpg').convert('RGB');a=np.asarray(im).astype(np.float32);D=np.zeros((4096,4096),np.float32);D[48:4048,48:4048]=ND.zoom(s5[0]-m5[0],5,order=1)
r,g,b=a[...,0],a[...,1],a[...,2];lum=a@np.array([.3,.59,.11],np.float32)
k=((r-g>22)&(r-b>30)&(r>105)|(r-g>12)&(r-b>18)&(r>95)&(D>2.2))&(D>.8)|(D>2.6)&(abs(r-g)<16)&(r>105)&(g-b<14)
calles=unary_union([LineString(v['puntos']).buffer(AN[v['tipo']]/2+.4) for v in vias])
zonas=[box(-1760,-1110,-1560,-985),box(1020,-340,1065,-300),box(-860,-120,-780,-30),box(-920,-960,-820,-820)]
ZM=np.zeros((4096,4096),bool)
for z in zonas:
  x0,z0,x1,z1=[int(q)+2048 for q in z.bounds];yy,xx=np.mgrid[z0:z1,x0:x1];ZM[z0:z1,x0:x1]=~contains_xy(calles,xx-2047.5,yy-2047.5)
k=ND.binary_closing(ND.binary_opening(k&ZM,np.ones((3,3))),np.ones((3,3)))&ZM;k=ND.binary_opening(k,np.ones((3,3)));lab,n=ND.label(k);rect=[]
def rec(p):
  q=Polygon(points_hull(p)).minimum_rotated_rectangle;c=np.array(q.exterior.coords)[:4];l1=np.hypot(*(c[1]-c[0]));l2=np.hypot(*(c[2]-c[1]));
  if l1<l2: c=np.roll(c,-1,0)
  u=(c[1]-c[0])/np.hypot(*(c[1]-c[0]));return u,c.mean(0),max(l1,l2),min(l1,l2)
def points_hull(p):
  from scipy.spatial import ConvexHull
  q=np.r_[p+[.5,.5],p+[-.5,.5],p+[.5,-.5],p-[.5,.5]];return q[ConvexHull(q).vertices]
def partir(p,nivel=0):
  if len(p)<16: return
  u,c,l,w=rec(p);ar=l*w;q=(p-c)@np.array([[u[0],-u[1]],[u[1],u[0]]])
  if len(p)/ar<.84 and ar>60 and nivel<9:
    best=None
    for ax in(0,1):
      for t in np.arange(q[:,ax].min()+3.5,q[:,ax].max()-3.5,1.):
        m=q[:,ax]<t
        if m.sum()<12 or (~m).sum()<12: continue
        s=sum(np.prod(np.ptp(q[v],axis=0)+1) for v in(m,~m))
        if best is None or s<best[0]: best=(s,m)
    if best and best[0]<ar*.93: partir(p[best[1]],nivel+1);partir(p[~best[1]],nivel+1);return
  if len(p)/ar<.45: return
  nave=l>26 and w>9 and len(p)/ar>.8 and c[1]<1330 or l>24 and w>9 and len(p)/ar>.86
  if nave: rect.append((u,c,l,w,1));return
  nl=max(1,round(l/12.5));nw=2 if w>13.5 else 1;v=np.array([-u[1],u[0]])
  for i in range(nl):
    for j in range(nw):
      cc=c+u*((i+.5)/nl-.5)*l+v*((j+.5)/nw-.5)*w;L_,W_=l/nl,w/nw;uu=u
      if W_>L_: uu,L_,W_=v,W_,L_
      rect.append((uu,cc,L_,W_,0))
for i,s in enumerate(ND.find_objects(lab)):
  p=np.argwhere(lab[s]==i+1)
  if len(p)>=22: partir(np.c_[p[:,1]+s[1].start-2047.5,p[:,0]+s[0].start-2047.5])
pol=lambda u,c,l,w:[(c[0]+u[0]*a*l/2-u[1]*b*w/2,c[1]+u[1]*a*l/2+u[0]*b*w/2) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]
def partirCat(p,nivel=0):
  m=p.minimum_rotated_rectangle
  if p.area/m.area>.8 or nivel>3 or p.area<30: return [p]
  c=np.array(p.exterior.coords)[:-1];n=len(c);best=None
  for i in range(n):
    a,b,d=c[i-1],c[i],c[(i+1)%n]
    if (b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0])>=0 if Polygon(c).exterior.is_ccw else (b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0])<=0: continue
    for v in(b-a,b-d):
      v=v/(np.hypot(*v)+1e-9);t=[q for q in getattr(split(p,LineString([b-v*.01,b+v*80])),'geoms',[]) if q.area>.5]
      if len(t)<2 or min(q.area for q in t)<9: continue
      e=sum(q.minimum_rotated_rectangle.area for q in t)
      if best is None or e<best[0]: best=(e,t)
  if best is None or best[0]>m.area*.93: return [p]
  return [r for q in best[1] for r in partirCat(q,nivel+1)]
casas=[]
for u,c,l,w,nv in rect: casas.append((Polygon(pol(u,c,l,w)),u,c,l,w,nv))
for B_ in cat('edificio','Building').values():
  q=B_['p'];q=max(getattr(q,'geoms',[q]),key=lambda s:s.area)
  if q.area<16 or nucleo.buffer(3).intersects(q) or not box(-1000,-1000,1000,1000).contains(q.centroid): continue
  m=q.minimum_rotated_rectangle;c=np.array(m.exterior.coords)[:4]
  if np.hypot(*(c[1]-c[0]))<np.hypot(*(c[2]-c[1])): c=np.roll(c,-1,0)
  l=np.hypot(*(c[1]-c[0]));casas.append((q.simplify(.4),(c[1]-c[0])/l,c.mean(0),l,np.hypot(*(c[2]-c[1])),int(l>24)))
# ninguna casa pisa una calle: se recorta la parte que invade
def parte(p):
  m=p.minimum_rotated_rectangle;c=np.array(m.exterior.coords)[:4]
  if np.hypot(*(c[1]-c[0]))<np.hypot(*(c[2]-c[1])): c=np.roll(c,-1,0)
  l=np.hypot(*(c[1]-c[0]));return (c[1]-c[0])/l,c.mean(0),l,np.hypot(*(c[2]-c[1]))
# Catastro de los pueblos: cada edificio se hace con sus partes, juntando las de igual altura
EDI=cat('edificio','Building',PU+'*_edificio_*.gml');grupos={}
for k_,q in cat('parte','BuildingPart',PU+'*_parte_*.gml').items():
  if q['pl']!='0' and not q['p'].is_empty: grupos.setdefault((k_.split('_part')[0],int(q['pl'] or 1)),[]).append(q['p'])
ficha={}
for (ref,pl),ps in sorted(grupos.items()):
  b_=EDI.get(ref,{});g_=unary_union([q.buffer(.05) for q in ps]).buffer(-.05)
  for q in getattr(g_,'geoms',[g_]):
    q=Polygon(q.exterior).simplify(.25)
    if q.area<9 or b_.get('cond')=='ruin' or not caja.contains(q): continue
    for w in partirCat(q):
      u,c,l,w_=parte(w);nv=int(w.area>260 and w_>9);ficha[id(w)]=(ref[11:],pl,b_.get('uso',''),b_.get('ano',''),b_.get('cond',''));casas.append((w,u,c,l,w_,nv,ficha[id(w)]))
def recorta(q):
  p=q[0].difference(libre) if q[0].intersects(libre) else q[0]
  if p is q[0]: return q
  p=max(getattr(p,'geoms',[p]),key=lambda s:s.area) if not p.is_empty else p
  if p.area<.45*q[0].area or p.area<14: return None
  p=Polygon(p.exterior).simplify(.5)
  return (p,)+(parte(p)+q[5:] if len(q)>6 else q[1:])
libre=unary_union([LineString(v['puntos']).buffer({'calle':1.9,'camino':1.7}.get(v['tipo'],3.2),join_style=2,cap_style=2) for v in vias]);casas=[q for q in map(recorta,casas) if q]
casas=[q for q in casas if q[0].area>12 and min(q[3:5])>2.6];T=STRtree([q[0] for q in casas]);cu=[];ejes=unary_union([LineString(v['puntos']) for v in vias]);r2=lambda v:round(float(v),2);quita=set()
for i,q in enumerate(casas):
  for j in T.query(q[0]):
    if j>i and j not in quita and q[0].intersection(casas[j][0]).area>.35*min(q[0].area,casas[j][0].area): quita.add(i if q[0].area<casas[j][0].area else j)
IGL=[Polygon(p) for t,p,i in W if t.get('building')=='church' and len(p)>3];print('iglesias',[(round(q.centroid.x),round(q.centroid.y),round(q.area)) for q in IGL])
for i,(p,u,c,l,w,nv,*fi) in enumerate(casas):
  if i in quita: continue
  # un vértice repetido rompe los choques
  enB=not cA.contains(p.centroid);a_,ox,oz=(aB,-OB[0],-OB[1]) if enB else (a,2048,2048)
  cc=list(p.exterior.coords)[:-1];cc=[q for q,o_ in zip(cc,cc[-1:]+cc[:-1]) if math.dist(q,o_)>.15];x0,z0,x1,z1=p.bounds;s=np.s_[int(z0)+oz:int(z1)+oz+1,int(x0)+ox:int(x1)+ox+1];cum=0 if enB else float(np.percentile(D[s],92));kk=.16 if nv else .3;alero=min(6.2,max(2.5,cum+.3-kk*w/2));lados=[]
  if fi:
    ref,pl,uso,ano,cond=fi[0];alero=2.75*pl+.2+.5*((i*7919%100)/100-.4) if enB else min(max(alero,2.35*pl-.1),3*pl+.9)
  for a0,b0 in zip(cc,cc[1:]+cc[:1]):
    md=Point((a0[0]+b0[0])/2,(a0[1]+b0[1])/2);ve=any(j!=i and j not in quita and casas[j][0].distance(md)<.9 for j in T.query(md.buffer(1)));lados.append(2 if ve else 1 if ejes.distance(md)<8 else 0)
  hs=[alt(x,z) for x,z in cc];yy,xx=np.mgrid[s[0],s[1]];de=contains_xy(p.buffer(-.6),xx-ox+.5,yy-oz+.5);col=(a_[s][de] if de.sum()>5 else a_[s].reshape(-1,3)).mean(0);rojo=col[0]-col[2];igl=bool(fi) and any(p.intersection(q).area>.5*p.area for q in IGL);nv=nv and not igl
  if fi and col[1]>col[0]+2 and not igl: continue  # corral con hierba, no tejado
  if igl: alero=6.4
  viv=int(not nv and p.area>42 and alero>2.6 and (1 in lados or random.random()<.35)) if not fi else int(not igl and uso[:1] in '14' and uso!='' and p.area>30 and cond=='functional')
  te='teja' if igl else 'chapa' if nv and rojo>45 else 'chapaC' if nv else 'ural' if rojo<(14 if fi else 24) else 'teja2' if rojo>62 else 'teja'
  cu.append(dict(i=900+len(cu),r=fi[0][0] if fi else 'campo%d'%i,c=[[r2(x),r2(z)] for x,z in cc],l=lados,e='casa',y=r2(np.mean(hs)),b=r2(min(hs)),h=r2(alero),p=fi[0][1] if fi else 2 if alero>4.7 else 1,t=te,a='una' if w<4.2 else 'dos',u=[round(float(u[0]),4),round(float(u[1]),4)],m=[r2(c[0]),r2(c[1])],w=[r2(l),r2(w)],k=kk,v=viv,s='mamp' if igl else 'gris' if nv else random.choice(['mamp','mamp','mamp','cal','crema','sill','gris','cal'] if viv else ['mamp','mamp','mampg','barro','hueco']),n=int(fi[0][3]) if fi and fi[0][3].isdigit() else random.choice([1900,1925,1940,1965,1985]),q=random.randrange(1<<30)))
# --- arbolado: altura del LiDAR y oscuro en la foto
cob=unary_union([Polygon(q['c']).buffer(2.5) for q in cu]+[calles.buffer(1.5),rl.buffer(24),agua.buffer(2)]+[Point(0,0).buffer(1)]);can=s5[0]-m5[0];jj,ii=np.nonzero(can>1.5);xs=s5[1]+(ii+rng.random(len(ii)))*5;zs=s5[2]+(jj+rng.random(len(ii)))*5;ht=can[jj,ii]
lz=ND.uniform_filter(lum,5)[np.clip(zs+2048,0,4095).astype(int),np.clip(xs+2048,0,4095).astype(int)];dd=np.maximum(abs(xs),abs(zs));ok=(dd>1000)&(dd<1996)&(lz<78)&(ht<22)&~contains_xy(cob,xs,zs);xs,zs,ht,lz=xs[ok],zs[ok],ht[ok],lz[ok];print('arboles posibles',len(xs))
o=rng.permutation(len(xs))[:40000];xs,zs,ht,lz=xs[o],zs[o],ht[o],lz[o];gz=a[np.clip(zs+2048,0,4095).astype(int),np.clip(xs+2048,0,4095).astype(int)];vg=gz[:,1]-(gz[:,0]+gz[:,2])/2;es=np.where((ht>7)&(vg>6),np.where(rng.random(len(xs))<.5,2,1),np.where(rng.random(len(xs))<.72,0,1));tr=np.stack([xs*10,zs*10,np.clip(ht*1.1,2.6,15)*10,es],-1).round().astype('<i2')
def arbolB():
  cobB=unary_union([Polygon(q['c']).buffer(3) for q in cu if not cA.contains(Point(q['m']))]+[calles.buffer(2),rl.buffer(24),agua.buffer(2)]);lB=ND.uniform_filter(aB@np.array([.3,.59,.11],np.float32),5);g=np.arange(0,2*BL,6.5)
  x,z=np.meshgrid(g,g);x=x.ravel()+rng.random(x.size)*6.5+BC[0]-BL;z=z.ravel()+rng.random(z.size)*6.5+BC[1]-BL;i_,j_=(z-OB[1]).astype(int),(x-OB[0]).astype(int);l_=lB[i_,j_];grupo=ND.uniform_filter(lB,25)[i_,j_]
  ok=(l_<66)&~((abs(x)<1990)&(abs(z)<1990))&(x<BC[0]+BL-4)&(z<BC[1]+BL-4)&(z>BC[1]-BL+4)&(x>BC[0]-BL+4);x,z,l_,grupo,i_,j_=[q[ok] for q in(x,z,l_,grupo,i_,j_)];ok=~contains_xy(cobB,x,z);x,z,l_,grupo,i_,j_=[q[ok] for q in(x,z,l_,grupo,i_,j_)];print('arboles B posibles',len(x))
  o=rng.permutation(len(x))[:34000];x,z,l_,grupo,c_=x[o],z[o],l_[o],grupo[o],aB[i_[o],j_[o]];v_=c_[:,1]-(c_[:,0]+c_[:,2])/2;h_=np.where(grupo<60,4+rng.random(len(x))*5,2.6+rng.random(len(x))*3);e_=np.where((v_>6)&(grupo<62),np.where(rng.random(len(x))<.5,2,1),np.where(rng.random(len(x))<.72,0,1))
  return np.stack([(x-BC[0])*10,(z-BC[1])*10,h_*10,e_],-1).round().astype('<i2')
trB=arbolB()
# --- líneas eléctricas
alta=[];baja=[]
viejos=json.JSONDecoder().raw_decode(open(AQ+'val_santa_maria.js').read().split('const M = ',1)[1])[0]['postes']
for tg,pw,_ in W:
  if tg.get('power') not in('line','minor_line'): continue
  act=[]
  for q in list(pw)+[(9e9,0)]:
    if caja.buffer(-15).contains(Point(q)): act.append([r2(q[0]),r2(q[1])])
    else:
      if len(act)>1: (alta if tg['power']=='line' else baja).append(act)
      act=[]
# --- foto a 1 m por punto para ordenadores (el centro va liso: ya tiene la suya)
fo=a.copy();fo[1460:2636,1460:2636]=ND.uniform_filter(fo[1460:2636,1460:2636],(64,64,0));
def tono(S):
  x=(S/255)**2.2;gr=(x[...,1]-(x[...,0]+x[...,2])*.5)/(x.mean(-1)+1e-4);vd=ND.gaussian_filter(np.clip((gr-.10)/.25,0,1),2)[...,None];lu=(x@np.array([.3,.59,.11],np.float32));bri=np.clip((lu-.25)/.2,0,1)[...,None];y_=np.stack([lu*1.95,lu*1.55,lu*.86],-1)*(1-vd)+np.stack([x[...,0]*1.5,x[...,1]*1.45,x[...,2]*.75],-1)*vd;y_=y_*(1-bri)+np.stack([.27+lu*.2,.222+lu*.165,.15+lu*.11],-1)*bri;return (np.clip(y_*1.25,0,1)**(1/2.2)*255).astype(np.uint8)
CAB='// PROTOTYPE - NOT FOR PRODUCTION\n// Question: ¿Da gusto recorrer 2 km a la redonda del pueblo real?\n// Date: 2027-01-01\n';b64=lambda a:base64.b64encode(a).decode()
jpg=lambda i_,c_:(lambda f:(i_.save(f,'JPEG',quality=c_),'data:image/jpeg;base64,'+b64(f.getvalue()))[1])(io.BytesIO())
for f_,a_ in(('campo_foto',fo),('otero_foto',aB)): open(AQ+f_+'.js','w').write(CAB+"(window.CAMPO_FOTOS = window.CAMPO_FOTOS || {}).%s = '%s';\n"%(f_,jpg(Image.fromarray(tono(a_)),68)))
# la foto de B que se ve siempre: 2048 puntos, con el mismo color que la de A
x=(np.asarray(imB.resize((2048,2048),Image.LANCZOS)).astype(np.float32)/255)**2.2;l=x@np.array([.3,.59,.11],np.float32);g=np.clip(((x[...,1]-(x[...,0]+x[...,2])*.5)/(x.mean(-1)+1e-4)-.02)/.25,0,1)[...,None]
y=np.stack([l*1.75,l*1.45,l*.85],-1)*(1-g)+np.stack([x[...,0]*1.35,x[...,1]*1.4,x[...,2]*.8],-1)*g;medB=Image.fromarray((np.clip(y*1.2,0,1)**(1/2.2)*255).astype(np.uint8))
open(AQ+'otero_campo.js','w').write(CAB.replace('2027-01-01','2027-01-02')+"// LA ZONA DE OTERO DE BODAS: relieve, arbolado y foto. La genera fuentes/campo.py; no editar a mano. Calles y casas van en val_santa_maria_campo.js.\n// Relieve y foto: IGN (CC BY 4.0).\nif (window.MAPA && MAPA.campo) MAPA.campo.zonas = [{ cx: %d, cz: %d, lado: %d, n: %d, ancho: 4608, foto: 'otero_foto', gruesa: '%s', resto: '%s', arboles: '%s', media: '%s' }];\n"%(*BC,BL,nB,b64(hb20.tobytes()),b64(rB.tobytes()),b64(trB.tobytes()),jpg(medB,76)))
d=dict(vias=vias,puentes=puentes,ave=ave,agua=[[[r2(x),r2(z)] for x,z in p.exterior.coords[:-1]] for p in aguas],nivel=r2(NIV),cuerpos=cu,alta=alta,baja=[[q for q in l if all(math.hypot(q[0]-v[0],q[1]-v[1])>9 for v in viejos)] for l in baja])
open(AQ+'val_santa_maria_campo.js','w').write(CAB+"// LA ZONA AMPLIADA (2 km alrededor). La genera fuentes/campo.py; no editar a mano.\n// Relieve, foto y LiDAR: IGN (CC BY 4.0). Calles, vía, embalse y tendidos: OpenStreetMap (ODbL). Casas: Dirección General del Catastro; alguna nave suelta, deducida de la foto.\nif (window.MAPA && MAPA.pueblo) MAPA.campo = Object.assign(%s, { lado: 2000, paso: 5, n: %d, resto: '%s', arboles: '%s' });\n"%(json.dumps(d,separators=(',',':'),ensure_ascii=False),N,b64(r8.tobytes()),b64(tr.tobytes())))
print('casas',len(cu),'vias',len(vias),sum(LineString(v['puntos']).length for v in vias),'puentes',[(p['t'],len(p['p']),p['p'][0],p['p'][-1]) for p in puentes],'arb',len(tr),'alta',[len(q) for q in alta],'baja',[len(q) for q in baja],'KB',[os.path.getsize(AQ+f)//1024 for f in('campo_foto.js','val_santa_maria_campo.js')])
