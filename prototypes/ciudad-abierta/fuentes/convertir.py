# Convierte los datos crudos (OSM, Catastro, PNOA, MDT y LiDAR del IGN) en el mapa del juego.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from leer import *
import io,base64,random
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ND
from shapely import contains_xy,prepare
from shapely.ops import linemerge,split,nearest_points,triangulate
from shapely.affinity import rotate,translate
from shapely.strtree import STRtree
Image.MAX_IMAGE_PIXELS=None
random.seed(7);rng=np.random.default_rng(7)
SAL=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','val_santa_maria.js')
import tempfile;TMP=os.path.join(tempfile.mkdtemp(),'')
T=1200;M=T/2;YB=800.0
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.3]
lineas=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='LineString' and p.length>.05]
W=osm();B=cat('edificio','Building');P=cat('parte','BuildingPart');Q=cat('parcela','CadastralParcel')
# --- relieve
def rejilla(a,ox,oz,c,xs,zs,o=1):
  X,Z=np.meshgrid(xs,zs);return ND.map_coordinates(a,[(Z-oz)/c-.5,(X-ox)/c-.5],order=o,mode='nearest')
m2=asc('mdt02.asc');m5=asc('mdt05.asc');m25=asc('mdt25.asc')
g=(ND.gaussian_filter(m2[0],.7),)+m2[1:]
paso=4;n=T//paso+1;ej=np.arange(n)*paso-M;H=rejilla(*g,ej,ej)-YB
def alt(x,z):
  return float(ND.map_coordinates(H,[[(z+M)/paso],[(x+M)/paso]],order=1,mode='nearest')[0])
e5=np.arange(401)*10-2000.;H5=rejilla(*m5,e5,e5)-YB
e25=np.arange(401)*50-10000.;H25=rejilla(ND.gaussian_filter(m25[0],.8),*m25[1:],e25,e25)-YB
b64=lambda a:base64.b64encode(a.tobytes()).decode()
# --- ortofoto
im_=Image.new('RGB',(8192,8192))
for i in range(4):
  for j in range(4):im_.paste(Image.open(C+f'orto_{i}{j}.jpg'),(i*2048,(3-j)*2048))
OR=np.asarray(im_).astype(np.float32);PXM=8192/1228.8
def px(x,z): return (np.asarray(x)+614.4)*PXM,(np.asarray(z)+614.4)*PXM
def raster(gs,N,val=1,lado=T,sup=1):
  im=Image.new('L',(N*sup,N*sup));d=ImageDraw.Draw(im);k=N*sup/lado
  for g in gs:
    for p in polys(g):
      d.polygon([((x+lado/2)*k,(z+lado/2)*k) for x,z in p.exterior.coords],fill=val)
      for i in p.interiors: d.polygon([((x+lado/2)*k,(z+lado/2)*k) for x,z in i.coords],fill=0)
  return np.asarray(im)
# --- suelo público y calles
par=unary_union([q['p'] for q in Q.values()]);marco=box(-M-20,-M-20,M+20,M+20);publico=marco.difference(par.buffer(.02))
L=lambda p:LineString(p)
vias=[];hw=[(t,L(p)) for t,p,i in W if 'highway' in t and len(p)>1]
for t,l in hw:
  for q in lineas(l.intersection(box(-M,-M,M,M))):
    k=t['highway'];nom=t.get('name') or ('N-631' if t.get('ref')=='N-631' else 'Carretera de Otero' if k=='tertiary' else '')
    tipo={'trunk':'carretera','trunk_link':'carretera','tertiary':'asfalto','residential':'calle'}.get(k,'camino')
    vias.append(dict(nombre=nom,tipo=tipo,l=q,ancho={'carretera':7.4,'asfalto':5,'calle':4.2,'camino':3}[tipo]))
