// El Podenco y el Farolero en pelea: lo que Pelea le pide a un robot y la cabeza de cada uno. Las piezas, la marcha y el vuelo son de podenco.js y farolero.js; aquí solo se les dan órdenes.
// El Podenco caza por el oído: quieto no existes. El Farolero, con su luz: a oscuras no existes.
import * as THREE from 'three';
import { cargarMaquina, suena } from './maquina.js';
import { Podenco } from './podenco.js';
import { Farolero } from './farolero.js';
import { Capataz, encargado } from './capataz.js';
import * as SO from './sonido.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), am = (a, b, k, dt) => THREE.MathUtils.damp(a, b, k, dt), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
const _a = new V3(), _b = new V3(), _c = new V3(), Y = new V3(0, 1, 0), CLASE = { podenco: Podenco, farolero: Farolero, capataz: Capataz };

/* Lo que se puede tocar sin leer el resto. aguanta: cuánto le llega al cuerpo de un golpe a mano y de una bala, y tope de un solo golpe en lo que lo mata: nadie cae de uno.
   oye: metros por unidad de ruido (andar 2,6; agachado 0,8; pelear 4) · huele: a esto te encuentra aunque no suenes · luz: candelas entre metros al cuadrado que hacen falta para verte */
export const FIERA = {
  podenco: { mano: .6, bala: .8, tope: .34, oye: 2.1, huele: .95, sorda: 1.7, salto: 7, muerde: 6, tira: .8, espera: [1.3, 2.2], bocina: 34, cada: .62, ladra: 7, ronca: 6 },
  farolero: { mano: .5, bala: .7, tope: .34, luz: 1.05, tarda: 1.5, olvida: 2, techo: 2.6, bajo: 1.4, grapa: 3, estoca: 6, espera: [1.6, 2.6], haz: 230, ancho: .25, sigue: 4.2, orbita: 2.7 },
  // el 25 % de frente con las placas echadas lo pone él mismo en dañar(). abre: lo que entra mientras se abre · carga: cada cuántos segundos embiste. ve: metros a los que te ve de pie · olvida: segundos sin verte
  capataz: { mano: .5, bala: .6, tope: .12, abre: .35, carga: [5, 7.5], ve: 9, olvida: 7, remache: 10,
    // la taquilla: cuánto entra en la chapa según dónde estés · gira: lo que gira (1 = como en el banco) andando, pegando y cuando se revuelve · revuelve: segundos a su espalda antes de hacerlo · conOtros: con otro en pie manda más que pega
    frente: .33, lado: .4, espalda: .55, gira: .72, pegando: .45, revuelta: 1.8, revuelve: 1.6, conOtros: .6, solo: .8 }
};
// con qué zona del R-7 suena y se cuenta cada pieza
const COMO = z => /^oreja|candil|cabeza/.test(z) ? 'cabeza' : /^pata|^rodilla/.test(z) ? 'pierna' : z === 'bateria' || z === 'radiador' ? 'joroba' : /^rotor|pertiga|^brazo/.test(z) ? 'brazo' : 'torso';

