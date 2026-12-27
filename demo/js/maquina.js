// Lo que comparten el Farolero, el Podenco y el Capataz: carga, piezas con cuatro estados, péndulos, restos que caen y sucesos para el sonido.
import * as THREE from 'three';
import { capataz } from './capataz_sonido.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
export const C = THREE.MathUtils.clamp, L = THREE.MathUtils.lerp, G = Math.PI / 180, PI2 = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), am = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), su = x => { x = C(x, 0, 1); return x * x * (3 - 2 * x); };
const _a = new V3(), _b = new V3(), _c = new V3(), _m = new THREE.Matrix4(), _q = new Q4(), CERO = new V3();

/** Carga un GLB de máquina ya empaquetado (KTX2 + meshopt). Devuelve la escena base, lista para pasarla a `new Podenco`, `new Farolero` o `new Capataz`. Si trae el material `rotulos`, carga la imagen de textos que hay al lado: nombre_rotulos.png */
export async function cargarMaquina(renderer, url) {
  const ktx = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer), g = await new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).loadAsync(url); ktx.dispose();
  const R = new Set(); g.scene.traverse(o => { if (o.isMesh && o.material.name === 'rotulos') R.add(o.material); }); if (R.size) { const t = await new THREE.TextureLoader().loadAsync(url.replace(/\.glb.*$/, '_rotulos.png')); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; for (const m of R) { m.map = t; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; m.needsUpdate = true; } } return prepararMaquina(g.scene, renderer);
}
export function prepararMaquina(base, renderer) {
  const an = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 1);
  base.traverse(o => { if (o.userData.ocultas) base.userData.ocultas = o.userData.ocultas; o.rotation.order = 'YZX'; if (o.isMesh) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (o.material[k]) o.material[k].anisotropy = an; }); return base;
}

/** Péndulo o muelle colgado de un nodo. Le empuja la aceleración de su propio eje: por eso todo lo que cuelga llega tarde. */
export class Pendulo {
  /** w: rad/s · z: amortiguación · lim: topes en grados · peso: cuánto obedece a la gravedad (1 cuelga, 0 muelle puro) · empuja: cuánto le afecta la aceleración */
  constructor(nodo, { w = 6, z = .15, lim = 45, peso = 1, empuja = 1, alto = Infinity } = {}) { Object.assign(this, { nodo, w, z, lim: lim * G, peso, empuja, alto, x: 0, y: 0, vx: 0, vy: 0, rx: 0, rz: 0, p: null, v: new V3(), a: new V3(), tope: 0 }); }
  paso(dt) {
    const n = this.nodo, pa = n.parent; if (!pa) return; pa.updateWorldMatrix(true, false); const p = _a.copy(n.position).applyMatrix4(pa.matrixWorld); if (!this.p) { this.p = p.clone(); return; }
    const v = _b.copy(p).sub(this.p).divideScalar(dt); if (v.lengthSq() > 900) v.copy(this.v); const k = 1 - Math.exp(-40 * dt); _c.copy(v).sub(this.v).divideScalar(dt).clampLength(0, 45); this.a.lerp(_c, k); this.v.copy(v); this.p.copy(p);
    const g = this.dir ? _c.copy(this.dir) : _c.set(-this.a.x * this.empuja, -9.81 * this.peso - this.a.y * this.empuja * .6, -this.a.z * this.empuja), f = g.length(); _m.copy(pa.matrixWorld).invert(); g.transformDirection(_m); let tx, tz;      // transformDirection normaliza
    if (this.peso > 0) { tx = Math.asin(C(-g.z, -1, 1)); tz = Math.atan2(g.x, -g.y); } else { const e = Math.min(1, f / 30); tx = -g.z * e; tz = g.x * e; }
    tx = C(tx, -1.5, 1.5); tz = C(tz, -2.6, 2.6); const W = this.w * this.w, D = 2 * this.z * this.w, m = Math.max(1, Math.ceil(dt * 90)), h = dt / m; this.tope = 0;
    for (let i = 0; i < m; i++) { this.vx += ((tx + this.rx - this.x) * W - this.vx * D) * h; this.vy += ((tz + this.rz - this.y) * W - this.vy * D) * h; this.x += this.vx * h; this.y += this.vy * h; }
    for (const [e, u] of [['x', 'vx'], ['y', 'vy']]) if (Math.abs(this[e]) > this.lim) { this[e] = Math.sign(this[e]) * this.lim; if (this[u] * this[e] > 0) { this.tope = Math.max(this.tope, Math.abs(this[u])); this[u] *= -.35; } }
    n.rotation.x = this.x; n.rotation.z = this.y;
  }
  golpe(vx, vz) { this.vx += vx; this.vy += vz; }
}

