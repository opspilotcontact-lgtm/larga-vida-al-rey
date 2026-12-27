// La pintura del R-7 cuenta su vida: cinco estados de esmalte, daño que se va notando en la pelea y marcas que le han ido poniendo.
import * as THREE from 'three';
import { movil } from './materiales.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp;
export const ESTADOS = ['servicio', 'gastado', 'quemado', 'repintado', 'abandonado'];
const azar = s => { let a = (s * 7919 + 101) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const suave = t => t * t * (3 - 2 * t);
/** nubes 2D que se repiten cada 256: con ellas se gasta la pintura de las plantillas. Devuelve f(x, y) en 0..1 */
export const nubes = semilla => {
  const n = 256, r = azar(semilla), M = new Float32Array(n * n); for (const [b, w] of [[5, .4], [13, .28], [37, .2], [96, .12]]) { const L = Float32Array.from({ length: b * b }, r); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * b, v = j / n * b, x = u | 0, y = v | 0, fx = suave(u - x), fy = suave(v - y), X = (x + 1) % b, Y = (y + 1) % b, a = L[y * b + x], c = L[Y * b + x]; const p = a + (L[y * b + X] - a) * fx; M[j * n + i] += w * (p + (c + (L[Y * b + X] - c) * fx - p) * fy); } }
  return (x, y) => C((M[(y & 255) * n + (x & 255)] - .5) * 2 + .5, 0, 1);
};

// ---- ruido 3D que se repite: R y G nubes, B celdas (ampollas), A grano. Una lectura cuesta mucho menos que calcularlo por píxel y no centellea de lejos.
let _ruido; export const datosRuido = (n = 64) => {
  const r = azar(312), D = new Uint8Array(n * n * n * 4), capa = b => { const L = Float32Array.from({ length: b * b * b }, r), ejes = Array.from({ length: n }, (_, i) => { const u = (i + .5) / n * b, k = Math.floor(u); return [k % b, (k + 1) % b, suave(u - k)]; }); return (i, j, k) => { const [x0, x1, x] = ejes[i], [y0, y1, y] = ejes[j], [z0, z1, z] = ejes[k], q = (a, c) => { const p = L[(c * b + a) * b + x0]; return p + (L[(c * b + a) * b + x1] - p) * x; }, a = q(y0, z0), c = q(y0, z1), d = a + (q(y1, z0) - a) * y; return d + (c + (q(y1, z1) - c) * y - d) * z; }; };
  const O = [4, 8, 16, 32].map(capa), P = [8, 16, 32].map(capa), nc = 8, cel = Array.from({ length: nc ** 3 }, () => [r(), r(), r()]);
  for (let k = 0, o = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    const a = O[0](i, j, k) * .5 + O[1](i, j, k) * .27 + O[2](i, j, k) * .15 + O[3](i, j, k) * .08, b = P[0](i, j, k) * .55 + P[1](i, j, k) * .3 + P[2](i, j, k) * .15;
    const x = (i + .5) / n * nc, y = (j + .5) / n * nc, z = (k + .5) / n * nc, X = x | 0, Y = y | 0, Z = z | 0; let m = 9; for (let c = -1; c < 2; c++) for (let e = -1; e < 2; e++) for (let d = -1; d < 2; d++) { const q = cel[(((Z + c + nc) % nc) * nc + (Y + e + nc) % nc) * nc + (X + d + nc) % nc], u = X + d + q[0] - x, v = Y + e + q[1] - y, w = Z + c + q[2] - z; m = Math.min(m, u * u + v * v + w * w); }
    D[o] = C((a - .5) * 1.9 + .5, 0, 1) * 255; D[o + 1] = C((b - .5) * 1.9 + .5, 0, 1) * 255; D[o + 2] = C(Math.sqrt(m), 0, 1) * 255; D[o + 3] = r() * 255;
  } return D;
};
const ruido = () => { if (_ruido) return _ruido; const t = _ruido = new THREE.Data3DTexture(datosRuido(), 64, 64, 64); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };

