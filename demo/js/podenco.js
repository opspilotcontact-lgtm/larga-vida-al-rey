// Podenco: anda por código. Cada pie se clava en el suelo del mundo y el cuerpo pasa por encima; por eso no patina ni al girar. Las tablas salen de docs/produccion/maquinas.md.
import * as THREE from 'three';
import { Maquina, Pendulo, C, L, G, PI2, rnd, am, ang, su } from './maquina.js';
const V3 = THREE.Vector3, abs = Math.abs, sin = Math.sin, cos = Math.cos, sg = Math.sign, hyp = Math.hypot;
// v m/s · T ciclo · d parte apoyada · f fase en que pisa cada pata · h cuánto la levanta (delante, detrás) · alto del cuerpo · pe, gr balanceo de pecho y grupa [grados, desfase] · bota sube y baja [m, veces por ciclo, desfase]
export const MARCHAS = {
  acecho: { v: .6, T: 1.1, d: .7, f: { TI: 0, DI: .25, TD: .5, DD: .75 }, h: [.05, .05], alto: -.09, pe: [0, 0], gr: [0, 0], orejas: 0, bota: [.003, 2, 0] },
  paso: { v: 1.1, T: .78, d: .62, f: { TI: 0, DI: .25, TD: .5, DD: .75 }, h: [.08, .06], alto: -.045, pe: [1.5, 0], gr: [1.5, .5], orejas: 0, bota: [.007, 2, .1] },
  trote: { v: 2.8, T: .46, d: .4, f: { TI: 0, DI: .5, TD: .5, DD: 0 }, h: [.12, .1], alto: -.055, pe: [2, 0], gr: [2, .5], orejas: -8, bota: [.018, 2, .45] },
  galope: { v: 6.5, T: .36, d: .2, f: { TI: 0, DI: .54, TD: .08, DD: .44 }, h: [.17, .14], alto: -.085, pe: [12, .87], gr: [-20, .87], orejas: -32, bota: [.014, 1, .5] },
  // a tres patas: la que queda sola delante (o detrás) pisa en el centro y manda ella
  tresD: { v: 4.5, T: .42, d: .36, f: { DD: 0, DI: 0, TI: .42, TD: .58 }, h: [.13, .12], alto: -.07, pe: [9, .02], gr: [-9, .5], orejas: -18, bota: [.03, 1, .55] },
  tresT: { v: 4.5, T: .42, d: .36, f: { TD: 0, TI: 0, DD: .4, DI: .58 }, h: [.12, .14], alto: -.06, pe: [6, .5], gr: [-13, 0], orejas: -18, bota: [.05, 1, .5] }
};
const PATAS = ['TI', 'DI', 'TD', 'DD'], OREJAS = ['orejaD', 'orejaI'];
// reposo en el plano de la pata: [atrás, arriba]. Los mismos números que podenco.py
const D3 = { H: [-.345, .62], C: [-.235, .455], M: [-.265, .185], E: [-.29, .03], x: .138 }, T3 = { H: [.335, .735], C: [.215, .475], M: [.475, .245], E: [.435, .05], F: [.41, .03], x: .146 };
const SALTO = { lomo: -24, pecho: -7, grupa: 9, cuello: 22, orejas: -34, cola: -21, DD: [-52, 30, 34], DI: [-38, 6, 48], TD: [62, -34, 34, 30], TI: [50, -26, 30, 34] };
const norma = x => ((x + Math.PI) % PI2 + PI2) % PI2 - Math.PI, r0 = [0, 0], gira = (y, z, a, o = r0) => { const c = cos(a), s = sin(a); o[0] = y * c - z * s; o[1] = y * s + z * c; return o; };
/** dos huesos en un plano: giros más cercanos al reposo. El tercer valor dice si ha llegado */
const _h = [0, 0, 0]; function dosHuesos(ay, az, by, bz, dy, dz) {
  const la = hyp(ay, az), lb = hyp(by, bz), d = hyp(dy, dz), D = C(d, abs(la - lb) * 1.01, (la + lb) * .999), c = Math.acos(C((la * la + D * D - lb * lb) / (2 * la * D), -1, 1)), h = Math.atan2(dz, dy), s = ay * bz - az * by < 0 ? 1 : -1, al = norma(h + s * c - Math.atan2(az, ay)), r = gira(ay, az, al), ey = D * cos(h) - r[0], ez = D * sin(h) - r[1];
  _h[0] = al; _h[1] = norma(Math.atan2(ez, ey) - Math.atan2(bz, by)); _h[2] = d / (la + lb); return _h;
}
const _p = new V3(), _q = new V3(), _r = new V3(), _m = new THREE.Matrix4(), Y = new V3(0, 1, 0);

export class Podenco extends Maquina {
  static AJ = { gira: [3.1, 2.3], acelera: 9, frena: 13, tres: 4.5, sinDos: 1 };
  constructor(base, scene, op) {
    super(base, scene, op, { cuerpo: 75, orejaD: 25, orejaI: 25, pataDD: 50, pataDI: 50, pataTD: 50, pataTI: 50, bateria: 50 }); this.QUIEN = 'podenco'; this.CUERPO = 'cuerpo'; this.CHAPA = 'pecho';
    this.ZONA = { lomo: 'cuerpo', pecho: 'cuerpo', grupa: 'cuerpo', cuello: 'cuerpo', bateria: 'bateria', orejaD: 'orejaD', orejaI: 'orejaI' }; this.EJE = { cuerpo: 'pecho' };
    for (const n of PATAS) for (const h of n[0] === 'D' ? ['hombro', 'codo', 'muneca'] : ['cadera', 'rodilla', 'corvejon', 'pie']) { this.ZONA[h + n] = 'pata' + n; this.EJE['pata' + n] = (n[0] === 'D' ? 'codo' : 'rodilla') + n; } this.nacer();
  }
  nacer({ p = null, yaw = 0 } = {}) {
    this.montar(); this.N.cuerpo = this.N.lomo; const N = this.N; if (p) this.P.copy(p); this.yaw = yaw;
    Object.assign(this, { fase: 0, vel: 0, girando: 0, vObj: 0, giroObj: 0, destino: null, mira: null, tope: Infinity, modo: null, marcha: 'paso', M: null, alto: 0, vAlto: 0, lat: new V3(), sigue: null, tOrejas: .5, turnoOreja: 0, oye: null, sesgo: 0, tCorrige: 1.5, corrige: 0, tEmpuje: 0, y0: 0, vy: 0, tumbo: 0, vTumbo: 0, lado: 1, dolor: 0, cicloFin: 0, tronco: null, cerebro: null, X: { pechoX: 0, grupaX: 0, cuelloX: 0, colaX: 0, lomoZ: 0, alto: 0 } });      // X: lo que marca el paso va directo a los huesos; por el muelle llegaría tarde
    this.E = Object.fromEntries('lomoX lomoY lomoZ pechoX pechoY pechoZ grupaX grupaY cuelloX cuelloY cuelloZ alto colaX colaY moD moI'.split(' ').map(k => [k, { x: 0, v: 0 }]));
    this.O = { orejaD: { x: 0, y: 0, z: 0, ty: 0, tx: 0 }, orejaI: { x: 0, y: 0, z: 0, ty: 0, tx: 0 } };
    this.L = PATAS.map(n => { const de = n[0] === 'D', s = n[1] === 'D' ? -1 : 1, k = de ? D3 : T3, F = de ? k.E : k.F, H = N[(de ? 'hombro' : 'cadera') + n]; return { n, de, s, k, H, C: N[(de ? 'codo' : 'rodilla') + n], M: N[(de ? 'muneca' : 'corvejon') + n], Z: de ? null : N['pie' + n], paleta: de ? N['paleta' + n] : null, x: k.x * s, z: -F[0], y: F[1], p: new V3(), de0: new V3(), apoya: true, q: .5, kv: 0, w: 1, cana: 0, fk: [0, 0, 0, 0], ang: [0, 0, 0, 0], doble: 0, tAcom: 0, solo: null, error: 0 }; });
    for (const l of this.L) this.aMundo(_p.set(l.x, l.y, l.z), l.p);
    const pe = (n, o) => new Pendulo(N[n], o); this.pend = { cuerda1: pe('cuerda1', { w: 5, z: .16, lim: 20 }), cuerda2: pe('cuerda2', { w: 7.5, z: .13, lim: 45 }), placa: pe('placa', { w: 13, z: .07, lim: 30 }), tapaBotiquin: pe('tapaBotiquin', { w: 11, z: .12, lim: 12, peso: 0, empuja: .06 }), manta: pe('manta', { w: 6, z: .2, lim: 40, peso: 0, empuja: .05 }) }; this.velMundo = v => v.copy(this.vm); this.vm = new V3(); this.pose(0);
  }
  aMundo(l, v = new V3(), yaw = this.yaw, P = this.P) { const s = sin(yaw), c = cos(yaw), x = l.x, z = l.z; return v.set(P.x + x * c + z * s, P.y + l.y, P.z - x * s + z * c); }
  // ---- qué le queda
  pata(n) { return this.util('pata' + n); }
  get manos() { return this.pata('DD') + this.pata('DI'); }
  get pies() { return this.pata('TD') + this.pata('TI'); }
  get arrastra() { return this.manos + this.pies < 3; }
  get enSuelo() { return this.est === 'caido' || this.est === 'muerto'; }
  get oido() { return { D: this.grado('orejaD') < 2, I: this.grado('orejaI') < 2 }; }

