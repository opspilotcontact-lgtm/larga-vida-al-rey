// El laboratorio dentro de la partida (guion 2.5 y 4.2): Mike en el suelo, el cajón que se atasca, el teléfono que suena y el R-7 que duerme en medio.
// Lo carga main.js solo con ?sitio=laboratorio, antes de compilar. Devuelve { accion(), paso(dt), alCaer(), retiene(f) }.
import * as THREE from 'three';
import { cargarHombre } from './hombre.js';
import { explorar } from './explora.js';
import { dirige } from './trama.js';
import { LAB, PISTAS_MUERTE } from './trama_datos.js';
import { dif } from './partida.js';
const V3 = THREE.Vector3, SITIO = [3.85, 0, 2.5], ENTRA = { p: [-1.9, 0, 3.35], yaw: -.35 };
export async function crear({ G, renderer, scene, D, F, gM, J, E, cam, R, SO, V, sub, aviso }) {
  const H = await cargarHombre(renderer, scene, D, gM, F).catch(e => { console.warn('sin Mike a la vista', String(e).slice(0, 120)); return null; });
  if (H) { H.volver(SITIO[0], SITIO[2], Math.PI); H.poner('muere', 0); H.paso(12); H.paso(0); }
  // la dificultad en el R-7: aguanta más o menos, y arma los golpes más o menos despacio
  const pega = R.golpe.bind(R); R.golpe = (parte, p, n, hacia, d, op) => pega(parte, p, n, hacia, d / dif().vida, op); let base = null, mio = null, muerto = false;
  const aprieta = () => { if (!R.car) return; if (R.car !== mio?.car) base = R.car; else if (mio.d === dif()) return; R.car = { ...base, aviso: base.aviso * dif().aviso, ritmo: base.ritmo * dif().aviso }; mio = { car: R.car, d: dif() }; };
  const T = G.trama = dirige('laboratorio', { G, sub, calla: () => V.hablando }), pm = new V3(SITIO[0], .35, SITIO[2] + .1), dm = () => Math.hypot(J.pos.x - pm.x, J.pos.z - pm.z);
  let f = 'llega', k = 0, lejos = 0, sueno = 0, tel = -1, tSon = 0, planos = false, fin = null, acabado = false;
  const dormido = () => R.vivo && R.est === 'colgado', despierta = () => { if (dormido()) { R.despertar(); return true; } return false; };
  const X = explorar({ lugar: 'laboratorio', J, E, cam, G, aviso, puntos: [
    { id: 'cajon', p: [3.3, .55, -3.15], radio: 2.1, fino: .8, que: 'Levantar el cajón y abrirlo', seg: 2.2, roce: ['golpeSeco', { v: .12, r: 1.8 }], si: () => f !== 'llega' && !planos, hace: () => abre(), veces: Infinity, toque: { que: 'Tirar', veces: Infinity, hace: () => { SO.son('m_chapa', { v: .8, p: new V3(3.3, .5, -3.2) }); J.ruido = 14; despierta(); abre(); } } },
    { id: 'chapa', p: [2.6, .5, -3.3], radio: 1.9, que: 'Mirar en la caja verde', da: { chapa: 1, bujia: 1 }, son: ['recoger', { v: .4 }] },
    { id: 'balas', p: [-4.4, 1.1, -1], radio: 1.8, que: 'Coger lo de la estantería', da: { balas: Math.round(6 * dif().balas) } }
  ] }), dice = X.dice; X.dice = (t, q) => (Array.isArray(t) ? t : [t]).forEach(s => T.di([[q || 'DAVE', s]])); void dice;
  // la misión no se repite con lo de otra visita: se juega entera cada vez que se entra
  function abre() { if (planos) return; planos = true; if (f !== 'hecho') { T.apunta('mike', 'solo'); f = 'hecho'; } T.apunta('aro'); T.apunta('planos'); X.lee(LAB.cajon); T.meta(LAB.metas.sal); tel = 4; }
  const mike = () => {
    if (f === 'mano' && dm() < 1.7 ) {
      if (E.mano.usar) { if (k === 0) T.di(LAB.silba, null, true); k += X.dt || 1 / 60; J.v.set(0, 0, 0); E.temblar?.(.08, .05, 60); if (k > 7) { f = 'hecho'; T.apunta('mike', 'sujeto'); T.di(LAB.solo, () => { if (!planos) T.meta(LAB.metas.cajon, LAB.pistaCajon); }); } }
      else if (k > .3) { k = Math.max(.31, k - .02); if (T.una('suelta')) T.di(LAB.suelta, null, true); }
      return { texto: 'Mantén: sujetarle la mano', k: k / 7 };
    }
    if (tel > 0 && tel < 100) return { texto: 'Colgar el teléfono', k: 0, hace: 1 }; return null;
  }; X.otros.push(mike);
  const cuelga = () => { tel = 200; T.di([['JOHN', '¿Los ti…', 1.1]]); fin ||= dormido() ? 'dormido' : null; };
  return {
    X, T, H, inicio: ENTRA, get estado() { return { f, planos, tel, sueno, k }; },
    /** el final del R-7 espera a que tengas lo que has venido a buscar */
    retiene(q) { if (q === 'caes' || !G.jugando && !G.mando) return false; fin = q; return !acabado; },
    alEmpezar() { J.pos.set(...ENTRA.p); J.yaw = ENTRA.yaw; J.pitch = -.05; },
    accion() { if (!G.jugando && !G.mando) return null; X.ocupado = R.vivo && !dormido(); if (X.ocupado && J.pos.distanceTo(R.P) < 3) return null; const a = X.accion(); if (a?.hace && E.nuevo.usar) { cuelga(); return null; } return a; },
    paso(dt) {
      if (!G.jugando && !G.mando) return; T.paso(dt); X.paso(dt, true); if (T.una('entra')) { T.meta(LAB.metas.mike, LAB.pistaMike); T.di(LAB.entra); }
      aprieta();
      if (!J.vivo) { muerto = true; sueno = 0; if (tel > 0 && tel < 100) tel = 200; return; }
      if (muerto) { muerto = false; T.muere('r7', PISTAS_MUERTE.r7); }
      if (f === 'llega' && dm() < 1.9) { f = 'habla'; T.meta(LAB.metas.sujeta); T.di(LAB.habla, () => { if (f === 'habla') f = 'mano'; }, true); }
      if ((f === 'habla' || f === 'mano') && dm() > 3.4) { lejos += dt; if (T.una('vas')) T.di(LAB.teVas, () => { if (f === 'habla') f = 'mano'; }, true); if (lejos > 9) { f = 'hecho'; T.apunta('mike', 'solo'); T.meta(LAB.metas.cajon, LAB.pistaCajon); } } else lejos = 0;
      // el sueño del R-7: andar cerca lo inquieta y correr lo despierta; agachado no te oye
      if (dormido()) { const d = J.pos.distanceTo(R.P), g = J.ruido > 5 && d < 8 ? .8 : J.ruido > 2 && d < 3.6 ? .45 : -.25, a = sueno; sueno = Math.max(0, sueno + g * dt); if (a < .5 && sueno >= .5) { SO.son('m_cadena', { v: .35, p: R.pecho() }); if (T.una('ojo')) T.di([['MIKE', 'Chsss.', 1.2]], null, true); } if (sueno >= 1) { sueno = 0; despierta(); } }
      // con los planos en la mano suena el móvil: o lo cuelgas, o lo oye todo el mundo
      if (tel > 0 && tel < 100 && !document.querySelector('#encima:not([hidden])')) { if (tel === 4 && T.una('llama')) aviso('John · llamando', 3); tel -= dt; if ((tSon -= dt) <= 0) { tSon = 1.1; SO.pitido?.(1320, 1320, .16, .09); SO.pitido?.(1100, 1100, .16, .09, 'sine', .2); } if (tel <= 0) { tel = 200; J.ruido = 14; if (despierta()) T.di(LAB.despierta, null, true); } }
      if (planos && tel >= 100 && !acabado && (!R.vivo || dormido()) && !T.hablando) {
        if (!R.vivo && !fin) fin = 'apagon'; if (T.una('sal')) { T.di(LAB.sal); return; } if (dormido() && J.pos.z < 2.5) { T.meta('Ya los tienes. Sal por donde has entrado, sin despertarlo'); return; }
        acabado = true; T.apunta('r7', R.vivo ? 'dormido' : 'apagado'); T.acaba(); G.final = fin || 'dormido';
      }
    }
  };
}
