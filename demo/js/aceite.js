// Aceite del robot: gotas, charcos que crecen, salpicaduras que escurren y el fuego que corre por encima.
import * as THREE from 'three';
import { movil } from './materiales.js';
import { son } from './sonido.js';
const V3 = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a), C = THREE.MathUtils.clamp, su = k => { k = C(k, 0, 1); return k * k * (3 - 2 * k); };
const Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _p = new V3(), _d = new V3(), _n = new V3(), _u = new V3(), _r = new V3();
const PLANO = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2);
const NG = 220, NC = 48, NS = 40, NL = 96, NO = 6, NB = 2;                          // gotas, charcos, salpicaduras, llamas, ondas, bolas de fuego
const RMAX = .55, GOTA = .0065, PISA = .16, DURA = 6, FRENTE = .9;      // GOTA: m² de mancha que da cada gota; FRENTE: m/s a los que corre el fuego
const FRESCO = 0, ARDE = 1, QUEMADO = 2;

const RUIDO = `
float azA(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruA(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(azA(i), azA(i + vec2(1., 0.)), f.x), mix(azA(i + vec2(0., 1.)), azA(i + vec2(1., 1.)), f.x), f.y); }`;

// Los charcos que se tocan son UNA mancha: cada píxel suma todos los cercanos y solo lo pinta su dueño (el charco en el que está más adentro), así no hay bordes por dentro.
// El contorno sale de un ruido fijo en el mundo: al crecer cambia de forma en vez de solo agrandarse. vE = índice, 1 si está quemado.
const U_CHARCO = `uniform vec4 uP[${NC}]; uniform vec2 uM[${NC}]; uniform vec4 uOn[${NO}]; uniform int uNq, uNt;`;
const M_CHARCO = `
  float sA = 3.7, sumaA = 0., rA = 0., mejorA = -1e3, mateA = 0., calorA = 0.; vec2 wA = vMundo.xz, gA = vec2(0.), oA = vec2(0.); int duenoA = -1, iniA = vE.y > .5 ? 0 : uNq, finA = vE.y > .5 ? uNq : uNt;
  for (int i = iniA; i < finA; i++) { vec2 l = wA - uP[i].xy; float D = length(l) + 1e-4, s = uP[i].z - D; if (s > mejorA) { mejorA = s; duenoA = i; } float w = exp(s / .035); sumaA += w; rA += w * uP[i].z; mateA += w * uM[i].x; calorA += w * uM[i].y; gA += w * l / D; }
  bool ajenoA = duenoA != int(vE.x + .5); sumaA = max(sumaA, 1e-12); rA /= sumaA; mateA /= sumaA; calorA /= sumaA; gA = vec2(gA.x, -gA.y) / sumaA;
  float dA = (.035 * log(sumaA) + (ruA(wA * 4.) * .5 + ruA(wA * 9.5 + 3.) * .3 + ruA(wA * 23. + 9.) * .2 - .5) * min(.9 * rA, .3)) / (.5 * rA + .1);
  for (int i = 0; i < ${NO}; i++) { vec2 l = wA - uOn[i].xy; float D = length(l) + 1e-4, t = uOn[i].z, w = (D - t * .3) * 13.; oA += vec2(l.x, -l.y) / D * sin(D * 95. - t * 24.) * exp(-t * 3.5 - w * w) * uOn[i].w; }`;
// Mancha con tres hilos que bajan (vE.y = cuánto han escurrido; vE.z = 1 si está sobre algo horizontal).
const M_SALPICA = `
  float sA = vE.x; bool ajenoA = false; vec2 gA = normalize(vQ + 1e-4), oA = vec2(0.); float nA = (ruA(vQ * 3. + sA * 9.) - .5) * .3 + (ruA(vQ * 8. + sA * 5.) - .5) * .18, dA = mix(.3, .6, vE.z) + nA - length(vQ - vec2(0., .55 * (1. - vE.z))); float mateA = 0., calorA = 0.;
  for (float i = 1.; i < 4.; i++) { float h = azA(vec2(sA * i, i * 3.7)), x = vQ.x - (azA(vec2(i, sA)) - .5) * .36 - (ruA(vec2(vQ.y * 5., sA + i)) - .5) * .05, y = .55 - vQ.y, L = vE.y * (.45 + .9 * h) + .001, w = .03 + .03 * h;
    dA = max(dA, max(min(w * (1. - .4 * y / L) - abs(x), min(y, L - y)), w * 1.35 * min(1., vE.y * 6.) - length(vec2(x, (y - L) * .75)))); }`;

