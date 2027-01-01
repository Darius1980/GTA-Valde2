// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// RELIEVE. Ruido de montaña y erosión hidráulica: miles de gotas bajan, arrastran tierra y la depositan.
window.RELIEVE = (() => {
  'use strict';
  const azar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
  const crestas = (x, y, oct) => { let s = 0, a = 0.5, w = 1; for (let k = 0; k < oct; k++) { let n = 1 - Math.abs(ruido(x, y) * 2 - 1); n *= n * w; w = Math.min(1, n * 2); s += n * a; a *= 0.5; const t = x * 1.62 - y * 1.18; y = x * 1.18 + y * 1.62 + 7.3; x = t + 3.1; } return s; };
  // h: alturas n x n con celda en metros; freno(i) 0..1 = cuánto puede erosionarse cada punto
  const erosionar = (h, n, celda, gotas, semilla, freno, fuerza = 1) => {
    const r = azar(semilla), R = 2, br = []; let sw = 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const w = Math.max(0, R + 0.5 - Math.hypot(x, y)); if (w) { br.push([x, y, w]); sw += w; } } br.forEach(b => { b[2] /= sw; });
    for (let g = 0; g < gotas; g++) { let x = R + 1 + r() * (n - 2 * R - 3), y = R + 1 + r() * (n - 2 * R - 3), dx = 0, dy = 0, v = 1, agua = 1, sed = 0;
      for (let p = 0; p < 42; p++) { const i = x | 0, j = y | 0, u = x - i, w = y - j, k = j * n + i, a = h[k], b = h[k + 1], c = h[k + n], d = h[k + n + 1], gx = ((b - a) * (1 - w) + (d - c) * w) / celda, gy = ((c - a) * (1 - u) + (d - b) * u) / celda, alto = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + d * u * w;
        dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy; if (x < R + 1 || y < R + 1 || x > n - R - 3 || y > n - R - 3) break;
        const i2 = x | 0, j2 = y | 0, u2 = x - i2, w2 = y - j2, k2 = j2 * n + i2, alto2 = h[k2] * (1 - u2) * (1 - w2) + h[k2 + 1] * u2 * (1 - w2) + h[k2 + n] * (1 - u2) * w2 + h[k2 + n + 1] * u2 * w2, dh = alto2 - alto, cap = Math.max(-dh / celda, 0.01) * v * agua * 6 * celda * 0.12 * fuerza;
        if (sed > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3; sed -= q; const f = freno ? freno[k] : 1; h[k] += q * (1 - u) * (1 - w) * f; h[k + 1] += q * u * (1 - w) * f; h[k + n] += q * (1 - u) * w * f; h[k + n + 1] += q * u * w * f; }
        else { const q = Math.min((cap - sed) * 0.3, -dh); for (const [bx, by, bw] of br) { const m = (j + by) * n + i + bx; h[m] -= q * bw * (freno ? freno[m] : 1); } sed += q; }
        v = Math.sqrt(Math.max(0, v * v - dh / celda * 4)); agua *= 0.975; } }
    return h; };
  return { azar, ruido, crestas, erosionar };
})();
