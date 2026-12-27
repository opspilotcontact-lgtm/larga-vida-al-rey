// Lo que se abre encima del juego: papel de Lázaro para leer, chapa remachada para elegir. Lleva su propio estilo: vale con partida y sin ella.
//   hoja.papel({ titulo, cuerpo })  cuerpo: texto o lista de [titulillo, texto]        hoja.bolsa()  abre el inventario (inventario.js)
//   hoja.chapa({ titulo, texto, ops: [{ texto, detalle, no: true si no se puede, hace() }] })   hace() devuelve true para dejarla abierta y repintarla
import { inventario } from './inventario.js';
const EST = `@font-face{font-family:Placa;src:url(assets/menu/placa.woff2) format("woff2");font-weight:400}@font-face{font-family:Placa;src:url(assets/menu/placa-gruesa.woff2) format("woff2");font-weight:700}
#encima{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;font-family:Placa,sans-serif;background:rgba(6,5,3,.45);--v:clamp(12px,min(1.05vw,2vh),26px)}#encima[hidden]{display:none}
#encima .papel{box-sizing:border-box;width:min(calc(var(--v)*46),94vw);max-height:92vh;padding:calc(var(--v)*2.6) calc(var(--v)*3.6);display:flex;flex-direction:column;color:#211711;background:url(assets/menu/papel.webp) center/100% 100%;filter:brightness(.86)}
#encima .papel.corto{width:min(calc(var(--v)*34),92vw)}#encima h2{margin:0 0 .5em;padding-bottom:.35em;border-bottom:2px solid;font:700 calc(var(--v)*2)/1.05 Placa,sans-serif;letter-spacing:.07em}
#encima .cols{display:grid;grid-template-columns:1fr 1.35fr;gap:calc(var(--v)*2.4);min-height:0;overflow:hidden auto}#encima .txt{overflow:hidden auto;min-height:0}#encima h3{margin:.9em 0 .15em;font:700 calc(var(--v)*1.3)/1.1 Placa,sans-serif;letter-spacing:.05em}#encima h3:first-child{margin-top:0}#encima p{margin:0 0 .35em;font-size:calc(var(--v)*1.3);line-height:1.36}
#encima .pie{margin:.9em 0 0;font-size:calc(var(--v)*1.1);color:#8d1a10;font-weight:700;letter-spacing:.05em}
#encima .placa{box-sizing:border-box;width:min(calc(var(--v)*38),94vw);max-height:96vh;overflow:hidden auto;border:calc(var(--v)*3) solid transparent;border-image:url(assets/menu/chapa.webp) 98 fill stretch;padding:0 calc(var(--v)*.8);color:#c9b588}#encima .placa h2{border:0;margin:0;padding:0 0 .3em;color:#f3cd80;font-size:calc(var(--v)*1.8)}#encima .placa p{color:#c9b588;margin-bottom:.6em}
#encima button{display:block;width:100%;min-height:44px;padding:.5em .2em;border:0;border-top:2px solid rgba(0,0,0,.75);background:none;text-align:left;cursor:pointer;color:#a8966f;font:700 calc(var(--v)*1.5)/1.15 Placa,sans-serif;letter-spacing:.05em}#encima button small{display:block;font:400 calc(var(--v)*1.12)/1.3 Placa,sans-serif;letter-spacing:.02em;color:#a08e69}#encima button.en{color:#f3cd80;background:linear-gradient(90deg,rgba(233,170,74,.16),transparent)}#encima button.no{color:#6d6249}
@media(max-height:520px){#encima{--v:12px}#encima .papel{padding:18px 30px}#encima p{font-size:14px}#encima button small{font-size:13px}}@media(orientation:portrait){#encima .cols{grid-template-columns:1fr}}`;
const nodo = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
let caja = null, ops = [], i = 0, act = null, rehace = null; const base = () => { if (caja) return caja; document.head.append(Object.assign(nodo('style'), { textContent: EST })); caja = nodo('div'); caja.id = 'encima'; caja.hidden = true; caja.addEventListener('pointerdown', e => { e.stopPropagation(); if (act === 'papel') { e.preventDefault(); hoja.cierra(); } }); document.body.append(caja); return caja; };
const parrafos = (el, c) => { for (const q of Array.isArray(c) ? c : [c]) if (Array.isArray(q)) { el.append(nodo('h3', '', q[0])); for (const t of String(q[1]).split('\n')) el.append(nodo('p', '', t)); } else for (const t of String(q).split('\n')) el.append(nodo('p', '', t)); };
const marca = n => { if (!ops.length) return; i = (n + ops.length) % ops.length; ops.forEach((o, k) => o.e.classList.toggle('en', k === i)); ops[i].e.scrollIntoView({ block: 'nearest' }); };
const cerrar = E => E?.tipo === 'tactil' ? 'Toca para guardarlo' : `${E?.r?.usar || 'E'}: guardarlo`;
export const hoja = {
  get abierta() { return act; }, E: null, alCerrar: null,
  papel({ titulo, cuerpo, corto = true }) { const p = nodo('div', 'papel' + (corto ? ' corto' : '')), t = nodo('div', 'txt'); if (titulo) p.append(nodo('h2', '', titulo)); parrafos(t, cuerpo); p.append(t, nodo('div', 'pie', cerrar(this.E))); base().replaceChildren(p); caja.hidden = false; act = 'papel'; ops = []; },
  bolsa() { inventario.abre(); },
  chapa(d) {
    const pinta = n => { const q = typeof d === 'function' ? d() : d, p = nodo('div', 'placa'); p.append(nodo('h2', '', q.titulo)); if (q.texto) p.append(nodo('p', '', q.texto)); ops = [...q.ops, ...(q.sinSalir ? [] : [{ texto: q.salir || 'Dejarlo', hace() {} }])].map((o, k) => { const e = nodo('button', o.no ? 'no' : '', o.texto); if (o.detalle) e.append(nodo('small', '', o.detalle)); e.onclick = () => { marca(k); hoja.elige(); }; p.append(e); return { ...o, e }; }); base().replaceChildren(p); caja.hidden = false; marca(Math.min(n, ops.length - 1)); }; act = 'chapa'; rehace = pinta; pinta(0);
  },
  mueve(n) { if (act === 'chapa') marca(i + n); else caja?.querySelectorAll('.cols,.txt').forEach(e => { e.scrollTop += n * 60; }); },
  elige() { if (act !== 'chapa') return this.cierra(); const o = ops[i]; if (o.no) return; const n = i; if (o.hace?.()) { if (act === 'chapa') rehace(n); } else if (act === 'chapa' && ops[n] === o) this.cierra(); },
  cierra() { if (!act) return; act = null; ops = []; if (caja) caja.hidden = true; const f = this.alCerrar; this.alCerrar = null; f?.(); }
};
