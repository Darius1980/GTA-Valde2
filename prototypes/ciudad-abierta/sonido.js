// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se cree uno el pueblo con los ojos cerrados?
// Date: 2027-01-02
// EL SONIDO: pisadas, coche propio, tráfico, tiempo y campo. Los motores se calculan (motor_sonido.js); lo demás son
// grabaciones con licencia CC0 (sonidos_grabados.js). Todo pasa por «salida» y un limitador para que nada sature.
window.crearSonido = opciones => {
  'use strict';
  const { tune, mundo, movil } = opciones;
  const M = MOTORES, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), az = (a, b) => a + Math.random() * (b - a);
  let audio = null, mudo = false, G = {}, bancos = {}, cuenta = 0; const yo = { x: 0, z: 0, cam: 0, vx: 0, vz: 0 }, ult = {};
  const pon = (p, v, tau = 0.05) => { if (p.meta != null && Math.abs(p.meta - v) < 1e-4 * (1 + Math.abs(v))) return; p.meta = v; p.setTargetAtTime(v, audio.ac.currentTime, tau); };
  const nodo = { gan: v => { const g = audio.ac.createGain(); g.gain.value = v; return g; }, fil: (tipo, f, q = 0.7) => { const b = audio.ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; }, pan: () => audio.ac.createStereoPanner ? audio.ac.createStereoPanner() : null };
  const aBuffer = (d, sr) => { const b = audio.ac.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); return b; };
  const sinFin = (buf, destino, desde = 0) => { const s = audio.ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(destino); s.start(0, desde); return s; };
  // Une el final con el principio de una grabación para repetirla sin salto
  const empalmar = (b, seg) => { const d = b.getChannelData(0), sr = b.sampleRate, n = Math.min(d.length / 3 | 0, seg * sr | 0), a = Math.min(0.06 * sr | 0, d.length / 10 | 0), L = d.length - n - 2 * a, o = new Float32Array(L); for (let i = 0; i < L; i++) { const k = i / n; o[i] = i < n ? d[a + i] * Math.sin(k * Math.PI / 2) + d[a + L + i] * Math.cos(k * Math.PI / 2) : d[a + i]; } return aBuffer(o, sr); };

  // ---- Arranque del audio: solo tras un toque o una tecla
  const empezar = () => {
    if (!audio) { const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(), lim = ac.createDynamicsCompressor(), out = ac.createGain(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.2; out.gain.value = mudo ? 0 : tune.volume; out.connect(lim).connect(ac.destination); audio = { ac, out, ruido: null };
      audio.ruido = aBuffer(M.ruido(), M.SR); ambiente(); grabaciones(); motores(); }
    if (audio.ac.state === 'suspended' && !document.hidden && audio.ac.resume) audio.ac.resume().catch(() => {}); };
  // Con el juego en segundo plano no suena nada
  document.addEventListener('visibilitychange', () => { if (!audio || window.GAME_AUDIO) return; (document.hidden ? audio.ac.suspend() : audio.ac.resume()).catch(() => {}); });
  const silenciar = m => { mudo = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; };
  addEventListener('tune', () => silenciar(mudo));
  let avisar; const listas = new Promise(r => { avisar = r; }); let quedan = 2; const hecho = () => { if (!--quedan) { sonido.listo = true; avisar(); } };
  const grabaciones = async () => { const D = window.GRABADOS || {}; await Promise.all(Object.keys(D).map(async n => { try { const t = atob(D[n]), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); const b = await new Promise((si, no) => { const p = audio.ac.decodeAudioData(u.buffer, si, no); if (p && p.catch) p.catch(no); }); let e = 0; const d = b.getChannelData(0); while (e < d.length && Math.abs(d[e]) < 0.006) e++; G[n] = { b, e: Math.max(0, e / b.sampleRate - 0.001) }; } catch (e) { /* sin esa grabación, el resto suena igual */ } })); bucles(); hecho(); };
  // Los motores se calculan aparte para no frenar el juego; si el navegador no deja, de uno en uno entre fotogramas
  const motores = () => { const TR = []; for (const t of ['gasolina', 'diesel', 'tractor', 'camion']) { bancos[t] = []; M.TIPOS[t].vueltas.forEach((v, k) => { for (const c of [0, 1]) TR.push([t, k, c]); }); } const mete = ([t, k, c], d) => { (bancos[t][k] = bancos[t][k] || [])[c] = aBuffer(d, M.SR); if (bancos[t].length === M.TIPOS[t].vueltas.length && bancos[t].every(q => q && q[0] && q[1])) bancos[t].listo = true; };
    G.grava = { b: aBuffer(M.grava(), M.SR), e: 0 }; G.claxon = { b: aBuffer(M.claxon(), M.SR), e: 0 }; G.chof = { b: aBuffer(chapuzon(), M.SR), e: 0 };
    const aMano = i => { if (i >= TR.length) return hecho(); mete(TR[i], M.bucle(...TR[i])); setTimeout(aMano, 40, i + 1); };
    try { const url = URL.createObjectURL(new Blob([`const window={};const M=(${window.FABRICA_MOTORES})();onmessage=e=>{for(const q of e.data){const d=M.bucle(...q);postMessage([q,d],[d.buffer]);}}`], { type: 'text/javascript' })), w = new Worker(url); let n = 0; w.onmessage = e => { mete(...e.data); if (++n === TR.length) { w.terminate(); URL.revokeObjectURL(url); hecho(); } }; w.onerror = () => { w.terminate(); if (n < TR.length) aMano(n); }; w.postMessage(TR); } catch (e) { aMano(0); } };

  // Chapuzón: ruido que empieza brillante y se apaga, con burbujas graves detrás
  const chapuzon = () => { const n = M.SR * 1.1 | 0, d = new Float32Array(n); let a = 0, b = 0, f = 0, hz = 0, am = 0; for (let i = 0; i < n; i++) { const t = i / M.SR, k = 0.06 + 0.5 * Math.exp(-t * 7); a += (Math.random() * 2 - 1 - a) * k; b += (a - b) * 0.02; if (Math.random() < 14 / M.SR) { hz = 220 + Math.random() * 500; am = 0.25 * Math.exp(-t * 2.5); f = 0; } f += hz * (1 + 0.00002 * (i % 4000)) / M.SR; am *= 0.9993; d[i] = ((a - b) * 1.1 * Math.min(1, t / 0.008) * (Math.exp(-t * 5) + 0.25 * Math.exp(-t * 2.2)) + Math.sin(f * 6.2832) * am) * Math.min(1, (1.1 - t) / 0.15); } return d; };
  // ---- Sonidos sueltos. Opciones: vol, vel (tono), pan, corte (Hz), tras (segundos de espera)
  const suena = (n, { vol = 1, vel = 1, pan = 0, corte = 0, tras = 0 } = {}) => { const g = G[n]; if (!audio || !g || mudo || vol < 0.002) return; const ac = audio.ac, t = ac.currentTime + tras, s = ac.createBufferSource(), v = nodo.gan(vol); s.buffer = g.b; s.playbackRate.value = vel; let q = s; if (corte) q = q.connect(nodo.fil('lowpass', corte)); q = q.connect(v); const p = pan && nodo.pan(); if (p) { p.pan.value = clamp(pan, -1, 1); q = q.connect(p); } q.connect(audio.out); s.start(t, g.e); s.onended = () => { v.disconnect(); if (p) p.disconnect(); }; };
  // Uno de varios, sin repetir el último
  const otro = (n, cuantos) => { let k = Math.random() * cuantos | 0; if (k === ult[n]) k = (k + 1) % cuantos; ult[n] = k; return n + k; };
  // Cómo llega algo que está en (x, z): más flojo y apagado de lejos, y por su lado
  const llega = (x, z, ref) => { const dx = x - yo.x, dz = z - yo.z, d = Math.hypot(dx, dz), lado = d > 0.01 ? (-dx * Math.cos(yo.cam) + dz * Math.sin(yo.cam)) / d : 0; return { d, vol: 1 / (1 + (d / ref) ** 1.7), pan: lado * 0.75 * (1 - Math.exp(-d / 3)), corte: clamp(14000 / (1 + d / 28), 900, 14000) }; };

  // ---- Pisadas: el suelo elige la grabación; la velocidad, la fuerza
  const SUELO = { calzada: 'duro', acera: 'duro', urbano: 'duro', tierra: 'tierra', parque: 'hierba', campo: 'hierba' }, NUM = { duro: 10, tierra: 8, hierba: 8, nieve: 5, agua: 3 }; let pie = 1;
  const pisada = (clase, v, clima, donde, cae) => { if (!audio || mudo) return; const k = clamp((v - 1.2) / 3.8, 0, 1), nieve = clima && clima.manto > 0.35, s = nieve ? 'nieve' : SUELO[clase] || 'duro', a = donde || { vol: 1, pan: (pie = -pie) * 0.1, corte: 0 }, vol = (cae ? 1.25 : 0.34 + 0.5 * k) * a.vol * az(0.82, 1.12), vel = az(0.94, 1.07) * (cae ? 0.86 : 1 - 0.07 * k);
    suena(otro(s, NUM[s]), { vol, vel, pan: a.pan, corte: a.corte }); if (cae) suena(otro(s, NUM[s]), { vol: vol * 0.7, vel: 0.95, pan: -a.pan, tras: 0.035 });
    if (clima && !nieve && clima.mojado > 0.3) suena(otro('agua', 3), { vol: vol * 0.75 * clima.mojado * (s === 'duro' ? 1 : 0.7), vel: az(0.9, 1.25), pan: a.pan, corte: a.corte, tras: 0.008 }); };

  // ---- Una voz de motor: bucles a varias vueltas, mezclados según el régimen y la carga
  const voz = (tipo, ligera) => { const T = M.TIPOS[tipo], B = bancos[tipo], sal = nodo.fil('lowpass', 9000, 0.5), gr = nodo.fil('lowshelf', 160), g = nodo.gan(0), p = nodo.pan(), t = audio.ac.currentTime + 0.03, filas = []; T.vueltas.forEach((r, k) => { for (const c of ligera ? [1] : [0, 1]) { const s = audio.ac.createBufferSource(), q = nodo.gan(0); s.buffer = B[k][c]; s.loop = true; s.playbackRate.value = T.ralenti / r; s.connect(q).connect(sal); s.start(t); filas.push({ s, q, r, k, c }); } }); sal.connect(gr).connect(g); if (p) g.connect(p).connect(audio.out); else g.connect(audio.out);
    return { tipo, g, sal, gr, p, e: {}, poner(rpm, carga, dop = 1) { const V = T.vueltas; let i = 0; while (i < V.length - 2 && rpm > V[i + 1]) i++; const f = clamp(Math.log(rpm / V[i]) / Math.log(V[i + 1] / V[i]), 0, 1); for (const q of filas) { const a = q.k === i ? (1 - f) ** 0.7 : q.k === i + 1 ? f ** 0.7 : 0; pon(q.q.gain, a * (ligera ? 1 : q.c ? carga ** 0.7 : (1 - carga) ** 0.7), 0.035); pon(q.s.playbackRate, rpm / q.r * dop, 0.035); } }, fin(tras = 0) { const t = audio.ac.currentTime + tras; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.06); for (const q of filas) q.s.stop(t + 0.5); filas[0].s.onended = () => (p || g).disconnect(); } }; };

  // ---- El coche propio: motor, caja, ruedas, aire, derrape y marcha atrás
  let mia = null, rod = null, mar = 0;
  const bucles = () => { const r = audio.ruido; rod = {}; const capa = (k, b, ...fs) => { const g = nodo.gan(0); let q = g; for (const f of fs.slice().reverse()) { f.connect(q); q = f; } const s = sinFin(b, q, 0.3); g.connect(audio.out); rod[k] = { g: g.gain, f: fs, s }; };
    capa('asfalto', r, nodo.fil('lowpass', 420), nodo.fil('highpass', 70)); capa('silba', r, nodo.fil('bandpass', 950, 0.8)); capa('aire', r, nodo.fil('bandpass', 420, 0.5)); capa('mojado', r, nodo.fil('highpass', 1900), nodo.fil('lowpass', 7500)); capa('grava', G.grava.b, nodo.fil('lowpass', 6000)); if (G.chirrido) capa('chirrido', empalmar(G.chirrido.b, 0.25), nodo.fil('lowpass', 5200));
    const o = audio.ac.createOscillator(), g = nodo.gan(0); o.type = 'triangle'; o.connect(g).connect(audio.out); o.start(); rod.atras = { g: g.gain, o }; };
  const sinRuedas = () => { if (rod) for (const k in rod) pon(rod[k].g, 0, 0.08); }, callar = () => { sinRuedas(); if (mia) pon(mia.g.gain, 0, 0.12); };
  // c: coche; ctl: mandos; primera: dentro del coche; clima
  const coche = (c, ctl, primera, clima, dt) => { const tipo = M.DE[c.t.id] || 'gasolina', e = c.mot = c.mot || {}, T = M.TIPOS[tipo], vf = c.vf || 0, v = Math.abs(vf), gas = Math.max(vf < -0.3 ? ctl.freno : ctl.gas, 0), punta = tune.coche_velocidad / 3.6 * c.t.vmax; if (audio && audio.ac.currentTime < mar) e.rpm = T.ralenti * 1.75; M.caja(tipo, e, vf, gas, punta, c.derrape || (c.aire ? 0.8 : 0), dt); c.rev = e.rpm / 6400; // el cuentavueltas marca lo que suena
    if (!audio || cuenta++ % 2) return; if (mia && mia.tipo !== tipo) { mia.fin(); mia = null; } if (!mia && bancos[tipo] && bancos[tipo].listo) mia = voz(tipo); const alto = (e.rpm - T.ralenti) / (T.corte - T.ralenti), entra = clamp((audio.ac.currentTime - mar) / 0.12, 0, 1);
    if (mia) { mia.poner(e.rpm, e.carga); pon(mia.g.gain, entra * (0.3 + 0.28 * e.carga + 0.22 * alto) * (primera ? 0.85 : 1) * (tipo === 'gasolina' ? 1.1 : 0.9)); pon(mia.sal.frequency, primera ? 900 + 900 * e.carga : 8500, 0.1); pon(mia.gr.gain, primera ? 5 : 0, 0.1); }
    if (!rod) return; const cl = mundo.clase(c.x, c.z), blando = cl === 'campo' || cl === 'parque' || cl === 'tierra', nieve = clima.manto > 0.35, en = c.aire ? 0 : 1, a = clamp(v / 30, 0, 1.3), dentro = primera ? 0.6 : 1, duro = blando || nieve ? 0.35 : 1, der = (c.derrape || 0) * en;
    pon(rod.asfalto.g, en * dentro * 0.5 * a ** 1.2 * duro); pon(rod.asfalto.f[0].frequency, 260 + v * 16); pon(rod.silba.g, en * dentro * 0.13 * a ** 1.5 * duro); pon(rod.silba.f[0].frequency, 700 + v * 14);
    pon(rod.aire.g, (primera ? 0.3 : 0.2) * a ** 2); pon(rod.aire.f[0].frequency, 300 + v * 12); pon(rod.mojado.g, en * dentro * 0.16 * clima.mojado * duro * clamp(v / 18, 0, 1.2));
    pon(rod.grava.g, en * dentro * (blando ? 1 : nieve ? 0.55 : 0) * (clamp(v / 9, 0, 1) ** 0.8 * 0.24 + der * 0.4)); pon(rod.grava.s.playbackRate, 0.6 + clamp(v / 22, 0, 1) * 0.6); pon(rod.grava.f[0].frequency, nieve ? 1500 : cl === 'tierra' ? 6000 : 2600);
    if (rod.chirrido) { pon(rod.chirrido.g, blando || nieve ? 0 : dentro * der * 0.5 * (1 - 0.65 * clima.mojado)); pon(rod.chirrido.s.playbackRate, 0.82 + 0.16 * der + 0.05 * clamp(v / 25, 0, 1)); }
    pon(rod.atras.g, vf < -0.4 ? 0.016 * clamp(v / 4, 0, 1) : 0); pon(rod.atras.o.frequency, 90 + v * 62); };
  const arranca = c => { const e = c.mot = {}; mar = audio ? audio.ac.currentTime + 0.72 : 0; M.caja(M.DE[c.t.id] || 'gasolina', e, 0, 0, 30, 0, 0.001); e.rpm *= 1.75; if (!audio) return; const k = 'arranque' + c.t.id; if (!G[k]) G[k] = { b: aBuffer(M.arranque(M.DE[c.t.id] || 'gasolina'), M.SR), e: 0 }; suena(k, { vol: 0.36 }); };
  const apaga = () => { sinRuedas(); if (mia) { const v = mia; mia = null; v.poner(M.TIPOS[v.tipo].ralenti * 0.45, 0); v.fin(0.16); } };

  // ---- El tráfico: los más cercanos, cada uno por su lado, más agudos al venir que al irse
  const voces = []; let nT = 0;
  const trafico = (lista, dt) => { if (!audio || !rod || nT++ % 3) return; dt *= 3; const tope = movil ? 2 : 3, cand = lista.filter(c => c.ia && !c.mudo).map(c => ({ c, d: Math.hypot(c.x - yo.x, c.z - yo.z) * (M.DE[c.t.id] === 'tractor' || c.t.cabina ? 0.6 : 1) })).filter(q => q.d < 130).sort((a, b) => a.d - b.d).slice(0, tope);
    for (let i = voces.length - 1; i >= 0; i--) { const q = voces[i]; if (!cand.some(k => k.c === q.c) || !lista.includes(q.c)) { q.v.fin(); const r = q.r; r.g.gain.setTargetAtTime(0, audio.ac.currentTime, 0.1); r.s.stop(audio.ac.currentTime + 0.6); voces.splice(i, 1); } }
    for (const { c } of cand) { let q = voces.find(k => k.c === c); const tipo = M.DE[c.t.id] || 'gasolina'; if (!q) { if (!bancos[tipo] || !bancos[tipo].listo) continue; const v = voz(tipo, true), g = nodo.gan(0), f = nodo.fil('lowpass', 700, 0.4); const s = sinFin(audio.ruido, f, Math.random() * 2); f.connect(g); g.connect(v.p || audio.out); q = { c, v, r: { g, f, s } }; voces.push(q); }
      const a = c.ia, v = a.v, ac = (v - (q.ant == null ? v : q.ant)) / dt; q.ant = v; q.gas = (q.gas || 0.3) + (clamp(0.25 + ac * 0.4 + v / 70, 0, 1) - (q.gas || 0.3)) * 0.2; M.caja(tipo, q.v.e, v, q.gas, tune.coche_velocidad / 3.6 * c.t.vmax, 0, dt); const l = llega(c.x, c.z, 9), ux = (c.x - yo.x) / (l.d || 1), uz = (c.z - yo.z) / (l.d || 1), vr = ((c.vx || 0) - yo.vx) * ux + ((c.vz || 0) - yo.vz) * uz, dop = clamp(343 / (343 + vr), 0.8, 1.25), tr = tipo === 'tractor' ? 1.15 : tipo === 'camion' ? 1.1 : 0.55;
      q.v.poner(q.v.e.rpm, 0.5, dop); pon(q.v.g.gain, l.vol * tr * (0.45 + 0.45 * q.gas) * yo.oido, 0.08); pon(q.v.sal.frequency, l.corte * (yo.oido < 1 ? 0.25 : 0.7), 0.1); if (q.v.p) pon(q.v.p.pan, l.pan, 0.08); pon(q.r.g.gain, l.vol * 0.75 * clamp(v / 20, 0, 1.3) ** 1.3 * yo.oido, 0.08); pon(q.r.f.frequency, (350 + v * 50) * dop * (yo.oido < 1 ? 0.4 : 1), 0.1); } };
  const sinTrafico = () => { for (const q of voces) { pon(q.v.g.gain, 0, 0.08); pon(q.r.g.gain, 0, 0.08); } };

  // ---- Tiempo y campo: lluvia, viento, truenos, pájaros de día, grillos en las noches templadas
  let amb = null, rafaga = 0, tR = 0, prox = 2;
  const ambiente = () => { const capa = f => { const g = nodo.gan(0); f.connect(g).connect(audio.out); return { f, g: g.gain }; }; amb = { lluvia: capa(nodo.fil('lowpass', 9000)), viento: capa(nodo.fil('lowpass', 900)), grillos: capa(nodo.fil('lowpass', 8000)), hay: false }; };
  const enlazar = () => { amb.hay = true; for (const [k, s] of [['lluvia', 1], ['viento', 1.5], ['grillos', 0.5]]) if (G[k]) sinFin(empalmar(G[k].b, s), amb[k].f); };
  const campo = (clima, dia, dt, { activo, dentro, primera, hora, pueblo }) => { if (!audio || !amb) return; if (!amb.hay) { if (!sonido.listo) return; enlazar(); } const q = activo ? 1 : 0, tapa = dentro ? primera ? 0.55 : 0.75 : 1; yo.oido = dentro && primera ? 0.45 : 1;
    if ((tR -= dt) < 0) { tR = az(1.5, 5); rafaga = Math.random() ** 2; } pon(amb.viento.g, q * tapa * (0.05 + clima.viento * (0.25 + 0.45 * rafaga)), 1.2); pon(amb.viento.f.frequency, 450 + clima.viento * 900 + rafaga * 500, 1.2);
    pon(amb.lluvia.g, q * clima.lluvia * (dentro ? 0.6 : 0.5), 0.4); pon(amb.lluvia.f.frequency, dentro && primera ? 1300 : 9000, 0.2); pon(amb.grillos.g, q * tapa * 0.09 * clamp(1 - dia * 3, 0, 1) * clamp((clima.t - 11) / 6, 0, 1) * (clima.lluvia > 0.05 ? 0 : 1), 2);
    if (!activo || clima.lluvia > 0.1 || clima.nieve > 0.1 || (prox -= dt) > 0) return; prox = az(3.5, 11); const lejos = az(0.25, 1), o = { vol: 0.2 * lejos ** 1.5 * tapa, pan: az(-0.8, 0.8), vel: az(0.93, 1.08), corte: 2500 + 9000 * lejos };
    if (dia > 0.6) { if (pueblo && Math.random() < 0.1) { const n = otro('perro', 2), k = 1 + Math.random() * 3 | 0; for (let i = 0; i < k; i++) suena(n, { ...o, vol: o.vol * 0.8, corte: 2200, tras: i * az(0.38, 0.5) }); } else if (pueblo && hora > 5 && hora < 11 && Math.random() < 0.16) suena('gallo', { ...o, vol: o.vol * 0.6, corte: 2600 }); else suena(otro('pajaro', 5), o); } else if (dia < 0.2 && Math.random() < 0.16) suena('buho', { ...o, vol: o.vol * 0.8 }); };
  const trueno = f => { suena('trueno', { vol: 1.3 * f, vel: az(0.75, 1.05), corte: 500 + 2500 * f }); if (f > 0.6) suena('trueno', { vol: 0.7 * f, vel: 1.5, corte: 5000 }); };

  // Agua: f, fuerza. Sin sitio, es quien juega. «brazada» es más suave que un chapuzón
  const agua = (f, x, z) => { const l = x == null ? { vol: 1, pan: az(-0.15, 0.15), corte: 0 } : llega(x, z, 10); if (f > 0.3) suena('chof', { ...l, vol: l.vol * clamp(f, 0.2, 1.3) * 0.8, vel: az(0.9, 1.1) * (1.25 - 0.45 * clamp(f, 0, 1.3)) }); if (f < 0.8) suena(otro('agua', 3), { ...l, vol: l.vol * clamp(f * 1.6, 0.15, 0.9), vel: az(0.75, 1) }); };
  const brazada = f => { suena('chof', { vol: 0.16 + 0.2 * f, vel: az(1.25, 1.6), pan: az(-0.25, 0.25), corte: 3200 }); };
  const puerta = (abre, lejos = 1) => suena(abre ? 'abre' : 'cierra', { vol: (abre ? 0.6 : 0.95) * lejos, vel: az(0.95, 1.05) });
  const golpe = (x, z, f) => { const l = llega(x, z, 12); if (l.d > 70) return; if (f > 0.4) suena(otro('choque', 2), { ...l, vol: l.vol * (0.5 + f), vel: az(0.85, 1.05) }); suena(otro('golpe', 3), { ...l, vol: l.vol * clamp(f * 1.8, 0.15, 1.3), vel: az(0.8, 1) * (1 - 0.15 * f) }); };
  const claxon = c => { const l = c && llega(c.x, c.z, 14), id = c && c.t ? c.t.id : '', vel = id === 'camion' ? 0.62 : id === 'tractor' ? 0.78 : az(0.97, 1.03); suena('claxon', l ? { ...l, vol: 0.75 * l.vol, vel } : { vol: 0.6 }); };
  // Los pasos de la gente que tienes cerca
  const gente = (lista, clima) => { if (!audio || mudo) return; for (const p of lista) { const k = Math.floor(p.fase * 2); if (p.pisa !== k && p.pisa != null && p.v > 0.3) { const l = llega(p.x, p.z, 2.6); if (l.d < 13) pisada(mundo.clase(p.x, p.z), p.v, clima, { vol: l.vol * 0.75 * yo.oido, pan: l.pan, corte: l.corte }); } p.pisa = k; } };
  const oyente = (x, z, cam, vx, vz) => { Object.assign(yo, { x, z, cam, vx, vz }); };
  const pausa = () => { callar(); sinTrafico(); };
  const sonido = { empezar, silenciar, pisada, coche, arranca, apaga, callar, trafico, campo, trueno, puerta, golpe, claxon, agua, brazada, gente, oyente, pausa, suena, listas, listo: false, get audio() { return audio; }, get mudo() { return mudo; } };
  yo.oido = 1; return sonido;
};
