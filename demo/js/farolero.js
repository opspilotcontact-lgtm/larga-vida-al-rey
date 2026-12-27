// Farolero: vuela con peso. El candil cuelga de una cadena de verdad y lleva la única luz: una bombilla puntual con sombra en las seis caras, así que las estrellas de las fachadas salen por los agujeros de la hojalata. Tablas en docs/produccion/maquinas.md.
import * as THREE from 'three';
import { Maquina, Pendulo, Solido, C, L, G, PI2, rnd, am, ang, su } from './maquina.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, abs = Math.abs, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, Y = new V3(0, 1, 0);
const _p = new V3(), _q = new V3(), _r = new V3(), _u = new V3(), _q4 = new Q4(), _e = new THREE.Euler(0, 0, 0, 'YZX');
const EJE = { 1: new V3(1, 0, 0), 2: new V3(-.5, 0, -.866), 3: new V3(-.5, 0, .866) }, HACIA = { 1: new V3(0, 0, -1), 2: new V3(-.866, 0, .5), 3: new V3(.866, 0, .5) }, N3 = [1, 2, 3];
const ENROSCA = [25.4, -57.7, 32.3], CALIDO = new THREE.Color(0xffc87a), ROJO = new THREE.Color(0xff0a02), NEGRO = new THREE.Color(0);
let _disco; const disco = () => { if (_disco) return _disco; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createConicGradient(0, 64, 64); for (let i = 0; i <= 36; i++) { const k = .1 + .9 * Math.max(0, cos(i / 36 * PI2 * 3)) ** 3; a.addColorStop(i / 36, `rgba(150,150,140,${k * .5})`); } g.fillStyle = a; g.arc(64, 64, 63, 0, PI2); g.arc(64, 64, 12, 0, PI2, true); g.fill(); _disco = new THREE.CanvasTexture(c); _disco.colorSpace = THREE.SRGBColorSpace; return _disco; };

