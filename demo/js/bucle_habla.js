// Hablar sin palabras en «Otra vez»: la mira como dedo, la bala como palabra, y las ayudas para ver a qué señala él.
import * as THREE from 'three';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, am = THREE.MathUtils.damp;

// Lo que se puede mirar. r: cuánto perdona la mira · toque: adónde lleva la mano · via: por dónde llega desde la pizarra
const COSAS = {
  mesa: { p: [2.55, .85, .9], r: .5, toque: [2.3, .95, .85], mano: 'suelta', via: [[1, -2.85], [2, -2.5], [2, -.6], [1.75, .45]] },
  reloj: { p: [0, 2.72, -3.86], r: .3, toque: [0, 2.72, -3.86], mano: 'indice', via: [[.45, -2.85]] },
  corona: { p: [2.98, .98, -3.44], r: .28, toque: [2.98, 1.05, -3.44], mano: 'indice', via: [[1.2, -2.85], [2.45, -2.75]] },
  pecera: { p: [4.66, 1.15, -1.95], r: .55, toque: [4.38, 1.3, -1.95], mano: 'suelta', via: [[1, -2.85], [2.4, -2.72], [3.7, -2]] }
};
// Los dibujos, en puntos de la pizarra. [PROPUESTA] dos que cenaban juntos, sin decir quién es quién
const l = (a, b, c, d) => [[a, b], [c, d]], o = (x, y, r, k = 1) => Array.from({ length: 11 }, (_, i) => [x + Math.cos(i / 10 * 6.283) * r, y + Math.sin(i / 10 * 6.283) * r * k]);
const sentado = (x, s) => [o(x, 420, 40), l(x, 462, x, 610), l(x, 510, x + 85 * s, 575)];
const DIBUJOS = {
  // la mesa: los dos, frente a frente, con su plato
  mesa: [l(1380, 620, 1900, 620), l(1470, 620, 1445, 780), l(1810, 620, 1835, 780), ...sentado(1440, 1), ...sentado(1840, -1), o(1550, 597, 45, .3), o(1730, 597, 45, .3)],
  // el reloj: las 3:12 y una silla vacía
  reloj: [o(1510, 530, 160), l(1510, 530, 1600, 535), l(1510, 530, 1640, 488), l(1760, 420, 1760, 780), l(1760, 620, 1890, 620), l(1890, 620, 1890, 780)],
  // la corona: la sostienen entre los dos; no la lleva ninguno
  corona: [l(1540, 450, 1740, 450), l(1540, 450, 1520, 340), l(1520, 340, 1590, 405), l(1590, 405, 1640, 320), l(1640, 320, 1690, 405), l(1690, 405, 1760, 340), l(1760, 340, 1740, 450), o(1430, 600, 45), o(1850, 600, 45), l(1430, 645, 1430, 800), l(1850, 645, 1850, 800), l(1430, 690, 1545, 465), l(1850, 690, 1735, 465)],
  // la pecera: dos peces que se miran
  pecera: [l(1390, 400, 1900, 400), l(1900, 400, 1900, 740), l(1900, 740, 1390, 740), l(1390, 740, 1390, 400), o(1530, 570, 75, .48), l(1455, 570, 1415, 520), l(1415, 520, 1415, 620), l(1415, 620, 1455, 570), o(1755, 570, 75, .48), l(1830, 570, 1875, 520), l(1875, 520, 1875, 620), l(1875, 620, 1830, 570)]
};

