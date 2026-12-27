// Moverse sin peso. Aquí no se dibuja ni suena nada: solo masas, empujones y una cuerda. En el vacío tu rumbo cambia únicamente si empujas algo:
// una roca con las piernas, un trasto al lanzarlo, la cuerda al recoger, el gas de una bombona o, en último caso, tu propio aire.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, C = THREE.MathUtils.clamp, L = THREE.MathUtils.lerp;

/** Todo lo que se puede tocar para ajustar el juego. Metros, kilos, segundos */
export const N = {
  M: 90, R: .42, SEP: .74, ALC: 1.2,                                      // tú · radio · del ojo a la roca agarrada · hasta dónde llega la mano
  SALTO0: 2, SALTO1: 7, CARGA: .6, REBOTE: 1.2, TINO: .22, VMAX: 11,      // salto flojo y lleno · lo que tarda en cargar · premio por empujar justo al llegar · margen para acertarlo
  TREPA: 1.7, ASIS: 3.4,                                                  // andar con las manos por la roca · grados que perdona la puntería del salto
  LARGO: 32, TIRO: 60, RECOGE: 6, SUELTA: 4.5, FUERZA: 1000, TOQUE: .18,  // cuerda: largo, velocidad del garfio, recoger, dar cuerda, fuerza del motor (N); un toque más corto que esto la desengancha
  GRANDE: 1500, AMARRE: 150, CABO: 4,                                     // desde qué masa la cuerda te lleva a ti aunque estés agarrado · desde cuál te puedes agarrar · largo del mosquetón
  BRAZO: [70, 430], VBRAZO: 13, GAS: 3.4, TGAS: 2.6,                      // energía del lanzamiento (J) flojo y fuerte · tope · bombona: m/s² y segundos
  LUZ: 30, PURGA: 1.8, RESCATE: 1, GOLPE: 8.5, ASFIXIA: 8,                // segundos por luz de aire · m/s que da soltar una · luces que cuesta que te traiga la cuerda · golpe que duele · margen sin aire
  PERDIDO: 5,
  FRENO: 640, HOLGURA: 5, TIRON: 3.2, JUNTOS: 1.12, GASH: 3.2,            // Hank: fuerza con la que lo frenas dando cuerda (N) · metros que puedes dar · tirón que te arranca de la roca · premio si salta contigo · m/s² de su bombona
  PUNO: 230, RETRO: .4                                                    // puñetazo (kg·m/s): os separa a los dos · lo que te empuja hacia atrás cada disparo (m/s)
};
/** los números de salida del guion (tres-sitios.md §4), para compararlos con los de arriba */
export const NGUION = { SALTO1: 5, TREPA: 1.2, LARGO: 18, TIRO: 45, RECOGE: 4, PURGA: 1 };

const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new Q4(), _ray = new THREE.Ray(), _ta = new V3(), _tb = new V3(), _tc = new V3(), az = () => Math.random() - .5;

export class Cuerpo {
  /** geo: malla de choque en metros, ya escalada. macizo: malla cerrada (se sabe si estás dentro). suelto: cabe en una mano */
  constructor({ n, obj, geo, masa, radio, p, q, giro, suelto = false, macizo = false, fijo = false, tipo = '', centro = null }) {
    Object.assign(this, { n, obj, masa, suelto, macizo, fijo, tipo, centro }); this.geo = geo; this.bvh = new MeshBVH(geo, { maxLeafTris: 6 }); if (!radio) { geo.computeBoundingSphere(); radio = geo.boundingSphere.radius + geo.boundingSphere.center.length(); } this.radio = radio;
    this.p = p.clone(); this.q = q ? q.clone() : new Q4(); this.v = new V3(); this.w = new V3(); this.p0 = this.p.clone(); this.w0 = giro ? giro.clone() : new V3(); this.w.copy(this.w0); this.im = fijo ? 0 : 1 / masa; this.ii = fijo ? 0 : 1 / (.4 * masa * radio * radio); this.casa = !suelto; this.activo = true; this.iq = this.q.clone().invert();
  }
  local(p, o = new V3()) { return o.copy(p).sub(this.p).applyQuaternion(this.iq); }
  mundo(l, o = new V3()) { return o.copy(l).applyQuaternion(this.q).add(this.p); }
  velEn(p, o = new V3()) { return o.crossVectors(this.w, _d.copy(p).sub(this.p)).add(this.v); }
  /** empujón (kg·m/s) en un punto: mueve y hace girar */
  empuja(j, p) { if (this.fijo) return; this.v.addScaledVector(j, this.im); this.w.addScaledVector(_d.copy(p).sub(this.p).cross(j), this.ii); }
  /** cuánto cede en esa dirección si tiras de ese punto */
  cede(p, u) { if (this.fijo) return 0; _d.copy(p).sub(this.p).cross(u); return this.im + _d.lengthSq() * this.ii; }
  rayo(o, d, far) {
    _a.copy(this.p).sub(o); const t = _a.dot(d), h = _a.lengthSq() - t * t; if (h > this.radio * this.radio || t < -this.radio || t - this.radio > far) return null;
    this.local(o, _ray.origin); _ray.direction.copy(d).applyQuaternion(this.iq); const r = this.bvh.raycastFirst(_ray, THREE.DoubleSide); if (!r || r.distance > far) return null; const n = r.face.normal.clone().applyQuaternion(this.q); if (n.dot(d) > 0) n.negate(); return { b: this, d: r.distance, p: o.clone().addScaledVector(d, r.distance), n };
  }
  /** punto de la superficie más cercano, con su normal hacia ti. d < 0: estás dentro */
  cerca(p, max) {
    if (_a.copy(p).distanceToSquared(this.p) > (this.radio + max) ** 2) return null; const l = this.local(p, _b), r = this.bvh.closestPointToPoint(l, {}, 0, this.macizo ? Math.max(max, this.radio) : max); if (!r) return null; let d = r.distance; const n = new V3().copy(l).sub(r.point);
    if (this.macizo || d < 1e-4) { const g = this.geo, i = g.index, P = g.attributes.position, k = r.faceIndex * 3; _ta.fromBufferAttribute(P, i.getX(k)); _tb.fromBufferAttribute(P, i.getX(k + 1)).sub(_ta); _tc.fromBufferAttribute(P, i.getX(k + 2)).sub(_ta); _tb.cross(_tc).normalize(); if (d < 1e-4) n.copy(_tb); else if (n.dot(_tb) < 0 && l.lengthSq() < r.point.lengthSq()) { n.negate(); d = -d; } }
    if (d > max) return null; n.normalize().applyQuaternion(this.q); return { b: this, d, n, p: this.mundo(r.point) };
  }
}

