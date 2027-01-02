# PROTOTYPE - NOT FOR PRODUCTION
# Question: ¿Se pueden sacar del Catastro las casas de Villanueva de Valrojo y Otero de Bodas?
# Date: 2027-01-02
# Baja Catastro, foto, relieve y calles de los dos pueblos. Solo usa Python 3, sin instalar nada. Lo ya bajado no se repite.
# Uso: python3 descargar_pueblos.py [carpeta]. Con --urls solo enseña lo que pediría.
import json, math, os, sys, time, urllib.parse, urllib.request
SOLO = '--urls' in sys.argv; arg = [a for a in sys.argv[1:] if a != '--urls']
D = arg[0] if arg else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'crudo', 'pueblos'); CX, CY = 233831, 4650999; informe = []
# zona en metros del juego: x este, z sur (x0, z0, x1, z1)
PUEBLOS = {'villanueva': (-1500, 900, 1000, 2400), 'otero': (4000, 2200, 6000, 4200)}; TODO = (-2000, -2000, 6500, 4600)
if not SOLO: os.makedirs(D, exist_ok=True)

def bajar(nombre, url, minimo=100):
    f = os.path.join(D, nombre)
    if SOLO: print(nombre, url); return
    if os.path.exists(f) and os.path.getsize(f) >= minimo: informe.append((nombre, 'ya estaba')); return
    err = ''
    for k in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-builder/1.0'}), timeout=120).read()
            if len(b) < minimo or b'ServiceException' in b[:3000] or (not nombre.endswith('.gml') and b'ExceptionReport' in b[:3000]): err = b[:300].decode('utf8', 'replace'); break
            open(f, 'wb').write(b); informe.append((nombre, 'ok', len(b))); time.sleep(0.4); return
        except Exception as e: err = repr(e)[:200]; time.sleep(3 * (k + 1))
    informe.append((nombre, 'FALLO', err))

def caja(x0, z0, x1, z1): return CX + x0, CY - z1, CX + x1, CY - z0
def foto(nombre, q, px):
    a, b, c, d = caja(*q)
    bajar(nombre, 'https://www.ign.es/wms-inspire/pnoa-ma?' + urllib.parse.urlencode({'service': 'WMS', 'version': '1.1.1', 'request': 'GetMap', 'layers': 'OI.OrthoimageCoverage', 'styles': '', 'srs': 'EPSG:25830', 'bbox': f'{a},{b},{c},{d}', 'width': round((c - a) / px), 'height': round((d - b) / px), 'format': 'image/jpeg'}), 3000)

for p, (x0, z0, x1, z1) in PUEBLOS.items():
    for x in range(x0, x1, 500):
        for z in range(z0, z1, 500):
            a, b, c, d = caja(x, z, x + 500, z + 500)
            for cap, srv, tipo in (('edificio', 'wfsBU', 'BU.BUILDING'), ('parte', 'wfsBU', 'BU.BUILDINGPART'), ('otra', 'wfsBU', 'BU.OTHERCONSTRUCTION'), ('parcela', 'wfsCP', 'CP.CADASTRALPARCEL')):
                bajar(f'{p}_{cap}_{x}_{z}.gml', f'https://ovc.catastro.meh.es/INSPIRE/{srv}.aspx?service=wfs&version=2&request=GetFeature&typenames={tipo}&srsname=EPSG::25830&bbox={a},{b},{c},{d}')
            foto(f'{p}_foto_{x}_{z}.jpg', (x, z, x + 500, z + 500), 0.25)
for x in range(TODO[0], TODO[2], 1700):
    for z in range(TODO[1], TODO[3], 1650): foto(f'todo_foto_{x}_{z}.jpg', (x, z, x + 1700, z + 1650), 1)
a, b, c, d = caja(*TODO)
bajar('todo_mdt05.tif', f'https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&coverageId=Elevacion25830_5&subset=x({a},{c})&subset=y({b},{d})&format=image/tiff', 5000)
# OSM en grados, con margen de sobra alrededor de la zona (centro 41.96605, -6.21203)
LA, LO = 41.9660505, -6.2120333; gx, gz = 111320 * math.cos(math.radians(LA)), 111200
for i, (x0, z0, x1, z1) in enumerate(((-2300, 800, 2100, 4900), (1900, -2300, 4400, 4900), (4200, -2300, 6800, 4900))):
    bajar(f'todo_osm_{i}.osm', f'https://api.openstreetmap.org/api/0.6/map?bbox={LO+x0/gx:.5f},{LA-z1/gz:.5f},{LO+x1/gx:.5f},{LA-z0/gz:.5f}', 1000)
if not SOLO:
    json.dump(informe, open(os.path.join(D, 'informe.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for q in informe: print(*q)
