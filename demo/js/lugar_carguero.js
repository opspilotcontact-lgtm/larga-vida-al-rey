// Lo que solo hace el carguero: la compuerta con el faro detrás, el vaho de las cápsulas, la Tierra en el ojo de buey, la palanca del raíl y el apagón por tramos.
import * as THREE from 'three';
import { mision } from './trama_carguero.js';
import { vivir } from './carguero_viva.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, C = THREE.MathUtils.clamp, ss = x => { x = C(x, 0, 1); return x * x * (3 - 2 * x); };
export const titulo = 'Su turno: 399', texto = 'Un almacén de reparto que vuela. Cuatrocientos ganchos, y uno está libre.', nota = 'T o Share apaga los tubos uno a uno y los vuelve a encender.', principal = 'bodega', suelo = 'suelo';
export const inicio = { p: [0, 0, 12.6], yaw: 0 }, menu = { de: [.5, 1.65, 8.3], a: [-.2, .8, 0], lente: 22 }, bruma = { densidad: .0055, luz: .9 }, brillo = { strength: .06, radius: .5, threshold: 2.5 };
// el pasillo se queda sin la luz de la nave cuando baja la compuerta
export const puerta = { min: [-3, -1, 0], max: [3, 4, 20], propios: ['pasillo', 'faro'] };
export const sala = { suelo: 'bodega', casco: 'bodega', carriles: 'bodega', estructura: 'bodega', papel: 'bodega', cosas: 'bodega', capsulas: 'rincon', lamas: 'rincon', pasillo: 'pasillo', esclusa: 'esclusa' };
// los largueros naranjas viran a granate con el revelado del navegador: un poco más de verde los devuelve a su sitio
export const toque = { modulo_estantes: '{ float n = smoothstep(2., 4., diffuseColor.r / max(diffuseColor.g, 1e-3)); diffuseColor.g *= 1. + .75 * n; }' };
// lo que en la foto de Blender se ve y aquí quedaba corto
export const ganancia = { pasillo: 2.5 };
export const lamparas = 4;
export const brilla = { tubos: 42, fondo_luz: 12, aro_luz: 12 }, grupoDe = c => c.g.replace(/^tubos_|^luz_/, ''), tapan = ['casco', 'pasillo', 'cosas'], sinEspejo = ['papel', 'lamas'], cuelga = n => n.startsWith('percha');

const RUIDO = `
  float az(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(az(i), az(i + vec3(1, 0, 0)), f.x), mix(az(i + vec3(0, 1, 0)), az(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(az(i + vec3(0, 0, 1)), az(i + vec3(1, 0, 1)), f.x), mix(az(i + vec3(0, 1, 1)), az(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fb(vec3 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += w * vn(p); p = p * 2.03 + 7.1; w *= .5; } return a; }
  varying vec3 vLoc;`;