export class Ingravidez {
  constructor({ cuerpos, inicio, centro = new V3(), limite = 95, casa = null, di = () => {} }) {
    this.B = cuerpos; this.di = di; this.centro = centro; this.limite = limite; this.casa = casa; this.p = inicio.clone(); this.v = new V3(); this.t = 0; this.agarre = null; this.carga = 0; this.cargando = false; this.tBuf = 0; this.tVuelo = 0; this.sale = { b: null, t: 0 }; this.vin = 0; this.tAg = 9; this.mano = null; this.cargaD = -1; this.gasea = false; this.aire = 8; this.esfuerzo = 0; this.tPerd = 0; this.rescate = false; this.sinAire = 0; this.apunta = null; this.prev = null; this.tPrev = 0; this.ult = null;
    this.cu = { est: 'no', b: null, l: new V3(), p: new V3(), v: new V3(), L: 0, piv: [], t: 0, ten: 0, rec: false, tH: 0, primer: false, tir: 0 }; this.am = []; this.hk = null; this.ayuda = null; this.tAyuda = 0; this.balas = 4; this.cables = []; this.cuenta = { saltos: 0, atiempo: 0, cuerdas: 0, enganches: 0, rescates: 0, purgas: 0, lanzados: 0, metros: 0, vmax: 0, agarres: 0, cortes: 0, frenadas: 0, tirones: 0, juntos: 0, taras: 0, golpes: 0, tiros: 0 };
  }
  get M() { return N.M + (this.mano?.masa || 0); }
  get libre() { return !this.agarre; }
  get atado() { return this.am.find(t => !t.a)?.b || null; }
  /** lo primero que corta esa línea */
  rayo(o, d, far, filtro = null) { let m = null; for (const b of this.B) { if (!b.activo || b === this.mano || filtro && !filtro(b)) continue; const h = b.rayo(o, d, m ? m.d : far); if (h && (!m || h.d < m.d)) m = h; } return m; }

