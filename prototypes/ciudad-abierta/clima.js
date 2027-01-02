// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer el pueblo mientras pasan las horas y cambia el tiempo?
// Date: 2027-01-02
// RELOJ Y CLIMA. Las horas pasan solas (1 segundo = 1 minuto) desde la fecha de hoy. El sol sale y se pone como en Val de
// Santa María ese día, y el tiempo sale de una tabla por meses: valores de AEMET en Zamora (1981-2010) llevados a ojo a 835 m.
// Aquí solo hay cuentas; lo que se ve lo pintan cielo.js y crearPrecipitacion, abajo.
window.crearClima = (rng, o) => {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180, MIN = 6e4, H = 60 * MIN, D = 24 * H;
  const LAT = 41.966, LON = -6.212;
  //          mín   máx  claro nubes cubierto lluvia niebla tormenta, y parte de la lluvia que cae como nieve
  const MES = [[-0.8, 7.3, 24, 18, 20, 24, 14, 0, 0.2], [-0.5, 10, 30, 22, 20, 20, 8, 0, 0.18], [1.5, 13.5, 30, 26, 20, 22, 2, 0, 0.05], [3.5, 15.5, 24, 28, 20, 25, 1, 2, 0.01], [6.8, 19.5, 30, 30, 15, 18, 0, 7, 0], [10.8, 25.5, 50, 28, 8, 6, 0, 8, 0], [13, 29, 70, 22, 3, 1, 0, 4, 0], [13, 28.5, 68, 22, 4, 2, 0, 4, 0], [10, 24, 48, 26, 10, 11, 1, 4, 0], [6.6, 17.3, 27, 24, 20, 26, 3, 0, 0], [2.5, 11, 22, 20, 22, 26, 10, 0, 0.04], [0.1, 7.9, 22, 18, 20, 24, 16, 0, 0.14]];
  const ORDEN = ['claro', 'nubes', 'cubierto', 'lluvia', 'niebla', 'tormenta'];
  // tapa: capa gris continua; cub: cuántos cúmulos; dura: horas
  const TIPO = { claro: { n: 'Despejado', tapa: 0, cub: 0.3, dura: [4, 9] }, nubes: { n: 'Nubes y claros', tapa: 0.12, cub: 1.1, viento: 0.4, dura: [3, 7] }, cubierto: { n: 'Cubierto', tapa: 0.9, cub: 1.5, viento: 0.3, dura: [3, 7] }, lluvia: { n: 'Lluvia', tapa: 1, cub: 1.5, niebla: 0.14, viento: 0.55, dura: [2, 6] }, niebla: { n: 'Niebla', tapa: 0.75, cub: 0.6, niebla: 1, dura: [3, 6] }, tormenta: { n: 'Tormenta', tapa: 1, cub: 1.5, lluvia: 1, niebla: 0.1, viento: 1, dura: [1, 2.5] }, nieve: { n: 'Nieve', tapa: 0.97, cub: 1.5, nieve: 1, niebla: 0.28, viento: 0.25, dura: [2, 5] } };
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  // ---- Sol. La fecha se guarda como hora de reloj española (en los campos UTC de la fecha)
  const domingo = (a, m) => { const d = new Date(Date.UTC(a, m + 1, 0)); return Date.UTC(a, m, d.getUTCDate() - d.getUTCDay(), 2); };
  const verano = f => { const a = new Date(f).getUTCFullYear(); return f >= domingo(a, 2) && f < domingo(a, 9); };
  const sol = f => { const utc = f - (verano(f) ? 2 : 1) * H, a = new Date(utc).getUTCFullYear(), n = (utc - Date.UTC(a, 0, 1)) / D, B = 2 * Math.PI * (n - 80) / 365, eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), de = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365.25) * RAD, h = ((utc % D) / H + LON / 15 + eq / 60 - 12) * 15 * RAD, l = LAT * RAD;
    const el = Math.asin(Math.sin(l) * Math.sin(de) + Math.cos(l) * Math.cos(de) * Math.cos(h)), az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(l) - Math.tan(de) * Math.cos(l)); return { el: el / RAD + (Math.abs(el) < 0.1 ? 0.5 : 0) * (1 - Math.abs(el) / 0.1), az: -az / RAD }; }; // az: 0 sur, positivo hacia el este
  const dia0 = f => Math.floor(f / D) * D;
  // Hora en que el sol cruza una altura, subiendo (mañana) o bajando (tarde)
  const cruce = (f, el, sube) => { const d = dia0(f); let p = sol(d).el; for (let m = 5; m < 1440; m += 5) { const e = sol(d + m * MIN).el; if (sube ? p < el && e >= el : p >= el && e < el) return d + m * MIN; p = e; } return d + (sube ? 7 : 21) * H; };

  const hoy = o.fecha ? new Date(o.fecha + 'T00:00:00Z') : new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  const E = { f: +hoy + 10 * H, el: 0, az: 0, tipo: 'claro', fijo: 'auto', t: 5, tapa: 0, cub: 0.3, niebla: 0, lluvia: 0, nieve: 0, viento: 0.2, mojado: 0, escarcha: 0, manto: 0, rayo: 0, salto: false };
  let hasta = 0, fuerza = 0.7, dAnom = 0, anom = 0, dias = -1, destino = null, paso0 = 0, rapido = 0, trueno = [], prox = 6;
  const elegir = () => { const d = new Date(E.f), h = (E.f % D) / H, M = MES[d.getUTCMonth()], w = ORDEN.map((t, i) => { let p = M[2 + i]; if (t === 'niebla') p *= h < 9.5 || h > 21 && M[6] > 7 ? 2.4 : 0.15; if (t === 'tormenta') p *= h > 13 && h < 21 ? 3 : 0; return t === E.tipo ? p * 0.45 : p; }); let r = rng() * w.reduce((a, b) => a + b), i = 0; while ((r -= w[i]) > 0 && i < 5) i++;
    let t = ORDEN[i]; if (t === 'lluvia' && rng() < M[8]) t = 'nieve'; E.tipo = t; fuerza = t === 'nieve' ? 0.5 + rng() * 0.5 : 0.2 + rng() * 0.8; const [a, b] = TIPO[t].dura; hasta = E.f + lerp(a, b, rng()) * H; if (t === 'niebla' && h < 11) hasta = Math.max(hasta, dia0(E.f) + lerp(10.5, 13.5, rng()) * H); };
  const termometro = () => { const q = new Date(E.f), M = MES[q.getUTCMonth()], N = MES[(q.getUTCMonth() + 1) % 12], k = clamp((q.getUTCDate() - 15) / 30, 0, 0.5), mi = lerp(M[0], N[0], k), ma = lerp(M[1], N[1], k), h = ((E.f % D) / H + 16) % 24, c = h < 7.5 ? 0.5 - 0.5 * Math.cos(Math.PI * h / 7.5) : 0.5 + 0.5 * Math.cos(Math.PI * (h - 7.5) / 16.5), nub = Math.max(E.tapa, E.niebla); // h cuenta desde las 8, la hora más fría
    return lerp(mi + lerp(-1.8, 2.2, nub), ma + lerp(1.2, -2.6, nub), c) + anom; };
  const va = (k, meta, v) => { E[k] += clamp(meta - E[k], -v, v); };
  // dt en segundos reales; min, minutos de juego
  const avanza = (dt, min) => {
    E.f += min * MIN; const d = Math.floor(E.f / D); if (d !== dias) { dias = d; dAnom = (rng() + rng() - 1) * 4; } anom += (dAnom - anom) * Math.min(1, min / 300);
    Object.assign(E, sol(E.f)); if (E.fijo === 'auto' && E.f >= hasta) elegir();
    const T = TIPO[E.tipo], k = dt * (rapido > 0 ? 9 : 1) / 30; rapido -= dt; let t = termometro(); if (E.tipo === 'nieve') t = Math.min(t, 0.3); if (E.tipo === 'lluvia' || E.tipo === 'tormenta') t = Math.max(t, 1.5); if (E.fijo === 'helada') t = Math.min(t, -3); E.t += (t - E.t) * Math.min(1, k * 2);
    va('tapa', T.tapa, k); va('cub', T.cub, k * 1.5); va('niebla', T.niebla || 0, k * 0.8); va('viento', T.viento || 0.15, k); const cae = sm(0.45, 0.85, E.tapa); va('lluvia', E.tipo === 'lluvia' ? fuerza * cae : (T.lluvia || 0) * cae, k * 1.5); va('nieve', E.tipo === 'nieve' ? fuerza * cae : 0, k * 1.5);
    const sec = 0.25 + sm(0, 35, E.el) * (1 - E.tapa) + E.viento * 0.3; va('mojado', E.lluvia > 0.03 ? 0.55 + 0.45 * E.lluvia : E.niebla > 0.6 ? 0.3 : 0, E.lluvia > 0.03 ? k * 1.6 : k * 0.22 * sec);
    if (E.nieve > 0.05 && E.t < 1.2) va('manto', 0.82, E.nieve * k * 0.45); else if (E.t > 0.8 || E.lluvia > 0.1) { const a = E.manto; va('manto', 0, k * (0.05 + Math.max(0, E.t) * 0.012 + E.lluvia * 0.3)); if (a > E.manto) E.mojado = Math.max(E.mojado, 0.7 * sm(0, 0.3, E.manto)); }
    if (E.fijo !== 'auto' && E.fijo !== 'nieve') va('manto', 0, k * 0.4);
    const hiela = E.t < 0.6 && E.el < 6 && E.tapa < 0.6 && E.niebla < 0.9 || E.fijo === 'helada'; va('escarcha', hiela ? 1 : E.t > 1 || E.lluvia > 0.05 || E.el > 14 ? 0 : E.escarcha, hiela ? k * 0.35 : k * 0.16);
    E.rayo *= Math.exp(-7 * dt); if (E.tipo === 'tormenta' && E.lluvia > 0.4 && (prox -= dt) < 0) { prox = 7 + rng() * 16; E.rayo = 1; trueno.push({ t: 0.6 + rng() * 3.5, f: 0.5 + rng() * 0.5 }); } };
  E.clave = () => E.tipo === 'claro' && E.escarcha > 0.3 && E.t < 1.5 ? 'helada' : E.tipo;
  E.texto = () => { const c = E.clave(); return E.tipo === 'nieve' ? 'Nieve' : E.tipo === 'lluvia' && fuerza < 0.4 ? 'Llovizna' : c === 'helada' ? 'Helada' : TIPO[E.tipo].n; };
  E.hora = () => { const d = new Date(E.f), p = v => String(v).padStart(2, '0'); return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
  E.fecha = () => { const d = new Date(E.f); return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`; };
  E.grados = () => { const g = Math.round(E.t); return `${g < 0 ? '−' + -g : g} °C`; };
  // Tecla T: corre el reloj hasta el siguiente momento del día
  const MOMENTOS = [['Mañana', f => Math.max(dia0(f) + 10 * H, cruce(f, 8, true))], ['Tarde', f => dia0(f) + 15.5 * H], ['Atardecer', f => cruce(f, 3, false)], ['Noche', f => cruce(f, -16, false)]];
  const momento = (i, f) => MOMENTOS[i][1](f);
  E.siguiente = () => { const f = destino || E.f; let b = null; for (const d of [0, D]) for (let i = 0; i < 4; i++) { const m = momento(i, f + d); if (m > f + 10 * MIN && (!b || m < b.m)) b = { m, n: MOMENTOS[i][0] }; } destino = b.m; paso0 = (destino - E.f) / MIN / 4.5; E.salto = true; return b.n; };
  // Tecla C: fija un tiempo o vuelve al automático
  const LISTA = ['auto', 'claro', 'nubes', 'cubierto', 'lluvia', 'niebla', 'helada', 'nieve', 'tormenta'];
  E.nombre = () => E.fijo === 'auto' ? 'automático' : E.fijo === 'helada' ? 'helada' : TIPO[E.fijo].n.toLowerCase();
  E.fijar = k => { E.fijo = k; rapido = k === 'nieve' ? 14 : 6; if (k === 'auto') hasta = 0; else { E.tipo = k === 'helada' ? 'claro' : k; fuerza = 0.85; if (k === 'tormenta') prox = 4; } return E.nombre(); };
  E.cambiar = () => E.fijar(LISTA[(LISTA.indexOf(E.fijo) + 1) % LISTA.length]);
  E.paso = dt => { let min = dt * o.ritmo(); if (destino) { min = Math.max(min, paso0 * dt); if (E.f + min * MIN >= destino) { min = (destino - E.f) / MIN; destino = null; E.salto = false; } } avanza(dt, min); for (const q of trueno) q.t -= dt; const suena = trueno.find(q => q.t <= 0); if (suena) trueno = trueno.filter(q => q !== suena); return suena; };
  // Al empezar se calcula la noche anterior, para que amanezca ya helado, mojado o con niebla si toca
  E.poner = (i, k) => { const fin = momento(i, +hoy); E.f = fin - 14 * H; hasta = 0; if (k) { E.fijar(k); rapido = 0; } for (let n = 0; n < 840; n++) avanza(1, 1); E.f = fin; Object.assign(E, sol(fin)); E.rayo = 0; trueno = []; if (k === 'nieve') E.manto = 0.8; };
  E.sol = sol; E.LISTA = LISTA; return E;
};

// ---- Lo que cae: gotas, copos y salpicaduras, solo alrededor de la cámara
window.crearPrecipitacion = (mundo, cielo, LIGERO, CHEAP) => {
  'use strict';
  const grupo = new THREE.Group(), NL = CHEAP ? 400 : LIGERO ? 1800 : 6000, NN = CHEAP ? 400 : LIGERO ? 1600 : 5000, NS = CHEAP ? 30 : LIGERO ? 70 : 200, v3 = (...a) => new THREE.Vector3(...a);
  const comun = { ...cielo.U, rel: { value: v3(0, -9, 0) }, px: { value: 0.001 }, caja: { value: new THREE.Matrix4() }, hay: { value: 0 } };
  const geo = n => { const g = new THREE.InstancedBufferGeometry(), r = new Float32Array(n * 4).map(Math.random); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = 0; return g; };
  const FR = 'varying vec3 q; uniform vec3 uNieC, uSolC; uniform float uNoche; void main(){ ', FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const hacer = (n, B, vs, fs) => { const u = { ...comun, des: { value: v3() }, B: { value: v3(...B) } }, m = new THREE.Mesh(geo(n), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 a; varying vec3 q; uniform vec3 des, B, rel; uniform mat4 caja; uniform float px, hay, uT;
    void main(){ vec3 c = cameraPosition, p = mod(a.xyz * B + des - c, B) - B * .5 + c; ${vs} if (hay > .5) { vec3 b = (caja * vec4(p, 1.)).xyz; if (abs(b.x) < .9 && b.y > .2 && b.y < 1.5 && abs(b.z + .3) < 1.9) q.z = 0.; } if (q.z < .01) w = c; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: FR + fs + FIN })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; grupo.add(m); return { m, u, n }; };
  const L = hacer(NL, [24, 14, 24], `vec3 e = p - c; float d = length(e), an = max(.004, d * px); vec3 dir = normalize(rel), la = normalize(cross(dir, e)); vec3 w = p + la * position.x * an + dir * (position.y - .5) * min(length(rel) * .038, 1.1) * (.7 + .6 * a.w); q = vec3(position.xy, smoothstep(.5, 1.4, d) * smoothstep(12., 8., d) * min(1., .006 / an + .25));`, 'gl_FragColor = vec4(uNieC * 1.25 + uSolC * .02 + uNoche * .035, .6 * q.z * sin(q.y * 3.1416) * (1. - abs(q.x) * 1.4));');
  const N = hacer(NN, [20, 11, 20], `p.xz += vec2(sin(uT * (.7 + a.w) + a.x * 40.), cos(uT * (.6 + a.w) + a.z * 40.)) * .22; vec3 e = p - c; float d = length(e), r = max(.011 + .014 * a.w, d * px * .8); vec3 dx = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), dy = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vec3 w = p + (dx * position.x * 2. + dy * (position.y * 2. - 1.)) * r; q = vec3(position.x * 2., position.y * 2. - 1., smoothstep(.35, .9, d) * smoothstep(10., 7., d));`, 'gl_FragColor = vec4(uNieC * 1.45 + uSolC * .06 + uNoche * .03, .9 * q.z * smoothstep(1., .35, length(q.xy)));');
  // Salpicaduras: anillos que se abren en el suelo
  const sg = geo(NS), sp = sg.attributes.a; sp.array.fill(-99); sp.setUsage(THREE.DynamicDrawUsage); sg.instanceCount = NS; const S = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: cielo.U, vertexShader: 'attribute vec4 a; varying vec3 q; uniform float uT; void main(){ float k = (uT - a.w) / .3; q = vec3(position.x * 2., position.y * 2. - 1., k); vec3 w = a.xyz + vec3(q.x, 0., q.y) * .075 * (k < 1. && k > 0. ? .25 + k : 0.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: FR + 'float r = length(q.xy); gl_FragColor = vec4(uNieC * 1.5 + uNoche * .01, smoothstep(.5, .8, r) * smoothstep(1., .85, r) * (1. - q.z) * .6);' + FIN })); S.frustumCulled = false; S.renderOrder = 3; S.visible = false; grupo.add(S); let is = 0;
  const ant = v3(), vel = v3(), ade = v3(); let tAnt = null;
  const dibujar = (C, cam, t, caja, alto) => { const dt = tAnt == null ? 0 : clampa(t - tAnt, 0, 0.1); tAnt = t; if (dt) { const d = ant.distanceTo(cam.position); if (d < 4) vel.lerp(v3().subVectors(cam.position, ant).divideScalar(dt), 0.3); else vel.set(0, 0, 0); } ant.copy(cam.position);
    L.m.visible = S.visible = C.lluvia > 0.02; N.m.visible = C.nieve > 0.02; if (!L.m.visible && !N.m.visible) return; comun.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / alto * 1.1; comun.hay.value = caja ? 1 : 0; if (caja) comun.caja.value.copy(caja).invert();
    const vi = C.viento * (1 + 0.3 * Math.sin(t * 0.7)); for (const [o, k, v, B] of [[L, C.lluvia, [vi * 2.6, -9, vi], 0], [N, C.nieve, [vi * 2.2 + 0.25, -1.25, vi], 1]]) { o.m.geometry.instanceCount = Math.ceil(o.n * Math.min(1, 0.15 + k * 0.85)); const e = o.u.des.value, b = o.u.B.value; e.x = (e.x + v[0] * dt) % b.x; e.y = (e.y + v[1] * dt) % b.y; e.z = (e.z + v[2] * dt) % b.z; if (!B) comun.rel.value.set(...v).sub(vel); }
    if (L.m.visible && dt) { cam.getWorldDirection(ade); for (let n = Math.min(NS / 12, NS * C.lluvia * dt * 3.2 + Math.random()) | 0; n > 0; n--) { const a = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * 7, x = cam.position.x + ade.x * 5 + Math.cos(a) * r, z = cam.position.z + ade.z * 5 + Math.sin(a) * r; sp.setXYZW(is++ % NS, x, Math.max(mundo.suelo(x, z), mundo.agua(x, z) ?? -1e9) + 0.045, z, t); } sp.needsUpdate = true; } };
  const clampa = (v, a, b) => Math.max(a, Math.min(b, v));
  return { grupo, dibujar };
};
