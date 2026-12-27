// La partida: los sitios y su orden, lo que se guarda, y lo que es igual en todos (ajustes, pausa y cierre a negro). Cada sitio es su propia página: al pasar de una a otra la gráfica se vacía entera.
// La usan menu.js, index.html y espacio.html. Con ?sitio=<id> la página forma parte de la partida; sin él es la prueba suelta de siempre, con los ajustes puestos. Cómo se añade un sitio: docs/produccion/partida.md
import { paso, tienePaso, videoDe } from './paso.js';
import { MOVIL, hayMando } from './movil.js';
import { perfil, dibujoDe, mandos as losMandos } from './mando.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), raiz = document.documentElement, cuerpo = document.body, dormir = ms => new Promise(r => setTimeout(r, ms));
export const lee = (k, d) => { try { return localStorage.getItem('demo.' + k) ?? d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem('demo.' + k, v); } catch { /* sin almacenamiento */ } }, num = (k, d) => { const v = parseFloat(lee(k, d)); return Number.isFinite(v) ? v : d; }, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- los sitios, en orden. ESTO es lo que se cambia
/* id: con el que se guarda, no se cambia · nombre y hora: los del guion · cap: su capítulo · url: su página; sin ella se juega dentro del menú
   acaba(G, m, dt): true cuando se ha terminado; m es una libreta vacía para ese sitio · empieza(G, m): una vez, al entrar · pista: una línea al empezar, si no se ve adónde ir · trae: lo que pesa, para bajarlo mientras se juega el anterior */
export const SITIOS = [
  { id: 'otra-vez', nombre: 'Otra vez', hora: '3:12', cap: 0 },
  { id: 'laboratorio', nombre: 'Laboratorio', hora: '3:52', cap: 2, url: 'index.html?enemigo=r7',
    acaba(G, m, dt) { if (!G.final || G.final === 'caes' || !G.J.vivo) { m.t = 0; return false; } m.t += dt; return m.t > 4.5 && !G.V.hablando && !G.trama?.hablando || m.t > 24; },
    trae: ['assets/r7.glb', 'assets/arma.glb', 'assets/manos.glb', 'assets/cuerpo.glb'] },
  { id: 'cuartel', nombre: 'Cuartel', hora: '5:42', cap: 4, url: 'index.html?lugar=cuartel', acaba: G => G.nave4 && G.J.pos.x > 11.2 && Math.abs(G.J.pos.z + 4.35) < 1.6,
    trae: ['fijo.glb', 'lugar.json', 'luz_aire.webp', 'luz_m_luna.webp', 'luz_m_cielo.webp'].map(n => 'assets/lugares/cuartel/' + n) },
  { id: 'espacio', nombre: 'Campo de rocas', hora: '6:06', cap: 5, url: 'espacio.html', acaba: G => G.amarre?.est === 'fin' && G.amarre.tf > 8,
    trae: ['nave.glb', 'luz.webp', 'sitios.glb', 'cosas.glb', 'manos.glb', 'tierra.webp', 'regolito.webp', 'rotulos.webp'].map(n => 'assets/espacio/' + n) },
  { id: 'carguero', nombre: 'Carguero', hora: '6:20', cap: 5, url: 'index.html?lugar=carguero', acaba: G => G.J.pos.z < -31.4,
    trae: ['fijo.glb', 'gente.glb', 'lugar.json', 'luz_aire.webp'].map(n => 'assets/lugares/carguero/' + n) },
  { id: 'calle', nombre: 'Calle', hora: '9:10', cap: 6, url: 'index.html?lugar=calle&estado=c',
    empieza(G, m) { const p = G.info.puntos_uso.find(q => q.n === 'puerta de Sarah')?.pos || [9, 1.2, 6.4], { J, E } = G; G.propio.accion = () => { if (m.fin || Math.abs(J.pos.x - p[0]) > 1.1 || p[2] - J.pos.z > 1.9 || Math.cos(J.yaw) > -.4) return null; if (E.nuevo.usar) { m.fin = true; for (const en of [0, .24]) G.SO.son('golpeSeco', { v: .6, r: 1.25, en }); } return { texto: 'Llamar' }; }; },
    acaba: (G, m, dt) => m.fin && (m.t += dt) > .8,
    trae: ['assets/lugares/calle/comun.glb', 'assets/lugares/calle/c/fijo.glb', 'assets/lugares/calle/c/lugar.json', 'assets/lugares/calle/c/luz_m_cielo.webp', 'assets/lugares/detalle/asfalto.webp', 'assets/lugares/detalle/ladrillo.webp'] },
  { id: 'corona', nombre: 'La Corona', hora: '3:12', cap: 8, url: 'index.html?lugar=corona&pelea=rey',
    acaba(G, m, dt) { m.t = G.final && G.final !== 'caes' && G.J.vivo ? (m.t || 0) + dt : 0; return m.t > 5; },
    trae: ['fijo.glb', 'lugar.json', 'luz_aire.webp', 'luz_m_luna.webp', 'luz_m_brasero.webp'].map(n => 'assets/lugares/corona/' + n) },
  { id: 'bucle', nombre: 'Las 3:12', hora: '3:12', cap: 8, url: 'index.html?bucle=final', acaba: G => !!G.cerrado }
];
const sitioDe = id => SITIOS.find(s => s.id === id) || null; export const siguiente = id => SITIOS[SITIOS.findIndex(s => s.id === id) + 1] || null;
const direccion = s => s ? s.url + (s.url.includes('?') ? '&' : '?') + 'sitio=' + s.id : 'menu.html';

