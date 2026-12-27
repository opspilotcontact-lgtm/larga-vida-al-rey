// La pizarra: letras trazo a trazo para que la mano las escriba de verdad, manga que borra y palotes que nadie borra.
import * as THREE from 'three';
const W = 2048, H = 1049, V3 = THREE.Vector3, C = THREE.MathUtils.clamp;
const E = [[.08, .76], [.42, .72], [.36, .54], [.2, .5], [.07, .68], [.1, .9], [.26, 1], [.43, .9]], O = [[.28, .5], [.08, .62], [.07, .85], [.25, 1], [.43, .86], [.42, .62], [.28, .5]];
const L = {
  '¿': [.55, [[.32, .3], [.32, .34]], [[.32, .52], [.3, .68], [.12, .84], [.1, 1.05], [.27, 1.18], [.46, 1.08]]], '?': [.55, [[.08, .18], [.2, .02], [.4, .05], [.46, .25], [.29, .45], [.26, .68]], [[.26, .92], [.26, .96]]],
  P: [.55, [[.1, 0], [.1, 1]], [[.1, .03], [.42, .06], [.48, .26], [.35, .46], [.1, .5]]], o: [.5, O], r: [.42, [[.1, .5], [.1, 1]], [[.1, .68], [.22, .52], [.38, .53]]],
  q: [.54, [[.4, .55], [.22, .5], [.06, .66], [.08, .88], [.24, .97], [.4, .82]], [[.41, .5], [.41, 1.32]]], u: [.54, [[.08, .5], [.08, .82], [.2, .99], [.36, .9], [.41, .7]], [[.41, .5], [.42, 1]]], e: [.5, E], 'é': [.5, E, [[.22, .36], [.36, .18]]],
  M: [.78, [[.05, 1], [.1, 0]], [[.1, 0], [.34, .6]], [[.34, .6], [.58, 0]], [[.58, 0], [.64, 1]]], c: [.48, [[.4, .58], [.24, .5], [.07, .66], [.08, .88], [.24, 1], [.42, .9]]], n: [.52, [[.08, .5], [.08, 1]], [[.08, .7], [.22, .52], [.36, .56], [.4, .75], [.41, 1]]],
  s: [.46, [[.38, .56], [.2, .5], [.08, .6], [.2, .72], [.36, .82], [.3, .97], [.08, .96]]], Y: [.55, [[.02, 0], [.26, .45]], [[.5, 0], [.26, .45], [.24, 1]]], a: [.55, [[.4, .56], [.2, .5], [.06, .72], [.1, .95], [.26, .98], [.4, .8]], [[.41, .5], [.41, .92], [.5, 1]]],
  t: [.48, [[.22, .2], [.2, .85], [.32, 1], [.42, .95]], [[.04, .5], [.42, .48]]], i: [.3, [[.15, .5], [.15, 1]], [[.15, .26], [.15, .3]]], 'í': [.32, [[.15, .5], [.15, 1]], [[.13, .36], [.27, .18]]], '.': [.25, [[.1, .95], [.1, .99]]], ' ': [.36]
};
export function tiza(X) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), base = X.pizarra.material.map.image, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; X.pizarra.material.map = t; X.pizarra.material.needsUpdate = true;
  const limpio = document.createElement('canvas'); limpio.width = W; limpio.height = H; { const q = limpio.getContext('2d'); q.filter = 'blur(46px) brightness(.72)'; q.drawImage(base, -40, -40, W + 80, H + 80); q.filter = 'blur(7px)'; q.globalAlpha = .13; q.drawImage(base, 10, 4); }
  const pat = g.createPattern(limpio, 'no-repeat'), luz = y => C(.34 + 1.05 * Math.exp(-Math.pow((y / H + .1) / .52, 1.15)), 0, 1.1);
  const T = {
    mundo: (x, y) => new V3(-1.75 + (x / W - .5) * 2.46, 1.78 - (y / H - .5) * 1.26, -3.95), listo() { g.globalAlpha = 1; g.drawImage(base, 0, 0, W, H); t.needsUpdate = true; },
    punto(x, y, r = 5, f = 1) { const k = luz(y); for (let i = 0; i < 5; i++) { g.globalAlpha = (.25 + Math.random() * .6) * f; g.fillStyle = `rgb(${232 * k | 0},${226 * k | 0},${206 * k | 0})`; g.beginPath(); g.ellipse(x + (Math.random() - .5) * r * 1.5, y + (Math.random() - .5) * r * 1.5, r * (.35 + Math.random() * .4), r * (.25 + Math.random() * .35), Math.random() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; t.needsUpdate = true; },
    linea(x0, y0, x1, y1, r = 5, f = 1) { const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / 2.6 | 0); for (let i = 0; i <= n; i++) T.punto(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, f); },
    manga(x, y, r = 95) { g.globalAlpha = .5; g.fillStyle = pat; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (Math.random() - .5) * 26, y + (Math.random() - .5) * 26, r * .55, r, .25, 0, 7); g.fill(); } g.globalAlpha = 1; t.needsUpdate = true; },
    /** palote: uno por cada vez que ha caído. Estos no se borran nunca */
    palote(n) { const i = n - 1, gr = i / 5 | 0, k = i % 5, x = 120 + (gr % 9) * 118, y = 905 + (gr / 9 | 0) * 80; if (k < 4) T.linea(x + k * 19, y + 2, x + k * 19 - 4, y + 62, 4.5); else T.linea(x - 14, y + 50, x + 74, y + 10, 4.5); },
    /** la sala vista desde arriba, con una cruz donde cayó. La dibuja él, no el juego */
    plano(cruces) { const X0 = 1330, Y0 = 560, k = 52, a = (x, z) => [X0 + (x + 5) * k, Y0 + (z + 4) * k * .92], j = () => (Math.random() - .5) * 5, l = (p, q, r = 4) => { const A = a(...p), B = a(...q); T.linea(A[0] + j(), A[1] + j(), B[0] + j(), B[1] + j(), r); }; T.manga(1500, 700, 120); T.manga(1700, 740, 130); T.manga(1840, 700, 110); l([-5, -4], [5, -4]); l([5, -4], [5, 4]); l([5, 4], [-5, 4]); l([-5, 4], [-5, -4]); l([1.4, -3.2], [4.3, -3.2], 3); l([1.4, -4], [1.4, -3.2], 3); l([.95, -1.85], [1.35, -1.85], 3); l([1.35, -1.85], [1.35, -.75], 3); l([1.35, -.75], [.95, -.75], 3); l([.95, -.75], [.95, -1.85], 3); for (let i = 0, p; i < 13; i++) { const q = [2.55 + Math.cos(i / 12 * 6.28) * .5, .9 + Math.sin(i / 12 * 6.28) * .5]; if (p) l(p, q, 3); p = q; } { const o = a(.5, 3.35); T.linea(o[0] - 8, o[1], o[0] + 8, o[1], 6); T.linea(o[0], o[1], o[0], o[1] - 26, 3); } for (const [x, z] of cruces) { const c = a(x, z); T.linea(c[0] - 15, c[1] - 14, c[0] + 15, c[1] + 15, 7); T.linea(c[0] + 15, c[1] - 15, c[0] - 14, c[1] + 15, 7); } },
    /** trazos sueltos, para que la mano los siga */
    flecha(P) { return P.map(q => new THREE.CatmullRomCurve3(q.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getSpacedPoints(60)); },
    /** convierte un texto en una lista de trazos de puntos seguidos */
    trazos(txt, x0, y0, alto) { const P = []; let x = x0; for (const ch of txt) { const [an, ...ts] = L[ch] || L[' ']; for (const q of ts) { const cv = new THREE.CatmullRomCurve3(q.map(([a, b]) => new V3(x + a * alto + (Math.random() - .5) * alto * .03, y0 + b * alto + (Math.random() - .5) * alto * .03, 0)), false, 'centripetal'), n = Math.max(2, cv.getLength() / 3 | 0); P.push(cv.getSpacedPoints(n)); } x += (an + .06) * alto; } return P; }
  }; T.listo(); return T;
}
