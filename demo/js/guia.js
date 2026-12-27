// Para que nunca te quedes sin saber adónde ir: brillo en lo que se puede tocar, camino de motas cuando te pierdes y, si aun así no, una columna de luz. Ajuste demo.guia: 'siempre' | 'pierdo' | 'nunca'.
// Lee el objetivo de window.TRAMA (trama.js), los puntos de window.EXPLORAS (explora.js) y los recados de la calle de G.explora.cerca (calle_viva.js). Un dibujo por tipo de marca, sin luces.
import * as THREE from 'three';
import { caminos } from './ronda.js';
import { lee } from './partida.js';

const V3 = THREE.Vector3, AMBAR = new THREE.Color(1, .62, .14), BLANCO = new THREE.Color(.85, .9, 1), ESPERA = 25, COLUMNA = 45;
const GUIA = window.GUIA = { tSin: 0, meta: '', camino: [], destino: null, pelea: 0 };

/** puntos de luz: un solo dibujo. forma 0 destello de cuatro puntas, 1 mota redonda */
function nube(n, forma, encima) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), tam = new Float32Array(n), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('c', new THREE.BufferAttribute(col, 4)); g.setAttribute('t', new THREE.BufferAttribute(tam, 1)); g.setDrawRange(0, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !encima, blending: THREE.AdditiveBlending, uniforms: { alto: { value: 720 } }, defines: forma ? {} : { PUNTAS: 1 },
    vertexShader: `attribute vec4 c; attribute float t; uniform float alto; varying vec4 k;
      void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); float d = length(q.xyz); vec4 cerca = vec4(q.xyz * max(.3, d - ${forma ? '.02' : '.3'}) / max(d, .001), 1.); gl_Position = projectionMatrix * cerca; gl_PointSize = clamp(t * alto * projectionMatrix[1][1] * .5 / max(.3, -cerca.z), 0., 64.); k = c; }`,
    fragmentShader: `varying vec4 k;
      void main(){ vec2 p = gl_PointCoord - .5; float r = length(p) * 2.; float a = smoothstep(1., .15, r);
      #ifdef PUNTAS
        a = smoothstep(.5, 0., r) + max(0., 1. - abs(p.x) * 16.) * max(0., 1. - abs(p.y) * 2.) + max(0., 1. - abs(p.y) * 16.) * max(0., 1. - abs(p.x) * 2.);
      #endif
        gl_FragColor = vec4(k.rgb, k.a * min(a, 1.)); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = encima ? 998 : 5; o.userData.sinAO = o.userData.cuerda = true;
  let i = 0;
  return { o, m, vacia() { i = 0; }, pon(x, y, z, c, a, s) { if (i >= n) return; pos.set([x, y, z], i * 3); col.set([c.r, c.g, c.b, a], i * 4); tam[i++] = s; }, sube() { g.setDrawRange(0, i); for (const k of ['position', 'c', 't']) g.attributes[k].needsUpdate = true; o.visible = i > 0; }, get n() { return i; } };
}
function columna() {
  const g = new THREE.CylinderGeometry(.045, .045, 3.2, 8, 1, true); g.translate(0, 1.6, 0);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } },
    vertexShader: 'varying float h; void main(){ h = position.y / 3.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float a; varying float h; void main(){ gl_FragColor = vec4(1., .62, .14, a * (1. - h) * smoothstep(0., .08, h)); }' }));
  o.frustumCulled = false; o.renderOrder = 997; o.visible = false; o.userData.sinAO = o.userData.cuerda = true; return o;
}

/** el camino entero, no solo el siguiente paso. Sin salida (una puerta cerrada): en línea recta */
function ruta(J, q) {
  const a = J.pos, caja = { x0: Math.min(a.x, q[0]) - 9, x1: Math.max(a.x, q[0]) + 9, z0: Math.min(a.z, q[1]) - 9, z1: Math.max(a.z, q[1]) + 9 }, fin = new V3(q[0], 0, q[1]), recta = [new V3(a.x, 0, a.z), fin];
  if (!J.cols) return recta;
  for (const r of [.3, .2]) {
    const M = caminos(J.cols, { ...caja, c: .3, r }), L = [recta[0]]; let p = recta[0];
    for (let k = 0; k < 40; k++) { const s = M.hacia(p, fin); if (!s) break; if (Math.hypot(s.x - fin.x, s.z - fin.z) < .05) { L.push(fin); return L; } if (s.distanceTo(p) < .05) break; L.push(s); p = s; }
    if (L.length > 1 && Math.hypot(p.x - fin.x, p.z - fin.z) < 1.6) { L.push(fin); return L; }
  }
  return recta;
}
const largo = L => L.reduce((s, p, i) => i ? s + p.distanceTo(L[i - 1]) : 0, 0);

let G, destellos, motas, debil, col, marca, prev = 0, t = 0, tRuta = 0, cerca = 1e9, vida = null, dano = 0, firma = '';
const caja = new THREE.Box3(), v = new V3(), v2 = new V3();

function monta() {
  destellos = nube(90, 0); motas = nube(160, 1); debil = nube(3, 0, true); col = columna(); G.scene.add(destellos.o, motas.o, debil.o, col);
}
/** la marca en pantalla del campo de rocas: dónde está y a cuántos metros */
function enPantalla(p, ver) {
  if (!marca) { if (!ver) return; marca = document.createElement('div'); marca.id = 'guia-marca'; marca.style.cssText = 'position:fixed;z-index:60;pointer-events:none;transform:translate(-50%,-50%);text-align:center;font:700 clamp(.8rem,1.2vw,1.1rem)/1.1 Placa,"Segoe UI",sans-serif;color:#f3cd80;text-shadow:0 1px 3px #000,0 0 10px #000'; marca.innerHTML = '<b style="display:block;font-size:1.8em"></b><span></span>'; document.body.append(marca); }
  marca.style.display = ver ? '' : 'none'; if (!ver) return;
  const cam = G.cam; v.copy(p).applyMatrix4(cam.matrixWorldInverse); const d = v.length(), delante = v.z < 0; v2.copy(p).project(cam);
  const dentro = delante && Math.abs(v2.x) < .82 && Math.abs(v2.y) < .76; let x = v2.x, y = v2.y, f = '◇';
  if (!dentro) { const a = Math.atan2(v.y, v.x || .001), c = Math.cos(a), s = Math.sin(a), k = Math.min(.82 / Math.max(1e-3, Math.abs(c)), .76 / Math.max(1e-3, Math.abs(s))); x = c * k; y = s * k; f = '→↗↑↖←↙↓↘'[(Math.round(a / (Math.PI / 4)) + 8) % 8]; }
  marca.style.left = (x + 1) * 50 + '%'; marca.style.top = (1 - y) * 50 + '%'; marca.firstChild.textContent = f; marca.lastChild.textContent = Math.round(d) + ' m';
}

/** adónde hay que ir ahora: [x, z] en los sitios con suelo, un V3 en el campo de rocas */
function destino() {
  if (G.N && G.mis) { const f = G.mis.fase, s = G.M?.sitios; return f === 'salir' ? s?.hank?.p : f === 'volver' ? G.M?.naveC?.p : null; }
  const X = G.explora; if (X?.cerca) return X.cerca();
  return window.TRAMA?.destino || null;
}
const enPelea = () => [...(G.pelea?.maquinas || []), ...(G.vivos || [])].some(m => (m?.est === 'caza' || m?.est === 'pelea') && !m.muerta && !m.muerto);

function paso(dt) {
  const J = G.J, cam = G.cam, modo = lee('guia', 'pierdo'), h = G.renderer.domElement.height;
  t += dt; destellos.vacia(); motas.vacia(); debil.vacia(); destellos.m.uniforms.alto.value = motas.m.uniforms.alto.value = debil.m.uniforms.alto.value = h;
  const jefe = !!G.rey && !!G.pelea?.fase && !G.final, q = jefe ? null : destino(), nuevaFirma = (window.TRAMA?.texto || '') + (q ? Array.isArray(q) ? q.join() : G.mis?.fase : '');
  if (nuevaFirma !== firma) { firma = nuevaFirma; GUIA.tSin = 0; cerca = 1e9; tRuta = 0; GUIA.camino = []; }
  GUIA.meta = window.TRAMA?.texto || ''; GUIA.destino = q;
  if (J) { if (vida !== null && J.vida < vida - .01) GUIA.pelea = 8; vida = J.vida; } if (enPelea()) GUIA.pelea = 3; GUIA.pelea = Math.max(0, GUIA.pelea - dt);
  let ver = false, ver2 = false;
  if (jefe) {      // con El Rey no hay camino: se marca lo que tenga abierto para darle
    const r = G.rey, d = r.dano || 0; if (d > dano + .001) { GUIA.tSin = 0; } else GUIA.tSin += dt; dano = d;
    if (modo !== 'nunca' && (modo === 'siempre' || GUIA.tSin > ESPERA)) {
      const zonas = r.expuesto ? ['nucleo'] : ['rodillaD', 'rodillaI'];
      for (const z of zonas) { const m = r.mallas?.find(m => m.userData.parte === z); if (!m) continue; caja.setFromObject(m).getCenter(v); debil.pon(v.x, v.y, v.z, AMBAR, .55 + .35 * Math.sin(t * 5), .32); }
    }
  } else if (q) {
    const espacio = !Array.isArray(q), p = espacio ? A() : J.pos, d = espacio ? p.distanceTo(q) : Math.hypot(q[0] - J.pos.x, q[1] - J.pos.z);
    if (!espacio && (tRuta -= dt) <= 0) { tRuta = 1; GUIA.camino = d > 1.5 ? ruta(J, q) : []; }
    const falta = espacio ? d : GUIA.camino.length ? largo(GUIA.camino) : d;
    if (falta < cerca - (espacio ? 3 : 1.5)) { if (cerca < 1e9) GUIA.tSin = 0; cerca = falta; } else if (GUIA.pelea <= 0) GUIA.tSin += dt;
    ver = modo !== 'nunca' && GUIA.pelea <= 0 && d > (espacio ? 4 : 1.5) && (modo === 'siempre' || GUIA.tSin > ESPERA); ver2 = ver && GUIA.tSin > COLUMNA;
    if (ver && !espacio) {
      const L = GUIA.camino; let s = .9 - (t * .7) % .55, tramo = 1, antes = 0;
      while (tramo < L.length && motas.n < 160) { const a = L[tramo - 1], b = L[tramo], l = a.distanceTo(b); if (s > antes + l) { antes += l; tramo++; continue; } v.lerpVectors(a, b, l ? (s - antes) / l : 0); motas.pon(v.x, .07, v.z, AMBAR, .75 * Math.min(1, (s - .6) * 1.5) * (s < 14 ? 1 : .6), .09); s += .55; }
    }
    if (ver2 && !espacio) { col.position.set(q[0], 0, q[1]); col.material.uniforms.a.value = .5 + .12 * Math.sin(t * 2); }
  }
  col.visible = ver2 && Array.isArray(q);
  if (G.N) enPantalla(q && !Array.isArray(q) ? q : v, !!(q && ver));
  // el brillo en lo que se puede tocar
  if (modo !== 'nunca' && J?.pos && cam) {
    let meta = null, dm = 1.6; const L = [];
    for (const X of window.EXPLORAS || []) for (const p of X.P.values()) {
      if (p.veces !== Infinity && X.hecho(p.id) || p.si && !p.si(X)) continue; const w = typeof p.p === 'function' ? p.p() : p.v || p.p; if (!w) continue; const x = w.x ?? w[0], y = w.y ?? w[1], z = w.z ?? w[2];
      if (Array.isArray(q)) { const k = Math.hypot(x - q[0], z - q[1]); if (k < dm) { dm = k; meta = L.length; } }
      L.push([x, y, z, p.veces === Infinity, L.length]);
    }
    for (const [x, y, z, repite, i] of L) {
      const d = Math.hypot(x - J.pos.x, z - J.pos.z); if (d > 6) continue; const f = Math.min(1, (6 - d) / 1.5), late = .5 + .5 * Math.sin(t * 2.1 + i * 1.7);
      if (i === meta) destellos.pon(x, y + .06, z, AMBAR, f * (.6 + .4 * late), .2 + .05 * late); else destellos.pon(x, y + .04, z, BLANCO, f * (repite ? .18 : .2 + .4 * late * late), .09);
    }
    if (meta === null && Array.isArray(q) && Math.hypot(q[0] - J.pos.x, q[1] - J.pos.z) < 6) destellos.pon(q[0], 1, q[1], AMBAR, .45 + .3 * Math.sin(t * 2.1), .2);
  }
  destellos.sube(); motas.sube(); debil.sube();
}
const A = () => G.A.p;

const vuelta = a => {
  requestAnimationFrame(vuelta); const dt = Math.min(.05, (a - prev) / 1000 || 0); prev = a; G = window.DEMO;
  if (GUIA.roto || !G?.listo || !G.scene || !G.cam) return;
  try { if (!destellos) monta();
  const juega = GUIA.prueba || G.jugando && (!window.PARTIDA || window.PARTIDA.estado === 'juego');
  if (juega && (G.J || G.A)) paso(dt); else if (window.PARTIDA?.estado !== 'juego' && marca) marca.style.display = 'none';
  } catch (e) { GUIA.roto = String(e); console.warn('guia apagada', e); for (const n of [destellos, motas, debil]) if (n) n.o.visible = false; if (col) col.visible = false; if (marca) marca.style.display = 'none'; }      // ante un fallo, no sale nada y se sigue jugando
};
requestAnimationFrame(vuelta);