// ---------------------------------------------------------------- lo que se recuerda: demo.partida
export const guardado = {
  /** sitio: donde vas, o null si has llegado al final · vistos: los que se pueden repetir · cap y fin: los del menú de siempre */
  lee() { let p = null; try { p = JSON.parse(lee('partida', 'null')); } catch { /* guardado roto: como si no hubiera */ } return { hay: !!p, sitio: sitioDe(p?.sitio)?.id || null, vistos: SITIOS.map(s => s.id).filter(i => p?.vistos?.includes?.(i)), cap: p?.cap | 0, fin: p?.fin || null, acabada: !!p?.acabada }; },
  entra(id) { const { hay, ...p } = this.lee(); p.sitio = id; p.acabada = false; if (!p.vistos.includes(id)) p.vistos.push(id); p.cap = Math.max(p.cap, sitioDe(id)?.cap | 0); pon('partida', JSON.stringify(p)); },
  acaba() { const { hay, ...p } = this.lee(); p.sitio = null; p.acabada = true; pon('partida', JSON.stringify(p)); }
};

// ---------------------------------------------------------------- la dificultad: TODOS los números, aquí y en ningún otro sitio (docs/produccion/partida.md, «Dificultad»)
/* dano: lo que te quitan · vida: cuánto aguanta el enemigo · rey: lo mismo, solo El Rey · balas: las que encuentras · cura: lo deprisa que te rehaces · aviso: lo que tarda en llegar un golpe (y entre golpe y golpe) · pilladas: veces que el carguero te cuenta antes de dejarlo correr */
export const DIFICULTAD = {
  historia: { nombre: 'Historia', que: 'Para seguir la historia sin atascarte', dano: .3, vida: .55, rey: .3, prisa: .4, balas: 1.6, cura: 1.8, aviso: 1.35, pilladas: 1 },
  normal: { nombre: 'Normal', que: 'Como está pensado', dano: .75, vida: .8, rey: .6, prisa: 1, balas: 1, cura: 1, aviso: 1, pilladas: 2 },
  dura: { nombre: 'Dura', que: 'Pegan más, aguantan más y avisan menos', dano: 1.15, vida: 1.05, rey: 1, prisa: 1.3, balas: .6, cura: .6, aviso: .85, pilladas: 4 }
};
export const dif = () => DIFICULTAD[op.dificultad] || DIFICULTAD.normal, ponDif = k => { op.dificultad = k; pon('dificultad', k); };
// ---------------------------------------------------------------- ajustes: los mismos en el menú y en cada sitio
export const op = { dificultad: Q.get('dif') || lee('dificultad', 'normal'), calidad: lee('calidad', null), brillo: num('brillo', 1), vol: num('vol', 1), musica: num('vol.musica', 1), voces: num('vol.voces', 1), sub: lee('sub', '1') !== '0', subTam: num('sub.tam', 1), sens: num('sens', 1), inv: lee('invertir', '0') === '1', vib: lee('vibracion', '1') !== '0', alterna: lee('mantener', '1') === '0' };
export const letras = () => { raiz.style.setProperty('--sub', op.subTam); cuerpo.classList.toggle('sin-sub', !op.sub); }, mandosDe = E => { if (E) { E.vibra = op.vib; E.inv = op.inv; E.alterna = op.alterna; } };
const LAZARO = '<svg viewBox="-80 -112 160 190" aria-hidden="true"><path d="M-62 -34 L-70 -96 L-32 -62 L0 -108 L32 -62 L70 -96 L62 -34 A70 70 0 1 1 -62 -34 Z M0 -40 A46 46 0 1 0 0.01 -40 Z" fill="currentColor" fill-rule="evenodd"/><circle cy="6" r="22" fill="#a3170d"/></svg>';

