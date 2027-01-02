// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-02
// NUBES. Cúmulos con volumen, generados con ruido 3D; el viento los mueve y van cambiando de forma.
// Se calculan a tiras sobre un mapa de la bóveda del cielo, para que un móvil pueda con ellas: el cielo solo lee y funde los dos últimos mapas.
window.crearNubes = (renderer, U, luna, N, PASOS) => {
  'use strict';
  const VIENTO = [13, 5], BASE = 1150, TECHO = 2500;
  // ---- Ruido 3D que se repite sin costura: R masas, G borbotones, B velos
  const ruido = (() => {
    const S = 64, d = new Uint8Array(S * S * S * 4), lerp = (a, b, t) => a + (b - a) * t, cur = t => t * t * t * (t * (t * 6 - 15) + 10); let q = 90731; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    // ruido de gradiente: sin la cuadrícula que deja el de valores
    const perlin = f => { const g = new Float32Array(f * f * f * 3); for (let i = 0; i < g.length; i += 3) { const z = r() * 2 - 1, a = r() * 6.2831853, c = Math.sqrt(1 - z * z); g[i] = c * Math.cos(a); g[i + 1] = c * Math.sin(a); g[i + 2] = z; } const o = new Float32Array(S * S * S), k = f / S;
      for (let z = 0, n = 0; z < S; z++) { const pz = z * k, iz = pz | 0, fz = pz - iz, wz = cur(fz); for (let y = 0; y < S; y++) { const py = y * k, iy = py | 0, fy = py - iy, wy = cur(fy); for (let x = 0; x < S; x++, n++) { const px = x * k, ix = px | 0, fx = px - ix, wx = cur(fx), e = (a, b, c) => { const i = (((iz + c) % f) * f * f + ((iy + b) % f) * f + (ix + a) % f) * 3; return g[i] * (fx - a) + g[i + 1] * (fy - b) + g[i + 2] * (fz - c); }; o[n] = lerp(lerp(lerp(e(0, 0, 0), e(1, 0, 0), wx), lerp(e(0, 1, 0), e(1, 1, 0), wx), wy), lerp(lerp(e(0, 0, 1), e(1, 0, 1), wx), lerp(e(0, 1, 1), e(1, 1, 1), wx), wy), wz); } } } return o; };
    // ruido celular: los bultos redondos de coliflor
    const celdas = f => { const c = new Float32Array(f * f * f * 3).map(r), o = new Float32Array(S * S * S), k = f / S; for (let z = 0, n = 0; z < S; z++) { const pz = z * k, iz = pz | 0, fz = pz - iz; for (let y = 0; y < S; y++) { const py = y * k, iy = py | 0, fy = py - iy; for (let x = 0; x < S; x++, n++) { const px = x * k, ix = px | 0, fx = px - ix; let m = 1; for (let c3 = -1; c3 < 2; c3++) { const jz = (iz + c3 + f) % f * f; for (let b = -1; b < 2; b++) { const jy = (jz + (iy + b + f) % f) * f; for (let a = -1; a < 2; a++) { const i = (jy + (ix + a + f) % f) * 3, dx = a + c[i] - fx, dy = b + c[i + 1] - fy, dz = c3 + c[i + 2] - fz, l = dx * dx + dy * dy + dz * dz; if (l < m) m = l; } } } o[n] = 1 - Math.sqrt(m); } } } return o; };
    const p4 = perlin(4), p8 = perlin(8), p16 = perlin(16), c4 = celdas(4), c8 = celdas(8), c16 = celdas(16), b = v => Math.max(0, Math.min(255, v * 255));
    for (let i = 0; i < p4.length; i++) { const p = 0.5 + p4[i] * 0.62 + p8[i] * 0.34 + p16[i] * 0.18, w = c4[i] * 0.6 + c8[i] * 0.28 + c16[i] * 0.12; d[i * 4] = b(p * 0.5 + w * 0.62 - 0.06); d[i * 4 + 1] = b(c8[i] * 0.62 + c16[i] * 0.38); d[i * 4 + 2] = b(p); d[i * 4 + 3] = 255; }
    const t = new THREE.Data3DTexture(d, S, S, S); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();

  // ---- Un mapa: la media esfera del cielo vista desde abajo. R luz del sol, G luz del cielo, B lo cerca que está, A lo que tapa
  const mapa = () => { const m = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }); m.texture.generateMipmaps = false; m.scissorTest = true; return { m, t: 0 }; };
  let A = mapa(), B = mapa(), C = mapa(), fila = 0, mezcla = 0, ahora = 0, listo = false, solo = true, tAnt = null;
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: { ruido: { value: ruido }, luz: { value: new THREE.Vector3() }, t: { value: 0 }, uCub: U.uCub }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler3D ruido; uniform vec3 luz; uniform float t, uCub; const float RT = 6371e3, H0 = ${BASE}., H1 = ${TECHO}.;
    float dens(vec3 p, bool fino){ float h = (p.y - H0) / (H1 - H0); if (h < 0. || h > 1.) return 0.; vec3 q = vec3(p.x - ${VIENTO[0]}. * t, p.y, p.z - ${VIENTO[1]}. * t);
      float zona = texture(ruido, vec3(mat2(.8, .6, -.6, .8) * q.xz / 21000., t * .0007 + .3)).b, cub = clamp((smoothstep(.3, .72, zona) * .35 + .13) * uCub, .03, .95);
      vec4 r = texture(ruido, q.xzy / vec3(6200., 6200., 5200.) + vec3(0., 0., t * .0012)); float alto = .35 + .65 * smoothstep(.18, .5, cub), perf = smoothstep(0., .09, h) * (1. - smoothstep(alto * .35, alto, h));
      float d = (r.r * (.55 + .45 * perf) + perf * .2 - (1. - cub)) / cub; d = min(d, perf); if (d <= 0.) return 0.;
      if (fino) { float g = texture(ruido, q.xzy / 1350. + vec3(0., 0., -t * .006)).g * .65 + texture(ruido, q.zxy / 470. + vec3(0., 0., -t * .012)).g * .35; d -= (1. - g) * .6 * (1. - d * .55); }
      return clamp(d * 2.6, 0., 1.); }
    float capa(float y, float h){ float b = RT * y; return sqrt(b * b + 2. * RT * h) - b; }
    void main(){ vec2 q = (u - .5) * 2.04; float r2 = dot(q, q); vec3 v = normalize(vec3(2. * q.x, max(1. - r2, .004), 2. * q.y)); gl_FragColor = vec4(0.); if (r2 > 1.06) return;
      float d0 = capa(v.y, H0), d1 = min(capa(v.y, H1), d0 + ${PASOS < 40 ? 6500 : 8000}.), ds = (d1 - d0) / ${PASOS}., T = 1.; float az = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 L = normalize(vec3(luz.x, max(luz.y, .12), luz.z)); float sol = 0., cie = 0., cer = 0.;
      for (int i = 0; i < ${PASOS}; i++) { float s = d0 + ds * (float(i) + az); vec3 p = v * s; p.y += dot(p.xz, p.xz) / (2. * RT); float d = dens(p, true); if (d < .004) continue;
        float o = 0., a = 0.; ${[70, 180, 380, 760].map(l => `o += dens(p + L * ${l}., ${l < 200}) * (${l}. - a); a = ${l}.;`).join(' ')}
        float h = clamp((p.y - H0) / (H1 - H0), 0., 1.), tr = exp(-d * ds * .0085), w = T * (1. - tr), lu = exp(-o * .0075) * .72 + exp(-o * .0016) * .28; lu *= mix(1., 1. - exp(-d * 9.), .35);
        sol += w * lu; cie += w * (.42 + .58 * sqrt(h)); cer += w * exp(-s / 26000.); T *= tr; if (T < .012) break; }
      float al = (1. - T) / .988; al = min(al, 1.); gl_FragColor = sqrt(clamp(vec4(sol, cie, cer, al), 0., 1.)); }` });
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), eO = new THREE.Scene(); eO.add(tri); tri.frustumCulled = false;
  const filas = (M, y0, y1) => { if (y1 <= y0) return; const ant = renderer.getRenderTarget(); M.m.scissor.set(0, y0, N, y1 - y0); mat.uniforms.t.value = M.t; renderer.setRenderTarget(M.m); renderer.render(eO, cO); renderer.setRenderTarget(ant); };
  const mira = () => mat.uniforms.luz.value.lerpVectors(luna, U.uSol.value, U.uDia.value > 0.35 ? 1 : 0).normalize();
  const V = { nA: { value: null }, nB: { value: null }, nD: { value: new THREE.Vector3() }, ruido: { value: ruido } }, dar = () => { V.nA.value = A.m.texture; V.nB.value = (solo ? A : B).m.texture; V.nD.value.set(ahora - A.t, ahora - (solo ? A : B).t, mezcla); };
  // todo de golpe: al empezar y cuando el móvil ha vaciado la gráfica
  const todo = () => { mira(); A.t = ahora; solo = true; for (let y = 0; y < N; y += 128) filas(A, y, Math.min(N, y + 128)); fila = 0; mezcla = 0; listo = true; dar(); };
  // cada cuadro: unas filas del mapa siguiente. Con la hora cambiando va más deprisa, para que la luz no se quede atrás
  const paso = (t, prisa) => { if (!listo) todo(); const dt = tAnt == null ? 0 : Math.max(0, Math.min(0.1, t - tAnt)); tAnt = t; if (!dt) return; ahora += dt; const dur = prisa ? 1.2 : 5; mezcla = Math.min(1, mezcla + dt / dur);
    if (!fila) { mira(); C.t = ahora + dur; } const y = Math.min(N, Math.ceil(N * mezcla)); filas(C, fila, y); fila = y; if (mezcla >= 1) { if (solo) { [B, C] = [C, B]; solo = false; } else [A, B, C] = [B, C, A]; fila = 0; mezcla = 0; } dar(); };
  // ---- Lo que lee el cielo
  const GLSL = `uniform sampler2D nA, nB; uniform vec3 nD; uniform sampler3D ruido;
    vec4 nubeEn(vec3 v, sampler2D m, float dt){ float b = 6371e3 * v.y, s = sqrt(b * b + 2. * 6371e3 * 1500.) - b; vec3 p = v * s; p.xz -= vec2(${VIENTO[0]}., ${VIENTO[1]}.) * dt; p = normalize(p); vec2 w = p.xz / (1. + p.y) / 2.04 + .5, e = vec2(.9, .35) / ${N}.; /* cuatro lecturas: borran el punteado del cálculo */ vec4 c = (texture2D(m, w + e) + texture2D(m, w - e) + texture2D(m, w + vec2(-e.y, e.x)) + texture2D(m, w + vec2(e.y, -e.x))) * .25; return c * c; }
    vec4 nubes(vec3 v){ return mix(nubeEn(v, nA, nD.x), nubeEn(v, nB, nD.y), nD.z); }
    float velos(vec3 v, float t){ vec2 q = v.xz / (v.y + .12); q = mat2(.86, .5, -.5, .86) * q + vec2(t * .0006, 0.); float a = texture(ruido, vec3(q * vec2(.05, .17), .2 + t * .0004)).b, b = texture(ruido, vec3(q * vec2(.21, .9) + a * .5, .6)).b, c = texture(ruido, vec3(q * vec2(.06, .05) + .4, .8)).b; return smoothstep(.42, .85, a * .55 + b * .45) * smoothstep(.4, .7, c); }`;
  return { V, GLSL, paso, todo };
};
