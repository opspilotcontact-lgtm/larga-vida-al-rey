// Muestras CC0, metal calculado y sonido con dirección: delante, detrás, a un lado o en el suelo.
import { fabricar } from './metal.js';
const R = '../assets/sonido/';      // choque, golpeSeco, retumbo, emp… son ahora golpes/base_*.wav, hechos por tools/demo/golpes.py con fuentes verificadas
/* Lo grabado que no son golpes (assets/sonido/real, lo prepara tools/demo/real.py): familia → cuántas tomas. SIEMPRE se carga al empezar; lo demás, al entrar en el sitio que lo usa o la primera vez que hace falta */
const REAL = { rifle_cerca: 2, rifle_media: 2, escopeta_cerca: 2, escopeta_media: 2, pistola_cerca: 2, pistola_media: 2, tiro_lejos: 5, tiro_cuarto: 1, pasa: 1, cargador_fuera: 1, cargador_dentro: 1, corredera: 1, cerrojo: 2, vaina: 12, bala: 5, rebote: 6, chispa: 9, arco: 1, explo_cerca: 2, explo_media: 2, explo_lejos: 4, escombro: 3, cristal_roto: 3, hierros: 7, eslabon: 5, lama: 3, porton: 4, vapor: 2, rodada: 1, raspa: 3, crujido: 4 };
const SIEMPRE = ['rifle_cerca', 'rifle_media', 'cargador_fuera', 'cargador_dentro', 'corredera', 'vaina', 'bala', 'rebote', 'chispa', 'explo_cerca', 'explo_media', 'escombro', 'cristal_roto', 'hierros'];
const TAMBIEN = { eslabon: [['cadena', 1, 1]], lama: [['persiana', 1, 1]], hierros: [['suelta', .6, 1.1], ['estante', .9, .9]] };       // y en qué otras familias entra cada una: [familia, volumen, tono]
// Nombres de antes que ahora suenan a lo grabado. Quien los llama no cambia nada: [familia, volumen]
const AHORA = { balaMetal1: ['bala', 2.8], balaMetal2: ['bala', 2.8], chispas1: ['chispa', 3], cristal: ['cristal_roto', 3], explosion: ['explo_media', 2.6] };
// Las cuatro llamadas de la recarga de jugador.js y el clic sin balas, por sus números exactos. Con mecanica() esto sobra
const PUENTE = { 'metal2|0.3|1.9': 'cargador_fuera', 'metal1|0.28|2': 'cargador_dentro', 'golpeSeco|0.5|1.9': '', 'recoger|0.5|1.7': 'corredera' };
/* Golpes grabados (assets/sonido/golpes, los prepara tools/demo/golpes.py). Para añadir uno basta una línea: [archivo, familia, volumen, tono].
   Cada familia se reparte en baraja. Las familias `chapa:torso`, `chapa:cabeza`, `chapa:brazo`, `chapa:pierna`, `chapa:joroba` y `chapa` (cualquier zona) son para metal
   grabado: en cuanto haya una muestra suena delante y la chapa calculada baja a acompañarla. `suelta` es para tornillería y piezas que caen; `silbido`, para aire grabado;
   `desgarro`, para chapa que se rompe; `estante`, `cadena`, `cristal` y `persiana`, para lo que contesta alrededor. Lo que el autor graba en casa entra solo, por casa.json. */
const GOLPES = [
  ...['choque', 'golpeSeco', 'metal1', 'metal2', 'recoger', 'retumbo', 'desenvainar', 'emp', 'punch1', 'punch2', 'kick1', 'cuchillo2'].map(n => ['base_' + n, '']),      // sin familia: se llaman por su nombre, sin «base_»
  ...Array.from({ length: 10 }, (_, i) => [`puno${String(i + 1).padStart(2, '0')}`, 'puno']),
  ...Array.from({ length: 5 }, (_, i) => [`patada0${i + 1}`, 'patada']),
  ...Array.from({ length: 10 }, (_, i) => [`chasquido${String(i + 1).padStart(2, '0')}`, 'chasquido']),
  ['peso01', 'peso', 1, 1], ['peso02', 'peso', .9, 1], ['peso03', 'peso', 1, 1],
  ['rotura01', 'rotura', 1, 1], ['rotura02', 'rotura', 1, 1], ['rotura03', 'rotura', .9, 1], ['rotura04', 'rotura', .9, 1],
  // en los golpes serios manda esto: escopetas y rifles grabados al aire libre a media velocidad, y el acero de sus correderas y cerrojos
  ...Array.from({ length: 8 }, (_, i) => [`serio0${i + 1}`, 'serio']), ...Array.from({ length: 10 }, (_, i) => [`acero${String(i + 1).padStart(2, '0')}`, 'acero']),
  ['suelta01', 'suelta'], ['suelta02', 'suelta'], ['suelta03', 'suelta'], ['acero04', 'suelta', .8], ['acero07', 'suelta', .8], ['acero10', 'suelta', .8], ['aire_calle01', 'aire_calle'],
  // metal, madera y cristal grabados. La misma muestra puede servir a varias familias con otro tono
  ...[1, 2, 3, 4, 5].flatMap(i => [[`placa0${i}`, 'placa'], [`placa0${i}`, 'chapa:torso'], [`placa0${i}`, 'chapa:joroba', 1, .85], [`lamina0${i}`, 'chapa:brazo', 1, 1.05], [`lamina0${i}`, 'chapa:pierna', 1, .82], [`lamina0${i}`, 'chapa:cabeza', 1, 1.25], [`lamina0${i}`, 'chapa'],
    [`trasto0${i}`, 'suelta', .7, 1.15], [`trasto0${i}`, 'estante', 1, .75], [`trasto0${i}`, 'persiana', 1, .45], [`lamina0${i}`, 'persiana', .8, .6], [`tablon0${i}`, 'estante', .8, .9], [`tablon0${i}`, 'madera', 1, .9]]),
  ...[1, 2, 3].flatMap(i => [[`madera0${i}`, 'madera', 1, 1], [`bulto0${i}`, 'bulto'], [`vidrio0${i}`, 'cristal', .6, .8]]), 
  // ['puertaCoche', 'chapa:torso', 1, 1],
];
let c, seco, sala, amb, fin, fondo, golpes, grande, mezcla, tapon, lim, B = {}, FAM = {}, vivas = 0, hr = 0; const rnd = (a, b) => a + Math.random() * (b - a);
export const oido = { p: null, der: null }; export const cuenta = {};       // cuenta: cuántas veces ha sonado cada cosa (para las pruebas)
export const ctx = () => c, /* PUNTO FIJO: todo lo que suena pasa por aquí y nada más sale a los altavoces. casco_oido.js se enchufa detrás: new OidoCasco(ctx(), salida()). No cambiar de sitio */ salida = () => fin, bus = () => fondo;           // `bus` entra antes del limitador: ambientes y música van ahí, y un golpe gordo los aparta un momento

