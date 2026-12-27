// Capataz: el armario del encargado. De pie manda; cuando se ve perdido se abre y embiste con las mismas piezas. Todo pesa: anticipa, cae, topa y rebota, y cada placa suena al encajar.
// La transformación es la misma cuenta que abre() en tools/demo/capataz.py. Tablas y sucesos, en docs/produccion/maquinas.md.
import * as THREE from 'three';
import { Maquina, Pendulo, C, L, G, PI2, rnd, am, ang, su } from './maquina.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, abs = Math.abs, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, Y = new V3(0, 1, 0), EX = new V3(1, 0, 0);
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _n = new V3(), _q = new Q4(), _q2 = new Q4(), _m = new M4(), _e = new THREE.Euler(0, 0, 0, 'YZX');
const v3 = (x, y, z) => new V3(x, y, z), tramo = (t, a, b) => C((t - a) / (b - a), 0, 1), cae = u => u ** 2.2, LADOS = ['D', 'I'], K4 = [1, 2, 3, 4];

// ---- medidas, las de capataz.py en ejes de three: x su izquierda, y arriba, z delante
const PEL = 1, BIS = v3(0, 1.14, .235), HX = .325, HOMBRO = v3(HX, .62, -.235), CADERA = v3(.155, -.025, -.02), LA = .5, LB = .57, PA = hyp(.43, .015), PB = hyp(.435, .015), AU = -Math.asin(.015 / PA), AL = Math.asin(.015 / PB), TOB = .11;
const GIRO = 78 * G, SALE = .22, ALARGA = .2, BAJA = .229, PLACA_Y = 1.11, PLACA_H = .53, TECHO = 1.465;
export const T_ABRE = 2.6, T_PLACA = { 1: 1.5, 2: 1.75, 3: 2, 4: 2.2 }, T_PLACA_DURA = .4, T_FRIO = 1.8;
/** ms de aviso, daño y alcance de cada ataque: los de docs/plan/combate.md */
export const ATAQUES = {
  vara: { aviso: .7, dano: 28, alcance: 2.2, arco: 70 }, empujon: { aviso: .6, dano: 10, alcance: 1.45, arco: 90, empuje: 4 }, remaches: { aviso: .9, dano: 10, balas: 3 }, silbar: { aviso: 1 },
  carga: { aviso: 1, dano: 40, alcance: 1.55, arco: 110, empuje: 7 }, barrido: { aviso: .8, dano: 30, alcance: 2.1, arco: 150, empuje: 3 }, golpear: { aviso: 1.1, dano: 25, alcance: 3, arco: 360, empuje: 2 }, vapor: { aviso: .7, dano: 5, dura: 2.5 }
};
const RITMO = {
  pie: { v: 1.6, T: .86, d: .6, h: .085, f: { pieD: 0, pieI: .5 } }, cojo: { v: .9, T: .62, d: .46, h: .1, f: { pieD: 0, pieI: 0 } },
  cuatro: { v: 1.2, T: 1.02, d: .68, h: .09, f: { pieI: 0, manoI: .25, pieD: .5, manoD: .75 } }, carga: { v: 5.5, T: .5, d: .25, h: .2, f: { pieD: 0, pieI: .07, manoI: .48, manoD: .54 } }, gatea: { v: .32, T: 1.5, d: .62, h: .1, f: { manoD: 0, manoI: .5, pieD: .5, pieI: 0 } }
};
/** pista de claves [segundo, valor, forma]: 'g' acelera y para en seco (el golpe), 's' sale rápido y se frena */
const pista = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [t0, a] = K[i - 1], [t1, b, f] = K[i], u = (t - t0) / (t1 - t0); return L(a, b, f === 'g' ? u ** 2.6 : f === 's' ? 1 - (1 - u) ** 3 : su(u)); } return K[K.length - 1][1]; };
const pistaV = (t, K, r) => { if (t <= K[0][0]) return r.copy(K[0][1]); for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [t0, a] = K[i - 1], [t1, b, f] = K[i], u = (t - t0) / (t1 - t0); return r.lerpVectors(a, b, f === 'g' ? u ** 2.6 : f === 's' ? 1 - (1 - u) ** 3 : su(u)); } return r.copy(K[K.length - 1][1]); };
/** dos huesos en el espacio, de H a T, doblando hacia `polo`. Deja en qA el giro del primero y devuelve el del segundo sobre X; `mal` dice cuánto falta para llegar */
let mal = 0; function dosHuesos(H, T, la, lb, polo, signo, au, al, qA) {
  const d = _a.copy(T).sub(H), r = d.length() || 1e-4, D = C(r, abs(la - lb) * 1.02, (la + lb) * .9995); mal = r / (la + lb); d.divideScalar(r); const n = _n.copy(d).cross(polo).multiplyScalar(signo); if (n.lengthSq() < 1e-6) n.set(1, 0, 0); n.normalize();
  const c = Math.acos(C((la * la + D * D - lb * lb) / (2 * la * D), -1, 1)), k = Math.acos(C((la * la + lb * lb - D * D) / (2 * la * lb), -1, 1)), y = _b.copy(d).applyAxisAngle(n, signo * c).negate(), z = _c.copy(n).cross(y); _m.makeBasis(n, y, z); qA.setFromRotationMatrix(_m).multiply(_q.setFromAxisAngle(EX, -au)); return signo * (k - Math.PI) + au - al;
}

