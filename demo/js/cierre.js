// El cierre de la historia: lo que comparten el bucle final y la puerta de Dave (subtítulos, respuestas, créditos) y la calle al amanecer (index.html?lugar=calle&estado=c&cierre=1).
import { Entrada } from './entrada.js';
import { guardado, lee, pon, op } from './partida.js';
import { crearMusica } from './musica.js';
import * as SO from './sonido.js';
const $ = s => document.querySelector(s), C = (v, a, b) => Math.min(b, Math.max(a, v)), json = (k, d) => { try { return JSON.parse(lee(k, 'null')) || d; } catch { return d; } };

// ---------------------------------------------------------------- lo que se recuerda
/** Lo decidido en otros sitios. trama.js lo guarda en demo.trama; lo que falte se queda sin decir, y nunca se inventa */
export function recuerda() { const d = json('trama', {}).cosas || {}; return { hank: d.hank !== 'mano' && d.hank !== 'escotilla', cero: d.cero, puerta: d.puerta || 'a', telefono: d.telefono || null, rafa: d.persiana || 'c', otro: d.otro || null, zonas: d.zonas || {} }; }
export const final = { lee: () => json('final', {}), pon: o => pon('final', JSON.stringify({ ...json('final', {}), ...o })) };
/** El menú lee partida.fin: con «mano» y «rey» el reloj anda, y con «noche» sigue en las 3:12 */
export function acabada(fin) { const p = json('partida', {}); p.fin = fin; pon('partida', JSON.stringify(p)); guardado.acaba(); }

