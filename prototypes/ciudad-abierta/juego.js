// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// EL JUEGO: entrada, movimiento, cámara, luz, sonido y pantallas.
'use strict';
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const STEP = 1 / 60;
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 };
const CHEAP = params.get('render') === 'cheap';
let seed;
function rng() { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const events = [], $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, vuelta = a => Math.atan2(Math.sin(a), Math.cos(a)), hacia = (k, dt) => 1 - Math.exp(-k * dt);

// ---- Entrada
const down = new Set(), hit = new Set(), pressed = c => hit.has(c), raton = { x: 0, y: 0, t: -9 };
addEventListener('keydown', e => { startAudio(); if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
const lienzo = $('game'); let arrastre = false;
const capturar = () => { try { const p = lienzo.requestPointerLock && lienzo.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* sin captura: se puede arrastrar */ } };
for (const id of ['titulo', 'pausa']) $(id).addEventListener('click', () => { startAudio(); hit.add('Enter'); capturar(); });
lienzo.addEventListener('pointerdown', () => { startAudio(); arrastre = true; capturar(); }); addEventListener('pointerup', () => { arrastre = false; });
addEventListener('mousemove', e => { if (document.pointerLockElement !== lienzo && !arrastre) return; raton.x += clamp(e.movementX, -200, 200); raton.y += clamp(e.movementY, -200, 200); });
let libero = false; document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== lienzo && scene === 'play') libero = true; });
addEventListener('wheel', e => { if (scene === 'play') state.zoom = clamp(state.zoom * Math.exp(Math.sign(e.deltaY) * 0.1), 0.5, 2.6); }, { passive: true });

// ---- Sonido: pasos según el suelo, aire y pájaros
let audio = null, muted = false;
function startAudio() { if (!audio) { const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume; out.connect(ac.destination); audio = { ac, out };
    try { const L = ac.sampleRate * 2, b = ac.createBuffer(1, L, ac.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < L; i++) { const w = ((Math.sin(i * 12.9898) * 43758.5453) % 1); d[i] = w; } audio.ruido = b; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.11; s.connect(f).connect(g).connect(out); s.start(); } catch (e) { audio.ruido = null; } }
  if (audio.ac.state === 'suspended') audio.ac.resume(); }
function setMuted(m) { muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
addEventListener('tune', () => setMuted(muted));
function pisada(clase, fuerza) { if (!audio || muted || !audio.ruido) return; const ac = audio.ac, t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), blando = clase === 'parque' || clase === 'campo'; s.buffer = audio.ruido; f.type = 'bandpass'; f.Q.value = blando ? 0.5 : 1.1; f.frequency.value = (blando ? 480 : 980) * (0.9 + rng() * 0.25); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28 * fuerza * (blando ? 0.7 : 1), t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + (blando ? 0.15 : 0.085)); s.connect(f).connect(g).connect(audio.out); s.start(t, rng()); s.stop(t + 0.2); }
function pajaro() { if (!audio || muted) return; const ac = audio.ac, t = ac.currentTime, f0 = 2600 + rng() * 1500; for (let k = 0; k < 3; k++) { const o = ac.createOscillator(), g = ac.createGain(), a = t + k * 0.13; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f0 * 1.3, a + 0.07); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.018, a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.1); o.connect(g).connect(audio.out); o.start(a); o.stop(a + 0.12); } }

// ---- Escena, cielo y calidad
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !CHEAP, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = !CHEAP; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const esc3d = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.12, 6000);
const CALIDAD = [{ n: 'baja', max: 1, sombra: 1536 }, { n: 'media', max: 1.25, sombra: 2048 }, { n: 'alta', max: 1.75, sombra: 3072 }];
let calidad = CHEAP ? 0 : clamp(Number(params.get('calidad') || 2), 0, 2), aviso = null; // ?calidad=0, 1 o 2
const topePr = () => CHEAP ? 0.5 : Math.min(devicePixelRatio || 1, CALIDAD[calidad].max); let pr = topePr();
function fit() { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', fit); fit();
const cielo = crearCielo(renderer, esc3d, CHEAP), sol = cielo.luz; sol.shadow.mapSize.set(CALIDAD[calidad].sombra, CALIDAD[calidad].sombra); Object.assign(sol.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 420 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05;
const T = crearTexturas(CHEAP); if (MAPA.pueblo) texturasPueblo(T); const mundo = crearMundo(MAPA, T, CHEAP), pj = crearPersonaje(T), coches = crearCoches(MAPA, mundo, T, tune, CHEAP); pj.grupo.rotation.order = 'YXZ'; cielo.U.uLamp.value = mundo.mapaLuz; cielo.U.uLado.value = MAPA.tamano;
const mar = crearMar(MAPA, mundo, cielo, CHEAP), rastros = crearRastros(mundo, coches, cielo, CHEAP), efectos = CHEAP ? null : crearEfectos(renderer, cielo); esc3d.add(mundo.grupo, pj.grupo, coches.grupo, rastros.grupo); if (mar) esc3d.add(mar.grupo);
esc3d.traverse(o => { if (o.material) [].concat(o.material).forEach(cielo.vestir); });
const HORA0 = params.has('hora') ? clamp(Number(params.get('hora')), 0, 3) : 1; cielo.E.t = cielo.E.meta = HORA0; cielo.poner(HORA0, true); // ?hora=0 mañana, 1 tarde, 2 atardecer, 3 noche
function ponerCalidad(k) { calidad = k; pr = topePr(); fit(); sol.shadow.mapSize.set(CALIDAD[k].sombra, CALIDAD[k].sombra); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } }
const decir = t => { aviso = { t, hasta: clock.now() + 2.5 }; };

// Cuadro de instrumentos del coche propio: velocidad y vueltas
const relojes = document.createElement('canvas'); relojes.width = 512; relojes.height = 192; const relG = relojes.getContext('2d'), relT = new THREE.CanvasTexture(relojes); relT.colorSpace = THREE.SRGBColorSpace; relT.anisotropy = 4;
const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.12), new THREE.MeshBasicMaterial({ map: relT, toneMapped: false })); cuadro.visible = false; cuadro.matrixAutoUpdate = false; esc3d.add(cuadro); let relAnt = '';
function pintarRelojes(c) { const v = Math.abs(c.vf || 0) * 3.6, k = `${Math.round(v)},${Math.round((c.rev || 0) * 40)}`; if (k === relAnt) return; relAnt = k; const g = relG; g.fillStyle = '#0b0d0e'; g.fillRect(0, 0, 512, 192); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [x, f, n, m, rojo] of [[108, (c.rev || 0) * 0.8, 8, 1, 7], [404, v / 180, 9, 20, 99]]) { g.lineCap = 'butt'; for (let i = 0; i <= n; i++) { const a = Math.PI * (0.75 + 1.5 * i / n), q = Math.cos(a), w = Math.sin(a); g.strokeStyle = i >= rojo ? '#e0442e' : '#e9e4d8'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + q * 74, 98 + w * 74); g.lineTo(x + q * 86, 98 + w * 86); g.stroke(); if (m === 1 || i % 2 === 0) { g.fillStyle = '#e9e4d8'; g.font = '600 20px "Segoe UI", Arial'; g.fillText(i * m, x + q * 57, 98 + w * 57); } } const a = Math.PI * (0.75 + 1.5 * clamp(f, 0, 1)); g.strokeStyle = '#f2b661'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 98); g.lineTo(x + Math.cos(a) * 72, 98 + Math.sin(a) * 72); g.stroke(); g.fillStyle = '#f2b661'; g.beginPath(); g.arc(x, 98, 9, 0, 7); g.fill(); }
  g.fillStyle = '#f6f1e6'; g.font = '700 54px "Segoe UI", Arial'; g.fillText(Math.round(v), 256, 92); g.font = '600 20px "Segoe UI", Arial'; g.fillText('km/h', 256, 132); relT.needsUpdate = true; }

