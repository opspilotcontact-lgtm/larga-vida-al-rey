// Arsenal: lo que Dave lleva encima, en qué mano, qué hace y qué cuesta. Un objeto por lado, cuatro encima o seis con la mochila.
// Los números salen de docs/produccion/arsenal.json: aquí solo hay posturas, gestos y tiempos de animación. No toca a nadie: lo que hace ruido, clava o para se avisa con `alRuido`, `alSuceso` y los métodos de cada máquina.
// Se llama dos veces por fotograma: `mandos(dt, E)` antes de J.paso y `paso(dt)` después (jugador.js recoloca sus nodos en cada paso).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ARMA } from './jugador.js';
import { Casco, AGARRA } from './casco.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, L = THREE.MathUtils.lerp, PI = Math.PI, G = PI / 180, ss = (a, b, x) => { x = C((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, onda = (a, b, c, d, x) => ss(a, b, x) - ss(c, d, x), am = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), rnd = (a, b) => a + Math.random() * (b - a), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const LADOS = ['izq', 'der'], otro = s => s === 'izq' ? 'der' : 'izq', AQUI = new URL('.', import.meta.url).href;
const ARCHIVO = { pistola_humana: 'pistola', arma_maquina: 'reglamentaria', linterna: 'linterna', linterna_acoplable: 'acople', silenciador: 'oreja', cargador_ampliado: 'dosporuno', inhibidor: 'descanso', etiquetadora: 'etiquetadora', cuatro_notas: 'notas', mochila: 'mochila' };
const antesDe = (a, b) => { const [x, y] = a.split('.').map(Number), [u, v] = b.split('.').map(Number); return x < u || x === u && y < v; }, TECLA = { izq: 'Digit1', der: 'Digit2' }, MANTENER = .28;

/* Cómo se agarra cada cosa. mano: 'manoD' (índice en el gatillo) o 'puno' (cerrado sobre un mango). m = [x, y, z, rx°, ry°, rz°]: la mano DERECHA en los ejes del objeto; la izquierda es su reflejo.
   Posturas en la cámara [x, y, z, rx, ry, rz], sin reflejar: la izquierda ya está escrita a la izquierda. rep: en reposo · uso: al usarla · cinto: cómo cuelga cuando bajas la vista. */
export const AGARRE = {
  pistola_humana: { mano: 'manoD', m: [0, 0, .0285, 2, 0, 0], rep: [.15, -.165, -.4, .05, .07, -.05], uso: [.085, -.125, -.44, .01, .02, 0], cinto: [-.35, 0, 0] },
  arma_maquina: { mano: 'puno', m: [0, -.03, .003, 12, 0, 0], rep: [.16, -.185, -.42, .05, .06, -.05], uso: [.1, -.15, -.46, .01, .02, 0], cinto: [-.35, 0, 0] },
  linterna: { mano: 'puno', eje: [[0, 0, -1], [.72, -.62, .3]], m: [0, 0, 0], rep: [-.17, -.165, -.4, .02, -.05, 0], uso: [-.15, -.15, -.42, .02, -.03, 0], cinto: [-.5, 0, 0] },
  inhibidor: { mano: 'puno', m: [0, -.052, -.012, 0, 0, 0], rep: [-.17, -.19, -.42, -.12, .3, .06], uso: [-.075, -.135, -.36, -.1, .14, 0], cinto: [-.9, 0, 0] },
  etiquetadora: { mano: 'manoD', m: [0, -.004, .022, -3, 0, 0], rep: [-.16, -.17, -.42, .06, -.08, .05], uso: [-.05, -.09, -.62, -.05, .1, 0], cinto: [-.35, 0, 0] },
  cuatro_notas: { mano: 'puno', m: [0, -.03, 0, 0, 0, 0], rep: [-.15, -.17, -.38, -.2, .25, .12], uso: [-.004, -.115, -.175, -.5, .05, 0], cinto: [-.9, 0, 0] },
  linterna_acoplable: { cinto: [-.5, PI / 2, 0], centro: true }, silenciador: { cinto: [-.4, PI / 2, 0], centro: true }, cargador_ampliado: { cinto: [-.9, .5, 0], centro: true }, mochila: { cinto: [0, 0, 0] }
};

/** Las cuentas de lo que llevas encima. Sin pantalla: se puede probar sola */
export class Carga {
  constructor(datos) { this.d = datos; this.obj = Object.fromEntries(datos.objetos.map(o => [o.id, o])); this.lleva = []; this.mochila = false; }      // lleva: del último usado al más viejo, { id, n, ... }
  get tope() { return this.mochila ? this.d.reglas.carga.conMochila : this.d.reglas.carga.sinMochila; }
  get cuantas() { return this.lleva.length; }
  get llena() { return this.lleva.length >= this.tope; }
  busca(id) { return this.lleva.find(q => q.id === id) || null; }
  nivel(id, n = this.busca(id)?.n || 1) { return this.obj[id].niveles.find(q => q.n === n) || this.obj[id].niveles[0]; }
  lado(id) { return this.obj[id].lado || null; }
  de(s) { return this.lleva.filter(q => this.lado(q.id) === s); }
  /** true si cabe; false si hay que cambiarla por otra. La mochila no ocupa sitio */
  mete(q) { if (q.id === 'mochila') { this.mochila = true; return true; } const y = this.busca(q.id); if (y) { y.n = Math.max(y.n, q.n); return true; } if (this.llena) return false; this.lleva.unshift(q); return true; }
  saca(id) { const i = this.lleva.findIndex(q => q.id === id); return i < 0 ? null : this.lleva.splice(i, 1)[0]; }
  usa(id) { const q = this.saca(id); if (q) this.lleva.unshift(q); return q; }
  /** las cuatro últimas van a mano; el resto, al fondo de la mochila */
  alFondo(id) { return this.lleva.findIndex(q => q.id === id) >= this.d.reglas.carga.sinMochila; }
  tarda(id) { const c = this.d.reglas.carga.sacar; return this.alFondo(id) ? c.fondo : c.cinto; }
}

/** un grupo de triángulos por grapa, de atrás adelante: así se ven gastarse aunque el modelo las traiga juntas */
function trocear(malla, n, eje = 'z') {
  const g = malla.geometry = malla.geometry.clone(), p = g.attributes.position, ix = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i), T = [], k = { x: 'getX', y: 'getY', z: 'getZ' }[eje]; for (let i = 0; i < ix.length; i += 3) T.push([ix[i], ix[i + 1], ix[i + 2], (p[k](ix[i]) + p[k](ix[i + 1]) + p[k](ix[i + 2])) / 3]);
  T.sort((a, b) => b[3] - a[3]); g.setIndex(T.flatMap(t => t.slice(0, 3))); let a = Infinity, b = -Infinity; for (const t of T) { a = Math.min(a, t[3]); b = Math.max(b, t[3]); } const paso = (b - a) / n; const fin = Array.from({ length: n + 1 }, (_, i) => { let j = T.findIndex(t => t[3] < b - paso * i); if (i === 0) j = 0; if (j < 0 || i === n) j = T.length; return j * 3; }); return q => g.setDrawRange(0, fin[C(q, 0, n)]);
}

/** la mano del gatillo es una sola malla: el índice se dobla por el nudillo con un segundo juego de posiciones. El resto de la mano no se mueve */
function articula(o) {
  const M = []; o?.traverse(m => { if (m.isMesh) M.push(m); }); if (!M.length) return false; o.updateWorldMatrix(true, true); const aqui = o.matrixWorld.clone().invert(), v = new V3(), w = new V3(), P = [.034, -.038], A = .2;
  for (const m of M) { if (m.geometry.morphAttributes.position) { m.updateMorphTargets(); continue; } const T = aqui.clone().multiply(m.matrixWorld), I = T.clone().invert(), p = m.geometry.attributes.position, d = new Float32Array(p.count * 3); let n = 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.copy(v).applyMatrix4(T); if (w.y < -.0135 || w.y > .024 || w.x < -.016 || w.z > -.024 || w.x < .012 && w.z > -.044) continue; const a = A * ss(-.024, -.044, w.z) * ss(-.0135, -.0105, w.y), x = w.x - P[0], z = w.z - P[1]; w.x = P[0] + x * Math.cos(a) + z * Math.sin(a); w.z = P[1] - x * Math.sin(a) + z * Math.cos(a); w.applyMatrix4(I).sub(v); d[i * 3] = w.x; d[i * 3 + 1] = w.y; d[i * 3 + 2] = w.z; n++; }
    m.geometry.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; m.geometry.morphTargetsRelative = true; m.updateMorphTargets(); m.userData.dedo = n; } return M;
}
const aprieta = (o, k) => o.traverse(m => { if (m.morphTargetInfluences) m.morphTargetInfluences[0] = k; });

