// La marca con dos vidas: DOS, la de los hermanos (rara y querida), y LÁZARO, que se lo come todo. Dónde va cada una: docs/produccion/marca.md. Los dibujos: tools/demo/marca.py
//   const M = await marca(ktx2);                                                   // el KTX2Loader que ya tengas, o el renderer
//   scene.add(M.malla(SALA.antes, m => movil(m, gM)));                             // paredes, cajas y objetos quietos: una lista, un solo dibujo
//   const placa = M.maquina('r7', R.N, { semilla: n, estado: 'gastado', vestir: m => movil(m, gR7) });   // después de cada R.nacer(): cuelga de los nodos y se va con la pieza
//   placa.paso(hollin, aceite); placa.rascar(puntoMundo, .06); placa.seguir('torso');                    // se quema con él, se salta con los golpes y se dobla con la chapa
// Voces: _dos · _amable (LÁZARO antes de la caída) · _lazaro. En la lista manda el orden: lo de después tapa a lo de antes.
// Regla del guion: ninguna placa dice si dentro hay alguien. Todas dicen lo mismo, y no hay opción para que una diga otra cosa.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
const V3 = THREE.Vector3, _p = new V3(), _q = new V3(), _r = new V3(), _s = new V3();

export const MODELOS = { r7: 'R7', podenco: 'PO', farolero: 'FA', capataz: 'CP' };
/** R7·0412 con semilla 0. Es la cuenta de numero() en pintura.js: el mismo robot lleva el mismo número en la chapa y en la espalda */
export const matricula = (quien, semilla = 0) => MODELOS[quien] + '·' + String((412 + semilla * 137) % 1000).padStart(4, '0');
// cuánto se ha ido y qué tono queda en cada estado de pintura.js. En «repintado» la marca es lo más nuevo que lleva el robot
const GASTO = { servicio: .03, gastado: .16, quemado: .42, repintado: .07, abandonado: .5 }, TONO = { quemado: .4, abandonado: .75 };
// en coordenadas del nodo: p centro, hacia la normal, ancho en metros. viejo: solo en los robots que hicieron los hermanos, con DOS debajo
export const SITIOS = {
  r7: [
    { nodo: 'torso', n: 'plantilla_lazaro', p: [.073, .372, .24], hacia: [0, .156, .988], ancho: .152 },                       // encima de «R · 90 KG · M.»: al rascar sale la M de Mike
    { nodo: 'hombroI', n: 'chapa', p: [.16, -.005, 0], hacia: [1, 0, 0], ancho: .118, viejo: true }
  ],
  podenco: [
    { nodo: 'grupa', n: 'plantilla_lazaro', p: [0, .12, -.185], hacia: [0, .98, -.2], ancho: .125, giro: Math.PI, holgura: .03 },                // derecha para quien lo ve por detrás
    { nodo: 'bateria', n: 'pegatina_lazaro', p: [0, -.075, -.08], hacia: [0, 0, -1], ancho: .085 },                               // se va con ella al arrancarla
    { nodo: 'lomo', n: 'chapa', p: [-.12, 0, 0], hacia: [-1, 0, 0], ancho: .1, viejo: true }
  ],
  // los dos son del ayuntamiento, no de Mike y Dave: chapa de LÁZARO a secas, sin DOS debajo
  farolero: [{ nodo: 'cuerpo', n: 'chapa_lazaro', p: [0, -.028, .105], hacia: [0, 0, 1], ancho: .1, holgura: .02 }],        // encima de «ALUMBRADO 4», la del ayuntamiento
  capataz: [{ nodo: 'puertaD', n: 'chapa_lazaro', p: [.108, -.09, .022], hacia: [0, 0, 1], ancho: .13 }]                    // taquilla sin papeles: se abre con la puerta
};

