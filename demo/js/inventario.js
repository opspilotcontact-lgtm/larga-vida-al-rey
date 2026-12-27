// El inventario: Tab o I, cruceta abajo, o la bolsa de la esquina. Se maneja con mando, teclado, ratón y dedo. Mientras está abierto, el juego espera.
// Va solo: basta importarlo. Quien tenga bucle propio pone `if (inventario.frena()) return;` antes de leer los mandos (lugar.js y main.js);
// donde el bucle llama a DEMO.cuadro (campo de rocas) lo frena él. También avisa de lo que coges: escucha a la bolsa, nadie tiene que llamarlo.
//   inventario.abre() · inventario.cierra() · inventario.portada = () => ({ titulo, cuerpo })  primera página de «Lo que sabes»
import './mando.js';
import { bolsa } from './bolsa.js';
import { hoja } from './hoja.js';
import { COSAS, DIBUJOS, RECETAS } from './recetas.js';

const EST = `@font-face{font-family:Placa;src:url(assets/menu/placa.woff2) format("woff2");font-weight:400}@font-face{font-family:Placa;src:url(assets/menu/placa-gruesa.woff2) format("woff2");font-weight:700}
#inv,#inv-ico,#inv-aviso{font-family:Placa,sans-serif;--u:clamp(11px,min(1.2vw,2.1vh),24px);box-sizing:border-box}#inv *,#inv-aviso *{box-sizing:border-box}#inv[hidden],#inv-ico[hidden]{display:none}
#inv{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(6,5,3,.72);user-select:none;touch-action:pan-y}
#inv .hojaI{width:min(calc(var(--u)*74),97vw);height:min(calc(var(--u)*45),96vh);display:flex;flex-direction:column;padding:calc(var(--u)*1.8) calc(var(--u)*2.6) calc(var(--u)*1.2);color:#211711;background:url(assets/menu/papel.webp) center/100% 100%;filter:brightness(.9)}
#inv header{display:flex;align-items:flex-end;gap:calc(var(--u)*1.6);border-bottom:2px solid #211711}
#inv header button{border:0;background:none;padding:.2em .1em .3em;font:700 calc(var(--u)*1.9)/1 Placa,sans-serif;letter-spacing:.07em;color:rgba(33,23,17,.45);cursor:pointer;min-height:40px}#inv header button.act{color:#211711;box-shadow:inset 0 -4px #8d1a10}
#inv header .x{margin-left:auto;font-size:calc(var(--u)*1.2);color:#211711}
#inv .cuerpo{flex:1;min-height:0;display:grid;grid-template-columns:calc(var(--u)*17) 1fr calc(var(--u)*24);gap:calc(var(--u)*1.6);padding-top:calc(var(--u)*.9)}
#inv .col{min-height:0;overflow:hidden auto;scrollbar-width:thin;padding:2px}
#inv h3{margin:.2em 0 .35em;font:700 calc(var(--u)*1.15)/1.1 Placa,sans-serif;letter-spacing:.1em;border-bottom:1px solid rgba(33,23,17,.35);padding-bottom:.2em}#inv h3 span{float:right;color:#8d1a10}
#inv .rej{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--u)*6.6),1fr));gap:calc(var(--u)*.55);margin-bottom:calc(var(--u)*.9)}#inv .huecos{grid-template-columns:1fr 1fr}
#inv .c{position:relative;aspect-ratio:1;min-height:44px;padding:0;border:2px solid rgba(33,23,17,.55);background:rgba(33,23,17,.07);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#211711;font:400 calc(var(--u)*.92)/1.05 Placa,sans-serif;text-align:center;overflow:hidden}
#inv .c img,#inv .c svg{width:66%;height:66%;object-fit:contain;flex:none;pointer-events:none}#inv .c em{font-style:normal;padding:0 .2em;pointer-events:none}
#inv .c b{position:absolute;right:3px;top:1px;font:700 calc(var(--u)*1.35)/1 Placa,sans-serif;color:#8d1a10;transform:rotate(-4deg)}
#inv .c.vacio{border-style:dashed;cursor:default;opacity:.55}#inv .c.no img,#inv .c.no svg{opacity:.35;filter:grayscale(1)}#inv .c.si{background:rgba(141,26,16,.12)}
#inv .c.en,#inv header button.en{outline:3px solid #8d1a10;outline-offset:1px;background-color:rgba(233,170,74,.3)}
#inv .ficha{border:calc(var(--u)*2.2) solid transparent;border-image:url(assets/menu/chapa.webp) 98 fill stretch;color:#c9b588;padding:0 calc(var(--u)*.3);min-height:0;overflow:hidden auto}
#inv .ficha h2{margin:0 0 .2em;font:700 calc(var(--u)*1.65)/1.05 Placa,sans-serif;letter-spacing:.06em;color:#f3cd80}#inv .ficha p{margin:0 0 .5em;font-size:calc(var(--u)*1.13);line-height:1.3}
#inv .ficha h4{margin:.6em 0 .2em;font:700 calc(var(--u)*1.05)/1 Placa,sans-serif;letter-spacing:.1em;color:#e2b765;border-top:2px solid rgba(0,0,0,.7);padding-top:.5em}
#inv .grande{display:block;width:calc(var(--u)*5);height:calc(var(--u)*5);margin:0 auto .2em;object-fit:contain}
#inv .cuenta{display:flex;flex-wrap:wrap;align-items:center;gap:.4em;margin:.2em 0 .5em}#inv .ing{width:calc(var(--u)*4.6);text-align:center;font-size:calc(var(--u)*.95);line-height:1.1;background:#cdbd96;color:#211711;padding:.2em}#inv .ing img,#inv .ing svg{width:70%;height:calc(var(--u)*3);object-fit:contain}#inv .ing b{display:block}#inv .ing.falta b{color:#8d1a10}
#inv .ok{display:block;width:100%;min-height:44px;margin:.3em 0;border:2px solid #f3cd80;background:rgba(233,170,74,.14);color:#f3cd80;font:700 calc(var(--u)*1.35)/1.1 Placa,sans-serif;letter-spacing:.08em;cursor:pointer}#inv .ok.en{background:#f3cd80;color:#17120a}#inv .ok:disabled{border-color:#5e533c;color:#7d7055;background:none;cursor:default}
#inv .saber{flex:1;min-height:0;overflow:hidden auto;columns:2 calc(var(--u)*24);column-gap:calc(var(--u)*3);padding-top:calc(var(--u)*1)}#inv .saber article{break-inside:avoid;margin:0 0 calc(var(--u)*1.1)}#inv .saber h3{border:0;margin:0 0 .15em;font-size:calc(var(--u)*1.3)}#inv .saber p{margin:0 0 .3em;font-size:calc(var(--u)*1.2);line-height:1.34}
#inv .saber .portada{column-span:all;border-bottom:2px solid #211711;padding-bottom:calc(var(--u)*.6)}
#inv footer{padding-top:.4em;font-size:calc(var(--u)*.95);letter-spacing:.05em;color:#8d1a10;font-weight:700}
#inv .puntero{position:fixed;width:14px;height:14px;margin:-7px;border:2px solid #f3cd80;border-radius:50%;background:rgba(141,26,16,.8);pointer-events:none;z-index:1001}
#inv-ico{position:fixed;right:76px;top:12px;z-index:21;width:44px;height:44px;padding:5px;border:0;border-radius:50%;background:rgba(12,12,10,.38);color:#e2b765;opacity:.7;cursor:pointer}#inv-ico svg{width:100%;height:100%;display:block}#inv-ico.pum{opacity:1;animation:invpum .6s}@keyframes invpum{40%{transform:scale(1.35)}}
#inv-aviso{position:fixed;right:14px;top:66px;z-index:999;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
#inv-aviso div{display:flex;align-items:center;gap:.7em;padding:.45em .9em .45em .6em;background:#cdbd96 url(assets/menu/papel.webp) center/100% 100%;color:#211711;font:700 calc(var(--u)*1.25)/1.15 Placa,sans-serif;letter-spacing:.05em;box-shadow:0 3px 10px rgba(0,0,0,.6);transition:opacity .4s;max-width:min(78vw,26em)}#inv-aviso img,#inv-aviso svg{width:2.4em;height:2.4em;object-fit:contain;flex:none}#inv-aviso small{display:block;font:400 .82em/1.2 Placa,sans-serif;color:#8d1a10}
@media(max-height:520px){#inv,#inv-aviso{--u:11px}#inv .hojaI{height:98vh;padding:12px 22px 8px}#inv .ficha{border-width:16px}#inv .ficha p{font-size:12.5px;margin-bottom:.3em}#inv .grande{display:none}#inv .ficha h4{margin:.3em 0 .1em;padding-top:.3em}#inv .ing{width:52px}#inv .ing img,#inv .ing svg{height:24px}#inv .ok{min-height:36px}#inv .saber p{font-size:13px}#inv header button{min-height:32px}}`;

