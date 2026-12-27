// Lo que hay en la sala para pelear: la estantería que se vuelca, dos bombonas, cosas que se empuñan y un botiquín.
import * as THREE from 'three';
import { son, cacharro } from './sonido.js';
import { torcer, enderezar } from './pelea.js';
import { esquinas } from './maquina.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, C = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), signo = x => x < 0 ? -1 : 1, Y = new V3(0, 1, 0), ABAJO = new V3(0, -1, 0), PI2 = Math.PI / 2;
const _p = new V3(), _u = new V3(), _q = new Q4(), _r = new Q4();
const gira = (m, x, y, z, orden = 'XYZ') => m.quaternion.setFromEuler(new THREE.Euler(x, y, z, orden));

// Un miembro cuelga por -Y: media vuelta en X lo pone hacia arriba con la rodilla o el codo doblando hacia delante. «a» es por dónde se agarra.
const miembro = (a, junta, doblez, pie) => m => {
  let j; m.traverse(o => { if (o !== m && junta.test(o.name)) j ||= o; }); const x = j?.position.x || 0; if (j) j.rotation.set(doblez, 0, 0); if (pie) m.traverse(o => { if (/^pie/.test(o.name)) o.rotation.set(pie, 0, 0); });
  gira(m, Math.PI, 0, 0); m.position.set(-x, -a, 0); m.scale.setScalar(1);
};
// ejes: qué eje suyo puede quedar vertical en reposo y a qué altura deja el origen (true = solo de pie, no boca abajo). centro: dónde está la cosa respecto a su origen.
const T = {
  grifa: { texto: 'Coger la grifa', d: 30, e: .45, usos: 24, h: .02, tipo: 'barra', centro: [0, 0, -.155], ejes: [[0, 1, 0, .02]], poner: m => { gira(m, PI2, -PI2, 0, 'YXZ'); m.scale.setScalar(1); } },
  cuchillo: { texto: 'Coger el cuchillo', d: 14, e: .1, usos: 26, h: .012, tipo: 'barra', centro: [0, .085, 0], ejes: [[1, 0, 0, .012]], poner: m => m.scale.setScalar(1) },
  brazo: { texto: 'Coger su brazo', d: 35, e: .5, usos: 5, h: .075, tipo: 'viga', propia: true, centro: [0, -.45, 0], ejes: [[1, 0, 0, .08], [0, 0, 1, .075]], poner: miembro(.13, /^codo/, -1) },
  rodilla: { texto: 'Coger su pierna', d: 32, e: .55, usos: 6, h: .085, tipo: 'carcasa', propia: true, centro: [0, -.24, 0], ejes: [[1, 0, 0, .075], [0, 0, 1, .09]], poner: miembro(.09, /^pie/, .12) },
  cadera: { texto: 'Coger su pierna', d: 32, e: .55, usos: 6, h: .085, tipo: 'carcasa', propia: true, centro: [0, -.45, 0], ejes: [[1, 0, 0, .085], [0, 0, 1, .09]], poner: miembro(.14, /^rodilla/, .08, .12) },
  cabeza: { texto: 'Coger su cabeza', d: 24, e: .45, usos: 4, h: .13, tipo: 'bidon', propia: true, centro: [0, .12, .04], ejes: [[0, 1, 0, .02, true], [1, 0, 0, .13], [0, 0, 1, .14]], poner: m => { gira(m, .2, Math.PI, 0); m.position.set(-.03, .03, -.14); m.scale.setScalar(.85); } },
  bateria: { texto: 'Coger la batería', d: 26, e: .5, h: .13, tipo: 'carcasa', centro: [0, 0, 0], ejes: [[0, 0, 1, .13]] },
  bote: { texto: 'Coger el bote', d: 12, e: .22, usos: 2, h: .078, tipo: 'lata', centro: [0, 0, 0], ejes: [[0, 1, 0, .081], [1, 0, 0, .085], [0, 0, 1, .078]], poner: m => { m.position.set(0, .115, -.02); m.scale.setScalar(1); } },
  cubeta: { texto: 'Coger la cubeta', d: 18, e: .35, usos: 7, escudo: true, h: .066, tipo: 'chapa', centro: [0, 0, 0], ejes: [[0, 1, 0, .066], [1, 0, 0, .11], [0, 0, 1, .135]], poner: m => { gira(m, -PI2 * .92, 0, 0); m.position.set(-.05, .07, -.12); m.scale.setScalar(1.15); } },      // el fondo hacia ti: tapa y pega
  engranaje: { h: .016, tipo: 'engranaje', centro: [0, 0, 0], ejes: [[0, 1, 0, .017]] },
  muelle: { h: .036, tipo: 'tuerca', centro: [0, 0, 0], ejes: [[0, 1, 0, .086], [1, 0, 0, .038], [0, 0, 1, .038]] },
  // usos 1: si pegas con ella se le va la válvula y se te escapa de las manos
  bombona: { texto: 'Coger la bombona', d: 30, e: .95, usos: 1, h: .15, tipo: 'carcasa', pesado: true, centro: [0, 0, 0], ejes: [[0, 1, 0, .27, true], [1, 0, 0, .152], [0, 0, 1, .152]], poner: m => { m.quaternion.setFromEuler(new THREE.Euler(.32, .1, -.18, 'YXZ')).invert(); m.position.set(-.23, -.17, -.08).applyQuaternion(m.quaternion); m.scale.setScalar(1); } }
};
// Balda, qué, fondo, largo, giro
const CARGA = [[0, 'cubeta', .01, -.37, .1], [0, 'cubeta', -.02, -.05, -.16], [0, 'bote', .03, .22, .6], [0, 'bote', -.05, .43, 2.1], [1, 'bote', -.04, -.44, 1.2], [1, 'bote', .06, -.23, 3.9], [1, 'engranaje', -.02, -.01, .3], [1, 'engranaje', .01, .01, 1.1, .034], [1, 'muelle', .07, .16, 0], [1, 'cubeta', 0, .38, .07], [2, 'cubeta', .02, -.36, -.09], [2, 'engranaje', -.05, -.1, .8], [2, 'muelle', .08, .03, 1], [2, 'muelle', -.03, .13, 2], [2, 'bote', .02, .37, 5.1], [3, 'bote', -.02, -.41, .4], [3, 'cubeta', .01, -.13, .12], [3, 'bote', -.05, .16, 2.7], [3, 'engranaje', .03, .39, .5]], BALDA = [.131, .661, 1.191, 1.721];
const EX = 1.15, EZ = -1.3, A = .21, LZ = .55, ALTO = 1.9, P2 = 7.56, CRIT = .2175;      // P2 = 3g/4R y CRIT = atan(fondo/altura) del bloque que se balancea