  // ================================================ agarrarse, trepar y saltar
  agarra(c, m) {
    const era = this.rescate, b = c.b, vb = b.velEn(c.p, new V3()), dv = this.v.clone().sub(vb), vn = -dv.dot(c.n), s = dv.length(); b.empuja(dv.clone().multiplyScalar(this.M), c.p); this.v.copy(vb); this.agarre = { b, l: b.local(c.p), n: c.n.clone().applyQuaternion(b.iq), sep: Math.max(.45, c.d), vs: -Math.min(4.5, Math.max(0, vn)) * .55 }; this.vin = s; this.tAg = 0; this.ult = b; this.cuenta.agarres++; this.rescate = false; this.tPerd = 0;
    if (this.hk) { this.hk.lleg = { t: 0, v: this.hk.b.v.distanceTo(vb), tiron: false, freno: 0 }; this.hk.listo = false; this.ayuda = null; }
    const cu = this.cu; if (cu.est === 'fija' && (cu.b === b || this.trae)) this.soltarCuerda(true); this.trae = false; if (s > N.GOLPE && !era) { this.aire = Math.max(.3, this.aire - .5); this.di('duele', { s }); } this.di('agarra', { s, p: c.p, n: c.n, b }); if (this.tBuf > 0) { this.tBuf = 0; this.carga = Math.max(this.carga, this.guardada || 0); this.salta(m, true); }
  }
  suelta(empuje = 0) { const g = this.agarre; if (!g) return; const p = g.b.mundo(g.l), n = g.n.clone().applyQuaternion(g.b.q); this.v.copy(g.b.velEn(p, new V3())).addScaledVector(n, empuje); this.agarre = null; this.sale = { b: g.b, t: .45 }; this.tVuelo = 0; }
  /** la puntería perdona un poco: si ibas a pasar rozando una roca, te endereza lo justo */
  asistir(d, o = this.p, lim = N.ASIS, propio = this.agarre?.b) {
    if (this.rayo(o, d, 55, b => b !== propio && b.masa >= N.AMARRE)) return d; let m = null; for (const b of this.B) { if (b === propio || b.masa < N.AMARRE || !b.activo) continue; _a.copy(b.p).sub(o); const t = _a.dot(d); if (t < 2 || t > 50) continue; const f = Math.sqrt(Math.max(0, _a.lengthSq() - t * t)), rr = b.radio * .55, g = Math.atan2(f - rr, t) * 57.3; if (g < lim && (!m || g + t * .03 < m.k)) m = { k: g + t * .03, b, f, t, rr }; } if (!m) return d;
    const u = m.b.p.clone().sub(o).addScaledVector(d, -m.t), k = (m.f - m.rr) / Math.max(m.f, .001); return d.clone().multiplyScalar(m.t).addScaledVector(u, k).normalize();
  }
  salta(m, atiempo = false) {
    const g = this.agarre; if (!g) return false; const pc = g.b.mundo(g.l), n = g.n.clone().applyQuaternion(g.b.q); let d = m.mira.clone(); if (d.dot(n) < .12 || g.b.rayo(this.p, d, 2.2)) { this.di('tapado'); this.carga = 0; return false; }
    d = this.asistir(d); const k = this.carga, cos = Math.max(0, d.dot(n)); let s = L(N.SALTO0, N.SALTO1, Math.pow(k, .85)) * (.82 + .18 * cos); atiempo ||= this.tAg < N.TINO && k > .15; if (atiempo) s = Math.min(N.VMAX - 1, s * N.REBOTE + .3 * Math.min(6, this.vin)); const con = this.hk?.listo; if (con) s = Math.min(N.VMAX - 1, s * N.JUNTOS);
    const mu = 1 / (1 / this.M + g.b.cede(pc, d)), vb = g.b.velEn(pc, new V3()); g.b.empuja(d.clone().multiplyScalar(-s * mu), pc); this.v.copy(vb).addScaledVector(d, s * mu / this.M); if (con) { this.hk.b.v.copy(this.v); this.hk.listo = false; this.cuenta.juntos++; this.di('juntos', { b: this.hk.b }); } this.agarre = null; this.sale = { b: g.b, t: .5 }; this.tVuelo = 0; this.carga = 0; this.esfuerzo = Math.min(1, this.esfuerzo + .12 + .2 * k); this.cuenta.saltos++; if (atiempo) this.cuenta.atiempo++; this.di('salta', { s, k, atiempo, p: pc, n, b: g.b, d }); return true;
  }
  trepa(dt, m) {
    const g = this.agarre, x = m.mover.x, y = this.frena ? 0 : m.mover.y; this.trepando = false; if (!x && !y || this.cargando && this.carga > .25) return; const n = g.n.clone().applyQuaternion(g.b.q), t = new V3().copy(m.mira).addScaledVector(n, -m.mira.dot(n)); if (t.length() < .55) t.addScaledVector(m.arr, 1).addScaledVector(n, -m.arr.dot(n)); t.normalize().multiplyScalar(y).addScaledVector(m.der, x); t.addScaledVector(n, -t.dot(n)); const a = t.length(); if (a < .05) return; t.multiplyScalar(Math.min(1, a) / a);
    const c = g.b.cerca(t.clone().multiplyScalar(N.TREPA * dt).add(this.p), 1.8); if (!c) return; g.l.copy(g.b.local(c.p)); g.n.lerp(c.n.applyQuaternion(g.b.iq), 1 - Math.exp(-14 * dt)).normalize(); g.sep = Math.max(.5, c.d); this.trepando = true; const antes = Math.floor(this.trep || 0); this.trep = (this.trep || 0) + dt * N.TREPA / .62; if (Math.floor(this.trep) !== antes) this.di('mano', { p: c.p, b: g.b, lado: Math.floor(this.trep) % 2 });
  }

