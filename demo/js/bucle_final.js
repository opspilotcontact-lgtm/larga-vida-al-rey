// El final de la historia (cap. 8, 8.6 y 8.8): el mismo laboratorio del prólogo, y esta vez se entiende. Solo se carga con ?bucle=final. El motor (correr, caer, pizarra, luz) es el de bucle.js
import * as THREE from 'three';
import { estilo, di, callaSub, cartel, dilema, creditos, recuerda, final, acabada, luegoMenu } from './cierre.js';
import { crearMusica } from './musica.js';
import { op } from './partida.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, am = THREE.MathUtils.damp, $ = s => document.querySelector(s);

export function crear(K) {
  const { G, Z, H, T, O, F, SO, E, OJO, OJOS, mira, luz, per, lamas, candado, cable, nivel, memoria, guardar, corte, caida, fase, cruza, anota, libre, aprender, escribe, alaPizarra, aparta, pregunta, gesto, cabeza, nuca, llega, haciaTi, cara, cambia, titulo, dar, romperPersiana, PIZ, META } = K;
  const R = recuerda(), antes = JSON.parse(JSON.stringify(memoria)); let mus = null, luces = null, marcas = null; estilo(); document.head.insertAdjacentHTML('beforeend', `<style>#mira{transition:transform .9s}#mira.baja{transform:translateY(34vh);opacity:0!important}#mira.ocho{transform:scale(2.5)}#mira.ocho>:not(.l):not(text){opacity:0}#mira .l{transition:fill .5s,opacity .4s}#mira .l.late{animation:late .8s infinite alternate}#mira .l.ida{fill:#5fe4ee;opacity:.85;filter:drop-shadow(0 0 5px #35c8d6)}@keyframes late{to{opacity:.35}}</style>`);
  const musica = () => { if (mus || !SO.ctx()) return mus; const c = SO.ctx(), g = c.createGain(); g.gain.value = op.musica; g.connect(SO.bus()); mus = crearMusica(c, g); mus.preparar('luces').catch(() => {}); return mus; };
  const dt = () => Z.dt, dist = () => Math.hypot(OJO.x - H.pos.x, OJO.z - H.pos.z), pulsa = () => !!(E.mano.disparar || E.mano.usar), algo = () => Object.values(E.nuevo).some(Boolean);
  const dice = function* (id, quien, t, mas = .3) { const s = di(id, quien, t); yield s; callaSub(); yield mas; }, ve = function* (ruta, modo = 'anda') { const f = llega(); H.rumbo = null; H.mira = H.ik = null; H.ir(ruta, modo, f.fin); let t = 0; yield () => f.ok() || Z.cayo || (t += Z.dt) > 9; };
  const tac = () => SO.son('m_tuerca', { v: .16, r: 1.25, p: new V3(0, 2.7, -3.8) });

  // ---- cazar: dos carreras. La primera, por donde menos ha caído: se acuerda del prólogo
  function* cazar() {
    musica(); G.fase = 'cazar'; const h = libre(); for (let i = 0; i < 2; i++) { yield* corte(i ? .45 : 1.1); if (!i) cartel([['tiro', 'Disparar']], E); const r = yield* cruza(h, 'corre'); cartel(); if (r === 'cae') { anota(r); yield* caida(); } if (Z.sinDisparar > 20) return; }
  }
  // ---- hablar: la flecha del prólogo sigue debajo, mal borrada, y lo que contestaste también
  function* hablar() {
    G.fase = 'hablar'; per.k = per.meta = 1; let sombra = false; const vieja = () => { if (sombra || !antes.partidas) return; sombra = true; for (const q of T.flecha([[[1920, 520], [1700, 470], [1500, 520], [1310, 640]], [[1310, 640], [1360, 540]], [[1310, 640], [1425, 650]]])) for (let i = 1; i < q.length; i++) T.linea(q[i - 1].x, q[i - 1].y, q[i].x, q[i].y, 6, .13); };
    const escrita = antes.conoce && antes.conoce !== 'si' || antes.partidas && !antes.conoce; if (escrita) for (const q of T.trazos('Yo a ti sí.', 1390, 925, 72)) for (let i = 1; i < q.length; i++) T.linea(q[i - 1].x, q[i - 1].y, q[i].x, q[i].y, 4, .75);
    yield* fase(function* (n) { yield* alaPizarra(n); const g = escribe('porque', [['¿Por qué?', 1290, 440]], 142); let t = 0; for (let r = g.next(); !r.done; r = g.next()) { t += Z.dt; if (t > 1.1) vieja(); yield r.value; } yield* aparta(); yield* pregunta(6); });
    yield* fase(function* (n) {
      if (!n) { H.volver(-.12, PIZ + .22, haciaTi()); H.mira = cara(); yield .4; yield* ve([[-1.6, PIZ]]); } else H.volver(-1.6, PIZ, Math.PI); H.rumbo = Math.PI; yield .4; yield* escribe('conoces', [['¿Me', 1330, 330], ['conoces?', 1290, 590]], 140); yield* aparta();
      if (!Z.conoce) { cartel([['', '<b>Sí</b>: mira arriba y abajo'], ['', '<b>No</b>: mira a los lados']], E); Z.conoce = (yield* pregunta(12)) || 'nada'; cartel(); } G.conoce = Z.conoce; const si = Z.conoce === 'si'; yield* cabeza(si);
      if (si && escrita && !Z.tachada) { yield* ve([[-1.45, PIZ]]); H.rumbo = Math.PI; yield .3; Z.tachada = true; for (let x = 1385; x < 1730; x += 13) { H.ik = { p: T.mundo(x, 972), dedo: .1 }; T.linea(x, 975 - (x - 1385) * .02, x + 13, 975 - (x - 1372) * .02, 7); SO.ruido(.03, 3400, .04, 1.6, .25); yield .02; } H.ik = null; yield* aparta(); }
      else if (!si) { yield* ve([[-1.6, PIZ]]); H.rumbo = Math.PI; yield .3; yield* escribe('yosi', [['Yo a ti', 1330, 360], ['sí.', 1450, 600]], 150); yield* aparta(); } yield 1.2;
    });
  }
  // ---- ayudar: señala y se aparta. Si no disparas, a los 35 s lo hace él con las manos, y nadie se queda atascado
  const SITIO = { candado: [-2.05, -1.25], cable: [.55, -3.36], persiana: [3.9, -.1] };
  const quitar = { candado() { candado.roto = { v: new V3(.3, .6, .9), w: new V3(8, 5, 11) }; SO.son('m_yunque', { v: .5, p: candado.position }); }, cable() { cable.roto = true; cable.entero.visible = false; cable.a.visible = cable.b.visible = true; F.chispas(cable.p, new V3(0, 0, 1), 40, 1.1, 0x9fd0ff); SO.son('chispas1', { v: .8, p: cable.p }); }, persiana() { romperPersiana(new V3(4.9, 2.1, 1.1)); } };
  function* pide(que, p, x, z) {
    yield* ve([[x, z]]); H.rumbo = haciaTi(); H.mira = cara(); yield .6; H.mano('indice'); H.rumbo = Math.atan2(p.x - x, p.z - z) * .5 + haciaTi() * .5; H.mira = p; H.ik = { p, dedo: .17 }; Z.senal = que; Z.da = null; let t = 0; while (Z.da !== que && t < 35) { t += Z.dt; const u = t % 5; H.mira = u > 3.2 && u < 4.5 ? cara() : p; if (t > 5) cartel([['tiro', 'Dispara a lo que señala']], E); yield 0; } cartel(); const solo = Z.da !== que; Z.senal = null; H.ik = null; H.mano('suelta');
    if (solo) { yield* ve([SITIO[que]]); H.rumbo = Math.atan2(p.x - H.pos.x, p.z - H.pos.z); H.ik = { p, dedo: .06 }; yield .9; quitar[que](); H.ik = null; } yield .6;
  }
  function* ayudar() {
    G.fase = 'ayudar'; yield* fase(function* () {
      H.volver(-.12, PIZ + .22, haciaTi()); H.mira = cara(); yield .6;
      if (!candado.roto) { yield* pide('candado', candado.position.clone(), -1.15, -2.35); SO.son('m_presion', { v: .6, p: new V3(-2.9, 1, -1.6), r: .7 }); for (let i = 0; i < 5; i++) F.humo(new V3(-2.75 + (i - 2) * .12, .1, -1.3), new V3((i - 2) * .2, 0, .8), { k: 2, tam: .1, crece: 1.5, op: .055, c: 0xcfd8dc, vida: 2.6, vel: .6 }); }
      if (!cable.roto) yield* pide('cable', cable.p.clone(), -.15, -3.15); cambia('sinrojo', 12); nivel.zum = 0; SO.son('retumbo', { v: .5, r: .6 }); yield .6;
      if (!per.rota) yield* pide('persiana', new V3(4.9, 2.1, 1.1), 2.0, -2.5); cambia('luna', 2.2); yield 1.5;
      yield* ve([[3.5, -1.0], [4.1, .55]]); H.rumbo = haciaTi(); H.mira = cara(); di(null, 'EL HOMBRE', '(respira)'); yield 1.6; H.mira = null; H.ik = nuca(); yield 2; if (Z.cayo) return; callaSub(); yield .5; Z.bloqueo = true; yield* dice('c8_dave_601', 'DAVE', '…Mike.', .5); H.ik = null; H.mira = cara(); di(null, 'MIKE', '(se queda quieto)'); yield 3; callaSub(); Z.bloqueo = false;
    });
  }
  // ---- saber: la misma sala cinco minutos antes, encendida. Miras desde el robot
  function* saber() {
    G.fase = 'saber'; callaSub(); cartel(); yield* corte(.9); Z.bloqueo = true; mira.classList.add('sin'); per.k = per.meta = 0; per.rota = false; cable.entero.visible = true; cable.a.visible = cable.b.visible = false; candado.visible = false; luz.vel = 40; cambia('casa', 40); nivel.zum = 0; nivel.casa = 1; T.listo(); O.limpiar(); O.B[1].o.visible = false; marcas = H.uM.value.map(v => v.clone()); H.limpiar(); Z.negroMeta = 0;
    const INT = new V3(.7, 1.5, -3.86); H.volver(-.9, -3.05, Math.PI); H.rumbo = Math.PI + .35; H.mira = new V3(-1.9, 1.7, -3.95); OJOS.yaw = OJOS.pitch = 0; tac(); yield 1; tac(); yield 1;
    yield* dice('c8_robot_602', 'ROBOT', '¿Dave ha traído la cena?'); H.mira = cara(); H.rumbo = haciaTi() - .5; yield .7; yield* dice('c8_mike_603', 'MIKE', 'Eso… eso lo he dicho yo.'); yield* dice('c8_robot_604', 'ROBOT', 'No. Lo he dicho yo.'); H.ik = nuca(); yield* dice('c8_mike_605', 'MIKE', 'Vale. Vale, a ver. ¿Cómo se llama tu hermano?'); H.ik = null; yield* dice('c8_robot_606', 'ROBOT', '¿Por qué me lo preguntas así?'); yield* dice('c8_mike_607', 'MIKE', '¿Así cómo?'); nivel.casa = .4; yield* dice('c8_robot_608', 'ROBOT', 'Como a los otros.', .7);
    H.mira = INT; tac(); yield 1.5; H.mira = cara(); yield* dice('c8_robot_609', 'ROBOT', 'Mike. ¿Qué haces?'); H.mira = INT; yield* dice('c8_mike_610', 'MIKE', 'Nada. Es un segundo.'); nivel.casa = 0; yield* dice('c8_robot_611', 'ROBOT', 'Eso es lo que decimos.', .1);
    // corre. Puedes disparar a lo que quieras, y suena igual
    Z.bloqueo = false; Z.cayo = false; dar(); const f = llega(); H.mira = H.rumbo = null; H.ir([[-.2, -3.0], META], 'corre', f.fin); let t = 0; yield () => (t += Z.dt) > 1.05 || Z.cayo; Z.bloqueo = true; SO.son('explosion', { v: .4, r: .6 }); SO.son('retumbo', { v: 1, r: .6 }); SO.son('kick1', { v: 1, r: .5 }); Z.negroMeta = Z.negro = 1; H.ik = null; yield .9; titulo('3:12', true); yield 1.6; titulo('', false); yield .5;
  }
  // ---- decidir: disparar, bajar el arma, o ninguna de las dos
  function* decidir() {
    G.fase = 'decidir'; G.final = null; musica(); Z.ojo = 1; Z.luces = 0; Z.empuje = 0; mira.classList.remove('baja', 'ocho'); marcas ||= H.uM.value.map(v => v.clone()); const zn = { ...antes.zonas }; for (const k in R.zonas) zn[k] = (zn[k] || 0) + R.zonas[k]; const malo = (zn.brazo || 0) > (zn.pierna || 0) ? 'brazo' : 'pierna'; G.malo = malo;
    candado.visible = true; if (candado.roto) candado.position.set(.75, .03, -3.3); per.rota = true; per.L.forEach((l, i) => { l.fin = true; l.p.set(4.3 + (i % 7) * .09, .03 + i * .004, 1.2 + (i % 5 - 2) * .06); l.q.setFromEuler(new THREE.Euler(0, (i % 5 - 2) * .06, Math.PI / 2)); }); cable.entero.visible = false; cable.a.visible = cable.b.visible = true; H.uM.value.forEach((v, i) => v.copy(marcas[i])); H.volver(-.1, -2.2, 0); H.yaw = haciaTi(); H.tumbar(malo); const s = H.suelo; s.k = 0; s.meta = 0; H.mira = cara(); OJOS.yaw = .08; OJOS.pitch = -.2; luz.c.setRGB(0, 0, 0); cambia('golpe', .8); nivel.pena = 1; Z.negroMeta = 0; Z.velNegro = 1.2; Z.bloqueo = false; Z.cayo = false; dar(); yield 2.2; s.meta = 1;
    di('c8_mike_612', 'MIKE', 'Perdona. Ya voy. Ya voy.'); let veces = 0, quieto = 0, t = 0, tSub = 3.2, baja = false;
    for (;;) {
      t += Z.dt; quieto += Z.dt; if (tSub > 0 && (tSub -= Z.dt) <= 0) callaSub(); if (t > 3.5 && t < 40) cartel([['tiro', 'Disparar'], ['usar', 'Bajar el arma']], E); else cartel();
      if (Z.cayo) { Z.cayo = false; veces++; quieto = 0; callaSub(); T.palote(Math.min(90, ++Z.caidas)); s.meta = 0; s.plano = 1; if (veces >= 5) { cartel(); s.quieto = true; Z.bloqueo = true; yield 4; return yield* rey(); } yield 1.4 + veces * .3; Z.cayo = false; s.meta = 1; s.plano = 0; di('c8_mike_612', 'MIKE', 'Ya voy. Ya voy.'); tSub = 2.4; yield .4; }
      if (E.nuevo.usar || E.nuevo.agachar) { baja = true; break; } s.para = dist() < 2.5; H.yaw = am(H.yaw, haciaTi(), 1, Z.dt); if (quieto > 60) break; yield 0;
    }
    cartel(); callaSub(); if (!baja) return yield* noche();
    // bajas el arma: llega, se agarra a ti y sube
    G.baja = true; Z.bloqueo = true; mira.classList.add('baja'); SO.son('m_tuerca', { v: .35, r: .8 }); s.para = false; s.prisa = 1.7; for (let q = 0; q < 26 && dist() > 1.32; q += Z.dt) { H.yaw = am(H.yaw, haciaTi(), 1, Z.dt); OJOS.pitch = am(OJOS.pitch, -.3, .5, Z.dt); yield 0; }
    s.quieto = true; for (let q = 0; q < 2.4; q += Z.dt) { const k = C(q / 2.2, 0, 1); s.alza = k * k * (3 - 2 * k); if (dist() > .82) H.pos.addScaledVector(new V3(Math.sin(H.yaw), 0, Math.cos(H.yaw)), .24 * Z.dt); yield 0; } s.toca = new V3(OJO.x + .02, 1.36, OJO.z - .2); yield 1.4; SO.son('punch2', { v: .3, r: .5, corte: 500 }); yield* mano();
  }
  // ---- las ocho luces
  const LUCES = [
    { n: 'La broma', id: 'c8_mike_621', q: 'MIKE', t: '¿Y qué más dice?' },
    { n: 'El teléfono', q: '', t: '(un tono; otro)', son() { mus?.telefono().then(x => { this.x = x; if (this.ya) x?.colgar?.(); else setTimeout(() => x?.colgar?.(), 3400); }).catch(() => {}); }, ida() { this.ya = true; this.x?.colgar?.(); } },
    { n: 'La puerta', id: 'c8_sarah_623' + R.puerta, q: 'SARAH', t: { a: 'Ya sé que es tu hermano. Lo sabe todo el pueblo.', b: 'No me prometas cosas que dependen de tu hermano.', c: 'Claro. Las llaves. Siempre las llaves.' }[R.puerta], ida() { SO.son('m_cadena', { v: .5 }); } },
    { n: 'La persiana', id: 'c8_rafa_624', q: 'RAFA', t: { a: '¡Adentro tú también, hombre!', b: 'Cómo se va a ir.', c: '¡Vale!' }[R.rafa], son() { for (const en of [0, .3]) SO.son('golpeSeco', { v: .8, r: 1.1, en }); } },
    { n: 'A oscuras', id: 'c8_nuria_625', q: 'NURIA', t: '¿Has venido solo?', son() { SO.pitido(900, 1500, .07, .05, 'sine', .9); } },
    { n: 'La escotilla', id: 'c8_hank_626', q: 'HANK', t: 'Dile que la piedra fue idea mía.', ida() { SO.son('m_yunque', { v: .4, r: .8 }); } },
    { n: 'El dolor', q: '', t: '(un grito; es el tuyo)', son() { SO.son('m_desgarro', { v: .45, r: .6 }); } },
    { n: 'La cuneta', id: 'c8_otro_628', q: 'EL OTRO', t: 'Si te lo digo se lo dices tú.', ida() { nivel.zum = nivel.amb = 0; } }
  ];
  function* mano() {
    G.final = 'mano'; yield* dice('c8_mike_613', 'MIKE', '¿Quién eres?', 0); const v = yield* dilema('Dave.', antes.partidas && !['si', 'no'].includes(antes.conoce) || Z.conoce === 'nada' ? 'No lo sé.' : '', () => OJOS.yaw, dt, 8); if (v) yield* dice(null, 'DAVE', v === 'i' ? 'Dave.' : 'No lo sé.'); final.pon({ quien: v === 'i' ? 'dave' : v ? 'nose' : 'callado' });
    if (antes.quieto || R.cero === 'quieto') yield* dice('c8_mike_614', 'MIKE', 'Tú el primer día no tiraste.'); const tel = { a: 'Lo cogiste. Y no supe qué decirte.', b: 'Llamé tres veces.', c: 'Llamé tres veces. No sonó, ¿verdad? Di que no sonó.' }[R.telefono]; if (tel) yield* dice('c8_mike_615' + R.telefono, 'MIKE', tel);
    mira.classList.remove('baja'); mira.classList.add('ocho'); const l = [...mira.querySelectorAll('.l')], guardadas = []; const P = musica()?.momento('luces'); for (let i = 0; i < 8; i++) P?.voz(i, false, .1); mus?.intensidad(1); nivel.pena = 0; yield .8; OJOS.yaw0 = OJOS.yaw;
    for (let i = 0; i < 8; i++) {
      const Q = LUCES[i], e = l[i]; Q.ya = false; e.classList.add('on', 'late'); P?.voz(i, true, .4); Z.luces = (i + 1) / 8; E.temblar(.15, .3, 90); G.luz = i; const s = di(Q.id, Q.q, Q.t); Q.son?.(); const dura = Math.max(i ? 3.1 : 6.5, s + .7); let dentro = false;
      for (let t = 0; t < dura; t += Z.dt) { const on = pulsa(); if (on !== dentro) { dentro = on; e.classList.toggle('late', !on); if (on) SO.pitido(196, 196, .12, .04, 'sine'); } cartel([['', `<b>${Q.n}</b>`], ['tiro', 'Mantén: te la quedas'], ['', 'Suelta: se va']], E); yield 0; }
      guardadas.push(dentro ? 1 : 0); e.classList.remove('late'); G.luces = guardadas; if (dentro) { E.temblar(.4, .1, 120); SO.son('m_tuerca', { v: .3, r: .7 }); callaSub(); yield .35; } else { e.classList.add('ida'); P?.voz(i, false, .7); if (Q.q === 'RAFA') { $('#sub b').textContent = 'ALGUIEN'; yield .5; } $('#sub').classList.add('va'); Q.ida?.(); yield 1.1; callaSub(); }
    }
    cartel(); final.pon({ luces: guardadas }); yield .8; yield* dice('c8_mike_631', 'MIKE', '¿Sobraba yo?', 0); { const g = gesto(); for (let t = 0; t < 6 && !g.v; t += Z.dt) { g.paso(Z.dt); yield 0; } G.gestoMide = null; } yield* cabeza(true);
    di('c8_mike_632', 'MIKE', 'Sujeta.'); { let t = 0, h = 0; for (; t < 25; t += Z.dt) { const on = pulsa(); if (on) h += Z.dt; H.suelo.alza = 1 - C(h * .02 + t * .008, 0, .16); if (t > 2.2) callaSub(); if (h > .5 && !on || !h && t > 7) break; yield 0; } } callaSub();
    if (guardadas.every(Boolean)) return yield* rey(); tac(); SO.pitido(1200, 900, .05, .03, 'sine', .4); G.final = 'mano'; mus?.cerrar(3); Z.negroMeta = 1; Z.velNegro = 1.4; nivel.pena = nivel.amb = 0; yield 1.6; $('#final').innerHTML = '<div class="reloj">3:13</div>'; $('#final').classList.add('on'); acaba('mano'); yield 2.6; G.cerrado = true; if (!G.pruebas) location.href = 'index.html?lugar=calle&estado=c&cierre=1'; for (;;) yield 1;
  }
  const acaba = fin => { G.final = fin; final.pon({ fin, malo: G.malo }); memoria.partidas = (memoria.partidas || 0) + 1; guardar(); acabada(fin); };
  function* salida(clave) { $('#lamina').classList.remove('on'); yield* creditos(dt, algo, clave); mus?.cerrar(1); G.cerrado = true; if (!window.PARTIDA && !G.pruebas) luegoMenu(); for (;;) yield 1; }
  // ---- «Rey»: te sientas donde estaba él
  function* rey() {
    acaba('rey'); cartel(); callaSub(); Z.negroMeta = 1; Z.velNegro = 1; nivel.pena = nivel.zum = nivel.amb = 0; mus?.cerrar(2); yield 3; $('#mira').style.visibility = 'hidden'; const L = $('#lamina'); L.innerHTML = '<img src="assets/final/corona_trono.webp" alt=""><img src="assets/final/corona_mesa.webp" alt="">'; yield .6; L.classList.add('on'); L.children[0].classList.add('on'); mus?.momento('rey'); yield 4;
    yield* dice('c8_hank_801', R.hank ? 'HANK' : 'ALGUIEN', 'Dime qué hago.', 1.2); mus?.cerrar(.6); yield* dice('c8_dave_802', 'DAVE', 'Sentaos.', .2); SO.son('retumbo', { v: 1, r: .6 }); SO.son('m_derrumbe', { v: .5, r: .55 }); SO.son('m_yunque', { v: .7, r: .45 }); E.temblar(1, .3, 260); yield 2.6; const tel = mus?.telefono({ x: -14, y: 2, z: -30 }); yield 2.4; L.children[1].classList.add('on'); yield 3.6; SO.son('m_tuerca', { v: .2, r: 2.2 }); yield 1; yield* dice('c8_dave_803', 'DAVE', 'Se enfría.', 1.5); tel?.then(x => x?.colgar?.()); yield* salida('Rey');
  }
  // ---- «Una noche más»: se sienta. Y mañana, igual
  function* noche() {
    G.final = 'noche'; Z.bloqueo = true; cartel(); callaSub(); H.suelo.quieto = true; yield 1.2; Z.negroMeta = 1; Z.velNegro = 5; yield .9; mira.classList.add('baja'); H.volver(1.72, .72, Math.PI + .25); H.sentado = { alto: 0 }; H.mira = new V3(-1.4, 1.2, -3.6); Z.ojo = .55; cambia('golpe', 3); nivel.pena = .5; OJOS.yaw = -.28; OJOS.pitch = -.2; Z.negroMeta = 0; Z.velNegro = 2.5; yield 2.6;
    yield* dice('c8_mike_821', 'MIKE', '¿Te quedas?', 0); { const g = gesto(); for (let t = 0; t < 7 && !g.v; t += Z.dt) { g.paso(Z.dt); yield 0; } G.gestoMide = null; } yield .8; yield* dice('c8_mike_822', 'MIKE', 'Un rato, por lo menos.', .8); nivel.pena = 0; mus?.silbido(4, { x: 1.7, y: .9, z: .7 }); yield 3.6; acaba('noche'); titulo('3:12', true); Z.negroMeta = Z.negro = 1; yield 2.6;
    // rojo. No corre nadie: hay dos platos en la mesa y él ya está sentado
    yield* corte(.6); titulo('', false); Z.bloqueo = true; Z.tBala = 99; per.rota = false; per.k = per.meta = 0; cable.entero.visible = true; cable.a.visible = cable.b.visible = false; candado.roto = null; H.volver(2.3, .12, .12); H.sentado = { alto: .45 }; H.mira = cara(); OJOS.yaw = -.42; OJOS.pitch = -.16; Z.empuje = .3; yield 6.5; Z.negroMeta = 1; Z.velNegro = 1; nivel.zum = nivel.amb = 0; yield 2; Z.empuje = 0; yield* salida('Una noche más');
  }
  const fases = { cazar, aprender: function* () { if (Z.sinDisparar < 20) yield* aprender(); }, hablar, ayudar, saber, decidir, mano, rey, noche };
  function* partida() { $('#mira').style.visibility = ''; for (const k of ['cazar', 'aprender', 'hablar', 'ayudar', 'saber', 'decidir']) yield* fases[k](); }
  return { partida, fases };
}