const $n = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const svg = (k, tinta = 'currentColor') => { const s = $n('span'); s.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="${tinta}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="${DIBUJOS[k]}"/></svg>`; return s.firstChild; };
const dibujo = id => { const c = COSAS[id] || {}; if (!c.img) return svg(c.dib || 'bolsa', '#211711'); const i = $n('img'); i.src = `assets/inventario/${c.img}.webp`; i.alt = ''; return i; };
const nombre = id => COSAS[id]?.nombre || id, hay = k => bolsa.hay(k), MATS = ['balas', 'chapa', 'trapo', 'pila', 'bujia'];
/** la receta que toca ahora para eso: la del nivel siguiente, si la hay */
const toca = id => RECETAS.find(r => r.da === id && (r.gasto || r.nivel === bolsa.nivel(id) + 1));
const montables = () => RECETAS.filter(r => r.donde === 'mano' && !r.gasto && toca(r.da) === r && bolsa.puede(r.cuesta));
const G = () => window.DEMO, tipo = () => G()?.E?.tipo || 'teclado';
const puede = () => { const g = G(), P = window.PARTIDA || window.MENU; return !!g?.listo && g.jugando && !hoja.abierta && !g.explora?.ocupado && g.J?.vivo !== false && (!P || P.estado === 'juego'); };

let caja, hojaI, ico, avisos, punt, abierto = false, suelta = 0, pest = 'llevas', sel = null, hecho = '', px = 0, py = 0, capturado = false;
function monta() {
  if (caja) return; document.head.append(Object.assign($n('style'), { textContent: EST }));
  caja = $n('div'); caja.id = 'inv'; caja.hidden = true; hojaI = $n('div', 'hojaI'); punt = $n('i', 'puntero'); punt.hidden = true; caja.append(hojaI, punt);
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) caja.addEventListener(t, e => e.stopPropagation());
  ico = $n('button'); ico.id = 'inv-ico'; ico.hidden = true; ico.setAttribute('aria-label', 'Inventario'); ico.append(svg('bolsa')); ico.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); inventario.abre(); }); for (const t of ['mousedown', 'click']) ico.addEventListener(t, e => e.stopPropagation());
  avisos = $n('div'); avisos.id = 'inv-aviso'; document.body.append(caja, ico, avisos);
}

