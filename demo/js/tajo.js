// Abrir un hueco en lo que ya está hecho: corta por una caja las mallas de un lugar y devuelve lo de dentro como pieza suelta, con su mismo material y su misma luz. Sirve para que una puerta pintada se abra de verdad.
//   const hoja = tajo(nave, [x0, y0, z0], [x1, y1, z1], { eje: [x, y, z] })   → Group con el origen en la bisagra, o null si dentro no había nada. fuera(m) => bool: lo que se corta y se tira
import * as THREE from 'three';
const NO = new Set(['_luz', '_LUZ', 'aBase', 'aBal', 'aHoja']);      // índices: no se pueden promediar, se toma el del vértice más cercano
export function tajo(raiz, min, max, { eje = null, tira = () => false } = {}) {
  const caja = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max)), g = new THREE.Group(), o = eje || min, inv = new THREE.Matrix4(), b = new THREE.Box3(), mallas = []; raiz.updateMatrixWorld(true); raiz.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry.index) mallas.push(m); });
  for (const m of mallas) {
    if (!b.setFromObject(m).intersectsBox(caja)) continue; const G = m.geometry, ix = G.index, at = G.attributes, ns = Object.keys(at), M = m.matrixWorld, v = new THREE.Vector3(), P = new Float32Array(at.position.count * 3); for (let i = 0; i < at.position.count; i++) v.fromBufferAttribute(at.position, i).applyMatrix4(M).toArray(P, i * 3);
    const lee = i => ({ p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], a: ns.map(n => { const q = at[n], r = []; for (let k = 0; k < q.itemSize; k++) r.push(q.getComponent(i, k)); return r; }), i }), mezcla = (a, c, t) => ({ p: a.p.map((x, k) => x + (c.p[k] - x) * t), a: a.a.map((r, j) => NO.has(ns[j]) ? (t < .5 ? r : c.a[j]) : r.map((x, k) => x + (c.a[j][k] - x) * t)), i: -1 });
    const parte = (pol, e, s, w) => { const den = [], fue = []; for (let i = 0; i < pol.length; i++) { const a = pol[i], c = pol[(i + 1) % pol.length], da = s * (a.p[e] - w), dc = s * (c.p[e] - w); (da >= 0 ? den : fue).push(a); if (da >= 0 !== dc >= 0) { const q = mezcla(a, c, da / (da - dc)); den.push(q); fue.push(q); } } return [den, fue]; };
    const queda = [], sale = []; let toca = false;
    for (let t = 0; t < ix.count; t += 3) {
      const I = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; let lejos = false; for (let e = 0; e < 3 && !lejos; e++) { const q = I.map(i => P[i * 3 + e]); lejos = Math.max(...q) <= min[e] || Math.min(...q) >= max[e]; } if (lejos) { queda.push(I); continue; }
      let pol = I.map(lee); const f = []; for (let e = 0; e < 3 && pol.length > 2; e++) for (const [s, w] of [[1, min[e]], [-1, max[e]]]) { if (pol.length < 3) break; const [d, u] = parte(pol, e, s, w); if (u.length > 2) f.push(u); pol = d; } if (pol.length < 3) { queda.push(I); continue; } toca = true; f.forEach(q => queda.push(q)); sale.push(pol);
    }
    if (!toca) continue;
    const hace = (l, mueve) => { const val = ns.map(() => []), ind = []; let n = 0; const de = new Map(), mete = q => { if (typeof q === 'number') { if (de.has(q)) return de.get(q); de.set(q, n); q = lee(q); } else if (q.i >= 0) { if (de.has(q.i)) return de.get(q.i); de.set(q.i, n); } ns.forEach((k, j) => { if (k === 'position' && mueve) val[j].push(q.p[0] - o[0], q.p[1] - o[1], q.p[2] - o[2]); else val[j].push(...q.a[j]); }); return n++; }; for (const q of l) { const k = q.map(mete); for (let i = 1; i < k.length - 1; i++) ind.push(k[0], k[i], k[i + 1]); } const r = new THREE.BufferGeometry(); ns.forEach((k, j) => r.setAttribute(k, new THREE.BufferAttribute(new Float32Array(val[j]), at[k].itemSize))); r.setIndex(ind); r.computeBoundingBox(); r.computeBoundingSphere(); return r; };
    if (!tira(m)) { const h = new THREE.Mesh(hace(sale, true), m.material); h.castShadow = m.castShadow; Object.assign(h.userData, m.userData); h.renderOrder = m.renderOrder; g.add(h); } m.geometry = hace(queda, false);
  }
  if (!g.children.length) return null; g.position.set(...o); return g;
}
