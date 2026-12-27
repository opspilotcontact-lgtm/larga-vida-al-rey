// La pelea contra El Rey en La Corona: demo/?lugar=corona&pelea=rey. El Rey es el de rey.js; aquí van por dónde anda, cómo le llegan tus golpes, qué se cae con cada fase y cómo acaba.
// Lo que cualquier otro lugar tiene que devolver para pelear, mismo trato que este `crear(ctx)`: { tiempo(dt), paso(dt, simular, t), rotulos(f, simular, dt), fotos(on) }, y dejar puestos J.robots, J.blancos y DEMO.final
import * as THREE from 'three';
import { suena } from './maquina.js';
import { cargarRey, Rey } from './rey.js';
import { rey as vozRey, preparar, nucleo } from './rey_sonido.js';
import { alturaSuelo } from './lugar_corona.js';
import { MOVIL } from './movil.js';
import { dif } from './partida.js';
import { PISTAS_MUERTE } from './trama_datos.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, am = THREE.MathUtils.damp, rnd = (a, b) => a + Math.random() * (b - a), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = s => document.querySelector(s);
const SILLA = new V3(-.52, 0, -7.24);      // el asiento izquierdo (corona.md §12). El derecho no lo toca nadie
const PILARES = ['pilar_O2', 'pilar_E1', 'pilar_E3'], COLGADOS = ['iman', 'arana', 'megafonia'];

/** por dónde se puede andar: rejilla de 30 cm sobre los mismos choques que usa todo, con el radio de quien anda y sin saltar más de un escalón */
function mapa(cols, suelo, { x0 = -9, x1 = 7.4, z0 = -9, z1 = 25, c = .3, r = .5 } = {}) {
  const nx = Math.ceil((x1 - x0) / c), nz = Math.ceil((z1 - z0) / c), N = nx * nz, libre = new Uint8Array(N), H = new Float32Array(N), de = new Int32Array(N), cola = new Int32Array(N);
  const X = i => x0 + (i % nx + .5) * c, Z = i => z0 + ((i / nx | 0) + .5) * c, en = (x, z) => C(Math.floor((z - z0) / c), 0, nz - 1) * nx + C(Math.floor((x - x0) / c), 0, nx - 1);
  const cabe = (x, z, rr = r) => { const h = suelo(x, z); if (x < x0 + .1 || x > x1 - .1) return false; for (const q of cols) { if (q.max[1] < h + .1 || q.min[1] > h + 1.2) continue; const a = x - C(x, q.min[0], q.max[0]), b = z - C(z, q.min[2], q.max[2]); if (a * a + b * b < rr * rr) return false; } return true; };
  const hacer = () => { for (let i = 0; i < N; i++) { H[i] = suelo(X(i), Z(i)); libre[i] = cabe(X(i), Z(i)) ? 1 : 0; } };
  /** la casilla libre más cercana a un punto */
  const cerca = (x, z) => { const i = en(x, z); if (libre[i]) return i; let m = -1, d = 1e9; for (let k = 0; k < N; k++) if (libre[k]) { const q = (X(k) - x) ** 2 + (Z(k) - z) ** 2; if (q < d) { d = q; m = k; } } return m; };
  const recto = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .15); let h = suelo(ax, az); for (let k = 1; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, y = suelo(x, z); if (!libre[en(x, z)] || Math.abs(y - h) > .2) return false; h = y; } return true; };
  /** el siguiente punto al que andar desde `p` para llegar lo más cerca posible de `q` */
  const hacia = (p, q) => {
    const s = cerca(p.x, p.z); if (s < 0) return null; de.fill(-1); de[s] = s; cola[0] = s; let a = 0, b = 1, mejor = s, md = 1e9;
    while (a < b) { const i = cola[a++], x = i % nx, z = i / nx | 0, d = (X(i) - q.x) ** 2 + (Z(i) - q.z) ** 2; if (d < md) { md = d; mejor = i; } for (let k = 0; k < 8; k++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dz = [0, 0, 1, -1, 1, -1, 1, -1][k], u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const j = v * nx + u; if (de[j] >= 0 || !libre[j] || Math.abs(H[j] - H[i]) > .2 || k > 3 && (!libre[i + dx] || !libre[j - dx])) continue; de[j] = i; cola[b++] = j; } }
    const camino = []; for (let i = mejor; i !== s; i = de[i]) camino.push(i); for (let k = 0; k < camino.length; k++) { const i = camino[k]; if (recto(p.x, p.z, X(i), Z(i))) return new V3(X(i), 0, Z(i)); }
    const i = camino.at(-1) ?? s; return new V3(X(i), 0, Z(i));
  };
  hacer(); return { hacer, hacia, cabe, cerca, recto, punto: i => new V3(X(i), 0, Z(i)), libre, N };
}