export class Arsenal {
  /** J: Jugador · D: { manos, cuerpo, arma } ya cargados · op: { vestir(material), maquinas(), blancos(), rayo(origen, dir, lejos), balas(n) → cuántas te da, oyen(), duro, alRuido(m, p, que), alSuceso(e), alImpacto(h, dir, danio, que), son(e) } */
  static async crear(renderer, J, D, scene, op = {}) {
    const datos = op.datos || await fetch(op.urlDatos || new URL('../../docs/produccion/arsenal.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('arsenal.json no está'); return r.json(); }); return new Arsenal(renderer, J, D, scene, datos, op);
  }
  constructor(renderer, J, D, scene, datos, op) {
    Object.assign(this, { renderer, J, D, scene, datos, op, carga: new Carga(datos), M: {}, sueltos: [], montado: {}, reloj: 0, vista: null, faena: null, revisado: 0, calor: 0, tirosJ: J.disparos, ultimo: { izq: null, der: null }, clave: { izq: 0, der: 0 }, hecho: new WeakMap() });
    this.ktx = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer); this.gl = new GLTFLoader().setKTX2Loader(this.ktx).setMeshoptDecoder(MeshoptDecoder); this.R = op.ruta || new URL('../assets/arsenal/', import.meta.url).href;
    const pieza = (g, n) => { let r; g.traverse(o => { if (o.name === n) r = o; }); return r; }; this.manos = { manoD: pieza(D.manos, 'manoD'), manoI: pieza(D.manos, 'manoI'), puno: pieza(D.cuerpo, 'puno') };
    this.lado = {}; for (const s of LADOS) { const br = new THREE.Group(), obj = new THREE.Group(), mano = new THREE.Group(); br.rotation.order = 'YXZ'; mano.scale.x = s === 'izq' ? -1 : 1; br.add(obj, mano); br.visible = false; J.cam.add(br); this.lado[s] = { s, br, obj, mano, hay: null, est: 'vacio', t: 0, T: 1, uso: null, nadaMas: false, alza: 0, pos: new Float64Array(6), v: new Float64Array(6), copias: {} }; }
    // una sola luz para la linterna, esté donde esté: encenderla no recompila nada
    const l = this.luz = new THREE.SpotLight(0xfff0d8, 0, 26, .34, .6, 2); l.castShadow = false; l.target.position.set(0, 0, -4); this.foco = new THREE.Group(); this.foco.add(l, l.target); scene.add(this.foco); this.encendida = true; this.parpado = 0; this.cerrado = false;
    this.cinto = new THREE.Group(); this.cinto.visible = false; scene.add(this.cinto); this.bocaX = J.N?.Boca?.position.clone(); this.ARMA0 = { ...ARMA };
    this.casco = new Casco(this); this.dedo = articula(this.manos.manoD);
  }
  avisa(n, q = {}) { const e = { ...q, n, t: this.reloj }; this.op.alSuceso?.(e); this.op.son?.(e); return e; }
  suena(m, que, p = this.J.pos) { this.J.ruido = Math.max(this.J.ruido, Math.min(m, 14)); this.op.alRuido?.(m, p.clone(), que); }
  get maquinas() { return this.op.maquinas?.() || []; }
  cuenta(m) { let c = this.hecho.get(m); if (!c) this.hecho.set(m, c = { grapas: 0, pausa: false, etiqueta: false, notas: false }); return c; }
  /** al empezar otra pelea, las notas vuelven a servir */
  peleaNueva() { for (const m of this.maquinas) this.cuenta(m).notas = false; }

  // ================================================ modelos
  async modelo(id, n = 1) {
    const k = `${ARCHIVO[id]}_${id === 'linterna' || id === 'cuatro_notas' ? 1 : n}`; return this.M[k] ||= this.gl.loadAsync(`${this.R}${k}.glb`).catch(e => { delete this.M[k]; throw e; }).then(g => { const an = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()), vistos = new Set(); g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; o.raycast = () => {}; const m = o.material; if (vistos.has(m)) return; vistos.add(m); for (const q of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[q]) m[q].anisotropy = an; this.op.vestir?.(m, id); }); return g.scene; });
  }
  /** copia lista para usar, con sus nodos a mano y sin sufijo de nivel */
  async copia(id, n = 1) {
    const o = (await this.modelo(id, n)).clone(true), N = {}; o.traverse(q => { if (q.name && !q.name.startsWith('eje_')) N[q.name.replace(/_2$/, '')] = q; }); for (const q of Object.values(N)) { q.userData.p0 = q.position.clone(); q.userData.q0 = q.quaternion.clone(); } o.ars = { id, n, N };
    if (id === 'arma_maquina') { let m; N.grapas.traverse(q => { if (q.isMesh) m = q; }); if (m) o.ars.grapas = trocear(m, this.carga.nivel(id, n).grapas); } return o;
  }
  /** la mano que toca, puesta en los ejes del objeto */
  pega(l, id) {
    const a = AGARRE[id]; l.mano.clear(); const h = this.manos[a.mano]; if (!h) return; const c = h.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); c.visible = true; c.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.raycast = () => {}; o.visible = true; } }); const g = new THREE.Group(); g.add(c); g.position.set(a.m[0], a.m[1], a.m[2]);
    if (a.eje) { const y = new V3(...a.eje[0]).normalize(), z = new V3(...a.eje[1]).normalize(), x = new V3().crossVectors(y, z).normalize(); z.crossVectors(x, y); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); } else g.rotation.set(a.m[3] * G, a.m[4] * G, a.m[5] * G, 'YXZ'); l.mano.add(g); l.guante = g;
  }

  // ================================================ coger, dejar y cambiar
  estrena(id, n) { const q = this.carga.nivel(id, n); return { id, n, ...(q.cargador && id === 'pistola_humana' ? { balas: q.cargador } : {}), ...(q.grapas ? { grapas: q.grapas } : {}), ...(q.tarjetas ? { tarjetas: q.tarjetas } : {}), ...(q.etiquetas ? { etiquetas: q.etiquetas } : {}), ...(id === 'cargador_ampliado' ? { otra: 0 } : {}), ...(id === 'arma_maquina' && n === 2 ? { altavoz: true } : {}) }; }
  /** coge algo del mundo. q: { id, n, ... } o un suelto. Si no cabe, baja la vista para cambiarlo: devuelve 'cambio' */
  async coger(id, n = 1, { suelto = null, estado = null, sacar = true } = {}) {
    const q = estado || suelto?.q || this.estrena(id, n); if (this.vista || this.faena) return false; await this.modelo(q.id, q.n);
    if (q.id !== 'mochila' && this.carga.llena && !this.carga.busca(q.id)) { await this.abre('cambio', null, { q, suelto, p: suelto?.p?.clone() || this.delante(.7) }); return 'cambio'; }
    if (suelto) this.quita(suelto); this.carga.mete(q); this.avisa('coger', { id: q.id }); if (q.id === 'mochila') { await this.ponMochila(); this.avisa('mochila', { carga: this.carga.tope }); return true; } if (sacar && this.carga.lado(q.id)) await this.sacar(q.id); return true;
  }
  /** descolgarla y echársela al hombro: 1,7 s con las dos manos y el arma baja */
  async ponMochila() {
    if (this.faena || this.casco.activo) return; const o = await this.copia('mochila', 1), g = new THREE.Group(), b = new THREE.Group(), izq = this.lado.izq.hay?.id, der = this.lado.der.hay?.id; o.rotation.y = PI; g.add(o); g.rotation.order = 'YXZ'; if (izq || der) await this.guardaTodo();
    for (const s of [-1, 1]) { const c = this.manos.manoI?.clone(true); if (!c) continue; c.position.set(0, 0, 0); c.quaternion.identity(); c.visible = true; c.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.raycast = () => {}; q.visible = true; } }); const e = new THREE.Group(), w = new THREE.Group(), z = new THREE.Group(); c.position.set(-AGARRA.c[0], -AGARRA.c[1], -AGARRA.c[2]); e.add(c); w.rotation.set(.5, .2, .9, 'YXZ'); w.add(e); z.scale.x = -s; z.userData.s = s; z.add(w); b.add(z); }
    this.J.cam.add(g, b); this.ponte = { g, b, t: 0, T: 1.7 }; for (const s of LADOS) this.ocultaPelea(s, true); await this.hace(1.7, 'ponerse_mochila', 'mochila'); g.removeFromParent(); b.removeFromParent(); this.ponte = null; for (const s of LADOS) this.ocultaPelea(s, false); if (izq) await this.sacar(izq); if (der) await this.sacar(der);
  }
  pasoMochila(dt) {
    const p = this.ponte; if (!p) return; const J = this.J, k = C((p.t += dt) / p.T, 0, 1), a = ss(0, .26, k), h = ss(.36, .62, k), at = ss(.55, .8, k), x = L(-.02, .3, h) * (1 - at * .1), y = L(L(-.86, -.4, a), -.06, h) - .12 * at, z = L(-.62, -.34, h) + .75 * at; p.g.position.set(x, y, z); p.g.rotation.set(-.25 * h, L(0, -1.5, h), L(0, -.5, h)); J.cam.rotation.z += -.07 * onda(.34, .55, .66, .95, k); J.cam.position.y -= .03 * onda(.55, .66, .7, .95, k);
    if (k > .6 && !p.c) { p.c = 1; J.cr.vp += 1.1; J.temblor?.(.12); this.avisa('cuchara'); this.avisa('mochila_hombro'); } for (const m of p.b.children) { const s = m.userData.s, f = s > 0 ? h : ss(.4, .56, k); m.position.set(s > 0 ? L(.13, .3, h) : L(-.15, -.24, f), L(L(-.72, -.24, a), s > 0 ? -.13 : -.62, f) - .5 * ss(.78, .98, k), L(-.5, s > 0 ? -.36 : -.46, f)); m.rotation.set(.35 * f, 0, 0); }
  }
  delante(d, y = 0) { const J = this.J; return new V3(J.pos.x - Math.sin(J.yaw) * d, y, J.pos.z - Math.cos(J.yaw) * d); }
  quita(u) { u.o.removeFromParent(); const i = this.sueltos.indexOf(u); if (i >= 0) this.sueltos.splice(i, 1); }
  /** deja algo en el mundo. Donde esté: apoyado, de lado, y se puede volver a coger */
  async deja(q, p = this.delante(.6), yaw = this.J.yaw + .8) {
    const o = await this.copia(q.id, q.n), g = new THREE.Group(), caja = new THREE.Box3(); if (!['mochila', 'linterna', 'cuatro_notas'].includes(q.id)) o.rotation.z = PI / 2; else if (q.id === 'cuatro_notas') o.rotation.x = -PI / 2; g.add(o); caja.setFromObject(g); o.position.y -= caja.min.y; const c = caja.getCenter(new V3()); o.position.x -= c.x; o.position.z -= c.z; g.position.copy(p); g.rotation.y = yaw; g.traverse(m => { if (m.isMesh) m.castShadow = true; }); this.scene.add(g); const u = { q, o: g, p: g.position, copia: o }; this.sueltos.push(u); this.avisa('dejar', { id: q.id, p: p.clone(), cruz: true }); return u;
  }
  /** lo suelto más cercano a lo que miras, para el rótulo de «coger» */
  mirando(max = 1.7) { const J = this.J, d = new V3(0, 0, -1).applyQuaternion(J.cam.getWorldQuaternion(new THREE.Quaternion())), o = J.cam.getWorldPosition(new V3()); let m = null, k = .9; for (const u of this.sueltos) { const v = u.p.clone().sub(o), l = v.length(); if (l > max + .8 || Math.hypot(v.x, v.z) > max) continue; const c = v.divideScalar(l).dot(d); if (c > k) { k = c; m = u; } } return m; }

  // ---------------- bajar la vista: lo que llevas, colgado delante de ti
  async abre(modo, s = null, extra = {}) {
    const c = this.carga, lista = modo === 'cambio' ? c.lleva : c.de(s); if (this.vista || !lista.length) return; const v = this.vista = { modo, s, i: -1, t: 0, pitch0: this.J.pitch, yaw: this.J.yaw, cierra: false, L: [], anda: 0, ...extra }; this.avisa('mirarse', { modo });
    const filas = [c.lleva.filter(q => !c.alFondo(q.id) && lista.includes(q)), c.lleva.filter(q => c.alFondo(q.id) && lista.includes(q))], cop = await Promise.all([...filas[0], ...filas[1]].map(q => this.copia(q.id, q.n))); if (this.vista !== v) return; let k = 0;
    filas.forEach((f, fi) => f.forEach((q, i) => { const o = cop[k++], g = new THREE.Group(), a = AGARRE[q.id], an = (i - (f.length - 1) / 2) * (fi ? .24 : .34), r = fi ? .7 : .46; o.rotation.set(...a.cinto, 'YXZ'); g.add(o); if (a.centro) { const b = new THREE.Box3().setFromObject(o).getCenter(new V3()); o.position.sub(b); } g.position.set(Math.sin(an) * r, fi ? -.5 : -.6, -Math.cos(an) * r); g.rotation.y = -an * .6; g.userData.y0 = g.position.y; this.cinto.add(g); v.L.push({ q, g, dir: g.position.clone().normalize() }); }));
    if (filas[1].length) { const o = await this.copia('mochila', 2); if (this.vista !== v) return; const g = new THREE.Group(); g.add(o); g.position.set(0, -.97, -.76); g.rotation.x = .12; g.userData.y0 = g.position.y; this.cinto.add(g); v.bolsa = g; } this.cinto.visible = true; if (modo === 'cambio') await this.enseña(v);
  }
  /** la cosa nueva se queda en la mano mientras eliges */
  async enseña(v) { if (v.q.id === 'mochila') return; const id = v.q.id, a = AGARRE[id], s = this.carga.lado(id) || 'izq', o = await this.copia(id, v.q.n), g = new THREE.Group(), h = { mano: new THREE.Group() }; if (this.vista !== v) return; h.mano.scale.x = s === 'izq' ? -1 : 1; if (a.mano) this.pega(h, id); else { const c = new THREE.Box3().setFromObject(o).getCenter(new V3()); o.position.sub(c); o.position.y += .04; this.pega(h, 'inhibidor'); } g.add(o, h.mano); const r = a.rep || [-.17, -.17, -.42, .1, .7, 0]; g.position.set(r[0] * 1.35, r[1] - .02, r[2]); g.rotation.set(r[3], r[4], r[5], 'YXZ'); v.nueva = g; this.J.cam.add(g); }
  cierraVista() { const v = this.vista; if (!v) return; v.nueva?.removeFromParent(); this.vista = null; this.cinto.clear(); this.cinto.visible = false; this.vuelve = { t: 0, a: v.pitch0 }; }
  pasoVista(dt, E) {
    const v = this.vista, J = this.J; v.t += dt; const k = ss(0, .3, v.t), baja = v.L.some(l => this.carga.alFondo(l.q.id)) ? -.82 : -.9; if (v.t < .34) { J.pitch = L(v.pitch0, baja, k); J.yaw = v.yaw; } else { J.pitch = C(J.pitch, -1.25, -.45); J.yaw = v.yaw + C(ang(J.yaw - v.yaw), -.75, .75); }
    this.cinto.position.set(J.pos.x, J.alto, J.pos.z); this.cinto.rotation.y = v.yaw; const d = new V3(0, 0, -1).applyEuler(new THREE.Euler(J.pitch, J.yaw - v.yaw, 0, 'YXZ')); let m = -1, mc = .955; v.L.forEach((l, i) => { const c = l.dir.dot(d) + (i === v.i ? .012 : 0); if (c > mc) { mc = c; m = i; } }); if (m !== v.i) { v.i = m; if (m >= 0) this.avisa('miras', { id: v.L[m].q.id }); }
    v.L.forEach((l, i) => { const on = i === v.i; l.k = am(l.k || 0, on ? 1 : 0, 14, dt); l.g.position.y = l.g.userData.y0 - .35 * (1 - k) + .055 * l.k; l.g.scale.setScalar(1 + .1 * l.k); }); if (v.bolsa) v.bolsa.position.y = v.bolsa.userData.y0 - .3 * (1 - k);
    if (v.modo === 'cambio') {
      if (Math.hypot(E.mover.x, E.mover.y) > .5) v.anda += dt; if (v.t > .35 && v.anda > .22) { this.avisa('cambio_no', { id: v.q.id }); this.cierraVista(); return; }
      if (E.nuevo.usar && v.t > .3) { if (v.i < 0) { this.avisa('cambio_no', { id: v.q.id }); this.cierraVista(); return; } this.cambia(v.L[v.i].q.id, v); }
    }
  }
  /** suelta una cosa y se queda con la nueva. Lo montado en el arma tarda 3 s; con máquinas alerta, no se puede */
  async cambia(id, v) {
    const no = this.datos.reglas.carga.noSeDeja.find(q => q.id === (id === 'linterna_acoplable' ? 'linterna' : id)); if (no && this.op.tramo && antesDe(this.op.tramo(), no.hasta)) { this.avisa('no_se_deja', { id }); return false; }
    const s = this.sitioDe(id); this.cierraVista(); if (s) { if (this.op.alerta?.()) { this.avisa('no_ahora', { id }); return false; } await this.hace(this.datos.reglas.carga.lleno.montadoS || 3, 'desmontar', id); this.desmonta(id); }
    for (const l of LADOS) if (this.lado[l].hay?.id === id) this.vacia(l); const vieja = this.carga.saca(id); if (v.suelto) this.quita(v.suelto); this.carga.mete(v.q); await this.deja(vieja, v.p); this.avisa('cambiar', { deja: id, coge: v.q.id }); if (this.carga.lado(v.q.id)) await this.sacar(v.q.id); return true;
  }
  /** un rato con las dos manos ocupadas y la vista baja */
  hace(T, n, id) { return new Promise(r => { this.faena = { t: 0, T, n, id, r }; this.avisa(n, { id, T }); }); }

  // ================================================ sacar y guardar
  modoArma() { return this.J.pelea.modo === 'arma'; }
  async sacar(id) {
    const q = this.carga.busca(id), s = this.carga.lado(id); if (!q || !s) return false; const l = this.lado[s]; if (l.hay === q && l.est !== 'baja') return true; if (l.est === 'usa') return false; if (l.hay) { await this.guardar(s); if (l.hay) return false; }
    const T = this.carga.tarda(id), fondo = this.carga.alFondo(id); l.hay = q; l.est = 'espera'; const o = l.copias[id + q.n] ||= await this.copia(id, q.n); if (l.hay !== q) return false; if (fondo) { this.avisa('fondo', { id, T }); const p = this.lado[otro(s)]; if (p.hay && p.est === 'mano') await this.guardar(otro(s)); await this.hace(T - .35, 'rebuscar', id); if (l.hay !== q) return false; }
    if (s === 'der' && this.modoArma()) this.J.pelea.cambiar('manos'); this.J.pelea.ocupar(s, { pose: null, boton: true, arsenal: id }); this.ocultaPelea(s, true); l.obj.clear(); l.obj.add(o); this.pega(l, id); l.o = o; l.est = 'sube'; l.t = 0; l.T = .35; l.br.visible = true; this.carga.usa(id); this.ultimo[s] = id; const r = AGARRE[id].rep; for (let i = 0; i < 6; i++) { l.pos[i] = r[i]; l.v[i] = 0; } this.pinta(l); this.avisa('sacar', { id, s }); return new Promise(k => { l.listo = k; });
  }
  guardar(s) { const l = this.lado[s]; if (!l.hay || l.est === 'baja') return Promise.resolve(false); if (l.est === 'espera') { this.vacia(s); return Promise.resolve(true); } l.uso = null; l.est = 'baja'; l.t = 0; l.T = .28; this.avisa('guardar', { id: l.hay.id, s }); return new Promise(k => { l.listo = k; }); }
  guardaTodo() { return Promise.all(LADOS.map(s => this.guardar(s))); }
  vacia(s) { const l = this.lado[s]; if (this.J.pelea.lado[s].ocupado?.arsenal) this.J.pelea.liberar(s); this.ocultaPelea(s, false); l.hay = null; l.o = null; l.uso = null; l.est = 'vacio'; l.br.visible = false; l.obj.clear(); l.mano.clear(); }
  ocultaPelea(s, si) { const p = this.J.pelea.lado[s]; for (const o of [p.br, p.bz, p.co]) if (o) o.visible = !si; }

  // ================================================ montajes en la X-56D
  sitioDe(id) { return Object.keys(this.montado).find(k => this.montado[k]?.q.id === id) || null; }
  /** ata un acople a la X-56D. Lo que hubiera en ese sitio se queda en la carga, sin montar */
  async monta(id, n = this.carga.busca(id)?.n || 1) {
    const d = this.carga.obj[id], sitio = d?.sitio; if (!sitio) return false; const lin = id === 'linterna_acoplable' ? this.carga.saca('linterna') : null; if (lin) for (const s of LADOS) if (this.lado[s].hay?.id === 'linterna') this.vacia(s); let q = this.carga.busca(id); if (!q) { q = this.estrena(id, n); if (!this.carga.mete(q)) { if (lin) this.carga.mete(lin); return false; } } q.n = Math.max(q.n, n); const o = await this.copia(id, q.n); if (this.montado[sitio]) this.desmonta(this.montado[sitio].q.id, false); this.montado[sitio] = { q, o }; const N = this.J.N, raiz = N.arma || N.Boca.parent;
    if (sitio === 'cargador') { N.cargador.add(o); const p = Object.values(o.ars.N)[0]; o.position.copy(p.userData.p0).negate(); N.cargador.traverse(m => { if (m.isMesh && !o.getObjectById(m.id)) m.layers.disable(0); }); ARMA.cargador = this.carga.nivel(id, q.n).cargador; if (q.otra == null) q.otra = 0; q.cara = 0; q.giro = 0; }
    else { raiz.add(o); if (sitio === 'boca') N.Boca.position.copy(o.ars.N.pt_boca.position); } this.avisa('montar', { id, nivel: q.n, sitio }); return true;
  }
  desmonta(id, suena = true) { const s = this.sitioDe(id); if (!s) return; const { o } = this.montado[s], N = this.J.N; o.removeFromParent(); delete this.montado[s]; if (s === 'boca') N.Boca.position.copy(this.bocaX); if (s === 'cargador') { N.cargador.traverse(m => m.layers.enable(0)); ARMA.cargador = this.ARMA0.cargador; this.J.balas = Math.min(this.J.balas, ARMA.cargador); } if (suena) this.avisa('soltar_acople', { id }); }
  /** sube de nivel lo que ya llevas; se ve en cuanto acaba */
  async mejora(id) { const q = this.carga.busca(id); if (!q || !this.carga.obj[id].niveles.some(k => k.n === q.n + 1)) return false; const nu = this.estrena(id, q.n + 1); for (const k in nu) if (typeof nu[k] !== 'number' || k === 'n' || q[k] == null) q[k] = nu[k]; const s = this.sitioDe(id); if (s) { this.desmonta(id, false); await this.monta(id, q.n); } for (const l of LADOS) if (this.lado[l].hay === q) { this.vacia(l); await this.sacar(id); } this.avisa('mejora', { id, nivel: q.n }); return true; }
  /** cuánto hace la bala de la X-56D con lo que lleva puesto. d: metros */
  danioX56(d, base = this.ARMA0.danio) { const b = this.montado.boca; return b?.q.id === 'silenciador' && d > this.carga.nivel('silenciador', b.q.n).lejos ? base / 2 : base; }
  /** metros a los que se oye un tiro de la X-56D ahora mismo */
  get ruidoTiro() { const b = this.montado.boca, n = b?.q.id === 'silenciador' ? this.carga.nivel('silenciador', b.q.n) : null; return n && this.calor < n.seguidos ? n.ruido : 45; }
  /** corriendo con la mochila tintinea la cuchara */
  get ruidoCorrer() { return this.carga.mochila ? this.carga.nivel('mochila', 1).ruidoCorrer : 9; }
  get velocidadApuntando() { return this.montado.cargador ? 1.4 : null; }

  // ================================================ mandos: antes de J.paso
  mandos(dt, E) {
    const J = this.J, g = E.g; this.reloj += dt; if (this.casco.mandos(dt, E)) return; if (this.faena) { for (const k of ['izq', 'der', 'disparar', 'recargar', 'cambiar']) E.nuevo[k] = false; return; }
    for (const s of LADOS) {
      const c = this.datos.controles[s === 'izq' ? 'bolsilloIzq' : 'bolsilloDer'], on = !!E.K?.[c.tecla] || !!g?.buttons?.[c.mando]?.pressed || !!this.falso?.[c.tecla], t = this.clave[s];
      if (on) { this.clave[s] = t + dt; if (t <= MANTENER && this.clave[s] > MANTENER && this.carga.de(s).length > 1) this.abre('elegir', s); }
      else if (t > 0) { this.clave[s] = 0; if (this.vista?.modo === 'elegir' && this.vista.s === s) { const q = this.vista.L[this.vista.i]?.q; this.cierraVista(); if (q) this.sacar(q.id); } else if (!this.vista) this.toca(s); }
    }
    if (this.vista) { this.pasoVista(dt, E); if (this.vista) for (const k of ['izq', 'der', 'disparar', 'usar', 'recargar']) { E.nuevo[k] = false; E.mano[k] = false; } return; }
    if (this.vuelve) { const v = this.vuelve; v.t += dt; J.pitch = L(J.pitch, v.a, ss(0, .3, v.t)); if (v.t > .3) this.vuelve = null; }
    // usar: el botón de cada lado. Con la X-56D en la derecha, el gatillo sigue siendo suyo
    for (const s of LADOS) { const l = this.lado[s]; if (!l.hay) continue; const nu = E.nuevo[s] || (s === 'der' && E.nuevo.disparar), ma = E.mano[s] || (s === 'der' && E.mano.disparar); if (nu) l.pulso = 0; if (l.pulso != null) { l.pulso += dt; const largo = this.largo(l); if (largo && ma && l.pulso > .45) { l.pulso = null; largo(); } else if (!largo || !ma) { const era = l.pulso; l.pulso = null; if (era <= .5 || !largo) this.usar(s); } } E.nuevo[s] = false; if (s === 'der') { E.nuevo.disparar = false; E.nuevo.apuntar = false; } }
    if (E.nuevo.cambiar) { if (this.lado.der.hay) { E.nuevo.cambiar = false; this.guardar('der').then(() => J.pelea.cambiar('arma')); } }
    if (E.nuevo.recargar) { if (this.lado.der.hay?.id === 'pistola_humana') { E.nuevo.recargar = false; this.recargaPistola(); } else if (this.modoArma()) this.recargaX(E); }
    if (E.nuevo.usar && !E.usado) { const u = this.mirando(); if (u) { E.nuevo.usar = false; this.coger(u.q.id, u.q.n, { suelto: u }); } }
  }
  /** un toque al botón de ese lado: guarda lo que lleves o saca lo último */
  toca(s) { const l = this.lado[s]; if (l.hay) return this.guardar(s); if (s === 'izq' && this.montado.costado?.q.id === 'linterna_acoplable' && !this.carga.de('izq').length) { this.enciende(); return; } const id = this.carga.busca(this.ultimo[s]) ? this.ultimo[s] : this.carga.de(s)[0]?.id; if (id) return this.sacar(id); this.avisa('nada', { s }); }
  /** con algo en la izquierda, la X-56D no se puede recargar: lo guarda, recarga y lo vuelve a sacar */
  recargaX(E) {
    const J = this.J, d = this.montado.cargador, l = this.lado.izq; if (J.rec >= 0 || this.girando || J.balas >= ARMA.cargador) return; const da = d && d.q.otra > 0; if (!l.hay && !da) return; E.nuevo.recargar = false; const sigue = () => { if (da) { this.girando = { t: 0, T: this.carga.nivel('cargador_ampliado', d.q.n).giro, d, r: 0 }; this.avisa('girar'); } else J.recargar(); }; if (l.hay) { this.pendiente = l.hay.id; this.guardar('izq').then(sigue); } else sigue();
  }
  /** la otra cara del Dos por uno se llena aparte: no regala balas */
  llenaOtra() { const d = this.montado.cargador; if (!d) return 0; const falta = ARMA.cargador - d.q.otra, da = this.op.balas ? this.op.balas(falta) : falta; d.q.otra += da; this.avisa('llenar', { balas: da }); return da; }
  enciende(si = !this.encendida) { const c = this.montado.costado; if (c?.q.n === 2) { this.cerrado = !this.cerrado; this.encendida = true; this.avisa('parpado', { cerrado: this.cerrado }); return; } this.encendida = si; this.avisa('linterna', { si }); }
  /** luz roja: las máquinas la toman por una de las suyas */
  get luzRoja() { return this.cerrado && this.montado.costado?.q.n === 2; }
  /** 4.4: decir que sí con la luz */
  asiente() { const l = this.lado.izq; if (l.hay?.id !== 'linterna' || l.est !== 'mano') return false; this.empieza(l, 'asiente', .9); this.avisa('asiente'); return true; }

  // ================================================ usar
  empieza(l, n, T, ev = {}, extra = {}) { l.est = 'usa'; l.t = 0; l.uso = { n, T, ev: Object.entries(ev).map(([k, f]) => [+k, f]), ...extra }; }
  largo(l) { const q = l.hay; if (l.est !== 'mano') return null; if (q.id === 'linterna') return () => this.dejaLinterna(); if (q.id === 'arma_maquina' && q.altavoz) return () => this.dejaAltavoz(); if (q.id === 'etiquetadora' && q.n === 2 && q.etiquetas > 0) return () => this.revisa(); return null; }
  usar(s) { const l = this.lado[s]; if (l.est !== 'mano' || !this.J.vivo) return false; const f = { pistola_humana: 'tira', arma_maquina: 'grapa', linterna: 'alumbra', inhibidor: 'descansa', etiquetadora: 'etiqueta', cuatro_notas: 'toca4' }[l.hay.id]; return this[f](l, l.hay, this.carga.nivel(l.hay.id)); }
  mira() { const c = this.J.cam; return { o: c.getWorldPosition(new V3()), d: new V3(0, 0, -1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())) }; }
  boca(l, n = 'pt_boca') { const p = l.o.ars.N[n]; this.J.cam.updateWorldMatrix(true, false); return p ? (p.updateWorldMatrix(true, false), p.getWorldPosition(new V3())) : this.J.pos.clone(); }
  tira(l, q, n) {
    if (q.balas <= 0) { this.empieza(l, 'seco', .25); this.avisa('seco'); this.trasUso = () => this.recargaPistola(); return false; } q.balas--; const J = this.J; this.empieza(l, 'tira', n.cadencia, {}, { giro: 6 - q.balas }); J.cr.vp += 1.5; J.cr.vy += rnd(-.5, .7); J.temblor(.08); J.entrada?.temblar?.(.5, .5, 80); this.suena(n.ruido, 'pistola'); this.fogonazo(l, .55); const { o, d } = this.mira(), s = .008 + J.v.length() * .003; d.add(new V3(rnd(-s, s), rnd(-s, s), rnd(-s, s))).normalize(); const p = this.boca(l); this.avisa('tiro', { p, d, quedan: q.balas }); const h = this.op.rayo?.(o, d, 40); if (h) this.op.alImpacto?.(h, d, h.distance > n.lejos ? n.danoLejos : n.dano, 'pistola'); return true;
  }
  /** el mismo fogonazo de la X-56D, más corto, en la boca que toque */
  fogonazo(l, k) { const J = this.J, p = l.o.ars.N.pt_boca; if (!J.fg || !p) return; const f = this.fg ||= J.fg.clone(true); f.removeFromParent(); f.position.set(0, 0, -.01); f.rotation.set(0, 0, rnd(0, 6.3)); f.scale.setScalar(k * rnd(.85, 1.2)); f.visible = true; p.add(f); this.tf = .045; if (J.L?.fogon) { J.L.fogon.position.copy(this.boca(l)); J.L.fogon.intensity = 5; } }
  /** nivel 1: de una en una y con las dos manos. Nivel 2: sola, con una */
  async recargaPistola() {
    const l = this.lado.der, q = l.hay; if (q?.id !== 'pistola_humana' || l.est !== 'mano') return false; const n = this.carga.nivel(q.id), falta = n.cargador - q.balas; if (!falta) return false; const da = this.op.balas ? this.op.balas(falta) : falta; if (!da) { this.avisa('sin_balas'); return false; }
    if (n.manosRecarga === 2) { const i = this.lado.izq; this.pendiente2 = i.hay?.id || null; if (i.hay) await this.guardar('izq'); if (l.hay !== q || l.est !== 'mano') return false; this.J.pelea.ocupar('izq', { pose: null, boton: true, arsenal: 'mano' }); this.ocultaPelea('izq', true); this.prestaMano('izq'); }
    const T = n.recarga || .5 + da * n.recargaPorBala, b0 = q.balas; this.empieza(l, n.recarga ? 'recarga1' : 'recarga2', T, {}, { da, b0, metidas: 0, por: n.recarga ? T * .62 : n.recargaPorBala }); this.avisa('recarga', { T }); return true;
  }
  /** la mano libre que ayuda: no lleva nada */
  prestaMano(s) { const l = this.lado[s]; l.hay = null; l.o = null; l.obj.clear(); l.mano.clear(); const c = this.manos.puno.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); c.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.raycast = () => {}; } }); l.mano.add(c); l.est = 'ayuda'; l.br.visible = true; }
  finAyuda(s) { const l = this.lado[s]; if (l.est !== 'ayuda') return; this.vacia(s); if (this.pendiente2) { const id = this.pendiente2; this.pendiente2 = null; this.sacar(id); } }
  grapa(l, q, n) {
    if (q.grapas <= 0) { this.empieza(l, 'seco', .25); this.avisa('seco'); return false; } if (n.aviso) { this.suena(n.ruido, 'aviso'); this.avisa('va_a_grapar', { p: this.boca(l) }); }
    this.empieza(l, 'grapa', n.aviso + .42, { [n.aviso]: () => {
      q.grapas--; this.pinta(l); const J = this.J; J.cr.vp += .7; J.entrada?.temblar?.(.6, .2, 70); this.suena(n.ruido, 'grapa'); const { o, d } = this.mira(), h = this.op.rayo?.(o, d, n.alcance), p = this.boca(l); this.avisa('grapa', { p, d, quedan: q.grapas, a: h?.point }); if (!h) return; this.op.alImpacto?.(h, d, n.dano, 'grapa'); const m = h.maquina; if (!m) return; const c = this.cuenta(m); if (n.noPara.includes(m.tipo) && m.tipo === 'REY') { this.avisa('no_clava', { m }); return; } if (c.grapas >= n.vecesPorMaquina) { this.avisa('levanta_el_pie', { m }); return; } const parte = /pie|pierna|rod|corvej|tobillo|cad/i.test(h.parte) ? 'pie' : /pinza|mano|brazo|codo|muneca/i.test(h.parte) ? 'pinza' : null; if (!parte) { this.avisa('rebota', { m, p: h.point }); return; } const seg = n.clava * (c.grapas ? n.segundaVez : 1); c.grapas++; const frena = n.noPara.includes(m.tipo); m.clavar?.(parte, seg, { frena, p: h.point }); this.avisa(frena ? 'frena' : 'clava', { m, seg, parte, zona: h.parte });
    } }, { aviso: n.aviso }); return true;
  }
  /** nivel 2: el altavoz se queda en el suelo y avisa allí */
  dejaAltavoz() { const l = this.lado.der, q = l.hay, n = this.carga.nivel(q.id).senuelo; q.altavoz = false; this.empieza(l, 'deja', .7, { .45: () => { const p = this.delante(.8); this.cebo = { p, t: n.dura, cada: 0, m: n.ruido }; this.copia('arma_maquina', 1).then(() => {}); this.avisa('senuelo', { p, dura: n.dura }); } }); }
  alumbra() { this.enciende(!this.encendida); return true; }
  async dejaLinterna() { const l = this.lado.izq, q = l.hay, on = this.encendida, u = await this.deja(q, this.delante(.55), this.J.yaw); this.carga.saca('linterna'); this.vacia('izq'); u.luz = on; }
  descansa(l, q, n) {
    if (q.tarjetas <= 0) { this.empieza(l, 'seco', .3); this.avisa('sin_tarjetas'); return false; }
    this.empieza(l, 'descansa', n.gesto, { [n.gesto * .42]: () => this.avisa('ficha'), [n.gesto * .8]: () => {
      q.tarjetas--; const p = this.boca(l, 'pt_campana'); this.suena(n.ruido, 'campana', p); const dur = this.op.duro ? n.pausaDuro : n.pausa, L_ = []; for (const m of this.maquinas) { if (m.vivo === false || m.P.distanceTo(this.J.pos) > n.radio || m.sorda) continue; if (m.tipo === 'REY') { this.avisa('mira_la_hora', { m }); continue; } if (m.tipo === 'CAPATAZ') { m.quienHaFichado?.(p); this.avisa('quien_ha_fichado', { m }); continue; } const c = this.cuenta(m); if (c.pausa) { this.avisa('ya_descanso', { m }); continue; } c.pausa = true; m.pausar?.(dur, { ...n.prisa, habitado: !!m.habitado }); L_.push(m); } this.avisa('campana', { p, pausa: dur, a: L_ });
    } }); return true;
  }
  /** la máquina que tienes delante, de espaldas y a mano */
  porLaEspalda(alcance) { const J = this.J; let r = null, d0 = alcance; for (const m of this.maquinas) { if (m.vivo === false) continue; const x = m.P.x - J.pos.x, z = m.P.z - J.pos.z, d = Math.max(0, Math.hypot(x, z) - .35); if (d > d0 || Math.abs(ang(Math.atan2(-x, -z) - J.yaw)) > .7) continue; const de = Math.sin(m.yaw) * x + Math.cos(m.yaw) * z; r = { m, espalda: de / Math.hypot(x, z) > .5 }; d0 = d; } return r; }
  etiqueta(l, q, n) {
    if (q.etiquetas <= 0) { this.empieza(l, 'seco', .25); this.avisa('sin_etiquetas'); return false; }
    this.empieza(l, 'etiqueta', n.gesto, { [n.gesto * .45]: () => {
      const b = this.porLaEspalda(n.alcance); if (!b) { this.avisa('etiqueta_nada'); return; } if (!b.espalda) { this.avisa('etiqueta_de_cara', { m: b.m }); return; } q.etiquetas--; const c = this.cuenta(b.m); if (b.m.habitado) { b.m.lee?.(); this.avisa('la_lee', { m: b.m }); return; } if (c.etiqueta) { this.avisa('ya_etiquetada', { m: b.m }); return; } c.etiqueta = true; const o = this.maquinas.filter(m => m !== b.m && m.vivo !== false && !m.habitado && !['CAPATAZ', 'REY'].includes(m.tipo)).sort((x, y) => x.P.distanceTo(b.m.P) - y.P.distanceTo(b.m.P))[0]; const T = o ? n.dos : n.sola; b.m.fragil?.(T, o); o?.llevar?.(T, b.m); this.avisa('fragil', { m: b.m, con: o || null, T });
    } }); return true;
  }
  revisa() { const l = this.lado.izq, q = l.hay, n = this.carga.nivel(q.id); this.empieza(l, 'revisa', .7, { .4: () => { q.etiquetas--; this.revisado = n.revisado; this.avisa('revisado', { T: n.revisado }); } }); }
  toca4(l, q, n) {
    const r = [.3, .62, .94, 1.26].map((t, i) => [t, () => this.avisa('nota', { i, p: this.J.pos.clone() })]); this.empieza(l, 'toca', n.gesto, { ...Object.fromEntries(r), 1.6: () => {
      this.suena(n.ruido, 'notas'); const van = []; for (const m of this.maquinas) { if (m.vivo === false || m.P.distanceTo(this.J.pos) > n.radio) continue; if (m.tipo === 'REY') { if (this.op.reyCalla?.()) { m.calla?.(3); this.avisa('el_rey_calla', { m }); } continue; } const c = this.cuenta(m); if (c.notas) continue; c.notas = true; if (m.habitado) { m.tararea?.(n.habitadoCalla); this.avisa('tararea', { m, T: n.habitadoCalla }); } else { m.contesta?.(n.revela); this.avisa('contesta', { m, T: n.revela }); } m.sabe?.(this.J.pos.clone(), n.teSaben); van.push(m); } this.avisa('melodia', { a: van });
    } }); return true;
  }

  // ================================================ cada fotograma, después de J.paso
  /** lo que cambia en el modelo cuando cambian las cuentas */
  pinta(l) { const u = l.o?.ars, q = l.hay; if (!u) return; u.grapas?.(q.grapas); if (q.id === 'inhibidor' && u.N.tarjeta) u.N.tarjeta.visible = q.tarjetas > 0; }
  paso(dt) {
    const J = this.J; this.revisado = Math.max(0, this.revisado - dt); if (this.faena) { const f = this.faena; f.t += dt; J.mv.y += (-.02 - J.mv.y) * Math.min(1, dt * 6); if (f.t >= f.T) { this.faena = null; f.r(); } }
    // la X-56D: ruido, calor, giro y manos
    const N = J.N, b = this.montado.boca, oj = b?.q.id === 'silenciador' ? this.carga.nivel('silenciador', b.q.n) : null; if (J.disparos !== this.tirosJ) { this.tirosJ = J.disparos; const r = this.ruidoTiro; J.ruido = Math.min(14, r); this.op.alRuido?.(r, J.pos.clone(), 'tiro'); if (oj) { this.calor++; this.tCalor = oj.enfria; if (this.calor === oj.seguidos) this.avisa('oreja_caliente'); this.avisa('tiro_callado', { calla: r === oj.ruido }); if (J.fg) { J.fg.scale.setScalar(r === oj.ruido ? .25 : .8); } if (J.L?.fogon && r === oj.ruido) J.L.fogon.intensity *= .15; } }
    if (this.calor && (this.tCalor -= dt) <= 0) { if (oj && this.calor >= oj.seguidos) this.avisa('oreja_fria'); this.calor = 0; }
    if (J.corriendo && this.carga.mochila && J.ruido < 6.5) { J.ruido = Math.max(J.ruido, 6 * this.ruidoCorrer / 9); const p = Math.floor(J.bob / PI); if (p !== this._pc) { this._pc = p; this.avisa('cuchara'); } }
    const bv = this.bajaRig = am(this.bajaRig || 0, this.vista || this.faena || this.casco.activo ? 1 : 0, 12, dt); if (bv > .01) { J.rig.position.y -= .34 * bv; J.rig.rotation.x -= .6 * bv; }
    if (this.girando) this.pasoGiro(dt); if (this.pendiente && !this.girando && J.rec < 0 && this.lado.izq.est === 'vacio') { const id = this.pendiente; this.pendiente = null; this.sacar(id); }
    if (this.montado.cargador) { const o = this.montado.cargador; o.o.rotation.x = 0; this.poneGiro(o); }
    if (N.manoD && this.dedo) aprieta(N.manoD, J.pelea.modo === 'arma' ? ss(.02, .1, J.tir) : 0); this.pasoLed(); this.pasoMochila(dt); this.casco.paso(dt);
    if (this.tf > 0 && (this.tf -= dt) <= 0) this.fg.visible = false; for (const s of LADOS) this.pasoLado(this.lado[s], dt); if (N.manoI) N.manoI.visible = this.lado.izq.est === 'vacio' && !this.ponte; this.pasoLuz(dt); if (this.cebo) { const c = this.cebo; c.t -= dt; if ((c.cada -= dt) <= 0) { c.cada = 2.2; this.op.alRuido?.(c.m, c.p.clone(), 'senuelo'); this.avisa('senuelo_habla', { p: c.p }); } if (c.t <= 0) this.cebo = null; }
  }
  /** el visor tiene doce pilotos; con el cargador grande hacen falta más: los mismos, más juntos, en la misma ranura */
  pasoLed() {
    const J = this.J, n = ARMA.cargador, N = J.N; if (!J.led || !N.Led_ini) return; if (n === 12) { J.led.visible = true; if (this.led) this.led.visible = false; return; }
    if (!this.led || this.led.count !== n) { this.led?.removeFromParent(); const a = N.Led_ini.position, b = N.Led_fin.position, m = new THREE.Matrix4(), k = 12 / n; this.led = new THREE.InstancedMesh(J.led.geometry, J.led.material, n); for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / (n - 1)); m.makeScale(1, 1, k * .92).setPosition(p); this.led.setMatrixAt(i, m); this.led.setColorAt(i, new THREE.Color()); } this.led.frustumCulled = false; this.led.raycast = () => {}; N.Led_ini.parent.add(this.led); this.ledB = -1; }
    J.led.visible = false; this.led.visible = true; if (this.ledB === J.balas) return; this.ledB = J.balas; const c = new THREE.Color(), poco = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const on = i < J.balas; c.setHex(on ? J.balas <= poco ? 0xff2a10 : 0xffa030 : 0x1a0c04).multiplyScalar(on ? 3.2 : 1); this.led.setColorAt(i, c); } this.led.instanceColor.needsUpdate = true;
  }
  /** el conjunto da media vuelta sobre su centro; en la otra cara, el cargador que baja es el gemelo */
  poneGiro(m) { const o = m.o, u = o.ars, p = Object.values(u.N)[0], a = m.q.giro * PI, c = u.centro ||= new V3(.0145, -.0575, -.014); o.position.copy(p.userData.p0).negate(); if (!a) { o.rotation.set(0, 0, 0); return; } const e = new THREE.Euler(a, 0, 0), dx = -.029 * m.q.giro; const r = c.clone().add(p.userData.p0).applyEuler(e); o.rotation.copy(e); o.position.copy(c).sub(r); o.position.x += dx; }
  pasoGiro(dt) {
    const g = this.girando, J = this.J, N = J.N; g.t += dt; const u = g.t / g.T, q = g.d.q, a = q.cara, sale = onda(0, .22, .72, .95, u); J.rec = -1; J.tir = Math.max(J.tir, .1); N.cargador.position.y -= .1 * sale; N.cargador.position.x -= .05 * sale; J.rig.rotation.z -= .34 * sale; J.rig.rotation.x += .16 * sale; J.rig.position.y += .1 * sale; q.giro = L(a, 1 - a, ss(.24, .7, u)); this.poneGiro(g.d); if (N.manoI) { N.manoI.position.add(new V3(.012, -.118, .165).multiplyScalar(ss(0, .2, u) - ss(.85, 1, u))); N.manoI.position.y -= .1 * sale; N.manoI.position.x -= .05 * sale; }
    if (!g.r && u > .74) { g.r = 1; const t = J.balas; J.balas = q.otra; q.otra = t; J.pintaLed?.(); this.suena(this.carga.nivel('cargador_ampliado', q.n).ruidoGiro, 'giro'); this.avisa('encaja', { balas: J.balas }); } if (u >= 1) { q.cara = q.giro = 1 - a; this.girando = null; }
  }
  pasoLado(l, dt) {
    if (l.est === 'vacio' || l.est === 'espera') { l.br.visible = false; return; } const J = this.J, amp = C(Math.hypot(J.v.x, J.v.z) / 3, 0, 1.4), pa = J.bob + (l.s === 'der' ? 0 : PI), t = this.reloj; l.t += dt; if (l.est === 'ayuda') { this.pasoAyuda(l, dt); return; }
    const id = l.hay.id, a = AGARRE[id], q = a.rep.slice(), N = l.o.ars.N, gira = (n, x, y = 0, z = 0) => { if (N[n]) N[n].quaternion.copy(N[n].userData.q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); }, mueve = (n, x, y, z) => { if (N[n]) N[n].position.copy(N[n].userData.p0).add(new V3(x, y, z)); }, lleva = k => { for (let i = 0; i < 6; i++) q[i] = L(q[i], a.uso[i], k); }; let duro = 16, gx = 0;
    if (l.est === 'sube') { const k = 1 - ss(0, 1, l.t / l.T); q[1] -= .34 * k; q[3] -= .9 * k; q[2] += .1 * k; if (l.t >= l.T) { l.est = 'mano'; l.listo?.(true); l.listo = null; } } else if (l.est === 'baja') { const k = ss(0, 1, l.t / l.T); q[1] -= .36 * k; q[3] -= .9 * k; q[2] += .1 * k; if (l.t >= l.T) { const r = l.listo; this.vacia(l.s); l.listo = null; r?.(true); return; } }
    else if (l.est === 'usa') {
      const U = l.uso, u = l.t, k = u / U.T; for (const e of U.ev) if (!e[2] && u >= e[0]) { e[2] = true; e[1](); if (l.uso !== U) return; }
      if (U.n === 'tira') { const r = Math.exp(-u * 11) * (1 - Math.exp(-u * 90)); lleva(onda(0, .02, .75, 1.6, k)); q[2] += .05 * r; q[3] += .62 * r; q[1] += .03 * r; q[5] -= .1 * r; gx = 1 - ss(.06, .16, u); gira('martillo', .75 * ss(.12, .3, u)); gira('tambor', 0, 0, (U.giro - 1 + ss(.1, .28, u)) * PI / 3); }
      else if (U.n === 'grapa') { const v = u - U.aviso; lleva(onda(0, .1, U.T * .75, U.T, u)); if (v < 0) { q[0] += Math.sin(t * 90) * .0015; q[3] += .05 * ss(0, U.aviso, u); } else { const r = Math.exp(-v * 13) * (1 - Math.exp(-v * 120)); q[2] += .07 * r; q[3] += .22 * r; } }
      else if (U.n === 'seco') { gx = onda(0, .06, .1, .2, u); q[3] += .03 * gx; }
      else if (U.n === 'asiente') { q[3] += -.32 * Math.max(0, Math.sin(k * PI * 4)) * (1 - k * .3); }
      else if (U.n === 'deja') { const w = onda(0, .5, .6, 1, k); q[1] -= .22 * w; q[2] -= .12 * w; q[3] -= .5 * w; }
      else if (U.n === 'descansa') { lleva(onda(0, .25, .86, 1, k)); const golpe = onda(.3, .36, .37, .46, k); q[1] += .035 * onda(.2, .3, .32, .36, k) - .045 * golpe; mueve('tarjeta', 0, -.031 * ss(.35, .42, k), 0); gira('palanca', -1.15 * onda(.58, .74, .82, .95, k)); if (k > .74) { q[0] += Math.sin(t * 95) * .002 * (1 - k); q[5] += Math.sin(t * 80) * .02 * (1 - k); } if (k > .97) { mueve('tarjeta', 0, 0, 0); this.pinta(l); } }
      else if (U.n === 'etiqueta') { lleva(onda(0, .4, .55, 1, k)); gx = onda(.3, .45, .55, .7, k); duro = 24; } else if (U.n === 'revisa') { const w = onda(0, .5, .65, 1, k); q[0] += .1 * w; q[1] -= .03 * w; q[2] += .14 * w; q[4] += 2.3 * w; gx = onda(.45, .55, .6, .75, k); }
      else if (U.n === 'toca') { lleva(onda(0, .17, .88, 1, k)); if (k > .15 && k < .85) { q[0] += L(.024, -.02, ss(.17, .72, k)); q[5] += Math.sin(u * 9) * .012; } }
      else if (U.n === 'recarga1') { const w = onda(0, .15, .85, 1, k), f = onda(.12, .24, .7, .8, k); q[1] += .05 * w; q[4] += .5 * w; q[5] -= .55 * w; q[3] += .25 * w; mueve('tambor', -.027 * f, 0, 0); gira('tambor', 0, 0, ss(.3, .66, k) * PI * 4); if (!U.metidas && k > .66) { U.metidas = U.da; l.hay.balas = U.b0 + U.da; this.avisa('cargada', { balas: l.hay.balas }); } }
      else if (U.n === 'recarga2') { const w = onda(0, .3, U.T - .3, U.T, u), f = onda(.12, .32, U.T - .32, U.T - .16, u), i = Math.floor((u - .3) / U.por); q[0] -= .075 * w; q[1] += .045 * w; q[2] += .04 * w; q[3] += .55 * w; q[4] += .35 * w; q[5] += .25 * w; mueve('tambor', -.027 * f, 0, 0); gira('tambor', 0, 0, Math.max(0, i + ss(.6, 1, (u - .3) / U.por - i)) * PI / 3); this.lado.izq.meta = { u: (u - .3) / U.por - i, on: u > .15 && i < U.da }; if (i + 1 > U.metidas && i >= 0 && (u - .3) / U.por - i > .5 && U.metidas < U.da) { U.metidas++; l.hay.balas = U.b0 + U.metidas; this.avisa('una_bala', { balas: l.hay.balas }); } }
      if (u >= U.T) { l.uso = null; l.est = 'mano'; l.t = 0; mueve('tambor', 0, 0, 0); if (id === 'inhibidor') mueve('tarjeta', 0, 0, 0); if (U.n === 'recarga2') this.finAyuda('izq'); const f = this.trasUso; this.trasUso = null; f?.(); }
    }
    gira('gatillo', -.32 * gx); gira('palanca_etiq', .3 * gx); if (l.guante && AGARRE[id].mano === 'manoD') { l.guante.rotation.x = a.m[3] * G + .006 * gx; aprieta(l.guante, gx); }
    q[1] += Math.sin(t * 1.7 + (l.s === 'der' ? 0 : 2)) * .0035 - Math.abs(Math.sin(pa)) * .011 * amp; q[0] += Math.cos(pa) * .008 * amp + J.mv.x * .05; q[2] += Math.sin(pa) * .012 * amp; q[3] += Math.sin(t * 1.3) * .008 + J.mv.y * .25; q[4] += J.mv.x * .4; if (J.corriendo) { q[1] -= .05; q[3] -= .35; q[4] += l.s === 'der' ? .5 : -.5; } if (this.vista || this.faena || this.casco.activo) { q[1] -= .3; }
    const K = 1 - Math.exp(-(l.est === 'sube' || l.est === 'baja' ? 60 : l.uso?.n === 'tira' || l.uso?.n === 'grapa' ? 55 : duro) * dt); for (let i = 0; i < 6; i++) l.pos[i] += (q[i] - l.pos[i]) * K; l.br.position.set(l.pos[0], l.pos[1], l.pos[2]); l.br.rotation.set(l.pos[3], l.pos[4], l.pos[5], 'YXZ'); l.br.visible = true;
  }
  /** la izquierda que mete balas: baja a por una, sube al tambor, empuja */
  pasoAyuda(l, dt) { const m = l.meta, u = m?.u ?? 0, k = m?.on ? onda(.05, .4, .62, .95, u) : 0, q = [L(-.16, .022, k), L(-.42, -.135, k), L(-.3, -.365, k), .5, L(-.2, -.75, k), L(.3, .9, k)], K = 1 - Math.exp(-22 * dt); for (let i = 0; i < 6; i++) l.pos[i] += (q[i] - l.pos[i]) * K; l.br.position.set(l.pos[0], l.pos[1], l.pos[2]); l.br.rotation.set(l.pos[3], l.pos[4], l.pos[5], 'YXZ'); l.br.visible = true; }
  pasoLuz(dt) {
    let p = null, n = null, roja = false; const l = this.lado.izq, c = this.montado.costado, su = this.sueltos.find(u => u.q.id === 'linterna' && u.luz); if (su) { p = su.copia.ars.N.pt_haz; n = this.carga.nivel('linterna', 1); } if (l.hay?.id === 'linterna' && l.br.visible) { p = l.o.ars.N.pt_haz; n = this.carga.nivel('linterna', 1); } else if (!p && c?.q.id === 'linterna_acoplable' && this.J.rig.visible) { p = c.o.ars.N.pt_haz; n = this.carga.nivel('linterna_acoplable', c.q.n); roja = this.luzRoja; }
    if (c?.q.n === 2) { const N = c.o.ars.N; this.parpado = am(this.parpado, this.cerrado ? 1 : 0, 16, dt); for (const [k, s] of [['parpado_sup', 1], ['parpado_inf', -1]]) if (N[k]) N[k].quaternion.copy(N[k].userData.q0).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), s * L(-1.1, 0, this.parpado))); }
    const si = p && (this.encendida || su); if (p) { p.updateWorldMatrix(true, false); p.matrixWorld.decompose(this.foco.position, this.foco.quaternion, new V3()); } this.luz.intensity = am(this.luz.intensity, si ? roja ? 9 : 46 : 0, 30, dt); this.luz.color.set(roja ? 0xff2412 : 0xfff0d8); this.luz.distance = si ? (roja ? n.alcanceRojo : n.alcance) * 1.35 : this.luz.distance; this.luz.angle = roja ? .5 : .34;
  }

  // ================================================ guardar partida
  estado() { return { lleva: this.carga.lleva.map(q => ({ ...q })), mochila: this.carga.mochila, montado: Object.fromEntries(Object.entries(this.montado).map(([k, v]) => [k, v.q.id])), casco: this.casco.estado(), sueltos: this.sueltos.map(u => ({ q: { ...u.q }, p: u.p.toArray(), yaw: u.o.rotation.y, luz: !!u.luz })) }; }
  async repone(e) { for (const s of LADOS) if (this.lado[s].hay) this.vacia(s); for (const v of Object.values({ ...this.montado })) this.desmonta(v.q.id, false); for (const u of [...this.sueltos]) this.quita(u); this.carga.lleva = e.lleva.map(q => ({ ...q })); this.carga.mochila = e.mochila; await this.casco.repone(e.casco); for (const id of Object.values(e.montado)) await this.monta(id); for (const u of e.sueltos) (await this.deja({ ...u.q }, new V3(...u.p), u.yaw)).luz = u.luz; }
}