/** Cuerpo rígido con puntos de contacto: sirve para una oreja suelta y para el Farolero entero cuando se cae. */
export class Solido {
  constructor(o, puntos, { v = CERO, w = CERO, rebote = .22, roce = .55, cols = [], centro = null } = {}) {
    this.o = o; this.c = centro ? centro.clone() : puntos.reduce((s, p) => s.add(p), new V3()).divideScalar(puntos.length); this.r = puntos.map(p => p.clone().sub(this.c)); this.I = Math.max(.0004, this.r.reduce((s, p) => s + p.lengthSq(), 0) / this.r.length * .55); this.Q = o.quaternion.clone(); this.P = this.c.clone().applyQuaternion(this.Q).add(o.position); this.V = v.clone(); this.W = w.clone(); Object.assign(this, { rebote, roce, cols, quieto: 0, t: 0, golpe: 0, w: this.r.map(() => new V3()) });
  }
  get dormido() { return this.quieto > .5; }
  impulso(r, n, e) { const vr = _a.copy(this.W).cross(r).add(this.V), vn = vr.dot(n); if (vn >= 0) return; const rn = _b.copy(r).cross(n), j = -(1 + (vn < -.6 ? e : 0)) * vn / (1 + rn.lengthSq() / this.I); this.V.addScaledVector(n, j); this.W.addScaledVector(rn, j / this.I); this.golpe = Math.max(this.golpe, -vn);
    vr.copy(this.W).cross(r).add(this.V).addScaledVector(n, -vr.dot(n)); const vt = vr.length(); if (vt < 1e-4) return; vr.divideScalar(vt); const rt = _b.copy(r).cross(vr), jt = Math.min(this.roce * j, vt / (1 + rt.lengthSq() / this.I)); this.V.addScaledVector(vr, -jt); this.W.addScaledVector(rt, -jt / this.I); }
  paso(dt) {
    this.golpe = 0; if (this.dormido) return false; const m = Math.max(1, Math.ceil(dt * 160)), h = dt / m;
    for (let s = 0; s < m; s++) {
      this.V.y -= 9.81 * h; this.P.addScaledVector(this.V, h); const a = this.W.length(); if (a > 1e-5) { _q.setFromAxisAngle(_c.copy(this.W).divideScalar(a), Math.min(a, 40) * h); this.Q.premultiply(_q).normalize(); }
      let hondo = 0; const S = []; this.r.forEach((r, i) => { const w = this.w[i].copy(r).applyQuaternion(this.Q), y = w.y + this.P.y; if (y < 0) { S.push([w, ARRIBA]); hondo = Math.max(hondo, -y); } });
      for (const c of this.cols) for (const w of this.w) { const x = w.x + this.P.x, y = w.y + this.P.y, z = w.z + this.P.z; if (y > c.max[1] || y < c.min[1] || x < c.min[0] || x > c.max[0] || z < c.min[2] || z > c.max[2]) continue; const d = [x - c.min[0], c.max[0] - x, z - c.min[2], c.max[2] - z], k = d.indexOf(Math.min(...d)), n = PARED[k]; S.push([w, n]); this.P.addScaledVector(n, Math.min(.02, d[k])); }
      for (let i = 0; i < 4; i++) for (const [w, n] of S) this.impulso(w, n, i ? 0 : this.rebote); if (hondo > .001) this.P.y += (hondo - .001) * .35; if (S.length) { const f = Math.exp(-1.6 * h); this.W.multiplyScalar(f); this.V.x *= f; this.V.z *= f; }
    }
    this.t += dt; this.quieto = this.V.lengthSq() < .012 && this.W.lengthSq() < .12 ? this.quieto + dt : 0; this.o.quaternion.copy(this.Q); this.o.position.copy(this.c).applyQuaternion(this.Q).negate().add(this.P); return true;
  }
}
const ARRIBA = new V3(0, 1, 0), PARED = [new V3(-1, 0, 0), new V3(1, 0, 0), new V3(0, 0, -1), new V3(0, 0, 1)];
/** puntos de apoyo de una pieza suelta, en su propio espacio: los vértices que más sobresalen en 64 direcciones repartidas por la esfera. Con las esquinas de la caja, una oreja curva flotaba */
const RUMBOS = Array.from({ length: 64 }, (_, i) => { const y = 1 - (i + .5) / 32, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new V3(Math.cos(a) * r, y, Math.sin(a) * r); });
export function esquinas(o) {
  o.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), m = new THREE.Matrix4(), v = new V3(), mejor = RUMBOS.map(() => ({ d: -Infinity, p: new V3() }));
  o.traverseVisible(h => { const a = h.isMesh && !h.userData.sinAO && h.geometry.attributes.position; if (!a) return; m.multiplyMatrices(inv, h.matrixWorld); const paso = Math.max(1, a.count / 900 | 0); for (let i = 0; i < a.count; i += paso) { v.fromBufferAttribute(a, i).applyMatrix4(m); for (let k = 0; k < RUMBOS.length; k++) { const d = v.dot(RUMBOS[k]); if (d > mejor[k].d) { mejor[k].d = d; mejor[k].p.copy(v); } } } });
  const P = []; for (const q of mejor) if (q.d > -Infinity && !P.some(p => p.distanceToSquared(q.p) < 4e-4)) P.push(q.p); return P.length > 3 ? P : [new V3(-.05, 0, 0), new V3(.05, 0, 0), new V3(0, .05, .05), new V3(0, -.05, -.05)];
}