// ---------------------------------------------------------------- la pantalla
function celda(id, { n, clase = '', k = id, rot = true } = {}) { const b = $n('button', 'c ' + clase); b.dataset.k = k; b.append(dibujo(id)); if (rot) b.append($n('em', '', nombre(id))); if (n) b.append($n('b', '', n)); b.title = nombre(id); b.onclick = () => { sel = k; hecho = ''; pinta(k); }; b.onpointerenter = e => { if (e.pointerType === 'mouse' && sel !== k) { sel = k; hecho = ''; marca(b); ficha(); } }; return b; }
const titulo = (t, extra) => { const h = $n('h3', '', t); if (extra) h.append($n('span', '', extra)); return h; };
function equipo() { return Object.keys(bolsa.estado.objetos).filter(o => bolsa.estado.objetos[o] > 0 && COSAS[o]?.equipo); }
function llevas() {
  const S = bolsa.estado, c = $n('div', 'cuerpo'), a = $n('div', 'col'), b = $n('div', 'col'), eq = equipo(), tope = S.objetos.mochila ? 6 : 4;
  const h = $n('div', 'rej huecos'); for (let i = 0; i < Math.max(tope, eq.length); i++) { const o = eq[i]; if (o) h.append(celda(o, { n: S.objetos[o] > 1 ? 'II' : '', clase: i >= tope ? 'no' : '' })); else { const v = $n('div', 'c vacio'); v.append($n('em', '', 'Libre')); h.append(v); } }
  a.append(titulo('Encima', `${eq.length}/${tope}`), h); if (S.objetos.mochila) { const m = $n('div', 'rej huecos'); m.append(celda('mochila')); a.append(titulo('Colgada'), m); }
  const mats = $n('div', 'rej'); for (const k of MATS) mats.append(celda(k, { n: String(S[k]), clase: S[k] ? '' : 'no' })); b.append(titulo('Materiales'), mats);
  const pz = Object.entries(S.piezas).filter(([, n]) => n > 0); if (pz.length) { const r = $n('div', 'rej'); for (const [k, n] of pz) r.append(celda(k, { n: String(n) })); b.append(titulo('Piezas'), r); }
  const rec = $n('div', 'rej'); for (const id of [...new Set(RECETAS.map(r => r.da))]) { const r = toca(id); if (!r) continue; const ok = bolsa.puede(r.cuesta) && r.donde === 'mano'; rec.append(celda(id, { k: 'r:' + id, clase: ok ? 'si' : 'no', n: ok ? '✓' : '' })); } b.append(titulo('Para montar'), rec);
  c.append(a, b, $n('div', 'ficha')); return c;
}
function cuenta(r) { const d = $n('div', 'cuenta'); Object.entries(r.cuesta).forEach(([k, n], i) => { if (i) d.append($n('span', '', '+')); const g = $n('div', 'ing' + (hay(k) < n ? ' falta' : '')); g.append(dibujo(k), $n('div', '', nombre(k)), $n('b', '', `${hay(k)}/${n}`)); d.append(g); }); const f = $n('div', 'ing'); f.append(dibujo(r.da), $n('div', '', nombre(r.da))); d.append($n('span', '', '→'), f); return d; }
const falta = r => Object.entries(r.cuesta).filter(([k, n]) => hay(k) < n).map(([k, n]) => `${n - hay(k)} de ${nombre(k).toLowerCase()}`).join(' y ');
function ficha() {
  const f = hojaI.querySelector('.ficha'); if (!f) return; f.replaceChildren(); if (hecho) f.append($n('h4', '', hecho));
  if (!sel) { f.append($n('h2', '', 'Lo que llevas'), $n('p', '', 'Señala algo para ver qué es y con qué se monta.')); return; }
  const receta = sel.startsWith('r:'), id = receta ? sel.slice(2) : sel, c = COSAS[id] || { nombre: id, que: '' }, n = bolsa.nivel(id), r = toca(id), i = dibujo(id); i.classList.add('grande'); if (!c.img) i.style.color = '#c9b588', i.setAttribute('stroke', '#c9b588');
  f.append(i, $n('h2', '', nombre(id) + (n > 1 ? ' II' : '')), $n('p', '', c.que));
  if (c.equipo && n) f.append($n('p', '', ['silenciador', 'cargador_ampliado', 'linterna_acoplable'].includes(id) ? 'Montada en la X-56D: se ve en el arma.'.replace('Montada', id === 'cargador_ampliado' ? 'Montado' : 'Montada') : 'La llevas encima.'));
  if (r && (receta || c.equipo)) {
    f.append($n('h4', '', n ? 'Mejora' : 'Cómo se monta'), ...(n ? [$n('p', '', r.que)] : []), cuenta(r));
    if (r.donde === 'banco') f.append($n('p', '', 'Pide banco: el de Rafa, en la calle.' + (bolsa.puede(r.cuesta) ? '' : ` Te falta ${falta(r)}.`)));
    else { const sano = r.cura && (G()?.J?.hp ?? 100) > 99, ok = bolsa.puede(r.cuesta) && !sano, b = $n('button', 'ok', r.gasto ? 'Usar' : 'Montar'); b.dataset.k = 'ok'; b.disabled = !ok; b.onclick = () => combina(r); f.append(b); if (sano) f.append($n('p', '', 'Estás entero.')); else if (!ok) f.append($n('p', '', `Te falta ${falta(r)}.`)); }
  } else if (!c.equipo) {
    const sirve = RECETAS.filter(q => q.cuesta[id]); if (sirve.length) { f.append($n('h4', '', 'Sirve para')); for (const q of sirve) f.append($n('p', '', `${nombre(q.da)}${q.nivel > 1 ? ' II' : ''}: ${Object.entries(q.cuesta).map(([k, m]) => `${m} de ${nombre(k).toLowerCase()}`).join(' + ')}${q.donde === 'banco' ? ' (banco)' : ''}`)); }
  }
}
function combina(r) {
  if (!bolsa.gasta(r.cuesta)) return; const g = G();
  if (r.cura) { if (g?.J) g.J.hp = Math.min(100, g.J.hp + r.cura); hecho = 'Apañado.'; } else { bolsa.sube(r.da); hecho = 'Montado: ' + nombre(r.da) + '.'; sel = r.da; g?.explora?.alMontar?.(r.da, bolsa.nivel(r.da)); }
  son('m_tuerca', .6); son('m_cerrojo', .5, .25); pinta(sel);
}
function saber() {
  const d = $n('div', 'saber'), pon = (t, cuerpo, c = '') => { const a = $n('article', c); if (t) a.append($n('h3', '', t)); for (const q of Array.isArray(cuerpo) ? cuerpo : [cuerpo]) { if (Array.isArray(q)) a.append($n('h3', '', q[0])); for (const l of String(Array.isArray(q) ? q[1] : q ?? '').split('\n')) a.append($n('p', '', l)); } d.append(a); };
  const p = inventario.portada?.(); if (p) pon(p.titulo, p.cuerpo, 'portada'); for (const s of [...bolsa.estado.saber].reverse()) pon(s.titulo, s.texto); if (!d.children.length) pon('', 'Todavía nada. Mira las cosas de cerca.'); return d;
}
const marca = e => { hojaI.querySelectorAll('.en').forEach(x => x.classList.remove('en')); e?.classList.add('en'); };
function pinta(foco) {
  const h = $n('header'); for (const [k, t] of [['llevas', 'Lo que llevas'], ['sabes', 'Lo que sabes']]) { const b = $n('button', k === pest ? 'act' : '', t); b.dataset.k = 'p:' + k; b.onclick = () => pestana(k); h.append(b); } const x = $n('button', 'x', 'Cerrar'); x.dataset.k = 'x'; x.onclick = () => inventario.cierra(); h.append(x);
  const t = tipo(), pie = t === 'tactil' ? 'El juego espera.' : t === 'teclado' ? 'Flechas o ratón: mirar · E o Intro: elegir · Q: cambiar de hoja · Tab, I o Esc: cerrar' : `Cruceta: mirar · ${{ xbox: 'A', nintendo: 'B' }[t] || '✕'}: elegir · ${{ xbox: 'LB, RB', nintendo: 'L, R' }[t] || 'L1, R1'}: cambiar de hoja · ${{ xbox: 'B', nintendo: 'A' }[t] || '○'}: cerrar`;
  hojaI.replaceChildren(h, pest === 'llevas' ? llevas() : saber(), $n('footer', '', pie)); ficha();
  if (pest === 'llevas') { const e = hojaI.querySelector(`[data-k="${foco}"]`) || hojaI.querySelector('.c[data-k]'); if (e) { if (!sel && e.dataset.k !== 'ok') { sel = e.dataset.k; ficha(); } marca(e); e.scrollIntoView({ block: 'nearest' }); } }
}
function pestana(k) { pest = k; sel = null; hecho = ''; pinta(); }
/** lo más cercano en la dirección pedida */
function anda(dx, dy) {
  if (pest === 'sabes') { if (dx) return pestana('llevas'); hojaI.querySelector('.saber').scrollTop += dy * 90; return; }
  const L = [...hojaI.querySelectorAll('button[data-k]:not(:disabled)')], a = hojaI.querySelector('.en') || L[0]; if (!a) return; const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(a); let m = null, d = 1e9;
  for (const e of L) { if (e === a) continue; const [u, v] = c(e), al = (u - x) * dx + (v - y) * dy, lado = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (al > 8 && al + lado * 2.5 < d) { d = al + lado * 2.5; m = e; } }
  if (!m) return; marca(m); m.scrollIntoView({ block: 'nearest' }); const k = m.dataset.k; if (k !== 'ok' && k !== 'x' && !k.startsWith('p:')) { sel = k; hecho = ''; ficha(); }
}
const elige = () => hojaI.querySelector('.en')?.click();
const son = async (n, v, en = 0) => { const s = await import('./sonido.js'); if (s.ctx?.()) s.son(n, { v, en }); };