// el laboratorio en sus dos vidas. Pocas: el rótulo, el cartel y una caja; después, además, lo que ha hecho la gente
export const SALA = {
  antes: [
    { n: 'hueco_papel', p: [2.42, 2.5, -4], ancho: .34, giro: -.015 },                                                        // el dibujo de DOS ya no está: queda la pared limpia y cuatro chinchetas (1.2 y 4.4)
    { n: 'esmaltada_dos', p: [1.27, 2.6, -4], ancho: .92, gasto: .03 },
    { n: 'cartel_dos', p: [3.3, 2.32, -3.86], ancho: .3, giro: .02, gasto: .02 }
  ],
  despues: [
    { n: 'hueco_papel', p: [2.42, 2.5, -4], ancho: .34, giro: -.015 },                                                        // el dibujo de DOS ya no está: queda la pared limpia y cuatro chinchetas (1.2 y 4.4)
    { n: 'esmaltada', p: [1.27, 2.6, -4], ancho: .92, gasto: .1 },
    { n: 'cartel', p: [3.3, 2.32, -3.86], ancho: .3, giro: .02, gasto: .13 },
    { n: 'pegatina_dos', p: [2.98, 2.02, -3.955], ancho: .15, giro: .09, gasto: .12 }, { n: 'celo', p: [2.925, 2.075, -3.955], ancho: .06, giro: .8 }, { n: 'celo', p: [3.04, 1.968, -3.955], ancho: .06, giro: .75 }      // alguien la ha guardado
  ],
  taza: [{ n: 'emblema_dos', p: [2.034, .985, -3.565], hacia: [0, 0, 1], ancho: .042, holgura: .03 }],                       // la de Mike: se pega a la curva, así que malla() necesita las mallas de la sala
  cajon: [{ n: 'contrato', p: [2.38, .94, -3.27], hacia: [0, 1, 0], ancho: .21, giro: .07 }]                              // 4.4: «Cesión de marca», sin firmar
};

