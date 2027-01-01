// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// EL MAPA. Solo datos, nada de dibujo: cambiar de ciudad es cambiar este archivo.
// Metros; x = este, z = sur, origen en el centro. Es la misma forma que tienen los datos
// geográficos habituales: una rejilla de alturas, ejes de calle y contornos con altura.
//
//   MAPA.tamano      lado del terreno (cuadrado)
//   MAPA.relieve     { paso, n, alturas[n*n] }  rejilla de alturas, fila a fila de norte a sur
//   MAPA.vias        [{ nombre, ancho, acera, carriles, puntos: [[x,z],...] }]
//   MAPA.edificios   [{ contorno: [[x,z],...], altura, estilo, tejado, comercio }]
//   MAPA.zonas       [{ tipo: 'parque'|'urbano', contorno }]
//   MAPA.arboles     [{ x, z, alto, especie }]
//   MAPA.objetos     [{ tipo, x, z, rumbo, color }]   farolas, bancos, coches aparcados...
//   MAPA.mar         { nivel }  altura del agua (sin mar: no se pone)
//   MAPA.inicio      { x, z, rumbo }
if (/mapa=ciudad/.test(location.search)) (() => { // la ciudad inventada sigue en index.html?mapa=ciudad
  'use strict';
  let s = 20270101;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const tamano = 680, paso = 5, n = tamano / paso + 1, medio = tamano / 2;

  // ---- Calles: una retícula irregular y una avenida que sale hacia el mirador
  const X = [-178, -92, 0, 88, 176], Z = [-150, -66, 18, 104, 190];
  const nx = ['Calle del Molino', 'Calle Almendro', 'Avenida del Puerto', 'Calle Cantera', 'Ronda de Levante'];
  const nz = ['Ronda Norte', 'Calle Linares', 'Calle Mayor', 'Calle del Faro', 'Ronda Sur'];
  const ancho = i => i === 2 ? 14 : 8.5, A = 4;
  const vias = [];
  X.forEach((x, i) => { if (i !== 2) vias.push({ nombre: nx[i], ancho: ancho(i), acera: A, carriles: 2, puntos: [[x, Z[0] - 4.25], [x, Z[4] + 4.25]] }); });
  Z.forEach((z, i) => vias.push({ nombre: nz[i], ancho: 8.5, acera: A, carriles: 2, puntos: [[X[0] - 4.25, z], [X[4] + 4.25, z]] }));
  // La avenida sube en curva al norte
  const ctl = [[0, Z[4] + 4.25], [0, -150], [0, -185], [-14, -222], [-50, -248], [-100, -252], [-142, -262], [-166, -292]];
  const pts = [ctl[0], ctl[1]];
  for (let i = 1; i < ctl.length - 1; i++) {
    const p0 = i === 1 ? [0, -115] : ctl[i - 1], p1 = ctl[i], p2 = ctl[i + 1], p3 = ctl[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    for (let k = 1; k <= 8; k++) { const t = k / 8, f = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); pts.push([f(0), f(1)]); }
  }
  vias.push({ nombre: 'Avenida del Puerto', ancho: 14, acera: A, carriles: 4, puntos: pts });

  // ---- Relieve
  const base = (x, z) => {
    const ciudad = 2.6 * Math.sin(x / 95 + 0.6) * Math.cos(z / 110) + 1.8 * Math.sin((x + z) / 140);
    const d = Math.hypot(Math.max(0, Math.abs(x) - 196), Math.max(0, Math.abs(z - 20) - 196));
    const monte = smooth(6, 150, d) * (26 + 15 * Math.sin(x / 61 + 1) * Math.cos(z / 53) + 8 * Math.sin(x / 27 + z / 31));
    const mar = smooth(204, 268, z), h = ciudad + monte * (1 - smooth(120, 215, z) * 0.9); // al sur, playa y mar
    return h * (1 - mar) + (-10.5 - Math.max(0, z - 268) * 0.06) * mar;
  };
  const aEje = (x, z) => { let b = { d: 1e9 }; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < b.d) b = { d, px, pz }; } return b; };
  const alturas = new Array(n * n), freno = new Float32Array(n * n), G = window.RELIEVE, eje = new Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -medio + i * paso, z = -medio + j * paso, k = j * n + i, fuera = Math.hypot(Math.max(0, Math.abs(x) - 192), Math.max(0, -z - 166)), f = smooth(8, 70, fuera) * (1 - smooth(150, 205, z)); freno[k] = f; eje[k] = z < -140 ? aEje(x, z) : null; if (eje[k]) freno[k] *= smooth(14, 40, eje[k].d); alturas[k] = base(x, z) + f * (G.crestas(x / 95 + 9, z / 95 + 4, 4) - 0.35) * 30; }
  G.erosionar(alturas, n, paso, 26000, 5, freno, 0.8); // el agua talla los montes; la ciudad y la carretera no se tocan
  for (let k = 0; k < n * n; k++) { const e = eje[k]; if (e) alturas[k] += (base(e.px, e.pz) - alturas[k]) * (1 - smooth(15, 42, e.d)); alturas[k] = +alturas[k].toFixed(3); }

  // ---- Manzanas
  const edificios = [], arboles = [], objetos = [], zonas = [{ tipo: 'urbano', contorno: [[X[0] - 10, Z[0] - 10], [X[4] + 10, Z[0] - 10], [X[4] + 10, Z[4] + 10], [X[0] - 10, Z[4] + 10]] }];
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const edificio = (x0, z0, x1, z1, tipo) => {
    const cerca = 1 - clamp(Math.hypot((x0 + x1) / 2, (z0 + z1) / 2 - 18) / 210, 0, 1);
    let pl = Math.round(3 + cerca * cerca * 9 + R(-1, 2)), estilo = pick(['ladrillo', 'revoco', 'revoco', 'piedra', 'ladrillo']);
    if (tipo === 'torre') { pl = Math.round(R(16, 23)); estilo = 'vidrio'; }
    if (tipo === 'casa') { pl = 2; estilo = 'revoco'; }
    edificios.push({ contorno: rect(x0, z0, x1, z1), altura: 4.2 + pl * 3.2, estilo, tejado: tipo === 'casa' || (pl < 5 && rnd() < 0.55) ? 'teja' : 'plano', comercio: tipo !== 'casa' && (cerca > 0.35 || rnd() < 0.5), tono: +rnd().toFixed(3) });
  };
  const fila = (a, b, hacer) => { let p = a; while (b - p > 8) { let w = R(12, 21); if (b - p - w < 10) w = b - p; hacer(p, p + w); p += w + (rnd() < 0.14 ? 3.5 : 0); } };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x0 = X[i] + ancho(i) / 2 + A + 0.3, x1 = X[i + 1] - ancho(i + 1) / 2 - A - 0.3, z0 = Z[j] + 4.25 + A + 0.3, z1 = Z[j + 1] - 4.25 - A - 0.3, D = 13.5;
    if (i === 2 && j === 2) { // parque
      zonas.push({ tipo: 'parque', contorno: rect(x0, z0, x1, z1) });
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let k = 0; k < 46; k++) { const x = R(x0 + 3, x1 - 3), z = R(z0 + 3, z1 - 3); if (Math.abs(x - cx) < 3.4 || Math.abs(z - cz) < 3.4 || Math.hypot(x - cx, z - cz) < 11 || arboles.some(t => Math.hypot(t.x - x, t.z - z) < 5)) continue; arboles.push({ x, z, alto: R(7, 12), especie: rnd() < 0.75 ? 'platano' : 'cipres' }); }
      objetos.push({ tipo: 'fuente', x: cx, z: cz, rumbo: 0 });
      for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; objetos.push({ tipo: 'banco', x: cx + Math.sin(a) * 9, z: cz + Math.cos(a) * 9, rumbo: a + Math.PI }); }
      continue;
    }
    if (i === 0 && j === 0 || i === 3 && j === 3 || i === 0 && j === 3) { // casas con jardín
      for (const [zz, s] of [[z0 + 5, 1], [z1 - 5, -1]]) fila(x0 + 3, x1 - 3, (a, b) => { const w = Math.min(b - a - 5, 12), c = (a + b) / 2; edificio(c - w / 2, s > 0 ? zz : zz - 10, c + w / 2, s > 0 ? zz + 10 : zz, 'casa'); arboles.push({ x: b - 1, z: zz + s * R(2, 14), alto: R(4.5, 8), especie: rnd() < 0.5 ? 'platano' : 'cipres' }); });
      zonas.push({ tipo: 'parque', contorno: rect(x0, z0, x1, z1) }); continue;
    }
    const torre = (i === 1 && j === 1) || (i === 2 && j === 1);
    if (torre) { const c = i === 1 ? x1 - 15 : x0 + 15; edificio(c - 14, z1 - 29, c + 14, z1 - 1, 'torre'); if (i === 1) fila(x0, x1 - 32, (a, b) => edificio(a, z1 - D, b, z1)); else fila(x0 + 32, x1, (a, b) => edificio(a, z1 - D, b, z1)); }
    else fila(x0, x1, (a, b) => edificio(a, z1 - D, b, z1));
    fila(x0, x1, (a, b) => edificio(a, z0, b, z0 + D));
    fila(z0 + D + 0.4, z1 - (torre ? 32 : D) - 0.4, (a, b) => edificio(x0, a, x0 + D, b)); fila(z0 + D + 0.4, z1 - (torre ? 32 : D) - 0.4, (a, b) => edificio(x1 - D, a, x1, b));
    for (let k = 0; k < 4; k++) arboles.push({ x: R(x0 + D + 5, x1 - D - 5), z: R(z0 + D + 5, z0 + D + 12), alto: R(5, 8), especie: 'platano' });
  }

  // ---- A lo largo de las calles: árboles, farolas, bancos y coches aparcados
  const cruces = []; for (const x of X) for (const z of Z) cruces.push([x, z]);
  const libre = (x, z, r) => cruces.every(c => Math.abs(c[0] - x) > r || Math.abs(c[1] - z) > r);
  const colores = ['#8d1f1c', '#1c2f4a', '#d9d9d4', '#22252a', '#6f7a80', '#c9a24a', '#2f5a4a', '#e7e4da'];
  const alinear = (x0, z0, x1, z1, w, av) => {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, rumbo = Math.atan2(dx, dz);
    for (const lado of [-1, 1]) {
      const px = -dz * lado, pz = dx * lado, e = w / 2; let k = 0;
      for (let t = 7; t < L; t += 8) {
        const x = x0 + dx * t, z = z0 + dz * t, B = e + 0.9; k++;
        if (!libre(x, z, 12)) continue;
        if (k % 3 === 0) objetos.push({ tipo: 'farola', x: x + px * B, z: z + pz * B, rumbo: Math.atan2(-px, -pz) });
        else if (rnd() < (av ? 0.95 : 0.55)) arboles.push({ x: x + px * (B + 0.25), z: z + pz * (B + 0.25), alto: R(6, av ? 10 : 7.5), especie: 'platano', alcorque: true });
        else if (rnd() < 0.5) objetos.push({ tipo: rnd() < 0.5 ? 'banco' : 'papelera', x: x + px * (B + 0.2), z: z + pz * (B + 0.2), rumbo: Math.atan2(px, pz) });
      }
      for (let t = 15; t < L; t += 6.2) { const x = x0 + dx * t, z = z0 + dz * t; if (libre(x, z, 16) && rnd() < 0.42) objetos.push({ tipo: 'coche', x: x + px * (e - 1.1), z: z + pz * (e - 1.1), rumbo: rumbo + (lado > 0 ? Math.PI : 0), color: pick(colores) }); }
    }
  };
  X.forEach((x, i) => alinear(x, Z[0], x, Z[4], ancho(i), i === 2)); Z.forEach(z => alinear(X[0], z, X[4], z, 8.5, false));
  for (const [x, z] of cruces) if (x > X[0] && x < X[4] && z > Z[0] && z < Z[4]) { const w = (x === 0 ? 7 : 4.25) + 0.7; objetos.push({ tipo: 'semaforo', x: x + w, z: z + 5, rumbo: 0 }, { tipo: 'semaforo', x: x - w, z: z - 5, rumbo: Math.PI }); }

  // ---- Campo y mirador
  for (let k = 0; k < 2600; k++) {
    const x = R(-medio + 6, medio - 6), z = R(-medio + 6, medio - 6);
    if (Math.abs(x) < 200 && z > -172 && z < 212 || z > 192) continue;
    if (aEje(x, z).d < 15 || Math.sin(x / 37) * Math.cos(z / 41) + R(-0.5, 0.5) < 0.05 || Math.hypot(x + 166, z + 296) < 18) continue;
    arboles.push({ x, z, alto: R(5, 11), especie: rnd() < 0.55 ? 'cipres' : 'platano' });
  }
  for (const [x, z] of [[-178, -301], [-170, -306], [-161, -307]]) objetos.push({ tipo: 'banco', x, z, rumbo: 0.4 });
  for (let i = 30; i < pts.length - 1; i += 4) { const [x, z] = pts[i], [a, b] = pts[i + 1], L = Math.hypot(a - x, b - z), px = -(b - z) / L, pz = (a - x) / L; objetos.push({ tipo: 'farola', x: x + px * 7.9, z: z + pz * 7.9, rumbo: Math.atan2(-px, -pz) }); }

  // Paseo marítimo: palmeras y bancos mirando al mar
  for (let x = -172; x < 174; x += 11.5) { if (Math.abs(x) < 6) continue; arboles.push({ x, z: 205 + R(-0.6, 0.6), alto: R(7.5, 10.5), especie: 'palmera' }); if (Math.round(x) % 3 === 0) objetos.push({ tipo: 'banco', x: x + 5, z: 202.6, rumbo: 0 }); }

  window.MAPA = { nombre: 'Mapa genérico', tamano, relieve: { paso, n, alturas }, vias, edificios, zonas, arboles, objetos, mar: { nivel: -5 }, inicio: { x: 9.9, z: 62, rumbo: Math.PI } };
})();
