// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se reconoce cada casa de Val de Santa María al pasar por delante?
// Date: 2027-01-01
// LO QUE SE VE EN LAS CAPTURAS. Corrige las piezas del mapa (mismos nombres que en el plano: c casa, t tapia,
// p poste...) y añade las que faltaban (k...). Se aplica antes que los cambios hechos en el plano, que mandan.
// Fachadas: f = { lado: [[carpintería, metros desde la izquierda, altura, ancho, alto, extras]] }
// Revestidos: capas = { lado: [[material, color, grosor, [[metros, desde, hasta], ...]]] }, alturas sobre el suelo
window.CAPTURAS = (() => {
  'use strict';
  const r2 = v => Math.round(v * 100) / 100, medir = d => { const [ux, uz] = d.u, U = d.c.map(p => p[0] * ux + p[1] * uz), V = d.c.map(p => -p[0] * uz + p[1] * ux), a = Math.min(...U), b = Math.max(...U), e = Math.min(...V), f = Math.max(...V), u = (a + b) / 2, v = (e + f) / 2; return { ...d, m: [r2(u * ux - v * uz), r2(u * uz + v * ux)], w: [r2(b - a), r2(f - e)] }; };
  const TODO = 99, pared = (m, h, c) => [m, c, 0.05, [[0, 0, h], [TODO, 0, h]]], LAD = { m: 'lad' }, GRA = { m: 'gra' };
  const cambiados = {
    // Plaza, esquina con la C. Era: casa de sillares con huecos de ladrillo y persianas verdes (n.º 5)
    c130: { s: 'silM', t: 'teja2', zoc: 'no', chim: '', h: 5.5, nochim: 1, canal: 'cobre', f: { 4: [['pVerde', 1.75, 0.85, 1, 1.25, { m: 'lad', r: 1 }], ['dVerde', 3.75, 0.5, 0.95, 2.05, { m: 'lad', esc: 3, tejadillo: 1 }], ['pVerde', 5.45, 1, 0.75, 1.1, { m: 'lad', r: 1 }], ['pVerde', 1.75, 3.45, 1, 1.3, { m: 'lad', flor: 1 }], ['pVerde', 3.75, 3.05, 1, 1.7, { m: 'lad', balcon: 1, flor: 1 }], ['pVerde', 5.45, 3.5, 0.75, 1.25, { m: 'lad', flor: 1 }]], 3: [] }, capas: { 4: [['macizo', '#ffffff', 0.03, [[0.9, 4.85, TODO], [6.1, 4.85, TODO]]]] } },
    c131: { s: 'mamp', t: 'chapaC', h: 1.95, k: 0.2, f: { 1: [['dVerde', 2.1, 0, 0.85, 1.75, GRA]] } },
    c129: { s: 'cal', t: 'chapaO', h: 2.75, k: 0.22, zoc: 'beige', antena: 1, f: { 3: [['dReja', 0.85, 0.1, 0.9, 2, { esc: 1 }], ['rBarrote', 3.1, 0.95, 1.05, 1], ['rBarrote', 5.45, 0.95, 1.05, 1]] } },
    c126: { s: 'rojo', zoc: 'no' },
    // Nave vieja frente a la plaza: el hastial mira a la calle y el tejado baja con la cuesta
    c146: { s: 'mampR', t: 'teja', a: 'dos', u: [0.944, 0.33], m: [-5.24, 44], w: [7, 12.6], k: 0.24, h: 3.36, vuelo: 0.15, f: { 0: [], 3: [], 4: [], 5: [['sombra', 1.25, 2.3, 0.5, 0.75]], 6: [], 7: [['sombra', 3.2, 0, 0.8, 1.75]], 8: [] } },
    // Obra junto a la plaza: ladrillo hueco sobre el muro viejo de piedra
    c116: { e: 'casa', s: 'hueco', t: 'teja2', a: 'dos', u: [-0.092, 0.996], k: 0.2, y: -0.93, b: -1.9, h: 3.75, v: 0, vuelo: 0.5, l: [1, 1, 0, 0], f: { 0: [], 1: [['pNaranja', 2.95, 1.45, 0.85, 2, { dintel: 1 }], ['dMarronL', 5.2, 0.12, 0.95, 1.95, { dintel: 1 }]], 2: [], 3: [] }, capas: { 0: [['mamposteria', '#ffffff', 0.13, [[0, 0, 1.9], [3, 0, 2.3], [5, 0, 2], [TODO, 0, 2.25]]]], 1: [['mamposteria', '#ffffff', 0.13, [[0, 0, 2.25], [1.3, 0, 2.35], [1.7, 0, 2.9], [2.3, 0, 3.35], [3.5, 0, 3.5], [4.1, 0, 3.2], [4.7, 0, 2.8], [6, 0, 2.7], [6.5, 0, 3], [TODO, 0, 2.5]]]] } },
    c107: { s: 'mampg', a: 'dos', u: [0.9625, 0.2714], h: 4.3, k: 0.34, nochim: 1, f: { 0: [['dBlanca', 1.5, 0, 1.05, 2.1], ['pBlanca', 4.3, 0.85, 1, 1.15, { m: 'bla' }], ['vVieja', 3.3, 3.5, 0.45, 0.6, GRA]], 1: [['vBlanca', 3.3, 2.9, 0.7, 0.9]] } },
    c106: { s: 'rosaF', zoc: 'no', nochim: 1 }, c105: { s: 'crema', car: 'blanca' },
    // Casa crema con contraventanas rojas en la curva de la C. Abajo
    c111: { s: 'beige', v: 1, u: [-0.1245, 0.9922], k: 0.2, car: 'roja', h: 5, zoc: 'no', chim: 'piedra', f: { 2: [['cRoja', 2.3, 1.9, 0.75, 1.05], ['cRoja', 4.1, 1.9, 0.75, 1.05]] } },
    c110: { s: 'beige', v: 1, car: 'roja', h: 2.95, zoc: 'no', nochim: 1, f: { 1: [], 2: [['cRoja', 1.9, 0.3, 1.7, 2]], 3: [] }, capas: { 1: [pared('chapado', 1.1, '#ffffff')], 2: [pared('chapado', 1.3, '#ffffff')], 3: [pared('chapado', 1.3, '#ffffff')] } },
    c112: { s: 'beige', v: 1, car: 'roja', zoc: 'no', nochim: 1 }, c109: { s: 'beige', zoc: 'no' },
    // C. Abajo hacia el valle: casa de bloque blanco con ventana azul, cobertizo de uralita y cochera blanca
    c69: { s: 'bloqueB', v: 0, h: 4.4, nochim: 1, f: { 0: [['vAzul', 2.5, 2.7, 0.95, 1, { m: 'azu' }]], 1: [], 3: [] } },
    c70: { e: 'casa', s: 'mamp', t: 'ural', a: 'una', u: [0.938, 0.347], k: 0.14, h: 1.7, v: 0, vuelo: 0.35, f: { 0: [], 2: [['sombra', 3.6, 0.1, 3.4, 1.35]], 3: [['sombra', 1.4, 0.8, 0.5, 0.45]] } },
    c38: { s: 'cal', zoc: 'no', h: 2.6, f: { 3: [['gGris', 3, 0.02, 2.5, 2.1]] } },
    // Cruce de la C. Abajo y la C. Valle
    c286: { s: 'verde', t: 'chapaG', a: 'una', u: [1, 0], k: 0.055, h: 2.55, v: 0, zoc: 'no', vuelo: 0.4, f: { 1: [['sombra', 1.7, 0.1, 2.5, 2], ['vVieja', 3.9, 1.5, 1.1, 0.45, { m: 'cha' }], ['pBlanca', 5.9, 0.9, 1, 1.15, { m: 'cha' }], ['dTan', 7.9, 0.05, 1.35, 2.05, { m: 'cha' }]], 2: [], 3: [] }, capas: { 1: [['chapado', '#ffffff', 0.05, [[3.1, 0, 0.8], [TODO, 0, 0.8]]], ['mamposteria', '#ffffff', 0.07, [[9.35, 0, TODO], [TODO, 0, TODO]]]], 2: [['mamposteria', '#ffffff', 0.07, [[0, 0, TODO], [TODO, 0, TODO]]]] } },
    c72: { s: 'mamp', t: 'teja', f: { 0: [], 1: [['dVieja', 1.2, 0, 0.85, 1.75, GRA], ['vVieja', 5.6, 1.4, 0.95, 0.8, { m: 'mad' }]], 2: [], 3: [] } },
    c73: { s: 'rosaF', t: 'teja2', a: 'una', u: [-0.38, 0.925], k: 0.3, h: 2.9, zoc: 'no', f: { 0: [], 2: [], 3: [], 4: [], 5: [] }, capas: { 2: [pared('mamposteria', 2.3, '#ffffff')], 3: [pared('mamposteria', 2.4, '#ffffff')], 4: [pared('mamposteria', 2.5, '#ffffff')] } },
    c82: { s: 'mamp', t: 'teja', a: 'dos', u: [0.838, 0.546], m: [-112.1, 70.3], w: [14, 5.3], k: 0.45, h: 3.7, laja: 1, f: { 2: [['rMadera', 5.35, 0.85, 1.05, 1.25, { dintel: 1 }], ['vVieja', 4.65, 3.3, 0.42, 0.7, GRA], ['vVieja', 1.35, 2, 0.28, 0.45, GRA]], 0: [], 1: [], 3: [] } },
    // C. Valle: nave baja de piedra y la cochera del portón granate
    c84: { a: 'una', u: [1, 0], t: 'teja', h: 2.2, f: { 2: [] } },
    c85: { e: 'casa', s: 'mamp', t: 'teja', a: 'una', u: [0.96, 0.28], k: 0.3, h: 1.75, v: 0, l: [2, 0, 0, 1], f: { 1: [], 2: [], 3: [['sombra', 3.7, 0, 0.8, 1.6, { dintel: 1 }]] } },
    c29: { s: 'mampg', t: 'teja', a: 'dos', h: 2.9, k: 0.34, vuelo: 0.3, vu: { 0: 1 }, f: { 0: [['gChapa', 2.75, 0.02, 1.75, 2.35, { dintel: 1 }], ['bVidrio', 2.95, 2.68, 0.75, 0.5]], 1: [['sombra', 4.7, 1.35, 0.75, 1, { r: 1, m: 'mad' }]], 2: [], 3: [] }, capas: { 1: [['encalado', '#cfc4b2', 0.035, [[2.4, 1.55, TODO], [2.8, 1.35, TODO], [TODO, 1.2, TODO]]]] } },
    // Cruce de la N-631
    c0: { s: 'cal', t: 'teja', a: 'cuatro', k: 0.34, h: 8.5, zoc: 'no', vuelo: 0.6, car: 'blanca', f: { 0: [2.3, 7.1, 11.9].flatMap(a => [['vGaleria', a, 3.5, 3.3, 1.6], ['vGaleria', a, 6.4, 3.3, 1.6], ['vBlanca', a - 0.9, 0.9, 1.1, 1.2], ['vBlanca', a + 0.9, 0.9, 1.1, 1.2]]), 1: [0.95, 3.75, 6.6].map(y => ['vBlanca', 8.2, y, 0.95, 1.3]) } },
    c6: { e: 'casa', s: 'barro', t: 'teja', a: 'una', h: 1.55, k: 0.2, v: 0, f: { 0: [['sombra', 1.2, 0.1, 1.2, 1.2]], 1: [], 2: [], 3: [] } },
    // C. Río y C. Arriba
    c94: { c: [[1.42, -59.38], [-6.1, -56.7], [-3.94, -51.56], [3.94, -50.35], [7.13, -50.47], [9.07, -51.2], [6.33, -56.71], [5.05, -55.91]], s: 'mamp', h: 2.5, chim: 'blanca', antena: 1, f: { 0: [], 1: [['vBlanca', 4.3, 2.75, 0.55, 0.38]], 2: [['vBlanca', 2.6, 0.75, 0.85, 1.15], ['dMarron', 5, 0.05, 0.95, 2.05], ['vBlanca', 7, 0.85, 0.8, 1]] } },
    c97: { s: 'mampg', h: 3.1, k: 0.25, f: { 2: [], 3: [], 4: [] }, capas: { 2: [['encalado', '#bcb2a2', 0.03, [[0, 2, TODO], [3, 1.8, TODO], [TODO, 2.1, TODO]]]], 3: [['encalado', '#bcb2a2', 0.03, [[0, 2.1, TODO], [2, 2.4, TODO], [TODO, 2.2, TODO]]]] } },
    c163: { s: 'crema', zoc: 'no', car: 'blanca', f: { 1: [['pBlanca', 2.6, 0.9, 0.95, 1.25, LAD], ['dBlanca', 4.9, 0.15, 0.95, 2.1, { m: 'lad', esc: 1 }], ['pBlanca', 7, 0.9, 0.95, 1.25, LAD], ['pBlanca', 2.6, 3.5, 0.9, 1.1], ['pBlanca', 4.9, 3.5, 0.9, 1.1], ['pBlanca', 7, 3.5, 0.9, 1.1]] }, capas: { 1: [pared('granito', 2.75, '#fff0dc'), ['macizo', '#ffffff', 0.065, [[1.9, 2.35, 2.95], [7.8, 2.35, 2.95]]]] } },
    c162: { c: [[37.76, -30.56], [42.98, -36.8], [52.06, -48], [48.51, -50.02], [44.48, -45.59], [36.74, -36.43], [33.52, -38.69], [37.6, -45.27], [30.82, -49.57], [30.59, -49.21], [29.35, -42], [29.83, -38.81], [31.04, -36.03], [31.71, -34.98], [33.62, -33.42]], l: [0, 0, 0, 2, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1], s: 'mampg', v: 0, t: 'teja', h: 3.2, f: { 8: [], 9: [['vVieja', 1.35, 1.2, 0.5, 0.65, GRA], ['gGranate', 4.7, 0.02, 2.8, 2.5, { m: 'lad', dintel: 2 }]], 10: [], 11: [], 12: [], 13: [], 14: [] } },
    c161: { f: { 2: [['gRoja', 2.1, 0.02, 1.5, 1.9]] } },
    // Tapias y vallas
    t612: { m: 'seco', h: 1.05, p: [[-57.15, 91.83], [-54.02, 92.98], [-50.89, 94.13], [-49.1, 94.8]] }, t654: { m: 'bloque', h: 0.95, p: [[-47.4, 95.5], [-43.2, 96.14], [-40.42, 96.5], [-38.7, 96.65]] },
    t664: { m: 'malla', h: 1.5 }, t662: { m: 'verja', h: 1.1, p: [[-38.6, 96.65], [-36.6, 96.6], [-34.74, 96.1], [-32.45, 95.2], [-31.89, 94.9]] }, t663: { m: 'verja', h: 1.1 }, t680: { m: 'mamp', h: 1.25 },
    t471: { m: 'mamp', h: 1.1, p: [[-81.1, 89.4], [-85.6, 87.2], [-90.6, 84.7], [-94.2, 82.85]] }, t522: { m: 'mamp', h: 0.95 }, t563: { m: 'mamp', h: 0.95 },
    t428: { m: 'celosia', h: 1.35, p: [[-113.66, 85.81], [-117.2, 85.99], [-120.74, 86.18], [-124.59, 86.9]] }, t460: { m: 'mampg', h: 0.75 },
    t1461: { m: 'seco', h: 1.15 }, t1460: { m: 'seco', h: 1.3 }, t691: { m: 'bloque', h: 1.3, p: [[-4.6, -43.4], [-6.78, -43.2], [-9.72, -42.6], [-13.13, -41.1], [-16.54, -39.69]] },
    t697: { m: 'seco', h: 1.15, p: [[-6.7, -56.2], [-8.3, -55.2], [-7.1, -51.5], [-4.3, -51.1]] },
    // Barandilla de la plaza: sigue el borde de la C. Era
    v2: { p: [[-13.3, 33.2], [-13.3, 36], [-13.3, 40.38], [-13.3, 45], [-13.35, 49.7]] },
    // Postes: los de la carretera van por el lado norte, los de la C. Valle y la C. Abajo donde se ven
    p0: { x: -563.8, z: 52.4, r: 2.9, luz: 1, ma: 0 }, p1: { x: -530.9, z: 59.5 }, p2: { x: -500.4, z: 66.2 }, p3: { x: -470, z: 72.8 }, p4: { x: -439.4, z: 79.5 }, p5: { x: -410.2, z: 83.1 }, p6: { x: -379.7, z: 81.9 }, p7: { x: -348.3, z: 75.6 }, p8: { x: -317, z: 73.5 }, p9: { x: -286.2, z: 74.8 }, p10: { x: -255.1, z: 76.1 }, p11: { x: -224, z: 77.4 }, p12: { x: -193.3, z: 78.7 },
    p61: { x: -155.6, z: 73.3 }, p14: { x: -77.7, z: 90.5, ma: 0, r: 0.4 }, p35: { x: -13.45, z: 55.6, ma: 1 }, p32: { x: -3.4, z: -44.9, r: 3.5 }, h12: { a: 'p13', b: 'k80' },
  };
  const quitados = ['t2', 't215', 't721', 'z15', 'z16', 'z17', 'c108', 't653', 't683', 't684'];
  const casa = d => medir({ r: 'k', e: 'casa', p: 1, n: 1970, v: 0, q: 7, k: 0.3, a: 'una', t: 'teja', ...d });
  const S = (id, s, x, z, rumbo) => [id, ['objeto', { tipo: 'senal', s, x, z, rumbo }]], O = (id, tipo, x, z, rumbo = 0, e = {}) => [id, ['objeto', { tipo, x, z, rumbo, ...e }]], A = (id, especie, x, z, alto) => [id, ['arbol', { especie, x, z, alto }]], Tp = (id, m, h, p, e = {}) => [id, ['tapia', { m, h, p, q: 1, ...e }]], P = (id, x, z, ma, luz, r = 0) => [id, ['poste', { x, z, ma, luz, r }]], H = (id, a, b) => [id, ['cable', { a, b }]];
  const nuevos = Object.fromEntries([
    ['k1', ['casa', casa({ c: [[-19.7, 69.1], [-17.3, 69.8], [-18.5, 74], [-20.9, 73.2]], l: [0, 1, 0, 2], u: [-0.28, 0.96], y: -2.35, b: -2.7, h: 2, s: 'cal', zoc: 'no', k: 0.25, f: { 0: [], 1: [['vVieja', 1.6, 1, 0.8, 0.7]], 2: [] } })]],
    ['k2', ['casa', casa({ c: [[-37, 86], [-34.9, 86.2], [-35.1, 87.8], [-37.2, 87.6]], l: [0, 2, 0, 0], u: [-0.1, 0.995], y: -3.75, b: -3.9, h: 1.7, s: 'beige', t: 'chapaC', zoc: 'no', k: 0.08, f: { 0: [], 2: [], 3: [['sombra', 0.8, 0.05, 0.9, 1.35]] } })]],
    // plátanos y bancos de la plaza
    A('k10', 'platano', -14.9, 35.2, 6.6), A('k11', 'platano', -15, 39.6, 6.9), A('k12', 'platano', -14.9, 44.2, 6.4), A('k13', 'platano', -17.6, 48.4, 6.2), O('k14', 'banco', -14.7, 41.9, 1.57), O('k15', 'banco', -14.7, 37.4, 1.57),
    Tp('k20', 'conten', 1, [[-12.98, 33], [-12.98, 36], [-12.98, 40], [-12.98, 45], [-13.1, 49.95]]), Tp('k21', 'conten', 1, [[-34.3, 48.95], [-28, 51.55], [-21, 54.5]]),
    O('k22', 'pilon', -13.75, 57.55, 1.66), O('k23', 'monton', -13.55, 54.6, 1.66), O('k24', 'rosal', -15.95, 67.6, 0, { e: 1.1 }), O('k25', 'rosal', -15.6, 66.2, 0, { e: 1.3 }), O('k26', 'mata', -16.3, 68.7, 0, { e: 0.8 }), Tp('k27', 'mampg', 0.3, [[-15.9, 69.3], [-15, 65.8]]),
    // C. Abajo
    Tp('k30', 'porton', 1.05, [[-49.1, 94.8], [-47.4, 95.5]], { hoja: 'pRoja' }), Tp('k31', 'mamp', 0.95, [[-52.6, 100.6], [-57, 99.2], [-61.4, 97.9], [-66, 96.4], [-70.2, 95.1]]), A('k32', 'frutal', -37.2, 94.9, 3.6), A('k33', 'frutal', -42, 88, 2.1), O('k34', 'mata', -41, 101.8, 0, { e: 0.9 }), O('k35', 'mata', -36, 105, 0, { e: 1.4 }), O('k36', 'hito', -57.1, 99.2), O('k37', 'hito', -64, 97.05),
    Tp('k40', 'porton', 1.35, [[-94.4, 82.75], [-97.9, 81]], { hoja: 'gMallaV' }), O('k41', 'viga', -93.5, 76.15, -0.327), O('k42', 'contenedor', -100, 74.6, -0.33), P('k80', -95.55, 75.75, 0, 0, 2.8), P('k81', -104.95, 70.35, 0, 0, 2.2), H('k82', 'k80', 'p14'), H('k83', 'k80', 'k81'), H('k84', 'k81', 'p13'), A('k43', 'frutal', -101.5, 96.5, 2.8), A('k44', 'frutal', -104.5, 97, 2.9), A('k45', 'frutal', -101.8, 100.5, 2.7), A('k46', 'frutal', -105, 101, 2.9),
    Tp('k50', 'porton', 1.5, [[-109.9, 86.35], [-113.5, 85.85]], { hoja: 'gMalla' }), O('k51', 'cobertizo', -139.6, 85.6, 0.38), Tp('k52', 'malla', 1.3, [[-143.6, 85.9], [-149.8, 83.6]]), Tp('k53', 'mampg', 1.75, [[-149.8, 83.6], [-150.5, 83.4]]), O('k54', 'mata', -149, 71.5, 0, { e: 1.7 }), O('k55', 'mata', -147, 71, 0, { e: 1.5 }), O('k56', 'mata', -164.5, 73.2, 0, { e: 1.3 }), P('k57', -174, 75.9, 1, 0, 3),
    // salida del pueblo, puente y cruce con la N-631
    S('k60', 'ciervo', -171, 76.4, 1.65), S('k61', 'curvas', -228, 77.2, 1.53), S('k62', 'fin', -222.5, 85.6, 1.53), S('k63', 'ceda', -444, 78.4, 1.35), Tp('k64', 'quitamiedos', 0.75, [[-482, 69.9], [-449.5, 77.2], [-420.5, 82.9], [-404, 83.7]]), Tp('k65', 'quitamiedos', 0.75, [[-482, 78], [-450.3, 85], [-420.8, 90.6], [-404, 91.4]]),
    S('k66', 'destino', -548.5, 54.8, 1.35), S('k67', 'dipu', -553, 62.9, -1.79), S('k68', 'ciervo4', -569.5, 59.8, -1.75), S('k69', 'stop', -579.5, 48.9, 1.55), S('k70', 'flechaD', -588.6, 46.4, -1.85), S('k71', 'flechaI', -580, 60.2, -1.3), P('k72', -566, 62.6, 0, 0, 2.9), H('k73', 'p0', 'k72'),
    O('k74', 'troncos', -527, 76.5, -0.2), O('k75', 'coche', -538, 71.5, 1.3, { color: '#eceae4' }), O('k76', 'marquesina', -597.3, 50, 1.25), Tp('k77', 'seto', 1.7, [[-589.5, 39.8], [-584, 36.3], [-572, 30.2], [-560, 24.6], [-546, 19.4], [-533, 15.6]]),
    ...[[-556, 49], [-553.2, 50.4], [-548, 47], [-541, 50], [-537, 55.5], [-530, 57]].map(([x, z], i) => O('k9' + i, 'mata', x, z, 0, { e: 0.55 })),
    // C. Río
    Tp('k100', 'porton', 1.3, [[-9.9, -56.9], [-6.9, -56.4]], { hoja: 'gVerde' }), ...[[-6.5, -40.6], [-8.6, -39.6], [-10.6, -39.4], [-12.3, -38.2], [-7.6, -38.2]].map(([x, z], i) => A('k10' + (i + 1), 'chopo', x, z, 3.4 + (i % 3) * 0.7)), ...[[-5.6, -42.2], [-9.5, -41.1], [-11.6, -40.3]].map(([x, z], i) => O('k11' + i, 'mata', x, z, 0, { e: 1.9 })),
  ]);
  return { cambiados, quitados, nuevos, medir,
    // la chopera del regato está cortada en las capturas de 2025: se quitan los chopos y las matas del arcén
    corta: [[[[-498, 28], [-398, 28], [-398, 128], [-498, 128]], ['chopo']], [[[-498, 62], [-398, 80], [-398, 95], [-498, 80]], ['mata', 'encina', 'roble']]],
    // plaza en terraza: plano que baja suave hacia el sur, sujeto por el muro de la C. Era
    terrazas: [{ c: [[-33.3, 33], [-13.05, 33], [-13.05, 49.95], [-20.85, 50.15], [-21, 54.35], [-34.15, 48.95], [-33.3, 39.2]], y: z => 0.5 - 0.024 * (z - 33) }],
    suelo: [['hierba', 15, [[-478, 53], [-430, 58]]], ['hierba', 17, [[-476, 106], [-415, 110]]], ['hierba', 7, [[-480, 92], [-440, 97], [-410, 101]]], ['hormigon', 2.6, [[-95.5, 85.6], [-93, 89]]], ['asfalto', 2.55, [[-588, 53.3], [-578.42, 52.83], [-449.53, 81.06], [-420.14, 86.61], [-401.86, 87.4], [-386.22, 87.26], [-344.89, 78.99], [-316.71, 77.35], [-192.98, 82.69], [-177.99, 80.58], [-163.11, 77.81], [-157.14, 77.13], [-149.68, 77.31], [-145.27, 78.02], [-133.82, 81.44], [-125.08, 82.91], [-116.3, 82.13], [-112.14, 80.89]]], ['prado', 0.9, [[-54, 99], [-62, 96.6], [-70, 94]]]],
  };
})();
if (window.MAPA && MAPA.pueblo) { MAPA.capturas = CAPTURAS; MAPA.terrazas = CAPTURAS.terrazas; MAPA.suelo = CAPTURAS.suelo; }
