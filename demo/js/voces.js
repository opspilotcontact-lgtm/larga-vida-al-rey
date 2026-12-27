// Quién habla por el altavoz del R-7: la máquina, su jefe (El Rey) o la persona que va dentro. El guion está en assets/voz/frases.json; sin audios, quedan los subtítulos.
import { ctx, son, hablar, pitido, ruido, cargarVoz, soltarVoz, baraja } from './sonido.js';
const DIR = 'assets/voz/', FINAL = { muere: 1, joroba: 1, cable: 1, turno: 1 };
// [probabilidad, segundos entre dos del mismo momento]: el daño llega a cada bala y El Rey no puede comentarlas todas
const FILTRO = { dano: [.34, 8], falla: [.6, 7], pega: [.85, 5], arrastra: [.8, 8], calma: [.55, 15], resbala: [1, 6], cae: [1, 4], forcejeo: [.8, 6] };
const PAUSA = 2.2;
// Cuántas frases de cada momento lleva un robot encima. Se reparten como cartas: las menos oídas primero, y el siguiente robot recibe otras.
const MANO = { dano: 6, pega: 5, falla: 5, calma: 6, arrastra: 4, forcejeo: 3 }, GENTE = ['madre', 'tendero', 'chico', 'abuela'];
const volumen = () => { try { const v = parseFloat(localStorage.getItem('demo.vol.voces')); return v >= 0 ? v : 1; } catch { return 1; } };      // el ajuste «Voces» del menú, leído en cada frase
const lee = () => { try { return JSON.parse(localStorage.getItem('a2030-voz') || '{}'); } catch { return {}; } }, guarda = o => { try { localStorage.setItem('a2030-voz', JSON.stringify(o)); } catch { /* sin sitio */ } };