/* De entera a arrancada en cuatro pasos, los mismos cortes que el R-7. Un golpe a mano solo sube un escalón; una bala, una explosión o un golpe cargado pueden saltárselos. */
export const ESTADO = ['sana', 'abollada', 'doblada', 'colgando', 'arrancada'], GRADO = [.8, .5, .24];
export class Maquina {
  constructor(base, scene, { F = null, cols = [], alSonar = null } = {}, VIDA = {}) {
    Object.assign(this, { base, scene, F, cols, alSonar, VIDA, sucesos: [], restos: [], P: new V3(), yaw: 0, t: 0 }); this.root = new THREE.Group(); scene.add(this.root);
  }
  /** la deja como recién salida del taller */
  montar() {
    for (const r of this.restos) r.o.removeFromParent(); this.root.clear(); this.root.position.set(0, 0, 0); this.root.quaternion.identity(); const m = this.base.clone(true); this.root.add(m); this.N = {}; this.R = {}; this.mallas = []; const mats = new Map();
    m.traverse(o => { if (o.name && !o.isMesh || o.isMesh && !this.N[o.name]) this.N[o.name] ||= o; });
    m.traverse(o => { if (!o.isMesh) return; let p = o; while (p && !(p.name in this.ZONA)) p = p.parent; o.userData.parte = p?.name || this.CUERPO; o.userData.sup = 'metal'; o.castShadow = o.receiveShadow = true; if (!mats.has(o.material)) mats.set(o.material, o.material.clone()); o.material = mats.get(o.material); this.mallas.push(o); if (o.morphTargetInfluences) o.morphTargetInfluences.fill(0); });
    this.mats = [...mats.values()]; for (const k in this.N) this.R[k] = this.N[k].position.clone(); for (const k of (this.base.userData.ocultas || '').split(',')) if (this.N[k.trim()]) this.N[k.trim()].visible = false;
    Object.assign(this, { hp: { ...this.VIDA }, sin: {}, castigo: {}, colgantes: [], restos: [], sucesos: [], est: 'libre', te: 0, muerta: false }); this.root.updateMatrixWorld(true);
  }
  // ---- lo que se consulta
  get estado() { return this.est; }
  get vivo() { return !this.muerta; }
  grado(z) { if (this.sin[z]) return 4; const f = this.hp[z] / this.VIDA[z]; return f <= GRADO[2] ? 3 : f <= GRADO[1] ? 2 : f <= GRADO[0] ? 1 : 0; }
  util(z) { return this.grado(z) < 3; }
  get piezas() { return Object.fromEntries(Object.keys(this.VIDA).map(z => [z, { vida: Math.max(0, this.hp[z]), max: this.VIDA[z], grado: this.grado(z), estado: ESTADO[this.grado(z)] }])); }
  zonaDe(n) { return this.VIDA[n] ? n : this.ZONA[n] || this.CUERPO; }
  tieneParte(n) { return !!this.N[n] && !this.sin[this.zonaDe(n)]; }
  punto(n, v = new V3()) { return (this.N[n] || this.N[this.CUERPO]).getWorldPosition(v); }
  pecho(v) { return this.punto(this.CUERPO, v); }
  estar(e) { this.est = e; this.te = 0; }
  /** sucesos: cola de lo que ha pasado { n, p, v, r }; quien la lea, que la vacíe. Con alSonar llega además en el momento */
  suceso(n, p = null, v = 1, mas = {}) { const e = { n, p: p ? p.clone() : this.pecho(), v, t: this.t, quien: this.QUIEN, ...mas }; if (this.sucesos.length > 63) this.sucesos.shift(); this.sucesos.push(e); this.alSonar?.(e, this); return e; }
  chispas(p, d, n = 24, k = 1, c) { this.F?.chispas?.(p, d, n, k, c); }
  forma(n, cual, v) { const o = this.N[n]; if (!o) return; (o.isMesh ? [o] : o.children.filter(x => x.isMesh)).forEach(m => { const i = m.morphTargetDictionary?.[cual]; if (i != null) m.morphTargetInfluences[i] = v; }); }
  hay(n, si = true) { if (this.N[n]) this.N[n].visible = si; }
  // ---- daño
  /** misma firma que R7.golpe, para que la pelea y las balas no distingan */
  golpe(parte, p, n, dir, d, op = {}) { return this.dañar(parte, d, dir, { ...op, p }); }
  /** pieza: una zona o el nombre de un nodo · dir: hacia dónde va el golpe · op: { p, tipo: 'romo' | 'bala' | 'explosion', carga, empuje } */
  dañar(pieza, cantidad, dir = new V3(0, 0, -1), op = {}) {
    let z = this.zonaDe(pieza); if (this.sin[z]) z = this.CUERPO; const p = op.p || this.punto(this.EJE?.[z] || z), g0 = this.grado(z), antes = this.vivo, romo = (op.tipo || 'romo') === 'romo'; this.hp[z] -= cantidad; let g1 = this.hp[z] <= 0 ? 4 : this.grado(z);
    if (z !== this.CUERPO && romo && !op.carga && g1 > g0 + 1) { g1 = g0 + 1; this.hp[z] = this.VIDA[z] * GRADO[g0] - .01; } if (z !== this.CUERPO) { const n = pieza in this.N ? pieza : z; this.castigo[n] = (this.castigo[n] || 0) + cantidad; }
    this.suceso('golpe', p, C(cantidad / 30, .2, 1.2), { z, romo }); this.encajar(z, p, dir, cantidad, op); let roto = false;
    if (z === this.CUERPO) { if (g1 >= 1) this.forma(this.CHAPA || z, 'abollada', Math.min(1, g1 / 3)); if (this.hp[z] <= 0 && this.vivo) { roto = true; this.apagar(dir); } } else if (g1 > g0) { if (g1 === 4) this.sin[z] = true; for (let g = g0 + 1; g <= g1; g++) this.empeora(z, g, p, dir, op); roto = g1 === 4; }
    return { z, roto, grado: g1, peor: g1 > g0, muerto: antes && !this.vivo };
  }
  danar(...a) { return this.dañar(...a); }
  /** suelta un nodo del cuerpo y lo deja caer; devuelve el resto por si se quiere recoger */
  soltar(n, dir, { fuerza = 2, clase = n, giro = 9 } = {}) {
    const o = this.N[n]; if (!o || !o.parent) return null; const P = esquinas(o); this.scene.attach(o); const inv = P, k = o.scale.x, v = dir.clone().normalize().multiplyScalar(fuerza * rnd(.8, 1.2)).add(_a.set(rnd(-.4, .4), rnd(1.1, 2.2), rnd(-.4, .4))).add(this.velMundo?.(_b) || CERO);
    const s = new Solido(o, inv.map(q => q.multiplyScalar(k)), { v, w: new V3(rnd(-giro, giro), rnd(-giro, giro) * .6, rnd(-giro, giro)), cols: this.cols }); s.clase = clase; o.traverse(m => { if (m.isMesh) { m.userData.resto = clase; delete m.userData.parte; } }); this.mallas = this.mallas.filter(m => m.userData.parte); this.restos.push(s); return s;
  }
  pasoRestos(dt) { for (const s of this.restos) { if (s.paso(dt) && s.golpe > .7) this.suceso('resto', s.P, Math.min(1, s.golpe / 5), { clase: s.clase }); s.viva?.(dt, s); } }
  /** choca con las paredes; devuelve la normal si toca */
  mueve(dx, dz, r = .3, alto = [.1, 1]) { const p = this.P; p.x += dx; p.z += dz; let n = null; for (const c of this.cols) { if (c.soloJ || c.max[1] < p.y + alto[0] || c.min[1] > p.y + alto[1]) continue; const x = C(p.x, c.min[0], c.max[0]), z = C(p.z, c.min[2], c.max[2]), a = p.x - x, b = p.z - z, d = Math.hypot(a, b); if (d < r) { n ||= new V3(); if (d > 1e-4) { n.set(a / d, 0, b / d); p.x = x + n.x * r; p.z = z + n.z * r; } else { p.x -= dx; p.z -= dz; n.set(-dx, 0, -dz).normalize(); } } } return n; }
  frente(v = new V3()) { return v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  quitar() { this.root.removeFromParent(); for (const r of this.restos) r.o.removeFromParent(); for (const m of this.mats) m.dispose(); }
}

/* Con qué suena cada suceso, usando solo muestras que ya existen en sonido.js. Se le pasa el módulo: suena(e, SO). Es un punto de partida para sonido, no la mezcla final. */
const UNA = [1.9, 2.05, 2.2, 1.8], PLACA = { 1: .58, 2: .68, 3: .8, 4: .94 }; let nUna = 0;
const CON = {
  una: (e, S) => S.son('m_tuerca', { v: .12 + .2 * e.v, r: UNA[nUna = (nUna + 1) % 4], p: e.p }), oreja: (e, S) => S.son('m_servo', { v: .22 * e.v + .05, r: 2.3, p: e.p }), olfatea: (e, S) => S.son('m_presion', { v: .16, r: e.sube ? 2.1 : 1.6, p: e.p }), chapa: (e, S) => S.son('m_tornillos', { v: .18 * e.v, r: 2, p: e.p }), botiquin: (e, S) => S.son('m_lata', { v: .2 * e.v, r: 1.5, p: e.p }), patina: (e, S) => S.son('m_arrastre', { v: .22 * e.v, r: 1.9, p: e.p }), frenazo: (e, S) => S.son('m_arrastre', { v: .5 * e.v, r: 1.4, p: e.p }), aviso: (e, S) => S.son('m_carga', { v: .5, r: 1.7, p: e.p }), salta: (e, S) => S.son('m_muelle', { v: .5, r: 1.2, p: e.p }),
  aterriza: (e, S) => { S.son('m_chapa', { v: .5, p: e.p }); S.son('golpeSeco', { v: .5, r: .9, p: e.p }); }, cae: (e, S) => S.cacharro(e.p, .9 * e.v, { suelto: .5 }), golpea: (e, S) => S.cacharro(e.p, .7 * e.v, { suelto: .6 }), resto: (e, S) => S.son(e.clase === 'oreja' ? 'm_lata' : 'm_viga', { v: .4 * e.v, r: 1.4, p: e.p }), choca: (e, S) => S.son('m_bidon', { v: .5 * e.v, p: e.p }), arrastra: (e, S) => S.son('m_arrastre', { v: .4, r: .9, p: e.p }), roza: (e, S) => S.son('m_arrastre', { v: .12, r: 1.6, p: e.p }), tropieza: (e, S) => S.son('m_traqueteo', { v: .25, r: 1.4, p: e.p }), sacude: (e, S) => S.son('m_traqueteo', { v: .5, r: 1.6, p: e.p }), rasca: (e, S) => S.son('m_lata', { v: .16, r: 1.9, p: e.p }), levanta: (e, S) => S.son('m_servo', { v: .4, r: 1.1, p: e.p }), ping: (e, S) => S.pitido(1850, 1840, .12, .05, 'sine', .6, e.p),
  golpe: (e, S) => S.son('m_chapa', { v: .4 * e.v, r: 1.3, p: e.p }), abolla: (e, S) => S.son('m_lata', { v: .5, r: 1.1, p: e.p }), dobla: (e, S) => S.son('m_chirrido', { v: .5, r: 1.3, p: e.p }), cuelga: (e, S) => S.son('m_desgarro', { v: .6, r: 1.2, p: e.p }), arranca: (e, S) => S.son('m_desgarro', { v: .9, p: e.p }), apaga: (e, S) => { S.son('emp', { v: .5, p: e.p }); S.pitido(480, 45, 1.2, .07, 'sawtooth', .6, e.p); },
  // capataz: cada placa tiene su nota, de la más grave (1) a la más aguda (4); así se sabe cuál sube sin mirarla
  abre_cuadra: (e, S) => S.son('m_presion', { v: .4, r: .6, p: e.p }), vara_guarda: (e, S) => S.son('m_tuerca', { v: .5, r: .8, p: e.p }), abre_suelta: (e, S) => S.son('m_servo', { v: .5, r: .55, p: e.p }), abre_hombro: (e, S) => S.son('m_viga', { v: .7, r: 1.1, p: e.p }), abre_vence: (e, S) => S.son('m_chirrido', { v: .7, r: .5, p: e.p }), abre_brazos: (e, S) => S.son('m_presion', { v: .5, r: .8, p: e.p }), abre_manos: (e, S) => { S.son('explosion', { v: .45, r: .55, p: e.p }); S.cacharro(e.p, 1.2, { suelto: .5 }); }, placa_corre: (e, S) => S.son('m_arrastre', { v: .4, r: PLACA[e.k] * 1.5, p: e.p }), placa_sube: (e, S) => S.son('m_cadena', { v: .5, r: PLACA[e.k] * 1.3, p: e.p }), placa_encaja: (e, S) => { S.son('m_viga', { v: 1, r: PLACA[e.k], p: e.p }); S.son('m_chapa', { v: .7, r: PLACA[e.k] * .9, p: e.p }); }, placa_atasca: (e, S) => S.son('m_chirrido', { v: .9, r: .8, p: e.p }), placa_falta: (e, S) => S.son('m_lata', { v: .5, r: .6, p: e.p }), placa_roce: (e, S) => S.son('m_chapa', { v: .12 * e.v, r: PLACA[e.k] * 1.8, p: e.p }), placa_cae: (e, S) => S.cacharro(e.p, .9, { suelto: .4, r: PLACA[e.k] }), abre_cabeza: (e, S) => S.son('m_servo', { v: .4, r: .7, p: e.p }), abre_cabeza_tope: (e, S) => S.son('golpeSeco', { v: .6, r: .8, p: e.p }), abre_asienta: (e, S) => S.son('m_presion', { v: .9, r: .5, p: e.p }),
  pisa: (e, S) => { S.son('golpeSeco', { v: .35 * e.v, r: .7, p: e.p }); S.son('m_tuerca', { v: .1 * e.v, r: .7, p: e.p }); }, puno: (e, S) => { S.son('golpeSeco', { v: .55 * e.v, r: .5, p: e.p }); S.son('m_presion', { v: .14 * e.v, r: 1.4, p: e.p }); }, baston: (e, S) => S.son('golpeSeco', { v: .4 * e.v, r: 1.9, p: e.p }), llaves: (e, S) => S.son('m_cadena', { v: .14 * e.v, r: 2.4, p: e.p }), silba: (e, S) => { S.pitido(2750, 2900, .62, .16 * e.v, 'sine', .7, e.p); S.pitido(2690, 2840, .62, .1 * e.v, 'triangle', .7, e.p); }, vara_sube: (e, S) => S.son('m_servo', { v: .4, r: 1.3, p: e.p }), vara_silba: (e, S) => S.silbido('barra', .9), vara_pega: (e, S) => S.son('golpeSeco', { v: .9, r: 1.3, p: e.p }), embolo: (e, S) => { S.son('m_presion', { v: .8, r: 1.3, p: e.p }); S.son('golpeSeco', { v: .7, r: .7, p: e.p }); }, remache_carga: (e, S) => S.son('m_tuerca', { v: .5, r: 1 + .15 * e.i, p: e.p }), remache: (e, S) => S.son('m_muelle', { v: .9, r: 1.5, p: e.p }),
  carga_rasca: (e, S) => S.son('m_arrastre', { v: .8, r: .6, p: e.p }), carga_sale: (e, S) => S.son('m_presion', { v: .9, r: .7, p: e.p }), barrido: (e, S) => S.silbido('barra', 1.2), golpe_sube: (e, S) => S.son('m_servo', { v: .7, r: .45, p: e.p }), golpe_suelo: (e, S) => { S.son('explosion', { v: .7, r: .6, p: e.p }); S.cacharro(e.p, 1.3, { suelto: .7 }); }, radiador_abre: (e, S) => S.son('m_presion', { v: 1, r: .8, p: e.p }), radiador_silba: (e, S) => S.pitido(1500, 1420, .24, .03 * e.v, 'sine', .4, e.p), radiador_cierra: (e, S) => S.son('m_servo', { v: .4, r: 1, p: e.p }), radiador_revienta: (e, S) => S.son('explosion', { v: 1, r: 1.1, p: e.p }), lama: (e, S) => S.son('m_chapa', { v: .4 * e.v, r: 1.5 + .12 * e.i, p: e.p }), vapor: (e, S) => S.son('m_presion', { v: 1, r: .45, p: e.p }), escudo: (e, S) => S.son('m_viga', { v: .6 * e.v, r: 1.5, p: e.p }), persiana_para: (e, S) => S.son('m_lata', { v: .4, r: 1.3, p: e.p }), pasador: (e, S) => S.son('m_tuerca', { v: .5, r: 1.3, p: e.p }), puerta: (e, S) => S.son('m_chapa', { v: .4 * e.v, r: .8, p: e.p }), taza: (e, S) => S.son('cristal', { v: .4, r: 1.5, p: e.p }), salto: (e, S) => S.son('golpeSeco', { v: .8, r: .6, p: e.p }), vence: (e, S) => S.son('m_chirrido', { v: .8, r: .6, p: e.p }), se_estampa: (e, S) => { S.son('explosion', { v: .5 * e.v, r: .5, p: e.p }); S.cacharro(e.p, 1.3 * e.v, { suelto: .8 }); }, repta: (e, S) => S.son('m_arrastre', { v: .5, r: .7, p: e.p }), ara: (e, S) => S.son('m_arrastre', { v: .7, r: .8, p: e.p }), vara_cae: (e, S) => S.son('golpeSeco', { v: .5, r: 1.7, p: e.p }),
  tintinea: (e, S) => S.son('m_cadena', { v: .3 * e.v, r: 1.8, p: e.p }), enrosca: (e, S) => S.son('m_tuerca', { v: .3, r: .9, p: e.p }), tambor: (e, S) => S.son('m_tuerca', { v: .5, r: .6, p: e.p }), farola: (e, S) => S.pitido(100, 100, .5, .04, 'square', .3, e.p), grapa: (e, S) => S.son('m_muelle', { v: .7, r: 1.9, p: e.p }), estalla: (e, S) => { S.son('cristal', { v: .9, p: e.p }); S.son('explosion', { v: .4, r: 1.5, p: e.p }); }, espiral: (e, S) => S.pitido(330, 90, 2.8, .05, 'sawtooth', .5, e.p), acelera: (e, S) => S.pitido(120, 190, .4, .04, 'sawtooth', .4, e.p), marca: (e, S) => S.son('m_carga', { v: .5, r: 1.3, p: e.p })
};
export const suena = (e, S) => { if (e.quien !== 'capataz' || !capataz(e)) CON[e.n]?.(e, S); };      // el Capataz tiene voz propia; lo que no le suene cae aquí