/** La tabla de mandos es la que ya trae cada página en su portada de prueba */
const LETRAS = { xbox: { '✕': 'A', '○': 'B', '□': 'X', '△': 'Y', L1: 'LB', R1: 'RB', L2: 'LT', R2: 'RT' }, nintendo: { '✕': 'B', '○': 'A', '□': 'Y', '△': 'X', L1: 'L', R1: 'R', L2: 'ZL', R2: 'ZR' } };
const tabla = () => { const t = $('#menu table')?.cloneNode(true); if (!t) return ''; t.className = 'mandos'; t.querySelectorAll('tr').forEach(r => { if (/Otro robot/.test(r.textContent)) r.remove(); }); const g = losMandos()[0], q = LETRAS[g ? dibujoDe(g.id) : 'ps']; if (q) t.querySelectorAll('td').forEach(d => { d.innerHTML = d.innerHTML.replace(/[✕○□△]|\b[LR][12]\b/g, k => q[k] || k); }); return t; };
/** La chapa, la hoja y cómo se recorren con teclado, mando y dedo. M: { estado, foco, mando, conMando } · h: activo() si se atiende ahora, despierta(), son(), aplica(), seguir(), alCerrar(), tecla(e) y boton() se quedan con la pulsación si devuelven true */
export function interfaz(M, h) {
  if (!$('#hoja')) $('#ui').insertAdjacentHTML('beforeend', `<section id="hoja" hidden aria-labelledby="hoja-t"><header>${LAZARO}<h2 id="hoja-t"></h2></header><div id="clausulas"></div><footer><button id="volver" data-f><b aria-hidden="true">×</b>Volver</button></footer></section>`);
  hojaDe(MANDOS); const ops = $('#ops'), hoja = $('#hoja'), clau = $('#clausulas'), son = (...a) => h.son?.(...a), tic = () => son('m_tuerca', .07, 2.1), aplica = () => h.aplica?.(); let panel = 'chapa', volverA = null, en = null, nGrupo = 0;
  const boton = (id, txt, hace) => { const b = document.createElement('button'); b.textContent = txt; b.dataset.id = id; b.dataset.f = ''; b.onclick = () => { h.despierta?.(); hace(); }; b.onpointermove = e => { if (e.pointerType !== 'touch') enfoca(b, false); }; b.onfocus = () => enfoca(b, false); return b; };
  const chapa = L => { ops.replaceChildren(...L.map(l => boton(...l))); enfoca(ops.firstChild, true, true); }, focos = () => [...(panel === 'chapa' ? ops : hoja).querySelectorAll('[data-f]')].filter(b => !b.closest('[inert]'));
  function enfoca(b, mueve = true, callado = false) { if (!b) return; if (b !== en) { en?.classList.remove('en'); en = b; b.classList.add('en'); if (b.dataset.id) M.foco = b.dataset.id; if (!callado) tic(); } if (mueve) { const f = b.matches('button') ? b : b.querySelector('input:checked') || b.querySelector('input'); f?.focus({ preventScroll: true, focusVisible: !callado }); b.scrollIntoView?.({ block: 'nearest' }); } }
  function abreHoja(titulo, id) { panel = id; volverA = en; $('#hoja-t').textContent = titulo; clau.replaceChildren(); clau.scrollTop = 0; hoja.hidden = false; hoja.classList.toggle('corta', id !== 'ajustes'); hoja.style.animation = 'none'; hoja.offsetWidth; hoja.style.animation = ''; cuerpo.classList.add('con-hoja'); son('m_plancha', .1, 1.9); }
  const quitaHoja = () => { panel = 'chapa'; hoja.hidden = true; cuerpo.classList.remove('con-hoja'); }; function cierra() { if (panel === 'chapa') return; quitaHoja(); enfoca(volverA, true, true); tic(); h.alCerrar?.(); }
  $('#volver').onclick = cierra; $('#volver').onfocus = $('#volver').onpointermove = () => enfoca($('#volver'), false);

  function fila(n, rotulo, control, inerte) { const d = document.createElement('div'); d.className = 'fila'; d.dataset.f = ''; d.innerHTML = `<span class="n">${n}</span><span class="r">${rotulo}</span>`; d.append(control); if (inerte) d.inert = true; d.addEventListener('pointermove', () => enfoca(d, false)); d.addEventListener('focusin', () => enfoca(d, false)); clau.append(d); return d; }
  const elige = (rotulo, L, v, hace) => { const o = document.createElement('div'), g = 'g' + ++nGrupo; o.className = 'ops'; o.setAttribute('role', 'radiogroup'); o.setAttribute('aria-label', rotulo); for (const [k, t] of L) { const l = document.createElement('label'), i = document.createElement('input'); l.className = 'c'; i.type = 'radio'; i.name = g; i.checked = k === v; i.onchange = () => { son('m_tuerca', .16, 1.5); hace(k); }; l.append(i, t); o.append(l); } return o; };
  const escala = (rotulo, a, b, paso, v, hace, dice = x => Math.round(x * 100)) => { const o = document.createElement('div'), i = document.createElement('input'), s = document.createElement('output'); o.className = 'escala'; Object.assign(i, { type: 'range', min: a, max: b, step: paso, value: v }); i.setAttribute('aria-label', rotulo); const di = () => { s.textContent = dice(+i.value); i.setAttribute('aria-valuetext', s.textContent); }; i.oninput = () => { di(); tic(); hace(+i.value); }; di(); o.append(i, s); return o; };
  /** jugando: la calidad no se puede cambiar sin volver a cargar */
  function ajustes(jugando) {
    abreHoja('Ajustes', 'ajustes'); let c = 0, n = 0; const parte = t => { const e = document.createElement('h3'); e.textContent = `${++c} · ${t}`; clau.append(e); n = 0; }, f = (r, k, i) => fila(`${c}.${++n}`, r, k, i), sino = [[true, 'Sí'], [false, 'No']], por = x => x.toFixed(2).replace('.', ',');
    parte('Juego'); f('Dificultad', elige('Dificultad', Object.entries(DIFICULTAD).map(([k, d]) => [k, d.nombre]), DIFICULTAD[op.dificultad] ? op.dificultad : 'normal', ponDif)); f('Ayuda para orientarte', elige('Ayuda para orientarte', [['siempre', 'Siempre'], ['pierdo', 'Si me pierdo'], ['nunca', 'Nunca']], lee('guia', 'pierdo'), v => pon('guia', v)));
    parte('Imagen'); f('Calidad', elige('Calidad', [['ultra', 'Ultra'], ['alta', 'Alta'], ['media', 'Media']], op.calidad || 'alta', v => { op.calidad = v; pon('calidad', v); }), jugando || MOVIL); f('Brillo', escala('Brillo', .6, 1.6, .05, op.brillo, v => { op.brillo = v; pon('brillo', v); aplica(); }));
    parte('Sonido'); f('General', escala('Volumen general', 0, 1, .05, op.vol, v => { op.vol = v; pon('vol', v); aplica(); })); f('Música', escala('Volumen de la música', 0, 1, .05, op.musica, v => { op.musica = v; pon('vol.musica', v); aplica(); })); f('Voces', escala('Volumen de las voces', 0, 1, .05, op.voces, v => { op.voces = v; pon('vol.voces', v); aplica(); }));
    parte('Subtítulos'); f('Subtítulos', elige('Subtítulos', sino, op.sub, v => { op.sub = v; pon('sub', +v); aplica(); })); f('Tamaño', elige('Tamaño de los subtítulos', [[1, 'Normal'], [1.3, 'Grande'], [1.65, 'Enorme']], op.subTam, v => { op.subTam = v; pon('sub.tam', v); aplica(); }));
    parte('Mandos'); f('Sensibilidad', escala('Sensibilidad', .3, 2.5, .05, op.sens, v => { op.sens = v; pon('sens', v); aplica(); }, por)); f('Invertir eje', elige('Invertir el eje vertical', sino, op.inv, v => { op.inv = v; pon('invertir', +v); aplica(); })); f('Aceptar', elige('Botón de aceptar', [['auto', 'Automático'], ['no', 'Como viene'], ['si', 'Cambiar A y B']], perfil.cruce, v => { perfil.cruce = v; pon('mando.cruce', v); })); f('Dibujos', elige('Dibujos del mando', [['auto', 'Auto'], ['ps', 'PlayStation'], ['xbox', 'Xbox'], ['nintendo', 'Nintendo']], perfil.dibujo, v => { perfil.dibujo = v; pon('mando.dibujo', v); })); f('Vibración', elige('Vibración', sino, op.vib, v => { op.vib = v; pon('vibracion', +v); aplica(); if (v) tiembla(.5, .3, 140); })); f('Acciones largas', elige('Acciones largas', [[false, 'Dejar pulsado'], [true, 'Alternar']], op.alterna, v => { op.alterna = v; pon('mantener', +!v); aplica(); }));
    enfoca(focos()[0], true, true);
  }
  const mandos = () => { abreHoja('Mandos', 'mandos'); clau.append(tabla()); enfoca($('#volver'), true, true); };
  const anda = d => { const L = focos(), i = L.indexOf(en); enfoca(L[(i + d + L.length) % L.length]); }, cambia = d => { const f = en?.querySelector?.('input[type=range]'); if (f) { f.value = +f.value + d * f.step * (f.max - f.min > 1.5 ? 2 : 1); f.oninput(); return; } const L = [...(en?.querySelectorAll?.('input[type=radio]') || [])]; if (L.length) { const i = L.findIndex(x => x.checked), j = lim(i + d, 0, L.length - 1); if (i !== j) { L[j].checked = true; L[j].onchange(); L[j].focus({ preventScroll: true }); } } }, acepta = () => { if (en?.matches('button')) en.click(); else cambia(en?.querySelector('input:last-of-type')?.checked ? -1 : 1); };
  addEventListener('keydown', e => {
    if (h.tecla?.(e) || !h.activo()) return; const k = e.code; h.despierta?.();
    if (k === 'ArrowDown' || k === 'KeyS') anda(1); else if (k === 'ArrowUp' || k === 'KeyW') anda(-1); else if (k === 'ArrowLeft' || k === 'KeyA') cambia(-1); else if (k === 'ArrowRight' || k === 'KeyD') cambia(1); else if (k === 'Escape' || k === 'Backspace') { if (panel !== 'chapa') cierra(); else if (M.estado === 'pausa' && k === 'Escape' && !e.repeat) { e.stopImmediatePropagation(); h.seguir(); } } else if ((k === 'Enter' || k === 'Space') && !en?.matches('button')) acepta(); else return; if (k !== 'Enter' && k !== 'Space' || !en?.matches('button')) e.preventDefault();
  }, true);
  const pad = { t: 0 }, mando = () => [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.buttons.length > 7); function tiembla(f, g, ms) { if (op.vib) mando()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: g })?.catch?.(() => {}); }
  function pasoMando() { const g = M.mando || mando(); if (!g) return; const b = i => !!g.buttons[i]?.pressed, a = g.axes, y = b(12) || a[1] < -.55 ? -1 : b(13) || a[1] > .55 ? 1 : 0, x = b(14) || a[0] < -.55 ? -1 : b(15) || a[0] > .55 ? 1 : 0, n = { y, x, ok: b(0), no: b(1), st: b(9) }, v = pad.v || {}, t = performance.now(), rep = t > pad.t; pad.v = n; if ((!v.st && n.st || !v.ok && n.ok) && h.boton?.()) return; if (!h.activo()) return;
    if (y && (y !== v.y || rep)) { pad.t = t + (y !== v.y ? 380 : 120); anda(y); } else if (x && (x !== v.x || rep)) { pad.t = t + (x !== v.x ? 340 : 70); cambia(x); } if (n.ok && !v.ok) { M.conMando = true; h.despierta?.(); acepta(); M.conMando = false; } if (n.no && !v.no) { if (panel !== 'chapa') cierra(); else if (M.estado === 'pausa') h.seguir(); } if (n.st && !v.st && M.estado === 'pausa') h.seguir(); }
  /** lo que está pulsado ahora no cuenta como nuevo: el mismo Start que abre la pausa no la cierra */
  const traga = () => { pad.v = { ...pad.v, st: true, ok: true, no: true }; };
  return { traga, boton, chapa, focos, enfoca, abreHoja, quitaHoja, cierra, ajustes, mandos, pasoMando, mando, tiembla, tic, clau, get panel() { return panel; } };
}

