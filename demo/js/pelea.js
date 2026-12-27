// Cuerpo a cuerpo: el lado izquierdo y el derecho van por libre. Un toque, dos toques, mantener y los dos a la vez; lo que sale lo deciden el sitio, la mirada, cómo te mueves, cómo está él y lo que lleves en esa mano.
import * as THREE from 'three';
import { son, cacharro, pitido, baraja, silbido } from './sonido.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, L = THREE.MathUtils.lerp, rnd = (a, b) => a + Math.random() * (b - a), am = (a, b, k, dt) => THREE.MathUtils.damp(a, b, k, dt), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const sale = x => 1 - Math.pow(1 - C(x, 0, 1), 3), entra = x => { x = C(x, 0, 1); return x * x * x; }, suave = x => { x = C(x, 0, 1); return x * x * (3 - 2 * x); }, mezcla = (a, b, k) => a.map((v, i) => L(v, b[i], k));
const LADOS = ['izq', 'der'], otro = s => s === 'der' ? 'izq' : 'der';

// Posturas del lado derecho [x, y, z, giro x, y, z] respecto a la cámara. El izquierdo es su reflejo.
// G0 guardia · GA con algo en la mano · GB bloqueo, antebrazos de pie · GE con escudo · GH descanso, fuera de pelea
const G0 = [.2, -.215, -.47, .55, .22, -.1], GA = [.23, -.23, -.44, .32, .1, -.18], GB = [.135, -.09, -.37, 1.12, .3, -.22], GE = [.07, -.13, -.44, .25, .35, -.1], GO = [.25, -.3, -.5, .1, -.15, -.3], GH = [.27, -.3, -.4, -.05, .1, -.15];
/* sube → (por) → va es la trayectoria; t = segundos de armar, pegar y volver · d daño · e empuje · al alcance · cam tirón de cámara [arriba, lado, ladeo] · cu balanceo del cuerpo [lado, delante]
   dir hacia dónde empuja [hacia dentro, arriba, delante] · pega qué busca si no miras a nada concreto · rx cómo lo encaja él · junto: las dos manos · corto: no se estira hasta el blanco */
export const GOLPES = {
  jab: { sube: [.21, -.18, -.41, .42, .18, 0], va: [.04, -.07, -.77, .27, .1, .55], t: [.05, .05, .15], d: 11, e: .16, al: 1.45, cam: [-.3, .7, .4], cu: [0, .25], dir: [0, 0, 1], pega: 'mira', rx: 'recto' },
  directo: { sube: [.23, -.17, -.32, .3, .15, .1], va: [.02, -.07, -.8, .27, .1, .95], t: [.06, .058, .2], d: 15, e: .28, al: 1.45, cam: [-.5, 1.7, 1.2], cu: [-.3, .5], dir: [-.1, 0, 1], pega: 'mira', rx: 'recto' },
  gancho: { sube: [.36, -.15, -.34, .15, -.35, .8], por: [.46, -.1, -.68], va: [-.12, -.07, -.62, .3, 1.0, .85], t: [.065, .075, .22], d: 16, e: .32, al: 1.3, cam: [.2, 2.6, 2.2], cu: [-.5, .2], dir: [-.85, .12, .5], pega: 'brazo', rx: 'gira' },
  subida: { sube: [.17, -.44, -.36, .2, .1, -.4], por: [.12, -.42, -.7], va: [.03, .05, -.6, 1.3, .1, -.5], t: [.075, .08, .28], d: 20, e: .38, al: 1.25, cam: [2.6, .4, .6], cu: [0, .35], dir: [0, .8, .55], pega: 'cabeza', rx: 'levanta' },
  higado: { sube: [.3, -.4, -.32, .1, -.35, .9], por: [.44, -.44, -.6], va: [-.02, -.27, -.68, .05, .85, 1.25], t: [.06, .07, .22], d: 15, e: .3, al: 1.25, cam: [-1.1, 1.8, 2.6], cu: [.45, .3], dir: [-.75, 0, .65], pega: 'cadera', rx: 'dobla' },
  martillo: { sube: [.24, .1, -.42, .85, .05, 1.0], por: [.2, .17, -.66], va: [.05, -.17, -.7, .02, .12, 1.35], t: [.075, .07, .24], d: 17, e: .15, al: 1.3, cam: [-2.4, .4, .5], cu: [0, .3], dir: [0, -.8, .5], pega: 'brazo', rx: 'hunde' },
  codazo: { sube: [.13, -.15, -.3, .1, 1.0, .35], va: [-.08, -.1, -.36, .12, 2.6, .3], t: [.055, .07, .2], d: 18, e: .3, al: 1.02, cam: [-.2, 3, 1.8], cu: [-.4, .55], dir: [-.8, 0, .6], pega: 'brazo', rx: 'gira', corto: true },
  reves: { sube: [-.13, -.12, -.36, .1, 1.35, 1.45], por: [-.16, -.05, -.72], va: [.17, -.05, -.74, .2, -.15, 1.5], t: [.06, .07, .21], d: 15, e: .3, al: 1.4, cam: [0, -2.4, -1.6], cu: [.4, .2], dir: [.85, .05, .5], pega: 'brazoO', rx: 'gira' },
  palma: { sube: [.19, -.27, -.32, .9, .1, .1], va: [.05, .0, -.74, 1.35, .05, .15], t: [.055, .06, .2], d: 13, e: .55, al: 1.35, cam: [1, .5, .3], cu: [0, .6], dir: [0, .35, .9], pega: 'cabeza', rx: 'levanta' },
  superman: { sube: [.32, .06, -.18, .4, -.2, .2], va: [0, -.03, -.84, .3, .1, .95], t: [.08, .08, .34], d: 24, e: .9, al: 1.95, cam: [-1.4, 1.6, 1.8], cu: [0, 1.2], dir: [0, -.1, 1], pega: 'mira', rx: 'recto' },
  tiron: { sube: [.2, -.14, -.42, .3, .1, .2], va: [.08, -.08, -.78, .1, .0, .35], t: [.05, .07, .3], d: 5, e: .05, al: 1.45, cam: [-.6, .5, .2], cu: [0, .3], dir: [0, 0, 1], pega: 'agarra', rx: 'tira', vuelta: [.24, -.36, -.3, .5, .2, .1] },
  contra: { sube: [.17, -.1, -.3, .5, .2, .3], va: [.0, -.05, -.82, .22, .1, .95], t: [.05, .055, .22], d: 21, e: .5, al: 1.55, cam: [-.4, 2, 1.4], cu: [-.3, .9], dir: [-.15, .1, 1], pega: 'mira', rx: 'recto' },
  volado: { sube: [.38, .0, -.24, .5, -.35, .4], por: [.36, .26, -.62], va: [-.03, -.05, -.78, .34, .3, 1.1], t: [.12, .085, .32], d: 23, e: .45, al: 1.5, cam: [-1.8, 2.4, 2.8], cu: [-.7, .7], dir: [-.45, -.35, .8], pega: 'cabeza', rx: 'hunde' },
  ganchazo: { sube: [.5, -.12, -.28, .1, -.7, .8], por: [.56, -.08, -.72], va: [-.2, -.06, -.6, .3, 1.25, .9], t: [.12, .09, .34], d: 24, e: .55, al: 1.4, cam: [.3, 3.8, 3.4], cu: [-.9, .3], dir: [-1, .1, .4], pega: 'brazo', rx: 'gira' },
  dosmanos: { sube: [.05, .13, -.5, .95, .25, .2], por: [.05, .2, -.7], va: [.045, -.16, -.72, .05, .22, .3], t: [.13, .09, .36], d: 27, e: .3, al: 1.4, cam: [-3.6, 0, .3], cu: [0, .7], dir: [0, -.85, .5], pega: 'cabeza', rx: 'hunde', junto: true },
  empujon: { sube: [.13, -.2, -.3, .7, .1, .1], va: [.12, -.08, -.76, 1.1, .1, .2], t: [.07, .08, .28], d: 5, e: 1.0, al: 1.45, cam: [-1.6, 0, 0], cu: [0, 1.1], dir: [0, 0, 1], pega: 'mira', rx: 'recto', junto: true },
  // con algo en la mano: k multiplica el daño de lo que lleves
  tajo: { sube: [.36, .06, -.36, .5, -.5, -.6], por: [.3, .06, -.72], va: [-.16, -.17, -.66, -.75, .75, .9], t: [.075, .07, .21], k: 1, e: .1, al: 1.5, cam: [-.8, 1.9, 1.4], cu: [-.3, .3], dir: [-.7, -.3, .6], pega: 'brazo', rx: 'gira' },
  tajoR: { sube: [-.16, -.02, -.4, -.4, 1.0, 1.1], por: [-.1, .02, -.72], va: [.26, -.1, -.68, -.7, .05, -.3], t: [.07, .07, .22], k: 1, e: .1, al: 1.5, cam: [.2, -1.9, -1.3], cu: [.3, .3], dir: [.8, 0, .6], pega: 'brazoO', rx: 'gira' },
  punzada: { sube: [.24, -.12, -.27, -1.0, .1, .1], va: [.04, -.07, -.78, -1.38, .06, .1], t: [.08, .06, .23], k: 1.35, e: .14, al: 1.55, cam: [-1, .5, .4], cu: [0, .7], dir: [0, 0, 1], pega: 'mira', rx: 'recto' },
  mazazo: { sube: [.32, .02, -.42, .8, -.2, -.35], por: [.26, .08, -.68], va: [-.03, -.22, -.74, -.8, .2, .35], t: [.13, .085, .33], k: 1, e: .5, al: 1.7, cam: [-3, 1, 1.4], cu: [-.3, .5], dir: [-.2, -.8, .6], pega: 'mira', rx: 'hunde' },
  barrida: { sube: [.46, -.02, -.32, .1, -.9, -1.0], por: [.46, -.06, -.7], va: [-.24, -.12, -.66, -.5, 1.0, -1.35], t: [.13, .095, .33], k: 1.05, e: .62, al: 1.7, cam: [0, 3.2, 2.6], cu: [-.7, .3], dir: [-1, 0, .45], pega: 'brazo', rx: 'gira' },
  revesM: { sube: [-.17, -.14, -.46, -.2, 1.15, 1.3], por: [-.2, -.08, -.74], va: [.26, -.12, -.72, -.5, .1, 1.2], t: [.1, .085, .3], k: .9, e: .5, al: 1.65, cam: [0, -2.8, -2], cu: [.6, .3], dir: [1, 0, .5], pega: 'brazoO', rx: 'gira' },
  pincho: { sube: [.24, -.16, -.24, -1.0, .15, .1], va: [.04, -.1, -.74, -1.4, .05, .1], t: [.09, .065, .28], k: .85, e: .85, al: 1.8, cam: [-1, .4, .4], cu: [0, .9], dir: [0, 0, 1], pega: 'mira', rx: 'recto' },
  mazazo2: { sube: [.06, .08, -.5, .95, .2, -.1], por: [.06, .16, -.7], va: [.05, -.24, -.74, -.75, .15, .1], t: [.16, .095, .42], k: 1.4, e: .7, al: 1.75, cam: [-4.2, 0, 1], cu: [0, .9], dir: [0, -.85, .5], pega: 'cabeza', rx: 'hunde', junto: true },
  escudazo: { sube: [.12, -.16, -.28, .2, .3, 0], va: [.03, -.08, -.72, .1, .15, .1], t: [.06, .065, .26], k: .9, e: 1.0, al: 1.45, cam: [-1, .8, .6], cu: [0, 1.1], dir: [0, 0, 1], pega: 'mira', rx: 'levanta' }
};
/* La pierna se dobla de verdad: se da el tobillo [lado, altura desde el suelo, delante], hacia dónde mira la puntera, y la rodilla sale sola. polo = hacia dónde apunta la rodilla · arco: entra de lado · cae: baja desde arriba */
export const PATADAS = {
  frontal: { sube: [.14, 1.1, -.52, 0, .75, -.6], por: [.1, 1.24, -.8], va: [.03, 1.28, -1.08, 0, 1, -.15], polo: [.25, .8, -.7], t: [.115, .15, .28], d: 17, e: .74, al: 2.0, cam: [2.2, .4, .6], cu: [.1, .5], dir: [0, .05, 1], pega: 'mira', rx: 'recto', ve: .22 },
  cruzada: { sube: [.62, .66, -.42, -.3, .2, -1], por: [.72, .66, -.9], va: [-.02, .56, -1.0, -1, .3, -.25], polo: [-.25, .6, -.9], t: [.115, .1, .27], d: 18, e: .26, al: 1.75, cam: [-.7, 2, 2], cu: [.45, .2], dir: [-1, -.05, .35], pega: 'pierna', rx: 'cruza', ca: [.5, -.66, -.2], ve: .5, arco: true },
  media: { sube: [.46, 1.16, -.52, -.3, .3, -1], por: [.68, 1.36, -.9], va: [-.1, 1.32, -.98, -1, .4, -.15], polo: [-.15, 1.15, -.5], t: [.12, .105, .3], d: 20, e: .5, al: 1.9, cam: [1, 2.8, 3], cu: [.7, .1], dir: [-.95, .1, .4], pega: 'brazo', rx: 'gira', ca: [.72, -.5, -.3], ve: .14, arco: true },
  lateral: { sube: [.08, 1.14, -.52, -1, .35, -.1], por: [.06, 1.27, -.8], va: [.0, 1.33, -1.12, -1, .3, 0], polo: [-.3, .9, -.3], t: [.12, .15, .34], d: 22, e: .95, al: 2.1, cam: [1.2, .8, 4], cu: [.75, -.25], dir: [0, 0, 1], pega: 'mira', rx: 'recto', ca: [.12, -.66, .05], ve: .18 },
  talon: { sube: [.1, 1.5, -.78, 0, 1, -.1], por: [.05, 1.72, -1.02], va: [.03, 1.45, -.98, 0, .95, -.35], polo: [.4, .8, -.5], t: [.17, .1, .32], d: 24, e: .1, al: 1.7, cam: [-3, 0, .8], cu: [0, .2], dir: [0, -.95, .3], pega: 'cabeza', rx: 'hunde', cae: true },
  rodillazo: { sube: [.15, .5, 0, 0, -.7, -.7], va: [.06, .6, -.4, 0, -.75, -.65], polo: [0, .3, -1], t: [.1, .12, .26], d: 21, e: .42, al: 1.12, cam: [1.6, .3, .8], cu: [0, .4], dir: [0, .5, .8], pega: 'cadera', rx: 'dobla', ve: .56 },
  barrido: { sube: [.72, .3, -.42, -.4, .2, -1], por: [.8, .24, -.95], va: [-.2, .2, -1.0, -1, .3, -.3], polo: [-.3, .3, -1], t: [.12, .12, .34], d: 14, e: .5, al: 1.75, cam: [-1.2, 3, 3.4], cu: [.3, .2], dir: [-1, 0, .2], pega: 'pierna', rx: 'barre', ca: [.55, -.72, -.2], baja: .3, ve: .56, arco: true },
  pisoton: { sube: [.16, .82, -.58, .05, .15, -1], va: [.03, .3, -.9, .05, .1, -1], polo: [.55, .8, -.35], t: [.13, .09, .3], d: 40, e: 0, al: 1.55, cam: [-3.2, 0, 0], cu: [.12, .1], dir: [0, -1, 0], pega: 'suelo', rx: 'hunde', suelo: true, cae: true },
  puntapie: { sube: [.3, .55, -.2, 0, -.2, -1], por: [.2, .3, -.62], va: [-.02, .3, -1.06, 0, .35, -1], polo: [.2, .6, -1], t: [.1, .11, .32], d: 34, e: .5, al: 1.6, cam: [1.6, .6, .8], cu: [.2, .3], dir: [0, .25, 1], pega: 'suelo', rx: 'recto', suelo: true, ve: .16 },
  contrapared: { sube: [.13, 1.06, -.52, 0, .8, -.5], por: [.1, 1.18, -.8], va: [.02, 1.2, -1.08, 0, 1, -.1], polo: [.3, .8, -.6], t: [.14, .15, .42], d: 24, e: .9, al: 1.95, cam: [1.4, 0, 1], cu: [0, .9], dir: [0, 0, 1], pega: 'mira', rx: 'clava', ve: .24 },
  giro: { sube: [-.24, 1.2, -.55, .1, -1, -.2], por: [-.3, 1.36, -.88], va: [.02, 1.34, -1.13, 0, -1, -.1], polo: [-.45, -.85, -.1], t: [.18, .115, .36], d: 27, e: 1.15, al: 2.15, cam: [.6, -5.5, -4.2], cu: [-.4, .4], dir: [.3, .1, 1], pega: 'mira', rx: 'recto', ca: [-.3, -.6, -.05], ve: .14 },
  voladora: { sube: [.12, 1.08, -.54, 0, .8, -.6], va: [.02, 1.24, -1.14, 0, 1, -.1], polo: [.25, .8, -.7], t: [.115, .15, .4], d: 26, e: 1.25, al: 2.35, cam: [3, 0, 1], cu: [0, 1.1], dir: [0, 0, 1], pega: 'mira', rx: 'recto', ve: .24 },
  alta: { sube: [.44, 1.2, -.52, -.2, .3, -1], por: [.62, 1.46, -.84], va: [-.04, 1.5, -.98, -1, .45, -.35], polo: [-.15, 1, -.4], t: [.13, .115, .34], d: 24, e: .45, al: 1.85, cam: [2, 3.2, 4], cu: [.9, -.1], dir: [-.95, .15, .35], pega: 'cabeza', rx: 'gira', ca: [.6, -.52, -.2], ve: .08, arco: true }
};
// con algo en la mano, casi todo el giro lo pone la muñeca: si lo pone el antebrazo, el codo sube y te tapa la vista
for (const g of Object.values(GOLPES)) if (g.k) for (const q of ['sube', 'va']) if (g[q][3] < -.2) { g['m' + q] = g[q][3] * .72; g[q][3] = Math.max(-.12, g[q][3] * .28); }
const TODO = { ...GOLPES, ...PATADAS }, MUSLO = .5, CANILLA = .55, CORTE = .15, LLENA = .5, TOPE = .95, VPIE = 6.2, CLAVA = .085;      // CORTE: a partir de aquí ya no es un toque; LLENA: carga completa; TOPE: si no sueltas, sale solo · VPIE: m/s que el ojo puede seguir en la pierna; CLAVA: lo que la bota se queda en la chapa
const PONER = (o, a, b, k, c) => { const q = 1 - k, p = o.position; if (c) p.set(q * q * a[0] + 2 * q * k * c[0] + k * k * b[0], q * q * a[1] + 2 * q * k * c[1] + k * k * b[1], q * q * a[2] + 2 * q * k * c[2] + k * k * b[2]); else p.set(L(a[0], b[0], k), L(a[1], b[1], k), L(a[2], b[2], k)); o.rotation.set(L(a[3], b[3], k), L(a[4], b[4], k), L(a[5], b[5], k), 'YXZ'); };
const curva = (a, b, k, c) => { const r = mezcla(a, b, k), q = 1 - k; if (c) for (let i = 0; i < 3; i++) r[i] = q * q * a[i] + 2 * q * k * c[i] + k * k * b[i]; return r; };
/* Dos golpes iguales no se ven iguales: cada uno sale con un aire. [lado, alto, giro de muñeca, tiempo, cámara, curva]. Sale de una baraja por golpe, así que nunca se repite el anterior */
const AIRES = [[0, 0, 0, 1, 1, 1], [.055, .035, .3, .92, 1.2, 1.3], [-.045, .04, -.26, 1.07, .8, .75], [.035, -.055, .17, .96, 1.1, 1.15], [-.05, -.03, -.36, 1.1, .9, 1.35], [.02, .065, .42, 1.03, 1.3, .9]];
const _a = new V3(), _b = new V3(), _c = new V3(), _k = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), Y = new V3(0, 1, 0);

