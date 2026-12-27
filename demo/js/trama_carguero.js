// El carguero dentro de la partida (guion 5.2 a 5.8): entrar por la compuerta o por el conducto, leer etiquetas, Lena, la lista, y Hank.
// La lista la pasa un Farolero de punta a punta del pasillo. Se le engaña colgándote de un gancho libre, agachándote detrás de la fila de los lados o soltando una fila con la palanca.
import * as THREE from 'three';
import { explorar } from './explora.js';
import { dirige } from './trama.js';
import { CARGUERO as D, NOMBRES, PISTAS_MUERTE } from './trama_datos.js';
import { dif } from './partida.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, am = THREE.MathUtils.damp;
const TAG = { pilar: [1.55, -5], luismari: [-1.55, -5], encarna: [1.55, -5.95], gasolinera: [-1.55, -5.95], rafael: [1.55, -6.9], julian: [1.55, -7.85], paqui: [-1.55, -7.85], merche: [1.55, -8.8] }, GANCHO = [[-1.0, -6.9], [-1.0, -8.8], [-1.0, -11.65]];
export function mision({ G, J, E, cam, SO, aviso, mov, info, scene, alta, P, luz }) {
  const T = G.trama = dirige('carguero', { G }), leidas = new Set(T.apunta('nombres', [])); let est = 'entra', al = 0, paz = 0, F = null, negro = 1, corte = null, cuelga = -1, tL = 0, ida = 0, rueda = 0, pillado = 0, abierta = false, visto = false, kP = 0, alza = 0, tFila = -1; T.apunta('etiqueta', false);
  const cierre = { min: [-.75, 0, -30.25], max: [.75, 2.6, -29.95] }; J.cols = [...J.cols, cierre]; const hoja0 = mov.puerta_esclusa, x0 = hoja0?.position.x ?? 1.62; if (hoja0) { hoja0.position.x = 0; hoja0.updateMatrixWorld(true); }
  const luzF = new THREE.PointLight(0xffc87a, 0, 13, 2); scene.add(luzF); const borde = document.createElement('div'); borde.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(255,120,30,.5) 100%)'; document.querySelector('#lienzo').after(borde);
  const cerca = (x, z, r) => Math.hypot(J.pos.x - x, J.pos.z - z) < r, fundido = (f, t = .9) => { corte = { t: 0, T: t, f }; J.v.set(0, 0, 0); }, meta = k => T.meta(D.metas[k], D.pistas[k]);
  const X = explorar({ lugar: 'carguero', J, E, cam, G, aviso, puntos: [
    { id: 'bandeja', p: [.52, .95, 9.62], radio: 1.8, que: 'Mirar la bandeja', da: { trapo: 1 } }, { id: 'estante', p: [-.75, 1.2, 5.3], radio: 1.7, que: 'Registrar el estante', seg: 1, roce: ['m_lata', { v: .15 }], da: { balas: Math.round(5 * dif().balas), pila: 1 } },
    { id: 'conducto', p: [-.98, .35, 7.4], radio: 1.6, fino: .8, que: 'Quitar la rejilla y meterte', seg: 1.4, roce: ['m_tuerca', { v: .25 }], veces: Infinity, si: () => est === 'entra' && P.estado.est === 'cerrada', hace: () => { T.di(D.conducto, null, true); fundido(() => { J.pos.set(-1.75, 0, -1.3); J.yaw = .5; est = 'entra'; }, 2); } },
    ...Object.entries(TAG).map(([id, [x, z]]) => ({ id: 'et_' + id, p: [x * .9, .85, z], radio: 1.6, fino: .84, que: 'Leer la etiqueta', veces: Infinity, si: () => !leidas.has(id) && est !== 'lista', hace: () => { leidas.add(id); T.apunta('nombres', [...leidas]); T.avanza(); T.di([['', NOMBRES[id][1], 2]]); const s = [...leidas].map(q => NOMBRES[q][0]).join(', '); bolsaSabe(s); if (leidas.size === 3) T.di(D.marta); } })),
    { id: 'mia', p: [-1.3, .8, -10.7], radio: 1.6, fino: .84, que: 'Leer la etiqueta', veces: Infinity, si: () => !T.sabe('etiqueta') && est === 'busca', hace: () => { T.apunta('etiqueta'); T.di([['', 'DAVE', 2], ...D.tuya], () => habla()); } },
    { id: 'chapa1', p: [-5.6, 1.1, -2.3], radio: 1.8, que: 'Registrar la mesa', seg: .9, da: { chapa: 2 }, roce: ['m_chapa', { v: .15 }] }, { id: 'jaula', p: [4.9, 1.1, -14.6], radio: 1.9, que: 'Registrar el palé', seg: 1, da: { balas: Math.round(6 * dif().balas), bujia: 1 }, roce: ['desenvainar', { v: .1, r: .6 }] }, { id: 'pales', p: [4.8, 1.1, -28.2], radio: 1.9, que: 'Registrar el palé', seg: 1, da: { balas: Math.round(6 * dif().balas), trapo: 1 }, roce: ['desenvainar', { v: .1, r: .6 }] }
  ] }); X.dice = (t, q) => (Array.isArray(t) ? t : [t]).forEach(s => T.di([[q || 'DAVE', s]])); const bolsaSabe = s => X.bolsa.sabe('nombres', 'Los de las etiquetas', s);
  // un ruido con la lista pasando: durante unos segundos esconderte no basta
  let oido = 0; X.alRuido = (p, m) => { if (est === 'lista' && F && Math.hypot(F.P.x - p.x, F.P.z - p.z) < m + 4) { oido = 3.5; SO.son('m_servo', { v: .4, p: F.P.clone() }); T.di([['LENA', 'Lo ha oído.', 1.6]], null, true); } };
  // ---- Lena: habla desde lo oscuro, detrás del gancho vacío
  const habla = () => { if (est !== 'busca') return; est = 'lena'; T.di(D.lena, () => X.elige({ ...D.lenaQue, sinSalir: true, ops: D.lenaQue.ops.map((texto, i) => ({ texto, hace() { T.apunta('lena', ['casco', 'nombre', 'vamos'][i]); T.di([...D.lenaR[i], ...(i ? D.lenaR[0] : []), ...D.donde], () => { T.apunta('casco', 'abajo'); lista(); }); } })) }), true); };
  const lista = () => { est = 'lista'; tL = 0; paz = 5; meta('lista'); for (let i = 0; i < 4; i++) setTimeout(() => { luz.poner(String(11 - i), 0); SO.son('m_tuerca', { v: .4, r: .7, p: new V3(0, 5, -26 + i * 2) }); }, i * 350); setTimeout(() => { for (let i = 0; i < 4; i++) luz.poner(String(11 - i), 1); }, 9000); if (F) { F.root.visible = true; F.P.set(0, 2.7, -28); F.ir(new V3(0, 2.6, -27), 1); } };
  const pasada = como => { if (est !== 'lista') return; T.apunta('lista', como); est = 'hank'; al = 0; if (cuelga >= 0) baja(); T.di([...(como === 'fila' ? D.conFila : D.salvado), ...D.hank.slice(0, 1)]); meta('hank'); if (F) F.ir(new V3(6.6, 2.9, -3), 1.4); }, baja = () => { cuelga = -1; SO.son('m_cadena', { v: .3 }); };
  const oculto = () => { if (cuelga >= 0) return 'gancho'; const x = Math.abs(J.pos.x); return J.agachado && x > 2.1 || J.pos.x < -3.4 && J.pos.z < -19.3 && x > 4.6 ? 'escondido' : null; };
  X.otros.push(() => {
    if (cuelga >= 0) { if (E.nuevo.usar) baja(); return { texto: 'Soltarte' }; } if (corte) return null;
    if (est === 'busca' && (T.sabe('etiqueta') ? !T.hablando : J.pos.z < -11.3) && cerca(-1.2, -11.65, 1.7) && Math.sin(J.yaw) > .3) { if (E.nuevo.usar) habla(); return { texto: 'Tirar del gancho vacío' }; }
    if (est === 'lista') { const i = GANCHO.findIndex(g => cerca(g[0], g[1], 1.25)); if (i >= 0) { if (E.nuevo.usar) { cuelga = i; SO.son('m_cadena', { v: .5 }); } return { texto: 'Colgarte del gancho' }; } }
    if (est === 'hank' && cerca(-5.4, -23.5, 2.2)) { if (E.nuevo.usar) decide(); return { texto: 'Agacharte con Hank' }; }
    if (J.pos.z < -28.4 && Math.abs(J.pos.x) < 1.6 && Math.cos(J.yaw) > .3 && !abierta) { if (est !== 'sal') { if (E.nuevo.usar) T.di([['JOHN', est === 'hank' ? 'Falta Hank.' : 'Sin saber dónde está el casco no nos vamos.', 2.2]], null, true); return { texto: 'Girar la rueda' }; } rueda = E.mano.usar ? rueda + (X.dt || 1 / 60) : Math.max(0, rueda - .02); if (Math.floor(rueda * 4) !== Math.floor((rueda - (X.dt || 1 / 60)) * 4) && E.mano.usar) SO.son('m_tuerca', { v: .3, p: new V3(-1.2, 1.1, -30) }); if (rueda > 1.8) { abierta = true; SO.son('m_plancha', { v: .6, p: new V3(0, 1, -30) }); T.di(D.esclusa, null, true); T.acaba(); } return { texto: 'Mantén: girar la rueda', k: C(rueda / 1.8, 0, 1) }; }
    return null;
  });
  const decide = () => { est = 'decide'; T.di(D.hank.slice(1), () => X.elige({ titulo: D.decide.titulo, texto: D.decide.texto, sinSalir: true, ops: D.decide.ops.map(([texto, detalle, v]) => ({ texto, detalle, hace() { T.apunta('hank', v); if (v === 'escotilla') SO.son('m_plancha', { v: .6, p: new V3(-6.5, 1, -26) }); else SO.son('desenvainar', { v: .3 }); T.di([...D.decideR[v], ...D.sal], null, true); est = 'sal'; meta('sal'); } })) }), true); };
  return {
    X, T, get negro() { return negro; }, get estado() { return { est, al, cuelga, abierta, pillado, leidas: leidas.size, oculto: oculto(), F: F && [F.P.x, F.P.z], corte: !!corte }; }, accion: () => corte || !G.jugando && !G.mando ? null : X.accion(),
    async alojados() { F = await G.alojar('farolero', { p: [6.6, 2.9, -3], yaw: 0, luz: 5, sombra: alta ? 512 : 0, alcance: 13 }).catch(e => { console.warn('sin Farolero', String(e).slice(0, 100)); return null; }); luzF.removeFromParent(); if (F) F.mira = null; },
    fila() { if (est === 'lista') tFila = 0; }, puerta() { T.di(D.puerta, null, true); },
    paso(dt, simular) {
      if (!simular) return; T.paso(dt); X.paso(dt, true); if (T.una('entra')) { meta('entra'); T.di(D.entra); }
      if (corte) { J.v.set(0, 0, 0); corte.t += dt; const k = corte.t / corte.T; negro = k < .5 ? C(1 - k * 3, 0, 1) : C((k - .6) * 2.5, 0, 1); if (k >= .5 && corte.f) { corte.f(); corte.f = null; } if (k >= 1) { corte = null; negro = 1; } return; }
      if (est === 'entra' && J.pos.z < -.6) { est = 'busca'; T.di(D.dentro); meta('busca'); }
      // colgado: los pies no tocan y no se anda
      alza = am(alza, cuelga >= 0 ? .42 : 0, 6, dt); if (cuelga >= 0) { const g = GANCHO[cuelga]; J.pos.x += (g[0] - J.pos.x) * Math.min(1, dt * 6); J.pos.z += (g[1] - J.pos.z) * Math.min(1, dt * 6); J.v.set(0, 0, 0); } cam.position.y += alza;
      // ---- la lista
      if (est === 'lista') {
        tL += dt; paz -= dt; oido -= dt; if (tFila >= 0 && (tFila += dt) > .8) { tFila = -1; F?.ir(new V3(1.2, 2.6, -21), 1.8); pasada('fila'); return; }
        if (F) { if (tL > 3 && !ida) { ida = 1; F.ir(new V3(0, 2.6, -2.5), 1.25); } const o = oculto(), d = Math.hypot(F.P.x - J.pos.x, F.P.z - J.pos.z), ve = (!o || cuelga < 0 && oido > 0) && paz < 0 && d < 7.5 && (Math.abs(J.pos.x) < 2.2 || d < 4); const a0 = al; al = C(al + (ve ? .75 / dif().aviso : -.5) * dt, 0, 1); if (ve && !visto) { visto = true; T.di(D.visto, null, true); } if (a0 < .4 && al >= .4) { SO.son('m_servo', { v: .4, p: F.P.clone() }); E.temblar(.3, .4, 140); }
          if (al >= 1 && ++pillado > dif().pilladas) { al = 0; paz = 99; } if (al >= 1) { al = 0; fundido(() => { ida = 0; tL = 0; paz = 6; J.pos.set(-.4, 0, -10); J.yaw = 1; F.P.set(0, 2.7, -28); F.ir(new V3(0, 2.6, -27), 1); T.di([['CAPATAZ', '¿Quién ha dejado esto en el suelo? Colgadlo.', 2.6], ['LENA', 'Cuélgate tú antes de que te cuelguen ellos.', 2.6]], () => T.muere('lista', PISTAS_MUERTE.lista), true); }, 2.2); }
          if (o && d < 3) kP = o; if (ida && F.P.z > Math.max(J.pos.z + 5, -4) && tL > 6) pasada(kP || 'escondido'); if (tL > 60) pasada(kP || 'escondido'); } else if (tL > 12) pasada('escondido');
      } borde.style.opacity = C(al, 0, 1) * .9;
      if (abierta && hoja0) { hoja0.position.x = am(hoja0.position.x, x0, 2.4, dt); hoja0.updateMatrixWorld(true); if (mov.rueda_esclusa) mov.rueda_esclusa.rotation.z += dt * 2 * Math.max(0, 1 - (hoja0.position.x / x0)); if (hoja0.position.x > x0 * .8) cierre.max[1] = 0; } if (abierta && !hoja0) cierre.max[1] = 0;
    }
  };
}