// ---- a cada vértice, dónde está con el robot en reposo y en metros. La malla viene cuantizada y con su escala en el nodo, así que `position` no vale: cada pieza tendría un grano distinto.
// w = 1 en las chapas esmaltadas, .25 en el remiendo de cobre (no es pintura: no se desconcha), 0 en el resto y −1 en lo que da luz. [|x|, y, z] = centro de cada chapa ocre (medidas de tools/demo/r7.py).
const OCRE = [[.235, .385, .095], [.235, .785, 0], [0, 1.802, .115], [0, 1.886, .12], [0, 1.876, .225], [.405, 1.025, .001], [.405, 1.41, .003], [.405, 1.045, .002], [.31, 1.637, .01], [0, 1.43, .027], [0, 1.33, -.273], [0, 1.47, -.273], [0, 1.61, -.273], [0, 1.5, .222], [0, .99, .165]];
const LUZ = [[0, 1.8, .245], [.17, 1.737, -.04]], en = (L, c, r) => L.some(q => Math.hypot(Math.abs(c.x) - q[0], c.y - q[1], c.z - q[2]) < r);
export function reposo(base) {
  base.updateWorldMatrix(true, true); const inv = base.matrixWorld.clone().invert(), M = new THREE.Matrix4(), p = new V3(); let chapas = 0;
  base.traverse(o => {
    if (!o.isMesh || o.geometry.attributes.aReposo) return; const g = o.geometry, P = g.attributes.position, I = g.index, n = P.count, W = new Float32Array(n * 4); M.multiplyMatrices(inv, o.matrixWorld);
    const padre = Int32Array.from({ length: n }, (_, i) => i), raiz = i => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; }, junta = (a, b) => { a = raiz(a); b = raiz(b); if (a !== b) padre[a] = b; }, vistos = new Map(), usado = new Uint8Array(n);
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); const k = (Math.round((p.x + 4) * 8191) * 65536 + Math.round((p.y + 4) * 8191)) * 65536 + Math.round((p.z + 4) * 8191); if (vistos.has(k)) junta(i, vistos.get(k)); else vistos.set(k, i); p.applyMatrix4(M).toArray(W, i * 4); }
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); junta(a, b); junta(a, c); usado[a] = usado[b] = usado[c] = 1; }
    const cajas = new Map(); for (let i = 0; i < n; i++) if (usado[i]) { const r = raiz(i); let c = cajas.get(r); if (!c) cajas.set(r, c = new THREE.Box3()); c.expandByPoint(p.fromArray(W, i * 4)); }
    const t = new V3(); for (const [r, c] of cajas) { c.getCenter(p); c.getSize(t); const v = en(OCRE, p, .004) && t.length() > .1 ? 1 : en(LUZ, p, .045) && t.length() < .17 ? -1 : Math.hypot(p.x - .165, p.y - 1.6468, p.z - .1415) < .02 && t.length() > .08 ? .25 : 0; cajas.set(r, v); chapas += v > .5; }
    for (let i = 0; i < n; i++) W[i * 4 + 3] = usado[i] ? cajas.get(raiz(i)) : 0; g.setAttribute('aReposo', new THREE.BufferAttribute(W, 4));
  }); return chapas;
}

