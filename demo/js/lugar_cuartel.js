// Lo que solo hace el cuartel: los tres toques (formación, fagina, silencio), que cambian las luces y a quién miran; las sábanas que dejan pasar la luz y la sombra
// de quien anda detrás; la fila de doce con su hueco; el que cuenta, el de la puerta y el Farolero; la reja y la ORION 4. Nadie pelea todavía: sus puntos, en docs/produccion/cuartel.md.
//   &toque=formacion|fagina|silencio · T o Share: el toque siguiente · DEMO.propio.toque('silencio') · DEMO.propio.reja(true)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { marca } from './marca.js';
import { mision } from './trama_cuartel.js';
import { vivir } from './cuartel_viva.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, C = THREE.MathUtils.clamp, amor = THREE.MathUtils.damp, G_ = Math.PI / 180, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export const titulo = 'El cuartel', texto = 'Todo está formado. Falta uno.', nota = '', principal = 'patio', suelo = 'suelo', lejos = 260, sonidoDe = 'calle_seca';
export const inicio = { p: [-24.4, 0, 1.2], yaw: -Math.PI / 2 }, menu = { de: [-13.6, 1.7, 1.4], a: [2, 1.6, -4.2], lente: 20 };
export const brillo = { strength: .09, radius: .55, threshold: 2.2 }, exposicion = 1, grano = .2, brilla = {}, grupoDe = () => '', unaPasada = true, trocear = 7, sombraViva = { alcance: 7, ritmo: 2 }, sinEspejo = ['sabanas', 'lejos'], agua = {};
export const tapan = ['cerca', 'sur', 'guardia', 'barracon'], bruma = { densidad: .0042, color: [.88, .97, .97], luz: 1, largo: 60, techo: 9 };

