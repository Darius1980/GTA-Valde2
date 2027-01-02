# Genera sonidos_grabados.js: grabaciones reales con licencia CC0, recortadas, mezcladas por capas y pasadas a MP3.
# Origen: paquete de npm game-sound-effects 0.2.6 (https://registry.npmjs.org/game-sound-effects/-/game-sound-effects-0.2.6.tgz)
#   Kenney (kenney.nl), autores de OpenGameArt y de Freesound (FSD50K); todo CC0 1.0.
# Uso: python3 sonidos.py carpeta_con_package/public/sounds ../sonidos_grabados.js     Necesita numpy, scipy y ffmpeg.
import base64, json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
RAIZ, SALIDA = sys.argv[1:3]; SR = 32000; az = np.random.default_rng(7)
def lee(n, vel=1.0):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{RAIZ}/{n}.mp3', '-ac', '1', '-ar', str(int(SR / vel)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float)
    return x
def filtro(x, tipo, f): return sosfilt(butter(2, f, tipo, fs=SR, output='sos'), x)
def ataque(x, um=0.04): i = int(np.argmax(np.abs(x) > um * np.abs(x).max())); return x[max(0, i - 32):]
def tramo(x, a, b, e=0.01, s=0.05): # recorte con entrada y salida suaves
    y = x[int(a * SR):int(b * SR)].copy(); n, m = int(e * SR), int(s * SR); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m) ** 1.5; return y
def suma(*c): # (señal, volumen, retraso)
    y = np.zeros(max(int(d * SR) + len(x) for x, _, d in c))
    for x, g, d in c: i = int(d * SR); y[i:i + len(x)] += x * g
    return y
def nivel(x, rms=0.16, pico=0.9): # misma fuerza en los 120 ms más fuertes
    n = int(0.12 * SR); p = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'full').max()); y = x * rms / p; m = np.abs(y).max(); return y if m <= pico else np.tanh(y / pico * 1.1) * pico
S = {}
botas = [ataque(lee(f'rpg-audio/footstep{i:02d}')) for i in range(10)]
# Calle: pisadas grabadas, con talón y punta
for i, b in enumerate(botas): S[f'duro{i}'] = nivel(filtro(b, 'highpass', 55))
# Tierra: la misma bota más apagada, con crujido de grano suelto
for i in range(8):
    c = filtro(ataque(lee(f'impact-sounds/footstep_snow_00{i % 5}', 0.92 + 0.05 * (i % 4))), 'highpass', 900)
    c2 = filtro(ataque(lee(f'impact-sounds/footstep_snow_00{(i + 2) % 5}', 1.2)), 'highpass', 1800)
    S[f'tierra{i}'] = nivel(suma((filtro(botas[i], 'lowpass', 750), 0.8, 0), (c, 1.1, 0.004), (c2, 0.7, 0.07 + 0.01 * (i % 3))), 0.14)
# Hierba: golpe blando y hojas que se aplastan
hojas = [lee(f'opengameart/leaves-{k}') for k in (1, 2, 4, 5)]
for i in range(8):
    h = hojas[i % 4]; d = 0.3; a = 0.08 + (len(h) / SR - d - 0.15) * (0.15 + 0.7 * ((i * 0.37) % 1)); r = filtro(tramo(h, a, a + d, 0.03, 0.2), 'lowpass', 7000); r /= np.sqrt((r ** 2).mean())
    g = ataque(lee(f'impact-sounds/footstep_grass_00{i % 5}')); p = filtro(botas[(i * 3) % 10], 'lowpass', 320)
    S[f'hierba{i}'] = nivel(suma((p, 0.7, 0), (g, 0.25, 0), (r, 0.055, 0)), 0.12)
# Nieve: crujido lento y grave
for i in range(5):
    c = ataque(lee(f'impact-sounds/footstep_snow_00{i}', 0.72)); S[f'nieve{i}'] = nivel(suma((c, 1, 0), (filtro(c, 'highpass', 700), 0.8, 0.05)), 0.13)
