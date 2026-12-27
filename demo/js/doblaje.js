// La voz de los personajes: mira lo que se escribe en #sub y, si esa frase está doblada, la dice. Así vale para todos los sitios sin que nadie la llame.
// Los audios los hace tools/demo/doblaje.mjs (voces provisionales de este equipo). El R-7 en combate va aparte: voces.js. Lo que no tenga audio se queda en subtítulo.
import { op } from './partida.js';
const DIR = 'assets/voz/dobla/', B = new Map(), $ = s => document.querySelector(s);
export const clave = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
let L = null, c = null, act = null, ult = '', tUlt = 0; const faltan = (window.__sinvoz = new Set());
fetch(DIR + 'lista.json').then(r => r.json()).then(l => { L = l; oye(); }).catch(() => {});
const ctx = () => (c ||= new (window.AudioContext || window.webkitAudioContext)()), abre = () => { if (ctx().state !== 'running') c.resume().catch(() => {}); };
for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, abre, { passive: true });
const trae = async f => { if (!B.has(f)) B.set(f, fetch(DIR + f).then(r => r.arrayBuffer()).then(b => ctx().decodeAudioData(b)).catch(() => null)); return B.get(f); };
const calla = () => { if (!act) return; const a = act; act = null; try { a.g.gain.setTargetAtTime(0, c.currentTime, .03); a.s.stop(c.currentTime + .15); } catch { /* ya había acabado */ } };
async function di(f, k) {
  calla(); abre(); const b = await trae(f); if (!b || ult !== k) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = op.vol * op.voces; s.connect(g).connect(c.destination); s.start(); act = { s, g }; s.onended = () => { if (act?.s === s) act = null; }; window.__dicho = (window.__dicho || 0) + 1;
}
function oye() {
  const s = $('#sub'); if (!s) return; const mira = () => {
    const b = s.querySelector('b'), m = s.textContent.match(/^([A-ZÁÉÍÓÚÑ¿?0-9\- ]+): /), q = b ? b.textContent : m ? m[1] : '', t = s.textContent.slice(b ? q.length : m ? m[0].length : 0), kt = '|' + clave(t); if (kt === '|') return; const k = clave(q) + kt; const ya = performance.now(); if (k === ult && ya - tUlt < 1500) return; ult = k; tUlt = ya; const f = L[k] || L[kt]; if (f) di(f, k); else { calla(); if (q) faltan.add(s.textContent); }
  };
  new MutationObserver(mira).observe(s, { childList: true, characterData: true, subtree: true }); mira();
  new MutationObserver(() => { if (document.body.classList.contains('en-pausa')) calla(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