/** ¿hay algo sólido entre a y b? Cajas de choque, sin rayos a mallas */
export function tapado(a, b, cols) {
  const d = [b.x - a.x, b.y - a.y, b.z - a.z], o = [a.x, a.y, a.z]; for (const c of cols) { if (c.soloJ) continue; let t0 = 0, t1 = 1; for (let i = 0; i < 3 && t0 <= t1; i++) { if (Math.abs(d[i]) < 1e-6) { if (o[i] < c.min[i] || o[i] > c.max[i]) t0 = 2; continue; } let p = (c.min[i] - o[i]) / d[i], q = (c.max[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } if (t0 <= t1 && t1 > .02 && t0 < .98) return true; } return false;
}

/** Le pone a una máquina la cara que Pelea espera de un robot. J: jugador · op: { F, caja: [x0, x1, z0, z1], dano } */
export function vestir(M, J, op = {}) {
  const T = FIERA[M.QUIEN], pieza = M.soltar.bind(M), golpe = M.golpe.bind(M), nacer = M.nacer.bind(M), hay = M.hay.bind(M), sonar = M.alSonar, caja = op.caja || [-4.2, 4.2, -3.2, 3.2]; M.tipo = M.QUIEN.toUpperCase(); M.fiera = true; M.chapaC = M.QUIEN === 'podenco' ? 0x8a8d86 : 0x9a8560; M.tono = M.QUIEN === 'podenco' ? 1.25 : 1.4;
  /** un sitio libre de la sala; lejosDe: a más de dos metros de ahí */
  M.sitio = (r = .45, lejosDe = null) => { for (let i = 0; i < 60; i++) { const p = new V3(rnd(caja[0], caja[1]), 0, rnd(caja[2], caja[3])); if (lejosDe && p.distanceTo(lejosDe) < 2 && i < 40) continue; if (!M.cols.some(c => !c.soloJ && c.max[1] > .1 && c.min[1] < 1.2 && p.x > c.min[0] - r && p.x < c.max[0] + r && p.z > c.min[2] - r && p.z < c.max[2] + r)) return p; } return M.P.clone().setY(0); };
  M.hay = (n, si = true) => { hay(n, si); M.N[n]?.traverse(o => { if (o.isMesh) o.visible = si; }); };      // Pelea mira si se ve la malla, no su grupo
  M.nacer = (o = {}) => { M.perdio = null; nacer(o); for (const k of (M.base.userData.ocultas || '').split(',')) if (M.N[k.trim()]) M.hay(k.trim(), false); Object.assign(M, { arrod: 0, guardia: 0, aturdido: 0, ataque: null, enfria: 1.2, agarra: false, temple: 100, eq: { x: 0, z: 0, vx: 0, vz: 0 }, golpeado: { vx: 0, vz: 0, vt: 0 }, car: { dano: op.dano ?? 1 }, acabada: false, f: { e: 'busca', t: 0, sabe: 0, encontrado: null, ronca: 0, apaga: 0, bocina: FIERA.podenco.bocina, muda: false, dolido: {} } }); M.op_ = op; M.cerebro = CABEZA[M.QUIEN]; M.alVestir?.(M); return M; };
  Object.defineProperties(M, { roto: { get: () => Object.keys(M.sin).length / 7, configurable: true }, cab: { get: () => M.N[{ podenco: 'cuello', capataz: 'torso' }[M.QUIEN] || 'cuerpo'], configurable: true }, nPies: { get: () => 2, configurable: true }, altoGolpe: { get: () => M.QUIEN === 'capataz' ? M.caido || !M.vivo ? .35 : M.tA >= 0 ? 1.2 : 1.45 : M.enSuelo ? .22 : M.QUIEN === 'podenco' ? .64 : M.P.y - .06, configurable: true }, lejos: { get: () => M.QUIEN === 'farolero' && !M.enSuelo && M.P.y > 2.02, configurable: true } });
  M.radio = M.QUIEN === 'podenco' ? .66 : .74; M.finAgarre = 5; M.voz = M.habla = () => {}; M.cazaPata = () => false; M.despertar = () => {};
  M.pared = (max = .82) => { let m = null, dm = max; for (const c of M.cols) { if (c.soloJ || c.max[1] < .85) continue; const x = C(M.P.x, c.min[0], c.max[0]), z = C(M.P.z, c.min[2], c.max[2]), d = hyp(M.P.x - x, M.P.z - z); if (d < dm && d > .05) { dm = d; m = { x, z, y: 1, c }; } } return m; };
  // sin nombre, Pelea le dice que te suelte; con nombre, es la pieza que se cae
  M.soltar = (n, ...a) => { if (n) return pieza(n, ...a); if (!M.agarra) return null; M.agarra = false; J.libre(); M.equipo?.anota(M.gano ? 'te sueltas' : 'te suelta', M); if (M.vivo && M.gano) { M.ataque = null; if (M.QUIEN === 'podenco') M.tumbar(_a.copy(M.P).sub(J.pos).setY(0).normalize().clone(), .8); } M.f.e = 'aparta'; M.f.t = 0; return null; };
  M.golpe = (parte, p, n, dir, d, o = {}) => {
    const z = M.zonaDe(parte), v = M.VIDA[z], mata = z === M.CUERPO || z === 'bateria', bala = o.tipo === 'bala', f = M.f; if (mata && o.tipo !== 'explosion') d = Math.min(d * (bala ? T.bala : T.mano), v * T.tope); if (T.abre && M.est === 'abre' && z === M.CUERPO) d *= T.abre; const morro = M.QUIEN === 'podenco' && /cuello|placa|bocina/.test(parte); if (morro) d *= .5; if (f.sujeto) o = { ...o, carga: false, empuje: 0 }; const serie = J.pelea.hilo.length >= 2;
    const r = golpe(parte, p, n, dir, d, o); f.golpes = (f.golpes || 0) + 1; if (M.vivo) CABEZA[M.QUIEN + '_dolor'](M, J, z, { ...o, d, serie, r, morro, p }); r.zona = r.z; r.z = COMO(r.z); if (M.placa) { if (r.peor) M.placa.seguir(); if (p && !bala) M.placa.rascar(p, .06, .6); } return r;
  };
  M.alSonar = (e, m) => { if (e.n === 'ladrido') ladra(e); else if (e.n === 'foco') { SO.son('recoger', { v: .5, r: .6, p: e.p }); SO.pitido(95, 95, .7, .05, 'square', .4, e.p); } sonar?.(e, m); if (e.n === 'apaga' && !M.acabada) { M.acabada = true; M.ataque = null; if (M.agarra) M.soltar(); M.f.sujeto = null; M.alAcabar?.(M.QUIEN, e.como); } if (e.n === 'grapa') M.grapas?.sale(e, M); else if (e.n === 'remache') M.grapas?.sale(e, M, FIERA.capataz.remache, 'remache'); else if (e.n === 'ordena') { M.equipo?.di?.(J.pos.clone(), M); M.equipo?.llama?.(M); M.equipo?.anota('ordena', M); } if (e.temblor) J.temblor(e.temblor * C(1.3 - e.p.distanceTo(J.pos) / 7, 0, 1)); M.alEfecto?.(e); };
  M.alcanza = d => hyp(J.pos.x - M.P.x, J.pos.z - M.P.z) < d; M.pega = (d, n, extra = 1.2) => { const q = _c.set(J.pos.x - M.P.x, 0, J.pos.z - M.P.z).normalize().multiplyScalar(extra).clone(); M.f.con = n; const tapa = J.pelea.bloqueo.on, antes = J.tInv, r = J.herir(d * M.car.dano, q, { R: M, n }); return { r, tapa, esquiva: antes > 0 }; };
  M.esquivado = () => { M.aturdido = Math.max(M.aturdido, .9); M.enfria = Math.max(M.enfria, .9); };
  ({ podenco: perro, farolero: linterna, capataz: jefe })[M.QUIEN](M, J, T); return M;
}

// ================================================ Podenco: el oído
function perro(M, J, T) {
  const oir = M.oir.bind(M); Object.defineProperty(M, 'sorda', { get: () => M.grado('orejaD') === 4 && M.grado('orejaI') === 4, configurable: true });
  /** fuerza: lo que suena. Se queda con lo último que pese: por eso un golpe lejos se lo lleva */
  M.oir = (p, fuerza = 1) => { const d = p.distanceTo(M.P); if (d > T.oye * fuerza || !oir(p, Math.max(fuerza, d / 8.9))) return false; const f = M.f, peso = fuerza / (1 + d * .22), q = f.pista; if (q && M.t - q.t < .5 && peso < q.peso * .75) return false; const s = M.oye; f.pista = { p: new V3(M.P.x + Math.sin(s.a) * d, 0, M.P.z + Math.cos(s.a) * d), t: M.t, peso, d }; return true; };
  M.zonaGolpe = v => v ? /oreja|cuello/.test(v) ? 'cabeza' : /codo|muneca|hombro|cadera|rodilla|corvejon|pie/.test(v) ? 'pierna' : 'cuerpo' : J.pitch < -.95 ? 'pierna' : 'cuerpo';
  /** la bocina se arranca: lo que queda es un chasquido. Sigue mordiendo, pero ya no llama a nadie */
  M.callar = o => { const f = M.f; f.muda = true; M.equipo?.corta(M, 'sin bocina'); M.equipo?.anota('muda', M); const p = M.punto('cuello'), dir = o.dir || M.frente().negate(); M.chispas(p, dir.clone().negate(), 40, 1.1); SO.son('m_desgarro', { v: .9, p }); SO.pitido(610, 60, .5, .08, 'sawtooth', .5, p); if (M.N.bocina?.parent) M.soltar('bocina', dir, { fuerza: 2.6, clase: 'bocina' }); M.aturdido = Math.max(M.aturdido, 1); };
  const cerca = L => { let m = null, dm = 9; for (const n of L) { if (!M.tieneParte(n)) continue; const d = M.punto(n, _b).distanceTo(_c.set(J.pos.x, .7, J.pos.z)); if (d < dm) { dm = d; m = n; } } return m; };
  M.sitioGolpe = (g, S) => { const pata = () => cerca(['codoDD', 'codoDI', 'rodillaTD', 'rodillaTI']), oreja = () => cerca(['orejaD', 'orejaI']); if (g.pega === 'pierna' || g.pega === 'cadera') return pata(); if (g.pega === 'agarra' || g.pega === 'cabeza') return oreja() || 'cuello'; if (S.mira && M.tieneParte(S.mira)) return S.mira; return g.pega === 'brazo' ? oreja() || 'cuello' : cerca(['cuello', 'pecho', 'lomo', 'grupa']); };
  M.parado = d => { M.ataque = null; M.tumbar(d.clone(), 1.2); M.tSuelo = Math.max(M.tSuelo, .95); M.aturdido = 1.1; M.f.e = 'suelo'; M.f.t = 0; };
  /** agarrarlo de una oreja: esa mano no pega, la otra sí. Dura lo que aguante la oreja */
  M.accion = () => {
    if (!M.vivo || M.agarra || J.preso || !J.vivo || !M.f.sujeto && (M.ocupada || M.ataque && M.ataque.t > .15) || J.pelea.lado.izq.objeto && J.pelea.lado.der.objeto) return null; const d = hyp(M.P.x - J.pos.x, M.P.z - J.pos.z), o = cerca(['orejaD', 'orejaI']); if (!o || d > 1.35 || !M.f.sujeto && M.punto(o, _a).distanceTo(_b.set(J.pos.x, .95, J.pos.z)) > 1.05) return null; const g = ang(Math.atan2(J.pos.x - M.P.x, J.pos.z - M.P.z) + Math.PI - J.yaw + Math.PI); if (!M.f.sujeto && Math.abs(ang(Math.atan2(-(M.P.x - J.pos.x), -(M.P.z - J.pos.z)) - J.yaw)) > .9) return null;
    return { id: 'oreja', texto: 'Sujetarlo de la oreja', mantener: 3.2, M, oreja: o, g, hacer() { M.suelto(true); } };
  };
  M.sujetar = (dt, o) => {
    const f = M.f, P = J.pelea; if (!f.sujeto) { const q0 = M.punto(o, _c), lx = (q0.x - M.P.x) * Math.cos(M.yaw) - (q0.z - M.P.z) * Math.sin(M.yaw), s0 = lx > 0 ? 'izq' : 'der', s = P.lado[s0].objeto ? (s0 === 'izq' ? 'der' : 'izq') : s0; if (P.modo === 'arma') P.cambiar('manos'); P.reposo(P.lado[s]); P.lado[s].ocupado = { pose: [.13, -.2, -.6, .2, .35, .9] }; f.sujeto = { s, o, t: 0 }; M.parar(); M.ataque = null; if (M.est !== 'libre' && !M.ocupada) M.estar('libre'); M.suceso('oreja', M.punto(o), 1); SO.son('m_chirrido', { v: .4, p: M.punto(o), r: 1.8 }); }
    const q = f.sujeto; q.t += dt; M.mira = null; M.vel *= Math.exp(-14 * dt); const s = Math.sin(J.yaw), c = Math.cos(J.yaw), h = M.punto(q.o, _a), x = J.pos.x - s * .6 - c * (q.s === 'izq' ? .16 : -.16), z = J.pos.z - c * .6 + s * (q.s === 'izq' ? .16 : -.16), k = 1 - Math.exp(-12 * dt), t = M.t * 13; M.mueve((x - h.x) * k, (z - h.z) * k, .2, [.1, .8]); const y = Math.atan2(J.pos.x - M.P.x, J.pos.z - M.P.z); M.yaw = ang(M.yaw + ang(y - M.yaw) * k * .6); M.E.cuelloZ.v += Math.sin(t) * 26 * dt; M.E.lomoY.v += Math.cos(t * .7) * 14 * dt; M.lat.x += Math.cos(t * .5) * 2 * dt; J.temblor(dt * .5); J.pegado = false; M.hp[q.o] -= 2.2 * dt; if (Math.random() < dt * 7) M.suceso('sacude', M.P, .3);
    // la mano, en la oreja de verdad: a un tercio de su largo, donde es dura, hasta donde da el brazo
    const no = M.N[q.o], cam = J.cam; if (!q.p) { const g = no.children.find(o => o.isMesh); g.geometry.boundingBox || g.geometry.computeBoundingBox(); const b = g.geometry.boundingBox.clone().applyMatrix4(g.matrix), c = b.getCenter(new V3()), z = b.getSize(new V3()), e = z.y > z.x && z.y > z.z ? 'y' : z.x > z.z ? 'x' : 'z'; c[e] = Math.abs(b.max[e]) > Math.abs(b.min[e]) ? b.max[e] * .36 : b.min[e] * .36; q.p = c; }
    cam.updateMatrixWorld(); const m = cam.worldToLocal(no.localToWorld(_c.copy(q.p))), L = Math.min(1, .8 / Math.max(.01, m.length())), po = J.pelea.lado[q.s].ocupado?.pose, la = q.s === 'izq' ? -1 : 1, u = 1 - Math.exp(-14 * dt); if (po) { q.m = m.clone(); po[0] += (m.x * L * la - po[0]) * u; po[1] += (m.y * L - po[1]) * u; po[2] += (Math.min(-.3, m.z * L + .06) - po[2]) * u; }
    return M.tieneParte(q.o) && M.vivo;
  };
  M.suelto = (sacude = false) => { const f = M.f, q = f.sujeto; if (!q) return; J.pelea.liberar(q.s); f.sujeto = null; if (!M.vivo) return; f.pista = { p: J.pos.clone(), t: M.t, peso: 5, d: 1 }; if (sacude) { M.sacudirse(); J.v.addScaledVector(_a.set(Math.sin(J.yaw), 0, Math.cos(J.yaw)), 3); J.temblor(.4); SO.cacharro(M.pecho(), .6, { suelto: .6 }); } f.e = 'aparta'; f.t = 0; M.enfria = .8; };
}

/** Ladrido de máquina con lo que hay: bocina rota y una sílaba de la grabación de rescate cortada a golpes. Sonido puede cambiarlo entero: el suceso es `ladrido`, con n = cuántos lleva */
let voz = null; export const ponVoz = f => { voz = f; }; function ladra(e) { if (voz) return voz(e); const r = 1 + (e.n % 3) * .06; SO.pitido(415 * r, 300 * r, .13, .16 * e.v, 'sawtooth', .5, e.p); SO.pitido(208 * r, 148 * r, .16, .13 * e.v, 'square', .5, e.p); SO.son('m_bidon', { v: .5 * e.v, r: 1.7 * r, p: e.p }); if (e.n % 3 === 0) SO.pitido(690, 655, .09, .07, 'square', .5, e.p); }
const CABEZA = {
  capataz_dolor(M, J) { const f = M.f; f.sabe = 1; f.sin = 0; f.e = 'pelea'; f.p = (f.p || new V3()).copy(J.pos); },
  /** ve de frente y a cualquiera que tenga pegado; el oficio (ordenar, abrirse, embestir) es de encargado() */
  capataz(dt, J, M) {
    const f = M.f, E = M.equipo, T = FIERA.capataz; M.aturdido = Math.max(0, M.aturdido - dt); f.enc ||= encargado({ aliados: () => (J.robots || []).filter(r => r !== M && r.vivo).length }); if (!J?.pos || !J.pelea) return f.enc(dt, null, M);
    const d = hyp(J.pos.x - M.P.x, J.pos.z - M.P.z), cara = Math.abs(ang(Math.atan2(J.pos.x - M.P.x, J.pos.z - M.P.z) - M.yaw)), pel = f.e === 'pelea', ve = J.vivo && !M.ciego && (cara < 1.25 || pel) && d < (J.agachado && !pel ? 3.5 : T.ve) && !tapado(M.punto('cabeza', _a), _b.set(J.pos.x, J.alto * .8, J.pos.z), M.cols) || J.vivo && d < (J.agachado ? .7 : 1.2);
    if (ve) { f.sin = 0; f.p = (f.p || new V3()).copy(J.pos); if (!pel) { f.e = 'pelea'; f.sabe = 1; E?.anota('ve', M); M.quienHaFichado(J.pos); } } else f.sin = (f.sin || 0) + dt; if (pel && f.sin > T.olvida) { f.e = 'busca'; f.sabe = 0; E?.anota('pierde', M); } const p = f.e === 'pelea' && J.vivo ? f.p : null; if (p && M.abierto && !M.caido) abierto(dt, p, M, T); else f.enc(dt, p && { pos: p }, M);
  },
  podenco_dolor(M, J, z, o) {
    const f = M.f, E = M.equipo, r = o.r; f.pista = { p: J.pos.clone(), t: M.t, peso: 5, d: 1 }; if (z !== 'cuerpo') f.dolido[z] = (f.dolido[z] || 0) + 1; if (o.morro && !f.muda) { f.bocina -= o.d * 2; if (f.bocina <= 0) M.callar(o); else SO.son('m_bidon', { v: .4, p: o.p, r: 1.9 }); }
    if (f.e === 'ladra' && (o.morro || /oreja/.test(z) || o.carga || r.peor || o.serie)) { E?.corta(M); f.ronca = FIERA.podenco.ronca; f.e = 'aparta'; f.t = 0; f.p = null; M.aturdido = Math.max(M.aturdido, .8); M.E.cuelloX.v += 18; SO.pitido(520, 130, .22, .09, 'square', .5, M.pecho()); }
    if (o.serie && !f.sujeto) { M.aturdido = Math.max(M.aturdido, .6); M.E.cuelloY.v += (Math.random() < .5 ? -1 : 1) * 16; f.pista = null; } if (o.carga || r.peor && z !== 'cuerpo') { if (M.ataque && M.est !== 'salto') M.ataque = null; M.enfria = Math.max(M.enfria, .5); } if (M.agarra && (r.peor || o.carga)) M.soltar(); if (!M.ocupada && !f.sujeto && ['escucha', 'olfatea', 'busca', 'duda'].includes(f.e)) { f.e = 'acude'; f.t = 0; }
  },
  /** busca → duda: se clava y gira las orejas → acude → se planta y LADRA → cuando ya vienen, muerde y tira. Muda, solo muerde; sorda, te pierde; sin nadie a quien llamar, ladra una vez y va a por ti */
  podenco(dt, J, M) {
    const f = M.f, T = FIERA.podenco, E = M.equipo, d = hyp(J.pos.x - M.P.x, J.pos.z - M.P.z); f.t += dt; f.ronca -= dt; M.enfria -= dt; M.aturdido = Math.max(0, M.aturdido - dt); if (f.sujeto) return; const va = e => { f.e = e; f.t = 0; f.p = null; }, q = f.pista, edad = q ? M.t - q.t : 99, fresca = edad < .45, sorda = M.sorda;
    if (M.agarra) return arrastra(M, J, T, dt); if (M.est === 'caido' || M.est === 'levanta') { E?.corta(M, 'caido'); M.ataque = null; f.e = 'suelo'; f.t = 0; return; } if (f.e === 'suelo') { f.pista = { p: J.pos.clone(), t: M.t, peso: 3, d }; f.ronca = Math.max(f.ronca, 1.5); M.enfria = Math.min(M.enfria, .5); va('acude'); return; }
    if (!J.vivo) { if (!M.destino && M.est === 'libre') M.olisquear(3); return; } if (M.ataque) return ataca(M, J, T, dt, d); if (M.aturdido > 0) { M.parar(); return; }
    if (d < (sorda ? T.sorda : T.huele) && !/aparta|ladra/.test(f.e)) { f.pista = { p: J.pos.clone(), t: M.t, peso: 4, d }; if (/busca|escucha|olfatea/.test(f.e)) { M.suceso('olfatea', M.P, 1, { sube: true }); E?.anota('duda', M, 'huele'); va('duda'); M.enfria = Math.max(M.enfria, .45); return; } }      // te huele aunque no suenes
    if (/busca|escucha|olfatea/.test(f.e) && fresca) { if (!f.encontrado) f.encontrado = M.t; E?.anota('duda', M); va('duda'); M.parar(); if (M.est === 'escucha' || M.est === 'olisquea') M.estar('libre'); }
    if (f.e === 'duda') { M.parar(); M.mira = f.pista?.p || null; if (!f.p) { f.p = 1; M.suceso('oreja', M.P, 1); SO.son('m_servo', { v: .3, p: M.P, r: 2.1 }); } if (f.t > .85) { E?.anota('busca', M); va('acude'); } return; }
    if (f.e === 'ladra') {
      if (!f.p) { f.p = 1; f.n = 0; f.tL = .3; M.parar(); M.suceso('aviso', M.P, 1); } M.mira = J.pos; M.parar(); if ((f.tL -= dt) < 0) { f.tL = T.cada * rnd(.85, 1.15); f.n++; M.suceso('ladrido', M.punto('cuello', _a), Math.min(1, .7 + f.n * .06), { n: f.n }); M.E.cuelloX.v -= 26; M.E.lomoX.v -= 9; M.lat.addScaledVector(M.frente(_a), -.5); }
      if ((f.dolido.orejaD || 0) + (f.dolido.orejaI || 0) > 1 || f.bocina < T.bocina * .5) M.E.cuelloY.v += Math.sin(M.t * 1.5) * 30 * dt;      // ya le has dado ahí: aparta la cara
      const k = E ? E.suma(dt, M, J.pos) : f.t; if (d > 7 || edad > 2.6 && d > 2.4) { E?.corta(M, 'te pierde'); f.ronca = 2; return va('escucha'); } if (f.t > T.ladra || k > 2.2 && (!E || J.robots.some(r => r !== M && r.vivo && (r.m?.e === 'pelea') && r.P.distanceTo(J.pos) < 3)) || E && !E.aviso || k > 2.4 && E && !E.oyentes(M).length) { E?.corta(M, 'ya vienen'); f.ronca = T.ronca * 1.5; va('acude'); } return;
    }
    if (f.e === 'acude') {
      if (!f.pista) return va('escucha'); const p = f.pista.p, dp = hyp(p.x - M.P.x, p.z - M.P.z), cara = Math.abs(ang(Math.atan2(p.x - M.P.x, p.z - M.P.z) - M.yaw)), cojo = M.manos + M.pies < 4;
      if (!f.muda && f.ronca <= 0 && dp < 3.4 && d < 4 && edad < 1.2 && E && E.tRespiro <= 0 && (E.oyentes(M).length || !f.solo) && E.empieza(M)) { f.solo = true; return va('ladra'); }      // aunque no haya nadie, una vez lo intenta
      const toca = !E?.toca || E.toca(M); if (M.enfria <= 0 && toca && dp < 1.15 && cara < 1 && edad < 1.2) return embiste(M, 'corta', .45); if (M.enfria <= 0 && toca && dp > 1.2 && dp < (cojo ? 2.1 : 3.3) && cara < .5 && edad < .8 && !M.arrastra && M.est === 'libre' && !tapado(_a.copy(M.P).setY(.6), _b.copy(p).setY(.6), M.cols) && Math.random() < dt * 3) { if (M.saltar(p.clone())) { M.suceso('aviso', M.P, 1); M.ataque = { n: 'salto', t: 0, golpe: .65 + M.op.T * .8, fin: 9 }; } return; }
      if (dp < .75 || f.t > 6) { if (edad > .5) return va('escucha'); M.parar(); M.mira = p; return; } M.mira = null; const w = !toca && E.act?.length > 1 && E.turno?.M !== M && d < 3.4; if (w) { if ((f.tL = (f.tL || 0) - dt) < 0 || !f.lug) { f.tL = rnd(.9, 1.6); f.lug = E.lugar(M, E.turno?.M, 2.1); } if (f.lug && hyp(f.lug.x - M.P.x, f.lug.z - M.P.z) > .35) M.ir(_a.set(f.lug.x, 0, f.lug.z).clone(), 2.4); else { M.parar(); M.mira = J.pos; } return; } f.lug = null; M.ir(p, M.enfria > 0 && dp < 2.2 ? 1.1 : dp > 2.4 ? 4.4 : 2.6); return;      // sin turno, da vueltas donde lo veas
    }
    if (f.e === 'escucha') { if (!f.p) { f.p = 1; M.mira = null; M.parar(); M.escuchar(2.4); E?.anota('pierde', M); } if (f.t > 2.6) { va('olfatea'); M.olisquear(1.8); } return; }
    if (f.e === 'olfatea') { if (f.t > 2) va('busca'); return; }
    if (f.e === 'aparta') { if (!f.p) { f.p = f.pista && fresca && Math.random() < .35 ? M.P.clone().addScaledVector(_a.set(M.P.x - J.pos.x, 0, M.P.z - J.pos.z).normalize(), 1.2) : M.sitio(.4, J.pos); M.mira = null; M.ir(f.p, 4.6); } if (!M.destino || f.t > 1.3) va(fresca ? 'acude' : 'escucha'); return; }
    if (sorda && f.t > 1.1 && M.est === 'libre' && Math.random() < dt * 1.4) { const a = rnd(0, 6.28); if (M.saltar(_a.copy(M.P).add(_b.set(Math.sin(a) * 2, 0, Math.cos(a) * 2)).clone())) M.ataque = { n: 'salto', t: 0, golpe: 1, fin: 9 }; return; }
    if (!f.p || !M.destino && M.est === 'libre') { if (f.p && Math.random() < .6) return va('escucha'); f.p = M.sitio(.4, M.P); M.mira = null; M.ir(f.p, sorda ? 2.6 : 1.1); }
  },
  farolero_dolor(M, J, z, o) { const f = M.f; f.visto = (f.visto || new V3()).copy(J.pos); f.dolido[z] = (f.dolido[z] || 0) + 1; if (!M.ciego) f.sabe = Math.max(f.sabe, .8); if (f.e === 'foco' && (z === 'candil' || o.carga || o.r.peor || o.tipo === 'bala')) { M.equipo?.corta(M); f.foco = 0; f.apaga = z === 'candil' ? 3 : 1.6; f.bajo = 2.8; } if (M.ciego) M.equipo?.corta(M, 'ciego'); if (M.ataque && (o.carga || o.r.peor)) { M.ataque = null; M.pertObj = [0, 0, 0]; } if (o.serie || o.carga) M.aturdido = Math.max(M.aturdido, .7); f.bajo = Math.max(f.bajo || 0, .8); },
  /** ronda con el candil → algo le brilla: se para y mira → seguro: te pone el haz encima y te sigue → a los dos segundos lo saben todos. Pega poco; lo suyo es que no puedas esconderte. Con algo en medio se le olvida */
  farolero(dt, J, M) {
    const f = M.f, T = FIERA.farolero, E = M.equipo, d = hyp(J.pos.x - M.P.x, J.pos.z - M.P.z); f.t += dt; f.apaga -= dt; M.enfria -= dt; M.aturdido = Math.max(0, M.aturdido - dt); const va = e => { if (f.e === 'foco' && !/foco|baja/.test(e)) E?.corta(M, 'te pierde'); f.e = e; f.t = 0; f.p = null; };
    f.luz = M.alumbra(J); const da = f.apaga <= 0 && M.enfoca(dt, J, f), ve = f.luz > T.luz || da; f.sabe = J.vivo ? C(f.sabe + dt * (ve ? Math.min(2.4, da ? 2 : f.luz / T.luz) / T.tarda * (J.agachado ? .45 : 1) : -1 / T.olvida), 0, 1) : 0; if (ve) (f.visto ||= new V3()).copy(J.pos); if (f.sabe >= 1 && !f.encontrado) f.encontrado = M.t;
    if (M.enSuelo) { E?.corta(M, 'caido'); M.ataque = null; if (M.tiron > .3 && d < .85 && M.enfria <= 0) { M.enfria = 1.4; M.pega(4, 'corta'); } return; } if (M.est === 'espiral') { E?.corta(M, 'cae'); M.ataque = null; if (d < .95 && M.enfria <= 0 && Math.abs(M.P.y - 1.3) < .6) { M.enfria = 1.2; M.pega(6, 'corta', 2); } return; }
    if (/foco|baja/.test(f.e)) { f.sin = da ? 0 : (f.sin || 0) + dt; if (E?.aviso?.M === M) { if (f.sin > .6) { E.corta(M, 'cobertura'); f.foco = 0; } else E.suma(dt, M, J.pos); } }      // el aviso corre haga lo que haga, mientras te tenga alumbrado
    if (M.ataque) return estoca(M, J, T, dt, d); if (M.est === 'marca') { if (M.te < .4) M.op.p.set(J.pos.x, J.alto - .45, J.pos.z).addScaledVector(J.v, .12); return; } if (M.est === 'dispara') { M.enfria = rnd(...T.espera); return; } if (M.ciego || M.tiran.length < 3) { M.altoObj = Math.min(M.altoObj, T.bajo); M.mira = null; if (d < 1.25 && M.enfria <= 0 && M.P.y < 1.8 && !M.aturdido) embiste(M, 'pertiga', .5); return; }
    if (M.aturdido > 0 || (f.bajo = Math.max(0, (f.bajo || 0) - dt)) > 0) { M.altoObj = T.bajo; M.mira = J.pos; if (f.bajo > 0 && d < 1.45 && M.enfria <= 0 && !M.aturdido && M.util('pertiga')) embiste(M, 'pertiga', .5); return; }
    if (!/foco|baja/.test(f.e) && f.sabe >= 1 && (!E || E.tRespiro <= 0)) { va('foco'); f.foco = 0; f.sin = 0; M.suceso('foco', M.P, 1); M.enfria = Math.max(M.enfria, 2.6); E?.anota('busca', M); }
    if (f.e === 'foco') {
      M.mira = f.visto; if (da) { if ((f.foco += dt) > .35 && (!E || E.oyentes(M).length || E.aviso?.M === M)) E?.empieza(M); } if (f.sin > 3) return va('mira');
      const cortado = tapado(M.P, _b.set(J.pos.x, J.alto - .4, J.pos.z), M.cols); if (M.enfria <= 0 && da && (!E?.toca || E.toca(M))) { const baja = M.util('pertiga') && !(f.dolido.candil > 1) && d < 3.6 && (f.ult === 'grapas' || Math.random() < .3); f.ult = baja ? 'baja' : 'grapas'; if (baja) return va('baja'); if (!cortado) { M.parar(); if (M.disparar(_a.set(J.pos.x, J.alto - .45, J.pos.z).clone())) return; } }
      if (!f.p || f.t > 1.7) { f.t = 0; f.giro = (f.giro ?? Math.atan2(M.P.x - f.visto.x, M.P.z - f.visto.z)) + rnd(.35, .8) * (f.s ||= Math.random() < .5 ? 1 : -1); const a = cortado ? f.giro + f.s * .7 : f.giro; f.p = M.dentro(_a.set(f.visto.x + Math.sin(a) * T.orbita, T.techo, f.visto.z + Math.cos(a) * T.orbita).clone()); M.ir(f.p, 2.4); } return;      // si te tapa algo, da la vuelta para buscar el hueco
    }
    if (f.e === 'baja') { const a = Math.atan2(M.P.x - J.pos.x, M.P.z - J.pos.z), p = _a.set(J.pos.x + Math.sin(a) * 1.15, T.bajo, J.pos.z + Math.cos(a) * 1.15); M.ir(M.dentro(p).clone(), 3.2); M.mira = J.pos; if (M.P.y < 1.75 && d < 1.45) { embiste(M, 'pertiga', .5); f.e = 'foco'; f.t = 9; f.bajo = 2.3; M.parar(); } else if (f.t > 3.2) { f.e = 'foco'; f.t = 9; } return; }
    if (f.sabe > .3 && f.visto || f.e === 'mira') { if (f.e !== 'mira') { va('mira'); M.suceso('tintinea', M.P, 1); E?.anota('duda', M); } M.mira = f.visto; if (!f.p || !M.destino && f.t > 1.2) { f.p = 1; M.ir(M.dentro(_a.set(f.visto.x + rnd(-.8, .8), T.techo - .2, f.visto.z + rnd(-.8, .8))).clone(), 1.6); } if (f.t > 4 && f.sabe < .3) { va('busca'); M.mira = null; E?.anota('pierde', M); } return; }
    if (!f.p || !M.destino && f.t > 1.4) { f.t = 0; const p = M.sitio(.8, M.P); f.p = p; M.mira = null; M.ir(M.dentro(p.setY(T.techo)).clone(), 1.5); }
  }
};
/** aviso y golpe corto: golpe = segundos hasta que llega */
function embiste(M, n, golpe) { M.ataque = { n, t: 0, golpe, fin: golpe + .35, dado: false }; M.parar(); if (n === 'pertiga') { M.pertObj = [-24, 52, 20]; M.suceso('marca', M.P, .7); } else { M.suceso('aviso', M.P, .8); M.mira = null; } }
function ataca(M, J, T, dt, d) {
  const a = M.ataque, f = M.f; a.t += dt; const cara = Math.abs(ang(Math.atan2(J.pos.x - M.P.x, J.pos.z - M.P.z) - M.yaw)); if (a.n === 'salto') {
    if (M.est !== 'salto') { M.ataque = null; M.enfria = rnd(...T.espera); f.e = 'aparta'; f.t = 0; f.p = null; return; } if (a.dado || !M.op.vuela || d > .82 || cara > 1.3) return; a.dado = true; const { tapa, esquiva } = M.pega(T.salto, 'embestida', 2.4); if (esquiva) return M.esquivado(); if (!M.vivo || M.est === 'caido') return; const atras = _a.set(M.P.x - J.pos.x, 0, M.P.z - J.pos.z).normalize().clone(); if (tapa) { M.ataque = null; M.tumbar(atras, .9); return; } if (J.vivo && M.manos + M.pies > 1 && !J.preso && Math.random() < .65) { M.ataque = null; if (M.est === 'salto') { M.y0 = 0; M.estar('libre'); } M.agarra = true; f.tira = 0; J.atrapar(M, 3.4, 'pierna'); M.suceso('golpe', M.pecho(), .9); } return;
  }
  // dentellada: recoge el cuello, y sale
  M.mira = a.t < a.golpe * .7 ? J.pos : null; M.E.cuelloX.v += (a.t < a.golpe - .1 ? -34 : 90) * dt; if (a.t > a.golpe - .1 && a.t < a.golpe) M.lat.addScaledVector(M.frente(_a), 26 * dt); if (!a.dado && a.t >= a.golpe) { a.dado = true; if (d < 1.3 && cara < .9) { const { esquiva, tapa } = M.pega(T.muerde, 'corta', 1); if (esquiva) M.esquivado(); else if (tapa && M.vivo && M.est !== 'caido') M.aturdido = .5; SO.son('m_chapa', { v: .5, p: M.P, r: 1.7 }); } } if (a.t > a.fin && M.ataque === a) { M.ataque = null; M.enfria = rnd(...T.espera); f.golpesS = (f.golpesS || 0) + 1; if (f.golpesS % 2) { f.e = 'aparta'; f.t = 0; f.p = null; } }
}
/** te tiene de la pierna: tira de ti hacia atrás, a tirones, hasta que te sueltes */
function arrastra(M, J, T, dt) {
  const f = M.f; f.tira += dt; const v = _a.set(M.P.x - J.pos.x, 0, M.P.z - J.pos.z), n = v.length() || 1; v.divideScalar(n); const tiron = Math.max(0, Math.sin(f.tira * 7)) ** 2, k = 1 - Math.exp(-9 * dt); M.mira = J.pos; M.parar(); M.lat.x += (v.x * 2.3 * tiron - M.lat.x) * k; M.lat.z += (v.z * 2.3 * tiron - M.lat.z) * k; M.E.cuelloZ.v += Math.sin(f.tira * 22) * 60 * dt; M.E.cuelloX.v += 20 * dt; M.E.alto.v -= .5 * dt;
  const x = M.P.x - v.x * .78, z = M.P.z - v.z * .78; J.pos.x += (x - J.pos.x) * k; J.pos.z += (z - J.pos.z) * k; J.choca(J.pos); if (hyp(M.P.x - J.pos.x, M.P.z - J.pos.z) > 1.5) M.lat.multiplyScalar(.5); if ((f.mella = (f.mella ?? .6) - dt) < 0) { f.mella = .7; J.hp = Math.max(1, J.hp - T.tira * M.car.dano); J.tHerida = 0; J.temblor(.25); J.entrada.temblar(.5, .5, 90); M.suceso('sacude', M.P, .8); SO.son('m_arrastre', { v: .4, p: J.pos.clone() }); } if (!J.preso) M.agarra = false;
}

// ================================================ Farolero: la luz
function linterna(M, J, T) {
  const cj = [-4.1, 4.1, -3.1, 3.1]; M.dentro = p => { p.x = C(p.x, cj[0], cj[1]); p.z = C(p.z, cj[2], cj[3]); return p; };
  /** cuánta luz suya te da: candelas entre distancia al cuadrado, cero si hay algo en medio. Se miran la cabeza y el pecho */
  M.alumbra = J => { if (M.ciego || !M.vivo) return 0; const l = M.luz.getWorldPosition(_a); let m = 0; for (const h of [J.alto - .1, J.alto * .6]) { _b.set(J.pos.x, h, J.pos.z); if (!tapado(l, _b, M.cols)) m = Math.max(m, M.fuerza * M.brillo / Math.max(.25, l.distanceToSquared(_b))); } return m; };
  const h = M.haz = new THREE.SpotLight(0xffdca0, 0, 16, T.ancho, .5, 2), cg = new THREE.ConeGeometry(Math.tan(T.ancho) * 4.4, 4.4, 40, 1, true).translate(0, -2.2, 0).rotateX(-Math.PI / 2), cm = M.cono = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 0 } }, vertexShader: 'varying float z; varying vec3 n, v; void main(){ z = position.z / 4.4; n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.); v = -q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform float f; varying float z; varying vec3 n, v; void main(){ float a = pow(abs(dot(normalize(n), normalize(v))), 1.8); gl_FragColor = vec4(vec3(1., .74, .4) * f * a * pow(clamp(1. - z, 0., 1.), 1.6) * .2 * smoothstep(.4, 2., length(v)), 1.); }' })); cm.userData.sinAO = true; cm.raycast = () => {}; cm.frustumCulled = false; h.castShadow = true; h.shadow.mapSize.setScalar(M.op_sombra || 512); h.shadow.camera.near = .2; h.shadow.bias = -.0008; h.shadow.normalBias = .012; h.shadow.radius = 2.5; M.scene.add(h, h.target, cm); M.apunta_ = new V3();
  /** recoge la luz del candil en un haz (la sala se apaga alrededor de ti) y lo lleva hacia donde estás, tarde: si te mueves deprisa lo dejas atrás un momento. true si te da de lleno */
  M.enfoca = (dt, J, f) => {
    const on = /foco|baja/.test(f.e) && !M.ciego && M.vivo && !M.enSuelo && f.apaga <= 0, k = f.haz = am(f.haz || 0, on ? 1 : 0, on ? 9 : 14, dt), a = M.apunta_, l = M.luz.getWorldPosition(h.position); h.intensity = T.haz * k * M.brillo; M.fuerza = (M.f0 ||= M.fuerza) * (1 - .75 * k); h.shadow.autoUpdate = k > .02; cm.visible = k > .02; cm.material.uniforms.f.value = k; if (!on) { a.copy(f.visto || M.P); return false; }
    const q = _c.set(f.visto.x, J.alto * .62, f.visto.z), z = 1 - Math.exp(-T.sigue * dt); if (f.sin > .6) q.add(_b.set(Math.sin(M.t * 2.1) * .7, 0, Math.cos(M.t * 1.7) * .7)); if (f.da) q.addScaledVector(J.v, .13); a.lerp(q, z); h.target.position.copy(a); h.target.updateMatrixWorld(); h.updateMatrixWorld(); cm.position.copy(l); cm.lookAt(a); _b.copy(a).sub(l).normalize(); let da = false; for (const y of [J.alto - .12, J.alto * .55]) { const u = _c.set(J.pos.x, y, J.pos.z).clone(), v = u.clone().sub(l).normalize(); if (v.angleTo(_b) < T.ancho * .7 && !tapado(l, u, M.cols)) da = true; } f.da = da; if (da) J.enLuz = Math.max(J.enLuz || 0, .15); return da;
  };
  M.zonaGolpe = v => v && /cisne|rotor|brazo|pert|garra/.test(v) ? 'brazo' : v && /candil|cristal|cadena/.test(v) ? 'pierna' : 'cuerpo';
  const cerca = L => { let m = null, dm = 9; for (const n of L) { if (!M.tieneParte(n)) continue; const d = M.punto(n, _b).distanceTo(_c.set(J.pos.x, J.alto - .3, J.pos.z)); if (d < dm) { dm = d; m = n; } } return m; };
  M.sitioGolpe = (g, S) => S.mira && M.tieneParte(S.mira) ? S.mira : g.pega === 'pierna' || g.pega === 'cadera' ? cerca(['candil', 'cuerpo']) : g.pega === 'agarra' ? cerca(['pertiga1', 'cisne1', 'cisne2', 'cisne3']) : g.pega === 'mira' ? null : cerca(['cisne1', 'cisne2', 'cisne3']);
  M.parado = d => { if (M.f.con === 'grapa') { SO.son('m_tuerca', { v: .7, r: 1.4, p: J.pos.clone().setY(1.3) }); return; } M.ataque = null; M.pertObj = [0, 0, 0]; M.V.addScaledVector(d, 2.2); M.V.y -= .4; M.aturdido = 1.6; M.f.bajo = 2.4; M.kick.vx += 9; M.locas = 1.4; };      // lo que se clava en el cobre no le duele a nadie
}
function estoca(M, J, T, dt, d) { const a = M.ataque; a.t += dt; M.mira = J.pos; M.altoObj = T.bajo; if (a.t > a.golpe - .12) M.pertObj = [74, -36, 8]; if (!a.dado && a.t >= a.golpe) { a.dado = true; M.V.addScaledVector(_a.set(J.pos.x - M.P.x, 0, J.pos.z - M.P.z).normalize(), 1.1); if (M.util('pertiga') && d < 1.55 && M.P.y < 1.95) { const { esquiva } = M.pega(T.estoca, 'pertiga', 1.6); if (esquiva) { M.esquivado(); M.f.bajo = 1.8; } } } if (a.t > a.fin && M.ataque === a) { M.ataque = null; M.pertObj = [0, 0, 0]; M.enfria = rnd(...T.espera); } }