// ---- desconche. El color y el ORM del R-7 (y del resto de máquinas) van en ETC1S: un solo tono por bloque de 4×4 téxeles (5 mm en el pecho), así que la frontera entre pintura y chapa sale a cuadritos.
// De cerca se rehace: cuánta pintura hay alrededor (cuatro lecturas descolocadas con ruido), un umbral roto por otro ruido más fino, filo de imprimación, y brillo y metal calculados, sin leer el ORM a bloques.
// uTono: verde/rojo a partir del cual un color cuenta como pintura (ocre .33–.42: el óxido y la imprimación rondan .22 y el remiendo de cobre, .33).
export const GLSL_DESCONCHE = `
#ifndef PIN_VALE
#define PIN_VALE 1.0
#endif
#ifdef USE_MAP
{
  vec2 tt = vec2(textureSize(map, 0)), px = vMapUv * tt, ex = dFdx(px), ey = dFdy(px); float rho = sqrt(max(max(dot(ex, ex), dot(ey, ey)), 1e-8)), cerca = (1.0 - smoothstep(1.3, 2.6, rho)) * PIN_VALE;
  if (cerca > 0.001) {
    float lod = max(0.0, log2(rho));
    vec4 fino = textureLod(uRuido, vec3(vMapUv * 67.0, .77), 0.0); vec2 tuerce = (fino.rg - .5) * 5.0 + (fino.ar - .5) * 3.0;      // una sola lectura de ruido: descoloca las lecturas a escala de milímetro, para que ningún canto de bloque salga recto
    const vec2 K[4] = vec2[4](vec2(-3.5, -1.5), vec2(1.5, -3.5), vec2(3.5, 1.5), vec2(-1.5, 3.5));
    vec3 cP = vec3(0.0), cQ = vec3(0.0); float sp = 0.0, alta = 0.0, baja = 1.0, lmin = 1.0, lmax = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 s = textureLod(map, vMapUv + (tuerce + K[i] * 1.25) / tt, lod).rgb; float rr = max(s.r, .001);
      float p = smoothstep(uTono.x, uTono.y, s.g / rr) * (1.0 - smoothstep(.15, .25, s.b / rr)) * smoothstep(.022, .06, s.r);
      cP += s * p; cQ += s * (1.0 - p); sp += p; alta = max(alta, p); baja = min(baja, p); float l = dot(s, vec3(.2126, .7152, .0722)); lmin = min(lmin, l); lmax = max(lmax, l);
    }
    // lo que no es pintura (acero, óxido, hollín) también va a bloques: donde no hay un contraste duro, se funde y se le devuelve el grano
    float liso = (1.0 - sp * .25) * (1.0 - smoothstep(.06, .18, lmax - lmin)) * cerca;
    float borde = smoothstep(.35, .7, alta - baja) * cerca;
    cP /= max(sp, .001); cQ /= max(4.0 - sp, .001);
    float lq = dot(cQ, vec3(.2126, .7152, .0722)), mx = max(cQ.r, max(cQ.g, cQ.b)), sat = 1.0 - min(cQ.r, min(cQ.g, cQ.b)) / max(mx, .001);
    float deschapa = smoothstep(.024, .055, lq);      // 0 entre dos pinturas (las rayas negras): ahí el borde apenas se rompe y no lleva imprimación
    float v = sp * .25 + ((fino.g - .5) * 1.7 + (fino.a - .5) * .1) * mix(.3, 1.0, deschapa), aw = clamp(rho * .1, .035, .3), m = smoothstep(.5 - aw, .5 + aw, v);
    float filo = m * (1.0 - smoothstep(.66, .86, v)) * deschapa, sombra = (1.0 - m) * smoothstep(.22, .48, v) * deschapa, gris = smoothstep(.02, .06, lq) * (1.0 - smoothstep(.3, .75, sat));
    vec3 nuevo = mix(cQ * (1.0 - .45 * sombra), cP, m);
    nuevo = mix(nuevo, vec3(.12, .03, .014) * clamp(cP.r / .28, .55, 1.15), filo);
    diffuseColor.rgb = mix(diffuseColor.rgb, cQ * diffuse * (.88 + .24 * fino.g), liso * (1.0 - borde));
    diffuseColor.rgb = mix(diffuseColor.rgb, nuevo * diffuse, borde);
    roughnessFactor = mix(roughnessFactor, roughness * mix(mix(.8, .48, gris), mix(.47, .68, filo), m), borde);
    metalnessFactor = mix(metalnessFactor, metalness * mix(mix(.12, .8, gris), 0.0, m), borde);
  }
}
#endif`;
/** Solo el desconche, para las demás máquinas (cargarMaquina): desconchar(material). Para pintura naranja o de otro tono, baja el umbral: desconchar(material, [.16, .24]) */
export function desconchar(material, tono = [.33, .42]) {
  const U = { uRuido: { value: ruido() }, uTono: { value: new THREE.Vector2(...tono) } }, antes = material.onBeforeCompile, clave = material.customProgramCacheKey();
  material.onBeforeCompile = (s, r) => {
    antes.call(material, s, r); Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler3D uRuido; uniform vec2 uTono;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + GLSL_DESCONCHE);
  };
  material.customProgramCacheKey = () => clave + '-desconche'; material.needsUpdate = true; return material;
}

