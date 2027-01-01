// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// EL MAR. Olas, color según la profundidad, espuma en la orilla y reflejo del cielo.
window.crearMar = (MAPA, mundo, cielo, CHEAP) => {
  'use strict';
  if (!MAPA.mar) return null;
  const Y = MAPA.mar.nivel, m = MAPA.tamano / 2, grupo = new THREE.Group(), p = [], ix = [], paso = CHEAP ? 10 : 2.5, N = MAPA.tamano / paso + 1;
  cielo.U.uMar.value = Y;
  // Rejilla fina solo donde hay agua dentro del mapa; fuera, cuatro planos hasta el horizonte
  const id = new Map(), v = (i, j) => { const k = j * N + i; if (!id.has(k)) { const x = -m + i * paso, z = -m + j * paso; id.set(k, p.length / 3); p.push(x, mundo.relieve(x, z), z); } return id.get(k); };
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const x = -m + i * paso, z = -m + j * paso; if (Math.min(mundo.relieve(x, z), mundo.relieve(x + paso, z + paso), mundo.relieve(x + paso, z), mundo.relieve(x, z + paso)) < Y + 0.6) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); ix.push(a, d, b, b, d, c); } }
  const L = 5200; for (const [x0, z0, x1, z1] of [[-L, m, L, L], [-L, -L, L, -m], [-L, -m, -m, m], [m, -m, L, m]]) { const k = p.length / 3; p.push(x0, -60, z0, x1, -60, z0, x1, -60, z1, x0, -60, z1); ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(), pos = new Float32Array(p), fon = new Float32Array(p.length / 3), nor = new Float32Array(p.length); for (let k = 0; k < fon.length; k++) { fon[k] = pos[k * 3 + 1]; pos[k * 3 + 1] = Y; nor[k * 3 + 1] = 1; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('fondo', new THREE.BufferAttribute(fon, 1)); g.setIndex(ix);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0, transparent: true, envMapIntensity: 1.1 }), OLA = `
  float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
  float rompe(float pr, vec2 w, float t){ return pr * 2.1 + t * .75 + no(w * .05) * 5.; }`;
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fondo; varying float vPr; uniform float uT;' + OLA).replace('#include <begin_vertex>', `#include <begin_vertex>
    vPr = ${Y.toFixed(2)} - fondo; vec2 w = position.xz; float bo = smoothstep(${m.toFixed(1)}, ${(m - 50).toFixed(1)}, max(abs(w.x), abs(w.y))); float s = pow(.5 + .5 * sin(rompe(vPr, w, uT)), 3.) * smoothstep(3.2, .9, vPr) * smoothstep(-.1, .5, vPr);
    transformed.y += bo * (.1 * sin(w.x * .11 + w.y * .21 + uT * 1.1) + .07 * sin(w.x * -.23 + w.y * .17 + uT * 1.5) + .05 * sin(w.y * .4 + uT * 1.9) + .34 * s + .05 * sin(uT * .75));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPr;' + OLA).replace('#include <normal_fragment_maps>', `
    float dis = length(vWP - cameraPosition), pr = max(vWP.y - ${Y.toFixed(2)} + vPr, 0.); vec2 w = vWP.xz, gr = vec2(0.); float am = .055, fr = .55; mat2 R = mat2(.8, .6, -.6, .8); vec2 dd = vec2(.35, .94);
    for (int i = 0; i < 9; i++) { float ph = dot(w, dd) * fr + uT * sqrt(fr * 6.) + no(w * fr * .23 + float(i) * 7.) * 5.; float q = exp(-dis * fr * .0045) ; gr += dd * cos(ph) * am * q; fr *= 1.62; am *= .93; dd = R * R * dd; }
    gr += (vec2(no(w * .03 + uT * .05), no(w * .03 + 50. - uT * .04)) - .5) * .05; vec3 nW = normalize(vec3(-gr.x, 1., -gr.y)); normal = normalize((viewMatrix * vec4(nW, 0.)).xyz);
    float ban = pow(.5 + .5 * sin(rompe(vPr, w, uT)), 7.) * smoothstep(3., 1., vPr) * smoothstep(0., .25, pr); float tr = no(w * 1.7 + uT * .25) * .55 + no(w * 5.3 - uT * .3) * .45; float esp = smoothstep(.32, .62, tr + ban * .75 + smoothstep(.45, .0, pr) * .55 - .42) * max(ban, smoothstep(.55, .05, pr)) ; esp = clamp(esp * 1.5, 0., 1.) * smoothstep(260., 60., dis);
    vec3 hondo = mix(vec3(.03, .17, .17), vec3(.006, .04, .062), smoothstep(.5, 7., pr)); diffuseColor.rgb = mix(hondo, vec3(.82, .86, .86), esp); float vis = max(dot(normal, normalize(vViewPosition)), 0.);
    diffuseColor.a = mix(1. - exp(-pr * 1.05 / max(vis, .25)), 1., esp * .95) * smoothstep(.0, .06, pr); diffuseColor.a = max(diffuseColor.a, (.02 + .98 * pow(1. - vis, 5.)) * smoothstep(0., .1, pr)); roughnessFactor = mix(.06 + min(dis * .00022, .16), .9, esp);`); };
  const o = new THREE.Mesh(g, cielo.vestir(mat)); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 1; grupo.add(o); return { grupo, nivel: Y };
};