// ================================================ Capataz: el oficio de mandar
/** abierto, de frente casi no le entra nada. Embiste aunque lo tengas encima, y al enfriarse enseña el radiador: esa es la respuesta */
function abierto(dt, p, M, T) {
  const f = M.f; if (M.ocupada) return; f.tCarga = (f.tCarga ?? .5) - dt; f.tG = (f.tG || 0) - dt; const d = hyp(p.x - M.P.x, p.z - M.P.z), e = Math.abs(ang(Math.atan2(p.x - M.P.x, p.z - M.P.z) - M.yaw)), q = M.ciego ? new V3(p.x + rnd(-1.6, 1.6), 0, p.z + rnd(-1.6, 1.6)) : p;
  if (f.tCarga < 0 && e < .6 && d < 10 && M.carga(q)) { f.tCarga = rnd(...T.carga); return; }
  if (f.tG < 0) { f.tG = .2; if (d < 2.6 && e > 1.9 ? M.vapor() : d < 2 && (f.nG = (f.nG || 0) + 1) % 3 ? M.barrido(p) : d < 3 && M.golpear(p)) { f.tG = rnd(.4, .8); return; } }
  if (d > 2) M.ir(q, 1.2); else M.parar();
}
// segundos hasta que llega cada golpe suyo
const LLEGA = { vara: .77, empujon: .67, remaches: .95, carga: 1.05, barrido: .92, golpear: 1.1, vapor: .7 };
function jefe(M, J, T) {
  const at = { fin: 9 }, empieza = M.empieza.bind(M), pega = M.pega, cerca = L => { let m = null, dm = 9; for (const n of L) { if (!M.tieneParte(n)) continue; const d = M.punto(n, _b).distanceTo(_c.set(J.pos.x, J.alto - .3, J.pos.z)); if (d < dm) { dm = d; m = n; } } return m; };
  Object.defineProperties(M, { ataque: { get: () => M.vivo && M.est in LLEGA ? Object.assign(at, { n: M.est, t: M.te, golpe: LLEGA[M.est] }) : null, set() {}, configurable: true }, enSuelo: { get: () => !M.vivo || !!M.caido, configurable: true } }); M.chapaC = 0x5f6a72; M.tono = .72;
  /** lo tienes de espaldas: ahí están los pasadores y el radiador */
  M.deEspaldas = () => Math.cos(Math.atan2(J.pos.x - M.P.x, J.pos.z - M.P.z) - M.yaw) < -.35;
  M.empieza = (e, op) => e in LLEGA && M.equipo?.toca && !M.equipo.toca(M) ? false : empieza(e, op);
  M.pega = (d, n, extra) => pega((J.robots || []).some(r => r !== M && r.vivo) ? d * T.conOtros : d * T.solo, n === 'carga' ? 'embestida' : n, extra);      // la carga rompe la guardia como la embestida del R-7
  M.zonaGolpe = v => !v ? 'cuerpo' : /cabeza|piloto/.test(v) ? 'cabeza' : /brazo|puno|hombro/.test(v) ? 'brazo' : /rodilla|pie|cadera/.test(v) ? 'pierna' : 'cuerpo';
  M.sitioGolpe = (g, S) => M.expuesto && M.deEspaldas() ? 'radiador' : S.mira && M.tieneParte(S.mira) ? S.mira : g.pega === 'pierna' || g.pega === 'cadera' ? cerca(['rodillaD', 'rodillaI']) || 'torso' : g.pega === 'agarra' || g.pega === 'brazo' ? cerca(['antebrazoD', 'antebrazoI']) || 'torso' : g.pega === 'cabeza' && (M.caido || M.tA >= 0) && M.tieneParte('cabeza') ? 'cabeza' : 'torso';
  M.parado = () => { if (!M.vivo || !/vara|empujon|barrido/.test(M.est)) return; for (const l of M.L) if (l.libre) M.planta(l); M.estar('tambalea'); M.hecho = {}; M.aturdido = 1.3; M.sacudon(0, -2.4, rnd(-1, 1)); };
  /** desde dónde le llega: 1 de cara, -1 por la espalda */
  const lado = () => Math.cos(Math.atan2(J.pos.x - M.P.x, J.pos.z - M.P.z) - M.yaw);
  /** la taquilla: delante es puerta doble, rebota; detrás la chapa cede. Tirado en el suelo no hay puerta que valga */
  const pegado = M.golpe;
  M.golpe = (parte, p, n, dir, d, o = {}) => {
    if (o.tipo === 'explosion' || M.caido) return pegado(parte, p, n, dir, d, o);
    const c = lado(), delante = c > .35, detras = c < -.35; if (delante && M.zonaDe(parte) === 'radiador') parte = 'torso';      // desde delante no se llega al radiador
    const z = M.zonaDe(parte), chapa = z === 'torso' || z === 'radiador' || z.startsWith('falda'), placas = M.tA >= 0 && M.placas.length > 0;
    // abierto y con placas, lo de delante ya lo frena dañar(): aquí no se resta otra vez
    if (chapa && z !== 'radiador' && !(delante && placas)) d *= delante ? T.frente : detras ? T.espalda : T.lado;
    const r = pegado(parte, p, n, dir, d, o); if (!p || !chapa) return r;
    if (delante) { rebota(p, n); r.dura = true; } else if (detras) cede(p, dir, r);
    return r;
  };
  const rebota = (p, n) => { J.F.chispas(p, n?.clone() || M.frente(), 34, 1.3, 0xfff1c4); J.F.destello?.(p, 4, .07); SO.rebote(p, 1.4); SO.pitido(2300, 1500, .16, .055, 'triangle', .5, p); SO.son('m_yunque', { v: .5, p, r: 1.45 }); J.temblor(.14); J.v.addScaledVector(_a.set(J.pos.x - M.P.x, 0, J.pos.z - M.P.z).normalize(), .9); };
  /** cada golpe por detrás hunde más la chapa y suelta lamas; al tercero seguido pierde el paso */
  const cede = (p, dir, r) => {
    const f = M.f, atras = dir.clone().negate(); f.cedido = (f.cedido || 0) + 1; M.forma('torso', 'abollada', Math.min(1, Math.max(f.cedido * .12, M.grado('torso') / 3))); for (const k of [1, 3, 5]) M.vLamas[k - 1] += rnd(2, 5);
    J.F.chispas(p, atras, 22, 1, 0xff8a30); J.F.esquirla?.(p, atras, 3, 0x5d655a, 1.2); SO.son('m_plancha', { v: .75, r: rnd(.55, .72), p }); SO.son('m_desgarro', { v: .28, r: rnd(.7, .9), p, en: .03 }); M.sacudon(0, 1.6, rnd(-.7, .7));
    if (r.muerto) return; f.seguidos = M.t - (f.tSeguido ?? -9) < 1.5 ? f.seguidos + 1 : 1; f.tSeguido = M.t;
    if (M.tA < 0 && f.seguidos >= 3 && M.est === 'libre' && M.t - (f.tTambaleo ?? -9) > 6) { f.tTambaleo = M.t; f.seguidos = 0; for (const l of M.L) if (l.libre) M.planta(l); M.estar('tambalea'); M.hecho = {}; SO.son('m_viga', { v: .5, r: .8, p }); }
  };
  /** el vapor de humo.js, pegado a la espalda mientras dura. main.js crea H después de cargar las máquinas: se busca al usarlo */
  let chorro = null; const boca = () => { const t = M.N.torso; t.updateWorldMatrix(true, false); t.localToWorld(chorro.p.set(0, .34, -.52)); chorro.dir.set(0, .28, -1).transformDirection(t.matrixWorld); };
  const sopla = (dura, tam) => { const H = globalThis.DEMO?.H; if (!H?.vapor) return; chorro?.parar(); chorro = H.vapor(M.punto('radiador'), M.frente().negate(), { dura, tam }); boca(); };
  const oye = M.alSonar; M.alSonar = (e, m) => { oye?.(e, m); if (e.n === 'vapor') sopla(e.dura, .55); else if (e.n === 'radiador_abre') sopla(e.dura - .3, .32); };
  /** es lento de cintura, y más con un golpe en marcha: se le rodea. Si le dura demasiado alguien detrás, chirría y se revuelve */
  const paso = M.paso.bind(M); M.paso = (dt, q) => {
    const f = M.f; if (f && M.vivo && J?.pos) {
      const cerca = hyp(J.pos.x - M.P.x, J.pos.z - M.P.z) < 2, libre = M.est === 'libre'; f.detras = cerca && libre && lado() < -.35 ? (f.detras || 0) + dt : Math.max(0, (f.detras || 0) - dt); f.vuelta = (f.vuelta || 0) - dt;
      if (f.detras > T.revuelve) { f.detras = 0; f.vuelta = .9; M.sacudon(0, 0, 2); SO.son('m_chirrido', { v: .7, r: .7, p: M.P }); }
      M.agil = M.t < f.quieto ? .1 : f.vuelta > 0 ? T.revuelta : libre || M.est === 'carga' ? T.gira : T.pegando;
    }
    paso(dt, q); if (chorro) { if (chorro.fin || !M.vivo) { chorro.parar(); chorro = null; } else boca(); }
  };
  const nace = M.nacer; M.nacer = (o = {}) => { chorro?.parar(); chorro = null; M.agil = T.gira; return nace(o); };
  /** por la espalda y cerrado: cada pasador que le quites es una placa que no se podrá echar */
  M.accion = () => {
    if (!M.vivo || M.tA >= 0 || M.caido || J.preso || !J.vivo || J.pelea.lado.izq.objeto && J.pelea.lado.der.objeto || !M.deEspaldas()) return null; const s = Math.sin(J.yaw), c = Math.cos(J.yaw), x = J.pos.x - s * .55, z = J.pos.z - c * .55; let m = null, dm = .6; for (const q of M.pasadores) if (q.puesto) { const d = hyp(q.p.x - x, q.p.z - z); if (d < dm) { dm = d; m = q.k; } }
    // con la mano en el pasador no se entera: no se revuelve mientras tiras
    if (m && J.entrada.mano.usar) { M.f.quieto = M.t + .15; M.f.detras = 0; M.parar(); }
    return m && { id: 'pasador', texto: 'Quitarle el pasador', mantener: .8, M, hacer() { const p = M.punto('pasador' + m); if (!M.quitarPasador(m)) return; J.pelea.gestoUsar?.('fino'); SO.son('m_barra', { v: .4, p, r: 1.7 }); SO.son('m_tuerca', { v: .5, p, en: .08 }); M.equipo?.anota('pasador', M, m); } };
  };
}

