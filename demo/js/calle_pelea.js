// La consulta de los jueves (cap. 7, 7.3b; docs/produccion/ortopeda.md §3 y §4): el Ortopeda, en el patio de atrás. No ataca primero, se puede pasar de largo, y todo lo que se le arranca lo recoge y se lo vuelve a poner.
// Se engancha a la ronda de la calle: envuelve lo que devuelve ronda.js. El modelo se pide al acercarse y se suelta al dejarlo atrás.
// [PROPUESTA] sin aprobar: que sea en esta calle, que el premio sea lo que hay en su mesa y que, si le das el respiro de cuatro segundos, se quede.
import * as THREE from 'three';
import { apunta } from './trama.js';
import { ortopeda as voz, preparar } from './ortopeda_sonido.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, PI = Math.PI;
const CASA = new V3(.6, 0, -15.05), MESA = new V3(2.15, .76, -15.7), PATIO = { x0: -2.4, x1: 8.6, z0: -15.55, z1: -13.9 };

export function pelea(ctx, R) {
  const { renderer, scene, cam, J, E, F, SO, salas, info, vestir, G } = ctx, X = G.explora, sala = salas.find(s => s.n === 'callejon') || salas[0];
  let m = null, mod = null, cargando = false, est = X.hecho('ovidio') ? 'fin' : 'trabaja', de = null, tCrrc = 2, nCrrc = 0, t = 0, dicho = false, perdonado = false, enMano = null, vuela = null, tCrrrc3 = 0, golpeado = 0;
  const son = (n, o) => SO.ctx?.() && SO.son(n, o), suena = e => { if (!SO.ctx?.()) return; voz(e) || mod?.mq.suena(e, SO); }, crrrc = (i, p = CASA) => suena({ n: 'crrrc', p: p.clone().setY(.8), v: 1, i, dura: .7, quien: 'ortopeda' });
  const ropa = o => o.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial && !q.material.userData.sala) { vestir(q.material, 'aire', { sala, clave: 'ortopeda' }); q.material.envMap = sala.env || null; } });
  // ---------------------------------------------------------------- la mesa, la repisa y el marco: se ven, no se explican
  const mats = {}, mat = c => mats[c] ||= (() => { const q = new THREE.MeshStandardMaterial({ color: c, roughness: .85 }); vestir(q, 'aire', { sala, clave: 'viva' }); return q; })(), caja = (w, h, d, c, x, y, z, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  { caja(1.3, .05, .46, 0x5a4630, MESA.x, MESA.y - .03, MESA.z); for (const dx of [-.6, .6]) for (const dz of [-.18, .18]) caja(.05, MESA.y - .05, .05, 0x3b2f22, MESA.x + dx, (MESA.y - .05) / 2, MESA.z + dz);
    X.pon2({ min: [MESA.x - .66, 0, -16], max: [MESA.x + .66, MESA.y, MESA.z + .24], mat: 'madera', n: 'mesa' });
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#b9a98a'; g.fillRect(0, 0, 64, 512); g.strokeStyle = '#2b2118'; g.fillStyle = '#2b2118'; g.font = '11px Arial'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = 420 - i * 62; g.beginPath(); g.moveTo(6, y); g.lineTo(40, y); g.stroke(); g.fillText(`${3 + i}·IX`, 34, y - 4); } for (const y of [92, 101, 84, 110]) { g.globalAlpha = .22; g.beginPath(); g.moveTo(6, y); g.lineTo(40, y + 2); g.stroke(); } g.globalAlpha = .8; g.beginPath(); g.moveTo(6, 96); g.lineTo(40, 96); g.stroke();
    const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const q = new THREE.MeshStandardMaterial({ map: T, roughness: .9 }); vestir(q, 'aire', { sala, clave: 'viva' }); const marco = new THREE.Mesh(new THREE.BoxGeometry(.13, 1.6, .04), q); marco.position.set(3.15, .8, -15.95); marco.rotation.z = -.04; scene.add(marco); }
  const pies = new THREE.Group(); scene.add(pies); let sexto = null;
  const ponPies = () => { const base = m.almacen.pie_escayola; if (!base || pies.children.length) return; const b = new THREE.Box3(), pon = (i, k) => { const o = base.clone(true); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, PI, 0); o.scale.setScalar(k); o.traverse(q => { if (q.isMesh) { q.visible = true; q.castShadow = true; } }); ropa(o); pies.add(o); o.updateMatrixWorld(true); b.setFromObject(o); o.position.set(MESA.x - .5 + i * .2, MESA.y - b.min.y, MESA.z); return o; }; for (let i = 0; i < 5; i++) pon(i, .62 + i * .07); if (!X.hecho('ovidio')) { sexto = pon(5, .98); sexto.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.color.multiplyScalar(.45); ropa(q); } }); } };
  // ---------------------------------------------------------------- traerlo y soltarlo
  async function trae() {
    cargando = true;
    try {
      const [mq, or] = await Promise.all([import('./maquina.js'), import('./ortopeda.js')]), base = await or.cargarOrtopeda(renderer, 'assets/ortopeda.glb'); mod = { mq, or, base }; preparar();
      m = new or.Ortopeda(base, scene, { F, cols: info.cols, alSonar: suena, ojo: cam.position, luz: 0 }); ropa(m.root); for (const o of Object.values(m.almacen)) ropa(o);
      m.nacer = () => {}; m.P.copy(CASA); m.yaw = PI; m.ajeno = herido; m.cerebro = cerebro; arrodilla(); ponPies(); await renderer.compileAsync(scene, cam);
    } catch (e) { console.warn('ortopeda:', e.message); est = 'fin'; } cargando = false;
  }
  function suelta() {
    if (!m) return; X.duelo = false; const geo = new Set(), tex = new Set(), dz = o => o.traverse(q => { if (!q.isMesh) return; geo.add(q.geometry); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (q.material[k]) tex.add(q.material[k]); });
    dz(mod.base); for (const o of [...geo, ...tex]) o.dispose(); m.quitar(); m = null; mod = null; X.quita('percha_ovidio');
  }
  const arrodilla = () => { if (m.piernas.length === 2) { m.sienta = 'rodillas'; m.regla(true); } }, levanta = () => { if (m.sienta) { m.sienta = null; m.regla(); } };
  // ---------------------------------------------------------------- lo que hace
  const empieza = () => { if (est === 'pelea' || est === 'fin') return; est = 'pelea'; levanta(); X.duelo = true; de = mod.or.oficio({ respiro: [1.3, 2.4] }); J.cambiarModo?.('combate'); };
  const seVa = () => { est = 'vuelve'; X.duelo = false; m.deja(); X.dice('Cuando quiera.'); crrrc(2, m.P); };
  function cerebro(dt) {
    const d = Math.hypot(J.pos.x - m.P.x, J.pos.z - m.P.z), aqui = J.vivo && J.pos.z < -11 && d < 9;
    if (est === 'trabaja') { if (aqui && d < 3.6) { est = 'mira'; levanta(); m.mira = J.pos; t = 0; dicho = false; m.medir(null, false); } return; }
    if (est === 'mira') { m.mira = J.pos; t += dt; if (!dicho && t > 1.3) { dicho = true; X.dice('¿Y para qué la quiere?'); } if (!aqui || d > 6) seVa(); return; }
    if (est === 'vuelve') { m.mira = null; if (m.lejos(CASA) > .25) m.ir(CASA, m.modo === 'pie' ? 1.1 : 9); else { m.parar(); m.yaw = PI; arrodilla(); est = 'trabaja'; } if (aqui && d < 2.2) { est = 'mira'; levanta(); t = 9; dicho = true; } return; }
    if (est === 'pelea') {
      if (!aqui) return seVa();
      if (!perdonado && !golpeado && m.hp.bateria < 32 && m.piernas.length) { est = 'tapa'; t = 0; m.deja(); X.duelo = true; return; }
      if (!m.manos.length && !m.obra && !m.plan()) { if ((t += dt) > 3) { X.dice('¿Me sujeta esto?'); acaba('desarmado'); } } else t = 0;
      de(dt, J, m); return;
    }
    if (est === 'tapa') { const s = new V3(MESA.x, 0, -15.05); if (m.lejos(s) > .3) { m.mira = null; m.ir(s, 9); return; } m.parar(); m.mira = null; m.yaw = PI; arrodilla(); if ((t += dt) > 4) { perdonado = true; acaba('perdonado'); } }
  }
  function acaba(como) {
    est = 'fin'; X.duelo = false; X.marca('ovidio'); apunta('ovidio', como); m.parar(); if (como !== 'apagado') { m.cerebro = () => { m.parar(); }; arrodilla(); }
    J.curar?.(50); premio(); setTimeout(() => X.dice('En su mesa queda lo que ha ido apartando.'), como === 'apagado' ? 1500 : 3500);
  }
  const premio = () => X.pon({ id: 'mesa_ovidio', p: [MESA.x - .2, MESA.y + .1, MESA.z], que: 'Coger lo de su mesa', seg: 1.2, radio: 2.2, fino: .75, sinPared: true, son: ['recoger', {}], roce: ['m_tuerca', { r: 1.3 }], da: { pieza: 'muelle', chapa: 2, trapo: 2, balas: 10, pila: 1 } });
  if (est === 'fin') premio();
  /** un golpe tuyo: a él o a una pieza suya que está en el suelo */
  function herido(o, parte, p, n, dir, d, op) {
    if (o?.userData.pieza && !o.userData.parte) { const P = m.sueltas.find(q => { for (let a = o; a; a = a.parent) if (a === q.nodo) return true; return false; }); if (P) return { roto: !!m.golpeSuelta(P, d) }; }
    if (est === 'tapa') golpeado = 1; if (est !== 'fin') empieza(); const r = m.golpe(parte || 'torso', p, n, dir, d, op); if (r.muerto) { if (golpeado) X.dice('Se apaga encima de la mesa.'); acaba('apagado'); } return r;
  }
  X.extra = () => m && !m.muerta && est !== 'fin' ? [m] : [];
  // ---------------------------------------------------------------- lo que se toca: su percha, el sexto pie
  X.pon({ id: 'sexto_pie', p: [MESA.x + .5, MESA.y + .12, MESA.z], que: 'Coger el sexto pie', radio: 2.2, fino: .9, sinPared: true, veces: Infinity, si: () => m && sexto?.visible && est !== 'fin', son: ['golpeSeco', { v: .2, r: 1.8 }], hace: () => { sexto.visible = false; if (est === 'pelea' || est === 'tapa') seVa(); X.dice('Ese no. Ese es de un niño.'); } });
  X.pon({ id: 'deja_pie', p: [MESA.x + .5, MESA.y + .12, MESA.z], que: 'Dejarlo en su sitio', radio: 2.2, fino: .85, sinPared: true, veces: Infinity, si: () => m && sexto && !sexto.visible, son: ['golpeSeco', { v: .2, r: 1.5 }], hace: () => { sexto.visible = true; sexto.rotation.y = PI; X.dice('Lo coloca un poco más derecho.'); } });
  X.pon({ id: 'percha_ovidio', p: () => m ? m.punto('percha').clone() : MESA, que: 'Leer la etiqueta de su percha', radio: 1.9, fino: .86, sinPared: true, si: () => !!m && (est === 'trabaja' || est === 'fin'), lee: { titulo: 'La etiqueta de su percha', cuerpo: '«O. SALAS · dcha. Para trabajar».' }, hace: () => apunta('ovidio_nombre') });
  // ---- arrancar no basta: lo suyo que está en el suelo se coge y se lanza lejos
  const adelante = () => new V3(0, 0, -1).applyQuaternion(cam.quaternion);
  X.otros.push(() => {
    if (!m) return null;
    if (enMano) { if (E.nuevo.usar) { const f = adelante(); f.y = 0; f.normalize(); vuela = { P: enMano, t: 0, p: enMano.nodo.position.clone(), v: f.multiplyScalar(8).setY(6.5) }; enMano = null; son('desenvainar', { v: .4, r: .6 }); X.dice('Eso servía.'); } return { texto: 'Lanzarla lejos' }; }
    if (est !== 'pelea' && est !== 'tapa') return null; const f = adelante(), P = m.sueltas.find(q => { if (q.rota || !q.resto) return false; const v = q.resto.P.clone().sub(cam.position); return Math.hypot(v.x, v.z) < 1.7 && v.normalize().dot(f) > .62; }); if (!P) return null;
    if (E.nuevo.usar) { P.guardada = true; m.restos = m.restos.filter(s => s !== P.resto); P.resto = null; enMano = P; son('recoger', { v: .6 }); } return { texto: 'Coger la pieza' };
  });
  return {
    ...R,
    paso(dt, simular) {
      R.paso(dt, simular); if (!simular) return;
      const d = Math.hypot(J.pos.x - CASA.x, J.pos.z - CASA.z);
      // se le oye desde la calle antes de ver nada
      if (est !== 'fin' && est !== 'pelea' && est !== 'tapa' && est !== 'mira' && d < 20) { if ((tCrrc -= dt) <= 0) { tCrrc = 7; nCrrc = 3; tCrrrc3 = 0; if (d < 17 && !X.hecho('crrrc_oido')) { X.marca('crrrc_oido'); X.dice(['Crrrc.', 'LENA: Hay uno que pone piezas.']); } } if (nCrrc && (tCrrrc3 -= dt) <= 0) { crrrc(3 - nCrrc--, m?.P || CASA); tCrrrc3 = .95; } }
      if (!m) { if (!cargando && !mod && est !== 'fin' && (J.pos.z < -8 && d < 13 || d < 8)) trae(); return; }
      m.paso(dt, J); if (!m) return; m.sucesos.length = 0; if (est !== 'trabaja') { m.P.x = C(m.P.x, PATIO.x0, PATIO.x1); m.P.z = C(m.P.z, PATIO.z0, PATIO.z1); }
      if (J.vivo && !m.muerta && !m.sienta) { const a = J.pos.x - m.P.x, b = J.pos.z - m.P.z, q = Math.hypot(a, b); if (q < .62 && q > .01) { J.pos.x = m.P.x + a / q * .62; J.pos.z = m.P.z + b / q * .62; J.choca?.(J.pos); } }
      if (enMano) { const f = adelante(), o = enMano.nodo; o.position.copy(cam.position).addScaledVector(f, .65).y -= .28; o.rotation.y = J.yaw + 1.2; o.updateMatrixWorld(true); if (!J.vivo) { vuela = { P: enMano, t: 0, p: o.position.clone(), v: new V3() }; enMano = null; } }
      if (vuela) { const o = vuela.P.nodo; vuela.t += dt; const k = vuela.t; o.position.copy(vuela.p).addScaledVector(vuela.v, k).y -= 4.9 * k * k; o.rotation.x += dt * 7; if (k > 1.3) { o.removeFromParent(); m.sueltas = m.sueltas.filter(q => q !== vuela.P); vuela = null; son('golpeSeco', { v: .2, r: .6 }); } }
      if (est === 'fin' && d > 16) suelta();
    },
    fotos(on) { R.fotos?.(on); if (m) m.root.visible = !on; }
  };
}
