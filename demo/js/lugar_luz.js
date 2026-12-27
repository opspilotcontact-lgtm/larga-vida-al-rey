// La luz de un lugar: cada grupo de lámparas viene horneado aparte y en blanco y negro. Aquí se suman en una sola textura cuando alguno cambia,
// y los materiales la leen de tres maneras: por imagen (suelos y paredes), por vértice (todo lo que se repite) o del aire (lo que se mueve).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }', H = THREE.DataUtils.toHalfFloat, GAMA = 2.4;

/** Guarda N imágenes grises de cuatro en cuatro y las suma con su color y su fuerza en una textura de medio decimal. */
class Pagina {
  constructor(r, w, h, n, suave) {
    const f = suave ? THREE.LinearFilter : THREE.NearestFilter; this.r = r; this.capas = Array.from({ length: Math.ceil(n / 4) }, () => { const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: f, magFilter: f, generateMipmaps: false }); r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); return t; });
    this.sal = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: f, magFilter: f, generateMipmaps: false }); const k = this.capas.length;
    this.mete = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, c: { value: new THREE.Vector4() } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec4 c; void main(){ gl_FragColor = c * texture2D(t, vUv).r; }', depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
    this.suma = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.capas.map(c => c.texture) }, k: { value: Array.from({ length: k * 4 }, () => new THREE.Vector4()) } }, vertexShader: VS, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      fragmentShader: `varying vec2 vUv; uniform sampler2D t[${k}]; uniform vec4 k[${k * 4}]; void main(){ vec4 a = vec4(0.); vec4 v; ${this.capas.map((_, i) => `v = pow(texture2D(t[${i}], vUv), vec4(${GAMA.toFixed(1)})); a += v.x * k[${i * 4}] + v.y * k[${i * 4 + 1}] + v.z * k[${i * 4 + 2}] + v.w * k[${i * 4 + 3}];`).join('\n')} float l = dot(a.rgb, vec3(.2126, .7152, .0722)); gl_FragColor = vec4(a.rgb, l > 0. ? clamp(a.a / l, 0., 1.) : 1.); }` }));
  }
  poner(i, img) { const t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = this.sal.texture.minFilter; t.needsUpdate = true; const u = this.mete.material.uniforms; u.t.value = t; u.c.value.set(+(i % 4 === 0), +(i % 4 === 1), +(i % 4 === 2), +(i % 4 === 3)); const a = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(this.capas[i >> 2]); this.mete.render(this.r); this.r.autoClear = a; t.dispose(); img.close?.(); }
  sumar(ks) { this.suma.material.uniforms.k.value.forEach((v, i) => ks[i] ? v.copy(ks[i]) : v.set(0, 0, 0, 0)); this.r.setRenderTarget(this.sal); this.suma.render(this.r); this.r.setRenderTarget(null); }
}