// ---- Partida
let primera = params.get('vista') === '1'; // primera persona: se conserva al reiniciar
const limP = p => primera ? clamp(p, -1.25, 1.3) : clamp(p, -0.55, 1.15);
let scene, state;
function reset() {
  coches.reset(); rastros.reset();
  seed = Number(params.get('seed')) || CONFIG.seed; const i = MAPA.inicio, y = mundo.suelo(i.x, i.z);
  state = { t: 0, x: i.x, y, z: i.z, vx: 0, vy: 0, vz: 0, rumbo: i.rumbo, aire: false, fase: 0, golpe: 0, incl: 0, acel: 0, coyote: 0, camR: i.rumbo - 0.06, camP: 0.1, zoom: 1, dist: tune.camara_distancia, yv: y, calle: '', metros: 0, modo: 'pie', coche: null, seq: 0, ant: { x: i.x, y, z: i.z } };
}
const cuerpo = { x: 0, y: 0, z: 0 };
function mover(dt) {
  const s = state; s.ant.x = s.x; s.ant.y = s.yv; s.ant.z = s.z; s.antR = s.rumbo;
  const on = (...c) => c.some(k => down.has(k)), ad = (on('KeyW', 'ArrowUp') ? 1 : 0) - (on('KeyS', 'ArrowDown') ? 1 : 0), la = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0), m = Math.hypot(ad, la);
  // Mirar
  if (raton.x || raton.y) { const k = 0.0022 * tune.sensibilidad; s.camR = vuelta(s.camR - raton.x * k); s.camP = limP(s.camP + raton.y * k); raton.x = raton.y = 0; raton.t = s.t; }
  else if (m && ad >= 0 && s.t - raton.t > 1.5 && !(primera && document.pointerLockElement)) s.camR = vuelta(s.camR - la * (ad ? 0.75 : 1.25) * dt); // sin ratón, la cámara acompaña al giro
  const ce = s.modo === 'pie' && !s.aire ? coches.cercano(s.x, s.y, s.z) : null; s.cerca = ce;
  if (ce && pressed('KeyE')) { subir(ce); return; }
  const corre = on('ShiftLeft', 'ShiftRight'), vmax = (corre ? tune.velocidad_correr : tune.velocidad_andar) * (primera && ad < 0 ? 0.65 : 1) * (MAPA.mar ? 1 - 0.6 * clamp((MAPA.mar.nivel - s.y - 0.1) / 0.9, 0, 1) : 1); let tx = 0, tz = 0;
  if (primera) { // el cuerpo mira con la cámara y se anda también de lado y hacia atrás
    const f = s.camR, cuerpoA = f - la * (ad < 0 ? -1 : 1) * (ad ? 0.5 : 0.75); s.rumbo = vuelta(s.rumbo + clamp(vuelta((m ? cuerpoA : f) - s.rumbo), -9 * dt, 9 * dt)); if (m) { tx = (Math.sin(f) * ad - Math.cos(f) * la) / m * vmax; tz = (Math.cos(f) * ad + Math.sin(f) * la) / m * vmax; } s.incl += -s.incl * hacia(8, dt); }
  else if (m) { const f = s.camR, ux = (Math.sin(f) * ad - Math.cos(f) * la) / m, uz = (Math.cos(f) * ad + Math.sin(f) * la) / m, des = Math.atan2(ux, uz), dif = vuelta(des - s.rumbo), g = dif * hacia(tune.giro, dt); s.rumbo = vuelta(s.rumbo + g); s.incl += (clamp(-g / dt * 0.03, -0.22, 0.22) * (corre ? 1 : 0.3) - s.incl) * hacia(8, dt); const fr = Math.max(0.15, Math.cos(clamp(dif, -1.5, 1.5))); tx = Math.sin(s.rumbo) * vmax * fr; tz = Math.cos(s.rumbo) * vmax * fr; }
  else s.incl += -s.incl * hacia(8, dt);
  const ac = tune.aceleracion * (s.aire ? 0.3 : 1) * dt, dx = tx - s.vx, dz = tz - s.vz, d = Math.hypot(dx, dz), v0 = Math.hypot(s.vx, s.vz); if (d > ac) { s.vx += dx / d * ac; s.vz += dz / d * ac; } else { s.vx = tx; s.vz = tz; }
  cuerpo.x = s.x + s.vx * dt; cuerpo.y = s.y; cuerpo.z = s.z + s.vz * dt; mundo.choque(cuerpo, 0.28);
  const rx = (cuerpo.x - s.x) / dt, rz = (cuerpo.z - s.z) / dt, real = Math.hypot(rx, rz); if (real < Math.hypot(s.vx, s.vz) - 0.05) { s.vx = rx; s.vz = rz; }
  s.metros += real * dt; s.x = cuerpo.x; s.z = cuerpo.z;
  // Vertical: suelo, bordillos, coches y salto
  const h = mundo.suelo(s.x, s.z, s.y); s.coyote = s.aire ? s.coyote - dt : 0.1;
  if (pressed('Space') && s.coyote > 0) { s.vy = tune.salto; s.aire = true; s.coyote = 0; s.y = Math.max(s.y, h); }
  if (s.aire) { s.vy -= tune.gravedad * dt; s.y += s.vy * dt; if (s.y <= h && s.vy <= 0) { s.golpe = clamp(-s.vy / 7, 0, 1.2); s.y = h; s.vy = 0; s.aire = false; pisada(mundo.clase(s.x, s.z), 1.4); } }
  else if (s.y - h > 0.4) { s.aire = true; s.vy = 0; } else s.y = h;
  s.yv = s.aire ? s.y : lerp(s.yv, s.y, hacia(18, dt)); s.golpe *= Math.exp(-7 * dt);
  const v = Math.hypot(s.vx, s.vz); s.acel = lerp(s.acel, (v - v0) / dt, hacia(10, dt)); s.v = v;
  const f0 = s.fase; if (!s.aire && v > 0.05) { s.fase += v * dt / pj.zancada(v) * (primera && ad < 0 ? -1 : 1); if (Math.floor(f0 * 2) !== Math.floor(s.fase * 2)) pisada(mundo.clase(s.x, s.z), 0.35 + v * 0.11); } if (v < 0.05) s.fase = Math.round(s.fase * 2) / 2;
  if (rng() < dt * 0.16) pajaro();
  const cs = Math.cos(s.rumbo), sn = Math.sin(s.rumbo); pj.animar({ v, fase: s.fase, aire: s.aire, vy: s.vy, t: s.t, incl: s.incl, golpe: s.golpe, acel: clamp(s.acel, -6, 6), mirX: clamp(vuelta(s.camR - s.rumbo), -1.1, 1.1) * (Math.abs(vuelta(s.camR - s.rumbo)) < 2 ? 1 : 0), mirY: clamp(s.camP, -0.5, 0.6), alturaPie: (a, b) => mundo.suelo(s.x + a * cs + b * sn, s.z - a * sn + b * cs, s.y) - s.yv }, dt);
  coches.mover(dt, null, null); camara(dt, tune.camara_distancia * s.zoom * (1 + 0.14 * clamp((v - 2) / 3.5, 0, 1))); rotulo(dt);
}
// Distancia libre de la cámara: se acerca si hay una pared detrás
function camara(dt, quiere) { const s = state; let lib = quiere; const [ox, oy, oz] = ancla(s.x, s.yv, s.z, s.camR), c = Math.cos(s.camP); for (let k = 0.3; k <= quiere; k += 0.12) if (mundo.tapa(ox - Math.sin(s.camR) * c * k, oy + Math.sin(s.camP) * k, oz - Math.cos(s.camR) * c * k)) { lib = Math.max(0.45, k - 0.2); break; } s.dist = lib < s.dist ? lerp(s.dist, lib, hacia(30, dt)) : lerp(s.dist, lib, hacia(4, dt));
}
function rotulo(dt) { const s = state;
  if (Math.floor(s.t * 4) !== Math.floor((s.t - dt) * 4)) { const w = mundo.via(s.x, s.z), n = w ? w.nombre : ''; if (n && n !== s.calle) { s.calle = n; s.calleT = s.t; $('calle').textContent = n; } }
}

