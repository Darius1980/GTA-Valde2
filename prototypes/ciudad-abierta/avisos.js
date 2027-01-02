// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se puede avisar de un problema sin dejar de jugar, y con todo lo necesario para encontrarlo?
// Date: 2027-01-02
// AVISAR DE UN PROBLEMA (tecla B, botón de la bandera o menú de pausa). Guarda la captura, el sitio y lo que se escriba,
// y lo manda a avisos.php. Sin conexión se queda en este navegador y se envía la próxima vez. Se revisan con fuentes/avisos.py
// Va antes que version.js y controles.js: mientras se escribe, el teclado es solo de esta ventana.
window.AVISOS = (() => {
  'use strict';
  // Las mismas claves que en avisos.php
  const CATEGORIAS = { carretera: 'Calles y carreteras', edificios: 'Casas y muros', vehiculos: 'Coches y tráfico', movimiento: 'Andar y moverse', jugabilidad: 'Jugabilidad', graficos: 'Cómo se ve', sonido: 'Sonido', otro: 'Otra cosa' };
  const WEB = 'https://valdesantamaria.com/gta-valde/nuevo/avisos.php', DESTINO = /^https?:$/.test(location.protocol) ? 'avisos.php' : WEB, K = 'ciudad-abierta/avisos', COLA_MAX = 1500000; // la cola comparte sitio con los cambios del plano: no lo llena
  const A = { abierto: false }, nuevo = (t, texto, clase) => { const e = document.createElement(t); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; };

  const css = nuevo('style', `
    #aviso { box-sizing: border-box; width: min(680px, calc(100vw - 32px)); max-height: calc(var(--alto, 100dvh) - 24px); padding: 0; border: 0; border-radius: 10px; background: #1b2022; color: var(--tinta); box-shadow: 0 24px 70px rgba(0,0,0,.6); overflow: hidden; }
    #aviso[open] { display: flex; } #aviso::backdrop { background: rgba(8,10,11,.6); } #aviso form { display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; margin: 0; }
    #aviso .cuerpo { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 24px 28px 6px; overscroll-behavior: contain; touch-action: pan-y; } #aviso h2 { margin: 0 0 16px; font-size: 30px; line-height: 1.1; letter-spacing: -.02em; }
    #aviso .foto { display: flex; gap: 16px; align-items: center; margin-bottom: 18px; } #aviso img { width: 190px; max-width: 40%; border-radius: 6px; } #aviso img.sin { opacity: .25; } #aviso .foto p { margin: 0 0 8px; font-size: 16px; line-height: 1.35; } #aviso .foto label { display: flex; gap: 8px; align-items: center; min-height: 32px; font-size: 16px; cursor: pointer; } #aviso input { accent-color: var(--ambar); } #aviso .foto input { width: 20px; height: 20px; margin: 0; }
    #aviso fieldset { margin: 0 0 18px; padding: 0; border: 0; min-width: 0; } #aviso legend, #aviso .rotulo { display: block; padding: 0; margin-bottom: 8px; font-size: 16px; font-weight: 600; } #aviso .tipos { display: flex; flex-wrap: wrap; gap: 8px; }
    #aviso .tipos label { position: relative; padding: 10px 14px; font-size: 16px; border-radius: 6px; background: rgba(246,241,230,.14); cursor: pointer; } #aviso .tipos label:hover { background: rgba(246,241,230,.26); } #aviso .tipos input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; } #aviso .tipos label:has(:checked) { background: var(--ambar); color: #1b1510; font-weight: 600; } #aviso .tipos label:has(:focus-visible) { outline: 3px solid #fff; outline-offset: 2px; }
    #aviso textarea { box-sizing: border-box; display: block; width: 100%; height: 96px; padding: 10px 12px; font: inherit; font-size: 17px; line-height: 1.4; color: var(--tinta); background: #101415; border: 1px solid rgba(246,241,230,.35); border-radius: 6px; resize: none; -webkit-user-select: text; user-select: text; touch-action: auto; } #aviso textarea:focus { outline: 2px solid var(--ambar); outline-offset: 0; } #aviso textarea::placeholder { color: var(--tinta); opacity: .6; }
    #aviso .fallo { margin: 10px 0 0; font-size: 16px; color: #ffb39c; } #aviso .fallo:empty { display: none; } #aviso footer { display: flex; flex-wrap: wrap; gap: 12px; padding: 14px 28px 22px; } #aviso .otro { background: rgba(246,241,230,.14); color: var(--tinta); } #aviso .otro:hover { background: rgba(246,241,230,.26); }
    #aviso-chip { position: fixed; z-index: 4; left: 50%; top: 78px; transform: translateX(-50%); max-width: calc(100vw - 48px); box-sizing: border-box; padding: 10px 18px; font-size: 17px; border-radius: 6px; background: var(--fondo); pointer-events: none; } #aviso-chip:empty { display: none; } [data-uso="tactil"] #aviso-chip { top: 110px; font-size: 15px; }
    @media (max-height: 560px), (max-width: 620px) { #aviso .cuerpo { padding: 14px 18px 4px; } #aviso h2 { font-size: 22px; margin-bottom: 10px; } #aviso .foto { margin-bottom: 12px; } #aviso img { width: 130px; } #aviso fieldset { margin-bottom: 12px; } #aviso textarea { height: 72px; } #aviso footer { padding: 10px 18px 12px; } }
    /* Móvil en horizontal: todo a la vista sin desplazar; los rótulos quedan para el lector de pantalla */
    @media (max-height: 560px) and (min-width: 560px) { #aviso .cuerpo { padding-top: 10px; } #aviso h2 { font-size: 20px; margin-bottom: 6px; } #aviso .foto { margin-bottom: 8px; } #aviso img { width: 104px; } #aviso .foto p { margin: 0; font-size: 15px; } #aviso .tipos label { padding: 8px 12px; } #aviso fieldset { margin-bottom: 8px; } #aviso textarea { height: 56px; } #aviso :is(legend, .rotulo) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } #aviso footer { padding: 8px 18px 10px; } }
    /* Con el teclado del móvil abierto en horizontal solo caben el texto y los botones */
    #aviso.justo :is(h2, .foto, fieldset, .rotulo) { display: none; } #aviso.justo .cuerpo { padding-top: 10px; } #aviso.justo textarea { height: 52px; } #aviso.justo footer { padding: 6px 18px 8px; } #aviso.justo button { padding: 8px 16px; }`);
  const dial = nuevo('dialog'), form = nuevo('form'), cuerpo = nuevo('div', '', 'cuerpo'), tit = nuevo('h2', 'Avisar de un problema'), caja = nuevo('div', '', 'foto'), img = nuevo('img'), lado = nuevo('div'), donde = nuevo('p'), conFoto = nuevo('label'), marca = nuevo('input'), grupo = nuevo('fieldset'), tipos = nuevo('div', '', 'tipos'), rot = nuevo('label', '¿Qué pasa?', 'rotulo'), texto = nuevo('textarea'), fallo = nuevo('p', '', 'fallo'), pie = nuevo('footer'), si = nuevo('button', 'Enviar aviso'), no = nuevo('button', 'Cancelar', 'otro'), chip = nuevo('div');
  dial.id = 'aviso'; tit.id = 'aviso-titulo'; dial.setAttribute('aria-labelledby', tit.id); img.alt = 'Captura de lo que estabas viendo'; marca.type = 'checkbox'; conFoto.append(marca, 'Enviar la captura'); lado.append(donde, conFoto); caja.append(img, lado);
  for (const k in CATEGORIAS) { const l = nuevo('label'), r = nuevo('input'); r.type = 'radio'; r.name = 'categoria'; r.value = k; l.append(r, CATEGORIAS[k]); tipos.append(l); } grupo.append(nuevo('legend', 'Tipo de problema'), tipos);
  texto.id = 'aviso-texto'; rot.htmlFor = texto.id; texto.maxLength = 1000; texto.placeholder = 'Por ejemplo: el coche se atasca en este bordillo'; fallo.setAttribute('role', 'alert'); si.type = 'submit'; no.type = 'button'; form.noValidate = true; chip.id = 'aviso-chip'; chip.setAttribute('role', 'status');
  pie.append(si, no); cuerpo.append(tit, caja, grupo, rot, texto, fallo); form.append(cuerpo, pie); dial.append(form); document.head.append(css); document.body.append(dial, chip);

  let foto = '', sitio = null, volver = null, reloj = 0;
  const radios = [...tipos.querySelectorAll('input')], decir = t => { clearTimeout(reloj); chip.textContent = t; reloj = setTimeout(() => { chip.textContent = ''; }, 5000); };
  // Con la ventana abierta el juego no oye el teclado, y en el móvil se puede pegar texto
  for (const t of ['keydown', 'keyup', 'contextmenu']) addEventListener(t, e => { if (A.abierto) e.stopImmediatePropagation(); }, true);
  const vv = window.visualViewport, medir = () => { if (!vv || !A.abierto) return; const tecl = vv.height < innerHeight - 80; dial.style.setProperty('--alto', vv.height + 'px'); dial.classList.toggle('justo', vv.height < 300 && document.activeElement === texto); dial.style.marginTop = tecl ? vv.offsetTop + 12 + 'px' : ''; };
  if (vv) for (const t of ['resize', 'scroll']) vv.addEventListener(t, medir); for (const t of ['focus', 'blur']) texto.addEventListener(t, medir);
  marca.addEventListener('change', () => img.classList.toggle('sin', !marca.checked));

  // `lienzo` acaba de dibujarse: se copia ya, porque después el navegador lo vacía
  A.abrir = (lienzo, s, alVolver) => {
    if (A.abierto) return; foto = ''; try { const k = Math.min(1, 1280 / Math.max(lienzo.width, lienzo.height)), c = document.createElement('canvas'); c.width = Math.round(lienzo.width * k); c.height = Math.round(lienzo.height * k); c.getContext('2d').drawImage(lienzo, 0, 0, c.width, c.height); for (let q = 0.82; q > 0.3; q -= 0.15) { foto = c.toDataURL('image/jpeg', q); if (foto.length < 480000) break; } } catch (e) { foto = ''; }
    sitio = s; volver = alVolver; caja.hidden = !foto; if (foto) img.src = foto; marca.checked = !!foto; img.classList.remove('sin'); donde.textContent = `${s.calle || 'Campo'}, ${s.reloj}. El sitio exacto va con el aviso.`; fallo.textContent = '';
    if (document.pointerLockElement) document.exitPointerLock(); A.abierto = true; dial.showModal(); cuerpo.scrollTop = 0; medir(); (radios.find(r => r.checked) || radios[0]).focus({ preventScroll: true });
  };
  dial.addEventListener('close', () => { A.abierto = false; dial.classList.remove('justo'); const f = volver; volver = null; if (f) f(); if (window.VERSION) VERSION.proponer(); });
  no.addEventListener('click', () => dial.close()); // lo escrito se queda por si se ha cerrado sin querer
  form.addEventListener('submit', e => {
    e.preventDefault(); const r = radios.find(q => q.checked); if (!r) { texto.blur(); fallo.textContent = 'Elige antes el tipo de problema.'; radios[0].focus(); return; }
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    cola.push({ id, categoria: r.value, texto: texto.value.trim(), sitio, foto: marca.checked ? foto : '' }); guardar(); texto.value = ''; r.checked = false; dial.close(); decir('Enviando el aviso…'); enviar(true);
  });
  // Con mando no se escribe, pero se puede mandar el sitio, la captura y el tipo
  A.boton = ok => { if (ok) form.requestSubmit(); else dial.close(); };
  A.elegir = d => { const i = radios.findIndex(r => r.checked), r = radios[i < 0 ? 0 : (i + d + radios.length) % radios.length]; r.checked = true; r.focus(); };

  // ---- Envío: primero a la cola y después a la web, para no perder nada
  let cola = [], enviando = false; const leer = () => { try { const l = JSON.parse(localStorage.getItem(K)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  cola = leer();
  const guardar = () => { try { if (!cola.length) { localStorage.removeItem(K); return; } let t = JSON.stringify(cola); if (t.length > COLA_MAX) t = JSON.stringify(cola.map((a, i) => i < cola.length - 2 ? { ...a, foto: '' } : a)); if (t.length <= COLA_MAX) localStorage.setItem(K, t); } catch (e) { /* sin almacenamiento, queda en memoria hasta cerrar */ } };
  const enviar = async hablar => {
    if (enviando || !cola.length) return; enviando = true; let n = 0, error = '';
    while (cola.length && !error) {
      const a = cola[0]; try {
        const r = await fetch(DESTINO, { method: 'POST', body: JSON.stringify(a), headers: { 'Content-Type': 'text/plain' }, signal: AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined }), d = await r.json().catch(() => ({}));
        if (r.ok && d.n) { n = d.n; cola.shift(); guardar(); } else if (r.status === 400) { cola.shift(); guardar(); error = 'La web no ha aceptado el aviso.'; } else error = (d.error || 'La web no responde') + '. El aviso se queda guardado y se enviará más tarde.';
      } catch (e) { error = 'Sin conexión. El aviso se queda guardado y se enviará más tarde.'; }
    }
    enviando = false; if (error ? hablar : n) decir(error || `Aviso ${n} enviado. ¡Gracias!`);
  };
  setTimeout(enviar, 8000); setInterval(enviar, 300000); addEventListener('online', () => enviar());
  return A;
})();