export class Luz {
  /** info: lugar.json · media: página del mapa a la mitad */
  static async cargar(r, info, ruta, media, avance = () => {}, ganancia = {}) {
    const L = new Luz(); L.r = r; L.info = info; L.G = info.orden; L.nivel = Object.fromEntries(L.G.map(g => [g, 1])); L.col = L.G.map(g => new THREE.Color(info.luces[g].color)); L.k = L.G.map(g => info.luces[g].k * (ganancia[g] || 1)); const n = L.G.length;
    const bmp = async f => { const q = await fetch(ruta + f); if (!q.ok) throw new Error(f); return createImageBitmap(await q.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'none' }); }, P = 2048, pg = info.pagina && info.pagina > P ? info.pagina : P, m = media ? pg / 2 : pg;
    L.mapa = new Pagina(r, m, m, n, true); L.puntos = new Pagina(r, P, Math.ceil(info.n / P), n, false); const ts = [];
    // las sondas del aire se leen a mano: hacen falta en el procesador
    ts.push(bmp('luz_aire.webp').then(b => { const c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height).data, N = info.aire.n[0] * info.aire.n[1] * info.aire.n[2]; L.N = N; L.caras = new Float32Array(n * 6 * N); const T = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, GAMA)); for (let i = 0; i < L.caras.length; i++) L.caras[i] = T[d[i * 4]] * L.k[i / (6 * N) | 0]; }));
    L.G.forEach((g, i) => { if (info.luces[g].mapa) ts.push(bmp(`luz_m_${g}.webp`).then(b => L.mapa.poner(i, b))); if (info.luces[g].puntos) ts.push(bmp(`luz_p_${g}.webp`).then(b => L.puntos.poner(i, b))); }); let h = 0; await Promise.all(ts.map(t => t.then(() => avance(++h / ts.length))));
    const [x, y, z] = info.aire.n, vol = () => { const t = new THREE.Data3DTexture(new Uint16Array(x * y * z * 4), x, y, z); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; return t; }; L.volA = vol(); L.volB = vol(); L.A = new Float32Array(L.N * 4); L.B = new Float32Array(L.N * 4);
    L.u = { uLuzMapa: { value: L.mapa.sal.texture }, uPuntos: { value: L.puntos.sal.texture }, uVolA: { value: L.volA }, uVolB: { value: L.volB }, uVolMin: { value: new THREE.Vector3(...info.aire.min) }, uVolTam: { value: new THREE.Vector3(...info.aire.max).sub(new THREE.Vector3(...info.aire.min)) }, uT: { value: 0 }, uAbierta: { value: 1 }, uPuertaMin: { value: new THREE.Vector3(1e4, 0, 0) }, uPuertaMax: { value: new THREE.Vector3(1e4, 0, 0) } }; L.sucio = true; L.sumar(); return L;
  }
  /** Enciende, apaga o atenúa un grupo. v = 1 es como se horneó. No cuesta nada hasta el siguiente `sumar` */
  poner(g, v) { if (this.nivel[g] === undefined || this.nivel[g] === v) return; this.nivel[g] = v; this.sucio = true; }
  /** Una puerta: la luz se horneó con ella abierta. Dentro de su caja, al cerrarla, solo queda la de sus grupos propios. p = { min, max, propios } */
  conPuerta(p) { this.puerta = p; this.u.uPuertaMin.value.set(...p.min); this.u.uPuertaMax.value.set(...p.max); const { n, min, max } = this.info.aire, e = [0, 1, 2].map(i => (max[i] - min[i]) / n[i]); this.enPuerta = new Uint8Array(this.N); let q = 0; for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, q++) { const v = [x, y, z].map((c, i) => min[i] + (c + .5) * e[i]); this.enPuerta[q] = v.every((c, i) => c >= p.min[i] && c <= p.max[i]) ? 1 : 0; } this.sucio = true; }
  abrir(k) { if (this.u.uAbierta.value === k) return; this.u.uAbierta.value = k; this.sucio = true; }
  sumar() {
    if (!this.sucio) return false; this.sucio = false; const Pu = this.puerta, dentro = Pu && this.enPuerta; const ks = this.G.map((g, i) => { const c = this.col[i], q = new THREE.Vector4(c.r, c.g, c.b, !Pu || Pu.propios.includes(g) ? c.r * .2126 + c.g * .7152 + c.b * .0722 : 0); return q.multiplyScalar(this.nivel[g] * this.k[i]); }); this.mapa.sumar(ks); this.puntos.sumar(ks);
    const N = this.N, A = this.A.fill(0), B = this.B.fill(0), C = this.caras; this.G.forEach((g, i) => { const k = this.nivel[g]; if (!k) return; const c = this.col[i], l = c.r * .2126 + c.g * .7152 + c.b * .0722, o = i * 6 * N, pasa = Pu && !Pu.propios.includes(g) ? this.u.uAbierta.value : 1; for (let p = 0; p < N; p++) { const a = C[o + p], b = C[o + N + p], d = C[o + 2 * N + p], e = C[o + 3 * N + p], f = C[o + 4 * N + p], h = C[o + 5 * N + p], m0 = (a + b + d + e + f + h) / 6; if (!m0) continue; const kp = pasa < 1 && dentro[p] ? k * pasa : k, m = m0 * kp; const q = p * 4; A[q] += m * c.r; A[q + 1] += m * c.g; A[q + 2] += m * c.b; A[q + 3] += m * l; const s = kp * l * .5; B[q] += (a - b) * s; B[q + 1] += (d - e) * s; B[q + 2] += (f - h) * s; } });
    for (const [t, F] of [[this.volA, A], [this.volB, B]]) { const d = t.image.data; for (let i = 0; i < d.length; i++) d[i] = H(F[i]); t.needsUpdate = true; } return true;
  }
  /** Luz del aire en un punto: { rgb, lum, dir } */
  en(p, s = { rgb: new THREE.Vector3(), dir: new THREE.Vector3(), lum: 0 }) {
    const { n, min, max } = this.info.aire, f = [p.x, p.y, p.z].map((v, i) => Math.min(n[i] - 1.001, Math.max(0, (v - min[i]) / (max[i] - min[i]) * n[i] - .5))), i0 = f.map(Math.floor), t = f.map((v, i) => v - i0[i]); s.rgb.set(0, 0, 0); s.dir.set(0, 0, 0); s.lum = 0;
    for (let e = 0; e < 8; e++) { const a = e & 1, b = e >> 1 & 1, c = e >> 2, w = (a ? t[0] : 1 - t[0]) * (b ? t[1] : 1 - t[1]) * (c ? t[2] : 1 - t[2]), q = (Math.min(n[0] - 1, i0[0] + a) + n[0] * (Math.min(n[1] - 1, i0[1] + b) + n[1] * Math.min(n[2] - 1, i0[2] + c))) * 4; s.rgb.x += this.A[q] * w; s.rgb.y += this.A[q + 1] * w; s.rgb.z += this.A[q + 2] * w; s.lum += this.A[q + 3] * w; s.dir.x += this.B[q] * w; s.dir.y += this.B[q + 1] * w; s.dir.z += this.B[q + 2] * w; } return s;
  }
}