export async function iniciar({ sala: propia = true } = {}) {
  if (c) return c.resume(); c = new AudioContext(); lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .16; fin = c.createGain(); fin.gain.value = .62; const techo = c.createWaveShaper(); techo.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return a < .78 ? x : Math.sign(x) * (.78 + .15 * Math.tanh((a - .78) / .15)); }); lim.connect(fin).connect(techo).connect(c.destination); mezcla = c.createGain(); tapon = c.createBiquadFilter(); tapon.type = 'lowpass'; tapon.frequency.value = 20000; tapon.Q.value = .5; mezcla.connect(tapon).connect(lim); seco = c.createGain(); seco.gain.value = .85; seco.connect(mezcla); golpes = c.createGain(); golpes.gain.value = .88; golpes.connect(mezcla); grande = c.createGain(); grande.gain.value = .72; grande.connect(mezcla); fondo = c.createGain(); fondo.connect(seco); amb = c.createGain(); amb.connect(fondo);
  sala = c.createGain(); Object.assign(B, fabricar(c), silbidos(), { ladrido: ladridos() });
  let casa = []; try { casa = await (await fetch(R + 'golpes/casa.json')).json(); } catch { /* aún no hay nada grabado en casa */ } const LISTA = [...GOLPES, ...casa];
  await Promise.all([...new Set(LISTA.map(g => 'golpes/' + g[0]))].map(async f => { try { B[f.split('/').pop().replace('base_', '')] = await c.decodeAudioData(await (await fetch(R + f + '.wav')).arrayBuffer()); } catch { console.warn('sin sonido', f); } })); for (const [n, f, v = 1, r = 1] of LISTA) if (f && B[n]) (FAM[f] ||= []).push([n, v, r]); await trae(...SIEMPRE); fondo.sitio = sitio; sitio('laboratorio'); if (propia) ambiente();
}
const enCamino = {};
/** Carga familias de assets/sonido/real si aún no están. Se puede llamar antes de una escena para que nada llegue tarde: `await trae('escopeta_cerca', 'escopeta_media')` */
export function trae(...fams) {
  return Promise.all(fams.map(f => enCamino[f] ||= Promise.all(Array.from({ length: REAL[f] || 0 }, async (_, i) => { const n = f + String(i + 1).padStart(2, '0'); try { B[n] = recorta(await c.decodeAudioData(await (await fetch(`${R}real/${n}.mp3`)).arrayBuffer()), f); return n; } catch { console.warn('sin sonido', n); } })).then(l => { l = l.filter(Boolean); if (!l.length) { delete enCamino[f]; return; } FAM[f] = l.map(n => [n, 1, 1]); for (const [g, v, r] of TAMBIEN[f] || []) (FAM[g] ||= []).push(...l.map(n => [n, v, r])); })));
}
/** Quita el silencio y el borrón que el mp3 deja delante. Un golpe seco empieza justo en su golpe */
function recorta(b, f) {
  if (f === 'arco') return b; const seco = /cerca|media|bala|vaina|chispa/.test(f), l = Array.from({ length: b.numberOfChannels }, (_, k) => b.getChannelData(k)); let m = 0, i = 0; for (const a of l) for (let j = 0; j < a.length; j += 3) m = Math.max(m, Math.abs(a[j])); const u = m * (seco ? .1 : .012); while (i < b.length && !l.some(a => Math.abs(a[i]) > u)) i++; i = Math.max(0, i - 16);
  const o = c.createBuffer(l.length, b.length - i, b.sampleRate); l.forEach((a, k) => { const d = o.getChannelData(k); d.set(a.subarray(i)); for (let j = 0; j < 14; j++) d[j] *= j / 14; }); return o;
}
// ---------------------------------------------------------------- el sitio
/* Cómo contesta cada lugar. v: cuánto · t: segundos que dura · color [graves, brillo] respecto a t · abre: lo que tarda en llenarse · antes: primeros rebotes [ms, fuerza] · paso: ms entre paredes enfrentadas, y cuánto queda en cada vuelta
   peso: cuánto grave, medio y agudo tiene la cola · modos: notas que se quedan cantando [Hz, segundos, fuerza] · suelo: sobre qué caen las vainas · trae: familias que se cargan al entrar
   tiro: cómo se oye un disparo aquí. cola: cuánta cola al aire libre, la grabada · cuarto: cuánta de un cuarto, también grabada · eco: cuánto excita la sala · tapa: por dónde se corta un tiro que viene de fuera, en Hz
   real: grabación que se suma · cosas: qué hay cerca que pueda temblar, [clase, x, y, z] */
