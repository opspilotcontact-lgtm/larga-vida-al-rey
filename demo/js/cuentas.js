// Lo que siempre se ve mientras juegas: la vida, las balas del cargador y las de reserva, y lo que cura o sirve. Y las balas, contadas: ningún sitio las da infinitas.
// La reserva es la de la bolsa (bolsa.js) y el cargador se guarda de un capítulo a otro. Lo que se encuentra se raciona allí: con poco llevas más, con mucho menos.
// La calle ya lleva su cuenta (ronda.js); aquí se hace la del laboratorio y La Corona.
import { bolsa, CARGADOR } from './bolsa.js';
const Q = new URLSearchParams(location.search), SITIO = Q.get('sitio'), ARMADO = ['laboratorio', 'calle', 'corona'].includes(SITIO), LLEVA = SITIO === 'calle';
/** con cuántas balas en el cargador entras como poco: a El Rey no se llega vacío */
const MINIMO = { laboratorio: 12, calle: 6, corona: 12 }, SALTAN = 24, SOCORRO = 12, ESPERA = 8;
const RECARGA = { teclado: 'R', ps: '□', xbox: 'X', nintendo: 'Y' };
if (SITIO && SITIO !== 'bucle') {
  document.head.insertAdjacentHTML('beforeend', `<style>body #vida{display:none!important}
#cuentas{position:fixed;left:calc(22px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));z-index:22;display:flex;align-items:flex-end;gap:18px;pointer-events:none;font:700 15px/1 Placa,"Segoe UI",sans-serif;letter-spacing:.04em;color:#e9e2d0;text-shadow:0 1px 3px #000,0 0 8px #000}
#cuentas[hidden]{display:none}#cuentas div{display:flex;align-items:baseline;gap:6px}#cuentas small{font-size:11px;color:#c9b588}#cuentas b{font-size:26px}#cuentas .barra{display:block;width:120px;height:7px;margin-top:6px;background:rgba(0,0,0,.55);outline:1px solid rgba(233,226,208,.35)}#cuentas .barra i{display:block;height:100%;background:#e9e2d0;transform-origin:0 0}
#cuentas .v{display:block}#cuentas .mal b,#cuentas .mal small{color:#ff5a3c}#cuentas .mal .barra i{background:#ff5a3c}#cuentas em{font-style:normal;color:#f3cd80}
body.tactil #cuentas{left:50%;transform:translateX(-50%);bottom:calc(4px + env(safe-area-inset-bottom));gap:14px;font-size:12px;align-items:center}body.tactil #cuentas b{font-size:18px}body.tactil #cuentas .barra{width:80px;height:5px;margin-top:3px}</style>`);
  const el = Object.assign(document.createElement('div'), { id: 'cuentas', hidden: true }); document.body.append(el);
  let puesto = false, antes = null, dicho = '', fase = 0, seco = 0, prev = performance.now();
  const avisa = t => { const a = document.querySelector('#aviso'); if (window.DEMO?.explora?.dice) DEMO.explora.dice(t); else if (a) { a.textContent = t; a.style.opacity = 1; setTimeout(() => { if (a.textContent === t) a.style.opacity = 0; }, 2600); } };
  const cuenta = (J, G, dt) => {
    if (!puesto) { puesto = true; const g = +(localStorage.getItem(CARGADOR) ?? 12); J.balas = Math.max(MINIMO[SITIO] || 0, Math.min(12, g)); J.pintaLed?.(); }
    if (!LLEVA) { if (antes === null || !Number.isFinite(J.reserva)) J.reserva = antes = bolsa.hay('balas'); else if (J.reserva !== antes) { bolsa.estado.balas = antes = J.reserva; bolsa.guarda(); } else if (bolsa.hay('balas') !== antes) J.reserva = antes = bolsa.hay('balas'); }
    try { if (+localStorage.getItem(CARGADOR) !== J.balas) localStorage.setItem(CARGADOR, J.balas); } catch { /* sin guardar */ }
    if (SITIO !== 'corona') return; const f = G.pelea?.fase || 0;      // El Rey: cada fase suelta unas pocas, y si te quedas seco toca aguantar un rato a mano
    if (f > fase && fase > 0) { bolsa.da({ balas: SALTAN, justas: true }); avisa('Del golpe han saltado unas balas.'); } fase = f;
    seco = f && J.vivo && !J.balas && !J.reserva ? seco + dt : 0; if (seco > ESPERA) { seco = 0; bolsa.da({ balas: SOCORRO, justas: true }); avisa('Entre los escombros quedaban unas balas.'); }
  };
  const vuelta = t => {
    requestAnimationFrame(vuelta); const G = window.DEMO, J = G?.J, dt = Math.min(.1, (t - prev) / 1000); prev = t; if (!G?.listo || !J) return; const juega = !!G.jugando && (!window.PARTIDA || PARTIDA.estado === 'juego'); if (ARMADO && juega) cuenta(J, G, dt);
    const ve = juega && !G.explora?.hoja?.abierta && !document.querySelector('#inv:not([hidden])'); if (el.hidden === ve) el.hidden = !ve; if (!ve) return;
    const hp = Math.max(0, Math.ceil(J.hp ?? 100)), tipo = J.entrada?.tipo || G.E?.tipo || 'teclado', arma = ARMADO && (J.pelea?.modo ?? 'arma') === 'arma', res = bolsa.hay('balas'), pila = bolsa.hay('pila'), trapo = bolsa.hay('trapo'), chapa = bolsa.hay('chapa');
    const n = J.balas, h = `<div class="v${hp <= 30 ? ' mal' : ''}"><b>${hp}</b> <small>VIDA</small><span class="barra"><i style="transform:scaleX(${hp / 100})"></i></span></div>` + (ARMADO ? `<div class="${n + res <= 4 ? 'mal' : ''}"><b>${n}</b><small>/ ${res} BALAS</small>${!arma ? '<em>MANOS</em>' : n === 0 && res && RECARGA[tipo] ? `<em>${RECARGA[tipo]} RECARGAR</em>` : n + res === 0 ? '<em>A MANO</em>' : ''}</div>` : `<div><b>${res}</b><small>BALAS</small></div>`) + `<div><small>PILA ${pila} · TRAPO ${trapo} · CHAPA ${chapa}</small></div>`;
    if (h !== dicho) el.innerHTML = dicho = h;
  };
  requestAnimationFrame(vuelta);
}
