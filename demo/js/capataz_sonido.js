// La voz del Capataz: un armario de oficina que anda. Todo en él es puntual y va engrasado; lo único que se le escapa es la espalda.
// Recibe los sucesos de capataz.js ({ n, p, v, k, i, lado, dura, nadie… }). Lo llama suena() de maquina.js. Los nombres, en docs/produccion/maquinas.md §6.
import { ctx, son, grupo, capa, trae, cacharro, silbido, explosion, baraja, aparta, traga, ponMuestra } from './sonido.js';
const rnd = (a, b) => a + Math.random() * (b - a), PI2 = Math.PI * 2;
// Cuatro placas, cuatro notas: La, Re, Fa y La, de grave a aguda. Se sabe cuál sube, y cuál falta, sin mirarla
const NOTA = { 1: 110, 2: 146.83, 3: 174.61, 4: 220 };
const FAMS = ['vapor', 'rodada', 'raspa', 'porton', 'eslabon', 'lama', 'cerrojo', 'cargador_dentro', 'escombro', 'explo_cerca'];
let listo = null, rueda = null, fuga = null;
/** Carga lo suyo. Se puede llamar antes de que salga; si no, lo hace con su primer suceso */
export const preparar = () => listo ||= ctx() ? (muestras(), trae(...FAMS)) : null;

