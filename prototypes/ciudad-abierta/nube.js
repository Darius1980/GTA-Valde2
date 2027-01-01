// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Se puede cambiar el pueblo desde cualquier ordenador y que llegue solo a la web?
// Date: 2027-01-01
// GUARDADO ONLINE del plano. Lee y escribe cambios.js en el repositorio del juego; al cambiar, la web se
// publica sola. Leer no pide nada; escribir pide una clave de GitHub, que solo se queda en este navegador.
const NUBE = (() => {
  'use strict';
  const SITIO = { dueno: 'Darius1980', repo: 'GTA-Valde2', rama: 'main', archivo: 'prototypes/ciudad-abierta/cambios.js' };
  const URL_API = `https://api.github.com/repos/${SITIO.dueno}/${SITIO.repo}/contents/${SITIO.archivo}`, K = 'ciudad-abierta/nube', KC = K + '/clave';
  const URL_CLAVE = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Plano del pueblo')}&description=${encodeURIComponent('Guardar cambios.js desde el plano')}&target_name=${SITIO.dueno}&expires_in=366&contents=write`;
  const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, pon = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const fallo = (tipo, texto) => Object.assign(new Error(texto), { tipo });
  const aB64 = t => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const deB64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));
  // Sin https cualquiera en la misma red podría cambiar la página y llevarse la clave
  const seguro = () => location.protocol !== 'http:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const clave = () => lee(KC);
  const pedir = async (url, o = {}, k = clave()) => {
    const h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...o.headers }; if (k) h.Authorization = 'Bearer ' + k;
    let r; try { r = await fetch(url, { cache: 'no-store', ...o, headers: h }); } catch (e) { throw fallo('red', 'Sin conexión con GitHub'); }
    if (r.status === 401) throw fallo('clave', 'GitHub no acepta la clave: puede estar mal copiada o caducada');
    if (r.status === 409 || r.status === 422) throw fallo('choque', 'Hay cambios más nuevos');
    if (r.status === 429 || r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') throw fallo('espera', 'GitHub pide esperar un rato');
    if (r.status === 403 || r.status === 404) throw fallo('permiso', 'La clave no tiene permiso para escribir en ' + SITIO.repo);
    if (!r.ok) throw fallo('red', 'GitHub responde con un error (' + r.status + ')');
    return r;
  };
  const objeto = t => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  // Lo que hay ahora online: { sha, cambios }
  const traer = async k => { const d = await (await pedir(`${URL_API}?ref=${SITIO.rama}`, {}, k)).json(); const t = d.content ? deB64(d.content) : await (await pedir(`${URL_API}?ref=${SITIO.rama}`, { headers: { Accept: 'application/vnd.github.raw+json' } }, k)).text(); return { sha: d.sha, cambios: objeto(t) }; };
  // Escribe solo si nadie ha guardado después de `sha`; si no, falla con tipo "choque"
  const llevar = async (texto, sha, alSalir) => { const body = JSON.stringify({ message: 'Cambios del pueblo desde el plano', content: aB64(texto), sha, branch: SITIO.rama }); return (await (await pedir(URL_API, { method: 'PUT', body, headers: { 'Content-Type': 'application/json' }, keepalive: !!alSalir && body.length < 60000 })).json()).content.sha; };
  // La clave se comprueba antes de guardarla: tiene que ser la del repositorio y poder escribir
  const conectar = async k => { const r = await (await pedir(`https://api.github.com/repos/${SITIO.dueno}/${SITIO.repo}`, {}, k)).json(); if (!r.permissions || !r.permissions.push) throw fallo('permiso', 'La clave no tiene permiso para escribir en ' + SITIO.repo); if (!pon(KC, k)) throw fallo('navegador', 'Este navegador no deja guardar la clave'); };
  return { SITIO, URL_CLAVE, seguro, clave, conectar, desconectar: () => pon(KC, null), traer, llevar, marca: () => { try { return JSON.parse(lee(K)); } catch (e) { return null; } }, marcar: m => pon(K, JSON.stringify(m)) };
})();
