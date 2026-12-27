// Bombonas de butano: un tiro o un golpe fuerte y silban un segundo antes de reventar. Daño a las máquinas y a ti en unos 4 m, y el estampido atrae a las demás.
// No trae modelo ni sonido: copia la bombona del sitio y usa lo de efectos.js y sonido.js. Lo monta ronda.js si el sitio dejó X.bombas = { modelo, sitios: [[x, z]], pon, quita }.
import * as THREE from 'three';
const V3 = THREE.Vector3, RADIO = 4, Y = new V3(0, 1, 0);

export function bombonas({ scene, J, X, F, H, SO, herir, marca, todos, mapa }) {
  const { modelo, sitios, pon, quita } = X.bombas, l = [], son = (n, o) => SO.ctx?.() && SO.son(n, o), zumba = (v, f) => SO.ctx?.() && SO.ruido(v, f, .3, 2, .6); let dicho = false;
  // la marca de peligro: una franja amarilla y negra a media altura
  const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#d9a514'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#16120c'; for (let x = -32; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 48, 0); g.lineTo(x + 32, 0); g.fill(); }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const franja = new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: 0xffffff, emissiveIntensity: .12, roughness: .7 });
  // la del callejón está tumbada: las copias, de pie
  const pie = modelo.clone(true); pie.position.set(0, 0, 0); pie.rotation.set(0, 0, 0); pie.visible = true; pie.updateMatrixWorld(true); const caja0 = new THREE.Box3().setFromObject(pie), c0 = caja0.getCenter(new V3()), tam = caja0.getSize(new V3()), alto = tam.y, rad = Math.max(.14, Math.min(tam.x, tam.z) / 2);
  sitios.forEach(([x, z], i) => {
    if (X.hecho('bomba_' + i)) return; if (mapa) { const k = mapa.cerca(x, z); if (k >= 0) { const q = mapa.punto(k); if (Math.hypot(q.x - x, q.z - z) < 1.5) { x = q.x; z = q.z; } } }
    const g = new THREE.Group(), m = pie.clone(true); g.position.set(x, .06, z); m.position.x -= c0.x; m.position.y -= caja0.min.y; m.position.z -= c0.z; const w = new THREE.Group(); w.add(m); g.add(w);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(rad + .006, rad + .006, .075, 20, 1, true), franja); f.position.y = alto * .5; g.add(f); scene.add(g);
    l.push({ i, g, p: new V3(x, .06 + alto * .5, z), col: pon({ min: [x - rad, 0, z - rad], max: [x + rad, alto, z + rad], mat: 'metal', n: 'bomba_' + i }), t: -1, ch: 0, cerca: 0 });
  });
  const enciende = (b, t = 1.1) => { if (b.t >= 0) { b.t = Math.min(b.t, t); return; } b.t = t; son('m_desgarro', { v: .7, p: b.p.clone(), r: 1.6 }); son('m_barra', { v: .5, p: b.p.clone(), r: 1.5 }); F.chispas(b.p, Y, 16, .8); };
  function revienta(b) {
    l.splice(l.indexOf(b), 1); scene.remove(b.g); quita(q => q === b.col); X.marca('bomba_' + b.i); const p = b.p.clone();
    son('explosionGrande', { v: 1, p, eco: .8 }); son('retumbo', { v: .9, p, eco: .7 }); if (H) H.explosion(p, { tipo: 'grande' }); else { F.destello?.(p, 50, .3); F.humo(p, Y, { k: 6, tam: .5, crece: 2.2 }); } F.chispas(p, Y, 110, 2);
    for (const m of todos()) { if (!m.vivo) continue; const d = m.P.distanceTo(p); if (d > RADIO) continue; const n = m.P.clone().sub(p).setY(0); if (n.lengthSq() < .01) n.set(0, 0, 1); n.normalize(); const k = 1 - d / RADIO, en = m.pecho(new V3());
      for (const [parte, f] of [['pecho', 1], ['cabeza', .6], ['bateria', .6]]) if (m.vivo) marca(herir(m, parte, en, n.clone().negate(), n, (30 + 80 * k) * f, { tipo: 'explosion', empuje: 1.2, p: en })); if (d < 2.6 && m.vivo) m.tumbar?.(n, 1); }
    const d = Math.hypot(J.pos.x - p.x, J.pos.z - p.z); if (d < RADIO && J.vivo) J.herir(Math.round(70 * (1 - d / RADIO)) + 6, J.pos.clone().sub(p).setY(0).normalize());
    X.ruido(p, 32); for (const q of l) if (q.p.distanceTo(p) < RADIO) enciende(q, .25);
  }
  const junto = v => l.find(b => Math.hypot(v.x - b.p.x, v.z - b.p.z) < rad + .12 && v.y < alto + .2);
  const dar = J.alDar; J.alDar = (h, n, d, dn) => { dar(h, n, d, dn); const b = junto(h.point); if (b) enciende(b); };
  const golpear = J.pelea.alGolpear; J.pelea.alGolpear = gp => {
    const r = golpear(gp); if (r) return r; const fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
    const b = l.find(q => { const a = q.p.x - J.pos.x, c = q.p.z - J.pos.z, d = Math.hypot(a, c); return d < gp.alcance + .5 && (a * fx + c * fz) / d > .7; }); if (!b) return r;
    const p = b.p.clone(), fuerte = gp.objeto || gp.pierna || gp.carga > .5; son('metal2', { v: .5, r: .8, p }); F.chispas(p, Y, fuerte ? 10 : 3, .5); if (fuerte) enciende(b); else X.ruido(p, 6); return { p, r: {}, R: null };
  };
  return {
    l, enciende,
    paso(dt) {
      for (const b of [...l]) {
        const d = Math.hypot(J.pos.x - b.p.x, J.pos.z - b.p.z);
        if (b.t >= 0) { b.t -= dt; b.g.rotation.z = Math.sin(b.t * 70) * .06; if ((b.ch -= dt) <= 0) { b.ch = .12; F.chispas(b.p, Y, 5, .7); zumba(.5, 3800); } if (b.t < 0) revienta(b); continue; }
        // de cerca se le oye el escape: así se sabe que se puede
        if (d < 2.6 && (b.cerca -= dt) <= 0) { b.cerca = 3; zumba(.16, 5200); if (!dicho && !X.hecho('bomba_vista')) { dicho = true; X.marca('bomba_vista'); X.dice('Pierde gas. Un tiro, o un golpe fuerte, y revienta.'); } }
      }
    }
  };
}