/** Las grapas vuelan de verdad: se ven venir, se esquivan, se paran y las que fallan se quedan clavadas */
export function grapas(scene, J, F, blancos) {
  const geo = new THREE.BoxGeometry(.012, .012, .085), mat = new THREE.MeshStandardMaterial({ color: 0xc9b48a, metalness: 1, roughness: .35, emissive: 0xff5a18, emissiveIntensity: 1.6 }), L = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(geo, mat); m.visible = false; m.raycast = () => {}; m.userData.sinAO = true; scene.add(m); return { m, on: false, t: 0, v: new V3() }; }), ray = new THREE.Raycaster(); ray.firstHitOnly = true; let i = 0;
  return {
    mat, sale(e, M, d = FIERA.farolero.grapa, n = 'grapa') { const g = L[i++ % L.length]; Object.assign(g, { on: true, t: 0, M, d, n }); g.m.visible = true; g.m.position.copy(e.p); g.v.copy(e.dir).multiplyScalar(15); g.m.lookAt(_a.copy(e.p).add(e.dir)); },
    paso(dt) {
      for (const g of L) { if (!g.m.visible) continue; g.t += dt; if (!g.on) { if (g.t > 9) g.m.visible = false; continue; } const p = g.m.position, n = g.v.length() * dt, dir = _a.copy(g.v).normalize(); _b.set(J.pos.x - p.x, 0, J.pos.z - p.z); const u = C(_b.x * dir.x + _b.z * dir.z, 0, n), x = p.x + dir.x * u - J.pos.x, z = p.z + dir.z * u - J.pos.z, y = p.y + dir.y * u; if (hyp(x, z) < .27 && y > .1 && y < J.alto + .1 && J.vivo) { g.on = g.m.visible = false; g.M.pega(g.d, g.n, .5); F.chispas(_c.copy(p).clone(), dir.clone().negate(), 5, .4); continue; } ray.set(p, dir); ray.far = n + .02; const h = ray.intersectObjects(blancos(), true).find(q => q.object.visible && q.object.userData.sup && !q.object.userData.parte); if (h) { g.on = false; g.t = 0; p.copy(h.point); F.chispas(h.point.clone(), dir.clone().negate(), 9, .6); SO.son('m_tuerca', { v: .45, r: 1.8, p: h.point }); continue; } p.addScaledVector(g.v, dt); if (g.t > 2) g.on = g.m.visible = false; }
    }, limpiar() { for (const g of L) g.on = g.m.visible = false; }
  };
}

