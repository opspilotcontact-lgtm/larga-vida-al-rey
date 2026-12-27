// Explorar: lo que hace que un sitio responda. Mira qué tienes delante, ofrece la acción y la ejecuta con su sonido y su gesto. Lo usa cualquier lugar.
//
// En lugar_X.js, dentro de crear(ctx):
//   const X = explorar({ ...ctx, lugar: 'cuartel', puntos: PUNTOS });      // ctx: { J, E, cam, SO?, F?, G?, aviso? }
//   const yo = { ..., paso(dt, simular, t) { X.paso(dt, simular, t); ... } }; return X.pegar(yo);
// `pegar` pone yo.accion. Si luego otro (partida.js) hace propio.accion = f, esa f pasa a ser la META: convive con lo demás y gana cuando estás delante de ella.
//
// Un punto: { id, p: [x, y, z] o () => Vector3, que: 'Registrar la caja', ... } y lo que haga falta de esto:
//   seg      0 o nada: se toca. Más de 0: hay que mantener esos segundos          radio   hasta dónde llega la mano (2)          fino   cuánto hay que mirarlo (.86)
//   si       () => bool: solo existe si se cumple                                 veces   1 si no se dice. Infinity: siempre     pide   coste: { pila: 1 }; sin eso dice `falta`
//   son      ['metal1', { v, r }] al terminar · roce: lo mismo mientras se mantiene                                              ruido  metros a los que se oye (avisa a X.alRuido)
//   da       { balas, chapa, trapo, pila, bujia, pieza, objeto }                  sabe    [titulillo, texto]: queda apuntado en la hoja
//   dice     frase o lista de frases, abajo                                       lee     { titulo, cuerpo }: se abre en papel
//   gira     { o, eje: 'y', a: rad, seg } o mueve { o, a: [dx, dy, dz], seg }: lo que se abre. Al volver al sitio aparece ya abierto
//   hace     (p, X) => {} al terminar (devuelve false: no cuenta como hecho)      ya      (p, X) => {} al cargar si ya se hizo en otra visita
//   toque    otro punto sin sitio ({ que, dice, da... }): mantener hace lo normal, un toque hace esto otro
//
// Repartir con semilla: X.reparte(['a', 'b', 'c'], [{ chapa: 1 }, { balas: 4 }]) da a cada punto un premio distinto en cada partida. Lo que llevas: bolsa.js
import * as THREE from 'three';
import { bolsa, dicho, azar, baraja } from './bolsa.js';
import { hoja } from './hoja.js';
import * as sonido from './sonido.js';
export { bolsa, hoja };
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, su = k => k * k * (3 - 2 * k);

