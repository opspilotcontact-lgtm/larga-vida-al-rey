// Cómo se llega: el vídeo corto que se ve al abrir cada sitio mientras la página carga por detrás. Los graba tools/demo/pasos.mjs.
// Nunca bloquea: si el vídeo falta, falla o tarda, se quita y queda el corte de siempre. Al acabar se suelta y su último fotograma aguanta de fondo.
const RUTA = 'assets/pasos/';
/** subs: [de, a, quién, qué], en segundos. Las frases son del guion */
export const PASOS = {
  espacio: { subs: [[.3, 2.2, 'VARELA', 'Os toca silencio. Son veinte segundos.'], [2.5, 3.3, 'DAVE', '¡Agárrate!'], [3.4, 5.2, 'HANK', '¿A esto? ¿Cuánto aguanta?'], [7.6, 9, 'HANK', '¿Hemos llegado o se ha parado?'], [9.2, 11, 'JOHN', 'Las trae él. Para que no se vea desde abajo.'], [11.2, 12.2, 'JOHN', 'No ha cerrado.'], [12.3, 13.3, 'HANK', 'No. Voy yo.'], [13.5, 15.42, 'HANK', 'Es como la persiana. ¿Ves como no era na…']] },
  cuartel: { subs: [[.6, 1.7, 'JOHN', '¿Los tienes?'], [2, 3.2, 'DAVE', 'Sí.'], [3.9, 5, 'SARAH', '¿Dónde estás?'], [5.2, 6.6, 'DAVE', 'Arriba. Te veo la vela.'], [6.8, 7.9, 'DAVE', 'Vuelvo enseguida.'], [8.1, 9.7, 'SARAH', '¿Cuánto es enseguida?'], [11.7, 14.9, 'JOHN', 'En el cuartel queda una nave. Está lleno de ellos.']] },
  calle: { subs: [[.4, 1.5, 'LENA', '¿La tienes?'], [1.7, 2.7, 'DAVE', 'No llego.'], [2.9, 4.8, 'DAVE', 'Que el cable es corto, Lena.'], [6.2, 7.6, 'LENA', '¿Ya? ¿Eso habla?'], [7.7, 8.4, 'DAVE', '¿Mike?'], [8.5, 9.6, 'LENA', 'Empuja. Fuerte no.'], [10, 11.2, 'DAVE', '¿Cuánto llevo aquí?'], [11.4, 12.8, 'LENA', 'Cuarenta días.'], [14, 15.8, 'DAVE', 'Sarah me mata.']] },
  corona: { subs: [[.5, 1.8, 'HANK', 'Ese no lo toques.'], [2.1, 4.1, 'HANK', 'Bueno. Siéntate. Que te lo guardaba.'], [4.5, 6, 'LENA', 'Eso se mueve. No me arrimo.'], [6.1, 8.3, 'LENA', 'Hay una esclusa en el lado de los autobuses.'], [8.9, 10.3, 'LENA', 'Acuérdate de respirar.'], [10.6, 11.4, 'LENA', 'Perdona.'], [11.6, 13.3, 'DAVE', 'No, si lo echo de menos.'], [16.2, 18.4, 'CAPATAZ', 'Le esperan. Llega tarde.']] }
};
export const tienePaso = id => !!PASOS[id] && !matchMedia('(prefers-reduced-motion:reduce)').matches;
export const videoDe = id => PASOS[id] ? RUTA + id + '.mp4' : null;
const ESTILO = `#paso{position:fixed;inset:0;z-index:55;background:#000;overflow:hidden;cursor:default;transition:opacity .7s;touch-action:none}#paso.fondo{z-index:49}#paso.fuera{opacity:0;pointer-events:none}#paso :is(video,canvas){position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#paso canvas{animation:paso-sigue 40s linear forwards}@keyframes paso-sigue{to{transform:scale(1.09)}}
#paso p{position:absolute;left:50%;bottom:max(7vh,calc(env(safe-area-inset-bottom) + 18px));width:min(86vw,46rem);margin:0 0 0 max(-43vw,-23rem);max-width:none;text-align:center;font-size:calc(1.2rem*var(--sub,1));line-height:1.35;color:#fff;text-shadow:0 1px 3px #000,0 0 12px #000,0 0 2px #000;opacity:0}#paso p b{display:block;font-size:.72em;letter-spacing:.12em;color:#e2b765}
#paso small{position:absolute;right:max(22px,env(safe-area-inset-right));top:18px;font:700 max(13px,.95rem)/1 Placa,sans-serif;letter-spacing:.08em;color:#d9c190;text-shadow:0 1px 4px #000,0 0 10px #000;opacity:0;transition:opacity .4s}#paso small.on{opacity:.9}#corte.sobre-paso{background:linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.12) 70%)}#corte.sobre-paso .espera{visibility:hidden}`;