const hojaDe = css => { const e = document.createElement('style'); e.textContent = css; document.head.append(e); };
// ---------------------------------------------------------------- el cierre a negro: nombre y hora en la chapa. El mismo antes y después de cambiar de página
/* las mismas piezas del menú: chapa.webp para el sitio y para seguir, papel.webp para leer los mandos */
const ESTILO = `#corte{position:fixed;inset:0;z-index:50;background:#000;opacity:0;visibility:hidden;transition:opacity .6s,visibility 0s .6s;font-family:Placa,sans-serif;cursor:default;display:flex;align-items:flex-end;gap:calc(var(--u)*1.6);padding:0 calc(var(--u)*2) calc(var(--u)*4) var(--izq)}#corte.on{opacity:1;visibility:visible;transition:opacity .6s}#corte.ya{transition:none}
#corte .chapa{position:relative;flex:none;box-sizing:content-box;min-width:calc(var(--u)*14.4);border:calc(var(--u)*3.6) solid transparent;border-image:url(assets/menu/chapa.webp) 98 fill stretch;padding:0 calc(var(--u)*1.2)}#corte .chapa:empty{display:none}#corte .chapa h2{margin:0;font:700 calc(var(--u)*2.4)/1.1 Placa,sans-serif;letter-spacing:.085em;white-space:nowrap;color:#f3cd80;text-shadow:0 -1px 1px rgba(0,0,0,.9),0 1px 0 rgba(255,226,170,.16)}#corte .hora{margin:.2em 0 0;max-width:none;font:700 calc(var(--u)*2.05)/1.2 Placa,sans-serif;letter-spacing:.085em;color:#9c8a68;text-shadow:0 -1px 1px rgba(0,0,0,.95),0 1px 0 rgba(255,226,170,.1)}
#corte .hilo{position:absolute;left:calc(var(--u)*1.2);right:calc(var(--u)*1.2);bottom:calc(var(--u)*-.9);height:2px;background:#e2b765;transform-origin:0 0;transform:scaleX(0);opacity:0;transition:transform .3s,opacity .6s}#corte.tarda .hilo{opacity:1}
#corte .sigue{display:none;position:relative;align-items:center;min-height:calc(var(--u)*3.5);margin:calc(var(--u)*.7) 0 0;max-width:none;font:700 calc(var(--u)*2.05)/1 Placa,sans-serif;letter-spacing:.085em;color:#f3cd80;text-shadow:0 -1px 1px rgba(0,0,0,.9),0 1px 0 rgba(255,226,170,.16),0 0 .7em rgba(233,170,74,.3);cursor:pointer}#corte .sigue:before{content:"";position:absolute;left:0;right:0;top:-1px;height:2px;background:linear-gradient(#000,rgba(255,226,170,.09))}#corte.lista .sigue{display:flex}
#corte .espera{flex:0 1 calc(var(--u)*46);min-width:0;box-sizing:border-box;padding:calc(var(--u)*2.4) calc(var(--u)*3.4) calc(var(--u)*2.6);color:#211711;background:url(assets/menu/papel.webp) center/100% 100%;filter:brightness(.8);opacity:0;transition:opacity .5s}#corte .espera:empty{display:none}#corte:is(.tarda,.lista) .espera{opacity:1}#corte .espera header{display:flex;align-items:center;gap:calc(var(--u)*1.3);border-bottom:2px solid;padding-bottom:calc(var(--u)*.9)}#corte .espera svg{height:calc(var(--u)*3.6);width:auto}#corte .espera h2{margin:0;font:700 calc(var(--u)*2.3)/1 Placa,sans-serif;letter-spacing:.09em}
`, MANDOS = `.mandos{border-collapse:collapse;margin:0;width:100%;letter-spacing:.045em;color:#211711}.mandos :is(th,td){text-align:left;font-weight:400;padding:.42em 1em .36em 0;color:inherit}.mandos th{font-weight:700}.mandos tbody tr{border-bottom:1px solid rgba(33,23,17,.26)}#corte .mandos{font-size:max(12px,calc(var(--u)*1.16))}`, AJUSTADO = `
@media (orientation:portrait){#corte{flex-direction:column-reverse;align-items:flex-start;justify-content:flex-start}#corte .espera{flex:none;width:100%;padding:calc(var(--u)*2)}}@media (max-height:520px) and (orientation:landscape){#corte{padding-bottom:10px;align-items:center}#corte .espera header{display:none}#corte .espera{padding:12px 22px}#corte .mandos{font-size:12px}#corte .mandos :is(th,td){padding:.12em .8em .1em 0}}@media (prefers-reduced-motion:reduce){#corte{transition-duration:.01s!important}}`;
/* lo de juego que la hoja de estilo del menú esconde o recoloca, devuelto a su sitio dentro de la partida */
const EN_SITIO = `body #cruz{display:block!important}body #accion{display:flex!important}body #vida:not([hidden]){display:flex!important}#ui{z-index:60}#ui[hidden]{display:none!important}.en-pausa :is(#cruz,#accion,#vida,#aviso,#sub,#fin,#pista){visibility:hidden!important}#pista{position:fixed;left:50%;top:12%;transform:translateX(-50%);max-width:86vw;text-align:center;font-size:1.15rem;text-shadow:0 1px 5px #000,0 0 14px #000;opacity:0;transition:opacity .6s;pointer-events:none}#pista.on{opacity:1}#fin b{font-family:Placa,sans-serif!important;letter-spacing:.05em}`;
const corte = {
  el: null,
  pon(s, ya = false) { if (!this.el) { hojaDe(ESTILO + AJUSTADO); this.el = Object.assign(document.createElement('div'), { id: 'corte' }); this.el.setAttribute('role', 'status'); this.el.innerHTML = '<div class="chapa"></div><div class="espera"></div>'; cuerpo.append(this.el); } const c = this.el.firstChild; c.replaceChildren(); if (s) { c.innerHTML = '<h2></h2><p class="hora"></p><p class="sigue">' + (MOVIL ? 'Toca o pulsa ' + (LETRAS[losMandos()[0] ? dibujoDe(losMandos()[0].id) : 'ps']?.['✕'] || '✕') : 'Seguir') + '</p><i class="hilo"></i>'; c.children[0].textContent = s.nombre; c.children[1].textContent = s.hora; } this.el.classList.toggle('ya', ya); this.el.offsetWidth; this.el.classList.add('on'); },
  quita() { this.el.classList.remove('ya', 'tarda', 'lista'); this.el.offsetWidth; this.el.classList.remove('on'); }
};
/** Cierra a negro con el nombre del destino, guarda y cambia de página. destino null: al menú. para(): lo que haya que callar o parar cuando ya no se ve */
export async function viaja(destino, { para, guarda = true } = {}) { if (guarda) { if (destino) guardado.entra(destino.id); else guardado.acaba(); } corte.pon(tienePaso(destino?.id) ? null : destino); await dormir(650); para?.(); document.exitPointerLock?.(); await dormir(destino ? 550 : 150); location.href = direccion(destino); }
/** Al irse de la página se devuelve la gráfica: si no, el navegador guarda la página entera en la reserva, con su contexto, por si vuelves atrás */
export const sueltaGrafica = G => { addEventListener('pagehide', () => { G.manual = true; try { G.renderer.forceContextLoss(); } catch { /* ya perdida */ } }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); };