// ------------------------------------------------------------------ balanceo: todo lo que cuelga gira un pelo desde su carril
export const BALANCEO = `
attribute vec3 aBal; // alto del que cuelga, amplitud, fase
uniform float uT;
vec4 cuelga(vec4 p){ float h = (aBal.x - p.y) * aBal.y; if (h != 0.) { p.x += h * (sin(uT * 1.9 + aBal.z) + .35 * sin(uT * 3.1 + aBal.z * 2.3)); p.z += h * .7 * sin(uT * 1.7 + aBal.z * 1.7); } return p; }`;
const PROYECTA = `
vec4 enMundo = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  enMundo = instanceMatrix * enMundo;
#endif
enMundo = modelMatrix * enMundo;
#ifdef CUELGA
  enMundo = cuelga(enMundo);
#endif
vec4 mvPosition = viewMatrix * enMundo;
gl_Position = projectionMatrix * mvPosition;`;

const AIRE = `
uniform highp sampler3D uVolA, uVolB; uniform vec3 uVolMin, uVolTam;
vec3 luzAire(vec3 p, vec3 n){ vec3 q = (p + n * .22 - uVolMin) / uVolTam; vec4 a = texture(uVolA, q); vec3 b = texture(uVolB, q).xyz; return a.rgb * max(.05, 1. + dot(n, b) / max(a.w, 1e-6)); }
float relieve(vec3 p, vec3 n, vec3 g){ vec3 q = (p + g * .22 - uVolMin) / uVolTam; float a = max(texture(uVolA, q).w, 1e-6); vec3 b = texture(uVolB, q).xyz / a; return clamp(max(.12, 1. + dot(n, b)) / max(.12, 1. + dot(g, b)), .35, 1.9); }`;

/** Material de un lugar. modo: 'mapa' | 'puntos' (un índice por vértice) | 'gente' (tres índices y su peso) | 'aire'.
 *  op: { rect, sala, reflejo, cuelga, trasluz, hoja } */
