# PROTOTYPE - NOT FOR PRODUCTION
# Question: ¿Se puede reconstruir Val de Santa María (Zamora) con datos públicos?
# Date: 2027-01-01
# Descarga datos geográficos públicos del pueblo. Solo usa la biblioteca estándar de Python 3.
# Guarda todo en la subcarpeta "crudo", junto a este archivo. Lo ya descargado no se repite.
import json, math, os, sys, time, urllib.parse, urllib.request
AQUI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(AQUI, 'crudo'); os.makedirs(D, exist_ok=True)
UA = {'User-Agent': 'map-builder/1.0'}; informe = []

def bajar(nombre, url, datos=None, minimo=200, texto_error=(b'ExceptionReport', b'ServiceException')):
    f = os.path.join(D, nombre)
    if os.path.exists(f) and os.path.getsize(f) >= minimo: informe.append((nombre, 'ya estaba', os.path.getsize(f))); return f
    err = ''
    for k in range(3):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, data=datos, headers=UA), timeout=120); b = r.read()
            if any(t in b[:3000] for t in texto_error): err = b[:400].decode('utf8', 'replace'); break
            if len(b) < minimo: err = 'respuesta corta: ' + b[:200].decode('utf8', 'replace'); break
            open(f, 'wb').write(b); informe.append((nombre, 'ok', len(b))); return f
        except Exception as e: err = repr(e)[:300]; time.sleep(3 * (k + 1))
    informe.append((nombre, 'FALLO ' + err, url)); return None

def utm(lat, lon, huso=30):
    a, f, k0 = 6378137.0, 1 / 298.257222101, 0.9996; e2 = f * (2 - f); ep = e2 / (1 - e2); p = math.radians(lat); l = math.radians(lon - (huso * 6 - 183))
    N = a / math.sqrt(1 - e2 * math.sin(p) ** 2); T = math.tan(p) ** 2; C = ep * math.cos(p) ** 2; A = math.cos(p) * l
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * p) - 35 * e2 ** 3 / 3072 * math.sin(6 * p))
    x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120) + 500000
    y = k0 * (M + N * math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720)); return x, y

# 1. Dónde está
g = bajar('lugar.json', 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': 'Val de Santa María, Zamora, España', 'format': 'json', 'limit': 5, 'polygon_geojson': 0}), minimo=20)
lugares = json.load(open(g, encoding='utf8')) if g else []
if len(sys.argv) > 2: lat, lon = float(sys.argv[1]), float(sys.argv[2])
elif lugares: lat, lon = float(lugares[0]['lat']), float(lugares[0]['lon'])
else: print('No encuentro el pueblo. Pasa latitud y longitud como argumentos.'); print(informe); sys.exit(1)
X, Y = utm(lat, lon); X, Y = round(X), round(Y); json.dump({'lat': lat, 'lon': lon, 'x': X, 'y': Y, 'epsg': 25830}, open(os.path.join(D, 'centro.json'), 'w')); print('Centro', lat, lon, X, Y, [q.get('display_name') for q in lugares])

# 2. OpenStreetMap: calles, caminos, arroyos, usos del suelo (1,6 km alrededor)
dy, dx = 1600 / 111200, 1600 / (111320 * math.cos(math.radians(lat)))
bajar('osm.osm', f'https://api.openstreetmap.org/api/0.6/map?bbox={lon-dx:.5f},{lat-dy:.5f},{lon+dx:.5f},{lat+dy:.5f}', minimo=1000)

# 3. Catastro (INSPIRE): edificios, partes con número de plantas, otras construcciones y parcelas, en cuadros de 500 m
for cap, srv, tipo in (('edificio', 'wfsBU', 'BU.BUILDING'), ('parte', 'wfsBU', 'BU.BUILDINGPART'), ('otra', 'wfsBU', 'BU.OTHERCONSTRUCTION'), ('parcela', 'wfsCP', 'CP.CADASTRALPARCEL')):
    for i in range(-2, 2):
        for j in range(-2, 2):
            x0, y0 = X + i * 500, Y + j * 500
            bajar(f'cat_{cap}_{i+2}{j+2}.gml', f'https://ovc.catastro.meh.es/INSPIRE/{srv}.aspx?service=wfs&version=2&request=GetFeature&typenames={tipo}&srsname=EPSG::25830&bbox={x0},{y0},{x0+500},{y0+500}', minimo=100, texto_error=()); time.sleep(0.4)

# 4. Ortofoto PNOA: detalle de 15 cm (1,2 km de lado) y contexto de 1 m (8 km)
def wms(nombre, x0, y0, x1, y1, w, h): bajar(nombre, 'https://www.ign.es/wms-inspire/pnoa-ma?' + urllib.parse.urlencode({'service': 'WMS', 'version': '1.1.1', 'request': 'GetMap', 'layers': 'OI.OrthoimageCoverage', 'styles': '', 'srs': 'EPSG:25830', 'bbox': f'{x0},{y0},{x1},{y1}', 'width': w, 'height': h, 'format': 'image/jpeg'}), minimo=5000)
for i in range(4):
    for j in range(4): x0, y0 = X - 614.4 + i * 307.2, Y - 614.4 + j * 307.2; wms(f'orto_{i}{j}.jpg', x0, y0, x0 + 307.2, y0 + 307.2, 2048, 2048)
wms('orto_media.jpg', X - 2048, Y - 2048, X + 2048, Y + 2048, 4096, 4096); wms('orto_lejos.jpg', X - 8192, Y - 8192, X + 8192, Y + 8192, 4096, 4096)

# 5. Relieve del IGN: malla de 5 m (4 km) y de 25 m (20 km)
def wcs(nombre, cob, r): return bajar(nombre, f'https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&coverageId={cob}&subset=x({X-r},{X+r})&subset=y({Y-r},{Y+r})&format=image/tiff', minimo=5000)
bajar('mdt_capacidades.xml', 'https://servicios.idee.es/wcs-inspire/mdt?service=WCS&request=GetCapabilities', texto_error=())
wcs('mdt05.tif', 'Elevacion25830_5', 2000); wcs('mdt25.tif', 'Elevacion25830_25', 10000)
json.dump(informe, open(os.path.join(D, 'informe.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for q in informe: print(*q)