# Suelo mojado: se suma a la pisada
sp = [tramo(lee('opengameart/splash-1'), 0.02, 0.2, 0.004, 0.08), tramo(lee('opengameart/splash-2'), 0.0, 0.3, 0.004, 0.2), tramo(lee('opengameart/splash-2'), 0.08, 0.34, 0.02, 0.18)]
for i, x in enumerate(sp): S[f'agua{i}'] = nivel(filtro(x, 'highpass', 700), 0.1)
# Coche: puerta, golpes y chirrido
pu, la = lee('rpg-audio/doorClose_4'), ataque(lee('rpg-audio/metalLatch')); t = np.arange(int(0.22 * SR)) / SR
bajo = np.sin(2 * np.pi * (62 + 50 * np.exp(-t * 40)) * t) * np.exp(-t * 26) * np.minimum(1, t / 0.002)
S['cierra'] = nivel(suma((bajo, 1.0, 0.0), (filtro(tramo(pu, 0.06, 0.4, 0.002, 0.2), 'lowpass', 2600), 0.9, 0), (filtro(la, 'lowpass', 4200), 0.16, 0.012)), 0.26)
S['abre'] = nivel(suma((filtro(la, 'lowpass', 3800), 0.6, 0), (filtro(botas[7], 'lowpass', 900), 0.35, 0.05)), 0.12)
for i, n in enumerate(['opengameart/car_crash-1', 'opengameart/car_crash-2']): S[f'choque{i}'] = nivel(suma((lee(n), 1, 0), (bajo, 0.6, 0.01)), 0.28)
for i in range(3): S[f'golpe{i}'] = nivel(suma((filtro(ataque(lee(f'impact-sounds/impactPlate_heavy_00{i}')), 'lowpass', 3500), 1, 0), (bajo, 0.5, 0)), 0.25)
S['chirrido'] = nivel(tramo(lee('freesound/tire_skid-2'), 0.08, 0.96, 0.005, 0.005), 0.2)
# Campo y tiempo
S['lluvia'] = nivel(tramo(lee('opengameart/rain-1'), 4, 11.5, 0.005, 0.005), 0.2); S['viento'] = nivel(tramo(lee('opengameart/wind-4'), 2, 11, 0.005, 0.005), 0.2)
S['trueno'] = nivel(tramo(lee('opengameart/thunder-1'), 0.3, 4.05, 0.05, 0.6), 0.3); S['grillos'] = nivel(tramo(lee('opengameart/crickets-2'), 0.1, 6.8, 0.005, 0.005), 0.15)
for i, (n, a, b) in enumerate([('bird-2', 0.05, 2.2), ('bird-3', 0.05, 3.4), ('bird-4', 0, 1.7), ('bird-5', 0.4, 2.7), ('bird-1', 0, 4.4)]): S[f'pajaro{i}'] = nivel(filtro(tramo(lee('opengameart/' + n), a, b, 0.02, 0.1), 'highpass', 900), 0.15)
S['gallo'] = nivel(lee('freesound/rooster-1'), 0.15); S['buho'] = nivel(lee('freesound/owl-2'), 0.15)
for i, n in enumerate((2, 3)): S[f'perro{i}'] = nivel(lee(f'opengameart/dog-{n}'), 0.18)
D = {}
for n, x in S.items():
    kb = '40k' if n[:5] in ('vient', 'grill', 'pajar', 'truen', 'buho') else '48k'
    D[n] = base64.b64encode(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', kb, '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], input=x.astype('f4').tobytes(), capture_output=True, check=True).stdout).decode()
with open(SALIDA, 'w') as f:
    f.write('// GRABACIONES (CC0 1.0): Kenney, OpenGameArt y Freesound. Lo genera fuentes/sonidos.py; no editar a mano.\nwindow.GRABADOS = {\n' + ',\n'.join(f'  {n}: {json.dumps(v)}' for n, v in D.items()) + '\n};\n')
print(len(S), 'sonidos', sum(map(len, D.values())) // 1024, 'KB')