/** La bocina viene soldada a la malla del cuello: se separa por triángulos sueltos para poder arrancarla: es lo que asoma más de tres centímetros por delante del cuello */
export function separarBocina(base) {
  const cu = base.getObjectByName('cuello'), m = cu?.children.find(o => o.isMesh); if (!m || base.getObjectByName('bocina')) return null; m.updateMatrix(); const g = m.geometry, P = g.attributes.position, I = g.index, n = P.count, padre = Int32Array.from({ length: n }, (_, i) => i), raiz = i => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; }, junta = (a, b) => { a = raiz(a); b = raiz(b); if (a !== b) padre[a] = b; }, vistos = new Map(), p = new V3();
  for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(5) + ',' + P.getY(i).toFixed(5) + ',' + P.getZ(i).toFixed(5); if (vistos.has(k)) junta(i, vistos.get(k)); else vistos.set(k, i); } for (let i = 0; i < I.count; i += 3) { junta(I.getX(i), I.getX(i + 1)); junta(I.getX(i), I.getX(i + 2)); }
  const caja = new Map(); for (let i = 0; i < n; i++) { const r = raiz(i); p.fromBufferAttribute(P, i).applyMatrix4(m.matrix); let c = caja.get(r); if (!c) caja.set(r, c = new THREE.Box3()); c.expandByPoint(p); } const A = [], B = []; for (let i = 0; i < I.count; i += 3) (caja.get(raiz(I.getX(i))).min.z > .03 ? B : A).push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); if (!B.length || !A.length) return null;
  const h = g.clone(); g.setIndex(A); h.setIndex(B); g.boundsTree = null; h.boundsTree = null; h.computeBoundingBox(); const no = new THREE.Group(), eje = new V3(0, .06, .05), q = new THREE.Mesh(h, m.material); no.name = 'bocina'; no.rotation.order = 'YZX'; no.position.copy(eje); q.applyMatrix4(m.matrix); q.position.sub(eje); no.add(q); cu.add(no); return no;
}
/** Carga y deja listas las máquinas de la lista. op: { renderer, scene, F, J, cols, alta, blancos, viste, dano } */
export async function traer(lista, op) {
  const { renderer, scene, F, J, cols, alta } = op, bases = {}; let G = null; const L = [];
  for (const n of lista) { const base = await (bases[n] ||= cargarMaquina(renderer, `assets/${n}.glb`)); if (n === 'podenco') separarBocina(base); const M = new CLASE[n](base, scene, { F, cols, alSonar: e => suena(e, SO), sombra: alta ? 512 : 0, luz: n === 'farolero' ? 10 : undefined }); M.op_sombra = alta ? 1024 : 512; if (n !== 'podenco') M.grapas = G ||= grapas(scene, J, F, op.blancos); M.alVestir = op.viste; M.equipo = op.equipo || null; vestir(M, J, op); M.nacer({ p: new V3(0, n === 'farolero' ? 2.6 : 0, -1), alto: 2.6 }); L.push(M); }
  L.grapas = G; L.reparte = ojo => Farolero.repartir(L.filter(m => m.QUIEN === 'farolero'), ojo); return L;
}
