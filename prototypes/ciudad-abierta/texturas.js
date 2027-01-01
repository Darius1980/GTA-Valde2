// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// TEXTURAS. Todas se dibujan aquí al arrancar: color, relieve (bump) y brillo. Sin imágenes externas.
window.crearTexturas = (cheap) => {
  'use strict';
  let s = 7;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const tex = (c, color, clampV) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = clampV ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = cheap ? 1 : 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // Ruido de valor que se repite sin costuras
  const ruido = (N, oct) => {
    const out = new Float32Array(N * N); let amp = 1, tot = 0;
    for (const f of oct) {
      const g = new Float32Array(f * f).map(rnd);
      for (let y = 0; y < N; y++) { const v = y / N * f, y0 = v | 0, fy = v - y0, wy = fy * fy * (3 - 2 * fy), y1 = (y0 + 1) % f;
        for (let x = 0; x < N; x++) { const u = x / N * f, x0 = u | 0, fx = u - x0, wx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % f;
          out[y * N + x] += amp * ((g[y0 * f + x0] * (1 - wx) + g[y0 * f + x1] * wx) * (1 - wy) + (g[y1 * f + x0] * (1 - wx) + g[y1 * f + x1] * wx) * wy); } }
      tot += amp; amp *= 0.62;
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
  };
  const N = 512, manchas = ruido(N, [4, 8, 16, 32]), grano = ruido(N, [64, 128, 256]);
  const pintar = (fn) => { const [c, g] = lienzo(N), im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const p = fn(manchas[i], grano[i], i % N, i / N | 0); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return [c, g]; };
  const gris = v => [v, v, v], T = {};
  // Del relieve (claro = alto) salen el mapa de normales y los huecos oscuros (oclusión)
  const normales = (b, k) => { const W = b.width, A = b.height, a = b.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, A).data, [c, g] = lienzo(W, A), im = g.createImageData(W, A), d = im.data; for (let y = 0; y < A; y++) { const u = ((y + A - 1) % A) * W, w = ((y + 1) % A) * W, f = y * W; for (let x = 0; x < W; x++) { const l = (x + W - 1) % W, r = (x + 1) % W, dx = ((a[(u + l) * 4] - a[(u + r) * 4]) + 2 * (a[(f + l) * 4] - a[(f + r) * 4]) + (a[(w + l) * 4] - a[(w + r) * 4])) / 1020 * k, dy = ((a[(w + l) * 4] - a[(u + l) * 4]) + 2 * (a[(w + x) * 4] - a[(u + x) * 4]) + (a[(w + r) * 4] - a[(u + r) * 4])) / 1020 * k, q = 127.5 / Math.sqrt(1 + dx * dx + dy * dy), i = (f + x) * 4; d[i] = 127.5 + dx * q; d[i + 1] = 127.5 + dy * q; d[i + 2] = 127.5 + q; d[i + 3] = 255; } } g.putImageData(im, 0, 0); return tex(c); };
  const huecos = (c, b, k = 0.55) => { const [t, g] = lienzo(b.width, b.height); g.filter = 'blur(7px)'; g.drawImage(b, 0, 0); g.filter = 'none'; const B = g.getImageData(0, 0, b.width, b.height).data, a = b.getContext('2d').getImageData(0, 0, b.width, b.height).data, q = c.getContext('2d'), im = q.getImageData(0, 0, c.width, c.height); for (let i = 0; i < B.length; i += 4) { const f = 1 - Math.max(0, Math.min(0.6, (B[i] - a[i]) / 255 * k * 2)); im.data[i] *= f; im.data[i + 1] *= f; im.data[i + 2] *= f; } q.putImageData(im, 0, 0); };

  // Asfalto
  { const [c, g] = pintar((m, r) => { const v = 80 + (m - 0.5) * 22 + (r - 0.5) * 30 + (rnd() < 0.02 ? 20 : 0); return [v * 1.01, v, v * 0.97]; });
    const [b, h] = pintar((m, r) => gris(128 + (r - 0.5) * 190));
    for (const [q, col] of [[g, 'rgba(22,22,24,.75)'], [h, 'rgba(20,20,20,.9)']]) { s = 99; q.strokeStyle = col; for (let k = 0; k < 7; k++) { q.lineWidth = R(0.8, 2); q.beginPath(); let x = R(0, N), y = R(0, N), a = R(0, 6.3); q.moveTo(x, y); for (let i = 0; i < 26; i++) { a += R(-0.6, 0.6); x += Math.cos(a) * 8; y += Math.sin(a) * 8; q.lineTo(x, y); } q.stroke(); } }
    T.asfalto = { map: tex(c, 1), normalMap: normales(b, 1.1) }; }
  // Acera: losetas de 50 cm (la textura cubre 2 m)
  { const tonos = Array.from({ length: 16 }, () => R(-9, 9)), l = N / 4;
    const junta = (x, y) => Math.min(x % l, y % l) < 3;
    const [c] = pintar((m, r, x, y) => { const v = 158 + tonos[(y / l | 0) * 4 + (x / l | 0)] + (m - 0.5) * 42 + (r - 0.5) * 40 - (junta(x, y) ? 52 : 0); return [v, v * 0.965, v * 0.91]; });
    const [b] = pintar((m, r, x, y) => gris(junta(x, y) ? 40 : 170 + (r - 0.5) * 60)); huecos(c, b, 0.5); T.acera = { map: tex(c, 1), normalMap: normales(b, 1.6) }; }
  T.hormigon = { map: tex(pintar((m, r) => { const v = 166 + (m - 0.5) * 50 + (r - 0.5) * 34; return [v, v * 0.97, v * 0.92]; })[0], 1) };
  T.hierba = { map: tex((() => { const [c, g] = pintar((m, r) => [70 + (m - 0.5) * 50 + (r - 0.5) * 60, 88 + (m - 0.5) * 40 + (r - 0.5) * 66, 38 + (r - 0.5) * 34]); for (let k = 0; k < 5200; k++) { const x = R(0, N), y = R(0, N), v = R(0.55, 1.35); g.strokeStyle = `rgba(${92 * v | 0},${112 * v | 0},${46 * v | 0},.55)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-4, 4), y - R(4, 11)); g.stroke(); } return c; })(), 1) };
  T.tierra = { map: tex(pintar((m, r) => { const v = (m - 0.5) * 60 + (r - 0.5) * 70 + (rnd() < 0.02 ? 40 : 0); return [140 + v, 116 + v, 84 + v * 0.9]; })[0], 1) };
  T.hierba.normalMap = normales(T.hierba.map.image, 2.2);
  T.roca = (() => { const f = (m, r, x, y) => m * 120 + r * 70 + Math.sin(y / N * Math.PI * 16 + m * 22) * 26; return { map: tex(pintar((m, r, x, y) => { const k = f(m, r, x, y) - 95; return [126 + k, 117 + k * 0.96, 104 + k * 0.9]; })[0], 1) }; })();
  T.arena = { map: tex(pintar((m, r, x, y) => { const k = Math.sin(y / N * Math.PI * 28 + m * 12) * 9 + (m - 0.5) * 34 + (r - 0.5) * 30 + (rnd() < 0.01 ? -45 : 0); return [206 + k, 184 + k, 146 + k]; })[0], 1) };
  T.corteza = { map: tex(pintar((m, r, x, y) => { const k = Math.sin(x / N * Math.PI * 24 + m * 9) * 20 + (r - 0.5) * 60 + (m > 0.56 ? 34 : 0); return [124 + k, 110 + k, 90 + k]; })[0], 1) };
  T.teja = (() => { const f = (x, y) => { const u = (x % 32) / 32, v = (y % 64) / 64; return [Math.sin(u * Math.PI), v]; }; const tono = Array.from({ length: 128 }, () => R(-22, 22));
    return { map: tex(pintar((m, r, x, y) => { const [a, v] = f(x, y), k = a * 46 - 30 + tono[(y / 64 | 0) * 16 + (x / 32 | 0)] + (m - 0.5) * 50 + (r - 0.5) * 24 - (v < 0.08 ? 46 : 0); return [166 + k, 92 + k * 0.72, 62 + k * 0.55]; })[0], 1), normalMap: normales(pintar((m, r, x, y) => { const [a, v] = f(x, y); return gris(a * 190 + v * 50); })[0], 2.6) }; })();
  T.grava = { map: tex(pintar((m, r) => { const v = 118 + (m - 0.5) * 50 + (rnd() - 0.5) * 46; return [v, v * 0.97, v * 0.92]; })[0], 1) };

  // Hojas con transparencia
  T.hojas = tex((() => { const [c, g] = lienzo(256); for (let k = 0; k < 150; k++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = R(0.6, 1.25); g.save(); g.translate(x, y); g.rotate(R(0, 6.28)); g.fillStyle = `rgb(${98 * v | 0},${128 * v | 0},${50 * v | 0})`; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -10, 14, 0); g.quadraticCurveTo(0, 10, -13, 0); g.fill(); g.strokeStyle = `rgba(190,200,120,.35)`; g.beginPath(); g.moveTo(-11, 0); g.lineTo(12, 0); g.stroke(); g.restore(); } return c; })(), 1);
  T.aguja = tex((() => { const [c, g] = lienzo(256); for (let k = 0; k < 900; k++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = R(0.5, 1.2); g.strokeStyle = `rgb(${52 * v | 0},${78 * v | 0},${46 * v | 0})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-6, 6), y - R(8, 20)); g.stroke(); } return c; })(), 1);
  // Hoja de palmera y árbol lejano, también con transparencia
  T.palma = tex((() => { const [c, g] = lienzo(128, 512); g.lineCap = 'round'; for (let y = 500; y > 14; y -= 5) { const f = y / 512, w = 58 * Math.sin(Math.PI * Math.min(1, 0.12 + (1 - f) * 0.86) ** 0.7); for (const l of [-1, 1]) { const v = R(0.65, 1.25); g.strokeStyle = `rgb(${88 * v | 0},${112 * v | 0},${48 * v | 0})`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + l * w * 0.6, y - 14, 64 + l * w, y - 22 + R(-4, 12)); g.stroke(); } } g.strokeStyle = '#8c8a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 12); g.stroke(); return c; })(), 1, true);
  T.lejos = tex((() => { const [c, g] = lienzo(256, 256); for (const [ox, an, al] of [[64, 42, 235], [192, 58, 170]]) for (let k = 0; k < 1500; k++) { const f = Math.pow(rnd(), 0.8), y = 250 - f * al, w = an * (ox < 100 ? Math.sin(Math.PI * Math.min(1, 0.12 + f * 0.88)) * 0.62 : Math.sin(Math.PI * Math.min(1, 0.2 + f * 0.8)) ** 0.6), x = ox + R(-w, w), v = R(0.45, 1) * (0.7 + 0.4 * f + (x - ox) / an * 0.2); g.fillStyle = `rgb(${70 * v | 0},${88 * v | 0},${48 * v | 0})`; g.beginPath(); g.ellipse(x, y, R(3, 7), R(3, 9), 0, 0, 7); g.fill(); } return c; })(), 1, true);
  T.brizna = tex((() => { const [c, g] = lienzo(128); for (let k = 0; k < 34; k++) { const x = R(10, 118), v = R(0.7, 1.3), h = R(50, 120), d = R(-20, 20); g.fillStyle = `rgb(${96 * v | 0},${120 * v | 0},${48 * v | 0})`; g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x, 128 - h * 0.6, x + d, 128 - h); g.quadraticCurveTo(x + 3, 128 - h * 0.5, x + 3, 128); g.fill(); } return c; })(), 1, true);

  // ---- Fachadas: 4 vanos x 4 plantas (12 x 12,8 m). Tres lienzos: color, relieve, brillo (G rugosidad, B metal)
  const fachada = (W, Ht, fondo, dibujar) => {
    const [c, g] = lienzo(W, Ht), [b, h] = lienzo(W, Ht), [o, r] = lienzo(W, Ht);
    h.fillStyle = '#808080'; h.fillRect(0, 0, W, Ht); r.fillStyle = 'rgb(0,225,0)'; r.fillRect(0, 0, W, Ht);
    g.fillStyle = fondo; g.fillRect(0, 0, W, Ht);
    const im = g.getImageData(0, 0, W, Ht); for (let i = 0; i < W * Ht; i++) { const x = i % W, y = i / W | 0, k = (manchas[(y & 511) * N + (x & 511)] - 0.5) * 40 + (grano[(y & 511) * N + (x & 511)] - 0.5) * 24; for (let q = 0; q < 3; q++) im.data[i * 4 + q] += k; } g.putImageData(im, 0, 0);
    const caja = (x, y, w, a, col, alto, brillo) => { if (col) { g.fillStyle = col; g.fillRect(x, y, w, a); } if (alto != null) { h.fillStyle = `rgb(${alto},${alto},${alto})`; h.fillRect(x, y, w, a); } if (brillo) { r.fillStyle = brillo; r.fillRect(x, y, w, a); } };
    dibujar(caja, g, h); const rm = tex(o);
    huecos(c, b, 0.9); return { map: tex(c, 1), normalMap: normales(b, 3.4), roughnessMap: rm, metalnessMap: rm };
  };
  const VID = 'rgb(0,28,150)';
  const cristal = (caja, g, x, y, w, a) => { // cristal con interior, cortina o persiana
    caja(x, y, w, a, '#1b2429', 60, VID); const k = rnd();
    const q = g.createLinearGradient(x, y, x + w * 0.4, y + a); q.addColorStop(0, 'rgba(150,170,180,.34)'); q.addColorStop(1, 'rgba(20,26,30,.1)'); g.fillStyle = q; g.fillRect(x, y, w, a);
    if (k < 0.3) { g.fillStyle = 'rgba(222,212,190,.62)'; g.fillRect(x, y, w * 0.24, a); g.fillRect(x + w * 0.76, y, w * 0.24, a); }
    else if (k < 0.62) { const p = a * R(0.18, 0.8); caja(x, y, w, p, '#b9b09c', 96, 'rgb(0,190,0)'); g.fillStyle = 'rgba(70,60,45,.35)'; for (let i = 0; i < p; i += 6) g.fillRect(x, y + i, w, 1.5); }
  };
  const ventana = (caja, g, x, y, w, a, marco, jamba) => {
    caja(x - 9, y - 9, w + 18, a + 18, jamba, 165); caja(x - 14, y + a + 6, w + 28, 9, jamba, 205); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 12, y + a + 15, w + 24, 5);
    caja(x, y, w, a, marco, 84, 'rgb(0,120,0)'); cristal(caja, g, x + 6, y + 6, w / 2 - 9, a - 12); cristal(caja, g, x + w / 2 + 3, y + 6, w / 2 - 9, a - 12);
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x, y, w, 9); g.fillRect(x, y, 5, a);
  };
  const S = 1024, v = S / 4;
  T.ladrillo = fachada(S, S, '#8a4a36', (caja, g, h) => {
    for (let y = 0, f = 0; y < S; y += 8, f++) for (let x = f % 2 ? -11 : 0; x < S; x += 22) { const k = R(-20, 20); g.fillStyle = `rgba(${138 + k | 0},${76 + k * 0.7 | 0},${56 + k * 0.5 | 0},.75)`; g.fillRect(x, y, 20.5, 6.5); h.fillStyle = '#a0a0a0'; h.fillRect(x, y, 20.5, 6.5); }
    for (let j = 0; j < 4; j++) { caja(0, j * v + v - 20, S, 14, '#c9bda6', 190); for (let i = 0; i < 4; i++) ventana(caja, g, i * v + 74, j * v + 46, 108, 150, '#e6e0d2', '#c9bda6'); } });
  T.revoco = fachada(S, S, '#d8c8a8', (caja, g) => { for (let j = 0; j < 4; j++) { caja(0, j * v + v - 12, S, 7, '#eadfc8', 168); for (let i = 0; i < 4; i++) { ventana(caja, g, i * v + 82, j * v + 38, 92, 176, '#5d4a38', '#eee6d4');
    for (const x of [i * v + 30, i * v + 184]) { caja(x, j * v + 38, 42, 176, '#54695f', 175, 'rgb(0,170,0)'); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 6; k < 172; k += 7) g.fillRect(x + 4, j * v + 38 + k, 34, 2.5); } } } });
  T.piedra = fachada(S, S, '#b7ab95', (caja, g, h) => { g.strokeStyle = 'rgba(70,60,45,.4)'; h.strokeStyle = '#484848'; g.lineWidth = h.lineWidth = 2; for (let y = 0, f = 0; y < S; y += 32, f++) for (let x = f % 2 ? -32 : 0; x < S; x += 64) { g.fillStyle = `rgba(${R(150, 215) | 0},${R(140, 200) | 0},${R(120, 180) | 0},.22)`; g.fillRect(x, y, 64, 32); g.strokeRect(x, y, 64, 32); h.strokeRect(x, y, 64, 32); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { ventana(caja, g, i * v + 70, j * v + 50, 116, 152, '#39424a', '#d2c8b4'); caja(i * v + 52, j * v + 26, 152, 16, '#d9d0bd', 215); } });
  T.vidrio = fachada(S, S, '#5c6b73', (caja, g) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const w = S / 8, q = R(0.75, 1.25); caja(i * w, j * v, w, v, `rgb(${44 * q | 0},${66 * q | 0},${78 * q | 0})`, 120, 'rgb(0,22,205)'); caja(i * w, j * v + v - 58, w, 58, `rgb(${60 * q | 0},${74 * q | 0},${82 * q | 0})`, 126, 'rgb(0,70,120)'); caja(i * w, j * v, 7, v, '#a9b0b3', 210, 'rgb(0,90,190)'); caja(i * w, j * v + v - 62, w, 6, '#a9b0b3', 200, 'rgb(0,90,190)'); if (rnd() < 0.3) { g.fillStyle = 'rgba(205,210,205,.2)'; g.fillRect(i * w + 7, j * v, w - 7, R(30, 190)); } } });
  // Planta baja con comercio: 8 locales de 6 m x 4,2 m, en dos filas
  const locales = [['PAN Y BRASA', '#6b2f22'], ['LIBROS ALBA', '#23433b'], ['Café Tornado', '#2a2f3a'], ['FERRETERÍA RUIZ', '#a5762a'], ['FLORES INÉS', '#4b5f3a'], ['ÓPTICA VEGA', '#2f5570'], ['ULTRAMARINOS', '#7a2733'], ['BICIS NORTE', '#35363a']];
  T.local = fachada(2048, S, '#8d8678', (caja, g, h) => locales.forEach(([n, col], k) => { const w = 512, a = 512, x = (k % 4) * w, y = (k / 4 | 0) * a;
    caja(x, y, w, a, null, 150); caja(x + 22, y + 24, w - 44, 76, col, 215, 'rgb(0,120,0)'); g.fillStyle = '#f3ead6'; g.font = `600 ${n.length > 12 ? 40 : 48}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + w / 2, y + 64);
    caja(x + 22, y + 112, w - 44, a - 112, col, 110, 'rgb(0,130,0)');
    caja(x + 36, y + 126, 290, 292, '#20282b', 50, VID); const q = g.createLinearGradient(0, y + 126, 0, y + 418); q.addColorStop(0, 'rgba(255,206,130,.5)'); q.addColorStop(1, 'rgba(60,44,30,.25)'); g.fillStyle = q; g.fillRect(x + 36, y + 126, 290, 292);
    for (let f = 0; f < 3; f++) { g.fillStyle = 'rgba(40,28,18,.8)'; g.fillRect(x + 36, y + 222 + f * 72, 290, 6); for (let u = 44; u < 310; u += 24) { g.fillStyle = `hsla(${R(0, 360) | 0},34%,${R(34, 62) | 0}%,.8)`; const z = R(22, 52); g.fillRect(x + u, y + 222 + f * 72 - z, R(12, 20), z); } }
    caja(x + 178, y + 126, 7, 292, col, 130); caja(x + 348, y + 126, 128, a - 130, '#20282b', 50, VID); g.fillStyle = 'rgba(255,206,130,.24)'; g.fillRect(x + 348, y + 126, 128, a - 130); caja(x + 348, y + 388, 128, 124, col, 110); caja(x + 358, y + 270, 8, 70, '#d9c48a', 220, 'rgb(0,60,220)'); caja(x, y + a - 20, w, 20, '#5d584e', 190); }));
  // Planta baja de portal
  T.portal = fachada(S, 512, '#a89c86', (caja, g) => { for (let y = 0; y < 512; y += 64) caja(0, y, S, 4, 'rgba(60,50,40,.5)', 60); for (let i = 0; i < 4; i++) { const x = i * v; if (i === 1) { caja(x + 46, 90, 164, 422, '#d9cfba', 200); caja(x + 64, 112, 128, 400, '#4a3322', 90, 'rgb(0,110,0)'); for (const [dx, dy] of [[10, 20], [70, 20], [10, 210], [70, 210]]) caja(x + 64 + dx, 112 + dy, 48, 160, '#5d412b', 130); caja(x + 124, 300, 6, 30, '#d9c48a', 220, 'rgb(0,60,220)'); } else { ventana(caja, g, x + 74, 130, 108, 190, '#39332c', '#d9cfba'); g.fillStyle = '#25282a'; for (let k = 0; k < 7; k++) g.fillRect(x + 80 + k * 16, 130, 4, 190); } } caja(0, 462, S, 50, 'rgba(70,64,56,.5)', 190); });
  T.ruido = { manchas, grano, N };
  T.util = { lienzo, tex, normales, huecos };
  return T;
};