/** Láminas que dejan pasar luz: el velo sale de un ruido en la propia pieza, igual que en Blender. La luz que llega por detrás lo enciende. */
function lamina(nombre, velo, tinte, rug) {
  const m = new THREE.MeshStandardMaterial({ name: nombre, color: tinte, roughness: rug, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  m.userData.op = { clave: nombre, cabeza: RUIDO, toque: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float velo; { ${velo} } velo = clamp(velo, 0., .96); float br = dot(totalSpecular, vec3(.33)); gl_FragColor = vec4(totalDiffuse * velo + totalSpecular, clamp(velo + (1. - velo) * .1 + br * .2, 0., 1.));`); } }; return m;
}
const VAHO = (k, dedos) => `float r = fb(vLoc * 3.2 + 3.), g = smoothstep(.56, .66, fb(vLoc * vec3(26., 1.1, 26.))); velo = (mix(.45, 1., clamp((2.75 - vLoc.y - r * .9) / 1.6, 0., 1.)) + (r - .5) * .5) * ${k}; velo = mix(velo, 1., .8) * (1. - g * .3);
  ${dedos ? dedos.map(([x, y, w, h, i]) => `{ float q = vLoc.x + (vLoc.y - ${y.toFixed(3)}) * ${i.toFixed(2)}, d = max(abs(q - ${x.toFixed(3)}) / ${w.toFixed(3)}, abs(vLoc.y - ${y.toFixed(3)}) / ${h.toFixed(3)}); velo *= mix(.06, 1., smoothstep(.75, 1., d + (r - .5) * .7)); }`).join('') : ''}`;
const LAM = {}; export function cristal(n) {
  n = n.split('.')[0]; if (n === 'vaho') return LAM.a ||= lamina('vaho', VAHO('.82'), 0x86bdd0, .16); if (n === 'vaho2') return LAM.b ||= lamina('vaho2', VAHO('.86', [[.05, 1.52, .035, .2, .22], [.135, 1.55, .035, .23, .22], [.22, 1.52, .033, .19, .22]]), 0x86bdd0, .16);
  if (n === 'lama_pvc') return LAM.c ||= lamina('lama_pvc', 'float r = fb(vLoc * vec3(20., 1.2, 20.)), q = fb(vLoc * 3.); velo = .34 + smoothstep(.5, .75, r) * .3 + smoothstep(1.4, .1, vLoc.y) * q * .6;', 0xb9c9b8, .2); return null;
}

export function crear({ G, cam, scene, info, luz, salas, mov, gente, J, E, SO, vestir, gent, alta, aviso, copias }) {
  const T = { off: 0, est: 'cerrada', k: 0, tk: 0, apagon: -1, negro: 1 }, comp = mov.compuerta, tp = mov.transpaleta, casa = new M4().fromArray(info.moviles.transpaleta.m), lado = new M4().fromArray(info.moviles.transpaleta.estado), a = new V3(), b = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), un = new V3(1, 1, 1);
  // el faro de la transpaleta: en vivo y con sombra. Es lo que dibuja los pies al otro lado de la puerta
  const foco = new THREE.SpotLight(0xeefaf2, 0, 0, 32 * Math.PI / 180, .4, 2); foco.castShadow = true; foco.shadow.mapSize.setScalar(alta ? 2048 : 1024); foco.shadow.camera.near = .25; foco.shadow.camera.far = 20; foco.shadow.bias = -.0008; foco.shadow.normalBias = .01; foco.shadow.radius = 1.5; foco.position.set(.15, .17, .2); foco.target.position.set(.15, .13, 4.2); const F0 = 1500 / (4 * Math.PI);
  tp.traverse(o => { o.castShadow = false; }); tp.add(foco, foco.target); /* la propia transpaleta no tapa su faro */ let pie; gent?.traverse(o => { if (o.isMesh && (o.name === 'g_sombra' || o.parent.name === 'g_sombra')) pie = o; }); const sombras = pie && new THREE.InstancedMesh(pie.geometry, new THREE.MeshBasicMaterial({ color: 0x050606 }), info.sombras.length), Ms = info.sombras.map(m => new M4().fromArray(m)); if (sombras) { sombras.castShadow = true; sombras.frustumCulled = false; scene.add(sombras); }
  // la Tierra, al otro lado del ojo de buey
  const tierra = new THREE.Mesh(new THREE.PlaneGeometry(8, 9), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: RUIDO.replace('varying vec3 vLoc;', '') + ` varying vec3 p; void main(){ vec2 q = p.xy + vec2(0., 1.5); float d = length(q - vec2(2.2, -1.6)); vec3 w = vec3(q * 1.4, 2.); w += 1.5 * vec3(fb(w), fb(w + 5.), 0.); float n = fb(w * 1.2); vec3 c = mix(vec3(.011, .07, .305), vec3(.485, .61, .79), smoothstep(.42, .66, n)); c = mix(vec3(.0003, .0004, .001), c, smoothstep(3.52, 3.42, d)); c = mix(c, vec3(.16, .39, .87), smoothstep(3.75, 3.5, d) * smoothstep(3.4, 3.5, d)); gl_FragColor = vec4(c * 2.6, 1.); }` })); tierra.position.set(0, 1.5, -38); tierra.userData.sinAO = true; scene.add(tierra);
  // la luz azul de la Tierra solo se ve en los reflejos, como en Blender
  const azul = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5d8fe0').multiplyScalar(3) })); azul.position.set(0, 1.75, -34.6); azul.visible = false; azul.userData.sinAO = true; scene.add(azul);
  const tope = { min: [-1.12, 0, -.15], max: [1.12, 2.3, .1] }; J.cols = [...J.cols, tope]; const tubos = info.orden.filter(g => /^\d+$/.test(g)).map(Number).sort((x, y) => x - y);
  const poner = () => {      // k: 0 cerrada · 1 abierta; tk: 0 la transpaleta apunta a la puerta · 1 apartada
    comp.position.y = .13 + 2.23 * ss(T.k); comp.updateMatrixWorld(); tope.max[1] = T.k > .82 ? 0 : 2.3; const k = ss(T.tk); casa.decompose(a, qa, un); lado.decompose(b, qb, un); tp.position.copy(a).lerp(b, k); tp.quaternion.copy(qa).slerp(qb, ss(T.tk * 1.4)); tp.updateMatrixWorld(true); foco.intensity = F0 * (1 - k * .98); luz.abrir(ss(T.k)); luz.poner('faro', Math.max(0, 1 - k * 1.05)); foco.shadow.autoUpdate = true;
    if (sombras) { const m = new M4(); Ms.forEach((s, i) => { m.makeTranslation((i ? 1 : -1) * 2.6 * k, 0, 0).multiply(s); sombras.setMatrixAt(i, m); }); sombras.instanceMatrix.needsUpdate = true; sombras.visible = k < .98; }
  };
  const apaga = g => { luz.poner(String(g), 0); SO.son('m_tuerca', { v: .35, r: .7, p: new V3(0, 6, -g * 2.4) }); }, enciende = g => { luz.poner(String(g), 1); SO.son('m_tuerca', { v: .3, r: 1.1, p: new V3(0, 6, -g * 2.4) }); }; let hechos = 0, tUso = 0, uso = null, palanca = 0, tPal = 0, parpa = 3;
  const usos = () => { if (T.est === 'cerrada' && Math.abs(J.pos.x) < 1.2 && J.pos.z > 0 && J.pos.z < 1.5 && Math.cos(J.yaw) > .5) return { id: 'puerta', texto: 'Levantar la compuerta', seg: .8 }; const p = mov.palanca_rail?.position; if (p && !palanca && Math.hypot(J.pos.x - p.x, J.pos.z - p.z) < 1.1) return { id: 'palanca', texto: 'Soltar la fila', seg: .5 }; return null; };
  let MI = null; poner(); const P = {
    foco, estado: T, enReflejo(on) { azul.visible = on; }, ocultarEspejo: [sombras].filter(Boolean), get negro() { return T.negro * (MI?.negro ?? 1); }, alojados: () => MI?.alojados(),
    fotos(on) { if (on) { T.k = T.tk = 1; } else { T.k = T.tk = 0; } poner(); luz.sumar(); },
    /** apaga los tubos del fondo hacia ti y, dos segundos después, los devuelve de ti hacia el fondo */
    apagon() { if (T.apagon < 0) { T.apagon = 0; hechos = 0; } },
    vista(n, v) { T.est = 'fija'; T.k = T.tk = v.abierta ? 1 : 0; for (const g of tubos) luz.poner(String(g), n === '06' && g >= 3 ? 0 : 1); poner(); }, ambiente(A) { P.A = A; },
    accion() { const m = MI?.accion(); if (m) { tUso = 0; return m; } const u = usos(); if (!u) { tUso = 0; return null; } return { ...u, k: tUso / u.seg }; },
    paso(dt, simular) {
      MI?.paso(dt, simular && (G.jugando || !!G.mando)); if (simular) { const u = MI?.X.foco ? null : usos(); if (u && E.mano.usar && (uso === u.id || E.nuevo.usar)) { uso = u.id; tUso += dt; if (tUso >= u.seg) { tUso = 0; uso = null; if (u.id === 'puerta') { T.est = 'aparta'; T.t = 0; MI?.puerta(); SO.son('m_chirrido', { v: .4, p: new V3(0, .3, -3), r: .6 }); } else { palanca = 1; tPal = 0; MI?.fila(); SO.son('m_yunque', { v: .5, p: mov.palanca_rail.position, r: .8 }); } } } else { tUso = 0; uso = null; } if (E.nuevo.otro && !MI) P.apagon(); }
      // primero alguien aparta la transpaleta: las sombras de los pies barren el pasillo. Después sube la puerta
      if (T.est === 'aparta') { T.tk = Math.min(1, T.tk + dt / 2.6); if (T.tk >= 1) { T.est = 'sube'; SO.son('m_traqueteo', { v: .6, p: new V3(0, 2, 0), r: .6 }); SO.son('retumbo', { v: .3, p: new V3(0, 2, 0) }); } poner(); } else if (T.est === 'sube') { T.k = Math.min(1, T.k + dt / 2.4); if (T.k >= 1) { T.est = 'abierta'; SO.son('m_plancha', { v: .5, p: new V3(0, 2.4, 0), r: .6 }); } poner(); }
      if (palanca && (tPal += dt) < 1.5) { mov.palanca_rail.rotation.x = -.9 * ss(tPal / .35); const f = info.filas.barre; if (f && tPal > .25 && palanca === 1) { palanca = 2; gente?.fila(f.lado, f.carril, ...f.k, .034); SO.son('m_cadena', { v: .5, p: new V3(1.5, 2.7, -20) }); } } else if (palanca && tPal > 9) { palanca = 0; mov.palanca_rail.rotation.x = 0; }
      if (T.apagon >= 0) { T.apagon += dt; const n = tubos.length, t = T.apagon; if (t < 10) while (hechos < n && t > hechos * .25) apaga(tubos[n - 1 - hechos++]); else { const q = Math.floor((t - 10) / .25); while (hechos < 2 * n && q >= hechos - n) enciende(tubos[hechos++ - n]); if (hechos >= 2 * n) T.apagon = -1; } }
      else if (simular && (parpa -= dt) < 0) { const v = parpa < -.05 && parpa > -.09 || parpa < -.16 && parpa > -.2 ? .15 : 1; luz.poner('5', v); if (parpa < -.3) { luz.poner('5', 1); parpa = 4 + Math.random() * 9; } }      // el 5 es el que está muriéndose
    }
  }; if (new URLSearchParams(location.search).get('sitio') === 'carguero') P.mision = MI = mision({ G, J, E, cam, SO, aviso, mov, info, scene, alta, P, luz }), vivir({ X: MI.X, scene, salas, vestir }); return P;
}
