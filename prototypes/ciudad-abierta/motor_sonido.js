// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Suena a coche de verdad sin descargar grabaciones de motores?
// Date: 2027-01-02
// EL RUIDO DE LOS MOTORES, calculado. Cada explosión de cada cilindro suelta un golpe de gas que rebota en el tubo de escape,
// pasa por el silencioso y hace vibrar el bloque. De ahí salen bucles a varias vueltas, en vacío y con carga; sonido.js los mezcla.
window.FABRICA_MOTORES = () => {
  'use strict';
  const SR = 24000, TAU = Math.PI * 2;
  // cil: cilindros. tubo: metros de escape. sordo: corte del silencioso en Hz. picado: golpeteo del gasóleo.
  // bloque: resonancias [Hz, ancho, fuerza]. vueltas: régimen de cada bucle. marchas: velocidad a tope de cada una, sobre la punta del coche
  const TIPOS = {
    gasolina: { cil: 4, tubo: 2.1, sordo: 620, picado: 0.1, aire: 1, desigual: 0.1, bloque: [[240, 110, 0.8], [560, 240, 0.9], [1150, 420, 0.7], [2300, 800, 0.5]], vueltas: [850, 1500, 2500, 3800, 5600], ralenti: 850, corte: 5900, marchas: [0.24, 0.42, 0.66, 0.95, 1.4], inercia: 9 },
    diesel: { cil: 4, tubo: 2.4, sordo: 480, picado: 0.62, aire: 0.7, desigual: 0.13, bloque: [[190, 80, 0.5], [680, 200, 0.45], [1350, 300, 0.5], [2150, 500, 0.4], [3600, 900, 0.22]], vueltas: [800, 1300, 2000, 2900, 4200], ralenti: 820, corte: 4400, marchas: [0.22, 0.4, 0.64, 0.94, 1.35], inercia: 7 },
    camion: { cil: 6, tubo: 3.4, sordo: 360, picado: 0.5, aire: 1.1, desigual: 0.1, bloque: [[120, 60, 0.7], [430, 140, 0.5], [980, 260, 0.45], [1700, 420, 0.3], [2900, 800, 0.15]], vueltas: [600, 1000, 1500, 2200], ralenti: 600, corte: 2300, marchas: [0.13, 0.22, 0.36, 0.55, 0.8, 1.2], inercia: 4 },
    tractor: { cil: 4, tubo: 1.3, sordo: 700, picado: 0.8, aire: 0.5, desigual: 0.2, bloque: [[150, 60, 0.7], [520, 150, 0.6], [1100, 260, 0.6], [1850, 420, 0.45], [3000, 800, 0.25]], vueltas: [750, 1200, 1700, 2300], ralenti: 800, corte: 2350, marchas: [0.45, 0.8, 1.2], inercia: 3.5 },
  };
  const DE = { compacto: 'gasolina', berlina: 'diesel', monovolumen: 'diesel', todocamino: 'gasolina', pickup: 'diesel', furgoneta: 'diesel', camion: 'camion', tractor: 'tractor' };
  const azarDe = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const reson = (f, bw) => { const r = Math.exp(-Math.PI * bw / SR), a = 2 * r * Math.cos(TAU * f / SR), b = -r * r, g = (1 - r * r) * 0.5; let y1 = 0, y2 = 0, x2 = 0, x1 = 0; return x => { const y = g * (x - x2) + a * y1 + b * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const baja = f => { const k = 1 - Math.exp(-TAU * f / SR); let y = 0; return x => y += k * (x - y); };
  const tubo = (metros, vuelve, corte) => { const n = Math.max(2, Math.round(metros * 2 / 480 * SR)), d = new Float32Array(n), lp = baja(corte); let i = 0; return x => { const y = x + lp(d[i]) * vuelve; d[i] = y; if (++i === n) i = 0; return y; }; };

  // Un bucle de varios ciclos completos. Se calcula dos veces seguidas y se guarda la segunda: así el final enlaza con el principio.
  // Todos empiezan en el mismo punto del ciclo, para poder pasar de uno a otro sin que se note.
  const bucle = (tipo, k, carga) => {
    const T = TIPOS[tipo], rpm = T.vueltas[k], r = azarDe(k * 7919 + carga * 31 + T.cil * 101 + tipo.length), ciclo = 120 / rpm, N = Math.max(8, Math.round(1.25 / ciclo)), L = Math.round(N * ciclo * SR), x = new Float32Array(L), ch = new Float32Array(L), so = new Float32Array(L);
    const alto = (rpm - T.ralenti) / (T.corte - T.ralenti), vivo = 0.75 + 0.25 * alto, sube = 0.00045 + (1 - carga) * 0.0005, cae = Math.min(0.0055, ciclo * 0.085), fuerza = carga ? 1 : 0.42, cada = Array.from({ length: T.cil }, () => [1 + (r() - 0.5) * 2 * T.desigual, (r() - 0.5) * 0.0011]);
    const pon = (a, t, v) => { let p = t * SR; p = ((p % L) + L) % L; const i = Math.floor(p), f = p - i; a[i] += v * (1 - f); a[(i + 1) % L] += v * f; };
    for (let n = 0; n < N; n++) for (let c = 0; c < T.cil; c++) {
      const falla = (carga ? 0.07 : 0.15) * (1.3 - alto), A = fuerza * cada[c][0] * (1 + (r() + r() - 1) * falla * 2), t0 = (n + c / T.cil) * ciclo + cada[c][1] * (1 - alto * 0.6) + (r() - 0.5) * ciclo * 0.006, i0 = Math.floor(t0 * SR) + L, dura = Math.ceil(Math.min(ciclo * 0.5, cae * 7) * SR);
      for (let i = 0; i < dura; i++) { const t = i / SR, e = (1 - Math.exp(-t / sube)) * Math.exp(-t / cae), j = (i0 + i) % L; x[j] += A * (e - 0.34 * Math.exp(-(((t - cae * 3.2) / (cae * 1.3)) ** 2))); so[j] += A * e; }
      const pk = T.picado * (0.75 + 0.5 * r()) * (carga ? 1 : 0.7) * (1.15 - 0.45 * alto), tp = t0 - ciclo * 0.16; pon(ch, tp, pk); for (let q = 0; q < 9; q++) pon(ch, tp + 0.0002 + r() * 0.0016, (r() - 0.5) * pk * 0.9); // la explosión golpea el bloque antes de abrir el escape
      for (let q = 0; q < 2; q++) pon(ch, t0 + ciclo * (0.11 + q * 0.13) + (r() - 0.5) * 0.0008, (0.05 + r() * 0.05) * vivo * (q ? -1 : 1)); // válvulas
    }
    const t1 = tubo(T.tubo, -0.62, 1500 + 1500 * carga), t2 = tubo(T.tubo * 0.31, -0.34, 2600), s1 = baja(T.sordo * (1 + 0.9 * carga + alto * 0.5)), s2 = baja(T.sordo * (1.7 + 1.5 * carga + alto)), blo = T.bloque.map(([f, w, g]) => [reson(f, w), g]), ad = [reson(210, 130), reson(460, 260), reson(1050, 600)], ron = baja(3200), fondo = baja(90), out = new Float32Array(L), ruido = new Float32Array(L), ruido2 = new Float32Array(L);
    for (let i = 0; i < L; i++) { ruido[i] = r() * 2 - 1; ruido2[i] = r() * 2 - 1; }
    let m = 0; for (let v = 0; v < 2; v++) for (let i = 0; i < L; i++) {
      const s = so[i], gas = x[i] + ruido[i] * s * (0.22 + 0.2 * carga), esc = t2(t1(gas)), sal = s2(s1(esc)) + esc * (0.09 + 0.07 * carga); // escape
      const g = ch[i]; let b = 0; for (const [q, a] of blo) b += q(g * 26 + esc * 0.3) * a; // bloque
      const w = ruido2[i] * (0.25 + s * 1.3), in1 = (ad[0](w) * 1.5 + ad[1](w) + ad[2](w) * 0.5) * T.aire * (carga ? 0.75 : 0.16) * (0.5 + alto); // admisión
      const y = sal * 0.95 + b * 0.75 + in1 * 1.1 + ron(ruido2[i]) * 0.012 * (0.5 + alto); m = fondo(y); if (v) out[i] = y - m * 0.72;
    }
    let e = 0, me = 0; for (let i = 0; i < L; i++) me += out[i] / L; for (let i = 0; i < L; i++) { out[i] -= me; e += out[i] * out[i]; } const q = 0.17 / Math.sqrt(e / L); for (let i = 0; i < L; i++) out[i] = Math.tanh(out[i] * q * 1.25) / 1.25; return out;
  };
  // Arranque: el motor eléctrico gira con esfuerzo en cada compresión y, al final, prende
  const arranque = tipo => { const T = TIPOS[tipo], L = Math.round(SR * 0.85), o = new Float32Array(L), r = azarDe(77 + T.cil), a = reson(640, 90), b = reson(1480, 160), c = reson(2700, 380), d = baja(260); let f = 0, g = 0; for (let i = 0; i < L; i++) { const t = i / SR, comp = 0.5 + 0.5 * Math.cos(f), v = Math.min(1, t / 0.07) * (1 - 0.16 * comp); f += TAU * 11.5 * v / SR * (T.cil / 4); g += TAU * 205 * v / SR * (T.cil > 4 ? 0.7 : 1); const q = Math.sin(g) + 0.55 * Math.sin(2 * g + 0.4) + 0.5 * Math.sin(3 * g + 1) + 0.3 * Math.sin(5 * g), n = r() * 2 - 1, e = Math.min(1, t / 0.012) * Math.min(1, (0.85 - t) / 0.12); o[i] = e * (0.10 * q * (0.6 + 0.4 * comp) + a(q + n * 1.2) * 0.5 + b(q + n * 1.5) * 0.5 + c(n) * 0.5 + d(n) * comp * 1.3); } return o; };
  // Grava y tierra bajo las ruedas: granos que saltan, cada uno con su tono
  const grava = () => { const L = SR * 2, o = new Float32Array(L), r = azarDe(5); for (let k = 0; k < 9000; k++) { const i0 = r() * L | 0, f = 500 + r() * r() * 4200, a = (0.05 + r() ** 6) * 0.42, n = (0.0004 + r() * 0.0014) * SR * 5 | 0, c = n / 5, w = TAU * f / SR; for (let i = 0; i < n; i++) o[(i0 + i) % L] += a * (Math.sin(w * i) * 0.6 + (r() * 2 - 1) * 0.7) * Math.exp(-i / c); } return o; };
  const ruido = () => { const L = SR * 3, o = new Float32Array(L), r = azarDe(9); for (let i = 0; i < L; i++) o[i] = r() * 2 - 1; return o; };
  // Claxon de dos tonos
  const claxon = () => { const L = Math.round(SR * 0.5), o = new Float32Array(L), A = [reson(1250, 500), reson(2300, 700), reson(3400, 900)], ca = baja(5200); for (let i = 0; i < L; i++) { const t = i / SR; let s = 0; for (const f of [416, 522]) { const p = (t * f) % 1; s += (p < 0.28 ? 1 : -0.39) + 0.25 * Math.sin(TAU * f * t); } const e = Math.min(1, t / 0.018) * Math.min(1, (0.5 - t) / 0.09); o[i] = ca(s * 0.25 + A[0](s) + A[1](s) * 0.8 + A[2](s) * 0.5) * e * 0.2; } return o; };

  // La caja de cambios: da vueltas y carga a partir de la velocidad. e guarda la marcha; c es el coche, gas de 0 a 1
  const caja = (tipo, e, v, gas, punta, patina, dt) => { const T = TIPOS[tipo], R = T.corte - T.ralenti, n = T.marchas.length, atras = v < -0.3, va = Math.abs(v), de = m => va / (punta * T.marchas[m]) * T.corte;
    if (e.m == null) { e.m = 0; while (e.m < n - 1 && de(e.m) > T.ralenti + R * 0.5) e.m++; e.rpm = Math.max(T.ralenti, de(e.m)); e.cambio = 0; e.carga = 0; e.t = 0; } e.t += dt; e.cambio = Math.max(0, e.cambio - dt);
    if (atras || va < 1) e.m = 0; else if (!e.cambio && !patina) { if (e.m < n - 1 && de(e.m) > T.ralenti + R * (0.42 + 0.34 * gas)) { e.m++; e.cambio = 0.3; } else if (e.m && de(e.m) < T.ralenti + R * (0.1 + 0.16 * gas)) { e.m--; e.cambio = 0.2; } }
    let q = Math.max(T.ralenti, de(e.m)); if (!e.m) q = Math.max(q, T.ralenti + R * 0.26 * gas * (1 - Math.min(1, va / (punta * T.marchas[0])) * 0.5)); q += R * 0.25 * gas * patina; if (gas < 0.05 && va < 0.5) q += Math.sin(e.t * 2.1) * 9 + Math.sin(e.t * 5.3) * 6;
    q = Math.min(q, T.corte); e.rpm += (q - e.rpm) * (1 - Math.exp(-dt * (e.cambio ? T.inercia * 1.1 : q < e.rpm ? T.inercia * 0.9 : T.inercia))); e.carga += ((e.cambio > 0.08 ? 0 : gas) - e.carga) * (1 - Math.exp(-dt * 11)); return e; };
  return { SR, TIPOS, DE, bucle, arranque, grava, ruido, claxon, caja };
};
window.MOTORES = window.FABRICA_MOTORES();