C1=lambda *p:Polygon([(-120+a/8.667,-90+b/8.667) for a,b in p])
C2=lambda *p:Polygon([(50+a/8.333,-20+b/8.333) for a,b in p])
res=unary_union([v['l'] for v in vias if v['tipo']=='calle' or (v['tipo']=='asfalto' and v['l'].centroid.x>-200)])
nucleo=unary_union([q['p'] for k,q in Q.items() if not k[11:].startswith('49153') and q['p'].area<3000]).buffer(9).buffer(-5)
explanada=C1((1430,650),(1285,882),(1552,880),(1500,715)).buffer(.3);terr1=C1((598,1075),(700,1068),(722,1130),(718,1190),(652,1226),(598,1215));terr2=C1((752,1110),(820,1092),(925,1118),(925,1210),(870,1215),(860,1255),(745,1205))
hormigon=unary_union([C1((560,905),(700,945),(850,930),(935,975),(950,1110),(740,1112),(690,1030),(640,975)),publico.intersection(res.buffer(13)).intersection(nucleo).buffer(-.25),res.buffer(1.9),explanada,terr1,terr2,C1((600,1225),(715,1230),(640,1290),(590,1350),(585,1300))])
asf=unary_union([v['l'].buffer(v['ancho']/2+(1.1 if v['tipo']=='carretera' else 0)) for v in vias if v['tipo'] in('carretera','asfalto')]+[publico.intersection(C1((790,545),(835,545),(838,640),(900,860),(945,990),(1060,1085),(1000,1110),(965,1200),(940,1300),(925,1300),(940,1130),(905,1010),(850,930),(850,800),(770,690),(640,830),(560,930),(300,1180),(130,1440),(100,1440),(270,1170),(560,870),(650,780),(780,620)).buffer(.1))])
camino=unary_union([v['l'].buffer(1.45) for v in vias if v['tipo']=='camino'])
pista=marco.difference(par).intersection(unary_union([v['l'] for v in vias if v['tipo']=='camino']).buffer(4))
# --- imagen del suelo: ortofoto sin tejados, sombras ni copas
NI=2048;k=int(round(T*PXM));o0=int((614.4-M)*PXM);sub=Image.fromarray(OR[o0:o0+k,o0:o0+k].astype(np.uint8)).resize((NI,NI),Image.BOX);S=np.asarray(sub).astype(np.float32)
veg=asc('mdsn_vegetacion_025.asc');edi=asc('mdsn_edificacion_025.asc');ei=(np.arange(NI)+.5)*T/NI-M
V=rejilla(*veg,ei,ei);lum=S@np.array([.3,.59,.11],np.float32);tej=raster([p['p'].buffer(1.5) for p in P.values()],NI)
lumS=ND.gaussian_filter(lum,1.2);oscuro=lumS<58
bad=ND.binary_dilation(oscuro|(V>1.6)&(lumS<82)|(tej>0),iterations=2);w=(~bad).astype(np.float32);sal=S*w[...,None];res_=np.zeros_like(S);falta=np.ones((NI,NI),np.float32)
fill=None;ac=np.zeros((NI,NI,3),np.float32);pw=np.zeros((NI,NI),np.float32)
for sg,pe in((2,1),(6,.05),(18,.003),(60,.0002)):
  ww=ND.gaussian_filter(w,sg);cc=np.stack([ND.gaussian_filter(sal[...,i],sg) for i in range(3)],-1);ac+=cc*pe;pw+=ww*pe
fill=ac/(pw[...,None]+1e-9);a=ND.gaussian_filter(bad.astype(np.float32),.8)[...,None];suelo=S*(1-a)+fill*a
# de la luz de la foto al color de verano: más cálido y claro
x=(suelo/255)**2.2;gr=(x[...,1]*1.0-(x[...,0]+x[...,2])*.5)/(x.mean(-1)+1e-4);vd=np.clip((gr-.10)/.25,0,1);vd=ND.gaussian_filter(vd,2)
lu=x@np.array([.3,.59,.11],np.float32);seco=np.stack([lu*1.95,lu*1.55,lu*.86],-1);verde=np.stack([x[...,0]*1.5,x[...,1]*1.45,x[...,2]*.75],-1)
bri=np.clip((lu-.25)/.2,0,1)[...,None];y_=seco*(1-vd[...,None])+verde*vd[...,None];y_=y_*(1-bri)+np.stack([.27+lu*.2,.222+lu*.165,.15+lu*.11],-1)*bri
Image.fromarray((np.clip(y_*1.25,0,1)**(1/2.2)*255).astype(np.uint8)).save(TMP+'suelo.jpg',quality=80)
# --- máscaras con distancia
def sdf(g,N=2048,sup=2):
  r=raster([g],N,255,sup=sup)>127;d=(ND.distance_transform_edt(r)-ND.distance_transform_edt(~r))*T/(N*sup);d=d.reshape(N,sup,N,sup).mean((1,3));return d
sH,sA,sC=sdf(hormigon),sdf(asf),sdf(camino);enc=lambda d:np.clip(128+d*42,0,255).astype(np.uint8)
Image.fromarray(np.stack([enc(sH),enc(sA),enc(sC)],-1)).save(TMP+'mascara.png',optimize=True)
# --- alrededores
def lejos(f,q,s):
  a=np.asarray(Image.open(C+f).convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32);x=(a/255)**2.2;l=x@np.array([.3,.59,.11],np.float32);g=np.clip(((x[...,1]-(x[...,0]+x[...,2])*.5)/(x.mean(-1)+1e-4)-.02)/.25,0,1)[...,None]
  y=np.stack([l*1.75,l*1.45,l*.85],-1)*(1-g)+np.stack([x[...,0]*1.35,x[...,1]*1.4,x[...,2]*.8],-1)*g;Image.fromarray((np.clip(y*1.2,0,1)**(1/2.2)*255).astype(np.uint8)).save(TMP+q,quality=78)
