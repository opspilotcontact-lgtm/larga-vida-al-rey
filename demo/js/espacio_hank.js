// Los dos trajes. El de Hank lleva esqueleto: se mueve como quien flota, con los brazos y las piernas llegando tarde. El otro está vacío y quieto.
// La visera dorada refleja de verdad: un cubo pequeño que se repasa cara a cara, una por fotograma, solo para el traje que tienes cerca.
import * as THREE from 'three';
import { SOL } from './espacio_escena.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, C = THREE.MathUtils.clamp, Y = new V3(0, 1, 0), LEJOS = 17, _m = new THREE.Matrix4(), _x = new V3(), _z = new V3();
/** giro que lleva Y a u, con la bisagra hacia h */
const marco = (u, h, q = new Q4()) => { const y = u.clone().normalize(), x = h.clone().addScaledVector(y, -h.dot(y)); if (x.lengthSq() < 1e-5) x.set(1, 0, 0).addScaledVector(y, -y.x); x.normalize(); return q.setFromRotationMatrix(_m.makeBasis(x, y, _z.crossVectors(x, y))); };

// ================================================ la visera
let cubo = null; const CARAS = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
class Reflejo {
  constructor(doble) { this.rt = new THREE.WebGLCubeRenderTarget(192, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.CubeCamera(.12, 700, this.rt); this.i = 0; this.dueño = null; this.t = 0; this.doble = doble; this.on = false; this.u = { tC: { value: this.rt.texture }, hay: { value: 0 }, sol: { value: SOL }, luz: { value: 1 } }; }
  /** oro: la de Hank. Sin él, cristal liso y oscuro: se ve que dentro no hay nadie */
  material(tex, oro = true) {
    return new THREE.ShaderMaterial({ uniforms: { ...this.u, tR: { value: tex }, oroK: { value: oro ? 1 : 0 } }, vertexShader: `varying vec3 vN, vW; varying vec2 vU;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){ vU = uv; vec3 objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed = position;
        #include <skinning_vertex>
        vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `varying vec3 vN, vW; varying vec2 vU; uniform samplerCube tC; uniform sampler2D tR; uniform float hay, oroK; uniform vec3 sol;
      void main(){ vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float nv = max(0., dot(N, V)), roce = texture2D(tR, vU * 5.).b, raya = texture2D(tR, vU * vec2(31., 3.)).b; vec3 R = reflect(-V, N), oro = mix(vec3(1., .60, .20), vec3(1., .86, .62), pow(1. - nv, 3.)); vec3 e = textureCube(tC, R, .4 + roce * 1.4).rgb * hay; float s = max(0., dot(R, sol)); e += vec3(1., .9, .74) * (22. * smoothstep(.99985, .99998, s) + 1.1 * pow(s, 900.) + .05 * pow(s, 24.) * (.5 + raya)) * step(-.27, sol.y); vec3 c = e * oro * mix(.62, 1., pow(1. - nv, 4.)) + vec3(.010, .0062, .0022) * (.5 + roce); if (oroK < .5) c = e * vec3(.86, .97, 1.) * (.045 + .8 * pow(1. - nv, 4.)) + vec3(.0055, .0075, .0078) * (.6 + roce); gl_FragColor = vec4(c, 1.); }` });
  }
  /** desde dentro del dibujo, como un espejo. Una cara por fotograma */
  repasa(r, scene, camera, obj, centro) {
    if (this.on || scene.overrideMaterial || camera.isOrthographicCamera || !camera.parent) return; const t = performance.now(), D = camera.position.distanceTo(centro); if (t - this.t < 6 || D > 14 && this.u.hay.value && this.dueño === obj || this.dueño && this.dueño !== obj && this.dc < D && t - this.t < 400) return; this.t = t; this.dc = D; const nuevo = this.dueño !== obj; this.dueño = obj; this.on = true;
    const cam = this.cam; cam.position.copy(centro); cam.updateMatrixWorld(true); if (cam.coordinateSystem !== r.coordinateSystem) { cam.coordinateSystem = r.coordinateSystem; cam.updateCoordinateSystem(); } const rt = r.getRenderTarget(), ca = r.getActiveCubeFace(), mi = r.getActiveMipmapLevel(), so = r.shadowMap.autoUpdate, H = window.DEMO?.manos?.g, tapa = scene.children.filter(o => o.visible && (o.renderOrder === 999 || o.isPoints)), ho = H?.visible; r.shadowMap.autoUpdate = false; obj.visible = false; if (H) H.visible = false; for (const o of tapa) o.visible = false; if (this.doble) { this.doble.position.copy(camera.position); this.doble.position.y -= .1; this.doble.lookAt(centro); this.doble.visible = true; }
    const n = nuevo || !this.u.hay.value ? 6 : 1; for (let k = 0; k < n; k++) { this.i = (this.i + 1) % 6; this.rt.texture.generateMipmaps = this.i === 5 || k === n - 1; r.setRenderTarget(this.rt, this.i); r.clear(); r.render(scene, cam.children[this.i]); } this.u.hay.value = 1; if (this.doble) this.doble.visible = false; for (const o of tapa) o.visible = true; if (H) H.visible = ho; obj.visible = true; r.shadowMap.autoUpdate = so; r.setRenderTarget(rt, ca, mi); this.on = false;
  }
}

// ================================================ Hank
// posturas: hacia dónde va cada tramo, en su cuerpo (x: su izquierda, y: arriba, z: delante). [brazo, antebrazo] y [muslo, pierna]. null: como en la lámina
const POSES = {
  flota: { D: null, I: [[.62, -.28, .52], [-.10, .62, .74]], PD: null, PI: null },
  saluda: { D: null, I: [[.80, .42, .30], [.10, .95, .18]], PD: null, PI: null },
  atado: { D: [[-.52, -.80, -.12], [-.30, -.78, .42]], I: [[.36, -.74, .50], [-.72, .10, .66]], PD: [[-.16, -.90, .30], [-.08, -.80, -.55]], PI: [[.20, -.94, .06], [.10, -.70, -.68]] },
  frenado: { D: [[-.66, -.42, .44], [-.24, -.60, .70]], I: [[.46, -.20, .82], [-.42, .20, .86]], PD: [[-.22, -.52, .78], [-.10, -.92, .12]], PI: [[.24, -.62, .70], [.12, -.94, -.06]] },
  dentro: { D: [[-.40, -.90, .10], [-.22, -.92, .28]], I: [[.70, .30, .40], [.36, .88, .10]], PD: [[-.10, -.98, .12], [-.05, -.98, -.14]], PI: [[.12, -.98, .05], [.07, -.97, -.20]] }
};
const RAMAS = { D: ['hombroD', 'codoD', 'manoD'], I: ['hombroI', 'codoI', 'manoI'], PD: ['musloD', 'rodillaD', 'pieD'], PI: ['musloI', 'rodillaI', 'pieI'] };

export class Hank {
  constructor(glb, tex, reflejo) {
    const o = this.obj = new THREE.Group(), e = glb.getObjectByName('esqueleto'), H = this.H = {}, d = this.d = new THREE.Group(); d.position.y = -1.1; o.add(d); d.add(e); e.updateMatrixWorld(true); this.cerca = []; this.lejos = []; const inv = e.matrixWorld.clone().invert(); e.traverse(b => { if (b.isBone) { b.updateWorldMatrix(true, false); const M = inv.clone().multiply(b.matrixWorld), p = new V3(), q = new Q4(), s = new V3(); M.decompose(p, q, s); H[b.name] = { b, p, q, l: b.quaternion.clone(), pos: b.position.clone(), dir: Y.clone().applyQuaternion(q), m: new Q4() }; } });
    d.traverse(m => { if (!m.isMesh) return; const k = m.name + ' ' + (m.parent?.name || ''); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (/visera/.test(k)) { m.material = reflejo.material(tex); m.userData.sinAO = false; this.visera = m; this.cerca.push(m); m.castShadow = false; const c = new V3(); m.onBeforeRender = (r, s, cam) => reflejo.repasa(r, s, cam, this.obj, H.cabeza.b.getWorldPosition(c)); } else (/lejos/.test(k) ? this.lejos : this.cerca).push(m); }); for (const m of this.lejos) m.visible = false;
    this.R = {}; for (const k in RAMAS) { const [a, b] = RAMAS[k].map(n => H[n]); const h = new V3().crossVectors(a.dir, b.dir); if (h.lengthSq() < .01) h.set(k[0] === 'P' ? 1 : -1, 0, 0); h.normalize(); this.R[k] = { h, fa: marco(a.dir, h).invert(), fb: marco(b.dir, h).invert(), u: a.dir.clone(), v: b.dir.clone(), du: new V3(), dv: new V3(), a, b, c: H[RAMAS[k][2]], fase: Object.keys(RAMAS).indexOf(k) * 1.9 }; }
    this.t = 0; this.v0 = new V3(); this.ac = new V3(); this.cab = new V3(); this.cabV = new V3(); this.pen = new V3(); this.penV = new V3(); this.pose = 'flota'; this.tS = 6; const P = {}; for (const n of ['torso', 'cabeza', 'hombroD', 'hombroI', 'codoD', 'codoI', 'musloD', 'musloI', 'rodillaD', 'rodillaI']) P[n] = new THREE.Object3D(); o.userData.P = P;       // espacio_main.js giraba las cápsulas de antes por aquí: que gire lo que quiera
    // el parche del hombro: el sitio lo da hank.json (espacio_traje.py), en la postura de reposo
    if (H.hombroI) { const o = this.parche = new THREE.Object3D(), n = new V3(.146, .673, .725).normalize(), u = new V3(-.133, .740, -.660); u.addScaledVector(n, -u.dot(n)).normalize(); o.position.set(.364, 1.479, .096).addScaledVector(n, .006); o.quaternion.setFromRotationMatrix(_m.makeBasis(new V3().crossVectors(u, n), u, n)); e.add(o); e.updateMatrixWorld(true); H.hombroI.b.attach(o); }
  }
  /** LÁZARO cosido al hombro: la marca va de calco, como en la nave. K: lo que devuelve marca.js, ya con 'ojo_solo' y 'palabra' */
  marcar(K, k = .062) {
    if (!this.parche) return; const HUESO = [.72, .64, .5], l = [{ n: 'emblema_lazaro', p: [0, .008, 0], ancho: k * 1.0, tinte: HUESO, gasto: .08 }, { n: 'ojo_solo', p: [0, .008, .0004], ancho: k * .19, gasto: .08 }, { n: 'palabra', p: [0, -k * .52, 0], ancho: k * .9, gasto: .05 }]; const o = K.malla(l); o.userData.sinChoque = true; this.parche.add(o);
  }
  elige(c, A, G) { const f = G?.mis?.fase; if (this.guiado) return 'dentro'; if (A.atado === c) return A.hk?.ten > 90 || A.agarre && c.v.length() > 1.6 ? 'frenado' : 'atado'; const D = c.p.distanceTo(A.p); this.tS -= 0; return f !== 'fin' && D < 34 && D > 3 && Math.sin(this.t * .42) > .25 ? 'saluda' : 'flota'; }
  /** c: su cuerpo en la física */
  paso(dt, c, A, ojo) {
    if (dt <= 0) return; dt = Math.min(dt, .05); this.t += dt; const t = this.t, D = ojo.distanceTo(c.p), lejos = this.lejos[0]?.visible ? D > LEJOS - 1.5 : D > LEJOS; for (const m of this.lejos) m.visible = lejos; for (const m of this.cerca) m.visible = !lejos; if (D > 130) return;
    const a = _x.copy(c.v).sub(this.v0).divideScalar(dt).applyQuaternion(c.iq); this.v0.copy(c.v); if (a.length() > 14) a.setLength(14); this.ac.lerp(a, 1 - Math.exp(-9 * dt)); const w = c.w.clone().applyQuaternion(c.iq); this.pose = this.elige(c, A, window.DEMO); const pose = POSES[this.pose], vivo = this.pose === 'dentro' ? .45 : 1; const H = this.H;
    const tq = H.torso.m.setFromEuler(new THREE.Euler(Math.sin(t * .53) * .045 * vivo - this.ac.z * .006, Math.sin(t * .37 + 1) * .05 * vivo, Math.sin(t * .44 + 2) * .035 * vivo + this.ac.x * .006)).multiply(H.torso.q); this.pon('torso', tq, null);
    for (const k in this.R) {
      const r = this.R[k], P = pose[k], pier = k[0] === 'P', f = r.fase, q = new V3(), U = P ? new V3(...P[0]) : r.a.dir.clone(), W = P ? new V3(...P[1]) : r.b.dir.clone(); U.normalize(); W.normalize(); const am = (k === 'D' ? .06 : pier ? .15 : .11) * vivo, brega = pier && this.pose === 'atado' ? .16 * Math.sin(t * 1.5 + (k === 'PI' ? 3.1 : 0)) : 0;      // la mano de la bombona pesa y se mueve poco; las piernas buscan suelo
      U.add(q.set(Math.sin(t * .71 + f) * .6, Math.sin(t * .93 + f * 2.1) * .5, Math.sin(t * .59 + f * 1.3) + brega / Math.max(am, .01)).multiplyScalar(am)).addScaledVector(this.ac, -.030).add(q.crossVectors(w, U).multiplyScalar(-.16)).normalize(); W.add(q.set(Math.sin(t * .83 + f * 1.7) * .5, Math.sin(t * .67 + f) * .4, Math.sin(t * 1.02 + f * .6)).multiplyScalar(am * 1.25)).addScaledVector(this.ac, -.045).add(q.crossVectors(w, W).multiplyScalar(-.26)).normalize();
      for (const [x, v, m, kk, cc] of [[r.u, r.du, U, 13, 4.4], [r.v, r.dv, W, 8.5, 3.1]]) { v.addScaledVector(m, kk * dt).addScaledVector(x, -kk * dt).multiplyScalar(Math.exp(-cc * dt)); x.addScaledVector(v, dt).normalize(); }      // cada tramo va por muelle: arranca tarde y se pasa un poco
      const h = new V3().crossVectors(r.u, r.v); if (h.lengthSq() < .03) h.addScaledVector(r.hv || r.h, .2); if (pier && h.x < 0) h.x = Math.abs(h.x) * .2; if (r.hv) h.normalize().lerp(r.hv, Math.exp(-6 * dt)); h.normalize(); (r.hv ||= new V3()).copy(h); const g = tq.clone().multiply(_iq.copy(H.torso.q).invert()); r.a.m.copy(g).multiply(marco(r.u, h)).multiply(r.fa).multiply(r.a.q); r.b.m.copy(g).multiply(marco(r.v, h)).multiply(r.fb).multiply(r.b.q); this.pon(RAMAS[k][0], r.a.m, H.torso.m); this.pon(RAMAS[k][1], r.b.m, r.a.m); r.c.m.copy(r.b.m).multiply(r.c.l); if (r.c !== H.manoD) r.c.b.quaternion.copy(r.c.l).multiply(_q.setFromEuler(_e.set(Math.sin(t * .9 + f) * .12 * vivo, 0, Math.sin(t * .7 + f * 2) * .10 * vivo)));
    }
    // te busca con el casco, sin prisa
    { const mi = A.p.clone().sub(c.p).applyQuaternion(c.iq), ry = C(Math.atan2(mi.x, mi.z), -.95, .95), rx = C(-Math.atan2(mi.y - .5, Math.hypot(mi.x, mi.z)), -.45, .5), k = D < 40 && Math.abs(Math.atan2(mi.x, mi.z)) < 2.4 ? 1 : 0; for (const [i, m] of [['x', rx * k + Math.sin(t * .5) * .05], ['y', ry * k + Math.sin(t * .31) * .09], ['z', Math.sin(t * .43) * .06]]) { this.cabV[i] += ((m - this.cab[i]) * 22 - this.cabV[i] * 7) * dt; this.cab[i] += this.cabV[i] * dt; } H.cabeza.m.setFromEuler(_e.set(this.cab.x, this.cab.y, this.cab.z, 'YXZ')).multiply(H.cabeza.q); this.pon('cabeza', H.cabeza.m.premultiply(tq.clone().multiply(_iq.copy(H.torso.q).invert())), H.torso.m); }
    // la bombona cuelga de la mano, con su propio retraso
    if (H.butano) { for (const [i, f] of [['x', this.ac.z * .05 + w.x * .25], ['z', -this.ac.x * .05 + w.z * .25]]) { this.penV[i] += ((C(f, -.5, .5) + Math.sin(t * .8 + (i === 'x' ? 0 : 2)) * .05 - this.pen[i]) * 20 - this.penV[i] * 2.6) * dt; this.pen[i] = C(this.pen[i] + this.penV[i] * dt, -.6, .6); } H.butano.b.quaternion.copy(_q.setFromEuler(_e.set(this.pen.x, 0, this.pen.z, 'XYZ'))).multiply(H.butano.l); }
  }
  pon(n, m, padre) { const h = this.H[n]; if (!h) return; h.b.quaternion.copy(padre ? _iq.copy(padre).invert().multiply(m) : m); }
}
const _iq = new Q4(), _q = new Q4(), _e = new THREE.Euler();

/** los dos trajes, si nave.glb los trae: { hank, hueco: Group } */
export function trajes(glb, tex, scene) {
  if (!glb?.getObjectByName('esqueleto')) return null; const L = glb.getObjectByName('hueco_lejos'); let doble = null; if (L) { doble = new THREE.Group(); const m = L.clone(true); m.position.y -= 1.5; doble.add(m); doble.visible = false; const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.5, 5) })); f.position.set(-.1, .2, .16); doble.add(f); scene.add(doble); } const R = cubo = new Reflejo(doble), hank = new Hank(glb, tex, R), hueco = new THREE.Group(), g = new THREE.Group(); g.position.y = -1.05; hueco.add(g); const A = glb.getObjectByName('hueco'), v = glb.getObjectByName('visera_hueco'); hueco.userData = { cerca: [], lejos: [] };
  for (const [o, k] of [[A, 'cerca'], [v, 'cerca'], [L, 'lejos']]) if (o) { g.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; hueco.userData[k].push(m); } }); } v?.traverse(m => { if (m.isMesh) { m.material = R.material(tex, false); m.castShadow = false; const c = new V3(); m.onBeforeRender = (r, s, cam) => R.repasa(r, s, cam, hueco, m.geometry.boundingSphere ? m.localToWorld(c.copy(m.geometry.boundingSphere.center)) : m.getWorldPosition(c)); } }); L?.traverse(m => { m.visible = !m.isMesh; }); return { hank, hueco, reflejo: R };
}
void Y; void cubo; void CARAS;
