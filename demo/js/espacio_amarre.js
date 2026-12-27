// 5.0i · Como una nevera. La nave no frena: la paras tú, con la cuerda en la argolla del carguero. Dar, frenar, dar. Si aprietas de más, salta el garfio.
// Carril fijo: la nave solo se acerca; lo único que cambia es lo deprisa que llega.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Cuerpo, N } from './ingravidez.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, GIRO = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), -Math.PI / 2);      // su costado mira a la rampa: lo suyo +x es nuestro +z
/** metros, m/s, y tensión de 0 a 1 (a 1 salta el garfio) */
export const NA = { D: 46, V: 1.9, SUBE: .55, BAJA: 1.3, DA: 3.2, FRENO: .72, SUAVE: .75, MIN: .32, AGARRA: 1.5, HOLA: 27 };
export const ARGOLLA = new V3(-1.02, 2.1, -3.3);

/** el emblema A de LÁZARO, con los vectores de laminas/marca/hacer.py */
export function emblema(x, cx, cy, k, tinta, ojo) { x.save(); x.translate(cx, cy); x.scale(k, k); x.fillStyle = tinta; x.fill(new Path2D('M-62 -34 L-70 -96 L-32 -62 L0 -108 L32 -62 L70 -96 L62 -34 A70 70 0 1 1 -62 -34 Z M0 -40 A46 46 0 1 0 0.01 -40 Z'), 'evenodd'); x.fillStyle = ojo; x.beginPath(); x.arc(0, 6, 22, 0, 7); x.fill(); x.restore(); }

function casco(tex) {
  const g = new THREE.Group(), L = [], r = (() => { let s = 41; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); const caja = (x, y, z, a, b, c, t = .5) => { const k = new THREE.BoxGeometry(a, b, c); k.translate(x, y, z); const K = new Float32Array(72).fill(t); k.setAttribute('color', new THREE.BufferAttribute(K, 3)); L.push(k); };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const z = -22 + i * 5.5, y = -11 + j * 3.6; if (i === 4 && j === 3) continue; caja(.5 + r() * .1, y, z, 1, 3.54, 5.42, .32 + r() * .3); }                   // planchas
  for (let i = 0; i < 10; i++) if (i !== 4 && i !== 5) caja(-.12, 0, -24.7 + i * 5.5, .3, 26, .22, .3); caja(-.1, 4.2, 0, .5, .3, 50, .28); caja(-.1, -3.6, 0, .5, .3, 50, .28); for (let i = 0; i < 14; i++) caja(-.35 - r() * .5, -10 + r() * 20, (r() < .5 ? -1 : 1) * (7 + r() * 16), .8 + r(), .6 + r() * 1.8, .8 + r() * 2.6, .25 + r() * .4);
  caja(1.85, 0, 0, .2, 3.6, 5.5, .10); for (const s of [-1, 1]) { caja(1.3, 0, s * 2.62, 1.1, 3.6, .2, .16); caja(1.3, s * 1.75, 0, 1.1, .2, 5.4, .16); caja(-.1, 0, s * 2.35, .9, 3.4, .5, .55); caja(-.1, s * 1.65, 0, .9, .5, 5.2, .55); }                          // la esclusa
  const m = new THREE.MeshStandardMaterial({ color: 0x8d877c, vertexColors: true, roughness: .82, metalness: .25, bumpMap: tex, bumpScale: 1.4 }), o = new THREE.Mesh(mergeGeometries(L), m); g.add(o);
  { const F = [], f = (x, y, z, a, b, c, t) => { const k = new THREE.BoxGeometry(a, b, c); k.translate(x, y, z); k.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(t), 3)); F.push(k); }; f(12, -6, -30, 20, 66, 190, .16); f(4, 24, -40, 10, 10, 120, .2); f(6, -30, 10, 12, 12, 150, .14); for (let i = 0; i < 46; i++) { const z = -30 + (r() - .5) * 180; f(1.4 + r(), -36 + r() * 60, Math.abs(z) < 30 ? z + 70 : z, 1.5 + r() * 2, 2 + r() * 7, 4 + r() * 14, .12 + r() * .16); }      // el resto del carguero: lo tapa todo
    const q = new THREE.Mesh(mergeGeometries(F), new THREE.MeshStandardMaterial({ color: 0x8d877c, vertexColors: true, roughness: .9, bumpMap: tex, bumpScale: 1 })); g.add(q); const n = 60, v = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .3, .8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .9, .35) }), n), M4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) v.setMatrixAt(i, M4.makeTranslation(1.95, i % 2 ? 17 : -21, -120 + i * 3.1)); g.add(v); }
  const gom = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .9 }), ama = new THREE.MeshStandardMaterial({ color: 0xe09a18, roughness: .5, emissive: 0x6a3c00, emissiveIntensity: .8 }), q = new THREE.Mesh(new THREE.TorusGeometry(1.75, .2, 10, 40), gom); q.rotation.y = Math.PI / 2; q.scale.set(1.18, .86, 1); q.position.x = -.62; g.add(q);
  const a = new THREE.Mesh(new THREE.TorusGeometry(.42, .075, 12, 32), ama); a.position.copy(ARGOLLA); a.rotation.y = .35; g.add(a); const b = new THREE.Mesh(new THREE.BoxGeometry(.95, .3, .3), ama); b.position.copy(ARGOLLA).add(new V3(.55, .38, 0)); g.add(b); const p = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.7, 1.7), new THREE.MeshStandardMaterial({ color: 0x8a5d10, roughness: .8 })); p.position.copy(ARGOLLA).setX(-.05); g.add(p);
  const k = document.createElement('canvas'); k.width = 1024; k.height = 512; const x = k.getContext('2d'); emblema(x, 230, 280, 1.75, '#d8cdb4', '#d0241a'); x.fillStyle = '#d8cdb4'; x.font = '700 138px Bahnschrift, Arial'; x.fillText('LÁZARO', 430, 300); x.font = '600 46px Bahnschrift, Arial'; x.fillText('ENTRADA DE DEVOLUCIONES', 432, 372); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 700; i++) { x.globalAlpha = .5 + r() * .5; x.beginPath(); x.arc(r() * 1024, r() * 512, r() * r() * 9, 0, 7); x.fill(); }      // a plantilla y gastada
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const e = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); e.rotation.y = -Math.PI / 2; e.position.set(-.32, 6.6, 1.2); e.userData.sinAO = true; g.add(e);
  const l1 = new THREE.PointLight(0xffa040, 90, 26, 2); l1.position.set(-2.4, 2.9, 1.2); g.add(l1); const l2 = new THREE.PointLight(0xffb870, 60, 20, 2); l2.position.set(-2.2, 3.1, -3.6); g.add(l2); g.traverse(n => { if (n.isMesh && n !== e) n.castShadow = n.receiveShadow = true; }); const l3 = new THREE.SpotLight(0xfff1d8, 900, 90, .55, .7, 1.6); l3.position.set(-14, 24, 16); g.add(l3, l3.target); return g;
}

