// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se puede corregir el pueblo desde un plano, sin tocar código?
// Date: 2027-01-01
// CAMBIOS DEL PLANO. Convierte el mapa en piezas con nombre fijo y le aplica lo que se haya cambiado
// en el editor (editor.js). Los datos originales no se tocan: un cambio es solo la diferencia.
// { v, fecha, quitados: [id], cambiados: { id: pieza }, nuevos: { id: [clase, pieza] }, relieve: { casilla: cm }, suelo: [[tipo, radio, puntos]] }
window.EDICION = (() => {
  'use strict';
  const CLAVE = 'val-de-santa-maria-cambios', r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dentro = (c, x, z) => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if (c[i][1] > z !== c[j][1] > z && x < (c[j][0] - c[i][0]) * (z - c[i][1]) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
  const aSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const aLinea = (x, z, p) => { if (p.length === 1) return Math.hypot(x - p[0][0], z - p[0][1]); let m = 1e9; for (let i = 1; i < p.length; i++) m = Math.min(m, aSeg(x, z, p[i - 1], p[i])); return m; };
  const semilla = id => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };

  // Lo que en la primera versión estaba escrito a mano en la plaza
  const C = (a, b) => [r2(-120 + a / 8.667), r2(-90 + b / 8.667)];
  const BARANDAS = [[C(752, 1120), C(745, 1203), C(862, 1252)], [C(722, 1135), C(716, 1190), C(655, 1224)], [C(926, 1130), C(926, 1205)]];
  const PLAZA = [['fuentepueblo', -30.6, 40.2, 0.3], ['hito', -30.6, 18.2], ...[[-32.6, 41.5], [-29, 41.3], [-18, 39.8], [-32.8, 47.2], [-14.3, 42.2], [-51.5, 42]].map(p => ['maceta', ...p]), ...[[-37.3, 20, 0.95, 1], [-35.7, 20.3, 0.7, 1], [-39.5, 20.6, 0.6, 1], [-34, 20.1, 0.55, 1], [-43.7, 17.2, 1, 0], [-44.2, 15.6, 1.2, 0], [-43.2, 18.8, 0.8, 0], [-14.8, 34, 1, 0], [-15.6, 31.8, 0.9, 0], [-14.2, 36.3, 1.1, 0]].map(([x, z, e, r]) => [r ? 'rosal' : 'mata', x, z, 0, e]), ...[[-27.4, 38.9], [-34.8, 50.8], [-15.5, 48.6], [-46.5, 38], [-20, 24.5]].map(p => ['farol', ...p]), ...[[49.5, 131.5, 0.62], [51, 132.6, 0.62], [-104.8, 56, 0.2], [64, 9.8, -0.8]].map(p => ['contenedor', ...p])];

  // ---- El mapa como piezas: id -> { k: clase, d: datos }
  const piezas = M => {
    const E = new Map(), pon = (id, k, d) => E.set(id, { id, k, d });
    M.cuerpos.forEach((b, i) => { b.q = M.semillas.c[i]; pon('c' + i, 'casa', b); });
    M.tapias.forEach((t, i) => pon('t' + i, 'tapia', { m: t[0], p: t[1], h: t[2], q: t[3], ...(t[4] ? { hoja: t[4] } : {}) }));
    BARANDAS.forEach((p, i) => pon('v' + i, 'tapia', { m: 'baranda', p, h: 1, q: 1 }));
    M.postes.forEach((p, i) => pon('p' + i, 'poste', { x: p[0], z: p[1], r: p[2], ma: p[3], luz: i % 2 ? 0 : 1 }));
    M.hilos.forEach((h, i) => pon('h' + i, 'cable', { a: 'p' + h[0], b: 'p' + h[1] }));
    M.objetos.forEach((o, i) => pon('o' + i, 'objeto', o)); PLAZA.forEach(([tipo, x, z, rumbo = 0, e], i) => pon('z' + i, 'objeto', { tipo, x, z, rumbo, ...(e ? { e } : {}) }));
    M.bosque.forEach((a, i) => { a.i = i; pon('a' + i, 'arbol', a); });
    // lo que corrigen las capturas (capturas.js); «antes» guarda lo que había, para no perder los cambios del plano
    const q = M.capturas; E.idas = new Map(); if (q) {
      for (const id in q.cambiados) { const e = E.get(id), n = q.cambiados[id]; if (!e) continue; const antes = {}; for (const k in n) antes[k] = e.d[k]; let d = { ...e.d, ...n }; if (e.k === 'casa' && (n.u || n.c) && !n.m) d = medir(d); E.set(id, { id, k: e.k, d, antes: { ...antes, ...(d.m !== e.d.m ? { m: e.d.m, w: e.d.w } : {}) } }); }
      M.bosque.forEach((a, i) => { if (q.corta.some(([c, especies]) => especies.includes(a.especie) && dentro(c, a.x, a.z))) { E.idas.set('a' + i, E.get('a' + i)); E.delete('a' + i); } });
      for (const id of q.quitados) { E.idas.set(id, E.get(id)); E.delete(id); } for (const id in q.nuevos) pon(id, q.nuevos[id][0], q.nuevos[id][1]);
    }
    return E;
  };

  // ---- De dónde salen los cambios: lo guardado en el navegador o cambios.js, lo más reciente
  const valido = c => c && c.v === 1 && typeof c === 'object' ? c : null;
  const leer = () => { let l = null; try { l = valido(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { l = null; } const a = valido(window.CAMBIOS); return !l ? a : !a ? l : l.fecha >= a.fecha ? l : a; };
  const guardar = c => { try { localStorage.setItem(CLAVE, JSON.stringify(c)); return true; } catch (e) { return false; } };
  const mezclar = (E, c) => { if (!c) return E; const m = new Map(E); for (const id of c.quitados || []) m.delete(id); for (const id in c.cambiados || {}) { const e = E.get(id) || E.idas && E.idas.get(id); if (!e) continue; const d = { ...c.cambiados[id] }; if (e.antes) { const movida = e.k === 'casa' && e.antes.c === undefined && JSON.stringify(d.c) !== JSON.stringify(e.d.c), otra = e.k === 'casa' && d.c.length !== e.d.c.length && !('c' in e.antes && JSON.stringify(d.c) === JSON.stringify(e.antes.c)); for (const k in e.antes) if (JSON.stringify(d[k]) === JSON.stringify(e.antes[k]) && !(otra && (k === 'f' || k === 'capas'))) { if (e.d[k] === undefined) delete d[k]; else d[k] = e.d[k]; } m.set(id, { id, k: e.k, d: movida ? medir(d) : d }); } else m.set(id, { id, k: e.k, d }); } for (const id in c.nuevos || {}) m.set(id, { id, k: c.nuevos[id][0], d: c.nuevos[id][1] }); return m; };

  // ---- Casas: medidas que dependen del contorno
  const medir = d => { const [ux, uz] = d.u, U = d.c.map(p => p[0] * ux + p[1] * uz), V = d.c.map(p => -p[0] * uz + p[1] * ux), a = Math.min(...U), b = Math.max(...U), e = Math.min(...V), f = Math.max(...V), u = (a + b) / 2, v = (e + f) / 2; return { ...d, m: [r2(u * ux - v * uz), r2(u * uz + v * ux)], w: [r2(b - a), r2(f - e)] }; };
  const giroDe = c => { let a = 0; c.forEach((p, i) => { const q = c[(i + 1) % c.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? 1 : -1; };
  const fuera = (c, i, d) => { const p = c[i], q = c[(i + 1) % c.length], w = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, s = giroDe(c); return [(p[0] + q[0]) / 2 + (q[1] - p[1]) / w * s * d, (p[1] + q[1]) / 2 - (q[0] - p[0]) / w * s * d, w]; };

  // ---- Aplicar los cambios al mapa antes de construirlo
  const aplicar = (M, c) => {
    const E0 = piezas(M), E = mezclar(E0, c), R = M.relieve, L = M.tamano / 2, H0 = R.alturas;
    const alt = (A, x, z) => { const u = clamp((x + L) / R.paso, 0, R.n - 1.001), v = clamp((z + L) / R.paso, 0, R.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * R.n + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + R.n] * (1 - a) + A[k + R.n + 1] * a) * b; };
    if (c && c.relieve && Object.keys(c.relieve).length) { R.alturas = Float32Array.from(H0); for (const k in c.relieve) R.alturas[k] += c.relieve[k] / 100; }
    // suelo por casillas: dónde crece hierba y por dónde se pisa
    const CL = M.clases, celdas = (x0, z0, x1, z1, f) => { const k = CL.n / M.tamano; for (let j = Math.max(0, Math.floor((z0 + L) * k)); j <= Math.min(CL.n - 1, Math.floor((z1 + L) * k)); j++) for (let i = Math.max(0, Math.floor((x0 + L) * k)); i <= Math.min(CL.n - 1, Math.floor((x1 + L) * k)); i++) { const v = f((i + 0.5) / k - L, (j + 0.5) / k - L); if (v != null) { const q = j * CL.n + i; CL.d[q >> 1] = q & 1 ? CL.d[q >> 1] & 15 | v << 4 : CL.d[q >> 1] & 240 | v; } } };
    const clase = (x, z) => { const k = CL.n / M.tamano, i = Math.floor((x + L) * k), j = Math.floor((z + L) * k), q = j * CL.n + i; return i < 0 || j < 0 || i >= CL.n || j >= CL.n ? 0 : q & 1 ? CL.d[q >> 1] >> 4 : CL.d[q >> 1] & 15; };
    const caja = p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
    const casas = [...E.values()].filter(e => e.k === 'casa'), casas0 = [...E0.values()].filter(e => e.k === 'casa'), tocadas = casas0.filter(e => !E.has(e.id) || E.get(e.id).d !== e.d), nuevas = casas.filter(e => !E0.has(e.id) || E0.get(e.id).d !== e.d);
    for (const e of tocadas) celdas(...caja(e.d.c), (x, z) => dentro(e.d.c, x, z) ? 3 : null);
    const TIPO = { hierba: 0, prado: 1, tierra: 3, hormigon: 4, asfalto: 5 }; M.pintado = [...(M.suelo || []), ...(c && c.suelo || [])]; for (const [t, r, p] of M.pintado) { const b = caja(p); celdas(b[0] - r, b[1] - r, b[2] + r, b[3] + r, (x, z) => aLinea(x, z, p) < r ? TIPO[t] : null); }
    for (const e of casas) if (tocadas.length || nuevas.length || M.pintado.length) celdas(...caja(e.d.c), (x, z) => e.d.e === 'casa' && dentro(e.d.c, x, z) ? 6 : null);
    const pegado = (l, yo, x, z) => l.some(o => o.id !== yo && o.d.e === 'casa' && dentro(o.d.c, x, z));
    M.cuerpos = casas.map(e => { const d = { ...e.d }, c0 = d.c, es = c0.map(p => alt(R.alturas, ...p)), mia = nuevas.includes(e);
      if (mia) { d.y = es.reduce((a, b) => a + b, 0) / es.length; d.b = Math.min(...es); let calle = 0; d.l = c0.map((_, i) => { const [x, z] = fuera(c0, i, 0.35); if (pegado(casas, e.id, x, z)) return 2; const [x2, z2] = fuera(c0, i, 2), k = clase(x2, z2); if (k === 4 || k === 5) { calle = 1; return 1; } return 0; }); if (!calle) { let m = -1, w = 0; d.l.forEach((k, i) => { const l = fuera(c0, i, 0)[2]; if (k !== 2 && l > w) { w = l; m = i; } }); if (m >= 0) d.l[m] = 1; } if (!E0.has(e.id)) d.r = e.id; }
      else { const y0 = c0.reduce((a, p) => a + alt(H0, ...p), 0) / c0.length, dy = es.reduce((a, b) => a + b, 0) / es.length - y0; if (Math.abs(dy) > 0.005 || R.alturas !== H0) { d.y += dy; d.b = Math.min(d.b + dy, ...es); } if (tocadas.length) d.l = d.l.map((k, i) => { if (k !== 2) return k; const [x, z] = fuera(c0, i, 0.35); return pegado(casas0, e.id, x, z) && !pegado(casas, e.id, x, z) ? 1 : 2; }); }
      if (d.q == null) d.q = semilla(e.id); return d; });
    const l = k => [...E.values()].filter(e => e.k === k), po = l('poste'), ip = new Map(po.map((e, i) => [e.id, i]));
    M.tapias = l('tapia').map(({ id, d }) => [d.m, d.p, d.h, d.q == null ? semilla(id) : d.q, d.hoja]);
    M.postes = po.map(({ d }) => [d.x, d.z, d.r || 0, d.ma, d.luz]); M.hilos = l('cable').filter(({ d }) => ip.has(d.a) && ip.has(d.b)).map(({ d }) => [ip.get(d.a), ip.get(d.b)]);
    M.objetos = l('objeto').map(e => ({ rumbo: 0, ...e.d })); M.bosque = l('arbol').map(({ id, d }) => d.i == null ? { ...d, i: 20000 + (semilla(id) >>> 1) % 100000 } : d);
    return M;
  };

  // ---- Suelo pintado: se dibuja sobre la máscara (hormigón, asfalto, tierra) y el color de la ortofoto
  const COLOR = { hierba: [168, 150, 104], prado: [104, 124, 62], tierra: [158, 132, 98], hormigon: [176, 168, 154], asfalto: [120, 118, 114] };
  const pintar = (suelo, mascara, trazos, T) => {
    const lz = im => { const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return [c, g]; }, [cs, gs] = lz(suelo), [cm, gm] = lz(mascara);
    const zona = (c, g, k, p, r, f) => { const n = c.width, e = n / T, x0 = clamp(Math.floor((Math.min(...p.map(q => q[0])) - r + T / 2) * e), 0, n - 1), z0 = clamp(Math.floor((Math.min(...p.map(q => q[1])) - r + T / 2) * e), 0, n - 1), x1 = clamp(Math.ceil((Math.max(...p.map(q => q[0])) + r + T / 2) * e), 1, n), z1 = clamp(Math.ceil((Math.max(...p.map(q => q[1])) + r + T / 2) * e), 1, n); if (x1 <= x0 || z1 <= z0) return; const im = g.getImageData(x0, z0, x1 - x0, z1 - z0), w = x1 - x0; for (let j = 0; j < z1 - z0; j++) for (let i = 0; i < w; i++) f(im.data, (j * w + i) * 4, aLinea((x0 + i + 0.5) / e - T / 2, (z0 + j + 0.5) / e - T / 2, p)); g.putImageData(im, x0, z0); };
    for (const [t, r, p] of trazos) {
      const cod = m => clamp(128 + m * 42, 0, 255);
      zona(cm, gm, 0, p, r + 3.2, (d, q, dist) => { const a = cod(r - dist), b = cod(dist - r); const sube = t === 'hormigon' ? 0 : t === 'asfalto' ? 1 : t === 'tierra' ? 2 : -1; for (let k = 0; k < 3; k++) d[q + k] = k === sube ? Math.max(d[q + k], k === 2 ? Math.min(a, 155) : a) : Math.min(d[q + k], b); });
      zona(cs, gs, 0, p, r + 1, (d, q, dist) => { const a = clamp((r + 0.5 - dist) / 1.2, 0, 1) * 0.85; if (!a) return; const lu = (d[q] + d[q + 1] + d[q + 2]) / 3, n = clamp(0.9 + (lu - 130) / 700 + (((q * 2654435761) >>> 24) / 255 - 0.5) * 0.1, 0.75, 1.15); for (let k = 0; k < 3; k++) d[q + k] = d[q + k] * (1 - a) + COLOR[t][k] * n * a; });
    }
    return { suelo: cs, mascara: cm };
  };
  return { CLAVE, piezas, mezclar, leer, guardar, aplicar, pintar, medir, dentro, aSeg, aLinea, valido, semilla, COLOR, r2 };
})();
if (window.MAPA && MAPA.pueblo && !/[?&]editor=1/.test(location.search)) EDICION.aplicar(MAPA, EDICION.leer());