  // ================================================ la cuerda. Solo tira: nunca empuja
  lanzaCuerda(m) { const cu = this.cu, h = this.apunta, fin = h && h.d < N.LARGO + 2 ? h.p : this.p.clone().addScaledVector(m.mira, N.LARGO); cu.est = 'vuela'; cu.p.copy(m.boca); cu.v.copy(fin).sub(m.boca).normalize().multiplyScalar(N.TIRO); cu.t = 0; cu.piv.length = 0; cu.b = null; cu.primer = true; cu.ten = 0; this.trae = false; this.cuenta.cuerdas++; this.di('lanza', { p: m.boca, d: cu.v }); }
  soltarCuerda(calla = false) { const cu = this.cu; if (cu.est === 'no' || cu.est === 'vuelve') return; if (cu.est === 'fija') cu.b.mundo(cu.l, cu.p); cu.est = 'vuelve'; cu.t = 0; cu.b = null; cu.piv.length = 0; cu.rec = false; cu.ten = 0; this.rescate = false; if (!calla) this.di('desengancha', { p: cu.p }); }
  /** alguien te corta la cuerda por ese punto: lo que quede fuera se va flotando y tú sigues con la velocidad que llevaras */
  cortaCuerda(p) { const cu = this.cu; if (cu.est !== 'fija') return false; const c = this.camino().map(v => v.clone()); this.soltarCuerda(true); this.cuenta.cortes++; this.di('cortada', { p: p || c[c.length - 1], camino: c }); return true; }
  engancha(h) { const cu = this.cu; cu.est = 'fija'; cu.b = h.b; h.b.local(h.p, cu.l); cu.n = h.n.clone().applyQuaternion(h.b.iq); cu.p.copy(h.p); cu.L = this.p.distanceTo(h.p) + .1; cu.t = 0; cu.tir = 0; cu.piv.length = 0; this.cuenta.enganches++; this.di('engancha', { p: h.p, n: h.n, b: h.b, d: cu.L, vuelo: this.libre }); }
  vuelaCuerda(dt) {
    const cu = this.cu, paso = cu.v.length() * dt, d = cu.v.clone().normalize(); let h = this.rayo(cu.p, d, paso + .05, b => !(b === this.agarre?.b && cu.t < .03));
    for (const b of this.B) if (b.masa < 400 && b.activo && b !== this.mano) { _a.copy(b.p).sub(cu.p); const t = C(_a.dot(d), 0, paso); if (_a.addScaledVector(d, -t).length() < b.radio * .8 + .2 && (!h || t < h.d)) h = { b, d: t, n: d.clone().negate(), p: b.p.clone().addScaledVector(d, -b.radio * .4) }; }
    if (h) return this.engancha(h); cu.p.addScaledVector(d, paso); cu.t += dt; if (cu.p.distanceTo(this.p) > N.LARGO) { this.soltarCuerda(true); this.di('corta', {}); }
  }
  /** puntos de la cuerda desde ti hasta el garfio, doblando en cada canto que toca */
  camino(o = this.p) { const cu = this.cu, r = [o]; for (let i = cu.piv.length - 1; i >= 0; i--) r.push(cu.piv[i].w); r.push(cu.p); return r; }
  dobla() {
    const cu = this.cu, big = b => b.masa >= N.GRANDE, pv = cu.piv; for (const v of pv) v.b.mundo(v.l, v.w); const F = pv.length ? pv[pv.length - 1].w : cu.p, d = F.clone().sub(this.p), D = d.length(); if (D < .5) return; d.divideScalar(D); const h = this.rayo(this.p, d, D - .25, big);
    if (h) { if (pv.length < 7) { const c = h.b.cerca(h.p, 1), n = c ? c.n : h.n, w = h.p.clone().addScaledVector(n, .08); if (w.distanceTo(F) > .35 && w.distanceTo(this.p) > .4) pv.push({ b: h.b, l: h.b.local(w), w, t: 0 }); } return; }
    if (pv.length) { const u = pv[pv.length - 1]; if (++u.t > 6) { const G = pv.length > 1 ? pv[pv.length - 2].w : cu.p, e = G.clone().sub(this.p), E = e.length(); e.divideScalar(E); if (!this.rayo(this.p, e, E - .25, big)) { const x = u.w.clone().add(this.p).add(G).divideScalar(3).sub(this.p), Z = x.length(); if (!this.rayo(this.p, x.divideScalar(Z), Z, big)) pv.pop(); } } }
  }
  tira(h) {
    const cu = this.cu, b = cu.b, g = this.agarre; b.mundo(cu.l, cu.p); if (this.carril) { cu.tot = cu.L = cu.p.distanceTo(this.p); return; } if (g && g.b === b) return; const c = this.camino(), k = c.length; let tot = 0; for (let i = 1; i < k; i++) tot += c[i].distanceTo(c[i - 1]); cu.tot = tot; cu.ten *= Math.exp(-14 * h); const vr = cu.rec ? N.RECOGE * (this.rescate ? 1.35 : 1) * Math.min(1, cu.tir += h / .22) : (cu.tir = 0); if (cu.rec) cu.L = Math.max(1, Math.min(cu.L, tot + .02) - vr * h, tot - .3); if (tot < cu.L) return;
    if (g && cu.rec && b.masa >= N.GRANDE && !this.cargando) { this.suelta(.5); this.di('despega', {}); }
    const u = c[1].clone().sub(c[0]).normalize(), w = c[k - 2].clone().sub(c[k - 1]).normalize(), a = this.agarre, pg = a ? a.b.mundo(a.l) : null, ip = pg ? a.b.cede(pg, u) : 1 / this.M, ib = b.cede(cu.p, w), ce = -(pg ? a.b.velEn(pg, new V3()) : this.v).dot(u) - b.velEn(cu.p, new V3()).dot(w);      // ce: lo deprisa que se alarga
    let j = Math.max(0, ce + Math.min(1.2, (tot - cu.L) * 6)) / (ip + ib); if (cu.rec) j += Math.min(N.FUERZA * (this.rescate ? 1.6 : 1) * h, Math.max(0, vr + Math.min(ce, 0)) / (ip + ib)); if (j <= 0) return; cu.ten = Math.max(cu.ten, Math.min(6000, j / h));
    if (pg) a.b.empuja(u.clone().multiplyScalar(j), pg); else this.v.addScaledVector(u, j / this.M); b.empuja(w.multiplyScalar(j), cu.p); if (b.suelto && tot < 1.5 && !this.mano) this.coge(b);
  }