export class Amarre {
  /** G: la página · dice, aviso: subtítulos y avisos · ocultar: lo del campo que ya no se ve */
  constructor(G, tex, { dice, aviso, E }) {
    Object.assign(this, { G, dice, aviso, E }); const A = this.A = G.A, M = G.M; this.t = 0; this.D = NA.D; this.v = NA.V; this.T = 0; this.est = 'lanza'; this.saltos = 0; this.picos = 0; this.arriba = false; this.hecho = new Set(); this.fin = null;
    this.vis = G.scene.children.filter(o => o.visible && !o.isLight && !o.isCamera && o !== G.cielo.obj && o !== G.manos.garfio && !o.userData.cuerda && o !== M.nave && o !== M.sitios.hank.obj); for (const o of this.vis) o.visible = false; A.cables = []; A.am.length = 0; A.hk = null; for (const b of M.B) if (b !== M.naveC) b.activo = false; G.foco.on = false;
    const o = this.obj = casco(tex); G.scene.add(o); o.updateMatrixWorld(true); const g = new THREE.BoxGeometry(1.4, 26, 50); g.translate(.4, 0, 0); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const k = new THREE.BoxGeometry(.9, 1.1, 1.1); k.translate(ARGOLLA.x + .1, ARGOLLA.y, ARGOLLA.z); k.deleteAttribute('uv'); k.deleteAttribute('normal');
    this.c = new Cuerpo({ n: M.B.length, obj: o, geo: mergeGeometries([g, k]), masa: 1e9, p: this.sitio(), q: GIRO, fijo: true, tipo: 'carguero' }); M.B.push(this.c); A.carril = true; const h = M.sitios.hank; h.obj.visible = true; h.activo = false; h.guia = null; h.p.set(-.62, .1, 2.7); h.v.set(0, 0, 0); h.w.set(0, 0, 0); h.q.setFromEuler(new THREE.Euler(.05, .25, 0)); h.iq.copy(h.q).invert(); if (M.trajes) M.trajes.hank.guiado = true; o.position.copy(this.c.p); o.quaternion.copy(GIRO);
    const k0 = A.cabina; if (k0) { if (k0.dentro) k0.sal(); if (k0.rampa < .5) { k0.cierra(false); k0.ra = 1; } } A.agarre = null; A.v.set(0, 0, 0); A.p.set(.62, .52, 4.15); A.agarra({ b: M.naveC, d: .74, n: new V3(-1, 0, 0), p: new V3(1.36, .52, 4.12) }, { mira: new V3(0, 0, 1) }); A.soltarCuerda(true); G.vista(Math.PI, .02);      // en la boca de la rampa, agarrado al marco; Hank, detrás
    dice('JOHN', 'No frena.', 1.6); dice('DAVE', '¿No tiene freno?', 1.8); dice('JOHN', 'Frenan ellos, desde allí.', 2.1); dice('JOHN', 'Y no saben que venimos.', 2.2); aviso('Lanza la cuerda a la argolla amarilla con {cuerda}', 9);
  }
  sitio() { return new V3(0, .05, 4.98 + this.D); }                       // a cero, la goma abraza la boca y la rampa entra en la esclusa
  una(k) { return !this.hecho.has(k) && !!this.hecho.add(k); }
  /** antes de la física: aquí el salto no vale y, con el garfio puesto, la cuerda la llevas tú */
  mandos(m) { m.mover.x = m.mover.y = 0; m.salto = { mano: false, nuevo: false, suelto: false }; m.soltar = m.purga = m.tirar = m.atar = m.dispara = false; this.K = m.cuerda.mano; this.da = m.dar || this.tec?.(); m.dar = false; if (this.est === 'tensa' || this.est === 'fin') m.cuerda = { mano: false, nuevo: false, suelto: false }; else m.cuerda = { ...m.cuerda, mano: false }; }
  suceso(n, e) {
    if (n !== 'engancha' || e.b !== this.c || this.est !== 'lanza') return; const a = this.c.mundo(ARGOLLA); if (e.p.distanceTo(a) > NA.AGARRA) { this.A.soltarCuerda(true); this.aviso('Ahí no hay de dónde agarrar. A la argolla', 2.2); return; }
    this.c.local(a, this.A.cu.l); this.est = 'tensa'; this.T = .12; if (this.una('nevera')) { this.G.callar(); this.dice('HANK', 'Como una nevera por la escalera.', 2.2); this.dice('HANK', 'Tú no la paras. Tú la acompañas.', 2.4); } this.aviso('Mantén {cuerda}: frenas. Suelta antes de que cante del todo', 5);
  }
  paso(dt) {
    if (this.est === 'fin') { this.tf += dt; this.c.v.set(0, 0, 0); return; } const A = this.A, ayuda = this.saltos >= 3; this.t += dt; let a = 0;
    if (this.est === 'tensa') {
      const antes = this.T; if (this.K && !(ayuda && this.T > .84)) this.T += NA.SUBE * dt * (.65 + .35 * this.v / NA.V); else this.T -= (this.da ? NA.DA : NA.BAJA) * dt * Math.max(.25, this.T); this.T = Math.max(.08, this.T); a = NA.FRENO * Math.max(0, this.T - .1); A.cu.ten = this.T * 2600;
      if (antes < .74 && this.T >= .74 && this.una('af' + this.picos)) { this.arriba = true; this.dice('HANK', 'Afloja.', .9); } if (this.arriba && this.T < .34) { this.arriba = false; this.picos++; if (this.v > .6) this.dice('HANK', 'Ahora.', .9); }
      this.E.temblar(this.T * .5, this.T, 60); if (this.T >= 1) { this.saltos++; this.T = 0; this.est = 'lanza'; this.arriba = false; A.soltarCuerda(true); this.G.S.di.cortada(); this.E.temblar(1, 1, 200); this.aviso(this.saltos >= 3 ? 'Ha saltado otra vez. Lánzala: esta la coge Hank contigo' : 'De golpe no: ha saltado el garfio. Vuelve a lanzar', 3.2); }
    }
    this.v = Math.max(Math.min(this.v, NA.MIN + this.D * .02), this.v - a * dt); this.D -= this.v * dt; this.c.p.copy(this.sitio()); this.c.v.set(0, 0, -this.v); if (this.D < NA.HOLA && this.una('cerca') && this.est === 'lanza') this.aviso('Ya llega la cuerda. A la argolla amarilla, con {cuerda}', 5);
    if (this.D <= 0) { this.D = 0; this.c.p.copy(this.sitio()); this.est = 'fin'; this.tf = 0; const bien = this.v < NA.SUAVE; this.fin = { v: this.v, bien, saltos: this.saltos, picos: this.picos, t: this.t }; this.G.S.son('placa01', { v: bien ? .5 : 1.2, r: .5 }); this.G.S.son('retumbo', { v: bien ? .35 : 1.2, r: bien ? .8 : .5 }); if (!bien) { this.G.S.son('lamina02', { v: 1, r: .6, en: .12 }); this.G.S.son('placa03', { v: .9, r: .7, en: .3 }); } this.E.temblar(bien ? .3 : 1, .5, bien ? 160 : 600); this.G.sacude(bien ? .3 : 2.2); this.G.callar(); this.dice('JOHN', 'Eso déjalo ahí. Es lo que nos sujeta.', 2.8); }
  }
}
void N; void C;
