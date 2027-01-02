// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se juega igual de bien en el móvil y con mando que con teclado y ratón?
// Date: 2027-01-01
// MANDO Y PANTALLA TÁCTIL. Traduce sticks, gatillos y dedos a las mismas teclas del juego, más los valores graduales:
// x, y (palanca de andar o volante), gas, freno, y mirar (giro de cámara acumulado, en píxeles de ratón).
window.CONTROLES = (() => {
  'use strict';
  const q = new URLSearchParams(location.search), $ = id => document.getElementById(id), C = { x: 0, y: 0, gas: 0, freno: 0, mirX: 0, mirY: 0, uso: 'teclado', fijas: new Set(), toques: new Set() };
  C.movil = q.get('tactil') === '1' || q.get('tactil') !== '0' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; // ?tactil=1 o 0 lo fuerza
  const usar = u => { if (C.uso === u) return; C.uso = u; document.body.dataset.uso = u; if (u === 'tactil') montar(); };
  addEventListener('keydown', () => usar('teclado')); addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2 && performance.now() - dedo > 800) usar('teclado'); });
  let dedo = -9999; addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; dedo = performance.now(); usar('tactil'); }, true);
  addEventListener('touchend', () => { dedo = performance.now(); }, true);

  // ---- Pantalla táctil: palanca a la izquierda, mirar arrastrando a la derecha y botones
  const I = { salto: 'M12 20V6M5 12l7-7 7 7', coche: 'M4 16v-4l2-5h12l2 5v4zM7 16v2M17 16v2M7 13h1M16 13h1', vista: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', pausa: 'M9 6v12M15 6v12', gas: 'M12 19V5M6 11l6-6 6 6', freno: 'M12 5v14M6 13l6 6 6-6', mano: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v5M12 16v.2', claxon: 'M4 10v4h4l6 4V6l-6 4zM17 9a4 4 0 0 1 0 6', hora: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19', aviso: 'M6 21V4M6 4h12l-3 4.5 3 4.5H6' };
  const BOT = [['salto', 'Space', 'Saltar', 'pie'], ['coche', 'KeyE', 'Subir o bajar del coche', 'accion'], ['gas', 'gas', 'Acelerar', 'coche'], ['freno', 'freno', 'Frenar y marcha atrás', 'coche'], ['mano', 'Space', 'Freno de mano', 'coche'], ['claxon', 'KeyH', 'Claxon', 'coche'], ['vista', 'KeyV', 'Cambiar de vista', ''], ['hora', 'KeyT', 'Adelantar la hora', ''], ['pausa', 'KeyP', 'Pausa', ''], ['aviso', 'KeyB', 'Avisar de un problema', '']];
  let puesto = false, palanca = null, mira = null;
  const soltar = () => { palanca = mira = null; C.x = C.y = C.gas = C.freno = 0; C.fijas.clear(); const p = $('palanca'); if (p) { p.className = ''; p.style.cssText = ''; p.firstElementChild.style.transform = ''; } for (const b of document.querySelectorAll('#tactil button.activo')) b.classList.remove('activo'); };
  function montar() {
    if (puesto) return; puesto = true;
    const z = document.createElement('div'); z.id = 'tactil'; z.innerHTML = '<div id="palanca"><i></i></div>' + BOT.map(([n, , t, cl]) => `<button type="button" id="b-${n}" class="${cl}" aria-label="${t}"><svg viewBox="0 0 24 24"><path d="${I[n]}"/></svg></button>`).join(''); document.body.append(z);
    const p = $('palanca'), R = 40, poner = e => { let dx = e.clientX - palanca.x, dy = e.clientY - palanca.y; const d = Math.hypot(dx, dy), k = d > R ? R / d : 1; dx *= k; dy *= k; p.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R), u = m < 0.14 ? 0 : (m - 0.14) / 0.86; C.x = d ? dx / Math.min(d, R) * u : 0; C.y = d ? dy / Math.min(d, R) * u : 0; };
    z.addEventListener('pointerdown', e => { if (e.target !== z) return; e.preventDefault(); if (e.clientX < innerWidth * 0.45 && !palanca) { const r = 52, x = Math.max(r + 6, e.clientX), y = Math.min(innerHeight - r - 6, Math.max(r + 6, e.clientY)); palanca = { id: e.pointerId, x, y }; p.className = 'activo'; p.style.left = x - r + 'px'; p.style.top = y - r + 'px'; p.style.bottom = 'auto'; poner(e); } else if (!mira) mira = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', e => { if (palanca && e.pointerId === palanca.id) poner(e); else if (mira && e.pointerId === mira.id) { C.mirX += (e.clientX - mira.x) * 2.6; C.mirY += (e.clientY - mira.y) * 2.2; mira.x = e.clientX; mira.y = e.clientY; } });
    const fin = e => { if (palanca && e.pointerId === palanca.id) { palanca = null; C.x = C.y = 0; p.className = ''; p.style.cssText = ''; p.firstElementChild.style.transform = ''; } if (mira && e.pointerId === mira.id) mira = null; };
    addEventListener('pointerup', fin); addEventListener('pointercancel', fin); addEventListener('blur', soltar); document.addEventListener('visibilitychange', () => { if (document.hidden) { soltar(); C.toques.add('fondo'); } });
    for (const [n, tecla] of BOT) { const b = $('b-' + n), pon = si => { b.classList.toggle('activo', si); if (tecla === 'gas' || tecla === 'freno') C[tecla] = si ? 1 : 0; else if (si) { C.fijas.add(tecla); C.toques.add(tecla); } else C.fijas.delete(tecla); }; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* sin captura también vale */ } pon(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => pon(false)); }
    for (const t of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(t, e => e.preventDefault()); z.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }
  if (C.movil) usar('tactil'); document.body.dataset.uso = C.uso;
  // Pantalla completa: botón de la esquina, botón de los menús o tecla F. El iPhone no lo permite y allí no sale.
  // Al entrar desde un móvil se pone sola una vez, apaisada; si la quitas, no insiste.
  const raiz = document.documentElement, pide = raiz.requestFullscreen || raiz.webkitRequestFullscreen, puesta = () => document.fullscreenElement || document.webkitFullscreenElement; let sola = false;
  C.completa = si => { if (!pide || si === !!puesta()) return; let p; try { p = si ? pide.call(raiz, { navigationUI: 'hide' }) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { return; } if (p && p.then) p.then(() => si && C.movil && screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); };
  C.pantalla = () => { if (C.uso !== 'tactil' || !C.movil || sola) return; sola = true; C.completa(true); };
  const rotulo = () => { const si = !!puesta(); document.body.dataset.completa = si; for (const b of document.querySelectorAll('.pcompleta')) { const t = si ? 'Salir de pantalla completa' : 'Pantalla completa'; if (b.id === 'b-completa') { b.title = t + ' (F)'; b.setAttribute('aria-label', t); b.querySelector('path').setAttribute('d', si ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'); } else b.textContent = t; } };
  if (pide && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    for (const b of document.querySelectorAll('.pcompleta')) { b.hidden = false; b.addEventListener('click', e => { e.stopPropagation(); sola = true; C.completa(!puesta()); b.blur(); }); }
    addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { sola = true; C.completa(!puesta()); } });
    for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, rotulo); rotulo();
  }

  // ---- Mando (disposición estándar: Xbox, PlayStation y compatibles)
  const zona = (x, y, z = 0.16) => { const d = Math.hypot(x, y); if (d < z) return [0, 0]; const k = Math.min(1, (d - z) / (1 - z - 0.04)) / d; return [x * k, y * k]; };
  const PIE = { 0: 'Space', 3: 'KeyE', 8: 'KeyV', 9: 'KeyP', 11: 'KeyV', 12: 'KeyT', 13: 'KeyG', 14: 'KeyM', 15: 'KeyB' }, COCHE = { 0: 'Space', 5: 'Space', 1: 'KeyH', 10: 'KeyH', 3: 'KeyE', 8: 'KeyV', 9: 'KeyP', 11: 'KeyV', 12: 'KeyT', 13: 'KeyG', 14: 'KeyM', 15: 'KeyB' }, MENU = { 0: 'Enter', 9: 'Enter', 1: 'Enter', 2: 'KeyR', 14: 'ArrowLeft', 15: 'ArrowRight' };
  let antes = [], corre = false, mandoId = null, ejes = false; C.mando = null;
  C.leer = (escena, enCoche, dt) => {
    let g = null; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected && (!g || p.index === mandoId)) g = p; } catch (e) { /* sin permiso para leer mandos */ }
    if (!g) { if (C.mando) { C.mando = null; antes = []; if (C.uso === 'mando') { C.x = C.y = C.gas = C.freno = 0; C.fijas.clear(); usar(C.movil ? 'tactil' : 'teclado'); if (escena === 'play') C.toques.add('fondo'); } } return; }
    const b = g.buttons.map(k => k.value > 0.5 || k.pressed), [lx, ly] = zona(g.axes[0] || 0, g.axes[1] || 0), [rx, ry] = zona(g.axes[2] || 0, g.axes[3] || 0), val = i => g.buttons[i] ? g.buttons[i].value || (g.buttons[i].pressed ? 1 : 0) : 0;
    if (!C.mando) { antes = b.slice(); mandoId = g.index; } C.mando = g; C.ps = /054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id);
    if (b.some((v, i) => v && !antes[i]) || Math.hypot(lx, ly) > 0.3 || Math.hypot(rx, ry) > 0.3) { mandoId = g.index; usar('mando'); }
    if (C.uso !== 'mando') { if (ejes) { C.x = C.y = C.gas = C.freno = 0; C.fijas.clear(); ejes = false; } antes = b; return; }
    ejes = true; C.x = lx; C.y = ly; C.fijas.clear(); const M = escena === 'play' ? enCoche ? COCHE : PIE : MENU; for (const i in M) { if (b[i]) C.fijas.add(M[i]); if (b[i] && !antes[i]) C.toques.add(M[i]); }
    if (escena === 'play') { const k = dt * 1500; C.mirX += Math.sign(rx) * rx * rx * k; C.mirY += Math.sign(ry) * ry * ry * k * 0.65; }
    if (enCoche) { C.gas = Math.max(0, (val(7) - 0.05) / 0.95); C.freno = Math.max(0, (val(6) - 0.05) / 0.95); corre = false; } else { C.gas = C.freno = 0; if (b[10] && !antes[10]) corre = !corre; if (Math.hypot(lx, ly) < 0.3) corre = false; if (corre || b[1] || b[2] || b[5] || b[7]) C.fijas.add('ShiftLeft'); } antes = b;
  };
  C.vibrar = f => { const v = C.uso === 'mando' && C.mando && C.mando.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: 120 + 160 * f, strongMagnitude: Math.min(1, f), weakMagnitude: Math.min(1, f * 0.6) }).catch(() => {}); else if (C.uso === 'tactil' && navigator.vibrate) navigator.vibrate(40 + 60 * Math.min(1, f)); };
  C.tecla = () => C.uso === 'mando' ? C.ps ? '△' : 'Y' : 'E';
  C.estado = (escena, s) => { const v = escena !== 'play' ? 'menu' : s.modo === 'coche' ? 'coche' : s.modo === 'pie' ? 'pie' : 'espera', d = document.body.dataset; if (d.modo !== v) { d.modo = v; if (v === 'menu') soltar(); } const a = String(v === 'coche' || v === 'pie' && !!s.cerca); if (d.accion !== a) d.accion = a; };
  return C;
})();