export function voces(subtitulo) {
  let frases = null, lista = {}, act = null, libre = 0, t = 0, reloj = null, antes = 0, tAhogo = 0, ahogoP = null, ultima = null, pide = null;
  const dichas = lee(), repartidas = {}, dadas = new Set(), cuando = {}; let robot = null, anterior = [];
  const V = { quien: null, nacer, cargar, decir, paso, limpiar, get hablando() { return !!act; }, get frase() { return act?.fr.id ?? null; } };
  const texto = r => r.t ?? r.di.replace(/\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim();

  /** Después de iniciar() de sonido.js: sin contexto de audio solo entran los subtítulos (se puede volver a llamar). */
  async function cargar() {
    pide ??= Promise.all(['frases.json', 'lista.json'].map(f => fetch(DIR + f).then(r => r.ok ? r.json() : null).catch(() => null))); const [g, l] = await pide;
    if (g && !frases) { for (const f of g.frases) for (const r of f.r) r.txt = texto(r); frases = g.frases; if (robot) nacer(robot); } if (!l || !ctx()) return !!frases;
    lista = l; if (robot) await trae(robot); return !!frases;
  }
  const clave = (fr, n, R) => fr.id + '_' + n + (fr.r[n].q === 'persona' ? '_' + (fr.p || R.dentro) : '');
  /** los audios de este robot y de nadie más: así caben cientos de frases sin llenar la memoria */
  async function trae(R) {
    if (!ctx() || !R.mazo) return; const k = R.mazo.flatMap(f => f.r.map((_, n) => clave(f, n, R))), de = new Set(k); for (const id in lista) if (lista[id].ya && !de.has(id)) { soltarVoz(id); lista[id].ya = false; }
    let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < k.length) { const id = k[i++], l = lista[id]; if (l && !l.ya && await cargarVoz(id, DIR + l.f)) l.ya = true; } }));
  }
  /** Reparte a un robot nuevo su carácter: quién va dentro, su tono de altavoz y las frases que lleva. */
  function nacer(R) {
    const previo = new Set((robot?.mazo || anterior).map(f => f.id)); robot = R; R.mazo = null; R.dentro = GENTE[baraja('gente', GENTE.length)]; R.tonoVoz = .93 + Math.random() * .13; if (!frases) return; const M = new Set(), momentos = new Set(frases.flatMap(f => f.m));
    const peso = f => (dichas[f.id] || 0) * 2 + (repartidas[f.id] || 0) + (previo.has(f.id) ? 1e3 : 0) + Math.random() * .6;
    for (const m of momentos) for (const de of R.habitado ? ['v', 'h'] : ['v']) { let c = frases.filter(f => f.m.includes(m) && (f.de === de || de === 'v' && f.de === 'a') && (!f.p || f.p === R.dentro)); if (de === 'h') c.sort((a, b) => peso(a) - !!a.p * .8 - peso(b) + !!b.p * .8); else c.sort((a, b) => peso(a) - peso(b)); c = c.slice(0, Math.max(1, Math.min(MANO[m] || 3, c.length >> 1))).filter(f => !previo.has(f.id)); for (const f of c) M.add(f); }
    R.mazo = anterior = [...M]; for (const f of R.mazo) repartidas[f.id] = (repartidas[f.id] || 0) + 1; trae(R);
  }
  /** El tiempo es el del audio, no el del juego: a cámara lenta la voz sigue a su ritmo. */
  function tictac() { const c = ctx(), a = c?.state === 'running', n = a ? c.currentTime : performance.now() / 1000; if (reloj === a) t += Math.max(0, n - antes); reloj = a; antes = n; }

  function suena() {
    const { fr, n, R } = act, r = fr.r[n], id = clave(fr, n, R), l = lista[id]?.ya ? lista[id] : null, ult = n === fr.r.length - 1; act.h?.cortar();
    act.h = l ? hablar(id, act.p = R.pecho(act.p), { persona: l.persona, v: (l.v ?? 1) * volumen(), grave: r.q === 'rey', r: r.q === 'maquina' ? R.tonoVoz || 1 : .985 + Math.random() * .03 }) : null;
    let d = act.h?.d; if (!d) { d = .4 + r.txt.length * .068; for (const m of r.di.matchAll(/[{ ](?:aire=|suelta=)?(\.\d+)(?=[ }])/g)) d += +m[1]; }
    act.fin = t + d; act.sig = null; V.quien = r.q; subtitulo(r.txt, d + (ult ? .5 : .1), r.q);
  }
  /** El altavoz se queda sin corriente a media palabra. */
  function chasca(q) { pitido(240, 38, .2, .07, 'square', .3, q); son('chispas1', { v: .18, p: q, r: 1.3 }); }
  function calla(corta) { if (!act) return; if (corta) { act.h?.cortar(); if (act.fin != null) subtitulo('', 0, null); } act = null; V.quien = null; }
  /** Lo único que delata a quien va amordazado: dos sílabas sin boca, o un golpe desde dentro. */
  function ahogo(R) { const q = R.pecho(); if (Math.random() < .6) { pitido(118, 92, .2, Math.max(1e-4, .11 * volumen()), 'sawtooth', .25, q); tAhogo = t + .27; ahogoP = q; } else son('golpeSeco', { v: .4, r: .6, p: q, corte: 260 }); libre = Math.max(libre, t + 1.2); }

  function elige(R, m, primera) {
    let c = (R.mazo || frases).filter(f => f.m.includes(m)); const dentro = R.habitado && R.mordaza, mia = f => f.r.every(r => r.q === 'maquina');
    if (!dentro) c = c.filter(f => f.de !== 'h');
    else {      // cuanto más le falta, más habla la persona; al final, solo ella
      let n = 0; for (const k in R.sin) n += !!R.sin[k]; const solo = n >= 4 || FINAL[m] || primera, h = c.filter(f => f.de !== 'v'), v = c.filter(f => f.de === 'v' && mia(f)); c = h.length && (solo || m === 'rendido' || m === 'caes' || !v.length || Math.random() < [.4, .45, .65, .8][n]) ? h : FINAL[m] ? h : v;
      if (n >= 4 && m !== 'rendido') { const s = c.filter(f => !f.r.some(r => r.q === 'maquina')); if (s.length) c = s; } if (primera) { const s = c.filter(f => f.cuerpo); if (s.length) c = s; }
    }
    { const s = c.filter(f => !dadas.has(f.id)); if (s.length) c = s; else if (!FINAL[m] && m !== 'rendido') return null; } if (!c.length) return null;      // en una pelea no se repite ni una: antes callado
    const min = Math.min(...c.map(f => dichas[f.id] || 0)); let b = c.filter(f => (dichas[f.id] || 0) === min); if (b.length > 1) b = b.filter(f => f.id !== ultima); return b[Math.random() * b.length | 0];
  }

  /** Devuelve true si va a sonar algo. */
  function decir(R, m, { urge = false, primera = false } = {}) {
    if (!frases) return false; tictac(); if (m === 'caes') urge = true; if (m === 'muere' && R.final === 'turno') m = 'turno'; const fin = !!FINAL[m]; if (R.apagado && !fin) return false;
    if (act && (!urge || act.final || ((act.primera || V.quien === 'persona') && !fin && m !== 'caes'))) return false;      // la primera frase de la persona no la tapa nadie, salvo que muera uno de los dos
    if (!urge) { if (t < libre) return false; const f = FILTRO[m]; if (f && ((cuando[m] ?? -99) + f[1] > t || Math.random() > f[0])) return false; }
    if (R.habitado && !R.mordaza && m !== 'caes' && (fin || Math.random() < .35)) { ahogo(R); if (!fin) { cuando[m] = t; return true; } }
    const fr = elige(R, m, primera); if (!fr) { if (fin) calla(true); return false; }
    calla(true); dichas[fr.id] = (dichas[fr.id] || 0) + 1; guarda(dichas); dadas.add(ultima = fr.id); cuando[m] = t; act = { R, fr, n: 0, h: null, p: R.pecho(), fin: null, sig: t, final: fin, primera };
    if (primera) { const q = act.p; son('chispas1', { v: .55, p: q, r: .8 }); son('m_tuerca', { v: .4, p: q }); pitido(1400, 90, .09, .09, 'square', .3, q); ruido(.55, 1700, .07, .7, .3); act.sig = t + .55; } else suena();
    return true;
  }

  function paso(dt, R) {
    tictac(); if (tAhogo && t >= tAhogo) { tAhogo = 0; pitido(104, 78, .26, Math.max(1e-4, .1 * volumen()), 'sawtooth', .25, ahogoP); } if (!act) return;
    const A = act.R; if (A.apagado && (!act.final || A.tApaga > 4.6)) { chasca(A.pecho(act.p)); calla(true); libre = t + PAUSA; return; }
    if (act.sig != null) { if (t >= act.sig) suena(); return; }
    if (act.h) act.h.mover(act.p = A.pecho(act.p)); const r = act.fr.r[act.n], s = act.fr.r[act.n + 1];
    if (t < act.fin - (s?.pisa || 0)) return; if (r.corte && !s) chasca(A.pecho(act.p));
    if (!s) { calla(false); libre = t + PAUSA; return; }
    const hueco = s.pisa ? 0 : r.q === 'rey' || s.q === 'rey' ? .32 : .06; act.n++; if (!s.pisa) act.h = null; if (hueco > .1) V.quien = null; act.sig = t + hueco; if (!hueco) suena();
  }
  /** Pelea nueva: calla y vuelve a permitir los diálogos. Las cuentas siguen, para que salga antes lo que aún no se ha oído. */
  function limpiar() { calla(true); dadas.clear(); for (const k in cuando) delete cuando[k]; tictac(); cuando.calma = t - 9; libre = t; tAhogo = 0; }
  return V;
}
