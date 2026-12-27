// El menú: la misma sala del prólogo, ya de LÁZARO, con El Rey apagado delante. No es otra página: por debajo está cargado bucle.js entero y parado en su primer fotograma, y al JUGAR la cámara entra por el visor y sale en él. Enganches y claves en docs/produccion/menu.md
import { SITIOS, siguiente, guardado, op, letras, mandosDe, interfaz, viaja, sueltaGrafica, lee, lim, DIFICULTAD, ponDif } from './partida.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), cuerpo = document.body;
const mez = (a, b, k) => a + (b - a) * k, suave = u => { u = lim(u); return u * u * (3 - 2 * u); }, amor = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), rnd = (a, b) => a + Math.random() * (b - a);
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || lee('esp.red', '0') === '1' || Q.has('quieto');
const M = window.MENU = { listo: false, estado: 'carga', manual: false, t: 0, T: 0, foco: 'jugar' }; cuerpo.classList.add('fuera-prologo');

// ---------------------------------------------------------------- lo que se recuerda. Los sitios y su orden, en partida.js
const PRIMERO = SITIOS[0].id, ids = SITIOS.map(s => s.id);
const partida = (() => {
  const p = guardado.lee(); let b = {}; try { b = JSON.parse(lee('bucle', '{}')) || {}; } catch { /* guardado roto: como si no hubiera */ } p.hay ||= !!b.partidas; if (p.hay && !p.vistos.length) p.vistos = [PRIMERO]; if (p.hay && !p.sitio && !p.acabada) p.sitio = PRIMERO;
  const v = Q.get('partida'); if (v !== null) { const n = lim(parseInt(v) || 0, 0, ids.length - 1); p.hay = v !== 'no'; p.sitio = p.hay ? ids[n] : null; p.vistos = p.hay ? ids.slice(0, n + 1) : []; } if (Q.has('despues')) Object.assign(p, { hay: true, sitio: null, vistos: ids, cap: 8, fin: Q.get('despues') || 'mano' }); return p;
})();
const DESPUES = !!partida.fin, ANDA = DESPUES && partida.fin !== 'noche';      // con «Una noche más» el reloj sigue parado en las 3:12
let G, SO, THREE, S = null, pendiente = null;      // S: la escena del menú, cuando está · pendiente: el sitio que se ha pedido sin haber acabado de cargar

// ---------------------------------------------------------------- la chapa, la hoja y los mandos: los de partida.js
const U = interfaz(M, {
  activo: () => (M.estado === 'menu' || M.estado === 'carga' || M.estado === 'pausa') && !pendiente, despierta: () => despierta(), son: (...a) => son(...a), aplica: () => aplica(), seguir: () => seguir(),
  tecla: e => { if (M.estado === 'prologo' && e.code === 'Escape') { pausa(); return true; } if (M.estado !== 'entra') return false; e.preventDefault(); if (!e.repeat) salta(); return true; }, boton: () => { if (M.estado !== 'entra') return false; salta(); return true; },
  alCerrar() { if (op.calidad0 && op.calidad !== op.calidad0 && M.estado === 'menu') { $('#fijo').classList.remove('fuera'); const u = new URLSearchParams(location.search); u.delete('calidad'); setTimeout(() => { location.search = u; }, quieto() ? 0 : 500); } }
}), { tiembla } = U, ajustes = () => U.ajustes(M.estado !== 'menu' && M.estado !== 'carga');
const chapa = (pausa = false) => U.chapa(pausa ? [['sigue', 'Continuar', seguir], ['ajustes', 'Ajustes', ajustes], ['salir', 'Menú', salir]] : [['jugar', DESPUES ? 'Otra vez' : partida.sitio ? 'Continuar' : 'Jugar', () => { if (DESPUES || !partida.sitio) dificultad(); else jugar(partida.sitio); }], ['capitulos', 'Capítulos', capitulos], ['ajustes', 'Ajustes', ajustes], ['creditos', 'Créditos', creditos]]);
/** partida nueva: antes se elige lo que aprieta. Normal viene marcada; elegir es empezar (síncrono: el mando y el ratón se piden en la misma pulsación) */
function dificultad() { U.abreHoja('Dificultad', 'dificultad'); for (const [k, d] of Object.entries(DIFICULTAD)) { const b = U.boton('dif-' + k, '', () => { ponDif(k); import('./trama.js').then(m => m.nueva()).catch(() => {}); import('./bolsa.js').then(m => m.bolsa.nueva()).catch(() => {}); jugar(PRIMERO); }); b.className = 'fila capitulo'; b.style.gridTemplateColumns = '6em 1fr'; b.innerHTML = `<span class="n">${d.nombre}</span><span class="r">${d.que}</span>`; U.clau.append(b); } const i = Object.keys(DIFICULTAD).indexOf(op.dificultad); U.enfoca(U.focos()[i < 0 ? 1 : i], true, true); }
function capitulos() { U.abreHoja('Capítulos', 'capitulos'); const L = SITIOS;      // en la versión de prueba están todos abiertos; para el juego final: SITIOS.filter(s => partida.vistos.includes(s.id))
  for (const s of L) { const b = U.boton('capitulos', '', () => jugar(s.id)); b.className = 'fila capitulo'; b.style.gridTemplateColumns = '3.4em 1fr'; b.innerHTML = `<span class="n">${s.hora}</span><span class="r">${s.nombre}</span>`; U.clau.append(b); } const i = L.findIndex(s => s.id === partida.sitio); U.enfoca(U.focos()[i < 0 ? 0 : i], true, true); }