function aceitoso(gM, mascara, clave, un, decl = '') {
  const m = movil(new THREE.MeshStandardMaterial({ color: 0x070403, roughness: .06, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), gM), base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aE; varying vec4 vE; varying vec2 vQ; varying vec3 vT, vB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = aE; vQ = position.xy; vT = normalize(instanceMatrix[0].xyz); vB = normalize(instanceMatrix[1].xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec4 vE; varying vec2 vQ; varying vec3 vT, vB;' + decl + RUIDO)
      .replace('#include <color_fragment>', `#include <color_fragment>
  ${mascara}
  float aA = smoothstep(0., max(fwidth(dA) * 1.5, .02), dA); if (ajenoA || aA < .01) discard;
  float finoA = 1. - smoothstep(0., .16, dA);                                                  // el borde es más fino: deja ver algo de pardo
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .014, .005), finoA * .6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .011, .01) * (.6 + ruA(vMundo.xz * 38. + sA)), mateA);
  diffuseColor.a = aA * mix(mix(.97, .8, finoA), .85 * smoothstep(0., .3, dA + ruA(vMundo.xz * 24.) * .12), mateA);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, .96, mateA);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 g = gA * finoA * .2 + oA;
    g += (vec2(ruA(vMundo.xz * 16. + uT * 2.3), ruA(vMundo.xz * 16. - uT * 2.1 + 7.)) - .5) * calorA * .3;             // hierve al arder
    normal = normalize(normal + (viewMatrix * vec4(vT * g.x + vB * g.y, 0.)).xyz * (1. - mateA)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += calorA * vec3(1., .27, .035) * pow(ruA(vMundo.xz * 11. + vec2(uT * 1.1, -uT * 1.7)), 4.) * .5;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
  { float v = saturate(dot(normal, normalize(vViewPosition))), h = (ruA(vMundo.xz * 4.5 + sA) + ruA(vMundo.xz * 10. - sA + uT * .03) * .5) * 8. + v * 5. + finoA * 3.;      // tornasol: capa fina, cambia con el ángulo
    material.specularColor = mix(mix(vec3(.075), .15 * (.5 + .5 * cos(h + vec3(0., 2.1, 4.2))), .32), vec3(.015), mateA); }`);
  };
  m.customProgramCacheKey = () => 'movil-' + clave; return m;
}

const instancias = (b, n, ...at) => { const g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); for (const k of at) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; return g; };
// Color ya multiplicado y tapando un poco lo de detrás: sumando sin más, al solaparse se iba a blanco.
const fuego = (uniforms, vertexShader, fragmentShader) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms, vertexShader, fragmentShader });

// Cada sprite es un trozo ancho de hoguera, no una llama: varias lenguas que nacen de la misma base, suben con el ruido y se rompen arriba.
// aA = sitio y alto · aB = semilla, edad 0..1, ancho, inclinación. Se apoya en la vertical, pero cede hacia la cámara para que desde arriba no sea un canto.
const mallaLlamas = uT => new THREE.Mesh(instancias(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), NL, 'aA', 'aB'), fuego({ uT, uF: { value: 1 } },
  `attribute vec4 aA, aB; varying vec2 vU; varying vec4 vS; varying float vL;
    void main(){ vU = uv; vS = vec4(aB.x * 91., aB.y, aB.z, aA.w); vec3 cx = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cy = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 ar = normalize(vec3(0., 1., 0.) + cy * .55 + cx * aB.w), la = normalize(cx - ar * dot(cx, ar));
      vec4 p = viewMatrix * vec4(aA.xyz + la * position.x * aB.z + ar * (position.y - .11) * aA.w, 1.); vL = -p.z; p.xyz *= 1. - min(.4, .2 / length(p.xyz)); gl_Position = projectionMatrix * p; }`,
  `uniform float uT, uF; varying vec2 vU; varying vec4 vS; varying float vL; ${RUIDO}
    void main(){ float s = vS.x, k = vS.y, y = vU.y, x = vU.x * 2. - 1.; vec2 m = vec2(x * .5 * vS.z, y * vS.w);                       // m en metros: el grano del fuego es igual en todos los tamaños
      x += (ruA(vec2(s, m.y * 3.2 - uT * 2.1)) - .5) * 1.1 * y; float n1 = ruA(vec2(m.x * 6.5 + s, m.y * 3.4 - uT * 4.6)), n2 = ruA(vec2(m.x * 15. - s, m.y * 7. - uT * 8.4 + s)), n3 = ruA(vec2(m.x * 34. + s, m.y * 17. - uT * 14.));
      float col = max(0., 1. - x * x), e = pow(col, .6) * (.34 + .95 * pow(ruA(vec2(x * vS.z * 5.5 + s * 3., uT * 2.2 + s)), 1.4));                                 // cada columna llega a un alto distinto: de ahí salen las lenguas
      float f = (e - y) * 1.5 + ((n1 - .5) * 1.1 + (n2 - .5) * .6 + (n3 - .5) * .25) * (.22 + y) * min(1., col * 3.); f -= (1. - smoothstep(0., .22, k)) * .9 + smoothstep(.55, 1., k) * 1.2;
      f *= smoothstep(.02, .2, y - .1 * x * x) * smoothstep(0., .25, col) * (1. - smoothstep(.85, 1., y)); float a = smoothstep(.01, .22, f) * smoothstep(.25, .7, vL); if (a < .004) discard;
      float hebra = 1. - abs(2. * ruA(vec2(m.x * 17. + n1 * 1.6 + s, m.y * 3.6 - uT * 5.2)) - 1.), c = clamp(f * (.62 + .75 * hebra) - y * .3, 0., 1.);
      vec3 q = mix(vec3(.05, .003, 0.), vec3(.42, .045, .001), smoothstep(0., .3, c)); q = mix(q, vec3(.92, .17, .004), smoothstep(.22, .62, c)); q = mix(q, vec3(1.9, .66, .035), smoothstep(.6, 1., c));
      gl_FragColor = vec4(q * a * .62 * uF, a * .5 * smoothstep(0., .4, c)); }`));