lejos('orto_media.jpg','media.jpg',2048);lejos('orto_lejos.jpg','lejos.jpg',1536)
# --- clases de suelo a 1,5 m
NC=800;ec=(np.arange(NC)+.5)*T/NC-M;red=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((NC,NC),Image.BOX))
cV=red(V);cv=red(vd);cl=red(lumS);dens=ND.gaussian_filter(red(oscuro.astype(np.float32)),2.5);K=np.zeros((NC,NC),np.uint8)
K[cv>.45]=1;K[(dens>.38)]=2;K[(cl>150)]=3;K[red(sC)>-.2]=3;K[red(sH)>.1]=4;K[red(sA)>.1]=5;K[raster([p['p'] for p in P.values()],NC)>0]=6
pack=(K.reshape(-1)[0::2]|(K.reshape(-1)[1::2]<<4)).astype(np.uint8)
# --- árboles
vg,ox,oz,c=veg;vg=np.minimum(vg,17);S2=ND.maximum_filter(vg,size=(3,3));pk=(vg==S2)&(vg>=2.3);arb=[]
tejP=unary_union([p['p'] for p in P.values()]).buffer(.8);prepare(tejP);viaP=unary_union([hormigon.buffer(-.4),asf,camino.buffer(.3)]);prepare(viaP)
for j,i in np.argwhere(pk):
  x=ox+(i+.5)*c+rng.uniform(-.7,.7);z=oz+(j+.5)*c+rng.uniform(-.7,.7);h=float(vg[j,i])
  if max(abs(x),abs(z))<M-3:
    if contains_xy(tejP,x,z) or contains_xy(viaP,x,z):continue
    u,v=px(x,z);q=OR[max(0,int(v)-5):int(v)+6,max(0,int(u)-5):int(u)+6].reshape(-1,3).mean(0)
    if q.mean()>95:continue
  arb.append([x,z,h])
base=len(arb)
# copas que se ven en la foto y el LiDAR no recogió
osc=ND.gaussian_filter((lum<62).astype(np.float32),1.7);somb=raster([translate(p['p'],-2.5,-3.5).buffer(3) for p in P.values()],NI)
lm=ND.maximum_filter(osc,size=7);cand=np.argwhere((osc==lm)&(osc>.62)&(V<1.5)&(somb==0)&(sA<-1)&(sH<-1)&(sC<-.6));tr=STRtree([Point(a[0],a[1]) for a in arb])
for j,i in cand:
  x,z=ei[i],ei[j]
  if len(tr.query(Point(x,z).buffer(2.6),predicate='intersects')):continue
  arb.append([x+rng.uniform(-.3,.3),z+rng.uniform(-.3,.3),float(rng.uniform(1.7,3.4))])
print('arboles',base,len(arb))
def especie(x,z,h):
  if h>9.5:return 2
  if max(abs(x),abs(z))<M-3:
    v=vd[int((z+M)*NI/T),int((x+M)*NI/T)]
    return 1 if v>.35 or h>6.5 else 0
  return 1 if h>6 else 0
ARB=[[round(x,1),round(z,1),round(h,1),especie(x,z,h)] for x,z,h in arb]
# --- casas
claves=sorted(P);ext=[('teja2',C1((1085,192),(1140,172),(1168,222),(1126,246)),0),('teja',C1((1126,246),(1168,222),(1205,268),(1160,300)),0),('teja2',C1((1160,300),(1205,268),(1216,285),(1168,312)),0),('teja2',C1((1600,1510),(1667,1517),(1648,1637),(1578,1613)),0),('teja2',C1((1733,1438),(1782,1422),(1803,1503),(1753,1532)),0),('ural',C1((112,1490),(188,1478),(186,1566),(104,1567)),0),('teja2',C1((1126,508),(1172,532),(1136,606),(1090,577)),0),('ural',C2((545,760),(660,805),(600,895),(490,850)),0),('teja',C2((1300,1238),(1400,1252),(1386,1312),(1284,1292)),0),('teja2',C2((620,1235),(665,1240),(640,1342),(598,1325)),0),('ural',C2((500,1282),(605,1250),(610,1288),(510,1322)),0),('ural',C2((105,1080),(165,1060),(177,1100),(122,1125)),0),('ural',C2((578,185),(640,150),(666,185),(604,230)),0)]
IT=[]
for i,kk in enumerate(claves):
  for g in polys(P[kk]['p']):
    b=B.get(re.sub(r'_part\d+$','',kk),{});IT.append(dict(i=i,ref=kk[11:25],g=g,pl=int(P[kk]['pl'] or 1),uso=b.get('uso',''),ano=int(b.get('ano') or 1900),cond=b.get('cond',''),extra=None))