// ---------------------------------------------------------------- lo que coges
const foto = () => { const S = bolsa.estado, o = {}; for (const k of MATS) o[k] = S[k]; Object.assign(o, S.piezas, S.objetos); return o; };
if (typeof Image !== 'undefined') for (const c of Object.values(COSAS)) if (c.img) new Image().src = `assets/inventario/${c.img}.webp`;
let antes = foto(), listas = new Set(montables().map(r => r.da));
function avisa(id, texto, chico) { monta(); const d = $n('div'), t = $n('span', '', texto); if (chico) t.append($n('small', '', chico)); d.append(dibujo(id), t); avisos.append(d); while (avisos.children.length > 5) avisos.firstChild.remove(); setTimeout(() => { d.style.opacity = 0; }, chico ? 5200 : 2800); setTimeout(() => d.remove(), chico ? 5700 : 3300); }
bolsa.alCambiar(() => {
  const ahora = foto(), nuevo = Object.keys(ahora).filter(k => ahora[k] > (antes[k] || 0) && COSAS[k]), m = new Set(montables().map(r => r.da)), ya = [...m].filter(k => !listas.has(k)); antes = ahora; listas = m;
  if (abierto || !nuevo.length) return; let primera = false; try { primera = !localStorage.getItem('demo.inv.visto'); localStorage.setItem('demo.inv.visto', '1'); } catch { /* sin guardar */ }
  nuevo.forEach(k => avisa(k, COSAS[k].equipo || k === 'mochila' ? nombre(k) : `${nombre(k)} · ${ahora[k]}`));
  if (ya.length) avisa(ya[0], 'Ya puedes montar: ' + nombre(ya[0]), 'Ábrelo en el inventario');
  if (primera) { const t = tipo(); avisa('bolsa', t === 'tactil' ? 'Toca la bolsa de arriba' : t === 'teclado' ? 'Pulsa Tab o I' : 'Cruceta abajo', 'para ver lo que llevas'); }
  monta(); ico.classList.remove('pum'); void ico.offsetWidth; ico.classList.add('pum');
});