// ---------------------------------------------------------------- las páginas de juego
/** Lo llaman index.html y espacio.html antes de cargar la suya */
export async function pagina() {
  const S = sitioDe(Q.get('sitio')), dentro = !!S?.url; letras(); { const t = $('title'), f = () => { if (/Apocalipsis 2030/i.test(document.title)) document.title = document.title.replace(/Apocalipsis 2030/i, 'Larga vida al Rey'); }; f(); new MutationObserver(f).observe(t, { childList: true }); }      // lugar.js todavía escribe el nombre viejo
  hojaDe('#sub{font-size:calc(1.2rem*var(--sub,1))}.sin-sub #sub{visibility:hidden}'); let M = null; if (dentro) M = sala(S);
  let G; for (;;) { G = window.DEMO; if (G?.listo) break; if (/No se ha podido/.test($('#entrar')?.textContent)) { M?.falla(); return; } await dormir(50); }
  G.SO ||= G.S; sueltaGrafica(G);
  // el brillo multiplica la exposición solo mientras se dibuja, y así no se mezcla con las cuentas de cada sitio
  const u = G.P.fin.toneMappingExposure, dibuja = G.P.co.render.bind(G.P.co); G.P.co.render = dt => { const v = u.value; u.value = v * op.brillo; dibuja(dt); u.value = v; }; if (G.J?.raton) { const r = G.J.raton.bind(G.J); G.J.raton = (x, y) => r(x, op.inv ? -y : y); }
  let vol = null, base = 1; const sonido = () => { const c = G.SO?.ctx?.(), s = c && G.SO.salida?.(); if (!s) return; if (!vol) { if (s.gain) { vol = s; base = s.gain.value; } else { vol = c.createGain(); s.disconnect(); s.connect(vol).connect(c.destination); } } vol.gain.setTargetAtTime(base * op.vol * (M?.callado ? 0 : 1), c.currentTime, M?.callado ? .16 : .02); };
  const aplica = () => { letras(); mandosDe(G.E); for (const o of [G.J, G.OJOS, G.op]) if (o && 'sens' in o) o.sens = op.sens; sonido(); }; aplica(); const mira = setInterval(() => { if (G.SO?.salida?.()) { sonido(); clearInterval(mira); } }, 120);
  M?.entra(G, aplica);
}