const SITIOS = {
  laboratorio: { v: 3, t: 1.15, color: [.35, 1.3], peso: [.15, 1.1, 3], abre: .002, antes: [[5, 1], [8, .9], [12, .85], [17, .7], [23, .6]], paso: [19, .88], modos: [[1380, .8, .25], [2240, .7, .2], [3170, .5, .15]], suelo: 'baldosa', tiro: { cola: 0, cuarto: .2, eco: 1, tapa: 900 }, cosas: [['estante', 1.15, 1, -1.3], ['cristal', 4.66, 1.2, -1.95], ['cristal', 5.1, 1.5, 0], ['cadena', -2.3, 2.6, -1.75]] },
  carguero: { v: 1.9, t: 2.1, color: [.4, 1], peso: [.18, .8, 1], abre: .035, antes: [[13, .8], [41, .9], [47, .8]], paso: [47, .8], modos: [[211, 1.6, .4], [337, 1.9, .8], [489, 1.7, .9], [733, 1.4, .8], [1127, 1.1, .6], [1710, .8, .4]], suelo: 'chapa', trae: ['eslabon', 'porton', 'explo_lejos'], tiro: { cola: 0, cuarto: 0, eco: 1.5, tapa: 420 }, cosas: [...[-5, -8, -11, -14, -17, -20].flatMap(z => [['cadena', -1.6, 2.7, z], ['estante', 2.8, 1.2, z]]), ['estante', 2.9, 1, -1.2], ['estante', -3.1, 1, -14.9], ['cristal', -7, 1.4, -20.6], ['cristal', -7, 1.4, -24.7], ['estante', 1, 1, 7]] },
  calle: { v: 2.7, t: .4, color: [.5, .8], peso: [.5, .5, .7], abre: .03, antes: [[37, 1], [58, .8], [96, .9], [131, .7], [188, .75], [262, .55], [371, .35], [505, .2]], paso: [0, 0], modos: [], real: ['aire_calle', 1.1], suelo: 'asfalto', trae: ['lama', 'tiro_lejos', 'explo_lejos'], tiro: { cola: .85, cuarto: 0, eco: .7, tapa: 0 }, cosas: [['persiana', -7, 1.4, -5.5], ['persiana', 9, 1.4, 2.5], ['cristal', 0, 1.6, -5.8], ['cristal', 5, 1.6, 5.8], ['estante', -3.2, .4, -6.5]] },
  taller: { v: 1.5, t: 1.25, color: [1.2, .14], peso: [2, .9, .1], abre: .02, antes: [[11, .8], [23, .7], [31, .5]], paso: [0, 0], modos: [[83, 1.2, 1.1], [118, 1, 1], [187, .8, .7], [263, .6, .5]], suelo: 'hormigon', trae: ['lama', 'eslabon', 'tiro_cuarto', 'tiro_lejos', 'explo_lejos'], tiro: { cola: 0, cuarto: .4, eco: 1, tapa: 1300 }, cosas: [['persiana', 0, 1.4, 3.5], ['cadena', -1.8, 2.4, -.3], ['estante', 1.9, 1.2, -3]] },
  casa: { v: .55, t: .16, color: [1.4, .25], peso: [1.3, .8, .25], abre: .001, antes: [[3, .7], [5, .5]], paso: [0, 0], modos: [[88, .2, .9], [131, .16, .7], [197, .11, .4]], suelo: 'madera', trae: ['tiro_cuarto', 'tiro_lejos', 'explo_lejos'], tiro: { cola: 0, cuarto: .8, eco: .9, tapa: 700 }, cosas: [['cristal', -3.6, 1.5, 3.6], ['madera', -4, .9, -1.8], ['madera', 0, .8, 0], ['cristal', 2.9, 1.2, -3.4]] },
  corona: { v: 1.2, t: 3.3, color: [1.35, .16], peso: [1.6, .7, .2], abre: .012, antes: [[9, 1], [13, .9], [26, .7], [212, 1.6], [421, 1.1], [633, .7]], paso: [0, 0], modos: [[41, 2.4, .8], [54, 2, .5]], suelo: 'hormigon', trae: ['eslabon', 'lama', 'explo_lejos'], tiro: { cola: .2, cuarto: 0, eco: 1.3, tapa: 350 }, cosas: [['cadena', 3, 3, 0], ['estante', -5.5, 1.5, -3], ['estante', 5.5, 1.5, 2], ['persiana', -5.5, 1.5, 6]] }
};
let S0 = null, D0 = null, salaN = null, cosasDe = [], tResp = -9, uResp = -1;
/** Cambia la respuesta del lugar. La llama sola ambiente.lugar(); `op` retoca lo que haga falta de un sitio que no esté en la tabla */
export function sitio(n, op = {}) {
  const d = { ...(SITIOS[n] || SITIOS[n.split('_')[0]] || SITIOS.laboratorio), ...op }; if (!c || n === S0) return; S0 = n; D0 = d; cosasDe = d.cosas; trae(...(d.trae || [])); const [pg, pm, pa] = d.peso || [1, 1, 1]; const sr = c.sampleRate, N = sr * Math.min(3.4, Math.max(d.t * 1.15, .35)) | 0, ir = c.createBuffer(2, N, sr);
  for (let k = 0; k < 2; k++) {
    const a = ir.getChannelData(k), kb = Math.exp(-6.9 / (sr * d.t * d.color[0])), km = Math.exp(-6.9 / (sr * d.t)), ka = Math.exp(-6.9 / (sr * d.t * d.color[1])); let b = 0, h = 0, eb = 1, em = 1, ea = 1; const ab = d.abre * sr;
    for (let i = 0; i < N; i++) { const x = Math.random() * 2 - 1; b += (x - b) * .035; h += (x - h) * .32; eb *= kb; em *= km; ea *= ka; a[i] = (b * 3 * pg * eb + (h - b) * pm * em + (x - h) * .8 * pa * ea) * .16 * Math.min(1, (i + 1) / ab); }
    const golpea = (ms, v, turbio) => { let y = 0, z = ms * rnd(.96, 1.04) * sr / 1000 | 0; for (let i = 0, m = sr * .0025 * turbio | 0; i < m && z + i < N; i++) { y += ((Math.random() * 2 - 1) - y) / turbio; a[z + i] += y * v * (1 - i / m); } };
    d.antes.forEach(([ms, v], i) => golpea(ms, v * ((i + k) % 2 ? .55 : 1), 1)); if (d.paso[0]) for (let i = 1, v = .6; i < 40 && v > .02; i++) { v *= d.paso[1]; golpea(d.paso[0] * i + 3, v * ((i + k) % 2 ? .5 : 1), 1 + i * .35); }
    for (const [f, t, v] of d.modos) { const w = 2 * Math.PI * f * rnd(.99, 1.01) / sr, p = Math.random() * 6.28, q = Math.exp(-6.9 / (sr * t)); let e = v * .055; for (let i = 0; i < N; i++) { e *= q; a[i] += e * Math.sin(w * i + p); } }
    const r = d.real && FAM[d.real[0]] && B[FAM[d.real[0]][0][0]]; if (r) { const x = r.getChannelData(0), o = (.07 + .019 * k) * sr | 0; for (let i = 0; i + o < N && i < x.length; i++) a[i + o] += x[i] * d.real[1]; } for (let i = 0, m = Math.min(N, sr * .08 | 0); i < m; i++) a[N - 1 - i] *= i / m;
  }
  const q = c.createConvolver(), g = c.createGain(), t = c.currentTime, v = d.v * .72, w = salaN; q.buffer = ir; sala.connect(q); q.connect(g).connect(mezcla); salaN = { q, g }; if (!w) { g.gain.value = v; return; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .5); w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => { sala.disconnect(w.q); w.q.disconnect(); w.g.disconnect(); }, 900);
}
/** Qué hay cerca que pueda temblar: [[clase, x, y, z], …]. Clases: estante, cadena, cristal, persiana, madera. La escena puede dar las suyas, con su sitio exacto */
export const cosas = l => { cosasDe = l; };
// Cada clase, con lo que suena si aún no hay nada grabado: [sonido, volumen, tono más bajo, tono más alto, filtro]
const TIEMBLA = { estante: [['m_traqueteo', .5, .55, .8, 2600], ['m_rejilla', .5, .5, .8, 2200], ['m_lata', .45, .5, .9, 3000]], cadena: [['m_cadena', .55, .7, 1.15, 6500], ['m_cadena', .4, .5, .7, 4500]], cristal: [['cristal', .35, .55, .8, 6000], ['cristal', .25, .85, 1.2, 9000]], persiana: [['m_rejilla', .7, .4, .6, 1800], ['m_chapa', .4, .6, .8, 1500], ['m_traqueteo', .5, .4, .6, 1600]] };
/** Lo que está a menos de 3 m contesta entre 30 y 120 ms después, flojo y nunca igual. m: 0 a 1, lo grande que ha sido el golpe */
function responde(p, m, en = 0) {
  const t = c.currentTime; if (!p || t - tResp < .3) return; const l = cosasDe.map((q, i) => [q, i, Math.hypot(q[1] - p.x, q[2] - p.y, q[3] - p.z)]).filter(q => q[2] < 3).sort((a, b) => a[2] - b[2] + (a[1] === uResp ? 1.5 : 0) - (b[1] === uResp ? 1.5 : 0)).slice(0, m > .8 ? 3 : 2); if (!l.length) return; tResp = t; uResp = l[0][1];
  l.forEach(([[que, x, y, z], , d], i) => { if (i && Math.random() < .35) return; const v = (.2 + .3 * m) * (1 - d / 3.6) * (i ? .6 : 1), r0 = en + rnd(.03, .1) + i * .02, G = grupo({ x, y, z }, .5, r0); cuenta['responde:' + que] = (cuenta['responde:' + que] || 0) + 1;
    const veces = que === 'cristal' ? 2 : 3 + Math.random() * 3 | 0; let hay = false; for (let j = 0, e = 0, w = 1; j < veces; j++) { hay = capa(G, que, v * 1.3 * w, rnd(.8, 1.15), { en: e, corte: rnd(2500, 6000) }) || hay; if (!hay) break; e += rnd(.028, .075); w *= rnd(.45, .75); }      // tiembla: toques cada vez más flojos
    if (!hay) { const T = TIEMBLA[que] || TIEMBLA.estante, [n, w, a, b, f] = T[baraja('t' + que, T.length)]; son(n, { v: v * w * 1.6, r: rnd(a, b), corte: f * rnd(.8, 1.2), en: r0, g: G }); if (que !== 'cristal') capa(G, 'acero', v * .5, rnd(.5, .9), { en: rnd(0, .05), corte: 3500 }); } });
}
export async function cargarVoz(id, url) { if (!c || B[id]) return !!B[id]; try { const r = await fetch(url); if (!r.ok) return false; B[id] = await c.decodeAudioData(await r.arrayBuffer()); return true; } catch { return false; } }
export const soltarVoz = id => { delete B[id]; };