export async function crear({ renderer, scene, cam, J, E, F, H, SO, salas, propio, alta, vestir, aviso, jugar, G, inicio }) {
  const nave = salas.find(s => s.n === 'nave'), base = await cargarRey(renderer, 'assets/rey.glb');
  // ---- lo que choca para él: lo mismo que para ti, sin los escalones que se suben andando y sin la galería, que se le queda estrecha
  const rc = [], mios = [], GAL = { min: [7.4, 0, -4.45], max: [10, 3, 8.65] }, pisable = q => { const h = alturaSuelo((q.min[0] + q.max[0]) / 2, (q.min[2] + q.max[2]) / 2); return h > 0 && q.max[1] < h + .2; };
  const cajas = [], geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial(); let M, MAPA;
  const rehacer = () => {
    rc.length = 0; for (const q of J.cols) if (!pisable(q)) rc.push(q); rc.push(GAL); MAPA?.hacer();
    cajas.length = 0; for (const q of J.cols) { const o = new THREE.Mesh(geo, mat); o.scale.set(q.max[0] - q.min[0], q.max[1] - q.min[1], q.max[2] - q.min[2]); o.position.set((q.min[0] + q.max[0]) / 2, (q.min[1] + q.max[1]) / 2, (q.min[2] + q.max[2]) / 2); o.updateMatrixWorld(true); o.userData.sup = q.mat === 'madera' ? 'madera' : q.mat === 'cristal' ? 'cristal' : 'metal'; cajas.push(o); }
  };
  /** ¿se ve de un punto a otro? Solo tapa lo alto */
  const seVe = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .2); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; for (const q of J.cols) if (q.max[1] > 1.6 && q.min[1] < 1.2 && x > q.min[0] && x < q.max[0] && z > q.min[2] && z < q.max[2]) return false; } return true; };

  // ---- El Rey, su sombra de contacto y su ropa de luz
  let temb = 0; const alSonar = e => { G.sucesos?.push(e.n); if (e.temblor) J.temblor(e.temblor * .5 * C(1 - e.p.distanceTo(cam.position) / 11, 0, 1)); if (e.n === 'golpe_suelo') H?.polvo(e.p, new V3(0, 1, 0), { tam: .9 }); if (SO.ctx?.()) { if (!vozRey(e)) suena(e, SO); } };
  rehacer(); M = new Rey(base, scene, { F, cols: rc, alSonar, ojo: cam.position, suelo: alturaSuelo });
  // lo que tarda en llegar cada golpe lo pone la dificultad: se frena el armado, hasta que pega
  { const g = M.pasoGuion.bind(M), PEGA = { mazazo: 1.64, barrido: 1.45, bajo: 1.44 }; M.pasoGuion = (a, dt) => g(a, a.t < (PEGA[a.n] ?? 0) ? dt / dif().aviso : dt); } MAPA = mapa(rc, alturaSuelo); G.rey = M;
  const ropa = () => M.root.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.userData.sala) { vestir(o.material, 'aire', { sala: nave, clave: 'rey' }); o.material.envMap = nave.env || o.material.envMap; o.material.envMapIntensity = 1.5; } });
  const nacer = () => { for (const m of M.mats || []) { nave.mats.delete(m); } M.nacer({ p: SILLA, yaw: 0, sentado: true }); ropa(); M.pega = pega; };
  const sombra = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), r = g.createRadialGradient(32, 32, 3, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.72)'); r.addColorStop(.6, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const o = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false })); o.userData.sinAO = true; o.raycast = () => {}; o.renderOrder = 2; scene.add(o); return o; })();
  /** su golpe: no atraviesa lo alto */
  function pega(d, n, emp) { if (!J.vivo || !seVe(M.P, J.pos)) return { esquiva: true }; const tapa = !!J.pelea.bloqueo.on, esquiva = J.tInv > 0, v = J.pos.clone().sub(M.P).setY(0).normalize(); return { r: J.herir(d, v.multiplyScalar(emp), { R: M, n }), tapa, esquiva }; }

  // ---- tus golpes: balas y manos
  const ray = new THREE.Raycaster(), cruz = $('#cruz'), pm = new V3(), dir = new V3(); let tM = 0, chapa = 0, ultimo = '';
  const marca = r => { tM = r?.roto ? .35 : .13; cruz.dataset.m = r?.roto ? 'roto' : 'dado'; };
  J.blancos = () => [...cajas, ...M.mallas];
  /* mientras se levanta no se le hace nada. Con el vientre cerrado, las rodillas encajan un 30 % (niveles.md §5) */
  const herirle = (parte, p, n, hacia, d, op) => { d *= (op?.tipo === 'bala' ? 2.4 : 1.3) / dif().rey; /* las balas van contadas (cuentas.js): pocas, pero cada una cuenta */ if (M.est === 'sentado' || M.est === 'levanta') { M.levantarse(); return { z: M.zonaDe(parte), roto: false }; } if (/^rodilla/.test(M.zonaDe(parte)) && !M.expuesto) d *= .3; const r = M.golpe(parte, p, n, hacia, d, op); if (r.z === 'nucleo' && parte !== 'nucleo' && ++chapa === 9) aviso('La chapa no le hace casi nada. Cuando pega, abre el pecho. O las rodillas.', 4.5); ultimo = op.tipo === 'bala' ? 'apagon' : 'romo'; return r; };
  J.alDar = (h, n, d, dn) => {
    const o = h.object, parte = o.userData.parte; if (!parte) { F.impacto(h.point, n, o.userData.sup); return; }
    // hacia dónde va la bala es d; rey.js empuja con eso
    const r = herirle(parte, h.point, n, d, dn, { tipo: 'bala', p: h.point }); F.chispas(h.point, n, 22, 1.1); if (SO.ctx?.()) SO.golpeMetal(h.point, { zona: r.z === 'nucleo' ? 'torso' : r.z, con: 'bala', f: .6 }); marca(r);
  };
  const tocados = () => (M.mallas.filter(o => o.visible));
  J.pelea.sonda = () => { cam.updateMatrixWorld(); ray.set(cam.getWorldPosition(pm), dir.set(0, 0, -1).applyQuaternion(cam.quaternion)); ray.far = 3; return ray.intersectObjects(tocados(), false)[0]?.object.userData.parte || null; };
  { const a = new V3(); J.pelea.rayo = (de, hasta, mas) => { const n = a.copy(hasta).sub(de).length(); if (n < .01 || M.P.distanceTo(J.pos) > 3) return Infinity; ray.set(de, a.divideScalar(n)); ray.far = n + mas; return ray.intersectObjects(tocados(), false)[0]?.distance ?? Infinity; }; }
  const cercana = (q, max) => { let m = null, dm = max; const c = new V3(); for (const o of tocados()) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); c.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); const d = c.distanceTo(q); if (d < dm) { dm = d; m = { o, p: c.clone() }; } } return m; };
  J.pelea.alGolpear = g => {
    cam.updateMatrixWorld(); M.root.updateMatrixWorld(true); cam.getWorldPosition(pm); const f = new V3(-Math.sin(J.yaw), 0, -Math.cos(J.yaw)); let parte = null, p = null;
    if (!g.suelo) { ray.set(pm, dir.copy(g.dir)); ray.far = g.alcance + (g.pierna ? .3 : .15); const h = ray.intersectObjects(tocados(), false)[0]; if (h) { parte = h.object.userData.parte; p = h.point; } }
    if (!parte) { const b = J.pelea.blanco(); if (b && b.d < g.alcance && seVe(J.pos, M.P)) { const y = J.pelea.modo === 'manos' && g.pierna ? .55 : 1.3, c = cercana(J.pos.clone().addScaledVector(f, Math.max(.2, b.d - .2)).setY(M.P.y + y), .8); if (c) { parte = c.o.userData.parte; p = c.p.addScaledVector(f, -.12); } } }
    if (!parte) return null; const n = f.clone().negate(), r = herirle(parte, p, n, g.dirG, g.danio, { tipo: 'romo', carga: g.carga, empuje: g.empuje, p }), k = Math.min(1.6, g.danio / 20);
    if (SO.ctx?.()) SO.golpeMetal(p, { zona: r.z === 'nucleo' ? 'torso' : r.z, con: !g.objeto ? g.pierna ? 'pie' : 'puno' : 'hierro', f: .4 + .5 * k }); F.chispas(p, n, 3 + 5 * k | 0, .4); marca(r); return { p, r, R: M };
  };
  let paron = 0, kp = 1, lento = 0, kl = 1; J.parar = (s, k) => { paron = Math.max(paron, s); kp = k; }; J.lento = (s, k) => { lento = s; kl = k; };
  J.alEsquivar = () => J.lento(.5, .32); J.alPelear = () => J.cambiarModo('combate'); J.alSinBalas = () => aviso('No quedan balas.', 1.6);
  J.alCaer = () => { J.libre(); J.pelea.bajaGuardia(); G.final = 'caes'; setTimeout(() => G.final === 'caes' && aviso('Esta la gana él', 2), 900); };

  // ---- lo que se cae y lo que se suelta: cada cosa avisa, cae y se queda como estorbo, con la caja de lo que de verdad se ve
  const caidos = new Set(), estorbo = q => { q.mat = 'chatarra'; J.cols.push(q); mios.push(q); };
  /** las cajas de cada parte de una pieza, donde esté ahora */
  const partes = p => { scene.updateMatrixWorld(); const l = [], m = new THREE.Matrix4(); if (p.malla) l.push(new THREE.Box3().setFromObject(p.malla)); for (const h of p.hijos) { h.q.geometry.boundingBox || h.q.geometry.computeBoundingBox(); h.q.getMatrixAt(h.i, m); l.push(h.q.geometry.boundingBox.clone().applyMatrix4(m.premultiply(h.q.matrixWorld))); } return l; };
  const dentro = (b, p, r = 0) => p.x > b[0] - r && p.x < b[1] + r && p.z > b[2] - r && p.z < b[3] + r;
  /** lo que ocupa un pilar tumbado hacia la nave: 7 m desde donde estaba, 2 de ancho */
  const huella = n => { const p = propio.pieza(n), x = p.casa.p.x, s = x > 0 ? 1 : -1, z = p.casa.p.z, a = x + s * .4, c = x - s * 6.6; return { p, b: [Math.min(a, c), Math.max(a, c), z - 1, z + 1] }; };
  const tira = n => {
    if (caidos.has(n)) return true; const { p, b } = huella(n); if (dentro(b, M.P, .7)) return false;      // a sí mismo no se lo tira
    if (!propio.tumbar(n, () => { if (dentro(b, J.pos, .2)) J.herir(45, new V3(0, 0, J.pos.z > (b[2] + b[3]) / 2 ? 1 : -1)); J.temblor(1); estorbo({ min: [b[0], 0, b[2]], max: [b[1], 3.4, b[3]] }); rehacer(); for (const z of [.3, .6, .9]) H?.polvo(new V3(b[0] + (b[1] - b[0]) * z, .1, (b[2] + b[3]) / 2), new V3(0, 1, 0), { tam: 1.6 }); })) return false; caidos.add(n); return true;
  };
  /* la caja de la araña es baja: por arriba son cadenas y se ve a través */
  const suelta = n => {
    if (caidos.has(n)) return true; const p = propio.pieza(n); if (!p) return true; const x = p.casa.p.x, z = p.casa.p.z, debajo = Math.hypot(J.pos.x - x, J.pos.z - z) < 1.3; if (!debajo && Math.hypot(M.P.x - x, M.P.z - z) < 2.6) return false;      // no se lo echa encima
    if (!propio.soltar(n, () => { const l = partes(p).filter(c => c.min.y < 2); if (l.some(c => dentro([c.min.x, c.max.x, c.min.z, c.max.z], J.pos, .2)) || Math.hypot(J.pos.x - x, J.pos.z - z) < 1) J.herir(35, new V3(J.pos.x - x, 0, J.pos.z - z).normalize()); J.temblor(.6); H?.polvo(new V3(x, .1, z), new V3(0, 1, 0), { tam: 1.4 }); for (const c of l) estorbo({ min: [c.min.x + .08, Math.min(c.min.y, .9), c.min.z + .08], max: [c.max.x - .08, n === 'arana' ? 1.1 : Math.max(.4, c.max.y), c.max.z - .08] }); rehacer(); })) return false; caidos.add(n); return true;
  };

  // ---- cómo anda y cuándo pega
  let tGolpe = 1.5, tRuta = 0, paso_ = null, sitio = null, ahi = 0, tStuck = 0, desvio = null, tDesvio = 0, mira = null; const antes = new V3();
  const anda = (dt, p) => { if ((tRuta -= dt) <= 0) { tRuta = .25; paso_ = MAPA.hacia(M.P, desvio || p); } if (!paso_) return; if (Math.hypot(paso_.x - M.P.x, paso_.z - M.P.z) < .12) { tRuta = 0; M.parar(); } else M.ir(paso_); };
  const cerebro = dt => {
    const p = J.pos.clone().setY(0), d = Math.hypot(p.x - M.P.x, p.z - M.P.z); M.mira = J.pos; if (!J.vivo) { M.parar(); return; } tGolpe -= dt; if (M.ocupada) return;
    if (mira) { M.parar(); M.encara(mira.p); if ((mira.t -= dt) <= 0) { mira.f(); mira = null; } return; }      // mira a lo que va a tirar antes de tirarlo
    const ve = seVe(M.P, p), lejos = d > (M.gt ? 1.5 : 1.55) || !ve;
    if (desvio && (tDesvio -= dt) <= 0) desvio = null;
    // si quiere andar y no avanza, rodea por otro lado
    if ((tStuck += dt) > 2) { if (M.destino && antes.distanceTo(M.P) < .12) { G.pelea.atascos++; G.pelea.donde.push([M.P.x, M.P.z, M.destino.x, M.destino.z, M.enGuardia].map(v => +(+v).toFixed(2))); for (let i = 0; i < 40; i++) { const q = M.P.clone().add(new V3(rnd(-2.2, 2.2), 0, rnd(-2.2, 2.2))); if (MAPA.cabe(q.x, q.z) && MAPA.recto(M.P.x, M.P.z, q.x, q.z)) { desvio = q; tDesvio = 1.6; tRuta = 0; break; } } } tStuck = 0; antes.copy(M.P); }
    if (!M.gt) { const g = ve && d < 4.5 && !desvio; if (g !== M.enGuardia) M.guardia(g); }
    if (!sitio || sitio.distanceTo(p) > .9) { sitio = p.clone(); ahi = 0; } else ahi += dt;
    if (lejos) { anda(dt, p); if (!M.gt && ve && d < 1.9 && !M.destino && tGolpe < 0) pegar(p); return; }
    M.parar(); if (M.gt) { if (tGolpe < 0 && M.bajo(p)) tGolpe = rnd(.5, 1.1); else M.encara(p); return; } M.encara(p); if (tGolpe < 0 || ahi > 3.5) pegar(p);
  };
  const prisa = () => 1 + ([0, .15, .35, .55][fase] || 0) * dif().prisa;
  const pegar = p => { tGolpe = rnd(1.4, 2.6) / prisa() * (fase > 2 ? .7 : 1) * dif().aviso; ahi = 0; const izq = !M.util('brazoD') || M.util('brazoI') && Math.random() < .5; izq ? M.barrido(p) : M.mazazo(p); };

  // ---- la galería: ahí arriba no llegaban sus golpes. Si te quedas, pega contra ella y te tira lo que tiembla [PROPUESTA]
  let tGal = 0, gal = null;
  const galeria = dt => {
    const en = J.pos.x > 7.3 && J.pos.z > -4.4 && J.pos.z < 8.6; if (!en) tGal = Math.max(0, tGal - dt * 2); else if (J.vivo && fase) tGal += dt;
    if (gal) { if ((gal.t -= dt) <= 0) { gal = null; if (J.pos.x > 7.3 && J.vivo) { J.herir(22, new V3(-1, 0, 0)); J.v.x -= 3; J.temblor(1); H?.polvo(new V3(7.4, 1.2, J.pos.z), new V3(0, 1, 0), { tam: 1.6 }); } else J.temblor(.5); } return; }
    if (tGal < 3.5 * dif().aviso || M.ocupada || Math.hypot(J.pos.x - M.P.x, J.pos.z - M.P.z) > 4.5) return; tGal = 0; const p = new V3(7.2, 0, J.pos.z); M.encara(p); const va = M.mazazo(p) || M.barrido(p); gal = { t: (va ? 1.64 : 1.6) * dif().aviso }; if (SO.ctx?.()) SO.son('m_chirrido', { v: .5, p: J.pos.clone() }); aviso('La galería no aguanta sus golpes.', 2.2);
  };

  // ---- fases y final
  let fase = 0, tFase = 0, brasa = 1, meta = 1, despierta = 0, petalos = 0, fin = null; const cola = [];
  const orden = () => [...PILARES].filter(n => !caidos.has(n)).sort((a, b) => { const d = n => { const h = huella(n).b; return Math.abs((h[2] + h[3]) / 2 - J.pos.z); }; return d(a) - d(b); });
  const arranca = () => { const n = orden()[0]; if (!n) return true; const h = huella(n).b; if (M.est !== 'libre' || M.ocupada || dentro(h, M.P, .5)) return false; mira = { p: huella(n).p.casa.p.clone().setY(0), t: 1.1, f: () => tira(n) }; return true; };
  let guardada = 0, muerto = 0;      // la fase en la que estabas: ahí se vuelve
  const entra = f => {
    guardada = f; tFase = 0; if (f === 1) meta = 1.45; if (f === 2) { meta = 1.75; cola.push({ t: 2, f: arranca }, { t: 9, f: () => suelta('iman') }); } if (f === 3) { meta = .3; cola.push({ t: 1.5, f: arranca }, { t: 8, f: () => suelta('arana') }, { t: 24, f: arranca }); } if (f === 4) { meta = .15; cola.length = 0; }
  };
  const reinicia = () => {
    for (const n of [...PILARES, ...COLGADOS]) propio.pieza(n)?.vuelve(); J.cols = J.cols.filter(q => !mios.includes(q)); mios.length = 0; caidos.clear(); for (let i = 0; i < 8; i++) propio.petalo(i, true); petalos = 0; rehacer(); nacer(); F.limpiar(); H?.limpiar(); J.libre(); J.pelea.limpia(); cola.length = 0; mira = desvio = null; sitio = paso_ = null; fase = 0; despierta = 0; fin = null; chapa = 0; ultimo = ''; tGolpe = 1.5; meta = brasa = 1; propio.brasero(1); G.final = null; tM = paron = lento = 0;
  };
  const reset = () => { guardada = tGal = 0; gal = null; Object.assign(J, { hp: 100, vivo: true, balas: 12, rec: -1, tHerida: 9, pitch: 0, tInv: 0, tTumba: 0, tSale: 9, ruido: 0, tMuerte: 0, preso: false }); J.yaw = inicio.yaw; J.pos.set(...inicio.p); J.v.set(0, 0, 0); J.modo = 'historia'; J.pelea.cambiar('arma'); J.pintaLed(); reinicia(); };
  /** morir no castiga: otra vez al principio de la fase en la que estabas, ya dentro de la nave y con él en pie; lo dicho no se repite */
  const vuelve = () => {
    const f = guardada; if (!f) { reset(); return; } reset(); J.pos.set(1.6, 0, 6.4); J.yaw = .2; J.modo = 'combate'; J.cambiarModo('combate'); despierta = 2; M.levantarse();
    if (f > 1) { const k = f === 2 ? .75 : .4; M.hp.nucleo = M.VIDA.nucleo * k; M.quiebra = M.quiebra.filter(q => q < k); fase = f; entra(f); }
    G.trama?.muere('rey' + Math.min(f, 3), PISTAS_MUERTE['rey' + Math.min(f, 3)]);
  };
  G.pelea = { get fase() { return fase; }, vuelve, atascos: 0, donde: [], reset, tira, suelta, mapa: MAPA, cols: rc };

  // ---- la página
  $('h1').textContent = 'El Rey'; $('.caja > p').textContent = 'La Corona, en órbita. Está sentado donde lo dejó todo. Cuando entres, se levanta.'; document.title = 'Larga vida al Rey · El Rey';
  $('table').innerHTML = '<thead><tr><td></td><th>Ratón y teclado</th><th>Mando</th></tr></thead><tbody><tr><th>Andar, mirar</th><td>W A S D, ratón</td><td>Palancas</td></tr><tr><th>Disparar, apuntar</th><td>Clic izq., clic der.</td><td>R2, L2</td></tr><tr><th>Arma o puños</th><td>Q</td><td>△</td></tr><tr><th>Puños: cada lado</th><td>Clic izq. y der. (F y V)</td><td>L1, R1</td></tr><tr><th>Esquivar</th><td>Espacio</td><td>○</td></tr><tr><th>Recargar</th><td>R</td><td>□</td></tr><tr><th>Correr, agacharte</th><td>Mayús, C</td><td>L3, R3</td></tr><tr><th>Usar, linterna</th><td>E, G</td><td>✕, ↑</td></tr><tr><th>Otra vez</th><td>T</td><td>Share</td></tr></tbody></table>';
  document.head.insertAdjacentHTML('beforeend', '<style>@media (max-height:640px){#menu table,#menu .nota{display:none}#menu h1{margin-bottom:.4rem}}</style>');      // apaisado en un teléfono, la tabla echaba el botón fuera de la pantalla
  addEventListener('wheel', () => { if (document.pointerLockElement) { E.K.KeyQ = E.P.KeyQ = true; setTimeout(() => { E.K.KeyQ = false; }, 60); } });
  $('#entrar').addEventListener('click', () => { if (MOVIL) jugar(true); });      // en el teléfono no hay ratón que capturar
  J.modoFijo = false; J.modo = 'historia'; nacer(); $('#vida').hidden = false; const vida = [...$('#vida').children];

  return {
    tiempo(dt) { if (paron > 0) { paron -= dt; return dt * kp; } if (lento > 0) { lento -= dt; return dt * kl; } return dt; },
    fotos(on) { M.root.visible = sombra.visible = !on; if (!on) { ropa(); for (const m of M.mats) m.envMap = nave.env; } },
    paso(dt, simular) {
      if (simular) {
        if (!J.vivo && J.tMuerte > 2.6) vuelve(); else if (E.nuevo.otro) reset();
        const enNave = J.pos.z < 8.2;
        if (M.est === 'sentado') { M.atiende = J.pos.z < 9.5; M.mira = M.atiende ? J.pos : null; if (J.vivo && enNave && (despierta += dt) > 1.2) { M.levantarse(); J.cambiarModo('combate'); } }
        else if (!fase && M.est === 'libre') { fase = 1; entra(1); }
        // las fases salen de cómo esté él
        if (fase) { const rod = Math.max(M.grado('rodillaD'), M.grado('rodillaI')), f = M.vencido || M.muerta ? 4 : M.cojo || M.dano >= .6 ? 3 : M.dano >= .25 || rod >= 2 ? 2 : 1; while (fase < f) { fase++; if (fase === f || fase < 4) entra(fase); } tFase += dt; }
        if (!fin) galeria(dt);
        for (let i = cola.length - 1; i >= 0; i--) { const q = cola[i]; if ((q.t -= dt) <= 0 && J.vivo && q.f() !== false) cola.splice(i, 1); }
        // si te paras debajo de algo colgado cuando ya va en serio, lo suelta
        if (fase >= 2 && fase < 4 && tFase > 4) for (const n of COLGADOS) { const p = propio.pieza(n); if (p && !caidos.has(n) && Math.hypot(J.pos.x - p.casa.p.x, J.pos.z - p.casa.p.z) < .8) suelta(n); }
        // la vidriera se va rompiendo con él
        { const k = Math.min(8, Math.floor(Math.max(M.dano, (M.grado('rodillaD') + M.grado('rodillaI')) / 8) * 8)); while (petalos < k) { propio.petalo((petalos * 3) % 8, false); petalos++; if (SO.ctx?.()) SO.son('cristal', { v: .5, p: new V3(0, 6, -8.6) }); } }
        if (!fin && J.vivo && (M.muerta || M.vencido)) { fin = M.muerta ? ultimo || 'apagon' : 'vencido'; G.final = fin; J.lento(.7, .35); const texto = M.muerta ? 'Se ha apagado' : 'Ya no puede levantarse'; setTimeout(() => G.final === fin && aviso(/[?&]sitio=/.test(location.search) ? texto : `${texto} · ${E.tipo === 'teclado' ? 'T' : E.tipo === 'tactil' ? 'Recarga la página' : 'Share'}: otra vez`, 7), 1800); }
      }
      // sin nadie delante no piensa, pero tampoco se congela a medias
      M.cerebro = simular && !fin ? cerebro : null; if (fin && !M.muerta) M.parar();
      // cada fase va más deprisa entero (pasos, golpes y avisos): empieza pesado y acaba encima. Roto en el suelo o muriendo, a su paso
      M.paso(dt * (fin || !J.vivo ? 1 : prisa()), simular && !fin ? J : null); M.sucesos.length = 0;
      // que nada se quede dentro de nada: los golpes lo adelantan sin mirar
      if (!['sentado', 'levanta', 'muerto'].includes(M.est)) { M.mueve(0, 0, .4); if (!MAPA.cabe(M.P.x, M.P.z, .25)) { const i = MAPA.cerca(M.P.x, M.P.z); if (i >= 0) { const q = MAPA.punto(i).sub(M.P).setY(0); M.P.addScaledVector(q, Math.min(1, dt * 1.8 / Math.max(q.length(), 1e-3))); } } }
      // tampoco dentro de ti: te aparta, y si estás contra algo, se aparta él
      if (simular && J.vivo && !['sentado', 'levanta', 'muerto'].includes(M.est)) { let a = J.pos.x - M.P.x, b = J.pos.z - M.P.z, d = Math.hypot(a, b); if (d < .74) { if (d < .01) { a = Math.sin(M.yaw); b = Math.cos(M.yaw); d = 1; } const x = J.pos.x, z = J.pos.z, k = (.74 - Math.hypot(J.pos.x - M.P.x, J.pos.z - M.P.z)) * Math.min(1, dt * 12) / d; J.pos.x += a * k; J.pos.z += b * k; J.choca(J.pos); cam.position.x += J.pos.x - x; cam.position.z += J.pos.z - z; a = J.pos.x - M.P.x; b = J.pos.z - M.P.z; d = Math.hypot(a, b); if (d < .66 && d > .01) M.mueve(-a / d * (.66 - d), -b / d * (.66 - d), .4); } }
      sombra.position.set(M.P.x + Math.sin(M.yaw) * M.pel.z, alturaSuelo(M.P.x, M.P.z) + .012, M.P.z + Math.cos(M.yaw) * M.pel.z); sombra.visible = M.est !== 'sentado';
      brasa = am(brasa, meta, 1.2, dt); propio.brasero(brasa);
      if (SO.ctx?.()) { preparar(); nucleo(simular ? M : null); }
    },
    rotulos(f, simular, dt) {
      tM -= dt; if (tM <= 0) cruz.dataset.m = ''; cruz.style.opacity = simular && J.vivo ? 1 - J.ads : 0;
      f.danio.value = simular ? Math.max(0, 1 - J.tHerida * 1.6) * .8 + (1 - J.hp / 100) * .55 : 0; f.mira.value = simular ? J.ads : 0; if (!J.vivo) f.negro.value = Math.max(0, 1 - (J.tMuerte || 0) / 3);
      $('#vida').style.opacity = simular && (J.hp < 99.5 || J.tHerida < 7) ? 1 : 0; vida.forEach((v, i) => v.style.setProperty('--k', C((J.hp - i * 25) / 25, 0, 1)));
    }
  };
}
