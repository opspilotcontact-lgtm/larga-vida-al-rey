// El hilo de la partida: qué se quiere ahora, qué se dice, qué se ha conseguido y qué se ha decidido. Va de un sitio a otro en localStorage, clave «demo.trama», al lado de demo.partida.
//   import { sabe, apunta, recuerdos } from './trama.js';
//   sabe('hank')  lo decidido o conseguido (undefined si no ha pasado)      apunta('cero', 'quieto')  lo guarda      recuerdos(3)  hasta n frases ya escritas para el final
// Claves y valores:
//   cero      'quieto' | 'dispara'            otra vez: si el primer día no disparaste (la escribe quien lleva el bucle)
//   mike      'sujeto' | 'solo'               laboratorio: le sujetaste la mano hasta el final, o te fuiste
//   r7        'dormido' | 'apagado'           laboratorio: pasaste sin despertarlo, o lo paraste
//   aro, planos      true                     laboratorio: el aro de Mike y los planos del casco
//   paso      'fila' | 'corneta'              cuartel: cruzaste contado en la fila, o con los toques de Varela
//   varela, cuerda   true                     cuartel: hablaste con Varela; llevas su lanzacabos
//   asunFicha true                            cuartel: leíste su ficha · asun 'atada'  campo de rocas: la ataste a su roca
//   hankVuelve       true                     campo de rocas: lo trajiste a la nave
//   nombres   ['pilar', 'luismari', …]        carguero: etiquetas leídas (la lista, NOMBRES en trama_datos.js) · etiqueta true: viste la tuya
//   casco     'abajo'                         carguero: Lena te dijo dónde está
//   lista     'gancho' | 'escondido' | 'fila' carguero: cómo pasaste la lista
//   hank      'mano' | 'escotilla' | 'botella'  carguero: con la mano, muere contigo; con la escotilla, muere y se salvan Paqui y Merche; con la botella, vive
//   rey       lo que diga G.final al caer     La Corona
// Lo que no se ha jugado se rellena con MINIMO al entrar a un sitio. nueva() lo borra todo: la llama quien empiece partida.
//
// Dentro de un sitio: const T = dirige('cuartel', { G, sub? }); T.paso(dt) una vez por fotograma. T.meta(texto, pistas) · T.di(frases, alAcabar) · T.una('id') · T.hablando
import { bolsa } from './bolsa.js';
import { ORDEN, MINIMO, NOMBRES, RECUERDA, ESPACIO, CALLE, CORONA, DONDE, ALBARAN } from './trama_datos.js';
import { dif } from './partida.js';
const CLAVE = 'demo.trama', Q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search), vacia = () => ({ v: 1, cosas: {}, jugado: {} });
const lee = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE)); if (p?.v === 1) return { ...vacia(), ...p }; } catch { /* guardado roto: de cero */ } return vacia(); }, S = lee(), guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch { /* navegación privada */ } };
export const sabe = k => S.cosas[k], apunta = (k, v = true) => { S.cosas[k] = v; guarda(); return v; }, nueva = () => { S.cosas = {}; S.jugado = {}; guarda(); }, jugado = s => { S.jugado[s] = true; guarda(); };
/** al entrar a un sitio: lo de antes que no se ha jugado se da por conseguido */
export const minimo = sitio => { for (const s of ORDEN.slice(0, Math.max(0, ORDEN.indexOf(sitio)))) if (!S.jugado[s]) for (const [k, v] of Object.entries(MINIMO[s])) if (S.cosas[k] === undefined) S.cosas[k] = v; guarda(); };
export const recuerdos = (n = 3) => Object.entries(RECUERDA).map(([k, r]) => S.cosas[k] === undefined ? null : typeof r === 'string' ? r : r[S.cosas[k]]).filter(Boolean).slice(0, n);

