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
// Quien no está delante no habla de la nada: por el walkie, o detrás de una puerta. Se oye así y lo dice el subtítulo. Lo que no salga aquí es que está contigo
const FUERA = ['HANK', 'JOHN', 'SARAH', 'LENA', 'RAFA', 'VARELA', 'NURIA'], VIA = {
  laboratorio: { walkie: FUERA }, cuartel: { walkie: FUERA }, espacio: { casco: FUERA }, carguero: { walkie: ['JOHN', 'SARAH', 'RAFA', 'VARELA'] },
  calle: { walkie: ['HANK', 'JOHN', 'VARELA'], puerta: ['RAFA', 'SARAH'] }, corona: { walkie: FUERA }
}[new URLSearchParams(location.search).get('sitio')] || {}, ROTULO = { walkie: 'Por el walkie', casco: 'Por la radio del casco', puerta: 'Desde dentro' };
const via = q => window.__presentes?.has(q) ? '' : Object.keys(VIA).find(v => VIA[v].includes(q)) || '';
document.head.insertAdjacentHTML('beforeend', `<style>${Object.entries(ROTULO).map(([v, t]) => `#sub[data-via=${v}]:not(:empty)::before{content:"${t}"}`).join('')}#sub[data-via]:not([data-via=""])::before{display:block;font-size:.68em;letter-spacing:.08em;text-transform:uppercase;color:#f3cd80;opacity:.9;margin-bottom:2px}</style>`);
let ruido_ = null; const nieve = () => { if (!ruido_) { ruido_ = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = ruido_.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return ruido_; };
const filtro = (tipo, f, q = .8) => { const n = c.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q; return n; };
const CURVA = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3.2) / Math.tanh(3.2));
/** encadena la voz hasta g. La radio: banda estrecha, algo rota, con nieve de fondo y un chasquido al abrir y al cerrar */
function pasa(s, g, v, dura) {
  if (!v) { s.connect(g); return; } if (v === 'puerta') { const l = filtro('lowpass', 850); s.connect(l).connect(g); return; }
  const h = filtro('highpass', v === 'casco' ? 300 : 480), l = filtro('lowpass', v === 'casco' ? 3400 : 2700), w = c.createWaveShaper(), k = c.createGain(); w.curve = CURVA; k.gain.value = .72; s.connect(h).connect(l).connect(w).connect(k).connect(g);
  const n = c.createBufferSource(), nb = filtro('bandpass', 1900, .6), ng = c.createGain(), t = c.currentTime; n.buffer = nieve(); n.loop = true; ng.gain.setValueAtTime(.22, t); ng.gain.setTargetAtTime(v === 'casco' ? .012 : .028, t + .05, .03); ng.gain.setValueAtTime(.2, t + dura + .02); ng.gain.setTargetAtTime(0, t + dura + .06, .03); n.connect(nb).connect(ng).connect(g); n.start(t); n.stop(t + dura + .3);
}
const calla = () => { if (!act) return; const a = act; act = null; try { a.g.gain.setTargetAtTime(0, c.currentTime, .03); a.s.stop(c.currentTime + .15); } catch { /* ya había acabado */ } };
async function di(f, k, v) {
  calla(); abre(); const b = await trae(f); if (!b || ult !== k) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = op.vol * op.voces; pasa(s, g, v, b.duration); g.connect(c.destination); s.start(); act = { s, g }; s.onended = () => { if (act?.s === s) act = null; }; window.__dicho = (window.__dicho || 0) + 1;
}
function oye() {
  const s = $('#sub'); if (!s) return; const mira = () => {
    const b = s.querySelector('b'), m = s.textContent.match(/^([A-ZÁÉÍÓÚÑ¿?0-9\- ]+): /), q = b ? b.textContent : m ? m[1] : '', t = s.textContent.slice(b ? q.length : m ? m[0].length : 0), kt = '|' + clave(t); if (kt === '|') return; const v = via(q); if ((s.dataset.via || '') !== v) s.dataset.via = v; const k = clave(q) + kt; const ya = performance.now(); if (k === ult && ya - tUlt < 1500) return; ult = k; tUlt = ya; const f = L[k] || L[kt]; if (f) di(f, k, v); else { calla(); if (q) faltan.add(s.textContent); }
  };
  new MutationObserver(mira).observe(s, { childList: true, characterData: true, subtree: true }); mira();
  new MutationObserver(() => { if (document.body.classList.contains('en-pausa')) calla(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