// ---------------------------------------------------------------- abrir, cerrar y frenar
export const inventario = {
  portada: null, get abierto() { return abierto; },
  /** true mientras no se deba avanzar: abierto, o cerrado con un botón todavía apretado (para que el juego no lo tome por suyo) */
  frena: () => abierto || suelta > 0,
  abre(p = 'llevas') { if (abierto || !puede()) return false; monta(); abierto = true; pest = p; sel = null; hecho = ''; capturado = !!document.pointerLockElement; px = innerWidth / 2; py = innerHeight / 2; punt.hidden = !capturado; punt.style.left = px + 'px'; punt.style.top = py + 'px'; caja.hidden = false; ico.hidden = true; avisos.replaceChildren(); pinta(); son('desenvainar', .16); return true; },
  cierra() { if (!abierto) return; abierto = false; caja.hidden = true; suelta = 1; G()?.E?.vaciar?.(); son('desenvainar', .12); }
};

addEventListener('keydown', e => {
  const k = e.code; if (!abierto) { if ((k === 'Tab' || k === 'KeyI') && !e.repeat && puede()) { e.preventDefault(); e.stopImmediatePropagation(); inventario.abre(); } return; }
  e.preventDefault(); e.stopImmediatePropagation(); if (k === 'ArrowUp' || k === 'KeyW') anda(0, -1); else if (k === 'ArrowDown' || k === 'KeyS') anda(0, 1); else if (k === 'ArrowLeft' || k === 'KeyA') anda(-1, 0); else if (k === 'ArrowRight' || k === 'KeyD') anda(1, 0); else if (e.repeat) return; else if (k === 'KeyE' || k === 'Enter' || k === 'Space') elige(); else if (k === 'KeyQ') pestana(pest === 'llevas' ? 'sabes' : 'llevas'); else if (k === 'Tab' || k === 'KeyI' || k === 'Escape' || k === 'Backspace') inventario.cierra();
}, true);
// con el ratón cogido por el juego no hay flecha: se pinta una propia
addEventListener('mousemove', e => { if (!abierto || !document.pointerLockElement) return; e.stopImmediatePropagation(); px = Math.max(0, Math.min(innerWidth - 1, px + e.movementX)); py = Math.max(0, Math.min(innerHeight - 1, py + e.movementY)); punt.style.left = px + 'px'; punt.style.top = py + 'px'; const b = document.elementFromPoint(px, py)?.closest('#inv button'); if (b && !b.classList.contains('en') && !b.disabled) { marca(b); const k = b.dataset.k; if (k !== 'ok' && k !== 'x' && !k.startsWith('p:')) { sel = k; ficha(); } } }, true);
addEventListener('mousedown', e => { if (!abierto || !document.pointerLockElement) return; e.stopImmediatePropagation(); if (e.button === 0) document.elementFromPoint(px, py)?.closest('#inv button')?.click(); else inventario.cierra(); }, true);
addEventListener('wheel', e => { if (!abierto) return; const s = hojaI.querySelector('.saber'); if (s && document.pointerLockElement) s.scrollTop += e.deltaY; }, { passive: true });
document.addEventListener('pointerlockchange', () => { if (abierto && capturado && !document.pointerLockElement) inventario.cierra(); });

