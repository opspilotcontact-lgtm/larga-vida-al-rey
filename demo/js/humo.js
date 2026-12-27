// Humo, fuego y explosiones con secuencias simuladas (Unity Labs, CC0). Se dibuja en una pasada propia a media resolución, después de la oclusión:
// así conoce la profundidad de la sala (bordes suaves contra paredes y suelo) y cuesta lo mismo haya un penacho o veinte.
//
//   const H = await humo(renderer, { cam, aire: aireSondas(S), caja, F, vestir: m => movil(m, gM), luces: [L.luna, L.flexo, L.fogon] });   en un lugar: aire: aireLugar(luz)
//   scene.add(H.grupo); H.montar(P);          P es lo que devuelve posproceso.js; después, en cada fotograma y antes de dibujar:  H.paso(dt)
//
//   H.suelto(p, n, o)      un soplo; mismos parámetros que F.humo, para cambiar uno por otro: F.humo = H.suelto
//   H.humo(p, { tipo: 'denso' | 'fino', tam, color, ... })   penacho que sigue saliendo -> { p, k, parar() }
//   H.fuego(p, { tam }) · H.llama(p, { tam })                hoguera y llama suelta, con su luz -> { p, k, parar() }
//   H.explosion(p, { tipo: 'grande' | 'chica', tam })        destello, bola, humo que se queda, chispas, polvo, restos y quemadura
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const V3 = THREE.Vector3, V4 = THREE.Vector4, C = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), su = (a, b, x) => { x = C((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const Y = new V3(0, 1, 0), _p = new V3(), _q = new THREE.Quaternion(), _s = new V3(), _m = new THREE.Matrix4(), _a = new V3(), _b = new V3(), _c = new THREE.Color();
const MAX = 420, NL = 6, NR = 72, NM = 6, NG = 140, VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';

// ================================================================ la luz del aire: { rgb, dir } · rgb = lo que devolvería una hoja blanca; dir = hacia dónde está lo claro (0..1)
/** laboratorio: las sondas de `sondear` */
export const aireSondas = (S, tinte) => (p, s) => {
  let w = 0; const a = s.rgb.set(0, 0, 0), d = s.dir.set(0, 0, 0), l = c => c.x * .3 + c.y * .59 + c.z * .11;
  for (const q of S.lista) { const e = q.p.distanceToSquared(p) + .05, k = 1 / (e * e), h = q.sh; w += k; a.addScaledVector(h[0], k * .8862); d.x += l(h[3]) * k * 1.0233; d.y += l(h[1]) * k * 1.0233; d.z += l(h[2]) * k * 1.0233; }
  if (!w) return s; d.divideScalar(Math.max(1e-6, l(a))).clampLength(0, .95); a.multiplyScalar(1.35 / Math.PI / w); if (tinte) { a.x *= tinte.value.r; a.y *= tinte.value.g; a.z *= tinte.value.b; } return s;
};
/** los lugares horneados (lugar_luz.js) */
export const aireLugar = luz => { const q = { rgb: new V3(), dir: new V3(), lum: 0 }; return (p, s) => { luz.en(p, q); s.rgb.copy(q.rgb); s.dir.copy(q.dir).divideScalar(Math.max(q.lum, 1e-6)).clampLength(0, .95); return s; }; };

// ================================================================ secuencias: un fotograma por capa, así ninguno se mezcla con el de al lado
async function secuencias(R) {
  const info = await fetch(R + 'secuencias.json').then(r => { if (!r.ok) throw new Error('faltan las secuencias de humo'); return r.json(); });
  const pix = async f => { const b = await createImageBitmap(await fetch(R + f).then(r => r.blob()), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); return g.getImageData(0, 0, c.width, c.height); };
  const tex = (d, l, n, f, mip) => { const t = new THREE.DataArrayTexture(d, l, l, n); t.format = f; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = mip; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const L = [128, 384, 208], juego = L.map(l => Object.entries(info.sec).filter(([, s]) => s.lado === l)), S = {}, T = [];
  for (const [i, js] of juego.entries()) {
    const l = L[i], n = js.reduce((a, [, s]) => a + s.n, 0), D = new Uint8Array(l * l * n * 4); let c0 = 0;
    for (const [nom, s] of js) {
      const I = await pix(nom + '.webp'), d = I.data, W = I.width, alto = s.n / s.col * l, pl = [0, s.planos > 2 ? alto * 2 : -1, -1, alto];      // rojo: luz propia · verde: calor · alfa: densidad
      for (let k = 0; k < s.n; k++) { const x0 = k % s.col * l, y0 = (k / s.col | 0) * l; for (let y = 0; y < l; y++) { let o = ((c0 + k) * l + y) * l * 4; for (let x = 0; x < l; x++, o += 4) for (let q = 0; q < 4; q++) if (pl[q] >= 0) D[o + q] = d[((pl[q] + y0 + y) * W + x0 + x) * 4]; } }
      S[nom] = { ...s, tex: i, c0 }; c0 += s.n;
    }
    T.push(tex(D, l, n, THREE.RGBAFormat, true));
  }
  const I = await pix('flujo.webp'), l = info.flujo.lado, n = info.capas, D = new Uint8Array(l * l * n * 2), alto = Math.ceil(n / info.flujo.col) * l; for (let k = 0; k < n; k++) { const x0 = k % info.flujo.col * l, y0 = (k / info.flujo.col | 0) * l; for (let y = 0; y < l; y++) for (let x = 0; x < l; x++) for (let q = 0; q < 2; q++) D[((k * l + y) * l + x) * 2 + q] = I.data[((q * alto + y0 + y) * I.width + x0 + x) * 4]; }
  return { S, T, F: tex(D, l, n, THREE.RGFormat, false) };
}

// ================================================================ el material: la luz se junta en cada vértice (una base y una dirección por color) y el píxel solo la reparte
const material = (Q, alta) => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  uniforms: { tA: { value: Q.T[0] }, tB: { value: Q.T[1] }, tC: { value: Q.T[2] }, tF: { value: Q.F }, tP: { value: null }, uPx: { value: new THREE.Vector2() }, uCam: { value: new THREE.Vector2() }, uNL: { value: 0 }, uLp: { value: Array.from({ length: NL }, () => new V4()) }, uLc: { value: Array.from({ length: NL }, () => new V4()) }, uLd: { value: Array.from({ length: NL }, () => new V4()) }, uLi: { value: Array.from({ length: NL }, () => new THREE.Vector2()) }, tS0: { value: null }, tS1: { value: null }, mS: { value: [new THREE.Matrix4(), new THREE.Matrix4()] } },
  vertexShader: `#include <packing>
    attribute vec4 aP, aF, aV, aC, aN, aA, aD, aX; uniform int uNL; uniform vec4 uLp[${NL}], uLc[${NL}], uLd[${NL}]; uniform vec2 uLi[${NL}]; uniform highp sampler2D tS0, tS1; uniform mat4 mS[2];
    varying vec2 vU; varying vec3 vL, vR, vG, vB; varying float vZ; flat varying vec4 vF, vV, vC, vX;
    float som(int k, vec3 p){ vec4 q = mS[k] * vec4(p, 1.); q.xyz /= q.w; if (any(lessThan(q.xyz, vec3(0.))) || any(greaterThan(q.xyz, vec3(1.)))) return 0.; float d = unpackRGBAToDepth(k == 0 ? textureLod(tS0, q.xy, 0.) : textureLod(tS1, q.xy, 0.)); return step(q.z - .002, d); }
    float som4(int k, vec3 p, float r){ return (som(k, p) * 2. + som(k, p + vec3(r, r * .4, 0.)) + som(k, p + vec3(-r, 0., r * .5)) + som(k, p + vec3(0., -r * .5, -r)) + som(k, p + vec3(0., r, r * .6))) / 6.; }
    void main(){
      vec3 cx = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cy = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), la, ar; float R = abs(aP.w);
      if (aX.w > .5) { ar = normalize(vec3(0., 1., 0.) + cy * .45); la = normalize(cx - ar * dot(cx, ar)); } else { float s = sin(aV.x), c = cos(aV.x); la = cx * c + cy * s; ar = cy * c - cx * s; }
      vec3 fr = cross(la, ar), w = aP.xyz + (la * position.x + ar * position.y * aX.y) * R; vU = vec2(aP.w < 0. ? 1. - uv.x : uv.x, 1. - uv.y);
      vec3 base = aA.rgb, dA = aD.xyz * 1.35, Dr = aA.r * dA, Dg = aA.g * dA, Db = aA.b * dA, vista = normalize(w - cameraPosition), pl = mix(aP.xyz, w, .8);
      for (int i = 0; i < ${NL}; i++) { if (i >= uNL) break; vec3 l, e = uLc[i].rgb;
        if (uLp[i].w < .5) l = uLp[i].xyz; else { l = uLp[i].xyz - pl; float d = length(l); l /= d; e /= max(d * d, .12 + R * R * .06); if (uLi[i].y > 0.) { float q = clamp(1. - pow(d / uLi[i].y, 4.), 0., 1.); e *= q * q; } if (uLp[i].w > 1.5) e *= smoothstep(uLd[i].w, uLi[i].x, dot(-l, uLd[i].xyz)); }
        if (uLc[i].w > -.5) e *= som4(int(uLc[i].w + .5), pl, R * .16);
        e *= .3183 * .5; base += e * (1. + 1.6 * pow(max(0., dot(vista, l)), 5.)); Dr += e.r * l; Dg += e.g * l; Db += e.b * l; }                                                        // el humo delante de una luz se enciende por el borde
      float kn = aN.w; vL = base + vec3(dot(Dr, aN.xyz), dot(Dg, aN.xyz), dot(Db, aN.xyz)) * kn; kn = 1. - kn * .55; vR = vec3(dot(Dr, la), dot(Dr, ar), dot(Dr, fr)) * kn; vG = vec3(dot(Dg, la), dot(Dg, ar), dot(Dg, fr)) * kn; vB = vec3(dot(Db, la), dot(Db, ar), dot(Db, fr)) * kn;
      vF = aF; vV = aV; vC = aC; vX = vec4(aX.x, R, aX.z, aA.w); vec4 v = viewMatrix * vec4(w, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `#include <packing>
    uniform highp sampler2DArray tA, tB, tC, tF; uniform highp sampler2D tP; uniform vec2 uPx, uCam;
    varying vec2 vU; varying vec3 vL, vR, vG, vB; varying float vZ; flat varying vec4 vF, vV, vC, vX;      // vF: capa a, capa b, mezcla, juego · vV: giro, opacidad, brasa, borde suave · vC: color y mordida · vX: fuerza del flujo, tamaño, transparencia de la llama, cuánto calienta
    vec4 lee(vec3 u, vec2 dx, vec2 dy){ return vF.w < .5 ? textureGrad(tA, u, dx, dy) : vF.w < 1.5 ? textureGrad(tB, u, dx, dy) : textureGrad(tC, u, dx, dy); }
    vec3 brasa(float h){ vec3 c = vec3(.2, .014, .0005) * smoothstep(.05, .3, h); c = mix(c, vec3(.85, .13, .004), smoothstep(.24, .55, h)); c = mix(c, vec3(1.9, .62, .05), smoothstep(.5, .8, h)); return mix(c, vec3(3.6, 2., .62), smoothstep(.78, 1., h)); }
    void main(){
      vec2 q = vU * 2. - 1.; float r2 = dot(q, q), zf = vZ - vX.y * .3 * sqrt(max(0., 1. - r2)), zs = -perspectiveDepthToViewZ(texture2D(tP, gl_FragCoord.xy * uPx).x, uCam.x, uCam.y);
      float borde = smoothstep(0., 1., (zs - zf) / vV.w) * smoothstep(.1, .1 + min(.9, vX.y * .6), vZ); if (borde <= 0.) discard;
      if (vF.w > 2.5) { float d = exp(-r2 * 7.) * (1. - smoothstep(.6, 1., r2)) * vV.y * borde; gl_FragColor = vec4(vC.rgb * vV.z * d, 0.); return; }              // destello: solo luz
      vec2 dx = dFdx(vU), dy = dFdy(vU), f = (texture(tF, vec3(vU, vC.w)).xy * 255. - 128.) / 127. * vX.x;
      vec4 a = lee(vec3(vU - f * vF.z, vF.x), dx, dy), b = lee(vec3(vU + f * (1. - vF.z), vF.y), dx, dy), c = mix(a, b, vF.z); c.g *= vX.w;
      float den = c.a * vV.y * borde; if (den < .003) discard;
      vec3 n = vec3(q.x, -q.y, sqrt(max(.05, 1. - r2))), luz = max(vec3(0.), vL + vec3(dot(vR, n), dot(vG, n), dot(vB, n)));
      float hueco = c.r * c.r * 1.5; vec3 col = vC.rgb * luz * mix(hueco, 1., .06);
      gl_FragColor = vec4((col * (1. - c.g * step(.01, vV.z)) + brasa(c.g) * vV.z) * den, den * (1. - vX.z * c.g)); }`
});

// ================================================================ la pasada: media resolución y vuelta a la entera sin halos
class Pase extends Pass {
  constructor(cam, prof, esc, mat, alta) {
    super(); this.needsSwap = false; Object.assign(this, { cam, prof, esc, mat, activo: false }); this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }); this.div = 2;
    this.f = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: this.rt.texture }, tP: { value: null }, px: { value: new V4() }, uCam: { value: new THREE.Vector2() } }, vertexShader: VS,
      fragmentShader: `#include <packing>
      varying vec2 vUv; uniform sampler2D t; uniform highp sampler2D tP; uniform vec4 px; uniform vec2 uCam; float z(vec2 u){ return -perspectiveDepthToViewZ(texture2D(tP, u).x, uCam.x, uCam.y); }
      void main(){ vec2 g = vUv * px.xy - .5, i = floor(g), f = g - i; float z0 = z(vUv), w = 0.; vec4 a = vec4(0.);
        for (int k = 0; k < 4; k++) { vec2 o = vec2(float(k & 1), float(k >> 1)), u = (i + o + .5) * px.zw, b = mix(1. - f, f, o); float p = (b.x * b.y + 1e-4) / (.02 + abs(z(u) - z0) / z0); a += texture2D(t, u) * p; w += p; } gl_FragColor = a / w; }` }));
  }
  setSize(w, h) { const d = this.div, a = Math.max(2, Math.ceil(w / d)), b = Math.max(2, Math.ceil(h / d)); this.rt.setSize(a, b); this.f.material.uniforms.px.value.set(a, b, 1 / a, 1 / b); this.mat.uniforms.uPx.value.set(1 / a, 1 / b); }
  render(r, w, rd) {
    if (!this.activo) return; const u = this.mat.uniforms, v = this.f.material.uniforms, c = this.cam, a = r.autoClear, s = r.shadowMap.autoUpdate, k = r.getClearAlpha(); r.getClearColor(_c); u.tP.value = v.tP.value = this.prof(); u.uCam.value.set(c.near, c.far); v.uCam.value.copy(u.uCam.value);
    r.shadowMap.autoUpdate = false; r.autoClear = false; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(true, false, false); r.render(this.esc, c); r.setRenderTarget(rd); this.f.render(r); r.setClearColor(_c, k); r.autoClear = a; r.shadowMap.autoUpdate = s;
  }
}

// ================================================================
export async function humo(renderer, { cam, ruta = 'assets/efectos/', aire = null, caja = null, F = null, vestir = m => m, luces = [], alta = true }) {
  const Q = await secuencias(ruta), S = Q.S, mat = material(Q, alta), esc = new THREE.Scene(), grupo = new THREE.Group(); grupo.name = 'humo'; esc.matrixWorldAutoUpdate = false;
  const b = new THREE.PlaneGeometry(1, 1, 2, 2), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); const A = {}; for (const k of ['aP', 'aF', 'aV', 'aC', 'aN', 'aA', 'aD', 'aX']) g.setAttribute(k, A[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
  const malla = new THREE.Mesh(g, mat); malla.frustumCulled = false; esc.add(malla); const pase = new Pase(cam, () => null, esc, mat, alta);

  // ---- dos luces propias y fijas: la del golpe y la del fuego. Fijas para que ningún material tenga que recompilarse en plena pelea
  const golpe = new THREE.PointLight(0xffd6a0, 0, 16, 2), hogar = new THREE.PointLight(0xff7a2c, 0, 10, 2); grupo.add(golpe, hogar); golpe.position.y = hogar.position.y = 1;
  const des = { t: 9, i: 0, p: new V3() }, frio = new THREE.Color(0xff4a10), vivo = new THREE.Color(0xffd6a0), arco = new THREE.Color(0x9cc4ff), arco2 = new THREE.Color(0xff9a4a), hg = { x: 0, y: 0, z: 0, w: 0, f: 0 };

  // ---- partículas
  const P = [], libres = [], em = [], cola = []; let t = 0, turno = 0; const med = { rgb: new V3(.02, .02, .02), dir: new V3() };
  const una = o => { if (P.length >= MAX) { let i = P.findIndex(q => !q.fija && q.t / q.T > .6); if (i < 0) i = P.findIndex(q => !q.fija); if (i < 0) return null; libres.push(P[i]); P.splice(i, 1); }
    const q = libres.pop() || { p: new V3(), v: new V3(), n: new V3(), rgb: new V3(), dir: new V3(), c: new THREE.Color() }; q.rgb.copy(med.rgb); q.dir.copy(med.dir);
    Object.assign(q, { sec: S.denso, t: 0, T: 2, a: .5, b: 1, op: .6, fps: null, f0: 0, br: 0, giro: rnd(0, 6.28), wg: rnd(-.25, .25), roce: 1.2, sube: 0, vaga: .12, entra: .12, sale: .5, suave: .3, esp: Math.random() < .5 ? -1 : 1, alto: 1, vert: 0, claro: 0, kn: 0, calor: 1, fija: false, dueno: null, luzYa: 0, cresta: 3 }, o, { p: q.p.copy(o.p), v: o.v ? q.v.copy(o.v) : q.v.set(0, 0, 0), n: o.n ? q.n.copy(o.n) : q.n.set(0, 0, 0), rgb: q.rgb, dir: q.dir, c: q.c.set(o.c ?? 0x8a8172) }); q.f0 = o.f0 ?? (q.sec?.bucle ? rnd(0, q.sec.n) : 0); P.push(q); return q; };
  const luego = (dt, f) => cola.push({ t: t + dt, f }), alAzar = (p, r, y = .5) => _a.set(rnd(-1, 1), rnd(-y, y), rnd(-1, 1)).multiplyScalar(r).add(p).clone();
  // el humo no atraviesa el techo ni las paredes: se aplasta y se extiende
  const encajar = (q, R) => { if (!caja) return; const m = R * .3, { min, max } = caja; if (q.p.y > max.y - m * .8) { const d = q.p.y - max.y + m * .8; q.p.y -= d; if (q.v.y > 0) { const a = Math.atan2(q.v.z + q.dir.z * .01, q.v.x) + rnd(-.6, .6), e = q.v.y * .5; q.v.x += Math.cos(a) * e; q.v.z += Math.sin(a) * e; q.v.y = 0; } } for (const k of ['x', 'z']) { const lo = min[k] + m * .7, hi = max[k] - m * .7; if (lo > hi) continue; if (q.p[k] < lo) { q.p[k] = lo; q.v[k] = Math.abs(q.v[k]) * .2; } else if (q.p[k] > hi) { q.p[k] = hi; q.v[k] = -Math.abs(q.v[k]) * .2; } } };

  // ---- restos: cascotes y chapa que saltan, botan y se quedan
  const gr = new THREE.IcosahedronGeometry(1, 1); { const a = gr.attributes.position, m = new Map(); for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join(); let e = m.get(k); if (!e) m.set(k, e = rnd(.55, 1.15)); a.setXYZ(i, a.getX(i) * e, a.getY(i) * e * .7, a.getZ(i) * e); } gr.computeVertexNormals(); }
  const mr = vestir(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, metalness: .1, flatShading: true })), Re = new THREE.InstancedMesh(gr, mr, NR), RR = Array.from({ length: NR }, () => ({ on: false, p: new V3(), v: new V3(), w: new V3(), q: new THREE.Quaternion(), s: new V3() })); Re.frustumCulled = false; Re.castShadow = true; Re.raycast = () => {}; for (let i = 0; i < NR; i++) { Re.setMatrixAt(i, _m.makeScale(0, 0, 0)); Re.setColorAt(i, _c.set(0x6a6258)); } grupo.add(Re); let ir = 0, vivos = false;
  const resto = (p, v, tam, c, estela) => { const i = ir = (ir + 1) % NR, r = RR[i]; r.on = true; r.quieto = false; r.t = 0; r.b = 0; r.p.copy(p); r.v.copy(v); r.q.random(); r.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); r.s.set(rnd(.6, 1.5), rnd(.35, 1), rnd(.6, 1.3)).multiplyScalar(tam); r.h = r.s.y * .5; r.estela = estela; r.te = 0; Re.setColorAt(i, _c.set(c).multiplyScalar(rnd(.6, 1.15))); Re.instanceColor.needsUpdate = true; vivos = true; };
  // ---- gotas de aceite: vuelan estiradas y, donde caen, se quedan como lunares
  const Go = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), vestir(new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: .12, metalness: 0 })), NG), GG = Array.from({ length: NG }, () => ({ on: false, p: new V3(), v: new V3(), r: 0 })); Go.frustumCulled = false; Go.raycast = () => {}; for (let i = 0; i < NG; i++) Go.setMatrixAt(i, _m.makeScale(0, 0, 0)); grupo.add(Go); let ig = 0, caen = false;
  const gota = (p, v, r) => { const q = GG[ig = (ig + 1) % NG]; q.on = true; q.p.copy(p); q.v.copy(v); q.r = r; caen = true; };
  // ---- quemadura en el suelo
  const tq = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), I = x.createImageData(n, n), az = Array.from({ length: 128 }, Math.random); const ru = (a, f) => { const v = a * f, i = Math.floor(v), k = v - i, s = k * k * (3 - 2 * k); return az[(i % f + f) % f] * (1 - s) + az[((i + 1) % f + f) % f] * s; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u) / 6.2832 + .5, ray = ru(a, 23) * .5 + ru(a, 61) * .3 + ru(a, 7) * .2, e = C((.42 + ray * .5 - r) / .38, 0, 1); I.data[(j * n + i) * 4 + 3] = 255 * Math.min(.9, e * e * (3 - 2 * e)) * (.82 + .18 * Math.random()); } x.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); })();
  const Qm = Array.from({ length: NM }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tq, color: 0x050403, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.visible = false; m.renderOrder = -1; m.userData.sinAO = true; m.raycast = () => {}; grupo.add(m); return { m, t: 9 }; }); let im = 0;

  /** voluta de humo con bulto: los últimos fotogramas de la explosión, ya apagados, pasados despacio */
  const bulto = T => { const s = S.chica, f0 = rnd(11, 15); return { sec: s, f0, fps: (s.n - 2 - f0) / T, calor: 0 }; };
  const H = {
    /** durante la carga: enseña de golpe todo lo que se usa (texturas, sombreadores, restos) para que la primera explosión no dé un tirón. dibuja = () => P.co.render() */
    calentar(dibuja, p = cam.getWorldDirection(new V3()).multiplyScalar(3).add(cam.position)) { H.explosion(p, { tipo: 'grande' }); H.explosion(p, { tipo: 'chica' }); H.llama(p); H.humo(p, { tipo: 'denso' }); H.humo(p, { tipo: 'fino' }); H.vapor(p); H.chispazo(p); H.polvo(p); H.aceite(p); for (let i = 0; i < 6; i++) { H.paso(1 / 20); dibuja(); } H.limpiar(); H.paso(1e-3); dibuja(); },
    /** (x, z) => alto del suelo, si no es llano: propio.pisar en la calle */ pisar: null,
    grupo, pase, luces, luz: golpe, luzFuego: hogar, caja, vivas: P, material: mat, info: S,
    /** va detrás de la oclusión y delante de la bruma. La profundidad se pide a la oclusión en cada imagen: unos sitios la dibujan aparte y otros aprovechan la de la escena */
    montar(P) { pase.prof = () => P.ao.gtaoMaterial.uniforms.tDepth.value; P.co.insertPass(pase, 2); },
    /** un soplo. Los mismos números que F.humo: k cuántos, tam y crece en metros, op, c color, vida y vel */
    suelto(p, n = Y, o = {}) {
      const { k = 1, tam = .12, crece = .7, op = .35, c = 0x8a8172, vida = 1.1, vel = .5 } = o, fino = op < .3 || tam < .1;
      for (let i = 0; i < k; i++) una({ sec: fino ? (Math.random() < .6 ? S.fino : S.jiron) : Math.random() < .7 ? S.denso : S.fino, p: _p.copy(p).addScaledVector(n, .03 + tam * .2), v: _s.copy(n).multiplyScalar(vel * rnd(.5, 1.3)).add(_b.set(rnd(-.12, .12), rnd(.02, .2), rnd(-.12, .12))), T: vida * rnd(.9, 1.5), a: tam * rnd(1, 1.6), b: tam + crece * rnd(.9, 1.4), op: Math.min(.95, op * 1.5), c, roce: 1.8, sube: .12, entra: .06, sale: .25, fps: 16, suave: .12 + tam * .4 });
    },
    /** penacho continuo. tipo 'denso' (algo que arde sin llama) o 'fino' (robot tocado, cañón caliente) */
    humo(p, o = {}) { const fino = o.tipo === 'fino', e = { p: p.clone(), k: 1, n: 0, tam: 1, color: fino ? 0xb4afa6 : 0x6a625a, vel: fino ? .46 : .95, viento: new V3(), ...o, fin: false, parar() { e.fin = true; } };
      e.paso = dt => { const s = e.tam; for (e.n += dt * (fino ? 7 : 7.5) * e.k; e.n >= 1; e.n--) una(fino
        ? { sec: Math.random() < .55 ? S.jiron : S.fino, p: _p.copy(e.p).add(_b.set(rnd(-.03, .03) * s, .04 * s, rnd(-.03, .03) * s)), v: _s.set(rnd(-.05, .05), e.vel * rnd(.85, 1.2), rnd(-.05, .05)).add(e.viento), T: rnd(2.6, 3.8), a: .13 * s, b: rnd(.7, 1.05) * s, op: rnd(.34, .52), c: e.color, roce: .25, vaga: .22, entra: .08, sale: .2, fps: 13, suave: .14, cresta: 1.6 }
        : { sec: Math.random() < .5 ? S.denso : S.fino, fps: 12, ...(Math.random() < .4 ? bulto(5) : 0), p: _p.copy(e.p).add(_b.set(rnd(-.12, .12) * s, .1 * s, rnd(-.12, .12) * s)), v: _s.set(rnd(-.12, .12), e.vel * rnd(.85, 1.25), rnd(-.12, .12)).add(e.viento), T: rnd(4, 5.6), a: .42 * s, b: rnd(1.5, 2.1) * s, op: rnd(.55, .75), c: e.color, roce: .22, vaga: .2, entra: .07, sale: .3, suave: .3 * s, cresta: 1.5 }); }; em.push(e); return e; },
    /** una llama suelta: vela gorda, trapo, tubo de gas */
    llama(p, o = {}) { return arder(p, { tam: .45, lenguas: 1, ...o }); },
    /** hoguera, bidón, charco: varias llamas, fuego que sube, su humo y su luz */
    fuego(p, o = {}) { return arder(p, { tam: 1, lenguas: 5, ...o }); },
    // ---- los pequeños, para el combate. (p, n, o): punto, hacia dónde sale y opciones
    /** chorro de vapor a presión, continuo: junta rota, hidráulica pinchada. n = dirección; tam 1 = metro y medio de chorro. dura: segundos (sin él, hasta parar()) */
    vapor(p, n = Y, o = {}) { const e = { p: p.clone(), dir: n.clone().normalize(), k: 1, n: 0, v: 0, t: 0, tam: 1, dura: Infinity, color: 0xffffff, nc: 0, ...o, fin: false, parar() { e.apaga = true; } };
      e.paso = dt => { e.t += dt; if (e.t > e.dura) e.apaga = true; e.v += ((e.apaga ? 0 : e.k) - e.v) * (1 - Math.exp(-(e.apaga ? 6 : 22) * dt)); if (e.apaga && e.v < .04) { e.fin = true; return; } const s = e.tam, w = 7.2 * s * (.55 + .45 * e.v) * (1 + .1 * Math.sin(e.t * 47));
        for (e.nc += dt * 130 * e.v; e.nc >= 1; e.nc--) { const at = rnd(0, dt); una({ sec: S.jiron, p: _p.copy(e.p).addScaledVector(e.dir, w * at), v: _s.copy(e.dir).multiplyScalar(w * rnd(.95, 1.05)), a: .045 * s, b: rnd(.24, .34) * s, T: rnd(.1, .27), op: .8, c: e.color, claro: .25, roce: 2, vaga: 0, entra: 0, sale: .35, fps: 40, suave: .04 * s, cresta: .3 }); }   // la aguja: junto a la boca va tan rápido que se ve maciza
        for (e.n += dt * 46 * e.v; e.n >= 1; e.n--) { const v = w * rnd(.85, 1.12), at = rnd(0, dt); una({ sec: Math.random() < .5 ? S.jiron : S.fino, p: _p.copy(e.p).addScaledVector(e.dir, .03 * s + v * at), v: _s.copy(e.dir).multiplyScalar(v).add(_b.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(.42 * s)), a: .05 * s, b: rnd(.42, .72) * s, T: rnd(.5, 1.05), op: rnd(.6, .85), c: e.color, claro: .25, roce: 4.6, sube: .7, vaga: .5, entra: .01, sale: .12, fps: 26, suave: .05 + .06 * s, cresta: 1.1 }); } }; em.push(e); return e; },
    /** un chispazo de corriente: arco azulado que parpadea, chispas y su luz */
    chispazo(p, n = Y, o = {}) { const { tam = 1, chispas = 26, humo = true } = o, q = p.clone(), d = n.clone(), luz = i => { if (des.t < des.d && !des.arco) return; des.t = 0; des.i = i; des.d = .16; des.arco = true; des.p.copy(q).addScaledVector(d, .12); };
      const da = i => { luz(i * 15 * tam); una({ sec: null, p: _a.copy(q).addScaledVector(d, .02), a: .16 * tam * i, b: .3 * tam * i, T: .05, op: 1, br: 5 * i, c: 0xbfd8ff, suave: .1, entra: 0, sale: 0, wg: 0, vaga: 0 }); F?.chispas?.(q, d, chispas * i * .6 | 0, .75, 0xcfe2ff); F?.chispas?.(q, d, chispas * i * .5 | 0, .55, 0xffa040); };
      da(1); luego(rnd(.05, .09), () => da(.55)); if (Math.random() < .7) luego(rnd(.13, .22), () => da(.8)); if (humo) luego(.06, () => { for (let i = 0; i < 3; i++) una({ sec: S.jiron, p: q, v: _s.copy(d).multiplyScalar(.25).add(_b.set(rnd(-.08, .08), rnd(.25, .5), rnd(-.08, .08))), a: .05 * tam, b: rnd(.28, .45) * tam, T: rnd(.9, 1.6), op: .34, c: 0x9aa0a8, roce: .8, vaga: .3, entra: .05, sale: .2, fps: 18, suave: .06 }); }); },
    /** cable pelado: chispazos sueltos, a destiempo, hasta parar(). cada: segundos de media entre uno y otro; suena(p) para el sonido */
    cable(p, n = Y, o = {}) { const e = { p: p.clone(), dir: n.clone().normalize(), cada: 1.4, tc: 0, suena: null, ...o, fin: false, parar() { e.fin = true; } }; e.paso = dt => { if ((e.tc -= dt) > 0) return; H.chispazo(e.p, e.dir, o); e.suena?.(e.p); e.tc = Math.random() < .3 ? rnd(.12, .3) : e.cada * rnd(.5, 1.6); }; em.push(e); return e; },
    /** golpe o bala en pared: nube que sale, polvo que resbala hacia abajo y cascarillas. tam 1 = puñetazo de máquina; .4 = bala */
    polvo(p, n = Y, o = {}) { const { tam = 1, c = 0xb8ac96, restos = true } = o, s = tam, q = p.clone(), d = n.clone().normalize(), u = new V3(d.y, d.z, d.x).cross(d).normalize(), w = u.clone().cross(d), k = 7 + Math.round(8 * Math.min(1.5, s)), a0 = rnd(0, 6.3);
      for (let i = 0; i < k; i++) { const a = a0 + (i + rnd(-.3, .3)) * 6.283 / k, l = rnd(.7, 1.7) * s; una({ sec: Math.random() < .6 ? S.denso : S.fino, p: _a.copy(q).addScaledVector(d, .05 * s), v: _b.copy(d).multiplyScalar(rnd(.7, 2.1) * s).addScaledVector(u, Math.cos(a) * l).addScaledVector(w, Math.sin(a) * l), a: .2 * s, b: rnd(.6, 1.05) * s, T: rnd(1, 2.2), op: rnd(.65, .9), c, claro: .2, roce: 4, sube: -.12, vaga: .06, entra: .02, sale: .12, fps: 18, suave: .1 * s, cresta: 3.2 }); }
      if (Math.abs(d.y) < .6) for (let i = 0; i < 3; i++) luego(rnd(.04, .22), () => una({ sec: S.jiron, p: _a.copy(q).addScaledVector(d, .07 * s).addScaledVector(u, rnd(-.12, .12) * s), v: _b.set(0, -rnd(.3, .8) * s, 0), a: .12 * s, b: rnd(.4, .6) * s, T: rnd(1, 1.7), op: rnd(.3, .45), c, roce: .8, sube: -.35, vaga: .04, sale: .2, fps: 14, suave: .08, alto: 1.4, vert: 1 }));
      if (restos) for (let i = 0, m = Math.round(3 + 6 * Math.min(1.4, s)); i < m; i++) resto(_a.copy(q).addScaledVector(d, .04), _b.copy(d).multiplyScalar(rnd(.6, 2.6)).add(_s.set(rnd(-1, 1), rnd(-.3, 1.7), rnd(-1, 1))), Math.pow(Math.random(), 2) * .02 * s + .005, _c.set(c).multiplyScalar(.45).getHex(), 0); },
    /** salpicadura de aceite: gotas negras que brillan, estirón y neblina. Con H.gota = A.chorro las gotas son las del juego, con charco y fuego; sin él, unas propias que dejan lunares en suelo y paredes */
    aceite(p, n = Y, o = {}) { const { tam = 1, k = 46, fuerza = 1 } = o, d = n.clone().normalize(); for (let i = 0; i < k; i++) { const v = _b.set(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)).multiplyScalar(.5).add(d).multiplyScalar(rnd(.7, 3.6) * fuerza).add(_s.set(0, rnd(.1, 1.1), 0)); H.gota ? H.gota(p, v) : gota(p, v, Math.pow(Math.random(), 1.8) * .0085 * tam + .0028); }
      for (let i = 0; i < 4; i++) una({ sec: i % 2 ? S.jiron : S.fino, p: _a.copy(p).addScaledVector(d, .05 * tam), v: _b.copy(d).multiplyScalar(rnd(1, 2.6) * fuerza).add(_s.set(rnd(-.4, .4), rnd(0, .5), rnd(-.4, .4))), a: .06 * tam, b: rnd(.35, .55) * tam, T: rnd(.35, .6), op: .85, c: 0x140e0a, roce: 4, sube: -1.5, vaga: 0, entra: .01, sale: .15, fps: 34, suave: .05, cresta: 2.5 }); },
    /** gota del juego: A.chorro de aceite.js */ gota: null,
    explosion(p, { tipo = 'grande', tam = 1, suelo = H.pisar?.(p.x, p.z) ?? 0, restos = true, marca = true } = {}) {
      const G = tipo === 'grande', s = tam * (G ? 1 : .62), o = _p.copy(p).clone(); o.y = Math.max(o.y, suelo + .45 * s); des.t = 0; des.arco = false; des.i = (G ? 60 : 26) * tam * tam; des.d = G ? 1.25 : .8; des.p.copy(o).setY(Math.max(o.y, suelo + .9 * s));
      const bajo = o.y - suelo < 1.6 * s, seca = G ? S.grande : S.chica;
      // 1. destello
      una({ sec: null, p: o, a: 2.2 * s, b: 3.8 * s, T: .1, op: 1, br: G ? 4.5 : 3, c: 0xffd9a8, suave: 1.2 * s, entra: 0, sale: 0, wg: 0, sube: 0, vaga: 0 });
      // 2. bola: una grande que manda y otras alrededor, cada una por su lado, para que tenga bulto al moverte
      una({ sec: seca, p: _a.copy(o).setY(o.y + .12 * s), v: _b.set(0, .5 * s, 0), a: 2.7 * s, b: 3.9 * s, T: seca.n / seca.fps * 1.3, fps: seca.fps * .8, op: 1, br: 1, c: 0x6a6058, entra: 0, sale: .72, giro: rnd(-.4, .4), wg: .05, roce: 1.5, vaga: 0, suave: .55 * s, cresta: 5 });
      const nb = G ? 6 : 4, a0 = rnd(0, 6.3); for (let i = 0; i < nb; i++) { const a = a0 + (i + rnd(-.25, .25)) * 6.283 / nb, u = rnd(-.2, .9), d = new V3(Math.cos(a), u, Math.sin(a)), se = i % 3 ? S.chica : seca; luego(rnd(0, G ? .09 : .05), () => una({ sec: se, p: _a.copy(o).addScaledVector(d, .26 * s), v: _b.copy(d).multiplyScalar(rnd(1.5, 3.1) * s), a: .9 * s, b: rnd(1.4, 2.2) * s, T: se.n / se.fps * rnd(.85, 1.15), fps: se.fps * rnd(.92, 1.2), op: 1, br: rnd(.8, 1.15), c: 0x5c534b, entra: 0, sale: .68, roce: 4.5, sube: .6, vaga: 0, suave: .4 * s, cresta: 6 })); }
      // 3. humo que se queda: nace dentro de la bola cuando se apaga, sube, topa con el techo y se aclara
      const nh = G ? 22 : 11; for (let i = 0; i < nh; i++) luego(.22 + i / nh * (G ? 1. : .6), () => { const q = alAzar(o, .62 * s, .7); q.y += .35 * s; const n = _s.copy(q).sub(o).normalize().clone(); const T = rnd(4.5, 8.5) * (G ? 1 : .7), z = Math.random(); una({ sec: z < .5 ? S.denso : S.fino, fps: rnd(9, 14), ...(z > .62 ? bulto(T) : 0), p: q, v: _b.copy(n).multiplyScalar(rnd(.4, 1.1) * s).setY(rnd(.35, 1.1) * s), n, kn: .55, a: rnd(.9, 1.3) * s, b: rnd(2.1, 3.2) * s, T, op: rnd(.5, .78), c: Math.random() < .6 ? 0x5e564e : 0x7d7468, claro: .3, roce: .9, sube: .1, vaga: .16, entra: .1, sale: .22, suave: .45 * s, cresta: 2 }); });
      // 4. polvo: el anillo que barre el suelo y lo que se desprende del techo
      if (bajo) { const np = G ? 20 : 11, b0 = rnd(0, 6.3); for (let i = 0; i < np; i++) { const a = b0 + (i + rnd(-.4, .4)) * 6.283 / np, v = rnd(3.6, 6.4) * s; una({ sec: Math.random() < .6 ? S.denso : S.fino, p: _a.set(o.x + Math.cos(a) * .35 * s, suelo + .14 * s, o.z + Math.sin(a) * .35 * s), v: _b.set(Math.cos(a) * v, rnd(.1, .5), Math.sin(a) * v), a: .3 * s, b: rnd(1., 1.7) * s, T: rnd(1.7, 3.4), op: rnd(.4, .62), c: 0xa89a82, roce: 3.4, sube: .06, vaga: .05, entra: .05, sale: .15, fps: 16, alto: .72, suave: .22, cresta: 3 }); } }
      if (caja && caja.max.y - o.y < 4.5) for (let i = 0; i < (G ? 9 : 4); i++) luego(rnd(.08, .5), () => { const q = alAzar(o, 1.9 * s, 0); q.y = caja.max.y - .12; una({ sec: Math.random() < .5 ? S.jiron : S.fino, p: q, v: _b.set(0, -rnd(.4, 1.), 0), a: .25, b: rnd(.7, 1.3), T: rnd(1.6, 2.8), op: rnd(.3, .5), c: 0xb8ac96, roce: .5, sube: -.25, vaga: .06, sale: .2, fps: 14, suave: .2, alto: 1.35, vert: 1 }); });
      // 5. chispas y restos
      F?.chispas?.(o, Y, G ? 130 : 60, G ? 2.1 : 1.5); if (restos) { const n = G ? 30 : 14; for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), v = rnd(2.5, 7.5) * Math.sqrt(s), e = i < (G ? 6 : 3); resto(_a.set(o.x + rnd(-.2, .2), Math.max(suelo + .08, o.y + rnd(-.2, .2)), o.z + rnd(-.2, .2)), _b.set(Math.cos(a) * v, rnd(1.8, 6.5) * Math.sqrt(s), Math.sin(a) * v), Math.pow(Math.random(), 2.5) * .032 + (e ? .022 : .009), Math.random() < .6 ? 0x3c362f : 0x161412, e); } }
      if (marca && bajo) { const m = Qm[im = (im + 1) % NM]; m.t = 0; m.m.visible = true; m.m.position.set(o.x, suelo + .004, o.z); m.m.rotation.y = rnd(0, 6.3); m.m.scale.set(1, 1, 1).multiplyScalar(rnd(2.3, 2.8) * s); m.m.scale.y = 1; m.m.updateMatrix(); const q = m.m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { if (H.pisar) { _a.set(q.getX(i), 0, q.getZ(i)).applyMatrix4(m.m.matrix); q.setY(i, H.pisar(_a.x, _a.z) - suelo + .008); } else q.setY(i, 0); } q.needsUpdate = true; }
      return { p: o, fuerza: G ? tam : tam * .5 };
    },
    limpiar() { P.length = libres.length = em.length = cola.length = 0; des.t = 9; golpe.intensity = hogar.intensity = hg.f = 0; for (const r of RR) r.on = false; for (let i = 0; i < NR; i++) Re.setMatrixAt(i, _m.makeScale(0, 0, 0)); Re.instanceMatrix.needsUpdate = true; for (const q of GG) q.on = false; for (let i = 0; i < NG; i++) Go.setMatrixAt(i, _m.makeScale(0, 0, 0)); Go.instanceMatrix.needsUpdate = true; for (const m of Qm) { m.t = 9; m.m.visible = false; } g.instanceCount = 0; pase.activo = false; },
    paso(dt) {
      t += dt; for (let i = cola.length - 1; i >= 0; i--) if (cola[i].t <= t) cola.splice(i, 1)[0].f(); hg.w = 0; for (let i = em.length - 1; i >= 0; i--) { em[i].paso(dt); if (em[i].fin) em.splice(i, 1); }
      // luces
      des.t += dt; { const k = des.t; let I = 0; if (k < des.d) { I = des.i * (Math.exp(-k / .055) + .3 * Math.exp(-k / .3) * (1 + .25 * Math.sin(k * 61) * Math.sin(k * 23))) * (1 - su(.6, 1, k / des.d)); golpe.position.copy(des.p).setY(des.p.y + k * .5); golpe.color.copy(des.arco ? arco : vivo).lerp(des.arco ? arco2 : frio, su(.05, .8, k / des.d)); } golpe.intensity = I; }
      hg.f += ((hg.w ? Math.min(9, hg.w) : 0) - hg.f) * (1 - Math.exp(-9 * dt)); if (hg.w) hogar.position.set(hg.x / hg.w + Math.sin(t * 9) * .025, hg.y / hg.w, hg.z / hg.w + Math.cos(t * 7.6) * .025); hogar.intensity = hg.f > .01 ? hg.f * (.84 + .12 * Math.sin(t * 11 + 2 * Math.sin(t * 5.3)) + .08 * Math.sin(t * 23.7)) : 0;
      // restos
      if (vivos) { vivos = false; for (let i = 0; i < NR; i++) { const r = RR[i]; if (!r.on || r.quieto) continue; vivos = true; r.t += dt; r.v.y -= 9.8 * dt; r.p.addScaledVector(r.v, dt); const w = r.w.length(); if (w > .01) r.q.premultiply(_q.setFromAxisAngle(_s.copy(r.w).divideScalar(w), w * dt)); if (r.estela && r.t < .9 && (r.te -= dt) < 0) { r.te = .035; una({ sec: Math.random() < .5 ? S.fino : S.jiron, p: r.p, v: _b.copy(r.v).multiplyScalar(.12), a: .1, b: rnd(.3, .5), T: rnd(.8, 1.6), op: .5 * (1 - r.t), c: 0x4a433b, roce: 2, sube: .1, sale: .1, entra: .03, fps: 18, suave: .1 }); }
          const pi = H.pisar ? H.pisar(r.p.x, r.p.z) : 0; if (r.p.y < pi + r.h) { r.p.y = pi + r.h; r.v.y *= -.32; r.v.x *= .6; r.v.z *= .6; r.w.multiplyScalar(.45); if (++r.b > 5 || r.v.lengthSq() < .02) { r.quieto = true; } } if (caja) for (const k of ['x', 'z']) if (r.p[k] < caja.min[k] + .03 || r.p[k] > caja.max[k] - .03) { r.p[k] = C(r.p[k], caja.min[k] + .03, caja.max[k] - .03); r.v[k] *= -.35; } Re.setMatrixAt(i, _m.compose(r.p, r.q, r.s)); } Re.instanceMatrix.needsUpdate = true; }
      if (caen) { caen = false; for (let i = 0; i < NG; i++) { const q = GG[i]; if (!q.on) continue; caen = true; q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); const pi = H.pisar ? H.pisar(q.p.x, q.p.z) : 0, v = q.v.length(); let pega = q.p.y < pi + .003; if (pega) { q.p.y = pi + .003; _s.copy(Y); } else if (caja) for (const k of ['x', 'z']) if (q.p[k] < caja.min[k] + .004 || q.p[k] > caja.max[k] - .004) { const s = q.p[k] < 0 ? 1 : -1; q.p[k] = C(q.p[k], caja.min[k] + .004, caja.max[k] - .004); _s.set(0, 0, 0)[k] = s; pega = true; break; }
          if (pega) { q.on = false; const e = q.r * rnd(2, 4.6); _m.compose(q.p, _q.setFromUnitVectors(Y, _s), _a.set(e, .0016, e * rnd(.8, 1.5))); } else { const l = 1 + Math.min(.9, v * .22); _m.compose(q.p, _q.setFromUnitVectors(Y, _s.copy(q.v).divideScalar(v || 1)), _a.set(q.r / Math.sqrt(l), q.r * l, q.r / Math.sqrt(l))); } Go.setMatrixAt(i, _m); } Go.instanceMatrix.needsUpdate = true; }
      for (const m of Qm) if (m.t < .5) { m.t += dt; m.m.material.opacity = su(.05, .4, m.t) * .92; }
      // partículas
      for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; q.t += dt; if (!q.fija && q.t >= q.T) { libres.push(q); P[i] = P[P.length - 1]; P.pop(); continue; }
        const k = q.fija ? 0 : q.t / q.T, e = Math.exp(-q.roce * dt); q.v.multiplyScalar(e); q.v.y += q.sube * dt; if (q.vaga) { const s = q.f0 * 3.1, u = q.vaga * dt; q.v.x += u * Math.sin(q.p.y * 2.3 + t * .9 + s) * 1.2; q.v.z += u * Math.cos(q.p.y * 1.9 - t * .7 + s * 1.7) * 1.2; } q.p.addScaledVector(q.v, dt); q.giro += q.wg * dt; q.R = q.fija ? q.a : q.a + (q.b - q.a) * (1 - Math.exp(-q.cresta * k)) / (1 - Math.exp(-q.cresta)); if (!q.fija) encajar(q, q.R);
        if (aire && (q.luzYa -= dt) <= 0) { aire(q.p, q); q.luzYa = rnd(.18, .3); if (i % 7 === 0) { med.rgb.copy(q.rgb); med.dir.copy(q.dir); } } }
      pase.activo = P.length > 0; if (!P.length) { g.instanceCount = 0; return; }
      // de lejos a cerca
      cam.updateMatrixWorld(); const mv = cam.matrixWorldInverse.elements; for (const q of P) q.z = mv[2] * q.p.x + mv[6] * q.p.y + mv[10] * q.p.z + mv[14] + (q.sec ? 0 : 1); P.sort((a, b) => a.z - b.z); let n = 0;
      for (const q of P) { const k = q.fija ? .3 : q.t / q.T, s = q.sec, op = q.op * (q.entra ? su(0, q.entra, k) : 1) * (q.sale < 1 ? 1 - su(q.sale, 1, k) : 1) * (q.kf ?? 1); if (op < .004 || q.z > q.R) continue; let f = 0, f2 = 0, m = 0; if (s) { const x = q.f0 + q.t * (q.fps ?? s.fps), y = s.bucle ? x % s.n : Math.min(x, s.n - 1.001); f = Math.floor(y); m = y - f; f2 = s.bucle ? (f + 1) % s.n : Math.min(f + 1, s.n - 1); }
        const cl = 1 + q.claro * k * 2.2; A.aP.setXYZW(n, q.p.x, q.p.y, q.p.z, q.R * q.esp); A.aF.setXYZW(n, s ? s.c0 + f : 0, s ? s.c0 + f2 : 0, m, s ? s.tex : 3); A.aV.setXYZW(n, q.giro, op, q.br, q.suave); A.aC.setXYZW(n, q.c.r * cl, q.c.g * cl, q.c.b * cl, s ? s.capa + f : 0); A.aN.setXYZW(n, q.n.x, q.n.y, q.n.z, q.kn); A.aA.setXYZW(n, q.rgb.x, q.rgb.y, q.rgb.z, q.calor); A.aD.setXYZW(n, q.dir.x, q.dir.y, q.dir.z, 0); A.aX.setXYZW(n, s ? s.flujo : 0, q.alto, q.hueca || 0, q.vert); n++; }
      g.instanceCount = n; for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * 4); A[k].needsUpdate = true; } alumbrar();
    }
  };

  function arder(p, o) {
    const e = { p: p.clone(), k: 1, luz: 1, humo: 1, chispas: 1, ...o, fin: false, parar() { e.apaga = true; }, L: [], nF: 0, nH: 0, tC: .3, v: 0 }, s = e.tam, solo = e.lenguas === 1;
    for (let i = 0; i < e.lenguas; i++) { const a = i / e.lenguas * 6.283 + rnd(-.4, .4), r = solo ? 0 : (i ? rnd(.2, .34) : .04) * s, q = una({ sec: S.llama, p: e.p, fija: true, a: s * (solo ? 1.05 : i ? rnd(.7, 1.15) : 1.45), op: solo ? 1 : .8, br: solo ? 1 : .8, calor: solo ? .85 : .74, c: 0x4a4038, giro: 0, wg: 0, vert: 1, hueca: .55, suave: .16 * s, fps: rnd(15, 20), roce: 0, vaga: 0, alto: solo ? 1.05 : rnd(1.15, 1.5) }); if (q) { q.o = [Math.cos(a) * r, Math.sin(a) * r]; q.dueno = e; e.L.push(q); } }
    e.paso = dt => { e.v += ((e.apaga ? 0 : e.k) - e.v) * (1 - Math.exp(-3.5 * dt)); if (e.apaga && e.v < .02) { e.fin = true; for (const q of e.L) if (q.dueno === e) { q.fija = false; q.t = q.T = 1; q.dueno = null; } return; } const v = e.v;
      for (const q of e.L) { const z = q.a * q.alto * .4; q.p.set(e.p.x + q.o[0], e.p.y + z * 1. - .02 * s, e.p.z + q.o[1]); q.kf = v; }
      if (!solo) for (e.nF += dt * 15 * v; e.nF >= 1; e.nF--) una({ sec: S.fuego, p: _p.copy(e.p).add(_b.set(rnd(-.24, .24) * s, rnd(.08, .2) * s, rnd(-.24, .24) * s)), v: _s.set(rnd(-.1, .1), rnd(.9, 1.5), rnd(-.1, .1)).multiplyScalar(s), a: .55 * s, b: rnd(.3, .6) * s, T: rnd(.45, .8), op: .42, br: .85, calor: .62, c: 0x4a4038, hueca: .5, roce: .6, sube: .8, vaga: .5, entra: .18, sale: .3, fps: 32, suave: .14 * s, alto: 1.25 });
      for (e.nH += dt * (solo ? 3.4 : 6) * e.humo * v; e.nH >= 1; e.nH--) una(solo ? { sec: S.jiron, p: _p.copy(e.p).add(_b.set(0, .55 * s, 0)), v: _s.set(0, .5, 0), a: .14 * s, b: 1.3 * s, T: rnd(1.6, 2.4), op: .34, c: 0x7a7268, roce: .3, vaga: .25, entra: .15, sale: .2, fps: 14, suave: .12, cresta: 1.5 } : { sec: Math.random() < .5 ? S.denso : S.fino, fps: 13, ...(Math.random() < .4 ? bulto(4) : 0), p: _p.copy(e.p).add(_b.set(rnd(-.12, .12) * s, rnd(.75, 1.) * s, rnd(-.12, .12) * s)), v: _s.set(rnd(-.12, .12), rnd(.9, 1.3), rnd(-.12, .12)), a: .5 * s, b: rnd(1.5, 2.2) * s, T: rnd(3, 4.6), op: .5, c: 0x574f47, claro: .25, roce: .35, vaga: .22, entra: .16, sale: .25, suave: .3, cresta: 1.5 });
      if (!solo && e.chispas && (e.tC -= dt) < 0) { e.tC = rnd(.1, .45); F?.chispas?.(_p.copy(e.p).add(_b.set(rnd(-.15, .15) * s, .3 * s, rnd(-.15, .15) * s)), Y, 1 + (Math.random() * 2 | 0), .32, 0xff7a22); }
      const w = e.luz * v * (solo ? 1.5 : 6.5) * s; hg.x = (hg.w ? hg.x : 0) + e.p.x * w; hg.y = (hg.w ? hg.y : 0) + (e.p.y + .5 * s) * w; hg.z = (hg.w ? hg.z : 0) + e.p.z * w; hg.w += w; }; em.push(e); return e;
  }
  // ---- las luces de la escena que encienden el humo, con la sombra de las dos primeras que la tengan
  function alumbrar() {
    const u = mat.uniforms; let n = 0, k = 0; for (const l of [golpe, hogar, ...H.luces]) { if (!l || n >= NL || !l.visible || !(l.intensity > .001)) continue; let s = -1; const m = l.shadow; if (l.castShadow && m?.map && k < 2) { s = k++; u['tS' + s].value = m.map.texture; u.mS.value[s].copy(m.matrix); } u.uLc.value[n].set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, s);
      if (l.isDirectionalLight) { l.target.getWorldPosition(_b); l.getWorldPosition(_a).sub(_b).normalize(); u.uLp.value[n].set(_a.x, _a.y, _a.z, 0); } else { l.getWorldPosition(_a); u.uLp.value[n].set(_a.x, _a.y, _a.z, l.isSpotLight ? 2 : 1); u.uLi.value[n].set(1, l.distance || 0); if (l.isSpotLight) { l.target.getWorldPosition(_b).sub(_a).normalize(); u.uLd.value[n].set(_b.x, _b.y, _b.z, Math.cos(l.angle)); u.uLi.value[n].x = Math.cos(l.angle * (1 - l.penumbra)); } } n++; } u.uNL.value = n;
  }
  // el primer uso compila y sube las texturas: se hace ahora y no con la primera explosión
  for (const x of [...Q.T, Q.F]) renderer.initTexture(x); una({ p: new V3(0, -50, 0), T: .01 }); renderer.compile(esc, cam);
  return H;
}