for t,g,_ in ext: IT.append(dict(i=-1,ref='ext%d'%len(IT),g=g,pl=1,uso='3_industrial',ano=1960,cond='functional',extra=t))
IT=[q for q in IT if q['i'] not in(96,97,122,123) and max(map(abs,q['g'].bounds))<M-4]
ve=edi[0]
def mues(g,pasom=.5):
  b=g.bounds;X,Z=np.meshgrid(np.arange(b[0],b[2],pasom),np.arange(b[1],b[3],pasom));m=contains_xy(g.buffer(-.4) if g.area>15 else g,X,Z);return X[m],Z[m]
FIJO={} # aspecto tomado de las capturas
for i,d in {171:dict(muro='crema',zoc='piedra',marco='teja'),172:dict(muro='crema'),170:dict(muro='mamp'),100:dict(muro='mamp',chim='blanca'),60:dict(muro='cal',zoc='azul',car='verde'),57:dict(muro='cal',zoc='azul',car='verde'),62:dict(muro='mamp',viejo=1),64:dict(muro='mamp',viejo=1),101:dict(muro='mamp',marco='ladrillo'),32:dict(muro='mamp',marco='ladrillo'),266:dict(muro='sill',car='marron'),264:dict(muro='crema'),280:dict(muro='hueco'),242:dict(muro='crema',zoc='piedra'),241:dict(muro='crema',zoc='piedra'),239:dict(muro='crema',zoc='piedra'),249:dict(muro='cal',zoc='gris'),185:dict(muro='cal',zoc='gris'),189:dict(muro='mamp'),138:dict(muro='crema',zoc='piedra'),140:dict(muro='crema',zoc='piedra'),145:dict(muro='cal'),125:dict(muro='cal',zoc='gris'),40:dict(muro='mampg',tejado='ural',viejo=1),39:dict(muro='gris',tejado='chapa'),37:dict(muro='cal'),183:dict(muro='rosa'),236:dict(muro='rosa'),251:dict(muro='mamp',ciego=1),250:dict(muro='mamp',ciego=1)}.items():FIJO[i]=d
porref={}
for q in IT:
  X,Z=mues(q['g']);u,v=px(X,Z);col=OR[np.clip(v.astype(int),0,8191),np.clip(u.astype(int),0,8191)] if len(X) else np.array([[120,90,80.]])
  lu_=col.mean(1);cm=np.median(col[lu_>np.percentile(lu_,35)],0) if len(col)>6 else col.mean(0);q['col']=cm;rg=cm[0]/(cm[1]+1);gb=(cm[1]*2-cm[0]-cm[2])/cm.sum()
  h=ve[np.clip(((Z-edi[2])/edi[3]).astype(int),0,799),np.clip(((X-edi[1])/edi[3]).astype(int),0,799)] if len(X) else np.zeros(1);q['h']=float(np.percentile(h,88));cu=float((h>1.5).mean());q['rg']=rg
  sd=float(ND.gaussian_filter(lu_,3).std())
  # ¿tiene tejado?
  rojo=rg>1.1;ruina=q['cond'] in('ruin',) or (q['cond']=='declined' and q['h']<1.5);patio=(q['h']<1.3 and not rojo and (gb>.02 or cm.mean()>165)) and not q['extra']
  q['est']='ruina' if ruina and not (rojo and q['h']>2) else 'patio' if patio or q['pl']==0 else 'casa'
  q['tej']=q['extra'] or ('chapa' if rg>1.28 and cm[2]>cm[1]*.97 else 'teja2' if rg>1.27 and cm[0]>150 else 'teja' if rg>1.055 else 'ural')
  A=rotate(q['g'].minimum_rotated_rectangle,0);co=list(A.exterior.coords);e=[(co[1][0]-co[0][0],co[1][1]-co[0][1]),(co[2][0]-co[1][0],co[2][1]-co[1][1])];l=[math.hypot(*w_) for w_ in e];cx,cz=A.centroid.x,A.centroid.y
  best=None
  for a in(0,1): # cumbrera a lo largo del eje a; se elige por el lado largo y por la diferencia de luz entre faldones
    ux,uz=e[a][0]/l[a],e[a][1]/l[a];wv=(X-cx)*-uz+(Z-cz)*ux;d=abs(lu_[wv>.3].mean()-lu_[wv<-.3].mean()) if (wv>.3).any() and (wv<-.3).any() else 0;s=d/20+1.1*math.log(l[a]/l[1-a])
    if best is None or s>best[0]:best=(s,ux,uz,l[a],l[1-a])
  q.update(ux=best[1],uz=best[2],LL=best[3],WW=best[4],cx=cx,cz=cz)
  ca=[alt(*p) for p in q['g'].exterior.coords[:-1]];q['y0']=sum(ca)/len(ca);q['ym']=min(ca)
  agua='una' if q['WW']<4.6 or q['g'].area<30 else 'cuatro' if q['i'] in(180,253,266,194,11) else 'dos'
  pen=.16 if q['tej'] in('ural','chapa') else .32;sub_=pen*(q['WW'] if agua=='una' else q['WW']/2);hd={1:2.55,2:5.1,3:7.6}.get(q['pl'],2.5)+random.uniform(-.15,.35)
  if q['ref'] in porref and q['pl']==1:hd+=porref[q['ref']]
  else:porref[q['ref']]=random.uniform(-.2,.2)
  ale=q['h']-sub_*.8 if q['h']>2.2 else hd;q['alero']=max(2.1 if q['uso'][:1]!='1' else 2.35,min(ale,hd+1.3),hd-.55 if q['pl']>1 else 0);q['agua']=agua;q['pen']=pen
  if q['i']==98 or q['i'] in(290,291,292):q['alero']=3.4