// ---- vapor y polvo: una sola nube de puntos por máquina
let _bola; const bola = () => { if (_bola) return _bola; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient?.(32, 32, 2, 32, 32, 31); if (a) { a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(.45, 'rgba(255,255,255,.38)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); } return _bola = new THREE.CanvasTexture(c); };
class Nube {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0; this.q = Array(n).fill(null); const g = new THREE.BufferGeometry(), at = (k, t) => { const a = new THREE.BufferAttribute(new Float32Array(n * t), t); g.setAttribute(k, a); return a; }; this.po = at('position', 3); this.co = at('color', 4); this.ta = at('tam', 1);
    const m = this.mat = new THREE.PointsMaterial({ map: bola(), transparent: true, depthWrite: false, vertexColors: true, size: 1 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size; attribute float tam;').replace('gl_PointSize = size;', 'gl_PointSize = size * tam;'); }; this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.raycast = () => {}; this.o.renderOrder = 3; scene.add(this.o); this.vivas = 0;
  }
  echa(p, v, { t = 1, a = .3, r0 = .1, r1 = .6, c = 0xb9c2c8, sube = .5, roce = 1.6 } = {}) { const j = this.i++ % this.n, k = _col.set(c); this.q[j] = { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, t: 0, T: t, a, r0, r1, sube, roce, r: k.r, g: k.g, b: k.b }; this.vivas = Math.max(this.vivas, t); }
  paso(dt) {
    if (this.vivas <= 0) { this.o.visible = false; return; } this.o.visible = true; this.vivas -= dt; const P = this.po.array, K = this.co.array, S = this.ta.array;
    for (let j = 0; j < this.n; j++) { const q = this.q[j]; if (!q) { K[j * 4 + 3] = 0; S[j] = 0; continue; } q.t += dt; const u = q.t / q.T; if (u >= 1) { this.q[j] = null; K[j * 4 + 3] = 0; S[j] = 0; continue; } const f = Math.exp(-q.roce * dt); q.vx *= f; q.vz *= f; q.vy = q.vy * f + q.sube * dt; q.x += q.vx * dt; q.y = Math.max(.04, q.y + q.vy * dt); q.z += q.vz * dt; P[j * 3] = q.x; P[j * 3 + 1] = q.y; P[j * 3 + 2] = q.z; K[j * 4] = q.r; K[j * 4 + 1] = q.g; K[j * 4 + 2] = q.b; K[j * 4 + 3] = q.a * Math.min(1, u * 8) * (1 - u) ** 1.3; S[j] = L(q.r0, q.r1, 1 - (1 - u) ** 2); }
    this.po.needsUpdate = this.co.needsUpdate = this.ta.needsUpdate = true;
  }
  quitar() { this.o.removeFromParent(); this.o.geometry.dispose(); this.mat.dispose(); }
}
const _col = new THREE.Color();

export class Capataz extends Maquina {
  static AJ = { anda: 1.6, carga: 5.5, gira: 1.9, giraAbierto: 1.5, frente: .25, abre: .45, humo: 0x7f8a92, polvo: 0x6d675d, ojo: 1.8, brasa: 7 };
  /** op.luz: candelas del radiador abierto (0, sin luz) · op.humo: color del vapor según la hora */
  constructor(base, scene, op = {}) {
    super(base, scene, op, { torso: 250, cabeza: 75, brazoD: 100, brazoI: 100, rodillaD: 75, rodillaI: 75, radiador: 125, falda1: 60, falda2: 60, falda3: 60, falda4: 60 }); this.QUIEN = 'capataz'; this.tipo = 'CAPATAZ'; this.CUERPO = 'torso'; this.CHAPA = 'torso';
    const Z = this.ZONA = {}; for (const n of ['torso', 'pelvis', 'puertaD', 'puertaI', 'taza', 'gafas', 'llaves', 'trapo', 'vara1', 'vara2', 'pasador1', 'pasador2', 'pasador3', 'pasador4']) Z[n] = 'torso'; for (const n of ['cabeza', 'piloto']) Z[n] = 'cabeza'; for (const n of ['radiador', 'brasa', 'lama1', 'lama2', 'lama3', 'lama4', 'lama5']) Z[n] = 'radiador'; for (const k of K4) Z['falda' + k] = 'falda' + k; this.EJE = { radiador: 'radiador' };
    for (const n of LADOS) { for (const h of ['hombro', 'brazo', 'antebrazo', 'puno']) Z[h + n] = 'brazo' + n; for (const h of ['cadera', 'rodilla', 'pie']) Z[h + n] = 'rodilla' + n; this.EJE['brazo' + n] = 'antebrazo' + n; }
    this.humo = op.humo ?? Capataz.AJ.humo; this.fuerza = op.luz ?? 7; this.nube = new Nube(scene); if (this.fuerza) this.luz = new THREE.PointLight(0xff6a22, 0, 5, 2); this.nacer();
  }
  /** abierto: sale ya abierto. floja: 'D' o 'I', llega con esa rodilla a punto de romperse */
  nacer({ p = null, yaw = 0, abierto = false, floja = null } = {}) {
    this.montar(); const N = this.N; if (p) this.P.copy(p); this.yaw = yaw;
    Object.assign(this, { tA: abierto ? 9 : -1, uP: { 1: 0, 2: 0, 3: 0, 4: 0 }, tP: {}, atasco: {}, balas: {}, pin: { 1: true, 2: true, 3: true, 4: true }, tomadas: {}, vel: 0, vObj: 0, girando: 0, fase: 0, destino: null, mira: null, cerebro: null, op: {}, hecho: {}, sw: {}, puerta: { D: { a: 0, v: 0, suelta: false }, I: { a: 0, v: 0, suelta: false } }, tum: 0, vTum: 0, caido: false, saltos: 0, empuja: new V3(), calor: 0, lamas: [0, 0, 0, 0, 0], vLamas: [0, 0, 0, 0, 0], ojo: 1, aliados: 1, tVapor: 0, caePlaca: { 1: 0, 2: 0, 3: 0, 4: 0 }, tQuieto: 0, enMano: 1, sinVara: false, ik: abierto ? 1 : 0, ciego: false, aturde: 0, tFrio: 0, adios: 0 });
    this.E = Object.fromEntries('px py pz rx ry rz tx ty tz cx cy cz bxD bzD axD eD bxI bzI axI eI vx vz vy'.split(' ').map(k => [k, { x: 0, v: 0 }])); this.K = Object.fromEntries('y rx rz tx'.split(' ').map(k => [k, { x: 0, v: 0 }])); for (const k of K4) { this.sw[k] = { a: 0, v: 0, z: 0, vz: 0 }; if (abierto) { this.uP[k] = 1; this.tP[k] = 9; } }
    this.L = []; for (const n of LADOS) { const s = n === 'D' ? -1 : 1; this.L.push({ n: 'pie' + n, lado: n, s, mano: false }, { n: 'mano' + n, lado: n, s, mano: true }); } for (const l of this.L) Object.assign(l, { p: new V3(), de0: new V3(), ry: yaw, ry0: yaw, ap: true, kv: 0, q: .5, phi: 0, e: l.mano ? ALARGA : 0, error: 0, libre: false, rod: new V3(), rig: 0, z: 'rodilla' + l.lado, doble: 0, plano: 1 }); for (const l of this.L) if (l.mano) l.z = 'brazo' + l.lado; for (const l of this.L) this.casa(l, l.p, true);
    if (this.luz) { N.torso.add(this.luz); this.luz.position.set(0, .1, -.72); this.luz.intensity = 0; } for (const k of ['brasa', 'piloto']) N[k].traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.castShadow = false; this.mats.push(o.material); this['m_' + k] = o.material; } }); this.colOjo = this.m_piloto.emissive.clone();
    const pe = (n, o) => new Pendulo(N[n], o); this.pend = { llaves: pe('llaves', { w: 9, z: .1, lim: 50 }), trapo: pe('trapo', { w: 6.5, z: .22, lim: 28, empuja: .7 }), gafas: pe('gafas', { w: 8, z: .1, lim: 75, empuja: .5 }), taza: pe('taza', { w: 10, z: .12, lim: 80, empuja: .5 }) };
    this.vm = new V3(); this.velMundo = v => v.copy(this.vm); this.Mp = new M4(); this.Mt = new M4(); this.qp = new Q4(); this.qt = new Q4(); for (const l of this.L) this.casa(l, l.p); if (floja) { this.hp['rodilla' + floja] = this.VIDA['rodilla' + floja] * .3; this.forma('rodilla' + floja, 'abollada', 1); this.pie(floja).doble = 1; } this.o = {}; this.pose(0); if (abierto) this.cuelgaVara();
  }
  // ---- espacio
  aMundo(l, v = new V3()) { const s = sin(this.yaw), c = cos(this.yaw), x = l.x, z = l.z; return v.set(this.P.x + x * c + z * s, this.P.y + l.y, this.P.z - x * s + z * c); }
  aRaiz(w, v = new V3()) { const s = sin(this.yaw), c = cos(this.yaw), x = w.x - this.P.x, z = w.z - this.P.z; return v.set(x * c - z * s, w.y - this.P.y, x * s + z * c); }
  pie(n) { return this.L.find(l => !l.mano && l.lado === n); }
  mano(n) { return this.L.find(l => l.mano && l.lado === n); }
  va(l) { return this.util(l.z); }
  // ---- qué le queda
  get abierto() { return this.tA >= T_ABRE; }
  get brazos() { return LADOS.filter(n => this.util('brazo' + n)); }
  get piernas() { return LADOS.filter(n => this.util('rodilla' + n)); }
  /** el radiador está a la vista: es ahora */
  get expuesto() { return this.vivo && (this.lamas[2] > .5 || this.grado('radiador') > 1); }
  get ocupada() { return !['libre'].includes(this.est); }
  get placas() { return K4.filter(k => this.tapa(k)); }
  tapa(k) { return this.tA >= 0 && this.uP[k] > .85 && this.grado('falda' + k) < 3; }
  pecho(v = new V3()) { return this.N.torso.localToWorld(v.set(0, .38, -.235)); }
  get pasadores() { return K4.map(k => ({ k, puesto: this.pin[k], p: this.pin[k] ? this.punto('pasador' + k) : null })); }
  pasadorCerca(p, r = .5) { let m = null; for (const q of this.pasadores) if (q.puesto) { const d = q.p.distanceTo(p); if (d < r) { r = d; m = q.k; } } return m; }
  /** se lo llevan por la espalda: esa placa ya no subirá. No se entera; las llaves, sí */
  quitarPasador(k, { cae: suelta = false, dir = null } = {}) { if (!this.pin[k] || this.tA >= T_PLACA[k]) return false; const p = this.punto('pasador' + k); this.pin[k] = false; if (suelta) this.soltar('pasador' + k, dir || this.frente().negate(), { fuerza: .8, clase: 'pasador' }); else this.hay('pasador' + k, false); this.pend.llaves.golpe(rnd(-2, 2), rnd(-3, 3)); this.suceso('pasador', p, .5, { k }); return true; }

  // ================================================ órdenes
  ir(p, v = Capataz.AJ.anda) { this.destino = p ? p.clone() : null; this.vObj = p ? v : 0; }
  parar() { this.destino = null; this.vObj = 0; }
  empieza(e, op = {}) { if (!this.vivo || this.ocupada) return false; this.estar(e); this.op = op; this.hecho = {}; this.parar(); if (ATAQUES[e]) { this.suceso('aviso', this.punto('piloto'), 1, { ataque: e, dura: ATAQUES[e].aviso }); } return true; }
  una(n, t = this.te) { return t && !this.hecho[n] && (this.hecho[n] = true); }
  cuando(n, s) { return this.te >= s && !this.hecho[n] && (this.hecho[n] = true); }
  /** la regla, de arriba abajo */
  vara(p = null) { return this.tA < 0 && !this.caido && !this.sinVara && this.util('brazoD') && this.empieza('vara', { p: p?.clone() }); }
  empujon(p = null) { const n = this.util('brazoI') ? 'I' : this.sinVara && this.util('brazoD') ? 'D' : null; return this.tA < 0 && !this.caido && !!n && this.empieza('empujon', { p: p?.clone(), n }); }
  remaches(p) { return this.tA < 0 && !this.caido && this.util('brazoI') && this.empieza('remaches', { p: p.clone() }); }
  /** manda a otro. aliados: cuántos quedan en pie; con cero, silba más bajito y mira a los lados */
  silbar(p = null, aliados = this.aliados) { return !this.ciego && this.empieza('silbar', { p: p?.clone(), nadie: !aliados }); }
  /** los 2,6 segundos. No hay vuelta */
  abrirse() { if (this.tA >= 0 || this.caido || this.piernas.length < 1 || !this.empieza('abre')) return false; this.tA = 0; this.uP = { 1: 0, 2: 0, 3: 0, 4: 0 }; this.suceso('abre_cuadra', this.P, 1); return true; }
  carga(p) { if (!this.abierto || !this.piernas.length || !this.empieza('carga', { p: p.clone(), d: 0 })) return false; this.op.meta = C(this.P.distanceTo(p) + 1.6, 3, 9); return true; }
  barrido(p = null) { const b = this.brazos, n = b.length === 2 ? (p && this.aRaiz(p, _d).x > .25 ? 'I' : 'D') : b[0]; return this.abierto && !!n && (b.length === 2 || this.piernas.length === 2) && this.empieza('barrido', { p: p?.clone(), n }); }
  golpear(p = null) { return this.abierto && this.piernas.length > 0 && this.empieza('golpear', { p: p?.clone() }); }
  vapor() { return this.abierto && this.grado('radiador') < 4 && this.empieza('vapor'); }
  /** la tarjeta de fichar del arsenal: va a ver quién ha sido */
  quienHaFichado(p) { if (this.ocupada) return; this.ir(p, this.tA < 0 ? 1.2 : 1); this.mira = p.clone(); this.suceso('ficha', this.P, .6); }
  oir(p) { this.oye = { p: p.clone(), t: this.t }; }
  /** daño a quien pille delante. J necesita pos y herir(daño, dirección, extra) */
  hiere(J, e, mas = {}) { const A = { ...ATAQUES[e], ...mas }, p = J?.pos; let da = false; if (p) { _d.set(p.x - this.P.x, 0, p.z - this.P.z); const d = _d.length(), a = abs(ang(Math.atan2(_d.x, _d.z) - this.yaw)); if (d < A.alcance && a < A.arco * G / 2) { da = true; if (this.pega) this.pega(A.dano, e, A.empuje || .6); else J.herir?.(A.dano, _d.clone().normalize(), { empuje: A.empuje || 0, quien: this, ataque: e }); /* `pega` la pone vestir() de fieras.js: guardia, esquiva y paradas */ } } this.suceso('pega', this.frente(_d).multiplyScalar(Math.min(1.4, A.alcance || 1)).add(this.P).setY(1), 1, { ataque: e, dano: A.dano, alcance: A.alcance, arco: A.arco, da }); return da; }

  // ================================================ daño
  /** de frente y abierto, el escudo se come tres cuartas partes; por el hueco de una placa entra todo. Con la persiana cerrada, al radiador no se llega */
  dañar(pieza, cantidad, dir = new V3(0, 0, -1), op = {}) {
    let z = this.zonaDe(pieza), d = cantidad; if (z === 'radiador' && !this.expuesto) { z = pieza = 'torso'; this.suceso('persiana_para', op.p || this.punto('radiador'), .5); }
    if (this.tA >= 0 && !op.dentro) { const f = dir.x * sin(this.yaw) + dir.z * cos(this.yaw); if (f < -.5 && (z === 'torso' || z === 'cabeza' || z.startsWith('falda'))) { let k = z.startsWith('falda') ? +z[5] : 0; if (!k && op.p) { const x = this.aRaiz(op.p, _d).x; k = x < -.39 ? 3 : x < 0 ? 1 : x < .39 ? 2 : 4; } else if (!k) k = this.placas[0] || 1;
      if (this.est === 'abre' && this.uP[k] > .5 && this.uP[k] < 1 && !this.atasco[k] && (this.balas[k] = (this.balas[k] || 0) + (op.carga || op.tipo === 'explosion' ? 3 : 1)) >= 3) { this.atasco[k] = true; this.suceso('placa_atasca', this.punto('falda' + k), 1, { k }); this.chispas(this.punto('falda' + k), _d.copy(dir).negate(), 40, 1.2); this.K.rz.v += (k % 2 ? 1 : -1) * 1.5; }
      if (this.tapa(k)) { if (z !== 'falda' + k) super.dañar('falda' + k, d * .5, dir, { ...op, carga: false }); if (z !== 'falda' + k) { d *= Capataz.AJ.frente; this.suceso('escudo', op.p || this.punto('falda' + k), C(cantidad / 25, .3, 1), { k }); } } } }
    const g = this.grado('torso'), r = super.dañar(pieza, d, dir, op); if (r.z === 'torso' && this.grado('torso') > g) this.descuadra(this.grado('torso'), dir); return r;
  }
  /** al cajón no se le parte: se le descuadra. Las puertas se sueltan y sale lo que guardaba */
  descuadra(g, dir) { if (g >= 1) { this.forma('puertaD', 'abollada', 1); if (!this.puerta.D.suelta) { this.puerta.D.suelta = true; this.puerta.D.v = 3; this.suceso('puerta', this.punto('puertaD'), .7); } } if (g >= 2 && !this.puerta.I.suelta) { this.forma('puertaI', 'abollada', 1); this.puerta.I.suelta = true; this.puerta.I.v = 5; this.suceso('puerta', this.punto('puertaI'), .9); } if (g >= 3 && this.pend.taza) { delete this.pend.taza; const s = this.soltar('taza', this.frente(), { fuerza: 1.2, clase: 'taza', giro: 6 }); this.suceso('taza', s?.P || this.P, 1); } if (g >= 4 && !this.hecho.pD) { this.hecho.pD = true; this.soltar('puertaD', dir, { fuerza: 2, clase: 'puerta' }); } }
  encajar(z, p, dir, d, op) {
    const f = C(d / 40, .15, 1.6) * (op.tipo === 'bala' ? .5 : 1) * (op.empuje == null ? 1 : .5 + op.empuje), s = sin(this.yaw), c = cos(this.yaw), la = dir.x * c - dir.z * s, fr = dir.x * s + dir.z * c; this.K.rz.v -= la * 1.1 * f; this.K.rx.v += fr * 1.0 * f; this.K.tx.v += fr * .8 * f; this.pend.llaves?.golpe(rnd(-3, 3) * f, rnd(-3, 3) * f); for (const k of K4) this.sw[k].v += rnd(-1.2, .4) * f; if (z === 'cabeza') { this.E.cz.v -= la * 9 * f; this.E.cx.v += fr * 7 * f; } if (z.startsWith('falda')) this.sw[+z[5]].v -= 2 * f; if (op.carga || op.tipo === 'explosion') this.empuja.addScaledVector(_d.copy(dir).setY(0), .9 * f);
    if (this.vivo && this.est === 'silbar' && f > .3 || op.carga && ['vara', 'empujon', 'remaches'].includes(this.est) && this.te < .7) { this.suceso('corta', this.P, .7, { ataque: this.est }); this.estar('tambalea'); this.hecho = {}; }
  }
  empeora(z, g, p, dir, op) {
    const N = this.N, n = z.slice(-1), s = n === 'D' ? -1 : 1; this.suceso(['', 'abolla', 'dobla', 'cuelga', 'arranca'][g], p, .5 + g * .13, { z }); if (g > 1) this.chispas(p, dir.clone().negate(), 16 + g * 12, 1);
    if (z === 'cabeza') { this.forma('cabeza', 'abollada', 1); if (g >= 3) { this.hay('munonCabeza'); this.hay('corteCabeza'); if (!this.ciego) { this.ciego = true; this.suceso('ciego', p, 1); this.K.rx.v -= 1.5; if (['silbar', 'remaches'].includes(this.est)) this.estar('tambalea'); } if (g === 3) this.pend.cabeza = new Pendulo(N.cabeza, { w: 7, z: .1, lim: 60 }); } if (g === 4) { delete this.pend.cabeza; this.soltar('cabeza', dir, { fuerza: 2.6, clase: 'cabeza' }); } }
    else if (z.startsWith('brazo')) { this.forma('brazo' + n, 'abollada', 1); if (g > 1) { this.forma('antebrazo' + n, 'abollada', 1); this.forma('hombro' + n, 'abollada', 1); }
      if (g >= 3) { this.hay('munonCodo' + n); this.hay('corteCodo' + n); if (n === 'D') this.sueltaVara(dir); const l = this.mano(n); l.libre = false; if (g === 3) this.pend['antebrazo' + n] = new Pendulo(N['antebrazo' + n], { w: 6, z: .09, lim: 80 }); if (!this.tomadas[z]) { this.tomadas[z] = true; this.K.rz.v += s * -2.2; this.quiere = true; if (this.abierto) this.K.y.v -= 1.4; if (this.te < (ATAQUES[this.est]?.aviso || 0) || this.est === 'barrido' || this.est === 'golpear') { this.estar('tambalea'); this.hecho = {}; } } }
      if (g === 4) { delete this.pend['antebrazo' + n]; this.soltar('antebrazo' + n, dir, { fuerza: 2.2, clase: 'brazo', giro: 6 }); } }
    else if (z.startsWith('rodilla')) { this.forma('rodilla' + n, 'abollada', 1); const l = this.pie(n); if (g === 2) { this.forma('cadera' + n, 'abollada', 1); l.doble = 1; this.K.y.v -= 1.2; }
      if (g >= 3) { l.doble = 0; this.hay('munonRodilla' + n); this.hay('corteRodilla' + n); if (g === 3) this.pend['rodilla' + n] = new Pendulo(N['rodilla' + n], { w: 7, z: .1, lim: 80 }); if (!this.tomadas[z]) { this.tomadas[z] = true; this.saltos = 0; this.K.y.v -= 2.4; this.K.rz.v += -s * 1.6; if (this.est !== 'abre' && this.est !== 'muerto') { this.estar('tambalea'); this.hecho = {}; } if (this.tA < 0 && !this.piernas.length) this.derriba(); } }
      if (g === 4) { delete this.pend['rodilla' + n]; this.soltar('rodilla' + n, dir, { fuerza: 2, clase: 'pierna', giro: 6 }); } }
    else if (z.startsWith('falda')) { this.forma(z, 'abollada', 1); if (g === 2) { this.forma(z, 'doblada', 1); this.forma('rot_' + z, 'doblada', 1); } if (g === 3) { this.sw[+z[5]].vz = 3; } if (g === 4) { this.soltar(z, dir, { fuerza: 2.4, clase: 'placa', giro: 5 }); this.chispas(p, dir.clone().negate(), 50, 1.3); } }
    else if (z === 'radiador') { for (let i = 1; i < 6; i++) this.forma('lama' + i, 'abollada', 1); if (g >= 2) for (const i of [2, 4]) this.sueltaLama(i, dir); if (g >= 3) for (const i of [1, 5]) this.sueltaLama(i, dir); this.soplo(24, 2.4); if (g === 4) { this.sueltaLama(3, dir); this.suceso('radiador_revienta', p, 1); this.soplo(70, 4); this.chispas(p, _d.copy(this.frente()).negate().setY(1), 90, 1.8, 0xff7a30); this.apagar(dir, 'radiador'); } }
  }
  sueltaLama(i, dir) { if (this.tomadas['l' + i]) return; this.tomadas['l' + i] = true; this.soltar('lama' + i, dir.clone().setY(.8), { fuerza: 2.6, clase: 'lama', giro: 14 }); }
  sueltaVara(dir) { if (this.sinVara) return; this.sinVara = true; const r = this.soltar('vara1', dir || this.frente(), { fuerza: 1, clase: 'vara', giro: 4 }); this.suceso('vara_cae', r?.P || this.P, .8); }
  apagar(dir, como = 'torso') {
    if (this.muerta) return; this.muerta = true; this.hp.torso = 0; this.parar(); this.vel = 0; this.como = como; this.estar('muerto'); this.hecho = {}; this.suceso('apaga', this.P, 1, { como }); for (const l of this.L) l.libre = false; this.dirM = dir.clone();
  }
  /** se va de bruces, tieso como un armario */
  derriba(k = 1) { if (this.caido || this.tA >= 0) return; this.caido = true; this.vTum = .5 * k; this.sueltaVara(this.frente()); this.suceso('vence', this.P, 1); if (this.vivo) this.estar('cae'); }

  // ================================================ cada fotograma
  paso(dt, J = null) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt; this.te += dt; this.J = J; if (J?.ruido && J.pos) this.oir(J.pos); if (this.cerebro && this.vivo) this.cerebro(dt, J, this); if (J?.pos && this.vivo && !this.ciego) this.mira = (this.mira || new V3()).copy(J.pos);
    const o = this.o = { duro: 1 }, a = _d.copy(this.P).clone(); for (const k in this.E) o[k] = 0; o.axD = this.tA < 0 && !this.sinVara ? -90 : 0; const e = this.est; this.aturde = Math.max(0, this.aturde - dt);
    if (e === 'abre') this.abriendo(dt, o); else if (e === 'muerto') this.muriendo(dt, o); else if (e === 'enfria') this.enfriando(dt, o); else if (e === 'tambalea') { o.rx += 4 * (1 - su(this.te / .7)); if (this.te > .7) this.estar('libre'); } else if (this[e + 'ndo'] && e !== 'libre') this[e + 'ndo'](dt, o, J);
    if (this.caido) this.cayendo(dt, o); if (e !== 'abre') this.andar(dt, o); this.quieto(dt, o);
    const f = Math.exp(-5 * dt); if (this.empuja.lengthSq() > 1e-4) this.mueve(this.empuja.x * dt, this.empuja.z * dt, this.radio); this.empuja.multiplyScalar(f); this.vm.set((this.P.x - a.x) / dt, 0, (this.P.z - a.z) / dt);
    this.muelles(dt, o); this.persiana(dt); this.pose(dt); for (const k in this.pend) { const q = this.pend[k]; q.paso(dt); if (k === 'llaves' && hyp(q.vx, q.vy) > 1.6 && !(this.t - q.ult < .22)) { q.ult = this.t; this.suceso('llaves', q.p, C(hyp(q.vx, q.vy) / 7, .1, 1)); } } this.colgados(dt); this.nube.paso(dt); this.pasoRestos(dt); this.alumbrar(dt);
  }
  get radio() { return this.tA > 1 ? .72 : .38; } set radio(v) {}      // lo manda la forma, no quien lo viste
  muelles(dt, o) {
    const m = Math.ceil(dt * 120), h = dt / m, E = this.E, K = this.K, W = { px: 9, py: 10, pz: 9, cx: 11, cy: 7, cz: 11, vx: 16, vy: 14 };
    for (const k in E) { const g = k[0] === 'p' || k[0] === 'e' || k === 'vy' ? 1 : G, w = (W[k] || (k[0] === 'b' || k[0] === 'a' || k[0] === 'e' ? 13 : 9)) * o.duro, q = E[k], T = o[k] * g; for (let i = 0; i < m; i++) { q.v += ((T - q.x) * w * w - 1.7 * w * q.v) * h; q.x += q.v * h; } }
    for (const k in K) { const q = K[k], w = k === 'y' ? 19 : 15; for (let i = 0; i < m; i++) { q.v += (-q.x * w * w - .46 * w * q.v) * h; q.x += q.v * h; } q.x = C(q.x, -.16, .16); }
  }
  /** clava un valor, sin muelle: así caen los golpes */
  pon(k, v) { const q = this.E[k], g = k[0] === 'p' || k[0] === 'e' || k === 'vy' ? 1 : G, x0 = q.x; q.x = L(q.x, v * g, Math.min(1, this.te / .14)); q.v = 0; this.o[k] = v; }
  sacudon(y = 0, rx = 0, rz = 0) { this.K.y.v -= y; this.K.rx.v += rx; this.K.rz.v += rz; }
  gira(dt, p, w = Capataz.AJ.gira) { if (!p) return 0; const e = ang(Math.atan2(p.x - this.P.x, p.z - this.P.z) - this.yaw); this.pide = C(e * 4, -w, w); return e; }

  // ================================================ andar
  /** sitio del pie o de la mano, en el suelo, según la forma que tenga */
  casa(l, v, raiz = false) {
    const t = this.tA; if (this.caido && this.tum > .9) { if (l.mano) v.set(l.s * .44, 0, 1.12); else v.set(l.s * .2, 0, -.62); } else if (l.mano) v.set(l.s * (HX + SALE), 0, .793 + (this.brazos.length < 2 ? .05 : 0)); else { const u = t < 0 ? 0 : l.s < 0 ? su(tramo(t, .45, .68)) : su(tramo(t, .66, .9)); v.set(l.s * (.155 + .195 * u), 0, -.02 - .26 * u); }
    const solo = this.L.filter(q => q.mano === l.mano && this.va(q)).length === 1; if (solo && (l.mano || !this.caido)) v.x *= l.mano ? .62 : this.tA >= 0 ? .4 : .22; if (raiz) return v; return this.aMundo(v, v);
  }
  previsto(l, s, v) { this.casa(l, v, true); if (this.g === RITMO.pie) s -= .038; /* pisa un poco corto y despega con la punta: la pierna llega de sobra */ const y0 = this.yaw, P = this.P, ym = y0 + this.girando * s * .5, vx = sin(ym) * this.vel * s, vz = cos(ym) * this.vel * s; this.yaw = y0 + this.girando * s; this.aMundo(v, v); this.yaw = y0; v.x += vx; v.z += vz; return v; }
  andar(dt, o) {
    const viva = this.L.filter(l => this.va(l) && (!l.mano || this.ik > .5)), npies = this.piernas.length, b = this.brazos.length, cu = this.tA >= 0, corre = this.est === 'carga' && this.op.corre, cojo = !cu && !this.caido && npies === 1; let g = corre ? RITMO.carga : this.caido ? RITMO.gatea : cu ? RITMO.cuatro : cojo ? RITMO.cojo : RITMO.pie; this.g = g;
    const puede = this.vivo && (this.est === 'libre' || corre) && !(this.caido && (this.tum < .9 || !b)), dob = this.L.some(l => !l.mano && l.doble && this.va(l)); let tope = corre ? 99 : g.v; if (cu && !corre) tope = b === 0 ? .7 : b + npies < 4 ? .85 : 1.2; if (dob) tope *= .7; if (this.ciego && !corre) tope *= .6; let e = 0, w = 0;
    if (puede && !corre) { const m = this.destino; if (m) { const d = hyp(m.x - this.P.x, m.z - this.P.z); e = ang(Math.atan2(m.x - this.P.x, m.z - this.P.z) - this.yaw); if (d < .16) { this.destino = null; this.vObj = 0; this.suceso('llega', this.P, .2); } else this.frenaA = Math.sqrt(2 * 1.4 * Math.max(0, d - .05)); } else if (this.mira && !this.ciego) { const q = ang(Math.atan2(this.mira.x - this.P.x, this.mira.z - this.P.z) - this.yaw + this.sesgo()); if (abs(q) > .45 || this.girando && abs(q) > .06) e = q; } const mx = cu ? Capataz.AJ.giraAbierto : Capataz.AJ.gira * (this.caido ? .3 : 1); w = C(e * 3, -mx, mx) * (b + npies < 3 && cu ? .6 : 1); }
    else if (this.pide != null) w = this.pide; this.pide = null; this.girando = am(this.girando, abs(w) < .02 ? 0 : w, cu ? 6 : 8, dt); if (abs(this.girando) < .01) this.girando = 0; this.yaw = ang(this.yaw + this.girando * (this.agil ?? 1) * dt);
    let v = puede && !corre ? Math.min(this.vObj, tope, this.destino ? this.frenaA : 0) * (abs(e) > 1 ? .1 : abs(e) > .5 ? .5 : 1) : corre ? this.op.v : 0; this.vel += C(v - this.vel, -(corre ? 30 : 4.5) * dt, (corre ? 30 : 2.4) * dt); if (this.vel < .02 && !v) this.vel = 0; const u = this.vel; this.quietas = u < .06;
    if (!this.quietas) { const T = C(g.T * C(Math.sqrt(g.v / Math.max(u, .05)), .8, 1.9), .4, 2.4); this.T = T; const f0 = this.fase; this.fase = (this.fase + dt / T) % 1; let av = u; if (this.caido) { const c = this.fase % .5 / .5; av = u * 1.9 * sin(Math.PI * C(c / .75, 0, 1)) ** 2; if (c < (f0 % .5) / .5) this.suceso('repta', this.P, .7); } const n = this.mueve(sin(this.yaw) * av * dt, cos(this.yaw) * av * dt, this.radio, [.15, 1.4]); if (n && corre) this.choque = n.clone(); this.zancada(dt, o, g, u, cojo); }
    else if (cojo && this.vivo && !['abre', 'cae'].includes(this.est)) { this.aguanta = (this.aguanta || 0) + dt; o.rz += 3 * sin(this.t * 5.3) * Math.min(1, this.aguanta); o.px -= (this.piernas[0] === 'D' ? -1 : 1) * -.1; o.cx -= 9; }
    if (this.apoyos) this.apoyos(o, u); for (const l of this.L) { if (l.libre) { l.ap = false; continue; } if (!viva.includes(l)) { l.ap = false; continue; } this.pisa(l, dt, g, u); }
    if (cojo && this.vivo && !this.caido && this.est === 'libre' && (this.saltos > 5 || this.aguanta > 2.6)) { this.aguanta = 0; this.derriba(); }
  }
  /** lo que hace el cuerpo mientras anda: el armario se vence sobre el pie que apoya y las llaves cantan */
  zancada(dt, o, g, u, cojo) {
    const k = C(u / Math.min(g.v, 1.2), 0, 1.15), f = this.fase, w = PI2 * f; if (g === RITMO.carga) { const a = C(u / 5.5, 0, 1); o.rx += (2 + 8 * cos(w - .4)) * a; o.py += .055 * cos(w * 2 - .6) * a - .05; o.cx -= 6; o.duro = 1.9; return; }
    if (g === RITMO.pie) { o.py -= .078 * k; o.px += -.05 * cos(w - 1.6) * k; o.rz += 2.6 * cos(w - 1.75) * k; o.ry += 5 * sin(w + .4) * k; o.ty -= 6 * sin(w + .4) * k; o.rx += 2.4 * k; o.bxI += 13 * cos(w) * k; o.cz -= 2 * cos(w - 1.75) * k; o.vy += .05 * Math.max(0, sin(w + .3)) * k; o.vx -= 9 * cos(w + 1.1) * k; if (this.pie('D').doble || this.pie('I').doble) { const l = this.pie('D').doble ? this.pie('D') : this.pie('I'), q = ((f - g.f[l.n] + 1) % 1); o.rz -= l.s * 7 * Math.exp(-((q - .25) ** 2) / .02); o.py -= .045 * Math.exp(-((q - .25) ** 2) / .02); o.rz -= l.s * 2; } }
    else if (cojo) { const q = C((f - g.d) / (1 - g.d), 0, 1), s = this.piernas[0] === 'D' ? -1 : 1; this.salto = f > g.d ? .075 * sin(Math.PI * q) : 0; o.py -= .05 - this.salto * 1.2; o.px += s * .1; o.cx -= 14; o.rx -= 3; o.rz += s * 3; o.bxI -= 25 * (f > g.d ? 1 : 0); o.duro = 1.8; }
    else if (g === RITMO.cuatro) { o.rz += 2.4 * cos(w - 2.2) * k; o.rx += 1.5 * cos(2 * w) * k; o.py -= .02 * k + .012 * cos(2 * w) * k; o.ry += 3 * sin(w) * k; o.cy += 0; }
    else { const c = f % .5 / .5; o.rx -= 4 * sin(Math.PI * c) * k; o.ry += (f < .5 ? 1 : -1) * 7 * sin(Math.PI * c) * k; o.rz += (f < .5 ? 1 : -1) * 4 * k; o.cx -= 6 * sin(Math.PI * c); }
  }
  /** abierto y con piezas de menos: cada falta tiene su postura */
  apoyos(o, u) {
    if (this.tA < T_ABRE - .3 || !this.vivo) return; const b = this.brazos, p = this.piernas; o.py -= .05; if (b.length === 2 && p.length === 2) return;
    if (b.length === 1) { const s = b[0] === 'D' ? 1 : -1; o.rz += -s * 9; o.py -= .03; o.rx += 3; o.px -= s * .1; const l = this.mano(b[0] === 'D' ? 'I' : 'D'); this.tanteo = sin(this.t * 6.5) * C(u, .25, 1); if (l.s) o['bx' + l.lado] += 14 * this.tanteo; }
    if (b.length === 0) { o.py -= .3; o.rx += 27; o.pz -= .1; if (u > .1 && Math.random() < .35) { const x = rnd(-.7, .7); this.chispas(this.aMundo(_a.set(x, .03, 1.15), _b), _c.set(-sin(this.yaw), .5, -cos(this.yaw)), 3, .6); } if (u > .1 && this.t % .5 < .02) this.suceso('ara', this.aMundo(_a.set(0, 0, 1.1)), .7); }
    if (p.length === 1) { const s = p[0] === 'D' ? 1 : -1; o.rz -= s * 7; o.py -= .07; o.rx -= 5; o.px -= s * .08; } if (p.length === 0) { o.py -= .47; o.rx -= 22; }
  }
  /** con una placa de menos se pone de medio lado: enseña las que le quedan */
  sesgo() { if (!this.abierto) return 0; let s = 0; for (const k of K4) if (!this.tapa(k)) s += (k % 2 ? -1 : 1) * (k > 2 ? .5 : 1); return C(s * .32, -.45, .45); }
  posa(l, v = 1) { l.ap = true; l.kv = 0; l.p.y = this.P.y; l.phi = 0; const corre = this.est === 'carga' && this.op.corre; if (v > .1) { this.suceso(l.mano ? 'puno' : 'pisa', l.p, C(v, .1, 1), { pata: l.n, temblor: corre ? .35 : l.mano ? .16 : .1 }); this.sacudon((l.mano ? .16 : .22) * v * (corre ? 1.5 : 1), l.mano ? .08 * v : 0, (l.mano ? .12 : .16) * l.s * v * -1); if (!l.mano && this.tA < 0 && l.lado === 'I' && !this.sinVara && this.est === 'libre') this.suceso('baston', this.varaPunta(_a), .5); if (corre || l.mano) this.polvo(l.p, corre ? 5 : 2, corre ? 1.4 : .7); } if (l === this.pie(this.piernas[0]) && this.g === RITMO.cojo && !this.quietas) { this.saltos++; this.aguanta = 0; this.sacudon(.7, .5, 0); this.suceso('salto', l.p, 1, { van: this.saltos }); } }
  pisa(l, dt, g, u) {
    if (!this.vivo) { l.p.y = am(l.p.y, this.P.y, 16, dt); return; }
    const mano = l.mano, cu = this.tA >= 0; if (this.quietas) { l.v0 = null;
      if (l.ap) { this.previsto(l, .12, _d); const e = hyp(_d.x - l.p.x, _d.z - l.p.z), r = abs(ang(this.yaw - l.ry)); if ((e > (abs(this.girando) > .3 ? .13 : .06) || !mano && r > .32 || l.error > .992) && !this.L.some(q => q !== l && !q.ap && !q.libre && this.va(q) && (!q.mano || cu || this.caido))) { l.ap = false; l.kv = 0; l.de0.copy(l.p); l.ry0 = l.ry; l.solo = true; } }
      if (!l.ap) { l.kv += dt / (cu ? .3 : .27); const k = Math.min(1, l.kv); this.previsto(l, .1 * (1 - k), _d); l.p.lerpVectors(l.de0, _d, su(k)); l.p.y = L(l.de0.y, this.P.y, su(k)) + .07 * sin(Math.PI * k); l.ry = l.ry0 + ang(this.yaw - l.ry0) * su(k); l.phi = am(l.phi, 0, 14, dt); if (mano) l.e = am(l.e, k < .7 ? .07 : ALARGA, 18, dt); if (k >= 1) { l.p.copy(_d); this.posa(l, .55); } } else { if (mano) l.e = am(l.e, ALARGA, 14, dt); l.phi = am(l.phi, 0, 10, dt); } return;
    }
    const f = (this.fase - g.f[l.n] + 2) % 1, d0 = l.doble ? g.d * .72 : g.d, T = this.T; if (l.v0 != null && f < l.v0) l.v0 = null; if (l.ap && l.error > .994 && l.q > .35 && f < d0) { l.ap = false; l.de0.copy(l.p); l.ry0 = l.ry; l.kv = 0; l.v0 = f; } const d = l.v0 ?? d0;      // si no llega, da el paso antes de tiempo en vez de patinar
    if (f < d) { if (!l.ap) { this.previsto(l, d * T * .5 - f * T, _d); if (hyp(_d.x - l.p.x, _d.z - l.p.z) > .25 && f < d * .5) { l.kv = Math.max(l.kv, .5); } l.kv = Math.min(1, l.kv + dt / .09); l.p.lerp(_d, l.kv); l.p.y = am(l.p.y, this.P.y, 40, dt); if (l.p.y < this.P.y + .012) { this.posa(l, g === RITMO.carga ? 1 : .8); l.ry = this.yaw; } } l.q = f / d; if (!mano && l.ap) l.phi = this.caido ? 0 : g === RITMO.carga ? .5 * l.q : 34 * G * su((l.q - .62) / .38) * C(u / 1.2, 0, 1); if (mano) l.e = am(l.e, ALARGA, 26, dt); return; }
    if (l.ap) { l.ap = false; l.de0.copy(l.p); l.ry0 = l.ry; l.kv = 0; } const k = (f - d) / (1 - d); l.kv = k; l.q = 1; this.previsto(l, (1 - f) * T + d0 * T * .5, _d); l.p.lerpVectors(l.de0, _d, su(k)); l.p.y = L(l.de0.y, this.P.y, su(k)) + g.h * (l.doble ? .6 : 1) * sin(Math.PI * k ** .9); l.ry = l.ry0 + ang(this.yaw - l.ry0) * su(k); l.phi = L(34 * G * C(u / 1.2, 0, 1) * (this.caido ? 0 : 1), -10 * G, su(k)); if (mano) l.e = am(l.e, k < .72 ? .05 : ALARGA, 22, dt);
  }

  // ================================================ quieto: nada respira. O pasa lista, o no se mueve
  quieto(dt, o) {
    const o2 = this.mira && this.vivo && !this.ciego ? C(ang(Math.atan2(this.mira.x - this.P.x, this.mira.z - this.P.z) - this.yaw), -1.05, 1.05) / G : 0; if (this.est !== 'silbar') o.cy += o2; if (this.est !== 'libre' || !this.quietas || this.caido || this.tA >= 0 || this.ciego) { this.tQuieto = 0; this.gesto = null; if (this.ciego && this.vivo && this.tA < 0 && !this.caido && this.est === 'libre' && !this.sinVara) { const a = sin(this.t * 2.6); o.ry += 13 * a; o.vx -= 38; o.vz += 24 * a; o.bxD -= 12; if (abs(a) > .985 && !(this.t - this.tTac < .6)) { this.tTac = this.t; this.suceso('baston', this.varaPunta(_a), .8); } } return; }
    this.tQuieto += dt; if (!this.gesto && this.tQuieto > 2.6) { this.gesto = { n: Math.random() < .5 && !this.sinVara ? 'baston' : 'lista', t: 0 }; } const q = this.gesto; if (!q) return; q.t += dt;
    if (q.n === 'baston') { for (let i = 0; i < 3; i++) { const t = q.t - i * .32; if (t > 0 && t < .32) { o.vy += .06 * sin(Math.PI * C(t / .26, 0, 1)); if (t > .24 && q.i !== i) { q.i = i; this.suceso('baston', this.varaPunta(_a), .9); this.sacudon(.06); } } } o.duro = 1.6; if (q.t > 1.1) { this.gesto = null; this.tQuieto = 0; } }
    else { const p = Math.floor(q.t / .55); o.cy = [-48, -22, 4, 28, 50][Math.min(4, p)]; o.cx += 5; if (q.i !== p && p < 5) { q.i = p; this.suceso('lista', this.punto('piloto'), .4, { i: p }); } if (q.t > 3) { this.gesto = null; this.tQuieto = 0; } }
  }

  // ================================================ de pie: tres maneras de llamar la atención
  varando(dt, o, J) {
    const t = this.te; if (t < .66) this.gira(dt, this.op.p && !J ? this.op.p : J?.pos || this.op.p, 2.4); this.pon('bxD', pista(t, [[0, 0], [.4, -86], [.7, -98], [.79, -58, 'g'], [1.02, -52], [1.5, 0]])); this.pon('axD', pista(t, [[0, -90], [.4, -88], [.7, -104], [.79, -8, 'g'], [1.02, -18], [1.5, -90]])); this.pon('vx', pista(t, [[0, 0], [.4, -208], [.7, -226], [.79, -66, 'g'], [1.0, -74], [1.5, 0]])); this.pon('bzD', pista(t, [[0, 0], [.4, -14], [.7, -16], [.79, 6, 'g'], [1.5, 0]]));
    this.pon('ry', pista(t, [[0, 0], [.4, -22], [.7, -27], [.79, 19, 'g'], [1.05, 14], [1.5, 0]])); this.pon('rx', pista(t, [[0, 0], [.4, -5], [.7, -7], [.79, 11, 'g'], [1.05, 7], [1.5, 0]])); o.py -= .05; o.bxI += pista(t, [[0, 0], [.4, -24], [.7, -28], [.79, 24, 'g'], [1.5, 0]]);
    if (this.cuando('sube', .06)) this.suceso('vara_sube', this.punto('punoD'), .7); if (this.cuando('va', .7)) { this.suceso('vara_silba', this.punto('punoD'), 1); this.empuja.addScaledVector(this.frente(_d), 1.8); } if (this.cuando('da', .77)) { this.sacudon(.5, 1.1, -.4); this.suceso('vara_pega', this.varaPunta(_a), 1, { temblor: .3 }); this.hiere(J, 'vara'); } if (t > 1.5) this.estar('libre');
  }
  empujonndo(dt, o, J) {
    const t = this.te, n = this.op.n, s = n === 'D' ? -1 : 1; if (t < .55) this.gira(dt, J?.pos || this.op.p, 2.4); this.pon('bx' + n, pista(t, [[0, 0], [.42, 34], [.6, 38], [.68, -86, 'g'], [.92, -80], [1.3, 0]])); this.pon('ax' + n, pista(t, [[0, n === 'D' && !this.sinVara ? -90 : 0], [.42, -122], [.6, -126], [.68, -3, 'g'], [.92, -10], [1.3, 0]])); this.pon('e' + n, pista(t, [[0, 0], [.6, 0], [.69, .2, 'g'], [1, .2], [1.25, 0]])); this.pon('ry', s * pista(t, [[0, 0], [.42, 20], [.6, 25], [.68, -20, 'g'], [.95, -14], [1.3, 0]]) * -1 * -1); this.pon('rx', pista(t, [[0, 0], [.42, -4], [.6, -6], [.68, 9, 'g'], [1.3, 0]])); o.py -= .05;
    if (this.cuando('sube', .08)) this.suceso('empujon_sube', this.punto('puno' + n), .6); if (this.cuando('va', .6)) this.empuja.addScaledVector(this.frente(_d), 3.2); if (this.cuando('da', .67)) { this.sacudon(.5, .9, 0); this.punto('puno' + n, _a); this.suceso('embolo', _a, 1, { temblor: .25 }); this.soplaEn(_a, 6); this.hiere(J, 'empujon'); } if (t > 1.3) this.estar('libre');
  }
  remachesndo(dt, o, J) {
    const t = this.te, q = J?.pos && t < .8 ? this.op.p.copy(J.pos).setY(J.pos.y > 1 ? J.pos.y - .35 : 1.2) : this.op.p; if (t < 1.2) this.gira(dt, q, t < .8 ? 2.2 : .4); const h = Math.atan2(this.P.y + 1.7 - (q.y || 1.2), Math.max(.8, hyp(q.x - this.P.x, q.z - this.P.z))) / G; let re = 0; for (let i = 0; i < 3; i++) { const w = t - .9 - i * .15; if (w >= 0) re = Math.max(re, Math.exp(-w * 16)); if (this.cuando('r' + i, .9 + i * .15)) { const p = this.N.punoI.localToWorld(new V3(0, -.22, 0)), d = new V3(q.x, q.y || 1.2, q.z).sub(p).normalize(); this.suceso('remache', p, 1, { dir: d, dano: ATAQUES.remaches.dano, i }); this.chispas(p, d, 14, 1.2); this.sacudon(.1, -.45, .15); } }
    this.pon('bxI', pista(t, [[0, 0], [.5, -86 + h], [1.45, -86 + h], [1.9, 0]]) + 7 * re); this.pon('axI', pista(t, [[0, 0], [.25, -40], [.5, -4], [1.45, -4], [1.9, 0]]) - 6 * re); this.pon('eI', pista(t, [[0, 0], [.35, 0], [.6, .16], [1.4, .16], [1.7, 0]]) - .15 * re); this.pon('ry', pista(t, [[0, 0], [.5, -13], [1.45, -13], [1.9, 0]])); for (let i = 0; i < 3; i++) if (this.cuando('c' + i, .42 + i * .13)) this.suceso('remache_carga', this.punto('punoI'), .5 + i * .2, { i }); if (t > 1.9) this.estar('libre');
  }
  silbarndo(dt, o) {
    const t = this.te, na = this.op.nadie, k = su(t / .3) * su((1.25 - t) / .25); this.pon('rx', pista(t, [[0, 0], [.3, -4], [1.1, -4], [1.5, 0]])); o.cx -= 15 * k; o.cz += t > .34 && t < 1.02 ? 1.8 * sin(t * 150) : 0; o.duro = 1.5; o.py += .012 * k; if (this.op.p) { const e = this.gira(dt, this.op.p, 1.6); if (abs(e) < .05) this.pide = 0; }
    if (this.cuando('s', .34)) this.suceso('silba', this.N.cabeza.localToWorld(new V3(0, .034, .158)), na ? .3 : 1, { nadie: na, dura: .66 }); if (t > .34 && t < 1 && Math.random() < dt * 40) this.nube.echa(this.N.cabeza.localToWorld(_a.set(0, .05, .19)), this.frente(_b).multiplyScalar(1.2), { t: .5, a: .16, r0: .02, r1: .22, c: this.humo, sube: .3 });
    if (na) { if (t > 1.15) o.cy = t < 1.75 ? -52 : t < 2.35 ? 52 : 0; if (this.cuando('n', 1.2)) this.suceso('nadie', this.punto('piloto'), .5); if (t > 2.9) this.estar('libre'); return; }
    if (this.util('brazoI') && !this.caido && this.tA < 0) { this.pon('bxI', pista(t, [[0, 0], [.9, 0], [1.05, -88, 'g'], [1.5, -84], [1.9, 0]])); this.pon('axI', pista(t, [[0, 0], [.88, -30], [1.05, -2, 'g'], [1.5, -4], [1.9, 0]])); } if (this.cuando('o', 1)) this.suceso('ordena', this.P, 1, { a: this.op.p }); if (t > 1.9) this.estar('libre');
  }

  // ================================================ la transformación
  abriendo(dt, o) {
    const a = this.tA; this.tA = a + dt; const t = this.tA, en = x => a < x && t >= x, s = (n, p, v = 1, m = {}) => this.suceso(n, p, v, m); this.vel = 0; o.duro = 1.4; o.axD = -90 * (1 - su(tramo(t, .08, .26)));
    o.py += .02 * su(t / .12) * (1 - su((t - .4) / .1)); o.rx += -2 * su(t / .15) * (1 - su((t - .38) / .1)) - 7 * su((t - .66) / .2) * (1 - tramo(t, .92, 1.02)); o.py += .015 * su((t - .72) / .16) * (1 - tramo(t, .92, 1)); o.cx -= 6 * su(t / .2) * (1 - su((t - .9) / .3));      // se cuadra; antes de caer coge impulso hacia atrás
    if (en(.1) && !this.sinVara) s('vara_guarda', this.punto('hombroD'), .6); if (en(.4)) s('abre_suelta', this.punto('torso'), .8); if (en(.62)) { for (const n of LADOS) s('abre_hombro', this.punto('hombro' + n), 1, { lado: n, temblor: .12 }); this.sacudon(.35, 0, 0); this.chispas(this.punto('hombroD'), _d.set(0, .3, 0), 10, .7); this.chispas(this.punto('hombroI'), _d.set(0, .3, 0), 10, .7); }
    if (en(.68) || en(.9)) { const l = this.pie(en(.68) ? 'D' : 'I'); if (this.va(l)) { this.casa(l, l.p); s('pisa', l.p, 1, { pata: l.n, temblor: .2 }); this.polvo(l.p, 6, 1); } this.sacudon(.5, 0, -.35 * l.s); } if (en(.92)) s('abre_vence', this.punto('torso'), 1); if (en(.96)) s('abre_brazos', this.punto('antebrazoD'), .7);
    if (en(1.5)) { const b = this.brazos; this.ik = 1; this.sacudon(2.1, 1.5, b.length === 1 ? (b[0] === 'D' ? -2 : 2) : 0); this.K.tx.v += 1.6; for (const n of LADOS) { const l = this.mano(n); if (!this.va(l)) continue; this.casa(l, l.p); l.ap = true; l.e = ALARGA; s('abre_manos', l.p, 1, { lado: n, temblor: 1 }); this.polvo(l.p, 22, 2.6); this.chispas(l.p, Y, 16, 1.2); } for (const n in this.pend) this.pend[n].golpe(rnd(-4, 4), rnd(-4, 4)); for (const q of LADOS) this.puerta[q].v += 3; }
    for (const k of K4) { const T = T_PLACA[k], z = 'falda' + k, g = this.grado(z); if (g === 4) continue; if (en(T)) { if (!this.pin[k] || g === 3) { s('placa_falta', this.punto(z), .8, { k }); this.sw[k].v -= 3; } else s('placa_corre', this.punto(z), .7, { k }); } if (t < T || !this.pin[k] || g >= 3 || this.atasco[k] || this.uP[k] >= 1) continue; const u0 = this.uP[k], u1 = this.uP[k] = Math.min(1, u0 + dt / T_PLACA_DURA), v = k > 2 ? .66 : .5; if (u0 < v && u1 >= v) s('placa_sube', this.punto(z), .8, { k }); if (g === 2 && u1 > v + .24) { this.atasco[k] = true; s('placa_atasca', this.punto(z), .9, { k, doblada: true }); this.sacudon(.3, 0, (k % 2 ? 1 : -1) * .8); continue; } if (u1 >= 1) this.encaja(k); }
    if (en(2.36)) s('abre_cabeza', this.punto('torso'), .8); if (en(2.58)) { if (this.grado('cabeza') < 4) s('abre_cabeza_tope', this.punto('cabeza'), .8, { temblor: .15 }); this.sacudon(.9, .3, 0); } if (en(2.6)) { s('abre_asienta', this.P, 1, { temblor: .3, faltan: K4.filter(k => !this.tapa(k)).length }); this.soplo(26, 1.6); } if (t >= 2.95) { this.tA = 9; this.estar('libre'); }
    if (t > .85) { for (const l of this.L) if (!l.mano && this.va(l)) { this.casa(l, l.p); l.ap = true; l.ry = this.yaw; } } else for (const l of this.L) if (!l.mano) { this.casa(l, l.p); const u = l.s < 0 ? tramo(t, .45, .68) : tramo(t, .66, .9); l.p.y += .07 * sin(Math.PI * su(u)); l.ry = this.yaw; l.phi = 0; }
  }
  /** una placa llega a su tope: golpe, rebote y el cuerpo entero lo acusa hacia ese lado */
  encaja(k) { this.uP[k] = 1; this.tP[k] = 0; const p = this.punto('falda' + k), s = k % 2 ? -1 : 1; this.suceso('placa_encaja', p, 1, { k, temblor: .3 }); this.sacudon(-.55, -.55, s * (k > 2 ? .9 : .45) * -1); this.chispas(this.N['falda' + k].localToWorld(_a.set(0, 0, .02)), this.frente(_b).setY(.6), 18, .9); }

  // ================================================ abierto
  suelta(l) { l.libre = true; l.ap = false; l.r0 = this.aRaiz(l.p); }
  planta(l) { l.libre = false; l.ap = true; l.kv = 0; if (l.p.y > this.P.y + .02) { l.ap = false; l.de0.copy(l.p); l.ry0 = l.ry; } else l.p.y = this.P.y; }
  cargando(dt, o, J) {
    const t = this.te, q = this.op, b = this.brazos, A = Capataz.AJ; if (!q.corre) {
      if (t < .9) { const e = this.gira(dt, J?.pos || q.p, 1.5); if (abs(e) < .03) this.pide = 0; } o.pz += pista(t, [[0, 0], [.4, -.16], [.85, -.27], [1, -.2]]); o.py += pista(t, [[0, 0], [.4, -.05], [.9, -.09], [1, -.03]]); o.rx += pista(t, [[0, 0], [.5, 5], [1, 7]]); o.cx += 8; const l = b.length ? this.mano(b.includes('D') ? 'D' : b[0]) : null;
      if (l) { if (this.cuando('l', .16)) this.suelta(l); if (l.libre) { const w = t < .55 ? t - .16 : t - .55, u = C(w / .39, 0, 1), r = l.r0, z = L(r.z + .12, r.z - .3, su((u - .35) / .6)); this.aMundo(_a.set(r.x, u < .35 ? .13 * sin(Math.PI * u / .35) : 0, u < .35 ? L(r.z - (t < .55 ? 0 : .3), r.z + .12, su(u / .35)) : z), l.p); if (u > .4 && u < .95 && Math.random() < dt * 60) this.chispas(l.p, _b.copy(this.frente(_c)).negate().setY(.4), 4, .7); if (this.cuando('ra', .3) || this.cuando('rb', .69)) { this.suceso('carga_rasca', l.p, 1, { temblor: .1 }); this.polvo(l.p, 7, 1.1); } if (t > .93) this.planta(l); } }
      if (t >= 1) { q.corre = true; q.v = 1.5; q.d = 0; this.choque = null; if (l) l.libre = false; this.fase = .98; this.suceso('carga_sale', this.P, 1, { temblor: .4 }); this.polvo(this.P, 14, 2); this.sacudon(-.4, .6, 0); } return;
    }
    const falta = q.meta - q.d, freno = falta < 1.1 || q.freno; if (freno && !q.freno) { q.freno = true; this.suceso('frenazo', this.P, 1, { temblor: .3 }); } const max = b.length === 0 ? 3.2 : b.length + this.piernas.length < 4 ? 4.4 : A.carga; q.v = freno ? Math.max(0, q.v - 11 * dt) : Math.min(max, q.v + 15 * dt); q.d += this.vel * dt; this.calor = Math.min(1, this.calor + dt * .5);
    if (!freno) { const p = J?.pos || q.p, e = q.d < q.meta * .5 && !this.ciego ? ang(Math.atan2(p.x - this.P.x, p.z - this.P.z) - this.yaw) : 0; this.pide = C(e * 2, -.55, .55); if (b.length === 1) this.pide += (b[0] === 'D' ? 1 : -1) * 12 * G * this.vel / q.meta; } else { o.rx -= 7; o.pz -= .1; if (Math.random() < dt * 60) { const l = this.L[Math.random() * 4 | 0]; if (l.ap) { this.chispas(l.p, _d.copy(this.frente(_c)).setY(.5), 5, .8); this.polvo(l.p, 1, 1); } } }
    if (!q.dio && this.vel > 2) { const p = J?.pos; if (p && hyp(p.x - this.P.x, p.z - this.P.z) < ATAQUES.carga.alcance) q.dio = this.hiere(J, 'carga'); }
    if (this.choque && this.vel > 2.2 && this.choque.dot(this.frente(_d)) < -.45) { const p = this.aMundo(_a.set(0, 1.1, 1.1)); this.suceso('choca', p, 1, { temblor: 1 }); this.chispas(p, this.choque, 60, 1.6); this.polvo(p, 26, 2.4); this.sacudon(1.2, -3.2, rnd(-1, 1)); this.empuja.addScaledVector(this.choque, 2.6); this.vel = q.v = 0; for (const k of K4) if (this.tapa(k)) this.sw[k].v += 2; this.enfriar(1); return; } this.choque = null; if (freno && this.vel < .15) this.enfriar();
  }
  barridondo(dt, o, J) {
    const t = this.te, l = this.mano(this.op.n), s = l.s; if (t < .7) { const e = this.gira(dt, J?.pos || this.op.p, 1.6); if (abs(e) < .04) this.pide = 0; } if (this.cuando('l', 0)) { this.suelta(l); this.suceso('barrido_sube', l.p, .7); } const r = l.r0;
    pistaV(t, [[0, r], [.18, v3(s * .75, .35, .62)], [.55, v3(s * 1.12, 1.02, .2)], [.8, v3(s * 1.16, 1.1, .06)], [.87, v3(s * .95, .5, .98), 'g'], [.94, v3(0, .3, 1.42)], [1.02, v3(-s * .5, .32, 1.3), 's'], [1.2, v3(-s * .42, .3, 1.2)], [1.55, v3(r.x, 0, r.z)]], _a); this.aMundo(_a, l.p); l.e = pista(t, [[0, .2], [.3, .02], [.8, .02], [.9, .2, 'g'], [2, .2]]); this.pon('ty', -s * -1 * pista(t, [[0, 0], [.6, 13], [.8, 16], [.96, -18, 'g'], [1.2, -14], [1.55, 0]])); this.pon('rz', s * pista(t, [[0, 0], [.6, -5], [.8, -6], [.96, 5, 'g'], [1.55, 0]])); o.pz += pista(t, [[0, 0], [.6, -.1], [.8, -.12], [.95, .12, 'g'], [1.55, 0]]);
    if (this.cuando('va', .8)) this.suceso('barrido', l.p, 1); if (this.cuando('da', .92)) { this.hiere(J, 'barrido'); this.sacudon(.3, .4, -s * .9); } if (t > .84 && t < 1.02) this.polvo(_b.copy(l.p).setY(.05), 1, 1.2); if (t > 1.55) { this.planta(l); this.suceso('puno', l.p, .8, { pata: l.n, temblor: .2 }); this.estar('libre'); }
  }
  golpearndo(dt, o, J) {
    const t = this.te, b = this.brazos.map(n => this.mano(n)); if (t < .8) { const e = this.gira(dt, J?.pos || this.op.p, 1.2); if (abs(e) < .05) this.pide = 0; } if (this.cuando('l', .1)) { for (const l of b) { this.suelta(l); } this.suceso('golpe_sube', this.punto('torso'), .9); }
    this.pon('rx', pista(t, [[0, 0], [.14, 5], [.62, -27], [1, -31], [1.1, 9, 'g'], [1.34, 4], [1.6, 0]])); this.pon('py', pista(t, [[0, -.05], [.14, -.12], [.62, -.03], [1, -.01], [1.1, -.13, 'g'], [1.35, -.08], [1.6, -.05]])); o.pz += pista(t, [[0, 0], [.62, -.12], [1, -.14], [1.1, .08, 'g'], [1.6, 0]]);
    for (const l of b) { if (!l.libre) continue; const r = l.r0, s = l.s, m = b.length > 1 ? .5 : .3; pistaV(t, [[.1, r], [.4, v3(s * .62, .95, .72)], [.66, v3(s * .55, 2.12, .7)], [1, v3(s * .5, 2.26, .62)], [1.1, v3(s * m, 0, 1.2), 'g'], [1.5, v3(s * m, 0, 1.2)]], _a); this.aMundo(_a, l.p); l.e = pista(t, [[.1, .2], [.4, .02], [1.02, .02], [1.1, .2, 'g'], [2, .2]]); }
    if (this.cuando('va', 1)) this.suceso('golpe_baja', this.punto('torso'), 1); if (this.cuando('da', 1.1)) { const p = this.aMundo(_a.set(0, 0, 1.2)); this.suceso('golpe_suelo', p, 1, { temblor: 1, radio: 3 }); this.hiere(J, 'golpear'); this.sacudon(2.2, 1.6, 0); this.chispas(p, Y, 50, 1.7); this.anillo(p); this.calor = 1; for (const k in this.pend) this.pend[k].golpe(rnd(-5, 5), rnd(-5, 5)); for (const l of b) l.p.y = this.P.y; } if (t > 1.5) { for (const l of b) this.planta(l); this.enfriar(); }
  }
  vaporndo(dt, o, J) {
    const t = this.te, k = su(t / .5); o.rz += t < .72 ? 1.4 * sin(t * 90) * k : 0; o.py -= .06 * k; if (this.cuando('s', .05)) this.suceso('vapor_sube', this.punto('radiador'), .8); if (this.cuando('v', .7)) { this.suceso('vapor', this.punto('radiador'), 1, { dura: ATAQUES.vapor.dura, dano: 5, alcance: 2.6 }); this.tVapor = ATAQUES.vapor.dura; this.sacudon(.5, 0, 0); } if (t > 1.15) this.estar('libre');
  }
  /** la ventana: se le abre la espalda y no puede hacer nada más */
  enfriar(mas = 0) { for (const l of this.L) if (l.libre) this.planta(l); this.estar('enfria'); this.hecho = {}; this.op = { T: T_FRIO + mas }; this.calor = 1; this.vel = 0; if (mas) this.aturde = mas; this.suceso('radiador_abre', this.punto('radiador'), 1, { dura: this.op.T }); }
  enfriando(dt, o) { const t = this.te, T = this.op.T, k = su(t / .3) * su((T - t) / .25); o.py -= .075 * k; o.rx += 5 * k; o.cx += 30 * k; o.cz += 7 * k; if (this.aturde) { o.rz += 2.6 * sin(this.t * 7) * k; o.cy += 16 * sin(this.t * 6) * k; } this.echa = (this.echa || 0) + (t < T - .4 ? 70 * dt : 0); if (this.echa >= 1) { this.soplo(this.echa | 0, 2.1, 1.35); this.echa %= 1; } if (this.t % .28 < dt && t > .3 && t < T - .3) this.suceso('radiador_silba', this.punto('radiador'), .5 * (1 - t / T) + .2); if (t >= T) { this.suceso('radiador_cierra', this.punto('radiador'), 1); this.estar('libre'); } }
  /** cinco lamas, cada una con su golpe: se abren en cascada y se cierran al revés */
  persiana(dt) {
    const e = this.est, T = this.op.T || T_FRIO; for (let i = 0; i < 5; i++) { let q = 0; if (e === 'enfria') q = this.te > i * .045 && this.te < T - .28 + (4 - i) * .04 ? 1 : 0; else if (e === 'vapor') q = this.te > .05 ? .22 + .12 * sin(this.te * 60 + i * 2) : 0; else if (e === 'muerto') q = this.como === 'radiador' ? 1 : .12; const x = this.lamas[i], w = q ? 24 : 30; this.vLamas[i] += ((q - x) * w * w - .55 * w * this.vLamas[i]) * Math.min(dt, .02); let y = x + this.vLamas[i] * Math.min(dt, .02); if (y > 1.06 || y < 0) { if (abs(this.vLamas[i]) > 5 && !this.tomadas['l' + (i + 1)]) this.suceso('lama', this.punto('lama' + (i + 1)), C(abs(this.vLamas[i]) / 16, .3, 1), { i: i + 1, abre: y > .5 }); y = C(y, 0, 1.06); this.vLamas[i] *= -.3; } this.lamas[i] = y; if (!this.tomadas['l' + (i + 1)]) this.N['lama' + (i + 1)].rotation.x = 80 * G * y; }
    if (e !== 'enfria' && e !== 'carga') this.calor = Math.max(0, this.calor - dt * .5); if (this.tVapor > 0) { this.tVapor -= dt; this.echa = (this.echa || 0) + 170 * dt; if (this.echa >= 1) { this.soplo(this.echa | 0, 1.7, 1.4, true); this.echa %= 1; } if (this.J?.pos && this.t % .2 < dt && hyp(this.J.pos.x - this.P.x, this.J.pos.z - this.P.z) < 2.6) this.pega ? this.pega(1, 'vapor', .1) : this.J.herir?.(1, _d.copy(this.J.pos).sub(this.P).setY(0).normalize().clone(), { ataque: 'vapor', quien: this }); } if (this.grado('radiador') >= 2 && this.vivo && this.t % .16 < dt) this.soplo(1, 1, .6);
  }

  // ================================================ al suelo
  cayendo(dt, o) {
    if (this.tum < 1) { const a = this.tum * 84 * G; this.vTum += 6.8 * sin(Math.max(.06, a)) * dt; this.tum += this.vTum * dt / (84 * G); if (this.tum >= 1) { this.tum = 1; const v = this.vTum; if (v > .8) { const p = this.aMundo(_a.set(0, .05, 1.1)); this.suceso('se_estampa', p, C(v / 4, .3, 1), { temblor: C(v / 4, .2, 1) }); this.sacudon(-.3 * v, 0, rnd(-.4, .4)); this.polvo(p, 10 * v | 0, 1.6); this.chispas(p, Y, 24, 1.1); for (const n of LADOS) if (this.puerta[n].suelta) this.puerta[n].v += 2; } this.vTum = v > .8 ? -v * .16 : 0; if (this.vTum) this.tum = .9999; else this.asentar(); } }
    if (this.tum < 1 && this.vTum < 0 && this.tum < .9) this.vTum = Math.max(this.vTum, -.2); if (this.est === 'cae' && this.tum >= 1 && this.te > 1.6) { this.estar('libre'); this.suceso('digno', this.punto('torso'), .6); } if (this.vivo && this.tum > .98) o.cx -= 8;
  }
  /** ya en el suelo, su sitio pasa a ser donde ha quedado el cuerpo */
  asentar() { if (this.asentado) return; this.asentado = true; const d = 1.146; this.P.addScaledVector(this.frente(_d), d); for (const l of this.L) { if (l.mano) { this.casa(l, l.p); l.ap = true; } else { this.casa(l, l.p); l.ap = true; } l.ry = this.yaw; } }
  muriendo(dt, o) {
    const t = this.te; this.vel = 0; if (this.tA < 0 && !this.caido) { o.cx += 26 * su(t / .5); o.cz += 6 * su(t / .5); o.duro = .8; if (this.cuando('x', .15)) this.suceso('se_apaga', this.punto('piloto'), .6); if (t > .95) this.derriba(.7); return; }
    if (this.tA < 0) return; const u = cae(tramo(t, .25, .75)); o.duro = 1.5; o.py -= .05 + .33 * u; o.rx += 5 * u; o.cx += 24 * su(t / .4); o.cz += 10 * su(t / .6); if (this.cuando('s', .75)) { const p = this.aMundo(_a.set(0, .05, .5)); this.suceso('se_estampa', p, 1, { temblor: .9 }); this.sacudon(1.6, 1, rnd(-.6, .6)); this.polvo(p, 26, 2); this.soplo(24, 1.2); }
    K4.forEach((k, i) => { const T0 = .95 + i * .23; if (this.tapa(k) || this.caePlaca[k] || this.uP[k] > .6) { const v = cae(tramo(t, T0, T0 + .26)); this.caePlaca[k] = v; if (v >= 1 && this.una('p' + k)) { this.suceso('placa_cae', this.punto('falda' + k), 1, { k, temblor: .25 }); this.sacudon(.35, .2, 0); this.polvo(this.punto('falda' + k, _a).setY(.05), 6, 1); } } });
  }

  // ================================================ humo, polvo y luz
  polvo(p, n = 6, v = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, PI2), q = rnd(.3, 1) * v; this.nube.echa(_a.copy(p).setY(.05), _b.set(cos(a) * q, rnd(.05, .5) * v, sin(a) * q), { t: rnd(.6, 1.3), a: .34, r0: .08, r1: rnd(.35, .85), c: Capataz.AJ.polvo, sube: .05, roce: 3.2 }); } }
  anillo(p) { for (let i = 0; i < 44; i++) { const a = i / 44 * PI2, q = rnd(6.2, 7.6); this.nube.echa(_a.set(p.x + cos(a) * .3, .06, p.z + sin(a) * .3), _b.set(cos(a) * q, rnd(.1, .6), sin(a) * q), { t: rnd(.8, 1.3), a: .45, r0: .14, r1: rnd(.6, 1), c: Capataz.AJ.polvo, sube: .15, roce: 2.5 }); } }
  soplo(n, v = 1.5, t = 1.2, ancho = false) { const R = this.N.torso, luz = this.calor * (this.lamas[2] > .4 ? 1 : 0); for (let i = 0; i < n; i++) { _a.set(rnd(-.17, .17), rnd(.08, .5), -.5); R.localToWorld(_a); _b.set(0, 0, -1).transformDirection(R.matrixWorld).multiplyScalar(v * rnd(.6, 1.2)); if (ancho) { const w = rnd(0, PI2); const x = cos(w), z = sin(w), q = rnd(.8, 1.3), s = sin(this.yaw) * .8, c = cos(this.yaw) * .8; _a.set(this.P.x + s + x * q, this.P.y + rnd(.25, 1.5), this.P.z + c + z * q); _b.set(x * .9, rnd(0, .5), z * .9); /* por todas las juntas, no solo por la espalda */ } _b.x += rnd(-.25, .25); _b.z += rnd(-.25, .25); this.nube.echa(_a, _b, { t: t * rnd(.7, 1.3), a: ancho ? .75 : .42, r0: ancho ? .45 : .1, r1: ancho ? 1.8 : rnd(.55, 1), c: ancho ? 0xa3adb3 : luz > .3 && Math.random() < .55 ? 0xd9743a : this.humo, sube: ancho ? .05 : .9, roce: ancho ? 1.9 : 1.5 }); } }
  soplaEn(p, n) { for (let i = 0; i < n; i++) this.nube.echa(p, _b.set(rnd(-1, 1), rnd(0, .8), rnd(-1, 1)), { t: .5, a: .22, r0: .05, r1: .35, c: this.humo }); }
  alumbrar(dt) {
    const e = this.est, av = ATAQUES[e]?.aviso, en = av && this.te < av; let q = !this.vivo ? (this.te < .5 && Math.random() < .5 ? .7 : 0) : e === 'enfria' ? .06 : en ? 2.6 + 1.6 * su(this.te / av) : e === 'abre' ? 2 : 1; if (this.vivo && this.grado('cabeza') === 2 && Math.random() < .12) q *= .2; if (this.ciego) q = this.vivo && Math.random() < .06 ? .5 : 0; this.ojo = am(this.ojo, q, q < this.ojo ? 20 : 14, dt); this.m_piloto.emissiveIntensity = Capataz.AJ.ojo * this.ojo;
    const ab = Math.max(this.lamas[2], this.grado('radiador') >= 2 ? .7 : 0), b = (this.vivo ? .25 + .75 * this.calor : Math.max(0, 1 - this.te / 3) * .8) * (1 + .06 * sin(this.t * 31) * sin(this.t * 17)); this.m_brasa.emissiveIntensity = Capataz.AJ.brasa * b * b; if (this.luz) this.luz.intensity = this.fuerza * b * b * C(ab * 1.2 - .2, 0, 1);
  }

  // ================================================ colocar las piezas
  pose(dt) {
    const N = this.N, E = this.E, K = this.K, t = this.tA, r = this.root, x = k => E[k].x; r.position.copy(this.P); r.rotation.set(0, this.yaw, 0, 'YZX');
    // la cuenta de abre()
    const pa = [su(tramo(t, .45, .68)), su(tramo(t, .66, .9))], sale = t < 0 ? 0 : 1 - (1 - tramo(t, .4, .85)) ** 2.5, q = t < 0 ? 0 : cae(tramo(t, .9, 1.5)), th = GIRO * q, baja = t < 0 ? 0 : .085 * pa[0] + .03 * pa[1] + (BAJA - .115) * q; this.th = th;
    const p = N.pelvis, tu = this.tum * 84 * G; let py = PEL - baja + x('py') + K.y.x, pz = x('pz'), rx = x('rx') + K.rx.x; if (this.caido) { const c = cos(tu), s = sin(tu); py = Math.max(.335, c * (PEL + x('py')) + s * .17) + K.y.x * (this.tum >= .99 ? .5 : 1); if (this.tum >= 1 && this.asentado) { py = .335 + Math.max(0, K.y.x) + Math.max(0, -x('rx')) * .3; pz = 0; } else pz += .17 + s * PEL - c * .17; rx += tu; }
    p.position.set(x('px'), Math.max(.2, py), pz); p.rotation.set(rx, x('ry'), x('rz') + K.rz.x); p.updateMatrix(); this.Mp.copy(p.matrix); this.qp.copy(p.quaternion);
    const T = N.torso; T.position.copy(this.R.torso); T.rotation.set(th + x('tx') + K.tx.x * .7, x('ty'), x('tz')); T.updateMatrix(); this.Mt.multiplyMatrices(this.Mp, T.matrix); this.qt.copy(this.qp).multiply(T.quaternion);
    for (const n of LADOS) { const s = n === 'D' ? -1 : 1; N['hombro' + n].position.set(s * (HX + Math.max(SALE * sale, n === 'D' && !this.sinVara && t >= 0 ? .15 * su(tramo(t, 0, .08)) * (1 - su(tramo(t, .28, .4))) : 0)), HOMBRO.y, HOMBRO.z); this.brazo(n, s, th, t, dt); }
    for (const l of this.L) if (!l.mano) this.pierna(l, dt); this.cabeceo(th, t); this.escudo(dt, th, t, baja); this.puertas(dt); this.regla(dt, t); r.updateMatrixWorld(true);
  }
  brazo(n, s, th, t, dt) {
    const N = this.N, E = this.E, l = this.mano(n), B = N['brazo' + n], A = N['antebrazo' + n], F = N['puno' + n], ok = this.va(l), g = this.grado('brazo' + n), pi = this.est === 'cae' || this.caido && this.tum < .9; let w = ok ? (t >= 0 ? (t >= 1.5 ? 1 : 0) : this.caido && this.vivo && this.asentado ? 1 : 0) : 0; l.w = dt ? am(l.w ?? w, w, 16, dt) : w; if (t >= 1.5 && ok) l.w = 1; this.ik = t >= 1.5 || this.caido && this.asentado && this.vivo ? 1 : 0;
    _e.set(E['bx' + n].x - (t >= 0 ? th : 0) - (this.caido && this.vivo ? 0 : 0), 0, E['bz' + n].x); const qF = _q2.setFromEuler(_e), aF = E['ax' + n].x, eF = t >= 0 && t < 1.5 ? ALARGA * su(tramo(t, .95, 1.42)) : C(E['e' + n].x, 0, .2); let e = eF, ax = aF; B.quaternion.copy(qF);
    if (l.w > .001 && ok) { const S = _d.copy(N['hombro' + n].position).applyMatrix4(this.Mt).clone(), D = this.aRaiz(l.p, new V3()); D.y += .075 * abs(l.inc || 0); const polo = this.caido ? _c.set(s * .8, .8, -.2).clone() : _c.set(s * .3, .12, -1).clone(), qA = new Q4(), a = dosHuesos(S, D, LA, LB + l.e, polo, 1, 0, 0, qA); l.error = mal; _q.copy(this.qt).invert().multiply(qA); B.quaternion.slerp(_q, l.w); ax = L(aF, a, l.w); e = L(eF, l.e, l.w); l.inc = sin(new THREE.Euler().setFromQuaternion(_q.copy(qA).multiply(new Q4().setFromAxisAngle(EX, a)), 'YZX').x); }
    if (g < 3) A.rotation.set(ax, 0, g === 2 ? s * 15 * G : 0); else if (g === 3) { A.position.y = this.R['antebrazo' + n].y - .04; } if (g < 4) F.position.y = this.R['puno' + n].y - e;
  }
  pierna(l, dt) {
    const N = this.N, n = l.lado, s = l.s, Ca = N['cadera' + n], Ro = N['rodilla' + n], Pi = N['pie' + n], g = this.grado('rodilla' + n); if (g >= 3) { const u = PI2 * (this.fase + (n === 'D' ? 0 : .5)); l.mu = am(l.mu || 0, this.caido ? 6 * sin(u) : this.tA >= 0 ? -20 + 14 * sin(u) : -34 + 16 * sin(u) * C(this.vel, 0, 1), 9, dt || 1); Ca.rotation.set(l.mu * G - (this.caido ? 0 : 0), 0, 0); if (g === 3) Ro.position.y = this.R['rodilla' + n].y - .035; return; }
    const H = new V3(s * CADERA.x, CADERA.y, CADERA.z).applyMatrix4(this.Mp), A = this.aRaiz(l.p, new V3()), ph = l.phi; const rig = this.caido && (!this.asentado || !this.vivo) ? 1 : 0; l.rig = dt ? am(l.rig, rig, rig ? 30 : 7, dt) : rig; const yr = ang(l.ry - this.yaw), fz = .16, dz = fz - cos(ph) * fz + sin(ph) * TOB * 1, dy = sin(ph) * fz + cos(ph) * TOB; if (ph >= 0) { A.x += sin(yr) * dz; A.z += cos(yr) * dz; A.y += dy; } else A.y += TOB + .06 * -sin(ph); if (this.asentado && this.vivo) A.y = .07 + (l.p.y - this.P.y);
    if (l.rig > .001) A.lerp(_d.set(s * CADERA.x, CADERA.y - (PA + PB) * .999, CADERA.z).applyMatrix4(this.Mp), l.rig); const polo = this.asentado && this.vivo ? _c.set(s, .25, .2).clone() : _c.set(s * (this.tA >= 0 ? .35 : .08), 0, 1).clone(); if (l.rig > .5) polo.set(0, 0, 1).applyQuaternion(this.qp);
    const qA = new Q4(), a = dosHuesos(H, A, PA, PB, polo, -1, AU, AL, qA); l.error = mal; Ca.quaternion.copy(this.qp).invert().multiply(qA); Ro.rotation.set(-a * -1, 0, l.doble ? s * 9 * G : 0); l.rod.set(0, -PA, 0).applyQuaternion(qA).add(H);
    const qS = qA.multiply(_q.setFromAxisAngle(EX, a)), pl = Math.max(l.rig, this.asentado ? 1 : 0); _q2.setFromAxisAngle(Y, yr).multiply(_q.setFromAxisAngle(EX, ph)); Pi.quaternion.copy(qS).invert().multiply(_q2); if (pl > .001) Pi.quaternion.slerp(_q.setFromAxisAngle(EX, this.asentado && this.vivo ? .9 : .12), pl);
  }
  /** la cabeza no deja de mirarte: va siempre a nivel y corre por su carril */
  cabeceo(th, t) {
    const N = this.N, E = this.E, g = this.grado('cabeza'), H = N.cabeza, c = t < 0 ? 0 : su(tramo(t, .9, 1.5)), hu = t < 0 ? 0 : .085 * cae(tramo(t, 2.34, 2.58)); _a.set(0, 1.91 - .052 * c + .1 * sin(Math.PI * c) - BIS.y, -.184 * c - BIS.z); _b.set(0, -hu, 0).applyAxisAngle(EX, -th); _a.add(_b); N.munonCabeza.position.copy(_a); N.munonCabeza.quaternion.setFromAxisAngle(EX, -th); if (g === 4) return; H.position.copy(_a);
    if (g === 3) { if (t < 0) { H.position.set(.05, 1.86 - BIS.y, .33 - BIS.z); this.pend.cabeza.rx = 2.75; this.pend.cabeza.lim = 4; } else { H.position.y += .03; this.pend.cabeza.rx = -1.15 - th; this.pend.cabeza.peso = 0; this.pend.cabeza.lim = 3; } return; }
    _e.set(E.cx.x, E.cy.x, E.cz.x + (g === 2 ? 13 * G : 0)); _q.setFromEuler(_e); const w = this.vivo ? 1 : Math.max(0, 1 - this.te / .8); _q2.copy(this.qt).invert(); if (this.caido) { const a = C(this.tum * 84, 0, 62) * G; _q2.setFromAxisAngle(EX, -a); } else if (!this.vivo) _q2.slerp(_q.setFromAxisAngle(EX, -th), 1 - w); H.quaternion.copy(_q2).multiply(_q.setFromEuler(_e));
  }
  /** las cuatro placas: cuelgan del vientre, corren hasta el frente y suben hasta el tope. Colgando se mecen, y las rodillas las empujan al andar */
  escudo(dt, th, t, baja) {
    const N = this.N, vi = BIS.y - baja; for (const k of K4) {
      const z = 'falda' + k, g = this.grado(z); if (g === 4) continue; const o = N[z], s = k % 2 ? -1 : 1, W = this.sw[k], z0 = k < 3 ? .3135 : .2675, z1 = k < 3 ? 1.095 : 1.05, u = this.uP[k], a = su(tramo(u, 0, .5)); let zz = z0 + (z1 - z0) * a, x = s * (k < 3 ? .197 : L(.197, .589, su(tramo(u, .46, .7)))), y = PLACA_Y - (BIS.y - vi) - .035 * sin(Math.PI * Math.min(1, a * 1.6) / 2) * (a > 0 ? 1 : 0) + (zz - BIS.z) * Math.tan(Math.PI / 2 - GIRO) * a; const sube = cae(tramo(u, k > 2 ? .66 : .5, 1)); y += (TECHO - y) * sube;
      if (u >= 1) { this.tP[k] = (this.tP[k] || 0) + dt; const q = this.tP[k]; y -= q < .6 ? .03 * Math.exp(-7 * q) * abs(sin(17 * q)) : 0; } y -= this.caePlaca[k] * .42;
      let need = 9; if (t < 0 && !this.caido) { for (const l of this.L) if (!l.mano && l.s === s && this.va(l)) { const top = PLACA_Y - PEL + N.pelvis.position.y, h = Math.max(.2, top - l.rod.y), kz = l.rod.z + .085 - N.pelvis.position.z; need = -Math.atan2(Math.max(0, kz - (zz - .02) + (k < 3 ? .046 : 0)), h); if (kz < zz - .02 - (k < 3 ? .046 : 0)) need = 9; } }
      const libre = u < .4 && !this.caido, m = Math.max(1, Math.ceil(dt * 120)), h = dt / m; for (let i = 0; i < m; i++) { W.v += (-W.a * (libre ? 30 : 520) - W.v * (libre ? 1.6 : 9) + (libre ? this.K.rx.v * 1.5 : 0)) * h; W.a += W.v * h; if (W.a > (t < 0 ? 0 : .35)) { if (W.v > .5 && libre && !(this.t - W.ult < .16)) { W.ult = this.t; this.suceso('placa_roce', this.punto(z), C(W.v / 4, .1, .8), { k }); } W.a = t < 0 ? 0 : .35; W.v *= -.25; } if (W.a < need && need < 9 && W.a > need) W.a = need; if (need < 0 && W.a > need) { if (W.v > -.4 && !W.toca) this.suceso('placa_roce', this.punto(z), .35, { k }); W.toca = true; W.a = need; W.v = Math.min(W.v, 0); } else if (need > 1) W.toca = false; W.a = Math.max(W.a, -.9); if (g === 3) { W.vz += ((s * 34.8 * G - W.z) * 40 - W.vz * 1.7) * h; W.z += W.vz * h; } }
      _a.set(x, y - vi, zz - BIS.z).applyAxisAngle(EX, -th); o.position.copy(_a); _e.set(W.a, 0, 0); o.quaternion.setFromAxisAngle(EX, -th).multiply(_q.setFromEuler(_e)); if (g === 3) { _b.set(s * .17, -.02, 0); _c.copy(_b).applyAxisAngle(_n.set(0, 0, 1), W.z); _b.sub(_c).applyQuaternion(o.quaternion); o.position.add(_b); o.quaternion.multiply(_q.setFromAxisAngle(_n.set(0, 0, 1), W.z)); }
    }
  }
  puertas(dt) { if (!dt) return; const g = _a.set(0, -9.8, 0).applyQuaternion(_q.copy(this.qt).invert()); for (const n of LADOS) { const q = this.puerta[n], s = n === 'D' ? 1 : -1; if (!q.suelta || n === 'D' && this.hecho.pD) continue; const f = -g.x * s * sin(q.a) + g.z * cos(q.a); q.v += (f * 5.5 + this.K.rz.v * s * 1.2 - this.girando * s * 1.5 - q.v * 1.1) * dt; q.a += q.v * dt; if (q.a < .03 || q.a > 1.95) { if (abs(q.v) > 1.2 && !(this.t - q.ult < .15)) { q.ult = this.t; this.suceso('puerta', this.punto('puerta' + n), C(abs(q.v) / 7, .1, .8)); } q.a = C(q.a, .03, 1.95); q.v *= -.35; } this.N['puerta' + n].rotation.y = -s * q.a; } }
  /** la vara: bastón en la mano, regla en alto cuando pega y plegada a la espalda al abrirse */
  regla(dt, t) {
    if (this.sinVara) return; const N = this.N, V = N.vara1, W = N.vara2, k = t < 0 ? 0 : su(tramo(t, .08, .28)), E = this.E; W.rotation.x = Math.PI * k; if (k >= 1) { V.position.copy(this.R.vara1); V.quaternion.identity(); return; }
    N.hombroD.updateMatrix(); N.brazoD.updateMatrix(); N.antebrazoD.updateMatrix(); N.punoD.updateMatrix(); _m.copy(this.Mt).multiply(N.hombroD.matrix).multiply(N.brazoD.matrix).multiply(N.antebrazoD.matrix).multiply(N.punoD.matrix); const H = _a.set(0, -.13, 0).applyMatrix4(_m).clone(), vx = E.vx.x, alto = abs(vx) < 1 ? 1 : 0; _e.set(vx, E.ry.x * (alto ? .3 : 1), E.vz.x); const qv = new Q4().setFromEuler(_e), d = _b.set(0, 1, 0).applyQuaternion(qv).clone(); let sub = .083; if (vx > -1) { const punta = H.y + d.y * (sub - 1.34), quiere = E.vy.x + .004; sub += C((quiere - punta) / Math.max(.3, d.y), -.12, .3) * (1 - C(-vx / 1, 0, 1)); }
    H.addScaledVector(d, sub); _m.copy(this.Mt).invert(); H.applyMatrix4(_m); qv.premultiply(_q.copy(this.qt).invert()); V.position.copy(H).lerp(this.R.vara1, k); V.quaternion.copy(qv).slerp(_q.identity(), k);
  }
  varaPunta(v) { return this.sinVara ? v.copy(this.P) : this.N.vara1.localToWorld(v.set(0, -1.33, 0)); }
  cuelgaVara() { this.E.axD.x = 0; }
  /** lo que cuelga de un cable no atraviesa el suelo */
  colgados(dt) { for (const n of LADOS) for (const z of ['rodilla', 'antebrazo']) { const q = this.pend[z + n]; if (!q) continue; const o = this.N[z + n], p = _a.set(0, z === 'rodilla' ? -.54 : -.57, 0).applyMatrix4(o.matrixWorld), a = o.getWorldPosition(_b); for (let i = 0; i < 8 && p.y < this.P.y + .03; i++) { o.rotation.x += z === 'rodilla' ? .16 : .16; o.updateMatrixWorld(true); p.set(0, z === 'rodilla' ? -.54 : -.57, 0).applyMatrix4(o.matrixWorld); } } }
  quitar() { super.quitar(); this.nube.quitar(); this.luz?.dispose?.(); }
}