function creditos() { U.abreHoja('Créditos', 'creditos'); U.clau.innerHTML = '<dl tabindex="0"><dt>Modelos y texturas</dt><dd>Poly Haven</dd><dt>Sonido</dt><dd>Kenney<br>The Free Firearm Sound Library, Ben Jaszczak y otros<br>Freesound</dd><dt>Movimiento</dt><dd>Mixamo</dd><dt>Motor</dt><dd>three.js<br>three-mesh-bvh</dd></dl>'; U.enfoca($('#volver'), true, true); }

// ---------------------------------------------------------------- el dedo en el prólogo
addEventListener('pointerdown', e => { despierta(); if (M.estado === 'entra') salta(); else if (M.estado === 'prologo' && e.pointerType === 'touch') dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), l: 0 }; }, true); let dedo = null;
addEventListener('pointermove', e => { if (!dedo || e.pointerId !== dedo.id || M.estado !== 'prologo') return; const x = e.clientX - dedo.x, y = e.clientY - dedo.y; dedo.x = e.clientX; dedo.y = e.clientY; dedo.l += Math.hypot(x, y); G.girar(-x * .0034, -y * .0034 * G.E.sy); }, true); addEventListener('pointerup', e => { if (dedo && e.pointerId === dedo.id) { if (dedo.l < 14 && performance.now() - dedo.t < 320 && M.estado === 'prologo') G.disparar(); dedo = null; } }, true); addEventListener('pointercancel', () => { dedo = null; });

// ---------------------------------------------------------------- sonido: todo sale de sonido.js, musica.js y ambiente.js
const A = { base: .62, musica: null, titulo: null }; const son = (n, v, r = 1, p = null, x = {}) => { if (A.listo) SO.son(n, { v, r, p, ...x }); };
// Se fabrica todo durante la carga, con el audio dormido, porque hacerlo en el primer clic eran 0,7 s de parón. El primer gesto solo lo despierta
async function prepara() {
  try {
    await G.sonar(); const c = SO.ctx(); A.base = SO.salida().gain.value; A.mus = c.createGain(); A.mus.connect(SO.bus()); A.amb = c.createGain(); A.amb.gain.value = 0; A.amb.connect(SO.bus()); const [{ crearMusica }, { crearAmbiente }] = await Promise.all([import('./musica.js'), import('./ambiente.js')]);
    A.musica = crearMusica(c, A.mus); A.musica.preparar('titulo').then(() => { A.preparado = true; }); A.ambiente = crearAmbiente(c, A.amb); A.ambiente.lugar('laboratorio', 2); await SO.cargarVoz('menu_maquina', new URL('../../assets/sonido/real/amb_maquinas.mp3', import.meta.url).href); A.zum = SO.seguir('menu_maquina', .3);      // la máquina dormida: el mismo bucle, muy grave y muy bajo
    A.hecho = true; if (A.gesto) despierta();
  } catch (e) { console.warn('menú sin sonido', e); }
}
function despierta() { A.gesto = true; if (!A.hecho || A.listo) return; const c = SO.ctx(); c.resume(); A.listo = true; aplica(); if (M.estado !== 'prologo') A.amb.gain.setTargetAtTime(.75, c.currentTime, 1.2); }
function aplica() { letras(); if (!G?.listo) return; G.OJOS.sens = op.sens; mandosDe(G.E); for (const k in G.LUZ) { const l = G.LUZ[k]; l.exp0 ??= l.exp; l.exp = l.exp0 * op.brillo; } if (A.listo) { const t = SO.ctx().currentTime; SO.salida().gain.setTargetAtTime(A.base * op.vol, t, .02); A.mus.gain.setTargetAtTime(op.musica, t, .02); } }

