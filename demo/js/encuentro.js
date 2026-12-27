// Lo que saben los demás. Cadena de aviso: duda → te busca → avisa → llegan. Siempre hay un rato para cortarla y siempre se oye.
// Nadie lee tu sitio de la nada: cada R-7 va a donde te vio, te oyó o le dijeron por última vez. Todo se olvida al acabar la pelea; aprender de ti a fondo es cosa de El Rey.
import * as THREE from 'three';
import { son, cacharro } from './sonido.js';
import { tapado } from './fieras.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, _a = new V3(), _b = new V3();

/* aviso: segundos para cortarla · cupo: cuántos llegan como mucho · dice: cada cuánto se renueva tu sitio mientras te señalan · ve, agachado, luz: a qué distancia te ve un R-7 de pie, agachado o dentro del haz
   registra: cuánto te busca · mira: cuánto ve de más quien ya te perdió una vez · respiro: segundos sin que nadie nuevo se entere tras una pelea
   activos: cuántos pueden pelear a la vez; el que sobra avisa o hace corro · hueco: lo que tarda en pegar otro cuando acaba uno, por carácter · turno: lo que espera al que le toca si no pega · vista: a cuántos radianes de tu mirada cuenta como verlo · tras: lo que aguanta detrás de ti antes de avisar · avisa: lo que hay entre ese aviso y el golpe */
export const CADENA = { aviso: 2, cupo: 2, dice: 1, ve: 6.2, agachado: 2.6, luz: 12, registra: [8, 12], mira: 1.25, respiro: 14, activos: 2, hueco: { torpe: [1, 1.6], normal: [.65, 1.15], duro: [.2, .45] }, turno: 4.5, vista: .82, tras: 1.5, avisa: 1.15 };
/* taller: devolver una pieza a quien sigue en pie. alcance: a cuántos metros la recoge · vuelta: segundos por vuelta de tornillo, y son tres · entre: segundos de un arreglo a otro · max: arreglos por pelea */
export const TALLER = { alcance: 8, vuelta: .8, propia: 1, entre: 9, max: 5 };