const BOT = [0, 1, 4, 5, 9, 12, 13, 14, 15]; let prev = {}, repite = 0, envuelto = false;
function vuelta(t) {
  requestAnimationFrame(vuelta); const g = G(); if (!g) return;
  if (!envuelto && g.listo && g.cuadro && /espacio\.html/.test(location.pathname)) { envuelto = true; const c = g.cuadro; g.cuadro = (...a) => inventario.frena() ? undefined : c(...a); }
  const p = [...(navigator.getGamepads?.() || [])].find(q => q?.connected), on = {}; for (const i of BOT) on[i] = !!p?.buttons[i]?.pressed; if (p) { if (p.axes[1] < -.55) on[12] = true; if (p.axes[1] > .55) on[13] = true; if (p.axes[0] < -.55) on[14] = true; if (p.axes[0] > .55) on[15] = true; }
  const nuevo = i => on[i] && !prev[i], quieto = !p || BOT.every(i => !on[i]);
  if (abierto) {
    const dir = [12, 13, 14, 15].find(i => on[i]); if (dir !== undefined && (nuevo(dir) || t > repite)) { repite = t + (nuevo(dir) ? 360 : 130); anda(dir === 14 ? -1 : dir === 15 ? 1 : 0, dir === 12 ? -1 : dir === 13 ? 1 : 0); }
    if (nuevo(0) && g.E?.tipo !== 'tactil') elige(); else if (nuevo(1) || nuevo(9)) inventario.cierra(); else if (nuevo(4) || nuevo(5)) pestana(pest === 'llevas' ? 'sabes' : 'llevas');
    if (window.PARTIDA && window.PARTIDA.estado !== 'juego' || !g.jugando) inventario.cierra();
  } else { if (suelta && quieto) suelta = 0; if (nuevo(13) && p.buttons[13].pressed) inventario.abre(); if (ico) ico.hidden = !puede(); else if (puede()) monta(); }
  prev = on;
}
if (typeof document !== 'undefined') requestAnimationFrame(vuelta);