  // ================================================ atar a alguien: un cabo corto, con peso y con vida propia al otro lado
  ataA(b, a = null, la = null, lb = b.lazo?.clone() || new V3(0, .35, 0), largo = N.CABO) { const t = { a, la, b, lb, L: largo, ten: 0 }; this.am.push(t); if (!a && b.tipo === 'persona') { this.hk = t; t.listo = false; t.lleg = { t: 0, v: 0, tiron: false, freno: 0 }; } this.di('ata', { b, a }); return t; }
  desata(b) { const i = this.am.findIndex(t => t.b === b); if (i >= 0) { if (this.am[i] === this.hk) this.hk = null; this.am.splice(i, 1); this.di('desata', { b }); } }
  tensa(h) {
    for (const t of this.am) {
      const A = t.a ? t.a.mundo(t.la, _ta) : _ta.copy(this.p), B = t.b.mundo(t.lb, _tb), u = _tc.copy(B).sub(A), D = u.length(), H = t === this.hk; t.ten *= Math.exp(-10 * h); if (H && !this.frena && t.L > N.CABO) t.L = Math.max(N.CABO, t.L - 1.8 * h); if (D < t.L || D < .01) continue; u.divideScalar(D);
      let g = t.a ? null : this.agarre; const va = t.a ? t.a.velEn(A, _a) : g ? g.b.velEn(A, _a) : _a.copy(this.v), ce = t.b.velEn(B, _b).sub(va).dot(u); let j;
      if (H && g && !this.frena && ce > 1.1 && t.lleg && !t.lleg.tiron) { t.lleg.tiron = true; const fuera = ce > N.TIRON; this.cuenta.tirones++; this.di('tiron', { s: ce, fuera, b: t.b }); if (fuera) { this.suelta(0); this.v.copy(va); g = null; } }      // nadie lo ha frenado: se da al final de la cuerda, y si viene fuerte te arranca
      const ia = t.a ? t.a.cede(A, u) : g ? g.b.cede(A, u) : 1 / this.M, k = ia + t.b.cede(B, u);
      if (H && this.frena && D < N.CABO + N.HOLGURA) { t.L = Math.max(t.L, D); j = Math.min(N.FRENO * h, Math.max(0, ce) / k); if (t.lleg && ce > .3) t.lleg.freno += h; } else j = Math.max(0, ce * 1.05 + Math.min(1, (D - t.L) * 5)) / k; if (!j) continue; t.ten = Math.max(t.ten, j / h);
      const J = u.clone().multiplyScalar(j), pa = A.clone(); if (t.a) t.a.empuja(J, pa); else if (g) g.b.empuja(J, pa); else this.v.addScaledVector(J, 1 / this.M); t.b.empuja(J.negate(), B.clone());
    }
  }
  /** Hank en la otra punta: frenarlo bien tiene premio (salta contigo y no pesa); y cuando os perdéis, abre su bombona. La primera vez, al revés */
  lleva(dt, m) {
    const t = this.hk; this.frena = !!t && (m.dar || m.mover.y < -.4) && (!!this.agarre || this.cu.est !== 'fija'); if (!t) return; const b = t.b, g = this.agarre; this.tAyuda -= dt;
    if (g) { const vb = g.b.velEn(b.p, _a), vr = _b.copy(b.v).sub(vb), D = b.p.distanceTo(this.p); b.v.addScaledVector(vr, -Math.min(.9, .55 * dt)); if (t.lleg) { t.lleg.t += dt; if (!t.listo && (vr.length() < .75 && t.lleg.t > (t.lleg.tiron ? 2.4 : .3) || t.lleg.t > 5) && D < N.CABO + 1.5) { t.listo = true; const limpio = t.lleg.v > 1.4 && !t.lleg.tiron && t.lleg.freno > .1; if (limpio) this.cuenta.frenadas++; this.di('hankListo', { limpio, b }); } } }
    const y = this.ayuda; if (y) { y.t += dt; const mal = y.t < y.mal, d = y.d; if (y.t > y.mal && !y.bien) { y.bien = true; this.di('hankBien', { b }); } for (const v of [this.v, b.v]) v.addScaledVector(d, (mal ? -.6 : 1) * N.GASH * dt); this.di('hankGas', { b, d, s: mal ? -1 : 1 }); if (y.t > y.mal + 1.5 || g || this.rescate) this.ayuda = null; }
    else if (!g && this.tPerd > 1.5 && this.tAyuda < 0 && !this.rescate && this.cu.est !== 'fija') { let o = null, q = 1e9; for (const x of this.B) { if (!x.activo || x.masa < N.GRANDE) continue; const e = _a.copy(x.p).sub(this.p), k = e.length() - x.radio - e.dot(this.v) * .8; if (k < q) { q = k; o = x; } } if (o) { this.ayuda = { t: 0, d: o.p.clone().sub(this.p).normalize(), mal: this.yaAyudo ? 0 : .55, bien: !!this.yaAyudo }; this.tAyuda = 14; this.di('hankAbre', { b, mal: !this.yaAyudo }); this.yaAyudo = true; } }
  }
  /** cable entre dos rocas. Mientras a una le quede alguno, no se va */
  cable(a, b) { const u = b.p.clone().sub(a.p).normalize(), ha = a.rayo(a.p.clone().addScaledVector(u, a.radio * 1.6), u.clone().negate(), 99), hb = b.rayo(b.p.clone().addScaledVector(u, -b.radio * 1.6), u, 99); if (!ha || !hb) return null; const c = { a, b, la: a.local(ha.p), lb: b.local(hb.p), roto: false }; this.cables.push(c); return c; }
  cortaCable(c) { if (c.roto) return; c.roto = true; this.cuenta.cortes++; for (const b of [c.a, c.b]) if (!this.cables.some(o => !o.roto && (o.a === b || o.b === b)) && !b.fijo) { b.casa = false; b.v.addScaledVector(b.p.clone().sub((b === c.a ? c.b : c.a).p).normalize(), .35); b.w.add(new V3(az(), az(), az()).multiplyScalar(.25)); } this.di('cable', { c }); }