// Bola de fuego de verdad en volumen: el rayo recorre la esfera y la densidad se apaga junto a suelo, paredes y techo, así que no hay cortes.
// El cuadro va pegado a la cara de la esfera que mira a la cámara: lo que está delante la tapa y lo que está dentro queda envuelto. aA = centro y radio que la contiene · aB = edad 0..1, semilla, radio visible.
const mallaBolas = uT => new THREE.Mesh(instancias(new THREE.PlaneGeometry(2, 2), NB, 'aA', 'aB'), fuego({ uT },
  `attribute vec4 aA, aB; varying vec3 vW; varying vec4 vC, vS;
    void main(){ vC = aA; vS = aB; vec3 h = aA.xyz - cameraPosition; float D = max(length(h), .001), R = aA.w, d = max(D - R, .08), t = D > R * 1.1 ? d * R / sqrt(D * D - R * R) : d * 6.; h /= D;
      vec3 x = normalize(cross(h, abs(h.y) > .98 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(x, h); vW = cameraPosition + h * d + (x * position.x + y * position.y) * t; gl_Position = projectionMatrix * viewMatrix * vec4(vW, R > 0. ? 1. : 0.); }`,
  `uniform float uT; varying vec3 vW; varying vec4 vC, vS;
    const mat3 GIRO = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);                  // girado: si no, la rejilla del ruido deja la bola cuadrada
    float az3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float ru3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
      return mix(mix(mix(az3(i), az3(i + e.yxx), f.x), mix(az3(i + e.xyx), az3(i + e.yyx), f.x), f.y), mix(mix(az3(i + e.xxy), az3(i + e.yxy), f.x), mix(az3(i + e.xyy), az3(i + e.yyy), f.x), f.y), f.z); }
    void main(){ vec3 o = cameraPosition, d = normalize(vW - o), h = o - vC.xyz; float b = dot(h, d), q = b * b - dot(h, h) + vC.w * vC.w; if (q <= 0.) discard; q = sqrt(q);
      float ini = max(0., -b - q), fin = -b + q; if (fin <= ini) discard; const float N = 22.; float paso = (fin - ini) / N, x = ini + paso * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), k = vS.x, R = vS.z, deja = 1.; vec3 luz = vec3(0.);
      for (float i = 0.; i < N; i++) { vec3 p = o + d * x; x += paso; float muro = min(min(5. - abs(p.x), 4. - abs(p.z)), min(p.y, 4.2 - p.y)); if (muro <= 0.) continue;
        vec3 v = p - vC.xyz; float r = length(v); vec3 g = GIRO * v / R * (1. - .3 * k) * 2. + vS.y - vec3(0., k * 1.3, 0.); float n1 = ru3(g), n2 = ru3(GIRO * g * 2.3 + n1 * 1.5), n3 = ru3(g * 5.3 - k * 2.), n = n1 * .5 + n2 * .32 + n3 * .18;
        float de = clamp((R - r) / (R * .42) + (n - .5) * 2.8, 0., 1.) * (1. - smoothstep(vC.w * .8, vC.w, r)) * smoothstep(0., .28, muro) * (1. - smoothstep(.62, 1., k)); if (de < .01) continue;
        float c = 1.4 - 1.85 * k + (n2 * .6 + n3 * .4 - .5) * (1.1 + 2.2 * k) - r / R * .35;                       // calor: baja con la edad y hacia fuera; las vetas frías son hollín
        vec3 e = vec3(.012, .009, .007) + vec3(.5, .05, .001) * smoothstep(.12, .5, c); e = mix(e, vec3(1.7, .4, .012), smoothstep(.4, .85, c)); e = mix(e, vec3(7., 4.2, 1.1), smoothstep(.85, 1.3, c));
        float a = 1. - exp(-de * paso * 11. / R); luz += deja * a * e; deja *= 1. - a; if (deja < .03) break; }
      if (deja > .997) discard; gl_FragColor = vec4(luz, 1. - deja); }`));

