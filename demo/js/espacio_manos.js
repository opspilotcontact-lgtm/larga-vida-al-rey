// Las manos de Dave dentro del traje: se agarran a la roca de verdad, la izquierda apunta la cuerda, y en la muñeca se ve el aire que queda.
import * as THREE from 'three';
import { N } from './ingravidez.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), _m = new THREE.Matrix4(), amor = (a, b, k, dt) => a.lerp(b, 1 - Math.exp(-k * dt)), giro = (a, b, k, dt) => a.slerp(b, 1 - Math.exp(-k * dt));
/** postura con los dedos hacia f y el dorso hacia n */
const pose = (f, n, q = new Q4()) => { const z = f.clone().negate().normalize(), x = new V3().crossVectors(n, z); if (x.lengthSq() < 1e-4) x.copy(X); x.normalize(); return q.setFromRotationMatrix(_m.makeBasis(x, new V3().crossVectors(z, x), z)); };
export const BOCA = new V3(-.048, .087, -.072);

export class Manos {
  constructor(G, cam, pistola = null) {
    this.cam = cam; this.g = new THREE.Group(); cam.add(this.g); const pz = n => { const o = G[n]?.clone(true) || new THREE.Mesh(new THREE.BoxGeometry(.09, .05, .16), new THREE.MeshStandardMaterial({ color: 0xc8c2b4 })); o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; } }); return o; };
    this.L = {}; for (const s of [-1, 1]) { const h = { s, mano: new THREE.Group(), ante: new THREE.Group(), esp: new THREE.Group(), p: new V3(s * .25, -.5, -.3), q: new Q4(), ancla: null, k: 0 }; h.garra = pz('garra'); h.puno = pz('puno'); h.esp.add(h.garra, h.puno); h.esp.scale.x = s; h.mano.add(h.esp); const a = new THREE.Group(); a.scale.x = s; a.add(pz('antebrazo')); h.ante.add(a); h.brazo = new THREE.Group(); const br = new THREE.Group(); br.scale.x = s; br.add(pz('brazo')); h.brazo.add(br); this.g.add(h.brazo); this.g.add(h.mano, h.ante); this.L[s] = h; }
    { const p = this.pist = new THREE.Group(); if (pistola) { pistola.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); p.add(pistola); } p.visible = false; this.L[1].mano.add(p); p.rotation.z = Math.PI / 2; p.position.set(0, -.035, -.10); }
    const I = this.L[-1]; this.lanza = pz('lanza'); I.mano.add(this.lanza); this.garfio = pz('garfio'); this.garfio.traverse(m => { if (m.isMesh) m.castShadow = true; });
    this.reloj = new THREE.Group(); this.reloj.add(pz('reloj')); I.ante.add(this.reloj); this.reloj.position.set(.012, .062, .125); this.reloj.rotation.set(.35, 0, -.12); this.reloj.scale.setScalar(1.25); this.luces = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.0028, .0052, 4, 8), new THREE.MeshBasicMaterial({ color: 0 })), a = i / 8 * Math.PI * 2; m.position.set(Math.sin(a) * .0225, .0125, -Math.cos(a) * .0225); m.rotation.set(Math.PI / 2, 0, -a, 'YXZ'); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(Y, new V3(Math.sin(a), 0, -Math.cos(a))); this.reloj.add(m); this.luces.push(m); }
    this.piloto = new THREE.Mesh(new THREE.SphereGeometry(.0042, 10, 8), new THREE.MeshBasicMaterial({ color: 0 })); this.piloto.position.set(-.048, .108, .0); I.mano.add(this.piloto); this.bal = new V3(); this.v0 = new V3(); this.t = 0; this.golpe = 0; this.pie = 0;
  }
  /** apoya las manos en la roca cuando te agarras; al trepar van de una en una */
  apoya(A, lado = 0) {
    const g = A.agarre; if (!g) return; const pc = g.b.mundo(g.l), n = g.n.clone().applyQuaternion(g.b.q), r = new V3(1, 0, 0).applyQuaternion(this.cam.quaternion), u = new V3(0, 1, 0).applyQuaternion(this.cam.quaternion), f = new V3(0, 0, -1).applyQuaternion(this.cam.quaternion); r.addScaledVector(n, -r.dot(n)).normalize(); const t = u.addScaledVector(f, .55); t.addScaledVector(n, -t.dot(n)).normalize();
    for (const s of [-1, 1]) { if (lado && s !== lado) continue; const c = g.b.cerca(pc.clone().addScaledVector(r, s * .27).addScaledVector(t, .1 + (lado ? .18 : s * .05)).addScaledVector(n, .15), .9); if (c) this.L[s].ancla = { b: g.b, l: g.b.local(c.p), n: c.n.applyQuaternion(g.b.iq), t: t.clone().applyQuaternion(g.b.iq) }; }
  }
  paso(dt, A, m, reducido) {
    this.t += dt; A.vive?.(dt, A, this.cam.position); const cam = this.cam, cab = A.cabina?.dentro ? A.cabina : null, iq = cam.quaternion.clone().invert(), aCam = v => v.clone().sub(cam.position).applyQuaternion(iq), dir = v => v.clone().applyQuaternion(iq), t = this.t, cu = A.cu; const ac = A.v.clone().sub(this.v0).applyQuaternion(iq); this.v0.copy(A.v); if (ac.length() > 6) ac.setLength(6); amor(this.bal, ac.multiplyScalar(-.035), 9, dt); this.golpe = Math.max(0, this.golpe - dt * 3);
    for (const s of [-1, 1]) {
      const h = this.L[s], k = 13; let p = new V3(s * .3, -.31 + Math.sin(t * .9 + s) * .008, -.44 + Math.cos(t * .7 + s * 2) * .008), f = new V3(-s * .22, .16, -1), n = new V3(s * .28, 1, .12), puno = false, vel = k; if (s < 0) { p.set(-.28, -.265 + Math.sin(t * .9) * .008, -.43); f.set(.1, .12, -1); n.set(-.12, 1, .32); }
      if (A.cargando) { p.y -= .05 * A.carga; p.z += .12 * A.carga; f.y += .35 * A.carga; }
      const a = h.ancla; if (A.agarre && a && a.b === A.agarre.b && !(s < 0 && cu.est !== 'no') && !(s > 0 && A.mano)) { const w = aCam(a.b.mundo(a.l)), nn = dir(a.n.clone().applyQuaternion(a.b.q)), tt = dir(a.t.clone().applyQuaternion(a.b.q)); if (w.z < -.12 && s * w.x > -.12 && w.length() < 1.05 && Math.abs(w.x / w.z) < 2.2 && nn.z > -.35) { p = w.addScaledVector(nn, .055).addScaledVector(tt, -.1); f = tt.addScaledVector(nn, -.18); n = nn; vel = 20; } }
      else if (!A.agarre && A.prev && A.prev.t < .75) { const e = 1 - A.prev.t / .75; p.y += .1 * e; p.z -= .14 * e; f.y += .5 * e; }       // manos por delante antes de tocar
      if (s < 0 && cu.est !== 'no') { const c = A.camino(cam.position.clone()), d = aCam(c[1]).normalize(); const F = Math.min(1, cu.est === 'vuela' ? 1 : .55 + cu.ten / 1800); p.lerp(new V3(-.21, -.2, .08).addScaledVector(d, .5), F); const at = THREE.MathUtils.smoothstep(d.z, -.45, .15); if (at) p.lerp(new V3(-.52, -.44, -.2), at); f = d; n = Math.abs(d.y) > .8 ? new V3(-.1, .2, 1) : new V3(-.15, 1, .1); puno = true; vel = 22; if (cu.rec) p.z += Math.sin(t * 60) * .0015; }
      if (s > 0 && A.mano) { const b = A.mano, c = Math.max(0, A.cargaD); p.set(.3, -.27 - .02 * c, -.46 + .2 * c); if (b.radio > .3) p.set(.33, -.2 - .02 * c, -.52 + .16 * c); f.set(-.1, .1, -1); n.set(.55, 1, .1); puno = true; if (A.gasea) { p.x += Math.sin(t * 71) * .003; p.y += Math.cos(t * 83) * .003; p.z += .04; } }
      if (s > 0) { const on = A.tPist > 0 && !A.mano; this.pist.visible = on; A.culata = Math.max(0, (A.culata || 0) - dt * 5); if (on) { p.set(.17, -.19 + .05 * A.culata, -.5 + .12 * A.culata); f.set(-.03, .03 + .35 * A.culata, -1); n.set(1, .12, 0); puno = true; vel = 26; } }
      if (cab && !puno) { p.y -= cab.sentado ? .10 : .07; p.z += .05; }
      if (cab?.toca && s > 0) { const w = aCam(cab.toca.p), d = w.length(), e = Math.min(1, cab.toca.t / .22) * (cab.toca.t > .36 ? Math.max(0, 1 - (cab.toca.t - .36) / .2) : 1), q = w.clone().divideScalar(d); p.lerp(w.addScaledVector(q, -.155), e); f.lerp(q, e); n.lerp(new V3(.25, 1, .25), e); vel = 24; }      // la mano va al interruptor de verdad
      if (this.empuje > 0 && s > 0 === (this.emD > 0)) { p.z -= .22 * this.empuje; p.y += .05 * this.empuje; }
      p.add(this.bal); p.y -= this.golpe * .03; if (p.z > -.3 && Math.abs(p.x) < .42) p.y = Math.min(p.y, -.36); amor(h.p, p, vel, dt); giro(h.q, pose(f, n), vel, dt); h.garra.visible = !puno; h.puno.visible = puno; h.mano.position.copy(h.p); h.mano.quaternion.copy(h.q); const co = new V3(s * .36, -.5, .06), mu = h.p.clone(); h.ante.position.copy(mu); const fa = mu.clone().sub(co).normalize(), nd = Y.clone().applyQuaternion(h.q); h.ante.quaternion.copy(pose(fa.lerp(new V3(0, 0, -1).applyQuaternion(h.q), s < 0 ? .75 : .45), nd)); h.brazo.position.copy(new V3(0, 0, .31).applyQuaternion(h.ante.quaternion).add(mu)); const hb = h.brazo.position.clone().sub(new V3(s * .26, -.46, .3)); h.brazo.scale.z = Math.max(1, hb.length() / .3); h.brazo.quaternion.copy(pose(hb, nd));
    }
    this.empuje = Math.max(0, (this.empuje || 0) - dt * 4); const n = A.aire, bajo = n < 2.05; this.luces.forEach((l, i) => { const e = THREE.MathUtils.clamp(n - i, 0, 1), par = bajo ? .55 + .45 * Math.sin(t * (n < 1 ? 12 : 6)) : 1, c = n > 4 ? [1.9, 1.45, .95] : n > 2 ? [2.4, 1.05, .22] : [2.6, .42, .1], v = (e > 0 ? .25 + .75 * e : .018) * par; l.material.color.setRGB(c[0] * v, c[1] * v, c[2] * v); });
    const prende = A.apunta && A.apunta.d < N.LARGO && cu.est === 'no'; this.piloto.material.color.setRGB(...(cu.est === 'fija' ? [2.6, 1.3, .3] : prende ? [2.2, 1.7, 1.1] : [.03, .025, .02])); this.garfio.scale.setScalar(1); this.g.updateMatrixWorld(true);
  }
  canon(o = new V3()) { return o.set(-.07, -.035, -.25).applyMatrix4(this.L[1].mano.matrixWorld); }
  boca(o = new V3()) { return o.copy(BOCA).applyMatrix4(this.L[-1].mano.matrixWorld); }
  lanzaQ(o = new Q4()) { return this.L[-1].mano.getWorldQuaternion(o); }
  derecha(o = new V3()) { return this.L[1].mano.getWorldPosition(o); }
}