arbG=STRtree([q['g'] for q in IT]);cuerpos=[];pubp=publico.buffer(.3);prepare(pubp)
def r2(v):return round(float(v),2)
for a_,q in enumerate(IT):
  g=q['g'].simplify(.12);g=polys(g)[0] if polys(g) else q['g'];cc=[(x,z) for x,z in g.exterior.coords[:-1]]
  if Polygon(cc).exterior.is_ccw: cc=cc[::-1]
  ux,uz=q['ux'],q['uz'];vx,vz=-uz,ux;f=FIJO.get(q['i'],{})
  # a un agua: que vierta hacia la calle
  if q['agua']=='una':
    s=[sum(contains_xy(pubp,q['cx']+vx*k_*(q['WW']/2+1)+ux*t,q['cz']+vz*k_*(q['WW']/2+1)+uz*t) for t in(-2,0,2)) for k_ in(1,-1)]
    if s[1]>s[0]:ux,uz,vx,vz=-ux,-uz,-vx,-vz
  lados=[]
  for k_ in range(len(cc)):
    p,r=cc[k_],cc[(k_+1)%len(cc)];l=math.hypot(r[0]-p[0],r[1]-p[1]) or 1e-6;nx,nz=(r[1]-p[1])/l,-(r[0]-p[0])/l
    # exterior: comprobar el signo
    mx,mz=(p[0]+r[0])/2,(p[1]+r[1])/2
    if contains_xy(g,mx+nx*.05,mz+nz*.05):nx,nz=-nx,-nz
    t=0;oc=0;vec=-1
    for t_ in(.15,.5,.85):
      xx,zz=p[0]+(r[0]-p[0])*t_+nx*.35,p[1]+(r[1]-p[1])*t_+nz*.35
      for b_ in arbG.query(Point(xx,zz),predicate='intersects'):
        if b_!=a_ and IT[b_]['est']=='casa':oc+=1;vec=b_;break
    cal=sum(contains_xy(pubp,mx+nx*d_,mz+nz*d_) for d_ in(.6,1.2,2))
    lados.append(2 if oc>=2 else 1 if cal>=2 else 0)
  muro=f.get('muro') or None
  if not muro:
    r_=random.random();viejo=q['ano']<=1945
    if q['uso'][:1]=='1' : muro=('mamp' if r_<.42 else 'cal' if r_<.66 else 'crema' if r_<.8 else 'barro' if r_<.88 else 'mampg') if viejo else ('cal' if r_<.35 else 'crema' if r_<.62 else 'hueco' if r_<.72 else 'rosa' if r_<.8 else 'sill')
    else: muro=('mamp' if r_<.66 else 'mampg' if r_<.84 else 'barro') if viejo else ('gris' if r_<.5 else 'hueco' if r_<.7 else 'cal')
    # las partes altas de una casa comparten fachada
    q['muro']=muro
    for z_ in IT[:a_]:
      if z_['ref']==q['ref'] and z_.get('muro') and z_['uso'][:1]=='1' and random.random()<.75:muro=z_['muro'];break
  q['muro']=muro;viv=q['uso'][:1]=='1' and q['g'].area>34
  cuerpos.append(dict(i=q['i'],r=q['ref'],c=[[r2(x),r2(z)] for x,z in cc],l=lados,e=q['est'],y=r2(q['y0']),b=r2(q['ym']),h=r2(q['alero']),p=q['pl'],t=f.get('tejado') or q['tej'],a=q['agua'],u=[round(ux,4),round(uz,4)],m=[r2(q['cx']),r2(q['cz'])],w=[r2(q['LL']),r2(q['WW'])],k=q['pen'],v=int(viv),s=muro,n=q['ano'],**{x:y for x,y in f.items() if x not in('muro','tejado')}))