// ---- Subir, conducir y bajar
const AS = { x: 0.36, y: -0.43, z: -0.2 }, FUERA = 1.42; // asiento del conductor y punto junto a la puerta, en el coche
const enCoche = (c, a, e) => { const sn = Math.sin(c.rumbo), cs = Math.cos(c.rumbo); return [c.x + a * cs + e * sn, c.z - a * sn + e * cs]; };
function subir(ce) { const s = state, c = ce.c, [a, e] = coches.local(c, s.x, s.z); Object.assign(s, { modo: 'subir', coche: c, lado: ce.lado, seq: 0, ini: [a, e, vuelta(s.rumbo - c.rumbo)], cerca: null, vx: 0, vz: 0, vy: 0 }); s.tAnda = clamp(Math.hypot(a - ce.lado * FUERA, e - 0.05) / 2.2, 0.15, 1.3); }
function bajar() { const s = state, c = s.coche; for (const l of [1, -1]) { const [x, z] = enCoche(c, l * FUERA, -0.1), p = { x, y: mundo.suelo(x, z, c.y + 0.3), z }; mundo.choque(p, 0.28); if (Math.hypot(p.x - x, p.z - z) < 0.3 && Math.abs(p.y - c.y) < 0.9) { Object.assign(s, { modo: 'bajar', lado: l, seq: 0 }); portazo(0.5); return true; } } s.aviso = s.t; return false; }
const suave3 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function enVehiculo(dt) {
  const s = state, c = s.coche, on = (...k) => k.some(q => down.has(q)); s.ant.x = s.x; s.ant.y = s.yv; s.ant.z = s.z; s.antR = s.rumbo; let ctl = { gas: 0, freno: 0, dir: 0, mano: true }; const pu = s.lado > 0 ? 0 : 1; s.seq += dt;
  if (raton.x || raton.y) { const k = 0.0022 * tune.sensibilidad; s.camR = vuelta(s.camR - raton.x * k); s.camP = primera ? limP(s.camP + raton.y * k) : clamp(s.camP + raton.y * k, -0.2, 1.15); if (primera && s.modo === 'coche') s.camR = vuelta(c.rumbo + clamp(vuelta(s.camR - c.rumbo), -2.5, 2.5)); raton.x = raton.y = 0; raton.t = s.t; }
  s.pose = { w: 1, mano: 0 }; let L = [AS.x, AS.z, 0];
  if (s.modo === 'subir') {
    const t = s.seq, A = s.tAnda, a = s.lado * FUERA; if (t < A) { const k = suave3(t / A), [x0, z0, r0] = s.ini, obj = Math.atan2(a - x0, 0.05 - z0), d = Math.hypot(a - x0, 0.05 - z0), mira = d > 0.5 ? lerp(r0, r0 + vuelta(obj - r0), suave3(t / 0.25)) : r0, fin = -s.lado * 1.35; L = [lerp(x0, a, k), lerp(z0, 0.05, k), mira + vuelta(fin - mira) * suave3((t - A + 0.3) / 0.3)]; s.pose = { w: 0, mano: suave3((t - A + 0.2) / 0.2), anda: d / A }; if (t + dt >= A) portazo(0.45); }
    else { const u = t - A; c.puerta[pu] = suave3(u / 0.4) * (1 - suave3((u - 1.05) / 0.35)); const k = suave3((u - 0.3) / 0.75); L = [lerp(a, AS.x, k), lerp(0.05, AS.z, k), -s.lado * 1.35 * (1 - suave3((u - 0.35) / 0.6))]; s.pose = { w: k, mano: 1 - suave3(u / 0.3) }; if (u >= 1.3 && u - dt < 1.3) portazo(1); if (u > 1.45) { c.puerta[pu] = 0; s.modo = 'coche'; s.tc = s.t; raton.t = s.t - 9; arranque(); } }
  } else if (s.modo === 'bajar') { const u = s.seq; c.puerta[pu] = suave3(u / 0.35) * (1 - suave3((u - 1.0) / 0.35)); const k = suave3((u - 0.25) / 0.7); L = [lerp(AS.x, s.lado * FUERA, k), lerp(AS.z, -0.1, k), s.lado * 1.3 * suave3((u - 0.15) / 0.6)]; s.pose = { w: 1 - k, mano: 0 };
    if (u > 1.35) { c.puerta[pu] = 0; portazo(1); s.modo = 'pie'; s.coche = null; [s.x, s.z] = enCoche(c, L[0], L[1]); s.rumbo = vuelta(c.rumbo + L[2]); s.y = s.yv = mundo.suelo(s.x, s.z, c.y + 0.3); Object.assign(s.ant, { x: s.x, y: s.yv, z: s.z }); s.antR = s.rumbo; s.aire = false; s.vx = s.vz = s.vy = 0; s.fase = 0; s.pose = null; motor(null); coches.mover(dt, null, null); return; } }
  else { ctl = { gas: on('KeyW', 'ArrowUp') ? 1 : 0, freno: on('KeyS', 'ArrowDown') ? 1 : 0, dir: (on('KeyA', 'ArrowLeft') ? 1 : 0) - (on('KeyD', 'ArrowRight') ? 1 : 0), mano: on('Space') }; if (pressed('KeyE')) { if (Math.hypot(c.vx, c.vz) < 2.5) bajar(); else s.quiereBajar = s.t; } if (s.quiereBajar != null) { if (s.t - s.quiereBajar > 4 || ctl.gas) s.quiereBajar = null; else { ctl = { gas: 0, freno: c.vf > 0 ? 1 : 0, dir: ctl.dir, mano: c.vf <= 0 }; if (Math.hypot(c.vx, c.vz) < 1) { s.quiereBajar = null; bajar(); } } } if (pressed('KeyH')) claxon(); }
  const r0 = c.rumbo; coches.mover(dt, c, ctl); motor(c, ctl); if (primera) s.camR = vuelta(s.camR + vuelta(c.rumbo - r0)); // dentro, la vista gira con el coche
  s.asiento = L; s.antA = s.asientoA || L; s.asientoA = L; [s.x, s.z] = enCoche(c, L[0], L[1]); s.y = s.yv = c.y; s.rumbo = vuelta(c.rumbo + L[2]); s.v = 0; s.metros += Math.abs(c.vf || 0) * dt;
  const an = s.pose.anda || 0; if (an) { const f = s.fase; s.fase += an * dt / pj.zancada(an); if (Math.floor(f * 2) !== Math.floor(s.fase * 2)) pisada(mundo.clase(s.x, s.z), 0.6); }
  const g = mundo.suelo(s.x, s.z, c.y + 0.3) - c.y; pj.animar({ v: an, fase: s.fase, aire: false, vy: 0, t: s.t, incl: 0, golpe: 0, acel: 0, mirX: 0, mirY: 0, alturaPie: () => g * (1 - s.pose.w) }, dt); pj.sentar(s.pose.w, s.pose.mano, s.lado > 0 ? 'D' : 'I', 0, clamp(c.dir * 1.2, -0.5, 0.5)); if (s.pose.w > 0.6 && s.modo !== 'bajar') manosAlVolante(c, suave3((s.pose.w - 0.6) / 0.4)); s.alto = lerp(0, AS.y, s.pose.w);
  // La cámara se coloca detrás del coche cuando no se mueve el ratón
  const v = Math.hypot(c.vx, c.vz); if (primera) { const idea = s.modo === 'coche' ? c.rumbo + c.dir * 0.22 * clamp(v / 4, 0, 1) : s.rumbo; if (s.modo !== 'coche' || s.t - raton.t > 1.4) { s.camR = vuelta(s.camR + vuelta(idea - s.camR) * hacia(s.modo === 'coche' ? 3 : 4, dt)); s.camP = lerp(s.camP, 0.13, hacia(3, dt)); } } else if (s.modo === 'coche') { if (s.t - raton.t > 1.1) { const atras = c.vf < -1.5, des = v > 3 ? Math.atan2(c.vx, c.vz) : c.rumbo + (atras ? Math.PI : 0); s.camR = vuelta(s.camR + vuelta(des - s.camR) * hacia(v > 1 || s.t - s.tc < 1.5 ? 3.6 : 0, dt)); s.camP = lerp(s.camP, 0.17 - c.cab * 0.5, hacia(1.6, dt)); } }
  s.enC = lerp(s.enC || 0, s.modo === 'coche' ? 1 : s.modo === 'subir' ? 0.35 : 0.4, hacia(3, dt)); camara(dt, lerp(tune.camara_distancia, tune.camara_coche, s.enC) * s.zoom * (1 + 0.12 * clamp(v / 30, 0, 1))); rotulo(dt); $('kmh').textContent = Math.round(Math.abs(c.vf || 0) * 3.6);
}
// Cada mano rodea el aro: palma contra el borde, dedos por detrás y pulgar por delante
const EJX = new THREE.Vector3(1, 0, 0), MB = new THREE.Matrix4();
function manosAlVolante(c, w) { const [vx, vy, vz] = coches.VOL, L = state.asiento, giro = -clamp(c.dir * coches.GV, -0.95, 0.95), en = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(EJX, -coches.VOLX), lejos = en(0, 0, 1);
  for (const [s, a, k] of [['I', 1.25, 1], ['D', -1.25, -1]]) { const b = a + giro, ra = en(Math.sin(b), Math.cos(b), 0), tg = en(-Math.cos(b) * k, Math.sin(b) * k, 0), A = lejos.clone().multiplyScalar(0.87).addScaledVector(tg, 0.5), T = tg.clone().multiplyScalar(0.87).addScaledVector(lejos, -0.5);
    const p = ra.clone().multiplyScalar(0.184 + 0.034).addScaledVector(A, -0.079).add(new THREE.Vector3(vx - L[0], vy - AS.y, vz - L[1])); MB.makeBasis(ra.clone().multiplyScalar(k), A.negate(), T); pj.agarrar(s, p, w, new THREE.Quaternion().setFromRotationMatrix(MB)); } }
