// La voz de El Rey: hierro que pesa y vajilla de casa que tiembla detrás. No habla, no respira y no se ríe. Lo que asusta es cuando se calla.
// Recibe los sucesos de rey.js ({ n, p, v, z, clase, i, dano… }). Se llama igual que la del Capataz: rey(e) devuelve true si era suyo. Los nombres, en docs/produccion/maquinas.md §10.
import { ctx, son, grupo, capa, trae, cacharro, aparta, traga, seguir, ponMuestra } from './sonido.js';
const rnd = (a, b) => a + Math.random() * (b - a), PI2 = Math.PI * 2, MI = 82.41;
const FAMS = ['cerrojo', 'porton', 'raspa', 'crujido', 'escombro', 'explo_cerca', 'hierros', 'vapor', 'lama', 'cargador_dentro', 'cargador_fuera', 'chispa'];
let listo = null, zumba = null, sube = null;
/** Carga lo suyo. Conviene llamarla al entrar en la sala; si no, lo hace con su primer suceso y ese puede quedar mudo */
export const preparar = () => listo ||= ctx() ? (muestras(), trae(...FAMS)) : null;

function muestras() {
  const c = ctx(), sr = c.sampleRate, hace = (d, f) => { const n = d * sr | 0, b = c.createBuffer(1, n, sr), a = b.getChannelData(0); f(a, n); let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) a[i] *= .85 / m; return b; }, modo = (a, f, v, t, de = 0) => { const w = PI2 * f / sr, q = Math.exp(-1 / (t * sr)); let e = v; for (let i = de * sr | 0, j = 0; i < a.length && e > 1e-4; i++, j++) { a[i] += e * Math.sin(w * j) * Math.min(1, j / 30); e *= q; } };
  // quince platitos de 1,4 a 3,6 kHz: cada uno da dos o tres toques, más flojos y más juntos. Cinco tandas para que no se repita
  ponMuestra('y_vajilla', [0, 1, 2, 3, 4].map(() => hace(.9, a => { for (let k = 0; k < 15; k++) { const f = 1400 * (3600 / 1400) ** (k / 14) * rnd(.97, 1.03); let t = rnd(.03, .16), v = rnd(.3, 1) * (1 - k * .03), h = rnd(.06, .11); for (let j = 0; j < 3; j++) { modo(a, f, v, .045, t); modo(a, f * 2.32, v * .4, .02, t); modo(a, f * 3.9, v * .16, .01, t); t += h; h *= .7; v *= .5; } } })));
  // su Mi grave: lo que pone el suelo debajo de cada pisada
  ponMuestra('y_mi', [hace(.75, a => { modo(a, MI, 1, .16); modo(a, MI * 2, .35, .09); modo(a, MI * 3.02, .16, .05); modo(a, MI / 2, .5, .12); })]);
  // el latido: dos golpes sordos. Entero, redondo; roto, con rasgado dentro
  ponMuestra('y_late', [hace(.34, a => { modo(a, MI, 1, .07); modo(a, MI * 1.5, .3, .04); modo(a, MI * 4, .1, .03); })]); ponMuestra('y_late_roto', [0, 1, 2].map(() => hace(.4, a => { modo(a, MI * .97, 1, .08); modo(a, MI * 1.06, .7, .07); let l = 0; for (let i = 0; i < a.length; i++) { l += (Math.random() * 2 - 1 - l) * .2; a[i] = Math.tanh(a[i] * 2.4) * .7 + l * .8 * Math.exp(-i / sr / .05) * (Math.sin(PI2 * 41 * i / sr) > .2 ? 1 : .2); } })));
  // el zumbido del núcleo, en bucle: 2 s con un número entero de vueltas para que no se note el empalme
  ponMuestra('y_zumbido', [hace(2, a => { for (let i = 0; i < a.length; i++) { const t = i / sr; a[i] = Math.sin(PI2 * 82.5 * t) + .45 * Math.sin(PI2 * 165 * t + 1) + .3 * Math.sin(PI2 * 83 * t) + .16 * Math.sin(PI2 * 330.5 * t) + .07 * Math.sin(PI2 * 495 * t); } })]);
}
const cerca = (p, eco = .5, ref = 3.2, en = 0) => grupo(p, eco, en, { vario: .3, ref });
/** algo que dura y que a lo mejor hay que cortar. tono: [segundo, velocidad]… */
function largo(n, p, v, { r = 1, dura = 1, corte = 9000, tono = [], eco = .5, entra = .05 } = {}) { const c = ctx(), G = grupo(p, eco, 0, { vario: 0, ref: 3.5 }), s = son(n, { v: 1, r, var: 0, corte, g: G }); if (!s) return null; const t = c.currentTime, g = G.e.gain; g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + entra); g.setTargetAtTime(0, t + dura, .05); s.playbackRate.setValueAtTime(r, t); for (const [a, b] of tono) s.playbackRate.linearRampToValueAtTime(b, t + a); return { s, g }; }
const corta = (o, t = .02) => { if (!o) return; try { const n = ctx().currentTime; o.g.cancelScheduledValues(n); o.g.setTargetAtTime(0, n, t); o.s.stop(n + t * 6); } catch { /* ya había acabado */ } };
/** el aire que aparta el brazo. T: lo que tarda en llegar; acaba justo en el golpe */
const aire = (p, T, v, r = 1) => { const G = grupo(p, .5, 0, { vario: .2, ref: 4 }); son('a_hierro', { v, r: .11 / T * r, var: .02, g: G }); son('a_pierna', { v: v * .8, r: .11 / T * r * .8, var: .02, g: G }); };
const carga = (e, r0, dura) => { corta(sube); const G = cerca(e.p, .4); capa(G, 'cerrojo', .55 * e.v, .55); capa(G, 'crujido', .5 * e.v, .8, { dura: .5 }); sube = largo('m_servo', e.p, .5 * e.v, { r: r0, dura, tono: [[dura, r0 * 1.7]], eco: .3 }); };