/** Coloca al oyente donde está la cámara. Se llama en cada fotograma. */
export function oyente(p, frente, arriba) {
  oido.p = p; if (!c) return; const l = c.listener, t = c.currentTime;
  if (l.positionX) { for (const [k, v] of [['positionX', p.x], ['positionY', p.y], ['positionZ', p.z], ['forwardX', frente.x], ['forwardY', frente.y], ['forwardZ', frente.z], ['upX', arriba.x], ['upY', arriba.y], ['upZ', arriba.z]]) l[k].setTargetAtTime(v, t, .012); }
  else { l.setPosition(p.x, p.y, p.z); l.setOrientation(frente.x, frente.y, frente.z, arriba.x, arriba.y, arriba.z); }
}
function espacio(p) {
  const q = c.createPanner(), h = hr < 10; q.panningModel = h ? 'HRTF' : 'equalpower'; q.distanceModel = 'inverse'; q.refDistance = 1.6; q.rolloffFactor = 1.05; q.positionX.value = p.x; q.positionY.value = p.y; q.positionZ.value = p.z; if (h) hr++; q._h = h; return q;
}
/** n: nombre (si hay variantes, elige una) · v volumen · r velocidad · p sitio · eco sala · en: retraso en segundos · dura: segundos hasta apagarse, para que la cola la ponga la sala · entra: segundos que tarda en aparecer · g: grupo de un golpe, que ya trae sitio y sala */
export function son(n, { v = 1, r = 1, p = null, eco = .35, var: va = .06, corte = 0, desde = 0, en = 0, dura = 0, entra = 0, g: G = null } = {}) {
  if (c && !G) { const t = c.currentTime; if (n === 'desenvainar' && va === .15) return silbido(r < .6 ? 'pie' : r < .9 ? 'hierro' : 'puno', v / .15);      // así avisa hoy pelea.js de que el golpe sale
    if (n === 'rifle1' || n === 'rifle2') return disparo('rifle', { p, v, r: r / .82 }); if (n === 'escopeta2' && t === tTiro) return null; if (n === 'explosionGrande') return explosion(p, { v }); if (n === 'recoger' && r === 3.2 && va === .3) return vaina(p); if (n === 'recoger' && v === .5 && r === .6 && p) return foco(p);       // así avisan hoy jugador.js, bucle.js, objetos.js y efectos.js
    if (n === 'chispas1' && v >= .9 && p) return chispazo(p);      // el cable que se arranca del R-7 y el pelado del bucle
    if (!p) { const q = PUENTE[n + '|' + v + '|' + r]; if (q !== undefined && FAM.corredera) return q && mecanica(q); }
    if (n === 'm_desgarro' && v >= .75) return arranque(p, v, r); if (t === tArr) G = grupo(p, .5, 0), en += HUECO; else if (v >= .4) abre(); }
  const al = AHORA[n]; if (al && c && FAM[al[0]]) { cuenta[n] = (cuenta[n] || 0) + 1; const l = FAM[al[0]]; n = l[baraja('f' + al[0], l.length)][0]; v *= al[1]; if (al[0] === 'chispa' && corte && corte < 4000) v *= 5; if (al[0] === 'explo_media' && !dura) dura = r < .8 ? .45 : 1.1; }      // en grave se usa como pisada o embestida: ahí sobran los cascotes
  let b = B[n]; if (!c || !b || v <= .004) return null; if (Array.isArray(b)) { let i = Math.random() * b.length | 0; if (i === b._u && b.length > 1) i = (i + 1) % b.length; b._u = i; b = b[i]; } if (vivas > 44 && v < .3) return null; cuenta[n] = (cuenta[n] || 0) + 1;
  const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + en; s.buffer = b; s.playbackRate.value = r * (1 + (Math.random() * 2 - 1) * va); g.gain.value = v; if (n.startsWith('m_')) { const d = (b.duration - desde) / s.playbackRate.value; if (d > .4 && !dura) { g.gain.setValueAtTime(v, t + d - .15); g.gain.linearRampToValueAtTime(0, t + d); } } if (entra) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + entra); } if (dura) g.gain.setTargetAtTime(0, t + dura * .35, dura * .22); let o = s; if (corte) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; o.connect(f); o = f; } o.connect(g); if (G) { g.connect(G.e); G.n++; vivas++; s.onended = () => { vivas--; g.disconnect(); if (!--G.n) G.fin(); }; s.start(t, desde); return s; } let q = null; if (p) { q = espacio(p); g.connect(q); q.connect(seco); } else g.connect(seco);
  // la sala recibe el sonido casi igual esté cerca o lejos: así lo lejano suena lejano
  const e = c.createGain(), d = p && oido.p ? Math.hypot(p.x - oido.p.x, p.y - oido.p.y, p.z - oido.p.z) : 0; e.gain.value = eco / (1 + d * .09); g.connect(e).connect(sala); vivas++; s.onended = () => { vivas--; if (q) { if (q._h) hr--; q.disconnect(); } g.disconnect(); e.disconnect(); }; s.start(t, desde); return s;
}
/** Bucle que sigue a algo que se mueve. */
export function seguir(n, eco = .2) { if (!c || !B[n]) return null; const s = c.createBufferSource(), g = c.createGain(), q = espacio({ x: 0, y: 0, z: 0 }); s.buffer = Array.isArray(B[n]) ? B[n][0] : B[n]; s.loop = true; let d0 = 0; if (n === 'arco01') { s.loopStart = d0 = .25; s.loopEnd = .25 + Math.floor((s.buffer.duration - .5) * 10 + .01) / 10; } g.gain.value = 0; s.connect(g).connect(q).connect(seco); const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(sala); s.start(0, d0); return { poner(p, v, r = 1) { const t = c.currentTime; q.positionX.setTargetAtTime(p.x, t, .02); q.positionY.setTargetAtTime(p.y, t, .02); q.positionZ.setTargetAtTime(p.z, t, .02); g.gain.setTargetAtTime(v, t, .06); s.playbackRate.setTargetAtTime(r, t, .08); }, fin() { s.stop(); } }; }

// ---------------------------------------------------------------- disparos y explosiones
const lejosDe = p => p && oido.p ? Math.hypot(p.x - oido.p.x, p.y - oido.p.y, p.z - oido.p.z) : 0, aqui = () => D0?.tiro || SITIOS.laboratorio.tiro;
/** Un disparo. arma: rifle, escopeta o pistola · p: de dónde sale; sin él, es tuyo · r: tono.
    Cerca es una toma seca junto al arma y la cola la pone el sitio: la grabada al aire libre en la calle, la de un cuarto en casa, la sala en el carguero. A media distancia suena otra toma, hecha desde lejos. A más de 60 m, otra distinta, y llega tarde */