// ---- Sonido del coche
let mot = null;
function motor(c, ctl) { if (!audio || !audio.ruido) return; const ac = audio.ac, t = ac.currentTime; if (!c || state.modo === 'subir') { if (mot) { mot.g.gain.setTargetAtTime(0, t, 0.15); mot.sk.gain.setTargetAtTime(0, t, 0.05); } return; }
  if (!mot) { const o = [1, 0.5, 2.01].map((k, i) => { const q = ac.createOscillator(); q.type = i === 2 ? 'square' : 'sawtooth'; q.k = k; return q; }), f = ac.createBiquadFilter(), g = ac.createGain(), sk = ac.createGain(), sf = ac.createBiquadFilter(), sn = ac.createBufferSource(); f.type = 'lowpass'; f.Q.value = 1.5; g.gain.value = 0; o.forEach((q, i) => { const a = ac.createGain(); a.gain.value = [0.5, 0.6, 0.12][i]; q.connect(a).connect(f); q.start(); }); f.connect(g).connect(audio.out); sn.buffer = audio.ruido; sn.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1150; sf.Q.value = 5; sk.gain.value = 0; sn.connect(sf).connect(sk).connect(audio.out); sn.start(); mot = { o, f, g, sk }; }
  const v = Math.abs(c.vf || 0), M = [0, 8, 15, 23, 32, 80]; let m = 0; while (v > M[m + 1]) m++; const r = m ? 0.42 + 0.58 * (v - M[m]) / (M[m + 1] - M[m]) : 0.16 + 0.84 * v / 8, gas = ctl.gas || (ctl.freno && c.vf < 0) ? 1 : 0; c.rev = lerp(c.rev, clamp(r + gas * 0.05, 0.16, 1.05), 0.14); mot.o.forEach(q => q.frequency.setTargetAtTime((38 + c.rev * 128) * q.k, t, 0.03)); mot.f.frequency.setTargetAtTime(260 + c.rev * 900 + gas * 700, t, 0.05); mot.g.gain.setTargetAtTime(0.07 + gas * 0.06 + c.rev * 0.03, t, 0.06); mot.sk.gain.setTargetAtTime((c.derrape || 0) * 0.5, t, 0.05); }