const EST = `@font-face{font-family:Placa;src:url(assets/menu/placa-gruesa.woff2) format("woff2");font-weight:700}#meta{position:fixed;left:calc(22px + env(safe-area-inset-left));top:18px;max-width:min(24rem,40vw);z-index:61;font:700 clamp(.95rem,1.15vw,1.25rem)/1.2 Placa,"Segoe UI",sans-serif;letter-spacing:.04em;color:#f3cd80;text-shadow:0 1px 3px #000,0 0 12px #000;opacity:0;transform:translateX(-8px);transition:opacity .5s,transform .5s;pointer-events:auto;cursor:pointer}#meta small{display:block;margin-top:.25rem;font-size:.85em;color:#e9e2d0}#meta:before{content:"";display:block;width:2.2rem;height:2px;margin-bottom:.4rem;background:#a3170d}#meta:not(:empty){opacity:.55;transform:none;font-size:.85rem}#meta.on,.en-pausa #meta:not(:empty){opacity:1;font-size:clamp(.95rem,1.15vw,1.25rem)}#meta:empty{display:none}@media(prefers-reduced-motion:reduce){#meta{transition:none}}`;
const LISTOS = {}, MUERTES = {};
/* el albarán: la hoja de encargo de Dave, escrita a mano. Sale al empezar el sitio y se vuelve a ver con el botón de objetivo (docs/produccion/hilo.md §1) */
const EST_A = `#albaran{position:fixed;inset:0;z-index:62;display:flex;align-items:center;justify-content:center;background:rgba(6,5,3,.45);cursor:pointer}#albaran[hidden],.en-pausa #albaran{display:none}#albaran div{box-sizing:border-box;width:min(34rem,92vw);max-height:94vh;overflow:hidden;padding:clamp(20px,6vh,3rem) clamp(28px,5vw,3.2rem);color:#1d2440;background:url(assets/menu/papel.webp) center/100% 100%;filter:brightness(.9);font:400 clamp(15px,min(2.1vw,4.2vh),1.35rem)/1.35 "Segoe Print","Bradley Hand",Noteworthy,"Comic Sans MS",cursive;transform:rotate(-.6deg)}#albaran h2{margin:0 0 .4em;padding-bottom:.3em;border-bottom:2px solid #211711;font:700 1.05em/1.1 Placa,"Segoe UI",sans-serif;letter-spacing:.12em;color:#211711}#albaran b{display:block;margin-top:.45em;font:700 .72em/1.2 Placa,"Segoe UI",sans-serif;letter-spacing:.1em;color:#8d1a10}#albaran p{margin:0}#albaran i{display:block;margin-top:2.2em;text-align:right;font-style:normal;color:#55504a}#meta .enc{display:block;margin-bottom:.15rem;font-size:.8em;color:#e9e2d0}#meta.hecho .enc{text-decoration:line-through;opacity:.7}`;
export function dirige(sitio, { G = window.DEMO, sub = null, calla = null } = {}) {
  if (LISTOS[sitio]) return LISTOS[sitio]; minimo(sitio); const st = document.createElement('style'); st.textContent = EST + EST_A; document.head.append(st); const el = Object.assign(document.createElement('div'), { id: 'meta' }); el.setAttribute('role', 'status'); document.body.append(el); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pide = true; });
  const AL = ALBARAN[sitio] || null, enc = el.appendChild(Object.assign(document.createElement('span'), { className: 'enc' })), txt = el.appendChild(document.createTextNode('')), guia = el.appendChild(document.createElement('small')); let cerca = 1e9, mira = '';
  /** flecha y metros hacia el objetivo, respecto a donde miras */
  const hacia = () => { const J = G.J, q = meta === CORONA.metas.pelea ? G.rey && [G.rey.P.x, G.rey.P.z] : G.donde?.[meta] || DONDE[meta]; if (!J?.pos || !q) return null; const x = q[0] - J.pos.x, z = q[1] - J.pos.z, d = Math.hypot(x, z), a = Math.atan2(Math.sin(Math.atan2(-x, -z) - J.yaw), Math.cos(Math.atan2(-x, -z) - J.yaw)); return { d, t: d < 1.5 ? 'Es aquí' : '↑↖←↙↓↘→↗'[(Math.round(a / (Math.PI / 4)) + 8) % 8] + ' a ' + Math.round(d) + ' m' }; };
  let cola = [], act = null, t = 0, tVer = 0, meta = '', pistas = [], np = 0, tQuieto = 0, tSin = 0, pide = false, bt = false; const una = new Set(), $sub = document.querySelector('#sub');
  const pinta = f => { if (sub) { sub(f ? (f[0] ? f[0] + ': ' : '') + f[1] : '', f ? t + .3 : 0, f?.[0] === 'REY' || f?.[0] === 'ALTAVOZ' ? 'rey' : 'persona'); return; } if (!$sub) return; if (f) { $sub.textContent = (f[0] ? f[0] + ': ' : '') + f[1]; $sub.dataset.q = f[0] === 'REY' || f[0] === 'ALTAVOZ' ? 'rey' : ''; } $sub.style.opacity = f ? 1 : 0; };
  if (AL?.[0]) enc.textContent = 'Recoger: ' + AL[0];
  /* la hoja: se cierra sola a los cuatro segundos, o con cualquier tecla, botón o toque */
  let hoja = null, tHoja = 0, antes = true, visto = false; const guardaHoja = () => { if (hoja) hoja.hidden = true; };
  const sacaHoja = seg => { if (!AL) return; if (!hoja) { hoja = Object.assign(document.createElement('section'), { id: 'albaran' }); hoja.setAttribute('role', 'note'); const d = hoja.appendChild(document.createElement('div')), pon = (t, x) => d.appendChild(Object.assign(document.createElement(t), { textContent: x })); pon('h2', 'ALBARÁN'); if (AL[0]) for (const [k, v] of [['RECOGER', AL[0]], ['POR QUÉ', AL[1]], ['CON QUIÉN', AL[2]]]) { pon('b', k); pon('p', v); } else pon('i', 'Enseguida'); hoja.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); guardaHoja(); }); document.body.append(hoja); } hoja.hidden = false; tHoja = seg; antes = true; };
  /** en «Lo que sabes», la primera: el encargo y lo que toca ahora */
  const apuntaHoja = () => { const s = bolsa.estado.saber; for (const id of ['meta', 'albaran']) { const i = s.findIndex(q => q.id === id); if (i >= 0) s.splice(i, 1); } if (AL?.[0]) bolsa.sabe('albaran', 'Recoger: ' + AL[0], `${AL[1]}.\nCon quién: ${AL[2]}.\nAhora: ${meta}`); else if (meta) bolsa.sabe('meta', 'Ahora', meta); };
  addEventListener('keydown', e => { if (hoja && !hoja.hidden && e.code !== 'KeyH' && !e.repeat) guardaHoja(); });
  const T = window.TRAMA = LISTOS[sitio] = {
    get destino() { return meta === CORONA.metas.pelea ? null : G.donde?.[meta] || DONDE[meta] || null; },
    sitio, sabe, apunta, get hablando() { return !!act || cola.length > 0; }, get texto() { return meta; }, get frase() { return act?.[1] || ''; },
    una: k => !una.has(k) && !!una.add(k),
    /** el objetivo, y las pistas que van llegando si pasa el rato: [[frases], [frases]] */
    meta(x, p = []) { if (x === meta) return; meta = x; txt.data = x; guia.textContent = ''; cerca = 1e9; tSin = 0; pistas = p; np = 0; tQuieto = 0; tVer = 7; if (x) apuntaHoja(); },
    /** frases una detrás de otra. urge: calla lo que hubiera */
    di(l, luego = null, urge = false) { if (urge) { cola = []; act = null; } cola.push(...l.map((f, i) => ({ f, luego: i === l.length - 1 ? luego : null }))); return T; },
    /** has vuelto de morir (o te han pillado) en `donde`: a la segunda, qué hacer; a la tercera, se ofrece bajar */
    muere(donde, pista) { const k = sitio + donde, n = MUERTES[k] = (MUERTES[k] || 0) + 1; if (n === 2 && pista) T.di([['', pista, 5.5]], null, true); if (n === 3) window.PARTIDA?.ofrece?.(); },
    calla() { cola = []; act = null; pinta(null); }, ver(s = 5) { tVer = s; }, avanza() { tQuieto = 0; tSin = 0; }, acaba() { jugado(sitio); el.classList.add('hecho'); tVer = 6; },
    paso(dt) {
      if (!visto) { visto = true; sacaHoja(4); }
      { const g = G.E?.g?.buttons, p = !!g && G.E.tipo !== 'teclado' && [...g].some(x => x.pressed); if (hoja && !hoja.hidden) { if (p && !antes || (tHoja -= dt) <= 0) { guardaHoja(); if (g?.[14]?.pressed) bt = true; } } antes = p; }
      if (calla?.()) return; if (act && (t -= dt) <= 0) { const f = act.luego; act = null; f?.(); } if (!act && cola.length) { const q = cola.shift(); act = q.f; act.luego = q.luego; t = q.f[2] || 1.1 + q.f[1].length * .058; pinta(q.f); } else if (!act && t <= 0 && t > -90) { t = -99; pinta(null); }
      // pedir el objetivo: H, cruceta a la izquierda, la hoja de lo que llevas o la pausa
      const b = !!G.E?.g?.buttons?.[14]?.pressed && G.E.tipo !== 'teclado'; if (b && !bt) pide = true; bt = b; if (pide) { pide = false; tVer = 6; mira = 'ya'; if (hoja && !hoja.hidden) guardaHoja(); else sacaHoja(12); } tVer -= dt; el.classList.toggle('on', tVer > 0);
      // 40 s sin acercarte (o si lo pides): hacia dónde. Acercarse dos metros cuenta como avanzar
      { const h = meta && hacia(); if (h) { if (h.d < cerca - 2) { cerca = h.d; tSin = 0; } else tSin += dt; if (mira === 'ya' && tVer <= 0) mira = ''; const ver = tSin > 40 || mira === 'ya', t2 = ver ? h.t : ''; if (guia.textContent !== t2) guia.textContent = t2; if (tSin > 40 && tSin - dt <= 40) tVer = 8; } else guia.textContent = ''; }
      if (!T.hablando && meta && (tQuieto += dt) > (np ? 40 : 28) && pistas.length) { T.di(pistas[np++ % pistas.length]); tQuieto = 0; tVer = 8; }
    }
  };
  addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat) pide = true; }); return T;
}