// ---------------------------------------------------------------- lo que se lee en pantalla
export function estilo() {
  if ($('#cartel')) return; document.head.insertAdjacentHTML('beforeend', `<style>
#sub b{font-weight:800;letter-spacing:.07em;margin-right:.35em;color:#f3cd80}#sub i{font-style:normal;transition:opacity 1.1s;opacity:1}#sub.va i{opacity:0}
#cartel{position:fixed;left:50%;bottom:5.5%;transform:translateX(-50%);display:flex;gap:1.1rem;align-items:center;justify-content:center;width:max-content;max-width:94vw;opacity:0;transition:opacity .35s;pointer-events:none;z-index:21;font-weight:600;text-shadow:0 1px 3px #000,0 0 12px #000}#cartel.on{opacity:1}#cartel kbd{font:800 .86em "Segoe UI",system-ui,sans-serif;color:#17120a;background:#f3cd80;border-radius:3px;padding:.16em .5em;margin-right:.45em;text-shadow:none}
.dilema{position:fixed;top:50%;width:30vw;font-size:1.35rem;font-weight:700;text-shadow:0 1px 3px #000,0 0 14px #000;opacity:0;transition:opacity .4s,color .2s;pointer-events:none;z-index:21;transform:translateY(-50%)}.dilema.on{opacity:.72}.dilema.va{opacity:1;color:#f3cd80}.dilema.i{right:calc(50% + 78px);text-align:right}.dilema.d{left:calc(50% + 78px)}
#lamina{position:fixed;inset:0;z-index:18;background:#000 center/cover;opacity:0;transition:opacity 1.6s;pointer-events:none}#lamina.on{opacity:1}#lamina img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.6s,transform 26s linear}#lamina img.on{opacity:1;transform:scale(1.12)}
#final{position:fixed;inset:0;z-index:40;background:#000;opacity:0;visibility:hidden;transition:opacity 1.2s,visibility 0s 1.2s;display:grid;place-items:center;text-align:center;overflow:hidden}#final.on{opacity:1;visibility:visible;transition:opacity 1.2s}#final.ya{transition:none}#final>*{grid-area:1/1;transition:opacity .9s}#final .reloj{font:900 clamp(3rem,11vw,8rem)/1 "Arial Black",Impact,sans-serif;color:var(--crema)}#final dl{margin:0;font-size:1rem;line-height:1.5}#final dt{color:#9c8a68;margin-top:.9em;font-size:.85em}#final dd{margin:0;font-weight:600}#final h2{margin:0;font:900 clamp(2rem,6vw,4.2rem)/1 "Arial Black",Impact,sans-serif;color:var(--crema)}
#sub{z-index:41}.tactil #cartel{bottom:auto;top:4%;font-size:.86rem;max-width:62vw}@media (max-height:480px){.dilema{font-size:1.02rem}#final dl{font-size:.8rem}#final dt{margin-top:.5em}}</style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="lamina"></div><div id="final"></div><div id="cartel" role="status"></div><div class="dilema i"></div><div class="dilema d"></div>');
}
export const ROT = { teclado: { tiro: 'Clic izq.', izq: 'Clic izq.', der: 'Clic der.', usar: 'E' }, tactil: { tiro: 'Tiro', izq: 'Lado izq.', der: 'Lado der.', usar: 'Bajar' }, ps: { tiro: 'R2', izq: 'L1', der: 'R1', usar: '✕' }, xbox: { tiro: 'RT', izq: 'LB', der: 'RB', usar: 'A' }, nintendo: { tiro: 'ZR', izq: 'L', der: 'R', usar: 'B' } };
/** cartel([['tiro', 'Disparar'], ...]) o cartel('texto'); sin nada, se quita */
export function cartel(L, E) { const e = $('#cartel'); if (!L) { e.classList.remove('on'); return; } const r = ROT[E?.tipo] || ROT.teclado, h = typeof L === 'string' ? L : L.map(([k, t]) => `<span>${k ? `<kbd>${r[k] || k}</kbd>` : ''}${t}</span>`).join(''); if (e.innerHTML !== h) e.innerHTML = h; e.classList.add('on'); }
export const callaSub = () => { const s = $('#sub'); s.style.opacity = 0; s.classList.remove('va'); }, seg = t => Math.max(1.7, .9 + t.length * .062);
/** Una frase: subtítulo siempre, y voz si algún día se graba con ese nombre en assets/voz/lista.json */
let grabadas = null; const lista = () => (grabadas ||= fetch('assets/voz/lista.json').then(r => r.json()).catch(() => ({})));
export function di(id, quien, t) { const s = $('#sub'); s.classList.remove('va'); s.innerHTML = quien ? `<b>${quien}</b><i>${t}</i>` : `<i>${t}</i>`; s.dataset.q = ''; s.style.opacity = 1; if (id) lista().then(async l => { const v = l[id]; if (!v || !SO.ctx() || !await SO.cargarVoz(id, 'assets/voz/' + v.f)) return; SO.hablar(id, SO.oido.p || { x: 0, y: 1.5, z: 0 }, { v: (v.v || 1) * op.voces, persona: 1 }); }); return seg(t); }

/** Dos respuestas a los lados. Se elige llevando la mirada hacia una y dejándola ahí; no moverla es callarse. gira(): cuánto se ha girado, + a la izquierda */
export function* dilema(izq, der, gira, dt, max = 9) {
  const a = $('.dilema.i'), b = $('.dilema.d'), g0 = gira(); let t = 0, k = 0, v = null; a.textContent = izq || ''; b.textContent = der || ''; a.classList.toggle('on', !!izq); b.classList.toggle('on', !!der);
  while (t < max) { const d = gira() - g0, w = d > .12 && izq ? 'i' : d < -.12 && der ? 'd' : null; if (w !== v) k = 0; v = w; a.classList.toggle('va', w === 'i'); b.classList.toggle('va', w === 'd'); t += dt(); if (w && (k += dt()) > .75) break; yield 0; }
  if (v) SO.pitido(520, 560, .1, .04, 'sine'); a.className = 'dilema i'; b.className = 'dilema d'; return t < max ? v : null;
}
export const luegoMenu = () => { location.href = 'menu.html'; };
/** Los créditos: sin nombres de nadie. pasa(): si se ha pulsado algo */
export function* creditos(dt, pasa, clave = 'FIN') {
  const f = $('#final'), pon1 = h => { f.innerHTML = h; f.firstChild.style.opacity = 0; f.offsetWidth; f.firstChild.style.opacity = 1; }; let frases = []; import('./trama.js').then(m => { frases = m.recuerdos(3); }).catch(() => {}); f.classList.add('on'); yield 1.3;
  for (const [h, s] of [[`<div class="reloj">${clave}</div>`, 4], ['', 7], ['<h2>Larga vida al Rey</h2>', 4.5], ['<dl><dt>Modelos y texturas</dt><dd>Poly Haven</dd><dt>Sonido</dt><dd>Kenney · Freesound<br>The Free Firearm Sound Library</dd><dt>Movimiento</dt><dd>Mixamo</dd><dt>Motor</dt><dd>three.js · three-mesh-bvh</dd></dl>', 7], ['<dl><dt>Los demás nombres</dt><dd>están en el menú, en Créditos</dd></dl>', 3.5]]) { if (!h && !frases.length) continue; pon1(h || `<dl>${frases.map(x => `<dt></dt><dd>${x}</dd>`).join('')}</dl>`); for (let t = 0; t < s && !(t > 1 && pasa()); t += dt()) yield 0; f.firstChild.style.opacity = 0; yield .9; }
}

// ---------------------------------------------------------------- 8.7 · la puerta de Dave
const W = .44, H = 2.0, PUERTA = { x: 8.555, y: 1.19, z: 6.33 };      // el hueco que se abre, del marco hacia dentro
/** Lo que se ve por la rendija: luz de recibidor y una figura a contraluz. Nunca una cara */
function rendija(THREE) {
  const c = document.createElement('canvas'); c.width = 352; c.height = 1600; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t }), p = new THREE.Mesh(new THREE.PlaneGeometry(1, H), m); m.color.setScalar(.8); p.rotation.y = Math.PI; p.userData.sinAO = true; p.visible = false;
  const pinta = (nina, cadena) => { const g = x.createLinearGradient(0, 0, 0, 1600); g.addColorStop(0, '#c98a45'); g.addColorStop(.3, '#f6c98a'); g.addColorStop(.7, '#c5813f'); g.addColorStop(1, '#5b3418'); x.fillStyle = g; x.fillRect(0, 0, 352, 1600); x.fillStyle = '#2f4a2c'; x.fillRect(0, 1130, 352, 330); x.fillStyle = 'rgba(20,10,4,.35)'; x.fillRect(0, 1130, 352, 14);
    const cuerpo = L => { x.beginPath(); x.moveTo(...L[0]); for (const q of L.slice(1)) x.bezierCurveTo(...q); x.fill(); };
    x.fillStyle = 'rgba(60,30,12,.4)'; x.fillRect(300, 150, 12, 980); x.fillRect(0, 210, 352, 9); x.filter = 'blur(4px)'; x.fillStyle = '#120a06';
    x.beginPath(); x.ellipse(232, 338, 50, 70, 0, 0, 7); x.fill(); cuerpo([[180, 330], [172, 240, 292, 238, 288, 330], [292, 380, 290, 420, 276, 440], [262, 424, 268, 380, 262, 350], [220, 330, 200, 360, 200, 440], [178, 430, 178, 380, 180, 330]]);      // el pelo, recogido detrás de las orejas
    cuerpo([[208, 390], [210, 440, 208, 462, 186, 478], [120, 500, 78, 520, 66, 600], [50, 760, 74, 900, 70, 1000], [62, 1200, 60, 1400, 56, 1600], [140, 1600, 260, 1600, 320, 1600], [322, 1300, 318, 1120, 304, 980], [298, 880, 318, 700, 312, 590], [306, 520, 286, 492, 270, 476], [256, 462, 256, 440, 258, 390]]);
    cuerpo([[296, 540], [318, 590, 330, 640, 356, 650], [356, 668, 356, 676, 356, 690], [326, 694, 296, 680, 280, 640]]);      // el brazo, en el marco
    if (nina) { x.beginPath(); x.ellipse(312, 905, 42, 50, 0, 0, 7); x.fill(); cuerpo([[270, 890], [266, 830, 352, 826, 356, 890], [358, 960, 350, 1000, 352, 1010], [330, 980, 290, 985, 272, 1010], [262, 980, 268, 930, 270, 890]]); cuerpo([[290, 940], [292, 985, 250, 990, 244, 1050], [236, 1200, 236, 1400, 230, 1600], [280, 1600, 330, 1600, 356, 1600], [356, 1400, 356, 1200, 356, 1010], [340, 990, 334, 980, 334, 940]]); } x.filter = 'none';
    if (cadena) for (let i = 0; i < 9; i++) for (const [co, w, d] of [['#1c0f06', 8, 0], ['#8a6a3c', 3, -2]]) { x.strokeStyle = co; x.lineWidth = w; x.beginPath(); x.ellipse(218 + i * 17, 760 + Math.sin(i / 8 * Math.PI) * 26 + d, 11, i % 2 ? 3 : 8, 0, 0, 7); x.stroke(); } t.needsUpdate = true; };
  pinta(false, true); return { p, pinta, abre(k) { p.visible = k > .01; const w = Math.max(.002, W * k); p.scale.x = w; p.position.set(PUERTA.x + w / 2, PUERTA.y, PUERTA.z); t.repeat.x = k; t.offset.x = 1 - k; } };
}
const CAMINO = [[-5, 2.2], [2.6, 2.5], [5.4, 4.15], [8.6, 4.3], [8.85, 5.02]];
export async function calle() {
  estilo(); document.body.classList.add('jugando'); const f = $('#final'), F0 = final.lee(), R = recuerda(), luz = F0.luces || [1, 1, 1, 0, 0, 1, 0, 1], q = i => !!luz[i]; f.classList.add('on', 'ya'); f.innerHTML = '<div class="reloj">3:13</div>'; if (F0.fin) acabada(F0.fin);
  let G; for (;;) { G = window.DEMO; if (G?.listo) break; if (/No se ha podido/.test($('#entrar')?.textContent)) return luegoMenu(); await new Promise(r => setTimeout(r, 60)); }
  G.manual = true; G.jugando = false; const { THREE } = G, V3 = THREE.Vector3, E = new Entrada(); E.modo = 'manos'; G.E.alPausa = luegoMenu; const Rj = rendija(THREE); G.scene.add(Rj.p);
  let mus = null, sonando = false; const suena = async () => { if (sonando) return; sonando = true; await SO.iniciar({ sala: false }); const c = SO.ctx(); c.resume?.(); const g = c.createGain(); g.gain.value = op.musica; g.connect(SO.bus()); mus = crearMusica(c, g); mus.preparar('creditos').catch(() => {}); }; suena();
  addEventListener('pointerdown', () => { SO.ctx()?.resume?.(); });
  // ---- mirar y andar: la calle entera ya está; aquí solo se va por la acera hasta la puerta
  const pts = CAMINO.map(p => new V3(p[0], 0, p[1])), curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), LARGO = curva.getLength(), o = { s: 0, v: 0, yaw: 0, pitch: 0, paso: 0, t: 0, quieto: 0, mira: null, libre: true, andar: 0, zoom: 20, dt: 0 };
  const girar = (x, y) => { o.yaw = C(o.yaw - x * op.sens, -1.5, 1.5); o.pitch = C(o.pitch - y * op.sens, -.7, .6); }; addEventListener('mousemove', e => { if (e.pointerType !== 'touch') girar(C(e.movementX, -160, 160) * .002, C(e.movementY, -160, 160) * .002 * E.sy); });
  $('#lienzo').addEventListener('click', e => { try { $('#lienzo').requestPointerLock()?.catch?.(() => {}); } catch { /* sin captura */ } }); addEventListener('mousedown', e => E.boton(e.button, true)); addEventListener('mouseup', e => E.boton(e.button, false)); addEventListener('contextmenu', e => e.preventDefault());
  const dedo = { on: false, x: 0, y: 0, lado: null }; addEventListener('touchstart', e => { const t = e.touches[0]; E.tipo = 'tactil'; Object.assign(dedo, { on: true, x: t.clientX, y: t.clientY, lado: t.clientX < innerWidth / 2 ? 'izq' : 'der', nuevo: true }); }, { passive: true }); addEventListener('touchmove', e => { const t = e.touches[0]; girar((dedo.x - t.clientX) * -.004, (dedo.y - t.clientY) * -.004); dedo.x = t.clientX; dedo.y = t.clientY; }, { passive: true }); addEventListener('touchend', () => { dedo.on = false; });
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat) luegoMenu(); });
  const dt = () => o.dt, algo = () => dedo.nuevo || Object.values(E.nuevo).some(Boolean), dice = function* (...a) { const s = di(...a); yield s; callaSub(); yield .28; };

  function* calleEntera() {
    yield 1.2; f.classList.remove('ya'); f.classList.remove('on'); yield .8; const ev = [
      [.13, function* () { SO.son('m_plancha', { v: .5, r: .9, p: { x: -7, y: 1, z: -5.6 } }); for (const en of [.5, .8]) SO.son('golpeSeco', { v: .8, r: 1.1, p: { x: -7, y: 1, z: -5.6 }, en }); if (!q(3)) { yield* dice('c8_rafa_701', 'ALGUIEN', '¡Buenas!'); yield* dice('c8_dave_702', 'DAVE', '…Buenas.'); } }],
      [.4, function* () { if (!R.hank) return; SO.son('m_traqueteo', { v: .5, p: { x: 7, y: 1, z: -5 } }); if (q(5)) yield* dice('c8_hank_704', 'HANK', 'Dime qué hago.'); else yield* dice('c8_hank_703', 'ALGUIEN', '¡Eh! ¡El de la piedra!'); }],
      [.66, function* () { if (!q(4)) yield* dice('c8_nuria_705', 'ALGUIEN', '¿Vienes solo?'); }]];
    o.libre = true; let habla = null, esp = 0; while (o.s < LARGO - .02) { const k = o.s / LARGO; if (o.t > 2.5 && o.s < 1.2) cartel(E.tipo === 'tactil' ? 'Mantén el dedo para andar' : [[E.tipo === 'teclado' ? 'W' : '↑', 'Andar']], E); else if (o.s >= 1.2) cartel(); if (!habla && ev.length && k > ev[0][0]) { habla = ev.shift()[1](); esp = 0; } if (habla && (esp -= o.dt) <= 0) { const r = habla.next(); if (r.done) habla = null; else esp = r.value; } yield 0; } while (habla) { const r = habla.next(); if (r.done) break; yield r.value; } cartel();
    // la puerta
    o.libre = false; o.mira = new V3(8.92, 1.5, 6.4); for (let t = 0; t < 14 && !E.nuevo.usar && !E.nuevo.izq && !E.nuevo.der && !dedo.nuevo; t += o.dt) { cartel([[E.tipo === 'teclado' ? 'E' : E.tipo === 'tactil' ? 'Toca' : ROT[E.tipo]?.usar || 'E', 'Llamar']], E); yield 0; } cartel(); for (const en of [0, .26]) SO.son('golpeSeco', { v: .8, r: 1.25, p: PUERTA, en }); yield 2.2;
    SO.son('m_cadena', { v: .6, p: PUERTA }); yield .7; SO.son('m_chirrido', { v: .22, r: 1.5, p: PUERTA }); o.mira = new V3(8.66, 1.52, 6.33); o.zoom = 25; for (let t = 0; t < 1.3; t += o.dt) { Rj.abre(.36 * C(t / 1.2, 0, 1)); yield 0; } yield .8;
    yield* dice('c8_sarah_711', 'SARAH', 'Han parado.'); yield* dice('c8_dave_712', 'DAVE', 'Sí.'); yield* dice('c8_sarah_713', 'SARAH', '¿Has sido tú?'); yield* dice('c8_dave_714', 'DAVE', 'No lo sé. Alguien.');
    if (R.otro === 'b') { yield* dice('c8_sarah_715', 'SARAH', 'En el bar dicen que sois dos.'); if (q(7)) yield* dice('c8_dave_716a', 'DAVE', 'Sí. Él también quería venir.'); else yield* dice('c8_dave_716b', 'DAVE', '¿Dos qué?'); }
    Rj.pinta(true, true); yield .4; yield* dice('c8_lucia_717', 'LUCÍA', 'Mamá, me está mirando una oreja.'); yield* dice('c8_dave_718', 'DAVE', 'Es que no te veo bien.'); yield* dice('c8_lucia_719', 'LUCÍA', 'Es esta. Ahora sí.'); yield* dice('c8_sarah_720', 'SARAH', 'Lucía. Dentro.'); Rj.pinta(false, true); yield .5;
    yield* dice(null, 'SARAH', 'Te voy a preguntar una cosa y no quiero que me la adornes.'); di(null, 'SARAH', 'Esa noche. En esta puerta. ¿Qué me dijiste?'); yield 1.6; const gira = () => o.yaw; o.yaw = o.pitch = 0;
    if (q(2)) { const F = { a: 'Es mi hermano. Tengo que ir.', b: 'Vuelvo antes de que amanezca. Te lo prometo.', c: '' }[R.puerta] ?? ''; const v = yield* dilema(F, '(callarte)', gira, dt); callaSub(); if (v === 'i') { yield* dice('c8_dave_721' + R.puerta, 'DAVE', F); yield 1; yield* dice('c8_sarah_722', 'SARAH', 'Sí. Eso fue. Igual. Igual que un contestador.'); } else { yield 1; yield* dice('c8_sarah_725', 'SARAH', 'Eso también lo hacía.'); } }
    else { const v = yield* dilema('No lo sé.', 'Cuéntamelo tú.', gira, dt); callaSub(); if (v) { yield* dice(v === 'i' ? 'c8_dave_723a' : 'c8_dave_723b', 'DAVE', v === 'i' ? 'No lo sé.' : 'Cuéntamelo tú.'); yield* dice('c8_sarah_724', 'SARAH', 'Dave habría dicho cualquier cosa antes que eso.'); } else { yield 1; yield* dice('c8_sarah_725', 'SARAH', 'Eso también lo hacía.'); } }
    SO.son('m_cadena', { v: .6, p: PUERTA }); Rj.pinta(false, false); for (let t = 0; t < 1.6; t += o.dt) { Rj.abre(.36 + .5 * C(t / 1.5, 0, 1)); yield 0; } yield .8;
    const tel = await_(mus?.telefono({ x: 8.8, y: 1.1, z: 8.5 })); yield 4.5; yield* dice('c8_lucia_726', 'LUCÍA', '¡El teléfono!'); yield 1.4; o.mira = new V3(8.72, 1.38, 6.33); yield* dice('c8_sarah_727', 'SARAH', 'Cógelo tú.');
    let mano = null; for (let t = 0; t < 12 && !mano; t += o.dt) { cartel([['izq', 'Mano izquierda'], ['der', 'Mano derecha']], E); if (E.nuevo.izq || dedo.nuevo && dedo.lado === 'izq') mano = 'izq'; else if (E.nuevo.der || dedo.nuevo && dedo.lado === 'der') mano = 'der'; yield 0; } cartel(); final.pon({ mano });
    if (mano) { o.mira = new V3(mano === 'izq' ? 8.8 : 8.66, 1.3, 6.33); o.zoom = 46; SO.son('m_tuerca', { v: .16, r: 1.4 }); yield 1.7; f.classList.add('on', 'ya'); f.innerHTML = '<p></p>'; tel.fin(); SO.ruido(.9, 700, .07, .8, .2); yield 2.4; mus?.momento('creditos'); }
    else { f.classList.add('on'); f.innerHTML = '<p></p>'; yield 2; mus?.momento('creditos'); setTimeout(() => tel.fin(), 9000); }
    yield* creditos(dt, algo); mus?.cerrar(1); G.cerrado = true; yield 1; luegoMenu();
  }
  const await_ = p => { let x = null, ya = false; Promise.resolve(p).then(v => { x = v; if (ya) x?.colgar?.(); }).catch(() => {}); return { fin() { ya = true; x?.colgar?.(); } }; };
  const hilo = calleEntera(); let esp = 0, fin = false; const P = new V3(), T = new V3(), D = new V3(), M = new V3(), am = THREE.MathUtils.damp;
  const cuadro = d => {
    o.dt = d; o.t += d; E.leer(G.mando); if (E.mirar.x || E.mirar.y) girar(E.mirar.x * d * .8, E.mirar.y * d * .8); if (!fin && (esp -= d) <= 0) { const r = hilo.next(); if (r.done) fin = true; else esp = r.value || 0; } dedo.nuevo = false;
    const pide = o.libre ? Math.max(E.mover.y, dedo.on ? 1 : 0) : 0; o.quieto = pide > .1 ? 0 : o.quieto + d; o.v = am(o.v, (o.quieto > 9 && o.libre ? .75 : pide) * (E.mano.correr ? 2.3 : 1.55), 5, d); const a = o.s; o.s = Math.min(LARGO, o.s + o.v * d); o.paso += o.s - a; if (o.paso > .74) { o.paso = 0; SO.son('golpeSeco', { v: .3, r: .8, corte: 1400 }); SO.son('m_tuerca', { v: .05, r: .8 }); }      // si te quedas quieto, acaba andando solo
    curva.getPointAt(o.s / LARGO, P); curva.getTangentAt(Math.min(.995, o.s / LARGO), T); const sube = P.z > 3.9 ? .12 : 0; o.alto = am(o.alto ?? 0, sube, 6, d); P.y = 1.62 + o.alto + Math.sin(o.paso / .74 * Math.PI) * .02; D.copy(T).setY(-.02); if (o.s / LARGO > .8 || o.mira) { M.copy(o.mira || new V3(8.92, 1.5, 6.4)).sub(P).normalize(); D.lerp(M, o.k = am(o.k || 0, 1, 2.2, d)).normalize(); } o.ver ||= D.clone(); o.ver.lerp(D, 1 - Math.exp(-3.5 * d)).normalize(); o.lente = am(o.lente || 20, o.zoom, o.zoom > 40 ? .9 : 1.6, d);
    const lib = o.mira ? .35 : 1, yaw = Math.atan2(-o.ver.x, -o.ver.z) + o.yaw * lib, pit = Math.asin(C(o.ver.y, -1, 1)) + o.pitch * lib; T.set(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)).add(P); G.vista = { de: [P.x, -P.z, P.y], a: [T.x, -T.z, T.y], lente: o.lente }; G.cuadro(d, false);
  }; Object.assign(window.DEMO, { cierre: { o, cuadro, LARGO, E, Rj, dedo } });
  let prev = performance.now(); const vuelta = () => { requestAnimationFrame(vuelta); const a = performance.now(), d = Math.min(.05, (a - prev) / 1000); prev = a; if (!G.pruebas) cuadro(d); }; vuelta();
}