export function objetos(scene, D, F, info, J, R) {
  const cols = info.cols, manos = () => Object.values(J.pelea?.lado || {}), mete = c => { if (!cols.includes(c)) cols.push(c); }, saca = c => { const i = cols.indexOf(c); if (i >= 0) cols.splice(i, 1); };
  const pieza = n => { const o = D.objetos.getObjectByName(n).clone(true); o.position.set(0, 0, 0); o.quaternion.identity(); return o; };
  const viste = (o, cosa) => { o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.userData.sup = 'metal'; if (cosa) m.userData.cosa = cosa; }); return o; };
  // la mano les quita sombra, recorte y rayo; al volver a la sala lo recuperan (las marcas de bala pegadas no)
  const revive = o => o.traverse(m => { if (m.isMesh && !m.userData.sinAO) { delete m.raycast; m.frustumCulled = m.castShadow = true; } });
  const enCaja = (p, c, m) => p.x > c.min[0] - m && p.x < c.max[0] + m && p.z > c.min[2] - m && p.z < c.max[2] + m && p.y < c.max[1] + m;
  const vuela = []; let nid = 0;

  // ================================================ cosas de mano
  /** o = lo que entiende Pelea.coger, más c: su registro en la física (null si está en su sitio o en la mano) */
  const util = (clase, malla, extra) => { const t = T[clase]; return { clase, malla, d: t.d, e: t.e, usos: t.usos, usos0: t.usos, escudo: t.escudo, propia: t.propia, pesado: t.pesado, poner: t.poner, c: null, nid: ++nid, ...extra }; };
  const suelta = (o, v, w, extra) => { const t = T[o.clase] || { h: .08, tipo: 'chapa' }; revive(o.malla); const c = F.caer(o.malla, v, w, t.h, { tipo: t.tipo, clase: o.clase, viva: o.viva, habitado: o.habitado, util: o, de: o.de, roscas: o.roscas, ...extra }); o.c = c; o.viva = null; return c; };
  const despega = o => { o.tirada = o.perdida = false; if (o.c) { F.quitar(o.c); o.c = null; } for (let i = vuela.length - 1; i >= 0; i--) if (vuela[i].o === o) vuela.splice(i, 1); };
  const tomar = o => { const viva = o.c?.viva; despega(o); o.viva = viva || null; if (o.bomba) return cargar(o.bomba); J.pelea.coger(o); };
  const centro = (o, v) => { const t = T[o.clase]; if (!t) return v.copy(o.malla.position); v.fromArray(t.centro); if (o.lado) v.x += o.lado * .075; return v.applyQuaternion(o.malla.quaternion).add(o.malla.position); };
  /** un brazo o una pierna que ha soltado el robot */
  const deRobot = c => { const v = c.vida ?? 1, o = util(c.clase, c.o, { c, habitado: c.habitado, de: c.de, roscas: c.roscas || 0 }); o.usos = Math.max(.1, o.usos0 * v); o.util = o; o.fuera = true; if (v <= .6) { o.torcido = 1; tuerce(o, .28); } c.o.traverse(m => { if (m.isMesh) { delete m.userData.parte; delete m.raycast; m.userData.cosa = o; m.userData.sup = 'metal'; } }); if (c.clase !== 'rodilla' && c.clase !== 'cabeza') c.o.traverse(q => { if (q !== c.o && /^(codo|rodilla)/.test(q.name)) o.lado = signo(q.position.x); }); return c.util = o; };

  const tuerce = (o, k) => { torcer(o.malla, k); if (o.c) o.c.ap = null; o.de?.placa?.seguir?.('hombroI'); };
  // ---- una pieza arrancada tiene vida, y es la misma cuenta que sus usos: pegar con ella la gasta igual que pisarla
  const HIJO = { brazo: /^codo/, rodilla: /^pie/, cadera: /^rodilla/ }, humean = [], vidaDe = o => o.gastado ? 0 : o.usos / o.usos0;
  /** cuánto le quita cada cosa, de 0 a 1 */
  const MELLA = { pisoton: .52, remate: 1, bala: .34, lanzada: .2, fuego: .3, butano: 1.6 };
  /** le quita vida: buena por encima de .6, tocada por debajo, y a cero ya no sirve para nadie */
  const mella = (o, k, p, d = Y) => { if (!o.propia || o.gastado) return false; o.usos -= k * o.usos0; const q = o.usos / o.usos0; p ||= centro(o, new V3()); F.chispas(p, Y, 14 + 20 * k | 0, .7); if (q <= .02) { destroza(o, p, d); return true; } if (q <= .6 && !o.torcido) { o.torcido = 1; tuerce(o, .3); son('m_chirrido', { v: .5, p, r: .8 }); } else if (q <= .3 && o.torcido < 2) { o.torcido = 2; tuerce(o, .5); son('m_chirrido', { v: .5, p, r: 1.1 }); } return true; };
  /** inservible: se parte por la junta, humea y ya nadie la puede poner */
  const destroza = (o, p, d = Y) => {
    if (o.rota) return; o.usos = 0; o.gastado = o.rota = true; if ((o.torcido || 0) < 3) { o.torcido = 3; tuerce(o, .9); } p = (p || centro(o, new V3())).clone(); let h = null; o.malla.traverse(q => { if (!h && q !== o.malla && HIJO[o.clase]?.test(q.name)) h = q; });
    if (h && o.c) { revive(h); h.traverse(m => { delete m.userData.cosa; }); const c = F.caer(h, new V3(d.x * 1.6 + rnd(-1, 1), rnd(1.4, 2.4), d.z * 1.6 + rnd(-1, 1)), new V3(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)), .07, { tipo: 'carcasa', clase: 'chatarra' }); c.gastada = true; o.c.ap = null; o.c.v.y += .9; o.c.b = 0; o.c.quieta = false; }
    son('m_desgarro', { v: .9, p }); son('m_tornillos', { v: .6, p, en: .08 }); cacharro(p, 1, { suelto: 1 }); F.chispas(p, Y, 46, 1); F.esquirla?.(p, Y, 8, 0x6a655c, 1.2); const H = R.mundo?.H; if (H) { H.chispazo(p, Y, { tam: .7 }); H.aceite(p, Y, { k: 16, fuerza: .5 }); humean.push({ o, t: 0, e: H.humo(p, { tipo: 'fino', tam: .7 }) }); } else F.humo(p, Y, { k: 5, tam: .16, op: .4, c: 0x55504a, vida: 1.8 }); O.alDestrozar?.(o);
  };
  /** cajas de donde nada vuelve: detrás de la tapia, el pozo, un tejado, el vacío. Las pone cada sitio en info.sinVuelta = [{ min, max, suena }] */
  const perder = o => { if (o.perdida) return; o.perdida = true; O.alPerder?.(o); };
  let tPiezas = 0, patea = null;
  function pasoPiezas(dt) {
    for (let i = humean.length - 1; i >= 0; i--) { const q = humean[i]; q.t += dt; if (q.o.c) centro(q.o, q.e.p); q.e.k = C((11 - q.t) / 5, 0, 1); if (q.t > 11) { q.e.parar(); humean.splice(i, 1); } }
    if (patea && (patea.t -= dt) < 0) { const { o, v } = patea; patea = null; if (o.c && !o.gastado) { const p = centro(o, new V3()); Object.assign(o.c, { b: 0, quieta: false, lanzado: true, t: 0 }); o.c.v.copy(v); o.c.w.set(rnd(-9, 9), rnd(-5, 5), rnd(-9, 9)); vuela.push({ o, c: o.c, t: 0, p, ant: p.clone(), dir: v.clone().normalize() }); o.tirada = true; cacharro(p, .9, { suelto: .5, agudo: 'viga' }); son('golpeSeco', { v: .8, p, r: .7 }); F.chispas(p, Y, 16, .8); J.temblor(.12); } }
    const quema = (tPiezas -= dt) < 0; if (quema) tPiezas = .4;
    for (const c of F.caidas.slice()) {
      if (!T[c.clase]?.propia) continue; const o = c.util || deRobot(c); if (o.gastado || c.o.parent !== scene) continue; const p = c.o.position; for (const z of info.sinVuelta || []) if (!o.perdida && enCaja(p, { min: z.min, max: z.max }, 0) && p.y > z.min[1]) { perder(o); if (z.suena) son(z.suena, { v: .5, p }); }
      if (quema && O.arde && p.y < .5) { centro(o, _p); for (const k of [0, 1, 2]) if (O.arde(p.x + (_p.x - p.x) * k, p.z + (_p.z - p.z) * k)) { mella(o, MELLA.fuego, _p.clone()); break; } }
      if (o.tirada && c.b > 1 && !o.gastado) { o.tirada = false; if (robots().every(r => !r.vivo || r.P.distanceTo(p) > 8)) perder(o); }      // la has mandado tan lejos que nadie va a por ella
    }
  }

  const grifa = util('grifa', viste(pieza('grifa'))), cuchillo = util('cuchillo', viste((J.pelea?.cuchillo || D.cuerpo.getObjectByName('cuchillo')).clone(true))), FIJAS = [grifa, cuchillo];
  const enSitio = () => {
    for (const o of FIJAS) { enderezar(o.malla); Object.assign(o, { usos: T[o.clase].usos, gastado: false, torcido: 0 }); despega(o); o.malla.scale.setScalar(1); revive(o.malla); scene.add(o.malla); }
    grifa.malla.position.set(1.95, .021, .9); gira(grifa.malla, .02, -.4, 0);
    gira(cuchillo.malla, Math.PI - .2, .5, .13); cuchillo.malla.position.set(2.3, .742, .65).sub(_p.set(0, .2365, 0).applyQuaternion(cuchillo.malla.quaternion));      // clavado: la punta, dos centímetros dentro de la mesa
  };

  // ================================================ estantería
  const E = { clase: 'estante', eje: new THREE.Group(), th: 0, w: 0, f: 0, est: 'pie', s: 1, dx: 0, dy: 0, dz: 0, tope: PI2, tc: 0, racha: 0, tr: 0, roce: 0, trastos: [] }, malla = viste(pieza('estante'), E); malla.rotation.y = -PI2; E.eje.add(malla); scene.add(E.eje);
  E.caja = { min: [EX - A, 0, EZ - LZ], max: [EX + A, ALTO, EZ + LZ], mat: 'metal', volcable: { empujar: (d, f, robot) => empujar(d, f, robot) } }; E.baja = { min: [0, 0, 0], max: [0, .34, 0], mat: 'metal', soloJ: true };
  for (const [b, clase, x, z, g, sube = 0] of CARGA) { const o = pieza(clase), t = { clase, o, p: new V3(x, BALDA[b] + T[clase].ejes[0][3] + sube, z), g, u: 0, fuera: false, util: null }; viste(o, t); t.util = util(clase, o); E.eje.add(o); E.trastos.push(t); }
  const pivote = () => EX + E.dx + E.s * A, medio = (y = 1) => new V3(EX + E.dx + (E.est === 'pie' ? 0 : E.s * 1.1), E.est === 'pie' ? y : .3, EZ + E.dz);
  const coloca = (th = E.th) => { const px = signo(th) * A; E.eje.rotation.z = -th; E.eje.position.set(EX + E.dx + px * (1 - Math.cos(th)), px * Math.sin(th) + E.dy, EZ + E.dz); };
  const cruje = (v, r = 1) => { if (E.tc > 0) return; E.tc = .3; const p = medio(1.3); son('m_chirrido', { v: C(v, .12, .8), p, r: .7 * r }); son('m_lata', { v: .3 * v, p, en: .06 }); son('m_tuerca', { v: .3 * v, p, en: .15 }); };
  /** con robot es un empuje sostenido (se llama en cada fotograma); sin él, un golpe seco */
  const empujar = (d, f, robot) => { if (E.est !== 'pie') return; if (robot) { const a = 8 * f * d.x; if (Math.abs(a) > Math.abs(E.f)) E.f = a; if (Math.abs(d.x) < .35) cruje(.25); } else impulso(d, f, 1.2); };
  const impulso = (d, f, y, bala) => { if (E.est !== 'pie') return; if (!bala) { E.racha = E.tr > 0 ? Math.min(3, E.racha + 1) : 0; E.tr = 2.2; } E.w += d.x * f * .75 * C(y / 1.15, .35, 1.25) * (1 + (bala ? 0 : .4 * E.racha)); cruje(f, 1.1); };
  const tira = (s, w) => { if (E.est !== 'pie') return; E.w = s * Math.max(w, E.w * s); if (E.th * s < 0) E.th *= .3; cruje(.8, .9); };
  const vaciar = (t, v, w) => { t.fuera = true; suelta(t.util, v, w); };
  /** ¿está bajo la estantería lo que hay en x,z? devuelve la distancia a la arista sobre la que gira, o -1 */
  const debajo = (x, z, m) => { const u = (x - pivote()) * E.s; return u > -.05 && u < ALTO + m && Math.abs(z - EZ - E.dz) < LZ + m ? u : -1; };

  function pillaRobot() {
    if (E.pillado || R.est === 'colgado') return; const m = Math.abs(E.th), tum = R.enSuelo, cx = R.P.x + (tum ? .45 * Math.sin(R.yaw) : 0), cz = R.P.z + (tum ? .45 * Math.cos(R.yaw) : 0), u = Math.max(debajo(R.P.x, R.P.z, .16), tum ? debajo(cx, cz, .16) : -1); if (u < 0) return;
    const reposo = x => PI2 - Math.atan2(.5, C((x - pivote()) * E.s, .7, 1.75)); if (m < (tum ? reposo(cx) : Math.max(.6, Math.atan2(Math.max(.1, u - .25), 1.6)))) return;
    E.pillado = true; if (!(R.apagado && tum)) { if (tum) R.Q0 = R.root.quaternion.clone(); R.aplastar(new V3(E.s, 0, 0)); }          // Q0: si ya estaba tumbado, que no salte de postura
    E.tope = reposo(R.P.x + .45 * Math.sin(R.yaw)); E.w *= .7;
  }
  function pillaJugador(dt) {
    const u = debajo(J.pos.x, J.pos.z, .28); if (u < 0) { if (E.est === 'suelo') mete(E.baja); return; }
    if (!E.pilladoJ && E.est === 'cae') { if (u / Math.tan(Math.abs(E.th)) > J.alto + .12) return; E.pilladoJ = true; J.herir(30, new V3(E.s, 0, 0)); cacharro(J.pos.clone().setY(1.2), .8, { suelto: .6 }); }
    if (E.est === 'cae' && !E.pilladoJ) return; const dz = J.pos.z - EZ - E.dz; if (ALTO + .28 - u < LZ + .28 - Math.abs(dz)) J.pos.x += E.s * 5 * dt; else J.pos.z += signo(dz) * 5 * dt; J.choca?.(J.pos);      // la caja baja no entra hasta que ha salido: si no, saldría de un salto
  }
  function golpetazo(f) {
    const p = medio(), piv = pivote(); son('m_derrumbe', { v: f, p }); cacharro(p, 1.6 * f, { suelto: 1, agudo: 'viga' }); son('retumbo', { v: .7 * f, p }); J.temblor(.9 * f * C(1.25 - p.distanceTo(J.pos) / 6, .12, 1));
    for (let i = 0; i < 7; i++) F.humo(_p.set(piv + E.s * (.1 + i * .29), .06, EZ + E.dz + (i % 2 ? .45 : -.45)), _u.set(0, .4, i % 2 ? 1 : -1), { k: 2, tam: .3, crece: 1.1, op: .42, vida: 2.2, vel: .7 }); F.chispas(p.setY(.08), Y, 26 * f | 0, .8);
    const c = { min: [Math.min(piv, piv + E.s * ALTO), 0, EZ + E.dz - LZ], max: [Math.max(piv, piv + E.s * ALTO), .4, EZ + E.dz + LZ] }; for (const b of B) if (b.est !== 'gastada' && !enMano(b.util) && enCaja(b.o.position, c, .1)) revienta(b);
  }
  function posa() {
    const piv = pivote(), x = piv + E.s * ALTO; E.est = 'suelo'; E.baja.min[0] = Math.min(piv, x); E.baja.max[0] = Math.max(piv, x); E.baja.min[2] = EZ + E.dz - LZ; E.baja.max[2] = EZ + E.dz + LZ;
  }
  function pasoEstante(dt) {
    E.tc -= dt; E.tr -= dt; const m0 = Math.abs(E.th);
    if (E.est === 'pie') {
      roce(dt); if (volcar.t > volcar.tv) E.f = Math.abs(E.f) > 2.6 ? E.f : volcar.s * 2.6; volcar.tv = volcar.t;            // mientras mantienes el botón la vas venciendo
      const f = E.f; E.f = 0; if (!E.th && !E.w && Math.abs(f) <= P2 * Math.sin(CRIT)) return; const s = E.th ? signo(E.th) : signo(E.w || f);
      E.w += (-s * P2 * Math.sin(CRIT - m0) + f) * dt; if (Math.abs(f) > .5) cruje(.4); const th = E.th + E.w * dt;
      if (E.th * th < 0 || !E.th && th * s < 0) { const v = Math.abs(E.w); E.th = 0; E.w *= .62; if (v > .12) { const p = medio(.1); son('golpeSeco', { v: C(v, .1, .8), p, r: .7 }); son('m_chapa', { v: C(v * .6, .05, .5), p }); cruje(v * .7); } if (v < .09) E.w = 0; } else E.th = th;
      if (Math.abs(E.th) > CRIT + .06 && E.w * E.th > 0) { E.est = 'cae'; E.s = signo(E.th); E.tope = PI2; E.pillado = E.pilladoJ = false; E.bote = 0; saca(E.caja); if (R.mano?.c === E.caja) R.mano = null; const p = medio(1.2); son('m_chirrido', { v: .9, p, r: .55 }); son('m_viga', { v: .6, p, r: .7 }); }
      coloca();
    } else if (E.est === 'cae') {
      E.w += E.s * P2 * Math.sin(m0 - CRIT) * dt; E.th += E.w * dt; pillaRobot(); const m = Math.abs(E.th), px = E.s * A;
      for (const t of E.trastos) if (!t.fuera) { t.u += Math.max(0, 9.8 * (Math.sin(m) - .34 * Math.cos(m))) * dt; t.o.position.x += E.s * t.u * dt; if (Math.abs(t.o.position.x) > .2 || m > 1.05) { const w = Math.abs(E.w), rx = (t.o.position.x - px) * E.s, y = t.o.position.y, ax = rx * Math.cos(m) + y * Math.sin(m), ay = y * Math.cos(m) - rx * Math.sin(m); vaciar(t, new V3(E.s * (w * ay * .8 + t.u * Math.cos(m)) + rnd(-.3, .3), -w * ax * .6 - t.u * Math.sin(m) + rnd(.2, .9), rnd(-.7, .7)), new V3(rnd(-5, 5), rnd(-3, 3), -E.s * rnd(2, 9))); } }
      pillaJugador(dt);
      if (m >= E.tope) { E.th = E.s * E.tope; const v = Math.abs(E.w); if (!E.bote) for (const t of E.trastos) if (!t.fuera) vaciar(t, new V3(rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1)), new V3(rnd(-5, 5), 0, rnd(-5, 5))); if (E.bote++ < 2 && v > .35) { golpetazo(E.bote === 1 ? 1 : .35); E.w = -E.s * v * (E.pillado ? .1 : .16); } else { E.w = 0; posa(); } }
      coloca();
    } else if (E.est === 'aparta') {
      E.t += dt / .55; const k = Math.min(1, E.t), s = k * k * (3 - 2 * k); E.th = E.s * (E.th0 + (PI2 - E.th0) * s); E.dz = E.z0 + (E.z1 - E.z0) * s; E.dy = Math.sin(k * Math.PI) * .32; coloca(); if (k >= 1) { E.dy = 0; coloca(); posa(); golpetazo(.8); }
    } else { pillaJugador(dt); if (E.pillado && R.vivo && R.est === 'aplastado' && R.nBrazos) coloca(E.th - E.s * .022 * Math.max(0, Math.sin(R.t * 8.17))); }
  }
  /** si el robot se queda pegado a ella queriendo llegar hasta ti, te la echa encima */
  function roce(dt) {
    const c = E.caja, dx = R.P.x - C(R.P.x, c.min[0], c.max[0]), dz = R.P.z - C(R.P.z, c.min[2], c.max[2]), s = signo(EX - R.P.x), toca = R.vivo && R.est === 'pie' && J.vivo && !R.agarra && Math.abs(EX - R.P.x) > A && dx * dx + dz * dz < .16 && (J.pos.x - EX) * s > 0;
    E.roce = toca ? E.roce + dt : Math.max(0, E.roce - dt * 1.5); if (E.roce < .6) return; E.roce = -1.5; const p = medio(1.2); son('m_carga', { v: .7, p: R.pecho() }); cacharro(p, .9, { suelto: .8 }); F.chispas(p.setX(EX - s * A), Y, 12, .6); R.golpeado.vx += 3; tira(s, 1.25);
  }

  // ================================================ bombonas
  const B = [[-3.55, 1.55, .4], [3.9, -.6, 2.3]].map(([x, z, g]) => { const b = { clase: 'bombona', x, z, g, est: 'entera', balas: 0, t: 0, tg: 0, ts: 0, caja: { min: [x - .15, 0, z - .15], max: [x + .15, .5, z + .15], mat: 'metal' } }; b.o = viste(pieza('bombona'), b); b.util = util('bombona', b.o, { bomba: b }); b.apoyo = { clase: 'apoyo', malla: new THREE.Group(), d: T.bombona.d, e: T.bombona.e, usos: 1, pesado: true, bomba: b }; return b; });
  const enMano = o => manos().some(l => l.objeto === o);
  const sueltaB = (b, v, w, extra) => { saca(b.caja); if (b.util.c) { const c = b.util.c; c.v.copy(v); c.w.copy(w); c.b = 0; return c; } return suelta(b.util, v, w, extra); };
  const revienta = b => { if (b.est !== 'entera') return; b.est = 'silba'; b.t = 1.6; b.tg = b.ts = 0; const p = b.o.getWorldPosition(new V3()); son('m_desgarro', { v: .5, p, r: 1.5 }); son('m_barra', { v: .6, p, r: 1.4 }); F.chispas(p, Y, 14, .7); };
  /** Pelea solo sabe de una cosa por mano: la bombona va en la derecha y la izquierda lleva un «apoyo» vacío; soltar una suelta la otra */
  function cargar(b) { const P = J.pelea, l = P.lado.izq; saca(b.caja); for (const s of ['izq', 'der']) if (P.lado[s].objeto) P.soltar(s); b.util.usos = b.apoyo.usos = 1; P.coger(b.util, 'der'); l.objeto = b.apoyo; l.ag.add(b.apoyo.malla); }
  function vaciaManos(b) { for (const l of manos()) if (l.objeto === b.util || l.objeto === b.apoyo) { l.objeto.malla.removeFromParent(); l.objeto = null; } }
  /** qué parte del cuerpo asoma por encima de los muebles visto desde la explosión (la estantería de pie no tapa: es una reja) */
  const cubierto = (a, b) => { for (const c of cols) { if (c.volcable) continue; let t0 = 0, t1 = 1; for (let i = 0; i < 3 && t0 <= t1; i++) { const o = a.getComponent(i), d = b.getComponent(i) - o; if (Math.abs(d) < 1e-6) { if (o < c.min[i] || o > c.max[i]) t1 = -1; continue; } const u = (c.min[i] - o) / d, v = (c.max[i] - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 <= t1) return true; } return false; };
  function explota(b) {
    if (b.est === 'gastada') return; const p = b.o.getWorldPosition(new V3()); b.est = 'gastada'; vaciaManos(b); saca(b.caja); despega(b.util); b.o.removeFromParent(); apunta(); p.y = Math.max(p.y, .25);
    son('explosionGrande', { v: 1, p, eco: .8 }); son('retumbo', { v: 1, p, eco: .7 }); son('m_derrumbe', { v: .35, p, en: .12 }); if (R.mundo?.H) R.mundo.H.explosion(p, { tipo: 'grande' }); else { R.mundo?.bola ? R.mundo.bola(p, 1.2) : F.destello?.(p, 60, .3); F.chispas(p, Y, 130, 2.1); F.humo(p, Y, { k: 6, tam: .5, crece: 2.2, op: .6, c: 0xc06a2a, vida: .55, vel: 1.6 }); F.humo(p, Y, { k: 14, tam: .45, crece: 2.4, op: .75, c: 0x14110e, vida: 3.6, vel: 1.1 }); } J.temblor(C(1.4 - p.distanceTo(J.pos) / 7, .2, 1));
    // ---- al jugador: 100 en el centro, cero a 3 m, y menos si hay algo en medio
    const dj = _p.set(J.pos.x, J.alto * .6, J.pos.z).distanceTo(p); if (dj < 3) { let ve = 0; for (const k of [.2, .6, 1]) ve += !cubierto(p, _p.set(J.pos.x, J.alto * k, J.pos.z)); const d = 100 * (1 - dj / 3) * (.25 + .25 * ve); if (d > 1) J.herir(d, _u.copy(J.pos).sub(p).setY(0).normalize().clone()); }
    // ---- al robot: dos o tres sitios al azar, cada uno según lo cerca que esté
    for (const R of deHierro()) {
    const zonas = ['cabeza', 'torso', 'joroba', 'hombroD', 'hombroI', 'rodillaD', 'rodillaI', 'musloD', 'musloI'].filter(n => R.N[n] && !R.sin[{ hombroD: 'brazoD', hombroI: 'brazoI', musloD: 'caderaD', musloI: 'caderaI' }[n] || n]).map(n => { const q = R.N[n].getWorldPosition(new V3()); return { n, q, d: q.distanceTo(p) }; }).filter(z => z.d < 3).sort((a, b) => a.d - b.d), cerca = zonas.length && zonas[0].d < 1.3, n = Math.min(zonas.length, cerca ? 3 : Math.random() < .5 ? 2 : 3);
    for (let i = 0; i < n; i++) { const it = zonas.findIndex(z => z.n === 'torso'), [z] = zonas.splice(cerca ? i || it < 0 ? 0 : it : Math.random() * zonas.length | 0, 1), dir = z.q.clone().sub(p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(R.yaw), 0, Math.cos(R.yaw)); dir.normalize(); const k = 1 - z.d / 3; R.golpe(z.n, z.q, dir.clone().negate(), dir, (z.n === 'torso' ? 110 : 150) * k, { tipo: 'explosion', empuje: 1.9 * k / n, arma: 'bombona' }); }
    }
    // ---- a la sala
    if (E.est === 'pie' && Math.hypot(EX - p.x, EZ - p.z) < 2.5) tira(signo(EX - p.x), 1.7);
    for (const c of F.caidas.slice()) { const d = c.o.position.distanceTo(p); if (d < 3) { c.v.add(_u.copy(c.o.position).sub(p).setY(.25).normalize().multiplyScalar(6 * (1 - d / 3))); c.b = 0; c.quieta = false; if (c.util) mella(c.util, MELLA.butano * (1 - d / 3)); } }
    for (const q of B) if (q !== b && q.o.getWorldPosition(_p).distanceTo(p) < 2.4) { if (q.est === 'silba') q.t = Math.min(q.t, .12); else revienta(q); }
    const s = R.mundo?.prender; if (s) { s(new V3(p.x, .02, p.z), true); for (let i = 0; i < 4; i++) s(new V3(p.x + Math.cos(i * PI2) * .9, .02, p.z + Math.sin(i * PI2) * .9), true); }
  }
  function pasoBombonas(dt) {
    for (const b of B) {
      if (b.est !== 'silba') continue; if ((b.t -= dt) <= 0) { explota(b); continue; } const k = 1 - b.t / 1.6; b.o.getWorldPosition(_p); b.o.getWorldQuaternion(_q); _u.set(0, 1, 0).applyQuaternion(_q); _p.addScaledVector(_u, .3);
      if ((b.ts -= dt) < 0) { b.ts = .32; son('m_presion', { v: .75 + .25 * k, p: _p, r: 1.1 + .7 * k }); } if ((b.tg -= dt) < 0) { b.tg = .045; F.humo(_p, _u, { k: 1, tam: .07, crece: .55, op: .4, c: 0xd8dad2, vida: .6, vel: 2.6 }); }
      if (b.util.c?.b > 0) b.o.quaternion.premultiply(_r.setFromAxisAngle(Y, dt * (2 + 9 * k)));                // tumbada, el chorro la hace girar
      else if (!b.util.c && b.o.parent === scene) b.o.position.set(b.x + Math.sin(b.t * 90) * .003 * (1 + k), .27, b.z + Math.cos(b.t * 77) * .003 * (1 + k));
    }
  }
  const golpeB = (b, p, dir, d, tipo, empuje) => {
    if (b.est === 'gastada') return null; const bala = tipo === 'bala'; son('m_carcasa', { v: .6, p, r: 1.5 }); if (bala && b.est === 'silba') { explota(b); return { p, roto: true }; }
    if (bala ? ++b.balas >= 2 : d >= 17 || tipo === 'explosion' || tipo === 'fuego') revienta(b); if (!enMano(b.util) && (empuje > .3 || b.util.c)) sueltaB(b, new V3(dir.x, 0, dir.z).normalize().multiplyScalar(.6 + empuje * 4.2).setY(.5 + empuje), new V3(dir.z, 0, -dir.x).multiplyScalar(3 + empuje * 6)); return { p, roto: b.est !== 'entera' };
  };

  // ================================================ botiquín
  const K = { clase: 'botiquin', a: 0, w: 0, t: 0, abierto: false, curado: false }, bot = viste(pieza('botiquin'), K); bot.position.set(-2.4, 1.45, 3.985); bot.rotation.y = Math.PI; scene.add(bot); K.puerta = bot.getObjectByName('puerta');
  const abrir = () => { if (K.abierto) return; K.abierto = true; K.t = 0; son('m_barra', { v: .3, p: bot.position, r: 1.7 }); son('m_chirrido', { v: .45, p: bot.position, r: 1.5, en: .05 }); };
  function pasoBotiquin(dt) {
    if (!K.abierto || K.t > 3) return; K.t += dt; K.w += (-(K.a + 1.95) * 34 - K.w * 6.5) * dt; K.a += K.w * dt; if (K.a < -2.15) { K.a = -2.15; K.w *= -.3; son('m_lata', { v: .3, p: bot.position }); } K.puerta.rotation.y = K.a;
    if (!K.curado && K.t > .35) { K.curado = true; if (J.vivo) J.curar?.(50); son('recoger', { v: .5, p: bot.position, r: 1.2 }); }
  }

  // ================================================ lo que se suelta y lo que se lanza
  /** sale de la mano, pero va a donde miras: a la pieza del robot que tengas en el punto de mira o, si no hay, a tres metros y medio */
  const apuntar = (o, v) => {
    const ojo = new V3(J.pos.x, J.alto, J.pos.z), d = new V3(-Math.sin(J.yaw) * Math.cos(J.pitch), Math.sin(J.pitch), -Math.cos(J.yaw) * Math.cos(J.pitch)), q = ojo.clone().addScaledVector(d, 3.5); let mejor = .5;
    for (const m of robots().flatMap(r => r.vivo ? r.mallas : [])) { const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); _p.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld); const k = _u.copy(_p).sub(ojo).dot(d); if (k < .3 || k > 7) continue; const l = Math.sqrt(Math.max(0, _u.lengthSq() - k * k)); if (l < mejor) { mejor = l; q.copy(_p); } }
    if (o.propia && mejor === .5) return v; const vel = v.length() || 8, c = centro(o, new V3()), t = Math.max(.05, q.distanceTo(c) / vel); return v.copy(q).sub(c).divideScalar(t).setY((q.y - c.y) / t + 4.9 * t);
  };
  function alSoltar(o, v, lanzado) {
    const P = J.pelea; if (o.clase === 'apoyo') { o.malla.removeFromParent(); const b = o.bomba; if (P.lado.der.objeto === b.util) { if (!o.usos) b.util.usos = 0; P.soltar('der', lanzado ? v : null); } return; }
    const b = o.bomba, roto = o.usos <= 0, w = lanzado && !roto ? new V3(-Math.cos(J.yaw), 0, Math.sin(J.yaw)).multiplyScalar(b ? 4 : 11) : new V3(rnd(-3, 3), rnd(-2, 2), rnd(-3, 3)); if (b) for (const l of manos()) if (l.objeto === b.apoyo) { l.objeto = null; b.apoyo.malla.removeFromParent(); }
    if (lanzado && !roto) apuntar(o, v); if (o.propia) { o.perdida = false; o.tirada = lanzado && !roto; } const c = suelta(o, v, w, { lanzado: lanzado && !roto, alChocar: b && lanzado ? () => revienta(b) : null }); if (b && roto) revienta(b); if (roto && o.propia) destroza(o, null, v.clone().normalize()); o.gastado = roto && !b;
    if (lanzado && !roto) { const p = centro(o, new V3()); vuela.push({ o, c, t: 0, p, ant: p.clone(), dir: v.clone().normalize() }); }
  }
  /** la pieza del robot que toca p, contando el grosor de cada una */
  const robots = () => J.robots || [R], tocaRobot = p => { let m = null, mejor = 1; for (const r of robots()) if (p.distanceToSquared(r.enSuelo ? r.pecho(_u) : _u.set(r.P.x, r.fiera ? r.pecho(_u).y : 1, r.P.z)) < 2.6) for (const o of r.mallas) { const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); const d = _u.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(p) / (o.userData.parte === 'torso' ? .42 : .27); if (d < mejor) { mejor = d; m = o; tocado = r; } } return m; };
  // de los que hay, la estantería y las bombonas se fijan en el que tienen más cerca
  const deHierro = () => (J.robots || [R]).filter(r => !r.fiera && r.N?.torso && r.P), elige = () => { if (E.pillado || !(J.robots?.length > 1)) return; let m = 1e9; for (const r of deHierro()) { const d = (r.P.x - EX) ** 2 + (r.P.z - EZ) ** 2 + (r.est === 'colgado' ? 50 : 0); if (d < m) { m = d; R = r; } } };
  let tocado = R;
  function pasoVuelo(dt) {
    for (let i = vuela.length - 1; i >= 0; i--) {
      const q = vuela[i], { o, c } = q; q.t += dt; q.ant.copy(q.p); centro(o, q.p); _p.copy(q.p).sub(q.ant); if (_p.lengthSq() > 1e-5) q.dir.copy(_p).normalize(); let dado = null; const d = T[o.clase]?.d ? o.d * .9 : 10, e = (o.e || .2) * 1.2, n = q.dir.clone().negate();
      for (let k = 1; k <= 4 && !dado; k++) { const p = new V3().lerpVectors(q.ant, q.p, k / 4), m = tocaRobot(p);
        if (m) { const R = tocado, r = R.golpe(m.userData.parte, p, n, q.dir.clone().setY(0).normalize(), d, { tipo: 'romo', empuje: e, arma: T[o.clase]?.propia ? 'propia' : o.clase }); cacharro(p, .6 + d / 40, { suelto: .4 + R.roto * .5, agudo: 'viga' }); O.alDar?.(r, p, o); dado = p; }
        else if (E.est === 'pie' && enCaja(p, E.caja, c.h + .07)) { impulso(q.dir, e * (o.pesado ? 1.6 : 1.1), p.y); cacharro(p, .7, { suelto: .7 }); dado = p; }
        else for (const b of B) if (b !== o.bomba && b.est !== 'gastada' && !enMano(b.util) && b.o.position.distanceTo(p) < .32) { golpeB(b, p, q.dir, Math.max(d, 17), 'romo', e); dado = p; break; } }
      if (dado) { F.chispas(dado, n, 22, .9); c.v.set(-q.dir.x * 1.5 + rnd(-.4, .4), rnd(1, 2), -q.dir.z * 1.5 + rnd(-.4, .4)); c.w.multiplyScalar(-.5); c.b = 0; if (o.bomba) revienta(o.bomba); else if (o.propia) mella(o, MELLA.lanzada, dado, q.dir); else if (o.usos) { o.usos -= o.usos0 > 6 ? 3 : 1; if (o.usos <= 0) { o.usos = 0; o.gastado = true; tuerce(o, .8); F.esquirla?.(dado, n, 5, 0x6a655c); son('m_tornillos', { v: .35, p: dado }); } else if (!o.torcido && o.usos <= o.usos0 / 2) { o.torcido = 1; tuerce(o, .3); } } }
      if ((dado || c.b > 0) && !q.suena) { q.suena = true; O.alRuido?.((dado || q.p).clone(), 5); }      // lo que cae hace ruido, y hay quien caza por el ruido
      if (dado || c.b > 1 || q.t > 3) { c.lanzado = false; vuela.splice(i, 1); }
    }
  }
  /** Una pieza de robot es larga y va doblada: con un solo radio se hundía hasta 0,8 m. Aquí se apoya en sus puntos de verdad. caras: hacia dónde puede mirar el suelo cuando descansa */
  const apoyos = o => {
    const P = esquinas(o).map(p => p.multiply(o.scale)), c = new THREE.Box3().setFromPoints(P).getCenter(new V3()), n = new V3(), alto = n => { let m = -9; for (const p of P) m = Math.max(m, (p.x - c.x) * n.x + (p.y - c.y) * n.y + (p.z - c.z) * n.z); return m; }, caras = [];
    for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); let h = alto(d); for (let s = .35; s > .008; s *= .6) for (let k = 0; k < 7; k++) { n.set(d.x + rnd(-s, s), d.y + rnd(-s, s), d.z + rnd(-s, s)).normalize(); const q = alto(n); if (q < h) { h = q; d.copy(n); } } const g = caras.find(q => q.d.dot(d) > .93); if (!g) caras.push({ d, h }); else if (h < g.h) { g.d.copy(d); g.h = h; } }
    return { P, c, caras, w: P.map(() => new V3()) };
  };
  function apoya(c, dt, k) {
    if ((c.viva || c.vivia) && (c.tAp = (c.tAp || 0) - dt) < 0) { c.tAp = .12; c.ap = null; c.vivia = !!c.viva; } else if (c.quieta && c.b > 0 && c.ap) return; const a = c.ap ||= apoyos(c.o), Q = c.o.quaternion, p = c.o.position; c.h = Math.min(c.h, .05); let recta = 1;
    if (c.b > 0) { let m = null, md = -2; for (const f of a.caras) { _u.copy(f.d).applyQuaternion(Q); const d = -_u.y - f.h * .15; if (d > md) { md = d; m = f; } } _u.copy(m.d).applyQuaternion(Q); recta = -_u.y; _q.setFromUnitVectors(_u, ABAJO); _p.copy(a.c).applyQuaternion(Q); p.add(_p); Q.premultiply(_r.identity().slerp(_q, k)).normalize(); p.sub(_p.copy(a.c).applyQuaternion(Q)); c.w.multiplyScalar(.7); }
    let y = -9, toca = null, fondo = .02; a.P.forEach((q, i) => { const w = a.w[i].copy(q).applyQuaternion(Q).add(p); if (-w.y > y) y = -w.y; });
    for (const q of cols) { if (q.soloJ) continue; const encima = p.y > q.max[1] - .03; for (const w of a.w) { if (w.x <= q.min[0] || w.x >= q.max[0] || w.z <= q.min[2] || w.z >= q.max[2] || w.y < q.min[1]) continue; if (encima) { y = Math.max(y, q.max[1] - w.y); continue; } if (w.y > q.max[1]) continue; const e = [w.x - q.min[0], q.max[0] - w.x, w.z - q.min[2], q.max[2] - w.z], j = e.indexOf(Math.min(...e)); if (e[j] > fondo) { fondo = e[j]; toca = j; } } }      // la mitad que se mete en la pared empuja a la otra hacia fuera
    if (toca !== null) { const m = Math.min(fondo, 2.5 * dt), s = toca % 2 ? 1 : -1; if (toca < 2) { p.x += s * m; if (c.v.x * s < 0) c.v.x *= -.3; } else { p.z += s * m; if (c.v.z * s < 0) c.v.z *= -.3; } }
    if (y > 0) { p.y += y; if (c.b <= 6 && c.v.y < 0) { const g = -c.v.y; c.v.y *= -.28; c.v.x *= .55; c.v.z *= .55; c.w.multiplyScalar(.42); c.b++; if (g > .7) { const f = Math.min(1.2, g / 5); son('m_' + (c.tipo || 'viga'), { v: .85 * f, p, r: rnd(.85, 1.1) }); son('golpeSeco', { v: .4 * f, p, r: .8 }); for (let i = 0; i < 3; i++) son('m_tuerca', { v: .16 * f, p, en: rnd(.02, .25) }); if (g > 1.2) F.humo(p, Y, { k: 2, op: .2, tam: .15 }); c.alChocar?.(c, g); } } } else if (c.b > 6) p.y += Math.max(y, -3 * dt);
    if (recta > .9995 && c.b > 6 && Math.abs(y) < .004 && toca === null) c.quieta = true;
  }
  /** al parar, cada cosa se tumba sobre una cara de verdad en vez de quedarse clavada de canto */
  function asienta(dt) {
    const k = 1 - Math.exp(-13 * dt); for (const c of F.caidas) {
      if (T[c.clase]?.propia || c.clase === 'chatarra') { apoya(c, dt, k); continue; } if (c.quieta && c.b > 0 || !c.b) { if (!c.b) c.quieta = false; continue; } const t = T[c.clase]; if (!t) continue; let mejor = -2, sg = 1, h = c.h;
      for (const a of t.ejes) { _u.set(a[0], a[1], a[2]).applyQuaternion(c.o.quaternion); const d = a[4] ? _u.y : Math.abs(_u.y); if (d > mejor) { mejor = d; sg = a[4] ? 1 : signo(_u.y); h = a[3]; _p.copy(_u); } }
      if (c.h !== h) { c.o.position.y += h - c.h; c.h = h; } _q.setFromUnitVectors(_p.multiplyScalar(sg), Y); c.o.quaternion.premultiply(_r.identity().slerp(_q, k)); c.w.multiplyScalar(.7); if (mejor > .9999 && c.b > 6) c.quieta = true;
    }
  }
  function pasoManos(dt) { for (const l of manos()) { const o = l.objeto; if (o?.viva && !o.viva(dt, { o: { position: o.malla.getWorldPosition(new V3()) } })) o.viva = null; } }      // el brazo sigue abriendo la pinza en tu mano

  // ================================================ qué hay a mano
  const volcar = { id: 'volcar', texto: 'Volcar la estantería', mantener: .6, t: 0, tv: 0, s: 1, p: new V3(), hacer() { J.pelea.gestoUsar?.('pie'); tira(volcar.s, 1.05); } }, botiquin = { id: 'botiquin', texto: 'Abrir el botiquín', mantener: .45, p: new V3(-2.4, 1.45, 3.9), hacer() { J.pelea.gestoUsar?.('puerta'); abrir(); } };
  const accion = o => o.accion ||= { id: 'coger' + o.nid, texto: T[o.clase].texto, mantener: o.bomba ? .35 : 0, p: new V3(), hacer() { if (!o.gastado && !enMano(o) && o.bomba?.est !== 'gastada') tomar(o); } };
  /** menor es mejor: manda hacia dónde miras, luego lo cerca que esté. 9 = fuera de alcance */
  const nota = (p, max = 1.5, suelta = false) => { const dx = p.x - J.pos.x, dz = p.z - J.pos.z, d = Math.hypot(dx, dz); if (d > max) return 9; const g = Math.abs(ang(Math.atan2(-dx, -dz) - J.yaw)) * Math.min(1, d / .45), a = Math.abs(Math.atan2(p.y - J.alto, Math.max(d, .1)) - J.pitch); const pel = suelta && J.modo !== 'historia', tope = pel ? d < .8 ? 1.5 : 1.05 : .65; return g > tope || a > (pel ? 1.7 : 1.2) ? 9 : g + a * (pel ? .2 : .4) + d * (pel ? .4 : .25); };      // en plena pelea basta con tenerlo cerca y más o menos delante
  function cerca() {
    if (!J.vivo || J.preso || !J.pelea) return null; let m = null, mejor = 5; const mira = (n, a) => { if (n < mejor) { mejor = n; m = a; } }, cosa = o => { if (o.gastado) return; const a = accion(o), q = o.malla.position; if (o.propia) a.texto = T[o.clase].texto + (o.torcido ? ' · tocado' : ''); let n = nota(centro(o, a.p), 1.6, true); if (T[o.clase].propia) n = Math.min(n, nota(q, 1.6, true), nota(_p.copy(a.p).multiplyScalar(2).sub(q), 1.6, true)); mira(n + (J.pelea.lado.izq.objeto && J.pelea.lado.der.objeto ? .12 : 0), a); };      // un brazo o una pierna se coge por cualquier punta
    for (const o of FIJAS) if (!o.c && o.malla.parent === scene) cosa(o); for (const b of B) if (b.est !== 'gastada' && !b.util.c && b.o.parent === scene) cosa(b.util);
    for (const c of F.caidas) if (T[c.clase]?.texto && !(c.lanzado && c.t < 3) && c.v.lengthSq() < 9) { const o = c.util || deRobot(c); if (o.bomba?.est !== 'gastada') cosa(o); }
    if (!K.abierto) mira(nota(botiquin.p), botiquin);
    if (E.est === 'pie' && Math.abs(J.pos.z - EZ) < .72 && Math.abs(J.pos.x - EX) > A) { volcar.s = signo(EX - J.pos.x); volcar.p.set(EX - volcar.s * A, 1.25, J.pos.z); mira(nota(volcar.p, .85) + .22, volcar); } return m;
  }

  // ================================================ lo que ve el resto del juego
  const apunta = () => { O.fijosB.length = 0; const mete1 = o => o.traverse(m => { if (m.isMesh && m.userData.cosa) O.fijosB.push(m); }); mete1(malla); mete1(bot); for (const t of E.trastos) mete1(t.o); for (const b of B) if (b.est !== 'gastada') mete1(b.o); };
  const O = {
    /** la pieza que le acabas de arrancar se queda en esa mano */
    quedarse(c, s) { if (!T[c.clase]?.texto) return; const o = c.util || deRobot(c), viva = c.viva; despega(o); o.viva = viva || null; J.pelea.coger(o, s); },
    alDar: null, E, B, cerca, mella, vidaDe, MELLA, alDestrozar: null, alPerder: null, arde: null, fijosB: [],
    get blancos() { const L = O.fijosB.slice(); for (const c of F.caidas) if (c.util?.propia && !c.util.gastado && c.o.parent === scene) c.o.traverse(m => { if (m.isMesh && m.userData.cosa) L.push(m); }); return L; },
    /** la pieza que tienes a los pies y miras: es la que se pisa o se patea */
    aPies(al = 1.2, mira = true) { if (mira && J.pitch > -.42) return null; let m = null, n = 9; for (const c of F.caidas) { const o = c.util; if (!o?.propia || o.gastado || c.b < 1 && c.t < .4 || c.o.parent !== scene) continue; const p = centro(o, _p), d = Math.hypot(p.x - J.pos.x, p.z - J.pos.z), g = Math.abs(ang(Math.atan2(J.pos.x - p.x, J.pos.z - p.z) - J.yaw)) * Math.min(1, d / .5); if (p.y > .5 || d > al || g > 1) continue; if (d + g < n) { n = d + g; m = o; } } return m; },
    /** el pisotón: dos la parten; uno cargado, también */
    pisa(o, carga) { if (o.gastado || !o.c) return null; const p = centro(o, new V3()); p.y = Math.max(.1, p.y); R.mundo?.H?.polvo(p.clone().setY(.03), Y, { tam: .5, restos: false }); cacharro(p, .8, { suelto: .8, agudo: 'viga' }); son('m_carcasa', { v: .8, p, r: .8 }); J.temblor(.15); mella(o, carga ? MELLA.remate : MELLA.pisoton, p.clone()); if (!o.gastado) { o.c.v.set(rnd(-.4, .4), .7, rnd(-.4, .4)); o.c.b = 0; o.c.quieta = false; } return { p }; },
    /** con las manos vacías, el botón de lanzar la manda de una patada adonde miras */
    chuta() { if (!J.vivo || J.preso || patea) return false; const o = O.aPies(1.35, false); if (!o) return false; const y = J.yaw, a = C(J.pitch + .5, .22, .75), v = (o.clase === 'cadera' ? 8 : 9.5); J.pelea.patear?.(); patea = { o, t: .16, v: new V3(-Math.sin(y) * Math.cos(a) * v, Math.sin(a) * v, -Math.cos(y) * Math.cos(a) * v) }; return true; },
    paso(dt) { if (J.pelea && J.pelea.alSoltar !== alSoltar) { J.pelea.alSoltar = alSoltar; J.pelea.alArrancar = O.quedarse; } elige(); pasoVuelo(dt); pasoEstante(dt); pasoBombonas(dt); pasoBotiquin(dt); asienta(dt); pasoManos(dt); pasoPiezas(dt); },
    golpe(cosa, p, dir, d = 10, tipo = 'romo', empuje = .2) {
      if (!cosa) return null; const bala = tipo === 'bala'; if (cosa === E) { if (E.est === 'pie') impulso(dir, empuje * (tipo === 'explosion' ? 1.6 : 1), p.y, bala); else son('m_chapa', { v: .4, p }); return { p }; } if (cosa.clase === 'bombona') return golpeB(cosa, p, dir, d, tipo, empuje);
      if (cosa === K) { son('m_lata', { v: .5, p }); return { p }; } if (!cosa.util || enMano(cosa.util)) return null; const v = new V3(dir.x, 0, dir.z).multiplyScalar(bala ? 2.2 : .8 + empuje * 4).setY(rnd(.8, 1.6)), w = new V3(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)); son('m_' + T[cosa.clase].tipo, { v: .7, p });
      if (!cosa.fuera) { impulso(dir, empuje * .7, p.y, bala); vaciar(cosa, v, w); } else if (cosa.util.c) { if (cosa.propia) { mella(cosa, tipo === 'explosion' ? MELLA.butano : bala ? MELLA.bala : MELLA.lanzada, p.clone(), dir); if (cosa.gastado) return { p, roto: true }; v.multiplyScalar(.6); } const c = cosa.util.c; c.v.copy(v); c.w.copy(w); c.b = 0; c.quieta = false; } return { p };
    },
    /** algo muy pesado ha caído en P */
    golpeSuelo(P, f = 1) { if (E.est !== 'pie') return; const d = Math.hypot(P.x - EX, P.z - EZ), k = f / (1 + d * d * .35); E.w += signo(EX - P.x) * .3 * k; if (k > .15) cruje(.6 * k); },
    /** el robot cae: punta es donde va la cabeza y altura a la que pasa. Se llama en cada fotograma de la caída */
    barrer(punta, altura, dir, robot) {
      if (E.est === 'pie' && E.barrido !== robot.caida) for (const k of [1, .55]) { _p.lerpVectors(robot.P, punta, k); _p.y = altura * k; if (enCaja(_p, E.caja, .16)) { E.barrido = robot.caida; cacharro(_p.clone(), 1.1, { suelto: .9 }); if (Math.abs(dir.x) > .3) tira(signo(dir.x), 1.35); else { E.w += .4 * signo(dir.x); cruje(.8); } break; } }
      if (altura < .75) for (const b of B) { if (b.est === 'gastada' || b.barrido === robot.caida || enMano(b.util)) continue; for (const k of [1, .7, .4]) { _p.lerpVectors(robot.P, punta, k); if (Math.hypot(_p.x - b.o.position.x, _p.z - b.o.position.z) < .34) { b.barrido = robot.caida; golpeB(b, b.o.position.clone(), dir, 40, 'romo', .5); break; } } }
    },
    /** se la quita de encima: la echa hacia el lado donde menos cuerpo tiene debajo */
    alzar(robot) { if (E.est !== 'suelo' || !E.pillado) return; E.pillado = E.pilladoJ = false; saca(E.baja); E.est = 'aparta'; E.t = 0; E.th0 = Math.abs(E.th); E.z0 = E.dz; E.z1 = E.dz + (robot.P.z < EZ + E.dz ? (E.s > 0 ? .58 : 1) : -1.05); const p = medio(); son('m_carga', { v: .9, p }); son('m_chirrido', { v: .8, p, r: .7 }); son('m_arrastre', { v: .8, p }); cacharro(p, 1.2, { suelto: .8, agudo: 'viga' }); F.chispas(p, Y, 20, .8); J.temblor(.35); },
    limpiar() {
      vuela.length = 0; patea = null; for (const q of humean) q.e.parar(); humean.length = 0; for (const l of manos()) if (l.objeto) { l.objeto.malla.removeFromParent(); l.objeto = null; } enSitio();
      Object.assign(E, { th: 0, w: 0, f: 0, est: 'pie', s: 1, dx: 0, dy: 0, dz: 0, tope: PI2, tc: 0, racha: 0, tr: 0, roce: 0, pillado: false, pilladoJ: false, barrido: null }); volcar.t = volcar.tv = 0; saca(E.baja); mete(E.caja); coloca();
      for (const t of E.trastos) { despega(t.util); revive(t.o); t.fuera = false; t.u = 0; enderezar(t.o); Object.assign(t.util, { usos: T[t.clase].usos, gastado: false, torcido: 0, viva: null }); E.eje.add(t.o); t.o.position.copy(t.p); t.o.rotation.set(0, t.g, 0); t.o.scale.setScalar(1); }
      for (const b of B) { despega(b.util); revive(b.o); Object.assign(b, { est: 'entera', balas: 0, barrido: null }); b.util.usos = b.apoyo.usos = 1; scene.add(b.o); b.o.position.set(b.x, .27, b.z); b.o.rotation.set(0, b.g, 0); b.o.scale.setScalar(1); mete(b.caja); }
      Object.assign(K, { a: 0, w: 0, t: 0, abierto: false, curado: false }); K.puerta.rotation.y = 0; apunta();
    }
  };
  O.limpiar(); return O;
}
