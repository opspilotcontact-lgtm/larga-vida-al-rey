// El cuartel dentro de la partida (guion 4.6 a 4.10): cruzar el patio sin que te cuenten mal, Varela y sus toques, la reja y la nave.
// Dos maneras de llegar: por las sábanas hasta Varela y con la corneta, o poniéndote en el hueco de la fila. La sirena de la verja es la tercera, y la peor.
import * as THREE from 'three';
import { explorar, hoja } from './explora.js';
import { dirige } from './trama.js';
import { CUARTEL as D } from './trama_datos.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp;
export function mision({ G, J, E, cam, SO, aviso, M43, M45, S, RJ, cu, toque, reja, inicio, nave }) {
  const T = G.trama = dirige('cuartel', { G }), PV = new V3(8.8, 1.45, 4), PP = new V3(6, 2.4, -6.6), PR = new V3(5.9, 1.4, -4.35), HU = [-2.5, -4.4], ojo = new V3(), dir = new V3(), h = new V3(); let oido = 0, mirando = false, est = 'habla', al = 0, paz = 4, salvado = false, disfraz = false, negro = 1, pillado = 0, tm = 0, kw = 0, usado = false, arr = 0, sir = 0, dentro = false, lanz = 0, nEntra = 0; T.apunta('varela', false); T.apunta('cuerda', false);
  const borde = document.createElement('div'); borde.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(255,120,30,.5) 100%)'; document.querySelector('#lienzo').after(borde);
  const lleva = p => { cam.getWorldPosition(ojo); h.copy(p).sub(ojo); const d = h.length(); return { d, c: h.dot(dir.set(0, 0, -1).applyQuaternion(cam.quaternion)) / d }; }, nocturno = () => S.est === 'silencio' && S.t > 5.2;
  const X = explorar({ lugar: 'cuartel', J, E, cam, G, aviso, puntos: [
    { id: 'ficha', p: [-12.1, 1.2, 5.2], radio: 2.1, que: 'Leer la ficha', lee: D.asun, sabe: ['Asun', 'Lavandería. Entró a las 22:00. No consta que saliera.'], veces: Infinity, hace: () => { T.apunta('asunFicha'); } },
    { id: 'balas', p: [13.4, .95, -9.6], radio: 2, que: 'Abrir la caja', seg: .8, da: { balas: 8 }, son: ['m_chapa', { v: .3 }] },
    { id: 'llave', p: [8, .95, -9], radio: 1.9, que: 'Coger lo del banco', da: { chapa: 2 } }, { id: 'chatarra', p: [1, .25, 1.8], radio: 1.6, que: 'Rebuscar en la chatarra', seg: 1.2, roce: ['m_lata', { v: .2 }], da: { chapa: 1 }, ruido: 6 },
    { id: 'mesa', p: [4, 1, 1.2], radio: 2, que: 'Mirar la mesa', seg: 1, da: { pila: 1, bujia: 1 }, sabe: ['El que los apaña', 'Hay un brazo a medio montar. A ese la corneta le da igual.'], dice: 'Hay un brazo a medio montar.' }, { id: 'ropa', p: [-4.5, .8, 4.35], radio: 1.8, que: 'Registrar el carro', seg: .9, da: { trapo: 2 }, roce: ['desenvainar', { v: .1, r: .6 }] },
    { id: 'sirena', p: [-14.75, 1.3, -2.5], radio: 1.9, fino: .8, que: 'Dar a la sirena', veces: Infinity, si: () => sir <= 0 && est !== 'espera', hace: () => { sir = 46; for (let i = 0; i < 5; i++) setTimeout(() => SO.pitido(420, 760, .75, .16, 'sawtooth', .5, new V3(-14.6, 2, -.8)), i * 800); if (M45) { M45.quieto = false; M45.ir([2, -1.2], [-11.5, -.8]); } T.di([['JOHN', 'Van todos hacia ti. Quita de ahí.', 2.2]], null, true); } }
  ] }); X.dice = (t, q) => (Array.isArray(t) ? t : [t]).forEach(s => T.di([[q || 'DAVE', s]]));
  // ---- lo que ven
  const tapado = (P, alto) => { const n = Math.ceil(Math.hypot(J.pos.x - P.x, J.pos.z - P.z) / .22); for (let i = 1, zv = P.z; i <= n; i++) { const k = i / n, x = P.x + (J.pos.x - P.x) * k, z = P.z + (J.pos.z - P.z) * k, y = 1.5 + (alto - 1.5) * k; if (x > -8.7 && x < 4) for (const s of [5, 7, 9]) if ((zv - s) * (z - s) <= 0) return true; zv = z; if (k > .97 || k < .06) continue; for (const c of J.cols) if (c.max[1] > y && c.min[1] < y && x > c.min[0] && x < c.max[0] && z > c.min[2] && z < c.max[2] && c !== M43.col && c !== M45.col) return true; } return false; };
  const ve = (b, lejos) => { const P = b.g.position, a = J.pos.x - P.x, c = J.pos.z - P.z, d = Math.hypot(a, c), corre = J.ruido > 4; if (nocturno()) return corre && d < 9 ? 1.1 : J.ruido > 2 && d < 1.8 ? .8 : 0; if (d > lejos) return corre && d < lejos + 4 ? .25 : 0; const yw = b.yaw + (b.miraY || 0), k = (a * Math.sin(yw) + c * Math.cos(yw)) / (d || 1); if (k < .3) return d < 1.3 || corre && d < 6 ? .5 : 0; if (tapado(P, J.agachado ? .75 : 1.35)) return 0; return (J.agachado ? .5 : 1) * (corre ? 1.5 : 1) * 1.5 / (1.1 + d * .28); };
  const enHueco = () => Math.abs(J.pos.x - HU[0]) < .55 && Math.abs(J.pos.z - HU[1]) < .6;
  const pierde = () => { pillado = 1.6; T.di(D.pilla, null, true); SO.son('m_servo', { v: .5, r: .7 }); J.v.set(0, 0, 0); };
  const devuelve = () => { if (mirando) { mirando = false; M45.pon(5.15, -2.55, -Math.PI / 2); } al = 0; paz = 4; disfraz = false; toque('formacion', true); if (cu.f === 'fin') cu.f = 'va'; if (est === 'habla') { J.pos.set(-17, 0, 1); J.yaw = inicio.yaw; T.di(D.otra); } else if (est === 'espera' || est === 'nave' && dentro) { est = 'nave'; arr = 0; J.pos.set(10.4, 0, -4.35); J.yaw = -Math.PI / 2; T.meta(D.metas.nave, D.pistas.nave); } else { J.pos.set(8, 0, 5); J.yaw = 0; T.di([['VARELA', 'Otra vez. Tú dices «ahora».', 2.2]]); } };
  // ---- Varela y el walkie
  const pide = () => X.elige({ titulo: 'Walkie', texto: '«Tú dices ahora y yo soplo».', salir: 'Nada', ops: ['silencio', 'fagina', 'formacion'].map(n => ({ texto: D.toques[n][0], detalle: D.toques[n][1], no: S.est === n && S.t < 30, hace() { T.di(n === 'silencio' ? [...D.van, ...D.calla] : D.van, null, true); setTimeout(() => toque(n), 700); T.avanza(); } })) });
  const habla = () => { est = 'varela'; T.di(D.varela, () => { T.apunta('varela'); T.apunta('cuerda'); est = 'cruza'; aviso('Walkie y lanzacabos', 3); SO.son('recoger', { v: .5 }); T.meta(D.metas.cruza, D.pistas.cruza); if (dentro) entraNave(); }, true); }, entraNave = () => { if (!['nave', 'espera', 'fin'].includes(est)) { est = 'nave'; T.meta(D.metas.nave, D.pistas.nave); } };
  X.otros.push(() => { const v = lleva(PV); if ((est === 'habla' || !T.sabe('varela') && est === 'cruza') && v.d < 2.3 && v.c > .7) { if (E.nuevo.usar) habla(); return { texto: 'Llamar a la ventanilla' }; } if (est === 'varela') return null;
    if (est === 'nave' && dentro && J.pos.x > 11) { arr = E.mano.usar ? arr + (X.dt || 1 / 60) : 0; if (arr > 1.6) { arr = 15; est = 'espera'; T.meta(D.metas.espera, D.pistas.espera); T.di(D.nave, null, true); SO.son('retumbo', { v: .6, p: new V3(12, 1, -4.35) }); M45.quieto = false; } return { texto: 'Mantén: batería y bombas', k: C(arr / 1.6, 0, 1) }; }
    const r = lleva(PR); if (!RJ.on && est !== 'espera' && T.sabe('cuerda') && r.d > 3 && r.d < 10 && lleva(PP).c > .9) { if (E.nuevo.usar) { SO.son('m_muelle', { v: .5, r: 1.4 }); SO.son('m_cadena', { v: .4, p: PP }); lanz = .7; } return { texto: 'Lanzar el cabo al pasador' }; }
    if (r.d < 2.6 && r.c > .6 && (!RJ.on || dentro)) { if (RJ.on || dentro) { if (E.nuevo.usar) { reja(!RJ.on); T.avanza(); } return { texto: RJ.on ? 'Cerrar la reja' : 'Abrir la reja' }; } tm = E.mano.usar ? tm + (X.dt || 1 / 60) : 0; if (tm > 1.8) { tm = 0; reja(true); X.ruido(PR, 9); if (!nocturno() && !disfraz && M45.g.position.distanceTo(PR) < 6) al += .7; } return { texto: 'Mantén: quitar el pasador a mano', k: tm / 1.8 }; } tm = 0; return null; });
  const walkie = () => { if (!T.sabe('varela') || hoja.abierta || est === 'varela') return null; if (E.nuevo.usar) usado = true; if (!E.mano.usar) { usado = false; kw = 0; } else if (usado && (kw += X.dt || 1 / 60) > .45) { usado = false; kw = 0; pide(); return null; } return kw > .08 || al > .12 || est === 'espera' || est === 'cruza' && !RJ.on && Math.hypot(J.pos.x - PR.x, J.pos.z - PR.z) < 9 || S.t < 0 ? { texto: 'Mantén: pedir un toque', k: kw / .45 } : null; };
  // ---- el comedor: algo suena dentro y el de la puerta viene a asomarse. Mira cuatro segundos y vuelve a lo suyo
  const POSTE = [[2, -1.2], [1.6, 4.1], [2.2, 4.75], [5.6, 4.85]], oye = () => { if (!M45 || mirando || S.est !== 'formacion' || est === 'espera' || est === 'fin' || M45.g.position.x < 3) return; mirando = true; oido = 4.5; M45.ir(...(M45.g.position.z < 0 ? POSTE : []), [6.9, 6.9]); T.di([['JOHN', 'Lo ha oído. Va a la puerta: pégate a la pared.', 2.4]], null, true); };
  const asoma = dt => { if (!mirando) return; if (S.est !== 'formacion' || est === 'espera' || est === 'fin') { mirando = false; return; } if (!M45.llega) return; M45.yawObj = 0; if ((oido -= dt) <= 0) { mirando = false; M45.yawObj = null; M45.ir([5.6, 4.85], [2.2, 4.75], [1.6, 4.1], [2, -1.2], [5.05, -2.55]); } };
  return {
    oye, get mirando() { return mirando; }, X, T, get negro() { return negro; }, get estado() { return { est, al, salvado, disfraz, dentro, pillado, arr, sir }; }, accion: () => pillado > 0 || !G.jugando && !G.mando ? null : X.accion() || walkie(),
    /** la fila ha contado hasta el hueco: ¿hay alguien? */
    cuenta() { if (!enHueco() || Math.hypot(J.v.x, J.v.z) > .5 || disfraz) return false; disfraz = true; al = 0; T.apunta('paso', 'fila'); T.di(D.completo, null, true); if (est === 'habla') { est = 'cruza'; T.meta(D.metas.cruza, D.pistas.cruza); } return true; }, get enFila() { return disfraz; },
    paso(dt, simular) {
      if (!simular) return; T.paso(dt); X.paso(dt, true); asoma(dt); if (T.una('entra')) { T.meta(D.metas.habla, D.pistas.habla); T.di(D.entra); }
      if (J.pos.x > -13 && T.una('hueco')) T.di(D.hueco); dentro = J.pos.x > 6.3 && J.pos.z < .3; if (sir > 0 && (sir -= dt) <= 0 && S.est === 'formacion') toque('formacion', true);
      if (pillado > 0) { J.v.set(0, 0, 0); pillado -= dt; negro = C((pillado - .5) / .8, 0, 1); if (pillado <= 0) { devuelve(); } return; } negro = Math.min(1, negro + dt * 1.4);
      if (lanz > 0 && (lanz -= dt) <= 0) { reja(true); T.di([['HANK', 'Anda. Ha entrado.', 1.6]]); }
      // los toques no duran: fagina, medio minuto; silencio, veinte segundos a oscuras
      if (S.est === 'silencio' && S.t > 26 || S.est === 'fagina' && S.t > 34) { toque('formacion'); T.di(D.vuelve, null, true); }
      if (disfraz) { if (J.ruido > 4) { disfraz = false; al = .35; T.di(D.pierde, null, true); if (cu.f === 'fin') cu.f = 'va'; } else if (!RJ.on && J.pos.distanceTo(PR) < 3.4) { reja(true); T.di(D.pase, null, true); } }
      // ---- te ven
      paz -= dt; const libre = paz > 0 || disfraz || enHueco() || hoja.abierta || est === 'varela' || est === 'espera' || est === 'fin', v = libre || !M43 ? 0 : Math.max(ve(M43, 7.5), ve(M45, 10)), a0 = al; al = C(al + (v > 0 ? v : -.35) * dt, 0, 1.01); if (a0 < .35 && al >= .35) { SO.son('m_servo', { v: .35, r: 1.2 }); E.temblar(.2, .4, 120); if (T.una('ojo')) T.di(D.ojo, null, true); } borde.style.opacity = C(al, 0, 1) * .9;
      if (al >= 1) { if (!salvado) { salvado = true; al = 0; paz = 7; toque('fagina'); T.di(D.salva, null, true); } else pierde(); }
      if (dentro && est === 'cruza') entraNave(); if (dentro && est === 'habla') { entraNave(); }
      // ---- la nave calienta y el de la puerta viene a ver
      if (est === 'espera') {
        arr -= dt; const P = M45.g.position; if (S.est === 'formacion' || S.est === 'fagina') { const L = RJ.k > .5 || P.x > 6 ? [[4.9, -4.35], [7.1, -4.35]] : [[4.75, -4.1]], u = L.at(-1); if (M45.llega && Math.hypot(P.x - u[0], P.z - u[1]) > .25) M45.ir(...(P.z > 0 ? [[5.6, 4.85], [2.2, 4.75], [1.6, 4.1], [2, -1.2]] : []), ...(P.x > 6 ? [u] : L)); }
        if (arr < 8 && nEntra < 2 && P.x > 6.9 && P.z < -3 && !nocturno()) { nEntra++; pierde(); return; } if (arr < 9 && T.una('cierra')) T.di(D.cierra); if (arr <= 0) { est = 'fin'; T.meta('Dentro. Nos vamos'); T.di(D.sube, null, true); if (!T.sabe('paso') || !disfraz && T.sabe('varela')) T.apunta('paso', disfraz ? 'fila' : 'corneta'); T.acaba(); SO.son('retumbo', { v: .9, p: new V3(12, 1, -4.35) }); G.nave4 = nave() || {}; }
      }
    }
  };
}
