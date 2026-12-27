// Lo que solo hace la calle: cielo, polvo o lluvia, cristales, óxido de los caídos, pilotos que respiran y los sitios que se pueden registrar.
import { MOVIL, LIGERO } from './movil.js';
import * as THREE from 'three';
import { vivir } from './calle_viva.js';
import { bolsa } from './bolsa.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp;
export const titulo = 'La calle', texto = 'Aquí vivía gente. Todavía se nota de quién es cada cosa.', nota = '', principal = 'centro', suelo = 'suelo', estados = ['c'], lejos = 220;
// En la calle se lleva el arma: la partida abre la dirección sin decirlo, así que se dice aquí, antes de que lugar.js la lea. &pelea=no para pasear sin nadie rondando
export const peleas = { ronda: () => import('./calle_ronda.js') };
if (typeof location !== 'undefined') { const q = new URLSearchParams(location.search); if (q.get('lugar') === 'calle' && !q.has('pelea')) { q.set('pelea', 'ronda'); history.replaceState(history.state, '', '?' + q); } }
export const inicio = { p: [-13.7, 0, 1], yaw: -Math.PI / 2 }, menu = { de: [-16.9, 1.75, .6], a: [9, 1, 1.6], lente: 18.5 }, brillo = { strength: .05, radius: .5, threshold: 2.2 };
export const bruma = { densidad: .0075, color: [.95, .97, 1], luz: .75, largo: 57, techo: 12.7 };
export const exposicion = .84;
/** lo que todavía arde: el motor del coche volcado, sin llama ya, y algo grande al otro lado del monte */
export function humos(H) { H.humo(new V3(.3, 1.05, -1.15), { tipo: 'fino', tam: 1.5, color: 0x8f8a82, vel: .42, viento: new V3(.1, 0, .05), k: .8 }); H.humo(new V3(96, 17, -26), { tipo: 'denso', tam: 9, color: 0x3a3531, vel: 3.4, viento: new V3(1.3, 0, -.6), k: .7 }); }
export const brilla = {}, grupoDe = () => '', tapan = ['muros', 'propio', 'detalle', 'caidos'], unaPasada = true, sombraViva = { alcance: 6.5, ritmo: 2 }, grano = .12, sinEspejo = [], trocear = 6, agua = { a: -.05, b: -.03, c: -.058 };
const RUIDO = 'float az(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(az(i), az(i + vec3(1, 0, 0)), f.x), mix(az(i + vec3(0, 1, 0)), az(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(az(i + vec3(0, 0, 1)), az(i + vec3(1, 0, 1)), f.x), mix(az(i + vec3(0, 1, 1)), az(i + vec3(1, 1, 1)), f.x), f.y), f.z); }';
/** vidrio fino con su mugre, el de calle.py: tapa un 45 % y encima lleva polvo a manchas. Lo de detrás se horneó sin cristal, así que se descuenta dos veces: la luz al entrar y la vista al mirar. El de Hank lleva años sin que nadie lo limpie */
const sale = (n, rug) => { const m = new THREE.MeshStandardMaterial({ name: n, color: 0xffffff, roughness: rug, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.userData.op = { clave: n, cabeza: RUIDO, toque: s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '{ vec3 q = vMundo * 3.; float w = .5, n = 0.; for (int i = 0; i < 5; i++) { n += w * vn(q); q = q * 2.03 + 3.7; w *= .5; } n /= .97; float hk = step(3.4, vMundo.x) * step(vMundo.x, 10.6) * step(abs(vMundo.z + 5.6), .7), ch = vn(vMundo * vec3(26., 1.1, 26.)); float d = mix(.36, .62, hk) * clamp((n + hk * (ch - .5) * .3 - mix(.35, .22, hk)) / .4, 0., 1.), a = 1. - mix(.4, .3, hk) * (1. - d); diffuseColor = vec4(mix(vec3(.2, .19, .17), vec3(.085, .077, .066), hk) * d / a, a); }'); } }; return m; };
const VID = {}; export function cristal(n) { n = n.split('.')[0]; return n === 'v_cristal' ? VID.a ||= sale('cristal', .04) : n === 'v_cristal_roto' ? VID.b ||= sale('cristal_roto', .05) : null; }

