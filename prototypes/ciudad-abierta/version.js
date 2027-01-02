// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se entera quien juega de lo nuevo y puede actualizar sin saber nada del navegador?
// Date: 2027-01-02
// VERSIÓN Y ACTUALIZACIONES. Enseña las novedades (novedades.js) y avisa cuando la web tiene otra publicación.
// La web publica version.txt al final, con la huella de todo; si no es la de esta página, hay algo nuevo.
window.VERSION = (() => {
  'use strict';
  const LISTA = window.NOVEDADES || [], ACTUAL = LISTA.length ? LISTA[0].version : '', HUELLA = VERSIONES.todo || '', q = new URLSearchParams(location.search), callado = q.has('manual') || q.has('scene');
  const V = { actual: ACTUAL, abierta: false, pendiente: null }, K = 'ciudad-abierta/version';
  const lee = (d, k) => { try { return window[d].getItem(k); } catch (e) { return null; } }, pon = (d, k, v) => { try { if (v == null) window[d].removeItem(k); else window[d].setItem(k, v); } catch (e) { /* sin almacenamiento, solo no se recuerda */ } };
  const mayor = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  const nuevo = (t, texto, clase) => { const e = document.createElement(t); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; };
  const jugando = () => ['pie', 'coche', 'espera'].includes(document.body.dataset.modo);

  const cargando = () => document.getElementById('carga');

  // ---- Ventana
  const css = nuevo('style', `
    #version { box-sizing: border-box; width: min(600px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 0; border: 0; border-radius: 10px; background: #1b2022; color: var(--tinta); box-shadow: 0 24px 70px rgba(0,0,0,.6); overflow: hidden; }
    #version[open] { display: flex; flex-direction: column; } #version::backdrop { background: rgba(8,10,11,.6); }
    #version header { padding: 26px 30px 14px; } #version h2 { margin: 0; font-size: 32px; line-height: 1.1; letter-spacing: -.02em; text-wrap: balance; } #version header p { margin: 8px 0 0; font-size: 17px; line-height: 1.4; opacity: .85; }
    #version .lista { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 30px; overscroll-behavior: contain; touch-action: pan-y; } #version section { padding: 12px 0; } #version section + section { border-top: 1px solid rgba(246,241,230,.14); }
    #version h3 { margin: 0 0 6px; font-size: 18px; color: var(--ambar); } #version h3 small { margin-left: 8px; font-size: 14px; font-weight: 400; color: var(--tinta); opacity: .7; } #version ul { margin: 0; padding-left: 20px; font-size: 17px; line-height: 1.45; }
    #version footer { display: flex; flex-wrap: wrap; gap: 12px; padding: 18px 30px 26px; } #version .otro { background: rgba(246,241,230,.14); color: var(--tinta); } #version .otro:hover { background: rgba(246,241,230,.26); } #version button:disabled { opacity: .6; cursor: default; }
    #chip { position: fixed; z-index: 4; left: 50%; top: 78px; transform: translateX(-50%); padding: 10px 18px; font-size: 17px; border-radius: 6px; white-space: nowrap; } [data-uso="tactil"] #chip { top: 110px; font-size: 15px; } #chip.aviso { background: var(--fondo); color: var(--tinta); pointer-events: none; }
    @media (max-height: 560px), (max-width: 620px) { #version header { padding: 16px 20px 8px; } #version h2 { font-size: 24px; } #version header p, #version ul { font-size: 15px; } #version .lista { padding: 0 20px; } #version footer { padding: 12px 20px 16px; } }`);
  const dial = nuevo('dialog'); dial.id = 'version'; const cab = nuevo('header'), tit = nuevo('h2'), sub = nuevo('p'), lista = nuevo('div', '', 'lista'), pie = nuevo('footer'), si = nuevo('button'), no = nuevo('button', '', 'otro'), chip = nuevo('button'); tit.id = 'version-titulo'; dial.setAttribute('aria-labelledby', tit.id); lista.tabIndex = 0; si.type = no.type = chip.type = 'button'; chip.id = 'chip'; chip.hidden = true;
  cab.append(tit, sub); pie.append(si, no); dial.append(cab, lista, pie); document.head.append(css); document.body.append(dial, chip);
  let alSi = null, reloj = 0, saludo = false; // saludo: la ventana abierta es la de novedades al entrar, y una actualización la sustituye
  const cerrar = () => { if (dial.open && !si.disabled) dial.close(); };
  dial.addEventListener('close', () => { V.abierta = saludo = false; proponer(); }); dial.addEventListener('cancel', e => { if (si.disabled) e.preventDefault(); });
  si.addEventListener('click', () => alSi && alSi()); no.addEventListener('click', cerrar);
  const abrir = (titulo, texto, versiones, boton, hacer, otro) => { tit.textContent = titulo; sub.textContent = texto; sub.hidden = !texto; lista.replaceChildren(...versiones.map(v => { const s = nuevo('section'), h = nuevo('h3', `${v.version} · ${v.titulo}`), u = nuevo('ul'); h.append(nuevo('small', String(v.fecha).split('-').reverse().join('/'))); u.append(...v.cambios.map(c => nuevo('li', c))); s.append(h, u); return s; })); lista.hidden = !versiones.length; si.textContent = boton; alSi = hacer; no.textContent = otro || ''; no.hidden = !otro; saludo = false; chip.hidden = true; if (document.pointerLockElement) document.exitPointerLock(); if (!dial.open) dial.showModal(); V.abierta = true; lista.scrollTop = 0; si.focus(); };
  // Con la ventana abierta el teclado es suyo: el juego no oye nada
  for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (V.abierta) e.stopImmediatePropagation(); else if (t === 'keydown' && e.code === 'KeyU' && V.pendiente && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) ofrecer(); }, true);
  V.boton = ok => { if (ok || no.hidden) si.click(); else no.click(); }; // para el mando

  // ---- Qué enseñar
  const historial = () => abrir(`Tienes la versión ${ACTUAL}`, 'Esto es lo que ha traído cada versión.', LISTA, 'Cerrar', cerrar);
  const ofrecer = () => { const p = V.pendiente; if (!p) return; p.visto = true; if (p.version) abrir(`Ya está la versión ${p.version}`, `Tú tienes la ${ACTUAL}. Al actualizar, el juego se vuelve a cargar y empiezas desde el inicio.`, p.lista, 'Actualizar ahora', actualizar, 'Ahora no'); else abrir('Hay cambios nuevos', `Son arreglos o cambios del pueblo dentro de la versión ${ACTUAL}. Al actualizar, el juego se vuelve a cargar y empiezas desde el inicio.`, [], 'Actualizar ahora', actualizar, 'Ahora no'); };
  const recargar = async () => { try { await fetch(location.href.split('#')[0], { cache: 'reload' }); } catch (e) { /* la recarga lo vuelve a intentar */ } location.reload(); };
  const actualizar = () => { si.disabled = no.disabled = true; si.textContent = 'Actualizando…'; pon('sessionStorage', K, V.pendiente.huella); recargar(); };
  const rotulos = () => { for (const b of document.querySelectorAll('.b-version')) { b.hidden = !ACTUAL; b.textContent = V.pendiente ? V.pendiente.version ? `Actualizar a la ${V.pendiente.version}` : 'Actualizar' : `Versión ${ACTUAL}`; } };
  const avisar = (texto, seg, pulsable) => { clearTimeout(reloj); chip.textContent = texto; chip.className = pulsable ? '' : 'aviso'; chip.hidden = false; reloj = setTimeout(() => { chip.hidden = true; }, seg * 1000); };
  chip.addEventListener('click', ofrecer);
  for (const b of document.querySelectorAll('.b-version')) b.addEventListener('click', e => { e.stopPropagation(); if (V.pendiente) ofrecer(); else historial(); });
  // En los menús se abre sola una vez; jugando no se corta la partida: sale un aviso y espera a la pausa
  const proponer = () => { const p = V.pendiente; if (!p || p.visto || V.abierta && !saludo || callado || window.AVISOS && AVISOS.abierto) return; if (!jugando()) { if (p.version) ofrecer(); } else if (!p.avisado) { p.avisado = true; const c = window.CONTROLES && CONTROLES.uso; avisar((p.version ? `Ya está la versión ${p.version}` : 'Hay cambios nuevos') + (c === 'tactil' ? ': toca aquí' : c === 'mando' ? ': la tienes en la pausa' : ': pulsa U'), 15, true); } };
  V.proponer = proponer; new MutationObserver(proponer).observe(document.body, { attributes: true, attributeFilter: ['data-modo'] });

  // ---- Buscar otra publicación: al entrar, cada cinco minutos y al volver a la pestaña
  let entrada = true, ultima = 0;
  const mirar = async () => {
    if (!HUELLA || Date.now() - ultima < 20000) return; ultima = Date.now(); const primera = entrada; entrada = false;
    try {
      const r = await fetch('version.txt', { cache: 'no-store' }), h = r.ok ? (await r.text()).trim() : ''; if (!/^[0-9a-f]{12}$/.test(h)) return;
      if (h === HUELLA) { V.pendiente = null; rotulos(); return; } if (V.pendiente && V.pendiente.huella === h) return;
      let l = []; try { const t = await (await fetch('novedades.js', { cache: 'no-store' })).text(), i = t.indexOf('[', t.indexOf('NOVEDADES =')); l = JSON.parse(t.slice(i, t.lastIndexOf(']') + 1)).filter(v => mayor(v.version, ACTUAL)); } catch (e) { /* sin lista, se ofrece igual */ }
      // Mismo número: al entrar se recarga sola una vez, para no mezclar archivos viejos y nuevos
      if (!l.length && primera && !jugando() && !V.abierta && lee('sessionStorage', 'version') !== h) { pon('sessionStorage', 'version', h); recargar(); return; }
      V.pendiente = { huella: h, version: l.length ? l[0].version : '', lista: l }; rotulos(); proponer();
    } catch (e) { /* sin conexión: se mira en la próxima */ }
  };
  V.mirar = mirar; rotulos(); setInterval(mirar, 300000); document.addEventListener('visibilitychange', () => { if (!document.hidden) mirar(); });

  // ---- Al entrar
  const pedida = lee('sessionStorage', K), vista = lee('localStorage', K); pon('sessionStorage', K, null);
  if (ACTUAL && !callado) {
    if (pedida && HUELLA && pedida !== HUELLA) { entrada = false; fetch('version.txt', { cache: 'no-store' }).then(r => r.text()).then(t => { if (t.trim() !== HUELLA) abrir('Todavía no se puede actualizar', `La web sigue dando la versión ${ACTUAL}. Prueba otra vez dentro de unos minutos.`, [], 'Seguir jugando', cerrar); }).catch(() => {}); ultima = Date.now(); }
    else { if (pedida) { const t = setInterval(() => { if (cargando()) return; clearInterval(t); avisar(`Actualizado: ya tienes la versión ${ACTUAL}`, 8, false); }, 300); } else if (vista !== ACTUAL) { const l = vista ? LISTA.filter(v => mayor(v.version, vista)) : LISTA.slice(0, 1); if (l.length) abrir(`Esta es la versión ${ACTUAL}`, vista ? `La última vez jugaste a la ${vista}. Esto es lo nuevo:` : 'Esto es lo nuevo:', l, 'Entendido', cerrar); saludo = V.abierta; } pon('localStorage', K, ACTUAL); }
  }
  mirar(); return V;
})();
