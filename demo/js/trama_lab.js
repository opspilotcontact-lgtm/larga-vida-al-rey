// El laboratorio dentro de la partida (guion 2.5 y 4.2): Mike en el suelo (mike.js), el cajón que se atasca, el walkie que suena y el R-7 que duerme en medio.
// Lo carga main.js solo con ?sitio=laboratorio, antes de compilar. Devuelve { accion(), paso(dt), alCaer(), retiene(f) }.
import * as THREE from 'three';
import { cargarHombre } from './hombre.js';
import { explorar } from './explora.js';
import { vivir } from './lab_viva.js';
import { dirige } from './trama.js';
import { LAB, PISTAS_MUERTE } from './trama_datos.js';
import { dif } from './partida.js';
import { ruido } from './sonido.js';
import { mikeHerido } from './mike.js';
const V3 = THREE.Vector3, SITIO = [4.5, 0, 2.5], ENTRA = { p: [-1.9, 0, 3.35], yaw: -.35 };
export async function crear({ G, renderer, scene, D, F, gM, J, E, cam, R, SO, V, sub, aviso }) {
  const H = await cargarHombre(renderer, scene, D, gM, F).catch(e => { console.warn('sin Mike a la vista', String(e).slice(0, 120)); return null; });
  const M = mikeHerido({ H, scene, cam, SITIO });
  // la dificultad en el R-7: aguanta más o menos, y arma los golpes más o menos despacio
  const pega = R.golpe.bind(R); R.golpe = (parte, p, n, hacia, d, op) => pega(parte, p, n, hacia, d / dif().vida, op); let base = null, mio = null, muerto = false;
  const aprieta = () => { if (!R.car) return; if (R.car !== mio?.car) base = R.car; else if (mio.d === dif()) return; R.car = { ...base, aviso: base.aviso * dif().aviso, ritmo: base.ritmo * dif().aviso }; mio = { car: R.car, d: dif() }; };
  const T = G.trama = dirige('laboratorio', { G, sub, calla: () => V.hablando }), pm = new V3(SITIO[0], .35, SITIO[2]), dm = () => Math.hypot(J.pos.x - pm.x, J.pos.z - pm.z);
  let f = 'llega', k = 0, lejos = 0, sueno = 0, tel = -1, tSon = 0, planos = false, abierto = false, fin = null, acabado = false;
  let ks = 0, suelto = false, tl = 0, libre = false, salio = false, atras = 0, anc = 0, notas = 0, visto = false;
  const juntos = () => f === 'habla' || f === 'mano' || f === 'luto', metaCajon = () => T.meta(abierto ? LAB.metas.planos : LAB.metas.cajon, LAB.pistaCajon);
  G.donde = { ...G.donde, [LAB.metas.planos]: [3.3, -3.15] };
  const dormido = () => R.vivo && R.est === 'colgado', despierta = () => { if (dormido()) { R.despertar(); return true; } return false; };
  const X = explorar({ lugar: 'laboratorio', J, E, cam, G, aviso, puntos: [
    { id: 'cajon', p: [3.3, .55, -3.15], radio: 2.1, fino: .8, que: 'Levantar el cajón y abrirlo', seg: 2.2, roce: ['golpeSeco', { v: .12, r: 1.8 }], si: () => f !== 'llega' && !abierto, hace: () => abre(), veces: Infinity, toque: { que: 'Tirar', veces: Infinity, hace: () => { SO.son('m_chapa', { v: .8, p: new V3(3.3, .5, -3.2) }); J.ruido = 14; despierta(); abre(); } } },
    { id: 'planos', p: [3.3, .55, -3.15], radio: 2.1, fino: .8, que: 'Coger los planos', seg: .6, si: () => abierto && !planos, hace: () => coge(), veces: Infinity },
    { id: 'chapa', p: [2.6, .5, -3.3], radio: 1.9, que: 'Mirar en la caja verde', da: { chapa: 1, bujia: 1 }, son: ['recoger', { v: .4 }] },
    { id: 'balas', p: [-4.4, 1.1, -1], radio: 1.8, que: 'Coger lo de la estantería', da: { balas: 6 } }
  ] }), dice = X.dice; X.dice = (t, q) => (Array.isArray(t) ? t : [t]).forEach(s => T.di([[q || 'DAVE', s]])); void dice;
  vivir({ X, T, G, SO, J, calma: () => !juntos() && (!R.vivo || dormido()), ruido: n => { if (dormido()) sueno += n; } });
  // la misión no se repite con lo de otra visita: se juega entera cada vez que se entra
  function abre() { if (abierto) return; abierto = true; if (f !== 'hecho') { T.apunta('mike', 'solo'); f = 'hecho'; } SO.son('m_chapa', { v: .25, p: new V3(3.3, .5, -3.2) }); T.meta(LAB.metas.planos); }
  function coge() { if (planos) return; planos = true; T.apunta('aro'); T.apunta('planos'); X.lee(LAB.cajon); T.meta(LAB.metas.walkie); tel = 4; }
  const mike = () => {
    const dt = X.dt || 1 / 60; if (!E.mano.usar) suelto = true;
    if (f === 'habla' && dm() < 2.2) { // se puede saltar manteniendo el botón
      ks = E.mano.usar && suelto ? ks + dt : 0; if (ks > 1.2) { T.calla(); f = 'mano'; suelto = false; return null; }
      return { texto: 'Mantén: saltar', k: ks / 1.2 };
    }
    if (f === 'mano' && dm() < 1.9) {
      if ((E.mano.usar && suelto) || k >= 4) { if (k === 0) T.di(LAB.silba, null, true); k += dt; J.v.set(0, 0, 0);
        while (notas < 4 && k > notas + .9) { const n = notas++; SO.pitido?.([392, 440, 523, 494][n], [392, 440, 523, 494][n], n < 3 ? .55 : .12, .07); }
        if (k > 7) { f = 'luto'; tl = 0; T.apunta('mike', 'sujeto'); } }
      else if (k > .3) { k = Math.max(.31, k - .02); if (T.una('suelta')) T.di(LAB.suelta, null, true); }
      return k < 4 ? { texto: 'Mantén: sujetarle la mano', k: k / 7 } : null;
    }
    if (tel > 0 && tel < 100) return { texto: 'Bajar el walkie', k: 0, hace: 1 }; return null;
  }; X.otros.push(mike);
  const cuelga = () => { tel = 200; SO.son('m_cerrojo', { v: .25 }); ruido(.18, 2600, .09, .7, .1); T.meta(LAB.metas.sal); T.di([['JOHN', '¿Los ti…', 1.1]]); fin ||= dormido() ? 'dormido' : null; };
  /** a su lado: la cámara se gira y se agacha; solo te sueltas si tiras hacia atrás a propósito */
  function junto(dt) {
    if (juntos() && !libre) { atras = E.mover.y < -.5 ? atras + dt : 0; if (atras > 1 && f !== 'luto') { libre = true; salio = false; } }
    if (libre) { if (dm() > 2.2) salio = true; if (salio && dm() < 1.6) { libre = false; atras = 0; } }
    const on = juntos() && !libre; anc = THREE.MathUtils.damp(anc, on ? 1 : 0, on ? 2.6 : 5, dt); if (!on) return;
    const q = 1 - Math.exp(-3.5 * dt), g = M.ante; J.pos.x += (g.x - J.pos.x) * q; J.pos.z += (g.z - J.pos.z) * q; J.v.set(0, 0, 0); J.ruido = 0; sueno = 0;
    J.yaw += Math.atan2(Math.sin(g.yaw - J.yaw), Math.cos(g.yaw - J.yaw)) * q; J.pitch += (-.36 - J.pitch) * q;
  }
  return {
    X, T, H, inicio: ENTRA, get estado() { return { f, planos, abierto, tel, sueno, k, anc }; },
    /** el final del R-7 espera a que tengas lo que has venido a buscar */
    retiene(q) { if (q === 'caes' || !G.jugando && !G.mando) return false; fin = q; return !acabado; },
    alEmpezar() { J.pos.set(...ENTRA.p); J.yaw = ENTRA.yaw; J.pitch = -.05; },
    accion() { if (!G.jugando && !G.mando) return null; X.ocupado = R.vivo && !dormido(); if (X.ocupado && J.pos.distanceTo(R.P) < 3) return null; const a = X.accion(); if (a?.hace && E.nuevo.usar) { cuelga(); return null; } return a; },
    paso(dt) {
      if (!G.jugando && !G.mando) return; T.paso(dt); X.paso(dt, true); junto(dt); cam.position.y -= .6 * anc;
      M.paso(dt, { f, k, frase: T.frase, mano: f === 'mano' && !libre && E.mano.usar && suelto || f === 'mano' && k >= 4, walkie: tel > 0 && tel < 100 || tel >= 100 && !acabado && planos && (T.hablando) });
      if (f !== 'hecho' && !visto && M.seVe()) { visto = true; aviso('MIKE, tu hermano', 3.6); } if (T.una('entra')) { T.meta(LAB.metas.mike, LAB.pistaMike); T.di(LAB.entra); }
      aprieta();
      if (!J.vivo) { muerto = true; sueno = 0; if (tel > 0 && tel < 100) tel = 200; return; }
      if (muerto) { muerto = false; T.muere('r7', PISTAS_MUERTE.r7); }
      if (f === 'llega' && dm() < 1.9 && (!R.vivo || dormido())) { suelto = !E.mano.usar; f = 'habla'; T.meta(LAB.metas.sujeta); T.di(LAB.habla, () => { if (f === 'habla') f = 'mano'; }, true); }
      if (f === 'luto' && (tl += dt) > 2 && T.una('solo')) T.di(LAB.solo, () => { f = 'hecho'; if (!planos) metaCajon(); }, true);
      if ((f === 'habla' || f === 'mano') && dm() > 3.4) { lejos += dt; if (T.una('vas')) T.di(LAB.teVas, () => { if (f === 'habla') f = 'mano'; }, true); if (lejos > 9) { f = 'hecho'; T.apunta('mike', 'solo'); metaCajon(); } } else lejos = 0;
      // el sueño del R-7: andar cerca lo inquieta y correr lo despierta; agachado no te oye
      if (dormido()) { const d = J.pos.distanceTo(R.P), g = J.ruido > 5 && d < 8 ? .8 : J.ruido > 2 && d < 3.6 ? .45 : -.25, a = sueno; sueno = Math.max(0, sueno + g * dt); if (a < .5 && sueno >= .5) { SO.son('m_cadena', { v: .35, p: R.pecho() }); if (T.una('ojo')) T.di([['MIKE', 'Chsss.', 1.2]], null, true); } if (sueno >= 1) { sueno = 0; despierta(); } }
      // con los planos en la mano suena el walkie: o lo bajas, o lo oye todo el mundo
      if (tel > 0 && tel < 100 && !document.querySelector('#encima:not([hidden])')) { if (tel === 4 && T.una('llama')) aviso('El walkie de Mike', 3); tel -= dt; if ((tSon -= dt) <= 0) { tSon = 1.3; SO.son('m_cerrojo', { v: .18 }); ruido(.45, 2200, .1, .8, .1); } if (tel <= 0) { tel = 200; J.ruido = 14; T.meta(LAB.metas.sal); if (despierta()) T.di(LAB.despierta, null, true); } }
      if (planos && tel >= 100 && !acabado && (!R.vivo || dormido()) && !T.hablando) {
        if (!R.vivo && !fin) fin = 'apagon'; if (T.una('sal')) { T.di(LAB.sal); return; } if (dormido() && J.pos.z < 2.5) { T.meta('Ya los tienes. Sal por donde has entrado, sin despertarlo'); return; }
        acabado = true; T.apunta('r7', R.vivo ? 'dormido' : 'apagado'); T.acaba(); G.final = fin || 'dormido';
      }
    }
  };
}