// el óxido y el hollín de los caídos: el dibujo es el del R-7; aquí solo envejece
const PIL = { uPil: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 0)) } };       // los pilotos encendidos: dónde y cuánto. Su cerco naranja cabe en una mano, demasiado pequeño para la luz horneada
const cerco = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    for (int i = 0; i < 4; i++) { vec3 q = uPil[i].xyz - vMundo; float e = dot(q, q); if (e < .16) totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .16, .01) * uPil[i].w * max(.35, dot(normalize(q), inverseTransformDirection(normal, viewMatrix))) / (e * 260. + .06) * smoothstep(.16, .05, e); }`); };
const VEJEZ = { r7_chatarra: [.9, .8], r7_medias: [.42, .52], r7_entero: [.12, .065] };      // hollín y óxido, los mismos números que calle.py
export function opMaterial(n, pieza = '') {
  if (/_tapa$/.test(pieza)) return { clave: 'tapa', u: PIL, cabeza: 'uniform vec4 uPil[4];', toque: cerco };
  const k = Object.keys(VEJEZ).find(k => n.startsWith(k)); if (!k) return null; const [ho, ox] = VEJEZ[k].map(v => v.toFixed(3)), frio = k === 'r7_chatarra';
  return { clave: k, u: PIL, cabeza: RUIDO + ' uniform vec4 uPil[4];', toque: s => { cerco(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 q = vMundo * 7.; float w = .5, n = 0.; for (int i = 0; i < 5; i++) { n += w * vn(q); q = q * 2.03 + 3.7; w *= .5; } n /= .97;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0037, .003, .0027), mix(${ho} * .45, ${ho}, clamp((n - .3) / .32, 0., 1.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.147, .032, .008), ${ox} * clamp((n - .46) / .14, 0., 1.)); }`);
    if (frio) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .9;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;'); } };
}

// ---- grano fino: lo que la textura de una calle entera no guarda. Cuatro fotos repetidas (tools/demo/detalle.py) puestas en su sitio con la misma proyección que en Blender, así la junta de cada ladrillo cae donde ya estaba pintada
const GRANOS = { ladrillo: 1.25, yeso: 1.2, cemento: .85, asfalto: 1.45 }, GLSL_GRANO = `
  uniform sampler2D gA, gB; uniform vec4 gK; // metros por repetición y fuerza del relieve de cada una
  void grano(vec3 g, out vec2 u, out vec3 T, out vec3 B){ vec3 a = abs(g); if (a.y > max(a.x, a.z)) { u = g.y > 0. ? vMundo.zx : vec2(-vMundo.z, vMundo.x); T = vec3(0., 0., g.y > 0. ? 1. : -1.); B = vec3(1., 0., 0.); } else { B = vec3(0., 1., 0.); if (a.x > a.z) { u = vec2(g.x < 0. ? vMundo.z : -vMundo.z, vMundo.y); T = vec3(0., 0., g.x < 0. ? 1. : -1.); } else { u = vec2(g.z < 0. ? -vMundo.x : vMundo.x, vMundo.y); T = vec3(g.z < 0. ? -1. : 1., 0., 0.); } } }`;