function ruidoCorto(fr, q, vol, dur, tipo = 'bandpass') { if (!audio || muted || !audio.ruido) return; const ac = audio.ac, t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = audio.ruido; f.type = tipo; f.frequency.value = fr; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(audio.out); s.start(t, rng()); s.stop(t + dur); }
function portazo(f) { ruidoCorto(210, 0.9, 0.9 * f, 0.16, 'lowpass'); ruidoCorto(1700, 2, 0.16 * f, 0.05); }
function arranque() { ruidoCorto(420, 3, 0.5, 0.45); }
function claxon() { if (!audio || muted) return; const ac = audio.ac, t = ac.currentTime; for (const f of [392, 494]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.06, t); g.gain.setValueAtTime(0.06, t + 0.32); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.38); o.connect(g).connect(audio.out); o.start(t); o.stop(t + 0.4); } }
function oirGolpes() { for (const g of coches.golpes) { const d = Math.hypot(g.x - state.x, g.z - state.z); if (state.coche && d < 5) state.sacude = Math.min(1.2, (state.sacude || 0) + g.f); if (d < 40) { ruidoCorto(170, 0.7, 1.5 * g.f / (1 + d / 10), 0.28, 'lowpass'); ruidoCorto(2300, 1, 0.35 * g.f / (1 + d / 10), 0.16); } } coches.golpes.length = 0; }
function ancla(x, y, z, r) { let h = tune.camara_hombro; if (state.coche) { const k = state.enC || 0; h *= 1 - k; y += 0.1 * k; x += (lerp(0, 1, k)) * (state.ejeX || 0); z += k * (state.ejeZ || 0); } const f = q => [x - Math.cos(r) * q, y + tune.camara_altura, z + Math.sin(r) * q]; let p = f(h); if (mundo.tapa(...p)) p = f(0); return p; }