print('cuerpos',len(cuerpos),{e:sum(q['est']==e for q in IT) for e in('casa','patio','ruina')},{e:sum(q['tej']==e for q in IT if q['est']=='casa') for e in('teja','teja2','ural','chapa')})
# --- tapias y muros de piedra seca por los linderos, comprobados en la ortofoto
igl=box(-45,3,-22,20);plz=box(-50,17,-11.5,45).union(box(-27,44,-12,56));casas=unary_union([q['g'] for q in IT if q['est']!='patio']+[igl,plz]).buffer(.45);tap=[];lin=[]
for kk,q in Q.items():
  if q['p'].distance(Point(0,20))>430:continue
  urb=not kk[11:].startswith('49153')
  mr=q['p'].minimum_rotated_rectangle;co_=list(mr.exterior.coords) if mr.geom_type=='Polygon' else None
  if not co_ or min(math.dist(co_[0],co_[1]),math.dist(co_[1],co_[2]))<(5 if urb else 11):continue
  for g in polys(q['p']):lin.append((g.exterior,urb,q['p'].area))
todo=unary_union([a[0] for a in lin]);todo=linemerge(todo) if todo.geom_type!='LineString' else todo;urbP=unary_union([Q[k]['p'] for k in Q if not k[11:].startswith('49153')]).buffer(.3);prepare(urbP)
LG=ND.gaussian_filter(OR@np.array([.3,.59,.11],np.float32),1.2);zona=box(-M+4,-M+4,M-4,M-4).difference(casas).difference(unary_union([hormigon.buffer(-.7),asf.buffer(.2),camino.buffer(.2)]))
lumi=lambda x,z:LG[np.clip(px(x,z)[1].astype(int),0,8191),np.clip(px(x,z)[0].astype(int),0,8191)]
pm=sum(1 for _ in lineas(todo))
for s in lineas(todo.intersection(zona)):
  s=s.simplify(.25)
  if s.length<1.5:continue
  co=list(s.coords);tr_=[]
  for a,b in zip(co,co[1:]):
    l=math.hypot(b[0]-a[0],b[1]-a[1]);nn=max(1,round(l/3))
    for i in range(nn):
      p=(a[0]+(b[0]-a[0])*i/nn,a[1]+(b[1]-a[1])*i/nn);r=(a[0]+(b[0]-a[0])*(i+1)/nn,a[1]+(b[1]-a[1])*(i+1)/nn);t=np.linspace(.05,.95,7);X=p[0]+(r[0]-p[0])*t;Z=p[1]+(r[1]-p[1])*t;nx,nz=-(r[1]-p[1])/l*nn,(r[0]-p[0])/l*nn
      nx,nz=-(b[1]-a[1])/l,(b[0]-a[0])/l;pr=np.stack([lumi(X+nx*d,Z+nz*d) for d in np.arange(-2.4,2.5,.3)]);pr=pr.mean(1);cen=pr[4:13].max();lad=(pr[:3].mean()+pr[-3:].mean())/2;osc_=min(pr[3:14]);sc=max(cen-max(pr[0],pr[-1]),.6*(lad-osc_))
      mx,mz=(p[0]+r[0])/2,(p[1]+r[1])/2;ur=contains_xy(urbP,mx,mz);ca=contains_xy(pubp,mx+nx*.7,mz+nz*.7) or contains_xy(pubp,mx-nx*.7,mz-nz*.7)
      tr_.append([p,r,sc,ur,ca])
  sc=ND.gaussian_filter1d(np.array([t[2] for t in tr_]),1.2,mode='nearest')
  act=None
  for (p,r,_,ur,ca),v in zip(tr_,sc):
    lej=math.hypot(p[0]-20,p[1]-20)>235;ok=v>(17 if lej else 1 if ur and ca else 5 if ca else 7 if ur else 11)
    tipo=(2 if ca else 1) if ur else 0
    if ok:
      if act and act[0]==tipo and len(act[1])<14:act[1].append(r)
      else:
        act=[tipo,[p,r]];tap.append(act)
    else:act=None