export function encuentro(J, { cols, sitio, F = null, suena = null, dice = null }) {
  const E = {
    J, cols, dato: null, aviso: null, quien: null, llegados: 0, log: [], t: 0, tRespiro: 0, sordos: 0, act: [], turno: null, tHueco: 0, ultimo: null, flanco: null, cola: 0, pareja: false, tiros: 0, robots: () => J.robots,
    anota(q, M, mas) { E.log.push([+E.t.toFixed(2), q, M ? M.QUIEN || 'r7' : 'todos', mas].filter(x => x != null)); if (E.log.length > 400) E.log.shift(); E.alPasar?.(q, M); },
    limpiar() { Object.assign(E, { dato: null, aviso: null, quien: null, llegados: 0, t: 0, tRespiro: 0, sordos: 0, act: [], turno: null, tHueco: 0, ultimo: null, flanco: null, cola: 0, tiros: J.disparos || 0 }); E.log.length = 0; for (const r of J.robots || []) { r.tDe = r.tVe = r.avisoT = r.removido = 0; r.espera = null; r.taller = null; r.arreglos = 0; r.tArregla = 0; } },
    /** ¿queda alguien a quien avisar? Dormidos hasta el cupo, o despiertos que no saben dónde estás */
    oyentes: M => J.robots.filter(r => r !== M && r.vivo && (r.est === 'colgado' ? E.llegados < CADENA.cupo : r.m ? r.m.e !== 'pelea' : r.f && !['ladra', 'acude', 'foco', 'caza', 'baja'].includes(r.f.e))),
    /** empieza a avisar: desde aquí tienes CADENA.aviso segundos */
    empieza(M) { if (E.aviso && E.aviso.M !== M) return false; if (!E.aviso) { E.aviso = { M, t: 0, dado: false, tD: 0 }; E.anota('avisa', M); } return true; },
    corta(M, por = 'golpe') { const a = E.aviso; if (!a || a.M !== M) return false; E.aviso = null; E.anota(a.dado ? 'calla' : 'cortada', M, por); if (!a.dado) { dice?.('cortada', M); E.sordos = 3.5; for (const r of J.robots) if (r.est === 'colgado') r.tLlega = r.removido = 0; } return !a.dado; },      // cortada es cortada: el tiro que la corta tampoco despierta a nadie
    /** tu sitio, para todos */
    di(p, M) { E.dato = { p: p.clone().setY(0), t: E.t, M }; for (const r of J.robots) if (r !== M && r.vivo) { if (r.m && r.est !== 'colgado') { r.m.p.copy(E.dato.p); r.m.t = 0; if (r.m.e !== 'pelea') { r.m.e = 'acude'; r.m.tE = 0; } } else if (r.QUIEN === 'podenco' && r !== M && !r.sorda) r.f.pista = { p: E.dato.p.clone(), t: r.t, peso: 2, d: 1 }; else if (r.QUIEN === 'farolero') (r.f.visto ||= new V3()).copy(E.dato.p), r.f.sabe = Math.max(r.f.sabe, .5); } },
    suma(dt, M, p) {
      const a = E.aviso; if (!a || a.M !== M) return 0; a.t += dt; if (!a.dado && a.t >= CADENA.aviso) { a.dado = true; a.tD = 0; E.anota('avisado', M); E.llama(M); } if (a.dado && (a.tD -= dt) <= 0) { a.tD = CADENA.dice; E.di(p, M); } return a.t; },
    /** despierta a los que duermen, de uno en uno: se les oye antes de verlos y salen de donde ya estaban colgados */
    llama(M) { const d = J.robots.filter(r => r.est === 'colgado' && r.vivo).sort((a, b) => a.P.distanceTo(J.pos) - b.P.distanceTo(J.pos)); const caben = Math.max(0, Math.min(CADENA.cupo - E.llegados, CADENA.activos - E.act.length)); E.cola = Math.max(0, Math.min(d.length, CADENA.cupo - E.llegados) - caben); d.slice(0, caben).forEach((r, i) => { E.llegados++; r.tLlega = .5 + i * 1.8; const p = r.P.clone().setY(1.8); son('m_cadena', { v: .55, p, r: .7, en: .1 + i * 1.8 }); son('m_carga', { v: .45, p, r: .6, en: .25 + i * 1.8 }); }); void M; },
    // ---- turnos. Uno pega y los demás buscan sitio donde los veas. El turno se pide, no se roba: nadie empieza un golpe sin él
    /** ¿está peleando contigo de cerca? El que ladra o ilumina avisa, no cuenta */
    pelea1: r => r.vivo && !r.taller && (r.m ? r.m.e === 'pelea' && !r.enSuelo : !!r.f && !r.enSuelo && /acude|aparta|foco|baja|pelea/.test(r.f.e)),
    /** lo que hay entre tu mirada y él, en radianes con signo: + a tu derecha */
    angulo: r => ang(J.yaw - Math.atan2(-(r.P.x - J.pos.x), -(r.P.z - J.pos.z))),
    /** ¿puede empezar un golpe ahora? */
    toca(M) { if (!J.vivo) return false; const T = E.turno; return T?.M === M && E.tHueco <= 0 && (Math.abs(E.angulo(M)) < CADENA.vista + .15 || M.avisoT > CADENA.avisa); },
    fin(por) { const T = E.turno; if (!T) return; E.ultimo = T.M; E.turno = null; const h = CADENA.hueco[T.M.caracter] || CADENA.hueco.normal; E.tHueco = E.act.length > 1 ? por === 'pasa' ? .1 : rnd(...h) : 0; },
    turnos(dt) {
      E.tHueco -= dt; const P = J.robots.filter(E.pelea1).sort((a, b) => !!a.lejos - !!b.lejos || a.P.distanceTo(J.pos) - b.P.distanceTo(J.pos)); E.act = E.act.filter(r => P.includes(r)); for (const r of P) if (!E.act.includes(r) && E.act.length < CADENA.activos) E.act.push(r); const pega = J.robots.find(r => r.vivo && (r.ataque || r.agarra)), T = E.turno;
      if (T) { T.t += dt; if (pega === T.M) { T.pega = true; T.q = 0; } else if (T.pega) T.q += dt; if (T.pega && T.q > .3) E.fin('pega'); else if (!E.act.includes(T.M) || T.M.aturdido > .2 || T.M.arrod > .2 || !T.pega && T.t > CADENA.turno) E.fin('pasa'); }
      if (!E.turno && pega && E.act.includes(pega)) E.turno = { M: pega, t: 0, q: 0, pega: true }; else if (!E.turno && E.act.length && !pega && E.tHueco <= 0 && E.act.some(r => !(r.aturdido > .2 || r.arrod > .2))) { const nota = r => Math.min(4, r.P.distanceTo(J.pos)) * .5 + (r === E.ultimo ? 1.6 : 0) + (Math.abs(E.angulo(r)) > CADENA.vista ? 1.2 : 0) + (r.aturdido > .2 || r.arrod > .2 ? 4 : 0) + (r.lejos ? .6 : 0) + Math.random() * .5; const M = E.act.slice().sort((a, b) => nota(a) - nota(b))[0]; E.turno = { M, t: 0, q: 0, pega: false }; if (E.act.length > 1) E.anota('turno', M); }
      // por la espalda se avisa: se le oye armarse por ese lado y su ojo te tiñe el borde de la vista. Hasta entonces, no pega
      E.flanco = null; for (const r of J.robots) { if (!E.act.includes(r) || !J.vivo) { r.tVe = r.avisoT = 0; continue; } const a = E.angulo(r), d = r.P.distanceTo(J.pos); if (Math.abs(a) < CADENA.vista + .1) { r.tVe = r.avisoT = 0; continue; } r.tVe = (r.tVe || 0) + dt; if (r.avisoT > 0) r.avisoT += dt; else if (E.turno?.M === r && r.tVe > CADENA.tras && d < 3.2) { r.avisoT = .001; E.anota('detras', r); const p = r.P.clone().setY(1.4); son('m_carga', { v: .85, p, r: .8 }); son('m_yunque', { v: .6, p, en: .12 }); son('m_servo', { v: .5, p, r: .7, en: .3 }); if (!r.f) r.gesto = { n: 'ruge', t: 0, z: 'torso' }; } if (d < 4.5 && (!E.flanco || r.avisoT > 0)) E.flanco = { M: r, a, k: r.avisoT > 0 ? 1 : .35 * C(r.tVe * 2, 0, 1) }; }
    },
    /** sitio para el que no pega: a un lado de tu vista, por donde ya está, y con el que pega al otro */
    lugar(R, f, lejos = 2.35) { const y = Math.atan2(-Math.sin(J.yaw), -Math.cos(J.yaw)), af = f ? Math.atan2(f.P.x - J.pos.x, f.P.z - J.pos.z) : y, mio = Math.atan2(R.P.x - J.pos.x, R.P.z - J.pos.z); let m = null, n0 = 1e9; for (const s of [-1.15, -.85, -.6, .6, .85, 1.15]) for (const l of [lejos, lejos + .5, lejos - .45]) { const a = af + s, x = J.pos.x + Math.sin(a) * l, z = J.pos.z + Math.cos(a) * l; if (cols.some(c => !c.soloJ && x > c.min[0] - .34 && x < c.max[0] + .34 && z > c.min[2] - .34 && z < c.max[2] + .34)) continue; const n = Math.abs(ang(a - y)) * 1.5 + Math.abs(ang(a - mio)) + Math.abs(l - lejos) + (tapado(_a.set(x, 1.4, z), _b.set(J.pos.x, 1.4, J.pos.z), cols) ? 3 : 0); if (n < n0) { n0 = n; m = { x, z }; } } return m; },
    /** dos cuerpos no caben en el mismo sitio */
    separa() { const L = J.robots.filter(r => r.mueve && !r.lejos && r.est !== 'colgado' && !r.enSuelo); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], x = b.P.x - a.P.x, z = b.P.z - a.P.z, d = hyp(x, z) || .01, m = .82 - d; if (m <= 0 || a.taller?.a === b || b.taller?.a === a) continue; const k = m * .5 / d; a.mueve(-x * k, -z * k); b.mueve(x * k, z * k); } },

    // ---- el taller: recoger lo arrancado y ponérselo a quien le falte. Sirve para cualquiera que tenga dónde llevarla
    /** qué pieza y a quién. Primero los demás; él, si nadie la necesita */
    encargo(M) { if (!F || M.nBrazos === 0 || (M.arreglos || 0) >= TALLER.max || (M.tArregla || 0) > E.t) return null; let m = null, n0 = 1e9; for (const c of F.caidas) { if (!/^(brazo|rodilla|cadera)$/.test(c.clase) || c.reservada || c.util?.gastado || c.util?.perdida || (c.roscas || 0) > 1 || c.t < .6 || c.clase === 'cadera' && !c.o.getObjectByName('rodillaD') && !c.o.getObjectByName('rodillaI')) continue; const d = c.o.getWorldPosition(_a).distanceTo(M.P); if (d > TALLER.alcance) continue; for (const a of J.robots) { if (!a.vivo || !a.huecos?.length || a.enSuelo && a !== M && a.nBrazos === 0) continue; for (const z of a.huecos) { const va = c.clase === 'brazo' === z.startsWith('brazo'), n = d + a.P.distanceTo(M.P) * .5 + (a === M ? 4 : 0) + (va ? 0 : M.reves ? -9 : 3) + (/rodilla|cadera/.test(z) ? -1 : 0); if (n < n0) { n0 = n; m = { c, a, z }; } } } } return m; },
    /** M.lleva(o): cuelga la pieza de su mano · M.irA(p): camina hacia p · M.agacha(s): se agacha s segundos. Devuelve true mientras trabaja */
    arregla(M, dt) {
      let q = M.taller; if (!q) { const e = E.encargo(M); if (!e) return false; q = M.taller = { ...e, f: 'va', t: 0, n: 0 }; e.c.reservada = M; E.anota('taller', M, e.c.clase + '→' + e.z); }
      const { c, a } = q, deja = (floja, por) => { M.taller = null; M.tArregla = E.t + (por === 'hecho' ? TALLER.entre : 3); c.reservada = null; E.anota(por, M, q.z); if (floja === 'tira') { J.scene.attach(c.o); Object.assign(c, { v: new V3(rnd(-1, 1), 1.6, rnd(-1, 1)), w: new V3(rnd(-5, 5), rnd(-4, 4), rnd(-5, 5)), b: 0, t: 0, quieta: false }); F.caidas.push(c); if (c.util) c.util.c = c; } return false; }; q.t += dt; q.deja = deja;
      if (!M.vivo || M.enSuelo) return deja(q.f === 'va' ? 0 : 'tira', 'suelta'); if (q.f === 'va' || q.f === 'coge') { if (!F.caidas.includes(c) || c.util?.gastado || c.util?.perdida) return deja(0, 'sinpieza'); } if (!a.vivo || !a.huecos.includes(q.z)) { const z = a.vivo && a.huecos[0]; if (z) q.z = z; else return deja(q.f === 'va' || q.f === 'coge' ? 0 : 'tira', 'suelta'); }
      if (q.f === 'va') { const p = c.o.getWorldPosition(_a).clone(); if (hyp(p.x - M.P.x, p.z - M.P.z) < .8) { q.f = 'coge'; q.t = 0; M.agacha(.75); } else { M.irA(p, 1); if (q.t > 9) return deja(0, 'suelta'); } }
      else if (q.f === 'coge') { M.irA(null); if (q.t > .7) { q.f = 'lleva'; q.t = 0; F.quitar(c); c.viva = null; M.lleva(c.o); son('m_carcasa', { v: .5, p: M.P }); son('m_tuerca', { v: .4, p: M.P, en: .1 }); E.anota('recoge', M); } }
      else if (q.f === 'lleva') { if (a === M || a.P.distanceTo(M.P) < 1.02) { q.f = 'atornilla'; q.t = 0; q.n = 0; } else { M.irA(a.P, 1); if (q.t > 9) return deja('tira', 'suelta'); } }
      else { const T = a === M ? TALLER.propia : M.vuelta || TALLER.vuelta; M.irA(a === M ? null : a.P, 0); if (a !== M) { a.enfria = Math.max(a.enfria, .15); a.freno = Math.max(a.freno || 0, .1); } if (q.t > q.n * T + .02 && q.n < 3) { q.n++; const p = (a.pecho?.() || a.P.clone().setY(1.2)); for (let i = 0; i < 5; i++) son('m_tuerca', { v: .5, p, r: 1.5 + i * .07, en: i * .055 }); son('m_servo', { v: .35, p, r: .75 }); F.chispas(p, new V3(0, .6, 0), 7, .4, 0x9fd0ff); E.anota('vuelta', M, q.n); M.alVuelta?.(q); } if (q.t > T * 3) { M.arreglos = (M.arreglos || 0) + 1; c.o.removeFromParent(); a.reponer(q.z, c); return deja(0, 'hecho'); } }
      return true;
    },
    /** un golpe serio mientras trabaja: a la primera vuelta se le cae; a la segunda queda puesta a medias y salta de un tirón */
    interrumpe(M) { const q = M.taller; if (!q || q.f === 'va') return false; if (q.f === 'atornilla' && q.n >= 2) { q.c.o.removeFromParent(); if (q.a.reponer(q.z, q.c, { floja: true })) { M.arreglos = (M.arreglos || 0) + 1; q.deja(0, 'floja'); return true; } } q.deja(q.f === 'coge' ? 0 : 'tira', 'suelta'); return true; },

    paso(dt) {
      E.t += dt; E.tRespiro -= dt; E.sordos -= dt; E.turnos(dt); E.separa(); const a = E.aviso, tiro = (J.disparos || 0) > E.tiros; E.tiros = J.disparos || 0; if (E.cola > 0 && E.act.length < CADENA.activos && !J.robots.some(r => r.tLlega > 0)) { E.cola = 0; E.llama(null); }
      // sin nadie que avise, al que duerme lo despierta el ruido de la pelea: el segundo entra cuando ya le has cogido el pulso al primero
      if (E.pareja && !E.cola && E.act.length && E.act.length < CADENA.activos && E.llegados < CADENA.cupo && (E.tSolo = (E.tSolo || 0) + dt) > 5) { E.tSolo = 0; E.llama(null); }
      if (a && !a.M.vivo) E.corta(a.M, 'muerto'); for (const r of J.robots) if (r.est === 'colgado' && r.vivo) {
        if (r.tLlega > 0 && (r.tLlega -= dt) <= 0) { r.tLlega = 0; r.despertar(); E.anota('llega', r); r.m && (r.m.e = 'acude', r.m.p.copy(E.dato?.p || J.pos)); }
        // un tiro despierta la sala entera; correr, solo al que tienes al lado
        // el primer tiro lo remueve, y se oye; el segundo lo despierta. Mientras alguien te señala, tus tiros son para él
        else if (!r.tLlega && E.sordos <= 0 && (tiro || !('disparos' in J)) && J.ruido > r.P.distanceTo(J.pos) * 1.5) { r.removido = (r.removido || 0) + (E.aviso ? .5 : 1); if (r.removido >= 2) { E.anota('despierta', r, 'ruido'); r.tLlega = .9; r.removido = 0; } else { E.anota('remueve', r); const p = r.P.clone().setY(1.8); son('m_cadena', { v: .4, p, r: .8 }); son('m_servo', { v: .25, p, r: .6, en: .15 }); if (r.golpeado) r.golpeado.vz += 3; } } else r.removido = Math.max(0, (r.removido || 0) - dt * .12); }
      if (!E.pelea && J.robots.some(r => r.vivo && (r.m?.e === 'pelea' || r.ataque))) E.pelea = true; else if (E.pelea && !J.robots.some(r => r.vivo && r.est !== 'colgado')) { E.pelea = false; E.tRespiro = CADENA.respiro; E.anota('respiro', null); suena?.('respiro'); }
    }
  };
  /** le pone memoria a un R-7: ve en cono y con algo en medio no; oye; y si te pierde, registra y vuelve a lo suyo mirando más */
  E.mente = R => {
    const nacer = R.nacer.bind(R), pon = () => { R.m = { e: 'ronda', p: R.P.clone(), t: 9, tE: 0, duda: 0, alerta: 1, meta: null, perdido: 0, sale: 0 }; R.tLlega = 0; }; R.nacer = o => { nacer(o); pon(); }; pon(); R.visto = () => !R.m || R.m.e === 'pelea' && !R.taller;
    const golpe = R.golpe.bind(R); R.golpe = (...a) => { const r = golpe(...a), o = a[5] || {}; if (R.taller && (o.carga || r.peor || o.tipo === 'bala' || o.tipo === 'explosion')) E.interrumpe(R); if (R.m.e !== 'pelea' && R.vivo) { R.m.e = 'pelea'; R.m.p.copy(J.pos); R.m.perdido = 0; } return r; };
    R.mente = (dt, J) => {
      if (R.oficio && ['pie'].includes(R.est) && R.m.e !== 'ronda' && !R.ataque && !R.agarra && !(R.aturdido > 0) && E.arregla(R, dt)) { R.espera = null; R.enfria = Math.max(R.enfria, .4); return; }
      const m = R.m, P = R.P, d = hyp(J.pos.x - P.x, J.pos.z - P.z), va = e => { m.e = e; m.tE = 0; m.meta = null; }; m.t += dt; m.tE += dt; R.ritmoPaso = 1; if (R.est === 'colgado' || R.est === 'despierta') { R.vio.copy(m.p.lengthSq() ? m.p : J.pos); return; }
      const alc = (J.enLuz ? CADENA.luz : J.agachado ? CADENA.agachado : CADENA.ve) * m.alerta * (R.sin.cabeza ? 0 : R.grado('cabeza') > 1 ? .7 : 1), cara = Math.abs(ang(Math.atan2(J.pos.x - P.x, J.pos.z - P.z) - R.yaw)), ve = J.vivo && d < alc && (cara < .95 || d < 1.25 && !J.agachado) && !tapado(_a.set(P.x, R.enSuelo ? .5 : 1.6, P.z), _b.set(J.pos.x, J.alto - .1, J.pos.z), cols), oye = J.vivo && J.ruido > d * (R.sin.cabeza ? .8 : 1.15), nota = ve || oye || R.agarra || m.e === 'pelea' && d < 5 && !R.sin.cabeza && J.robots.some(r => r !== R && r.vivo && r.m?.e === 'pelea' && r.teVe && r.P.distanceTo(P) < 5); R.teVe = ve;      // si un compañero te tiene a la vista, este no te pierde
      if (nota) { m.p.copy(J.pos); m.t = 0; }
      if (m.e === 'pelea') {
        if (nota) m.perdido = 0; else m.perdido += dt; if (!nota) { R.ritmoPaso = .8; R.enfria = Math.max(R.enfria, .35); } const dp = hyp(m.p.x - P.x, m.p.z - P.z); if (m.perdido > 1.8 || m.perdido > .8 && dp < 1.3) { va('registra'); m.dura = rnd(...CADENA.registra); E.anota('pierde', R); R.voz?.(R, 'calma', {}); }
        R.vio.copy(m.p); const T = E.turno?.M, otros = E.act.length > 1 || E.act.length && !E.act.includes(R);
        if (J.vivo && !R.enSuelo && !R.agarra) { const suyo = R.toca = E.toca(R); if (!suyo && !R.ataque) { R.enfria = Math.max(R.enfria, .32); R.sigue = null; } if (otros && T !== R && T && !R.ataque && nota && R.nPies === 2) { if ((m.tL = (m.tL || 0) - dt) < 0 || !R.espera) { m.tL = rnd(.7, 1.3); R.espera = E.lugar(R, T, E.act.includes(R) ? 2.35 : 3.3); if (!m.rodea) E.anota('rodea', R); m.rodea = true; } if (d < 4 && !R.gesto && R.guardia <= 0 && (m.tG = (m.tG ?? 1.5) - dt) < 0) { m.tG = rnd(3, 5.5); R.gesto = { n: Math.random() < .5 && R.nBrazos > 1 ? 'provoca' : 'ruge', t: 0, z: 'torso' }; } } else { R.espera = null; m.rodea = false; } } else R.espera = null;
        return;
      }
      if (ve) m.duda += dt * (J.enLuz ? 3.2 : d < 2 ? 4 : 1.7); else m.duda = Math.max(0, m.duda - dt * .5); if (m.duda > 1) { va('pelea'); m.perdido = 0; m.duda = 0; E.anota('ve', R); son('m_carga', { v: .5, p: R.pecho(), r: 1.2 }); return; }
      R.enfria = Math.max(R.enfria, .45); if (oye && m.e !== 'acude' && m.e !== 'duda') { va('duda'); E.anota('duda', R); son('m_servo', { v: .4, p: R.pecho(), r: .8 }); }
      if (m.e === 'duda') { R.vio.set(P.x + (m.p.x - P.x) * .02, 0, P.z + (m.p.z - P.z) * .02); R.ritmoPaso = 0; if (m.tE > .9) { va('acude'); E.anota('busca', R); } return; }      // se para y gira la cabeza: el aviso de que algo ha oído
      if (m.e === 'acude') { R.vio.copy(m.p); if (hyp(m.p.x - P.x, m.p.z - P.z) < 1.35 || m.tE > 9) { va('registra'); m.dura = rnd(...CADENA.registra); } return; }
      if (m.e === 'registra') { if (!m.meta || (m.tM -= dt) < 0) { const s = sitio(.45); m.meta = s.lerp(m.p, .35); m.tM = rnd(1.6, 2.4); if (Math.random() < .5) son('m_servo', { v: .25, p: P, r: 1.2 }); } R.vio.copy(m.meta); R.ritmoPaso = .8; if (m.tE > m.dura) { va('ronda'); m.alerta = CADENA.mira; E.anota('vuelve', R); } return; }
      if (!m.meta || (m.tM -= dt) < 0) { m.meta = sitio(.5); m.tM = rnd(4, 7); } R.vio.copy(m.meta); R.ritmoPaso = .5;
    };
    R.irA = (p, v = 1) => { R.ritmoPaso = p ? v : 0; if (p) R.vio.copy(p); }; R.agacha = s => { R.arrod = Math.max(R.arrod, s); R.arrodS = 'D'; };
    R.lleva = o => { const s = R.util('I') ? 'I' : 'D', h = R.N['codo' + s]; h.add(o); o.position.set(0, -.36, .06); o.rotation.set(1.5, 0, .2); };
    /** sin brazos y en el suelo no puede pegar: golpea el suelo con la cabeza para que venga otro */
    R.reclama = () => { if (E.oyentes(R).length && E.empieza(R)) { cacharro(R.P.clone().setY(.1), .7, { suelto: .7 }); son('m_bidon', { v: .5, p: R.P }); } }; return R;
  };
  return E;
}