/** dobla una cosa por la mitad: la grifa torcida, la cubeta abollada. Se guarda la forma original para la partida siguiente */
export function torcer(malla, k) {
  malla.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(malla.matrixWorld).invert(), caja = new THREE.Box3(), M = []; malla.traverse(o => { if (!o.isMesh || o.userData.sinAO) return; const g = o.userData.recta ||= o.geometry; g.boundingBox || g.computeBoundingBox(); const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); caja.union(g.boundingBox.clone().applyMatrix4(m)); M.push([o, g, m]); }); if (!M.length) return;
  const t = caja.getSize(new V3()), e = t.x > t.y && t.x > t.z ? 0 : t.y > t.z ? 1 : 2, u = (e + 1) % 3, w = caja.getCenter(new V3()).getComponent(e), v = new V3();
  for (const [o, g, m] of M) { const n = g.clone(), P = n.attributes.position.isInterleavedBufferAttribute ? n.attributes.position.clone() : n.attributes.position, im = m.clone().invert(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); const x = v.getComponent(e) - w; if (x > 0) { const a = k * Math.min(1, x / (t.getComponent(e) * .3)), y = v.getComponent(u); v.setComponent(e, w + x * Math.cos(a) - y * Math.sin(a) * .5); v.setComponent(u, y + x * Math.sin(a)); } v.applyMatrix4(im); P.setXYZ(i, v.x, v.y, v.z); } n.setAttribute('position', P); n.computeBoundingSphere(); n.boundsTree = null; if (o.geometry !== g) o.geometry.dispose(); o.geometry = n; }
}
export const enderezar = malla => malla.traverse(o => { if (o.isMesh && o.userData.recta && o.geometry !== o.userData.recta) { o.geometry.dispose(); o.geometry = o.userData.recta; } });

const hueso = () => ({ v: false, p: [0, 0, 0, 0, -.3, -1], h: new V3(), k: new V3(0, 1, 0), A: new V3(), K: new V3(), H: new V3(), T: new V3() }), meta = hueso(), paso1 = hueso(), PLEGADA = [.18, .22, .7, 0, -1, -.4], _w = new V3(), _u = new V3(), _o = new V3(), _t = new V3();
/** parar a tiempo suena a campana limpia sobre un golpe seco: en todo el juego no hay otra cosa afinada, y se reconoce sin mirar */
const campana = p => { pitido(95, 42, .18, .3, 'sine', 0, p); for (const [f, d, v] of [[1244, 1.1, .15], [1868, .8, .09], [3110, .35, .05], [1251, 1.1, .08]]) pitido(f, f * .997, d, v, 'sine', .55, p); son('m_barra', { v: .35, p, r: 1.9 }); };