export function disparo(arma = 'rifle', { p = null, v = 1, r = 1 } = {}) {
  if (!c) return null; const t = c.currentTime, d = lejosDe(p), T = aqui(); if (d > 60) return lejano(p, { v }); tTiro = t; abre(); cuenta.disparo = (cuenta.disparo || 0) + 1; if (!FAM[arma + '_cerca']) { trae(arma + '_cerca', arma + '_media'); arma = 'rifle'; }
  const cerca = 1 - mete(8, 26, d), medio = 1 - cerca, en = d > 15 ? d / 343 : 0, G = grupo(p, T.eco * (p ? .8 : 1), en, { vario: .25, ref: 6 });
  if (cerca > .02) { capa(G, arma + '_cerca', 1.8 * v * cerca, r, { var: .025 }); capa(G, 'peso', .5 * v * cerca, rnd(1.05, 1.2) * r, { corte: 240 }); capa(G, 'serio', .65 * v * cerca, rnd(1, 1.15) * r, { dura: .3 }); }
  if (medio > .02) capa(G, arma + '_media', 2.7 * v * medio, r, { var: .03, corte: 12000 - 7000 * mete(20, 60, d), dura: T.cola > .5 ? 0 : .5 });
  if (T.cola && cerca > .02) capa(p ? grupo(p, 0, en, { vario: 0, ref: 9 }) : grupo(null, 0, en, { vario: 0 }), arma + '_media', T.cola * v * cerca, r, { var: .03, desde: .05, entra: .03 });      // la cola del aire libre, sin su golpe
  if (T.cuarto && cerca > .02) capa(G, 'tiro_cuarto', T.cuarto * v * cerca, rnd(.86, 1), { desde: .025, entra: .02 });
  aparta(1, en); if (d < 6) responde(p || { x: oido.p?.x ?? 0, y: 1.3, z: oido.p?.z ?? 0 }, .85, .02); return null;
}
/** Un tiro lejano: otra grabación, no la misma más baja. Llega con el retraso del sonido; dentro de un edificio, sin brillo */
export function lejano(p, { v = 1 } = {}) { if (!c) return null; if (!FAM.tiro_lejos) { trae('tiro_lejos'); return null; } const d = lejosDe(p) || 90, T = aqui(), G = grupo(p, .25 * T.eco, Math.min(1.5, d / 343), { vario: .4, ref: 28 }); capa(G, 'tiro_lejos', 1.7 * v, rnd(.86, 1.06), { corte: T.tapa || 9000 }); cuenta.lejano = (cuenta.lejano || 0) + 1; return null; }
/** La bala que pasa junto a la cabeza. p: por dónde pasa */
export function pasa(p, v = 1) { if (!c) return; if (!FAM.pasa) return void trae('pasa'); capa(grupo(p, .3, 0, { vario: .4 }), 'pasa', .9 * v, rnd(.85, 1.25)); aparta(.6); }
/** Bala rebotada que se va silbando */
export function rebote(p, v = 1) { if (c && FAM.rebote) capa(grupo(p, .7, rnd(.006, .02), { vario: .5 }), 'rebote', .6 * v, rnd(.82, 1.2)); }
// Las vainas se grabaron en baldosa. [tono, corte en Hz, volumen, capa que pone el suelo]
const SUELO = { baldosa: [1, 0, 1], chapa: [.9, 0, .8, ['suelta', .22, 1.7]], hormigon: [.94, 9000, .85], asfalto: [.88, 6500, .75], madera: [.8, 4800, .7, ['madera', .22, 2]], tela: [.75, 1500, .35] }; let uVaina = { t: -9 };
/** Una vaina que toca el suelo. El segundo bote y los siguientes van más flojos y más agudos */
export function vaina(p, { v = 1, suelo = D0?.suelo || 'baldosa' } = {}) { if (!c || !FAM.vaina) return null; const t = c.currentTime, u = uVaina, b = t - u.t < .45 && p && u.p && Math.hypot(p.x - u.p.x, p.z - u.p.z) < .8 ? u.b + 1 : 0, [r, corte, k, capaS] = SUELO[suelo] || SUELO.baldosa, w = v * k * Math.pow(.55, b); uVaina = { t, b, p: p && { x: p.x, z: p.z } }; if (w < .05) return null; const G = grupo(p, .3, 0, { vario: .5 }); capa(G, 'vaina', .65 * w, r * (1 + .06 * b) * rnd(.92, 1.08), { corte }); if (capaS) capa(G, capaS[0], capaS[1] * w, capaS[2] * rnd(.9, 1.1)); return null; }
/** Lo que hace el arma en la mano: cargador_fuera, cargador_dentro, corredera, cerrojo (de rifle manual: abrir y cerrar, una vez cada uno) */
export function mecanica(que, { p = null, v = 1 } = {}) { if (!c) return null; if (!FAM[que]) { trae(que); return null; } capa(grupo(p, .12, 0, { vario: .3 }), que, .5 * v, rnd(.97, 1.03)); return null; }
/** Explosión. Cerca: golpe, cascotes y el oído tapado un momento. A más de 15 m, otra toma; a más de 45, el trueno del horizonte, que llega tarde */
export function explosion(p, { v = 1 } = {}) {
  if (!c) return null; const d = lejosDe(p), T = aqui(), en = d > 15 ? d / 343 : 0; abre(); cuenta.explosion = (cuenta.explosion || 0) + 1;
  if (d > 45) { if (!FAM.explo_lejos) { trae('explo_lejos'); return null; } capa(grupo(p, .3 * T.eco, en, { vario: .4, ref: 30 }), 'explo_lejos', .9 * v, rnd(.88, 1.08), { corte: T.tapa ? T.tapa * 1.3 : 0 }); aparta(.5, en); return null; }
  const G = grupo(p, .5 * T.eco + .2, en, { vario: .25, ref: 7, sal: grande }), k = 1 - mete(12, 24, d); if (k > .02) { capa(G, 'explo_cerca', 1.5 * v * k, rnd(.9, 1.06)); capa(G, 'serio', .8 * v * k, rnd(.6, .75)); capa(G, 'chasquido', 1.1 * v * k, rnd(.6, .8)); } if (k < .98) capa(G, 'explo_media', 1.1 * v * (1 - k), rnd(.75, .95));
  const E = grupo(p, .35, en, { vario: .6, ref: 5 }); capa(E, 'escombro', .55 * v * (.3 + .7 * k), rnd(.9, 1.1), { en: rnd(.28, .5), entra: .15 }); responde(p, 1, en); aparta(1, en); tapa(v * (1 - mete(3, 13, d)), en + .02); return null;
}
/** Oído tapado: todo se queda sordo y vuelve poco a poco, con un pitido flojo. m: de 0 a 1. oidos.pitido = false quita el pitido (opción de accesibilidad) */
export const oidos = { pitido: true }; export function tapa(m, en = 0) {
  if (!c || m < .12) return; m = Math.min(1, m); const f = tapon.frequency, t = c.currentTime + en + .09, q = .35 + 1.1 * m; f.cancelScheduledValues(t); f.setValueAtTime(20000, t); f.exponentialRampToValueAtTime(5200 * Math.pow(.075, m), t + .05); f.setValueAtTime(5200 * Math.pow(.075, m), t + q); f.exponentialRampToValueAtTime(20000, t + q + 1 + 2 * m);
  if (oidos.pitido) for (const [hz, w] of [[3730, 1], [5210, .4]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz * rnd(.97, 1.03); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022 * m * w, t + .25); g.gain.setTargetAtTime(0, t + q * .8, .5 + .5 * m); o.connect(g).connect(lim); o.start(t); o.stop(t + q + 5); }
}
/** Un chispazo de corriente: chispa, arco que se engancha un instante y se suelta. Para humo.js: H.cable(p, n, { suena: q => chispazo(q) }) */
export function chispazo(p, v = 1) { if (!c) return null; const G = grupo(p, .6, 0, { vario: .4, ref: 2.4 }); capa(G, 'chispa', 3 * v, rnd(.8, 1.1)); capa(G, 'chasquido', .4 * v, rnd(1.1, 1.5)); if (FAM.arco) for (let i = 0, t = .01, n = 1 + Math.random() * 3 | 0; i < n; i++) { const d = rnd(.05, .2); capa(G, 'arco', .85 * v, rnd(.85, 1.2), { en: t, desde: rnd(.3, 2), entra: .003, dura: d }); t += d + rnd(.02, .1); } else trae('arco'); if (Math.random() < .5) capa(G, 'chispa', 1.4 * v, rnd(.9, 1.3), { en: rnd(.1, .3) }); cuenta.chispazo = (cuenta.chispazo || 0) + 1; return null; }
/** Arco eléctrico que no para: cable pelado, máquina abierta, soldadura. Devuelve { poner(p, v, r), fin() }, como seguir(). Mientras carga devuelve null */
export function arco() { if (!FAM.arco) { trae('arco'); return null; } return seguir('arco01', .35); }

/** Cepo ladra: garganta de altavoz roto y mandíbula de hierro. Recibe el suceso de fieras.js ({ p, v, n }); se enchufa con ponVoz(ladrido). n: cuántos lleva. Sube de tono y cada tercero es doble */
export function ladrido({ p = null, v = 1, n = 1 } = {}) {
  if (!c) return; const G = grupo(p, .75, 0, { vario: .4, ref: 3 }), sube = 1 + Math.min(.16, n * .02); cuenta.ladridos = (cuenta.ladridos || 0) + 1;
  for (const [en, w, r] of n % 3 === 0 ? [[0, 1, 1.04], [.21, .85, .95]] : [[0, 1, 1]]) { son('ladrido', { v: .55 * v * w, r: r * sube, var: .035, en, g: G }); capa(G, 'patada', .4 * v * w, .8, { en, corte: 500 }); capa(G, 'acero', .3 * v * w, rnd(1.1, 1.4), { en: en + .2 }); }      // el último toque es la mandíbula al cerrarse
  aparta(.4 * v);
}
/** Cinco ladridos calculados: un golpe de voz que sube y cae, resonando en una boca que se abre, dentro de un tubo de chapa y por un altavoz pobre */
function ladridos() {
  const sr = c.sampleRate; return [0, 1, 2, 3, 4].map(k => {
    const d = .27 + .02 * k, N = sr * d | 0, b = c.createBuffer(1, N, sr), a = b.getChannelData(0), F = [[520, 1050, 90], [1350, 1900, 150], [2700, 3000, 240]].map(f => ({ f, y1: 0, y2: 0 })), L = sr * (.0021 + .0002 * k) | 0, tubo = new Float32Array(L), f0 = 150 + 14 * k, alto = 390 + 22 * ((k * 3) % 5); let fase = 0, tos = 0, ret = 0, cada = 0, pico = 0;
    for (let i = 0; i < N; i++) {
      const u = i / N, boca = Math.sin(Math.PI * Math.min(1, u * 1.15)), h = f0 + (alto - f0) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, .55))), 1.3); if (i % 180 === 0) tos = (Math.random() * 2 - 1) * .05; fase += h * (1 + tos) / sr; const g = fase % 1, x = (1 - 2 * g) + .55 * (1 - 2 * ((fase / 2) % 1)) + (Math.random() * 2 - 1) * (.5 + 1.6 * Math.exp(-u * 16)); let y = 0;
      for (const [j, q] of F.entries()) { const w = 2 * Math.PI * (q.f[0] + (q.f[1] - q.f[0]) * boca) * (1 + .03 * (k - 2)) / sr, z = Math.exp(-Math.PI * q.f[2] / sr), o = x * (1 - z) * 2 + 2 * z * Math.cos(w) * q.y1 - z * z * q.y2; q.y2 = q.y1; q.y1 = o; y += o * [1, .8, .45][j]; }
      const t = tubo[i % L]; y += t * .5; tubo[i % L] = y; if (--cada <= 0) { ret = Math.round(Math.tanh(y * 1.6) * 40) / 40; cada = sr / 11025 | 0; } const e = Math.min(1, i / (sr * .006)) * Math.pow(1 - u, 1.1); a[i] = (ret * .8 + Math.tanh(y * 1.6) * .35) * e; pico = Math.max(pico, Math.abs(a[i]));
    } for (let i = 0; i < N; i++) a[i] *= .85 / pico; return b; });
}
/** Un foco que se enciende: relé, y un chispazo de la lámpara vieja. El zumbido lo pone quien lo llama */
export function foco(p) { if (!c) return null; const G = grupo(p, .6, 0, { vario: .3, ref: 3 }); capa(G, 'cargador_dentro', .8, rnd(.5, .58)); capa(G, 'chispa', .9, rnd(.7, .9), { en: .05 }); capa(G, 'acero', .25, .5); return null; }