tap=[t for t in tap if LineString(t[1]).length>2.5];TAP=[[t,[[r2(x),r2(z)] for x,z in p]] for t,p in tap];print('tapias',len(TAP),sum(LineString(p).length for t,p in TAP))
# --- postes, cables y farolas junto a las calles
casas=unary_union([q['g'] for q in IT if q['est']!='patio']+[igl])
def centrar(l,ho=2.2):
  # aparta el eje de OpenStreetMap de las fachadas del Catastro cuando pasa demasiado cerca; los extremos no se mueven
  n=max(2,int(l.length/1.5));P=np.array([l.interpolate(i/n,normalized=True).coords[0] for i in range(n+1)]);cs=casas.intersection(l.buffer(8))
  if cs.is_empty:return l
  bd=cs.boundary;toca=False
  for _ in range(60):
    mv=np.zeros_like(P)
    for i in range(1,n):
      p=Point(P[i]);d=bd.distance(p);ins=cs.contains(p)
      if d<ho or ins:
        c=bd.interpolate(bd.project(p)) if bd.geom_type=='LineString' else min((g.interpolate(g.project(p)) for g in bd.geoms),key=p.distance)
        u=np.array([p.x-c.x,p.y-c.y]);k=np.hypot(*u) or 1;mv[i]=u/k*(-(d+.5) if ins else (ho-d)*.4);toca=True
    P+=mv;P[1:-1]=P[1:-1]*.7+(P[:-2]+P[2:])*.15
  return LineString(P) if toca else l
for v in vias:
  if v['tipo']!='carretera' and v['l'].distance(Point(0,20))<330:v['l']=centrar(v['l'])
print('eje sobre casas',sum(v['l'].intersection(casas).length for v in vias))
# ninguna tapia ni árbol dentro del paso de una calle o camino
paso_=unary_union([v['l'].buffer(1.75 if v['tipo']=='camino' else 2.1) for v in vias]);prepare(paso_);T2=[]
for t,p in TAP:
  l=LineString(p)
  if l.intersects(paso_):
    for g in lineas(l.difference(paso_)):
      if g.length>2:T2.append([t,[[r2(x),r2(z)] for x,z in g.coords]])
  else:T2.append([t,p])
print('tapias tras abrir paso',len(TAP),len(T2));TAP=T2;n_=len(ARB);ARB=[a for a in ARB if not contains_xy(paso_,a[0],a[1])];print('árboles',n_,len(ARB))
calz=unary_union([v['l'].buffer(v['ancho']/2-.55 if v['tipo']!='carretera' else 4.6) for v in vias])
postes=[];calles={}
for v in vias:
  if v['tipo'] in('calle','asfalto') and v['nombre'] and v['l'].distance(Point(0,20))<330:calles.setdefault(v['nombre'],[]).append(v['l'])
casas=unary_union([q['g'] for q in IT if q['est']!='patio']+[igl]).buffer(.45);libre=hormigon.difference(casas.buffer(.15))
HI=[]
for nom,ls in calles.items():
  m_=linemerge(ls) if len(ls)>1 else ls[0]
  for l in lineas(m_):
    if l.length<22:continue
    nn=max(1,round(l.length/31));ant=None;fila=[]
    for i in range(nn+1):
      d=min(l.length-1,max(1,i*l.length/nn));p=l.interpolate(d);q_=l.interpolate(min(l.length,d+.5));dx,dz=q_.x-p.x,q_.y-p.y;k_=math.hypot(dx,dz) or 1;nx,nz=-dz/k_,dx/k_;best=None
      for s_ in(1,-1):
        for o_ in np.arange(1.7,7,.2):
          x,z=p.x+nx*s_*o_,p.y+nz*s_*o_;c1=contains_xy(casas,x,z)
          if c1:
            o2=o_-.35;
            if o2>1.5 and (best is None or o2<best[0]-.01):best=(o2,s_)
            break
      o2,s_=best or(2.5,1);x,z=p.x+nx*s_*o2,p.y+nz*s_*o2
      if contains_xy(calz,x,z):continue
      if all(math.hypot(x-a[0],z-a[1])>13 for a in postes):fila.append(len(postes));postes.append([r2(x),r2(z),r2(math.atan2(-nx*s_,-nz*s_)),int(rng.random()<.3)])
    for a,b in zip(fila,fila[1:]):HI.append([a,b])
# --- salida
c1=lambda a,b:(r2(-120+a/8.667),r2(-90+b/8.667));c2=lambda a,b:(r2(50+a/8.333),r2(-20+b/8.333));OBJ=[]
for t,p,ru,co in [('coche',c1(1073,603),.15,'#e8e8e6'),('coche',c1(220,1297),2.25,'#39424c'),('coche',c2(537,706),1.0,'#dcdcd8'),('coche',c1(1400,800),.75,'#8c2f2a'),('coche',(-17.5,31.5),2.7,'#3f5a6c'),('coche',c1(1400,345),2.2,'#b9b4a6'),('coche',c2(1010,1640),.75,'#4b5a44'),('banco',(-38.2,38.5),.7,0),('banco',(-20.5,46.5),-1.9,0),('banco',c1(1480,700),-1.2,0),('banco',c1(1120,305),.2,0),('banco',(-29,51),3.1,0),('papelera',(-27,52),0,0)]:
  OBJ.append(dict(tipo=t,x=p[0],z=p[1],rumbo=ru,**({'color':co} if co else {})))