// ---- cristales y sábanas
const vid = () => { const m = new THREE.MeshStandardMaterial({ name: 'v_cristal', color: 0x9fb0aa, roughness: .08, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.userData.op = { clave: 'cuartel_cristal', toque: s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float bo = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.), ve = clamp(.12 + bo * .3, 0., .8); gl_FragColor = vec4(totalDiffuse * ve + totalSpecular * .8, ve);'); } }; return m; };
export const ROCE = { value: [new THREE.Vector4(0, 0, 99, 0), new THREE.Vector4(0, 0, 99, 0), new THREE.Vector4(0, 0, 99, 0)] };
const SUAVE = THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getPointShadow(', 'float sombra1(').replace(/#endif\s*$/, `
  #if NUM_POINT_LIGHT_SHADOWS > 0
  float getPointShadow( sampler2D m, vec2 t, float n, float b, float r, vec4 c, float a, float z ) { vec3 d = normalize(c.xyz), u = normalize(cross(d, vec3(.01, 1., .02))), v = cross(d, u); float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, s = 0., R = .011 * length(c.xyz);
    for (int i = 0; i < 9; i++) { float k = g + float(i) * 2.399963, q = sqrt((float(i) + .5) / 9.) * R; s += sombra1(m, t, n, b, r, vec4(c.xyz + (u * cos(k) + v * sin(k)) * q, c.w), a, z); } return s / 9.; }      // la tela emborrona la sombra que lleva detrás
  #endif
#endif`);
const PASA = '.62', SAB_V = `
  { float h = max(0., 2.09 - position.y), fila = floor((position.z - 4.) / 2.) * 2. + 5., id = floor(position.x + 8.5) + fila * 3.7, dz = h * h * .03 * sin(uT * .8 + id * 1.9 + position.x * 1.4) + h * .012 * sin(uT * 2.3 + id * 4.1 + position.y * 3.);
    for (int i = 0; i < 3; i++) { vec4 r = uRoce[i]; float e = fila - r.z, c = exp(-pow((position.x - r.x) / .36, 2.)); dz += e / (abs(e) + .07) * max(0., .5 - abs(e)) * c * r.w * smoothstep(0., .9, h); }      // quien pasa rozando la aparta
    transformed.z += dz; transformed.y += dz * dz * .3; vTela = vec3(position.x + 8.5, position.y, uv.x); }`;
const sab = () => {
  const m = new THREE.MeshStandardMaterial({ name: 'v_sabana', color: 0xffffff, roughness: .92, metalness: 0, side: THREE.DoubleSide });
  m.userData.op = { clave: 'sabana', u: { uRoce: ROCE }, cabeza: 'varying vec3 vTela; float sr(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 k = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1, 0), vec2(12.99, 78.23)), dot(i + vec2(0, 1), vec2(12.99, 78.23)), dot(i + 1., vec2(12.99, 78.23)))) * 43758.5); return mix(mix(k.x, k.y, f.x), mix(k.z, k.w, f.x), f.y); }', toque: s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uRoce[3]; uniform float uT; varying vec3 vTela;').replace('#include <begin_vertex>', '#include <begin_vertex>' + SAB_V);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      { float a = sr(vTela.xy * vec2(3., 1.6)) * .6 + sr(vTela.xy * 9.) * .4, arr = sr(vTela.xy * vec2(26., 4.)) * .6 + sr(vTela.xy * vec2(60., 9.)) * .4; vec3 c = mix(vec3(.672, .651, .578), vec3(.485, .474, .413), smoothstep(.35, .75, a)); c = mix(c, vec3(.258, .235, .162), smoothstep(.75, .4, vTela.y) * smoothstep(.45, .7, a) * .4); c *= (.86 + .26 * arr) * .66;
        c = mix(c, c * .62, smoothstep(.009, .003, abs(vTela.y - .545)) * .7); diffuseColor.rgb = vTela.z < .4 ? c : vTela.z < .6 ? vec3(.2, .12, .055) : vec3(.02, .019, .018); }`)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', `float dN = dot( geometryNormal, directLight.direction ), dotNL = dN > 0. ? dN : -dN * ${PASA};`).replace('reflectedLight.directSpecular += irradiance * BRDF', 'if (dN > 0.) reflectedLight.directSpecular += irradiance * BRDF'))
      .replace('#include <shadowmap_pars_fragment>', SUAVE)      // la luz viva que le da por detrás también se ve, y con ella la sombra de quien se cruza
      .replace('base = base * .3 + vDorso;', `base = max(gl_FrontFacing ? vLuzV + ${PASA} * vDorso : vDorso + ${PASA} * vLuzV, vec3(0.));`);
  } }; return m;
};
const VID = {}; export function cristal(n) { n = n.split('.')[0]; return n === 'v_cristal' ? VID.a ||= vid() : n === 'v_sabana' ? VID.s ||= sab() : null; }
export const opPagina = g => g === suelo ? { clave: 'cuartel_suelo', toque: s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifndef REFLEJO\n roughnessFactor = max(roughnessFactor, .42);\n#endif'); } } : null;

export async function cargar({ R }) { const T = new THREE.TextureLoader(), t = await Promise.all(['cielo', 'ventanilla_mano', 'ventanilla_sola'].map(n => T.loadAsync(R + n + '.webp').catch(() => null))); for (const x of t) if (x) { x.colorSpace = THREE.NoColorSpace; } if (t[0]) { t[0].wrapS = THREE.RepeatWrapping; t[0].generateMipmaps = false; t[0].minFilter = THREE.LinearFilter; } return { cielo: t[0], mano: t[1], sola: t[2] }; }

// ---- la corneta, calculada: armónicos de metal pasados por un altavoz de chapa. Los tres toques son propios
const TOQUES = {
  formacion: [[4, .16], [4, .16], [6, .5], [5, .16], [6, .16], [4, .5], [3, .18], [4, .18], [5, .18], [6, 1.05]],
  fagina: [[3, .13], [4, .13], [5, .3], [4, .13], [5, .13], [6, .3], [5, .13], [4, .13], [5, .13], [3, .42], [0, .1], [4, .13], [5, .13], [6, .3], [5, .13], [4, .7]],
  silencio: [[4, 1.05], [3, .55], [4, 1.6], [0, .25], [5, .9], [4, .5], [3, 2.7]]
}, ORDEN = ['formacion', 'fagina', 'silencio'], dura = n => TOQUES[n].reduce((a, q) => a + q[1], 0);
function corneta(ctx, n) {
  const sr = ctx.sampleRate, b = ctx.createBuffer(1, (dura(n) + .5) * sr | 0, sr), a = b.getChannelData(0); let t0 = 0, sem = 7; const az = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
  for (const [k, d] of TOQUES[n]) {
    const i0 = t0 * sr | 0, N = Math.min(a.length - i0, (d + .07) * sr | 0), f = 116.54 * k * (1 + (az() - .5) * .006); t0 += d; if (!k) continue; const fase = new Float32Array(11); let ph = az();
    for (let i = 0; i < N; i++) { const t = i / sr, e = Math.min(1, t / .035) * (t > d - .02 ? Math.exp(-(t - d + .02) / .028) : 1) * (.82 + .18 * Math.exp(-t / .12)), g = f * (1 - .035 * Math.exp(-t / .018) + .0045 * Math.sin(t * 33) * C((t - .3) / .4, 0, 1)); ph += g / sr; let s = 0; const br = .62 - .3 * e; for (let h = 1; h <= 11; h++) { if (g * h > 7000) break; s += Math.exp(-(h - 1) * br) * Math.sin(6.28318 * ph * h + fase[h - 1]); } a[i0 + i] += Math.tanh(s * .9 * e) * .5 + (Math.random() - .5) * .012 * e; }
  } return b;
}

/** la mesa de las bandejas salió de Blender delante de la puerta del comedor: se arrima a la pared, con su choque, sin volver a hornear */
function arrima(nave, cols, mov, dx) {
  const zona = new THREE.Box3(new V3(6.52, -.01, 8.07), new V3(7.48, .93, 8.88)), v = new V3(), inv = new M4(); nave.updateMatrixWorld(true);
  nave.traverse(m => { if (!m.isMesh) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingBox.clone().applyMatrix4(m.matrixWorld).intersectsBox(zona)) return;
    const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, va = new Set(); for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); if (t.every(j => zona.containsPoint(v.fromBufferAttribute(p, j).applyMatrix4(m.matrixWorld)))) t.forEach(j => va.add(j)); }
    if (!va.size) return; const q = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) v.fromBufferAttribute(p, j).toArray(q, j * 3);      // venían comprimidas en su rango: ahora en coma flotante
    inv.copy(m.matrixWorld).invert(); for (const j of va) { v.fromBufferAttribute(p, j).applyMatrix4(m.matrixWorld); v.x += dx; v.applyMatrix4(inv).toArray(q, j * 3); } g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); });
  for (const c of new Set(cols)) if (c.n === 'mesa de bandejas') { c.min[0] += dx; c.max[0] += dx; } if (mov.bandeja) mov.bandeja.position.x += dx;
}

/** las lámparas que el último no apagó en los barracones 1 y 3: desde la puerta hacia dentro, lo justo para ver las literas. Entran antes de compilar */
function pilotos(scene) {
  for (const x of [-9.9, 4.1]) {
    const l = new THREE.SpotLight(0xffb870, 3.4, 8, 1.2, .95, 1.6); l.position.set(x - 1.6, 2.6, -8.05); l.target.position.set(x - 2.3, .3, -11.4); scene.add(l, l.target);
    const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, .8) })); b.position.set(x - 1.6, 2.62, -7.9); b.raycast = () => {}; b.userData.sinAO = true; scene.add(b);
  }
}

/** un R-7 en piezas que anda sin resbalar: el pie que apoya no se mueve. No pelea; eso es de combate */
class Bot {
  constructor(p, scene, n) {
    this.n = n; const g = this.g = new THREE.Group(), J = this.J = {}; scene.add(g); const pon = (k, padre, de) => { const o = new THREE.Group(), c = p.de[k], q = p.de[de] || [0, 0, 0]; o.position.set(c[0] - q[0], c[2] - q[2], -(c[1] - q[1])); if (p.malla[k]) o.add(...p.malla[k].map(m => { const w = new THREE.Mesh(m.geometry, m.material); w.castShadow = w.receiveShadow = true; return w; })); padre.add(o); return J[k] = o; };
    const cu = pon('bot_tronco', g); pon('r7_cabeza', cu, 'bot_tronco'); pon('bot_brazo', cu, 'bot_tronco'); for (const s of 'DI') pon('bot_pierna' + s, pon('bot_muslo' + s, cu, 'bot_tronco'), 'bot_muslo' + s);
    this.L1 = Math.abs(J.bot_piernaD.position.y); this.H = p.de.bot_musloD[2]; this.L2 = this.H - this.L1 - .005; this.fase = 0; this.v = 0; this.brazo = 0; this.brazoObj = 0; this.miraY = this.miraX = 0; this.ruta = []; this.yaw = 0; this.yawObj = null; this.espera = 0; this.col = { min: [0, 0, 0], max: [0, 1.75, 0] }; this.quieto = false;
  }
  pon(x, z, yaw) { this.g.position.set(x, 0, z); this.yaw = yaw; this.yawObj = null; this.ruta = []; this.v = 0; this.posa(0); return this; }
  ir(...r) { this.ruta = r; this.yawObj = null; }
  get llega() { return !this.ruta.length; }
  paso(dt) {
    const P = this.g.position; let v = 0; if (this.ruta.length && !this.quieto) { const [x, z] = this.ruta[0], a = x - P.x, b = z - P.z, d = Math.hypot(a, b); if (d < .06) this.ruta.shift(); else { const o = Math.atan2(a, b), e = ang(o - this.yaw); this.yaw += C(e, -2.1 * dt, 2.1 * dt); v = Math.abs(e) < .7 ? Math.min(.62, d * 2 + .1) : 0; } } else if (this.yawObj !== null && !this.quieto) { const e = ang(this.yawObj - this.yaw); this.yaw += C(e, -1.6 * dt, 1.6 * dt); this.gira = Math.abs(e) > .05; }
    this.v = amor(this.v, v, 7, dt); P.x += Math.sin(this.yaw) * this.v * dt; P.z += Math.cos(this.yaw) * this.v * dt; const S = .52; this.fase = (this.fase + dt * (this.v > .03 ? this.v * .6 / S : this.gira ? .5 : 0)) % 1; this.gira = false; this.brazo = amor(this.brazo, this.brazoObj, 5, dt); this.J.r7_cabeza.rotation.set(amor(this.J.r7_cabeza.rotation.x, this.miraX, 4, dt), amor(this.J.r7_cabeza.rotation.y, this.miraY, 3.4, dt), 0); this.posa(C(this.v / .5, 0, 1));
    this.col.min = [P.x - .3, 0, P.z - .3]; this.col.max = [P.x + .3, 1.75, P.z + .3];
  }
  posa(k) {
    const { L1, L2, H, J } = this, S = .52 * k; J.bot_tronco.position.y = -.018 - .014 * k * Math.cos(this.fase * 4 * Math.PI); J.bot_tronco.rotation.z = .022 * k * Math.sin(this.fase * 2 * Math.PI); J.bot_tronco.rotation.x = .035 * k; J.bot_brazo.rotation.x = -this.brazo + .25 * k * Math.sin(this.fase * 2 * Math.PI) * (1 - this.brazo);
    for (const [s, o] of [['D', 0], ['I', .5]]) { const p = (this.fase + o) % 1; let z, y = 0; if (p < .6) z = S * (.5 - p / .6); else { const q = (p - .6) / .4; z = S * (-.5 + q * q * (3 - 2 * q)); y = .1 * k * Math.sin(q * Math.PI); } const h = H + J.bot_tronco.position.y - y, d = Math.min(L1 + L2 - .002, Math.hypot(z, h)), ro = Math.PI - Math.acos(C((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), m = Math.atan2(z, h) + Math.acos(C((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)); J['bot_muslo' + s].rotation.x = -m; J['bot_pierna' + s].rotation.x = ro; }
    this.g.rotation.y = this.yaw;
  }
}

// ---- luces por toque. Lo cálido, la barraca que nadie apagó y el candil no obedecen a la corneta
const NIVEL = { formacion: { formacion: 1, comedor: 1, hangar: 1, verja: 1 }, fagina: { formacion: .28, comedor: 1.7, hangar: 1, verja: 1 }, silencio: { formacion: 0, comedor: 0, hangar: 0, verja: 0 } }, TARDA = { verja: .1, comedor: .45, hangar: .8, formacion: 1.25 }, K_VENT = 7.75;

export function crear({ G, nave, scene, renderer, info, luz, salas, mov, J, E, cam, copias, alta, vestir, previo, SO, aviso }) {
  const fuera = [], Q = new URLSearchParams(location.search), sala = n => salas.find(s => s.n === n), vis = m => { m.userData.sinAO = true; m.raycast = () => {}; return m; };
  if (previo.cielo) {
    const { k, abajo } = info.cielo, b = vis(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: previo.cielo }, k: { value: k } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `varying vec3 d; uniform sampler2D t; uniform float k; void main(){ vec3 n = normalize(d); float v = .5 + asin(clamp(n.y, -1., 1.)) / 3.14159265; vec2 u = vec2(.5 + atan(n.x, -n.z) / 6.2831853, clamp((v - ${abajo.toFixed(4)}) / ${(1 - abajo).toFixed(4)}, .002, .998)); gl_FragColor = vec4(pow(textureGrad(t, u, vec2(0.), vec2(0.)).rgb, vec3(2.4)) * k, 1.); }` })));
    b.frustumCulled = false; b.renderOrder = -10; scene.add(b); fuera.push(b);
  }
  arrima(nave, [...J.cols, ...info.cols], mov, -1.3); pilotos(scene);
  // ---- bombillas, tubos y focos: cada uno brilla lo que su grupo
  const FUERZA = { v_tubo_f: [5.5, 7, 6.4], v_foco_f: [12, 14, 13.5], v_halo: [12, 9, 5.4], v_bomb_c: [13, 7.5, 3.4], v_lupa_l: [0, 0, 0] }, gs = [...new Set(info.lamparas.map(l => l.tramo))].filter(g => g !== 'luna'), uN = { value: gs.map(() => 1) }, lp = info.lamparas.filter(l => l.tramo !== 'luna').map(l => [new V3(l.pos[0], l.pos[2], -l.pos[1]), gs.indexOf(l.tramo)]);
  for (const m of nave.children) if (m.userData.grupo === 'brillos') {
    const p = m.geometry.attributes.position, a = new Float32Array(p.count), v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let d0 = 1e9; for (const [q, k] of lp) { const d = q.distanceToSquared(v); if (d < d0) { d0 = d; a[i] = k; } } } m.geometry.setAttribute('aDe', new THREE.BufferAttribute(a, 1)); const n = m.material.name.split('.')[0]; vis(m); m.castShadow = false;
    m.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { n: uN, c: { value: new V3(...(FUERZA[n] || [1, 1, 1])) } }, vertexShader: `attribute float aDe; uniform float n[${gs.length}]; varying float k; void main(){ k = n[int(aDe + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: 'varying float k; uniform vec3 c; void main(){ gl_FragColor = vec4(c * k + .012, 1.); }' });
  } else if (m.userData.grupo === 'sabanas') { m.userData.sinAO = false; m.renderOrder = 0; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; }
  // ---- la ventanilla: el vaho, la mano y su sombra vienen en foto; el juego solo decide cuánto alumbra
  const uV = { t: { value: previo.mano }, k: { value: 1 } }; if (previo.mano) { const m = vis(new THREE.Mesh(new THREE.PlaneGeometry(1.1, .765).rotateY(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uV, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(pow(texture2D(t, u).rgb, vec3(2.4)) * k, 1.); }' }))); m.position.set(8.826, 1.6075, 4); scene.add(m); }
  const kV = (info.ventanilla || 1) * K_VENT;

  // ---- LÁZARO, encima
  marca(renderer).then(K => { const o = K.malla((info.duenos || []).map((c, i) => ({ n: c.n, p: c.p.map((v, j) => v + c.hacia[j] * .004), hacia: c.hacia, ancho: c.ancho, gasto: [.06, .22, .12][i] ?? .1 })), m => vestir(m, 'aire', { sala: sala('patio'), clave: 'marca' })); o.material.envMap = sala('patio').env || null; scene.add(o); }).catch(e => console.warn('sin marca', String(e).slice(0, 120)));

  // ---- las doce, y los dos que andan
  const cab = copias.r7_cabeza || [], fila = cab.flatMap(q => q.userData.lista.map((c, i) => ({ q, i, x: c.m[12], z: c.m[14], m: new M4().fromArray(c.m), y: 0, p: 0, yo: 0, po: 0, t: 0 }))), ojos = new Set(cab.map(q => q.material)), tmp = new M4(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  for (const q of [...cab, ...(copias.r7_cuerpo || [])]) { q.castShadow = true; q.frustumCulled = false; } for (const q of cab) q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const limpio = m => { const u = m.userData; m.userData = {}; const q = m.clone(); m.userData = u; return q; }, aire = (l, cl) => l.map(m => ({ geometry: m.geometry, material: vestir(limpio(m.material), 'aire', { sala: sala('patio'), clave: cl }) })), hijas = o => { const l = []; o?.traverse(m => m.isMesh && l.push(m)); return l; }, pz = info.mueve?.piezas || {}, malla = {};
  for (const k in pz) if (k.startsWith('bot')) { malla[k] = aire(hijas(mov[k]), 'bot'); mov[k]?.removeFromParent(); delete mov[k]; } if (cab[0]) malla.r7_cabeza = aire([cab[0]], 'bot'); for (const m of malla.r7_cabeza || []) ojos.add(m.material);
  for (const m of ojos) if (m.emissiveMap) m.emissive.set(0xffffff); const hay = !!malla.bot_tronco, M43 = hay && new Bot({ de: pz, malla }, scene, 'M43'), M45 = hay && new Bot({ de: pz, malla }, scene, 'M45'); if (hay) { M43.pon(-9.5, -2.45, Math.PI); M45.pon(5.15, -2.55, -Math.PI / 2); }

  // ---- lo que se abre: la verja ya lo está; la reja del hangar, con E
  const caja = (x0, x1, z0, z1, h = 2.4, y0 = 0) => { const c = { min: [x0, y0, z0], max: [x1, h, z1], mat: 'metal' }; J.cols.push(c); info.cols.push(c); return c; }, RJ = { on: false, k: 0, col: caja(5.3, 5.95, -7, -1.4) };
  if (mov.verja_norte) mov.verja_norte.rotation.y = 84 * G_; caja(-15.4, -13.1, -2.34, -2.06); caja(-15.45, -15.35, .04, 2.34); caja(-31, -30.6, -9, 9); caja(-31, -15.4, -9.2, -9); caja(-31, -15.4, 9, 9.2); for (const x of [-17.6, -22.6]) for (const z of [-4.3, 4.6]) caja(x - .2, x + .2, z - .2, z + .2);
  { const i = J.cols.findIndex(c => c.n === 'ORION 4'); if (i >= 0) J.cols.splice(i, 1); caja(8.05, 15.14, -6.95, -5.72); caja(8.05, 15.14, -2.98, -1.75); caja(12.6, 15.14, -6, -2.7); }      // por la rampa se sube; dentro se llega hasta los asientos
  for (const h of fila) caja(h.x - .27, h.x + .27, h.z - .22, h.z + .22, 1.9);
  if (hay) for (const b of [M43, M45]) J.cols.push(b.col);
  const pisar = (x, z) => { const d = Math.abs(z + 4.35); return d < 1.45 && x > 6.05 ? x < 8.1 ? C((x - 6.05) / 2.05, 0, 1) * 1.0 : x < 12.7 ? 1.0 : 0 : 0; }, casa = {}; for (const k of ['reja_norte', 'reja_sur', 'barrera', 'bandera']) if (mov[k]) casa[k] = mov[k].position.clone();
  const reja = (on, ya) => { RJ.on = on; if (ya) RJ.k = +on; const p = new V3(5.9, 2, -4.35); if (!ya) SO.son('m_chirrido', { v: .5, p, r: .7 }); };

  // ---- los toques
  const S = { est: 'formacion', t: 99, osc: 1, obj: { ...NIVEL.formacion }, cola: [], son: {} }, boc = (info.puntos_uso || []).filter(p => p.n.startsWith('altavoz')).map(p => ({ n: +p.n.split('_')[1], p: p.pos })); let toca = [];
  const suena = n => { const c = SO.ctx?.(); if (!c) return; const b = S.son[n] ||= corneta(c, n), T = c.currentTime + .05; for (const q of toca) { try { q.stop(); } catch { /* ya calló */ } } toca = []; const m = c.createGain(), a = c.createBiquadFilter(), g = c.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 420; g.type = 'peaking'; g.frequency.value = 1700; g.gain.value = 7; g.Q.value = 1.1; m.gain.value = .5; a.connect(g).connect(m);
    const s = c.createBufferSource(); s.buffer = b; s.connect(a); s.start(T); toca.push(s); for (const { n: i, p } of boc) { const d = c.createDelay(1), q = c.createPanner(), v = c.createGain(); q.panningModel = 'equalpower'; q.distanceModel = 'inverse'; q.refDistance = 4.5; q.rolloffFactor = 1.1; q.positionX.value = p[0]; q.positionY.value = p[1]; q.positionZ.value = p[2]; d.delayTime.value = i * .07; v.gain.value = .55; m.connect(d).connect(v).connect(q).connect(SO.bus()); }
    const e = c.createDelay(2), l = c.createBiquadFilter(), v = c.createGain(); e.delayTime.value = .78; l.type = 'lowpass'; l.frequency.value = 1100; v.gain.value = .09; m.connect(e).connect(l).connect(v).connect(SO.bus()); };      // y el monte lo devuelve
  const toque = (n, ya) => {
    if (!TOQUES[n]) return; S.est = n; S.t = 0; const N = NIVEL[n], en = ya ? 0 : n === 'silencio' ? dura(n) - 1.2 : .5; S.cola = Object.keys(N).map(g => ({ g, v: N[g], t: ya ? 0 : en + TARDA[g] })); if (!ya) suena(n); else { for (const q of S.cola) luz.poner(q.g, q.v); S.cola = []; }
    S.mira = { n, t: ya ? 0 : n === 'silencio' ? en : .7 }; if (hay && !G.vista) { if (n === 'fagina') M45.ir([2.0, -1.2], [1.6, 4.1], [2.2, 4.75], [5.6, 4.85], [6.9, 6.9]); else if (n === 'formacion') M45.ir(...(M45.g.position.z > 0 ? [[5.6, 4.85], [2.2, 4.75], [1.6, 4.1], [2.0, -1.2]] : []), [5.05, -2.55]); }
  };
  const mirar = n => { fila.forEach((h, i) => { h.t = .05 + (i % 5) * .07 + Math.random() * .12; h.yo = n === 'fagina' ? Math.atan2(7 - h.x, 7.6 - h.z) : 0; h.po = n === 'silencio' ? .42 : n === 'fagina' ? .06 : 0; }); if (hay) { M43.miraX = n === 'silencio' ? .4 : 0; } };
  // el que cuenta: plaza a plaza con el dedo hasta el hueco, y vuelta a empezar
  let MI = null; const cu = { i: 0, t: 0, f: 'va' }, PL = i => -9.5 + i, cuenta = dt => { const b = M43; if (cu.f === 'fin') { b.brazoObj = 0; b.miraX = b.miraY = 0; return; } b.quieto = S.est === 'silencio' && S.t > 5; if (b.quieto) { b.brazoObj = 0; return; } if (S.est === 'fagina') { b.brazoObj = 0; b.yawObj = Math.atan2(7 - b.g.position.x, 7.6 - b.g.position.z); b.ruta = []; cu.f = 'va'; return; }
    if (cu.f === 'va') { b.ir([PL(cu.i), -2.45]); cu.f = 'anda'; b.brazoObj = cu.i ? .75 : 0; } else if (cu.f === 'anda') { if (b.llega) { b.yawObj = Math.PI; cu.t = cu.i === 7 ? 3.4 : 1.15; cu.f = 'senala'; } } else { b.brazoObj = 1.36; cu.t -= dt; if (cu.i === 7) { b.miraY = cu.t < 2.2 && cu.t > 1.1 ? .5 : cu.t <= 1.1 ? -.5 : 0; b.miraX = .25; } if (cu.t < 1.3 && cu.i === 7 && MI?.cuenta()) { cu.f = 'fin'; return; } if (cu.t <= 0) { b.miraY = b.miraX = 0; cu.i = cu.i === 7 ? 0 : cu.i + 1; cu.f = 'va'; b.yawObj = null; } } };

  // la luz del Farolero entra apagada antes de compilar; cuando llega el de verdad, ocupa su sitio y no hay que compilar otra vez
  const hueco = new THREE.PointLight(0xffc87a, 0, 15, 2); if (alta) { hueco.castShadow = true; hueco.shadow.mapSize.set(512, 512); } scene.add(hueco); let F44 = null, tF = 0, nv = null; const fuerzaF = 5;
  const traeNave = async () => { try { const [{ montaNave }, g] = await Promise.all([import('./espacio_nave.js'), (async () => { const k = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer), g = await new GLTFLoader().setKTX2Loader(k).setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/espacio/nave.glb'); return g.scene; })()]), P = montaNave(g); if (!P) return; const den = new Set(P.dentro), ya = new Map(), H = sala('hangar'); P.rampa.rotation.x = P.rampaL.rotation.x = 26.5 * G_; for (const m of P.dentro) m.lightMapIntensity *= 1.7;
      P.g.traverse(m => { if (!m.isMesh || den.has(m.material) || m.name === 'marca' || !m.material.isMeshStandardMaterial) return; if (!ya.has(m.material)) { const q = vestir(limpio(m.material), 'aire', { sala: H, clave: 'orion' }); q.envMap = H.env; ya.set(m.material, q); } m.material = ya.get(m.material); }); P.g.traverse(m => { if (m.isMesh) m.receiveShadow = m.castShadow = false; });
      P.g.position.set(12.4, 2.02, -4.35); P.g.rotation.y = -Math.PI / 2; P.g.visible = false; scene.add(P.g); P.g.updateMatrixWorld(true); P.g.visible = true; await renderer.compileAsync(P.g, cam, scene); nv = P; if (!MI) G.nave4 = P; } catch (e) { console.warn('sin la ORION 4', String(e).slice(0, 200)); } };

  const PV = new V3(8.8, 1.55, 4), PR = new V3(5.9, 1.4, -4.35), ojo = new V3(), dir = new V3(), h = new V3(), cerca = (p, r) => { cam.getWorldPosition(ojo); h.copy(p).sub(ojo); const d = h.length(); return d < r && h.dot(dir.set(0, 0, -1).applyQuaternion(cam.quaternion)) / d > .72; }, sig = () => ORDEN[(ORDEN.indexOf(S.est) + 1) % 3], NOM = { formacion: 'formación', fagina: 'fagina', silencio: 'silencio' }; let uso = null, polvo = 0;
  luz.poner('luna', .62); luz.poner('cielo', .5);      // de noche, lo que no tiene lámpara se queda a oscuras
  mirar('formacion'); if (TOQUES[Q.get('toque')]) { toque(Q.get('toque'), true); } if (Q.has('reja')) reja(true, true);
  if (Q.get('sitio') === 'cuartel' && hay) MI = mision({ G, J, E, cam, SO, aviso, M43, M45, S, RJ, cu, toque, reja, inicio, nave: () => nv }), vivir({ X: MI.X, scene, salas, vestir, mov, oye: MI.oye, J });      // dentro de la partida hay algo que hacer
  return {
    mision: MI, get rejaAbierta() { return RJ.on; }, toque, reja, fila, M43, M45, ocultarEspejo: fuera, pisar, get est() { return S.est; }, get negro() { return S.osc * (MI?.negro ?? 1); }, get farolero() { return F44; }, nivelNave: () => nv,
    /** antes de dar paso: el Farolero en su sitio. La nave llega después, sin tirones */
    async alojados() { F44 = await G.alojar('farolero', { p: [-6.3, 2.95, -2.1], yaw: 200 * G_, luz: fuerzaF, sombra: alta ? 1024 : 0 }); hueco.removeFromParent(); G.naveLista = traeNave(); },
    vista(n, v) {      // el momento de cada plano de Blender
      if (!hay) return; const g = (b, x, y, r) => b.pon(x, -y, r * G_); if (n === '03') g(M43, -.75, -3.95, 20); else if (n === '04') g(M43, -9.5, 3.1, 180); else g(M43, -4.45, 2.4, 146); M43.brazoObj = M43.brazo = n === '03' ? .2 : 1.36; if (n === '05') g(M45, 5.1, 7.5, -100); else g(M45, 5.15, 2.55, -90); reja(n === '05', true);
      if (F44) { const p = n === '03' ? [-.45, 2.75, 2] : n === '04' ? [-11, 2.75, -2.4] : [-6.3, 2.95, -2.1]; F44.parar?.(); F44.P.set(...p); F44.altoObj = p[1]; F44.V.set(0, 0, 0); F44.fuerza = n === '03' ? 11 : fuerzaF; } void v;
    },
    accion() { if (MI) return MI.accion(); uso = cerca(PV, 2.1) ? { id: 'toque', texto: 'Pedir el toque de ' + NOM[sig()] } : cerca(PR, 3.2) ? { id: 'reja', texto: RJ.on ? 'Cerrar la reja' : 'Abrir la reja' } : null; return uso; },
    paso(dt, simular, t) {
      S.t += dt; S.osc = 1 - .5 * C((7.4 - J.pos.x) / 2, 0, 1) * (1 - C((luz.nivel.formacion ?? 1) / .28, 0, 1)); MI?.paso(dt, simular && (G.jugando || !!G.mando)); if (simular && !MI) { if (E.nuevo.otro) toque(sig()); if (uso && E.nuevo.usar) uso.id === 'toque' ? toque(sig()) : reja(!RJ.on); }
      for (const q of S.cola) if ((q.t -= dt) <= 0) { luz.poner(q.g, q.v); if (q.g === 'formacion') SO.foco?.(new V3(-7, 6.6, 1.8)); } S.cola = S.cola.filter(q => q.t > 0); if (S.mira && (S.mira.t -= dt) <= 0) { mirar(S.mira.n); S.mira = null; }
      gs.forEach((g, i) => { uN.value[i] = luz.nivel[g] ?? 1; }); uV.k.value = kV * (luz.nivel.ventanilla ?? 1); const oj = (S.est === 'silencio' && S.t > 5 ? 3.5 : 9) * (1 + .06 * Math.sin(t * 7)); for (const m of ojos) m.emissiveIntensity = oj;
      let toco = false; for (const f of fila) { if ((f.t -= dt) > 0) continue; const y = amor(f.y, f.yo, 5, dt), p = amor(f.p, f.po, 4, dt); if (Math.abs(y - f.yo) + Math.abs(p - f.po) + Math.abs(y - f.y) < 1e-4) continue; f.y = y; f.p = p; f.q.setMatrixAt(f.i, tmp.makeRotationFromEuler(eu.set(p, y, 0)).premultiply(f.m)); toco = true; } if (toco) for (const q of cab) q.instanceMatrix.needsUpdate = true;
      if (hay) { if (!G.vista && !G.manda) cuenta(dt); M45.quieto = S.est === 'silencio' && S.t > 5; M43.paso(dt); M45.paso(dt); if (M45.llega && S.est === 'formacion' && !G.vista && !MI?.mirando && (!MI || M45.g.position.x > 4.5 && M45.g.position.z > -3)) M45.yawObj = -Math.PI / 2; }
      // el Farolero le alumbra el suelo al que cuenta, dos metros por delante
      if (F44 && hay && !G.vista && !G.manda && (tF -= dt) <= 0) { tF = 1.2; h.set(C(M43.g.position.x + 1.7, -12, 3), 2.9, -1.9); if (h.distanceTo(F44.P) > .6) F44.ir(h, .9); F44.mira = null; }
      RJ.k = amor(RJ.k, +RJ.on, 2.2, dt); if (casa.reja_norte) mov.reja_norte.position.z = casa.reja_norte.z - 2.65 * RJ.k; if (casa.reja_sur) mov.reja_sur.position.z = casa.reja_sur.z + 2.65 * RJ.k; if (mov.barrera) mov.barrera.rotation.x = 80 * G_ * RJ.k; RJ.col.max[1] = RJ.k > .8 ? 0 : 2.4; if (mov.bandera) mov.bandera.rotation.y = .06 * Math.sin(t * .7);
      const r = ROCE.value; r[0].set(J.pos.x, 0, J.pos.z, G.vista ? 0 : 1); if (hay) { r[1].set(M43.g.position.x, 0, M43.g.position.z, 1); r[2].set(M45.g.position.x, 0, M45.g.position.z, 1); }
      if (nv) { cam.getWorldPosition(ojo); const l = ojo.distanceTo(PR) > 24; nv.cerca.visible = !l; nv.lejos.visible = l; } void polvo; void aviso;
    }
  };
}
