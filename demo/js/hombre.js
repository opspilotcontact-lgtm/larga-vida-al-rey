// El hombre sin rostro: corre, se agacha, señala, escribe y cae. No sangra: suelta tiza, y la marca se queda en la bata para siempre.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { movil } from './materiales.js';
import { son, ruido } from './sonido.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, Y = new V3(0, 1, 0), am = THREE.MathUtils.damp, C = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const CLIPS = { quieto: 'Breathing_Idle', nervios: 'Nervously_Look_Around', anda: 'Walking', corre: 'Running', gacha: 'Crouched_Walking', cojo: 'Injured_Walk', atras: 'Falling_Back_Death', muere: 'Dying_v2', dobla: 'Dying', encaja: 'Big_Stomach_Hit' };
const VEL = { anda: 1.35, corre: 3.35, gacha: 1.75, cojo: 1.05 }, MARCAS = 8, FALDA = 8, L1 = .235, L2 = .235;
const RAIZ = new Q4(Math.SQRT1_2, 0, 0, Math.SQRT1_2), ALTO = .965 / .9267;

export async function cargarHombre(renderer, scene, D, g, F) {
  const ktx = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer), gl = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  const [m, ...c] = await Promise.all([gl.loadAsync('assets/hombre.glb'), ...Object.values(CLIPS).map(n => gl.loadAsync(`../assets/personajes/anim/${n}.glb`))]); ktx.dispose();
  const clips = Object.fromEntries(Object.keys(CLIPS).map((k, i) => [k, encajar(c[i].animations[0], k)])); return new Hombre(m.scene, clips, scene, D, g, F);
}
/** Los clips cuelgan de una raíz girada y en centímetros; aquí la cadera va suelta y en metros. */
function encajar(cl, nombre) {
  const P = []; for (const t of cl.tracks) { const [n, p] = t.name.replace('mixamorig', '').replace(':', '').split('.'); if (/Index|Thumb/.test(n)) continue; const q = t.clone(); q.name = n + '.' + p; if (n === 'Hips') { const v = q.values, a = new V3(), b = new Q4(); if (p === 'position') for (let i = 0; i < v.length; i += 3) a.fromArray(v, i).multiplyScalar(.01 * ALTO).applyQuaternion(RAIZ).toArray(v, i); else for (let i = 0; i < v.length; i += 4) b.fromArray(v, i).premultiply(RAIZ).toArray(v, i); } P.push(q); }
  return new THREE.AnimationClip(nombre, cl.duration, P);
}

