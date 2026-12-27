// Teléfono con mando y horizontal, y lo del mando que vale también en PC. Lo importa partida.js, así que corre ANTES de que ninguna página cree su gráfica.
import './mando.js'; import { tactil } from './tactil.js';      // un solo mando y con los botones en su sitio
const ua = navigator.userAgent;
export const MOVIL = /iPhone|iPad|iPod|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const hayMando = () => !!window.DEMO?.mando || [...(navigator.getGamepads?.() || [])].some(p => p?.connected && p.buttons.length > 7);
const pausa = () => { window.PARTIDA?.pausa?.(); window.MENU?.pausa?.(); };      // cada una solo actúa si de verdad se está jugando
addEventListener('gamepaddisconnected', () => { if (!hayMando()) pausa(); }); addEventListener('gamepadconnected', () => mira());
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });

let mira = () => {};
/** la página se cerró sola la última vez que se intentó entrar aquí (Safari la mata si pide demasiada memoria): se entra ligero, con texturas pequeñas y sin la gente de adorno */
export let LIGERO = new URLSearchParams(location.search).has('ligero');
if (MOVIL) {
  { const k = 'demo.cae.' + (new URLSearchParams(location.search).get('sitio') || 'menu'); try { if (+localStorage.getItem(k) > 0) LIGERO = true; localStorage.setItem(k, 1 + +(localStorage.getItem(k) || 0)); } catch { /* sin guardar */ }
    // salir por las buenas, o llevar un rato jugando, borra la cuenta. Si ya hizo falta ir ligero, se queda ligero
    const bien = () => { try { LIGERO ? localStorage.setItem(k, 1) : localStorage.removeItem(k); } catch { /* sin guardar */ } }; addEventListener('pagehide', bien); const mide = setInterval(() => { if (window.DEMO?.jugando) { clearInterval(mide); setTimeout(bien, 45000); } }, 1000); }
  // ---- memoria: las texturas mayores de 1024 las encoge three solo, y las sombras tampoco pasan de ahí
  const TOPE = +(new URLSearchParams(location.search).get('tope') || 1024);
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const lee = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = lee.call(this, p); return p === 0x0D33 ? Math.min(v, TOPE) : v; }; }
  // las comprimidas (KTX2) no las toca ese tope: se les quitan los niveles grandes al subirlas, que ya vienen con los pequeños hechos
  // en el carguero y el cuartel caben enteras y encogidas se notaban. La calle, con vecinos, perros y el Ortopeda, pedía 560 MB y Safari la cerraba: encogida
  const TOPE_C = LIGERO ? 512 : /[?&]lugar=(carguero|cuartel)/.test(location.search) ? 2048 : TOPE;      // el cuartel y La Corona, enteros, pedían 600 MB
  if (window.WebGL2RenderingContext) { const P = WebGL2RenderingContext.prototype, salta = new WeakMap(), pide = P.texStorage2D, sube = P.compressedTexSubImage2D, COMPRIMIDO = f => f >= 0x83F0 && f <= 0x83F3 || f >= 0x8C4C && f <= 0x8C4F || f >= 0x8E8C && f <= 0x8E8F || f >= 0x9270 && f <= 0x93DD;
    P.texStorage2D = function (t, niveles, f, w, h) { if (t === this.TEXTURE_2D) { let k = 0; while (COMPRIMIDO(f) && k < niveles - 1 && Math.max(w >> k, h >> k) > TOPE_C && !((w >> k + 1) % 4) && !((h >> k + 1) % 4)) k++; salta.set(this.getParameter(this.TEXTURE_BINDING_2D), k); niveles -= k; w >>= k; h >>= k; } return pide.call(this, t, niveles, f, w, h); };
    P.compressedTexSubImage2D = function (t, nivel, ...r) { const k = t === this.TEXTURE_2D && salta.get(this.getParameter(this.TEXTURE_BINDING_2D)) || 0; if (nivel >= k) sube.call(this, t, nivel - k, ...r); }; }
  { const w = console.warn; console.warn = (...a) => { if (!/Texture has been resized/.test(a[0])) w(...a); }; }      // encogerlas es adrede
  // ---- calidad Media y resolución recortada: las páginas calculan sus píxeles con devicePixelRatio, así que se les da el que toca
  try { localStorage.setItem('demo.calidad', 'media'); } catch { /* sin almacenamiento */ }
  let escala = 1; Object.defineProperty(window, 'devicePixelRatio', { get: () => escala, configurable: true });
  const pon = e => { escala = e; dispatchEvent(new Event('resize')); };
  // ---- sin mando se juega con la pantalla
  tactil();
  // ---- aquí no hay ratón que capturar
  Element.prototype.requestPointerLock = () => Promise.resolve(); document.exitPointerLock = () => {};
  // ---- ni zoom ni desplazamiento, y la muesca
  const vp = document.querySelector('meta[name=viewport]'); vp?.setAttribute('content', 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
  addEventListener('gesturestart', e => e.preventDefault()); addEventListener('dblclick', e => e.preventDefault()); addEventListener('touchmove', e => { if (!e.target.closest?.('#clausulas')) e.preventDefault(); }, { passive: false });
  document.head.insertAdjacentHTML('beforeend', `<style>
@font-face{font-family:PlacaM;src:url(assets/menu/placa-gruesa.woff2) format("woff2")}
html,body{overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#clausulas{touch-action:pan-y}
#hoja{margin-right:env(safe-area-inset-right)}#corte{padding-right:max(12px,env(safe-area-inset-right));padding-bottom:max(10px,env(safe-area-inset-bottom))}#datos{display:none}
.movil-capa{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,.82);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.movil-capa[hidden]{display:none}.movil-capa.tira{inset:0 0 auto;background:none;pointer-events:none;padding-top:max(4px,env(safe-area-inset-top))}
.movil-capa div{box-sizing:border-box;max-width:92vw;border:30px solid transparent;border-image:url(assets/menu/chapa.webp) 98 fill stretch;padding:0 12px;text-align:center;font-family:PlacaM,Placa,sans-serif;letter-spacing:.08em;color:#f3cd80;text-shadow:0 -1px 1px rgba(0,0,0,.9)}
.movil-capa b{display:block;font-size:22px}.movil-capa span{display:block;font-size:13px;line-height:1.35;color:#c9b48c;max-width:44ch;margin:.4em auto 0;letter-spacing:.03em}.movil-capa span:empty{display:none}.movil-capa.tira b{font-size:16px}.movil-capa.tira div{border-width:20px}</style>`);
  const capa = id => { const c = document.createElement('div'); c.className = 'movil-capa'; c.id = id; c.hidden = true; c.innerHTML = '<div role="status"><b></b><span></span></div>'; document.body.append(c); return c; };
  const di = (c, t, s = '') => { const d = c.firstChild; if (d.children[0].textContent !== t) d.children[0].textContent = t; if (d.children[1].textContent !== s) d.children[1].textContent = s; c.hidden = false; };
  const gira = capa('gira'), mando = capa('sinmando'), toca = capa('toca'); let tocado = !/menu\.html$|\/demo\/$/.test(location.pathname), visto = false;
  if (!tocado) { di(toca, 'Toca para empezar'); toca.addEventListener('click', () => { tocado = true; toca.hidden = true; mira(); }); }
  // sin https puede que el navegador ni entregue el mando: se dice, en vez de dejar a nadie esperando
  const porque = () => !navigator.getGamepads ? 'Este navegador no da acceso al mando en esta dirección (http): aquí hace falta abrirlo en https.' : !window.isSecureContext && !visto ? 'Pulsa un botón del mando; si no responde, este navegador no lo entrega por una dirección http y hace falta https.' : 'Enciéndelo y pulsa un botón.';
  mira = () => {
    const vertical = innerHeight > innerWidth, hay = hayMando(); visto ||= hay;
    if (vertical) { di(gira, 'Gira el móvil'); pausa(); } else gira.hidden = true;
    const M = window.PARTIDA || window.MENU, e = M?.estado, juega = e === 'juego' || e === 'prologo' || e === 'espera' || e === 'pausa';
    if (hay || !tocado || vertical) mando.hidden = true; else { if (e === 'juego' || e === 'prologo') pausa(); mando.classList.toggle('tira', e !== 'juego' && e !== 'espera'); di(mando, 'Conecta un mando', e === 'pausa' ? '' : porque()); if (!juega) mando.classList.add('tira'); }
  };
  addEventListener('resize', () => mira()); setInterval(() => mira(), 400);
  // ---- el sonido solo arranca con un dedo, y en cada página: cualquier toque lo despierta
  addEventListener('pointerdown', () => { const S = window.DEMO?.SO || window.DEMO?.S, c = S?.ctx?.(); if (c?.state === 'suspended' && window.PARTIDA?.estado !== 'pausa') c.resume(); }, true);
  // ---- que no se apague la pantalla (solo existe en https o localhost)
  let candado = null; const vela = async () => { try { if (!candado && !document.hidden) { candado = await navigator.wakeLock?.request('screen'); candado?.addEventListener('release', () => { candado = null; }); } } catch { /* no deja: nada */ } };
  addEventListener('pointerdown', vela, true); document.addEventListener('visibilitychange', vela); vela();
  // ---- resolución que se ajusta sola si baja de 30, y sin lo más caro del posproceso
  let n = 0, t0 = performance.now(), bien = 0, ajustado = null;
  const cuadro = t => {
    requestAnimationFrame(cuadro); const G = window.DEMO;
    if (G?.listo && G.P?.co && ajustado !== G.P) { ajustado = G.P; for (const r of [G.P.co.renderTarget1, G.P.co.renderTarget2]) if (r.samples) { r.samples = 0; r.dispose(); } G.P.ao?.updateGtaoMaterial?.({ samples: 4 }); G.P.ao?.updatePdMaterial?.({ samples: 6, rings: 1 }); }
    n++; if (t - t0 < 2500) return; const fps = n * 1000 / (t - t0); n = 0; t0 = t; const e = (window.PARTIDA || window.MENU)?.estado; if (e !== 'juego' && e !== 'prologo' || document.hidden) return;
    if (fps < 30 && escala > .6) { bien = 0; pon(Math.max(.6, escala - .15)); } else if (fps > 55 && escala < 1 && ++bien >= 4) { bien = 0; pon(Math.min(1, escala + .15)); }
  };
  requestAnimationFrame(cuadro);
}