export class Farolero extends Maquina {
  static AJ = { v: 3.5, acelera: 3.4, frena: 5.2, alto: 3, bajo: 1.35, fuerza: 26 };
  /** op.sombra: lado de cada cara del mapa (1024, 512 o 0 sin sombra) · op.luz: fuerza en candelas · op.alcance: metros */
  constructor(base, scene, op = {}) {
    super(base, scene, op, { cuerpo: 50, rotor1: 25, rotor2: 25, rotor3: 25, candil: 25, pertiga: 30 }); this.QUIEN = 'farolero'; this.CUERPO = 'cuerpo'; this.CHAPA = 'giro';
    this.ZONA = { cuerpo: 'cuerpo', tambor: 'cuerpo', giro: 'cuerpo', grapadora: 'cuerpo', candil: 'candil', cristal: 'candil', cadena1: 'candil', cadena2: 'candil', pertiga1: 'pertiga', pertiga2: 'pertiga', garra: 'pertiga', bombilla: 'pertiga' }; for (const n of N3) for (const k of ['brazo', 'cisne', 'rotor']) this.ZONA[k + n] = 'rotor' + n; this.EJE = { rotor1: 'cisne1', rotor2: 'cisne2', rotor3: 'cisne3', pertiga: 'pertiga2' };
    const s = op.sombra ?? 1024, l = this.luz = new THREE.PointLight(CALIDO, 0, op.alcance || 15, 2); this.fuerza = op.luz || Farolero.AJ.fuerza; if (s) { l.castShadow = true; l.shadow.mapSize.set(s, s); l.shadow.camera.near = .035; l.shadow.camera.far = op.alcance || 15; l.shadow.bias = -.0006; l.shadow.normalBias = .004; l.shadow.radius = s >= 1024 ? 1.6 : 1; } this.nacer();
  }
  nacer({ p = null, yaw = 0, alto = null } = {}) {
    this.solido = null; this.montar(); const N = this.N; if (p) this.P.copy(p); this.yaw = yaw; this.altoObj = alto ?? Farolero.AJ.alto; if (!p?.y) this.P.y = this.altoObj;
    Object.assign(this, { V: new V3(), destino: null, guarda: null, mira: null, vMax: Farolero.AJ.v, inc: { x: 0, z: 0 }, rv: { 1: 19, 2: 20, 3: 21.5 }, ra: { 1: 0, 2: 1, 3: 2 }, tor: { x: 0, z: 0 }, tamb: 0, tambObj: 0, barre: 0, gX: 0, pert: [0, 0, 0], pertObj: [0, 0, 0], garraY: 0, contra: 0, fase: rnd(0, 9), color: CALIDO.clone(), brillo: 1, parpadeo: 0, locas: 0, kick: { x: 0, z: 0, vx: 0, vz: 0 }, vira: 0, caeA: { 1: 0, 2: 0, 3: 0 }, vuelta: 0, tSuelo: 0, anclado: null, cerebro: null, hecho: {}, op: {}, dirCadena: null });
    N.cristal.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = o.material.clone(); o.material.emissive.set(0xffffff); this.mats.push(o.material); this.matLuz = o.material; } }); N.cristal.add(this.luz); this.luz.position.set(0, 0, 0); this.luz.intensity = this.fuerza;
    const pe = (n, o) => new Pendulo(N[n], o); this.pend = { cadena1: pe('cadena1', { w: 4.19, z: .12, lim: 68 }), cadena2: pe('cadena2', { w: 7.6, z: .13, lim: 45 }), candil: pe('candil', { w: 9.5, z: .13, lim: 38 }) };
    this.discos = {}; for (const n of N3) { const b = new THREE.Box3(); N['rotor' + n].traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); } }); const r = Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z), d = new THREE.Mesh(this.geoDisco ||= new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: disco(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: .6 })); d.scale.setScalar(r); d.position.y = (b.min.y + b.max.y) / 2; d.raycast = () => {}; d.userData.sinAO = true; N['cisne' + n].add(d); d.position.add(this.R['rotor' + n]); this.discos[n] = d; this.mats.push(d.material); this.rRotor = r; }
    this.velMundo = v => v.copy(this.solido ? this.solido.V : this.V); this.pone(ENROSCA, 0); this.root.position.set(0, 0, 0); this.root.rotation.y = 0; N.cuerpo.rotation.set(0, 0, 0); this.root.updateMatrixWorld(true); this.garfio = N.bombilla.localToWorld(new V3(0, .07, 0)); this.pone([0, 0, 0], 0); this.pose(0);
  }
  pone(a, y) { const N = this.N; N.pertiga1.rotation.x = a[0] * G; N.pertiga2.rotation.x = a[1] * G; N.garra.rotation.set(a[2] * G, y, 0); }
  /** cuántos rotores tiran */
  get tiran() { return N3.filter(n => this.grado('rotor' + n) < 3); }
  get ciego() { return this.grado('candil') === 4; }
  get enSuelo() { return !!this.solido; }
  get ocupada() { return ['espiral', 'caida', 'suelo', 'muerto'].includes(this.est); }

  /** reparte el gasto de sombra: la luz más cercana a `ojo` la rehace en cada fotograma, la segunda cada 3 y el resto cada 8; más allá de 25 m, una vez por segundo. No cambia cuántas luces dan sombra: eso recompilaría los materiales y daría un tirón */
  static repartir(lista, ojo) { const v = lista.filter(m => m.luz.castShadow && !m.ciego).sort((a, b) => a.P.distanceToSquared(ojo) - b.P.distanceToSquared(ojo)); v.forEach((m, i) => { m.ritmo = m.P.distanceTo(ojo) > 25 ? 60 : i === 0 ? 1 : i === 1 ? 3 : 8; }); }
  sombrea() { const s = this.luz.shadow; if (!this.luz.castShadow) return; const r = this.ritmo ?? 1; this.turno = (this.turno ?? this.luz.id) + 1; s.autoUpdate = r === 1; if (r === 1) return; if (this.turno % r === 0) s.needsUpdate = true; else { this.luz.getWorldPosition(_p); s.matrix.makeTranslation(-_p.x, -_p.y, -_p.z); } }      // entre medias el dibujo viaja con la bombilla
  // ================================================ órdenes
  /** va hasta p; si p.y es 0 mantiene su altura */
  ir(p, v = Farolero.AJ.v) { this.guarda = null; this.destino = p ? p.clone() : null; if (p && p.y > 0) this.altoObj = p.y; this.vMax = v; if (this.est === 'enrosca' || this.est === 'repone') { this.estar('libre'); this.pertObj = [0, 0, 0]; } }
  parar() { this.destino = this.guarda = null; }
  /** cambia la bombilla que hay en p (el casquillo): se coloca debajo, la agarra y la gira a tirones */
  enroscar(p) { if (this.ocupada || !this.util('pertiga')) return false; this.estar('acude'); this.guarda = null; this.op = { p: p.clone() }; this.hecho = {}; return true; }
  reponer() { if (this.ocupada || !this.util('pertiga')) return false; this.estar('repone'); this.hecho = {}; return true; }
  /** 0,7 s en rojo y quieto; los últimos 0,3 calla; luego tres grapas */
  disparar(p) { if (this.ocupada || this.locas > 0 || this.ciego) return false; this.estar('marca'); this.op = { p: p.clone() }; this.hecho = {}; this.suceso('marca', this.P, 1); return true; }

  // ================================================ daño
  encajar(z, p, dir, d, op) {
    const f = C(d / 25, .25, 1.6) * (op.tipo === 'bala' ? .6 : 1) * (op.empuje == null ? 1 : .5 + op.empuje); if (this.solido) { this.solido.quieto = 0; this.solido.V.addScaledVector(dir, f * 1.2); this.solido.W.y += rnd(-3, 3) * f; return; }
    this.guarda = null; this.V.addScaledVector(dir, f * (op.carga ? 2.2 : 1.1)); this.kick.vz -= (dir.x * cos(this.yaw) - dir.z * sin(this.yaw)) * 6 * f; this.kick.vx += (dir.x * sin(this.yaw) + dir.z * cos(this.yaw)) * 6 * f; this.vira += rnd(-1, 1) * 1.6 * f; if (this.est === 'enrosca' || this.est === 'acude' || this.est === 'marca' || this.est === 'repone') { this.estar('libre'); this.pertObj = [0, 0, 0]; this.anclado = null; }
    if (z === 'candil') { const s = sin(this.yaw), c = cos(this.yaw), la = dir.x * c - dir.z * s, fr = dir.x * s + dir.z * c; this.pend.cadena1.golpe(-fr * 9 * f, la * 9 * f); this.pend.candil.golpe(rnd(-14, 14) * f, rnd(-14, 14) * f); this.locas = Math.max(this.locas, 2); this.parpadeo = .5; }
  }
  empeora(z, g, p, dir) {
    const N = this.N; this.suceso(['', 'abolla', 'dobla', 'cuelga', 'arranca'][g], p, .4 + g * .15, { z }); if (g > 1) this.chispas(p, dir.clone().negate(), 16 + g * 10, 1);
    if (z.startsWith('rotor')) {
      const n = +z[5]; if (g === 1) this.forma('cisne' + n, 'abollada', 1); if (g === 2) { this.forma('cisne' + n, 'abollada', 1); this.kick.vx += HACIA[n].z * 3; this.kick.vz -= HACIA[n].x * 3; }
      if (g >= 3) { this.hay('munonBrazo' + n); this.hay('corteBrazo' + n); if (g === 4) this.soltar('brazo' + n, dir, { fuerza: 2.6, clase: 'rotor' }); if (!this.perdio?.[n] && this.vivo && !this.solido) { this.perdio = { ...this.perdio, [n]: true }; if (this.tiran.length < 2) this.caer(); else { this.estar('espiral'); this.hueco = n; this.suceso('espiral', this.P); this.pertObj = [-12, 30, 0]; } } }
    } else if (z === 'candil') {
      if (g === 1) this.forma('candil', 'abollada', 1); if (g === 3) { this.pend.candil.lim = 80 * G; this.pend.candil.z = .06; this.pend.candil.w = 6; N.candil.position.y = this.R.candil.y - .03; this.hay('munonCandil'); this.locas = 3; }
      if (g === 4) { const q = N.cristal.getWorldPosition(new V3()); this.hay('munonCandil'); this.chispas(q, Y, 90, 1.6, 0xffd9a0); this.F?.destello?.(q, 30, .25); this.suceso('estalla', q, 1); this.luz.intensity = 0; this.brillo = 0; this.root.add(this.luz); this.hay('cristal', false); this.soltar('candil', dir, { fuerza: 2.4, clase: 'candil' }); delete this.pend.candil; this.pertObj = [62, -28, 10]; this.destino = null; if (!this.ocupada) this.estar('libre'); }
    } else if (z === 'pertiga') { if (g === 2) this.pertObj = [40, 25, 20]; if (g === 3) { this.hay('munonPertiga'); this.hay('cortePertiga'); this.pertObj = [96, 40, 30]; } if (g === 4) { this.hay('munonPertiga'); this.hay('cortePertiga'); this.soltar('pertiga1', dir, { fuerza: 2, clase: 'pertiga' }); } }
  }
  apagar(dir, como = 'cuerpo') { if (this.muerta) return; this.muerta = true; this.hp.cuerpo = 0; this.suceso('apaga', this.P, 1, { como }); if (!this.solido) this.caer(dir); this.est = 'muerto'; this.te = 0; }
  /** deja de volar: a partir de aquí manda la física */
  caer(dir = null) {
    if (this.solido) return; const r = this.root, N = this.N; this.anclado = null; r.updateMatrixWorld(true); _q4.setFromEuler(N.cuerpo.rotation); r.rotation.y = this.yaw; r.quaternion.multiply(_q4); N.cuerpo.rotation.set(0, 0, 0); r.position.copy(this.P); const puntos = [new V3(0, -.28, 0), new V3(.09, -.2, .09), new V3(-.09, -.2, .09), new V3(0, -.2, -.12), new V3(0, .27, .07), new V3(0, .27, -.07)]; for (const n of N3) if (this.grado('rotor' + n) < 3) { const h = HACIA[n]; puntos.push(new V3(h.x * .58, .05, h.z * .58), new V3(h.x * (.58 + this.rRotor * .75), .04, h.z * (.58 + this.rRotor * .75)), new V3(h.x * .3, -.17, h.z * .3)); } if (this.util('pertiga')) puntos.push(new V3(0, .52, -.18));
    this.solido = new Solido(r, puntos, { v: this.V, w: new V3(this.kick.vx * .4 + rnd(-1, 1), this.vuelta, this.kick.vz * .4 + rnd(-1, 1)), cols: this.cols, rebote: .28, roce: .6, centro: new V3(0, -.03, 0) }); this.dirCadena = new V3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(); this.pertObj = this.util('pertiga') ? [-20, 64, 30] : this.pertObj; if (this.vivo) this.estar('caida'); this.suceso('cae', this.P, 1);
  }

  // ================================================ cada fotograma
  paso(dt, J = null) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt; this.te += dt; const t = this.t + this.fase; if (this.cerebro && this.vivo) this.cerebro(dt, J, this); this.locas = Math.max(0, this.locas - dt);
    if (this.solido) this.porSuelo(dt); else this.volar(dt, t);
    this.rotores(dt); this.brazoLargo(dt, t); this.pose(dt); this.colgar(dt); this.alumbrar(dt, t); this.sombrea(); this.pasoRestos(dt);
  }
  volar(dt, t) {
    const P = this.P, V = this.V, e = this.est, A = Farolero.AJ, tiran = this.tiran, n3 = tiran.length === 3, dob = N3.filter(n => this.grado('rotor' + n) === 2), quieto = e === 'enrosca' || e === 'marca' || e === 'dispara'; let ox = 0, oz = 0, oy = this.altoObj, vm = this.vMax, giro = 0;
    if (e === 'espiral') return this.espiral(dt);
    if (e === 'acude') { _p.set(this.garfio.x, 0, this.garfio.z).applyAxisAngle(Y, this.yaw); _q.copy(this.op.p).sub(_p); _q.y = this.op.p.y - this.garfio.y; this.meta = _q.clone(); this.altoObj = oy = _q.y; const d = hyp(_q.x - P.x, _q.z - P.z); if (d < .16 && abs(P.y - oy) < .12 && V.length() < .35) { this.estar('enrosca'); this.hecho = {}; this.pertObj = ENROSCA.slice(); } }
    const m = e === 'acude' || e === 'enrosca' ? this.meta : this.ciego ? this.tienta(dt) : this.destino || (n3 && !dob.length ? this.guarda : null); if (m) { const dx = m.x - P.x, dz = m.z - P.z, d = hyp(dx, dz); if (d > .03) { const v = Math.min(this.ciego ? 1.3 : n3 ? vm : 1.6, Math.sqrt(2 * 4.4 * d) * .8, d * 2.6); ox = dx / d * v; oz = dz / d * v; if (d > .7) giro = ang(Math.atan2(dx, dz) - this.yaw); } if (d < .18 && this.destino && m === this.destino) { this.guarda = this.destino; this.destino = null; this.suceso('llega', P, .2); } }
    if (this.mira || this.op.p && (e === 'marca' || e === 'dispara')) { const q = e === 'marca' || e === 'dispara' ? this.op.p : this.mira; giro = ang(Math.atan2(q.x - P.x, q.z - P.z) - this.yaw); }
    // torcido: con un cisne doblado se va siempre hacia ese lado; con un rotor menos, además da vueltas y pierde altura a golpes
    let tx = 0, tz = 0; for (const n of dob) { tx += HACIA[n].z * 11; tz -= HACIA[n].x * 11; const w = _p.copy(HACIA[n]).applyAxisAngle(Y, this.yaw); if (!quieto) { ox += w.x * (.45 + .35 * sin(t * 1.3)); oz += w.z * (.45 + .35 * sin(t * 1.3)); } giro += (HACIA[n].x || .5) * .5; }
    if (!n3) { const n = this.hueco || 1, a = this.vuelta * this.te; tx += HACIA[n].z * 23; tz -= HACIA[n].x * 23; this.gX = (this.gX + dt * 1.05) % PI2; ox += cos(this.gX) * 1.05; oz += sin(this.gX) * 1.05; const u = this.t * .55 % 1; oy = A.bajo + .28 - .62 * u ** 2 + (u < .16 ? -.34 * (1 - u / .16) : 0); if (u < dt * .55) this.suceso('acelera', P, .8); giro = 0; this.yaw += (n === 2 ? -1 : 1) * 2.1 * dt; tx += 5 * sin(t * 7.3); tz += 5 * cos(t * 6.1); }
    // nunca clavado: 4 cm arriba y abajo, 6 cm de deriva
    const k = e === 'enrosca' ? .25 : e === 'marca' || e === 'dispara' ? .2 : 1; ox += cos(t * PI2 * .13) * .049 * k; oz += sin(t * PI2 * .13 * .83 + 1) * .041 * k; const vyO = (oy + .04 * k * sin(t * PI2 * .35) - P.y) * 2.3;
    const ax = C((ox - V.x) * 2.6, -99, 99), az = C((oz - V.z) * 2.6, -99, 99), am2 = hyp(ax, az), fren = V.x * ax + V.z * az < 0, lim = fren ? A.frena : A.acelera, q = am2 > lim ? lim / am2 : 1; V.x += ax * q * dt; V.z += az * q * dt; V.y += C((C(vyO, -1.5, 1.7) - V.y) * 5, -5, 6) * dt;
    const c = this.mueve(V.x * dt, V.z * dt, .74, [-.3, .3]); P.y += V.y * dt; if (c) { const vn = V.dot(c); if (vn < -.25) { V.addScaledVector(c, -vn * 1.45); this.suceso('choca', P, C(-vn / 3, .2, 1)); this.chispas(_p.copy(P).addScaledVector(c, -.7), c, 12, .7); this.vira += rnd(-2, 2); this.kick.vx += rnd(-3, 3); this.gX += 2; this.tTienta = 0; } else if (vn < 0) V.addScaledVector(c, -vn); } const bajo = this.ciego ? .75 : 1.06; if (P.y < bajo && this.est !== 'espiral') { P.y = am(P.y, bajo, 20, dt); V.y = Math.max(V.y, .6); }
    this.vira = am(this.vira, 0, 1.8, dt); this.gi = am(this.gi || 0, C(giro * 1.5, -1.7, 1.7), quieto ? 7 : 2.4, dt); if (e !== 'enrosca') this.yaw = ang(this.yaw + (this.gi + this.vira) * dt);
    // se inclina hacia donde va, tarde; al frenar levanta el morro
    const s = sin(this.yaw), co = cos(this.yaw), vf = V.x * s + V.z * co, vl = V.x * co - V.z * s, af = (ax * s + az * co) * q, al = (ax * co - az * s) * q; tx += C(vf * 4 + af * (fren ? 4.6 : 1.9), -14, 19); tz -= C(vl * 4 + al * 2.2, -17, 17); const I = this.inc; I.x = am(I.x, tx * G, 4.2, dt); I.z = am(I.z, tz * G, 4.2, dt);
    if (e === 'enrosca') this.enroscando(dt); else if (e === 'marca') this.marcando(dt); else if (e === 'dispara') this.disparando(dt); else if (e === 'repone') this.reponiendo(dt);
  }
  /** sin candil no ve: tantea en línea recta hasta que choca, y prueba por otro lado */
  tienta(dt) { if ((this.tTienta = (this.tTienta || 0) - dt) < 0) { this.tTienta = rnd(2, 3.6); const a = rnd(0, PI2); this.dirT = new V3(sin(a), 0, cos(a)); } return this.metaT = (this.metaT || new V3()).copy(this.P).addScaledVector(this.dirT, 3); }
  espiral(dt) {
    const n = this.hueco, u = this.te / 3, P = this.P, V = this.V, s = n === 2 ? -1 : 1; this.vuelta = L(1.2, 2.5, su(u)) * PI2 * s * (u > .86 ? L(1, .35, (u - .86) / .14) : 1); this.yaw = ang(this.yaw + this.vuelta * dt); const I = this.inc, a = L(26, 32, u) * G; I.x = am(I.x, HACIA[n].z * a, 6, dt); I.z = am(I.z, -HACIA[n].x * a, 6, dt); this.gX = (this.gX + this.vuelta * .55 * dt) % PI2; V.x = am(V.x, cos(this.gX) * 2.1, 3, dt); V.z = am(V.z, sin(this.gX) * 2.1, 3, dt); V.y = am(V.y, u > .8 ? 1 : (1.2 - P.y) * 1.3 - .15, 2.6, dt);
    const c = this.mueve(V.x * dt, V.z * dt, .7, [-.3, .3]); P.y += V.y * dt; if (c) { this.suceso('choca', P, 1); this.chispas(_p.copy(P).addScaledVector(c, -.7), c, 40, 1.2); this.caer(); return; } if (P.y < .5) { this.caer(); return; } if (u >= 1) { this.estar('libre'); this.vuelta = 0; this.pertObj = this.ciego ? [62, -28, 10] : [0, 0, 0]; }
  }
  enroscando(dt) {
    const t = this.te - .75, u = t / .85; if (t < 0) return; const k = Math.floor(u), r = C((u - k) * .85 / .6, 0, 1), g = 200 * G; if (k < 4) { const a = su(r); this.garraY = (k + a) * g; this.contra = -6 * G * sin(Math.PI * r); if (this.hecho.k !== k) { this.hecho.k = k; this.suceso('enrosca', this.op.p, .5, { vuelta: k }); } } else { const f = t - 3.4; this.garraY = 4 * g - 180 * G * su((f - .3) / .4) * (1 - su((f - .95) / .3)); this.contra = 0; if (!this.hecho.on && f > .05) { this.hecho.on = true; this.suceso('farola', this.op.p, 1); } if (f > 1.35 && !this.hecho.fin) { this.hecho.fin = true; this.pertObj = [0, 0, 0]; } if (f > 1.9) { this.garraY = 0; this.op = {}; this.estar('libre'); this.meta = null; } }
  }
  reponiendo(dt) { const t = this.te, H = this.hecho; this.pertObj = t < 1.15 ? [43, 82, 75] : [0, 0, 0]; if (t > .65 && !H.a) { H.a = true; this.tambObj += PI2 / 7; this.suceso('tambor', this.N.tambor.getWorldPosition(_p), .7); this.hay('bombilla', false); } if (t > .95 && !H.b) { H.b = true; this.hay('bombilla'); this.suceso('coge', _p, .4); } if (t > 1.8) this.estar('libre'); }
  marcando(dt) { if (this.te > .4 && !this.hecho.calla) { this.hecho.calla = true; this.suceso('calla', this.P, 1); } if (this.te > .7) { this.estar('dispara'); this.hecho = { n: 0 }; } }
  disparando(dt) { const n = Math.floor(this.te / .16); if (n < 3 && this.hecho.n <= n) { this.hecho.n = n + 1; const g = this.N.grapadora, p = g.localToWorld(new V3(0, -.06, .1)), d = this.op.p.clone().sub(p).normalize(); this.retro = .06; this.V.addScaledVector(d, -.32); this.kick.vx -= 1.5; this.suceso('grapa', p, 1, { dir: d }); this.chispas(p, d, 8, .8); } if (this.te > .75) { this.op = {}; this.estar('libre'); } }
  porSuelo(dt) {
    const s = this.solido; s.paso(dt); this.P.copy(this.root.position); if (s.golpe > 1) { this.suceso('golpea', this.P, Math.min(1, s.golpe / 6)); this.chispas(_p.copy(this.P).setY(.05), Y, Math.min(50, s.golpe * 9 | 0), 1); if (!this.hecho.tambor && !this.vivo && s.golpe > 2.5) { this.hecho.tambor = true; const r = this.soltar('tambor', _p.set(rnd(-1, 1), .4, rnd(-1, 1)), { fuerza: 2.6, clase: 'tambor', giro: 14 }); if (r) r.roce = .2; } }
    if (!this.vivo || this.est === 'caida' && !s.dormido && s.t < 2.2) return; if (this.est === 'caida') { this.estar('suelo'); this.tSuelo = .5; }
    // tirón de 0,4 m cada 0,9 s, siempre en arco: los rotores que quedan no empujan parejo
    if ((this.tSuelo -= dt) < 0 && this.tiran.length) { this.tSuelo = .9; s.quieto = 0; const n = this.hueco || N3.find(q => this.grado('rotor' + q) > 2) || 1; this.dirS = (this.dirS ?? rnd(0, PI2)) + (n === 2 ? -.5 : .5); s.V.add(_p.set(sin(this.dirS) * 1.15, 1.25, cos(this.dirS) * 1.15)); s.W.add(_q.set(rnd(-.8, .8), n === 2 ? -1.6 : 1.6, rnd(-.8, .8))); this.tiron = .4; this.suceso('arrastra', this.P, .8); }
  }
  rotores(dt) {
    this.tiron = Math.max(0, (this.tiron || 0) - dt); for (const n of N3) { const g = this.grado('rotor' + n), base = [19, 20.2, 21.6][n - 1]; let v = g > 2 || !this.vivo ? 0 : this.est === 'caida' ? 4 : this.solido ? (this.tiron > 0 ? 24 : 5) : base * (this.tiran.length < 3 ? 1.35 : 1) * (g === 2 ? .8 + .12 * sin(this.t * 23) : 1); this.rv[n] = am(this.rv[n], v, v ? 5 : 1.4, dt); this.ra[n] = (this.ra[n] + this.rv[n] * dt * (n === 2 ? -1 : 1)) % PI2; const d = this.discos[n]; d.visible = this.rv[n] > 6 && g < 4; d.material.opacity = C((this.rv[n] - 6) / 14, 0, 1) * .55; d.rotation.y = -this.ra[n] * 1.7; }
  }
  brazoLargo(dt, t) {
    const o = this.pertObj, p = this.pert, k = this.est === 'enrosca' || this.est === 'repone' ? 7 : 3.4; for (let i = 0; i < 3; i++) p[i] = am(p[i], o[i], k * (i === 0 ? 1 : 1.25), dt); const N = this.N; if (this.sin.pertiga) return; const cu = this.grado('pertiga') === 3; this.pone([p[0] - this.inc.x / G * .35, p[1] + (cu ? 14 * sin(t * 3.1) : 1.5 * sin(t * .9)), p[2]], this.garraY);
    if (!this.solido) { const g = this.est === 'enrosca' || this.est === 'acude' || this.est === 'repone' ? 0 : this.ciego ? 65 * G * sin(t * 2.4) : this.est === 'marca' || this.est === 'dispara' ? this.barre : 70 * G * sin(t * PI2 / 6) * (this.est === 'libre' ? 1 : .3); this.barre = am(this.barre, g, 5, dt); } N.giro.rotation.y = this.barre;
  }
  pose(dt) {
    const N = this.N, K = this.kick, r = this.root; if (dt) for (const [a, v] of [['x', 'vx'], ['z', 'vz']]) { const m = Math.ceil(dt * 90); for (let i = 0; i < m; i++) { K[v] += (-K[a] * 70 - K[v] * 7) * dt / m; K[a] += K[v] * dt / m; } }
    if (!this.solido) { r.position.copy(this.P); r.rotation.set(0, this.yaw, 0, 'YZX'); const de = N3.reduce((s, n) => s + (this.grado('rotor' + n) === 2 ? 1 : 0), 0); N.cuerpo.rotation.set(this.inc.x + K.x + (de ? .02 * sin(this.t * 24) : 0), this.contra, this.inc.z + K.z); }
    if (this.est === 'enrosca' && this.te > .5) { r.updateMatrixWorld(true); N.garra.getWorldPosition(_p); N.bombilla.localToWorld(_q.set(0, .07, 0)); const k = su((this.te - .5) / .25) * (this.hecho.fin ? 0 : 1); _q.sub(this.op.p || _q).multiplyScalar(-k); r.position.add(_q); }      // la garra no suelta: es el cuerpo el que baila
    this.tamb = am(this.tamb, this.tambObj, 16, dt); if (!this.hecho.tambor) N.tambor.rotation.y = this.tamb; this.retro = Math.max(0, (this.retro || 0) - dt); this.apunta = am(this.apunta || 0, this.est === 'marca' || this.est === 'dispara' ? 20 : 0, 12, dt); N.grapadora.rotation.x = (this.apunta - (this.retro > 0 ? 9 : 0)) * G;
    for (const n of N3) { const g = this.grado('rotor' + n); if (g < 4) { N['rotor' + n].rotation.y = this.ra[n]; const q = N['cisne' + n], A = this.caeA; if (g === 2) { const a = L(-20, -31, C(1 - (this.hp['rotor' + n] / 25 - .24) / .26, 0, 1)); A[n] = am(A[n], a + 1.6 * sin(this.t * 31), 14, dt); q.quaternion.setFromAxisAngle(EJE[n], A[n] * G); } else if (g === 3) { const b = N['brazo' + n]; b.position.y = this.R['brazo' + n].y - .03; A.b = am(A.b || 0, this.solido ? -12 : -66 + 9 * sin(this.t * 5.2) + this.inc.x * 20, 7, dt); b.quaternion.setFromAxisAngle(EJE[n], A.b * G); q.quaternion.setFromAxisAngle(EJE[n], -24 * G); } } }
    r.updateMatrixWorld(true);
  }
  /** la cadena. En el suelo ya no cuelga: se tumba hasta donde deja la altura */
  colgar(dt) {
    const P = this.pend; if (this.solido) { const p = this.N.cadena1.getWorldPosition(_p), h = C((p.y - .13) / .57, -.2, 1), a = Math.acos(h); (this.dirP ||= new V3()).copy(this.dirCadena).multiplyScalar(sin(a)).setY(-cos(a)); for (const k in P) { const q = P[k]; q.dir = this.dirP; q.lim = 135 * G; q.w = am(q.w, 10, 3, dt); q.z = am(q.z, .7, 3, dt); } } const fr = this.est === 'marca' && this.te > 0 ? 1.4 : null;
    for (const k in P) { const q = P[k], z = q.z; if (fr) q.z = fr; q.paso(dt); q.z = z; } const c = P.candil || P.cadena2; if (c && !this.ciego) { const s = Math.sign(P.cadena1.vx + P.cadena1.vy), v = hyp(P.cadena1.vx, P.cadena1.vy); if (this.sv && s !== this.sv && hyp(P.cadena1.x, P.cadena1.y) > .05) this.suceso('tintinea', c.p, C(hyp(P.cadena1.x, P.cadena1.y) * 1.6, .1, .8)); this.sv = s; }
    if (this.locas > 0 && P.candil) this.N.candil.rotation.y += dt * 9 * this.locas / 2; else if (P.candil) this.N.candil.rotation.y = am(ang(this.N.candil.rotation.y), 0, 1.2, dt);
  }
  alumbrar(dt, t) {
    if (this.ciego) { this.luz.intensity = 0; return; } const rojo = this.est === 'marca' || this.est === 'dispara', g = this.grado('candil'); this.color.lerp(rojo ? ROJO : CALIDO, 1 - Math.exp(-(rojo ? 22 : 6) * dt)); let b = 1 - .025 * (sin(t * 13.1) * sin(t * 7.7)); this.parpadeo = Math.max(0, this.parpadeo - dt); if (this.parpadeo > 0 && Math.random() < .5) b *= .25; if (g === 2 && Math.random() < dt * 1.4) this.parpadeo = .12; if (g === 3) { if (Math.random() < dt * 5) this.parpadeo = rnd(.05, .3); b *= .7; }
    if (!this.vivo) b *= this.te < 1.4 ? (Math.random() < .5 ? 1 - this.te / 1.4 : .1) : 0; this.brillo = b; this.luz.color.copy(this.color); this.luz.intensity = this.fuerza * b; if (this.matLuz) this.matLuz.emissive.copy(this.color), this.matLuz.emissiveIntensity = (rojo ? 2.4 : 4.5) * b;
  }
  quitar() { super.quitar(); this.luz.shadow?.dispose?.(); this.luz.dispose(); }
}

/** ronda de prueba: cambia las bombillas de una lista y vigila entre medias */
export function alumbrador(farolas, radio = 3) { let i = 0, t = 1.5; return (dt, J, M) => { if (M.ocupada || M.est !== 'libre' || M.destino || (t -= dt) > 0) return; if (M.ciego || M.tiran.length < 3) { t = 1; return; } const p = farolas[i++ % farolas.length]; if (i % 3 === 2 && M.util('pertiga')) { M.reponer(); t = .4; } else if (i % 2 && M.util('pertiga')) { M.enroscar(p); t = 1.5; } else { M.ir(new V3(p.x + rnd(-radio, radio), Farolero.AJ.alto, p.z + rnd(-radio, 0))); t = .5; } }; }