/** Una persona de cápsulas que no se ve: solo existe para la sombra que te echa el haz. scale.y sigue a tu altura */
export function sombraTuya(scene, J, deLuz) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), P = {}; scene.add(g);
  for (const [n, r, h, x, y] of [['cuerpo', .17, .42, 0, 1.18], ['cabeza', .1, .06, 0, 1.6], ['pD', .075, .72, .1, .46], ['pI', .075, .72, -.1, .46], ['bD', .05, .5, .25, 1.12], ['bI', .05, .5, -.25, 1.12]]) { const o = P[n] = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 4, 10), m); o.position.set(x, y, 0); o.castShadow = true; o.frustumCulled = false; o.raycast = () => {}; o.userData.sinAO = true; o.onBeforeShadow = (_r, _o, _c, sc) => o.geometry.setDrawRange(0, deLuz.some(l => l.shadow.camera === sc) ? Infinity : 0); g.add(o); }
  return { g, paso() { const b = Math.sin(J.bob) * C(hyp(J.v.x, J.v.z) / 3, 0, 1) * .5; g.visible = J.vivo && !!J.enLuz; g.position.set(J.pos.x, 0, J.pos.z).addScaledVector(_a.set(Math.sin(J.yaw), 0, Math.cos(J.yaw)), .1); g.rotation.y = J.yaw; g.scale.y = J.alto / 1.68; P.pD.rotation.x = b; P.pI.rotation.x = -b; P.bD.rotation.x = -b * .8 - .3; P.bI.rotation.x = b * .8 - .3; } };
}