function muestras() {
  const c = ctx(), sr = c.sampleRate, hace = (d, f) => { const n = d * sr | 0, b = c.createBuffer(1, n, sr), a = b.getChannelData(0); f(a, n, sr); let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) a[i] *= .85 / m; return b; };
  // silbato de bola: dos tubos casi iguales, la bola que corta el aire 34 veces por segundo y el soplido por detrás
  const silbato = (d, flojo) => hace(d, (a, n) => { let f = 0, g = 0, l = 0, m = 0, bola = 0; for (let i = 0; i < n; i++) { const u = i / n, t = i / sr; bola += (34 + 5 * Math.sin(t * 9) - (flojo ? 12 * u : 0)) / sr; const b = .5 + .5 * Math.sin(PI2 * bola), cae = flojo ? 1 - .16 * u * u : 1 - .02 * Math.exp(-t * 60), h = (2750 + 190 * b) * cae; f += h / sr; g += h * 1.047 / sr; const x = Math.random() * 2 - 1; l += .42 * m; m += .42 * (x - l - .5 * m); a[i] = ((Math.sin(PI2 * f) + .55 * Math.sin(PI2 * g) + .16 * Math.sin(PI2 * f * 2)) * (.32 + .68 * b) * (flojo ? .5 : 1) + l * (flojo ? .8 : .22) * (.5 + .5 * b)) * Math.min(1, t / .012) * Math.min(1, (d - t) / (flojo ? .3 : .03)); } });
  ponMuestra('c_silbato', [silbato(.66), silbato(.68), silbato(.64)]); ponMuestra('c_silbato_flojo', [silbato(.66, 1)]);
  // la nota de cada placa: acero grueso que canta poco y seguro. Modos de una plancha apoyada, no de una campana
  for (const k in NOTA) ponMuestra('c_placa' + k, [hace(1.1, (a, n) => { for (const [r, v, t] of [[1, 1, .34], [2.01, .5, .2], [2.83, .42, .15], [4.4, .3, .1], [6.1, .2, .06], [9.2, .14, .035]]) { const w = PI2 * NOTA[k] * r / sr; for (let i = 0; i < n; i++) a[i] += v * Math.sin(w * i) * Math.exp(-i / (t * sr)); } })]);
  // el fuego del radiador: un bramido bajo. Lleva dos segundos y medio y se corta cuando se cierra la persiana
  ponMuestra('c_brasa', [hace(3.2, (a, n) => { let l = 0, h = 0, e = 0; for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; l += (x - l) * .03; h += (l - h) * .004; if (Math.random() < 26 / sr) e = rnd(.3, 1); e *= .9985; a[i] = (l - h) * (1 + .5 * Math.sin(PI2 * 11 * i / sr)) + x * e * .1; } })]);
}
const corta = (s, t = .08) => { if (!s) return; try { const c = ctx(); s.g.gain.cancelScheduledValues(c.currentTime); s.g.gain.setTargetAtTime(0, c.currentTime, t); s.s.stop(c.currentTime + t * 6); } catch { /* ya había acabado */ } };
/** algo que dura y puede tener que callarse antes de tiempo. tono: [segundo, velocidad]… */
function largo(n, p, v, { r = 1, ref = 3, eco = .4, corte = 9000, dura = 9, tono = [] } = {}) {
  const c = ctx(), G = grupo(p, eco, 0, { vario: 0, ref }), s = son(n, { v: 1, r, var: 0, corte, g: G }); if (!s) return null; const g = G.e, t = c.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .04); g.gain.setTargetAtTime(0, t + dura, .06); s.playbackRate.setValueAtTime(r, t); for (const [a, b] of tono) s.playbackRate.linearRampToValueAtTime(b, t + a); return { s, g };
}
const cerca = (p, eco = .35, en = 0) => grupo(p, eco, en, { vario: .4, ref: 2.6 });
/** La espalda abierta. Es su punto débil: se oye de lejos, por encima de todo, y dura justo lo que dura la ocasión. Al final sube de tono: se acaba */
function espalda(p, dura = 1.8) {
  corta(fuga?.a); corta(fuga?.b); corta(fuga?.c); aparta(1); const G = grupo(p, .7, 0, { vario: .2, ref: 7 }); capa(G, 'porton', .75, 1.25); capa(G, 'vapor', 1.2, .8);
  const fin = Math.max(.6, dura - .35); fuga = { a: largo('vapor01', p, 2.6, { r: .72, ref: 8, eco: .7, dura, tono: [[fin, .8], [dura, 1.25]] }), b: largo('c_brasa', p, .6, { ref: 8, eco: .5, corte: 900, dura, tono: [[fin, 1.05], [dura, 1.5]] }), c: dura > 2.1 ? largo('vapor01', p, 1.8, { r: .55, ref: 8, eco: .7, dura }) : null };
}
const A = {
  // --- andar: pies de goma y nada suelto, menos las llaves
  pisa: e => { const G = cerca(e.p, .3); capa(G, 'bulto', .5 * e.v, rnd(.62, .7)); capa(G, 'patada', .28 * e.v, .7, { corte: 900 }); capa(G, 'cargador_dentro', .1 * e.v, .62, { en: .05 }); },
  puno: e => { const G = cerca(e.p, .4); capa(G, 'patada', .6 * e.v, .62, { corte: 1600 }); capa(G, 'bulto', .6 * e.v, .55); capa(G, 'suelta', .16 * e.v, .8, { en: .06 }); },
  baston: e => { const G = cerca(e.p, .7); capa(G, 'madera', 1.1 * e.v, 1.32, { var: .015 }); capa(G, 'tablon', .3 * e.v, 1.5); capa(G, 'acero', .3 * e.v, 1.5, { corte: 7000 }); },
  llaves: e => { const G = cerca(e.p, .2); capa(G, 'eslabon', .32 * e.v, rnd(1.9, 2.3), { dura: .22 }); capa(G, 'vaina', .34 * e.v, rnd(.6, .75)); capa(G, 'vaina', .22 * e.v, rnd(.8, .95), { en: rnd(.04, .09) }); },
  lista: e => { capa(cerca(e.p, .25), 'cerrojo', .22, 1.7, { dura: .12, var: 0 }); }, ficha: e => { const G = cerca(e.p, .5); capa(G, 'cargador_dentro', .5, .8, { var: 0 }); son('m_cazo', { v: .3, r: 1.5, var: 0, en: .11, g: G }); },
  placa_roce: e => { capa(cerca(e.p, .15), 'lama', .3 * e.v, 1.1 + .12 * e.k, { dura: .1 }); },
  repta: e => { const G = cerca(e.p); capa(G, 'raspa', .7 * e.v, rnd(.8, 1)); capa(G, 'puno', .4, .7); }, ara: e => { const G = cerca(e.p, .5); capa(G, 'raspa', 1 * e.v, rnd(.6, .75)); capa(G, 'hierros', .3, .7, { en: rnd(.1, .3) }); }, salto: e => { const G = cerca(e.p, .5); capa(G, 'placa', .7, .7); capa(G, 'patada', .7, .65); },
  // --- avisos: cada ataque se anuncia con lo suyo
  aviso: () => {},
  vara_sube: e => { const G = cerca(e.p); for (let i = 0; i < 4; i++) capa(G, 'madera', .3 + .08 * i, 1.5 + .16 * i, { en: .05 + i * .075, var: .01, corte: 6000 }); },      // la regla de carpintero que se despliega: cuatro tramos
  vara_silba: () => silbido('hierro', 1.1, .08), vara_pega: e => { const G = cerca(e.p, .6); capa(G, 'madera', 1.3, .95); capa(G, 'tablon', .9, 1); capa(G, 'chasquido', 1, .9); capa(G, 'serio', .4, 1); },
  empujon_sube: e => { largo('vapor02', e.p, .35, { r: 1.5, dura: .45, tono: [[.45, 2]] }); }, embolo: e => { const G = cerca(e.p, .6); capa(G, 'serio', 1, .8); capa(G, 'placa', .8, .72); capa(G, 'acero', .6, .5); capa(G, 'vapor', .7, 1.3, { en: .05, dura: .3 }); aparta(.6); },
  remache_carga: e => { const G = cerca(e.p, .35); capa(G, 'cerrojo', 1.5, [1.05, 1.2, 1.38][e.i] || 1, { dura: .16, var: 0 }); capa(G, 'acero', 1.5, [.72, .84, .98][e.i] || 1, { var: 0 }); },      // tres clics que suben: uno por remache
  remache: e => { const G = grupo(e.p, .8, 0, { vario: .3, ref: 4 }); capa(G, 'chasquido', 1.5, 1.1); capa(G, 'serio', .75, 1.35, { dura: .2 }); capa(G, 'acero', .8, .62); capa(G, 'vapor', .5, 1.7, { en: .02, dura: .12 }); aparta(.5); },
  silba: e => { const G = grupo(e.p, e.nadie ? .5 : 1.3, 0, { vario: 0, ref: e.nadie ? 2.5 : 9 }); if (!e.nadie) { traga(.03, .02); aparta(1); } son(e.nadie ? 'c_silbato_flojo' : 'c_silbato', { v: e.nadie ? .22 : .62, var: .01, g: G }); },      // manda a otro: corta lo que haya sonando
  ordena: e => { const G = cerca(e.p, .5); capa(G, 'cerrojo', .5, .7, { dura: .2 }); capa(G, 'placa', .35, .9); }, nadie: e => { const G = cerca(e.p); capa(G, 'cargador_fuera', .4, .7); },
  // --- la carga: rasca dos veces, sale con todo y rueda hasta que frena o choca
  carga_rasca: e => { const G = cerca(e.p, .6); capa(G, 'raspa', 1.5, rnd(.85, .95)); capa(G, 'hierros', .45, .6, { en: .12 }); },
  carga_sale: e => { const G = grupo(e.p, .8, 0, { vario: .3, ref: 5 }); capa(G, 'vapor', 1.1, .9); capa(G, 'serio', .7, .7); corta(rueda); rueda = largo('rodada01', e.p, 1.1, { r: 1.1, ref: 6, eco: .8, corte: 1400, dura: 2.6, tono: [[1, 1.7]] }); aparta(.7); },
  frenazo: e => { corta(rueda, .15); rueda = null; const G = cerca(e.p, .7); capa(G, 'raspa', 1.4, rnd(1.1, 1.25)); capa(G, 'suelta', .5, .8, { en: .3 }); },
  choca: e => { corta(rueda, .02); rueda = null; cacharro(e.p, 1.5, { suelto: .9, agudo: 'viga' }); const G = cerca(e.p, 1); capa(G, 'porton', 1.5, .72); capa(G, 'escombro', .5, 1, { en: .15 }); },
  barrido_sube: e => { capa(cerca(e.p), 'raspa', .7, .75); }, barrido: () => silbido('viga', 1.7, .12),
  golpe_sube: e => { const G = cerca(e.p, .5); capa(G, 'cerrojo', .8, .5); largo('vapor02', e.p, .5, { r: .6, dura: .8, tono: [[.8, 1]] }); }, golpe_baja: () => { silbido('viga', 2, .1); },
  golpe_suelo: e => { const G = grupo(e.p, 1.2, 0, { vario: .2, ref: 6 }); aparta(1); capa(G, 'explo_cerca', .9, .8, { dura: 1.1 }); capa(G, 'serio', 1.2, .58); capa(G, 'peso', .9, .75); capa(G, 'placa', 1.2, .55); capa(G, 'porton', 1, .62); capa(G, 'chasquido', 1.3, .7); capa(G, 'escombro', .7, .9, { en: .18 }); for (let i = 0; i < 6; i++) capa(G, 'suelta', rnd(.15, .4), rnd(.6, 1.1), { en: .15 + i * rnd(.05, .11) }); },
  // --- la espalda
  radiador_abre: e => espalda(e.p, e.dura || 1.8), lama: e => { const G = grupo(e.p, .6, 0, { vario: .3, ref: 5 }); capa(G, 'lama', .95 * e.v, (e.abre === false ? 1.5 - .1 * e.i : .8 + .13 * e.i), { var: .01, dura: .16 }); capa(G, 'trasto', .5 * e.v, (e.abre === false ? 1.3 : .8 + .12 * e.i)); },      // cinco lamas que suben de tono al abrirse, y bajan al cerrarse
  radiador_silba: e => son('m_presion', { v: .35 * e.v, r: rnd(1.9, 2.2), p: e.p }), radiador_cierra: e => { for (const k of ['a', 'b', 'c']) corta(fuga?.[k], .03); fuga = null; const G = grupo(e.p, .8, 0, { vario: .2, ref: 6 }); capa(G, 'lama', 1.3, .7); capa(G, 'porton', 1.1, 1.05); capa(G, 'cerrojo', .7, .8, { en: .06 }); },      // el portazo dice: ya no
  radiador_revienta: e => { explosion(e.p, { v: .7 }); const G = cerca(e.p, 1); capa(G, 'vapor', 1.5, .5); for (let i = 0; i < 5; i++) capa(G, 'lama', rnd(.4, .8), rnd(.7, 1.3), { en: .1 + i * .09 }); },
  vapor_sube: e => { const G = grupo(e.p, .5, 0, { vario: .3, ref: 4 }); for (let i = 0; i < 9; i++) capa(G, 'lama', .16 + .05 * i, 1.3 + .04 * i, { en: i * .07, dura: .06 }); largo('c_brasa', e.p, .6, { corte: 700, dura: .65, tono: [[.65, 1.8]] }); },
  vapor: e => { const d = e.dura || 2.5; aparta(.8); largo('vapor01', e.p, 2.4, { r: .62, ref: 7, eco: .8, dura: d }); largo('vapor01', e.p, 1.7, { r: .47, ref: 7, eco: .8, dura: d }); largo('c_brasa', e.p, .4, { ref: 7, corte: 1200, dura: d }); }, persiana_para: e => { const G = cerca(e.p, .5); capa(G, 'lama', 1, 1.1); capa(G, 'trasto', .8, 1.1); },
  // --- se abre: se traga el sonido y luego encaja, pieza a pieza, sin un ruido de más
  abre_cuadra: e => { capa(cerca(e.p, .2), 'cargador_dentro', .8, .5, { var: 0 }); traga(.09, .27); }, vara_guarda: () => {}, abre_suelta: e => { const G = cerca(e.p, .7); capa(G, 'cerrojo', 1, .55); capa(G, 'porton', .5, 1.1); },
  abre_hombro: e => { const G = cerca(e.p, .8), r = e.lado === 'D' ? .7 : .78; capa(G, 'placa', .9, r); capa(G, 'acero', .7, r * .7); capa(G, 'cargador_dentro', .7, r); }, abre_vence: e => { const G = cerca(e.p, .7); capa(G, 'raspa', 1.1, .55); capa(G, 'vapor', .5, .7); }, abre_brazos: e => { const G = cerca(e.p); capa(G, 'cerrojo', .7, .7); capa(G, 'cerrojo', .7, .62, { en: .12 }); },
  abre_manos: e => { const G = grupo(e.p, 1.1, 0, { vario: .2, ref: 4 }); aparta(1); capa(G, 'serio', .9, .6); capa(G, 'porton', 1.1, e.lado === 'D' ? .66 : .74); capa(G, 'peso', .7, .8); capa(G, 'placa', .8, .6); },
  placa_corre: e => { capa(cerca(e.p, .4), 'raspa', .6, .9 + .18 * e.k, { dura: .4 }); }, placa_sube: e => { const G = cerca(e.p, .4); for (let i = 0; i < 4; i++) capa(G, 'cerrojo', .3, .9 + .15 * e.k + .05 * i, { en: i * .04, dura: .05, var: 0 }); },
  placa_encaja: e => { const G = grupo(e.p, .9, 0, { vario: 0, ref: 4 }); aparta(.5); son('c_placa' + e.k, { v: 1, var: 0, g: G }); capa(G, 'placa', .95, .62 + .11 * e.k, { var: .01 }); capa(G, 'serio', .55, .75 + .1 * e.k, { dura: .25 }); capa(G, 'cerrojo', .5, .8 + .1 * e.k, { en: .03, dura: .1 }); },
  placa_atasca: e => { const G = cerca(e.p, .6); capa(G, 'raspa', 1.3, .8 + .1 * e.k); son('c_placa' + e.k, { v: .5, r: .94, var: 0, corte: 500, g: G }); for (let i = 0; i < 3; i++) capa(G, 'acero', .6, .6, { en: .12 + i * .11, var: 0 }); },      // su nota, desafinada, y tres intentos
  placa_falta: e => { const G = cerca(e.p, .4); capa(G, 'cargador_fuera', .8, .6); capa(G, 'suelta', .5, .7, { en: .12 }); }, placa_cae: e => { const G = grupo(e.p, 1, 0, { vario: .2, ref: 4 }); son('c_placa' + e.k, { v: .7, r: .75, var: 0, g: G }); capa(G, 'porton', 1.1, .6 + .08 * e.k); capa(G, 'placa', 1, .5 + .07 * e.k); capa(G, 'suelta', .4, .8, { en: .15 }); },
  abre_cabeza: e => { capa(cerca(e.p), 'cerrojo', .7, .75); }, abre_cabeza_tope: e => { const G = cerca(e.p, .6); capa(G, 'cargador_dentro', 1, .6); capa(G, 'placa', .6, .8); }, abre_asienta: e => { const G = grupo(e.p, .9, 0, { vario: .2, ref: 4 }); capa(G, 'peso', .6, .7); capa(G, 'vapor', 1, .62); },
  // --- se rompe
  pasador: e => { const G = cerca(e.p, .4); capa(G, 'cerrojo', .8, 1.1, { dura: .14 }); capa(G, 'vaina', .9, .5, { en: .16 }); }, escudo: e => { const G = grupo(e.p, .7, 0, { vario: .2, ref: 3 }); son('c_placa' + (e.k || 1), { v: .45 * e.v, r: 2, var: .01, g: G }); capa(G, 'placa', .7 * e.v, 1.15); },
  puerta: e => { const G = cerca(e.p, .5); capa(G, 'lama', .9 * e.v, .55); capa(G, 'trasto', .7 * e.v, .6); }, taza: e => { const G = cerca(e.p, .5); capa(G, 'vidrio', 1, .7); capa(G, 'cristal_roto', .8, 1.3); }, vara_cae: e => { const G = cerca(e.p, .6); [[0, 1], [.16, .5], [.27, .28], [.34, .14]].forEach(([en, v]) => capa(G, 'madera', v, 1.25 + en, { en })); },
  vence: e => { const G = cerca(e.p, .7); capa(G, 'raspa', 1.3, .5); capa(G, 'crujido', .8, .8); }, se_estampa: e => { cacharro(e.p, 1.5 * e.v, { suelto: .9 }); const G = grupo(e.p, 1.1, 0, { vario: .2, ref: 5 }); capa(G, 'porton', 1.6 * e.v, .55); capa(G, 'peso', .8 * e.v, .7); }, corta: e => { corta(rueda); capa(cerca(e.p), 'vapor', .6, 1.5, { dura: .15 }); }
};
/** true si el suceso es suyo y ya ha sonado */
export function capataz(e) { if (!ctx() || !A[e.n]) return false; preparar(); A[e.n](e); return true; }