  // ================================================ órdenes
  /** va hasta p (o en esa dirección) a la velocidad que le digas; la marcha la elige ella */
  ir(p, v = 1.1, modo = null) { this.destino = p ? p.clone() : null; this.vObj = p ? v : 0; this.modo = modo; if (this.ocupada) this.sigue = null; else if (this.est !== 'libre') this.estar('libre'); }
  parar() { this.destino = null; this.vObj = 0; }
  get ocupada() { return ['salto', 'caido', 'levanta', 'muerto', 'frena'].includes(this.est); }
  hacer(e, op = {}) { if (!this.vivo || this.ocupada || this.arrastra && !['escucha'].includes(e)) return false; this.estar(e); this.op = op; this.hecho = {}; if (e !== 'olisquea') { this.destino = null; this.vObj = 0; } return true; }
  olisquear(t = 3) { return this.hacer('olisquea', { t }); }
  rascarse() { return this.hacer('rasca'); }
  sentarse(t = 4) { return this.hacer('sienta', { t }); }
  sacudirse() { return this.hacer('sacude'); }
  /** se congela a media zancada, con una mano en el aire, y busca con las orejas */
  escuchar(t = 3.2) { if (!this.hacer('escucha', { t })) return false; this.vel = 0; this.girando = 0; this.hielo = null; this.lat.set(0, 0, 0); this.tOrejas = .12; for (const l of this.L) l.quieta = l.apoya ? 0 : 1; const m = this.L.filter(l => l.de && this.pata(l.n)), a = m.find(l => !l.apoya) || m[1] || m[0]; if (a && this.manos === 2 && this.L.every(l => l === a || l.apoya || l.kv > .5)) { a.quieta = 2; a.apoya = false; } this.suceso('calla', this.P, 1); return true; }
  frenar() { if (this.ocupada || this.vel < 2.5) { this.parar(); return false; } this.estar('frena'); this.destino = null; this.vObj = 0; this.v0 = this.vel; this.suceso('frenazo', this.P, C(this.vel / 6.5, .3, 1)); return true; }
  /** salta hacia p: 0,35 s de encogerse, 0,3 de orejas atrás, y vuelo */
  saltar(p) { if (!this.hacer('salto', {})) return false; const d = _p.copy(p).sub(this.P).setY(0), cojo = this.manos + this.pies < 4; this.op.d = C(d.length(), .8, cojo ? 1.9 : 3.5); this.op.yaw = Math.atan2(d.x, d.z); this.op.T = .3 + .25 * this.op.d / 3.5; this.suceso('patina', this.P, .6); return true; }
  /** oye algo en p. fuerza 1 = un paso normal (9 m) */
  oir(p, fuerza = 1) {
    const d = p.distanceTo(this.P), { D, I } = this.oido; if (!this.vivo || d > 9 * fuerza) return false; let a = ang(Math.atan2(p.x - this.P.x, p.z - this.P.z) - this.yaw); if (!D && !I) return false; if (!D || !I) a += (I ? 1 : -1) * (.75 + .25 * sin(this.t * 3)); this.oye = { a: this.yaw + a, d, t: this.t, p: p.clone() }; this.tOrejas = Math.min(this.tOrejas, .12); return true;
  }

  // ================================================ daño
  encajar(z, p, dir, d, op) {
    const f = C(d / 25, .25, 1.6) * (op.tipo === 'bala' ? .7 : 1) * (op.empuje == null ? 1 : .5 + op.empuje), s = sin(this.yaw), c = cos(this.yaw), la = dir.x * c - dir.z * s, fr = dir.x * s + dir.z * c, E = this.E; this.dolor = Math.max(this.dolor, .35 * f); E.lomoZ.v -= la * 5 * f; E.lomoX.v += fr * 3 * f; E.pechoY.v += (z.startsWith('oreja') ? 3 : 1) * la * 4 * f; E.cuelloZ.v -= la * 9 * f; E.cuelloX.v += fr * 7 * f + (dir.y < -.3 ? 5 * f : 0); E.alto.v -= .5 * f; this.lat.x += dir.x * f * 1.1; this.lat.z += dir.z * f * 1.1; if (z.startsWith('oreja')) this.O[z].z += la * .5 * f;
    if (this.est === 'escucha' || this.est === 'rasca' || this.est === 'sienta' || this.est === 'olisquea') this.estar('libre'); if (!this.vivo || op.tipo === 'bala') return; if (this.est === 'salto' && this.op.vuela && (dir.y > .2 || op.bloqueo)) this.tumbar(dir, 1.2); else if (!this.ocupada && abs(la) * f > (op.carga ? .55 : 1.25)) this.tumbar(dir);
  }
  empeora(z, g, p, dir, op) {
    const N = this.N, lado = z.slice(-1), s = lado === 'D' ? -1 : 1; this.suceso(['', 'abolla', 'dobla', 'cuelga', 'arranca'][g], p, .4 + g * .15, { z }); if (g > 1) this.chispas(p, dir.clone().negate(), 14 + g * 10, 1);
    if (z.startsWith('oreja')) { const S = z.slice(5); if (g === 1) this.forma(z, 'abollada', 1); if (g === 2) { this.forma(z, 'doblada', 1); this.forma(z, 'abollada', .4); } if (g === 3) { this.hay('munonOreja' + S); this.hay('corteOreja' + S); this.pend[z] = new Pendulo(N[z], { w: 6, z: .12, lim: 80 }); this.colgar(z, .03); } if (g === 4) { delete this.pend[z]; this.hay('munonOreja' + S); this.hay('corteOreja' + S); const r = this.soltar(z, dir, { fuerza: 2.2, clase: 'oreja' }); if (r) this.tiembla(r); if (this.grado(z === 'orejaD' ? 'orejaI' : 'orejaD') === 4) this.suceso('sorda', this.P); } }
    else if (z.startsWith('pata')) {
      const n = z.slice(4), l = this.L.find(q => q.n === n), k = (l.de ? 'Codo' : 'Rodilla') + n, nudo = (l.de ? 'codo' : 'rodilla') + n, cast = Object.entries(this.castigo).filter(([a]) => a.endsWith(n)).sort((a, b) => b[1] - a[1])[0]?.[0] || nudo; if (g === 1) { this.forma(N[cast]?.children.some(x => x.isMesh && x.morphTargetDictionary) ? cast : nudo, 'abollada', 1); }
      if (g === 2) { this.forma(nudo, 'abollada', 1); l.doble = s * rnd(15, 23) * G; this.E.alto.v -= .8; }
      if (g === 3) { l.doble = 0; this.hay('munon' + k); this.hay('corte' + k); this.pend[z] = new Pendulo(N[nudo], { w: 7, z: .1, lim: 75 }); this.colgar(nudo, .03); this.pierde(l); }
      if (g === 4) { delete this.pend[z]; this.hay('munon' + k); this.hay('corte' + k); const r = this.soltar(nudo, dir, { fuerza: 2.4, clase: 'pata' }); if (r) this.patea(r, l, N[(l.de ? 'muneca' : 'corvejon') + n]); this.pierde(l); }
    } else if (z === 'bateria') {
      if (g <= 2) this.forma('bateria', 'abollada', g / 2); if (g === 3) { this.hay('munonBateria'); this.pend.bateria = new Pendulo(N.bateria, { w: 7.5, z: .1, lim: 50 }); this.colgar('bateria', .14); } if (g === 4) { delete this.pend.bateria; this.hay('munonBateria'); this.soltar('bateria', dir, { fuerza: 1.6, clase: 'bateria' }); this.chispas(p, dir.clone().negate(), 60, 1.4, 0x9fd0ff); this.apagar(dir, 'bateria'); }
    }
  }
  colgar(n, baja) { const o = this.N[n]; o.position.y = this.R[n].y - baja; }
  pierde(l) { if (l.w === 0 && l.perdida) return; l.perdida = true; l.apoya = false; this.E.alto.v -= 1.4; this.E.lomoZ.v -= l.s * 3; this.E[l.de ? 'cuelloX' : 'grupaX'].v += 6; if (!this.ocupada && this.vel > 3) this.tumbar(_p.set(cos(this.yaw) * l.s, 0, -sin(this.yaw) * l.s).clone(), .7); else if (this.est !== 'salto' && !this.ocupada) this.estar('libre'); this.tCorrige = .5; }
  /** lo arrancado sigue un rato por su cuenta: la oreja busca; la pata da zancadas */
  tiembla(r) { const o = r.o; let t = 0; r.viva = dt => { if ((t += dt) > 5) return; if (r.dormido && Math.random() < dt * 1.6 * (1 - t / 5)) { r.W.set(rnd(-2, 2), rnd(-5, 5), rnd(-2, 2)); r.V.y = .35; r.quieto = 0; this.suceso('oreja', o.position, .2); } }; }
  patea(r, l, m) { let t = 0; r.viva = dt => { if ((t += dt) > 4.5 || !m) return; const k = 1 - t / 4.5; m.rotation.x = (.45 + .45 * sin(t * PI2 / (.36 + t * .2))) * k * (l.de ? 1 : .6); if (r.dormido && k > .3) { r.quieto = 0; r.W.y += rnd(-2, 2) * k; } }; }
  /** al suelo de lado. dir: hacia dónde cae */
  tumbar(dir, k = 1) { if (!this.vivo && this.est === 'muerto') return; const la = dir.x * cos(this.yaw) - dir.z * sin(this.yaw); this.lado = sg(la) || 1; if (this.est === 'salto' && this.op.vuela) this.vy -= 9.81 * (this.te - .65); this.estar('caido'); this.vTumbo = 2.6 * k; this.tSuelo = rnd(.9, 1.3) * (this.lado > 0 ? 1.25 : 1); this.lat.addScaledVector(_q.copy(dir).setY(0), 1.4 * k); if (this.y0 > .02) this.vy = Math.min(this.vy, 0); this.vel *= .6; this.parar(); this.suceso('cae', this.P, k); }
  apagar(dir, como = 'cuerpo') { if (this.muerta) return; const aire = this.y0 > .05; this.muerta = true; this.hp.cuerpo = 0; this.tumbar(dir, aire ? .8 : 1); this.est = 'muerto'; this.te = 0; this.cicloFin = 0; this.vFin = aire ? 5 : 0; this.como = como; this.suceso('apaga', this.P, 1, { como }); }