// ---- Dibujo
const plano = document.createElement('canvas'), PX = MAPA.pueblo ? 1.7 : 3; // plano del mapa, una sola vez, desde los mismos datos
{ plano.width = plano.height = MAPA.tamano * PX; const g = plano.getContext('2d'); g.scale(PX, PX); g.translate(MAPA.tamano / 2, MAPA.tamano / 2); g.fillStyle = '#5d6b48'; g.fillRect(-999, -999, 2e3, 2e3);
  if (MAPA.mar) { const { paso, n, alturas } = MAPA.relieve, h = MAPA.tamano / 2, y = MAPA.mar.nivel; for (const [c, t] of [['#b9a57c', y + 2.6], ['#3c6f80', y]]) { g.fillStyle = c; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (alturas[j * n + i] < t) g.fillRect(i * paso - h - paso / 2, j * paso - h - paso / 2, paso + 0.3, paso + 0.3); } g.fillStyle = '#3c6f80'; g.fillRect(-h, h - 2, 2 * h, 2); } const poli = (c, f) => { g.fillStyle = f; g.beginPath(); c.forEach(p => g.lineTo(...p)); g.fill(); }; for (const z of MAPA.zonas) poli(z.contorno, z.tipo === 'parque' ? '#5f7d4c' : '#737067'); g.lineJoin = 'round'; for (const [c, e] of [['#a7a294', 1], ['#33383b', 0]]) for (const v of MAPA.vias) { g.strokeStyle = c; g.lineWidth = v.ancho + e * v.acera * 2; g.beginPath(); v.puntos.forEach(p => g.lineTo(...p)); g.stroke(); } for (const b of MAPA.edificios) poli(b.contorno, '#c9bfa9'); g.fillStyle = '#48633a'; for (const a of MAPA.arboles) { g.beginPath(); g.arc(a.x, a.z, a.alto * 0.2, 0, 7); g.fill(); } }
const mg = $('mapa').getContext('2d');
function dibujarMapa(x, z, r, cr) { const g = mg, e = lerp(2.3, 1.45, state.enC || 0); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 400, 400); g.save(); g.translate(200, 200); g.rotate(cr - Math.PI); g.scale(e / PX, e / PX); g.drawImage(plano, -(x + MAPA.tamano / 2) * PX, -(z + MAPA.tamano / 2) * PX); g.restore(); g.save(); g.translate(200, 200); g.rotate(cr - r); g.fillStyle = '#f2b661'; g.strokeStyle = '#14181a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -18); g.lineTo(13, 14); g.lineTo(0, 7); g.lineTo(-13, 14); g.closePath(); g.stroke(); g.fill(); g.restore(); const a = cr - Math.PI, nx = 200 + Math.sin(a) * 176, ny = 200 - Math.cos(a) * 176; g.fillStyle = 'rgba(17,20,22,.85)'; g.beginPath(); g.arc(nx, ny, 17, 0, 7); g.fill(); g.fillStyle = '#f6f1e6'; g.font = '700 24px "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny + 1); }
const ver = (id, si, d = 'flex') => { const e = $(id); if (e.dataset.v !== String(si)) { e.dataset.v = si; e.style.display = si ? d : 'none'; } };
let ALPHA = 1;
function luzEn(x, y, z) { const q = 124 / sol.shadow.mapSize.x; const f = sol.shadow.camera; sol.target.position.set(x, y, z); sol.position.copy(sol.target.position).addScaledVector(cielo.E.luzDir, 200); // se mueve a saltos de un texel: la sombra no tiembla
  sol.updateMatrixWorld(); sol.target.updateMatrixWorld(); const m = new THREE.Matrix4().lookAt(sol.position, sol.target.position, f.up), i = m.clone().invert(), p = sol.target.position.clone().applyMatrix4(i), o = p.clone(); p.x = Math.round(p.x / q) * q; p.y = Math.round(p.y / q) * q; p.sub(o).applyMatrix4(m); sol.target.position.add(p); sol.position.add(p); sol.target.updateMatrixWorld(); }
function pintar(camara) { const s = state, x = lerp(s.ant.x, s.x, ALPHA), y = lerp(s.ant.y, s.yv, ALPHA), z = lerp(s.ant.z, s.z, ALPHA), r = s.antR == null ? s.rumbo : s.antR + vuelta(s.rumbo - s.antR) * ALPHA; pj.grupo.position.set(x, y, z); pj.grupo.rotation.set(0, r, 0); pj.grupo.visible = true;
  if (s.coche && s.asientoA) { const c = s.coche, m = coches.matrices(c, ALPHA), A = s.antA, B = s.asientoA, w = s.pose.w, g = new THREE.Matrix4().makeRotationY(A[2] + vuelta(B[2] - A[2]) * ALPHA).setPosition(lerp(A[0], B[0], ALPHA), s.alto, lerp(A[1], B[1], ALPHA)); m.cu.clone().multiply(g).decompose(pj.grupo.position, pj.grupo.quaternion, new THREE.Vector3()); }
  const pri = primera && camara === camJuego; pj.primera.value = pri ? 1 : 0; cam.near = pri ? 0.045 : 0.12; (pri ? camPrimera : camara)(x, y, z, r); cuadro.visible = !!s.coche && s.modo !== 'bajar'; if (cuadro.visible) { pintarRelojes(s.coche); cuadro.matrix.copy(coches.matrices(s.coche, ALPHA).cu).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.22, Math.PI, 0, 'XYZ')).setPosition(0.36, 0.955, 0.553)); cuadro.matrixWorldNeedsUpdate = true; }
  { const d = new THREE.Vector3(); cam.getWorldDirection(d); coches.dibujar(ALPHA, cam.position, d, pri && s.pose ? s.coche : null); } cielo.domo.position.copy(cam.position); mundo.mirar(cam.position); mundo.viento.value = s.t; cielo.U.uT.value = s.t; cielo.U.uNie.value.x *= tune.niebla; mundo.noche(cielo.E.noche); { const c = s.modo === 'coche' ? s.coche : null; rastros.dibujar(c, ALPHA, innerHeight * pr * 0.5 / Math.tan(cam.fov * Math.PI / 360)); } temblar(pri); const ade = new THREE.Vector3(); cam.getWorldDirection(ade); luzEn(cam.position.x + ade.x * 38, y, cam.position.z + ade.z * 38); cam.updateProjectionMatrix(); renderer.info.reset(); cam.updateMatrixWorld(); renderer.toneMappingExposure = cielo.E.expo;
  if (calidad && efectos) efectos.render(esc3d, cam, { nivel: calidad, sol, mover: scene === 'play' ? (s.coche ? 0.8 : 0.22) * tune.desenfoque : 0, caja: s.coche && s.modo === 'coche' ? coches.matrices(s.coche, ALPHA).ch : null, dt: cuadroDt, t: s.t }); else { renderer.setRenderTarget(null); renderer.render(esc3d, cam); } cielo.U.uNie.value.x /= tune.niebla || 1; }