// Polvo que barre el suelo. aA = centro y radio del cuadro · aB = edad 0..1, semilla, luz del sitio.
const mallaAnillo = () => new THREE.Mesh(instancias(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), NB, 'aA', 'aB'), fuego({},
  `attribute vec4 aA, aB; varying vec3 vW; varying vec2 vQ; varying vec4 vS; void main(){ vQ = position.xz; vS = aB; vW = aA.xyz + position * aA.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
  `varying vec3 vW; varying vec2 vQ; varying vec4 vS; ${RUIDO}
    void main(){ float r = length(vQ), k = vS.x; vec2 h = vQ / (r + 1e-4); float n = ruA(vW.xz * 3.2 + vS.y) * .6 + ruA(vW.xz * 8. - h * k * 3.) * .4, z = r + (n - .5) * .3, f = .22 + .55 * (1. - pow(1. - k, 3.)), w = .09 + .16 * k;
      float a = exp(-pow(abs(z - f) / w, 2.)) * (.35 + n) * (1. - k) * smoothstep(0., .06, k) * (1. - smoothstep(.82, 1., r)) * smoothstep(0., .3, min(5. - abs(vW.x), 4. - abs(vW.z))) * .75; if (a < .004) discard;
      gl_FragColor = vec4((vec3(.2, .175, .14) * vS.z + vec3(1.6, .5, .1) * pow(1. - k, 5.)) * a, a); }`));

export function aceite(scene, gM, F, cols) {
  const uT = { value: 0 }, nada = () => {}, vacia = m => { m.frustumCulled = false; m.userData.sinAO = true; m.raycast = nada; scene.add(m); return m; };
  const mg = movil(new THREE.MeshStandardMaterial({ color: 0x0c0603, roughness: .1, metalness: 0, envMapIntensity: 1.5 }), gM), gotas = vacia(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mg, NG)); gotas.count = 0;
  const manchas = (n, mat, orden) => { const g = new THREE.PlaneGeometry(2, 2); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); const m = vacia(new THREE.InstancedMesh(g, mat, n)); m.count = 0; m.receiveShadow = true; m.renderOrder = orden; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; };
  const uP = Array.from({ length: NC }, () => new THREE.Vector4()), uM = Array.from({ length: NC }, () => new THREE.Vector2()), On = Array.from({ length: NO }, () => new THREE.Vector4(0, 0, 9, 0)), uNq = { value: 0 }, uNt = { value: 0 };
  const mCh = manchas(NC, aceitoso(gM, M_CHARCO, 'charco', { uT, uP: { value: uP }, uM: { value: uM }, uOn: { value: On }, uNq, uNt }, U_CHARCO), -2), mSa = manchas(NS, aceitoso(gM, M_SALPICA, 'salpica', { uT }), -1), mAn = vacia(mallaAnillo()), mLl = vacia(mallaLlamas(uT)), mBo = vacia(mallaBolas(uT)); mAn.renderOrder = 3; mLl.renderOrder = 4; mBo.renderOrder = 5;
  const luz = new THREE.PointLight(0xff7a2c, 0, 8, 2); luz.position.set(0, .5, 0); scene.add(luz); const cFuego = new THREE.Color(0xff7a2c), cGolpe = new THREE.Color(0xffc48a);

  const G = Array.from({ length: NG }, () => ({ on: false, p: new V3(), v: new V3(), t: 0, r: .008, ign: null })), Ch = Array.from({ length: NC }, () => ({ on: false })), Sa = Array.from({ length: NS }, () => ({ on: false, p: new V3(), n: new V3() })), Bo = Array.from({ length: NB }, () => ({ t: 9, p: new V3() })), Ll = Array.from({ length: NL }, () => ({ k: 1, T: 1, p: new V3(), v: new V3() }));
  const lu = { x: 0, y: .4, z: 0, w: 0 }, des = { p: new V3(), i: 0, d: 1, t: 1 }, ray = new THREE.Raycaster(); ray.firstHitOnly = true;
  let t = 0, ig = 0, is = 0, io = 0, ib = 0, acLl = 0, caldeo = 3, tGota = 0, tSon = 0, tHumo = 0, tPav = 0, tJ = 0, tRev = 0, tGolpe = 0, fuerza = 0, fijas = null, sucioC = false, sucioS = false;

  // ---- charcos
  const reservaCharco = () => { let c = Ch.find(c => !c.on); if (!c) for (const q of Ch) if (q.est !== ARDE && (!c || (q.est - c.est || c.r - q.r) > 0)) c = q; return c; };       // sin sitio: primero se recicla lo quemado y luego lo más pequeño
  const nuevo = (x, z, a) => { const c = reservaCharco(); if (!c) return null; return Object.assign(c, { on: true, x, z, a, r: .012, est: FRESCO, t: 0, T: 0, ox: x, oz: z, mate: 0, calor: 0, s: rnd(0, 40) }); };
  const echar = (x, z, a) => {
    x = C(x, -4.98, 4.98); z = C(z, -3.98, 3.98); sucioC = true; let c = null, m = 1e9; for (const q of Ch) { if (!q.on || q.est === QUEMADO) continue; const d = Math.hypot(q.x - x, q.z - z) - q.r; if (d < .07 && d < m) { m = d; c = q; } }
    if (!c) return nuevo(x, z, a); c.a += a; const k = Math.min(.25, a / c.a); if (c.a < Math.PI * RMAX * RMAX) { c.x += (x - c.x) * k; c.z += (z - c.z) * k; } else c.a = Math.PI * RMAX * RMAX;
    if (c.r > .08) On[io = (io + 1) % NO].set(x, z, 0, .28); return c;
  };
  const encender = (c, x, z) => { if (!c.on || c.est !== FRESCO) return false; Object.assign(c, { est: ARDE, t: 0, T: DURA * rnd(.88, 1.12), ox: x, oz: z }); sucioC = true; if (t - tGolpe > .25) { tGolpe = t; son('m_presion', { v: .4, r: .5, p: _u.set(x, .1, z) }); } return true; };
  const enFuego = (x, z, m) => { for (const c of Ch) if (c.on && c.est === ARDE && c.t < c.T - .4 && Math.hypot(c.x - x, c.z - z) < c.r * .95 + m && Math.hypot(c.ox - x, c.oz - z) < .06 + c.t * FRENTE + m) return c; return null; };
  const revisar = () => {                      // lo que ha quedado casi tapado por otro pasa a ser parte de él
    for (const a of Ch) { if (!a.on) continue; for (const b of Ch) if (b !== a && b.on && b.est === a.est && a.est !== ARDE && b.r <= a.r && Math.hypot(a.x - b.x, a.z - b.z) + b.r * .55 < a.r) { a.a = Math.min(Math.PI * RMAX * RMAX, a.a + b.a * .6); b.on = false; sucioC = true; } }
    for (const s of Sa) if (s.on && s.c && (s.c.min[0] !== s.cx || s.c.min[1] !== s.cy || s.c.max[2] !== s.cz || !cols.includes(s.c))) { s.on = false; sucioS = true; }       // el mueble se ha movido: la mancha no se queda en el aire
  };

  // ---- gotas contra paredes y muebles
  const visibles = volcable => { const l = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && !o.userData.sinAO && !o.userData.parte && (volcable || o.userData.sup)) l.push(o); }); return l; };
  /** cara por la que el tramo a→b entra en la caja; deja la normal en _n y devuelve el tramo recorrido 0..1 (o -1) */
  const entra = (c, a, b) => { let k = -1, e = -1, sg = 0; const A = [a.x, a.y, a.z], B = [b.x, b.y, b.z]; for (let i = 0; i < 3; i++) { const v = B[i] - A[i]; if (Math.abs(v) < 1e-7) continue; const q = ((v > 0 ? c.min[i] : c.max[i]) - A[i]) / v; if (q >= -1e-4 && q <= 1 && q > k) { k = q; e = i; sg = v > 0 ? -1 : 1; } } if (e < 0) return -1; _n.set(0, 0, 0).setComponent(e, sg); return Math.max(0, k); };
  const dentro = (c, p) => p.x > c.min[0] && p.x < c.max[0] && p.y > c.min[1] && p.y < c.max[1] && p.z > c.min[2] && p.z < c.max[2];
  const salpicar = (c, p, n) => {
    sucioS = true; for (const s of Sa) if (s.on && s.p.distanceToSquared(p) < .0025 && s.n.dot(n) > .9) { s.carga = Math.min(1, s.carga + .16); s.h = Math.min(.16, s.h * 1.03); return; }
    const s = Sa[is = (is + 1) % NS]; s.on = true; s.p.copy(p).addScaledVector(n, .0025); s.n.copy(n); s.h = rnd(.06, .12); s.s = rnd(1, 30); s.esc = 0; s.carga = rnd(.2, .55); s.pl = n.y > .6 ? 1 : 0; s.c = c; if (c) { s.cx = c.min[0]; s.cy = c.min[1]; s.cz = c.max[2]; }
  };
  /** la caja es aproximada: se busca la superficie de verdad detrás. true si la gota se ha quedado pegada */
  const chocar = (g, c, k, a, b) => {
    _p.copy(a).lerp(b, k); if (!fijas?.length) fijas = visibles(false);
    if (fijas.length) { ray.far = a.distanceTo(b) + .22; ray.set(a, _d.copy(g.v).normalize()); const h = ray.intersectObjects(c.volcable ? visibles(true) : fijas, false)[0]; if (!h?.face) return false; _p.copy(h.point); _n.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (_n.dot(_d) > 0) _n.negate(); }
    if (_n.y > .6 && _p.y < .03) { echar(_p.x, _p.z, g.a); return true; } if (_n.y > -.3) salpicar(c, _p, _n); return true;
  };
  const gotear = (p, v) => { if (t < tGota) return; tGota = t + rnd(.07, .16); son('m_gota', { v: C(.04 + v * .022, .04, .12), r: rnd(.75, 1.15), p, eco: .25 }); };

  // ---- llamas
  const lengua = (x, y, z, alto, ancho, vy, T, vx = 0, vz = 0) => { const l = Ll.find(l => l.k >= 1); if (!l) return; l.k = 0; l.T = T; l.p.set(x, y, z); l.v.set(vx, vy, vz); l.al = alto; l.an = ancho; l.s = Math.random(); l.in = rnd(-.16, .16); };      // sin sitio no nace: quitarle el suyo a otra se vería como un salto
  const foco = (x, y, z, w) => { const k = w / (lu.w += w); lu.x += (x - lu.x) * k; lu.y += (y - lu.y) * k; lu.z += (z - lu.z) * k; };      // media de todo lo que arde en este fotograma

  const A = {
    charcos: Ch, luz, llamas: mLl.material.uniforms,
    env(e) { for (const m of [mg, mCh.material, mSa.material]) { m.envMap = e; m.needsUpdate = true; } },
    chorro(p, v) { const g = G[ig = (ig + 1) % NG]; g.on = true; g.p.copy(p); g.v.copy(v); g.t = 0; g.r = rnd(.0055, .0105); g.a = GOTA * (g.r / .008) ** 2; g.ign = null; },
    resbala(P) { for (const c of Ch) if (c.on && c.est === FRESCO && c.r > PISA && Math.hypot(c.x - P.x, c.z - P.z) < c.r * .95) return true; return false; },
    prender(p, seguro = false) {
      if (p.y > .5 || (!seguro && Math.random() > .05)) return false; let c = null, m = .04; for (const q of Ch) { if (!q.on || q.est !== FRESCO) continue; const d = Math.hypot(q.x - p.x, q.z - p.z) - q.r; if (d < m) { m = d; c = q; } }
      return !!c && encender(c, p.x, p.z);
    },
    llama(p, dt) { foco(p.x, p.y, p.z, .16); for (acLl += Math.min(dt, .1) * 17; acLl >= 1; acLl--) { const h = rnd(.6, 1.05); lengua(p.x + rnd(-.16, .16), p.y + rnd(-.5, -.12), p.z + rnd(-.16, .16), h, h * rnd(.5, .7), rnd(.15, .45), rnd(.5, .85)); } },
    /** bola de fuego de la bombona: 1,6 m de diámetro con tam = 1 */
    bola(p, tam = 1) {
      const b = Bo[ib = (ib + 1) % NB]; b.t = 0; b.tam = tam; b.s = rnd(0, 50); b.th = .3; b.p.set(p.x, Math.max(p.y, .3 * tam), p.z); A.destello(b.p, 34 * tam, .35);
      const n = 6 + (Math.random() * 3 | 0), a0 = rnd(0, 6.3); for (let i = 0; i < n; i++) { const a = a0 + (i + rnd(-.3, .3)) * 6.283 / n, v = rnd(1, 2) * tam, h = rnd(.55, .95) * tam; lengua(p.x + Math.cos(a) * .4 * tam, rnd(0, .1), p.z + Math.sin(a) * .4 * tam, h, h * rnd(.75, 1.05), rnd(.1, .5), rnd(.4, .75), Math.cos(a) * v, Math.sin(a) * v); }
    },
    destello(p, intensidad = 20, dur = .2) { if (des.t < des.d && des.i * (1 - des.t / des.d) > intensidad) return; des.p.copy(p); des.p.y = Math.max(p.y, .65); des.i = intensidad; des.d = Math.max(.02, dur); des.t = 0; },
    limpiar() { for (const l of [G, Ch, Sa]) for (const o of l) o.on = false; for (const l of Ll) l.k = 1; for (const o of On) o.set(0, 0, 9, 0); for (const b of Bo) b.t = 9; uNq.value = uNt.value = 0; gotas.count = mCh.count = mSa.count = mLl.geometry.instanceCount = mBo.geometry.instanceCount = mAn.geometry.instanceCount = 0; lu.w = fuerza = luz.intensity = 0; des.t = des.d; tJ = tHumo = tPav = 0; sucioC = sucioS = false; },

    paso(dt, J, R) {
      t += dt; uT.value = t % 600; let n = 0;
      for (const g of G) {
        if (!g.on) continue; g.t += dt; g.v.y -= 9.8 * dt; _u.copy(g.p); g.p.addScaledVector(g.v, dt); if (g.t > 4 || Math.abs(g.p.x) > 5.4 || Math.abs(g.p.z) > 4.4) { g.on = false; continue; }
        for (const c of cols) { if (c.soloJ || c === g.ign || !dentro(c, g.p)) continue; const k = dentro(c, _u) ? -1 : entra(c, _u, g.p); if (k >= 0 && chocar(g, c, k, _u, g.p)) { g.on = false; gotear(_p, g.v.length()); break; } g.ign = c; }
        if (!g.on) continue; if (g.p.y < .006) { g.on = false; echar(g.p.x, g.p.z, g.a); g.p.y = .01; gotear(g.p, g.v.length()); continue; }
        const L = g.v.length(), e = 1 + Math.min(4.5, L * 1.1), w = g.r / Math.pow(e, .35); _q.setFromUnitVectors(Z, L > .01 ? _d.copy(g.v).divideScalar(L) : Z); gotas.setMatrixAt(n++, _m.compose(g.p, _q, _s.set(w, w, g.r * e * .8)));
      }
      gotas.count = n; if (n) gotas.instanceMatrix.needsUpdate = true;

      if ((tRev -= dt) < 0) { tRev = .25; revisar(); }
      let arden = 0; for (const o of On) o.z += dt;
      for (const c of Ch) {
        if (!c.on) continue; const ob = Math.min(RMAX, Math.sqrt(c.a / Math.PI)); if (Math.abs(ob - c.r) > .0005 && c.est !== QUEMADO) { c.r += (ob - c.r) * (1 - Math.exp(-2.4 * dt)); sucioC = true; }
        if (c.est !== ARDE) continue; c.t += dt; arden++; sucioC = true; const fr = c.t * FRENTE, k = su(c.t / .7) * su((c.T - c.t) / 1.3); c.calor = k; c.mate = su((c.t - c.T + 1.6) / 1.6);
        if (c.t >= c.T) { c.est = QUEMADO; c.mate = 1; c.calor = 0; F.humo(_u.set(c.x, .06, c.z), Y, { k: 2, tam: .16 + c.r * .3, crece: .8, op: .28, c: 0x2a2623, vida: 2.4, vel: .35 }); continue; }
        for (const q of Ch) { if (!q.on || q.est !== FRESCO) continue; const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); if (d > c.r + q.r + .03) continue; const u = Math.min(1, c.r / (d || 1)), x = c.x + dx * u, z = c.z + dz * u; if (Math.hypot(x - c.ox, z - c.oz) < fr) encender(q, x, z); }
        foco(c.x, .3 + c.r * .7, c.z, k * (.03 + c.r * c.r));
        for (let i = Math.floor((4 + 95 * c.r * c.r) * (c.t < .9 ? 2.4 : 1) * k * dt + Math.random()); i-- > 0;) {
          const a = rnd(0, 6.3), u = Math.sqrt(Math.random()) * c.r * .92, x = c.x + Math.cos(a) * u, z = c.z + Math.sin(a) * u; if (Math.hypot(x - c.ox, z - c.oz) > fr + .05) continue;
          // reparto parejo aunque los charcos se solapen, y más alto donde hay más fuego alrededor: el centro de la hoguera
          let tapan = 0, masa = 0; for (const q of Ch) { if (!q.on || q.est !== ARDE) continue; const d2 = (q.x - x) ** 2 + (q.z - z) ** 2; if (d2 < q.r * q.r) tapan++; masa += q.calor * q.r * q.r * Math.exp(-d2 / .16); } if (Math.random() * tapan > 1) continue;
          const h = C(.3 + 1.35 * Math.min(1, masa / .5), .34, 1.35) * rnd(.68, 1.12); lengua(x, 0, z, h, Math.max(.34, h * rnd(.62, .9)), 0, rnd(.75, 1.3));
        }
      }

      n = 0; let na = 0; for (const b of Bo) {
        if (b.t > 1.3) continue; b.t += dt; const k = b.t / .9, R = .74 * b.tam * (1 - Math.exp(-b.t * 11)) * (1 + .12 * Math.min(1, k)), g = mBo.geometry.attributes, q = mAn.geometry.attributes; if (k < 1) { const y = b.p.y + b.t * .55; g.aA.setXYZW(n, b.p.x, y, b.p.z, R * 1.4); g.aB.setXYZW(n++, k, b.s, R, 0); foco(b.p.x, y + .4, b.p.z, .55 * b.tam * (1 - k)); }
        if (b.t < 1.3) { q.aA.setXYZW(na, b.p.x, .035, b.p.z, 2.3 * b.tam); q.aB.setXYZW(na++, b.t / 1.3, b.s, .5 * C(gM.k.value, .25, 1.4)); } g.aA.needsUpdate = g.aB.needsUpdate = q.aA.needsUpdate = q.aB.needsUpdate = true;
        if (b.t > b.th && k < 1.1) { b.th += .075; const a = rnd(0, 6.3), u = rnd(0, .4) * b.tam; F.humo(_r.set(b.p.x + Math.cos(a) * u, b.p.y + b.t * .6 + rnd(.1, .5) * b.tam, b.p.z + Math.sin(a) * u), Y, { tam: .5 * b.tam, crece: 1.3, op: .6, c: 0x0d0b09, vida: 2.2, vel: .9 }); }
      }
      mBo.geometry.instanceCount = n; mAn.geometry.instanceCount = na;

      const { aA, aB } = mLl.geometry.attributes; n = 0;
      for (const l of Ll) { if (l.k >= 1) continue; l.k += dt / l.T; if (l.k >= 1) continue; l.p.addScaledVector(l.v, dt); if (l.v.x || l.v.z) { const q = Math.exp(-3 * dt); l.v.x *= q; l.v.z *= q; } aA.setXYZW(n, l.p.x, l.p.y, l.p.z, l.al); aB.setXYZW(n++, l.s, l.k, l.an, l.in); }
      mLl.geometry.instanceCount = n; if (n) aA.needsUpdate = aB.needsUpdate = true;

      // una sola luz: la lleva el fuego, salvo mientras un fogonazo le gane
      const w = lu.w; fuerza += ((w > 0 ? Math.min(7.5, 1.6 + 11 * w) : 0) - fuerza) * (1 - Math.exp(-8 * dt)); let I = fuerza * (.8 + .14 * Math.sin(t * 11 + 2 * Math.sin(t * 5.3)) + .09 * Math.sin(t * 23.7) + rnd(-.05, .05)), gana = false;
      if (des.t < des.d) { const k = 1 - des.t / des.d, q = des.i * k * k; des.t += dt; if (q > I) { I = q; gana = true; } }
      if (gana) { luz.position.copy(des.p); luz.color.copy(cGolpe); A._fogon = true; } else if (w > 0) { _u.set(lu.x + Math.sin(t * 9) * .03, lu.y + .15, lu.z + Math.cos(t * 7.6) * .03); if (A._fogon || fuerza < .8) luz.position.copy(_u); else luz.position.lerp(_u, 1 - Math.exp(-7 * dt)); luz.color.copy(cFuego); A._fogon = false; } else if (A._fogon) { luz.color.copy(cFuego); if (fuerza > .05) luz.position.set(lu.x, lu.y + .15, lu.z); A._fogon = false; }
      luz.intensity = I > .01 ? I : 0;

      if (w > 0) {
        _u.set(lu.x, lu.y, lu.z); if ((tSon -= dt) < 0) { tSon = rnd(.13, .45); son('chispas1', { v: rnd(.035, .1) * Math.min(1.4, .7 + w), r: rnd(.45, .85), p: _u, corte: 2600, eco: .2 }); }
        if ((tHumo -= dt) < 0) { tHumo = .13; const a = Math.min(.45, .12 + w * .4); _r.set(lu.x + rnd(-a, a), lu.y + rnd(.3, .6), lu.z + rnd(-a, a)); F.humo(_r, Y, { tam: .28, crece: 1.25, op: .5, c: 0x0c0a08, vida: 1.8, vel: 1.05 }); }
        if ((tPav -= dt) < 0) { tPav = rnd(.12, .5); _r.set(lu.x + rnd(-.25, .25), lu.y + rnd(-.1, .3), lu.z + rnd(-.25, .25)); F.chispas(_r, Y, 1 + (Math.random() * 2 | 0), .32, 0xff7a22); }
      }
      lu.w = 0; tJ = Math.max(0, tJ - dt);

      if (arden) {
        if (R?.P && R.est !== 'colgado') {
          let q = enFuego(R.P.x, R.P.z, .14); if (!q && !R.dePie && R.N?.torso) { R.pecho(_u); q = enFuego(_u.x, _u.z, .24) || enFuego((_u.x + R.P.x) / 2, (_u.z + R.P.z) / 2, .2); } if (q) R.arde(3);
        }
        const q = J?.vivo && !(J.pos.y > .35) && tJ <= 0 && enFuego(J.pos.x, J.pos.z, .1); if (q) { tJ = .5; _d.set(J.pos.x - q.x, 0, J.pos.z - q.z); if (_d.lengthSq() < 1e-4) _d.set(0, 0, 1); J.herir(3, _d.normalize().clone()); }
      }

      if (sucioC) {            // lo quemado se pinta antes: el aceite nuevo queda encima
        sucioC = false; n = 0; const { aE } = mCh.geometry.attributes; for (let v = 1; v >= 0; v--) { for (const c of Ch) { if (!c.on || (c.est === QUEMADO) !== !!v) continue; const h = c.r * 1.3 + .1; uP[n].set(c.x, c.z, c.r, 0); uM[n].set(c.mate, c.calor); mCh.setMatrixAt(n, _m.compose(_p.set(c.x, .0025, c.z), PLANO, _s.set(h, h, 1))); aE.setXYZW(n, n, v, 0, h); n++; } if (v) uNq.value = n; }
        uNt.value = mCh.count = n; mCh.instanceMatrix.needsUpdate = aE.needsUpdate = true;
      }
      for (const s of Sa) if (s.on && !s.pl && s.carga - s.esc > .004) { s.esc += (s.carga - s.esc) * (1 - Math.exp(-.9 * dt)); sucioS = true; }
      if (sucioS) {
        sucioS = false; n = 0; const { aE } = mSa.geometry.attributes; for (const s of Sa) { if (!s.on) continue; _r.crossVectors(Math.abs(s.n.y) > .95 ? Z : Y, s.n).normalize(); _d.crossVectors(s.n, _r); _m.makeBasis(_r.multiplyScalar(s.h), _d.multiplyScalar(s.h), s.n); _m.setPosition(s.p); mSa.setMatrixAt(n, _m); aE.setXYZW(n++, s.s, s.esc, s.pl, s.h); }
        mSa.count = n; mSa.instanceMatrix.needsUpdate = aE.needsUpdate = true;
      }
      // los primeros fotogramas se pide una copia de tamaño cero de cada cosa: el controlador lo deja todo preparado y no hay tirón al usarlo
      if (caldeo > 0) { caldeo--; for (const m of [gotas, mCh, mSa, mLl, mBo, mAn]) { const o = m.isInstancedMesh ? m : m.geometry, c = m.isInstancedMesh ? 'count' : 'instanceCount'; if (!o[c]) { o[c] = 1; m.userData.caldea = true; } } } else if (caldeo === 0) { caldeo = -1; for (const m of [mCh, mSa]) if (m.userData.caldea) sucioC = sucioS = true; }
    }
  }; return A;
}
