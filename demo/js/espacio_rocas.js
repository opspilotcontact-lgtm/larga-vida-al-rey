// Rocas hechas con números: un poliedro de planos al azar, limado, con bollos, cráteres y grano. La misma función sirve para dibujar, para chocar y para la sombra.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const V3 = THREE.Vector3;
export const dado = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ruido de valor en 3D, con tabla propia por semilla
function ruido(r) {
  const T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = r() * 2 - 1; const h = (x, y, z) => T[(x * 73 + y * 179 + z * 283 + (x * y & 63) * 17) & 4095], s = t => t * t * (3 - 2 * t);
  return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = s(x - X), b = s(y - Y), c = s(z - Z); const f = (k) => { const p = h(X, Y, k) * (1 - a) + h(X + 1, Y, k) * a, q = h(X, Y + 1, k) * (1 - a) + h(X + 1, Y + 1, k) * a; return p * (1 - b) + q * b; }; return f(Z) * (1 - c) + f(Z + 1) * c; };
}
const bolas = new Map(); function bola(n) { if (!bolas.has(n)) { const g = new THREE.IcosahedronGeometry(1, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); bolas.set(n, mergeVertices(g, 1e-5)); } return bolas.get(n); }

/** radio en función de la dirección, para una roca de tamaño medio 1 */
export function forma(semilla, { largo = 1.25, caras = 15, crateres = 5 } = {}) {
  const r = dado(semilla), n = ruido(r), az = () => { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); return new V3(s * Math.cos(a), z, s * Math.sin(a)); };
  const P = []; for (let i = 0; i < caras; i++) P.push([az(), .78 + r() * .42]); const ej = az(), cr = []; for (let i = 0; i < crateres; i++) cr.push([az(), .16 + r() * r() * .34, .22 + r() * .34]); const K = 15;
  const base = d => { let s = 0; for (const [m, o] of P) { const c = d.x * m.x + d.y * m.y + d.z * m.z; if (c > .05) s += Math.exp(-K * (o / c - .5)); } const e = d.dot(ej); return Math.min(1.35, .5 - Math.log(s + 1e-4) / K) * (1 + (largo - 1) * e * e); }; let me = 0; for (let i = 0; i < 200; i++) me += base(az()) / 200;
  return d => { const R = base(d) / me; const x = d.x * R, y = d.y * R, z = d.z * R;
    let b = n(x * 1.7 + 9, y * 1.7, z * 1.7) * .11 + n(x * 3.9, y * 3.9 + 5, z * 3.9) * .05; const v = 1 - Math.abs(n(x * 2.6 + 3, y * 2.6 + 8, z * 2.6)); b -= Math.pow(v, 14) * .03; const q = n(x * 5.5 + 2, y * 5.5, z * 5.5 + 7); b += Math.round(q * 3) / 3 * .010 + n(x * 9, y * 9, z * 9) * .013 + n(x * 21, y * 21, z * 21) * .008;
    for (const [c, a, f] of cr) { const g = Math.acos(Math.min(1, d.dot(c))) / a; if (g < 1.5) b += a * f * (g < 1 ? -.42 * (1 - g * g) + .1 * g * g : .1 * Math.exp(-(g - 1) * 7)); } return R + b;
  };
}
/** malla a partir de una forma. color: r = luz que entra en el hueco (cavidad), g = polvo claro en lo alto del bollo */
export function malla(f, nivel, tam, conColor = true) {
  const b = bola(nivel), P = b.attributes.position, n = P.count, p = new Float32Array(n * 3), R = new Float32Array(n), d = new V3(); for (let i = 0; i < n; i++) { d.fromBufferAttribute(P, i).normalize(); const r = R[i] = f(d); p[i * 3] = d.x * r * tam; p[i * 3 + 1] = d.y * r * tam; p[i * 3 + 2] = d.z * r * tam; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(conColor ? b.index : b.index.clone()); g.computeVertexNormals(); if (!conColor) return g;      // la de choque lleva índice propio: el árbol de búsqueda lo reordena
  const I = b.index.array, mira = (paso) => { let a = R.slice(); for (let k = 0; k < paso; k++) { const s = new Float32Array(n), c = new Uint8Array(n); for (let i = 0; i < I.length; i += 3) { const x = I[i], y = I[i + 1], z = I[i + 2]; s[x] += a[y] + a[z]; s[y] += a[x] + a[z]; s[z] += a[x] + a[y]; c[x] += 2; c[y] += 2; c[z] += 2; } for (let i = 0; i < n; i++) a[i] = s[i] / c[i]; } return a; }, A = mira(3), B = mira(14), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const h = (R[i] - B[i]) * 14 + (R[i] - A[i]) * 34; col[i * 3] = Math.min(1, Math.max(.28, .88 + h * .55)); col[i * 3 + 1] = Math.min(1, Math.max(0, .4 + h)); col[i * 3 + 2] = 1; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}

/** Piedra: la textura de regolito proyectada por tres lados, en coordenadas de la roca (no patina al girar) */
export function piedra(tex, { tono = 0xffffff, escala = .42 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tono, roughness: .97, metalness: 0, vertexColors: true }); m.onBeforeCompile = s => {
    s.uniforms.tR = { value: tex }; s.uniforms.esc = { value: escala }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vNO; varying float vS; varying mat3 vM;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vO = position; vNO = normal; vS = 0.; vM = mat3(modelViewMatrix);
      #ifdef USE_INSTANCING
        vS = float(gl_InstanceID) * .37; float eI = length(instanceMatrix[0].xyz); vO *= eI; vM = vM * mat3(instanceMatrix) / eI;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO, vNO; varying float vS; varying mat3 vM; uniform sampler2D tR; uniform float esc;
      vec3 pesos(){ vec3 w = pow(abs(normalize(vNO)), vec3(5.)); return w / (w.x + w.y + w.z); }
      vec3 tri(float e){ vec3 w = pesos(), p = vO * e + vS; return texture2D(tR, p.zy).rgb * w.x + texture2D(tR, p.xz).rgb * w.y + texture2D(tR, p.xy).rgb * w.z; }
      vec3 bul(float e){ vec3 w = pesos(), p = vO * e + vS; vec2 a = texture2D(tR, p.zy).rg * 2. - 1., b = texture2D(tR, p.xz).rg * 2. - 1., c = texture2D(tR, p.xy).rg * 2. - 1.; return vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.x, c.y, 0.) * w.z; }`)
      .replace('#include <color_fragment>', `float fin = tri(esc).b, gor = tri(esc * .19).b; diffuseColor.rgb *= mix(vec3(.105, .098, .092), vec3(.30, .275, .245), clamp(fin * .75 + gor * .55 - .12 + (vColor.g - .4) * .55, 0., 1.)) * vColor.r;`)
      .replace('#include <normal_fragment_maps>', `{ float lej = 1. - smoothstep(6., 26., length(vViewPosition)); vec3 k = bul(esc) * (.35 + .65 * lej) + bul(esc * .19) * .7 + bul(esc * 4.3) * .5 * lej * lej; normal = normalize(normal + vM * k * 1.05); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vColor.r;');
  }; return m;
}
/** una roca con tres detalles según la distancia y su malla de choque */
export function roca(semilla, tam, mat, op) {
  const f = forma(semilla, op), lod = new THREE.LOD(), g0 = malla(f, tam > 5 ? 84 : tam > 2.2 ? 56 : 40, tam), g1 = malla(f, tam > 5 ? 44 : 26, tam), g2 = malla(f, 12, tam); [[g0, 0], [g1, 16 + tam * 3.5], [g2, 48 + tam * 6]].forEach(([g, d]) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; lod.addLevel(m, d); });
  const c = malla(f, tam > 5 ? 26 : 16, tam, false); c.computeBoundingSphere(); return { obj: lod, geo: c, radio: c.boundingSphere.radius + c.boundingSphere.center.length() };
}