// ---- los sitios que llevan otros: aquí solo el objetivo y las frases, sin tocar sus archivos. Corre solo mientras se juega la partida
const AJENOS = {
  espacio(T, G) {      // el lanzacabos de Varela da diez metros más; las frases van por la cola de esa página
    const D = ESPACIO, di = l => l.forEach(f => G.dice(...f)); if (sabe('cuerda')) G.N.LARGO += 10; T.meta(D.metas.sal); let dicho = false;
    return () => {
      const m = G.memo, f = G.mis?.fase; if (!dicho && m.salto1) { dicho = true; di(sabe('cuerda') ? D.cuerda : D.sinCuerda); } if (f === 'volver' && T.una('v')) { T.meta(D.metas.vuelve); apunta('hankVuelve'); di(D.porque); } if (['fin', 'corte', 'amarre'].includes(f) && T.una('a')) T.meta(D.metas.amarra);
      if (m.hueco && T.una('h')) bolsa.da({ bujia: 1, balas: 4 }); if (m.asunAtada && T.una('as')) { apunta('asun', 'atada'); if (sabe('asunFicha')) di(D.asun); } if (G.amarre?.est === 'fin' && T.una('fin')) T.acaba();
    };
  },
  calle(T, G) { const q = G.info?.puntos_uso?.find(p => p.n === 'puerta de Sarah')?.pos; if (q) G.donde = { [CALLE.metas.casa]: [q[0], q[2]] }; T.meta(CALLE.metas.casa); T.di(CALLE.entra); return () => {}; },
  bucle(T) { T.meta(CORONA.metas.fin); return () => {}; },      // el epílogo: la misma frase con la que se cierra La Corona
  corona(T, G) {
    const { J } = G, L = [...(sabe('nombres') || [])]; let tn = 14; T.meta(CORONA.metas.sube); T.di(CORONA.pasillo);
    return dt => {
      if (J.pos.z < 14 && T.una('mesa')) T.di([...CORONA.mesa, ...(CORONA.mike[sabe('mike')] || CORONA.mike.sujeto)]);
      if (G.pelea?.fase && !G.final) { T.meta(CORONA.metas.pelea);      // cada nombre que leíste en el carguero lo para un momento
        if (J.vivo && G.rey && !T.hablando && (tn -= dt) <= 0 && L.length) { tn = 26; const n = NOMBRES[L.shift()]; if (!n) return; T.di([...(T.una('lista') ? CORONA.nombre : []), ['RAFA', n[2], 2.2]], () => { const r = G.rey; r.aturde = Math.max(r.aturde || 0, 2.6); }); } }
      if (G.final && G.final !== 'caes' && T.una('fin')) { apunta('rey', G.final); T.acaba(); T.meta(CORONA.metas.fin); T.di(CORONA.vencido, null, true); }
    };
  }
};
{ const s = Q.get('sitio'), f = AJENOS[s]; if (f && typeof document !== 'undefined') { let T, paso, prev = 0; const v = a => { requestAnimationFrame(v); const dt = Math.min(.05, (a - prev) / 1000); prev = a; const G = window.DEMO; if (window.PARTIDA?.estado !== 'juego' || !G?.listo || G.manual) return; if (!T) { T = dirige(s, s === 'espacio' ? { G, sub: () => {} } : { G }); G.trama = T; paso = f(T, G); } T.paso(dt); paso(dt); if (window.PARTIDA.m?.fin) T.acaba(); }; requestAnimationFrame(v); } }
