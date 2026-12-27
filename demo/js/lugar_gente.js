// Los que cuelgan: una malla por postura y detalle, y cada cuerpo con su sitio, su tinte, su luz, su pegatina, su etiqueta y su vaivén.
import * as THREE from 'three';
import { vestir } from './lugar_luz.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, C = THREE.MathUtils.clamp;

/** cuánto se balancea lo que cuelga de (x, y, z). Sale del sitio: gancho y cuerpo, por separado, dan lo mismo */
export const vaiven = (x, y, z) => { const a = Math.sin(x * 12.9898 + z * 78.233 + y * 3.7) * 43758.5453, r = a - Math.floor(a); return { amp: .004 + .004 * r, fase: r * 6.28 }; };

export function gente(scene, info, glb, luz, sala, { media = false, tex }) {
  const N = {}; glb.traverse(o => { if (o.isMesh) N[o.name || o.parent.name] = o; }); const cuerpos = info.copias.filter(c => c.pose), grupo = new THREE.Group(); scene.add(grupo);
  const cuerpo = N.g_a0.material; tex(cuerpo); cuerpo.envMapIntensity = 1; cuerpo.aoMapIntensity = .5; vestir(cuerpo, 'gente', luz, { sala, copias: true, cuelga: true }); cuerpo.side = THREE.FrontSide;
  const D = media ? [4.5, 11] : [7.5, 17], poses = [...new Set(cuerpos.map(c => c.pose))], mallas = [];
  const malla = (g, m, n, extra = {}) => { g = g.clone(); const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const at = (k, t) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; q.base = at('aBase', 1); q.bal = at('aBal', 3); for (const k in extra) q[k] = at(k, extra[k]); grupo.add(q); mallas.push(q); return q; };
  const L = {}; for (const p of poses) { const n = cuerpos.filter(c => c.pose === p).length; L[p] = [0, 1, 2].map(i => { const q = malla(N[`g_${p}${i}`].geometry, cuerpo, n); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); q.instanceColor.setUsage(THREE.DynamicDrawUsage); q.userData.detalle = i; return q; }); }
  // hojas de papel: la pegatina es un plano; la etiqueta cuelga con una leve curva y lleva su cordel
  const hoja = (w, h, tramos, curva, cordel) => { const p = [], u = [], ix = []; for (let i = 0; i <= tramos; i++) { const t = i / tramos; p.push(-w / 2, -h * t, curva * h * t * t, w / 2, -h * t, curva * h * t * t); u.push(0, t, 1, t); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } } if (cordel) { const b = p.length / 3; p.push(-.001, -.012, .001, .001, -.012, .001, -.001, .055, -.02, .001, .055, -.02); u.push(.03, .5, .04, .5, .03, .52, .04, .52); ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const papel = (m, clave) => { const q = new THREE.MeshStandardMaterial({ map: m.map, roughness: .72, metalness: 0, side: THREE.DoubleSide }); q.envMapIntensity = .6; return vestir(q, 'hoja', luz, { sala, copias: true, cuelga: true, hoja: true, clave }); }, matE = info.mat.etiquetas, matP = info.mat.pegatinas; const con = k => cuerpos.filter(c => c[k]).length, pegs = malla(hoja(.17, .2125, 1, 0), papel(matP, 'p'), con('pegatina'), { aHoja: 4 }), etis = malla(hoja(.095, .19, 2, .12, true), papel(matE, 'e'), con('etiqueta'), { aHoja: 4 });
  const extra = {}; for (const [k, g] of [['trapo', 'cuerpos_trapo'], ['zapatilla', 'cuerpos_zapatilla']]) { const c = cuerpos.find(c => c.g === g), o = N['x_' + k]; if (!c || !o) continue; o.material.side = THREE.DoubleSide; tex(o.material); if (!o.material.userData.sala) vestir(o.material, 'gente', luz, { sala, copias: true, cuelga: true, clave: 'x' }); extra[g] = malla(o.geometry, o.material, 1); }
  const B = cuerpos.map(c => { const m = new M4().fromArray(c.m), centro = new V3(0, 1.05, 0).applyMatrix4(m), g = c.gancho, w = g && vaiven(...g); return { c, m, centro, peg: c.pegatina && new M4().fromArray(c.pegatina[0]), eti: c.etiqueta && new M4().fromArray(c.etiqueta[0]), y: c.gancho ? c.gancho[1] : 9, x: c.gancho?.[0] ?? centro.x, z: c.gancho?.[2] ?? centro.z, amp: g && c.nombre !== 'cuerpo_dave' ? w.amp : 0, extra: 0, fase: g ? w.fase : 0, col: c.color || [1, 1, 1], nivel: 1, visible: true }; });
  const F = new THREE.Frustum(), Fr = new THREE.Frustum(), pv = new M4(), esp = new M4().makeScale(1, -1, 1), S = new THREE.Sphere(new V3(), 1.25), ojo = new V3(); let quieto = 0; const antes = new M4();
  const G = {
    cuerpos: B, mallas, grupo, cuenta: [0, 0, 0],
    /** los cuerpos que tienes al lado se mueven si los rozas: v es tu velocidad */
    rozar(p, v, dt) { for (const b of B) { if (!b.amp) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < .75 && b.y < 4) b.extra = Math.min(.035, b.extra + dt * v * .05 * (.75 - d)); if (b.extra > 0) { b.extra = Math.max(0, b.extra - dt * .006); quieto = 0; } } },
    /** da un empujón a una fila entera: lado −1/1, carril 0..4, huecos de k0 a k1 */
    fila(lado, carril, k0, k1, f = .03) { for (const b of B) { const q = b.c.fila; if (q && q[0] === lado && q[1] === carril && q[2] >= k0 && q[2] <= k1 && !q[3]) b.extra = f; } quieto = 0; },
    /** todos a la vista, con el detalle que les toca desde p: para fotografiar los reflejos */
    todos(p) { const c = new THREE.PerspectiveCamera(); c.position.copy(p); c.updateMatrixWorld(); F.planes.forEach(q => { q.normal.set(0, 1, 0); q.constant = 1e3; }); G.paso(c, false, true); },
    paso(cam, reflejo, todo = false) {
      pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!todo) { if (pv.equals(antes)) { if (quieto++ > 2) return; } else quieto = 0; antes.copy(pv); F.setFromProjectionMatrix(pv); } else antes.identity(); if (reflejo) Fr.setFromProjectionMatrix(pv.multiply(esp)); cam.getWorldPosition(ojo); for (const q of mallas) q.count = 0; G.cuenta.fill(0);
      const mete = (q, m, base, b, h) => { const i = q.count++; m.toArray(q.instanceMatrix.array, i * 16); q.base.array[i] = base; q.bal.array[i * 3] = b.y; q.bal.array[i * 3 + 1] = b.amp + b.extra; q.bal.array[i * 3 + 2] = b.fase; if (h) q.aHoja.array.set(h, i * 4); return i; };
      for (const b of B) {
        if (!b.visible) continue; S.center.copy(b.centro); if (!F.intersectsSphere(S) && !(reflejo && Fr.intersectsSphere(S))) continue; const d = ojo.distanceTo(b.centro), n = b.nivel, k = d < D[0] - (n > 0 ? .5 : 0) ? 0 : d < D[1] - (n > 1 ? 1 : 0) ? 1 : 2; b.nivel = k; const q = L[b.c.pose][k], i = mete(q, b.m, b.c.base, b); q.instanceColor.array.set(b.col, i * 3); G.cuenta[k]++;
        if (b.peg && d < 24) { const u = b.c.pegatina[1]; mete(pegs, b.peg, b.c.lp, b, [u / 4 + .002, .004, .246, .992]); } if (b.eti && d < (media ? 10 : 20)) { const e = b.c.etiqueta[1]; mete(etis, b.eti, b.c.le, b, [(e % 16) / 16 + .002, (e >> 4) / 4 + .002, 1 / 16 - .004, .246]); } if (extra[b.c.g]) mete(extra[b.c.g], b.m, b.c.base, b);
      }
      for (const q of mallas) { q.visible = q.count > 0; for (const a of [q.instanceMatrix, q.base, q.bal, q.instanceColor, q.aHoja]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, q.count * a.itemSize); a.needsUpdate = true; } }
    }
  };
  return G;
}
