// Lo que solo hace La Corona: la vidriera que tiñe la luna, el fuego del brasero, la Tierra a oscuras por el hueco del techo, alturas que se pisan,
// las vitrinas de manivela y todo lo que se suelta o se cae. La pelea contra El Rey está en corona_rey.js; sus puntos y medidas, en docs/produccion/corona.md §12.
import * as THREE from 'three';
import { marca } from './marca.js';
import { vivir } from './corona_viva.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, C = THREE.MathUtils.clamp, ss = x => { x = C(x, 0, 1); return x * x * (3 - 2 * x); };
export const titulo = 'La Corona', texto = 'Un desguace entero, en órbita. En el centro no está el trono: está la cena.', nota = '', principal = 'nave', suelo = 'suelo', lejos = 90;
export const inicio = { p: [0, 0, 24], yaw: 0 }, menu = { de: [0, 1.65, 8.4], a: [0, 2, -7], lente: 17.5 }, bruma = { densidad: .016, color: [.9, .92, 1], luz: 1, largo: 34, techo: 9 };
export const brillo = { strength: .1, radius: .55, threshold: 2.2 }, exposicion = 1.12, grano = .35, brilla = {}, grupoDe = () => '', unaPasada = true, trocear = 6, tapan = [], sinEspejo = [], sombraViva = { alcance: 5, ritmo: 2 };
export const agua = {}, peleas = { rey: () => import('./corona_rey.js') };
const EMI = 8;      // la emisión se coció dividida entre ocho (corona.py)

/** alto del suelo en cualquier punto: tres escalones del estrado, la rampa, la galería y su escalera. Metros, ejes del juego */
export const ESTRADO = [[2.5, -5.55], [2.05, -6], [1.65, -6.45]], ALTO = .45, GALERIA = { x: [7.42, 8.58], z: [-3.2, 6.8], alto: 1.15 };
export function alturaSuelo(x, z) {
  let h = 0; if (z > -8.95) for (const [w, z0] of ESTRADO) if (Math.abs(x) < w && z < z0) h += .15; if (h) return h;
  if (x > 7.42 && x < 8.58) { if (z >= -3.2 && z <= 6.8) return 1.15; if (z > 6.8 && z < 8.62) return Math.max(0, 1.15 - (z - 6.8) * .625); if (z < -3.2 && z > -4.4) return 1.15 - .23 * (1 + Math.min(3, Math.floor((-3.2 - z) / .3))); }
  if (z > 2.55 && z < 3.75 && x < -7.7 && x > -10) return x < -8 ? .56 : .28;      // la furgoneta: dentro no se cabe de pie
  return 0;
}