export function explorar({ lugar, puntos = [], J, E, cam, aviso = () => {}, G = window.DEMO }) {
  const L = bolsa.lugar(lugar), P = new Map(), azarL = azar(L.semilla), ojo = new V3(), dir = new V3(), h = new V3(), q = new V3(); let meta = null, foco = null, k = 0, usado = false, tSub = 0, cola = [], moviendo = [], tAv = 0, cuentaAv = 0, inclina = 0, pide = false, fijoY = 0, fijoP = 0; const inc = new V3(), son = (n, o) => { if (sonido.ctx?.()) sonido.son(n, o); };
  const X = { lugar, P, azar: azarL, semilla: L.semilla, alRuido: null, alHacer: null, otros: [], bolsa, hoja, ocupado: false, foco: null };
  const donde = p => typeof p.p === 'function' ? p.p() : p.v ||= new V3(...p.p), hecho = id => L.hechos[id]; X.hecho = hecho;
  X.pon = (...l) => { for (const p of l.flat()) { P.set(p.id, p); if (hecho(p.id)) { abre(p, true); p.ya?.(p, X); } } return X; };
  X.quita = id => P.delete(id); X.marca = (id, v = true) => { L.hechos[id] = v; bolsa.guarda(); };
  X.reparte = (ids, premios) => { const l = baraja(premios, azarL); ids.forEach((id, i) => { const p = P.get(id); if (p && l[i]) p.da = { ...(p.da || {}), ...l[i] }; }); };
  // ---- lo que se abre
  const abre = (p, ya) => { for (const [g, w] of [[p.gira, 'gira'], [p.mueve, 'mueve']]) if (g?.o) { const o = g.o, m = { o, w, eje: g.eje || 'y', a: g.a, seg: ya ? 0 : g.seg || .7, t: 0, de: w === 'gira' ? o.rotation[g.eje || 'y'] : o.position.clone(), f: g.luego }; if (ya) lleva(m, 1); else moviendo.push(m); } };
  const lleva = (m, x) => { if (m.w === 'gira') m.o.rotation[m.eje] = m.de + m.a * x; else m.o.position.set(m.de.x + m.a[0] * x, m.de.y + m.a[1] * x, m.de.z + m.a[2] * x); m.o.updateMatrixWorld(true); if (x >= 1) m.f?.(); };
  X.anima = m => moviendo.push({ t: 0, eje: 'y', ...m });
  // ---- lo que se dice y lo que se lee
  const sub = (t, quien = '') => { const e = document.querySelector('#sub'); if (e) { e.textContent = t; e.dataset.q = quien; e.style.opacity = t ? 1 : 0; } };
  X.dice = (t, quien = '') => { for (const s of Array.isArray(t) ? t : [t]) cola.push([s, quien]); if (tSub <= 0) sigue(); }; const sigue = () => { const s = cola.shift(); if (s) { sub(...s); tSub = Math.max(1.9, s[0].length * .062); } else sub(''); };
  X.calla = () => { cola = []; tSub = 0; sub(''); };
  hoja.E = E; const abierta = () => { fijoY = J.yaw; fijoP = J.pitch; J.v.set(0, 0, 0); }; X.lee = d => { hoja.papel(d); abierta(); son('desenvainar', { v: .16, r: 2.1 }); }; X.elige = d => { hoja.chapa(d); abierta(); son('golpeSeco', { v: .3, r: 1.4 }); }; X.abreBolsa = () => { hoja.bolsa(); abierta(); son('desenvainar', { v: .16, r: 1.8 }); };
  X.da = premio => { const r = bolsa.da(premio), t = dicho(r); if (t) { tAv++; aviso(t, 2.6); son('recoger', { v: .5, r: r.balas ? 1.25 : .95 }); } return r; };
  X.ruido = (p, m) => { if (X.alRuido) X.alRuido(p, m); else J.ruido = Math.max(J.ruido || 0, m / 9); };
  // ---- hacer
  X.haz = (p, op = p) => {
    if (op.pide && !bolsa.puede(op.pide)) { son('golpeSeco', { v: .25, r: 1.7 }); if (op.falta) X.dice(op.falta); return false; } if (op.hace?.(p, X) === false) return false; if (op.pide) bolsa.gasta(op.pide);
    const v = donde(p); if (op.son) son(op.son[0], { v: .5, p: v.clone(), ...op.son[1] }); if (op.ruido) X.ruido(v, op.ruido); abre(op); const n = tAv; if (op.sabe && bolsa.sabe(lugar + '.' + p.id, ...op.sabe) && !op.lee && !op.da && n === cuentaAv) aviso('Apuntado.', 1.4); cuentaAv = tAv; if (op.da) X.da(op.da); if (op.dice) X.dice(op.dice, op.quien); if (op.lee) X.lee(op.lee); if (op.veces !== Infinity) X.marca(p.id, op.valor || true); E.temblar?.(.2, .3, 70); inclina = 1; X.alHacer?.(p, op); return true;
  };
  // ---- qué tengo delante. Lo que tapa una pared no se ofrece
  const tapa = v => { const n = Math.ceil(ojo.distanceTo(v) / .15); for (let i = 1; i < n - 2; i++) { q.lerpVectors(ojo, v, i / n); for (const c of J.cols) if (c.max[1] > 1.75 && q.x > c.min[0] && q.x < c.max[0] && q.y > c.min[1] && q.y < c.max[1] && q.z > c.min[2] && q.z < c.max[2]) return true; } return false; };
  X.mira = () => { cam.getWorldPosition(ojo); dir.set(0, 0, -1).applyQuaternion(cam.quaternion); let m = null, d0 = 0; for (const p of P.values()) { if (p.veces !== Infinity && hecho(p.id) || p.si && !p.si(X)) continue; const v = donde(p); h.copy(v).sub(ojo); const d = h.length(), hz = Math.hypot(h.x, h.z); if (hz > (p.radio || 2) || d > 2.7) continue; const c = h.dot(dir) / d, min = (p.fino ?? .86) - (hz < .8 ? .2 : 0); if (c < min || c < d0 || !p.sinPared && tapa(v)) continue; d0 = c; m = p; } X.punteria = d0; return m; };
  const rotulo = p => p.toque ? `${p.toque.que} · mantén: ${p.que[0].toLowerCase() + p.que.slice(1)}` : p.seg ? `Mantén: ${p.que[0].toLowerCase() + p.que.slice(1)}` : p.que;
  /** lo que se enseña bajo la mira. Orden: alguien que habla, lo que miras muy de frente, la meta y lo demás */
  X.accion = () => {
    if (hoja.abierta || !J.vivo) return null; for (const f of X.otros) { const a = f(); if (a) { foco = null; k = 0; return a; } }
    const p = X.mira(), m = X.punteria < .975 || !p ? meta?.() : null; if (m) { foco = null; k = 0; if (E.nuevo.usar) X.marca('meta'); return m; } X.foco = p; if (p !== foco) { foco = p; k = 0; usado = false; } if (!p) return null;
    const dt = X.dt || 1 / 60, on = E.mano.usar; if (E.nuevo.usar) usado = true;
    if (!p.seg) { if (E.nuevo.usar) { foco = null; X.haz(p); } return { texto: rotulo(p), k: 0 }; }
    if (on && usado) { const a = k; k += dt; if (p.roce && Math.floor(a / .45) !== Math.floor(k / .45)) son(p.roce[0], { v: .3, p: donde(p).clone(), ...p.roce[1], r: (p.roce[1]?.r || 1) * (.92 + Math.random() * .16) }); inclina = Math.max(inclina, .8); if (k >= p.seg) { k = 0; usado = false; foco = null; X.haz(p); return null; } }
    else { if (usado && k > 0 && k < .28 && p.toque) { k = 0; usado = false; X.haz(p, p.toque); return null; } if (!on) usado = false; k = Math.max(0, k - dt * 3); }
    return { texto: rotulo(p), k: k < .28 && p.toque ? 0 : C(k / p.seg, 0, 1) };
  };
  X.pegar = yo => { Object.defineProperty(yo, 'accion', { configurable: true, enumerable: true, get: () => X.accion, set: f => { meta = f; } }); X.meta = f => { meta ||= f; }; return yo; };
  // ---- con algo abierto, las teclas son de la hoja y no del cuerpo
  const leer = E.leer.bind(E); let antes = {}, quieto = 0; E.leer = g => {
    const T = { ...E.P }, r = leer(g), b = i => !!E.g?.buttons[i]?.pressed, ah = { ab: b(13), ar: b(12), pal: E.mover.y }, abajo = ah.ab && !antes.ab, arriba = ah.ar && !antes.ar, py = Math.abs(ah.pal) > .5 && !(Math.abs(antes.pal || 0) > .5) ? -Math.sign(ah.pal) : 0; antes = ah; if (!G?.jugando) { if (hoja.abierta && E.nuevo.pausa) hoja.cierra(); return r; }
    if (!hoja.abierta) { if (J.vivo && !X.ocupado && (T.Tab || T.KeyI || abajo)) pide = true; return r; }
    const n = E.nuevo, d = (T.ArrowDown ? 1 : 0) - (T.ArrowUp ? 1 : 0) + (abajo ? 1 : 0) - (arriba ? 1 : 0) + py; if (--quieto > 0) { /* el mismo botón que la abrió no la cierra */ } else if (n.usar || n.disparar && E.tipo === 'teclado') { hoja.elige(); if (hoja.abierta) quieto = 6; } else if (T.Tab || T.KeyI || n.esquivar || abajo && hoja.abierta !== 'chapa') hoja.cierra(); else if (d) hoja.mueve(d);
    const pausa = n.pausa; E.nuevo = { pausa }; E.suelto = {}; E.mano = {}; E.mover.x = E.mover.y = E.mirar.x = E.mirar.y = 0; return r;
  };
  addEventListener('keydown', e => { if (e.code === 'Tab' && G?.jugando) e.preventDefault(); });
  let eraAbierta = null;
  X.paso = (dt, simular) => {
    X.dt = dt; for (let i = moviendo.length - 1; i >= 0; i--) { const m = moviendo[i]; m.t += dt; lleva(m, su(C(m.t / m.seg, 0, 1))); if (m.t >= m.seg) moviendo.splice(i, 1); }
    if (tSub > 0 && !hoja.abierta && (tSub -= dt) <= 0) sigue(); if (!simular) return; if (pide) { pide = false; X.abreBolsa(); } if (hoja.abierta !== eraAbierta) { eraAbierta = hoja.abierta; quieto = 6; } if (hoja.abierta) { J.yaw = fijoY; J.pitch = fijoP; }
    // el gesto: te inclinas hacia lo que tocas
    inclina = Math.max(0, inclina - dt * 2.6); const ob = foco || null; if (inclina > .01 && ob) inc.copy(donde(ob)); if (inclina > .01) { h.copy(inc).sub(cam.position); const d = h.length(); if (d > .2 && d < 3) { cam.position.addScaledVector(h.divideScalar(d), .11 * su(C(inclina, 0, 1))); } }
  };
  X.pon(puntos); return X;
}