// ---- GLSL. Sin ramas que dependan del píxel: dentro de una, las texturas perderían sus derivadas.
export const GLSL_CAB = `
uniform int uEstado; uniform vec3 uSem, uMano, uFoco; uniform float uAceite, uHollin; uniform vec2 uTono; uniform highp sampler3D uRuido;
varying vec4 vRep; varying vec3 vNRep; float pinAlto = 0.0;
#define PIN_VALE (step(.1, abs(vRep.w - .25)))
vec4 pinRuido(vec3 p){ return texture(uRuido, p); }`;
export const GLSL_COLOR = `
if (uEstado != 1 || uAceite + uHollin > .002) {
  vec3 p = vRep.xyz, q = p + uSem, n = normalize(vNRep), c = diffuseColor.rgb; float ru = roughnessFactor, me = metalnessFactor, esm = step(.5, vRep.w);
  vec4 a = pinRuido(q * 1.7), b = pinRuido(q * 6.3); float lum = dot(c, vec3(.2126, .7152, .0722)), s = clamp(lum / .165, 0.0, 1.5);
  // esmalte que sigue en su sitio: el ocre se reconoce por la proporción entre canales, que la mugre apenas cambia
  float pin = esm * smoothstep(.3, .37, c.g / max(c.r, .001)) * (1.0 - smoothstep(.16, .34, c.b / max(c.r, .001))), falta = esm - pin;
  // cantos: lo que gira la normal por metro. Se apaga de lejos, cuando el bisel ya no llega a un píxel
  vec3 dx = dFdx(p), dy = dFdy(p); float pa = dot(dx, dx) + dot(dy, dy), canto = smoothstep(25.0, 90.0, (dot(dFdx(n), dx) + dot(dFdy(n), dy)) / max(pa, 1e-9)) * (1.0 - smoothstep(.004, .012, sqrt(pa)));
  float arriba = smoothstep(.2, .9, n.y), lado = 1.0 - smoothstep(.35, .75, abs(n.y));
  if (uEstado == 0) {                                            // servicio: repuesto el esmalte, con alguna picadura
    float pic = smoothstep(.65, .7, falta * .5 + canto * .22 + (b.g - .5) * .5), t = esm * (1.0 - pic);
    c = mix(c, vec3(.33, .15, .0155) * (.93 + .14 * a.r) * mix(1.0, min(s, 1.1), .22), t); ru = mix(ru, .34 + .1 * b.r, t); me *= 1.0 - t;
  } else if (uEstado == 2) {                                     // quemado: el calor sale de un foco y la pintura cambia por anillos
    float h = clamp(1.0 - length((p - uFoco) * vec3(1.0, .6, 1.0)) * 1.35 + (a.r - .5) * .75, 0.0, 1.0), x = h + (b.g - .5) * .45 + canto * .08, tost = smoothstep(.12, .5, h), chapa = smoothstep(.84, .88, x) * esm, orla = smoothstep(.72, .83, x) * esm * (1.0 - chapa);
    float bola = (1.0 - smoothstep(0.0, .5, pinRuido(q * 9.0).b)) * smoothstep(.22, .45, h) * (1.0 - smoothstep(.74, .82, x)) * pin; pinAlto += bola * .0016;
    c = mix(c, c * vec3(.3, .22, .24) + vec3(.004, .002, .001), tost); c = mix(c, vec3(.105, .0232, .0116), smoothstep(.8, .92, bola) * .7);
    c = mix(c, vec3(.15, .042, .012), orla * .8); c = mix(c, mix(vec3(.085, .078, .078), vec3(.13, .042, .014), smoothstep(.4, .75, b.r)), chapa);
    float ho = clamp(smoothstep(.2, .7, h) * (.62 + .5 * a.g) + .15 * tost, 0.0, .95) * (1.0 - chapa * .55 - orla * .4); c = mix(c, vec3(.009, .0085, .008), ho); ru = mix(ru, .93, max(ho, max(orla, chapa * .7))); me = mix(me * (1.0 - ho), .35, chapa);
  } else if (uEstado == 3) {                                     // repintado: a brocha, sin lijar, rodeando el número y hasta donde llegaba el brazo
    float ho = smoothstep(.55, .85, abs(n.y)), br = mix(pinRuido(p * vec3(31.0, 2.1, 31.0) + uSem).r, pinRuido(p * vec3(31.0, 31.0, 2.1) + uSem).r, ho);
    vec2 d = abs(p.xy - vec2(0.0, 1.5)) - vec2(.1, .055); float num = (1.0 - smoothstep(0.0, .03, length(max(d, 0.0)))) * step(.19, p.z);
    float cu = esm * smoothstep(.3, .42, br * .55 + a.g * .35 + .15 - max(canto * .95, num) * .65 - falta * .1 - .55 * (1.0 - smoothstep(.2, .5, p.y + (a.r - .5) * .25)));
    c = mix(c, uMano * (.82 + .36 * br) * mix(1.0, clamp(s, .35, 1.2), .3), cu); ru = mix(ru, .52 + .24 * br, cu); me *= 1.0 - cu; pinAlto += cu * (.0002 + (br - .5) * .0006);
  } else if (uEstado == 4) {                                     // abandonado: años al raso
    float ch = pinRuido(vec3(p.x * 11.0, p.y * .7, p.z * 11.0) + uSem).g, ox = max(smoothstep(.6, .78, ch * .7 + b.r * .3 + falta * .1) * lado * .7, smoothstep(.45, .85, falta * .62 + b.g * .48) * esm * .9); ox = max(ox, smoothstep(.6, .8, a.r * .5 + b.g * .5) * .6 * (1.0 - esm));
    c = mix(c, vec3(lum) * vec3(1.35, 1.02, .5) * 1.1 + .008, (.4 + .3 * a.g) * esm); c = mix(c, mix(vec3(.06, .02, .009), vec3(.17, .058, .017), b.r), ox);
    float mu = smoothstep(.62, .8, a.r * .45 + b.r * .35 + arriba * .2) * .85; c = mix(c, mix(vec3(.016, .024, .008), vec3(.045, .06, .02), b.a), mu); pinAlto += mu * (.001 + .002 * b.a);
    ru = mix(ru, .9, max(max(ox, mu), .6 * esm)); me *= (1.0 - ox) * (1.0 - mu);
  }
  if (uAceite > .001) {                                          // lo que pierde al romperse
    float ch = pinRuido(vec3(q.x * 5.3, q.y * .83, q.z * 5.3)).g, u = mix(.98, .68, uAceite), ac = smoothstep(u, u + .07, ch * .72 + b.r * .28 + .1 * lado), su = uAceite * .45 * smoothstep(.35, .7, a.g * .6 + b.r * .4);
    c = mix(c, vec3(.022, .017, .012), su); ru = mix(ru, .8, su); c = mix(c, c * .12 + vec3(.004, .003, .002), ac * .92); ru = mix(ru, .12, ac); me *= 1.0 - max(ac * .6, su);
  }
  if (uHollin > .001) { float u = 1.02 - uHollin * .85, h = smoothstep(u, u + .33, a.r * .6 + b.g * .25 + .35 * smoothstep(.6, 1.7, p.y)) * .9; c = mix(c, vec3(.009, .0085, .008), h); ru = mix(ru, .95, h); me *= 1.0 - h; }
  float vale = step(-.5, vRep.w); diffuseColor.rgb = mix(diffuseColor.rgb, c, vale); roughnessFactor = mix(roughnessFactor, ru, vale); metalnessFactor = mix(metalnessFactor, me, vale); pinAlto *= vale;
}`;
export const GLSL_NORMAL = `
if (uEstado > 1) {
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float de = dot(px, r1) * faceDirection;
  normal = normalize(max(abs(de), 1e-12) * normal - sign(de) * (dFdx(pinAlto) * r1 + dFdy(pinAlto) * r2));
}`;