// ---- cristales: el plástico del asiento libre, la cabina, la pecera
const vidrio = (n, color, op, rug, plastico) => { const m = new THREE.MeshStandardMaterial({ name: n, color, roughness: rug, metalness: 0, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.userData.op = { clave: n, toque: s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float borde = pow(1. - abs(dot(normal, normalize(vViewPosition))), ${plastico ? '2.' : '3.'}); float ve = clamp(${op.toFixed(3)} + borde * ${plastico ? '.45' : '.25'}, 0., .9); gl_FragColor = vec4(totalDiffuse * ve + totalSpecular * ${plastico ? '1.' : '.8'}, ve);`); if (plastico) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vMundo * 21.; normal = normalize(normal + .22 * vec3(sin(q.x + 2. * sin(q.y * 1.3)), sin(q.y * 1.7 + q.z), sin(q.z * 1.4 + 2. * sin(q.x)))); }'); } }; return m; };
const VID = {}; export function cristal(n) { n = n.split('.')[0]; return n === 'v_funda' ? VID.a ||= vidrio(n, 0xdfe6ea, .1, .12, true) : n === 'v_vidrio_pecera' ? VID.b ||= vidrio(n, 0xa8e0cc, .06, .05) : n.startsWith('v_') ? VID.c ||= vidrio(n, 0xc8d4dc, .04, .06) : null; }

// ---- la vidriera: ocho pétalos (corona.py, roseton) dibujados tal cual tiñen. La luna los cruza y pinta el reloj en el suelo; cada uno se puede apagar
const ENC = [0, 1, 1, 0, 1, 1, 0, 1], R0 = 1.72, vidriera = { tVid: { value: null }, tLuna: { value: null }, uCanal: { value: new THREE.Vector4() }, uLuna: { value: new V3() } };
function dibujaVidriera(lienzo, vivo) {
  const x = lienzo.getContext('2d'), n = lienzo.width, k = n / 2 / 1.85; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.setTransform(k, 0, 0, -k, n / 2, n / 2);
  const a1 = Math.PI / 8 - .035, oj = (u, m = 0) => 1.6 - .52 * Math.abs(u) ** 1.7 - m, rojo = '#ff1408', ambar = '#ff8a10', claro = '#ffe6b8';
  for (let i = 0; i < 8; i++) {
    x.save(); x.rotate(i * Math.PI / 4); const s = () => { x.beginPath(); x.arc(0, 0, R0 - .03, -a1, a1); x.arc(0, 0, .46, a1, -a1, true); x.closePath(); }; if (!vivo[i]) { x.fillStyle = '#fff'; s(); x.fill(); x.restore(); continue; }      // roto: pasa la luna sin color
    x.fillStyle = '#6f94cc'; s(); x.fill(); x.beginPath(); for (let j = 0; j <= 12; j++) { const u = j / 6 - 1; x.lineTo(oj(u) * Math.cos(u * a1 * .97), oj(u) * Math.sin(u * a1 * .97)); } for (let j = 12; j >= 0; j--) { const u = j / 6 - 1; x.lineTo(.47 * Math.cos(u * a1), .47 * Math.sin(u * a1)); } x.closePath(); x.globalCompositeOperation = 'multiply'; x.fillStyle = ENC[i] ? '#ffb552' : '#6f94cc'; x.fill(); x.globalCompositeOperation = 'source-over';
    for (let j = 0; j < 6; j++) { const u = (j + .5) / 3 - 1, rm = oj(u, .15), w = 2 * rm * Math.tan(a1 / 6) - .02; x.save(); x.rotate(u * a1); x.fillStyle = [rojo, rojo, ambar, ambar, rojo, rojo][j]; x.fillRect(rm - .1, -w / 2, .2, w); x.restore(); }
    x.fillStyle = [ambar, claro, rojo][i % 3]; x.beginPath(); x.arc(1, 0, .112, 0, 7); x.fill(); x.fillStyle = i % 2 ? rojo : ambar; x.fillRect(.545, -.1, .17, .2);
    x.strokeStyle = '#000'; x.lineWidth = .044; x.beginPath(); for (let j = 0; j <= 16; j++) { const u = j / 8 - 1; x.lineTo(oj(u, -.02) * Math.cos(u * a1), oj(u, -.02) * Math.sin(u * a1)); } x.stroke(); x.beginPath(); x.arc(1, 0, .125, 0, 7); x.lineWidth = .025; x.stroke(); x.restore();
  }
  x.strokeStyle = '#000'; x.lineWidth = .07; for (let i = 0; i < 8; i++) { const a = Math.PI * (i / 4 + .125); x.beginPath(); x.moveTo(.42 * Math.cos(a), .42 * Math.sin(a)); x.lineTo(R0 * Math.cos(a), R0 * Math.sin(a)); x.stroke(); }
  x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, .44, 0, 7); x.fill(); for (const [ang, L, w] of [[96, 1, .06], [72, 1.5, .05]]) { x.save(); x.rotate(-ang * Math.PI / 180); x.fillRect(-w / 2, -.16, w, L * 1.02 + .16); x.restore(); }      // las 3:12
}
const TINTE = s => { s.fragmentShader = s.fragmentShader.replace('irradiance += base * PI;', `{ // la luna se coció sin cristal: aquí se le pone el color del pétalo que ha cruzado
      float t = (vMundo.z + 8.62) / .675; vec2 q = vec2(vMundo.x, vMundo.y + t * .738 - 6.35); if (t > .2 && dot(q, q) < 3.42) { float e = dot(texture2D(tLuna, vLuzUv), uCanal); e = pow(max(e, 0.), 2.4); vec3 c = texture2D(tVid, q / 3.7 + .5).rgb; base = max(base + uLuna * e * (c * 1.6 - 1.), vec3(0.)); } }
      irradiance += base * PI;`); };
export const opPagina = g => ({ clave: 'corona_' + (g === suelo ? 'suelo' : 'fijo'), cabeza: 'uniform sampler2D tVid, tLuna; uniform vec4 uCanal; uniform vec3 uLuna;', u: vidriera, toque: s => { TINTE(s); if (g === suelo) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifndef REFLEJO\n roughnessFactor = max(roughnessFactor, .3);\n#endif'); } });

// ---- fuego: el brasero manda; los dos bidones acompañan
const FUEGOS = []; export function humos(H) { FUEGOS.push(H.fuego(new V3(0, 1.47, -8.62), { tam: .52, luz: .8, humo: .35 }), H.fuego(new V3(6.8, .78, 2), { tam: .34, luz: .35, humo: .6 }), H.fuego(new V3(-2.95, .78, 6.9), { tam: .3, luz: .25, humo: .6 }), H.llama(new V3(0, .905, -.02), { tam: .06, luz: .1, humo: 0 })); }

export function crear({ G, nave, scene, renderer = G.renderer, info, luz, salas, mov, J, cam, copias, alta, vestir, SO, E, aviso }) {
  const casa = info.mueve || {}, W = new M4(), Q0 = new THREE.Quaternion(), un = new V3(1, 1, 1), _a = new V3(), _b = new V3(), todo = f => { for (const m of nave.children) f(m); for (const l of Object.values(copias)) l.forEach(f); for (const g of Object.values(mov)) g.traverse(f); };
  todo(o => { if (o.isMesh && o.material.emissiveMap) { o.material.emissive.set(0xffffff); o.material.emissiveIntensity = EMI; } });
  for (const [k, g] of Object.entries(mov)) if (/_luna_|_cristal|hermano_luna/.test(k)) g.traverse(o => { if (!o.isMesh) return; Object.assign(o.material, { transparent: true, opacity: .1, depthWrite: false, roughness: .06, normalMap: null, side: THREE.DoubleSide }); o.material.map = null; o.material.color.set(0xc8d4dc); o.userData.sinAO = true; o.castShadow = false; o.renderOrder = 3; o.material.needsUpdate = true; });
  if (mov.museo_hueco) mov.museo_hueco.visible = false;

  // ---- la vidriera
  const lie = document.createElement('canvas'); lie.width = lie.height = 512; const petalos = Array(8).fill(true); dibujaVidriera(lie, petalos); const tv = new THREE.CanvasTexture(lie); tv.colorSpace = THREE.SRGBColorSpace; tv.generateMipmaps = true; tv.minFilter = THREE.LinearMipmapLinearFilter; tv.anisotropy = 4; vidriera.tVid.value = tv;
  const il = info.orden.indexOf('luna'), pinta = () => { if (il < 0) return; const c = luz.col[il], k = luz.k[il] * luz.nivel.luna; vidriera.tLuna.value = luz.mapa.capas[il >> 2].texture; vidriera.uCanal.value.set(+(il % 4 === 0), +(il % 4 === 1), +(il % 4 === 2), +(il % 4 === 3)); vidriera.uLuna.value.set(c.r, c.g, c.b).multiplyScalar(k); }; pinta();

  // ---- fuera: la Tierra sin una luz encendida, y la luna de donde viene la luz. Se ve por el hueco del techo y por los ventanales altos
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `varying vec3 d; uniform float t;
    float az(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(az(i), az(i + vec3(1, 0, 0)), f.x), mix(az(i + vec3(0, 1, 0)), az(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(az(i + vec3(0, 0, 1)), az(i + vec3(1, 0, 1)), f.x), mix(az(i + vec3(0, 1, 1)), az(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float fb(vec3 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += w * vn(p); p = p * 2.03 + 7.1; w *= .5; } return a; }
    void main(){ vec3 n = normalize(d), c = vec3(.0004, .0006, .0012); vec3 T = normalize(vec3(.28, .93, .22)); float a = acos(clamp(dot(n, T), -1., 1.)), R = .86, e = R - a; vec3 L = normalize(vec3(0., .738, -.675));
      if (e > 0.) { vec3 s = normalize(n * 1.0 - T * .62); vec3 q = s * 9. + vec3(t * .002, 0., 0.); float nu = smoothstep(.46, .72, fb(q + 1.3 * fb(q * 1.7))), ti = smoothstep(.5, .56, fb(s * 2.1 + 9.)); c = mix(vec3(.0035, .008, .02), vec3(.010, .012, .012), ti); c = mix(c, vec3(.075, .1, .15), nu); c *= .5 + .9 * smoothstep(R, .1, a); }
      float bo = exp(-abs(e) * (e > 0. ? 38. : 150.)); c += vec3(.12, .27, .62) * bo * (.25 + 1.1 * smoothstep(-.4, 1., dot(normalize(n - T * dot(n, T) + 1e-4), L)));
      float m = acos(clamp(dot(n, L), -1., 1.)); c += vec3(.75, .85, 1.) * (smoothstep(.034, .031, m) * (5. + 3. * vn(n * 90.)) + .05 * exp(-m * 14.)); gl_FragColor = vec4(c, 1.); }` })); cielo.frustumCulled = false; cielo.renderOrder = -10; cielo.userData.sinAO = true; cielo.raycast = () => {}; scene.add(cielo);

  // ---- piezas: cada eje de corona.json con su malla y sus copias (los coches de un pilar, el del imán). `eje` se mueve; `aplica()` lo lleva todo detrás
  const PZ = {}, pieza = n => { if (PZ[n]) return PZ[n]; const d = casa[n]; if (!d) return null; const eje = new THREE.Object3D(); W.fromArray(d.m).decompose(eje.position, eje.quaternion, eje.scale); const inv = W.clone().invert(), hijos = []; for (const l of Object.values(copias)) for (const q of l) q.userData.lista.forEach((c, i) => { if (c.g.startsWith(n + ':')) hijos.push({ q, i, m: inv.clone().multiply(new M4().fromArray(c.m)) }); });
    const p = PZ[n] = { n, eje, casa: { p: eje.position.clone(), q: eje.quaternion.clone() }, hijos, malla: mov[n] || null, cae: !!d.cae, cols: info.cols.filter(c => c.de === n), aplica() { eje.updateMatrix(); if (p.malla) { p.malla.position.copy(eje.position); p.malla.quaternion.copy(eje.quaternion); p.malla.updateMatrixWorld(true); } for (const h of hijos) { h.q.setMatrixAt(h.i, W.multiplyMatrices(eje.matrix, h.m)); h.q.instanceMatrix.needsUpdate = true; h.q.computeBoundingSphere(); } }, vuelve() { eje.position.copy(p.casa.p); eje.quaternion.copy(p.casa.q); p.va = null; p.aplica(); for (const c of p.cols) if (!J.cols.includes(c)) J.cols.push(c); } }; return p; };
  const vivas = new Set(), suena = (n, o) => SO?.son?.(n, o);
  /** un pilar de los tres que caen (pilar_O2, pilar_E1, pilar_E3): gira sobre el canto de la nave, coge velocidad y se queda tumbado. onGolpe(p) cuando toca el suelo */
  const tumbar = (n, onGolpe) => { const p = pieza(n); if (!p?.cae || p.va) return false; const s = p.casa.p.x > 0 ? 1 : -1; p.va = { a: .02, w: .05, paso(dt) { this.w += 1.9 * Math.sin(this.a) * dt; this.a += this.w * dt; const f = 1.47; if (this.a > f) { this.a = f; if (this.w > .35) { this.w *= -.12; if (!this.dado) { this.dado = true; J.cols = J.cols.filter(c => !p.cols.includes(c)); suena('m_plancha', { v: 1, r: .5, p: p.casa.p }); suena('retumbo', { v: .8, p: p.casa.p }); onGolpe?.(p); } } else vivas.delete(p); } p.eje.quaternion.setFromAxisAngle(_a.set(0, 0, 1), s * this.a); p.aplica(); } }; vivas.add(p); suena('m_cadena', { v: .9, r: .7, p: p.casa.p }); return true; };
  /** lo colgado que se suelta: iman, arana, megafonia. Cae a plomo */
  const ALTO_CAIDA = { iman: 1.72, arana: 4.2, megafonia: 3.0 }; const soltar = (n, onGolpe) => { const p = pieza(n), h = ALTO_CAIDA[n]; if (!p || !h || p.va) return false; p.va = { v: 0, y: 0, paso(dt) { this.v += 9.8 * dt; this.y += this.v * dt; if (this.y >= h) { this.y = h; vivas.delete(p); suena('m_plancha', { v: .9, r: .7, p: p.eje.position }); onGolpe?.(p); } p.eje.position.y = p.casa.p.y - this.y; p.aplica(); } }; vivas.add(p); return true; };

  // ---- pisar: lo que se sube andando no es pared; lo demás se mide desde donde tienes los pies
  const pisable = c => { const h = alturaSuelo((c.min[0] + c.max[0]) / 2, (c.min[2] + c.max[2]) / 2); return h > 0 && c.max[1] < h + .2; }, sube = new WeakMap(), esc = c => { let v = sube.get(c); if (v === undefined) sube.set(c, v = pisable(c)); return v; };
  for (const c of J.cols) if (c.mat === 'guardia' || c.de === 'guardia') { if (c.min[1] > 1) c.min[0] = 8.1; }      // en la galería se pasa de lado junto al guardia
  J.cols.push({ min: [-10.6, 0, 2], max: [-9.95, 3, 4], mat: 'chatarra' });
  const choca = J.choca, corregido = (p, r) => { const h = alturaSuelo(p.x, p.z), guarda = J.cols, al = J.alto; J.cols = guarda.filter(c => esc(c) ? c.max[1] > h + .5 : c.max[1] > h + .12 && c.min[1] < h + al + .1); for (const c of J.cols) if (c.min[1] > al) { c.y0_ = c.min[1]; c.min[1] = 0; } choca.call(J, p, r); for (const c of J.cols) if (c.y0_ !== undefined) { c.min[1] = c.y0_; delete c.y0_; } J.cols = guarda; }; J.choca = corregido;

  // ---- las vitrinas de la galería: puertas de coche del revés. La manivela gira y la luna baja; dentro de la tercera está El Descanso
  const VIT = ['mano', 'rodilla', 'descanso'].map(n => ({ n, k: 0, on: false, m: mov['museo_manivela_' + n], l: mov['museo_luna_' + n] })).filter(v => v.m && v.l).map(v => ({ ...v, p: v.m.position.clone(), y: v.l.position.y, q: v.m.quaternion.clone() })), caja = { cogido: false };
  let tUso = 0, uso = null; const usos = () => { cam.getWorldPosition(_a); _b.set(0, 0, -1).applyQuaternion(cam.quaternion); for (const v of VIT) { const d = _a.distanceTo(v.p); if (d > 1.7 || v.p.clone().sub(_a).normalize().dot(_b) < .55) continue; if (!v.on) return { id: v.n, texto: 'Bajar la luna', seg: .7, v }; if (v.n === 'descanso' && v.k >= 1 && !caja.cogido && mov.inhibidor_entero) return { id: 'coge', texto: 'Coger El Descanso', seg: .3, v }; } return null; };

  // ---- LÁZARO: plantilla encima de lo del pasillo, y en la mesa lo único que no la lleva (docs/produccion/marca.md, cap. 8). Siempre calco, nunca horneado
  marca(renderer).then(M => { const P = [{ n: 'plantilla_lazaro', p: [1.46, 1.5, 16.5], hacia: [-1, 0, 0], ancho: .4, gasto: .44, giro: .05, holgura: .1 }, { n: 'plantilla_lazaro', p: [-2.33, 1.5, 13.25], hacia: [1, 0, 0], ancho: .6, gasto: .4, holgura: .1 }], ropa = s => m => { vestir(m, 'aire', { sala: s, clave: 'marca' }); m.envMap = s.env || m.envMap; return m; }; const sup = []; nave.traverse(o => o.isMesh && !o.userData.sinAO && sup.push(o)); for (const l of Object.values(copias)) sup.push(...l); const o = M.malla(P, ropa(salas[0]), sup); scene.add(o); G.marca = { M, o }; }).catch(e => console.warn('marca', e));

  const pez = mov.pez_vivo, cuelgan = ['arana', 'megafonia', 'iman', 'tapiz_escalera', 'tapiz_grua', 'tapiz_pez', 'tapiz_mesa', 'tapiz_nada'].map(pieza).filter(Boolean), P0 = pez?.position.clone(); let tL = 0, fl = 1;
  const X = vivir({ G, J, E, cam, SO, aviso });
  const yo = {
    pisar: alturaSuelo, suelo: alturaSuelo, pieza, tumbar, soltar, petalos, vitrinas: VIT, ocultarEspejo: [cielo],
    /** rompe o repone un pétalo: su trozo del reloj del suelo se queda sin color */
    petalo(i, vivo = false) { petalos[i] = vivo; if (mov['petalo' + i]) mov['petalo' + i].visible = vivo; dibujaVidriera(lie, petalos); tv.needsUpdate = true; },
    /** baja o sube el fuego del brasero, y con él la sala entera: 1 es como en las láminas */
    brasero(k) { fl = k; if (FUEGOS[0]) FUEGOS[0].k = k; }, pinta,
    accion() { const u = usos(); if (!u) { tUso = 0; return null; } return { ...u, k: tUso / u.seg }; },
    paso(dt, simular, t) {
      X.paso(dt, simular, t);
      if (simular) { const u = usos(); if (u && E.mano.usar && (uso === u.id || E.nuevo.usar)) { uso = u.id; tUso += dt; if (tUso >= u.seg) { tUso = 0; uso = null; if (u.id === 'coge') { caja.cogido = true; mov.inhibidor_entero.visible = false; if (mov.museo_hueco) mov.museo_hueco.visible = true; suena('recoger', { v: .5 }); } else { u.v.on = true; suena('m_chirrido', { v: .25, r: 1.3, p: u.v.p }); } } } else { tUso = 0; uso = null; } }
      for (const v of VIT) if (v.on && v.k < 1) { v.k = Math.min(1, v.k + dt / 1.6); v.m.quaternion.copy(v.q).multiply(Q0.setFromAxisAngle(_a.set(1, 0, 0), -ss(v.k) * 12.6)); v.l.position.y = v.y - .45 * ss(v.k); v.m.updateMatrixWorld(true); v.l.updateMatrixWorld(true); }
      for (const p of vivas) p.va?.paso(dt);
      // el fuego respira: la luz horneada del brasero sube y baja con él, a doce golpes por segundo
      if ((tL -= dt) <= 0 && !G.vista) { tL = 1 / 12; const v = fl * (1 + .055 * Math.sin(t * 7.3) + .04 * Math.sin(t * 12.7 + 1) + .03 * Math.sin(t * 3.1)); luz.poner('brasero', v); } else if (G.vista) luz.poner('brasero', fl);
      for (const [i, p] of cuelgan.entries()) if (!p.va) { const a = (i < 3 ? .004 : .012) * Math.sin(t * (.7 + .13 * i) + i * 1.7); if (Math.abs(a - (p.a_ || 0)) > .0004) { p.a_ = a; p.eje.quaternion.copy(p.casa.q).multiply(Q0.setFromAxisAngle(_a.set(i < 3 ? 0 : 1, 0, i < 3 ? 1 : 0), a)); p.aplica(); } }
      if (pez) { const a = t * .28, x = .46 * Math.cos(a), z = .09 * Math.sin(a * 2); pez.position.set(P0.x - .14 + x, P0.y + .05 * Math.sin(t * .5), P0.z - .15 + z); pez.rotation.y = Math.atan2(-(.18 * Math.cos(a * 2)), -(-.46 * Math.sin(a))) + Math.PI + .12 * Math.sin(t * 5); pez.updateMatrixWorld(true); }
      cielo.material.uniforms.t.value = t; pinta();
    }
  };
  const propia = yo.accion; X.pegar(yo); yo.accion = propia; return yo;
}