export async function marca(cargador, ruta = 'assets/marca/') {
  const ktx = cargador.isWebGLRenderer ? new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(cargador) : cargador, info = await fetch(ruta + 'marca.json').then(r => r.json()), [map, normalMap, rug] = await Promise.all(['color', 'normal', 'rug'].map(n => ktx.loadAsync(`${ruta}marca_${n}.ktx2`)));
  map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, normalMap, rug]) t.anisotropy = 8;
  const base = new THREE.MeshStandardMaterial({ name: 'marca', map, normalMap, roughnessMap: rug, metalnessMap: rug, roughness: 1, metalness: 1, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // el desgaste va encima de lo que haga vestir (movil, fijo, el de los lugares): por eso se engancha después
  const material = vestir => {
    const c = base.clone(), m = vestir?.(c) || c, antes = m.onBeforeCompile, clave = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
      antes.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGasto; varying float vGasto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGasto = aGasto;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGasto;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float g = vGasto * 1.12 - .06; diffuseColor.a *= smoothstep(g - .05, g + .05, texture2D(normalMap, vNormalMapUv).a); }');
    }; m.customProgramCacheKey = () => clave + '-marca'; m.needsUpdate = true; return m;
  };

  /** q → rectángulos { uv, x, y, w, h, tinte, gasto } en metros sobre el plano de la calcomanía. «chapa» a secas son las dos vidas, una encima de otra, con su número */
  function trozos(q) {
    const L = [], pon = (n, gasto, tinta) => {
      const c = info.calcos[n]; if (!c) throw new Error('no conozco la marca ' + n); const w = q.ancho || c.ancho, h = q.alto || w * c.alto / c.ancho; L.push({ uv: c.uv, x: 0, y: 0, w, h, tinte: q.tinte || [1, 1, 1], gasto, n });
      if (c.hueco && q.numero) { const [a, b, l, k] = c.hueco, H = h * k * 1.12, an = [...q.numero].map(t => info.letras[t].ancho * H * 1.06), s = Math.min(1, l * w / an.reduce((x, y) => x + y, 0)); let x = (a - .5) * w; [...q.numero].forEach((t, i) => { L.push({ uv: info.letras[t].uv, x: x + an[i] * s / 2, y: (.5 - b - k / 2) * h, w: H * s / 2, h: H * s, tinte: tinta, gasto, letra: true }); x += an[i] * s; }); }
    }, HUESO = [.72, .64, .5], TINTA = [.03, .024, .019];
    if (['chapa', 'plantilla', 'cartel', 'pegatina', 'esmaltada', 'luminoso'].includes(q.n)) { pon(q.n + '_dos', q.debajo ?? .06, TINTA); pon(q.n + '_lazaro', q.gasto ?? .2, HUESO); } else pon(q.n, q.gasto ?? 0, q.n === 'chapa_dos' ? TINTA : HUESO);
    return L;
  }
  /** sup: mallas sobre las que se pega (en el espacio de padre). Sin ellas, plano */
  function geometria(lista, padre, sup) {
    const P = [], N = [], U = [], K = [], G = [], I = [], ata = [], ray = new THREE.Raycaster(), M4 = padre?.matrixWorld, dW = M4 && new THREE.Matrix3().setFromMatrix4(M4);
    for (const q of lista) {
      const n = new V3(...(q.hacia || [0, 0, 1])).normalize(), up = Math.abs(n.y) > .9 ? new V3(0, 0, -1) : new V3(0, 1, 0), x = new V3().crossVectors(up, n).normalize(), y = new V3().crossVectors(n, x), o = new V3(...q.p); x.applyAxisAngle(n, q.giro || 0); y.applyAxisAngle(n, q.giro || 0);
      const T = trozos(q); let fondo = 0; const tira = (a, b) => { ray.set(_p.copy(o).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(n, .08).applyMatrix4(M4), _q.copy(n).applyMatrix3(dW).normalize().negate()); ray.far = .3; return ray.intersectObjects(sup, false)[0]; };
      if (sup) { const w = T[0].w, h = T[0].h, D = []; for (const a of [-.4, 0, .4]) for (const b of [-.4, 0, .4]) { const t = tira(a * w, b * h); if (t) D.push(t.distance); } if (!D.length) { console.warn('marca: nada debajo de', q.n, q.nodo || ''); continue; } fondo = .08 - D.sort((a, b) => a - b)[D.length >> 1]; }
      for (const t of T) {
        const nx = sup && !t.letra ? 10 : 1, ny = sup && !t.letra ? Math.max(3, Math.round(nx * t.h / t.w)) : 1, b0 = P.length / 3, [u0, v0, du, dv] = t.uv; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
          const a = t.x + (i / nx - .5) * t.w, b = t.y + (.5 - j / ny) * t.h, h = sup && tira(a, b), vale = h && Math.abs(.08 - h.distance - fondo) < (q.holgura ?? .012), at = P.length / 3; _r.copy(o).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(n, (vale ? .08 - h.distance : fondo) + .0012); P.push(_r.x, _r.y, _r.z); N.push(n.x, n.y, n.z);
          if (vale) { const A = h.object, f = h.face; A.getVertexPosition(f.a, _p); A.getVertexPosition(f.b, _q); A.getVertexPosition(f.c, _s); const c = THREE.Triangle.getBarycoord(A.worldToLocal(h.point.clone()), _p, _q, _s, new V3()); c && ata.push([at, A, f.a, f.b, f.c, c.x, c.y, c.z, n]); }
          U.push(u0 + du * (q.espejo ? 1 - i / nx : i / nx), v0 + dv * j / ny); K.push(...t.tinte, q.fuerza ?? 1); G.push(t.gasto);
        }
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b0 + j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('aGasto', new THREE.Float32BufferAttribute(G, 1)); g.setIndex(I); return { g, ata };
  }
  const objeto = (g, m) => { const o = new THREE.Mesh(g, m); o.name = 'marca'; o.renderOrder = -1; o.userData.sinAO = true; o.receiveShadow = true; o.raycast = () => {}; return o; };
  /** salta la pintura alrededor de un punto (en el espacio de la malla): r en metros, cuanto de 0 a 1. Lo de abajo aguanta más que lo de arriba */
  const rasca = (o, p, r, cuanto) => { const a = o.geometry.attributes, A = a.position, G = a.aGasto; let toca = false; for (let i = 0; i < A.count; i++) { const d = _q.fromBufferAttribute(A, i).distanceTo(p); if (d > r) continue; G.setX(i, Math.min(1, G.getX(i) + cuanto * (1 - (d / r) ** 2) * (G.getX(i) < .07 ? .25 : 1))); toca = true; } if (toca) G.needsUpdate = true; return toca; };

  return {
    info, material: base,
    /** lista: { n, p, hacia, ancho, alto, giro, espejo, fuerza, gasto, debajo, tinte, numero }. p es el centro. n sin voz («esmaltada») son las dos vidas: DOS debajo y LÁZARO encima, y gasto dice cuánto se ha ido la de arriba. sup: mallas a las que pegarse si no es plano */
    malla(lista, vestir, sup) { return objeto(geometria(lista, sup && new THREE.Object3D(), sup).g, material(vestir)); },
    /** una chapa de LÁZARO ya quitada, para coger, tirar o echar a un cubo: la plancha y su cara, en un grupo */
    suelta(quien, semilla = 0, vestir = m => m) { const w = .118, h = w * .4, g = new THREE.Group(), c = new THREE.Mesh(new THREE.BoxGeometry(w * .985, h * .97, .0016), vestir(new THREE.MeshStandardMaterial({ color: 0x4a443d, roughness: .5, metalness: .7 }))); c.castShadow = c.receiveShadow = true; g.add(c, objeto(geometria([{ n: 'chapa', p: [0, 0, .0009], ancho: w, gasto: .22, numero: matricula(quien, semilla) }]).g, material(vestir))); return g; },
    rascar(malla, p, r = .1, cuanto = .8) { return rasca(malla, malla.worldToLocal(_r.copy(p)), r, cuanto); },
    /** N: los nodos por nombre (R.N, m.N). hermanos: true en los que hicieron Mike y Dave; el resto salió ya de fábrica con LÁZARO */
    maquina(quien, N, { semilla = 0, estado = 'gastado', hermanos = true, vestir, sitios = SITIOS[quien] } = {}) {
      const m = material(vestir), numero = matricula(quien, semilla), gasto = GASTO[estado] ?? .16, tono = TONO[estado] || 1, piezas = {}, porNodo = {}; m.color.setScalar(tono); let ref = null;
      for (const q of sitios) if (N[q.nodo] && (hermanos || !q.soloViejo)) (porNodo[q.nodo] ||= []).push({ ...q, n: q.viejo && !hermanos ? q.n + '_lazaro' : q.n, numero, gasto: q.gasto ?? gasto });
      for (const k in porNodo) {
        const nodo = N[k]; for (const v of nodo.children.filter(o => o.name === 'marca')) { v.removeFromParent(); v.geometry.dispose(); } nodo.updateWorldMatrix(true, true); const sup = (nodo.isMesh ? [nodo] : []).concat(nodo.children.filter(o => o.isMesh && !o.userData.sinAO)); if (!sup.length) continue; ref ||= sup[0].material;
        const { g, ata } = geometria(porNodo[k], nodo, sup), o = objeto(g, m); o.userData.ata = ata; nodo.add(o); piezas[k] = o;
      }
      const env = () => { if (ref && m.envMap !== ref.envMap) { m.envMap = ref.envMap; m.envMapIntensity = ref.envMapIntensity; m.needsUpdate = true; } }; env();
      return {
        numero, piezas, material: m,
        /** cada fotograma, con los mismos valores que la pintura (pin.u.uHollin.value y uAceite). Sin nada, solo recoge el reflejo de la sala */
        paso(hollin = 0, aceite = 0) { env(); m.color.setScalar(tono * (1 - .85 * hollin) * (1 - .3 * aceite)); },
        /** donde ha dado el golpe, en el mundo */
        rascar(p, r = .06, cuanto = .8) { let t = false; for (const k in piezas) t = rasca(piezas[k], piezas[k].worldToLocal(_r.copy(p)), r, cuanto) || t; return t; },
        /** vuelve a pegarse a la chapa después de abollarla (R7.abollar, o la forma «abollada» de las máquinas) */
        seguir(k) { for (const n of k ? [k] : Object.keys(piezas)) { const o = piezas[n]; if (!o) continue; const A = o.geometry.attributes.position; for (const [i, s, a, b, c, x, y, z, nn] of o.userData.ata) { s.getVertexPosition(a, _p).multiplyScalar(x).addScaledVector(s.getVertexPosition(b, _q), y).addScaledVector(s.getVertexPosition(c, _s), z); if (s !== o.parent) _p.applyMatrix4(s.matrix); _p.addScaledVector(nn, .0012); A.setXYZ(i, _p.x, _p.y, _p.z); } A.needsUpdate = true; } },
        quitar() { for (const k in piezas) { piezas[k].removeFromParent(); piezas[k].geometry.dispose(); } m.dispose(); }
      };
    }
  };
}