  // ================================================ la mano derecha
  cosaCerca(m, max = 2.2) { let r = null; for (const b of this.B) { if (!b.suelto || !b.activo || b === this.mano) continue; _a.copy(b.p).sub(this.p); const d = _a.length(), k = _a.dot(m.mira) / Math.max(d, .01); if (d < max && k > .7 && (!r || d - k < r.k)) r = { b, d, k: d - k }; } return r?.b || null; }
  coge(b) { if (this.mano) return; if (!this.agarre) this.v.lerp(b.v, b.masa / (N.M + b.masa)); if (this.cu.b === b) { this.cu.p.copy(b.p); this.soltarCuerda(true); } this.mano = b; b.casa = false; b.preso = null; this.cargaD = -1; this.recien = true; this.di('coge', { b }); }
  lanza(m, k = .5) {
    const b = this.mano; if (!b) return; const e = L(N.BRAZO[0], N.BRAZO[1], k), s = Math.min(N.VBRAZO, Math.sqrt(2 * e / b.masa)), d = m.mira.clone(); this.mano = null; b.p.copy(this.p).addScaledVector(d, .75 + b.radio * .5).addScaledVector(m.der, .22).addScaledVector(m.arr, -.12); b.v.copy(this.v).addScaledVector(d, s * N.M / (N.M + b.masa)); b.w.set(az(), az(), az()).multiplyScalar(3 + 4 * k); b.tLanz = .4;
    const j = d.clone().multiplyScalar(-s * b.masa * N.M / (N.M + b.masa)); if (this.agarre) this.agarre.b.empuja(j, this.p); else this.v.addScaledVector(j, 1 / N.M); this.cuenta.lanzados++; this.esfuerzo = Math.min(1, this.esfuerzo + .15 * k); this.di('lanza_cosa', { b, s, k, dv: this.agarre ? 0 : j.length() / N.M });
  }
  /** pegar flotando os separa a los dos: él sale para allá y tú para acá. Agarrado, el golpe entero se lo lleva él */
  pega(m) {
    let r = null; for (const b of this.B) { if (b.tipo !== 'robot' || !b.activo) continue; const c = b.cerca(this.p, 1.7); if (c && _a.copy(b.p).sub(this.p).normalize().dot(m.mira) > .55 && (!r || c.d < r.d)) r = c; } if (!r) return false; const b = r.b, d = m.mira.clone(), j = N.PUNO; b.casa = false; if (b.preso) b.preso = null; b.empuja(d.clone().multiplyScalar(j), r.p);
    if (this.agarre && this.agarre.b !== b) this.agarre.b.empuja(d.clone().multiplyScalar(-j), this.p); else { if (this.agarre) this.suelta(0); this.v.addScaledVector(d, -j / this.M); } this.cuenta.golpes++; this.esfuerzo = Math.min(1, this.esfuerzo + .12); this.di('pega', { b, p: r.p, d, libre: !this.agarre }); return true;
  }
  /** sin aire que lo frene, el tiro va recto hasta que da. Y a ti te empuja hacia atrás */
  dispara(m) {
    if (this.balas < 1) { this.di('sinBalas'); return false; } this.balas--; this.tPist = 1.8; this.culata = 1; this.cuenta.tiros++; const h = this.rayo(this.p, m.mira, 220, b => b !== this.agarre?.b); if (this.agarre) this.agarre.b.empuja(m.mira.clone().multiplyScalar(-N.RETRO * this.M), this.p); else this.v.addScaledVector(m.mira, -N.RETRO); if (h) h.b.empuja(m.mira.clone().multiplyScalar(9), h.p); this.di('dispara', { h, d: m.mira.clone() }); return true;
  }
  derecha(dt, m) {
    if (m.dispara) this.dispara(m);
    const D = m.derecha, b = this.mano; this.gasea = false; if (!b) { this.cargaD = -1; if (D.nuevo) { const o = this.cosaCerca(m); if (o) this.coge(o); else if (!this.pega(m)) this.di('nada'); } return; } if (this.recien) { if (!D.mano) this.recien = false; return; }
    if (b.tipo === 'botella' && !b.vacia) { if (D.nuevo) { b.vacia = true; this.aire = Math.min(8, this.aire + 4); this.recien = true; this.di('respira', { b }); } return; }
    if (b.gas > 0) {
      if (D.mano) { this.gasea = true; b.gas -= dt / N.TGAS; b.masa = 13.5 + 12.5 * Math.max(0, b.gas); b.im = 1 / b.masa; const s = m.mover.y < -.3 ? -1 : 1; this.sentido = s; const a = m.mira.clone().multiplyScalar(s * N.GAS * dt); if (this.agarre) this.agarre.b.empuja(a.multiplyScalar(this.M), this.p); else this.v.add(a); if (b.gas <= 0) { b.gas = 0; this.di('sinGas', { b }); this.recien = true; } } if (m.tirar) this.lanza(m, .8); return;
    }
    if (m.tirar) return this.lanza(m, .7); if (D.nuevo) this.cargaD = 0; if (this.cargaD >= 0 && D.mano) this.cargaD = Math.min(1, this.cargaD + dt / .6); else if (this.cargaD >= 0) { this.lanza(m, this.cargaD); this.cargaD = -1; }
  }

