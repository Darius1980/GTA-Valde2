// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-02
// EL PROTAGONISTA. Modelo y movimientos en figura.js; aquí, su piel y su ropa, sentarse al volante y agarrarlo.
window.crearPersonaje = () => {
  'use strict';
  const M = PERSONAS.prota, F = FIGURAS, I = F.I, X = M.tex, { g } = F.geometria(M), primera = { value: 0 }, lerp = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z);
  // En primera persona no se dibuja la cabeza propia, pero sí su sombra
  const sinCabeza = (m, todo) => { m.userData.clave = 'pj' + todo; m.onBeforeCompile = sh => { sh.uniforms.uPri = primera; sh.vertexShader = 'varying vec3 vBind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;'); sh.fragmentShader = 'uniform float uPri; varying vec3 vBind;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nif (uPri > .5 && ${todo ? 'true' : 'vBind.y > 1.44 && abs(vBind.x) < .15'}) discard;`); }; return m; };
  const mat = (k, o, todo) => sinCabeza(new THREE.MeshStandardMaterial({ map: F.textura(X[k], true), ...(X[k + 'n'] ? { normalMap: F.textura(X[k + 'n'], false) } : {}), ...o }), todo);
  const mats = [mat('c', { roughness: 0.88 }, false), mat('h', { roughness: 0.56 }, true), ...(X.p ? [mat('p', { roughness: 0.6, alphaTest: 0.45, side: THREE.DoubleSide }, true)] : [])];
  let ini = 0; M.g.forEach((n, i) => { if (n) g.addGroup(ini, n, i); ini += n; }); const malla = new THREE.SkinnedMesh(g, mats); malla.frustumCulled = false;
  const fig = F.crear(M, [malla]), { wp, wq, lq, pel } = fig, n = wp.length; M.dedos.forEach((q, i) => lq[F.NC + i].fromArray(q).normalize());
  // ---- Manos. Postura de referencia: dedos hacia abajo, pulgar hacia delante y palma hacia el cuerpo
  const MANO = {}, EZ = V(0, 0, 1); for (const [s, l, k] of [['I', 'L', 1], ['D', 'R', -1]]) { const B = q => fig.Bp[I[l + '_' + q]], a = B('Finger2').clone().sub(B('Hand')).normalize(), b = B('Finger1').clone().sub(B('Finger4')); b.addScaledVector(a, -b.dot(a)).normalize(); const de = new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b)), en = new THREE.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0)), ref = new THREE.Quaternion().setFromRotationMatrix(en.multiply(de.transpose())), palma = V(-k, 0, 0).applyQuaternion(ref.clone().invert());
    const dedos = [0, 1, 2, 3, 4].map(d => ['', '1', '2'].map(f => { const i = I[`${l}_Finger${d}${f}`]; return { i, q: lq[i].clone() }; })), qh = fig.Bq[I[l + '_Hand']], loc = palma.clone().applyQuaternion(qh.clone().invert()); // hacia qué lado se cierra cada dedo
    for (const D of dedos) { const q = D[0].q, p = V(0.03, 0, 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(EZ, 0.4)).applyQuaternion(q), r = V(0.03, 0, 0).applyQuaternion(q); D.sg = p.sub(r).dot(loc) > 0 ? 1 : -1; }
    MANO[s] = { l, k, dedos, ref: ref.multiply(qh) }; }
  const qz = new THREE.Quaternion(), cerrar = (s, v, p) => { const H = MANO[s]; H.dedos.forEach((D, d) => D.forEach((f, j) => lq[f.i].copy(f.q).multiply(qz.setFromAxisAngle(EZ, D.sg * (d ? [0.62, 0.9, 0.7][j] * v : [0.1, 0.45, 0.5][j] * p))))); };
  const dedosDe = s => { for (const D of MANO[s].dedos) for (const f of D) { const p = PERSONAS.padres[f.i]; wp[f.i].copy(fig.off[f.i]).applyQuaternion(wq[p]).add(wp[p]); wq[f.i].multiplyQuaternions(wq[p], lq[f.i]); } };
  const animar = (e, dt) => { cerrar('I', 0.12, 0); cerrar('D', 0.12, 0); fig.animar(e, dt); };
  // ---- Sentado al volante (w = 0..1) y mano al tirador (al = 0..1, lado del brazo)
  const sen = fig.clip('sentado'), qs = new THREE.Quaternion(), EX = V(1, 0, 0), EY = V(0, 1, 0), ALTO = 0.915;
  const sentar = (w, al = 0, lado = 'I', vol = 0, mira = 0) => { if (w > 0.001) { const pie = fig.pies.map(f => wp[f.c].clone()), pq = fig.pies.map(f => wq[f.c].clone()), y0 = wp[0].y, z0 = wp[0].z; for (let i = 0; i < F.NC; i++) { qs.fromArray(sen.Q, i * 4); qs.normalize(); lq[i].slerp(qs, w); } pel.set(lerp(pel.x, 0, w), lerp(y0, ALTO, w), lerp(z0, 0, w)); fig.colocar(); fig.gira(0, EX, -0.1 * w);
      fig.pies.forEach((f, i) => { fig.llevar(f.a, f.b, f.c, lerp(pie[i].x, 0.12 * f.k, w), lerp(pie[i].y, ALTO - 0.11, w), lerp(pie[i].z, 0.74, w), V(0.12 * f.k, 1, 0.5)); qs.setFromAxisAngle(EX, -0.75).multiply(fig.Bq[f.c]); fig.orienta(f.c, pq[i].slerp(qs, w)); }); fig.gira(I.Neck, EY, mira * 0.5 * w); fig.gira(I.Head, EY, mira * 0.5 * w); }
    if (al > 0.001) { const l = MANO[lado].l, k = MANO[lado].k, h = wp[I[l + '_Hand']], a = wp[I[l + '_UpperArm']]; fig.llevar(I[l + '_UpperArm'], I[l + '_Forearm'], I[l + '_Hand'], lerp(h.x, a.x + 0.06 * k, al), lerp(h.y, a.y - 0.38, al), lerp(h.z, a.z + 0.4, al), V(0.3 * k, -1, -0.4)); } fig.aplicar(); };
  // Lleva la muñeca a un punto (en el espacio del grupo), con el codo hacia abajo y afuera
  const agarrar = (s, punto, peso, palma) => { const H = MANO[s], h = I[H.l + '_Hand'], m = wp[h]; fig.llevar(I[H.l + '_UpperArm'], I[H.l + '_Forearm'], h, lerp(m.x, punto.x, peso), lerp(m.y, punto.y, peso), lerp(m.z, punto.z, peso), V(0.45 * H.k, -1, -0.1)); fig.orienta(h, wq[h].clone().slerp(qs.copy(palma).multiply(H.ref), peso)); cerrar(s, lerp(0.12, 1, peso), peso); dedosDe(s); fig.aplicar(); };
  return { grupo: fig.grupo, huesos: { cadera: fig.huesos[0], cabeza: fig.huesos[I.Head] }, figura: fig, animar, zancada: fig.zancada, sentar, agarrar, primera };
};