const PAGINAS = {
  muros: ['ladrillo', 'yeso', 1.3, .5, 'float gM = smoothstep(.25, .75, metalnessFactor); metalnessFactor = 0.;'],
  suelo: ['cemento', 'asfalto', .8, 1., `float gM = step(3.55, abs(vMundo.z)); gF = smoothstep(.16, .5, roughnessFactor);
      if (gM > .5) { vec2 p = vMundo.xz * 5., q = p * 3., w = fwidth(p) + 1e-4, j = abs(fract(p + .5) - .5), k = abs(fract(q + .5) - .5); vec2 a = clamp((.0175 + w * .5 - j) / w, 0., 1.) * min(vec2(1.), .035 / w), b = clamp((.055 + w * 1.5 - k) / (w * 3.), 0., 1.) * min(vec2(1.), .037 / w); float s = 1. - metalnessFactor; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.009, .008, .006), .55 * s * max(b.x, b.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0086, .007, .0052), .9 * s * max(a.x, a.y)); } metalnessFactor = 0.;`],
  propio: ['cemento', 'yeso', .5, .4, 'float gM = .5; gF = smoothstep(.55, .8, roughnessFactor) * (1. - metalnessFactor);']
};
export function opPagina(g, { grano }) {
  const P = PAGINAS[g]; if (!P || !grano) return null; const [a, b, ka, kb, mez] = P;
  return { clave: 'grano_' + g, cabeza: GLSL_GRANO, u: { gA: { value: grano[a] }, gB: { value: grano[b] }, gK: { value: new THREE.Vector4(1 / GRANOS[a], 1 / GRANOS[b], ka, kb) } }, toque: s => { if (g === suelo) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifndef REFLEJO\n roughnessFactor = max(roughnessFactor, .52); // sin espejo, el agua y la brea devolverían el cielo entero\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float gF = 1.; ${mez} vec2 gu; vec3 gT, gN; vec3 gG = inverseTransformDirection(nonPerturbedNormal, viewMatrix); grano(gG, gu, gT, gN); vec3 ga = texture2D(gA, gu * gK.x).rgb, gb = texture2D(gB, gu * gK.y).rgb; ga = vec3(ga.r * 2., (ga.gb - .50196) * gK.z); gb = vec3(gb.r * 2., (gb.gb - .50196) * gK.w); vec3 gd = mix(gb, ga, gM);
      diffuseColor.rgb *= mix(1., gd.r, .85 * gF); normal = normalize(normal - mat3(viewMatrix) * (gT * gd.y + gN * gd.z) * gF * 2.); }`); } };
}
/** de la foto gris (cuánto brilla cada punto respecto a su alrededor) a brillo + pendiente */
async function leerGrano(n) {
  const b = await createImageBitmap(await (await fetch(`assets/lugares/detalle/${n}.webp`)).blob(), { colorSpaceConversion: 'none', imageOrientation: 'flipY' }), w = b.width, c = new OffscreenCanvas(w, w), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, w, w).data, s = new Uint8Array(w * w * 4), v = (i, j) => d[(((j + w) % w) * w + (i + w) % w) * 4];
  for (let j = 0, q = 0; j < w; j++) for (let i = 0; i < w; i++, q += 4) { s[q] = d[q]; s[q + 1] = Math.max(0, Math.min(255, 128 + (v(i + 1, j) - v(i - 1, j)) * .5)); s[q + 2] = Math.max(0, Math.min(255, 128 + (v(i, j + 1) - v(i, j - 1)) * .5)); s[q + 3] = 255; }
  const t = new THREE.DataTexture(s, w, w); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

let mundo = null;
/** lo que hay que tener antes de montar nada: el cielo y el grano */
export async function cargar({ R, info }) { mundo = await fetch('assets/mundo/mundo.json').then(r => r.json()); const ns = Object.keys(GRANOS), gr = Promise.all(ns.map(leerGrano)).then(v => Object.fromEntries(v.map((t, i) => [ns[i], t]))); if (!info.cielo) return { grano: await gr }; const t = await new THREE.TextureLoader().loadAsync(R + 'cielo.webp'); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { cielo: t, grano: await gr }; }

export function crear(ctx) {
  const { G, nave, scene, info, luz, mov, J, cam, alta, previo, aviso, E } = ctx;
  const fuera = [];
  if (previo.cielo) {
    const { k, abajo } = info.cielo, b = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: previo.cielo }, k: { value: k }, uK: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform sampler2D t; uniform float k, uK; void main(){ vec3 n = normalize(d); float v = .5 + asin(clamp(n.y, -1., 1.)) / 3.14159265; vec2 u = vec2(.5 + atan(n.x, -n.z) / 6.2831853, clamp((v - ${abajo.toFixed(4)}) / ${(1 - abajo).toFixed(4)}, .002, .998)); gl_FragColor = vec4(pow(textureGrad(t, u, vec2(0.), vec2(0.)).rgb, vec3(2.4)) * k * uK, 1.); }` }));
    b.frustumCulled = false; b.renderOrder = -10; b.userData.sinAO = true; b.raycast = () => {}; scene.add(b); fuera.push(b);
  }
  // polvo en suspensión: poco, y solo cerca. Sin él el aire de C parece un decorado
  const N = alta ? 260 : 110, p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const polvo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new V3() }, col: { value: new V3() } }, vertexShader: 'uniform float t; uniform vec3 c; varying float a; void main(){ vec3 L = vec3(9., 4., 9.), q = position * L + vec3(t * .22, -t * .05, t * .07) + vec3(0., sin(t * .6 + position.x * 40.) * .12, 0.); q = mod(q - c, L) - L * .5 + c; vec4 v = viewMatrix * vec4(q, 1.); float d = -v.z; a = smoothstep(4.4, 2., d) * smoothstep(.25, .8, d) * (.35 + .65 * fract(position.y * 97.)); gl_Position = projectionMatrix * v; gl_PointSize = clamp(5. / d, 1., 5.); }', fragmentShader: 'varying float a; uniform vec3 col; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(col, a * .5 * smoothstep(.5, .1, r)); }' })); polvo.frustumCulled = false; polvo.userData.sinAO = true; scene.add(polvo); fuera.push(polvo);
  // los pilotos de los que aún se pueden registrar respiran cada dos segundos
  const pil = Object.keys(mov).filter(k => /piloto/.test(k)), bri = pil.map(k => { const l = []; mov[k].traverse(o => { if (o.isMesh) { o.material.emissive.setRGB(1, .1, .005); l.push(o.material); } }); return [k.split('_')[0], l, mov[k]]; }), aire = { rgb: new V3(), dir: new V3(), lum: 0 }, sitios = (info.puntos_uso || []).map(q => ({ ...q, p: new V3(...q.pos) })), ojo = new V3(), dir = new V3(), h = new V3(), caj = new THREE.Box3();
  // el suelo tiene relieve: la calzada baja hacia la rígola y la acera sube. El jugador anda en llano y la vista lo acompaña
  const W = 200, H = 60, X0 = -25, Z0 = -7.5, cel = .25, alt = new Float32Array(W * H).fill(-9); for (const m of nave.children) if (m.userData.grupo === suelo) { const a = m.geometry.attributes.position, ix = m.geometry.index; for (let i = 0; i < ix.count; i += 3) { const [A, B, D] = [0, 1, 2].map(k => { const q = ix.getX(i + k); return [(a.getX(q) - X0) / cel - .5, (a.getZ(q) - Z0) / cel - .5, a.getY(q)]; }), det = (B[1] - D[1]) * (A[0] - D[0]) + (D[0] - B[0]) * (A[1] - D[1]); if (Math.abs(det) < 1e-9) continue; for (let z = Math.max(0, Math.floor(Math.min(A[1], B[1], D[1]))); z <= Math.min(H - 1, Math.max(A[1], B[1], D[1])); z++) for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], D[0]))); x <= Math.min(W - 1, Math.max(A[0], B[0], D[0])); x++) { const u = ((B[1] - D[1]) * (x - D[0]) + (D[0] - B[0]) * (z - D[1])) / det, v = ((D[1] - A[1]) * (x - D[0]) + (A[0] - D[0]) * (z - D[1])) / det; if (u > -.01 && v > -.01 && u + v < 1.01) alt[z * W + x] = Math.max(alt[z * W + x], u * A[2] + v * B[2] + (1 - u - v) * D[2]); } } }
  const pisar = (x, z) => { const i = (x - X0) / cel | 0, j = (z - Z0) / cel | 0, h = i >= 0 && j >= 0 && i < W && j < H ? alt[j * W + i] : -9; return h > -1 ? h : .065; };
  // lo ya terminado (se llamó a la puerta) vuelve a estar por mirar: ha pasado gente
  if (bolsa.lugar('calle').hechos.meta) bolsa.rehaz('calle'); const X = G.explora = vivir(ctx, mundo), yo = {
    alojados: async () => { try { if (MOVIL) { await X.ronda?.(); if (!LIGERO) await X.llega(); } else await Promise.all([X.llega(), X.ronda?.()]); } catch (e) { console.warn('calle sin gente:', e.message); }      // en el teléfono, de uno en uno: a la vez, el pico lo cierra Safari
      await G.renderer.compileAsync(scene, cam); },
    sitios, pisar, ocultarEspejo: [polvo],
    /** el sitio que piden las manos, si lo hay cerca y a la vista. Sin rótulo hasta que tenga texto; la mecánica la pone quien toque: DEMO.propio.sitio() */
    sitio() { cam.getWorldPosition(ojo); dir.set(0, 0, -1).applyQuaternion(cam.quaternion); let m = null, d0 = .9; for (const s of sitios) { h.copy(s.p).sub(ojo); const d = h.length(); if (d > 2.1) continue; const c = h.dot(dir) / d; if (c > d0) { d0 = c; m = s; } } return m; },
    paso(dt, simular, t) {
      X.paso(dt, simular, t); const on = G.vista || t % 2 < .28 ? 1 : .06; bri.forEach(([, , o], i) => { if (i < 4) { caj.setFromObject(o).getCenter(h); PIL.uPil.value[i].set(h.x, h.y, h.z, on * .45); } }); for (const [b, l] of bri) { const v = luz.nivel['piloto_' + b]; for (const m of l) m.emissiveIntensity = on * 40; if (v !== undefined) luz.poner('piloto_' + b, on); }
      cam.getWorldPosition(polvo.material.uniforms.c.value); polvo.material.uniforms.t.value = t; luz.en(polvo.material.uniforms.c.value, aire); polvo.material.uniforms.col.value.copy(aire.rgb).multiplyScalar(1.1);
    }
  };
  X.pegar(yo); const casa = sitios.find(q => q.n === 'puerta de Sarah')?.p || new V3(9, 1.2, 6.4); let llamo = false;
  // la puerta no contesta a quien llega con las manos vacías: el «Llamar» de la partida (o el de aquí) no corre hasta que esté hecho lo que falta
  { const d = Object.getOwnPropertyDescriptor(yo, 'accion'), enPuerta = () => Math.abs(J.pos.x - casa.x) <= 1.1 && casa.z - J.pos.z <= 1.9 && Math.cos(J.yaw) <= -.4; Object.defineProperty(yo, 'accion', { configurable: true, enumerable: true, get: d.get, set: f => d.set(() => { const l = X.faltan(); if (!l.length) { const r = f(); if (r && E.nuevo.usar) X.fin = true; return r; } if (!enPuerta()) return null; if (E.nuevo.usar) { for (const en of [0, .24]) ctx.SO.son('golpeSeco', { v: .6, r: 1.25, en }); X.calla(); X.dice(['No contesta nadie.', `Falta: ${l.join(' · ').toLowerCase()}.`]); } return { texto: 'Llamar' }; }) }); }      // sin partida delante, llamar también contesta
  yo.accion = () => { if (llamo || Math.abs(J.pos.x - casa.x) > 1.1 || casa.z - J.pos.z > 1.9 || Math.cos(J.yaw) > -.4) return null; if (E.nuevo.usar) { llamo = true; for (const en of [0, .24]) ctx.SO.son('golpeSeco', { v: .6, r: 1.25, en }); aviso('Has llamado', 3); } return { texto: 'Llamar' }; };
  return yo;
}