/** Un sitio de la partida: negro con su nombre, espera, juego, pausa, final y el siguiente */
function sala(S) {
  const M = window.PARTIDA = { estado: 'carga', sitio: S.id, manual: false, m: { t: 0 }, tiempos: { llega: Math.round(performance.now()) } }, sig = siguiente(S.id), T0 = performance.now(); let G, U, aplica, raton = false; guardado.entra(S.id);
  hojaDe(EN_SITIO); cuerpo.insertAdjacentHTML('beforeend', '<div id="pista" role="status"></div><main id="ui" hidden><nav id="placa" aria-label="Pausa"><div id="ops"></div></nav></main>'); corte.pon(S, true); const conM = () => { try { return sessionStorage.getItem('demo.mando') === '1'; } catch { return false; } }, PA = M.paso = paso(S.id, { vol: op.vol, movil: MOVIL, acaba: () => solo(), salta: m => comienza(m) }); const el = corte.el, espera = el.lastChild;
  const papel = () => { espera.innerHTML = `<header>${LAZARO}<h2>Mandos</h2></header>`; espera.append(tabla()); };
  const barra = setInterval(() => { const q = $('#barra i')?.style.transform.match(/[\d.]+/), i = el.querySelector('.hilo'); if (q && i) i.style.transform = `scaleX(${q[0]})`; if (performance.now() - T0 > 1200 && !el.classList.contains('tarda')) { papel(); el.classList.add('tarda'); } }, 100);
  const son = (n, v, r = 1) => { if (G?.SO?.ctx?.()?.state === 'running') G.SO.son?.(n, { v, r }); }, ui = $('#ui'), callar = () => { M.callado = true; aplica?.(); };
  const enPaso = () => (M.estado === 'carga' || M.estado === 'espera') && (PA?.estado === 'baja' || PA?.estado === 'va');
  U = interfaz(M, { son, aplica: () => aplica?.(), seguir: () => seguir(), activo: () => M.estado === 'pausa' || M.estado === 'fallo', tecla: e => { if (enPaso()) { if (!e.repeat && !/^(Alt|Meta|Control|F\d)/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); PA.toca(); } return true; } if (M.estado === 'espera') { if (!e.repeat && !/^(Alt|Meta|Control|F\d)/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); comienza(); } return true; } if (M.estado === 'juego' && e.code === 'Escape') { pausa(); return true; } return false; }, boton: () => { if (enPaso()) { PA.toca(true); return true; } if (M.estado !== 'espera') return false; comienza(true); return true; } });
  /** acabado el paso y cargado el sitio, se entra sin pulsar nada: en el móvil, con mando, o si acabas de pulsar (el ratón solo se cede tras una pulsación) */
  const solo = () => { if (M.estado === 'espera' && PA?.estado === 'fondo' && (MOVIL || conM() || navigator.userActivation?.isActive)) comienza(!MOVIL && !navigator.userActivation?.isActive); };
  const salir = () => { M.estado = 'corte'; ui.hidden = true; callar(); viaja(null, { guarda: false }); };

  // ---- el ratón: el navegador solo lo cede tras una pulsación, y al soltarlo con Escape tarda algo más de un segundo en volver a cederlo
  let quedan = 0; const atrapa = (n = 5) => { quedan = n; const l = $('#lienzo'); if (!raton || document.pointerLockElement || M.estado !== 'juego') return; const pide = o => { try { return Promise.resolve(l.requestPointerLock(o)); } catch (e) { return Promise.reject(e); } }; pide({ unadjustedMovement: true }).catch(() => pide()).catch(() => { if (quedan > 0) setTimeout(atrapa, 500, quedan - 1); }); };
  addEventListener('pointerdown', e => { if (enPaso()) { e.preventDefault(); PA.toca(); } else if (M.estado === 'espera') { e.preventDefault(); comienza(); } else if (M.estado === 'juego' && e.pointerType === 'mouse' && !document.pointerLockElement) { raton = true; atrapa(); } }, true);
  function comienza(conMando = false) {
    if (M.estado !== 'espera' || MOVIL && (!hayMando() || innerHeight > innerWidth)) return; M.estado = 'juego'; try { sessionStorage.setItem('demo.mando', conMando ? '1' : '0'); } catch { /* sin guardar */ } raton = !conMando && matchMedia('(pointer: fine)').matches; M.tiempos.empieza = Math.round(performance.now()); document.activeElement?.blur();
    $('#entrar').onclick(); calma(); G.manual = false; S.empieza?.(G, M.m); setTimeout(() => { const a = $('#aviso'); if (/capturar el rat/.test(a.textContent)) a.textContent = ''; atrapa(); }, 350); setTimeout(() => { corte.quita(); PA?.quita(); }, 140); if (S.pista) { const p = $('#pista'); p.textContent = S.pista; setTimeout(() => p.classList.add('on'), 1500); setTimeout(() => p.classList.remove('on'), 8000); }
    setTimeout(adelanta, 5000);
  }
  /** mientras juegas se baja lo que pesa del siguiente */
  async function adelanta() { for (const f of [videoDe(sig?.id), ...sig?.trae || []].filter(Boolean)) { if (M.estado === 'corte') return; try { await (await fetch(f, { priority: 'low' })).blob(); } catch { /* ya se bajará al llegar */ } } M.adelantado = true; }
  /** el botón con el que se entra o se sigue no llega al juego como un golpe o una esquiva */
  const calma = () => { G.jugar(true); G.E.alPausa = null; G.E.leer(G.mando); G.E.alPausa = pausa; };
  function pausa() { if (M.estado !== 'juego') return; M.estado = 'pausa'; U.traga(); G.manual = true; G.jugar(false); document.exitPointerLock?.(); cuerpo.classList.add('en-pausa'); ui.hidden = false; U.chapa([['sigue', 'Continuar', seguir], ['mandos', 'Mandos', U.mandos], ['ajustes', 'Ajustes', () => U.ajustes(true)], ['salir', 'Menú', salir]]); G.SO?.ctx?.()?.suspend(); }
  function seguir() { if (M.estado !== 'pausa') return; if (U.panel !== 'chapa') U.quitaHoja(); ui.hidden = true; cuerpo.classList.remove('en-pausa'); document.activeElement?.blur(); G.SO?.ctx?.()?.resume(); M.estado = 'juego'; if (!M.conMando && matchMedia('(pointer: fine)').matches) raton = true; else if (M.conMando) raton = false; calma(); G.manual = false; atrapa(); }
  function termina() { M.estado = 'corte'; callar(); viaja(sig, { para: () => { G.manual = true; } }); }
  let mudas = PA ? setInterval(() => U.pasoMando(), 60) : 0;      // con el paso en pantalla el mando ya cuenta, aunque el sitio no haya cargado
  /** tras varias muertes en el mismo sitio: la pausa, con la opción de bajar. Seguir igual va primero: no se impone */
  M.ofrece = () => { const k = op.dificultad === 'dura' ? 'normal' : op.dificultad === 'normal' ? 'historia' : null; if (!k) return; pausa(); if (M.estado === 'pausa') U.chapa([['sigue', 'Seguir así', seguir], ['baja', 'Bajar a ' + DIFICULTAD[k].nombre, () => { ponDif(k); seguir(); }]]); };
  M.pausa = pausa; M.seguir = seguir; M.termina = termina; M.comienza = comienza;

  M.falla = () => { clearInterval(barra); PA?.quita(); M.estado = 'fallo'; el.firstChild.replaceChildren(); espera.replaceChildren(); ui.hidden = false; U.chapa([['otra', 'Volver a cargar', () => location.reload()], ['salir', 'Menú', salir]]); };
  M.entra = async (g, ap) => {
    G = g; aplica = ap; G.manual = true; G.jugar(false); M.tiempos.listo = Math.round(performance.now()); clearInterval(barra); G.E.quita = ['otro']; G.E.alPausa = pausa;      // «otro» cambia de robot o apaga los tubos: es de las pruebas
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { if (M.estado !== 'juego') document.exitPointerLock(); } else if (M.estado === 'juego' && raton) pausa(); });
    await dormir(Math.max(0, 900 - (performance.now() - T0))); if (!espera.children.length) papel(); el.classList.remove('tarda'); el.classList.add('lista'); M.estado = 'espera'; PA?.entra(); if (M.estado === 'espera') solo();
    let prev = performance.now(); const vuelta = () => { requestAnimationFrame(vuelta); if (mudas) { clearInterval(mudas); mudas = 0; } const a = performance.now(), dt = Math.min(.05, (a - prev) / 1000); prev = a; U.pasoMando(); if (M.estado === 'juego' && !G.manual) { if (S.acaba?.(G, M.m, dt)) termina(); else if (!G.jugando) pausa(); } }; vuelta();
  };
  return M;
}