def hueco(o):
  f=casas.buffer(.25)
  for r in np.arange(0,9,.4):
    for t in np.arange(0,6.28,.4):
      x,z=o['x']+math.sin(t)*r,o['z']+math.cos(t)*r;sn,cs=math.sin(o['rumbo']),math.cos(o['rumbo'])
      if not Polygon([(x+cs*a+sn*b,z-sn*a+cs*b) for a,b in((-1,-2.2),(1,-2.2),(1,2.2),(-1,2.2))]).intersects(f):return r2(x),r2(z)
  return o['x'],o['z']
for o in OBJ:
  if o['tipo']=='coche':
    n_=hueco(o)
    if n_!=(o['x'],o['z']):print('coche movido',o['x'],o['z'],n_)
    o['x'],o['z']=n_
vj=[dict(nombre=v['nombre'],tipo=v['tipo'],ancho=v['ancho'],acera=0,carriles=2 if v['tipo']=='carretera' else 1,puntos=[[r2(x),r2(z)] for x,z in v['l'].simplify(.15).coords]) for v in vias]
img=lambda f,t:'data:image/%s;base64,'%t+base64.b64encode(open(TMP+f,'rb').read()).decode()
D=dict(nombre='Val de Santa María',tamano=T,pueblo=True,base=YB,vias=vj,cuerpos=cuerpos,tapias=TAP,postes=postes,hilos=HI)
js=json.dumps(D,ensure_ascii=False,separators=(',',':'))
cab='''// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie un pueblo real reconstruido en 3D?
// Date: 2027-01-01
// DATOS DE VAL DE SANTA MARÍA (Zamora). Generado por fuentes/convertir.py: no editar a mano.
// Calles: © colaboradores de OpenStreetMap (ODbL). Casas y parcelas: Dirección General del Catastro.
// Relieve, ortofoto PNOA y LiDAR: © Instituto Geográfico Nacional / SCNE (CC BY 4.0), obra derivada.
'''
with open(SAL,'w',encoding='utf8') as f:
  f.write(cab+"if (!/mapa=ciudad/.test(location.search)) window.MAPA = (() => {\n'use strict';\nconst bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), i16 = (s, k) => Float32Array.from(new Int16Array(bytes(s).buffer), v => v * k);\nconst M = "+js+';\n')
  f.write("M.relieve = { paso: %d, n: %d, alturas: i16('%s', .01) };\n"%(paso,n,b64((H*100).round().astype('<i2'))))
  f.write("M.lejos = { medio: { paso: 10, n: 401, alturas: i16('%s', .05) }, lejano: { paso: 50, n: 401, alturas: i16('%s', .1) } };\n"%(b64((H5*20).round().astype('<i2')),b64((H25*10).round().astype('<i2'))))
  f.write("M.clases = { n: %d, d: bytes('%s') };\n"%(NC,b64(pack)))
  ar=np.array(ARB);f.write("{ const a = new Int16Array(bytes('%s').buffer), e = ['encina', 'roble', 'chopo']; M.bosque = []; for (let i = 0; i < a.length; i += 4) M.bosque.push({ x: a[i] / 20, z: a[i + 1] / 20, alto: a[i + 2] / 10, especie: e[a[i + 3]] }); }\n"%b64(np.stack([ar[:,0]*20,ar[:,1]*20,ar[:,2]*10,ar[:,3]],1).round().astype('<i2')))
  f.write("M.imagenes = { suelo: '%s', mascara: '%s', media: '%s', lejos: '%s' };\n"%(img('suelo.jpg','jpeg'),img('mascara.png','png'),img('media.jpg','jpeg'),img('lejos.jpg','jpeg')))
  f.write("M.zonas = []; M.edificios = []; M.arboles = []; M.objetos = "+json.dumps(OBJ,separators=(',',':'))+"; M.inicio = { x: -24.5, z: 27, rumbo: 3.55 };\nreturn M;\n})();\n")
print('MB',os.path.getsize(SAL)/1e6,{f:os.path.getsize(TMP+f)//1024 for f in('suelo.jpg','mascara.png','media.jpg','lejos.jpg')},'postes',len(postes),'vias',len(vj),'H',H.min(),H.max())