/** vol: 0 a 1 · acaba(): el vídeo ha terminado, o no hay vídeo · salta(conMando): han pedido saltarlo y ya se puede entrar */
export function paso(id, { vol = 1, movil = false, acaba, salta }) {
  if (!tienePaso(id) || performance.getEntriesByType('navigation')[0]?.type === 'reload') return null; const st = document.createElement('style'); st.textContent = ESTILO; document.head.append(st);
  const el = Object.assign(document.createElement('div'), { id: 'paso' }), v = document.createElement('video'), av = document.createElement('small'), P = { estado: 'baja', lista: false, mudo: false, quiere: null, toca, entra, quita, el, v }; let ya; P.arranca = new Promise(r => { ya = r; setTimeout(r, 3000); });      // la página empieza a cargar cuando el vídeo ya se mueve: después el hilo se atasca y no arrancaría
  el.append(v, av); document.body.append(el); v.playsInline = true; v.setAttribute('playsinline', ''); v.disableRemotePlayback = true; v.preload = 'auto'; v.volume = Math.min(1, Math.max(0, vol)); v.muted = vol <= 0;
  let url = null, tope = 0; const corta = new AbortController(), subs = PASOS[id].subs.map(([a, b, quien, que]) => { const p = document.createElement('p'), n = document.createElement('b'); n.textContent = quien; p.append(n, que); el.append(p); const d = (b - a) * 1000, f = Math.min(.45, 90 / d), an = p.animate([{ opacity: 0 }, { opacity: 1, offset: f }, { opacity: 1, offset: 1 - f }, { opacity: 0 }], { delay: a * 1000, duration: d, fill: 'both' }); an.pause(); return an; });      // opacidad por animación: no se atasca aunque la carga ocupe el hilo
  const di = t => { av.textContent = t; av.classList.toggle('on', !!t); }, cuadra = (fuerza = false) => { const t = v.currentTime * 1000; for (const a of subs) if (fuerza || Math.abs((a.currentTime || 0) - t) > 120) a.currentTime = t; }, vertical = () => movil && innerHeight > innerWidth;
  const anda = () => { if (P.estado !== 'va') return; if (document.hidden || vertical()) { v.pause(); return; } v.play().catch(e => { if (e.name !== 'NotAllowedError' || v.muted) { if (e.name !== 'AbortError') fuera(); return; } P.mudo = v.muted = true; di(movil ? 'Toca para oírlo' : 'Pulsa para oírlo'); v.play().catch(fuera); }); };
  v.addEventListener('playing', () => { clearTimeout(tope); setTimeout(ya, 60); cuadra(true); subs.forEach(a => a.play()); el.classList.add('va'); if (!av.textContent) setTimeout(() => { if (P.estado === 'va' && !av.textContent) di(movil ? 'Toca para saltar' : 'Pulsa para saltar'); }, 900); setTimeout(() => { if (!P.mudo && !P.quiere) di(''); }, 4500); });
  for (const e of ['pause', 'waiting']) v.addEventListener(e, () => subs.forEach(a => a.pause())); v.addEventListener('timeupdate', () => { if (P.estado === 'va') cuadra(); }); v.addEventListener('ended', () => fin()); v.addEventListener('error', () => { if (P.estado !== 'fuera' && P.estado !== 'fondo') fuera(); });
  document.addEventListener('visibilitychange', anda); addEventListener('resize', anda);
  /** devuelve la memoria del vídeo: sin esto el móvil guarda el decodificador abierto */
  function suelta() { clearTimeout(tope); corta.abort(); document.removeEventListener('visibilitychange', anda); removeEventListener('resize', anda); subs.forEach(a => a.cancel()); el.querySelectorAll('p').forEach(p => p.remove()); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); if (url) URL.revokeObjectURL(url); url = null; }
  function fuera() { if (P.estado === 'fuera' || P.estado === 'fondo') return; P.estado = 'fuera'; ya(); suelta(); el.remove(); acaba?.(P); }
  /** se queda el fotograma que haya, por debajo del corte: el nombre, la hora y «Seguir» salen encima */
  function fin(avisa = true) { if (P.estado !== 'va') { if (P.estado === 'baja') fuera(); return; } P.estado = 'fondo'; try { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); el.append(c); } catch { /* queda negro */ } di(''); suelta(); el.classList.add('fondo'); document.querySelector('#corte')?.classList.add('sobre-paso'); if (avisa) acaba?.(P); }
  /** un toque, una tecla o un botón. true si se lo ha quedado el paso */
  function toca(conMando = false) {
    if (P.estado !== 'va') return P.estado === 'baja'; if (P.mudo && !conMando) { const oye = () => { if (P.estado === 'va') { P.mudo = v.muted = false; di(''); anda(); } }; if (navigator.userActivation?.isActive) oye(); else addEventListener('touchend', oye, { once: true, capture: true }); return true; }      // con el dedo, el permiso llega al levantarlo
    if (P.lista) { fin(false); salta(conMando); return true; } P.quiere = conMando ? 'mando' : 'mano'; di('Cargando…'); return true;
  }
  /** la página de detrás ya está */
  function entra() { P.lista = true; if (P.quiere && P.estado === 'va') { const m = P.quiere === 'mando'; fin(false); salta(m); } }
  function quita() { if (P.estado === 'baja' || P.estado === 'va') { P.estado = 'fondo'; suelta(); } el.classList.add('fuera'); setTimeout(() => { el.remove(); document.querySelector('#corte')?.classList.remove('sobre-paso'); }, 800); }
  tope = setTimeout(fuera, 9000);      // conexión muy lenta: mejor el corte que una pantalla negra
  // entero y a memoria: el iPhone no reproduce de un servidor que no sabe dar trozos
  fetch(videoDe(id), { signal: corta.signal }).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => { if (P.estado !== 'baja') return; P.estado = 'va'; url = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); v.src = url; clearTimeout(tope); if (!vertical()) tope = setTimeout(fuera, 9000); anda(); }).catch(() => fuera());
  return P;
}