/** cómo manda: ordena, castiga, se abre, embiste y se enfría. Es un punto de partida: la dirección de combate puede poner el suyo en `cerebro` */
export function encargado({ centro = new V3(), radio = 3, aliados = () => 1 } = {}) {
  let t = 1, n = 0; return (dt, J, M) => {
    t -= dt; if (M.ocupada) return; const p = J?.pos || null, d = p ? hyp(p.x - M.P.x, p.z - M.P.z) : 99, e = p ? abs(ang(Math.atan2(p.x - M.P.x, p.z - M.P.z) - M.yaw)) : 9, x = M.ciego && p ? new V3(p.x + rnd(-1.6, 1.6), 0, p.z + rnd(-1.6, 1.6)) : p;
    if (M.tA < 0 && !M.caido && M.piernas.length === 2 && (M.hp.torso < M.VIDA.torso * Capataz.AJ.abre || M.brazos.length < 2)) { M.abrirse(); t = .4; return; } if (M.caido) { if (p && t < 0) { M.ir(x, .3); t = 1; if (!M.ciego && Math.random() < .25) { M.silbar(null, aliados()); t = 2; } } return; }
    if (!p) { if (t < 0 && !M.destino) { M.ir(new V3(centro.x + rnd(-radio, radio), 0, centro.z + rnd(-radio, radio)), M.tA < 0 ? 1.3 : 1); t = rnd(3, 6); } return; }
    if (M.tA < 0) { if (t < 0) { if (d < 1.35 && e < .7 && M.empujon(p)) t = .7; else if (d < 2.2 && e < .7 && M.vara(p)) t = .8; else if (d > 3 && n++ % 3 === 0 && M.silbar(p, aliados())) t = 1; else if (d > 3 && d < 11 && e < .8 && M.remaches(x)) t = 1.2; else t = .2; } if (!M.ocupada) { if (d > 1.7) M.ir(x, 1.6); else M.parar(); } return; }
    if (t < 0) { if (d > 3.2 && d < 10 && e < .5 && M.carga(x)) t = .6; else if (d < 2 && n++ % 2 && M.barrido(p)) t = .5; else if (d < 3 && M.golpear(p)) t = .5; else if (d < 2.6 && e > 1.9 && M.vapor()) t = 1; else t = .2; } if (!M.ocupada) { if (d > 2.4) M.ir(x, 1.2); else M.parar(); }
  };
}