const vivo = { aceite: { value: 0 }, hollin: { value: 0 } };
/** material: el compartido del R-7, ya pasado por movil(). geometriaBase: la escena del GLB, con la joroba ya separada. */
export function pintura(material, geometriaBase) {
  reposo(geometriaBase); const U = { uEstado: { value: 1 }, uSem: { value: new V3() }, uMano: { value: new V3(.055, .098, .062) }, uFoco: { value: new V3(.2, 1.25, .1) }, uAceite: vivo.aceite, uHollin: vivo.hollin, uRuido: { value: ruido() }, uTono: { value: new THREE.Vector2(.33, .42) } };
  const antes = material.onBeforeCompile, clave = material.customProgramCacheKey;
  material.onBeforeCompile = (s, r) => {
    antes.call(material, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aReposo; varying vec4 vRep; varying vec3 vNRep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep = aReposo; vNRep = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + GLSL_CAB).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + GLSL_DESCONCHE + GLSL_COLOR).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + GLSL_NORMAL);
  };
  material.customProgramCacheKey = () => clave.call(material) + '-pintura'; material.needsUpdate = true; let nodos = null;
  return {
    nombres: ESTADOS, u: U,
    poner(estado, semilla = 0) { const r = azar(semilla), i = typeof estado === 'number' ? estado : ESTADOS.indexOf(estado); U.uEstado.value = i < 0 ? 1 : i; U.uSem.value.set(r(), r(), r()); U.uMano.value.set(...(r() < .5 ? [.055, .098, .062] : [.07, .092, .105])); U.uFoco.value.set((r() < .5 ? -1 : 1) * (.12 + r() * .16), 1.02 + r() * .5, -.15 + r() * .35); vivo.aceite.value = vivo.hollin.value = 0; },
    paso(dt, R) {
      if (R.N !== nodos) { nodos = R.N; vivo.aceite.value = vivo.hollin.value = 0; }                        // robot nuevo, limpio
      vivo.aceite.value += (Math.min(1, R.roto * 1.15) - vivo.aceite.value) * (1 - Math.exp(-1.3 * dt)); if (R.fuego > 0) vivo.hollin.value = Math.min(.85, vivo.hollin.value + dt * .17);
      if (_mat) _mat.color.setScalar(_mat.userData.tono * (1 - .85 * vivo.hollin.value) * (1 - .3 * vivo.aceite.value));
    }
  };
}