  // ================================================ un fotograma
  /** m = { mira, der, arr, boca, mover: {x, y}, salto, cuerda, derecha: { mano, nuevo, suelto }, tirar, purga, soltar, dar } */
  paso(dt, m) {
    this.cabina?.paso(dt, m); this.t += dt; this.tAg += dt; this.tPist = Math.max(0, (this.tPist || 0) - dt); this.lleva(dt, m); const cu = this.cu, S = m.salto, K = m.cuerda;
    // salto: se puede cargar ya en el aire, y si sueltas justo al llegar sales rebotado sin pararte
    this.tBuf -= dt; if (S.nuevo) { this.cargando = true; this.carga = 0; if (this.libre && cu.est === 'fija' && cu.b.masa >= N.AMARRE && !this.rescate) this.soltarCuerda(); } if (S.mano && this.cargando) this.carga = Math.min(1, this.carga + dt / N.CARGA); if (S.suelto && this.cargando) { this.cargando = false; if (this.agarre) this.salta(m); else { this.tBuf = N.TINO; this.guardada = this.carga; this.carga = 0; } }
    if (m.soltar && this.agarre) { this.suelta(.35); this.di('suelta', {}); }
    // cuerda: pulsar lanza; mantener recoge; un toque la desengancha
    if (!this.rescate) {
      if (K.nuevo) { cu.tH = 0; if (cu.est === 'no' || cu.est === 'vuelve') this.lanzaCuerda(m); else if (cu.est === 'fija') cu.primer = false; } if (K.mano) cu.tH += dt; if (K.suelto && cu.est === 'fija' && !cu.primer && cu.tH < N.TOQUE) this.soltarCuerda();
      cu.rec = cu.est === 'fija' && (K.mano && (cu.primer ? cu.t > .1 : cu.tH > N.TOQUE) || this.libre && m.mover.y > .4 && !this.gasea); cu.dar = cu.est === 'fija' && (m.dar || this.libre && m.mover.y < -.4 && !this.gasea); if (cu.dar) { cu.L = Math.min(N.LARGO + 6, Math.max(cu.L, cu.tot || 0) + N.SUELTA * dt); cu.rec = false; }
    } else cu.rec = true;
    if (cu.est === 'fija') cu.t += dt; if (cu.rec && !this.agarre) this.trae = true; if (cu.est === 'vuelve') { cu.t += dt; if (cu.t > .3) cu.est = 'no'; } if (cu.est === 'vuela') this.vuelaCuerda(dt); if (cu.est === 'fija') { cu.b.mundo(cu.l, cu.p); this.dobla(); if (cu.b === this.mano) this.soltarCuerda(true); }
    this.derecha(dt, m); if (m.purga) this.purga(m); if (this.agarre && !this.agarre.cab) this.trepa(dt, m); else this.trepando = false;
    const n = Math.max(1, Math.ceil(dt * 119)), h = dt / n; for (let i = 0; i < n; i++) this.sub(h, m); this.mirarDelante(m); this.respira(dt); this.vigila(dt); const s = this.v.length(); if (this.libre) this.cuenta.metros += s * dt; this.cuenta.vmax = Math.max(this.cuenta.vmax, s); this.cabina?.despues();
  }
  /** lo que tienes delante, con un poco de ayuda para las cosas pequeñas */
  mirarDelante(m) {
    const ag = this.agarre?.b; let a = this.rayo(this.p, m.mira, 60); if (a && a.b === ag && a.d < 1.6) a = null;
    for (const b of this.B) if (b.masa < 400 && b.activo && b !== this.mano && b !== ag) { _a.copy(b.p).sub(this.p); const t = _a.dot(m.mira); if (t < .3 || t > N.LARGO || a && t > a.d + b.radio) continue; const f = _a.addScaledVector(m.mira, -t).length() - b.radio; if (Math.atan2(f, t) < .03) a = { b, d: t, p: b.p.clone(), n: m.mira.clone().negate() }; }
    if (!a) { const e = this.asistir(m.mira, this.p, 2.4, ag); if (e !== m.mira) a = this.rayo(this.p, e, 60); } this.apunta = a;
  }
  sub(h, m) {
    for (const b of this.B) {
      if (!b.activo || b.fijo || b === this.mano) continue; if (b.preso) { _a.copy(b.p0).sub(b.p); if (_a.length() > b.preso.d) { const q = b.preso; b.preso = null; b.casa = false; q.alSoltarse?.(b); } else { b.v.addScaledVector(_a, 5 * h).multiplyScalar(1 - .9 * h); b.w.multiplyScalar(1 - .9 * h); } }
      else if (b.casa) { b.v.addScaledVector(_a.copy(b.p0).sub(b.p), .08 * h).multiplyScalar(1 - .3 * h); b.w.lerp(b.w0, .22 * h); } else { _a.copy(b.p).sub(this.centro); const d = _a.length(); if (d > this.limite) b.v.addScaledVector(_a, -.35 / d * h * (d - this.limite)).multiplyScalar(1 - .2 * h); if (b.tipo === 'persona' || b.tipo === 'traje') b.w.multiplyScalar(1 - .5 * h); }
      if (b.v.lengthSq() < 1e-9 && b.w.lengthSq() < 1e-9) continue; b.p.addScaledVector(b.v, h); const w = b.w.length(); if (w > 6) b.w.multiplyScalar(6 / w); if (w > 1e-5) { b.q.premultiply(_q.setFromAxisAngle(_a.copy(b.w).divideScalar(w), Math.min(w, 6) * h)).normalize(); b.iq.copy(b.q).invert(); } if (!b.casa || b.preso) this.rebota(b, h);
    }
    if (this.cu.est === 'fija') this.tira(h); if (this.am.length) this.tensa(h); const g = this.agarre;
    if (g?.cab) { this.p.copy(this.cabina.ojo); this.v.set(0, 0, 0); return; }                      // dentro de la nave se anda: lo lleva espacio_nave.js
    if (g) { const b = g.b, pc = b.mundo(g.l, _c), sep = N.SEP - (this.cargando ? .2 * this.carga : 0); g.vs += ((sep - g.sep) * 150 - g.vs * 19) * h; g.sep = Math.max(.5, g.sep + g.vs * h); this.p.copy(pc).addScaledVector(_a.copy(g.n).applyQuaternion(b.q), g.sep); b.velEn(pc, this.v); return; }
    this.tVuelo += h; this.sale.t -= h; if (this.v.length() > N.VMAX) this.v.setLength(N.VMAX); this.p.addScaledVector(this.v, h); let mejor = null;
    for (const b of this.B) {
      if (!b.activo || b === this.mano) continue; if (b.suelto || b.masa < N.AMARRE) { _a.copy(this.p).sub(b.p); const d = _a.length(), r = b.radio * .75 + .3; if (d < r && !(b.tLanz > 0)) { const n = _a.divideScalar(d || 1).clone(), vr = _b.copy(this.v).sub(b.v).dot(n); if (vr < 0) { const j = -1.25 * vr / (1 / this.M + b.im); this.v.addScaledVector(n, j / this.M); b.v.addScaledVector(n, -j * b.im); b.w.addScaledVector(_b.set(az(), az(), az()), 2); this.di('roza', { b, s: -vr }); } } continue; }
      const c = b.cerca(this.p, N.ALC); if (!c) continue; const vr = _a.copy(this.v).sub(b.velEn(c.p, _b)).dot(c.n); if (b === this.sale.b && this.sale.t > 0 && vr > -.2 && c.d > 0) continue; const colgado = this.cu.est === 'fija' && this.cu.b !== b && c.d > N.R + .1 && Math.abs(vr) < 1.2 && this.v.length() > 1.5;   // colgado de otra roca y pasando de lado: no te agarres, sigue el columpio
      if ((vr < .25 || c.d < N.R) && !colgado) { if (!mejor || c.d < mejor.d) mejor = c; } if (c.d < N.R * .8) this.p.addScaledVector(c.n, N.R * .8 - c.d);
    }
    if (mejor) this.agarra(mejor, m);
  }
  rebota(b, h) {
    if (b.tLanz > 0) b.tLanz -= h; if (b.v.lengthSq() < 1e-6) return; for (const o of this.B) {
      if (o === b || !o.activo || o === this.mano || b.preso && o.suelto) continue; if (o.suelto) { if (o.n < b.n) continue; _a.copy(b.p).sub(o.p); const d = _a.length(), r = (b.radio + o.radio) * .72; if (d > r || d < 1e-4) continue; const n = _a.divideScalar(d).clone(), vr = _b.copy(b.v).sub(o.v).dot(n); if (vr < 0) { const j = -1.35 * vr / (b.im + o.im); b.v.addScaledVector(n, j * b.im); o.v.addScaledVector(n, -j * o.im); } continue; }
      if (b.masa > 1000 && o.masa > 1000) { _a.copy(b.p).sub(o.p); const d = _a.length(), r = (b.radio + o.radio) * .8; if (d < r) b.v.addScaledVector(_a, .4 * h * (r - d) / d); continue; }
      const r = b.radio * (b.suelto ? .72 : .45), c = o.cerca(b.p, r); if (!c) continue; const vr = _a.copy(b.v).sub(o.velEn(c.p, _b)).dot(c.n); if (vr < 0) { const s = -vr, j = (1 + (s > .3 ? .32 : 0)) * s / (b.im + o.cede(c.p, c.n)); b.v.addScaledVector(c.n, j * b.im); o.empuja(c.n.clone().multiplyScalar(-j), c.p); b.w.addScaledVector(_a.set(az(), az(), az()), Math.min(3, s) * (b.suelto ? 1.2 : .3)); if (b === this.hk?.b && s > 2.4 && !(this.tTara > this.t)) { this.tTara = this.t + 9; this.cuenta.taras++; this.di('tara', { b, s, p: c.p }); } if (s > .25) this.di('choca', { b, o, s, p: c.p }); } b.p.addScaledVector(c.n, r - c.d);
    }
  }

