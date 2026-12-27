// Lo que hay entre medias: el suelo que repite la nave hacia abajo y la bruma, encendida por la misma luz horneada.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const V3 = THREE.Vector3, VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';

/** Espejo plano a media resolución. Solo se dibuja si el suelo está a la vista. El material del suelo lo lee más o menos borroso según lo pulido que esté. */
export class Espejo {
  constructor(alto = 0) { this.alto = alto; this.cam = new THREE.PerspectiveCamera(); this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); this.ocultar = []; this.on = true; this.u = { tEspejo: { value: this.rt.texture }, mEspejo: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } };
    this.glsl = `uniform sampler2D tEspejo; uniform mat4 mEspejo; uniform vec2 uPx;
      vec3 espejo(vec3 n, float rug){ vec4 q = mEspejo * vec4(vMundo, 1.); vec2 u = q.xy / q.w + n.xz * .07; float s = rug * .34 + .004, l = max(rug * 7.5, log2(s / 6. / uPx.y)), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; vec3 a = vec3(0.); float w = 0.;
        // en un suelo gastado lo reflejado se estira hacia ti: trece lecturas a lo alto, con la borrosidad justa para que no se vean los escalones
        for (int i = -6; i <= 6; i++) { float t = (float(i) + j) / 6., k = exp(-t * t * 2.2); vec2 v = u + vec2(j * uPx.x * exp2(l) * .5, t * s * .5); vec3 c = textureLod(tEspejo, v, clamp(l, 0., 6.)).rgb; a += c / (1. + dot(c, vec3(.006))) * k; w += k; } return mix(a / w, textureLod(tEspejo, u, clamp(l + 3., 3., 7.)).rgb, .22); }`; }
  tam(w, h) { this.rt.setSize(Math.max(4, w >> 1), Math.max(4, h >> 1)); this.u.uPx.value.set(2 / w, 2 / h); }
  pintar(r, scene, cam) {
    const v = this.cam, p = new V3().setFromMatrixPosition(cam.matrixWorld), q = new V3(0, 0, -1).transformDirection(cam.matrixWorld), a = new V3(0, 1, 0).transformDirection(cam.matrixWorld); if (p.y < this.alto) return; v.position.set(p.x, 2 * this.alto - p.y, p.z); v.up.set(a.x, -a.y, a.z); v.lookAt(p.x + q.x, v.position.y - q.y, p.z + q.z); v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    this.u.mEspejo.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // sin plano de recorte: lo que haya bajo el suelo se lista en `ocultar`. El recorte oblicuo se comía el fondo de la nave
    const vis = this.ocultar.map(o => o.visible); this.ocultar.forEach(o => { o.visible = false; }); const s = r.shadowMap.autoUpdate, t = r.getRenderTarget(); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, v); r.setRenderTarget(t); r.shadowMap.autoUpdate = s; this.ocultar.forEach((o, i) => { o.visible = vis[i]; });
  }
}

/** Bruma: camina por cada rayo de cámara, a media resolución, leyendo la luz del aire. Si un tramo se apaga, su bruma también. */
export class Bruma extends Pass {
  constructor(cam, luz, prof, { densidad = .0055, color = [.86, .95, .92], luz: fuerza = 1, foco = null, largo = 46, techo = 1e4 } = {}) {
    super(); this.needsSwap = false; this.cam = cam; this.prof = prof; this.foco = foco; this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }); this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VS, uniforms: { ...luz.u, tP: { value: null }, iPV: { value: new THREE.Matrix4() }, cp: { value: new V3() }, sg: { value: new V3(...color).multiplyScalar(densidad * fuerza) }, st: { value: densidad }, t: { value: 0 }, tF: { value: null }, mF: { value: new THREE.Matrix4() }, pF: { value: new V3() }, largo: { value: largo }, techo: { value: techo }, dF: { value: new V3() }, cF: { value: new V3() }, aF: { value: new THREE.Vector2() } },
      fragmentShader: `#include <packing>
      varying vec2 vUv; uniform sampler2D tP, tF; uniform mat4 iPV, mF; uniform vec3 cp, sg, pF, dF, cF; uniform vec2 aF; uniform float st, t, largo, techo; uniform highp sampler3D uVolA, uVolB; uniform vec3 uVolMin, uVolTam;
      float som(vec3 p){ vec4 q = mF * vec4(p, 1.); q.xyz /= q.w; if (any(lessThan(q.xyz, vec3(0.))) || any(greaterThan(q.xyz, vec3(1.)))) return 1.; return step(q.z - .001, unpackRGBAToDepth(texture2D(tF, q.xy))); }
      float polvo(vec3 p){ p = p * .55 + vec3(t * .03, -t * .012, t * .02); return .8 + .35 * sin(p.x * 2.1 + sin(p.y * 2.7 + p.z)) * sin(p.z * 1.9 + sin(p.x * 1.3)); }
      void main(){ float d = texture2D(tP, vUv).x; vec4 w = iPV * vec4(vec3(vUv, d) * 2. - 1., 1.); w.xyz /= w.w; vec3 r = w.xyz - cp; float L = min(length(r), largo); r = normalize(r); if (r.y > 1e-3) L = min(L, max(0., techo - cp.y) / r.y);
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(t * 7.) * 5.588, vec2(.06711056, .00583715)))); const float N = 18.; vec3 a = vec3(0.); float x0 = 0.;
        for (float i = 0.; i < N; i++) { float x1 = L * pow((i + 1.) / N, 1.5), x = mix(x0, x1, j), s = x1 - x0; x0 = x1; vec3 p = cp + r * x, q = (p - uVolMin) / uVolTam; float T = exp(-st * x) * s * polvo(p); vec4 v = texture(uVolA, q); vec3 b = texture(uVolB, q).xyz / max(v.w, 1e-6);
          a += v.rgb * max(.25, 1. - .7 * dot(r, b)) * T; if (cF.x > 0.) { vec3 e = p - pF; float D = length(e), c = dot(e / D, dF); if (c > aF.x) a += cF * smoothstep(aF.x, aF.y, c) / max(D * D, .05) * som(p) * .12 * T; } }
        gl_FragColor = vec4(a * sg, exp(-st * L)); }` });
    this.q = new FullScreenQuad(this.m); this.f = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: this.rt.texture }, px: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec4 a = vec4(0.); float w = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = exp(-float(i * i + j * j) * .3); a += texture2D(t, vUv + vec2(float(i), float(j)) * px) * k; w += k; } gl_FragColor = a / w; }' }));
  }
  setSize(w, h) { this.rt.setSize(w >> 1, h >> 1); this.f.material.uniforms.px.value.set(2 / w, 2 / h); }
  render(r, w, rd) {
    const u = this.m.uniforms, f = this.foco; u.tP.value = this.prof(); u.iPV.value.multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse); this.cam.getWorldPosition(u.cp.value); u.t.value = performance.now() / 1000 % 1000; u.cF.value.set(0, 0, 0);
    if (f && f.visible && f.intensity > 0 && f.shadow.map) { u.tF.value = f.shadow.map.texture; u.mF.value.copy(f.shadow.matrix); f.getWorldPosition(u.pF.value); f.target.getWorldPosition(u.dF.value).sub(u.pF.value).normalize(); u.cF.value.set(f.color.r, f.color.g, f.color.b).multiplyScalar(f.intensity); u.aF.value.set(Math.cos(f.angle), Math.cos(f.angle * (1 - f.penumbra))); }
    const a = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt); this.q.render(r); r.setRenderTarget(rd); this.f.render(r); r.autoClear = a;
  }
}