// ---------------------------------------------------------------- golpes
/* Un golpe son capas: aire → chasquido grabado → cuerpo grabado → chapa calculada de esa zona → piezas sueltas → sala.
   Todas salen de un mismo punto: un solo altavoz con dirección por golpe, no uno por capa. */
const HUECO = .05; let tTiro = -9, tArr = -1, prep = null, cerrado = 0;
const mete = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** punto común de un golpe. Cada vez resalta u hunde una zona distinta del timbre */
export function grupo(p, eco = .4, en = 0, { vario = 1, ref = 0, sal: sl = null } = {}) {
  const e = c.createGain(), f = c.createBiquadFilter(), s = c.createGain(), q = p ? espacio(p) : null, d = p && oido.p ? Math.hypot(p.x - oido.p.x, p.y - oido.p.y, p.z - oido.p.z) : 0; f.type = 'peaking'; f.frequency.value = 320 * Math.pow(10, Math.random()); f.Q.value = .8; if (q && ref) q.refDistance = ref; f.gain.value = vario * rnd(4, 8) * (Math.random() < .5 ? -1 : 1); s.gain.value = eco / (1 + d * .09); const sal = sl || (c.currentTime === tArr ? grande : golpes); e.connect(f); if (q) f.connect(q).connect(sal); else f.connect(sal); f.connect(s).connect(sala);
  return { e, en, n: 0, fin() { if (q) { if (q._h) hr--; q._h = false; q.disconnect(); } e.disconnect(); f.disconnect(); s.disconnect(); } };
}
/** una capa grabada de esa familia. false si no hay ninguna muestra */
export function capa(G, fam, v, r = 1, { en = 0, corte = 0, var: va = .05, desde = 0, entra = 0, dura = 0 } = {}) { const l = FAM[fam]; if (!l) return false; const [n, gv, gr] = l[baraja('f' + fam, l.length)]; son(n, { v: v * gv, r: r * gr, var: va, corte, desde, entra, dura, en: G.en + en, g: G }); return true; }
/** casi silencio desde `a` hasta `b` (segundos desde ya). Si el golpe no llega, se abre solo */
function hueco(a, b) { const t = c.currentTime, g = mezcla.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.setValueAtTime(1, t + a); g.linearRampToValueAtTime(.05, t + a + .008); g.setValueAtTime(.05, t + b); g.linearRampToValueAtTime(1, t + b + .001); cerrado = t + b; }
/** se traga el sonido: dentro de `a` segundos, casi nada durante `d` */
export const traga = (a, d) => { if (c) hueco(a, a + d); };
/** mete una muestra calculada por otro módulo: nombre y variantes */
export const ponMuestra = (n, l) => { B[n] = l; };
function abre() { if (!cerrado) return; const t = c.currentTime; if (t < cerrado) { mezcla.gain.cancelScheduledValues(t); mezcla.gain.setValueAtTime(1, t); } cerrado = 0; }
/** ambiente y música se apartan para que el golpe quepa */
export function aparta(m, en = 0) { if (m <= 0) return; for (const g of [amb.gain, fondo.gain]) { const t = c.currentTime + en; g.cancelScheduledValues(t); g.setTargetAtTime(1 - .5 * Math.min(1, m), t, .01); g.setTargetAtTime(1, t + .25 + .2 * m, .25); } }
/** al arrancar una pieza se agacha TODO lo demás (voces, música, otros golpes) `seg` segundos: el hueco hace grande el golpe, no el volumen */
function agacha(en, seg) { const t = c.currentTime + en; for (const [g, v] of [[seco.gain, .85], [golpes.gain, .88]]) { g.cancelScheduledValues(t); g.setTargetAtTime(v * .16, t, .006); g.setTargetAtTime(v, t + seg, .11); } }
/** El aire que corta el golpe, justo cuando sale. con: puno, pie, hierro, viga, hoja · F: 1 un toque, de 1,2 a 2,2 cargado · T: segundos que tarda en llegar. Cargado, el aire se corta antes y deja un hueco de casi silencio */
export function silbido(con = 'puno', F = 1, T = con === 'puno' ? .062 : .08) {
  if (!c) return null; const gordo = F >= 1.15, t = c.currentTime, n = con === 'pie' ? 'a_pierna' : con === 'puno' ? 'a_mano' : 'a_hierro', b = B[n][0], d = gordo ? Math.max(.03, T - .045) : T; prep = { t, F, T }; const v = gordo ? .5 + .12 * F : .3, r = b.duration / d * rnd(.9, 1.1);
  if (!FAM.silbido || !capa(grupo(null, .1), 'silbido', v)) son(n, { v, r, var: 0, eco: .1 }); if (gordo) hueco(d, .19); return null;
}
/** Aire calculado: ruido que se afila hasta el final y se corta en seco. Tres de cada clase */
function silbidos() {
  const hace = (seg, f0, f1, q, hoja) => [0, 1, 2].map(k => { const n = c.sampleRate * seg | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); let l = 0, m = 0, l2 = 0, m2 = 0, pico = 0; for (let i = 0; i < n; i++) { const u = i / n, x = Math.random() * 2 - 1, f = f0 * (1 + .18 * (k - 1)) * Math.pow(f1 / f0, u * u), w = 2 * Math.sin(Math.PI * Math.min(.16, f / c.sampleRate)); l += w * m; m += w * (x - l - q * m); l2 += w * .55 * m2; m2 += w * .55 * (x - l2 - q * m2); const y = (m + .8 * m2 + hoja * (x - l) * u * .12) * Math.pow(Math.sin(Math.PI / 2 * Math.min(1, u * 1.12)), 2.2) * Math.min(1, (1 - u) * 9); a[i] = y; pico = Math.max(pico, Math.abs(y)); } for (let i = 0; i < n; i++) a[i] *= .8 / pico; return b; });
  return { a_mano: hace(.08, 380, 1900, .8, 0), a_pierna: hace(.11, 160, 900, .7, 0), a_hierro: hace(.11, 260, 1500, .45, 1) };
}
/** Se arranca una pieza: primero el toque, luego casi nada y entonces todo. Lo dispara son('m_desgarro') con volumen de .75 para arriba */
function arranque(p, v, r) {
  const t = c.currentTime; if (tArr === t) return null; const tiro = t - tTiro < .3, en = tiro ? 0 : HUECO; abre(); const T = grupo(p, .15); capa(T, 'chasquido', 1.1, 1, { corte: 7000 }); if (!tiro) { hueco(.008, HUECO - .001); agacha(HUECO, .28); tArr = t; }
  const G = grupo(p, 1.1, en); capa(G, 'serio', 1.2 * v, rnd(.62, .78)); capa(G, 'serio', .6 * v, rnd(.95, 1.15), { en: .012 }); capa(G, 'placa', 1.5 * v, rnd(.55, .68)); capa(G, 'placa', .9 * v, rnd(.8, 1), { en: rnd(.07, .12) }); capa(G, 'acero', .7 * v, rnd(.3, .42)); capa(G, 'acero', .6 * v, rnd(.5, .7), { en: rnd(.05, .09) }); capa(G, 'peso', .5 * v, rnd(.58, .7)); capa(G, 'rotura', 1 * v, rnd(.6, .8)); capa(G, 'chasquido', 1.5 * v, rnd(.65, .85)); capa(G, 'rotura', .5 * v, rnd(.9, 1.1), { en: rnd(.08, .13) }); aparta(1, en);
  // la cola: un grave que crece detrás, la chapa que sigue cediendo y lo que cae
  son('retumbo', { v: .6 * v, r: rnd(.78, .9), en, g: G }); son('m_desgarro', { v: .3 * v, r: r * rnd(.5, .6), en: en + rnd(.1, .16), g: G }); son('m_derrumbe', { v: .3 * v, r: rnd(.6, .72), en: en + rnd(.18, .26), g: G });
  cuenta.arranque = (cuenta.arranque || 0) + 1; responde(p, 1, en); if (capa(G, 'desgarro', v, r * rnd(.9, 1.1))) return null; return son('m_desgarro', { v: v * .4, r: r * .9, en, g: G });
}
/** lo que se desprende y rebota: más tarde y más flojo cada vez */
function sueltas(G, n, k) { for (let i = 0; i < n; i++) { const u = Math.pow((i + Math.random()) / n, 1.5), v = rnd(.1, .24) * k * (1 - .5 * u), en = .05 + u * .6; if (!FAM.suelta || Math.random() < .4) son(Math.random() < .7 ? 'm_tuerca' : 'm_lata', { v, r: rnd(.65, 1.25), en: G.en + en, g: G }); else capa(G, 'suelta', v * 1.3, rnd(.8, 1.2), { en }); } }

