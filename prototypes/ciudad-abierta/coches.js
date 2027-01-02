// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// LOS COCHES. Modelo, física y choques. Cada coche aparcado del mapa se puede abrir y conducir.
// En el coche: x = izquierda, y = arriba, z = delante. Medidas en metros.
window.crearCoches = (MAPA, mundo, T, tune, CHEAP) => {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, hacia = (k, dt) => 1 - Math.exp(-k * dt), vuelta = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ESC = CONFIG.escala, { Malla } = mundo, EJE = 1.325, VIA = 0.77, RR = 0.325, grupo = new THREE.Group();
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, BL = [1, 1, 1], NEG = [0.02, 0.02, 0.022], OSC = lin('#2a2624'), CUE = lin('#5a4636'), GRI = lin('#9ca2a5');

  // ---- Modelo
  const suave = (g) => { // normales suavizadas entre caras casi paralelas
    const p = g.attributes.position, n = g.attributes.normal, m = new Map(), o = n.array.slice(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join(); m.has(k) ? m.get(k).push(i) : m.set(k, [i]); }
    for (const l of m.values()) for (const i of l) { let x = 0, y = 0, z = 0; const a = o[i * 3], b = o[i * 3 + 1], c = o[i * 3 + 2]; for (const j of l) { const d = o[j * 3], e = o[j * 3 + 1], f = o[j * 3 + 2]; if (a * d + b * e + c * f > 0.72) { x += d; y += e; z += f; } } const q = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / q, y / q, z / q); } return g; };
  // z, bajo, alto, medio ancho
  const SEC = [[2.17, 0.36, 0.52, 0.56], [2.14, 0.29, 0.62, 0.68], [2.04, 0.24, 0.7, 0.79], [1.75, 0.21, 0.77, 0.86], [1.3, 0.2, 0.84, 0.885], [0.9, 0.2, 0.885, 0.89], [0, 0.2, 0.905, 0.89], [-1.0, 0.2, 0.925, 0.89], [-1.6, 0.21, 0.95, 0.88], [-1.95, 0.25, 0.94, 0.83], [-2.08, 0.31, 0.88, 0.77], [-2.14, 0.4, 0.74, 0.69]];
  const sec = z => { z = clamp(z, -2.14, 2.17); let i = 0; while (i < SEC.length - 2 && z < SEC[i + 1][0]) i++; const a = SEC[i], b = SEC[i + 1], t = (z - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(k => lerp(a[k], b[k], t)); };
  const arco = z => { let y = 0; for (const e of [EJE, -EJE]) { const d = 0.39 * 0.39 - (z - e) ** 2; if (d > 0) y = Math.max(y, RR + Math.sqrt(d)); } return y; };
  const casco = (z, u, l = 1, f = 0) => { // u: 0 bajos .. 5 centro del capó
    const [b0, al, w] = sec(z), b = Math.min(Math.max(b0, arco(z)), al - 0.06), P = [[w * 0.95, b], [w, lerp(b, al, 0.42)], [w * 0.985, lerp(b, al, 0.8)], [w * 0.91, al - 0.012], [w * 0.55, al + 0.012], [0, al + 0.022]], i = clamp(Math.floor(u), 0, 4), t = u - i; return [(lerp(P[i][0], P[i + 1][0], t) + f) * l, lerp(P[i][1], P[i + 1][1], t) + (u > 2.5 ? f : 0), z * (1 + f * 0.35)]; };
  const PU0 = 0.86, PU1 = -0.26, lado = (z, t, l, f = 0) => [(lerp(0.8, 0.6, t) + f) * l, lerp(0.89, 1.395, t) + 0.035 * Math.sin(t * 1.57), z], zA = t => lerp(0.98, 0.22, t), zC = t => lerp(-1.74, -0.98, t);
  const U = [0, 0, 1, 0, 1, 1, 0, 1];
  const modelo = (fino) => {
    const ch = new Malla(), re = new Malla(), vi = new Malla(), lu = new Malla(), fr = new Malla(), pu = [new Malla(), new Malla()], pr = [new Malla(), new Malla()], pv = [new Malla(), new Malla()];
    const paso = fino ? 0.065 : 0.19, zs = []; { const fijos = [2.17, 2.14, 2.04, PU0, PU1, -1.95, -2.08, -2.14, EJE + 0.39, EJE - 0.39, -EJE + 0.39, -EJE - 0.39].sort((a, b) => b - a); for (let i = 0; i < fijos.length - 1; i++) { const n = Math.max(1, Math.round((fijos[i] - fijos[i + 1]) / paso)); for (let k = 0; k < n; k++) zs.push(lerp(fijos[i], fijos[i + 1], k / n)); } zs.push(-2.14); }
    const tira = (M, zs, u0, u1, l, f, col) => { for (let i = 0; i < zs.length - 1; i++) for (let u = u0; u < u1 - 1e-6;) { const v = Math.min(u1, Math.floor(u + 1e-6) + 1), c = casco((zs[i] + zs[i + 1]) / 2, (u + v) / 2, l); M.quad(casco(zs[i], u, l, f), casco(zs[i], v, l, f), casco(zs[i + 1], v, l, f), casco(zs[i + 1], u, l, f), U, [c[0], (c[1] - 0.55) * (u > 2.6 ? 6 : 0.6), c[2] * 0.15], col); u = v; } };
    for (const [l, k] of [[1, 0], [-1, 1]]) {
      tira(ch, zs.filter(z => z >= PU0 - 1e-6), 0, 5, l, 0, BL); tira(ch, zs.filter(z => z <= PU1 + 1e-6), 0, 3, l, 0, BL); tira(ch, zs.filter(z => z <= -1.6), 3, 5, l, 0, BL); // carrocería
      const pz = zs.filter(z => z <= PU0 + 1e-6 && z >= PU1 - 1e-6); tira(pu[k], pz, 0, 3, l, 0, BL); tira(ch, pz, 3, 3.25, l, 0, BL); tira(ch, zs.filter(z => z <= PU1 + 1e-6 && z >= -1.66), 3, 3.25, l, 0, BL);
      // panel interior de la puerta, tirador y espejo
      for (let i = 0; i < pz.length - 1; i++) pr[k].quad(casco(pz[i], 0, l, -0.07), casco(pz[i], 2.9, l, -0.07), casco(pz[i + 1], 2.9, l, -0.07), casco(pz[i + 1], 0, l, -0.07), U, [-l, 0, 0], CUE);
      for (const z of [PU0, PU1]) pr[k].quad(casco(z, 0, l), casco(z, 2.9, l), casco(z, 2.9, l, -0.07), casco(z, 0, l, -0.07), U, [0, 0, z > 0 ? 1 : -1], OSC);
      const m = casco(-0.1, 2.1, l); pr[k].caja(m[0] + 0.012 * l, m[1], -0.1, 0.03, 0.028, 0.18, GRI); const mt = casco(-0.52, 2.1, l); re.caja(mt[0] + 0.012 * l, mt[1], -0.52, 0.03, 0.028, 0.18, GRI);
      pu[k].caja(0.9 * l, 0.93, 0.74, 0.2, 0.13, 0.09, BL); pr[k].caja(0.91 * l, 0.945, 0.693, 0.16, 0.1, 0.006, GRI); pr[k].caja(0.81 * l, 0.9, 0.75, 0.1, 0.05, 0.05, NEG);
      // juntas de puertas
      for (const z of [PU0 + 0.006, PU1 - 0.006, -1.0]) tira(re, [z + 0.006, z - 0.006], z === -1.0 ? 1.5 : 0.1, 3, l, 0.0035, NEG);
      // ventanillas y montantes
      const q = (M, a, b, c, d, f, col, s = 1) => M.quad(lado(...a, l, f), lado(...b, l, f), lado(...c, l, f), lado(...d, l, f), U, [l * s, 0.3, 0], col), VI = [0.05, 0.065, 0.07];
      q(pv[k], [PU0, 0.02], [PU1, 0.02], [PU1, 0.95], [zA(0.95) - 0.06, 0.95], -0.004, VI); for (const [a, b, c, d] of [[PU1 + 0.03, 0, PU1, 0.97], [PU1 + 0.03, 0, PU1, 0.97]].slice(1)) q(pu[k], [a, b], [c, b], [c, d], [a, d], 0.004, NEG);
      q(pu[k], [PU0 + 0.035, 0], [PU0 - 0.02, 0], [zA(0.97) - 0.1, 0.97], [zA(0.97) - 0.05, 0.97], 0.003, NEG);
      q(vi, [PU1 - 0.07, 0.02], [zC(0.02) + 0.3, 0.02], [zC(0.95) + 0.12, 0.95], [PU1 - 0.07, 0.95], -0.004, VI);
      q(ch, [zA(0), 0], [zA(0) - 0.07, 0], [zA(1) - 0.06, 1], [zA(1), 1], 0, BL); q(ch, [PU1, 0], [PU1 - 0.08, 0], [PU1 - 0.08, 1], [PU1, 1], 0, NEG); q(ch, [zC(0) + 0.32, 0], [zC(0), 0], [zC(1), 1], [zC(1) + 0.14, 1], 0, BL);
      q(ch, [zA(0.94), 0.94], [zC(0.94), 0.94], [zC(1), 1], [zA(1), 1], 0.004, BL);
      // faros y pilotos sobre la carrocería
      tira(lu, zs.filter(z => z < 2.16 && z > 1.82), 1.75, 2.85, l, 0.008, [1, 0.96, 0.86]); tira(fr, zs.filter(z => z < -1.88 && z > -2.139), 1.7, 2.9, l, 0.008, [1, 1, 1]);
      // asientos
      for (const z of [-0.5, -1.25]) { const x = 0.36 * l; re.caja(x, 0.45, z, 0.48, 0.72, 0.13, CUE); re.caja(x, 1.19, z - 0.02, 0.24, 0.15, 0.09, CUE); re.caja(x, 0.4, z + 0.28, 0.48, 0.14, 0.5, CUE); }
      // paso de rueda
      for (const e of [EJE, -EJE]) re.caja(0.3 * l, 0.25, e, 0.55, 0.45, 0.72, NEG);
    }
    // frontal, trasera, parrilla, matrículas
    for (const [z, d] of [[2.17, 1], [-2.14, -1]]) { const f = (u, l) => casco(z, u, l); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4]]) ch.quad(f(a, 1), f(a, -1), f(b, -1), f(b, 1), U, [0, 0, d], BL); ch.quad(f(4, 1), f(5, 1), f(4, -1), f(4, -1), U, [0, 0, d], BL); }
    re.caja(0, 0.42, 2.165, 0.82, 0.1, 0.02, NEG); re.caja(0, 0.3, 2.12, 1.2, 0.07, 0.06, NEG); re.caja(0, 0.36, 2.178, 0.5, 0.1, 0.012, [0.8, 0.8, 0.77]); re.caja(0, 0.58, -2.15, 0.5, 0.11, 0.012, [0.8, 0.8, 0.77]); re.caja(0, 0.34, -2.1, 1.3, 0.09, 0.07, NEG);
    // parabrisas, luneta y techo
    const ab = (M, zf, t0, t1, d, col) => { for (let k = 0; k < 6; k++) { const g = (x, t) => { const p = lado(zf(t), t, 1); return [p[0] * 0.985 * x, p[1], p[2] + d * 0.07 * (1 - x * x) * (1 - t * 0.6)]; }, a = -1 + k / 3, b = a + 1 / 3; M.quad(g(a, t0), g(b, t0), g(b, t1), g(a, t1), U, [0, 0.5, d], col); } }; ab(vi, zA, 0, 0.97, 1, [0.05, 0.065, 0.07]); ab(vi, zC, 0.02, 0.97, -1, [0.05, 0.065, 0.07]);
    for (let k = 0; k < 8; k++) for (let j = 0; j < 6; j++) { const g = (a, b) => { const x = -1 + a / 4, z = lerp(zA(1) + 0.02, zC(1) - 0.02, b / 6), y = 1.43 + 0.045 * (1 - x * x) * Math.sin(Math.PI * clamp(b / 6, 0.05, 0.95)); return [x * 0.602, y, z + (b === 0 ? 0.03 * (1 - x * x) : 0)]; }; ch.quad(g(k, j), g(k + 1, j), g(k + 1, j + 1), g(k, j + 1), U, [0, 1, 0], BL); re.quad(...[g(k, j), g(k + 1, j), g(k + 1, j + 1), g(k, j + 1)].map(p => [p[0], p[1] - 0.03, p[2]]), U, [0, -1, 0], lin('#8a857c')); }
    // salpicadero, volante, suelo
    re.caja(0, 0.7, 0.72, 1.5, 0.2, 0.36, OSC); re.caja(0, 0.215, -0.02, 1.66, 0.04, 1.84, OSC); re.caja(0, 0.215, -1.0, 1.36, 0.05, 1.0, OSC); re.caja(0, 0.22, 0.9, 1.66, 0.66, 0.03, OSC); re.caja(0, 0.72, -1.6, 1.5, 0.17, 0.5, OSC); re.caja(0, 1.34, 0.18, 0.2, 0.06, 0.03, NEG);
    const vo = new Malla(); { const n = fino ? 28 : 12, f = (a, r, d) => [Math.sin(a) * r, Math.cos(a) * r, d]; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, O = [[0.197, 0.011], [0.188, 0.018], [0.172, 0.011], [0.172, -0.009], [0.188, -0.016], [0.197, -0.009]]; for (let j = 0; j < 6; j++) { const p = O[j], q = O[(j + 1) % 6], e = (p[0] + q[0]) / 2 - 0.184; vo.quad(f(a, p[0], p[1]), f(b, p[0], p[1]), f(b, q[0], q[1]), f(a, q[0], q[1]), U, [Math.sin(a) * e, Math.cos(a) * e, p[1] + q[1]], NEG); } } vo.caja(0, -0.025, 0.005, 0.35, 0.05, 0.014, OSC); vo.caja(0, -0.18, 0.005, 0.045, 0.17, 0.014, OSC); vo.caja(0, -0.055, -0.005, 0.13, 0.11, 0.035, NEG); vo.caja(0, -0.012, -0.024, 0.03, 0.02, 0.004, GRI); }
    // cuadro de instrumentos, consola y guantera
    re.caja(0.36, 0.88, 0.645, 0.38, 0.13, 0.17, NEG); re.caja(0, 0.72, 0.52, 0.3, 0.17, 0.06, NEG); re.caja(0, 0.8, 0.485, 0.2, 0.07, 0.012, [0.05, 0.08, 0.09]); for (const x of [-0.1, 0.1, -0.62, 0.68]) re.caja(x, 0.825, 0.535, 0.09, 0.045, 0.02, GRI); re.caja(0, 0.3, 0.0, 0.16, 0.24, 0.95, OSC); re.caja(0, 0.54, 0.12, 0.025, 0.13, 0.025, GRI); re.caja(0, 0.655, 0.12, 0.045, 0.05, 0.045, NEG);
    // rueda: +x hacia fuera
    const ru = new Malla(), L = fino ? 28 : 14, R3 = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r]; for (let k = 0; k < L; k++) { const a = k / L * 6.2832, b = (k + 1) / L * 6.2832, m = (a + b) / 2, N = [0, Math.sin(m), Math.cos(m)], radio = (k * 10 / L | 0) % 2 === 0, tr = (r, x, s, y, h, c) => ru.quad(R3(a, r, x), R3(b, r, x), R3(b, s, y), R3(a, s, y), U, h, c); tr(RR, -0.085, RR, 0.085, N, NEG); tr(RR, 0.085, 0.31, 0.105, [1, N[1], N[2]], NEG); tr(0.31, 0.105, 0.225, 0.105, [1, 0, 0], NEG); tr(0.225, 0.105, 0.21, 0.085, [1, -N[1], -N[2]], GRI); tr(0.21, 0.085, 0.07, radio ? 0.09 : 0.02, [1, 0, 0], radio ? GRI : [0.03, 0.03, 0.03]); tr(0.07, 0.09, 0, 0.095, [1, 0, 0], GRI); tr(RR, -0.085, 0, -0.085, [-1, 0, 0], NEG); }
    const G = m => suave(m.geo()); return { ch: G(ch), re: G(re), vi: G(vi), lu: G(lu), fr: G(fr), ru: G(ru), vo: G(vo), pu: pu.map(G), pr: pr.map(G), pv: pv.map(G) };
  };
  const M = o => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), capa = (m, k) => { m.userData.clave = 'co' + k; m.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;'); sh.fragmentShader = `varying vec3 vLoc; float hc(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); } float nc(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hc(i), hc(i + vec3(1, 0, 0)), f.x), mix(hc(i + vec3(0, 1, 0)), hc(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hc(i + vec3(0, 0, 1)), hc(i + vec3(1, 0, 1)), f.x), mix(hc(i + vec3(0, 1, 1)), hc(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n` + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat sucio = smoothstep(${k === 'pintura' ? '.62, .2, vLoc.y' : '-1., -2., 0.'}) * (.25 + .75 * nc(vLoc * vec3(5., 9., 5.))) * .6; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .26, .2), sucio); roughnessFactor = mix(roughnessFactor, .95, sucio);`).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - sucio;\n#endif'); }; return m; }, mats = { ch: capa(CHEAP ? M({ roughness: 0.3, metalness: 0.3, envMapIntensity: 1.25 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1 }), 'pintura'), re: M({ roughness: 0.75 }), vi: M({ roughness: 0.05, metalness: 0.2, envMapIntensity: 1.3, transparent: true, opacity: 0.56, depthWrite: false }), lu: M({ roughness: 0.15, emissive: 0xfff2d8, emissiveIntensity: 0.35 }), fr: new THREE.MeshBasicMaterial({ color: 0xffffff }), ru: M({ roughness: 0.6 }) };
  mats.re.userData.seco = mats.ru.userData.seco = true; // ni nieve ni charcos dentro del coche ni en las ruedas
  mats.vo = mats.re; mats.pu = mats.ch; mats.pr = mats.re; mats.pv = mats.vi;
  const N = Math.max(1, MAPA.objetos.filter(o => o.tipo === 'coche').length), niveles = [true, false].map(f => { const g = modelo(f && !CHEAP), r = {}; const pon = (k, geo, n = N) => { const im = new THREE.InstancedMesh(geo, mats[k], n); im.frustumCulled = false; im.castShadow = k !== 'vi' && k !== 'pv' && k !== 'fr' && k !== 'lu'; im.receiveShadow = k !== 'fr'; im.count = 0; if (['ch', 'pu', 'fr'].includes(k)) im.setColorAt(0, new THREE.Color(1, 1, 1)); if (k === 'vi' || k === 'pv') im.renderOrder = 2; grupo.add(im); return im; }; for (const k of ['ch', 're', 'vi', 'lu', 'fr']) r[k] = pon(k, g[k]); r.ru = pon('ru', g.ru, N * 4); r.vo = pon('vo', g.vo); for (const k of ['pu', 'pr', 'pv']) r[k] = g[k].map(q => pon(k, q)); return r; });

  // ---- Estado
  const lista = MAPA.objetos.filter(o => o.tipo === 'coche').map((o, id) => ({ id, o, color: new THREE.Color(o.color || '#888') }));
  const altura = (x, z) => mundo.suelo(x, z, mundo.relieve(x, z) + 0.2), rueda = (c, k) => { const e = (k < 2 ? EJE : -EJE) * ESC, l = (k % 2 ? -VIA : VIA) * ESC, s = Math.sin(c.rumbo), q = Math.cos(c.rumbo); return [c.x + l * q + e * s, c.z - l * s + e * q]; };
  const apoyar = (c, k) => { const h = [0, 1, 2, 3].map(i => altura(...rueda(c, i))); c.hs = c.hs || h.slice(); c.hs = c.hs.map((v, i) => lerp(v, h[i], k)); const [a, b, d, e] = c.hs; c.suelo = (a + b + d + e) / 4; const ca = Math.atan2(d + e - a - b, 4 * EJE * ESC), al = Math.atan2(a + d - b - e, 4 * VIA * ESC); return [ca, al]; };
  const solidos = c => { for (const s of c.sol || []) mundo.quitar(s); const s = Math.sin(c.rumbo), q = Math.cos(c.rumbo); c.sol = [mundo.solido({ c: mundo.girado(c.x, c.z, 1.78 * ESC, 4.3 * ESC, c.rumbo), y0: c.y, y1: c.y + 0.93 * ESC, coche: c }), mundo.solido({ c: mundo.girado(c.x - s * 0.37 * ESC, c.z - q * 0.37 * ESC, 1.3 * ESC, 1.5 * ESC, c.rumbo), y0: c.y, y1: c.y + 1.45 * ESC, coche: c })]; };
  const foto = c => ({ x: c.x, y: c.y, z: c.z, rumbo: c.rumbo, cab: c.cab, ala: c.ala, cab2: c.cab2, ala2: c.ala2, giroR: c.giroR, dir: c.dir, p0: c.puerta[0], p1: c.puerta[1] });
  const reset = () => { for (const c of lista) { Object.assign(c, { x: c.o.x, z: c.o.z, rumbo: c.o.rumbo, vx: 0, vz: 0, vy: 0, w: 0, dir: 0, giroR: 0, cab2: 0, ala2: 0, vcab: 0, vala: 0, puerta: [0, 0], freno: 0, hs: null, despierto: false, aire: false, derrape: 0, rev: 0 }); [c.cab, c.ala] = apoyar(c, 1); c.y = c.suelo; c.ant = foto(c); c.mat = null; solidos(c); } };

  // ---- Física. ctl: { gas 0..1, freno 0..1, dir -1..1, mano }  o null si no hay nadie dentro
  const golpes = [], suelo = { agarre: 1 }; // lluvia, hielo y nieve quitan agarre
  const paso = (c, ctl, dt) => {
    c.ant = foto(c); const s = Math.sin(c.rumbo), q = Math.cos(c.rumbo); let vf = c.vx * s + c.vz * q, vl = c.vx * q - c.vz * s; const v0 = vf, cl = mundo.clase(c.x, c.z), blando = cl === 'campo' || cl === 'parque', ag = (blando ? 0.58 : 1) * suelo.agarre;
    const k = ctl || { gas: 0, freno: 0, dir: 0, mano: true }, vm = tune.coche_velocidad / 3.6;
    const dmax = lerp(0.74, 0.16, clamp(Math.abs(vf) / 30, 0, 1) ** 0.7) * tune.coche_giro, obj = k.dir * dmax; c.dir += clamp(obj - c.dir, -dt * 4.2, dt * 4.2);
    if (!c.aire) {
      let a = 0; if (k.gas) a += vf < -0.3 ? tune.coche_freno * k.gas : tune.coche_motor * k.gas * ag * Math.max(0, 1 - (vf / vm) ** 2) * (vf < 4 ? 0.8 : 1);
      if (k.freno) a -= vf > 0.3 ? tune.coche_freno * k.freno * (0.55 + 0.45 * ag) : (4.2 * ag + Math.max(0, 9.8 * Math.sin(c.cab))) * k.freno * Math.max(0, 1 + vf / 9); // marcha atrás, también cuesta arriba
      const res = (ctl ? 0.35 : 1.2) + Math.abs(vf) * (blando ? 0.16 : 0.022) + (k.mano ? (ctl ? 4.5 : 5) : 0), cuesta = 9.8 * Math.sin(c.cab); // cab > 0 = morro abajo
      a += cuesta; vf += a * dt; const quieto = !k.gas && !k.freno; vf = Math.abs(vf) <= res * dt + (quieto && Math.abs(cuesta) < 3 && Math.abs(vf) < 0.25 ? 0.3 : 0) ? 0 : vf - Math.sign(vf) * res * dt;
      const desl = k.mano && ctl && Math.abs(vf) > 4, lim = (desl ? 9 : 15.5 * Math.sqrt(tune.coche_giro)) * tune.coche_agarre * ag, tw = vf / (2 * EJE * ESC) * Math.tan(c.dir) * (desl ? 1.5 : 1), wm = desl ? 2.7 : lim / Math.max(1, Math.abs(vf)), wq = clamp(tw, -wm, wm);
      c.w = lerp(c.w, ctl ? wq : 0, hacia(ctl ? 12 : 2.5, dt)); const cede = (desl ? 1.5 : blando ? 3.6 : 9.5) * tune.coche_agarre; vl -= vl * hacia(cede, dt); c.derrape = clamp((Math.abs(vl) - 1.4) / 4, 0, 1) * (blando ? 0.3 : 1);
      c.latA = vf * c.w; c.lonA = (vf - v0) / dt;
    } else { c.derrape = 0; c.latA = c.lonA = 0; }
    c.vx = vf * s + vl * q; c.vz = vf * q - vl * s; c.rumbo = vuelta(c.rumbo + c.w * dt); // la velocidad no gira con el coche: de ahí sale el derrape
    for (let n = 0; n < 2; n++) { c.x += c.vx * dt / 2; c.z += c.vz * dt / 2; choques(c, !!ctl); if (mundo.orilla(c, 0.45)) { c.vx *= 0.9; c.vz *= 0.9; } }
    // Vertical: sigue el suelo y vuela en los cambios de rasante
    const y0 = c.y; const [ca, al] = apoyar(c, hacia(16, dt)); c.vy -= tune.coche_gravedad * dt; c.y += c.vy * dt; if (c.y <= c.suelo) { if (c.aire && c.vy < -4) golpes.push({ x: c.x, z: c.z, f: clamp(-c.vy / 13, 0, 0.8) }), c.vcab += 0.5; c.y = c.suelo; { const sube = (c.y - y0) / dt; c.vy = clamp(sube > 0 ? sube * 0.45 : sube, -12, 3.5); } c.aire = false; } /* la suspensión se come parte del bote */ else c.aire = c.y - c.suelo > 0.16;
    if (!c.aire) { c.cab = lerp(c.cab, ca, hacia(14, dt)); c.ala = lerp(c.ala, al, hacia(14, dt)); }
    // Balanceo de la carrocería
    c.vcab += (clamp(-c.lonA * 0.006, -0.045, 0.06) - c.cab2) * 95 * dt - c.vcab * 11 * dt; c.cab2 = clamp(c.cab2 + c.vcab * dt, -0.08, 0.08); c.vala += (clamp(c.latA * 0.0055, -0.08, 0.08) - c.ala2) * 95 * dt - c.vala * 11 * dt; c.ala2 = clamp(c.ala2 + c.vala * dt, -0.1, 0.1);
    c.vf = vf; c.vl = vl; c.giroR += vf * dt / (RR * ESC) * (k.mano && ctl ? 0.25 : 1); c.freno = ctl && (k.freno && vf > 0.3 || k.mano || k.gas && vf < -0.3) ? 1 : 0;
    solidos(c); if (!ctl && Math.hypot(c.vx, c.vz) < 0.05 && Math.abs(c.w) < 0.02 && !c.aire && Math.abs(c.cab2) < 0.004 && Math.abs(c.ala2) < 0.004) { c.vx = c.vz = c.w = 0; c.despierto = false; c.ant = foto(c); }
  };
  const DIS = [1.3, 0.43, -0.43, -1.3].map(v => v * ESC), RC = 0.86 * ESC;
  const choques = (c) => {
    for (const d of DIS) { const px = c.x + Math.sin(c.rumbo) * d, pz = c.z + Math.cos(c.rumbo) * d;
      for (const o of mundo.alrededor(px, pz)) { if (o.coche === c || c.y + 0.3 >= o.y1 || c.y + 1.4 * ESC < o.y0) continue; if (px < o.x0 - RC || px > o.x1 + RC || pz < o.z0 - RC || pz > o.z1 + RC) continue;
        let nx, nz, pen; if (!o.c) { const dx = px - o.x, dz = pz - o.z, l = Math.hypot(dx, dz); if (l >= o.r + RC || l < 1e-5) continue; nx = dx / l; nz = dz / l; pen = o.r + RC - l; }
        else { let b = null; for (let i = 0; i < o.c.length; i++) { const a = o.c[i], e = o.c[(i + 1) % o.c.length], dx = e[0] - a[0], dz = e[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), qx = a[0] + dx * t, qz = a[1] + dz * t, l = Math.hypot(px - qx, pz - qz); if (!b || l < b.l) { const m = Math.hypot(dx, dz); b = { l, qx, qz, nx: dz / m, nz: -dx / m }; } } const den = mundo.dentro(o.c, px, pz); if (!den && b.l >= RC) continue; if (den || b.l < 1e-5) { nx = b.nx; nz = b.nz; pen = RC + b.l; } else { nx = (px - b.qx) / b.l; nz = (pz - b.qz) / b.l; pen = RC - b.l; } }
        const t = o.coche, rx = -nx * RC + px - c.x, rz = -nz * RC + pz - c.z, wv = (a, x, z) => [a.vx + a.w * z, a.vz - a.w * x], va = wv(c, rx, rz), tx = t ? px - nx * RC - t.x : 0, tz = t ? pz - nz * RC - t.z : 0, vb = t ? wv(t, tx, tz) : [0, 0], vn = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
        const f = t ? 0.5 : 1; c.x += nx * pen * f; c.z += nz * pen * f; if (t) { t.x -= nx * pen * 0.5; t.z -= nz * pen * 0.5; t.despierto = true; solidos(t); }
        if (vn < 0) { const II = 2.1 * ESC * ESC, ca = rz * nx - rx * nz, cb = tz * nx - tx * nz, j = -vn * 1.18 / (1 + ca * ca / II + (t ? 1 + cb * cb / II : 0)); c.vx += nx * j; c.vz += nz * j; c.w = clamp(c.w + ca * j / II, -3.5, 3.5); c.vx *= 0.985; c.vz *= 0.985; if (t) { t.vx -= nx * j; t.vz -= nz * j; t.w = clamp(t.w - cb * j / II, -3.5, 3.5); } if (vn < -1.2) { golpes.push({ x: px, z: pz, f: clamp(-vn / 12, 0.1, 1) }); c.vcab += clamp(-vn * 0.05, 0, 0.5); } } } }
    const L = mundo.ajustar(c.x, c.z, 16); if (L) { if (L[0] !== c.x) { c.x = L[0]; c.vx = 0; } if (L[1] !== c.z) { c.z = L[1]; c.vz = 0; } }
  };
  const mover = (dt, mio, ctl) => { for (const c of lista) if (c === mio) { c.despierto = true; paso(c, ctl, dt); } else if (c.despierto) paso(c, null, dt); };

  // ---- Consulta: coche más próximo y conversión de puntos a las medidas del modelo (sin escalar)
  const local = (c, x, z) => { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.rumbo), q = Math.cos(c.rumbo); return [(dx * q - dz * s) / ESC, (dx * s + dz * q) / ESC]; };
  const cercano = (x, y, z) => { let b = null; for (const c of lista) { if (Math.abs(c.x - x) > 5 || Math.abs(c.z - z) > 5 || Math.abs(c.y - y) > 1.6 || Math.hypot(c.vx, c.vz) > 3) continue; const [a, e] = local(c, x, z), d = Math.hypot(Math.max(0, Math.abs(a) - 0.89), Math.max(0, Math.abs(e - 0.1) - 1.6)); if (d < 1.9 && (!b || d < b.d)) b = { c, d, lado: a >= 0 ? 1 : -1 }; } return b; };

  // ---- Dibujo: detalle completo cerca, modelo ligero lejos
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), Q = new THREE.Quaternion(), UNO = new THREE.Vector3(1, 1, 1), TAM = new THREE.Vector3(ESC, ESC, ESC), ROJO = new THREE.Color(0.28, 0.012, 0.008), VIVO = new THREE.Color(2.2, 0.08, 0.05), mz = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), UNO);
  const matrices = (c, k) => { const a = c.ant, l = (p, q) => lerp(p, q, k), r = a.rumbo + vuelta(c.rumbo - a.rumbo) * k, x = l(a.x, c.x), y = l(a.y, c.y), z = l(a.z, c.z), ch = mz(x, y, z, l(a.cab, c.cab), r, l(a.ala, c.ala)).scale(TAM), cu = ch.clone().multiply(mz(0, 0, 0, l(a.cab2, c.cab2), 0, l(a.ala2, c.ala2))); const gi = l(a.giroR, c.giroR), di = l(a.dir, c.dir), ru = [0, 1, 2, 3].map(i => { const iz = i % 2 ? -1 : 1, del = i < 2, e = del ? EJE : -EJE; return ch.clone().multiply(mz(VIA * iz, RR, e, 0, (del ? di : 0) + (iz < 0 ? Math.PI : 0), 0)).multiply(mz(0, 0, 0, gi * iz, 0, 0)); }); const pu = [l(a.p0, c.puerta[0]), l(a.p1, c.puerta[1])].map((p, i) => p ? cu.clone().multiply(mz((i ? -1 : 1) * 0.87, 0, PU0, 0, (i ? 1 : -1) * p * 1.12, 0)).multiply(mz((i ? 1 : -1) * 0.87, 0, -PU0, 0, 0, 0)) : cu); return { ch, cu, ru, pu, x, y, z, r }; };
  const VOL = [0.36, 0.94, 0.31], VOLX = -0.42, GV = 3.1, CERO = new THREE.Matrix4().makeScale(0, 0, 0); // centro, inclinación y desmultiplicación del volante
  const dibujar = (k, cam, dir, sinCristal) => { for (const n of niveles) { n.nc = 0; }
    for (const c of lista) { if (c.despierto || !c.mat || c.puerta[0] || c.puerta[1] || c.ant.p0 || c.ant.p1) { c.mat = matrices(c, k); c.fijo = !c.despierto; } const m = c.mat; if (!m.vo) m.vo = m.cu.clone().multiply(mz(...VOL, -VOLX, 0, 0)).multiply(mz(0, 0, 0, 0, 0, -lerp(c.ant.dir, c.dir, k) * GV)); const dx = m.x - cam.x, dz = m.z - cam.z, d = Math.hypot(dx, dz); if (d > 45 && dx * dir.x + dz * dir.z < -30) continue; const n = niveles[d < 34 ? 0 : 1], i = n.nc++; const sc = c === sinCristal; for (const q of ['ch', 're', 'vi', 'lu', 'fr']) n[q].setMatrixAt(i, sc && q === 'vi' ? CERO : m.cu); n.vo.setMatrixAt(i, m.vo); for (const q of ['pu', 'pr', 'pv']) for (const e of [0, 1]) n[q][e].setMatrixAt(i, sc && q === 'pv' ? CERO : m.pu[e]); m.ru.forEach((w, j) => n.ru.setMatrixAt(i * 4 + j, w)); n.ch.setColorAt(i, c.color); n.pu[0].setColorAt(i, c.color); n.pu[1].setColorAt(i, c.color); n.fr.setColorAt(i, c.freno ? VIVO : ROJO); }
    for (const n of niveles) for (const q of ['ch', 're', 'vi', 'lu', 'fr', 'vo', 'ru', 'pu', 'pr', 'pv']) for (const im of [].concat(n[q])) { im.count = n.nc * (q === 'ru' ? 4 : 1); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
  return { grupo, lista, reset, mover, cercano, local, dibujar, matrices, golpes, suelo, EJE, VOL, VOLX, GV };
};