const A = {
  // --- andar: hierro, su Mi y, un poco después, los platos. Cuanto más pesa el paso, más vajilla
  pisa: e => { const G = grupo(e.p, .7, 0, { vario: .2, ref: 4 }), v = e.v; capa(G, 'peso', 0.33 * v, rnd(.72, .8)); capa(G, 'placa', 0.28 * v, rnd(.5, .58), { corte: 3200 }); capa(G, 'bulto', 0.33 * v, .6); son('y_mi', { v: 0.33 * v, var: .004, g: G }); son('y_vajilla', { v: 0.086 * v * v, var: .03, en: .045, g: G }); if (v > 1) { capa(G, 'serio', 0.26, .6, { dura: .4 }); capa(G, 'suelta', 0.13, .8, { en: .12 }); } },
  articula: e => { const G = cerca(e.p, .2, 2.2); capa(G, 'acero', 0.14 * e.v, rnd(.42, .55), { corte: 3800 }); capa(G, 'cerrojo', 0.11 * e.v, rnd(.6, .75), { dura: .12, en: .04 }); },
  levanta: e => { const G = cerca(e.p, .45); capa(G, 'crujido', .6 * e.v, .62); capa(G, 'acero', .45 * e.v, .4, { en: .08 }); son('y_vajilla', { v: .06 * e.v, en: .1, g: G }); },
  tintinea: e => son('y_vajilla', { v: .16 * e.v, p: e.p, eco: .4 }),
  // --- los golpes: se tensa, se calla él y la sala, y entonces aire y hierro
  golpe_sube: e => carga(e, .42, .5), bajo_sube: e => { carga(e, .5, .45); capa(cerca(e.p, .4), 'raspa', .5, .62, { dura: .4 }); },
  calla: e => { corta(sube, .008); sube = null; traga(.012, (e.dura || .7) - .025); },
  barrido: e => aire(e.p, e.dura || .16, .85), bajo: e => aire(e.p, .16, .85, .85),
  golpe_suelo: e => { const G = grupo(e.p, 1.3, 0, { vario: .15, ref: 6 }); aparta(1); capa(G, 'explo_cerca', 0.55, .72, { dura: .8 }); capa(G, 'serio', 0.93, .55); capa(G, 'peso', 0.7, .7); capa(G, 'placa', 0.93, .5); capa(G, 'chasquido', 1.04, .68); capa(G, 'porton', 0.52, .58); capa(G, 'escombro', 0.52, .85, { en: .16 }); son('y_mi', { v: 0.74, var: 0, g: G }); son('y_vajilla', { v: 0.311, en: .07, g: G }); son('y_vajilla', { v: 0.148, r: .93, en: .3, g: G }); for (let i = 0; i < 4; i++) capa(G, 'suelta', rnd(.12, .3), rnd(.6, 1), { en: .2 + i * rnd(.07, .13) }); },
  acierta: e => { const G = grupo(e.p, .8, 0, { vario: .2, ref: 5 }); aparta(1); capa(G, 'serio', 1.1, .7); capa(G, 'patada', .9, .6); capa(G, 'placa', .9, .66); capa(G, 'chasquido', 1.2, .8); capa(G, 'rotura', .6, .8); },
  // contra tu guardia no revienta: se queda ahí, apretando
  para: e => { const G = grupo(e.p, .9, 0, { vario: .2, ref: 5 }); aparta(.8); capa(G, 'chasquido', 1.3, 1); capa(G, 'acero', 1.1, .5); capa(G, 'placa', 1.1, .82); capa(G, 'serio', .7, .95, { dura: .25 }); capa(G, 'raspa', .75, .8, { en: .06, dura: .4 }); son('y_vajilla', { v: .16, en: .05, g: G }); },
  cae: e => { const G = grupo(e.p, 1.1, 0, { vario: .2, ref: 5 }); aparta(.8 * e.v); capa(G, 'serio', 0.68 * e.v, .6); capa(G, 'porton', 0.6 * e.v, .6); capa(G, 'placa', 0.75 * e.v, .55); capa(G, 'peso', 0.6 * e.v, .7); son('y_mi', { v: 0.525 * e.v, var: 0, g: G }); son('y_vajilla', { v: 0.255 * e.v, en: .05, g: G }); },
  // --- con una pierna: el puño, el tirón y lo que arrastra
  puno: e => { const G = grupo(e.p, .8, 0, { vario: .2, ref: 4 }); capa(G, 'placa', 0.68 * e.v, rnd(.6, .68)); capa(G, 'peso', 0.48 * e.v, .85); capa(G, 'chasquido', 0.56 * e.v, .7, { corte: 5000 }); son('y_mi', { v: 0.44 * e.v, var: .004, g: G }); son('y_vajilla', { v: 0.104 * e.v, en: .05, g: G }); },
  arrastra: e => { const G = cerca(e.p, .5, 3.6); capa(G, 'raspa', 0.79 * e.v, rnd(.62, .74), { dura: .55 }); capa(G, 'hierros', 0.3 * e.v, .55, { en: .05 }); capa(G, 'crujido', 0.3 * e.v, .7); },
  // --- le hacen daño. Lo gordo, cuando se arranca, lo pone sonido.js entero: el toque, el hueco y todo
  golpe: e => { const G = cerca(e.p, .4), nu = e.z === 'nucleo'; capa(G, 'placa', .5 * e.v, nu ? .95 : 1.1); capa(G, 'acero', .4 * e.v, .8); if (nu) son('y_late_roto', { v: .4 * e.v, r: 1.4, g: G }); },
  abolla: e => { const G = cerca(e.p, .4); capa(G, 'placa', .7, .85); capa(G, 'lama', .5, .7); }, dobla: e => { const G = cerca(e.p, .6); capa(G, 'crujido', .9, .7); capa(G, 'raspa', .6, .7, { dura: .4 }); capa(G, 'placa', .8, .65); }, cuelga: e => { const G = cerca(e.p, .7); capa(G, 'rotura', .8, .7); capa(G, 'crujido', .9, .55); for (let i = 0; i < 4; i++) capa(G, 'suelta', .35 - .06 * i, .8, { en: .1 + i * .09 }); },
  arranca: e => { son('m_desgarro', { v: .95, r: .85, p: e.p }); if (e.z !== 'corona') { const G = cerca(e.p, .9, 5, .06); capa(G, 'lama', .8, .5); capa(G, 'vapor', .5, .8, { en: .1, dura: .4 }); } son('y_vajilla', { v: .3, p: e.p, en: .1 }); },
  resto: e => { const G = cerca(e.p, .6, 3); if (e.clase === 'corona') { capa(G, 'acero', 0.56 * e.v, 1.15); son('y_vajilla', { v: 0.176 * e.v, r: 1.2, g: G }); } else { capa(G, 'placa', 0.56 * e.v, .8); capa(G, 'suelta', 0.4 * e.v, .7, { en: .03 }); } },
  corona_rueda: e => { const G = cerca(e.p, .6, 3); capa(G, 'acero', 0.12 + .3 * e.v, 1.35 + .35 * e.v, { corte: 8000, dura: .1 }); capa(G, 'vaina', 0.15 * e.v, .6); },      // diente a diente, cada vez más despacio
  // --- el núcleo: late a la vez que su luz. Entero es redondo; con el daño baja de su Mi, se rasga y pierde golpes
  late: e => { const d = e.dano || 0; if (d > .55 && e.i && Math.random() < d * .6) return; const G = cerca(e.p, .25, 2.4), r = 1 - .15 * d + rnd(-1, 1) * .05 * d; son('y_late', { v: .42 * e.v * (1 - .6 * d), r, var: 0, g: G }); if (d > .1) son('y_late_roto', { v: .5 * e.v * d, r, var: .03 * d, g: G }); if (d > .5 && Math.random() < d * .4) capa(G, 'chispa', 1.1 * d, rnd(.7, 1), { en: rnd(.05, .3) }); },
  // la única queja de un fabricado: hierro que cede, y su Mi cayéndose. Sin garganta. La frase la pondrá una voz
  queja: e => { aparta(1); largo('m_chirrido', e.p, .55, { r: .5, dura: .9, corte: 1800, tono: [[.35, .62], [.95, .34]], eco: 1 }); largo('y_zumbido', e.p, .8, { r: 2.1, dura: 1.15, corte: 900, tono: [[.3, 2.35], [1.2, 1.35]], eco: 1 }); capa(cerca(e.p, 1), 'crujido', .9, .45); },
  apaga: e => { const G = cerca(e.p, .9, 4); capa(G, 'cargador_fuera', .9, .5); capa(G, 'cerrojo', .7, .5, { en: .14 }); largo('y_zumbido', e.p, .9, { r: 1, dura: 1.9, tono: [[1.9, .22]], eco: .9, entra: .02 }); for (let i = 0; i < 3; i++) son('y_late_roto', { v: .5 - .13 * i, r: .85 - .12 * i, var: 0, en: .35 + i * (.45 + .14 * i), g: G }); capa(G, 'vapor', .35, .5, { en: 1.7, dura: 1 }); }
};
/** true si el suceso es suyo y ya ha sonado */
export function rey(e) { if (!ctx() || !A[e.n]) return false; preparar(); A[e.n](e); return true; }
/** el zumbido del núcleo, que no es un suceso: se llama en cada fotograma. Con m = null se apaga (al salir de la sala) */
export function nucleo(m) {
  if (!ctx() || !listo) return; if (!m || m.muerta) { if (zumba) { zumba.fin(); zumba = null; } return; } zumba ||= seguir('y_zumbido', .2); if (!zumba) return; const d = m.dano;
  zumba.poner(m.punto('nucleo'), m.quieta ? 0 : (m.est === 'sentado' ? .035 : .075) + .06 * d * (Math.sin(m.t * 23) * Math.sin(m.t * 7.1) > .1 ? 1 : .2), 1 - .13 * d + .02 * d * Math.sin(m.t * 31));
}