// La cámara vibra con la velocidad, el terreno y los golpes
let cuadroDt = STEP;
function temblar(pri) { const s = state; if (scene !== 'play') return; const c = s.modo === 'coche' ? s.coche : null, v = c ? Math.abs(c.vf || 0) : 0, cl = c && v > 3 ? mundo.clase(c.x, c.z) : '', k = (Math.pow(clamp(v / 36, 0, 1), 2) * 0.008 + (cl === 'campo' || cl === 'parque' ? 0.007 * clamp(v / 12, 0, 1) : 0) + (s.sacude || 0) * 0.05) * tune.vibracion * (pri ? 0.55 : 1); if (k < 1e-5) return; const t = s.t, n = (a, b) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.3) * 0.4; cam.rotateX(k * n(47, 71)); cam.rotateY(k * 0.7 * n(39, 61)); cam.rotateZ(k * 0.8 * n(31, 53)); }
const camJuego = (x, y, z) => { const s = state, [ox, oy, oz] = ancla(x, y, z, s.camR), c = Math.cos(s.camP), d = s.dist; cam.position.set(ox - Math.sin(s.camR) * c * d, oy + Math.sin(s.camP) * d, oz - Math.cos(s.camR) * c * d); cam.up.set(0, 1, 0); cam.lookAt(ox, oy, oz); const f = tune.campo_vision + 7 * clamp(((s.v || 0) - 2.5) / 3, 0, 1) + (s.modo === 'coche' ? 20 * Math.pow(clamp(Math.abs(s.coche.vf || 0) / 34, 0, 1), 1.3) : 0); cam.fov += (f - cam.fov) * 0.08; pj.grupo.visible = !!s.coche || d > 0.75; };
// Primera persona: a la altura de los ojos; en el coche, unida a la carrocería
const OJO = new THREE.Vector3(), MIRA = new THREE.Vector3(), QC = new THREE.Quaternion(), QY = new THREE.Quaternion(), EY = new THREE.Vector3(0, 1, 0);
const camPrimera = (x, y, z) => { const s = state, c = s.coche, cp = Math.cos(s.camP), w = c && s.pose ? s.pose.w : 0; if (c && s.pose) { const r = s.camR - c.rumbo, rc = c.ant.rumbo + vuelta(c.rumbo - c.ant.rumbo) * ALPHA; coches.matrices(c, ALPHA).cu.decompose(new THREE.Vector3(), QC, new THREE.Vector3()); QY.setFromAxisAngle(EY, rc).slerp(QC, w); MIRA.set(Math.sin(r) * cp, -Math.sin(s.camP), Math.cos(r) * cp).applyQuaternion(QY); OJO.set(0, lerp(1.665, 1.625, w), lerp(0.1, 0.04, w)).applyQuaternion(pj.grupo.quaternion).add(pj.grupo.position); cam.up.copy(EY).applyQuaternion(QY); }
  else { MIRA.set(Math.sin(s.camR) * cp, -Math.sin(s.camP), Math.cos(s.camR) * cp); OJO.set(x + Math.sin(s.camR) * 0.1, y + 1.665 + (pj.huesos.cadera.position.y - 0.945) * 0.55, z + Math.cos(s.camR) * 0.1); cam.up.copy(EY); }
  cam.position.copy(OJO); cam.lookAt(OJO.add(MIRA)); const f = tune.campo_vision_primera + (c ? 11 * clamp(Math.abs(c.vf || 0) / 30, 0, 1) : 4 * clamp(((s.v || 0) - 2.5) / 3, 0, 1)); cam.fov += (f - cam.fov) * 0.12; };
const camTitulo = (x, y, z, r) => { const a = r + 2.55 + Math.sin(state.t * 0.12) * 0.16; cam.fov = 42; cam.position.set(x - Math.sin(a) * 3.1, y + 1.45, z - Math.cos(a) * 3.1); cam.lookAt(x + Math.cos(a) * 0.95, y + 1.28, z - Math.sin(a) * 0.95); };
const reposo = dt => { const s = state; s.t += dt; pj.animar({ v: 0, fase: 0, aire: false, vy: 0, t: s.t, incl: 0, golpe: 0, acel: 0, mirX: 0.3 * Math.sin(s.t * 0.3), mirY: 0, alturaPie: () => 0 }, dt); };
const scenes = {
  figures: { update: reposo, draw() { ver('titulo', false); ver('pausa', false); ver('mapa', false); pintar((x, y, z, r) => { const a = r + Math.PI + 0.35; cam.fov = 32; cam.position.set(x - Math.sin(a) * 3.9, y + 1.15, z - Math.cos(a) * 3.9); cam.lookAt(x, y + 0.92, z); }); } },
  title: { update(dt) { reposo(dt); if (pressed('Enter') || pressed('Space')) { reset(); scene = 'play'; libero = false; cam.fov = tune.campo_vision; } }, draw() { ver('titulo', true); ver('pausa', false); ver('mapa', false); pintar(camTitulo); } },
  play: { update(dt) { if (pressed('KeyP') || pressed('Escape') || libero) { libero = false; scene = 'pause'; return; } state.t += dt; if (pressed('KeyV')) { primera = !primera; const s = state; s.camP = primera ? 0.1 : clamp(s.camP, -0.2, 0.5); if (primera) s.camR = s.coche ? s.coche.rumbo : s.rumbo; s.dist = 1; } if (state.modo === 'pie') { state.enC = 0; state.asientoA = null; mover(dt); } else enVehiculo(dt); state.sacude = (state.sacude || 0) * Math.exp(-6 * dt); rastros.paso(state.modo === 'coche' ? state.coche : null, dt); oirGolpes(); if (state.coche) { const c = state.coche; state.ejeX = c.x - state.x; state.ejeZ = c.z - state.z; } },
    draw() { ver('titulo', false); ver('pausa', false); ver('mapa', true, 'block'); $('calle').style.opacity = state.t - (state.calleT || -9) < 4 ? 1 : 0; { const s = state, a = s.aviso != null && s.t - s.aviso < 2; ver('accion', !!s.cerca || a || s.modo === 'coche' && s.t - s.tc < 5); const q = a ? 'No hay sitio para abrir la puerta' : s.modo === 'coche' ? 'Bajar del coche' : 'Subir al coche', e = $('accion').lastElementChild; if (e.textContent !== q) e.textContent = q; ver('veloc', s.modo === 'coche', 'block'); } { const e = $('ayuda'), a = aviso && clock.now() < aviso.hasta, q = a ? aviso.t : document.pointerLockElement === lienzo || state.t > 7 ? '' : 'Haz clic para mirar con el ratón'; if (q && e.textContent !== q) e.textContent = q; e.style.opacity = q ? 1 : 0; } pintar(camJuego); dibujarMapa(state.x, state.z, state.rumbo, state.camR); } },
  pause: { update() { if (pressed('KeyR')) { reset(); scene = 'play'; capturar(); } else if (pressed('KeyP') || pressed('Enter') || pressed('Space')) { scene = 'play'; capturar(); } libero = false; }, draw() { ver('pausa', true); ver('mapa', false); ver('accion', false); ver('veloc', false); if (mot) mot.g.gain.value = mot.sk.gain.value = 0; $('calle').style.opacity = $('ayuda').style.opacity = 0; pintar(camJuego); } },
};