// ---------------------------------------------------------------- jugar, pausa y vuelta
/** El prólogo se juega aquí mismo; lo demás tiene su página, y para ir no hace falta esperar a que cargue el menú */
function jugar(id = PRIMERO) { const s = SITIOS.find(q => q.id === id); if (M.estado !== 'menu' && M.estado !== 'carga') return; if (s.url) return pasa(s); if (M.estado === 'carga') { pendiente = id; $('#placa').classList.add('espera'); return; } guardado.entra(id); if (U.panel !== 'chapa') U.quitaHoja(); captura(); M.raton = !M.conMando && matchMedia('(pointer: fine)').matches; if (M.raton) atrapa(); S.jugar(); }      // M.raton: se juega con ratón; si al llegar no está cogido (Esc a media entrada, o el navegador no dejó), sale la pausa
const atrapa = () => { const l = $('#lienzo'); try { const p = l.requestPointerLock?.({ unadjustedMovement: true }); p?.catch?.(() => l.requestPointerLock()?.catch?.(() => {})); } catch { /* sin captura: al entrar saldrá la pausa */ } }, captura = () => { document.activeElement?.blur(); };
const salta = () => { if (S && M.estado === 'entra') S.saltar(); };
function pasa(s) { M.estado = 'corte'; if (A.listo) SO.salida().gain.setTargetAtTime(0, SO.ctx().currentTime, .16); viaja(s, { para: () => { M.manual = true; if (G) G.manual = true; } }); }
function pausa() { if (M.estado !== 'prologo') return; M.estado = 'pausa'; G.manual = true; G.jugar(false); document.exitPointerLock?.(); cuerpo.classList.remove('fuera-ui'); $('#rotulo').hidden = true; chapa(true); if (A.listo) SO.ctx().suspend(); }
function seguir() { if (M.estado !== 'pausa') return; if (U.panel !== 'chapa') U.quitaHoja(); if (A.listo) SO.ctx().resume(); cuerpo.classList.add('fuera-ui'); captura(); if (!M.conMando && matchMedia('(pointer: fine)').matches) atrapa(); M.estado = 'prologo'; G.jugar(true); G.manual = false; M.gracia = performance.now() + 900; }
function salir() { $('#telon').style.opacity = 1; const u = new URLSearchParams(location.search); location.search = u; }
const sigue = () => pasa(siguiente(PRIMERO));      // acabado el prólogo, el siguiente sitio

chapa(); aplica(); addEventListener('pointerdown', () => despierta(), { once: true });
{ const im = $('#fijo'), viva = setInterval(() => { const q = $('#barra i')?.style.transform.match(/[\d.]+/); if (q) $('#carga').style.transform = `scaleX(${q[0]})`; if (M.listo) clearInterval(viva); }, 120); im.onerror = () => { im.remove(); }; }

// ---------------------------------------------------------------- carga: primero el prólogo, luego lo del menú
try {
  await import('./bucle.js'); G = window.DEMO; while (!G.listo) { if (/No se ha podido/.test($('#entrar')?.textContent)) throw new Error($('#gpu')?.textContent || 'carga'); await new Promise(r => setTimeout(r, 60)); }
  G.manual = true; sueltaGrafica(G); SO = G.SO; THREE = G.THREE; op.calidad0 = op.calidad = document.querySelector('[name=calidad]:checked')?.value || 'alta'; aplica(); const suena = prepara();
  const { escena } = await import('./menu_escena.js'); S = M.S = await escena({ G, M, op, A, SO, DESPUES, ANDA, quieto, lim, mez, suave, amor, rnd, son, tiembla, tarde() { cuerpo.classList.add('fuera-ui'); }, async dentro() { M.estado = 'prologo'; cuerpo.classList.remove('fuera-prologo'); M.gracia = performance.now() + 900; if (M.raton && !document.pointerLockElement) setTimeout(pausa); if (A.listo) { A.amb.gain.setTargetAtTime(0, SO.ctx().currentTime, .25); A.zum?.poner(new THREE.Vector3(), 0); setTimeout(() => A.ambiente?.lugar && A.ambiente.silencio?.(true), 1500); } } });
  await Promise.race([suena, new Promise(r => setTimeout(r, 4000))]);
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && M.estado === 'prologo' && G.acabado === M.acabado) pausa(); });
  M.acabado = G.acabado; if (M.estado === 'carga') M.estado = 'menu'; M.listo = true; $('#carga').style.opacity = 0; requestAnimationFrame(() => requestAnimationFrame(() => $('#fijo')?.classList.add('fuera'))); if (navigator.userActivation?.hasBeenActive || A.gesto) despierta(); if (pendiente) { const id = pendiente; pendiente = null; jugar(id); }
} catch (e) { console.error(e); U.chapa([['jugar', 'Volver a cargar', () => location.reload()]]); }

let prev = performance.now(); const vuelta = () => { requestAnimationFrame(vuelta); const a = performance.now(), dt = Math.min(.05, (a - prev) / 1000); prev = a; if (M.manual) return; M.cuadro(dt); };
/** un fotograma de todo: lo llama el bucle, o las pruebas con M.manual */
M.cuadro = dt => { U.pasoMando(); if (M.estado === 'menu' || M.estado === 'entra') S.paso(dt); else if (M.estado === 'prologo') { S.despide(dt); if (!G.jugando && performance.now() > M.gracia) { if (G.acabado !== M.acabado) { M.acabado = G.acabado; sigue(); } else pausa(); } } }; M.pausa = pausa;
vuelta();
