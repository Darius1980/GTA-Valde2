// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-02
// FIGURAS HUMANAS. Modelos de persona con movimientos grabados de gente real (personas_*.js).
// Cada cuadro se mezclan los movimientos, se apoyan los pies en el suelo de verdad y se colocan cabeza y manos.
window.FIGURAS = (() => {
  'use strict';
  const P = window.PERSONAS, NC = P.cuerpo, PAD = P.padres, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const I = Object.fromEntries(P.nombres.map((n, i) => [n, i])), RAMA = P.nombres.map((_, i) => { const r = [i]; for (let j = i + 1; j < PAD.length; j++) if (r.includes(PAD[j])) r.push(j); return r; });
  const clips = {}, clip = (s, n) => { const k = s + n; if (clips[k]) return clips[k]; const c = P.clips[s][n] || P.clips.m[n]; return clips[k] = { n: c.n, dur: c.dur, v: c.v, largo: c.v * c.dur, P: new Int16Array(bytes(c.p)), Q: new Int16Array(bytes(c.q)) }; };
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), v7 = V(), q4 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), UNO = new THREE.Vector3(1, 1, 1);

  // ---- Malla y texturas de un modelo; se comparten entre figuras
  const geometria = m => { const g = new THREE.BufferGeometry(), A = (k, C, n, nor) => { const a = new C(bytes(m[k])); return new THREE.BufferAttribute(a, n, nor); }, p = new Int16Array(bytes(m.p)), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / 15000;
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', A('n', Int8Array, 3, true)); g.setAttribute('uv', A('u', Uint16Array, 2, true)); g.setAttribute('skinIndex', A('b', Uint8Array, 4)); g.setAttribute('skinWeight', A('w', Uint8Array, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.i)), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    let l = null; if (m.l) { l = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.l)), 1)); l.boundingSphere = g.boundingSphere; } return { g, l }; };
  const textura = (url, color, lado, listo) => { const t = new THREE.Texture(), i = new Image(); t.flipY = false; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; i.onload = () => { if (lado && lado < i.width) { const c = document.createElement('canvas'); c.width = c.height = lado; c.getContext('2d').drawImage(i, 0, 0, lado, lado); t.image = c; } else t.image = i; t.needsUpdate = true; if (listo) listo(); }; i.src = url; return t; };

  function crear(modelo, mallas, marcha = {}) {
    const s = modelo.s, n = modelo.huesos.length, Bp = modelo.huesos.map(h => new THREE.Vector3(h[0], h[1], h[2])), Bq = modelo.huesos.map(h => new THREE.Quaternion(h[3], h[4], h[5], h[6]).normalize());
    const off = Bp.map((p, i) => i ? p.clone().sub(Bp[PAD[i]]).applyQuaternion(Bq[PAD[i]].clone().invert()) : p.clone()), wp = Bp.map(p => p.clone()), wq = Bq.map(q => q.clone()), lq = Bq.map(() => Q()), pel = V();
    const grupo = new THREE.Group(), huesos = Bp.map((_, i) => { const b = new THREE.Bone(); b.name = P.nombres[i]; grupo.add(b); return b; }), esq = new THREE.Skeleton(huesos, Bp.map((p, i) => new THREE.Matrix4().compose(p, Bq[i], UNO).invert()));
    for (const m of mallas) { m.bind(esq, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; grupo.add(m); }
    const ESC_H = Bp[0].y / 0.895; // altura de la cadera respecto a la del movimiento grabado
    // ---- Mezcla de movimientos: [[clip, fase 0..1, peso], ...]
    const acQ = new Float32Array(NC * 4), una = new Float32Array(4);
    const mezclar = lista => { acQ.fill(0); let px = 0, py = 0, pz = 0, tot = 0;
      for (const [c, fase, w] of lista) { if (w < 0.002) continue; const f = ((fase % 1) + 1) % 1 * c.n, a = Math.floor(f) % c.n, b = (a + 1) % c.n, t = f - Math.floor(f), A = a * NC * 4, B = b * NC * 4, q = c.Q, k = w / 32767;
        for (let i = 0; i < NC * 4; i += 4) { let d = 0, e = 0; for (let j = 0; j < 4; j++) d += q[A + i + j] * q[B + i + j]; const g = d < 0 ? -1 : 1; for (let j = 0; j < 4; j++) { una[j] = (q[A + i + j] * (1 - t) + g * q[B + i + j] * t) * k; e += una[j] * acQ[i + j]; } const h = e < 0 ? -1 : 1; for (let j = 0; j < 4; j++) acQ[i + j] += una[j] * h; }
        const p = c.P, l = j => lerp(p[a * 3 + j], p[b * 3 + j], t) * 1e-4 * w; px += l(0); py += l(1); pz += l(2); tot += w; }
      for (let i = 0; i < NC; i++) lq[i].set(acQ[i * 4], acQ[i * 4 + 1], acQ[i * 4 + 2], acQ[i * 4 + 3]).normalize(); pel.set(px, py, pz).multiplyScalar(ESC_H / (tot || 1)); };
    const colocar = () => { for (let i = 0; i < n; i++) { if (!i) { wp[0].copy(pel); wq[0].copy(lq[0]); continue; } const p = PAD[i]; wp[i].copy(off[i]).applyQuaternion(wq[p]).add(wp[p]); wq[i].multiplyQuaternions(wq[p], lq[i]); } };
    // Gira un hueso y todo lo que cuelga de él, en los ejes del cuerpo
    const rota = (i, q) => { const c = v5.copy(wp[i]); for (const j of RAMA[i]) { if (j >= n) break; if (j !== i) wp[j].sub(c).applyQuaternion(q).add(c); wq[j].premultiply(q); } };
    const gira = (i, eje, a) => { if (Math.abs(a) > 1e-4) rota(i, q3.setFromAxisAngle(eje, a)); };
    const orienta = (i, q) => rota(i, q3.copy(wq[i]).invert().premultiply(q));
    // Dobla un miembro (a-b-c) para que c llegue a un punto; conserva hacia dónde apunta la rodilla o el codo
    const llevar = (a, b, c, x, y, z, polo) => { const cq = q2.copy(wq[c]).clone(), l1 = wp[a].distanceTo(wp[b]), l2 = wp[b].distanceTo(wp[c]), d = v1.set(x, y, z).sub(wp[a]), D = clamp(d.length(), 0.08, (l1 + l2) * 0.998); d.normalize();
      if (polo) v2.copy(polo); else v2.copy(wp[b]).sub(wp[a]); v2.addScaledVector(d, -v2.dot(d)); if (v2.lengthSq() < 1e-6) v2.copy(Z).addScaledVector(d, -d.z); v2.normalize(); const ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const k = v3.copy(d).multiplyScalar(ca).addScaledVector(v2, sa).normalize(), fin = V().copy(wp[a]).addScaledVector(d, D); rota(a, q1.setFromUnitVectors(v4.copy(wp[b]).sub(wp[a]).normalize(), k).clone()); rota(b, q1.setFromUnitVectors(v4.copy(wp[c]).sub(wp[b]).normalize(), v3.copy(fin).sub(wp[b]).normalize()).clone()); orienta(c, cq); };
    const aplicar = () => { for (let i = 0; i < n; i++) { huesos[i].position.copy(wp[i]); huesos[i].quaternion.copy(wq[i]); } };

    // ---- Marcha: cada velocidad usa el movimiento grabado a esa velocidad, y el paso se alarga un poco si hace falta
    const M = (marcha.pasos || (s === 'm' ? ['anda', 'trote', 'corre'] : ['anda', 'trote'])).map(k => clip(s, k)), R = v => { if (M.length === 1 || v <= M[0].v * 1.3) return [[M[0], 1]]; for (let i = 0; i < M.length - 1; i++) { const a = M[i].v * (i ? 1.12 : 1.3), b = M[i + 1].v * 0.92; if (v < b) { const t = sm(a, b, v); return [[M[i], 1 - t], [M[i + 1], t]]; } } return [[M[M.length - 1], 1]]; };
    const paso = v => { const r = R(v); let L = 0, vb = 0; for (const [c, w] of r) { L += c.largo * w; vb += c.v * w; } const k = clamp(Math.pow(Math.max(v, 0.3) / vb, 0.5), 0.55, 1.22); return { r, L: L * k, k }; }, zancada = v => paso(v).L;
    // ---- Parado: va cambiando de postura; un gesto la sustituye
    const PAR = marcha.parado || ['quieto', 'respira', 'quieto', 'mira'].filter(k => P.clips[s][k]); let ip = marcha.semilla ? marcha.semilla % PAR.length : 0, act = { c: clip(s, PAR[ip]), t: marcha.semilla ? (marcha.semilla * 1.37) % 5 : 0 }, ant = null, mz = 1, gestoN = '';
    const cambiar = c => { ant = act; act = { c, t: 0 }; mz = 0; }, gesto = (nombre, t0 = 0) => { if (nombre === gestoN) return; gestoN = nombre; cambiar(clip(s, nombre || PAR[ip])); act.t = t0 * act.c.dur; };
    const pies = [['L', 1], ['R', -1]].map(([l, k]) => ({ l, k, a: I[l + '_Thigh'], b: I[l + '_Calf'], c: I[l + '_Foot'], t: I[l + '_Toe0'], g: 0 })), brazos = { I: 'L', D: 'R' }; let del = 0, corre = 0, vu = 0, mP = 0, mA = 0, baja = 0, mx = 0, my = 0;
    // e: { v, fase, aire, vy, incl, golpe, acel, mirX, mirY, alturaPie(x, z) }, en medidas del modelo
    const animar = (e, dt) => { const k = 1 - Math.exp(-dt * 10), v = e.v; mP += (sm(0.06, 0.6, v) - mP) * k; mA += ((e.aire ? 1 : 0) - mA) * (1 - Math.exp(-dt * (e.aire ? 12 : 16))); mz = Math.min(1, mz + dt / 0.45);
      act.t += dt; if (ant) { ant.t += dt; if (mz >= 1) ant = null; } if (act.t >= act.c.dur) { if (gestoN) act.t -= act.c.dur; else { ip = (ip + 1) % PAR.length; const q = clip(s, PAR[ip]); if (q === act.c) act.t -= act.c.dur; else cambiar(q); } }
      const p = paso(Math.max(v, 0.3)), L = [], z = mz * mz * (3 - 2 * mz); if (mP < 0.998) { L.push([act.c, Math.min(act.t / act.c.dur, 0.9999), (1 - mP) * z]); if (ant) L.push([ant.c, Math.min(ant.t / ant.c.dur, 0.9999), (1 - mP) * (1 - z)]); } if (mP > 0.002) for (const [c, w] of p.r) L.push([c, e.fase, w * mP]);
      mezclar(L); const run = sm(2.1, 4.2, v) * mP; colocar();
      // pies: suelo real bajo cada uno, zancada y salto
      const alt = Math.max(mA, 0); let min = 0; for (const f of pies) { const o = e.alturaPie ? clamp(e.alturaPie(wp[f.c].x, wp[f.c].z + 0.05), -0.28, 0.3) * (1 - alt) : 0; f.g += (o - f.g) * (1 - Math.exp(-dt * 18)); min = Math.min(min, f.g); } baja += (min - baja) * (1 - Math.exp(-dt * 12));
      const est = lerp(1, p.k, mP), cae = baja - (e.golpe || 0) * 0.16 * (1 - Math.max(mA, 0)) - (est > 1 ? (est - 1) * 0.16 : 0), x0 = pies.map(f => ({ x: wp[f.c].x, y: wp[f.c].y, z: wp[f.c].z })); wp.forEach(w => { w.y += cae; });
      // Salto: la pierna que iba delante sigue delante; parado, las dos recogen a la vez. Cada pie va por su lado y las rodillas miran al frente
      if (e.aire && !del) { const g = i => x0[i].z + 1.2 * x0[i].y; del = g(0) >= g(1) ? 1 : -1; corre = sm(0.5, 2.6, v); } else if (!e.aire && alt < 0.02) del = 0;
      if (e.aire) vu = e.vy || 0; const sube = clamp(vu / 4.7, -1, 1), enc = 1 - sube * sube, cae2 = sm(0.1, -0.9, sube);
      pies.forEach((f, i) => { const q = x0[i], d = f.k === del ? 1 : -1; let x = q.x, y = q.y + f.g, zz = wp[0].z + (q.z - wp[0].z) * est; if (alt > 0.01) { const yq = 0.12 + 0.17 * enc, zq = -0.1 * enc + 0.05 * cae2, yc = d > 0 ? 0.14 + 0.24 * enc : 0.2 + 0.16 * enc, zc = d > 0 ? 0.3 - 0.06 * cae2 : -0.4 + 0.2 * cae2; x = lerp(x, 0.105 * f.k, alt); y = lerp(y, lerp(yq, yc, corre), alt); zz = lerp(zz, wp[0].z + lerp(zq, zc, corre), alt);
          const pol = v6.copy(wp[f.b]).sub(wp[f.a]); pol.lerp(v7.set(0.1 * f.k, 0, 1), alt); llevar(f.a, f.b, f.c, x, y, zz, pol); const pit = lerp(0.5 - 0.45 * cae2, d > 0 ? 0.12 - 0.2 * cae2 : 0.85 - 0.3 * cae2, corre); orienta(f.c, wq[f.c].clone().slerp(q4.setFromAxisAngle(X, pit).multiply(Bq[f.c]), alt)); } else if (f.g || est !== 1 || cae) llevar(f.a, f.b, f.c, x, y, zz); });
      // tronco: inclinación al girar y al acelerar; brazos en el salto; mirada
      if (e.incl) { gira(I.Spine1, Z, e.incl * 0.45); gira(I.Neck, Z, -e.incl * 0.3); } const ac = clamp((e.acel || 0) * 0.016, -0.1, 0.1) * (0.4 + 0.6 * run); gira(I.Spine1, X, ac); if (alt > 0.01) { gira(I.Spine1, X, 0.1 * alt); const br = -0.55 * alt * (1 - corre); gira(I.L_UpperArm, Z, 0.28 * alt); gira(I.R_UpperArm, Z, -0.28 * alt); gira(I.L_UpperArm, X, br); gira(I.R_UpperArm, X, br); }
      mx += ((e.mirX || 0) - mx) * (1 - Math.exp(-dt * 6)); my += ((e.mirY || 0) - my) * (1 - Math.exp(-dt * 6)); gira(I.Spine2, Y, mx * 0.14); gira(I.Neck, Y, mx * 0.28); gira(I.Head, Y, mx * 0.3); if (my) gira(I.Head, v4.set(Math.cos(mx * 0.72), 0, -Math.sin(mx * 0.72)).clone(), my * 0.35); aplicar(); };
    return { s, grupo, huesos, mallas, esq, wp, wq, lq, pel, Bp, Bq, I, clip: k => clip(s, k), mezclar, colocar, rota, gira, orienta, llevar, aplicar, animar, zancada, gesto, get delante() { return del; }, get gestoActual() { return gestoN; }, pies, off };
  }
  return { crear, geometria, textura, clip, I, NC };
})();