  // ================================================ aire y red de seguridad
  purga(m) { if (this.agarre || this.aire < 1.05) { this.di('sinPurga'); return; } this.aire -= 1; this.v.addScaledVector(m.mira, N.PURGA); this.cuenta.purgas++; this.di('purga', {}); }
  respira(dt) {
    this.esfuerzo = Math.max(0, this.esfuerzo - dt * .07); const antes = Math.ceil(this.aire); if (!this.sinFin) this.aire = Math.max(0, this.aire - dt / N.LUZ * (1 + .5 * this.esfuerzo) * (this.sentado ? .5 : 1)); if (Math.ceil(this.aire) < antes) this.di('luz', { n: Math.ceil(this.aire) });
    if (this.aire <= 0) { this.sinAire += dt; if (this.sinAire > N.ASFIXIA && !this.rescate) { if (this.agarre) this.di('despierta', {}); else this.traer(this.ult && this.ult.masa >= N.GRANDE && this.ult.p.distanceTo(this.p) < 60 ? this.ult : null, 0); this.aire = 3; } } else this.sinAire = 0;
    if (this.agarre && this.agarre.b === this.casa && this.aire < 8) { if (!this.llenando) this.di('llena', {}); this.llenando = true; this.aire = Math.min(8, this.aire + dt * 3.2); } else this.llenando = false;
  }
  /** ¿adónde vas a parar si no haces nada? */
  futuro() { let r = null; if (this.v.length() < .05) return null; for (const b of this.B) { if (!b.activo || b.masa < N.AMARRE) continue; const dv = this.v.clone().sub(b.v), dp = b.p.clone().sub(this.p), t = dp.dot(dv) / dv.lengthSq(); if (t < 0 && dp.length() > b.radio + 1 || t > 30) continue; const f = dp.addScaledVector(dv, -Math.max(0, t)).length(); if (f < b.radio * .85 + .7 && (!r || t < r.t)) r = { b, t }; } return r; }
  vigila(dt) {
    if ((this.tPrev -= dt) < 0) { this.tPrev = .15; this.prev = this.libre ? this.futuro() : null; } const cu = this.cu; if (this.agarre || cu.est === 'fija' && cu.b.masa >= N.AMARRE || this.prev || this.tVuelo < .6) { if (!this.rescate) this.tPerd = 0; } else { const a = this.tPerd; this.tPerd += dt * (this.p.distanceTo(this.centro) > this.limite ? 3 : 1); if (a < 1.2 && this.tPerd >= 1.2) this.di('teVas', {}); }
    if (this.rescate && cu.est !== 'fija') { this.rescate = false; this.tPerd = 0; } if (this.tPerd > N.PERDIDO && !this.rescate) this.traer(null, N.RESCATE);
  }
  /** la línea de vida: la cuerda se engancha sola a lo más cercano y te trae. Cuesta aire, nunca la partida */
  traer(b, coste) {
    if (!b) { let m = 1e9; for (const o of this.B) { if (!o.activo || o.masa < N.GRANDE) continue; const d = o.p.distanceTo(this.p) - o.radio; if (d < m) { m = d; b = o; } } } if (!b) return; this.soltarCuerda(true); const d = (b.centro ? b.mundo(b.centro) : b.p.clone()).sub(this.p).normalize(), h = this.rayo(this.p, d, 400, o => o === b); if (!h) return; this.agarre = null; this.engancha(h); this.rescate = true; this.tPerd = 0; this.aire = Math.max(.4, this.aire - coste); this.cuenta.rescates++; this.di('rescate', { b, coste });
  }
}
