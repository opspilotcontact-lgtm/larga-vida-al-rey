// Acabado de cámara: oclusión, haces de luz con sombra real, resplandor, color y grano.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ultra } from './ultra.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';

// Haces: a media resolución, camina por cada rayo de cámara y pregunta al mapa de sombras si ahí llega la luna o el flexo
class Haces extends Pass {
  constructor(cam, luna, flexo, prof) {
    super(); this.cam = cam; this.luna = luna; this.flexo = flexo; this.prof = prof; this.needsSwap = false; this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { tP: { value: null }, tL: { value: null }, tF: { value: null }, mL: { value: new THREE.Matrix4() }, mF: { value: new THREE.Matrix4() }, iPV: { value: new THREE.Matrix4() }, cp: { value: new THREE.Vector3() }, dL: { value: new THREE.Vector3() }, cL: { value: new THREE.Color() }, pF: { value: new THREE.Vector3() }, dF: { value: new THREE.Vector3() }, cF: { value: new THREE.Color() }, aF: { value: new THREE.Vector2() }, t: { value: 0 } },
      fragmentShader: `#include <packing>
      varying vec2 vUv; uniform sampler2D tP, tL, tF; uniform mat4 mL, mF, iPV; uniform vec3 cp, dL, cL, pF, dF, cF; uniform vec2 aF; uniform float t;
      float som(sampler2D m, mat4 M, vec3 p, float b){ vec4 q = M * vec4(p, 1.); q.xyz /= q.w; if (any(lessThan(q.xyz, vec3(0.))) || any(greaterThan(q.xyz, vec3(1.)))) return 0.; return step(q.z - b, unpackRGBAToDepth(texture2D(m, q.xy))); }
      float hg(float c, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .0796; }
      float polvo(vec3 p){ p = p * 1.7 + vec3(t * .03, -t * .015, t * .02); return .65 + .35 * sin(p.x * 2.1 + sin(p.y * 2.7 + p.z)) * sin(p.z * 1.9 + sin(p.x * 1.3)); }
      void main(){
        float d = texture2D(tP, vUv).x; vec4 w = iPV * vec4(vec3(vUv, d) * 2. - 1., 1.); w.xyz /= w.w; vec3 r = w.xyz - cp; float L = min(length(r), 11.); r = normalize(r);
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(t * 7.) * 5.588, vec2(.06711056, .00583715)))); const float N = 26.; float s = L / N; vec3 a = vec3(0.); float fl = hg(dot(r, -dL) * -1., .55), x = s * j;
        for (float i = 0.; i < N; i++) { vec3 p = cp + r * x; x += s; if (p.x > 5.15) break; float k = polvo(p);
          a += cL * fl * som(tL, mL, p, .0012) * k; vec3 v = p - pF; float D = length(v), c = dot(v / D, dF); if (c > aF.x) a += cF * hg(dot(r, v / D), .35) * smoothstep(aF.x, aF.y, c) / max(D * D, .02) * som(tF, mF, p, .002) * k; }
        gl_FragColor = vec4(a * s, 1.); }` }); this.q = new FullScreenQuad(this.m);
  }
  setSize(w, h) { this.rt.setSize(w >> 1, h >> 1); }
  render(r) {
    const u = this.m.uniforms, l = this.luna, f = this.flexo; if (!l.shadow.map || !f.shadow.map) return; u.tP.value = this.prof(); u.tL.value = l.shadow.map.texture; u.tF.value = f.shadow.map.texture; u.mL.value.copy(l.shadow.matrix); u.mF.value.copy(f.shadow.matrix);
    u.iPV.value.multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse); this.cam.getWorldPosition(u.cp.value); u.dL.value.copy(l.target.position).sub(l.position).normalize(); u.cL.value.copy(l.color).multiplyScalar(l.intensity * .006); u.pF.value.copy(f.position); u.dF.value.copy(f.target.position).sub(f.position).normalize(); u.cF.value.copy(f.color).multiplyScalar((f.userData.haz ?? 1) * f.intensity * .03); u.aF.value.set(Math.cos(f.angle), Math.cos(f.angle * (1 - f.penumbra)));
    u.t.value = performance.now() / 1000 % 1000; r.setRenderTarget(this.rt); this.q.render(r); }
}