  // ================================================ cada fotograma
  paso(dt, J = null) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt; this.te += dt; this.dolor = Math.max(0, this.dolor - dt); if (J?.ruido && J.pos) this.oir(J.pos, J.ruido); if (this.cerebro && this.vivo) this.cerebro(dt, J, this);
    const o = this.o = { lomoX: 0, lomoY: 0, lomoZ: 0, pechoX: 0, pechoY: 0, pechoZ: 0, grupaX: 0, grupaY: 0, cuelloX: 0, cuelloY: 0, cuelloZ: 0, alto: 0, colaX: 0, colaY: 0, moD: 0, moI: 0, orejas: 0, duro: 1 }; const antes = this.P.clone(), X = this.X; for (const k in X) X[k] *= Math.exp(-22 * dt); const e = this.est;
    if (e === 'escucha') this.escuchando(dt, o); else if (e === 'salto') this.saltando(dt, o); else if (e === 'caido' || e === 'muerto') this.tumbado(dt, o); else if (e === 'levanta') this.levantando(dt, o); else if (this.arrastra) this.arrastrando(dt, o); else { if (e === 'frena') this.frenando(dt, o); else if (e !== 'libre') this.gestos(dt, o); this.andar(dt, o); }
    const f = Math.exp(-7 * dt); if (abs(this.lat.x) + abs(this.lat.z) > .01) { const n = this.mueve(this.lat.x * dt, this.lat.z * dt, .24, [.1, .8]); if (n && this.est === 'caido') this.suceso('choca', this.P, .6); } this.lat.multiplyScalar(this.est === 'caido' || this.est === 'muerto' ? Math.exp(-3.4 * dt) : f);
    this.vm.set((this.P.x - antes.x) / dt, 0, (this.P.z - antes.z) / dt); this.orejas(dt, o); this.muelles(dt, o); this.pose(dt); for (const k in this.pend) { const q = this.pend[k]; q.paso(dt); if (k === 'placa' && q.tope > 2.2 && !(this.t - q.ult < .13)) q.ult = this.t, this.suceso('chapa', q.p, Math.min(1, q.tope / 6)); if (k === 'tapaBotiquin' && q.tope > 1.6 && !(this.t - q.ult < .13)) q.ult = this.t, this.suceso('botiquin', q.p, Math.min(1, q.tope / 5)); if (k === 'bateria' && q.p.y < .3 && this.vm.lengthSq() > .5 && Math.random() < dt * 14) { this.chispas(q.p, Y, 8, .6); this.suceso('roza', q.p, .4); } }
    this.suelo(); this.pasoRestos(dt);
  }
  muelles(dt, o) {
    const m = Math.ceil(dt * 120), h = dt / m, E = this.E; for (const k in E) { const g = k === 'alto' ? 1 : G, w = (k === 'alto' ? 17 : k.startsWith('cuello') ? 15 : k.startsWith('cola') ? 13.8 : 19) * o.duro, z = k.startsWith('cola') ? .3 : .72, e = E[k], T = o[k] * g; for (let i = 0; i < m; i++) { e.v += ((T - e.x) * w * w - 2 * z * w * e.v) * h; e.x += e.v * h; } }
  }
  rumbo(dt, o, kv = 1) {
    // el giro entra por las orejas, baja al cuello, luego al pecho y al final giran los pies
    let e = 0; if (this.destino) { const dx = this.destino.x - this.P.x, dz = this.destino.z - this.P.z, d = hyp(dx, dz); if (d < Math.max(.12, this.vel * .12)) { this.destino = null; this.vObj = 0; this.suceso('llega', this.P, .1); } else e = ang(Math.atan2(dx, dz) - this.yaw); } else if (this.mira) { e = ang(Math.atan2(this.mira.x - this.P.x, this.mira.z - this.P.z) - this.yaw); if (abs(e) < .35 && this.vel < .1) { this.cu = am(this.cu || 0, e, 9, dt); e = 0; this.fijo = true; } }
    this.pide = e; const rapido = C(this.vel / 6.5, 0, 1); if (!this.fijo) this.cu = am(this.cu || 0, C(e, -.7, .7), 8, dt); this.fijo = false; this.pe = am(this.pe || 0, C(this.cu * .45, -.21, .21), 7, dt); this.gi = am(this.gi || 0, e, 5, dt);
    const max = L(...Podenco.AJ.gira, rapido), w = abs(e) < .02 && abs(this.gi) < .04 ? 0 : C(this.gi * 5.5, -max, max) * kv; this.girando = am(this.girando, w, 14, dt); this.yaw = ang(this.yaw + this.girando * dt); o.cuelloY += this.cu * .75 / G; o.pechoY += this.pe / G + this.girando * 1.6; o.grupaY -= this.girando * 2.6; o.lomoZ -= C(this.vel * this.girando / 9.81, -.4, .4) * .62 / G; o.colaY -= this.girando * 9; return e;
  }
  andar(dt, o) {
    const cojas = PATAS.filter(n => !this.pata(n)), coja = cojas[0] && this.L.find(l => l.n === cojas[0]), dob = this.L.filter(l => l.doble && this.pata(l.n)), Lm = coja ? Podenco.AJ.tres : dob.length ? 5 : 9; const e = this.rumbo(dt, o, this.est === 'frena' ? .25 : 1); if (coja) this.yaw += coja.s * C(this.vel / 4.5, 0, 1) * .16 * dt * -1;      // se abre hacia el hueco en las curvas
    let v = Math.min(this.vObj, Lm, this.tope); if (this.destino) { const d = hyp(this.destino.x - this.P.x, this.destino.z - this.P.z); v *= abs(e) > 1.7 ? .12 : abs(e) > .8 ? .45 : 1; v = Math.min(v, .35 + Math.sqrt(2 * 6 * Math.max(0, d - .05))); } if (this.est === 'frena') v = 0;
    this.vel += C(v - this.vel, -Podenco.AJ.frena * dt, Podenco.AJ.acelera * dt * (this.vel < 1 ? .55 : 1)); if (this.vel < .02 && !v) this.vel = 0; const u = this.vel, n = this.mueve(sin(this.yaw) * u * dt, cos(this.yaw) * u * dt, .26, [.1, .8]); if (n && u > 2 && n.dot(this.frente(_q)) < -.6) { this.suceso('choca', this.P, u / 6.5); this.vel *= .2; this.E.cuelloX.v += 6; this.E.lomoX.v -= 3; }
    // elegir marcha con margen, para que no dude en la frontera
    let m = this.marcha; const S = { acecho: [0, .85], paso: [this.modo === 'acecho' ? 1.4 : .7, 1.9], trote: [1.6, 4.6], galope: [3.9, 99] }; if (coja) m = coja.de ? 'tresD' : 'tresT'; else { if (!S[m]) m = 'trote'; const r = Object.keys(S); let i = r.indexOf(m); while (i < 3 && u > S[r[i]][1]) i++; while (i > 0 && u < S[r[i]][0]) i--; m = r[i]; if (m === 'acecho' && this.modo !== 'acecho' && u > .3) m = 'paso'; if (m === 'paso' && this.modo === 'acecho' && u < 1.3) m = 'acecho'; } this.marcha = m;
    const g = MARCHAS[m], K = 1 - Math.exp(-9 * dt), Q = this.M ||= { ...structuredClone(g) }; for (const k of ['T', 'd', 'alto', 'orejas', 'v']) Q[k] += (g[k] - Q[k]) * K; for (const k of ['h', 'pe', 'gr', 'bota']) for (let i = 0; i < g[k].length; i++) Q[k][i] += (k === 'bota' && i === 1 ? (g[k][i] - Q[k][i]) : (g[k][i] - Q[k][i]) * K); for (const p of PATAS) Q.f[p] += ang((g.f[p] - Q.f[p]) * PI2) / PI2 * K;
    const quieta = u < .06, gT = .62 / Math.max(.01, abs(this.girando) * Q.d), T = quieta ? Q.T : Math.min(gT, Q.T * C(Math.sqrt(Q.v / u), .72, 2.1)), mueve = C(u / .5, 0, 1); if (!quieta) this.fase = (this.fase + dt / T) % 1; const on = a => a[0] * cos(PI2 * (this.fase - a[1])) * mueve;
    const X = this.X; X.pechoX = on(Q.pe); X.grupaX = on(Q.gr); X.cuelloX = -.8 * on(Q.pe); X.colaX = -.5 * on(Q.gr); X.lomoZ = 0; X.alto = -Q.bota[0] * cos(PI2 * (this.fase * Q.bota[1] - Q.bota[2])) * mueve; o.colaX += this.est === 'libre' ? 4 * (1 - mueve) : 0; o.orejas += Q.orejas * mueve; o.alto += (this.modo === 'acecho' ? -.09 : Q.alto * mueve - .012); if (this.modo === 'acecho') { o.cuelloX += 16; o.lomoX += 2; }
    if (quieta && this.est === 'libre') { o.alto += .004 * sin(this.t * 2.1); }
    this.cojera(dt, o, coja, dob, Q, mueve);
    for (const l of this.L) { l.w = am(l.w, l.perdida ? 0 : l.solo ? 1 - l.solo : 1, 12, dt); if (l.perdida) { this.cuelgaMuslo(l, dt); continue; } if (l.solo) { l.apoya = false; continue; } this.pisa(l, dt, quieta, T, Q); }
  }
  /** lo que cambia al andar cuando una pata falla: baja la cabeza al apoyar en la buena, la mala apenas toca y cada poco se le va el cuerpo y corrige */
  cojera(dt, o, coja, dob, Q, mueve) {
    const X = this.X;
    if (dob.length) for (const l of dob) { const u = (this.fase - Q.f[l.n] + 1) % 1, a = Math.exp(-(((u + .5) % 1 - .5 - .04) ** 2) / .012) * mueve, b = Math.exp(-(((u + 1 - .5) % 1 - .04) ** 2) / .02) * mueve; X.cuelloX += l.de ? -13 * a + 9 * b : 4 * b; X.alto += .02 * a - .035 * b; X.lomoZ += l.s * 3 * b; o.lomoZ += l.s * 3.5; X.grupaX += l.de ? 0 : 5 * b; if (this.vel < .06) o.lomoZ += l.s * 1.5; }
    if (!coja) { this.corrige = 0; return; } const u = (this.fase + .02) % 1, ap = Math.exp(-((u - .14) ** 2) / .012) * mueve; o.lomoZ -= coja.s * 6 * (coja.de ? 1 : .8); X.lomoZ -= coja.s * 2 * ap; if (coja.de) { X.cuelloX += 10 * ap; X.alto -= .03 * ap; o.pechoY += coja.s * 3; } else { X.alto += .012 - .05 * ap; X.grupaX += 7 * ap; o.pechoX += 2; }
    if ((this.tCorrige -= dt) < 0) { this.tCorrige = rnd(1.5, 3) / (.5 + mueve); this.corrige = .42; this.suceso('tropieza', this.P, .5); this.lat.x -= cos(this.yaw) * -coja.s * .35; this.lat.z += sin(this.yaw) * -coja.s * .35; } if (this.corrige > 0) { this.corrige -= dt; const k = sin(Math.PI * C(1 - this.corrige / .42, 0, 1)); o.lomoZ -= coja.s * 12 * k; o.alto -= .055 * k; o.cuelloZ += coja.s * 16 * k; o.cuelloX -= 9 * k; o.colaY += coja.s * -18 * k; }
  }
  /** dónde caerá el pie: bajo su cadera a mitad del apoyo que viene, contando con lo que gira */
  previsto(l, s, v) { let x = l.x, z = l.z; const otra = this.L.find(q => q !== l && q.de === l.de); if (otra.perdida) x -= l.s * .06 + l.s * .035 * C(this.vel / 4, 0, 1); if (l.doble) x += l.s * .03; const y2 = this.yaw + this.girando * s, ym = this.yaw + this.girando * s * .5; _q.set(this.P.x + (sin(ym) * this.vel + this.lat.x * .4) * s, this.P.y, this.P.z + (cos(ym) * this.vel + this.lat.z * .4) * s); return this.aMundo(_p.set(x, l.y, z), v, y2, _q); }
  posa(l, v, dt = 0) { l.apoya = true; l.kv = 0; const c = l.p.y; l.p.y = this.P.y + l.y; if (v > .02) this.suceso('una', l.p, C(.22 + v * .13, .1, 1) * (l.doble ? .55 : 1), { pata: l.n, arrastre: l.doble ? 1 : 0 }); }
  pisa(l, dt, quieta, T, Q) {
    const d = l.doble ? Math.min(Q.d, .1 / T) : Q.d, h = Q.h[l.de ? 0 : 1] * (l.doble ? .55 : 1), [a, b, c] = l.de ? [-10, 34, 38] : [-14, 40, 16];
    if (quieta) {      // de pie: si el pie se ha quedado lejos de su sitio, lo recoloca; de uno en uno
      if (l.apoya) { this.previsto(l, .13, _r); const e = hyp(_r.x - l.p.x, _r.z - l.p.z); l.q = am(l.q, .32, 10, dt); if (e > (abs(this.girando) > .5 ? .055 : .035) && !this.L.some(q => q !== l && !q.apoya && !q.perdida && !q.solo && (q.n[0] === l.n[0] || q.n[1] === l.n[1])) || l.error > .975) { l.apoya = false; l.kv = 0; l.de0.copy(l.p); } }
      if (!l.apoya) { l.kv += dt / .14; this.previsto(l, .02 + .12 * (1 - Math.min(1, l.kv)), _r); const k = Math.min(1, l.kv); l.p.lerpVectors(l.de0, _r, su(k)); l.p.y = this.P.y + l.y + (l.de0.y - this.P.y - l.y) * (1 - k) + .05 * sin(Math.PI * k); l.q = am(l.q, .32, 10, dt); l.cana = (a + b * l.q + c * .8 * sin(Math.PI * k)) * G; if (k >= 1) this.posa(l, .6); } else l.cana = (a + b * l.q) * G; return;
    }
    const u = (this.fase - Q.f[l.n] + 2) % 1, tocada = this.L.some(q => q.perdida || q.doble), va = tocada ? Math.max(0, l.error - (l.errA ?? l.error)) : 0; l.errA = l.error;
    if (l.apoya && l.error + va > .985 && l.q > .3) { l.apoya = false; l.de0.copy(l.p); l.kv = .02; l.q0 = 1; }      // no llega más: suelta antes que estirarse
    if (u < d) { if (!l.apoya) { this.previsto(l, d * T * .5, _r); if (hyp(_r.x - l.p.x, _r.z - l.p.z) > .16 && l.kv < .9) { this.vuela(l, .5, d * T * .5, h, [a, b, c]); l.kv = Math.min(1, l.kv + dt / (T * .25)); return; } if (tocada && u < d * .6 && l.error > .97) { l.p.copy(_r); l.p.y = this.P.y + l.y + .012; l.kv = 1; l.cana = a * G; return; } this.posa(l, this.vel); } l.q = u / d; l.cana = (a + b * l.q) * G; }
    else { if (l.apoya) { l.apoya = false; l.de0.copy(l.p); l.kv = 0; l.q0 = 1; } l.kv = Math.max(l.kv, (u - d) / (1 - d)); this.vuela(l, l.kv, (1 - u) * T + d * T * .5, h, [a, b, c]); }
  }
  vuela(l, k, s, h, [a, b, c]) { this.previsto(l, s, _r); l.p.lerpVectors(l.de0, _r, su(k)); const sube = sin(Math.PI * k); l.p.y = this.P.y + l.y + (l.de0.y - this.P.y - l.y) * (1 - su(k)) + h * sube; l.q = 1 - su(k); l.cana = (a + b * l.q + c * sube) * G; }
  /** el muñón sigue queriendo andar */
  cuelgaMuslo(l, dt) { const u = PI2 * (this.fase - (this.M?.f[l.n] || 0)), k = C(this.vel / 2, .15, 1); l.fk[0] = l.de ? -16 + 20 * k * cos(u) : 14 + 18 * k * cos(u); l.fk[1] = l.de ? -30 - 25 * k * sin(u) : 25 + 18 * k * sin(u); l.fk[2] = l.de ? 25 : -8; l.fk[3] = 0; l.q = .3; }

  // ================================================ gestos
  gestos(dt, o) {
    const e = this.est, t = this.te, en = (n, x) => t > x && !this.hecho[n] && (this.hecho[n] = true), T = this.op.t || 3, fin = () => { for (const l of this.L) if (l.solo) { l.solo = 0; l.apoya = false; l.kv = 0; l.de0.copy(l.p); } this.estar('libre'); };
    if (e === 'olisquea') { const k = su(t / .35) * su((T - t) / .3), r = Math.floor(t / .62), q = t % .62; o.pechoX += 9 * k; o.lomoX += 7 * k; o.alto -= .1 * k; o.cuelloX += (44 + 3.5 * sin(t * 38) * (q < .3 ? 1 : .15)) * k; o.cuelloY += (24 * sin(t * 1.9) + (r % 2 ? 6 : -6)) * k; o.orejas -= 10 * k; if (q < dt) this.suceso('olfatea', this.N.cuello.getWorldPosition(_p), .6, { sube: r % 2 }); if (this.vel < .1) o.colaY += 10 * sin(t * 5) * k; if (t > T) fin(); }
    else if (e === 'sacude') { const k = sin(Math.PI * C(t / .62, 0, 1)); o.cuelloZ += 22 * sin(t * PI2 * 6) * k; o.pechoZ += 5 * sin(t * PI2 * 6 - .7) * k; o.lomoZ += 4 * sin(t * PI2 * 6 - 1.4) * k; o.colaY += 16 * sin(t * PI2 * 6 - 2.2) * k; o.duro = 1.8; if (en('s', .05)) this.suceso('sacude', this.P, .7); if (t > .7) fin(); }
    else if (e === 'sienta' || e === 'rasca') {
      const dur = e === 'rasca' ? 3.6 : T, k = su(t / .45) * su((dur - t) / .4); o.lomoX -= 27 * k; o.alto -= .165 * k; o.grupaX -= 7 * k; o.pechoX += 5 * k; o.cuelloX += 17 * k; o.colaX += 22 * k; for (const l of this.L) if (!l.de) l.sienta = k;
      if (e === 'rasca') { const l = this.L.find(q => q.n === (this.op.pata ||= this.pata('TD') ? 'TD' : 'TI')), r = su((t - .55) / .2) * su((2.1 - t) / .16), w = t * PI2 * 5; l.solo = r; l.fk[0] = -74 + 5 * cos(w); l.fk[1] = -6 + 9 * sin(w); l.fk[2] = 20 + 9 * sin(w + .9); l.fk[3] = -24; o.cuelloZ += l.s * -20 * r; o.cuelloY += l.s * 27 * r; o.cuelloX += (6 + 3 * cos(w)) * r; o.lomoZ += l.s * 5 * r; o.pechoZ += l.s * (5 + 1.5 * cos(w)) * r; if (r > .7 && t % .2 < dt) this.suceso('rasca', this.N.cuello.getWorldPosition(_p), .4); if (t > 2.1 && t < 3) { o.cuelloX -= 10; this.tOrejas = 1; } }
      if (t > dur) fin();
    }
    if (this.est === 'libre') for (const l of this.L) l.sienta = 0;
  }
  /** parado en seco. Nada respira: solo las orejas */
  escuchando(dt, o) {
    const E = this.E, k = this.te; if (!this.hielo) this.hielo = Object.fromEntries(Object.keys(E).map(q => [q, E[q].x / (q === 'alto' ? 1 : G)])); for (const q in this.hielo) { o[q] = this.hielo[q]; E[q].v *= Math.exp(-30 * dt); } const s = su((k - .1) / .5); o.alto = L(o.alto, -.012, s * .7); o.pechoX = L(o.pechoX, 3, s); o.cuelloX = L(o.cuelloX, 9, s); o.lomoZ *= 1 - s; o.lomoX *= 1 - s; o.grupaX *= 1 - s; o.colaX = L(o.colaX, 6, s); this.vel = this.girando = 0;
    if (this.oye && this.t - this.oye.t < 2.5 && k > .35) { const a = C(ang(this.oye.a - this.yaw), -.7, .7); this.cu = am(this.cu || 0, a, 12, dt); o.cuelloY = this.cu / G; }
    for (const l of this.L) { l.w = am(l.w, l.perdida ? 0 : 1, 14, dt); if (l.perdida) { this.cuelgaMuslo(l, 0); continue; } if (l.quieta === 2) { this.previsto(l, 0, _r); _r.y = this.P.y + .15; _r.addScaledVector(this.frente(_q), .07); l.p.lerp(_r, 1 - Math.exp(-16 * dt)); l.cana = am(l.cana, 40 * G, 12, dt); } else if (!l.apoya) { l.p.y = am(l.p.y, this.P.y + l.y, 26, dt); l.cana = am(l.cana, 0, 12, dt); if (l.p.y < this.P.y + l.y + .003) this.posa(l, .1); } }
    if (k > this.op.t) { this.hielo = null; for (const l of this.L) if (l.quieta) { l.quieta = 0; l.de0.copy(l.p); l.kv = .3; } this.estar('libre'); }
  }
  frenando(dt, o) {
    const k = C(this.vel / Math.max(1, this.v0), 0, 1), f = su(this.te / .09) * su(k * 2.2); o.lomoX -= 13 * f; o.alto -= .13 * f; o.cuelloX += 20 * f - 8 * (1 - f); o.grupaX -= 12 * f; o.colaX -= 22 * f; o.orejas += 26 * f; this.derrape = f;
    if (this.vel > .8 && Math.random() < dt * 30) { const l = this.L[Math.random() * 4 | 0]; if (l.apoya && !l.perdida) { this.chispas(l.p, _q.set(0, 1, 0).addScaledVector(this.frente(_r), .8), 5, .5); if (Math.random() < .4) this.suceso('patina', l.p, k * .5); } }
    if (this.vel < .1 && this.te > .15) { this.derrape = 0; this.E.lomoX.v += 1.1; this.estar('libre'); }
  }
  /** encogerse, orejas atrás, vuelo y aterrizar: manos, 80 ms, pies */
  saltando(dt, o) {
    const t = this.te, q = this.op, T = q.T, t0 = .65, f = t - t0, cojo = this.manos + this.pies < 4; this.vel = am(this.vel, 0, 12, dt); const fr = this.frente(_q).clone(); if (t < t0) { this.yaw = ang(this.yaw + C(ang(q.yaw - this.yaw), -6 * dt, 6 * dt)); const e = su(t / .32), a = su((t - .35) / .1), s = su((t - .55) / .1); o.alto -= .21 * e - .19 * s; o.lomoX += 5 * e - 20 * s; o.grupaX += 9 * e * (1 - s); o.cuelloX -= 12 * e - 6 * s; o.orejas -= 4 * e + 34 * a; o.colaX -= 16 * e; o.duro = 1 + .6 * s;
      if (t < .35) { const n = Math.floor(t / .085); if (n !== q.n) { q.n = n; const l = this.L.filter(l => !l.de && !l.perdida)[n % 2 ? 0 : 1] || this.L.find(l => !l.de && !l.perdida); if (l) { this.chispas(l.p, _p.copy(fr).negate().setY(.5), 6, .5); this.suceso('patina', l.p, .5); l.patina = .05; } } } if (t > .35 && !q.aviso) { q.aviso = true; this.suceso('aviso', this.P, 1); }
      for (const l of this.L) { l.w = am(l.w, l.perdida ? 0 : 1, 14, dt); if (l.perdida) { this.cuelgaMuslo(l, dt); continue; } if (l.patina > 0) l.patina = Math.max(0, l.patina - dt * .6); this.previsto(l, 0, _r); if (!l.apoya) { l.p.lerp(_r, 1 - Math.exp(-22 * dt)); if (hyp(l.p.x - _r.x, l.p.z - _r.z) < .03) { l.p.y = this.P.y + l.y; l.apoya = true; } } if (!l.de) l.p.addScaledVector(fr, -Math.sign(l.patina || 0) * dt * .5); if (l.de && s > .1) { l.apoya = false; l.w = 1 - s * .9; this.fkSalto(l, 1); } l.cana = (l.de ? 4 : 6 + 20 * s) * G; } return; }
    if (!q.vuela) { q.vuela = true; this.vy = 9.81 * T / 2; this.y0 = .001; this.vSalto = q.d / T; this.suceso('salta', this.P, 1); } o.duro = 1.35;
    if (f < T) { const u = f / T, n = this.mueve(fr.x * this.vSalto * dt, fr.z * this.vSalto * dt, .28, [.2 + this.y0, .8 + this.y0]); if (n && !q.choco) { q.choco = true; this.vSalto = 0; this.suceso('choca', this.P, 1); this.tumbar(n, 1); return; } this.y0 = Math.max(0, this.vy * f - 4.905 * f * f); const a = su(u / .3), b = su((u - .5) / .5); o.lomoX = SALTO.lomo * a + 33 * b; o.pechoX = SALTO.pecho * a + 4 * b; o.grupaX = SALTO.grupa * a - 22 * b; o.cuelloX = SALTO.cuello * a - 26 * b; o.orejas = SALTO.orejas * (1 - .4 * b); o.colaX = SALTO.cola + 34 * b; o.moD = 28 * a * (1 - b * .4); o.moI = -o.moD;
      for (const l of this.L) { if (l.perdida) { l.w = 0; this.cuelgaMuslo(l, dt); continue; } l.apoya = false; l.w = am(l.w, 0, l.de ? 30 : 16, dt); this.fkSalto(l, a, b); } return; }
    // en el suelo
    if (!q.pisa) { q.pisa = true; this.y0 = 0; this.vy = 0; for (const l of this.L) if (!l.perdida) { l.w = 1; l.kv = 0; l.de0.copy(l.p); l.apoya = false; } this.E.alto.v -= 2.1; this.E.lomoX.v += 1.6; this.E.cuelloX.v += 5; this.suceso('aterriza', this.P, 1); this.vel = this.vSalto * (cojo ? .7 : .62); if (cojo && Math.random() < .3) { this.tumbar(this.frente().multiplyScalar(.3).add(_p.set(cos(this.yaw), 0, -sin(this.yaw)).multiplyScalar(this.L.find(l => l.perdida).s)), .7); return; } }
    const g = f - T, k = 1 - su(g / .34); this.vel = am(this.vel, 0, 7, dt); this.mueve(fr.x * this.vel * dt, fr.z * this.vel * dt, .26); o.alto -= .13 * k; o.lomoX += 9 * k * (1 - su((g - .07) / .12)); o.grupaX -= 10 * k; o.cuelloX -= 8 * k; o.orejas += 12 * k; o.moD = 20 * k; o.moI = -20 * k; if (g < .3 && Math.random() < dt * 40) this.chispas(this.L[1].p, Y, 4, .4);
    for (const l of this.L) { if (l.perdida) { l.w = 0; this.cuelgaMuslo(l, dt); continue; } if (!l.apoya) { l.kv += dt / (l.de ? .035 : .1); this.previsto(l, l.de ? .1 : .06, _r); const w = Math.min(1, l.kv); l.p.lerpVectors(l.de0, _r, su(w)); l.p.y = L(l.de0.y, this.P.y + l.y, w); if (w >= 1) this.posa(l, l.de ? 5 : 4); } else l.p.addScaledVector(fr, this.vel * dt); l.cana = am(l.cana, (l.de ? -6 : 4) * G, 20, dt); } if (g > .42) { this.vel = Math.min(this.vel, .8); this.estar('libre'); }
  }
  fkSalto(l, a, b = 0) { const S = SALTO[l.n], R = l.de ? [-20, -4, 20, 0] : [-22, 26, -4, -6]; for (let i = 0; i < 4; i++) l.fk[i] = L((S[i] || 0) * a, R[i], b); l.q = .25; }

  // ================================================ en el suelo
  /** con dos patas o menos no se levanta: repta. Cada tirón, un pie clavado y el cuerpo que llega detrás */
  arrastrando(dt, o) {
    const { manos: m, pies: p } = this, viva = this.L.filter(l => !l.perdida), T = m && !p ? .7 : !m ? .5 : .85, Z = m && !p ? .3 : !m ? .35 : .22; if (this.est !== 'libre') this.estar('libre'); this.rumbo(dt, o, .35); this.vel = 0; o.pechoY *= .6; o.cuelloY *= 1; const quiere = this.vObj > 0 && (this.destino || this.mira), u0 = this.fase; if (quiere) this.fase = (this.fase + dt / T) % 1; const u = this.fase, tira = quiere ? sin(Math.PI * C((u % (viva.length > 1 && m ? .5 : 1)) / (viva.length > 1 && m ? .5 : 1) / .62, 0, 1)) ** 2 : 0, un = m === 1 && p === 1 && viva[0].s === viva[1].s;
    const tr = tira * (viva.length > 1 && m ? 1 : 1) * Z / T / .31, fr = this.frente(_q); if (viva.length) { this.mueve(fr.x * tr * dt, fr.z * tr * dt, .3); if (un) this.yaw += viva[0].s * -.8 * tira * dt; else if (viva.length === 1) this.yaw += viva[0].s * -.7 * tira * dt; } if (quiere && u < u0) this.suceso('arrastra', this.P, .7, { manos: m, pies: p });
    if (!m && p) { o.lomoX = 21 - 5 * tira; o.alto = -.40 + .035 * tira; o.cuelloX = -20 + 7 * tira; o.grupaX = -7 + 12 * tira; o.pechoX = 2; o.lomoZ = 4 * sin(PI2 * u); o.colaX = -14; }      // pecho al suelo, empuja con los pies
    else if (m && !p) { o.lomoX = -19 + 6 * tira; o.alto = -.425 + .02 * tira; o.cuelloX = 14 - 14 * tira; o.pechoX = 5 - 5 * tira; o.grupaX = -8; o.pechoY += (u < .5 ? 1 : -1) * 9 * tira; o.lomoZ = (u < .5 ? -1 : 1) * 5 * tira; o.colaX = 12; }      // tira con las manos
    else { const s = un ? viva[0].s : 0; o.alto = -.5 + .03 * tira; o.lomoZ = un ? s * 24 - s * 8 * tira : 5 * sin(PI2 * u); o.cuelloX = -8 + 10 * tira; o.lomoX = 2; o.pechoY = un ? 0 : 8 * tira; }
    o.orejas = -6; this.lat.multiplyScalar(Math.exp(-4 * dt)); if (tira > .5 && Math.random() < dt * 9) { this.chispas(this.punto(!m ? 'pecho' : 'grupa', _p).setY(.03), _r.copy(fr).negate().setY(.6), 6, .5); this.suceso('roza', _p, .5); }
    viva.forEach((l, i) => { l.w = am(l.w, 1, 8, dt); const f = viva.length > 1 && (m === 2 && !p || m && p) ? i * .5 : 0, v = (u - f + 1) % 1, lado = l.s * (l.de ? .1 : .07), z = l.de ? .34 : !m ? -.02 : -.1; const meta = this.aMundo(_p.set(l.x + lado, l.y, l.z + z), _r); if (!quiere) { l.p.lerp(meta, 1 - Math.exp(-6 * dt)); l.apoya = false; l.cana = am(l.cana, (l.de ? -12 : 5) * G, 8, dt); return; }
      const D = viva.length > 1 && m ? .46 : .62; if (v < D) { if (!l.apoya) this.posa(l, 1.5); l.cana = ((l.de ? -26 : -10) + 40 * v / D) * G; } else { if (l.apoya) { l.apoya = false; l.de0.copy(l.p); } const k = (v - D) / (1 - D); l.p.lerpVectors(l.de0, meta, su(k)); l.p.y = this.P.y + l.y + .1 * sin(Math.PI * k); l.cana = ((l.de ? 14 : 30) - (l.de ? 40 : 40) * su(k) + 20 * sin(Math.PI * k)) * G; } l.q = .5; });
    for (const l of this.L) if (l.perdida) { l.w = am(l.w, 0, 12, dt); const k = quiere ? 1 : .15; l.fk[0] = l.de ? (m ? 10 : 48) + 9 * k * sin(PI2 * u + 1) : (p ? 0 : -52) + 9 * k * sin(PI2 * u); l.fk[1] = l.de ? -30 : 30; l.fk[2] = l.de ? 40 : 0; l.fk[3] = 0; }
  }
  tumbado(dt, o) {
    const fin = this.est === 'muerto', t = this.te; if (this.y0 > 0 || this.vFin) { this.vy -= 9.81 * dt; this.y0 = Math.max(0, this.y0 + this.vy * dt); if (this.vFin) { const f = this.frente(_q); this.mueve(f.x * this.vFin * dt, f.z * this.vFin * dt, .28); if (!this.y0) { this.vFin = am(this.vFin, 0, 5, dt); if (this.vFin < .1) this.vFin = 0; } } if (!this.y0 && this.vy < -1) { this.suceso('cae', this.P, 1); this.vy = 0; } }
    this.vTumbo += (this.tumbo < 1 ? 11 : 0) * dt; this.tumbo += this.vTumbo * dt; if (this.tumbo > 1) { this.tumbo = 1; if (this.vTumbo > 1.2) { this.suceso('golpea', this.P, Math.min(1, this.vTumbo / 5)); this.E.cuelloZ.v -= this.lado * 5; this.E.alto.v += .35; } this.vTumbo *= -.22; if (abs(this.vTumbo) < .3) this.vTumbo = 0; }
    this.vel = 0; this.girando = 0; this.caidoPose(o); const T = fin ? L(.36, 1.4, C(t / 3, 0, 1)) : .3, k = fin ? (this.como === 'bateria' ? 0 : su((3.6 - t) / 1.2)) : .8 * su((t - .15) / .2); this.cicloFin = (this.cicloFin + dt / T) % 1; if (fin && k > .1 && this.cicloFin < dt / T) this.suceso('una', this.P, .2 * k, { pata: 'aire' });
    for (const l of this.L) { l.w = am(l.w, 0, 14, dt); l.apoya = false; const f = PI2 * (this.cicloFin - MARCHAS.galope.f[l.n]); l.fk[0] = (l.de ? -12 : 8) + (l.de ? 34 : 30) * k * cos(f); l.fk[1] = (l.de ? -18 : 14) + (l.de ? -26 : 20) * k * (1 - sin(f)) * .8; l.fk[2] = (l.de ? 24 : 0) + 24 * k * (1 + sin(f)) * .5; l.fk[3] = 0; } if (fin) { o.cuelloX += 10 * su(t / 1.5); o.colaX -= 12; if (t > 4 && !this.adios && (this.oido.D || this.oido.I)) { this.adios = true; this.tAdios = this.t; this.suceso('oreja', this.P, .3); } return; }
    if (t > this.tSuelo) { if (this.arrastra) { this.tumbo = am(this.tumbo, 0, 5, dt); if (this.tumbo < .05) { this.tumbo = 0; this.estar('libre'); } } else { this.estar('levanta'); this.suceso('levanta', this.P, .7); this.hecho = {}; } }
  }
  caidoPose(o) { const k = this.tumbo, s = this.lado; o.lomoZ = -s * 88 * k; o.alto = -.575 * su(k) + .06 * sin(Math.PI * k); o.grupaY = s * -7 * k; o.pechoY = s * 6 * k; o.cuelloZ = s * 12 * k; o.cuelloX = 14 * k; o.colaY = 10 * s * k; o.duro = 1.2; }
  /** se levanta: rueda sobre el pecho, manos, grupa */
  levantando(dt, o) {
    const T = 1.1 * (this.lado > 0 ? 1.36 : 1), u = this.te / T; this.tumbo = 1 - su(u / .5); this.vTumbo = 0; this.caidoPose(o); const a = su((u - .1) / .35), m = su((u - .42) / .25), g = su((u - .68) / .28); o.alto = Math.min(o.alto, -.42 + .42 * (m * .45 + g * .55)); o.alto = L(o.alto, -.42 + .42 * (m * .45 + g * .55), a); o.lomoX -= 17 * (m - g); o.cuelloX += -20 * m * (1 - g); for (const l of this.L) { if (l.perdida) { l.w = 0; this.cuelgaMuslo(l, dt); continue; } const ya = l.de ? u > .27 : u > .34; if (ya) { this.previsto(l, 0, _r); if (l.w < .02) l.de0.copy(l.p); l.w = am(l.w, 1, 20, dt); l.p.lerp(_r, 1 - Math.exp(-14 * dt)); l.p.y = Math.max(l.p.y, this.P.y + l.y); if (!this.hecho[l.n] && l.p.distanceTo(_r) < .02) { this.hecho[l.n] = true; this.posa(l, 1.6); } l.cana = am(l.cana, (l.de ? 0 : 2) * G, 9, dt); l.q = .4; } }
    if (u >= 1.05) { this.tumbo = 0; this.estar('libre'); for (const l of this.L) if (!l.perdida) { l.apoya = false; l.kv = .5; l.de0.copy(l.p); } if (Math.random() < .6) this.sacudirse(); }
  }

  // ================================================ orejas
  orejas(dt, o) {
    const { D, I } = this.oido, sorda = !D && !I, viva = this.vivo && !(this.est === 'muerto'), quieto = this.vel < 1.6; this.tOrejas -= dt; const oye = this.oye && this.t - this.oye.t < 1.6 ? ang(this.oye.a - this.yaw) : null;
    if (viva && this.tOrejas < 0) { if (oye != null) { for (const n of OREJAS) { const q = this.O[n]; q.ty = C(oye - (this.cu || 0), -75 * G, 75 * G); q.tx = 6 * G; } this.tOrejas = rnd(.5, .9); this.suceso('oreja', this.N.cuello.getWorldPosition(_p), .5); } else { const n = OREJAS[this.turnoOreja ^= 1], q = this.O[n], s = n === 'orejaD' ? -1 : 1; if (this.util(n)) { let a; do a = rnd(-25, 75) * s * G; while (abs(a - q.ty) < 40 * G && Math.random() < .9); q.ty = a * (quieto ? 1 : .3); q.tx = rnd(-10, 14) * G * (quieto ? 1 : .3); this.suceso('oreja', this.N.cuello.getWorldPosition(_p), .25); } this.tOrejas = rnd(.4, .9) * (this.est === 'escucha' ? .8 : 1.5); } }
    if (this.pide && abs(this.pide) > .25 && viva && oye == null && this.est === 'libre') for (const n of OREJAS) this.O[n].ty = am(this.O[n].ty, C(this.pide, -75 * G, 75 * G), 26, dt);
    if (sorda && viva && !this.ocupada) { this.E.lomoZ.x += (12 * G * (this.grado('orejaI') >= this.grado('orejaD') ? 1 : -1) - this.E.lomoZ.x) * Math.min(1, dt * 2.5); if (this.t % .9 < dt) this.suceso('ping', this.P, .5); }
    for (const n of OREJAS) { const q = this.O[n], g = this.grado(n), N = this.N[n]; if (g >= 3) continue; const bk = o.orejas < -20 || o.orejas > 20; let ty = q.ty * (bk ? .25 : 1), tx = q.tx * (bk ? 0 : 1) + (o.orejas > 0 ? o.orejas : o.orejas) * G, tz = 0; if (g === 2) { ty *= .15; tx = tx * .4 + 6 * G; tz = (n === 'orejaD' ? 1 : -1) * 5 * G; } if (this.adios && this.t - this.tAdios > .2 && g < 2) { ty = (this.J0 != null ? this.J0 : .9 * this.lado); tx = -12 * G; } else if (!viva) { ty = 0; tx = 18 * G; } q.vy = (q.vy || 0) + ((ty - q.y) * 1900 - 62 * (q.vy || 0)) * Math.min(dt, .02); q.y += q.vy * Math.min(dt, .02); q.x = am(q.x, tx, 16, dt); q.z = am(q.z, tz, 9, dt); N.rotation.set(C(q.x, -.8, .62), C(q.y, -1.32, 1.32), C(q.z, -.3, .3)); }
  }

  // ================================================ colocar los huesos
  pose(dt) {
    const E = this.E, N = this.N, r = this.root, X = this.X; r.position.set(this.P.x, this.P.y + this.y0, this.P.z); r.rotation.y = this.yaw; const lo = N.lomo; lo.position.set(0, .755 + E.alto.x + X.alto, -.03); lo.rotation.set(E.lomoX.x, E.lomoY.x, E.lomoZ.x + X.lomoZ * G);
    if (this.tumbo > 0) { const a = abs(E.lomoZ.x); lo.position.x = -sin(E.lomoZ.x) * .3 * Math.min(1, a); }      // rueda sobre el costado, no sobre el centro
    N.pecho.rotation.set(E.pechoX.x + X.pechoX * G, E.pechoY.x, E.pechoZ.x); N.grupa.rotation.set(E.grupaX.x + X.grupaX * G, E.grupaY.x, 0); N.cuello.rotation.set(C(E.cuelloX.x + X.cuelloX * G, -.7, 1.1), C(E.cuelloY.x, -.75, .75), C(E.cuelloZ.x, -.45, .45)); N.cola1.rotation.set(E.colaX.x + X.colaX * G, E.colaY.x, 0); N.cola2.rotation.set(E.colaX.x * .8 + E.colaX.v * .02, E.colaY.x * .9 - E.colaY.v * .025, 0); if (N.mordazaD) { N.mordazaD.rotation.y = E.moD.x; N.mordazaI.rotation.y = E.moI.x; }
    for (const l of this.L) if (l.paleta) l.paleta.rotation.x = L(0, (-13 + 26 * l.q) * G, Math.max(l.w, .3)); r.updateMatrixWorld(true); for (const l of this.L) this.pata3(l);
  }
  pata3(l, otra = false) {
    const k = l.k, H = l.H, pa = H.parent, a = l.ang, K = this.derrape || 0; let al = 0, be = 0, inc = l.cana, z = 0; if (l.sienta && !l.de) inc += 62 * G * l.sienta; if (l.apoya && K && this.vel > .3) { l.p.addScaledVector(this.frente(_q), this.vel * .72 * K / 60); }
    if (l.w > .001) {
      _m.copy(pa.matrixWorld).invert(); const e = pa.matrixWorld.elements, sy = sin(this.yaw), cy = cos(this.yaw), base = Math.atan2(-e[9], e[8] * sy + e[10] * cy); _p.copy(l.p); if (!l.de) { _p.y += k.E[1] - k.F[1]; const at = k.E[0] - k.F[0]; _p.x -= sy * at; _p.z -= cy * at; }
      const T = _p.applyMatrix4(_m).sub(H.position), ox = l.s * (l.de ? .003 : .034), rr = Math.sqrt(Math.max(1e-4, T.x * T.x + T.y * T.y - ox * ox)); z = C(ang(Math.atan2(T.y, T.x) - Math.atan2(-rr, ox)), -.8, .8); const il = inc - base, c = gira(k.E[0] - k.M[0], k.E[1] - k.M[1], il), h = dosHuesos(k.C[0] - k.H[0], k.C[1] - k.H[1], k.M[0] - k.C[0], k.M[1] - k.C[1], -T.z - c[0], -rr - c[1]); al = h[0]; be = h[1]; l.error = h[2]; a[0] = al; a[1] = be - al; a[2] = il - be; a[3] = -inc;
      if (l.doble && !otra && !l.sienta) { H.rotation.set(al, 0, z); l.C.rotation.set(a[1], 0, l.doble); l.M.rotation.x = a[2]; if (l.Z) l.Z.rotation.x = a[3]; H.updateMatrixWorld(true); const q = this.una(l.n, new V3()).sub(l.p).negate().add(l.p), g = l.p; l.p = q; this.pata3(l, true); l.p = g; return; }      // torcida: corrige lo que se desvía
    } const w = l.w, f = l.fk; H.rotation.set(L(f[0] * G, a[0], w), l.solo ? l.s * .28 * (1 - w) : 0, z * w); /* al rascarse abre la cadera: si no, atraviesa la mano */ if (!l.C) return; const cuelga = this.pend['pata' + l.n]; if (!cuelga && !this.sin['pata' + l.n]) { l.C.rotation.set(L(f[1] * G, a[1], w), 0, l.doble); } if (!this.sin['pata' + l.n]) { l.M.rotation.x = cuelga ? (l.de ? 30 : 10) * G : L(f[2] * G, a[2], w); if (l.Z) l.Z.rotation.x = cuelga ? .4 : L((f[3] || 0) * G, a[3], w); }
    if (w < .6 && !l.perdida) { const q = l.de ? l.M : l.Z; q.updateWorldMatrix(true, false); if (l.de) l.p.set(0, k.E[1] - k.M[1], -(k.E[0] - k.M[0])); else l.p.set(0, k.F[1] - k.E[1], -(k.F[0] - k.E[0])); l.p.applyMatrix4(q.matrixWorld); }
  }
  /** nada atraviesa el suelo: tumbada, la pata se abre desde la cadera hasta quedar apoyada; colgando, se dobla hacia atrás y arrastra */
  suelo() {
    const cae = this.tumbo > .02 || this.est === 'levanta', N = this.N; if (!cae && !this.arrastra && !this.L.some(l => this.pend['pata' + l.n])) return; const y0 = this.P.y;
    const sube = (nodo, eje, m, col, pts, fijo) => { for (let i = 0; i < 6; i++) { let peor = 0, q = null; for (const [f, r] of pts) { const p = f(), a = p.y - r - y0; if (a < peor - .002) { peor = a; q = _r.copy(p); } } if (!q) return; const e = m.matrixWorld.elements, c = col * 4, o = nodo.getWorldPosition(_q); q.sub(o); const dy = e[c + 2] * q.x - e[c] * q.z; nodo.rotation[eje] += fijo ? .14 : abs(dy) < .03 ? .1 : C(-peor / dy, -.3, .3); nodo.updateWorldMatrix(false, true); } };
    for (const l of this.L) { const cu = this.pend['pata' + l.n], fuera = this.sin['pata' + l.n]; if (l.w > (cae ? .985 : .6) && !cu) continue; const pts = [[() => l.C.getWorldPosition(_p), .035]]; if (!fuera) pts.push([() => l.M.getWorldPosition(_p), .03], [() => this.una(l.n, _p), .028]); if (cae) sube(l.H, 'z', l.H.parent, 2, pts); else if (cu) sube(l.C, 'x', l.C, 0, pts.slice(1), true); else sube(l.H, 'x', l.H, 0, pts); }
    if (cae) { const pts = []; for (const n of OREJAS) if (this.util(n)) pts.push([() => N[n].localToWorld(_p.copy(this.punta(n))), .01]); if (pts.length) sube(N.cuello, 'z', N.cuello.parent, 2, pts); }
  }
  punta(n) { return (this.puntas ||= {})[n] ||= (() => { const N = this.N[n], v = new V3(0, .4, 0); N.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(N.matrixWorld).invert(), q = new V3(); let b = 0; N.traverse(o => { const a = o.geometry?.attributes?.position; if (!a || !o.isMesh) return; for (let i = 0; i < a.count; i += 7) { q.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (q.lengthSq() > b) { b = q.lengthSq(); v.copy(q); } } }); return v; })(); }
  /** dónde acaba de verdad la uña: para comprobar que no patina */
  una(n, v = new V3()) { const l = this.L.find(q => q.n === n), k = l.k, q = l.de ? l.M : l.Z; q.updateWorldMatrix(true, false); return v.set(0, l.de ? k.E[1] - k.M[1] : k.F[1] - k.E[1], l.de ? k.M[0] - k.E[0] : k.E[0] - k.F[0]).applyMatrix4(q.matrixWorld); }
}

