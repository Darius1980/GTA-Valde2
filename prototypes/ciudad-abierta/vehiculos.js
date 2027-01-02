// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se reconocen de un vistazo los vehículos que se ven por la zona?
// Date: 2027-01-02
// LOS MODELOS. Cada tipo es una lista de medidas; con ellas se levanta la carrocería, el interior y las ruedas.
// Diseños propios, en el estilo de lo que se ve por Zamora: sin logotipos ni modelos de ninguna marca.
// En el coche: x = izquierda, y = arriba, z = delante, origen en el suelo entre los dos ejes. Medidas en metros reales.
window.VEHICULOS = (() => {
  'use strict';
  // SEC: cortes de la carrocería [z, bajo, alto, medio ancho], de delante a atrás. A y C: base y techo del parabrisas y de la luneta.
  // YB, YT, W0, W1: altura y medio ancho de las ventanillas, abajo y arriba. cab: desplazamiento del puesto de conducción.
  // motor, freno, vmax y giro multiplican a los valores de config.js. masa: 1 = un turismo.
  const COL = { claros: ['#e9e9e6', '#e9e9e6', '#dcdcd8', '#b4b8ba', '#8d9396'], oscuros: ['#2b2f33', '#4a5056', '#1d2730'], vivos: ['#8c2f2a', '#27466e', '#3f5a6c', '#a33a24', '#5b6a4a'] }, normal = [...COL.claros, ...COL.claros, ...COL.oscuros, ...COL.vivos];
  const TIPOS = {
    compacto: { nombre: 'al coche', EJE: 1.325, VIA: [0.77, 0.77], RR: [0.325, 0.325], YB: 0.89, YT: 1.395, W0: 0.8, W1: 0.6, A: [0.98, 0.22], C: [-1.74, -0.98], W: 0.89, colores: normal,
      SEC: [[2.17, 0.36, 0.52, 0.56], [2.14, 0.29, 0.62, 0.68], [2.04, 0.24, 0.7, 0.79], [1.75, 0.21, 0.77, 0.86], [1.3, 0.2, 0.84, 0.885], [0.9, 0.2, 0.885, 0.89], [0, 0.2, 0.905, 0.89], [-1.0, 0.2, 0.925, 0.89], [-1.6, 0.21, 0.95, 0.88], [-1.95, 0.25, 0.94, 0.83], [-2.08, 0.31, 0.88, 0.77], [-2.14, 0.4, 0.74, 0.69]] },
    berlina: { nombre: 'al turismo', EJE: 1.37, VIA: [0.78, 0.78], RR: [0.33, 0.33], YB: 0.89, YT: 1.38, W0: 0.81, W1: 0.61, A: [1.02, 0.24], C: [-1.72, -1.02], W: 0.9, masa: 1.1, colores: normal,
      SEC: [[2.3, 0.36, 0.54, 0.58], [2.26, 0.29, 0.64, 0.7], [2.15, 0.24, 0.71, 0.8], [1.8, 0.21, 0.78, 0.87], [1.3, 0.2, 0.85, 0.895], [0.9, 0.2, 0.885, 0.9], [0, 0.2, 0.905, 0.9], [-1.0, 0.2, 0.925, 0.9], [-1.7, 0.21, 0.95, 0.89], [-2.2, 0.24, 0.955, 0.85], [-2.45, 0.3, 0.92, 0.79], [-2.52, 0.4, 0.78, 0.71]] },
    monovolumen: { nombre: 'al monovolumen', EJE: 1.38, VIA: [0.79, 0.79], RR: [0.33, 0.33], YB: 0.99, YT: 1.58, W0: 0.83, W1: 0.66, A: [1.3, 0.34], C: [-2.0, -1.74], W: 0.91, cab: [0, 0.13, 0.04], masa: 1.25, motor: 0.92, piloto: 'alto', colores: normal,
      SEC: [[2.17, 0.36, 0.56, 0.58], [2.14, 0.29, 0.69, 0.71], [2.03, 0.24, 0.79, 0.81], [1.75, 0.21, 0.87, 0.88], [1.35, 0.2, 0.95, 0.905], [0.9, 0.2, 0.985, 0.91], [0, 0.2, 1.0, 0.91], [-1.0, 0.2, 1.01, 0.91], [-1.75, 0.21, 1.02, 0.9], [-2.08, 0.25, 1.01, 0.87], [-2.2, 0.32, 0.97, 0.82], [-2.25, 0.42, 0.9, 0.76]] },
    todocamino: { nombre: 'al todocamino', EJE: 1.33, VIA: [0.79, 0.79], RR: [0.365, 0.365], YB: 1.02, YT: 1.56, W0: 0.83, W1: 0.66, A: [1.0, 0.3], C: [-1.97, -1.62], W: 0.92, cab: [0, 0.16, 0], masa: 1.25, faldon: true, barras: true, campo: true, piloto: 'alto', colores: [...normal, '#8a5a34', '#5b6a4a'],
      SEC: [[2.13, 0.44, 0.72, 0.64], [2.1, 0.38, 0.84, 0.76], [1.98, 0.33, 0.91, 0.85], [1.7, 0.3, 0.95, 0.9], [1.3, 0.29, 0.99, 0.915], [0.9, 0.29, 1.01, 0.92], [0, 0.29, 1.03, 0.92], [-1.0, 0.29, 1.04, 0.92], [-1.7, 0.3, 1.05, 0.91], [-2.02, 0.34, 1.04, 0.88], [-2.12, 0.4, 1.0, 0.82], [-2.16, 0.48, 0.92, 0.76]] },
    pickup: { nombre: 'a la pick-up', EJE: 1.57, VIA: [0.79, 0.79], RR: [0.39, 0.39], YB: 1.1, YT: 1.66, W0: 0.83, W1: 0.68, A: [1.3, 0.62], C: [-0.96, -0.82], W: 0.93, cab: [0, 0.27, 0.22], tras: -1.03, masa: 1.6, motor: 0.95, campo: true, faldon: true, caja: [-1.06, -2.68], piloto: 'alto', parrilla: 'alta', colores: ['#e9e9e6', '#e9e9e6', '#dcdcd8', '#8d9396', '#2b2f33', '#8c2f2a', '#27466e', '#5b6a4a'],
      SEC: [[2.46, 0.5, 0.84, 0.7], [2.43, 0.44, 0.95, 0.8], [2.3, 0.4, 1.01, 0.88], [1.9, 0.38, 1.05, 0.915], [1.3, 0.37, 1.09, 0.925], [0.9, 0.37, 1.11, 0.93], [0, 0.37, 1.12, 0.93], [-1.0, 0.37, 1.13, 0.93], [-2.0, 0.39, 1.13, 0.93], [-2.6, 0.43, 1.13, 0.92], [-2.72, 0.48, 1.12, 0.9], [-2.76, 0.52, 1.1, 0.88]] },
    furgoneta: { nombre: 'a la furgoneta', EJE: 1.38, VIA: [0.79, 0.79], RR: [0.335, 0.335], YB: 1.04, YT: 1.74, W0: 0.84, W1: 0.74, A: [1.32, 0.52], C: [-2.14, -2.04], W: 0.91, cab: [0, 0.18, 0.1], tras: 0, masa: 1.4, motor: 0.85, faldon: true, chapa: true, piloto: 'alto', colores: ['#eeeeea', '#eeeeea', '#eeeeea', '#dcdcd8', '#b4b8ba', '#27466e', '#a33a24'],
      SEC: [[2.16, 0.38, 0.62, 0.62], [2.13, 0.31, 0.78, 0.74], [2.02, 0.26, 0.88, 0.83], [1.75, 0.23, 0.95, 0.885], [1.35, 0.22, 1.01, 0.905], [0.9, 0.22, 1.035, 0.91], [0, 0.22, 1.05, 0.91], [-1.0, 0.22, 1.05, 0.91], [-1.8, 0.23, 1.05, 0.91], [-2.16, 0.26, 1.05, 0.9], [-2.24, 0.32, 1.04, 0.87], [-2.27, 0.42, 1.03, 0.85]] },
    camion: { nombre: 'al camión', EJE: 2.1, VIA: [0.97, 0.9], RR: [0.48, 0.48], AN: [1.5, 2.6], YB: 1.56, YT: 2.5, W0: 1.08, W1: 1.02, A: [3.2, 3.02], C: [1.32, 1.38], W: 1.15, cab: [0.1, 1.0, 2.06], tras: 0, masa: 4.5, motor: 0.42, freno: 0.75, vmax: 0.76, giro: 1.15, chapa: true, cabina: true, parrilla: 'alta', larguero: true, camara: 1.75, zona: [3.32, -3.95], alto: 3.15, colores: ['#e9e9e6', '#e9e9e6', '#27466e', '#a33a24', '#d8a52c', '#3f6b4a'],
      SEC: [[3.3, 0.5, 1.53, 1.0], [3.26, 0.44, 1.55, 1.09], [3.1, 0.42, 1.56, 1.14], [2.91, 0.42, 1.56, 1.15], [1.5, 0.44, 1.56, 1.15], [1.3, 0.46, 1.56, 1.13]] },
    tractor: { nombre: 'al tractor', EJE: 1.25, VIA: [0.78, 0.86], RR: [0.56, 0.83], AN: [1.75, 2.5], W: 0.66, PU: [0.42, -0.75], cab: [-0.36, 0.95, -0.36], fuera: [1.5, 0.3], masa: 3, motor: 0.4, freno: 0.6, vmax: 0.34, giro: 1.5, campo: true, camara: 1.25, zona: [2.15, -2.1], ancho: 1.06, alto: 2.68, llanta: '#d8c04a', colores: ['#2f6b2f', '#2f6b2f', '#24508f', '#a8261f', '#a8261f', '#5f8f3a'] },
  };
  const ORDEN = Object.keys(TIPOS);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, U = [0, 0, 1, 0, 1, 1, 0, 1], BL = [1, 1, 1], NEG = [0.02, 0.02, 0.022], VI = [0.05, 0.065, 0.07], MATR = [0.8, 0.8, 0.77];
  for (const k of ORDEN) { const t = TIPOS[k], z = t.zona || [t.SEC[0][0], t.SEC[t.SEC.length - 1][0]]; // lo que no se dice, como en el turismo
    t.id = k; t.cab = t.cab || [0, 0, 0]; t.AN = t.AN || [1, 1]; t.zona = z; t.ancho = t.ancho || t.W; t.alto = t.alto || t.YT + 0.06; t.PU = t.PU || [0.86 + t.cab[2], -0.26 + t.cab[2]]; if (t.tras == null) t.tras = -1.25; t.fuera = t.fuera || [t.W + 0.53, 0.05 + t.cab[2]]; for (const q of ['masa', 'motor', 'freno', 'vmax', 'giro', 'camara']) t[q] = t[q] || 1; }

  const suave = g => { // normales suavizadas entre caras casi paralelas
    const p = g.attributes.position, n = g.attributes.normal, m = new Map(), o = n.array.slice(); for (let i = 0; i < p.count; i++) { const k = (Math.round(p.getX(i) * 500) + 4096) * 67108864 + (Math.round(p.getY(i) * 500) + 4096) * 8192 + Math.round(p.getZ(i) * 500) + 4096; m.has(k) ? m.get(k).push(i) : m.set(k, [i]); }
    for (const l of m.values()) for (const i of l) { let x = 0, y = 0, z = 0; const a = o[i * 3], b = o[i * 3 + 1], c = o[i * 3 + 2]; for (const j of l) { const d = o[j * 3], e = o[j * 3 + 1], f = o[j * 3 + 2]; if (a * d + b * e + c * f > 0.72) { x += d; y += e; z += f; } } const q = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / q, y / q, z / q); } return g; };

  const construir = (Malla, t, fino) => {
    const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, OSC = lin('#2a2624'), CUE = lin('#5a4636'), GRI = lin('#9ca2a5'), PLA = lin('#33363a');
    const ch = new Malla(), re = new Malla(), vi = new Malla(), lu = new Malla(), fr = new Malla(), ru = new Malla(), vo = new Malla(), par = () => [new Malla(), new Malla()], pu = par(), pr = par(), pv = par(), [cx, cy, cz] = t.cab;
    const den = (x, y, z, ...r) => re.caja(x + cx, y + cy, z + cz, ...r); // piezas del puesto de conducción

    // ---- Volante, asiento y cuadro: iguales en todos, en el sitio de cada uno
    { const n = fino ? 28 : 12, f = (a, r, d) => [Math.sin(a) * r, Math.cos(a) * r, d]; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, O = [[0.197, 0.011], [0.188, 0.018], [0.172, 0.011], [0.172, -0.009], [0.188, -0.016], [0.197, -0.009]]; for (let j = 0; j < 6; j++) { const p = O[j], q = O[(j + 1) % 6], e = (p[0] + q[0]) / 2 - 0.184; vo.quad(f(a, p[0], p[1]), f(b, p[0], p[1]), f(b, q[0], q[1]), f(a, q[0], q[1]), U, [Math.sin(a) * e, Math.cos(a) * e, p[1] + q[1]], NEG); } } vo.caja(0, -0.025, 0.005, 0.35, 0.05, 0.014, OSC); vo.caja(0, -0.18, 0.005, 0.045, 0.17, 0.014, OSC); vo.caja(0, -0.055, -0.005, 0.13, 0.11, 0.035, NEG); vo.caja(0, -0.012, -0.024, 0.03, 0.02, 0.004, GRI); }
    const asiento = (x, z) => { den(x, 0.45, z, 0.48, 0.72, 0.13, CUE); den(x, 1.19, z - 0.02, 0.24, 0.15, 0.09, CUE); den(x, 0.4, z + 0.28, 0.48, 0.14, 0.5, CUE); };
    den(0.36, 0.88, 0.645, 0.38, 0.13, 0.17, NEG);

    // ---- Rueda: +x hacia fuera. Es la trasera; la delantera sale escalada
    { const L = fino ? 28 : 14, RR = t.RR[1], e = RR / 0.325, an = t.AN[1], R3 = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r], tac = t.id === 'tractor', LL = t.llanta ? lin(t.llanta) : GRI, r1 = RR * (tac ? 0.9 : 0.954), r2 = RR * (tac ? 0.56 : 0.69), x0 = 0.085 * an;
      for (let k = 0; k < L; k++) { const a = k / L * 6.2832, b = (k + 1) / L * 6.2832, m = (a + b) / 2, N = [0, Math.sin(m), Math.cos(m)], radio = (k * 10 / L | 0) % 2 === 0, tr = (r, x, s, y, h, c) => ru.quad(R3(a, r, x), R3(b, r, x), R3(b, s, y), R3(a, s, y), U, h, c);
        tr(RR, -x0, RR, x0, N, NEG); tr(RR, x0, r1, x0 + 0.02, [1, N[1], N[2]], NEG); tr(r1, x0 + 0.02, r2, x0 + 0.02, [1, 0, 0], NEG); tr(r2, x0 + 0.02, r2 * 0.93, x0, [1, -N[1], -N[2]], LL);
        if (tac) { tr(r2 * 0.93, x0, r2 * 0.6, x0 - 0.1, [1, 0, 0], LL); tr(r2 * 0.6, x0 - 0.1, 0, x0 - 0.06, [1, 0, 0], LL); } else { tr(r2 * 0.93, x0, 0.07 * e, radio ? x0 + 0.005 : 0.02, [1, 0, 0], radio ? LL : [0.03, 0.03, 0.03]); tr(0.07 * e, x0 + 0.005, 0, x0 + 0.01, [1, 0, 0], LL); }
        tr(RR, -x0, 0, -x0, [-1, 0, 0], NEG); }
      if (tac) for (let k = 0; k < 18; k++) for (const s of [0, 1]) { const a = (k + s / 2) / 18 * 6.2832, b = a + 0.2 * (fino ? 1 : 1), q = (w, r, x) => R3(w, r, x), xa = s ? -x0 : x0, g = 0.07, N = [0, Math.sin(a), Math.cos(a)], h = RR + 0.035; ru.quad(q(a, h, xa), q(a + g, h, xa), q(b + g, h, 0), q(b, h, 0), U, N, NEG); ru.quad(q(a, RR, xa), q(a, h, xa), q(b, h, 0), q(b, RR, 0), U, [0, -Math.cos(a), Math.sin(a)], NEG); ru.quad(q(a + g, RR, xa), q(a + g, h, xa), q(b + g, h, 0), q(b + g, RR, 0), U, [0, Math.cos(a), -Math.sin(a)], NEG); ru.quad(q(a, RR, xa), q(a, h, xa), q(a + g, h, xa), q(a + g, RR, xa), U, [s ? -1 : 1, 0, 0], NEG); } }

    if (t.id === 'tractor') tractor(); else coche();

    function tractor() {
      const q = (M, P, h, c) => M.quad(...P, U, h, c), [p0, p1] = t.PU, TE = 2.5, BA = 1.1, caraX = (M, l, z0, z1, y0, y1, x0, x1, c) => q(M, [[l * x0, y0, z0], [l * x0, y0, z1], [l * x1, y1, z1], [l * x1, y1, z0]], [l, 0.1, 0], c);
      // capó con morro redondeado
      const C = [[2.12, 0.98, 1.3, 0.24], [2.08, 0.92, 1.44, 0.3], [1.85, 0.9, 1.53, 0.33], [1.2, 0.9, 1.6, 0.35], [0.5, 0.9, 1.66, 0.37]], anillo = ([z, b, a, w]) => [[w, b, z], [w, a - 0.14, z], [w * 0.8, a - 0.03, z], [0, a, z], [-w * 0.8, a - 0.03, z], [-w, a - 0.14, z], [-w, b, z]], nH = [[1, 0, 0], [0.8, 0.6, 0], [0.2, 1, 0], [-0.2, 1, 0], [-0.8, 0.6, 0], [-1, 0, 0]];
      for (let i = 0; i < C.length - 1; i++) { const a = anillo(C[i]), b = anillo(C[i + 1]); for (let k = 0; k < 6; k++) q(ch, [a[k], b[k], b[k + 1], a[k + 1]], nH[k], BL); } { const a = anillo(C[0]); q(re, [a[0], a[1], a[5], a[6]], [0, 0, 1], NEG); q(re, [a[1], a[2], a[4], a[5]], [0, 0, 1], NEG); re.quad(a[2], a[3], a[4], a[4], U, [0, 0, 1], NEG); }
      for (const l of [1, -1]) { for (let k = 0; k < 5; k++) re.caja(l * 0.352, 1.0 + k * 0.065, 1.45, 0.02, 0.03, 0.75, NEG); lu.caja(l * 0.15, 1.2, 2.12, 0.14, 0.1, 0.02, [1, 0.96, 0.86]); }
      re.caja(0, 0.55, 0.45, 0.46, 0.4, 3.0, PLA); re.caja(0, 0.5, 2.18, 0.5, 0.36, 0.22, PLA); re.caja(0, 0.48, 1.25, 1.25, 0.16, 0.18, PLA); re.caja(0, 0.66, -1.25, 1.35, 0.34, 0.36, PLA); // chasis, contrapesos y ejes
      re.tubo(-0.42, 1.25, 0.62, 0.045, 0.045, 1.35, GRI, 8); re.caja(0, 0.45, -1.72, 0.12, 0.1, 0.6, PLA); for (const x of [-0.35, 0.35]) { re.caja(x, 0.5, -1.75, 0.06, 0.08, 0.75, PLA); re.caja(x, 0.55, -1.6, 0.05, 0.6, 0.06, PLA); }
      // cabina: suelo, montantes, cristales y techo
      re.caja(0, 1.02, -0.38, 1.24, 0.08, 1.7, OSC); for (const l of [1, -1]) for (const [z, z2] of [[0.46, 0.4], [-1.2, -1.24], [-0.79, -0.79]]) { if (z === -0.79) caraX(re, l, z, z - 0.05, BA, TE, 0.655, 0.6, NEG); else q(re, [[l * 0.65, BA, z], [l * 0.65, BA, z - 0.07], [l * 0.6, TE, z2 - 0.07], [l * 0.6, TE, z2]], [l, 0, 0], NEG), q(re, [[l * 0.65, BA, z], [l * 0.58, BA, z], [l * 0.53, TE, z2], [l * 0.6, TE, z2]], [0, 0, z], NEG); }
      for (const [l, k] of [[1, 0], [-1, 1]]) {
        caraX(pv[k], l, p0 - 0.04, p1, BA + 0.06, TE - 0.04, 0.652, 0.6, VI); caraX(vi, l, -0.85, -1.15, BA + 0.5, TE, 0.64, 0.6, VI); caraX(ch, l, -0.84, -1.2, BA - 0.1, BA + 0.5, 0.65, 0.64, BL);
        for (const [a, b] of [[p0, p0 - 0.05], [p1 + 0.05, p1]]) caraX(pu[k], l, a, b, BA, TE, 0.66, 0.606, NEG); caraX(pu[k], l, p0, p1, BA - 0.06, BA + 0.08, 0.665, 0.66, BL); pr[k].caja(l * 0.67, 1.5, p1 + 0.08, 0.03, 0.16, 0.03, GRI);
        re.caja(l * 0.72, 0.5, 0.25, 0.34, 0.03, 0.26, PLA); re.caja(l * 0.72, 0.78, 0.25, 0.3, 0.03, 0.26, PLA); re.caja(l * 0.58, 0.5, 0.25, 0.03, 0.55, 0.22, PLA); // estribos
        // aletas sobre las ruedas
        const ar = (e, R, a0, a1, x0, x1, M, c) => { for (let i = 0; i < 7; i++) { const a = lerp(a0, a1, i / 7), b = lerp(a0, a1, (i + 1) / 7), P = (w, x) => [l * x, e[1] + Math.sin(w) * R, e[0] + Math.cos(w) * R]; M.quad(P(a, x0), P(b, x0), P(b, x1), P(a, x1), U, [0, Math.sin(a), Math.cos(a)], c); M.quad(P(a, x1), P(b, x1), [l * x1, P(b, x1)[1] - 0.06, P(b, x1)[2]], [l * x1, P(a, x1)[1] - 0.06, P(a, x1)[2]], U, [l, 0, 0], c); } };
        ar([-1.25, 0.83], 0.95, 0.35, 2.6, 0.55, 1.08, ch, BL); ar([1.25, 0.56], 0.66, 0.7, 2.5, 0.6, 0.94, re, NEG); fr.caja(l * 0.9, 1.5, -1.98, 0.2, 0.1, 0.03, BL); re.caja(l * 0.7, 1.85, 0.5, 0.18, 0.28, 0.05, NEG); re.caja(l * 0.72, 2.2, 0.47, 0.16, 0.03, 0.03, NEG);
        lu.caja(l * 0.45, 2.48, 0.52, 0.14, 0.08, 0.04, [1, 0.96, 0.86]);
      }
      q(vi, [[-0.58, BA + 0.3, 0.44], [0.58, BA + 0.3, 0.44], [0.54, TE, 0.4], [-0.54, TE, 0.4]], [0, 0, 1], VI); q(vi, [[-0.58, BA + 0.3, -1.23], [0.58, BA + 0.3, -1.23], [0.54, TE, -1.27], [-0.54, TE, -1.27]], [0, 0, -1], VI); re.caja(0, BA, 0.44, 1.2, 0.3, 0.04, NEG); re.caja(0, BA, -1.22, 1.2, 0.3, 0.04, NEG);
      ch.caja(0, TE, -0.42, 1.34, 0.1, 1.9, BL); ch.caja(0, TE + 0.1, -0.42, 1.16, 0.06, 1.65, BL); lu.caja(0.4, TE + 0.16, -1.1, 0.1, 0.13, 0.1, [1, 0.42, 0.05]); // techo y rotativo
      asiento(0.36, -0.5); den(0.36, 0.3, 0.56, 0.5, 0.6, 0.18, OSC); re.caja(0, 1.12, -1.28, 0.44, 0.1, 0.02, MATR);
    }

    function coche() {
      const S = t.SEC, Z0 = S[0][0], Z1 = S[S.length - 1][0], EJE = t.EJE, RR = t.RR[0], RA = RR + 0.065, { YB, YT, W0, W1 } = t, [PU0, PU1] = t.PU;
      const sec = z => { z = clamp(z, Z1, Z0); let i = 0; while (i < S.length - 2 && z < S[i + 1][0]) i++; const a = S[i], b = S[i + 1], k = (z - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => lerp(a[j], b[j], k)); };
      const arco = z => { let y = 0; for (const e of [EJE, -EJE]) { const d = RA * RA - (z - e) ** 2; if (d > 0) y = Math.max(y, RR + Math.sqrt(d)); } return y; };
      const casco = (z, u, l = 1, f = 0) => { // u: 0 bajos .. 5 centro del capó
        const [b0, al, w] = sec(z), b = Math.min(Math.max(b0, arco(z)), al - 0.06), P = [[w * 0.95, b], [w, lerp(b, al, 0.42)], [w * 0.985, lerp(b, al, 0.8)], [w * 0.91, al - 0.012], [w * 0.55, al + 0.012], [0, al + 0.022]], i = clamp(Math.floor(u), 0, 4), k = u - i; return [(lerp(P[i][0], P[i + 1][0], k) + f) * l, lerp(P[i][1], P[i + 1][1], k) + (u > 2.5 ? f : 0), z * (1 + f * 0.35)]; };
      const lado = (z, k, l, f = 0) => [(lerp(W0, W1, k) + f) * l, lerp(YB, YT, k) + 0.035 * Math.sin(k * 1.57), z], zA = k => lerp(t.A[0], t.A[1], k), zC = k => lerp(t.C[0], t.C[1], k), fin = PU1 - 0.74; // fin: donde acaba la puerta trasera
      const tras = Math.max(Z1, t.C[0] + 0.14), paso = fino ? 0.08 : 0.24, zs = [], CA = t.caja;
      { const fijos = [Z0, Z0 - 0.03, Z0 - 0.13, Z0 - 0.35, PU0, PU1, Z1 + 0.19, Z1 + 0.06, Z1, EJE + RA, EJE - RA, -EJE + RA, -EJE - RA, tras, ...(CA || [])].filter(z => z <= Z0 && z >= Z1).sort((a, b) => b - a).filter((z, i, A) => !i || A[i - 1] - z > 0.004); for (let i = 0; i < fijos.length - 1; i++) { const n = Math.max(1, Math.round((fijos[i] - fijos[i + 1]) / paso)); for (let k = 0; k < n; k++) zs.push(lerp(fijos[i], fijos[i + 1], k / n)); } zs.push(Z1); }
      const e = 0.006, entre = (a, b) => zs.filter(z => z <= a + e && z >= b - e);
      const tira = (M, zs, u0, u1, l, f, col) => { for (let i = 0; i < zs.length - 1; i++) for (let u = u0; u < u1 - 1e-6;) { const v = Math.min(u1, Math.floor(u + 1e-6) + 1), c = casco((zs[i] + zs[i + 1]) / 2, (u + v) / 2, l); M.quad(casco(zs[i], u, l, f), casco(zs[i], v, l, f), casco(zs[i + 1], v, l, f), casco(zs[i + 1], u, l, f), U, [c[0], (c[1] - 0.55) * (u > 2.6 ? 6 : 0.6), c[2] * 0.15], col); u = v; } };
      const atras = t.chapa ? ch : vi, aCol = t.chapa ? BL : VI;
      for (const [l, k] of [[1, 0], [-1, 1]]) {
        tira(ch, entre(Z0, PU0), 0, 5, l, 0, BL); tira(ch, entre(PU1, Z1), 0, 3, l, 0, BL); if (!CA) tira(ch, entre(tras, Z1), 3, 5, l, 0, BL); // carrocería
        const pz = entre(PU0, PU1); tira(pu[k], pz, 0, 3, l, 0, BL); tira(ch, pz, 3, 3.25, l, 0, BL); tira(ch, entre(PU1, tras - 0.06), 3, 3.25, l, 0, BL);
        if (t.faldon) { tira(re, entre(Z0, PU0), 0, 0.62, l, 0.014, PLA); tira(re, entre(PU1, Z1), 0, 0.62, l, 0.014, PLA); tira(pr[k], pz, 0, 0.62, l, 0.014, PLA); } // protecciones de plástico
        // panel interior de la puerta, tirador y espejo
        for (let i = 0; i < pz.length - 1; i++) pr[k].quad(casco(pz[i], 0, l, -0.07), casco(pz[i], 2.9, l, -0.07), casco(pz[i + 1], 2.9, l, -0.07), casco(pz[i + 1], 0, l, -0.07), U, [-l, 0, 0], CUE);
        for (const z of [PU0, PU1]) pr[k].quad(casco(z, 0, l), casco(z, 2.9, l), casco(z, 2.9, l, -0.07), casco(z, 0, l, -0.07), U, [0, 0, z === PU0 ? 1 : -1], OSC);
        const tirador = (M, z) => { const m = casco(z, 2.1, l); M.caja(m[0] + 0.012 * l, m[1], z, 0.03, 0.028, 0.18, GRI); }; tirador(pr[k], PU1 + 0.16); if (!t.cabina) tirador(re, PU1 - (t.chapa ? 0.14 : 0.26));
        const ey = YB + 0.04, ex = t.W + 0.01; if (t.cabina) { pr[k].caja((ex + 0.1) * l, ey + 0.16, PU0 + 0.02, 0.2, 0.5, 0.1, NEG); pr[k].caja((ex + 0.1) * l, ey + 0.19, PU0 - 0.034, 0.16, 0.44, 0.006, GRI); } else { pu[k].caja(ex * l, ey, PU0 - 0.12, 0.2, 0.13, 0.09, BL); pr[k].caja((ex + 0.01) * l, ey + 0.015, PU0 - 0.167, 0.16, 0.1, 0.006, GRI); } pr[k].caja((W0 + 0.01) * l, ey - 0.03, PU0 - 0.11, 0.12, 0.05, 0.05, NEG);
        // juntas de puertas
        for (const z of [PU0 + e, PU1 - e, ...(t.cabina ? [] : [fin])]) if (z > Z1 && !(CA && z < CA[0])) tira(re, [z + e, z - e], z === fin ? 1.5 : 0.1, 3, l, 0.0035, NEG); if (t.chapa && !t.cabina) re.caja((t.W - 0.004) * l, 0.9, -1.15, 0.012, 0.025, 1.7, NEG); // guía de la puerta corredera
        // ventanillas y montantes
        const q = (M, a, b, c, d, f, col, s = 1) => M.quad(lado(...a, l, f), lado(...b, l, f), lado(...c, l, f), lado(...d, l, f), U, [l * s, 0.3, 0], col), v0 = Math.min(PU0, zA(0.02) - 0.07), v1 = Math.min(PU0, zA(0.95) - 0.06);
        q(pv[k], [v0, 0.02], [PU1, 0.02], [PU1, 0.95], [v1, 0.95], -0.004, VI); q(pu[k], [PU1 + 0.03, 0], [PU1, 0], [PU1, 0.97], [PU1 + 0.03, 0.97], 0.004, NEG);
        if (zA(0) - 0.07 > PU0 + 0.08) { q(vi, [zA(0.04) - 0.06, 0.04], [PU0, 0.04], [v1, 0.93], [zA(0.93) - 0.05, 0.93], -0.004, VI); q(ch, [PU0 + 0.05, 0], [PU0, 0], [v1, 0.97], [v1 + 0.05, 0.97], 0.002, BL); } else q(pu[k], [PU0 + 0.035, 0], [PU0 - 0.02, 0], [v1 - 0.04, 0.97], [v1 + 0.01, 0.97], 0.003, NEG);
        const c0 = t.chapa ? 0.1 : zC(0) < -1.9 ? 0.2 : 0.3, c1 = t.chapa ? 0.1 : 0.12; if (PU1 - 0.07 > zC(0) + c0) q(atras, [PU1 - 0.07, 0.02], [zC(0.02) + c0, 0.02], [zC(0.95) + c1, 0.95], [PU1 - 0.07, 0.95], -0.004, aCol); if (zC(0.5) < fin - 0.35 && !t.chapa) q(re, [fin + 0.03, 0], [fin - 0.05, 0], [fin - 0.05, 0.97], [fin + 0.03, 0.97], 0.002, NEG);
        q(ch, [zA(0), 0], [zA(0) - 0.07, 0], [zA(1) - 0.06, 1], [zA(1), 1], 0, BL); q(ch, [PU1, 0], [PU1 - 0.08, 0], [PU1 - 0.08, 1], [PU1, 1], 0, t.chapa ? BL : NEG); q(ch, [zC(0) + c0 + 0.02, 0], [zC(0), 0], [zC(1), 1], [zC(1) + c1 + 0.02, 1], 0, BL); q(ch, [zA(0.94), 0.94], [zC(0.94), 0.94], [zC(1), 1], [zA(1), 1], 0.004, BL);
        // faros y pilotos sobre la carrocería
        if (t.cabina) { const f = casco(Z0, 1, l); lu.caja(f[0] - 0.2 * l, 0.72, Z0 + 0.005, 0.34, 0.2, 0.03, [1, 0.96, 0.86]); fr.caja(0.85 * l, 0.75, t.zona[1] - 0.01, 0.3, 0.14, 0.03, BL); }
        else { tira(lu, entre(Z0 - 0.02, Z0 - 0.35), 1.75, 2.85, l, 0.008, [1, 0.96, 0.86]); if (t.parrilla) lu.caja(l * (S[0][3] - 0.14), S[0][2] - 0.17, Z0 + 0.002, 0.26, 0.13, 0.02, [1, 0.96, 0.86]); if (t.piloto) { const [b, al, w] = sec(Z1 + 0.1), h = CA ? 0.34 : 0.36; fr.caja(l * (w - 0.07), al - h - 0.03, Z1 - 0.002, 0.1, h, 0.05, BL); } else tira(fr, entre(Z1 + 0.26, Z1 + 0.01), 1.7, 2.9, l, 0.008, BL); }
        if (t.barras) { re.caja(l * (W1 - 0.03), YT + 0.065, (t.A[1] + t.C[1]) / 2, 0.035, 0.03, t.A[1] - t.C[1] - 0.2, GRI); for (const z of [t.A[1] - 0.14, t.C[1] + 0.14]) re.caja(l * (W1 - 0.03), YT + 0.02, z, 0.03, 0.05, 0.05, GRI); }
        for (const z of t.tras ? [-0.5, t.tras] : [-0.5]) asiento(0.36 * l - (cx && l > 0 ? 0 : 0), z);
        for (const a of t.cabina ? [EJE] : [EJE, -EJE]) re.caja((t.W - 0.59) * l, 0.25, a, 0.55, Math.min(RR + 0.18, YB - 0.35), RA * 1.85, NEG); // paso de rueda
      }
      // frontal, trasera, parrilla, matrículas
      for (const [z, d] of [[Z0, 1], [Z1, -1]]) { const f = (u, l) => casco(z, u, l), sube = CA && d < 0 ? 3 : 4; for (let a = 0; a < sube; a++) ch.quad(f(a, 1), f(a, -1), f(a + 1, -1), f(a + 1, 1), U, [0, 0, d], BL); if (sube === 4) ch.quad(f(4, 1), f(5, 1), f(4, -1), f(4, -1), U, [0, 0, d], BL); }
      const [, nb, n1, nw] = S[0], cw = S[S.length - 1][3];
      if (t.parrilla) { re.caja(0, n1 - (t.cabina ? 0.55 : 0.2), Z0 + 0.002, nw * (t.cabina ? 1.5 : 1.05), t.cabina ? 0.34 : 0.17, 0.02, NEG); for (const k of [0, 1, 2]) re.caja(0, n1 - (t.cabina ? 0.5 : 0.17) + k * (t.cabina ? 0.1 : 0.05), Z0 + 0.014, nw * (t.cabina ? 1.45 : 1), 0.014, 0.012, GRI); re.caja(0, nb - 0.02, Z0 - 0.02, nw * 1.95, 0.16, 0.1, PLA); } else { re.caja(0, lerp(nb, n1, 0.38), Z0 - 0.005, nw * 1.46, lerp(0.1, 0.14, n1 - 0.52), 0.02, NEG); re.caja(0, nb - 0.06, Z0 - 0.05, nw * 2.14, 0.07, 0.06, NEG); }
      re.caja(0, nb, Z0 + (t.parrilla ? 0.034 : 0.008), 0.5, 0.1, 0.012, MATR); if (!t.cabina) { re.caja(0, CA ? 0.62 : 0.58, Z1 - 0.01, 0.5, 0.11, 0.012, MATR); re.caja(0, S[S.length - 1][1] - 0.06, Z1 + 0.04, cw * 1.9, CA ? 0.14 : 0.09, CA ? 0.14 : 0.07, CA ? GRI : NEG); }
      // parabrisas, luneta y techo
      const ab = (M, zf, t0, t1, d, col, x0 = -1, x1 = 1, sale = 0) => { const n = Math.max(1, Math.round((x1 - x0) * 3)); for (let k = 0; k < n; k++) { const g = (x, h) => { const p = lado(zf(h), h, 1); return [p[0] * 0.985 * x, p[1], p[2] + d * (0.07 * (1 - x * x) * (1 - h * 0.6) + sale)]; }, a = lerp(x0, x1, k / n), b = lerp(x0, x1, (k + 1) / n); M.quad(g(a, t0), g(b, t0), g(b, t1), g(a, t1), U, [0, 0.5, d], col); } }; ab(vi, zA, 0, 0.97, 1, VI);
      if (t.chapa) { ab(ch, zC, -0.02, 1, -1, BL); if (!t.cabina) { for (const [a, b] of [[-0.85, -0.1], [0.1, 0.85]]) ab(re, zC, 0.25, 0.8, -1, VI, a, b, 0.006); re.caja(0, 0.45, Z1 - 0.004, 0.012, 1.1, 0.01, NEG); } } else ab(vi, zC, 0.02, 0.97, -1, VI);
      const wt = W1 + 0.002; for (let k = 0; k < 8; k++) for (let j = 0; j < 6; j++) { const g = (a, b) => { const x = -1 + a / 4, z = lerp(zA(1) + 0.02, zC(1) - 0.02, b / 6), y = YT + 0.035 + 0.045 * (1 - x * x) * Math.sin(Math.PI * clamp(b / 6, 0.05, 0.95)); return [x * wt, y, z + (b === 0 ? 0.03 * (1 - x * x) : 0)]; }; ch.quad(g(k, j), g(k + 1, j), g(k + 1, j + 1), g(k, j + 1), U, [0, 1, 0], BL); re.quad(...[g(k, j), g(k + 1, j), g(k + 1, j + 1), g(k, j + 1)].map(p => [p[0], p[1] - 0.03, p[2]]), U, [0, -1, 0], lin('#8a857c')); }
      // salpicadero, suelo, consola y guantera
      const an = 2 * t.W - 0.12; den(-cx, 0.7, 0.72, an - 0.16, 0.2, 0.36, OSC); den(-cx, 0.215, -0.02, an, 0.04, 1.84, OSC); den(-cx, 0.22, 0.9, an, 0.66, 0.03, OSC); den(-cx, 1.34 + YT - 1.395 - cy, t.A[1] - 0.04 - cz, 0.2, 0.06, 0.03, NEG);
      if (!t.cabina) { const f0 = PU1 - 0.6, f1 = CA ? CA[0] + 0.03 : Z1 + 0.15; re.caja(0, 0.215 + cy * 0.5, (f0 + f1) / 2, an - 0.3, 0.05, f0 - f1, OSC); if (!CA && !t.chapa) re.caja(0, YB - 0.17, (t.C[0] + t.tras) / 2 - 0.12, 1.5, 0.17, Math.max(0.1, t.tras - t.C[0] - 0.05), OSC); if (t.chapa) { const z = PU1 - 0.45; re.caja(0, 0.3, z, an, YT - 0.32, 0.03, GRI); } }
      den(0, 0.72, 0.52, 0.3, 0.17, 0.06, NEG); den(0, 0.8, 0.485, 0.2, 0.07, 0.012, [0.05, 0.08, 0.09]); for (const x of [-0.1, 0.1, -0.62, 0.68]) den(x, 0.825, 0.535, 0.09, 0.045, 0.02, GRI); den(0, 0.3, 0.0, 0.16, 0.24, 0.95, OSC); den(0, 0.54, 0.12, 0.025, 0.13, 0.025, GRI); den(0, 0.655, 0.12, 0.045, 0.05, 0.045, NEG);
      if (CA) { // caja de la pick-up
        const [a, b] = CA, x = t.W * 0.91 - 0.07, top = S[7][2] - 0.012, su = 0.74, m = (a + b) / 2, L = a - b, G = PLA; re.quad([-x, su, a], [x, su, a], [x, su, b], [-x, su, b], U, [0, 1, 0], G); for (const l of [1, -1]) { re.quad([l * x, su, a], [l * x, su, b], [l * x, top, b], [l * x, top, a], U, [-l, 0, 0], G); ch.quad([l * x, top, a], [l * x, top, b], [l * (x + 0.075), top, b], [l * (x + 0.075), top, a], U, [0, 1, 0], BL); re.caja(l * (x - 0.1), su, -EJE, 0.2, 0.2, 0.85, G); }
        re.quad([-x, su, b], [x, su, b], [x, top, b], [-x, top, b], U, [0, 0, 1], G); ch.quad([-x, top, b], [x, top, b], [x, top, Z1], [-x, top, Z1], U, [0, 1, 0], BL); re.caja(0, su, a + 0.02, 2 * x, YB - su, 0.05, G); ch.quad([-W0, 0.45, a + 0.05], [W0, 0.45, a + 0.05], [W0, YB, t.C[0]], [-W0, YB, t.C[0]], U, [0, 0, -1], BL); for (const l of [1, -1]) re.caja(l * (x - 0.03), top, a - 0.1, 0.05, 0.5, 0.05, GRI); re.caja(0, top + 0.46, a - 0.1, 2 * x, 0.05, 0.05, GRI);
        re.caja(0.3, su, m, 0.5, 0.28, 0.4, lin('#7a5a38')); re.caja(-0.25, su, m - 0.3, 0.35, 0.2, 0.35, lin('#3d5a40')); // una caja de madera y otra de plástico
      }
      if (t.larguero) { // camión: bastidor y caja cerrada
        const a = 1.12, b = t.zona[1]; for (const l of [1, -1]) { re.caja(l * 0.42, 0.72, (1.3 + b) / 2, 0.1, 0.22, 1.3 - b, PLA); re.caja(l * 1.0, 0.45, 0, 0.1, 0.45, 2.2, GRI); re.caja(l * 0.9, 0.35, -EJE - 0.75, 0.5, 0.6, 0.03, NEG); re.caja(l * 0.98, 0.3, EJE - 0.72, 0.28, 0.1, 0.35, PLA); } re.caja(0, 0.45, -EJE, 1.3, 0.2, 0.2, PLA); re.caja(0, 0.52, b + 0.06, 2.1, 0.12, 0.08, PLA); re.caja(0.3, 0.6, b - 0.01, 0.5, 0.11, 0.012, MATR);
        re.caja(0, 0.96, (a + b) / 2, 2.34, 2.14, a - b, lin('#e4e3dd')); for (const l of [1, -1]) { ch.caja(l * 1.172, 1.35, (a + b) / 2, 0.012, 0.3, a - b - 0.1, BL); for (const y of [0.96, 3.06]) re.caja(l * 1.165, y, (a + b) / 2, 0.03, 0.06, a - b, GRI); } re.caja(0, 1.02, b - 0.008, 0.02, 2, 0.02, PLA); for (const x of [-0.5, 0.5]) re.caja(x, 1.02, b - 0.015, 0.03, 2, 0.03, GRI);
        ch.caja(0, YT + 0.04, 2.0, 1.7, 0.4, 0.9, BL); re.caja(0, 0.55, 1.4, 2.0, 0.9, 0.12, PLA);
      }
    }
    const G = m => suave(m.geo()); return { ch: G(ch), re: G(re), vi: G(vi), lu: G(lu), fr: G(fr), ru: G(ru), vo: G(vo), pu: pu.map(G), pr: pr.map(G), pv: pv.map(G) };
  };

  // Todo el vehículo en una sola pieza, para verlo de lejos. pin = 1 donde se aplica el color de la carrocería
  const juntar = (g, t, VOL, VOLX) => {
    const P = [], N = [], C = [], K = [], I = [], q = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
    const mete = (geo, m, pin, col) => { const p = geo.attributes.position, n = geo.attributes.normal, c = geo.attributes.color, b = P.length / 3; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); col ? C.push(...col) : C.push(c.getX(i), c.getY(i), c.getZ(i)); K.push(pin); } for (const i of geo.index.array) I.push(b + i); };
    q.identity(); mete(g.vi, q, 0.5, [0.03, 0.04, 0.05]); g.pv.forEach(x => mete(x, q, 0.5, [0.03, 0.04, 0.05])); mete(g.ch, q, 1); g.pu.forEach(x => mete(x, q, 1)); mete(g.re, q, 0); g.pr.forEach(x => mete(x, q, 0)); mete(g.lu, q, 0.5); mete(g.fr, q, 0.5, [0.3, 0.015, 0.01]);
    for (let i = 0; i < 4; i++) { const iz = i % 2 ? -1 : 1, d = i < 2 ? 0 : 1, e = t.RR[d] / t.RR[1]; mete(g.ru, new THREE.Matrix4().makeRotationY(iz < 0 ? Math.PI : 0).setPosition(t.VIA[d] * iz, t.RR[d], d ? -t.EJE : t.EJE).scale(new THREE.Vector3(t.AN[d] / t.AN[1], e, e)), 0); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setAttribute('pin', new THREE.Float32BufferAttribute(K, 1)); o.setIndex(I); return o;
  };
  // Quien conduce un coche ajeno: cabeza, tronco, brazos y piernas, sentado
  const conductor = (Malla) => { const M = new Malla(), PI = [0.52, 0.3, 0.2], PE = [0.05, 0.035, 0.025], RO = [1, 1, 1], PA = [0.05, 0.06, 0.09], x = 0.36, lados = 8;
    const bola = (c, r, col, f = 1) => { for (let j = 0; j < 5; j++) for (let k = 0; k < lados; k++) { const g = (a, b) => { const u = a / lados * 6.2832, w = b / 5 * Math.PI; return [c[0] + Math.sin(w) * Math.cos(u) * r, c[1] + Math.cos(w) * r * f, c[2] + Math.sin(w) * Math.sin(u) * r]; }, m = g(k + 0.5, j + 0.5); M.quad(g(k, j), g(k + 1, j), g(k + 1, j + 1), g(k, j + 1), U, [m[0] - c[0], m[1] - c[1], m[2] - c[2]], col); } };
    const palo = (a, b, r0, r1, col) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), X = new THREE.Vector3(D.y, -D.x, 0.01).normalize(), Y = D.clone().cross(X).normalize(), p = (k, h) => { const w = k / lados * 6.2832, r = h ? r1 : r0; return A.clone().addScaledVector(D, h).addScaledVector(X, Math.cos(w) * r).addScaledVector(Y, Math.sin(w) * r).toArray(); }; for (let k = 0; k < lados; k++) { const w = (k + 0.5) / lados * 6.2832, n = X.clone().multiplyScalar(Math.cos(w)).addScaledVector(Y, Math.sin(w)).toArray(); M.quad(p(k, 0), p(k + 1, 0), p(k + 1, 1), p(k, 1), U, n, col); } };
    bola([x, 1.21, -0.22], 0.1, PI, 1.25); bola([x, 1.25, -0.24], 0.108, PE, 1.05); palo([x, 1.0, -0.25], [x, 1.14, -0.23], 0.055, 0.05, PI); palo([x, 0.55, -0.24], [x, 0.98, -0.27], 0.16, 0.19, RO); bola([x, 0.96, -0.27], 0.19, RO, 0.45); for (const s of [1, -1]) { palo([x + 0.19 * s, 0.94, -0.26], [x + 0.25 * s, 0.72, -0.05], 0.055, 0.045, RO); palo([x + 0.25 * s, 0.72, -0.05], [x + 0.16 * s, 0.96, 0.25], 0.045, 0.035, RO); bola([x + 0.16 * s, 0.97, 0.27], 0.045, PI); palo([x + 0.1 * s, 0.56, -0.2], [x + 0.13 * s, 0.6, 0.25], 0.08, 0.065, PA); palo([x + 0.13 * s, 0.6, 0.25], [x + 0.12 * s, 0.28, 0.5], 0.06, 0.045, PA); } return M.geo(); };
  // Modelo de un coche aparcado del mapa: el que diga (o.modelo) o uno que sale de su sitio, siempre el mismo
  const REPARTO = ['compacto', 'todocamino', 'furgoneta', 'berlina', 'pickup', 'monovolumen', 'compacto'];
  const deMapa = o => TIPOS[o.modelo] || TIPOS[REPARTO[Math.abs(Math.round(o.x * 7 + o.z * 13)) % REPARTO.length]];
  return { TIPOS, ORDEN, construir, juntar, conductor, deMapa };
})();