// ---- marcas: número de serie, de quién es, cuentas y una pegatina. Un solo lienzo y dos mallas (pecho y joroba).
const TAM = 1024, HOJA = { serieV: [0, 0, 480, 150], serie: [0, 160, 760, 175], de: [0, 345, 840, 286], rayas: [0, 640, 360, 360], pega: [380, 640, 360, 360] };   // x, y, ancho, alto en píxeles
const RELLENO = { serieV: [21, 18, 15], serie: [214, 204, 180], de: [214, 204, 180], rayas: [222, 214, 196], pega: [226, 220, 206] };
// en reposo: centro, derecha, arriba (para quien lo mira) y tamaño. Los planos son las caras del perfil del torso y de la joroba en r7.py.
export const SITIOS = {
  serieV: { nodo: 'torso', o: [-.182, 1.432, .2201], u: [0, .9975, .0712], v: [-1, 0, 0], w: .116, h: .036 },
  rayas: { nodo: 'torso', o: [-.163, 1.645, .14], u: [1, 0, 0], v: [0, .6, -.8], w: .086, h: .086 },
  serie: { nodo: 'joroba', o: [-.024, 1.4, -.3624], u: [-1, 0, 0], v: [0, .9994, -.0345], w: .27, h: .062 },
  de: { nodo: 'joroba', o: [-.03, 1.704, -.349], u: [-1, 0, 0], v: [0, .9701, .2425], w: .25, h: .085 },
  pega: { nodo: 'joroba', o: [.18, 1.712, -.238], u: [0, 0, -1], v: [0, 1, 0], w: .088, h: .088 }
};
export const EJES = { torso: [0, 1.14, 0], joroba: [0, 1.53, -.22] };
let _mat, _lienzo, _clave, _geo;
export const numero = semilla => 'R7·' + String((412 + semilla * 137) % 1000).padStart(4, '0');
export function dibujar(g, semilla, estado) {
  const r = azar(semilla + 40), e = Math.max(0, ESTADOS.indexOf(estado)), NEGRA = '"Arial Black", Impact, sans-serif', MANO = '"Segoe Print", "Ink Free", "Comic Sans MS", cursive'; g.clearRect(0, 0, TAM, TAM); g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const en = (n, f) => { const [x, y, w, h] = HOJA[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, css = n => `rgb(${RELLENO[n]})`;
  const cabe = (t, f, w, h, x, y) => { g.font = `${h}px ${f}`; const k = Math.min(1, w / g.measureText(t).width); g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); };
  const trazo = (P, a) => { g.lineWidth = a; g.beginPath(); P.forEach(([x, y], i) => { const X = x + (r() - .5) * 4, Y = y + (r() - .5) * 4; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  const gasto = [0, .55, .9, .72, .85][e], num = numero(semilla);
  en('serieV', (w, h) => { g.fillStyle = css('serieV'); cabe(num, NEGRA, w - 24, h * .92, w / 2, h * .54); });
  en('serie', (w, h) => { g.fillStyle = css('serie'); cabe(num, NEGRA, w - 40, h * .95, w / 2, h * .54); });
  en('de', (w, h) => {
    g.fillStyle = css('de'); cabe('PROPIEDAD', NEGRA, w - 60, h * .42, w / 2, h * .28); cabe('DE RAFA', NEGRA, w - 230, h * .42, w / 2, h * .73);
    if (e > 2) { g.strokeStyle = 'rgb(134,26,16)'; trazo([[150, 250], [165, 40], [330, 245], [345, 38]], 34); g.lineWidth = 32; g.beginPath(); g.ellipse(580, 144, 112, 98, -.15, -1.9, 4.7); g.stroke(); g.lineWidth = 7; for (const x of [152, 328, 590]) { g.beginPath(); g.moveTo(x, 238); g.lineTo(x + 2, 262 + r() * 20); g.stroke(); } }   // el «NO» va encima
  });
  if (e) en('rayas', (w, h) => { g.strokeStyle = css('rayas'); const n = 6 + (r() * 9 | 0) + (e === 4 ? 4 : 0); for (let i = 0; i < n; i++) { const G = i / 5 | 0, k = i % 5, X = 34 + (G % 2) * 164, Y = 24 + (G >> 1) * 118; k < 4 ? trazo([[X + k * 28, Y], [X + k * 28 - 5, Y + 88]], 10) : trazo([[X - 16, Y + 70], [X + 104, Y + 16]], 10); } });
  if (e === 1 || e > 2) en('pega', (w, h) => {                   // pegatina infantil: un robot que no muerde
    g.translate(w / 2, h / 2); g.rotate((r() - .5) * .5); g.fillStyle = css('pega'); g.beginPath(); g.arc(0, 0, 160, 0, 7); g.fill(); g.fillStyle = ['rgb(62,112,138)', 'rgb(176,74,48)', 'rgb(92,124,62)'][r() * 3 | 0]; g.beginPath(); g.arc(0, 0, 142, 0, 7); g.fill();
    g.fillStyle = 'rgb(226,188,84)'; g.fillRect(-72, -62, 144, 112); g.fillRect(-9, -98, 18, 40); g.beginPath(); g.arc(0, -102, 15, 0, 7); g.fill(); g.fillStyle = 'rgb(28,24,20)'; for (const x of [-34, 34]) { g.beginPath(); g.arc(x, -22, 14, 0, 7); g.fill(); } g.strokeStyle = 'rgb(28,24,20)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 34, .35, 2.8); g.stroke();
    g.fillStyle = 'rgb(240,234,220)'; cabe('NO MUERDO', MANO, 190, 44, 0, 84); g.setTransform(1, 0, 0, 1, HOJA.pega[0], HOJA.pega[1]); if (e === 4) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(w, h * .35); g.lineTo(w * .62, h * .6); g.lineTo(w * .55, h); g.lineTo(w, h); g.fill(); }
  });
  // bajo lo transparente se deja el color de la tinta: si no, el filtrado pondría un cerco negro
  const D = g.getImageData(0, 0, TAM, TAM).data, nu = nubes(semilla + 9), nuevo = e > 2 ? .7 : 1; for (const n in HOJA) { const [x, y, w, h] = HOJA[n], c = RELLENO[n], t = .12 + .46 * gasto * ({ rayas: .7, pega: .55, de: nuevo }[n] || 1); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = (j * TAM + i) * 4; if (D[o + 3]) D[o + 3] *= suave(C((nu(i, j) * .7 + nu(j * 3, i * 3) * .3 - t) / .09 + .5, 0, 1)); if (D[o + 3] < 8) { D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; } } } return D;
}
export function geometriaMarcas(nodo) {
  const p = [], n = [], t = [], idx = [], N = new V3(), u = new V3(), v = new V3(), q = new V3();
  for (const k in SITIOS) { const s = SITIOS[k]; if (s.nodo !== nodo) continue; const [X, Y, W, H] = HOJA[k], b = p.length / 3; u.fromArray(s.u); v.fromArray(s.v); N.crossVectors(u, v).normalize(); for (const [a, c] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { q.fromArray(s.o).addScaledVector(u, a * s.w).addScaledVector(v, c * s.h).addScaledVector(N, .0012); p.push(q.x - EJES[nodo][0], q.y - EJES[nodo][1], q.z - EJES[nodo][2]); n.push(N.x, N.y, N.z); t.push((X + (a + .5) * W) / TAM, (Y + (.5 - c) * H) / TAM); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); return g;
}
/** Se llama después de cada R.nacer(): cuelga las marcas del robot recién hecho. Repetirla no las duplica. */
export function marcas(R, semilla = 0, estado = 'gastado', gR7) {
  if (!_mat) { _lienzo = document.createElement('canvas'); _lienzo.width = _lienzo.height = TAM; const t = new THREE.DataTexture(new Uint8Array(TAM * TAM * 4), TAM, TAM); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; _mat = movil(new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .72, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), gR7); _geo = { torso: geometriaMarcas('torso'), joroba: geometriaMarcas('joroba') }; }
  const k = semilla + estado; if (k !== _clave) { _clave = k; const t = _mat.map; t.image.data.set(dibujar(_lienzo.getContext('2d', { willReadFrequently: true }), semilla, estado)); t.needsUpdate = true; }
  _mat.userData.tono = { quemado: .4, abandonado: .75 }[estado] || 1; _mat.color.setScalar(_mat.userData.tono); if (R.mat?.envMap && _mat.envMap !== R.mat.envMap) { _mat.envMap = R.mat.envMap; _mat.needsUpdate = true; }
  const L = []; for (const nodo of ['torso', 'joroba']) { const padre = R.N[nodo]; if (!padre) continue; padre.getObjectByName('marcas_' + nodo)?.removeFromParent(); const m = new THREE.Mesh(_geo[nodo], _mat); m.name = 'marcas_' + nodo; m.receiveShadow = true; m.userData.sinAO = true; m.raycast = () => {}; padre.add(m); L.push(m); } return L;
}