class Hombre {
  constructor(root, clips, scene, D, g, F) {
    Object.assign(this, { root, F, scene, clips }); this.b = {}; this.pos = root.position; this.yaw = 0; this.est = 'quieto'; this.v = 0; this.ruta = null; this.pesoIK = 0; this.ik = null; this.pesoMira = 0; this.mira = null; this.herido = {}; this.t = 0; this.fase = 0; this.vivo = true;
    this.uM = { value: Array.from({ length: MARCAS }, () => new THREE.Vector4(0, -9, 0, 0)) }; this.nM = 0; this.uR = { value: new THREE.Matrix4() }; this.uCara = { value: 0 };
    root.traverse(o => { if (o.isBone) this.b[o.name] = o; }); root.updateMatrixWorld(true); const mats = new Set();
    root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; mats.add(o.material); if (o.isSkinnedMesh) this.piel ||= o; if (o.name.startsWith('mano_')) (this.manos ||= {})[o.name.slice(5)] = o; });
    for (const m of mats) { D.afinar(m); if (m.name === 'pelo') { m.transparent = false; m.alphaTest = .42; m.depthWrite = true; m.alphaToCoverage = false; m.side = THREE.DoubleSide; m.roughness = .55; } m.shadowSide = THREE.DoubleSide; m.aoMapIntensity = .8; movil(m, g); if (m.name !== 'pelo') this.tiza(m); }
    this.rep = {}; for (const k in this.b) this.rep[k] = { m: this.b[k].matrixWorld.clone(), i: this.b[k].matrixWorld.clone().invert(), q: this.b[k].getWorldQuaternion(new Q4()), l: this.b[k].quaternion.clone(), p: this.b[k].position.clone() };
    const i = this.piel.skeleton.bones.indexOf(this.b.Hips); this.uR.value.copy(this.rep.Hips.m).multiply(this.piel.skeleton.boneInverses[i]).multiply(this.piel.bindMatrix);
    this.mix = new THREE.AnimationMixer(root); this.ac = {}; for (const k in clips) { const a = this.ac[k] = this.mix.clipAction(clips[k]); a.setEffectiveWeight(0); if (['atras', 'muere', 'dobla', 'encaja'].includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.play(); } this.poner('quieto', 0);
    this.fal = Array.from({ length: FALDA }, (_, k) => ({ a: this.b[`falda${k}_0`], z: this.b[`falda${k}_1`], p: null })); this.mano('suelta'); scene.add(root); root.updateMatrixWorld(true);
    // cápsulas para saber dónde das: hueso, hueso, radio, zona
    this.cap = [['Head', null, .125, 'cabeza'], ['Neck', 'Spine1', .15, 'pecho'], ['Spine1', 'Hips', .165, 'tripa'], ...['Left', 'Right'].flatMap(s => [[s + 'Arm', s + 'ForeArm', .075, 'brazo'], [s + 'ForeArm', s + 'Hand', .07, 'brazo'], [s + 'UpLeg', s + 'Leg', .115, 'pierna'], [s + 'Leg', s + 'Foot', .09, 'pierna']])];
  }
  /** marcas de tiza en la ropa: se guardan en la postura de reposo, así van pegadas a la tela */
  tiza(m) {
    const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
      antes?.call(m, s, r); s.uniforms.uM = this.uM; s.uniforms.uR = this.uR;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uR; varying vec3 vRep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep = (uR * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRep; uniform vec4 uM[${MARCAS}]; float kTiza;
        float ht(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float rt(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(ht(i), ht(i + vec3(1,0,0)), f.x), mix(ht(i + vec3(0,1,0)), ht(i + vec3(1,1,0)), f.x), f.y), mix(mix(ht(i + vec3(0,0,1)), ht(i + vec3(1,0,1)), f.x), mix(ht(i + vec3(0,1,1)), ht(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        kTiza = 0.; { float n = rt(vRep * 38.) * .6 + rt(vRep * 120.) * .4; for (int i = 0; i < ${MARCAS}; i++) { vec3 d = vRep - uM[i].xyz; d.y *= d.y < 0. ? .55 : 1.; float r = uM[i].w; if (r > 0.) { float l = length(d) / r; kTiza = max(kTiza, smoothstep(1., .25, l + (n - .5) * .9)); float ag = smoothstep(.17, .10, l); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .011, .010), ag); kTiza *= 1. - ag; } } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.83, .81, .74), kTiza * .9); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .97, kTiza);');
    }; const k = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => (k ? k() : '') + 'tiza';
  }
  mano(n) { for (const k in this.manos) this.manos[k].visible = k === n; }
  poner(n, f = .22) { if (this.act === n) return; const a = this.ac[n], v = this.ac[this.act]; if (a.loop === THREE.LoopOnce) a.reset(); if (['anda', 'corre', 'gacha', 'cojo'].includes(n) && ['anda', 'corre', 'gacha', 'cojo'].includes(this.act)) a.time = v.time / v.getClip().duration * a.getClip().duration; this.act = n; this.fund = f; for (const k in this.ac) this.ac[k].p0 = this.ac[k].getEffectiveWeight(); this.tF = 0; }
  /** ruta: [[x, z], ...]; al llegar llama a fin */
  ir(ruta, modo = 'corre', fin = null) { this.ruta = ruta.map(q => new V3(q[0], 0, q[1])); this.modo = modo; this.fin = fin; this.est = 'va'; }
  parar(p = 'nervios') { this.ruta = null; this.est = 'quieto'; this.poner(p); }
  volver(x, z, yaw) { this.pos.set(x, 0, z); this.yaw = yaw; this.vivo = true; this.suelo = this.sentado = null; this.b.Hips.position.copy(this.rep.Hips.p); this.est = 'quieto'; this.ruta = this.fin = this.ik = this.mira = null; this.pesoIK = this.pesoMira = 0; this.v = 0; this.mano('suelta'); this.act = null; for (const k in this.ac) this.ac[k].setEffectiveWeight(0).reset().play(); this.poner('quieto', 0); for (const f of this.fal) f.p = null; this.paso(0); }

  paso(dt) {
    this.t += dt; const b = this.b; this.tF += dt; { const u = this.fund ? C(this.tF / this.fund, 0, 1) : 1, k = u * u * (3 - 2 * u); for (const n in this.ac) { const a = this.ac[n]; a.setEffectiveWeight(n === this.act ? a.p0 + (1 - a.p0) * k : a.p0 * (1 - k)); } }
    if (this.vivo && this.ruta?.length) {
      const q = this.ruta[0], dx = q.x - this.pos.x, dz = q.z - this.pos.z, d = Math.hypot(dx, dz), ult = this.ruta.length === 1, vm = VEL[this.modo], g = ang(Math.atan2(dx, dz) - this.yaw); this.yaw += g * (1 - Math.exp(-(this.modo === 'corre' ? 8 : 6) * dt)); this.v = am(this.v, vm * (Math.abs(g) > 1.2 ? .35 : 1) * (ult ? C(d / .5, .3, 1) : 1), 6, dt);
      this.pos.x += Math.sin(this.yaw) * this.v * dt * .35 + (dx / (d || 1)) * this.v * dt * .65; this.pos.z += Math.cos(this.yaw) * this.v * dt * .35 + (dz / (d || 1)) * this.v * dt * .65; this.poner(this.modo, .2); this.ac[this.modo].timeScale = this.v / VEL[this.modo] * (this.modo === 'corre' ? 1.02 : 1);
      if (d < (ult ? .1 : .32)) { this.ruta.shift(); if (!this.ruta.length) { this.ruta = null; this.est = 'quieto'; this.poner('nervios', .3); const f = this.fin; this.fin = null; f?.(); } }
    } else { this.v = am(this.v, 0, 9, dt); if (this.vivo && this.rumbo != null) this.yaw += ang(this.rumbo - this.yaw) * (1 - Math.exp(-5 * dt)); }
    this.root.rotation.y = this.yaw; if (this.sentado) { this.asiento(); this.faldon(dt); return this; } if (this.suelo) { this.arrastre(dt); this.faldon(dt); return this; } this.mix.update(dt); this.root.updateMatrixWorld(true);
    // el hueso de la cabeza sigue a quien mira; la cadera cae por su peso en los clips de caída
    this.pesoMira = am(this.pesoMira, this.vivo && this.mira ? 1 : 0, 4, dt); if (this.pesoMira > .01 && this.mira) this.mirar(this.mira, this.pesoMira);
    this.pesoIK = am(this.pesoIK, this.vivo && this.ik ? 1 : 0, 6, dt); if (this.pesoIK > .01 && (this.ik || this.ikU)) { this.ikU = this.ik || this.ikU; this.alcanzar(this.ikU, this.pesoIK); }
    this.faldon(dt); this.pies(); return this;
  }
  /** gira un hueso para que lo que apunta a d0 (mundo) apunte a d1 */
  girar(h, d0, d1, w) { const q = new Q4().setFromUnitVectors(d0, d1), p = h.parent.getWorldQuaternion(new Q4()), m = h.getWorldQuaternion(new Q4()).premultiply(q), l = p.invert().multiply(m); h.quaternion.slerp(l, w); h.updateMatrixWorld(true); }
  mirar(q, w) { for (const [n, k] of [['Neck', .4], ['Head', .75]]) { const h = this.b[n], f = new V3(0, 0, 1).applyQuaternion(h.getWorldQuaternion(new Q4()).multiply(this.rep[n].q.clone().invert())), p = h.getWorldPosition(new V3()).add(new V3(0, .08, 0)), d = q.clone().sub(p).normalize(), a = f.angleTo(d); this.girar(h, f, d, w * k * Math.min(1, 1.25 / Math.max(a, .001))); } }
  alcanzar(o, w, lado = 'Right') {
    const A = this.b[lado + 'Arm'], B = this.b[lado + 'ForeArm'], H = this.b[lado + 'Hand'], sg = lado === 'Right' ? 1 : -1, S = A.getWorldPosition(new V3()), e0 = B.getWorldPosition(new V3()), h0 = H.getWorldPosition(new V3()), a = S.distanceTo(e0), dedo = o.dedo ?? .16, c = e0.distanceTo(h0) + dedo, T = o.p.clone(), d = T.sub(S), l = C(d.length(), .12, (a + c) * .995); d.normalize();
    const cx = (a * a + l * l - c * c) / (2 * l), al = Math.sqrt(Math.max(0, a * a - cx * cx)), der = new V3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)).multiplyScalar(sg), polo = new V3(0, o.polo ?? -1, 0).addScaledVector(der, o.fuera ?? .55); polo.addScaledVector(d, -polo.dot(d)).normalize(); const E = S.clone().addScaledVector(d, cx).addScaledVector(polo, al), P = S.clone().addScaledVector(d, l);
    this.girar(A, e0.sub(S).normalize(), E.clone().sub(S).normalize(), w); const e1 = B.getWorldPosition(new V3()), h1 = H.getWorldPosition(new V3()); this.girar(B, h1.sub(e1).normalize(), P.clone().sub(e1).normalize(), w);
    const y = new V3(0, 1, 0).applyQuaternion(H.getWorldQuaternion(new Q4())); this.girar(H, y, o.mano || P.sub(e1).normalize(), w * .9);
  }
  /** de aquí en adelante no hay animación grabada: se arrastra él. malo: 'pierna' o 'brazo', lo que más le has herido */
  tumbar(malo) { this.suelo = { malo, f: 0, k: 0, meta: 1, alza: 0, v: 0, m: {}, plano: 0 }; this.vivo = true; this.v = 0; this.ruta = this.ik = this.rumbo = null; this.pesoIK = 0; }
  /** sentado: alto 0 en el suelo, con las rodillas recogidas; .45, en una silla. Quieto del todo: solo mueve la cabeza */
  asiento() {
    const { alto, incl = 0 } = this.sentado, f = new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), der = new V3(-f.z, 0, f.x), H = this.b.Hips, silla = alto > .2, res = Math.sin(this.t * 1.5) * .012;
    for (const n in this.b) if (!n.startsWith('falda')) this.b[n].quaternion.copy(this.rep[n].l); H.position.set(0, alto + .1, 0); H.quaternion.copy(this.rep.Hips.l).premultiply(new Q4().setFromEuler(new THREE.Euler(silla ? .04 : -.2, 0, 0))); this.root.updateMatrixWorld(true);
    for (const [n, a] of [['Spine', .06], ['Spine1', .1], ['Spine2', .12]]) this.rotar(n, der, -(a + incl + res) * (silla ? .7 : 1.6));
    for (const l of ['Left', 'Right']) { const sg = l === 'Right' ? 1 : -1, w = (y, k) => f.clone().addScaledVector(der, sg * k).setY(y).normalize(); this.girar(this.b[l + 'UpLeg'], this.dir(l + 'UpLeg', l + 'Leg'), w(silla ? -.04 : .62, .2), 1); this.girar(this.b[l + 'Leg'], this.dir(l + 'Leg', l + 'Foot'), silla ? new V3(0, -1, 0).addScaledVector(f, .12).normalize() : w(-1.25, .05), 1); this.girar(this.b[l + 'Foot'], this.dir(l + 'Foot', l + 'ToeBase'), w(-.22, .15), .9); const q = this.b[l + 'Leg'].getWorldPosition(new V3()).add(new V3(0, .075, 0)).addScaledVector(f, silla ? -.1 : .02); this.alcanzar({ p: q, dedo: .1, polo: -.6, fuera: .8 }, 1, l); }
    if (this.mira) this.mirar(this.mira, .8);
  }
  dir(h, hijo) { return this.b[hijo].getWorldPosition(new V3()).sub(this.b[h].getWorldPosition(new V3())).normalize(); }
  rotar(h, eje, a) { const b = this.b[h], p = b.parent.getWorldQuaternion(new Q4()), m = new Q4().setFromAxisAngle(eje, a).multiply(b.getWorldQuaternion(new Q4())); b.quaternion.copy(p.invert().multiply(m)); b.updateMatrixWorld(true); }
  arrastre(dt) {
    const s = this.suelo, f = new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), der = new V3(-f.z, 0, f.x), CIC = 1.75, manco = s.malo === 'brazo', al = s.alza, m1 = (a, b) => a + (b - a) * al; s.k = am(s.k, s.meta, s.meta ? 1.6 : 7, dt); const k = s.k, tira = s.quieto || s.para || k < .75 ? 0 : 1, prisa = s.prisa || 1; s.f = (s.f + dt / CIC * tira * prisa) % 1;
    // tira del cuerpo solo mientras una mano está apoyada: avanza a tirones, no resbalando
    const fase = l => ((s.f + (l === 'Left' || manco ? 0 : .5)) % 1), pul = manco ? Math.max(0, Math.sin((fase('Left') - .38) / .62 * Math.PI)) * (fase('Left') > .38 ? 1.5 : 0) : .35 + .65 * Math.pow(Math.sin(s.f * 2 * Math.PI), 2); s.v = am(s.v, tira * pul * .36 * prisa, 9, dt); this.pos.addScaledVector(f, s.v * dt);
    for (const n in this.b) if (!n.startsWith('falda')) this.b[n].quaternion.copy(this.rep[n].l); const H = this.b.Hips, bal = Math.sin(s.f * 2 * Math.PI) * tira, X = new V3(1, 0, 0);
    H.position.set(0, m1(.135 + .045 * k + .012 * Math.abs(bal), .5), m1(-.38, -.1)); H.quaternion.copy(this.rep.Hips.l).premultiply(new Q4().setFromEuler(new THREE.Euler(m1(1.5 - .08 * k, .12), bal * .1 * (1 - al), bal * .12 * (1 - al), 'YXZ'))); this.root.updateMatrixWorld(true);
    for (const [n, a] of [['Spine', .13], ['Spine1', .17], ['Spine2', .17]]) { this.rotar(n, der, m1(a * k, -.03)); this.rotar(n, Y, bal * -.07 * (1 - al)); }
    // piernas: la buena empuja doblando la rodilla; la mala va detrás, muerta
    for (const l of ['Left', 'Right']) { const sg = l === 'Right' ? 1 : -1, mala = s.malo === 'pierna' && l === 'Right', e = mala ? .06 : (.5 + .5 * Math.sin((s.f + (sg > 0 ? .1 : .6)) * 2 * Math.PI)) * k * .85, at = f.clone().negate(); const mus = at.clone().multiplyScalar(1 - .55 * e).addScaledVector(der, sg * (.13 + .95 * e)).setY(-.07 - .05 * k).normalize().lerp(new V3(0, -1, 0).addScaledVector(f, .12).addScaledVector(der, sg * .12), al).normalize(), esp = at.clone().addScaledVector(der, sg * (mala ? .16 : .1 - .5 * e)).setY(-.03 - .05 * al).normalize();
      this.girar(this.b[l + 'UpLeg'], this.dir(l + 'UpLeg', l + 'Leg'), mus, 1); this.girar(this.b[l + 'Leg'], this.dir(l + 'Leg', l + 'Foot'), esp, 1); this.girar(this.b[l + 'Foot'], this.dir(l + 'Foot', l + 'ToeBase'), at.clone().addScaledVector(der, sg * (mala ? .9 : .25)).setY(-.35).normalize(), .9); }
    // manos: alarga el brazo, apoya, y la mano se queda clavada en el suelo mientras el cuerpo pasa
    for (const l of ['Left', 'Right']) { const sg = l === 'Right' ? 1 : -1, hombro = this.b[l + 'Arm'].getWorldPosition(new V3()), u = fase(l), M = s.m[l] ||= { p: hombro.clone().addScaledVector(f, .2).setY(.03), de: null }; if (manco && l === 'Right') { M.p.copy(hombro).addScaledVector(der, .1).addScaledVector(f, -.34).setY(.05); } else if (tira) { const dest = hombro.clone().addScaledVector(f, .47).addScaledVector(der, sg * .1).setY(.03); if (u < .38) { M.de ||= M.p.clone(); const q = u / .38, e = q * q * (3 - 2 * q); M.p.lerpVectors(M.de, dest, e); M.p.y = .03 + Math.sin(q * Math.PI) * .13; M.aire = true; } else { if (M.aire) { M.aire = false; M.de = null; son('golpeSeco', { v: .3, r: 1.5, p: M.p.clone(), corte: 1800 }); } } } else M.de = null;
      if (l === 'Right' && s.toca) { const q = s.toca; M.q = am(M.q || 0, 1, 2.2, dt); this.alcanzar({ p: M.p.clone().lerp(q, M.q), dedo: .1, polo: -1 }, 1); } else { const caido = M.p.clone().lerp(hombro.clone().addScaledVector(f, .3).addScaledVector(der, sg * .28).setY(.04), (1 - k) * .8), p = caido.lerp(hombro.clone().addScaledVector(f, .16).addScaledVector(der, sg * .05).add(new V3(0, -.5, 0)), al); this.alcanzar({ p, dedo: 0, polo: .5 - al * 1.5, fuera: .9, mano: f.clone().setY(-.12 - al).normalize() }, 1, l); } }
    if (this.mira) this.mirar(this.mira, k * (s.plano ? .1 : 1)); if (tira && Math.random() < dt * 2.2) son('m_arrastre', { v: .03, r: 2.4, p: this.pos.clone().setY(.05), corte: 1400 });
  }
  /** cada tira de la bata es un péndulo de dos tramos que choca con las piernas y con el suelo */
  faldon(dt) {
    const H = this.b.Hips, n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, legs = ['Left', 'Right'].flatMap(s => [[this.b[s + 'UpLeg'], this.b[s + 'Leg'], .125], [this.b[s + 'Leg'], this.b[s + 'Foot'], .105]]).map(([a, b, r]) => [a.getWorldPosition(new V3()), b.getWorldPosition(new V3()), r]), qH = H.getWorldQuaternion(new Q4()), v = new V3(), w = new V3();
    this.fal.forEach((f, k) => {
      const o = f.a.getWorldPosition(new V3()); f.d0 ||= new V3(0, 1, 0).applyQuaternion(this.rep[`falda${k}_0`].l); f.d1 ||= new V3(0, 1, 0).applyQuaternion(this.rep[`falda${k}_1`].l); const r0 = f.d0.clone().applyQuaternion(qH); if (!f.p) { f.p = [o.clone().addScaledVector(r0, L1), o.clone().addScaledVector(r0, L1 + L2)]; f.q = f.p.map(x => x.clone()); }
      if (dt > 0) for (let s = 0; s < n; s++) {
        f.p.forEach((p, i) => { v.copy(p).sub(f.q[i]).multiplyScalar(Math.exp(-(i ? 2.2 : 3.2) * h)); f.q[i].copy(p); p.add(v); p.y -= 9.8 * h * h; p.addScaledVector(w.copy(o).addScaledVector(r0, i ? L1 + L2 : L1).sub(p), (i ? 9 : 30) * h * h * 6); });
        for (let it = 0; it < 3; it++) { v.copy(f.p[0]).sub(o).setLength(L1); f.p[0].copy(o).add(v); v.copy(f.p[1]).sub(f.p[0]); const e = (v.length() - L2) / v.length() * .5; f.p[1].addScaledVector(v, -e * 1.4); f.p[0].addScaledVector(v, e * .6);
          for (const p of f.p) { for (const [a, b, r] of legs) { v.copy(b).sub(a); const u = C(w.copy(p).sub(a).dot(v) / v.lengthSq(), 0, 1); v.multiplyScalar(u).add(a); w.copy(p).sub(v); const l = w.length(); if (l < r) p.addScaledVector(w, (r - l) / (l || 1)); } if (p.y < .03) p.y = .03; } }
      }
      const a = f.p[0].clone().sub(o).normalize(), q = qH.clone().invert(); f.a.quaternion.copy(this.rep[`falda${k}_0`].l).premultiply(new Q4().setFromUnitVectors(f.d0, a.applyQuaternion(q))); f.a.updateMatrixWorld(true); const e = f.p[1].clone().sub(f.a.localToWorld(new V3(0, L1, 0))).normalize(), q1 = f.a.getWorldQuaternion(new Q4()).invert(); f.z.quaternion.copy(this.rep[`falda${k}_1`].l).premultiply(new Q4().setFromUnitVectors(f.d1, e.applyQuaternion(q1))); f.z.updateMatrixWorld(true);
    });
  }
  /** cada pisada suena donde pisa */
  pies() { for (const s of ['Left', 'Right']) { const p = this.b[s + 'ToeBase'].getWorldPosition(new V3()), abajo = p.y < .055, k = 'p' + s; if (abajo && !this[k] && this.v > .4) { const f = this.modo === 'corre' ? 1 : this.modo === 'gacha' ? .3 : .5; son('golpeSeco', { v: .34 * f, r: rnd(1.5, 1.9), p, corte: 2600 }); ruido(.05, 2400, .025 * f, .8, .3); } this[k] = p.y < .085 && (abajo || this[k]); } }

  /** rayo contra el cuerpo: devuelve la zona, el punto y la distancia */
  rayo(o, d, max = 30) {
    let m = null; const A = new V3(), B = new V3(), pr = new V3(), ps = new V3(), R = new THREE.Ray(o, d); for (const [a, b, r, zona] of this.cap) { this.b[a].getWorldPosition(A); if (b) this.b[b].getWorldPosition(B); else { B.copy(A).add(new V3(0, .15, .02).applyQuaternion(this.b[a].getWorldQuaternion(new Q4()).multiply(this.rep[a].q.clone().invert()))); A.lerp(B, .4); } const q = R.distanceSqToSegment(A, B, pr, ps); if (q > r * r) continue; const t = pr.distanceTo(o) - Math.sqrt(r * r - q) * .8; if (t < max && (!m || t < m.t)) m = { t, zona, hueso: a, p: o.clone().addScaledVector(d, t) }; } return m;
  }
  marcar(h, r = .075) { const q = h.p.clone().applyMatrix4(this.b[h.hueso].matrixWorld.clone().invert()).applyMatrix4(this.rep[h.hueso].m); this.uM.value[this.nM++ % MARCAS].set(q.x, q.y, q.z, r); return q; }
  limpiar() { this.uM.value.forEach(m => m.set(0, -9, 0, 0)); this.nM = 0; }
  /** le das: polvo de tiza, marca, y cae hacia donde manda la bala */
  caer(h, dir) {
    this.marcar(h); this.herido[h.zona] = (this.herido[h.zona] || 0) + 1; const s = dir.clone().negate(), F = this.F; F.humo(h.p, s, { k: 7, tam: .1, crece: 1.1, op: .62, c: 0xe9e4d6, vida: 1.5, vel: .9 }); F.humo(h.p, dir, { k: 6, tam: .13, crece: 1.6, op: .5, c: 0xe9e4d6, vida: 2.2, vel: 1.6 }); son('punch2', { v: .55, p: h.p, r: .8, corte: 1500 }); ruido(.22, 3200, .10, .6, .5);
    this.vivo = false; this.ruta = this.fin = this.ik = this.ikU = null; this.pesoIK = 0; this.mano('suelta'); const f = Math.sin(this.yaw) * dir.x + Math.cos(this.yaw) * dir.z, corr = this.v > 2; this.est = 'cae'; this.tCae = 0;
    const n = h.zona === 'tripa' && !corr ? 'dobla' : f < .1 ? 'atras' : 'muere'; if (n === 'atras') this.yaw = Math.atan2(-dir.x, -dir.z) + rnd(-.5, .5); this.poner(n, corr ? .16 : .12); this.ac[n].timeScale = n === 'dobla' ? 1.5 : n === 'atras' ? 1.25 : 1.4; this.duraCae = this.ac[n].getClip().duration / this.ac[n].timeScale;
  }
}