/** Golpe contra una máquina: peso, carcasa, chapa y todo lo que lleva suelto. f fuerza 0..1,6 · suelto 0..1 cuántas piezas bailan */
export function cacharro(p, f = 1, { suelto = .4, agudo = 'barra', eco = .45, r = 1 } = {}) {
  if (!c) return; const k = Math.min(1.6, f), t = c.currentTime, arr = t === tArr, m = mete(.7, 1.5, k), serio = mete(.75, 1.2, k), seca = serio > .4 ? .42 : 0, real = FAM.placa, kc = (arr ? k * .4 : k * (1 - .66 * serio)) * (real ? .4 : 1), G = grupo(p, eco * (.6 + .4 * k) + .35 * m, arr ? HUECO : 0), cu = baraja('cacharro', 5); if (!arr) abre();
  if (!arr) { capa(G, 'patada', .3 + .5 * k, rnd(.8, 1) * r); capa(G, 'chasquido', .35 + .6 * k, rnd(.65, .95), { corte: 4000 + 5000 * m }); } if (serio > .1 && !arr) { capa(G, 'serio', (.35 + .75 * m) * serio, rnd(.7, .95) * r); capa(G, 'acero', .5 * serio, rnd(.35, .6) * r); if (k > 1.1) capa(G, 'serio', .5 * m, rnd(.8, 1.05) * r, { en: rnd(.07, .13) }); if (k > .95) capa(G, 'peso', .5 * m, rnd(.85, 1) * r); responde(p, serio); }
  if (serio > .1) capa(G, 'placa', (.5 + .8 * serio + .2 * m) * (arr ? .6 : 1), rnd(.62, .85) * r); else capa(G, 'chapa', .3 + .6 * k, rnd(.75, 1.05) * r); if (m > .5 && !arr) { capa(G, 'bulto', .8 * m, rnd(.8, 1)); capa(G, 'placa', .7 * m, rnd(.85, 1.1), { en: rnd(.05, .12) }); }
  son(['m_carcasa', 'm_bidon', 'm_carcasa', 'm_plancha', 'm_bidon'][cu], { v: .72 * kc, r: rnd(.82, 1.1) * r * (arr ? .8 : 1), en: G.en, dura: seca, g: G }); son(['m_chapa', 'm_chapa', 'm_plancha', 'm_tubo', 'm_rejilla'][cu], { v: .42 * kc, r: rnd(.78, 1.15) * r, en: G.en + rnd(.004, .016), dura: seca, g: G }); if (agudo) son('m_' + agudo, { v: .3 * kc, r: rnd(.85, 1.15) * r, en: G.en + rnd(0, .01), dura: seca, g: G });
  sueltas(G, Math.round(suelto * 9 * k), k * (1 - .3 * serio)); if (k > 1.05) son('m_tornillos', { v: .28 * k, en: G.en + .08, g: G }); if (k > .8) capa(G, 'rotura', .4 * k, rnd(.7, .9)); if (k > .5 && !arr) aparta(k * .8);
}
/** Reparte n opciones como una baraja: salen todas antes de repetir, y nunca dos iguales seguidas. */
const mazos = {}; export function baraja(id, n) { let m = mazos[id]; if (!m?.length) { const u = mazos[id]?.u; m = mazos[id] = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - .5); if (n > 1 && m.at(-1) === u) m.reverse(); } const i = m.pop(); m.u = i; return i; }
// Cada zona del robot suena a lo que es. [sonido, volumen, tono, retraso]
const CUERPO = {
  torso: [[['m_carcasa', .9, 1], ['m_chapa', .5, 1, .008]], [['m_bidon', .95, 1], ['m_rejilla', .3, .8, .03]], [['m_plancha', .85, 1.05], ['m_lata', .35, .9, .02]], [['m_carcasa', .75, .8], ['m_viga', .4, 1, .006]], [['m_yunque', .6, .8], ['m_bidon', .6, .82, .01]], [['m_plancha', .6, 1.3], ['m_carcasa', .6, 1.15, .012], ['m_muelle', .22, .8, .05]]],
  cabeza: [[['m_cazo', .85, 1], ['m_lata', .45, .9, .01]], [['m_bidon', .7, 1.6], ['m_cazo', .4, 1.2, .015]], [['m_lata', .9, .8], ['m_engranaje', .3, .9, .02]], [['m_chapa', .6, 1.5], ['m_cazo', .55, .75]], [['m_yunque', .5, 1.3], ['m_muelle', .35, 1.3, .04]]],
  brazo: [[['m_tubo', .9, 1], ['m_viga', .3, 1.1, .01]], [['m_viga', .65, 1.05], ['m_tuerca', .3, .8, .05]], [['m_carcasa', .6, 1.3], ['m_barra', .35, .8, .01]], [['m_tubo', .7, .8], ['m_muelle', .35, 1.1, .03]], [['m_yunque', .65, 1.1], ['m_cadena', .3, 1.1, .05]]],
  pierna: [[['m_tubo', .85, .75], ['m_yunque', .4, .9]], [['m_carcasa', .7, 1.2], ['m_muelle', .45, .85, .03]], [['m_viga', .6, .8], ['m_chapa', .4, 1.3, .012]], [['m_bidon', .6, 1.25], ['m_barra', .4, .6, .01]], [['m_yunque', .75, .75], ['m_rejilla', .35, 1, .04]]],
  joroba: [[['m_bidon', 1, .8], ['m_presion', .3, 1.2, .04]], [['m_plancha', .8, .9], ['m_engranaje', .35, .8, .02]], [['m_bidon', .8, 1.1], ['chispas1', .3, 1, .03]]]
};
// Y lo que golpea también se oye
const CON = {
  hierro: [[['m_barra', .7, .8], ['m_yunque', .5, 1]], [['m_yunque', .8, .9], ['m_barra', .4, 1.05, .008]], [['choque', .45, 1], ['m_barra', .55, .65]], [['m_engranaje', .45, .8], ['m_yunque', .6, 1.15]]],
  viga: [[['m_viga', .75, .8], ['golpeSeco', .6, .6]], [['m_tubo', .8, .65], ['m_cadena', .35, 1, .04]], [['m_viga', .6, 1.05], ['m_traqueteo', .4, 1, .03]]],
  hoja: [[['cuchillo2', .55, 1], ['m_barra', .45, 1.5]], [['cuchillo2', .5, .85], ['m_chirrido', .4, 1.4]], [['desenvainar', .45, 1.3], ['m_cazo', .4, 1.5]]],
  bala: [[['balaMetal1', .8, 1], ['m_cazo', .3, 1.3]], [['balaMetal2', .8, 1], ['m_tuerca', .22, 1, .06]], [['balaMetal1', .75, .85], ['m_yunque', .35, 1.5]], [['balaMetal2', .75, 1.15], ['m_lata', .35, 1.2, .01]], [['balaMetal1', .7, 1.1], ['m_tubo', .3, 1.6]]]
};
/** Un golpe concreto en un sitio concreto. zona, con qué, f fuerza 0..1,6, roto 0..1, tono propio de cada robot, abierta: esa pieza ya no tiene chapa */
export function golpeMetal(p, { zona = 'torso', con = 'puno', f = .7, roto = 0, tono = 1, abierta = false } = {}) {
  if (!c) return; const t = c.currentTime, bala = con === 'bala', z = zona.replace(/[DI]$/, '').replace(/rodilla|cadera/, 'pierna'), Z = CUERPO[z] || CUERPO.torso, H = CON[con], F = !bala && prep && t - prep.t < .3 ? prep.F : 1, arr = t === tArr; if (!bala) { abre(); prep = null; }
  // m: de 0, un toque, a 1, el golpe cargado a tope. Lo da la carga; sin ella, solo un golpe muy fuerte se acerca
  const m = bala ? 0 : Math.max(F >= 1.15 ? .62 + .38 * mete(1.15, 2.1, F) : 0, .55 * mete(.95, 1.45, f)), k = Math.min(1, f), G = grupo(p, bala ? .4 : .13 + .6 * m, arr ? HUECO : 0), en = G.en, mano = con === 'puno' || con === 'pie', q = rnd(-.28, .28);      // q reparte entre carne y chapa
  if (!bala && !arr) {
    capa(G, 'chasquido', (1.25 + .5 * k + .35 * m) * (1 + q * .4), rnd(.75, 1.35) - .15 * m, { corte: 5000 + 3000 * k + 6000 * m });
    if (mano) capa(G, con === 'pie' ? 'patada' : 'puno', (con === 'pie' ? .75 : .52) + .2 * k + .3 * m + q * .6, rnd(.8, 1.2) - .14 * m, { corte: rnd(700, 5000) + 2500 * k }); else if (con !== 'hoja') capa(G, 'patada', .25 + .2 * k + .5 * m, rnd(.9, 1.15) - .15 * m);
    if (m > .3) { capa(G, 'placa', .55 + .85 * m, rnd(.62, .84)); capa(G, 'serio', .25 + .65 * m, rnd(.78, 1.08) * (con === 'pie' ? .86 : 1)); capa(G, 'acero', .25 + .45 * m, rnd(.34, .6)); responde(p, m); capa(G, 'peso', .1 + .45 * m, rnd(.9, 1.05)); capa(G, 'rotura', .3 + .7 * m, rnd(.8, 1.1)); if (mano) capa(G, 'patada', .5 * m, rnd(.66, .76), { en: .006 }); }
  }
  const kz = bala ? .55 : (.44 + .2 * k + .38 * m) * (1 - q) * (arr ? .6 : 1), real = capa(G, 'chapa:' + z, kz * 1.1, tono * rnd(.92, 1.08)) || capa(G, 'chapa', kz * 1.1, tono * rnd(.85, 1.15)), kc = kz * (real ? .42 : 1) * (1 - .62 * mete(.3, .75, m));
  for (const [n, v, r, e = 0] of Z[baraja('z' + z, Z.length)]) son(n, { v: v * kc, r: r * tono * (abierta ? .88 : 1) * (1 - .08 * m) * rnd(.87, 1.15), en: en + e, dura: m > .3 ? .34 : 0, g: G }); if (H) for (const [n, v, r, e = 0] of H[baraja('h' + con, H.length)]) son(n, { v: v * (bala ? 1 : .5 + .25 * k), r: r * rnd(.93, 1.07), en: en + e, g: G });
  // lo que se queda sonando: más cuanto más roto está, y distinto cada vez
  const cola = Math.random(); if (cola < .3 + roto) son('m_traqueteo', { v: (.16 + .3 * roto) * kz, r: rnd(.8, 1.15) * tono, en: en + rnd(.05, .1), g: G }); else if (cola < .6 + roto * .5) son('m_rejilla', { v: .22 * kz, r: rnd(.7, 1.2), en: en + rnd(.04, .1), g: G });
  if (abierta) { son('m_lata', { v: .4 * kz, r: rnd(.6, .8), en: en + .02, g: G }); if (Math.random() < .5) son('chispas1', { v: .25, r: rnd(1.1, 1.6), en: en + .03, g: G }); }
  if (!bala) { const n = baraja('peso', 4), w = .1 + .3 * m; if (m > .1) { if (n === 0) son('m_chirrido', { v: w, r: rnd(.7, .95), en: en + .09, g: G }); else if (n === 1) son('m_muelle', { v: w * 1.1, r: rnd(.7, 1.1), en: en + .06, g: G }); else if (n === 2) son('m_tornillos', { v: w, en: en + .1, g: G }); else son('m_presion', { v: w * .9, r: rnd(.9, 1.3), en: en + .08, g: G }); } sueltas(G, Math.round(roto * 2 + 5 * m * Math.random() + (Math.random() < .25 ? 1 : 0)), .5 + .6 * m); aparta(m, en); }
  if (bala && Math.random() < .3) rebote(p);      // rebote que se va silbando
}
export function pitido(f0, f1, d, v = .1, tipo = 'square', eco = .2, p = null) { if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); if (p) { const q = espacio(p); g.connect(q).connect(seco); o.onended = () => { if (q._h) hr--; q.disconnect(); }; } else g.connect(seco); const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(sala); o.start(); o.stop(t + d); }
export function ruido(d, f, v = .2, q = 1, eco = .3) { if (!c) return; const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4); const s = c.createBufferSource(); s.buffer = b; const l = c.createBiquadFilter(); l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; const g = c.createGain(); g.gain.value = v; s.connect(l).connect(g); g.connect(seco); const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(sala); s.start(); }
/** Voz por un altavoz de máquina. persona 0..1: cuánto se oye a quien va dentro. */
export function hablar(id, p, { v = 1, persona = 0, r = 1, grave = false } = {}) {
  const b = B[id]; if (!c || !b) return null; cuenta[id] = (cuenta[id] || 0) + 1; const s = c.createBufferSource(), q = espacio(p), t = c.currentTime; s.buffer = b; s.playbackRate.value = r; const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), w = c.createWaveShaper(), gr = c.createGain(), gl = c.createGain(), an = c.createGain(), o = c.createOscillator(), og = c.createGain(); f1.type = 'highpass'; f1.frequency.value = 420; f2.type = 'lowpass'; f2.frequency.value = 3100; const cu = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 4.5); } w.curve = cu;
  // El Rey no suena a altavoz de almacén: se le deja el grave, casi sin rasgar, y la sala le contesta más
  let gr0 = null; if (grave) { f1.frequency.value = 150; f2.frequency.value = 2700; for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 2.6); w.curve = cu; gr0 = c.createBiquadFilter(); gr0.type = 'lowshelf'; gr0.frequency.value = 130; gr0.gain.value = 4; }
  an.gain.value = grave ? .86 : .72; o.frequency.value = grave ? 31 : 47; og.gain.value = grave ? .14 : .28; o.connect(og).connect(an.gain); gr.gain.value = v * (grave ? .42 : .75 - .4 * persona); gl.gain.value = v * (grave ? .8 : .12 + 1.05 * persona); s.connect(f1).connect(f2).connect(w).connect(an).connect(gr).connect(q); if (gr0) s.connect(gr0).connect(gl).connect(q); else s.connect(gl).connect(q); q.connect(seco); const e = c.createGain(); e.gain.value = grave ? .75 : .4; gr.connect(e); gl.connect(e); e.connect(sala); s.start(); o.start(); s.onended = () => { o.stop(); if (q._h) hr--; q.disconnect(); }; return { t0: t, d: b.duration / r, mover(x) { q.positionX.value = x.x; q.positionY.value = x.y; q.positionZ.value = x.z; }, cortar() { try { gr.gain.setTargetAtTime(0, c.currentTime, .02); gl.gain.setTargetAtTime(0, c.currentTime, .02); s.stop(c.currentTime + .1); } catch { /* ya acabó */ } } };
}
function ambiente() {
  const g = c.createGain(); g.gain.value = .045; g.connect(amb); for (const [f, v] of [[50, 1], [100, .5], [150, .12]]) { const o = c.createOscillator(), h = c.createGain(); o.frequency.value = f; h.gain.value = v; o.connect(h).connect(g); o.start(); }
  const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .02; d[i] = y * 3; } const s = c.createBufferSource(); s.buffer = b; s.loop = true; const a = c.createGain(); a.gain.value = .06; s.connect(a).connect(amb); s.start();
  const pez = { x: 4.66, y: 1.2, z: -1.95 }, bur = () => { pitido(260 + Math.random() * 420, 620 + Math.random() * 500, .05, .012, 'sine', .5, pez); setTimeout(bur, 90 + Math.random() * 380); }; bur();
}
