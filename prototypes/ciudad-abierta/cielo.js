// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// CIELO. Atmósfera por dispersión de la luz, nubes, estrellas, luna y hora del día.
// También reparte a todos los materiales lo que comparten: niebla en los valles y luz de las farolas.
window.crearCielo = (renderer, escena, CHEAP, LIGERO) => {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const punto = new THREE.DataTexture(new Uint8Array(4), 1, 1); punto.needsUpdate = true;
  const U = { uSol: { value: new THREE.Vector3(0, 1, 0) }, uSolC: { value: new THREE.Color() }, uNieC: { value: new THREE.Color() }, uNie: { value: new THREE.Vector3(0.0003, 0.0012, 1 / 26) }, uNoche: { value: 0 }, uLamp: { value: punto }, uLado: { value: 1 }, uMar: { value: -1e4 }, uT: { value: 0 }, uDia: { value: 1 } };
  const NIEBLA = `
  uniform vec3 uSol, uSolC, uNieC, uNie; uniform float uNoche, uLado, uMar, uT, uDia; uniform sampler2D uLamp; varying vec3 vWP;
  vec3 conNiebla(vec3 c, vec3 wp) { vec3 d = wp - cameraPosition; float L = length(d); d /= max(L, 1e-3); float b = uNie.z, y = max(cameraPosition.y, -12.) + 8., k = d.y * b; float f = uNie.y * exp(-y * b) * (abs(k * L) > 1e-3 ? (1. - exp(-clamp(k * L, -40., 40.))) / k : L); float q = 1. - exp(-(uNie.x * L + min(f, 6.))); float s = max(dot(d, uSol), 0.); return mix(c, uNieC * (.88 + .12 * s) + uSolC * (pow(s, 7.) * .15 + pow(s, 60.) * .1) * pow(1. - clamp(uSol.y, 0., 1.), 3.), q); }`;
  // Viste un material: niebla por altura, farolas de noche y, si toca, cáusticas bajo el agua
  const vestir = (m) => { if (m.userData.vestido || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial) || m.userData.solo) return m; m.userData.vestido = true; const dentro = m.onBeforeCompile, clave = String(dentro) + (m.userData.clave || ''), std = !!m.isMeshStandardMaterial; m.fog = false;
    m.onBeforeCompile = (sh, r) => { dentro.call(m, sh, r); Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <fog_vertex>', 'vWP = cameraPosition + mvPosition.xyz * mat3(viewMatrix);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NIEBLA).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = conNiebla(gl_FragColor.rgb, vWP);\n#include <tonemapping_fragment>');
      if (std) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (uNoche > 0.001) { vec2 lu = vWP.xz / uLado + .5; if (all(greaterThan(lu, vec2(0.))) && all(lessThan(lu, vec2(1.)))) { vec4 lm = texture2D(uLamp, lu); float al = vWP.y - lm.a; vec3 nW = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += lm.rgb * uNoche * smoothstep(7.5, 2., al) * (.3 + .7 * clamp(nW.y, 0., 1.)) * diffuseColor.rgb; } }
      if (vWP.y < uMar) { vec2 q = vWP.xz * .55; float c = 0.; mat2 R = mat2(.8, -.6, .6, .8); float t = uT * .9; for (int i = 0; i < 3; i++) { q = R * q * 1.25; c += pow(1. - abs(sin(q.x + sin(q.y * 1.3 + t) * 1.1 + t * .6)) , 5.) ; } float pr = uMar - vWP.y; reflectedLight.directDiffuse *= 1. + c * 1.4 * smoothstep(0., .35, pr); reflectedLight.directDiffuse *= exp(-pr * vec3(.5, .16, .12)); reflectedLight.indirectDiffuse *= exp(-pr * vec3(.5, .16, .12)); }`); };
    m.customProgramCacheKey = () => clave + '·v'; m.needsUpdate = true; return m; };

  // ---- Atmósfera: se calcula una vez por hora en una textura pequeña
  const ATM = `const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6), OZ = vec3(.65e-6, 1.88e-6, .085e-6); const float BM = 12e-6, RT = 6371e3, RA = 6471e3;
  float aEsfera(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; return h < 0. ? -1. : -b + sqrt(h); }
  vec2 dens(float h) { return exp(-max(h, 0.) / vec2(8000., 1200.)); }
  vec3 cieloDe(vec3 d, vec3 sol) { vec3 o = vec3(0., RT + 60., 0.); d.y = max(d.y, .0005); d = normalize(d); float L = aEsfera(o, d, RA), mu = dot(d, sol), pr = .0597 * (1. + mu * mu), g = .78, pm = .1194 * (1. - g * g) * (1. + mu * mu) / ((2. + g * g) * pow(1. + g * g - 2. * g * mu, 1.5)); vec2 D = vec2(0.); vec3 R = vec3(0.), M = vec3(0.), E = vec3(0.); float ant = 0.;
    for (int i = 0; i < 20; i++) { float t = L * pow((float(i) + 1.) / 20., 1.8), ds = t - ant; vec3 p = o + d * (ant + ds * .5); ant = t; float h = length(p) - RT; vec2 de = dens(h) * ds; D += de; float sombra = smoothstep(-.02, .02, dot(normalize(p), sol) + sqrt(max(0., 1. - pow(RT / length(p), 2.)))); float LS = aEsfera(p, sol, RA); vec2 DS = vec2(0.); for (int j = 0; j < 6; j++) { vec3 q = p + sol * LS * (float(j) + .5) / 6.; DS += dens(length(q) - RT) * LS / 6.; }
      vec3 tr = exp(-(BR + OZ) * (D.x + DS.x) - BM * 1.1 * (D.y + DS.y)) * sombra; R += tr * de.x; M += tr * de.y; E += exp(-(BR + OZ) * D.x - BM * 1.1 * D.y) * (BR * de.x + BM * de.y) * smoothstep(-.18, .25, sol.y); }
    return 20. * (R * BR * pr + M * BM * pm) + E * vec3(.10, .15, .21) * .8; }`;
  const lut = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType, depthBuffer: false }); lut.texture.wrapS = THREE.RepeatWrapping;
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), eO = new THREE.Scene(); eO.add(tri); tri.frustumCulled = false;
  const mLut = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { sol: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform vec3 sol;' + ATM + 'void main(){ float a = u.x * 6.2831853, y = u.y * u.y, c = sqrt(1. - y * y); vec3 c3 = cieloDe(vec3(sin(a) * c, y, cos(a) * c), sol); float ba = smoothstep(.35, .03, sol.y); c3 *= mix(vec3(1.), vec3(1.12, .86, .92), ba); gl_FragColor = vec4(c3 / (1. + ba * .22 * max(c3.r, c3.g)), 1.); }' });
  const trans = el => { const RT = 6371e3, RA = 6471e3, s = Math.sin(el), c = Math.cos(el); const L = -RT * s + Math.sqrt(Math.max(0, RT * RT * s * s + RA * RA - RT * RT)); let r = 0, m = 0; for (let i = 0; i < 40; i++) { const t = L * (i + 0.5) / 40, h = Math.hypot(c * t, RT + s * t) - RT; r += Math.exp(-Math.max(0, h) / 8000) * L / 40; m += Math.exp(-Math.max(0, h) / 1200) * L / 40; } return [6.45e-6, 15.4e-6, 33.2e-6].map(b => Math.exp(-b * r - 13e-6 * m)); };

  const LUNA = new THREE.Vector3(0.45, 0.5, 0.6).normalize(), nubes = crearNubes(renderer, U, LUNA, CHEAP ? 256 : LIGERO ? 1024 : 1536, CHEAP ? 16 : LIGERO ? 32 : 48);
  const domo = new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, lut: { value: lut.texture }, ...nubes.V, luna: { value: LUNA }, disco: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uSol, uSolC, luna, uNieC; uniform float uT, uNoche, uDia, disco; uniform sampler2D lut;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fb(vec2 p){ float a = .5, r = 0.; for (int i = 0; i < 6; i++) { r += a*n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.; a *= .5; } return r; }
    vec3 cie(vec3 v){ float y = max(v.y, 0.); return texture2D(lut, vec2(atan(v.x, v.z) / 6.2831853, sqrt(y))).rgb; }
    vec3 estrellas(vec3 v){ vec3 r = vec3(0.); for (int k = 0; k < 2; k++) { float e = k == 0 ? 90. : 210.; vec3 a = abs(v); vec2 q; float id; if (a.x > a.y && a.x > a.z) { q = v.yz / a.x; id = sign(v.x); } else if (a.y > a.z) { q = v.xz / a.y; id = 3. + sign(v.y); } else { q = v.xy / a.z; id = 6. + sign(v.z); } q *= e; vec2 c = floor(q); float s = h(c + id * 31.7), w = k == 0 ? .955 : .93; if (s > w) { vec2 o = vec2(h(c + 5.1), h(c + 9.7)) * .6 + .2; float l = length(fract(q) - o), b = pow((s - w) / (1. - w), 3.); vec3 col = mix(vec3(1., .75, .55), vec3(.65, .8, 1.), h(c + 2.3)); r += col * smoothstep(.17, 0., l) * (.15 + b * 2.6) * (.8 + .2 * sin(uT * (2. + 5. * s) + s * 90.)); } } float via = exp(-pow(dot(v, normalize(vec3(.55, .35, -.75))) * 3.2, 2.)); r += vec3(.055, .06, .085) * via * fb(v.xz * 5. + v.y * 3.) ; return r; }
    ${nubes.GLSL}
    void main(){ vec3 v = normalize(d); vec3 c = cie(v); float s = max(dot(v, uSol), 0.);
      vec3 no = mix(vec3(.011, .016, .03), vec3(.003, .005, .012), smoothstep(0., .5, v.y)) + vec3(.03, .018, .008) * exp(-max(v.y, 0.) * 9.); c += no * (1. - uDia);
      vec3 astro = estrellas(v) * uNoche * smoothstep(.0, .25, v.y) * (1. - uDia); float lu = dot(v, luna), md = smoothstep(.99955, .99965, lu); vec3 q3 = (v - luna) * 42.; astro = mix(astro, vec3(.85, .9, 1.) * (1.5 - .8 * fb(q3.xy * 2.6 + 4.)) , md * (1. - uDia)); astro += vec3(.3, .4, .6) * (pow(max(lu, 0.), 900.) * .35 + pow(max(lu, 0.), 40.) * .025) * (1. - uDia);
      c += uSolC * disco * (smoothstep(.99993, .99997, s) * 60. + pow(s, 1800.) * .8);
      if (v.y > .002) { float ve = velos(v, uT) * smoothstep(.04, .3, v.y); c = mix(c, c * .75 + uSolC * .09 + cie(vec3(0., .6, 0.)) * .25, ve * .5 * uDia); astro *= 1. - ve * .6;
        vec4 nu = nubes(v); float m = nu.a * smoothstep(.002, .05, v.y); if (m > .002) { vec3 q = nu.rgb / max(nu.a, .004); float halo = mix(pow(s, 6.) * .35 + pow(s, 40.) * .9 * (1. - nu.a * .7), pow(max(lu, 0.), 12.) * .6, 1. - uDia);
          vec3 cen = cie(vec3(0., .6, 0.)), sl = mix(vec3(.05, .06, .085), uSolC, uDia), am = mix(vec3(.010, .013, .021), cen * .62 + cie(vec3(v.x, .25, v.z)) * .22 + uNieC * .16, uDia); vec3 cn = sl * q.r * (.34 + halo * .55) + am * q.g; c = mix(c, mix(c, cn, min(q.b * 1.12, 1.)), m); astro *= 1. - m; } }
      c += astro; c = mix(uNieC, c, smoothstep(-.01, .06, v.y));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); domo.frustumCulled = false; domo.material.userData.solo = true; escena.add(domo);
  // ---- Reflejos del entorno
  const pm = new THREE.PMREMGenerator(renderer), eE = new THREE.Scene(), dE = new THREE.Mesh(domo.geometry, domo.material), sue = new THREE.Mesh(new THREE.CircleGeometry(900, 32), new THREE.MeshBasicMaterial({ fog: false })); sue.rotation.x = -Math.PI / 2; sue.position.y = -14; eE.add(dE, sue); let rtE = null;
  const reflejos = () => { const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; domo.material.uniforms.disco.value = 0; sue.material.color.copy(U.uNieC.value).multiplyScalar(0.42); const n = pm.fromScene(eE, 0.015, 1, 6000); domo.material.uniforms.disco.value = 1; renderer.toneMapping = tm; if (rtE) rtE.dispose(); rtE = n; escena.environment = n.texture; };
  // ---- Luces y hora
  const luz = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xbfd3e6, 0x8a7a60, 1); luz.castShadow = true; escena.add(luz, luz.target, hemi);
  const HORAS = [{ n: 'Mañana', el: 44, az: 55 }, { n: 'Tarde', el: 31, az: -33 }, { n: 'Atardecer', el: 4.2, az: -38 }, { n: 'Noche', el: -24, az: -50 }], dir = new THREE.Vector3(), lunaD = domo.material.uniforms.luna.value, E = { expo: 1, noche: 0, dia: 1, t: 1, meta: 1, luzDir: new THREE.Vector3(), rayos: 1 };
  const buf = new Uint16Array(4 * 256);
  let hecho = false, rehago = false;
  const poner = (t, conReflejos) => { const a = HORAS[Math.floor(t) % 4], b = HORAS[(Math.floor(t) + 1) % 4], k = t - Math.floor(t), el = lerp(a.el, b.el, k), az = (Math.floor(t) % 4 === 3 ? b.az : lerp(a.az, b.az, k)) * Math.PI / 180, r = el * Math.PI / 180; dir.set(Math.sin(az) * Math.cos(r), Math.sin(r), Math.cos(az) * Math.cos(r));
    U.uSol.value.copy(dir); mLut.uniforms.sol.value.copy(dir); const dia = sm(-9, 5, el), noche = 1 - sm(-5, 3.5, el); E.dia = dia; E.noche = noche; U.uDia.value = dia; U.uNoche.value = noche;
    tri.material = mLut; const ant = renderer.getRenderTarget(); renderer.setRenderTarget(lut); renderer.render(eO, cO); // color del horizonte: media de la franja baja
    renderer.readRenderTargetPixels(lut, 0, 30, 256, 1, buf); renderer.setRenderTarget(ant); let c = [0, 0, 0]; for (let i = 0; i < 256; i++) for (let j = 0; j < 3; j++) c[j] += THREE.DataUtils.fromHalfFloat(buf[i * 4 + j]) / 256; U.uNieC.value.setRGB(c[0] * 0.92 + 0.02 * (1 - dia), c[1] * 0.92 + 0.019 * (1 - dia), c[2] * 0.92 + 0.026 * (1 - dia));
    const tr = trans(Math.max(r, -0.01)), vis = sm(-1.5, 4, el), luna = sm(-8, -14, el); U.uSolC.value.setRGB(...tr.map(q => q * 5.6 * sm(-3, 2, el)));
    if (luna > 0) { luz.color.setRGB(0.5, 0.64, 1); luz.intensity = 0.42 * luna; E.luzDir.copy(lunaD); } else { const m = Math.max(...tr); luz.color.setRGB(tr[0] / m, tr[1] / m, tr[2] / m); luz.intensity = 5.6 * m * vis; E.luzDir.copy(dir); if (E.luzDir.y < 0.05) { E.luzDir.y = 0.05; E.luzDir.normalize(); } }
    if (!hecho || rehago) { nubes.todo(); hecho = true; } hemi.intensity = lerp(0.2, 0.55, dia); hemi.color.setRGB(lerp(0.3, 0.6, dia), lerp(0.4, 0.72, dia), lerp(0.75, 0.9, dia)); escena.environmentIntensity = lerp(1.3, 1.0, dia); E.expo = lerp(1.9, lerp(1.08, 1.0, sm(3, 28, el)), dia); E.rayos = luna > 0 ? 0.25 : vis * lerp(1.7, 0.8, sm(4, 35, el)); U.uNie.value.set(lerp(0.00032, 0.00024, sm(5, 30, el)), lerp(0.0021, 0.0011, sm(4, 32, el)), 1 / 24); if (conReflejos) reflejos(); };
  let cuenta = 0; const paso = dt => { if (E.t === E.meta) return; const d = E.meta - E.t, v = dt / 4.5; E.t = Math.abs(d) < v ? E.meta : E.t + Math.sign(d) * v; const fin = E.t === E.meta; if (fin && E.t >= 4) { E.t -= 4; E.meta -= 4; } cuenta++; if (fin || cuenta % 3 === 0) poner(E.t, fin || cuenta % 18 === 0); };
  const siguiente = () => { E.meta = Math.floor(E.meta) + 1; return HORAS[E.meta % 4].n; };
  const rehacer = () => { rehago = true; poner(E.t, true); rehago = false; }; // el móvil puede vaciar la gráfica al pasar a segundo plano
  return { U, rehacer, nubes: t => nubes.paso(t, E.t !== E.meta), vestir, domo, luz, E, poner, paso, siguiente, HORAS, NIEBLA };
};