// ---- Bucle de paso fijo
function step() { if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } if (pressed('KeyT') && scene !== 'pause') decir(cielo.siguiente()); if (pressed('KeyG') && !CHEAP) { ponerCalidad((calidad + 2) % 3); decir('Calidad ' + CALIDAD[calidad].n); } cielo.paso(STEP); scenes[scene].update(STEP); hit.clear(); }
let last, acc = 0, lento = 0, cuadros = 0;
function tick() { const now = clock.now(), d = now - last; acc += Math.min(d, 0.25); last = now; while (acc >= STEP) { step(); acc -= STEP; } ALPHA = acc / STEP; cuadroDt = clamp(d, 0.004, 0.1); drawFrame();
  // Si el equipo no llega a unos 45 fps, baja la resolución y después los efectos
  if (!CHEAP && scene === 'play' && d < 0.2) { lento += d; if (++cuadros === 90) { if (lento / 90 > 0.022) { if (pr > 0.8) { pr = Math.max(0.8, pr * 0.85); fit(); } else if (calidad) { ponerCalidad(calidad - 1); pr = Math.min(pr, 0.9); fit(); } } lento = cuadros = 0; } } }
function drawFrame() { scenes[scene].draw(); }
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }
window.game = { rastros, cielo, efectos, mar, get scene() { return scene; }, get state() { return state; }, press(c) { hit.add(c); }, hold(c, on) { on ? down.add(c) : down.delete(c); }, get events() { return events; }, step(n = 1, draw = true, alpha = 1) { for (let i = 0; i < n; i++) step(); if (draw) { ALPHA = alpha; drawFrame(); } } };
if (MAPA.pueblo) { document.title = MAPA.nombre; $('nombre').textContent = MAPA.nombre; $('nombre').className = 'largo'; $('entrar').textContent = 'Entrar en el pueblo'; $('creditos').textContent = 'Calles: © colaboradores de OpenStreetMap (ODbL). Casas y parcelas: Dirección General del Catastro. Relieve, LiDAR y ortofoto PNOA: © Instituto Geográfico Nacional, CC BY 4.0, obra derivada.';
  mundo.listo.then(() => { const g = plano.getContext('2d'), h = MAPA.tamano / 2; g.filter = 'brightness(.8)'; g.drawImage(mundo.imagenes.suelo, -h, -h, 2 * h, 2 * h); g.filter = 'none'; g.lineCap = g.lineJoin = 'round'; for (const v of MAPA.vias) { g.strokeStyle = v.tipo === 'camino' ? '#a8926a' : '#d9cfbb'; g.lineWidth = v.ancho; g.beginPath(); v.puntos.forEach(p => g.lineTo(...p)); g.stroke(); } for (const b of MAPA.cuerpos) if (b.e === 'casa') { g.fillStyle = b.t === 'ural' ? '#8f8a84' : '#a5593d'; g.beginPath(); b.c.forEach(p => g.lineTo(...p)); g.fill(); } g.fillStyle = '#c8643c'; g.fillRect(-42, 3.7, 19.6, 15); window.game.listo = true; }); }
if (MAPA.pueblo) for (const b of document.querySelectorAll('.plano')) { b.hidden = false; b.addEventListener('click', e => { e.stopPropagation(); location.href = `index.html?editor=1&x=${state.x.toFixed(1)}&z=${state.z.toFixed(1)}`; }); }
// El plano puede mandarte a un punto: si cae en una casa o en un muro, al hueco libre más cercano
if (params.has('x') && params.has('z')) { const x0 = clamp(Number(params.get('x')) || 0, -590, 590), z0 = clamp(Number(params.get('z')) || 0, -590, 590), libre = (x, z) => [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([a, b]) => mundo.suelo(x + a, z + b) < mundo.relieve(x + a, z + b) + 0.1); let p = [x0, z0]; b: for (let r = 0; r < 40; r += 0.7) for (let a = 0; a < 6.28; a += r ? 0.7 / r : 7) { const q = [x0 + Math.cos(a) * r, z0 + Math.sin(a) * r]; if (libre(...q)) { p = q; break b; } } MAPA.inicio = { ...MAPA.inicio, x: p[0], z: p[1] }; }
reset(); scene = params.get('scene') || 'title'; if (!scenes[scene]) scene = 'title'; scenes[scene === 'play' ? 'play' : 'title'].update(STEP); last = clock.now(); $('carga').remove();
if (params.get('manual') === '1') drawFrame(); else { requestAnimationFrame(frame); setInterval(timer, 50); }