export class Pelea {
  constructor(J, D) {
    this.J = J; this.modo = 'arma'; this.alza = 0; this.hilo = []; this.tCadena = 9; this.tGolpe = 9; this.uso = {}; this.tick = 0; this.ultimo = ''; this.repe = 0; this.ultLado = ''; this.historial = []; this.alGolpear = () => null; this.sonda = null; this.presa = null; this.lado = {}; this.cuerpo = new THREE.Group(); J.scene.add(this.cuerpo); this.golpes = 0; this.rayo = this.cerca = null; this.dtp = 0;
    this.bloqueo = { on: false, t: 0 }; this.aguante = 100; this.tRota = 0; this.tEmpuja = 0; this.tPerfecta = 0; this.dolor = 0; this.duro = 0; this.gesto = null; this.reloj = 0; this.bt = { izq: { t: 9, ult: 9 }, der: { t: 9, ult: 9 } };
    const pieza = n => { let r; D.cuerpo.traverse(o => { if (o.name === n) r = o; }); r.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.raycast = () => {}; } }); return r; }, puno = pieza('puno'), bota = pieza('bota'), tramo = pieza('tramo'); this.cuchillo = pieza('cuchillo'); this.cuchillo.removeFromParent();
    // la articulación, para que al doblar no se vea el hueco de la manga: toma un solo punto de la tela
    const bola = (de, k) => { let m; de.traverse(o => { if (o.isMesh) m ||= o; }); const g = m.geometry; g.boundingBox || g.computeBoundingBox(); const e = new THREE.SphereGeometry((g.boundingBox.max.x - g.boundingBox.min.x) / 2 * m.getWorldScale(new V3()).x * k, 14, 10), n = e.attributes.position.count; for (const a in g.attributes) { if (a === 'position' || a === 'normal') continue; const q = g.attributes[a], z = q.itemSize, F = new Float32Array(n * z), i = q.count >> 1; for (let j = 0; j < n; j++) for (let c = 0; c < z; c++) F[j * z + c] = q.getComponent(i, c); e.setAttribute(a, new THREE.BufferAttribute(F, z)); } const o = new THREE.Mesh(e, m.material); o.frustumCulled = false; o.receiveShadow = true; o.raycast = () => {}; return o; };
    for (const s of LADOS) {
      const esp = s === 'der' ? 1 : -1, eb = new THREE.Group(), br = new THREE.Group(), ag = new THREE.Group(), pu = puno.clone(true); eb.scale.x = esp; pu.position.set(0, 0, 0); br.add(pu, ag); eb.add(br); J.cam.add(eb);
      const ec = new THREE.Group(), pc = new THREE.Group(), bo = bota.clone(true); ec.scale.x = esp; bo.position.set(0, 0, 0); bo.scale.x *= .88; bo.scale.z *= .92; pc.add(bo); ec.add(pc); this.cuerpo.add(ec); pc.visible = false;
      const bz = tramo.clone(true), ms = tramo.clone(true); bz.scale.multiplyScalar(.8); ms.scale.x *= .92; ms.scale.z *= .92; eb.add(bz); ec.add(ms); ms.visible = false; const co = bola(tramo, .69), ro = bola(tramo, 1.05); eb.add(co); ec.add(ro); ro.visible = false; this.lado[s] = { co, ro, s, esp, eb, br, ag, ec, pc, bz, ms, objeto: null, est: 'guardia', t: 0, g: null, pierna: false, carga: 0, conv: false, tipo: '', cola: null, T: [.1, .1, .2], desde: GA.slice(), balanceo: rnd(0, 6), pies: null, llego: true, pata: hueso() };
    }
  }
  get libre() { return this.lado.izq.est === 'guardia' && this.lado.der.est === 'guardia'; }
  get cadena() { return this.hilo.length; }
  /** lo que lleva cargando, para que él lo vea venir */
  get cargando() { return Math.max(...LADOS.map(s => this.lado[s].est === 'sube' && this.lado[s].conv ? this.lado[s].carga : 0)); }
  /** ese lado sujeta algo (una mano, una barra) y no pega; el otro conserva todos sus golpes. q = { pose, boton }: boton = true si es su propio botón el que lo sujeta */
  ocupar(s, q = {}) { this.soltar(s); this.reposo(this.lado[s]); this.lado[s].ocupado = q; }
  liberar(s) { this.lado[s].ocupado = null; }
  tiene(clase) { return ['der', 'izq'].map(s => this.lado[s]).find(l => l.objeto?.clase === clase); }
  cambiar(m) { if (this.modo === m) return; this.modo = m; this.bajaGuardia(); son('desenvainar', { v: .28, r: m === 'manos' ? 1.25 : .85 }); if (m === 'arma') for (const s of LADOS) this.reposo(this.lado[s]); }
  reposo(l) { l.est = 'guardia'; l.pierna = false; l.cola = null; l.carga = 0; l.conv = false; l.larga = false; l.mudo = false; }
  /** esquivar o encajar corta lo que estuvieras armando; lo que ya va de camino, llega */
  cancela() { this.bajaGuardia(); for (const s of LADOS) { const l = this.lado[s]; if (l.est === 'sube' || l.est === 'vuelve' || l.pierna && this.J.tTumba > 0) this.reposo(l); l.cola = null; this.bt[s].usado = true; } }
  limpia() { this.presa = this.gesto = this.iman = this.culata = null; this.hilo.length = 0; this.aguante = 100; this.tRota = this.dolor = this.duro = this.repe = 0; this.bajaGuardia(); for (const s of LADOS) this.reposo(this.lado[s]); }

  // ================================================ manos y objetos
  /** cuánto echarías de menos lo que llevas ahí */
  valor(o) { return !o ? -1 : o.clase === 'apoyo' ? 0 : o.clase === 'cuchillo' ? 31 : o.d * (o.usos == null ? 1 : Math.min(1, .35 + .65 * o.usos / (o.usos0 || 3))); }
  /** el lado que mantienes pulsado, si es uno solo */
  get elegido() { const m = this.J.entrada?.mano || {}; const s = m.izq ? 'izq' : 'der'; return this.modo === 'manos' && !!m.izq !== !!m.der && !this.lado[s].ocupado ? s : null; }
  /** objeto = { clase, malla, d, e, usos, eje } ; eje orienta la malla para que el mango quede en el puño. Sin lado: el que mantengas, el libre o el que lleve lo peor */
  coger(o, s = null) {
    const eli = s ? null : this.elegido; if (s && this.lado[s].ocupado) s = otro(s); s ||= eli || (this.lado.der.ocupado ? 'izq' : this.lado.izq.ocupado || !this.lado.der.objeto ? 'der' : !this.lado.izq.objeto ? 'izq' : this.valor(this.lado.izq.objeto) <= this.valor(this.lado.der.objeto) ? 'izq' : 'der'); const l = this.lado[s]; if (eli) { this.reposo(l); this.bt[s].usado = true; } if (l.objeto) { this.soltar(s, new V3(-Math.sin(this.J.yaw), 0, -Math.cos(this.J.yaw)).applyAxisAngle(Y, l.esp * -1.5).multiplyScalar(1.6).setY(1.1), false); son('desenvainar', { v: .25, r: .6 }); } this.cambiar('manos'); l.objeto = o; if (o.usos != null) o.usos0 ||= o.usos; const m = o.malla; this.J.cam.updateMatrixWorld(true); m.updateWorldMatrix(true, false); const de = m.parent ? l.ag.worldToLocal(m.getWorldPosition(new V3())) : null;
    m.removeFromParent(); l.ag.add(m); m.position.set(0, 0, 0); m.quaternion.identity(); o.poner?.(m); m.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.castShadow = false; q.raycast = () => {}; } }); if (de && de.length() < 2.5) l.llega = { m, t: 0, de, a: m.position.clone() }; this.gesto = { n: 'mano', s, t: 0, T: .3 }; son('recoger', { v: .4, r: .8 }); son(o.clase === 'cuchillo' ? 'desenvainar' : 'm_barra', { v: .25, r: .9 }); return s;
  }
  soltar(s, v = null, lanza = !!v) { const l = this.lado[s], o = l.objeto; if (!o) return null; l.objeto = null; if (l.llega) { l.llega.m.position.copy(l.llega.a); l.llega = null; } this.J.cam.updateMatrixWorld(true); const m = o.malla; this.J.scene.attach(m); if (m.matrixWorld.determinant() < 0) m.scale.x *= -1; m.traverse(q => { if (q.isMesh) { q.castShadow = true; } }); this.alSoltar?.(o, v || new V3(rnd(-.4, .4), .4, rnd(-.4, .4)).add(this.J.v), lanza); return o; }
  /** cualquiera de los dos: el lado que mantengas; si no, primero el derecho y después el otro */
  lanzar(s = this.elegido) { const l = s && this.lado[s].objeto ? this.lado[s] : this.lado.der.objeto ? this.lado.der : this.lado.izq; if (!l.objeto || !this.J.vivo || this.presa) return false; this.bajaGuardia(); const d = new V3(0, .12, -1).applyQuaternion(this.J.cam.quaternion); this.reposo(l); this.bt[l.s].usado = true; l.est = 'vuelve'; l.t = 0; l.g = GOLPES.mazazo; l.T = l.g.t; l.fin = l.g.va; l.dio = false; l.desde = GOLPES.mazazo.va.slice(); son('desenvainar', { v: .3, r: .6 }); this.J.cr.vp -= 2; this.soltar(l.s, d.multiplyScalar(l.objeto.pesado ? 6.2 : { cadera: 9, rodilla: 11, brazo: 11.5 }[l.objeto.clase] || 10.5)); return true; }
  /** la patada que manda lejos una pieza: solo el gesto, la fuerza la pone quien la tira */
  patear() { this.bajaGuardia(); const l = this.lado.der; for (const s of LADOS) this.reposo(this.lado[s]); this.lanza(l, PATADAS.puntapie, true, 'puntapie', { b: null, d: .8, suelo: true, mx: 0, my: 0, zona: '', mira: null }); l.mudo = true; }
  /** con las manos llenas también se abren puertas: codo, pie o hombro. Devuelve cómo lo ha hecho */
  gestoUsar(que = 'mano') { const libre = ['der', 'izq'].find(s => !this.lado[s].objeto && !this.lado[s].ocupado), n = que === 'pie' ? 'pie' : libre ? 'mano' : que === 'fino' ? 'pasa' : 'codo', s = libre || (this.lado.izq.ocupado ? 'der' : 'izq'); this.gesto = { n, s, t: 0, T: n === 'pasa' ? .55 : n === 'pie' ? .4 : .42 }; if (n === 'pie') { const l = this.lado.der; if (l.est === 'guardia') { this.lanza(l, PATADAS.frontal, true, 'frontal'); l.mudo = true; } } else if (n === 'codo') son('golpeSeco', { v: .3, r: 1.2 }); else if (n === 'pasa') son('m_tuerca', { v: .15, r: .7 }); return n; }
  gasta(l, o, p, d) {
    if (o.usos == null) return; o.usos--; const J = this.J, q = o.usos / (o.usos0 || 3); if (o.usos <= 0) { son('m_desgarro', { v: .7 }); son('m_tornillos', { v: .4 }); J.F.chispas(p, d.clone().negate(), 26, .8); J.F.esquirla?.(p, d.clone().negate(), 7, 0x6a655c, 1.2); torcer(o.malla, .9); this.soltar(l.s, d.clone().multiplyScalar(-.6).add(new V3(rnd(-1, 1), 1.6, 0))); return; }
    if (q <= .5 && !o.torcido) { o.torcido = 1; torcer(o.malla, .28); son('m_chirrido', { v: .5, r: .8 }); son('m_muelle', { v: .3 }); J.F.esquirla?.(p, d.clone().negate(), 3, 0x6a655c); } else if (q <= .25 && o.torcido < 2) { o.torcido = 2; torcer(o.malla, .5); son('m_chirrido', { v: .5, r: 1.1 }); }
  }

  // ================================================ qué golpe toca
  blanco() { let m = null; for (const R of this.J.robots || [this.J.robot]) { const b = R && this.mide(R); if (b && (!m || b.d + Math.abs(b.g) < m.d + Math.abs(m.g))) m = b; } return m; }
  mide(R) { const J = this.J; if (R.lejos || R.vivo === false && R.fiera && !R.enSuelo) return null; if (R.est === 'colgado' && J.pos.distanceTo(R.P) > 2.2) return null; const p = R.enSuelo ? R.pecho() : R.P, dx = p.x - J.pos.x, dz = p.z - J.pos.z, d = Math.hypot(dx, dz), g = ang(Math.atan2(-dx, -dz) - J.yaw); return Math.abs(g) < 1.05 && d < 3 ? { d, g, suelo: R.enSuelo, R } : null; }
  /** dónde estás, qué miras, cómo te mueves y cómo está él */
  situacion(l) {
    const J = this.J, b = this.blanco(), R = b?.R, M = J.entrada.mover, S = { b, d: b?.d ?? 9, suelo: !!b?.suelo, mx: M.x * l.esp, my: M.y, ag: J.agachado, corre: J.corriendo, sale: J.tSale < .4, zona: '', mira: null }; if (!R) return S;
    const v = !b.suelo && this.sonda?.(R), al = J.alto + Math.tan(C(J.pitch, -1.2, 1.2)) * b.d; S.mira = v || null; S.zona = v === 'torso' ? 'cuerpo' : v && v !== 'cadera' && v !== 'joroba' ? /cabeza/.test(v) ? 'cabeza' : /codo|hombro|mord/.test(v) ? 'brazo' : 'pierna' : al > 1.5 ? 'cabeza' : al < .86 ? 'pierna' : 'cuerpo';
    const cara = Math.cos(R.yaw - J.yaw); S.lat = l.esp * cara > 0 ? 'I' : 'D'; S.fuera = S.lat === 'I' ? 'D' : 'I';      // de frente, tu derecha es su izquierda
    if (R.zonaGolpe && !b.suelo) S.zona = R.zonaGolpe(v); S.espalda = cara < -.45; S.rod = R.arrod > .12 && R.est === 'pie'; S.abre = R.aturdido > .1; S.guardia = R.guardia > 0; const w = !b.suelo && R.pared?.(1.05); S.pared = !!w && ((w.x - R.P.x) * -Math.sin(J.yaw) + (w.z - R.P.z) * -Math.cos(J.yaw)) > .25; S.colgando = ['D', 'I'].find(q => R.grado?.('brazo' + q) === 3); return S;
  }
  /** reparte como una baraja: de lo que cabe aquí, lo que hace más que no sale. Nunca dos iguales seguidos */
  saca(L0) { let c = [...new Set(L0)]; for (const u of [this.ultimo, this.ultDado]) if (c.length > 1) c = c.filter(n => n !== u); c.sort((a, b) => (this.uso[a] || 0) - (this.uso[b] || 0) || Math.random() - .5); return c[Math.random() < .68 ? 0 : Math.random() * c.length | 0]; }
  elegir(l, tipo = 'toque', S = this.situacion(l)) {
    const o = l.objeto, filo = o?.clase === 'cuchillo', d = S.d, n = this.hilo.length, dos = !this.lado[otro(l.s)].objeto && !this.lado[otro(l.s)].ocupado && this.lado[otro(l.s)].est === 'guardia', libre = !o, fin = tipo === 'remate' || tipo === 'carga', X = (...a) => this.saca(a.flat().filter(Boolean));
    if (S.suelo && d < 1.85) return o && !filo && this.J.pitch < -.35 && tipo !== 'doble' ? X('mazazo', fin && dos && 'mazazo2', 'pisoton', 'puntapie') : tipo === 'doble' ? X('puntapie', 'pisoton') : X('pisoton', d > .75 && 'puntapie', fin && 'pisoton');
    if (S.corre && d > 1.1 && d < 4) return libre ? X('voladora', 'superman', 'lateral') : 'voladora';
    if (tipo === 'contra') return o ? filo ? X('punzada', 'tajoR') : o.escudo ? 'escudazo' : X('revesM', 'pincho') : d < .85 ? X('codazo', 'palma', 'rodillazo') : X('contra', 'palma', 'subida', 'gancho');
    if (tipo === 'doble' && libre && d < 1.5 && (S.colgando || S.guardia || S.abre && Math.random() < .5)) return 'tiron';
    if (S.zona === 'pierna' && d < 1.85 && !o) return S.ag ? X('barrido', 'cruzada') : fin ? X('cruzada', 'rodillazo', 'barrido') : X('cruzada', d < 1 && 'rodillazo', tipo === 'doble' && 'barrido', 'higado');
    if (S.ag && d < 1.75) return X('barrido', 'cruzada', libre && 'subida', o && !filo && 'barrida');
    if (o && !(d > 1.95 && d < 2.7)) {
      if (o.escudo) return X('escudazo', d < 1.2 && 'codazo', 'barrida'); if (filo) return fin ? X('punzada', 'tajo', d > 1.2 && 'lateral') : tipo === 'doble' ? X('tajoR', 'punzada') : n % 2 ? X('tajoR', 'punzada') : X('tajo', 'punzada', 'tajoR');
      if (S.espalda && !fin) return X('barrida', 'cruzada', 'revesM'); return fin ? X(dos && 'mazazo2', 'barrida', 'mazazo', S.pared && 'contrapared') : tipo === 'doble' ? X('revesM', 'pincho', 'frontal', d < 1.1 && 'codazo') : n === 2 && Math.random() < .5 ? X('cruzada', 'media', d < 1 && 'rodillazo') : S.my < -.3 ? X('pincho', 'revesM') : n % 2 ? X('revesM', 'barrida', 'pincho') : X('mazazo', 'barrida', 'pincho');
    }
    if (S.rod && d < 1.8) return d > 1.3 ? X('alta', 'talon') : fin ? X('subida', dos && 'dosmanos', 'alta', 'rodillazo') : X('rodillazo', 'gancho', 'martillo', 'subida');
    if (S.sale && d < 2.6) return d < 1.35 ? X('codazo', 'reves', 'higado') : X('giro', 'lateral', 'cruzada');
    if (fin && S.pared && d > .8 && d < 2.6) return X('contrapared', 'giro', d < 1.4 && 'volado');
    if (d > 1.32 && d < 2.9) return fin ? X('giro', 'lateral', 'media', S.zona === 'cabeza' && 'alta', S.my > .3 && 'voladora') : tipo === 'doble' ? X('media', 'alta', 'cruzada') : S.my < -.3 ? X('frontal', 'lateral') : Math.abs(S.mx) > .35 ? X('media', 'lateral') : X('frontal', 'media', 'lateral', 'cruzada');
    if (S.espalda) return fin ? X('volado', 'dosmanos', 'rodillazo') : X('higado', 'codazo', 'martillo', 'cruzada');
    if (tipo === 'remate') { const h = this.hilo, pies = h.filter(q => q.pierna).length, alt = h.every((q, i) => !i || q.s !== h[i - 1].s), alto = h.filter(q => q.zona === 'cabeza').length, bajo = h.filter(q => /rod|cad/.test(q.zona)).length; return !alt && !this.lado[otro(l.s)].ocupado ? X('martillo', 'reves', 'codazo') : pies && pies < h.length ? X('giro', 'volado', 'rodillazo') : bajo > 1 ? X('dosmanos', 'subida', 'barrido') : alto > 1 ? X('subida', 'alta', 'volado') : X('volado', 'subida', 'ganchazo', dos && 'dosmanos'); }
    if (fin) return S.zona === 'cabeza' ? X('subida', 'volado', 'ganchazo') : S.zona === 'brazo' ? X('ganchazo', 'volado', dos && 'dosmanos') : S.my > .4 ? X('volado', 'rodillazo', dos && 'dosmanos') : X('volado', 'ganchazo', 'subida', dos && 'dosmanos');
    if (tipo === 'doble') return d < .95 ? X('codazo', 'reves', 'higado') : X('reves', 'higado', 'palma', 'martillo');
    if (d < .84) return X('codazo', 'rodillazo', 'palma', 'higado', S.zona === 'cabeza' && 'subida');
    if (S.zona === 'cabeza') return n % 3 === 0 ? X('jab', 'directo', 'palma') : X('gancho', 'directo', 'reves', 'subida', 'martillo');
    if (S.zona === 'brazo') return X('gancho', 'reves', 'martillo', n && 'directo');
    if (S.my < -.4) return X('jab', 'palma', 'directo'); return n % 3 === 0 ? X('jab', 'directo', S.mx > .4 && 'gancho') : n % 3 === 1 ? X('directo', 'higado', 'gancho', 'palma') : X('gancho', 'reves', 'martillo', 'codazo');
  }
  /** si solo cabía uno y es el que acabas de dar, sale su pariente */
  varia(n, S, l) { const ya = x => x === this.ultimo || x === this.ultDado; if (!ya(n)) return n; const q = { pisoton: 'puntapie', puntapie: 'pisoton', voladora: 'lateral', tiron: 'reves', cruzada: 'lateral', rodillazo: 'codazo', barrido: 'cruzada', mazazo: 'barrida', barrida: 'mazazo', escudazo: 'codazo', contrapared: 'lateral', giro: 'media' }[n]; return q && !(l.objeto && S.suelo && q === 'mazazo') && (!ya(q) || n === this.ultDado && q !== n) ? q : n; }
  /** a qué pieza va. null: a lo que mires */
  sitio(g, S) {
    const R = S.b?.R; if (!R || g.pega === 'suelo') return null; if (R.sitioGolpe) return R.sitioGolpe(g, S); const hay = n => R.tieneParte(n), alguno = (...a) => a.find(n => n && hay(n)) || null, m = S.zona, baja = g.pega === 'pierna' || g.pega === 'cadera';
    if (g.pega === 'agarra') return S.colgando ? 'codo' + S.colgando : alguno('codo' + S.lat, 'codo' + S.fuera); if (S.mira && (m === 'pierna' ? baja || g.pega === 'mira' : (m === 'brazo' || m === 'cabeza') && !baja) && hay(S.mira)) return S.mira; if (m === 'cabeza' && !baja && hay('cabeza') || S.rod && !baja) return alguno('cabeza');
    if (g.pega === 'pierna') return alguno('rodilla' + S.lat, 'rodilla' + S.fuera, 'muslo' + S.lat, 'muslo' + S.fuera); if (g.pega === 'cadera') return alguno('muslo' + S.lat, 'muslo' + S.fuera); if (g.pega === 'cabeza') return S.d < g.al + .1 ? alguno('cabeza') : null; if (g.pega === 'brazo') return alguno('codo' + S.lat); if (g.pega === 'brazoO') return alguno('codo' + S.fuera); return null;
  }

  // ================================================ botones
  /** un botón por lado: toque, doble toque, mantener, y los dos a la vez */
  botones(dt, E) {
    const B = this.bt; for (const s of LADOS) { B[s].t += dt; B[s].ult += dt; }
    E = { nuevo: { ...E.nuevo }, mano: { ...E.mano } }; for (const s of LADOS) if (this.lado[s].ocupado?.boton) E.nuevo[s] = E.mano[s] = false; if (E.nuevo.izq && E.nuevo.der && !this.presa) { for (const s of LADOS) B[s].ult = B[s].t = 0; this.cubrir(); return; }
    for (const s of LADOS) if (E.nuevo[s]) {
      const b = B[s], q = B[otro(s)], o = this.lado[otro(s)], doble = b.ult < .3 && !b.doble; b.doble = doble; b.ult = b.t = 0; b.usado = false; if (!this.presa && E.mano[otro(s)] && (q.usado === 'bloqueo' || !q.usado && (q.t < .09 || o.est === 'sube' && o.conv))) { this.cubrir(); continue; } this.pide(s, doble ? 'doble' : 'toque');
    }
    // los dos apretados un rato es bloqueo, los hayas pulsado como los hayas pulsado
    if (!this.bloqueo.on && !this.presa && E.mano.izq && E.mano.der && !B.izq.usado && !B.der.usado && Math.min(B.izq.t, B.der.t) > .16 && LADOS.every(s => this.lado[s].est !== 'va')) this.cubrir();
    if (this.bloqueo.on) for (const s of LADOS) if (!E.mano[s]) { this.abre(s); break; }
  }
  cubrir() { if (this.presa || !this.J.vivo || this.tRota > 0) return; if (this.modo === 'arma') this.cambiar('manos'); if (this.bloqueo.on) return; for (const s of LADOS) { this.reposo(this.lado[s]); this.bt[s].usado = 'bloqueo'; } this.iman = this.culata = null; this.bloqueo.on = true; this.bloqueo.t = 0; this.tEmpuja = .12; son('desenvainar', { v: .2, r: 1.5 }); son('golpeSeco', { v: .2, r: 1.5, corte: 900 }); }
  bajaGuardia() { this.bloqueo.on = false; }
  /** soltar un lado es contragolpe; si sueltas los dos, solo bajas la guardia */
  abre(s) { const t = this.bloqueo.t; this.bajaGuardia(); if (t < .1 || !this.J.entrada.mano[otro(s)]) return; const l = this.lado[s]; this.tira(l, 'contra'); l.atento = true; }
  pulsa(s) { this.pide(s, 'toque'); }
  pide(s, tipo) {
    const J = this.J, l = this.lado[s], o = this.lado[otro(s)]; if (!J.vivo || J.tTumba > 0 || l.ocupado && !this.presa) return; if (this.presa) return this.forcejeo(s); if (this.modo === 'arma') return this.conArma(l, s); if (this.bloqueo.on) return;
    if (o.est === 'sube' && o.carga > 0 && !o.conv) o.larga = true; if (o.est === 'sube' || o.est === 'va' && !o.mudo || !(l.est === 'guardia' || l.est === 'vuelve' && l.t > l.T[2] * .42)) { l.cola = { tipo, t: l.pierna || o.pierna ? .6 : .3 }; return; } this.tira(l, tipo);
  }
  conArma(l, s) { const J = this.J; if (l.est !== 'guardia' || J.rec >= 0) return; if (s === 'der') return this.culatazo(); const S = this.situacion(l), n = S.suelo && S.d < 1.75 ? this.saca(['pisoton', 'puntapie']) : S.corre ? 'voladora' : S.zona === 'pierna' && S.d < 1.75 ? 'cruzada' : this.saca(['frontal', 'lateral', S.pared ? 'contrapared' : 'media']); this.lanza(l, TODO[n], true, n, S); }
  tira(l, tipo) {
    // una pieza suelta a tus pies, y la miras: el golpe es un pisotón y va a ella
    const b0 = this.blanco(), pz = !b0?.suelo && !(b0 && b0.R.altoGolpe < 1 && b0.d < 1.4) && this.aPies?.(); if (pz) { for (const s of LADOS) if (this.lado[s].pierna) this.reposo(this.lado[s]); l.tipo = tipo; this.lanza(l, PATADAS.pisoton, true, 'pisoton', { b: null, d: .6, suelo: true, mx: 0, my: 0, zona: '', mira: null }); l.pieza = pz; return; }
    const n = this.hilo.length; if (n >= 3 && (tipo === 'toque' || tipo === 'doble')) tipo = 'remate'; l.d0 = this.blanco()?.d || 9; const S = this.situacion(l), o = this.lado[otro(l.s)]; let q = this.varia(this.elegir(l, tipo, S), S, l); l.tipo = tipo; if ((q === this.ultimo || q === this.ultDado) && !l.objeto && !S.suelo && tipo !== 'carga') { const L = q in PATADAS ? ['frontal', 'lateral', 'media', 'cruzada'] : ['directo', 'gancho', 'codazo', 'reves', 'palma']; q = this.saca(L.filter(x => x !== q)); } if (q in PATADAS && o.pierna && o.est !== 'guardia') { if (!S.suelo && !l.objeto && (o.est !== 'vuelve' || o.t < o.T[2] * .8)) q = this.saca(['gancho', 'directo', 'jab', 'palma', 'reves']); else this.reposo(o); }      // un pie siempre en el suelo
    this.lanza(l, TODO[q], q in PATADAS, q, S); }
  /** arranca el golpe. Alternar lados lo acelera; repetir el mismo lo va frenando */
  lanza(l, g, pierna, nombre, S = this.situacion(l)) {
    const J = this.J, b = S.b; this.repe = this.ultLado === l.s && this.tCadena < .75 && !this.lado[otro(l.s)].ocupado ? this.repe + 1 : 0; const v = this.repe ? 1 + (l.objeto ? .05 : .16) * Math.min(4, this.repe) : this.hilo.length && this.tCadena < .6 ? .88 : 1; this.ultLado = l.s; this.ultimo = nombre; this.uso[nombre] = ++this.tick; if (this.historial.push(nombre) > 600) this.historial.shift(); g = this.aire(l, g, nombre);
    l.est = 'sube'; l.pieza = null; l.t = 0; l.carga = 0; l.conv = l.larga = l.mudo = l.atento = false; l.cola = null; l.dado = false; l.T = [g.t[0] * v, g.t[1], g.t[2] * v]; this.arma(l, g, pierna, nombre, S);
    if (b) { this.iman = { t: .16, b }; const falta = b.d - (!pierna ? g.al - .5 : nombre === 'rodillazo' ? .84 : b.suelo ? .95 : 1.28), cerca = pierna && !b.suelo && b.d < (nombre === 'rodillazo' ? .8 : 1.02); if (b.R.altoGolpe < 1 && !pierna) J.mece(0, .25, .2); if (cerca) J.v.addScaledVector(_a.set(Math.sin(J.yaw + b.g), 0, Math.cos(J.yaw + b.g)), 1.9); if (falta > 0) { const f = new V3(-Math.sin(J.yaw + b.g), 0, -Math.cos(J.yaw + b.g)); J.v.addScaledVector(f, Math.min(pierna ? 5.4 : 4.2, falta * (pierna ? 11 : 6.5))); } }
    if (pierna && g.suelo) J.v.multiplyScalar(b && b.d > 1.2 ? .7 : .15);
    if (g.junto) { const o = this.lado[otro(l.s)]; if (o.est !== 'va' && !o.ocupado) { this.reposo(o); o.g = g; o.nombre = nombre; o.est = 'sube'; o.T = l.T; o.t = 0; o.mudo = true; o.fin = g.va; o.desde = this.postura(o); } }
  }
  /** una copia del golpe con su aire: la tabla no se toca nunca */
  aire(l, g, n) {
    const [x, y, w, t, c, k] = AIRES[baraja('aire_' + n, AIRES.length)], j = a => a * rnd(.75, 1.25), dx = j(x), dy = j(y), dw = j(w), pie = !!g.polo, m = pie ? 1.5 : 1, q = { ...g, cam: g.cam.map((v, i) => v * c * (i ? rnd(.8, 1.2) : 1)), cu: g.cu.map(v => v * rnd(.8, 1.25)), t: [g.t[0] * t, g.t[1] * (2 + t) / 3, g.t[2] * t * rnd(.94, 1.06)] }; l.vr = { x: dx, y: dy };
    q.sube = g.sube.slice(); q.va = g.va.slice(); q.sube[0] += dx * .8 * m; q.sube[1] += dy * .8 * m; q.va[0] += dx * .5; q.va[1] += dy * .6; if (pie) { q.sube[3] += dw * .4; q.va[3] += dw * .5; q.polo = [g.polo[0] + dw * .5, g.polo[1], g.polo[2]]; } else { q.sube[5] += dw * .7; q.va[5] += dw; q.sube[4] += dw * .25; q.va[4] += dw * .18; }
    const p = g.por || [0, 1, 2].map(i => (g.sube[i] + g.va[i]) / 2); q.por = p.map((v, i) => v + (v - (g.sube[i] + g.va[i]) / 2) * (k - 1) + (i === 0 ? dx * m : i === 1 ? dy * m : 0)); return q;
  }
  postura(l) { const q = l.br; return [q.position.x, q.position.y, q.position.z, q.rotation.x, q.rotation.y, q.rotation.z]; }
  /** pone la trayectoria mirando a la pieza que va a recibir: así el puño llega al codo y la bota a la rodilla */
  arma(l, g, pierna, nombre, S) {
    const J = this.J, R = S.b?.R; l.desde = pierna ? l.pata.v ? l.pata.p.slice() : [g.sube[0] * .4 + .1, Math.min(.45, J.cam.position.y - 1.23), g.ca ? .02 : .2, 0, -.3, -1] : this.postura(l); l.g = g; l.pierna = pierna; l.nombre = nombre; l.parte = this.sitio(g, S); l.fin = g.va.slice(); l.R = R || null; l.dS = S.d;
    if (pierna) { l.llego = false; this.cuerpo.updateWorldMatrix(true, true); this.encara(l); return; } if (!R || g.corto || g.junto) return;
    const p = _a; if (l.parte) R.punto(l.parte, p); else p.set(0, 0, -1).applyQuaternion(J.cam.quaternion).multiplyScalar(Math.max(.5, S.d - .22)).add(J.cam.position);
    p.sub(J.cam.position).applyQuaternion(_q.copy(J.cam.quaternion).invert()); p.x *= l.esp; const n = p.length(), q = Math.min(n - .1, .84) / n; for (let i = 0; i < 3; i++) l.fin[i] = L(l.fin[i], C(p.getComponent(i) * q, i < 1 ? -.34 : i < 2 ? -.24 : -.86, i < 2 ? .34 : -.42), .7);
  }
  /** la bota va a la chapa, no al aire de delante ni a través: busca la superficie en la dirección del golpe y la persigue si él se mueve */
  encara(l) {
    const J = this.J, R = l.R, g = l.g, rod = l.nombre === 'rodillazo'; if (!R || !this.rayo) return; const f = _u.set(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)), T = _w;
    if (g.suelo) { const c = this.cerca(R, [_t.copy(J.pos).addScaledVector(f, .6).setY(.25)]); if (!c || c.d > 1.1) return; T.copy(c.p); } else if (l.parte && !rod && R.tieneParte(l.parte)) R.punto(l.parte, T); else { const al = J.cam.position.y + Math.tan(C(J.pitch, -1.2, .6)) * l.dS; R.pecho(T); T.y = rod ? T.y - .12 : C(al, T.y - .02, T.y + .16); }
    l.ec.worldToLocal(T); const V = l.vr; if (V) { T.x += V.x * .6; T.y += V.y * .6; } T.y = Math.min(T.y, rod ? -.2 : 1.58 - J.cam.position.y);
    const O = _o; if (g.arco) O.set(T.x + .6, T.y + .02, T.z + .24); else if (g.cae) O.set(T.x, T.y + .55, T.z + .14); else O.set(rod ? .1 : T.x * .5 + g.sube[0] * .4, rod ? T.y - .05 : T.y, -.12);
    const d = _t.copy(T).sub(O), n = d.length(), t = this.choca(l, O, T, .3); d.divideScalar(n || 1); T.copy(O).addScaledVector(d, Math.min(t, n + .1) - (rod ? .085 : g.arco ? .07 : .1)); if (rod) { T.y -= .47; T.z += .28; } else if (!g.arco && !g.cae) T.y -= .05;
    l.fin[0] = C(T.x, -.35, .5); l.fin[1] = C(T.y + J.cam.position.y, .1, 1.58); l.fin[2] = C(T.z, -1.42, rod ? .1 : -.32);
  }
  /** lo que le queda a la bota por recorrer: el tiempo de llegada sale de aquí, y el silencio de antes del golpe también */
  camino(l) { let a = l.pata.v ? l.pata.p : l.g.sube, s = 0; for (let k = 1; k <= 6; k++) { const b = curva(l.g.sube, l.fin, k / 6, l.g.por); s += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; } return s; }
  /** a qué distancia de a, yendo hacia b, está su chapa. En medidas del lado */
  choca(l, a, b, mas = 0) { return this.rayo ? this.rayo(l.ec.localToWorld(a.clone()), l.ec.localToWorld(b.clone()), mas) : Infinity; }
  culatazo() { this.culata = { t: 0, dado: false }; const b = this.blanco(); if (b) this.iman = { t: .16, b }; son('desenvainar', { v: .25, r: .7 }); }
  /** ya no es un toque: cambia a un golpe cargado, con lo que haya alrededor en este momento */
  convierte(l) { const pz = l.pieza, S = pz ? { b: null, d: .6, suelo: true, mx: 0, my: 0, zona: '', mira: null } : this.situacion(l); S.d = Math.max(S.d, Math.min(2.2, l.d0 * .92 || 0)); const n = pz ? 'pisoton' : this.varia(this.elegir(l, this.hilo.length >= 2 ? 'remate' : 'carga', S), S, l), g = this.aire(l, TODO[n], n), pose = l.pierna ? null : this.postura(l); l.remata = this.hilo.length >= 2; l.conv = true; l.tc = 0; this.ultimo = n; this.uso[n] = ++this.tick; this.historial[this.historial.length - 1] = n; const era = l.pierna, ot = this.lado[otro(l.s)]; if (n in PATADAS && ot.pierna && ot.est === 'vuelve') this.reposo(ot); this.arma(l, g, n in PATADAS, n, S); if (!l.pierna && pose) l.desde = pose; else if (l.pierna && !era) l.pies = null; l.T = g.t; if (g.junto) { const o = this.lado[otro(l.s)]; o.g = g; o.nombre = n; o.est = 'sube'; o.pierna = false; o.t = 0; o.T = g.t; o.mudo = true; o.fin = g.va; o.desde = this.postura(o); } son('desenvainar', { v: .22, r: .42 }); pitido(64, 150, .55, .045, 'sine', .05); this.J.entrada.golpear(l.s, .22, 60); }

  // ================================================ cubrirte y que te agarren
  /** devuelve lo que te llega de verdad. q = { R, n }: quién y con qué */
  para(d, dir, q) {
    const J = this.J; if (!this.bloqueo.on || !q?.R) { if (q?.R && this.modo === 'manos') this.corta(); return d; } const f = new V3(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)); if (f.dot(dir) > -.15) return d; const p = J.pos.clone().setY(1.3).addScaledVector(f, .5), lo = LADOS.map(s => this.lado[s]).find(l => l.objeto?.escudo), duro = q.n === 'embestida' ? 1.5 : 1;
    if (this.bloqueo.t < .19) { this.tPerfecta = .75; this.perfectas = (this.perfectas || 0) + 1; this.aguante = Math.min(100, this.aguante + 30); campana(p); J.F.chispas(p, f, 12, .6); J.F.destello?.(p, 2.2, .05); J.parar?.(.09, .05); J.entrada.temblar(.7, .9, 110); J.cr.vp -= 1; q.R.parado?.(f); return 0; }
    this.paradas = (this.paradas || 0) + 1; this.aguante -= d * duro * (lo ? .9 : 1.7); cacharro(p, .5 + d / 60, { suelto: .2 }); son('punch2', { v: .4, r: .8 }); J.F.chispas(p, f, 10, .6); J.v.addScaledVector(dir, 1.1 + d * .05); J.cr.vp += 1.2; J.temblor(.2); J.entrada.temblar(.6, .4, 120); for (const s of LADOS) { const o = this.lado[s].br.position; o.z += .07; o.y -= .03; } if (lo) this.gasta(lo, lo.objeto, p, f);
    if (this.aguante <= 0) { this.bajaGuardia(); this.tRota = 1.1; this.aguante = 45; for (const s of LADOS) this.bt[s].usado = true; son('m_viga', { v: .6, p }); son('punch1', { v: .6 }); J.cr.vp += 5; J.temblor(.5); return d * .7; } return d * (lo ? .06 : .2);
  }
  /** un golpe encajado te corta la carga */
  corta() { for (const s of LADOS) { const l = this.lado[s]; if (l.est === 'sube') { this.reposo(l); this.bt[s].usado = true; } } this.hilo.length = 0; }
  // ---- te ha agarrado: suéltate golpeando a un lado y a otro. tipo 'pierna': te ha cazado la patada
  atrapado(R, seg, tipo = 'cuerpo') { this.bajaGuardia(); for (const s of LADOS) { const l = this.lado[s]; if (tipo === 'pierna' && l.pierna && l.est !== 'guardia') { l.est = 'presa'; l.t = 0; l.fin = l.pies?.slice() || l.g.va; } else this.reposo(l); } this.presa = { R, t: seg, T: seg, n: 0, tipo, hace: this.tiene('cuchillo') ? 3 : tipo === 'pierna' ? 5 : 6, ult: '' }; }
  forcejeo(s) { const p = this.presa, l = this.lado[s]; if (!p || s === p.ult && !this.lado[otro(s)].ocupado) return; p.ult = s; p.n++; const J = this.J, c = l.objeto?.clase === 'cuchillo'; J.temblor(.25); J.cr.vy += s === 'der' ? -2 : 2; J.entrada.golpear(s, .7, 90); if (this.modo === 'manos' && l.est !== 'presa' && !l.ocupado) { const n = this.saca(['gancho', 'codazo', 'martillo']); l.g = GOLPES[n]; l.nombre = n; this.ultimo = n; l.fin = l.g.va; l.T = l.g.t; l.pierna = false; l.est = 'va'; l.t = 0; l.mudo = true; } const f = new V3(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)), q = J.pos.clone().setY(1.25).addScaledVector(f, .45); cacharro(q, c ? .5 : .7, { suelto: .5 }); if (c) { const b = p.R.util('D') ? 'hombroD' : 'hombroI'; J.F.chispas(q, Y, 20, .8); p.R.golpe(b, q, Y, f, 18, { tipo: 'romo', empuje: 0, arma: 'cuchillo' }); } if (this.presa && p.n >= p.hace) { this.suelta(); p.R.gano = true; p.R.soltar(); p.R.ataque = null; p.R.enfria = 1.1; p.R.eq.vx += f.x * .55; p.R.eq.vz += f.z * .55; J.v.addScaledVector(f, -2.6); son('m_viga', { v: .5 }); } }
  suelta() { if (this.presa) for (const s of LADOS) { const l = this.lado[s]; if (l.est === 'presa') { l.est = 'vuelve'; l.t = 0; l.desde = l.fin.slice(); l.dio = true; } } this.presa = null; }
  agarrado(dt) {
    const J = this.J, p = this.presa, R = p.R; p.t -= dt; J.temblor(dt * 1.4); const q = p.tipo === 'pierna' ? R.pecho() : R.cab.getWorldPosition(new V3()), a = q.x - J.pos.x, b = q.z - J.pos.z, k = 1 - Math.exp(-6 * dt); J.yaw += ang(Math.atan2(-a, -b) - J.yaw) * k; J.pitch += (C(Math.atan2(q.y - J.alto, Math.max(.5, Math.hypot(a, b))), -1.1, .4) - J.pitch) * k; if (p.tipo === 'pierna') J.ladeo += (Math.sin(this.reloj * 9) * .05 - J.ladeo) * k;
    if (!R.agarra) this.suelta(); else if (p.t <= 0) { const t = p.tipo, f = new V3(Math.sin(J.yaw), 0, Math.cos(J.yaw)); this.suelta(); R.gano = false; R.soltar(); R.enfria = .9; J.herir((R.finAgarre ?? (t === 'pierna' ? 16 : 25)) * (R.car?.dano ?? 1), f.multiplyScalar(t === 'pierna' ? 2 : 1.4)); if (t === 'pierna' && !R.fiera) { J.tumbar?.(.8); son('retumbo', { v: .35 }); } cacharro(J.pos.clone().setY(t === 'pierna' ? .3 : 1.2), .9); }
  }

  // ================================================ cada fotograma
  paso(dt, E) {
    const J = this.J, t = J.t || 0, pel = J.modo !== 'historia', B = this.bloqueo; this.dtp = dt; this.reloj += dt; this.tCadena += dt; this.tGolpe += dt; this.tRota -= dt; this.tEmpuja -= dt; this.tPerfecta -= dt; this.dolor = Math.max(0, this.dolor - dt); if (this.tCadena > .95) this.hilo.length = 0; if (this.tCadena > 3) this.duro = 0;
    this.aguante = Math.min(100, this.aguante + dt * (B.on ? 7 : 28)); if (B.on) { B.t += dt; this.avanza(E); } if (pel) this.botones(dt, E); else if (E.nuevo.izq || E.nuevo.der) { if (J.alPelear?.()) this.botones(dt, E); }
    if (this.presa) this.agarrado(dt); if (this.iman) { const m = this.iman; m.t -= dt; const b = this.blanco(); if (b) { J.yaw += b.g * Math.min(1, dt * 11); const hg = b.R.altoGolpe, pt = -Math.atan2(J.alto - (hg ?? .2), Math.max(.5, b.d)); if (b.suelo || hg != null) J.pitch += (pt - J.pitch) * Math.min(1, dt * 11); } if (m.t <= 0) this.iman = null; }
    const manos = this.modo === 'manos' && J.vivo; this.alza = am(this.alza, manos ? pel || this.gesto || this.manip ? 1 : .55 : 0, pel ? 13 : 5, dt); const amp = C(Math.hypot(J.v.x, J.v.z) / 3, 0, 1.4); this.cuerpo.position.copy(J.cam.position); this.cuerpo.rotation.set(0, J.yaw, 0); this.cuerpo.updateWorldMatrix(true, true); if (this.gesto && (this.gesto.t += dt) > this.gesto.T) this.gesto = null;
    for (const s of LADOS) { const l = this.lado[s]; l.t += dt; l.eb.visible = this.alza > .02; this.mueve(l, dt, E); this.muneca(l); if (l.llega) { const q = l.llega, k = suave((q.t += dt) / .16); q.m.position.lerpVectors(q.de, q.a, k); if (k >= 1) l.llega = null; } if (l.est === 'guardia' || l.pierna) this.descansa(l, dt, t, amp, pel); l.eb.position.set(J.mv.x * .03, -.42 * (1 - this.alza) + J.mv.y * .03, 0); this.unir(l); }
    { const l = LADOS.map(q => this.lado[q]).find(q => q.pierna && (q.est === 'sube' || q.est === 'va' || q.est === 'vuelve' && q.t < q.T[2] * .45)); J.picado = am(J.picado || 0, l && l.g?.ve ? Math.min(l.g.ve + .6 * Math.max(0, J.pitch), Math.max(0, .72 + J.pitch)) : 0, l ? 15 : 8, dt); this.aparta = am(this.aparta || 0, LADOS.some(q => this.lado[q].pata.v) && J.tir <= 0 ? 1 : 0, 17, dt); }
    if (this.culata) { const c = this.culata; c.t += dt; if (!c.dado && c.t > .15) { c.dado = true; this.toca(this.lado.der, { d: 22, e: .6, al: 1.5, cam: [-1, 2, 1], dir: [-.3, 0, 1], rx: 'gira' }, 'culatazo'); } if (c.t > .46) this.culata = null; }
  }
  /** con la guardia alta y andando hacia él: empujón */
  avanza(E) { const b = this.blanco(); if (E.mover.y < .5 || !b || b.suelo || b.d > 1.22) { this.tEmpuja = Math.max(this.tEmpuja, .07); return; } if (this.tEmpuja > 0) return; this.tEmpuja = 1; const l = this.lado.der; this.bajaGuardia(); l.tipo = 'empujon'; this.lanza(l, GOLPES.empujon, false, 'empujon'); l.vuelveGuardia = true; }
  mueve(l, dt, E) {
    const J = this.J, g = l.g, s = l.s; if (l.cola) { const c = l.cola; c.t -= dt; const o = this.lado[otro(s)]; if (c.t <= 0) l.cola = null; else if (o.est !== 'sube' && (o.est !== 'va' || o.mudo) && (l.est === 'guardia' || l.est === 'vuelve' && l.t > l.T[2] * .42) && !this.presa) this.pide(s, c.tipo); if (l.est === 'sube' && l.t === 0) l.t = dt; }
    if (l.est === 'sube') {
      if (l.atento && !E.mano[otro(s)] && l.t < .075) { this.reposo(l); this.historial.pop(); return; }      // ha soltado los dos: no quería contragolpe
      const G = l.g, T = l.T[0], manda = l.mudo ? this.lado[otro(s)] : l, k = manda.conv ? sale(manda.tc / .13) : sale(l.t / T), temb = manda.conv ? Math.min(1, manda.carga / LLENA) : 0; if (l.pierna) { this.encara(l); l.pies = mezcla(l.desde, G.sube, k); if (temb) { l.pies[1] += .05 * temb; l.pies[0] += Math.sin(this.reloj * 60) * .004 * temb; } } else { PONER(l.br, l.desde, G.sube, k); if (temb) { l.br.position.z += .06 * temb; l.br.position.x += .02 * temb + Math.sin(this.reloj * 63) * .0035 * temb; l.br.position.y += Math.sin(this.reloj * 51) * .003 * temb; } }
      if (l.mudo) { if (manda.est !== 'sube') { l.est = manda.est; l.t = manda.t; if (manda.est === 'guardia') this.reposo(l); } return; } if (l.t < T && !l.conv) return;
      const tiene = E.mano[s] && !this.bt[s].usado && !l.larga && l.tipo !== 'contra' && l.tipo !== 'empujon' && !J.preso && this.modo === 'manos';
      if (tiene && l.carga < TOPE) { const antes = l.carga; l.carga += dt; if (!l.conv && l.carga > CORTE) this.convierte(l); if (l.conv) { l.tc += dt; if (antes < LLENA && l.carga >= LLENA) { son('golpeSeco', { v: .28, r: 1.8 }); pitido(150, 190, .08, .05, 'sine', .05); J.entrada.golpear(s, .4, 70); } else if (Math.random() < dt * 9) son('desenvainar', { v: .07, r: rnd(.35, .5) }); } return; }
      if (l.conv && (l.tc += dt) < .09) return; l.est = 'va'; l.t = 0; l.fuerza = l.conv ? 1.2 + .95 * Math.min(1, (l.carga - CORTE) / (LLENA - CORTE)) : 1; if (l.tipo === 'remate' || l.remata) l.fuerza *= 1.25; if (this.tPerfecta > 0) l.fuerza *= 1.35;
      const c = l.g.cam, q = l.g.cu, f = Math.min(1.7, l.fuerza); if (l.pierna) l.T[1] = Math.max(l.T[1], this.camino(l) / VPIE); silbido(l.pierna ? 'pie' : l.objeto ? 'hierro' : 'puno', l.fuerza, l.T[1]); J.cr.vp += c[0] * .5 * f; J.cr.vy += c[1] * .5 * f * l.esp; J.ladeo = (J.ladeo || 0) + c[2] * .012 * l.esp * f; J.mece?.(q[0] * l.esp * f, q[1] * f, l.g.baja || 0);
    } else if (l.est === 'va') {
      const T = l.T[1], k = l.pierna ? Math.pow(C(l.t / T, 0, 1), 1.15) : entra(l.t / T); if (l.pierna) { this.encara(l); l.pies = curva(g.sube, l.fin, k, g.por); } else PONER(l.br, g.sube, l.fin, k, g.por);
      if (l.pierna && l.t > T * (l.g.suelo ? .4 : .7) && !l.llego && l.R && this.cerca && l.pata.v) { const c = this.cerca(l.R, this.puntas(l), l.parte); if (c && c.d < .025) { l.llego = true; l.t = Math.max(l.t, T); } }      // si ya ha tocado chapa, ha llegado
      if (l.t >= T && (!l.pierna || l.llego || l.t > T + .13)) { const h = l.mudo ? null : this.toca(l, g); if (l.est === 'presa') return; l.est = 'vuelve'; l.t = 0; l.dio = !!h; l.desde = l.fin.slice(); if (l.pierna) { l.desde = l.pata.v ? l.pata.p.slice() : l.fin.slice(); if (h) { l.t = -Math.max(.012, CLAVA - (this.paron || 0)); l.hunde = l.desde.slice(); l.hunde[2] -= g.arco || g.cae ? 0 : .018; } } else if (h) { l.desde[2] += .07; l.desde[1] += rnd(-.01, .02); } else if (g.por) for (let i = 0; i < 2; i++) l.desde[i] += (l.fin[i] - g.por[i]) * .22; }
    } else if (l.est === 'vuelve') {
      const T = l.T[2] * (l.dio ? .9 : l.pierna ? 1.2 : 1.25), u = Math.max(0, l.t / T); if (l.pierna && l.t < 0) l.pies = l.hunde.slice(); else if (l.pierna) l.pies = mezcla(l.desde, u < .5 ? g.sube : PLEGADA, suave(u < .5 ? u * 1.4 : u)); else { const fin = l.objeto ? GA : G0; if (g.vuelta) { if (u < .45) PONER(l.br, l.desde, g.vuelta, sale(u / .45)); else PONER(l.br, g.vuelta, fin, suave((u - .45) / .55)); } else PONER(l.br, l.desde, fin, suave(u)); }
      if (u >= 1) { l.est = 'guardia'; l.pierna = false; l.mudo = l.conv = false; l.carga = 0; l.remata = false; if (l.vuelveGuardia) { l.vuelveGuardia = false; if (E.mano.izq && E.mano.der && !this.presa) { this.cubrir(); this.bloqueo.t = .3; this.tEmpuja = .7; } } }
    } else if (l.est === 'presa') { l.pies = l.fin.slice(); l.pies[0] += Math.sin(this.reloj * 23) * .02; l.pies[1] += Math.sin(this.reloj * 17) * .02; }
  }
  muneca(l) { const g = l.g, a = g?.msube || 0, b = g?.mva || 0; l.ag.rotation.x = !l.objeto || l.pierna || l.est === 'guardia' ? 0 : l.est === 'sube' ? a * Math.min(1, l.t / l.T[0]) : l.est === 'va' ? L(a, b, entra(l.t / l.T[1])) : b * (1 - suave(l.t / l.T[2])); }
  descansa(l, dt, t, amp, pel) {
    const J = this.J, B = this.bloqueo.on, o = l.br, q0 = l.ocupado ? l.ocupado.pose || GO : B ? l.objeto?.escudo ? GE : GB : !pel ? GH : l.objeto ? GA : G0, s = Math.sin(t * 1.7 + l.balanceo), pa = Math.sin(J.bob + (l.esp > 0 ? 0 : Math.PI)), ot = this.lado[otro(l.s)], prot = ot.est !== 'guardia' && !B ? .03 : 0, clin = [l, ot].some(x => x.pierna && x.nombre === 'rodillazo' && x.est !== 'guardia') && !l.ocupado, k = 1 - Math.exp(-(B ? 30 : pel ? 13 : 6) * dt), q = [q0[0] - prot, q0[1] + s * .005 + pa * .014 * amp + prot * .8, q0[2] + pa * .02 * amp, q0[3] + s * .02, q0[4], q0[5]];
    if (clin) { q[0] = .15; q[1] = -.06; q[2] = -.62; q[3] = .15; q[4] = .15; } else if (l.pierna) { q[0] += .07; q[1] -= .02; q[2] += .05; } if (J.corriendo) { q[1] -= .05; q[2] += pa * .09; q[3] += .1; } if (B) { const c = 1 - this.aguante / 100; q[1] -= .07 * c; q[0] += .03 * c + Math.sin(t * 41) * .003 * c; if (l.s === 'izq') { q[2] -= .03; q[0] -= .015; } } if (this.tRota > 0) { q[0] += .14; q[1] -= .1; } if (this.dolor > 0) { const c = Math.min(1, this.dolor); q[1] -= .05 * c; q[0] += Math.sin(t * 38) * .012 * c; q[5] += Math.sin(t * 31) * .25 * c; } if (this.manip) { q[0] -= .11; q[1] += .05 + Math.sin(t * 17 + l.balanceo) * .012; q[2] -= .12; q[3] -= .25; }
    const G = this.gesto; if (G) { const c = Math.sin(Math.PI * C(G.t / G.T, 0, 1)); if (G.n === 'mano' && G.s === l.s) { q[0] -= .1 * c; q[1] += .02 * c; q[2] -= .3 * c; q[3] -= .2 * c; } else if (G.n === 'codo' && G.s === l.s) { q[0] += (-.02 - q[0]) * c; q[1] += (-.14 - q[1]) * c; q[2] += (-.32 - q[2]) * c; q[4] += (2.3 - q[4]) * c; } else if (G.n === 'pasa') { if (G.s === l.s) { q[0] -= .1 * c; q[2] -= .28 * c; q[1] += .06 * c; q[5] += .7 * c; } else { q[0] -= .12 * c; q[1] -= .03 * c; } } }
    if (G || B) { o.position.lerp(_b.set(q[0], q[1], q[2]), 1 - Math.exp(-26 * dt)); } else o.position.lerp(_b.set(q[0], q[1], q[2]), k); const kr = G || B ? 1 - Math.exp(-26 * dt) : k; o.rotation.set(L(o.rotation.x, q[3], kr), L(o.rotation.y, q[4], kr), L(o.rotation.z, q[5], kr), 'YXZ');
  }
  /** del codo al hombro y de la rodilla a la cadera, para que ninguna manga acabe en el aire */
  unir(l) {
    const a = l.br; l.bz.position.copy(_c.set(.078, -.094, .46).applyQuaternion(a.quaternion).add(a.position)); l.co.position.copy(_c.set(.079, -.096, .475).applyQuaternion(a.quaternion).add(a.position)); _k.set(.25, -.4, .16).sub(l.bz.position); l.bz.quaternion.setFromUnitVectors(Y, _k.normalize()); this.pata(l, this.dtp);
  }
  // ---- la pierna tiene vida propia: el golpe le dice adónde y ella va. Así, si algo lo corta a medias, baja; no desaparece ni salta
  /** la cadera va detrás del golpe. En el rodillazo manda la rodilla */
  cadera(l, p, v) { const y = this.J.cam.position.y, g = l.gp; if (l.np === 'rodillazo') { _t.set(p[0], p[1] - y + .47, p[2] - .28); return v.set(.15, -.6, .1).sub(_t).setLength(MUSLO).add(_t); } return g.ca ? v.fromArray(g.ca) : v.set(.15, -C(y - .42, .4, .76), .1); }
  /** cadera, rodilla, tobillo y puntera con dos huesos de medida fija */
  huesos(q) {
    const p = q.p, A = q.A.set(p[0], p[1] - this.J.cam.position.y, p[2]), H = q.H.copy(q.h), v = _c.copy(A).sub(H), n = v.length() || .001, D = C(n, .14, MUSLO + CANILLA - .025); v.divideScalar(n); if (n > D) H.copy(A).addScaledVector(v, -D); const x = (MUSLO * MUSLO + D * D - CANILLA * CANILLA) / (2 * D), h = Math.sqrt(Math.max(0, MUSLO * MUSLO - x * x)); _k.copy(q.k).addScaledVector(v, -_k.dot(v)).normalize(); q.K.copy(H).addScaledVector(v, x).addScaledVector(_k, h);
    _y.copy(q.K).sub(A).normalize(); _z.set(-p[3], -p[4], -p[5]); _z.addScaledVector(_y, -_z.dot(_y)); if (_z.lengthSq() < 1e-4) _z.set(0, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); q.T.copy(A).addScaledVector(_z, -.24); return q;
  }
  /** la canilla: si entra en la chapa antes de llegar al tobillo, la pierna entera se echa atrás */
  canilla(l, q, tope) { const n = q.A.distanceTo(q.K), t = this.choca(l, q.K, q.A, .04) - .04, e = Math.min(tope, n - t); if (!(e > .006)) return false; q.p[2] += e; q.h.z += e; return true; }
  pata(l, dt) {
    const q = l.pata, on = l.pierna && l.est !== 'guardia' && !!l.pies, m = meta, n = paso1; if (on) { l.gp = l.g; l.np = l.nombre; } l.pc.visible = l.ms.visible = l.ro.visible = on || q.v; if (!on && !q.v) return;
    const fija = (a, b, k) => { for (let i = 0; i < 6; i++) a.p[i] = L(q.p[i], b.p[i], k); a.h.lerpVectors(q.h, b.h, k); a.k.lerpVectors(q.k, b.k, k); return this.huesos(a); };
    // si la cámara baja porque te caes o te agachas, la pierna baja contigo; al recogerla, la rodilla mira al frente
    const y = this.J.cam.position.y, baja = y - (l.yCam ?? y); l.yCam = y; if (q.v) q.p[1] += baja; m.p = (on ? l.pies : PLEGADA).slice(); if (!on) { m.p[1] = y - 1.46; if (y < 1.2) { m.p[1] = y - 1.35; m.p[2] = -.05; } } else if (y < 1.35) m.p[1] = Math.min(m.p[1], y - .22); this.cadera(l, m.p, m.h); m.k.fromArray(l.gp.polo); if (!on || l.est === 'vuelve' && l.t > l.T[2] * .5) m.k.set(.12, .15, -1); if (!q.v) { q.v = true; q.p = l.desde.slice(); this.cadera(l, q.p, q.h); q.k.copy(m.k); } this.huesos(q); this.huesos(m); for (let i = 0; i < 3; i++) { const cerca = .42 - m.K.length(); if (cerca < .005) break; m.h.y -= cerca * 1.3; if (l.np === 'rodillazo') m.p[1] -= cerca * 1.3; this.huesos(m); }      // el muslo no se te mete en los ojos
    let topa = false;
    // ni el tobillo ni la rodilla entran en la chapa
    if ((on || l.t < .62 && y > 1.2) && this.rayo && (l.R || this.J.robot)) { l.ec.updateWorldMatrix(true, false); for (let i = 0; i < 3; i++) { this.huesos(m); const va = l.est === 'vuelve' ? .04 : 0, mar = (l.np === 'rodillazo' ? .02 : .05) + va, a = _w.copy(m.A).sub(m.H), da = a.length(), ta = this.choca(l, m.H, m.A, mar) - mar; let toca = false; if (ta < da - .004) { a.multiplyScalar(Math.max(.1, ta) / da).add(m.H); m.p[0] = a.x; m.p[1] = a.y + this.J.cam.position.y; m.p[2] = a.z; toca = true; } const b = _u.copy(m.K).sub(m.H), db = b.length(), tb = this.choca(l, m.H, m.K, .07 + va) - .07 - va; if (tb < db - .004) { m.h.copy(m.H).addScaledVector(b, -(db - tb) / db); toca = true; } if (!toca) toca = this.canilla(l, m, .3); if (!toca) break; topa = true; } }
    const lim = VPIE * dt, A0 = q.A.clone(), K0 = q.K.clone(), T0 = q.T.clone(), anda = z => Math.max(z.A.distanceTo(A0), z.K.distanceTo(K0), _o.copy(z.T).sub(z.A).multiplyScalar(1.75).add(z.A).distanceTo(_c.copy(T0).sub(A0).multiplyScalar(1.75).add(A0))); let s = 1; for (let i = 0; i < 9; i++) { fija(n, m, s); const d = anda(n); if (d <= lim || s < 1e-4) break; s *= Math.max(.15, lim / d * .97); }
    q.p = n.p.slice(); q.h.copy(n.h); q.k.copy(n.k); this.huesos(q); if (on && this.rayo && this.canilla(l, q, Math.max(0, lim - anda(q)))) this.huesos(q); if (on) l.pies = q.p.slice(); l.llego = s === 1 || q.A.distanceTo(m.A) < .035; if (!on && l.llego && !topa) { q.v = false; l.pc.visible = l.ms.visible = l.ro.visible = false; return; }
    l.pc.position.copy(q.A); l.pc.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(_y, _z), _y, _z)); l.ms.position.copy(q.K); l.ro.position.copy(q.K); l.ms.quaternion.setFromUnitVectors(Y, _k.copy(q.H).sub(q.K).normalize());
  }
  /** lo cerca que te deja estar de él: con una pierna en el aire no se avanza, se hace sitio para estirarla */
  sitioPata(R) { const l = LADOS.map(s => this.lado[s]).find(l => l.pierna && l.R === R && !l.g.suelo && (l.est === 'sube' || l.est === 'va' || l.est === 'vuelve' && l.t < .06)); return !l ? R.radio || .78 : l.nombre === 'rodillazo' ? .8 : l.g.arco ? .98 : l.g.cae ? 1.12 : 1.04; }
  /** los sitios de la pierna que pueden tocar chapa, en el mundo */
  puntas(l) { const q = l.pata; l.ec.updateWorldMatrix(true, false); const w = v => l.ec.localToWorld(v); if (l.np === 'rodillazo') return [w(q.K.clone())]; const suela = q.A.clone().sub(q.K).setLength(.09).add(q.A); return [w(suela), w(q.A.clone()), w(q.T.clone()), w(q.T.clone().add(suela).sub(q.A))]; }
  /** aquí es donde el golpe pesa: parón, cámara, vibración, chispas y chatarra */
  toca(l, g, n = l.nombre) {
    const J = this.J, d = new V3(0, 0, -1).applyQuaternion(J.cam.quaternion), rem = l.tipo === 'remate' || l.remata, culo = n === 'culatazo', o = !l.pierna && !culo && n !== 'empujon' && n !== 'codazo' ? l.objeto : null, s = Math.sin(J.yaw), c = Math.cos(J.yaw), la = g.dir[0] * l.esp, dg = new V3(c * la - s * g.dir[2], g.dir[1], -s * la - c * g.dir[2]).normalize();
    // sin tiempo entre golpes no hay peso: aporrear pega menos que llevar el ritmo
    const k = (l.fuerza || 1) * (l.conv ? 1 : C(.42 + this.tGolpe * 1.35, .42, 1)) * Math.max(.5, 1 - (o ? .05 : .16) * this.repe) * (this.dolor > 0 && !l.pierna && !o ? .75 : 1), base = o ? o.d * (g.k || 1) : g.d ?? 14, e = o ? o.e * (g.e / .5) : g.e, r = this.alGolpear({ pieza: l.pieza, nombre: n, R: this.blanco()?.R, lado: l.s, pierna: l.pierna && !culo, alcance: g.al, danio: base * k, empuje: Math.min(1.6, e * Math.min(1.7, l.fuerza || 1)), dir: d, dirG: dg, objeto: o, suelo: !!g.suelo, puntas: l.pierna && !culo ? this.puntas(l) : null, parte: culo ? null : l.parte, rx: g.rx, carga: l.conv, repe: this.repe }); l.fuerza = 1;
    if (!r) { this.fallos = (this.fallos || 0) + 1; this.hilo.length = 0; return null; } if (r.agarrada) return r; const R = r.r, zona = R?.z || ''; this.golpes++; this.tCadena = 0; this.tGolpe = 0; this.ultDado = n; if (rem) { this.hilo.length = 0; this.remates = (this.remates || 0) + 1; } else this.hilo.push({ s: l.s, n, pierna: l.pierna, zona }); if (R?.cubre) this.hilo.length = 0;
    const f = C(base * k / 24, .35, 1.6), peor = R?.peor ? .012 : 0; this.paron = Math.min(.088, .018 + .036 * f + (l.conv ? .008 : 0) + peor * (R?.roto ? 2 : 1)); J.parar?.(this.paron, .04); if (n === 'rodillazo') J.v.addScaledVector(_a.set(s, 0, c), 1.5); J.temblor(.1 + .17 * f); J.cr.vp += (dg.y * 2.2 + rnd(-.25, .25)) * f; J.cr.vy += (rnd(-.25, .25) - la * 1.7) * f; J.ladeo -= la * .014 * f; J.mece(la * .35 * f, .45 * f * g.dir[2], dg.y < -.5 ? .03 * f : 0); J.punzada?.(f); J.entrada.golpear(l.s, .35 + .5 * f, 45 + 85 * f + (R?.peor ? 60 : 0)); if (g.junto) J.entrada.temblar(.5 + .4 * f, .5 + .4 * f, 90 + 90 * f);
    // el pecho es chapa maciza: la mano se resiente si insistes, y el juego te lo dice una vez
    if (R) { if (zona === 'torso' && !l.pierna && !o && !culo && R.dura) { if (++this.duro >= 4) { this.duro = 1; this.dolor = 1.3; son('m_yunque', { v: .55, r: .7 }); son('punch2', { v: .35, r: 1.4 }); J.alDoler?.(); } } else if (zona !== 'torso') this.duro = 0; }
    if (n === 'tiron' && R) this.arrastra(l, r, dg); if (o) this.gasta(l, o, r.p, d); return r;
  }
  /** lo agarras y tiras: le abres la guardia; si el brazo ya colgaba, te lo quedas */
  arrastra(l, r, d) { const R = r.R, q = R?.tirar?.(r.r.z, r.p, d); if (!q) return; this.J.v.addScaledVector(d, -1.2); if (q !== true) this.alArrancar?.(q, l.s); }
}
