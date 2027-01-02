// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da vida al pueblo ver y oír pasar el AVE por su vía real?
// Date: 2027-01-02
// EL AVE. Un tren de alta velocidad que pasa por la vía del norte, de Puebla de Sanabria a Zamora, cada cierto tiempo.
// Diseño propio, con las medidas de los trenes que hacen esa línea (200 m, dos cabezas y 12 coches): sin logotipos.
// Va a escala real, como la vía. Recorre MAPA.campo.ave.p ([x, z, y] cada 4 m, de Zamora a Sanabria) por la vía derecha.
window.crearTren = (MAPA, mundo, cielo, tune, primera) => {
  'use strict';
  const { Malla } = mundo, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, grupo = new THREE.Group(), CARRIL = 0.62;

  // ---- Camino del tren: la vía derecha, de oeste a este, con la distancia acumulada en cada punto
  const P = MAPA.campo.ave.p, via = P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] + (b[1] - a[1]) / l * 2.35, q[2] + CARRIL, q[1] - (b[0] - a[0]) / l * 2.35]; }).reverse();
  const S = [0]; for (let i = 1; i < via.length; i++) S.push(S[i - 1] + Math.hypot(via[i][0] - via[i - 1][0], via[i][1] - via[i - 1][1], via[i][2] - via[i - 1][2])); const LV = S[S.length - 1];
  const punto = (s, o) => { let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= s ? a = m : b = m; } const k = (s - S[a]) / (S[b] - S[a]), p = via[a], q = via[b]; return o.set(lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)); };
  // por dónde pasa más cerca del pueblo: los horarios se cuentan en ese punto
  let sPueblo = 0; { let m = 1e9; via.forEach((q, i) => { const d = Math.hypot(q[0], q[2]); if (d < m) { m = d; sPueblo = S[i]; } }); }

  // ---- Pintura: el costado de un coche (arriba) y el de una cabeza (abajo), vistos de lado
  const LC = 13.1, LT = 21.6, ALTO = 4.2, AN = 2048, AL = 512, pintura = luz => { const c = document.createElement('canvas'); c.width = AN; c.height = AL; const g = c.getContext('2d'); g.fillStyle = luz ? '#000' : '#eceded'; g.fillRect(0, 0, AN, AL);
    const Y = (k, y) => (k + 1) * 256 - y / ALTO * 256, X = (L, z) => (0.5 - z / L) * AN, caja = (k, L, z0, z1, y0, y1, col, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(X(L, z0), Y(k, y1), X(L, z1) - X(L, z0), Y(k, y0) - Y(k, y1), r); g.fill(); };
    if (!luz) for (const [k, L] of [[0, LC], [1, LT]]) { caja(k, L, L / 2, -L / 2, 0, 0.62, '#4a4d52'); caja(k, L, L / 2, -L / 2, 3.42, 4.2, '#c3c6c8'); caja(k, L, L / 2, -L / 2, 0.98, 1.22, '#6d1f5c'); caja(k, L, L / 2, -L / 2, 1.26, 1.3, '#6d1f5c'); }
    // coche: franja de ventanillas y puerta
    if (!luz) { caja(0, LC, LC / 2, -LC / 2, 1.78, 2.72, '#15181b'); for (const z of [5.45]) { caja(0, LC, z + 0.5, z - 0.5, 0.66, 2.95, '#8c9094', 6); caja(0, LC, z + 0.46, z - 0.46, 0.7, 2.92, '#e2e3e3', 6); caja(0, LC, z + 0.25, z - 0.25, 1.75, 2.65, '#15181b', 14); } for (const z of [-LC / 2, LC / 2]) caja(0, LC, z + 0.05, z - 0.05, 0, 4.2, '#2a2c2f'); }
    for (let i = 0; i < 6; i++) { const z = 3.75 - i * 1.75; caja(0, LC, z + 0.68, z - 0.68, 1.87, 2.63, luz ? '#ffdca6' : '#27313a', 16); } if (luz) caja(0, LC, 5.7, 5.2, 1.75, 2.65, '#ffe6bd', 14);
    // cabeza: luna que envuelve el morro, puerta de la cabina y rejillas
    if (!luz) { g.fillStyle = '#101316'; g.beginPath(); for (const [z, y] of [[8.15, 2.44], [7.6, 2.36], [6.6, 2.42], [5.5, 2.6], [5.0, 2.95], [5.25, 3.7], [6, 4.1], [8.3, 4.1]]) g.lineTo(X(LT, z), Y(1, y)); g.fill();
      caja(1, LT, 3.9, 3.1, 0.66, 2.95, '#8c9094', 4); caja(1, LT, 3.87, 3.13, 0.69, 2.92, '#e2e3e3', 4); caja(1, LT, 3.7, 3.3, 1.85, 2.6, '#15181b', 8); for (const [a, b] of [[1.6, -1.2], [-2.2, -5], [-6, -8.8]]) { caja(1, LT, a, b, 1.9, 2.8, '#8f9498', 3); for (let y = 1.97; y < 2.75; y += 0.13) caja(1, LT, a - 0.06, b + 0.06, y, y + 0.05, '#5d6267'); } caja(1, LT, -LT / 2 + 0.1, -LT / 2, 0, 4.2, '#2a2c2f'); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const mCaja = new THREE.MeshStandardMaterial({ map: pintura(false), emissiveMap: pintura(true), emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.34, metalness: 0.05 }), mBajos = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }); mCaja.userData.seco = mBajos.userData.seco = true;

  // ---- Carrocería: cortes [z, bajo, alto, medio ancho] unidos con curvas suaves
  const AROS = [[0.84, 0], [0.96, 0.07], [1, 0.2], [1, 0.52], [0.975, 0.7], [0.91, 0.83], [0.76, 0.93], [0.46, 0.985], [0, 1]], ARO = [...AROS, ...AROS.slice(0, -1).reverse().map(([a, b]) => [-a, b])];
  const casco = (SEC, fila, L) => { const po = [], uv = [], ix = [], w = ARO.length; for (const [z, y0, y1, a] of SEC) for (const [u, v] of ARO) { const y = lerp(y0, y1, v); po.push(u * a, y, z); uv.push(0.5 - z / L, (1 - fila + clamp(y, 0.03, ALTO - 0.03) / ALTO) / 2); }
    for (let j = 1; j < SEC.length; j++) for (let i = 1; i < w; i++) { const d = j * w + i, a = d - w - 1; ix.push(a, d - w, d - 1, d - w, d, d - 1); if (i === w - 1) { const e = j * w; ix.push(d - w, e - w, d, e - w, e, d); } } for (const [j, f] of [[0, 1], [SEC.length - 1, -1]]) for (let i = 1; i < w - 1; i++) { const k = j * w; f > 0 ? ix.push(k, k + i + 1, k + i) : ix.push(k, k + i, k + i + 1); }
    for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; // caras hacia fuera
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const MORRO = [[10.8, 1.02, 1.12, 0.12], [10.72, 0.8, 1.38, 0.5], [10.45, 0.6, 1.62, 0.82], [9.9, 0.46, 1.88, 1.06], [9.1, 0.38, 2.14, 1.25], [8.1, 0.34, 2.46, 1.4], [7.1, 0.32, 2.88, 1.49], [6.1, 0.3, 3.3, 1.55], [5.1, 0.3, 3.62, 1.585], [4.0, 0.3, 3.8, 1.6], [2.8, 0.3, 3.86, 1.6], [-10.6, 0.3, 3.86, 1.6], [-10.75, 0.34, 3.8, 1.56]], fino = []; // Catmull-Rom entre cortes
  MORRO.forEach((b, i) => { if (!i) return fino.push(b); const a = MORRO[i - 1], a0 = MORRO[i - 2] || a, b1 = MORRO[i + 1] || b, n = i < 11 ? 4 : 1; for (let k = 1; k <= n; k++) { const t = k / n; fino.push(n === 1 ? b : a.map((_, q) => q ? 0.5 * (2 * a[q] + (b[q] - a0[q]) * t + (2 * a0[q] - 5 * a[q] + 4 * b[q] - b1[q]) * t * t + (3 * a[q] - a0[q] - 3 * b[q] + b1[q]) * t ** 3) : lerp(a[0], b[0], t))); } });
  const gCabeza = casco(fino, 1, LT), gCoche = casco([[6.42, 0.34, 3.8, 1.56], [6.3, 0.3, 3.86, 1.6], [-6.3, 0.3, 3.86, 1.6], [-6.42, 0.34, 3.8, 1.56]], 0, LC);

  // ---- Bajos, ruedas, fuelles y techo
  const c = h => { const q = new THREE.Color(h); return [q.r, q.g, q.b]; }, NE = c('#1d1f21'), RU = c('#3d3a38'), TE = c('#a9adb0'), ME = c('#6f7579'), CE = c('#6a3b2c');
  const ruedas = (M, z) => { for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, b = (k + 1) / 14 * 6.2832, f = (q, x) => [x, 0.46 + Math.sin(q) * 0.46, z + Math.cos(q) * 0.46], U = [0, 0, 1, 0, 1, 1, 0, 1]; M.quad(f(a, s * 0.84), f(b, s * 0.84), [s * 0.84, 0.46, z], [s * 0.84, 0.46, z], U, [s, 0, 0], RU); M.quad(f(a, s * 0.7), f(b, s * 0.7), f(b, s * 0.84), f(a, s * 0.84), U, [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)], RU); } };
  const bajosCabeza = (() => { const M = new Malla(); for (const z of [6, -6.6]) { ruedas(M, z + 1.35); ruedas(M, z - 1.35); M.caja(0, 0.3, z, 2.2, 0.5, 4, NE); } M.caja(0, 0.22, -0.3, 2.5, 0.3, 7.6, NE); M.caja(0, 0.5, -10.85, 2.5, 3, 0.35, NE); M.caja(0, 3.84, -1.5, 1.5, 0.16, 3.4, TE); M.caja(0, 3.84, -8.6, 1.3, 0.1, 2.6, ME); return M.geo(); })();
  const bajosCoche = (() => { const M = new Malla(); ruedas(M, -6.55); M.caja(0, 0.5, -6.55, 2.5, 3, 0.4, NE); M.caja(0, 0.2, 0, 2.5, 0.25, 9.6, NE); M.caja(0, 3.84, 0.6, 1.6, 0.14, 4.2, TE); return M.geo(); })();
  // pantógrafo levantado hasta el hilo de contacto (5,28 m sobre el carril)
  const gPanto = (() => { const M = new Malla(), br = (y0, z0, y1, z1, x, e) => { const l = Math.hypot(y1 - y0, z1 - z0), n = [(z1 - z0) / l * e, -(y1 - y0) / l * e]; for (const s of [-1, 1]) { M.quad([x - e, y0 + n[0] * s, z0 + n[1] * s], [x + e, y0 + n[0] * s, z0 + n[1] * s], [x + e, y1 + n[0] * s, z1 + n[1] * s], [x - e, y1 + n[0] * s, z1 + n[1] * s], [0, 0, 1, 0, 1, 1, 0, 1], [0, n[0] * s, n[1] * s], ME); M.quad([x + s * e, y0 + n[0], z0 + n[1]], [x + s * e, y0 - n[0], z0 - n[1]], [x + s * e, y1 - n[0], z1 - n[1]], [x + s * e, y1 + n[0], z1 + n[1]], [0, 0, 1, 0, 1, 1, 0, 1], [s, 0, 0], ME); } };
    br(3.95, -7.8, 4.5, -9.5, 0, 0.055); br(4.5, -9.5, 5.2, -8.2, 0, 0.04); for (const z of [-8.35, -8.05]) { M.caja(0, 5.2, z, 1.15, 0.05, 0.07, NE); for (const s of [-1, 1]) M.caja(s * 0.72, 5.1, z, 0.3, 0.05, 0.05, ME); } for (const [x, z] of [[0.45, -7.6], [-0.45, -7.6], [0.45, -9.4], [-0.45, -9.4]]) M.tubo(x, 3.9, z, 0.07, 0.07, 0.28, CE, 6); return M.geo(); })();
  const NC = 12, pieza = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; grupo.add(o); return o; };
  const cab = [pieza(gCabeza, mCaja, 2), pieza(bajosCabeza, mBajos, 2)], coc = [pieza(gCoche, mCaja, NC), pieza(bajosCoche, mBajos, NC)], pan = pieza(gPanto, mBajos, 1);
  // orden de la composición: centro de cada vehículo, medido hacia atrás desde el morro
  const COMP = []; { let d = LT / 2; COMP.push({ d, L: LT, giro: 0 }); d += LT / 2; for (let i = 0; i < NC; i++) { COMP.push({ d: d + LC / 2, L: LC, giro: 0 }); d += LC; } COMP.push({ d: d + LT / 2, L: LT, giro: 1 }); } const LARGO = 2 * LT + NC * LC; for (const v of COMP) v.p = new THREE.Vector3();

  // ---- Luces: blancas delante, rojas detrás
  const NL = 5, pg = new THREE.BufferGeometry(), pp = new Float32Array(NL * 3), pc = new Float32Array(NL * 4); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('luz', new THREE.BufferAttribute(pc, 4));
  const luces = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { alto: { value: 700 } }, vertexShader: 'attribute vec4 luz; varying vec3 c; uniform float alto; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); c = luz.rgb; p.xyz *= 1. - .5 / max(1., -p.z); gl_Position = projectionMatrix * p; gl_PointSize = clamp(luz.a * alto / -p.z, 2.5, 110.); }', fragmentShader: 'varying vec3 c; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * (pow(max(0., 1. - r), 2.5) + smoothstep(.3, .1, r) * 1.5), 1.); }' })); luces.frustumCulled = false; luces.renderOrder = 6; grupo.add(luces); grupo.visible = false;

  // ---- Horario: el primero, al poco de empezar; luego, cada tren_cada minutos reales
  let falta = primera - sPueblo / (tune.tren_velocidad / 3.6), s = null, sAnt = 0, cerca = 1e9, vr = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4(), NADA = new THREE.Matrix4().makeScale(0, 0, 0), ARR = new THREE.Vector3(0, 1, 0);
  const matriz = (v, sm) => { const a = sm - v.d + v.L * 0.36, b = sm - v.d - v.L * 0.36; if (sm - v.d + v.L / 2 > LV || sm - v.d - v.L / 2 < 0) return NADA; punto(a, A); punto(b, B); Z.subVectors(A, B).normalize(); v.p.addVectors(A, B).multiplyScalar(0.5); if (v.giro) Z.negate(); X.crossVectors(ARR, Z).normalize(); Y.crossVectors(Z, X); return M4.makeBasis(X, Y, Z).setPosition(v.p); };
  const paso = (dt, j) => { const v = tune.tren_velocidad / 3.6; if (!tune.tren_cada) { s = null; cerca = 1e9; return; }
    falta -= dt; if (falta <= 0 && s == null) { s = sAnt = 0; falta += tune.tren_cada * 60; } if (s == null) return; sAnt = s; s += v * dt; if (s - LARGO > LV) { s = null; cerca = 1e9; return; }
    // distancia al jugador, para el ruido y los golpes
    const antes = cerca; cerca = 1e9; for (const q of COMP) { const d = clamp(s - q.d, 0, LV); punto(d, A); cerca = Math.min(cerca, Math.hypot(Math.max(0, Math.hypot(A.x - j.x, A.z - j.z) - q.L / 2), A.y - j.y)); } vr = antes > 1e8 ? 0 : lerp(vr, clamp((cerca - antes) / dt, -v, v), 0.08); };
  // Si p está dentro del tren, lo saca por el lado más cercano y dice hacia dónde sale despedido
  const choque = (p, r) => { if (s == null || cerca > 30) return null; for (const q of COMP) { const d = s - q.d; if (d < 0 || d > LV) continue; punto(clamp(d + 1, 0, LV), A); punto(clamp(d - 1, 0, LV), B); const dx = A.x - B.x, dz = A.z - B.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, x = p.x - (A.x + B.x) / 2, z = p.z - (A.z + B.z) / 2, la = x * fz - z * fx, lo = x * fx + z * fz, y = p.y - (A.y + B.y) / 2; if (Math.abs(la) > 1.6 + r || Math.abs(lo) > q.L / 2 + r || y < -1.2 || y > 3.9) continue; const k = la < 0 ? -1 : 1, e = k * (1.65 + r) - la; p.x += fz * e; p.z -= fx * e; return { x: fz * k, z: -fx * k, fx, fz }; } return null; };

  // ---- Dibujo. k: fracción entre dos pasos; alto: píxeles por unidad a 1 m
  const LU = new THREE.Vector3(), dibujar = (k, cam, alto) => { grupo.visible = s != null; if (s == null) return; const sm = lerp(sAnt, s, k); mCaja.emissiveIntensity = 0.75 * cielo.E.noche;
    COMP.forEach((v, i) => { const m = matriz(v, sm), e = i === 0 || i === NC + 1, o = e ? cab : coc, n = e ? i && 1 : i - 1; for (const q of o) q.setMatrixAt(n, m); if (i === 0 || i === NC + 1) { if (i) pan.setMatrixAt(0, m); const del = !i, on = m === NADA ? 0 : Math.exp(-v.p.distanceTo(cam.position) / 2600), f = m === NADA ? 0 : clamp(LU.subVectors(cam.position, v.p).normalize().dot(Z), 0, 1), q = on * f * (0.35 + 0.65 * Math.max(cielo.E.noche, cielo.E.faros || 0)); for (const [b, x, y, z] of del ? [[0, 0.86, 1.18, 10.15], [1, -0.86, 1.18, 10.15], [2, 0, 3.72, 4.9]] : [[3, 0.9, 1.3, 10], [4, -0.9, 1.3, 10]]) { LU.set(x, y, z); m === NADA ? LU.set(0, -999, 0) : LU.applyMatrix4(m); pp.set([LU.x, LU.y, LU.z], b * 3); pc.set(del ? [2.8 * q, 2.7 * q, 2.4 * q, b === 2 ? 1 : 1.5] : [2.6 * q, 0.07 * q, 0.04 * q, 1], b * 4); } } });
    for (const o of [...cab, ...coc, pan]) o.instanceMatrix.needsUpdate = true; pg.attributes.position.needsUpdate = pg.attributes.luz.needsUpdate = true; luces.material.uniforms.alto.value = alto; };
  // En el minimapa. g ya está en metros del mundo
  const enMapa = g => { if (s == null) return; g.lineCap = 'round'; for (const [col, w] of [['#14181a', 9], ['#f6f1e6', 5.5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let d = 0; d <= LARGO; d += 8) { punto(clamp(s - d, 0, LV), A); g.lineTo(A.x, A.z); } g.stroke(); } };

  // ---- Sonido: aire, rodadura y zumbido de motores; más agudo al venir que al irse
  let son = null; const oir = (audio, callado, dentro) => { if (!audio || !audio.ruido || !son && s == null) return; const ac = audio.ac, t = ac.currentTime;
    if (!son) { const f = (tipo, fr, q) => { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = audio.ruido; n.loop = true; b.type = tipo; b.frequency.value = fr; b.Q.value = q; g.gain.value = 0; n.connect(b).connect(g).connect(audio.out); n.start(0, Math.random()); return { b, g }; }, o = ac.createOscillator(), ob = ac.createBiquadFilter(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 190; ob.type = 'lowpass'; ob.frequency.value = 700; og.gain.value = 0; o.connect(ob).connect(og).connect(audio.out); o.start(); son = { ron: f('lowpass', 300, 0.7), aire: f('bandpass', 1500, 0.6), o, og }; }
    const on = s != null && !callado ? dentro ? 0.55 : 1 : 0, dop = 340 / (340 + vr), lej = cerca, a = (x, v) => x.gain.setTargetAtTime(v * on, t, 0.09); a(son.ron.g, 1.1 / (1 + (lej / 42) ** 1.15)); a(son.aire.g, 0.75 / (1 + (lej / 20) ** 1.7)); a(son.og, 0.07 / (1 + (lej / 30) ** 1.6));
    son.ron.b.frequency.setTargetAtTime(330 * dop, t, 0.08); son.aire.b.frequency.setTargetAtTime(1500 * dop, t, 0.08); son.o.frequency.setTargetAtTime(190 * dop, t, 0.08); };
  return { grupo, paso, choque, dibujar, enMapa, oir, get cerca() { return s == null ? 1e9 : cerca; }, get s() { return s; }, set s(v) { s = sAnt = v; }, get falta() { return falta; }, punto, sPueblo, LV, LARGO };
};