export function vestir(m, modo, luz, op = {}) {
  const D = { mapa: 'LUZ_MAPA', puntos: 'LUZ_PUNTOS', gente: 'LUZ_GENTE', aire: 'LUZ_AIRE' }[modo], s0 = op.sala, U = { ...luz.u, uRect: { value: new THREE.Vector4(...(op.rect || [0, 0, 1, 1])) }, uSonda: s0.uSonda, uCajaMin: s0.uMin, uCajaMax: s0.uMax, uLumSonda: s0.uLum, uBase: { value: op.base || 0 }, uDorso: { value: op.dorso || 0 }, ...(op.reflejo ? op.reflejo.u : {}), ...(op.u || {}) };
  const def = [D, op.cuelga && 'CUELGA', op.reflejo && 'REFLEJO', op.trasluz && 'TRASLUZ', op.copias && 'POR_COPIA', op.hoja && 'HOJA'].filter(Boolean); m.userData.sala = s0;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const cab = def.map(d => '#define ' + d).join('\n') + '\n';
    s.vertexShader = cab + s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vMundo, vLuzV, vDorso; uniform vec4 uRect; varying vec2 vLuzUv; uniform highp sampler2D uPuntos; uniform float uBase, uDorso, uAbierta; uniform vec3 uPuertaMin, uPuertaMax;
      ${op.cuelga ? BALANCEO : ''}
      #ifdef LUZ_PUNTOS
        attribute float _luz;
      #endif
      #ifdef LUZ_GENTE
        attribute vec4 _luz;
      #endif
      #ifdef POR_COPIA
        attribute float aBase;
      #endif
      #ifdef HOJA
        attribute vec4 aHoja;
      #endif
      vec3 punto(float i){ int k = int(i + .5); vec4 c = texelFetch(uPuntos, ivec2(k & 2047, k >> 11), 0); return all(greaterThan(vMundo, uPuertaMin)) && all(lessThan(vMundo, uPuertaMax)) ? c.rgb * mix(c.a, 1., uAbierta) : c.rgb; }`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      #if defined(HOJA) && defined(USE_MAP)
        vMapUv = aHoja.xy + uv * aHoja.zw;
      #endif`)
      .replace('#include <project_vertex>', PROYECTA + `
      vMundo = enMundo.xyz; float b0 = uBase;
      #ifdef POR_COPIA
        b0 += aBase;
      #endif
      #ifdef LUZ_MAPA
        vLuzUv = uv * uRect.zw + vec2(uRect.x, 1. - uRect.y - uRect.w);
      #endif
      #ifdef LUZ_PUNTOS
        vLuzV = punto(b0 + _luz); 
        #ifdef TRASLUZ
          vDorso = punto(b0 + _luz + uDorso);
        #endif
      #endif
      #ifdef HOJA
        vLuzV = punto(b0);
      #endif
      #ifdef LUZ_GENTE
        { float w = _luz.w, a = floor(w / 64.) / 63., b = mod(w, 64.) / 63.; vLuzV = punto(b0 + _luz.x) * a + punto(b0 + _luz.y) * b + punto(b0 + _luz.z) * max(0., 1. - a - b); }
      #endif`).replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP) || defined(DISTANCE) || defined(USE_SHADOWMAP) || defined(USE_TRANSMISSION) || NUM_SPOT_LIGHT_COORDS > 0\n vec4 worldPosition = enMundo;\n#endif');
    s.fragmentShader = cab + s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundo, vLuzV, vDorso; varying vec2 vLuzUv; uniform sampler2D uLuzMapa; uniform vec3 uSonda, uCajaMin, uCajaMax; uniform float uLumSonda, uT, uAbierta; uniform vec3 uPuertaMin, uPuertaMax; ${AIRE}
      vec3 aLaCaja(vec3 r){ vec3 a = (uCajaMax - vMundo) / r, b = (uCajaMin - vMundo) / r, m = max(a, b); float t = clamp(min(m.x, min(m.y, m.z)), 0., 60.); return vMundo + r * t - uSonda; }
      ${op.reflejo ? op.reflejo.glsl : ''} ${op.cabeza || ''}`)
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', 'reflectVec = normalize(aLaCaja(inverseTransformDirection( reflectVec, viewMatrix )));'))
      .replace('#include <lights_fragment_maps>', `
      vec3 nM = inverseTransformDirection(geometryNormal, viewMatrix), gM = inverseTransformDirection(nonPerturbedNormal, viewMatrix), base;
      #if defined(LUZ_MAPA)
        { vec4 c = texture2D(uLuzMapa, vLuzUv); if (all(greaterThan(vMundo, uPuertaMin)) && all(lessThan(vMundo, uPuertaMax))) c.rgb *= mix(c.a, 1., uAbierta); base = c.rgb * relieve(vMundo, nM, gM); }
      #elif defined(LUZ_AIRE)
        base = luzAire(vMundo, nM);
      #elif defined(HOJA)
        base = vLuzV;
      #else
        base = max(vLuzV, vec3(0.)) * relieve(vMundo, nM, gM);
      #endif
      #ifdef TRASLUZ
        base = base * .3 + vDorso;
      #endif
      irradiance += base * PI;
      #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
        // el reflejo sigue a la luz del sitio. Lo pulido enseña la sala; lo áspero devuelve la luz que de verdad le llega ahí, venga de donde venga
        vec3 rM = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); float asp = smoothstep(.12, .55, material.roughness); vec3 q3 = (vMundo + gM * .25 - uVolMin) / uVolTam; float a0 = max(texture(uVolA, q3).w, 1e-6); vec3 b0 = texture(uVolB, q3).xyz / a0;
        vec3 local = base * clamp(max(.15, 1. + dot(rM, b0)) / max(.15, 1. + dot(nM, b0)), .4, 2.2);
        #ifdef REFLEJO
          vec3 pul = espejo(nM, material.roughness);
        #else
          vec3 pul = getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * clamp(mix(a0, dot(base, vec3(.2126, .7152, .0722)), .5) / max(uLumSonda, 1e-5), 0., 2.);
        #endif
        radiance += mix(pul, local * .85, asp * .85);
      #endif`);
    op.toque?.(s);
  };
  m.customProgramCacheKey = () => 'lugar' + def.join() + (op.clave || ''); m.needsUpdate = true; return m;
}

/** meshopt guarda las posiciones encogidas y la matriz que las devuelve a su sitio en el nodo. Aquí se deshace: la malla queda en sus metros, y las copias se colocan sin sorpresas */
export function enMetros(raiz) {
  raiz.updateMatrixWorld(true); raiz.traverse(m => {
    if (!m.isMesh) return; const a = m.geometry.attributes.position, p = new Float32Array(a.count * 3), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3);
    m.geometry = m.geometry.clone(); m.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); m.geometry.boundingBox = m.geometry.boundingSphere = null; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
  }); raiz.traverse(o => { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrix(); }); raiz.updateMatrixWorld(true); return raiz;
}