class Final extends Pass {
  constructor(haces) {
    super(); this.haces = haces; this.m = new THREE.RawShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'precision highp float; attribute vec3 position; attribute vec2 uv; ' + VS, uniforms: { tD: { value: null }, tH: { value: null }, px: { value: new THREE.Vector2() }, toneMappingExposure: { value: 1.9 }, t: { value: 0 }, danio: { value: 0 }, negro: { value: 1 }, mira: { value: 0 }, fuerzaHaces: { value: 1 }, grano: { value: 1 } },
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tD, tH; uniform vec2 px; uniform float t, danio, negro, mira, fuerzaHaces, grano;
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      float az(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 haz(vec2 u){ vec3 a = vec3(0.); float w = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = exp(-float(i * i + j * j) * .28); a += texture2D(tH, u + vec2(float(i), float(j)) * px * 2.2).rgb * k; w += k; } return a / w; }
      void main(){ vec2 q = vUv - .5; float r2 = dot(q, q); vec2 ca = q * r2 * (.0045 + danio * .02);
        vec3 c = vec3(texture2D(tD, vUv + ca).r, texture2D(tD, vUv).g, texture2D(tD, vUv - ca).b);
        c += haz(vUv) * fuerzaHaces; c = AgXToneMapping(c); c = sRGBTransferOETF(vec4(clamp(c, 0., 1.), 1.)).rgb;
        c = mix(c, c * c * (3. - 2. * c), .15);                                     // contraste
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.13); c += vec3(-.006, .004, .012) * (1. - l) * (1. - l); c *= mix(vec3(1.), vec3(1.025, 1., .965), l);
        c *= 1. - smoothstep(.12, .62, r2) * (.55 + mira * .25); c = mix(c, vec3(l * .55, l * .05, l * .03), danio * smoothstep(.04, .4, r2));
        c += (az(gl_FragCoord.xy + fract(t) * 97.) - .5) * mix(.05, .022, l) * grano; gl_FragColor = vec4(c * negro, 1.); }` }); this.q = new FullScreenQuad(this.m);
  }
  setSize(w, h) { this.m.uniforms.px.value.set(1 / w, 1 / h); }
  render(r, w, rd) { this.m.uniforms.tD.value = rd.texture; this.m.uniforms.tH.value = this.haces.rt.texture; r.setRenderTarget(this.renderToScreen ? null : w); this.q.render(r); }
}

export function montar(renderer, scene, camera, L, calidad) {
  const alta = calidad !== 'media', rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: alta ? 4 : 2 }), co = new EffectComposer(renderer, rt); co.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 2, 2); ao.updateGtaoMaterial({ radius: .32, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: alta ? 16 : 8, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: alta ? 12 : 6 }); ao.blendIntensity = .6;
  ao.overrideVisibility = function () { const c = this._visibilityCache; scene.traverse(o => { c.set(o, o.visible); if (o.isPoints || o.isLine || o.isSprite || o.userData.sinAO) o.visible = false; }); renderer.shadowMap.autoUpdate = false; }; const restaura = ao.restoreVisibility; ao.restoreVisibility = function () { restaura.call(this); renderer.shadowMap.autoUpdate = true; }; co.addPass(ao);   // las sombras ya están hechas en esta imagen: repetirlas costaba el doble y borraba de los haces lo que solo da sombra
  const ha = new Haces(camera, L.luna, L.flexo, () => ao.normalRenderTarget.depthTexture); co.addPass(ha);
  const bl = new UnrealBloomPass(new THREE.Vector2(2, 2), .26, .72, 1.15); co.addPass(bl); const fin = new Final(ha); co.addPass(fin);
  const P = { co, fin: fin.m.uniforms, ao, ha, bl, tam(w, h, pr) { co.setPixelRatio(pr); co.setSize(w, h); } };
  // de momento Ultra solo donde va holgada (laboratorio y bucle); en los lugares y el espacio se queda como Alta
  if (calidad === 'ultra' && !/[?&]lugar=|espacio\.html/.test(location.href)) ultra(P, renderer, scene);
  return P;
}