export function crearHabla({ G, Z, H, T, F, SO, OJO, OJOS, cam, mira, scene, memoria, guardar, fase, llega, haciaTi, cara, aviso, cabeza, escribe, obra, candado, cable, PIZ }) {
  const v3 = a => new V3(...a), apunta = (k, v) => import('./trama.js').then(m => m.apunta(k, v)).catch(() => {});
  // anillo que se llena mientras sostienes la mira
  mira.insertAdjacentHTML('beforeend', '<circle cx="43" cy="43" r="21" transform="rotate(-90 43 43)" stroke-dasharray="132" stroke-dashoffset="132" style="stroke:#ffe2b0;stroke-width:2;opacity:0"/>'); const anillo = mira.lastElementChild;
  const carga = k => { anillo.style.opacity = k > .02 ? .9 : 0; anillo.style.strokeDashoffset = 132 * (1 - C(k, 0, 1)); };
  // brillo del candado y el haz que va de su dedo a lo que señala
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,200,.9)'); r.addColorStop(.25, 'rgba(255,190,90,.45)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }));
  brillo.position.z = .03; brillo.visible = false; brillo.userData.sinAO = true; candado.add(brillo);
  const luz = new THREE.MeshBasicMaterial({ color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), haz = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, 1, 6, 1, true), luz), chispa = new THREE.Mesh(new THREE.SphereGeometry(.028, 8, 6), luz);
  for (const m of [haz, chispa]) { m.visible = false; m.userData.sinAO = true; m.raycast = () => {}; m.frustumCulled = false; scene.add(m); }
  let senal = null, ts = 0, toque = 0, ikAntes = null;
  const objetivo = () => senal === 'candado' ? candado.position : senal === 'cable' ? cable.p : new V3(4.94, 2.2, 1.2);

  /** cada cuadro: si señala algo, la ayuda va creciendo */
  const ayuda = (dt, t) => {
    if (Z.senal !== senal) { senal = Z.senal; ts = 0; toque = 12; Z.nie = 0; ikAntes = null; }
    brillo.visible = senal === 'candado' && !candado.roto; if (brillo.visible) { const p = .5 + .5 * Math.sin(t * 5); brillo.material.opacity = .35 + .65 * p; brillo.scale.setScalar(.17 + .11 * p); }
    haz.visible = chispa.visible = false; if (!senal) { Z.lupa = 0; return; } ts += dt; const q = objetivo(), vivo = H.vivo && !Z.bloqueo;
    if (ts > 6 && vivo && !(Z.nie > 0)) { const m = H.b.RightHand.getWorldPosition(new V3()), d = q.clone().sub(m), n = d.length(); d.divideScalar(n); m.addScaledVector(d, .17); haz.position.copy(m).add(q).multiplyScalar(.5); haz.scale.y = m.distanceTo(q); haz.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); luz.opacity = C((ts - 6) / 2, 0, 1) * (.3 + .15 * Math.sin(t * 7)); chispa.position.copy(m).lerp(q, t * .7 % 1); haz.visible = chispa.visible = true; }
    if (ts > 12 && vivo) { Z.lupa = .4; const d = q.clone().sub(OJO), yaw = Math.atan2(-d.x, -d.z), pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (Math.abs(yaw - OJOS.yaw) > .07) OJOS.yaw = am(OJOS.yaw, yaw, .7, dt); if (Math.abs(pit - OJOS.pitch) > .05) OJOS.pitch = am(OJOS.pitch, pit, .7, dt);
      if ((toque += dt) > 5) { toque = 0; SO.golpeMetal(q, { zona: 'mano', con: 'bala', f: .5 }); SO.son('m_yunque', { v: .35, r: 1.6, p: q }); F.chispas(q, OJO.clone().sub(q).normalize(), 10, .5); } }
    // le has dado a otra cosa: niega y vuelve a señalar
    if (Z.nie > 0 && vivo) { ikAntes ||= H.ik; H.ik = null; Z.nie -= dt; const c = cara(); c.x += Math.sin(Z.nie * 11) * 2.4; H.mira = c; if (Z.nie <= 0) { H.ik = ikAntes; ikAntes = null; } }
  };
  /** cuánto más perdona el disparo según pasa el rato */
  const margen = () => Math.max(0, ts - 4), rendido = () => ts > 25;

  const aqui = (x, z) => { if (!H.vivo || Math.hypot(H.pos.x - x, H.pos.z - z) > .35) H.volver(x, z, haciaTi()); };
  function* ve(ruta) { const f = llega(); H.mira = H.ik = null; H.rumbo = null; H.mano('suelta'); H.ir(ruta, 'corre', f.fin); yield f.ok; }

  function* contesta(id) {
    const c = COSAS[id], p = v3(c.toque); H.mira = v3(c.p); SO.pitido(700, 880, .08, .035, 'sine'); yield .5;
    yield* ve(c.via); H.rumbo = Math.atan2(p.x - H.pos.x, p.z - H.pos.z); H.mira = p; yield .25; H.mano(c.mano); H.ik = { p, dedo: .12 }; yield .9; SO.son('golpeSeco', { v: .25, r: id === 'pecera' ? 3.2 : 1.6, p }); H.mira = cara(); yield .7;
    yield* ve([...c.via.slice(0, -1).reverse(), [-.2, -3.05], [-1.45, PIZ]]); H.rumbo = Math.PI; yield .2;
    obra['d-' + id] ||= { borra: 0, i: 0, j: 0, tr: T.flecha(DIBUJOS[id]) }; yield* escribe('d-' + id, [], 0);
    yield* ve([[-.12, PIZ + .22]]); H.rumbo = haciaTi(); H.mira = cara(); Z.empuje = 0; yield .5;
  }
  /** la mira como dedo: dos cosas «dichas» y sigue. Si no dices nada, la dice él y no insiste */
  function* mirada() {
    G.fase = 'mirada'; const dichos = Z.dichos ||= {};
    yield* fase(function* () {
      aqui(-.12, PIZ + .22);
      while (Object.keys(dichos).length < 2) {
        if (!Z.turno) {
          H.rumbo = haciaTi(); H.mira = cara(); Z.empuje = 0; let id = null, sobre = null, k = 0, t = 0, avisado = false; const falta = Object.keys(COSAS).filter(n => !dichos[n]), propone = falta[0];
          while (!id) {
            t += Z.dt; const f = new V3(0, 0, -1).applyQuaternion(cam.quaternion); let esta = null, min = 9;
            for (const n of falta) { const d = v3(COSAS[n].p).sub(cam.position), a = f.angleTo(d) - Math.atan(COSAS[n].r / d.length()); if (a < .02 && a < min) { min = a; esta = n; } }
            if (esta && esta === sobre) k += Z.dt / 1.2; else { k = esta ? 0 : Math.max(0, k - Z.dt * 2); sobre = esta || sobre; if (!esta && !k) sobre = null; }
            carga(k); if (k >= 1) id = sobre;
            if (t > 3 && !avisado && !Object.keys(dichos).length) { avisado = true; aviso('Mira algo un rato.', 6); }
            if (t > 15) H.mira = (t - 15) % 2.4 < 1.4 ? v3(COSAS[propone].p) : cara();
            if (t > 19 && !id) { Z.turno = [propone, 'el']; id = propone; }
            yield 0;
          }
          carga(0); Z.turno ||= [id, 'tu'];
        }
        const [id, quien] = Z.turno; yield* contesta(id); dichos[id] = quien; Z.turno = null; (memoria.dicho ||= {})[id] = quien; guardar(); apunta('cero-' + id, quien);
        if (quien === 'el' && Object.values(dichos).every(q => q === 'el')) break;
      }
    }, true); carga(0);
  }
  /** la bala como palabra: él golpea la pared, tú contestas con los mismos disparos */
  function* golpes() {
    G.fase = 'golpes'; const g = Z.golpes ||= { r: 0, fallos: 0, tiros: 0 };
    yield* fase(function* (caidas) {
      if (caidas) g.fallos++;
      aqui(-1.3, PIZ); Z.empuje = .2;
      while (g.r < 2 && g.fallos < 3) {
        const n = g.r + 2, lento = g.fallos > 0; Z.oye = null; yield* ve([[-1.3, PIZ]]); H.rumbo = Math.PI; for (let i = 0; i < 9; i++) T.manga(1380 + i * 66, 390, 105); yield .35;
        for (let i = 0; i < n; i++) { const p = new V3(H.pos.x + .28, 1.5, -3.9); H.mano('indice'); H.ik = { p: p.clone().setZ(-3.62), dedo: .1 }; yield lento ? .3 : .16; H.ik = { p, dedo: .1 }; yield .14; SO.son('m_yunque', { v: .7, r: 1.5, p }); SO.son('golpeSeco', { v: .7, r: .9, p }); for (let j = 0; j < 8; j++) T.punto(1480 + i * 170, 370, 22); yield lento ? .65 : .28; }
        H.ik = null; H.mano('suelta'); yield .2;
        // su turno ha acabado: se gira, con la mano por delante
        H.rumbo = haciaTi(); H.mira = cara(); yield .4; H.ik = { get p() { return new V3(H.pos.x + Math.sin(H.yaw) * .35 - .12, 1.38, H.pos.z + Math.cos(H.yaw) * .35); }, dedo: 0 };
        let van = 0, t = 0, ult = 0; Z.oye = m => { if (m && H.root.visible) return; const x = 1480 + van * 170; van++; g.tiros++; ult = t; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283; T.punto(x + Math.cos(a) * 45, 370 + Math.sin(a) * 45, 8); } };
        while (!(van && t - ult > (van >= n ? 1.1 : 2.2)) && !(!van && t > 6)) { t += Z.dt; yield 0; }
        Z.oye = null; H.ik = null;
        if (van === n) { g.r++; g.fallos = 0; SO.pitido(520, 780, .16, .05, 'sine'); yield* cabeza(true); }
        else { g.fallos++; yield* cabeza(false); if (!g.tiros && g.fallos > 1) break; }
      }
      const si = g.r > 0; H.rumbo = haciaTi(); H.mira = cara(); H.ik = null; H.mano('suelta'); H.poner('quieto'); if (si) { SO.pitido(660, 990, .25, .04, 'sine'); yield 1; }
      memoria.confia = si; guardar(); apunta('cero-golpes', si ? 'contesta' : 'calla'); Z.empuje = 0;
    }, true);
  }
  return { mirada, golpes, ayuda, margen, rendido };
}