/** paseo y caza de prueba: anda, olisquea, escucha; si te oye, acecha y salta. La dirección puede cambiarlo por otro */
export function cazador({ centro = new V3(), radio = 3 } = {}) {
  let t = 1, n = 0; return (dt, J, M) => {
    if (M.ocupada) return; t -= dt; const oye = M.oye && M.t - M.oye.t < 4 ? M.oye : null, dj = J?.pos ? M.P.distanceTo(J.pos) : 99;
    if (oye && M.est !== 'escucha' && M.est !== 'salto') { if (!M.alerta) { M.alerta = true; M.escuchar(1.1); return; } const p = new V3(M.P.x + sin(oye.a) * oye.d, 0, M.P.z + cos(oye.a) * oye.d); if (oye.d > 1.6 && oye.d < 3.4 && abs(ang(oye.a - M.yaw)) < .25 && !M.arrastra) { M.saltar(p); if (J) M.presa = J; t = 1.5; return; } M.ir(p, oye.d > 5 ? 6.5 : 1, oye.d > 5 ? null : 'acecho'); t = 1; return; }
    if (M.presa && M.est === 'libre') { M.presa = null; if (dj < .75) { M.suceso('muerde', M.P); J.herir?.(12, M.frente()); } } if (!oye) M.alerta = false; if (t > 0 || M.est !== 'libre') return;
    if (M.arrastra) { M.ir(new V3(centro.x + rnd(-radio, radio), 0, centro.z + rnd(-radio, radio)), .5); t = 5; return; } const q = n++ % 6; if (q === 1) { M.olisquear(2.6); M.vObj = 0; t = 2.8; } else if (q === 3) { M.escuchar(2.8); t = 3; } else if (q === 5) { M.rascarse(); t = 4; } else { M.ir(new V3(centro.x + rnd(-radio, radio), 0, centro.z + rnd(-radio, radio)), Math.random() < .3 ? 2.8 : 1.1); t = rnd(2, 3.4); }
  };
}
