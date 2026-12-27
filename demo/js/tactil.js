// Controles en pantalla para el teléfono sin mando. Es un mando fingido: el juego no sabe que se toca un cristal. Si llega uno de verdad, se esconden.
import { crudos, ponVirtual } from './mando.js';
const bt = () => ({ pressed: false, touched: false, value: 0 }), G = { id: 'Táctil', index: 9, connected: true, mapping: 'standard', timestamp: 0, buttons: Array.from({ length: 17 }, bt), axes: [0, 0, 0, 0] };
const pulsa = (i, on) => { const b = G.buttons[i]; b.pressed = b.touched = on; b.value = +on; };
const espacio = /espacio\.html/.test(location.pathname), paseo = /[?&]lugar=/.test(location.search) && !/[?&]pelea=/.test(location.search);      // con pelea, los botones de arma y manos
// [letrero, botón del mando, sitio, tamaño, «gira» si arrastrando desde él también se mira, «fijo» si alterna, «hoja» solo donde hay explora.js]
const JUEGOS = {
  arma: [['Tiro', 7, 'r1', 'g', 'gira'], ['Mira', 6, 'r2', '', 'fijo'], ['Usar', 0, 'r3'], ['Cargar', 2, 'r4'], ['Esquivar', 1, 'r5'], ['Puños', 3, 'r6'], ['Agachar', 11, 'l1'], ['Hoja', 13, 'l2', '', 'hoja'], ['Luz', 12, 'l3', '', 'hoja']],
  manos: [['Der.', 5, 'r1', 'g', 'gira'], ['Izq.', 4, 'r2', 'g', 'gira'], ['Usar', 0, 'r3'], ['Lanzar', 12, 'r4'], ['Esquivar', 1, 'r5'], ['Arma', 3, 'r6'], ['Agachar', 11, 'l1'], ['Hoja', 13, 'l2', '', 'hoja']],
  paseo: [['Usar', 0, 'r1', 'g'], ['Linterna', 12, 'r2'], ['Agachar', 11, 'l1'], ['Hoja', 13, 'l2', '', 'hoja']],
  bucle: [['Tiro', 7, 'r1', 'g', 'gira'], ['Mira', 6, 'r2', '', 'fijo'], ['Bajar', 0, 'r3']],
  espacio: [['Saltar', 1, 'r1', 'g', 'gira'], ['Cuerda', 7, 'r2', 'g', 'gira'], ['Usar', 0, 'r3'], ['Coger', 5, 'r4', '', 'gira'], ['Dar cuerda', 6, 'r5'], ['Aire', 2, 'r6'], ['Disparar', 3, 'l1'], ['Tirar', 12, 'l2'], ['Soltar', 11, 'l3']]
};
export function tactil() {
  document.head.insertAdjacentHTML('beforeend', `<style>
#tactil{position:fixed;inset:0;z-index:20;touch-action:none;font-family:PlacaM,Placa,sans-serif;--r:env(safe-area-inset-right);--l:env(safe-area-inset-left);--b:env(safe-area-inset-bottom)}#tactil[hidden]{display:none}
#tactil i{position:absolute;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:60px;height:60px;border-radius:50%;border:2px solid rgba(243,205,128,.55);background:rgba(12,12,10,.42);color:#f3cd80;font-style:normal;font-size:10.5px;letter-spacing:0;text-align:center;line-height:1.05;text-transform:uppercase;pointer-events:none}
#tactil i.g{width:76px;height:76px;font-size:14px}#tactil i.on{background:rgba(243,205,128,.62);color:#14100a}
#tactil .r1{right:calc(22px + var(--r));bottom:calc(26px + var(--b))}#tactil .r2{right:calc(112px + var(--r));bottom:calc(18px + var(--b))}#tactil .r3{right:calc(26px + var(--r));bottom:calc(116px + var(--b))}#tactil .r4{right:calc(94px + var(--r));bottom:calc(104px + var(--b))}#tactil .r5{right:calc(202px + var(--r));bottom:calc(20px + var(--b))}#tactil .r6{right:calc(28px + var(--r));bottom:calc(184px + var(--b))}
#tactil .l1{left:calc(22px + var(--l));bottom:calc(178px + var(--b))}#tactil .l2{left:calc(90px + var(--l));bottom:calc(196px + var(--b))}#tactil .l3{left:calc(158px + var(--l));bottom:calc(172px + var(--b))}#tactil .pausa{right:calc(20px + var(--r));top:12px;width:44px;height:44px;font-size:15px}
#tactil .base{left:calc(40px + var(--l));bottom:calc(36px + var(--b));width:116px;height:116px;background:rgba(12,12,10,.25)}#tactil .bola{width:50px;height:50px;background:rgba(243,205,128,.4);border:0}
body.tactil #aviso{top:11%;bottom:auto;width:max-content;max-width:62vw;font-size:.95rem}body.tactil #sub{bottom:9%;width:max-content;max-width:44vw;font-size:1rem}</style>`);
  const cap = document.createElement('div'); cap.id = 'tactil'; cap.hidden = true; document.body.append(cap); const el = (t, c) => { const i = document.createElement('i'); i.className = c; i.textContent = t; cap.append(i); return i; };
  let juego = '', B = [], base, bola; const dedos = new Map(), R = 52;
  const suelta = () => { dedos.clear(); for (let i = 0; i < 17; i++) pulsa(i, false); G.axes.fill(0); giro.x = giro.y = 0; for (const b of B) b.e.classList.remove('on'); if (base) { base.style.cssText = ''; quieta(); } }, giro = { x: 0, y: 0 };
  const quieta = () => { const r = base.getBoundingClientRect(); bola.style.left = r.left + r.width / 2 - 25 + 'px'; bola.style.top = r.top + r.height / 2 - 25 + 'px'; };
  const monta = n => { juego = n; cap.replaceChildren(); base = el('', 'base'); bola = el('', 'bola'); B = JUEGOS[n].filter(b => b[4] !== 'hoja' || window.DEMO?.explora).map(([t, i, s, g = '', m = '']) => ({ e: el(t, s + ' ' + g), i, m })); B.push({ e: el('II', 'pausa'), i: 9, m: '' }); suelta(); };
  const cual = (x, y) => { let m = null, d = 1e9; for (const b of B) { const r = b.e.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) - r.width / 2; if (q < 12 && q < d) { d = q; m = b; } } return m; };
  cap.addEventListener('pointerdown', e => {
    e.preventDefault(); const b = cual(e.clientX, e.clientY), f = { x: e.clientX, y: e.clientY, b };
    if (b) { if (b.m === 'fijo') { const on = !G.buttons[b.i].pressed; pulsa(b.i, on); b.e.classList.toggle('on', on); } else { pulsa(b.i, true); b.e.classList.add('on'); } }
    else if (e.clientX < innerWidth * .42 && ![...dedos.values()].some(d => d.palo)) { f.palo = true; base.style.cssText = `left:${e.clientX - 58}px;top:${e.clientY - 58}px;bottom:auto`; quieta(); }
    dedos.set(e.pointerId, f); try { cap.setPointerCapture(e.pointerId); } catch { /* dedo ya levantado */ }
  });
  cap.addEventListener('pointermove', e => {
    const f = dedos.get(e.pointerId); if (!f) return;
    if (f.palo) { const r = base.getBoundingClientRect(), dx = e.clientX - r.left - 58, dy = e.clientY - r.top - 58, n = Math.hypot(dx, dy), k = n > R ? R / n : 1; G.axes[0] = dx * k / R; G.axes[1] = dy * k / R; bola.style.left = r.left + 33 + dx * k + 'px'; bola.style.top = r.top + 33 + dy * k + 'px';
      const corre = n > R * 1.55 && dy < -R; if (corre && !f.corre) { pulsa(10, true); setTimeout(() => pulsa(10, false), 90); } f.corre = corre; }      // empujar más allá del borde: correr
    else if (!f.b || f.b.m === 'gira') { giro.x += e.clientX - f.x; giro.y += e.clientY - f.y; }
    f.x = e.clientX; f.y = e.clientY;
  });
  const fuera = e => { const f = dedos.get(e.pointerId); if (!f) return; dedos.delete(e.pointerId); if (f.palo) { G.axes[0] = G.axes[1] = 0; base.style.cssText = ''; quieta(); } else if (f.b && f.b.m !== 'fijo') { const b = f.b, t = performance.now(); setTimeout(() => { if (![...dedos.values()].some(d => d.b === b)) { pulsa(b.i, false); b.e.classList.remove('on'); } }, 60); } };
  cap.addEventListener('pointerup', fuera); cap.addEventListener('pointercancel', fuera); addEventListener('resize', () => { if (base) suelta(); });
  // el mando gira por velocidad y el dedo por distancia: se deshace la curva de entrada.js para que lo arrastrado sea lo girado
  const eje = (px, dt, tope) => { const w = Math.min(1, Math.abs(px) * .0052 / dt / tope); return w ? Math.sign(px) * (Math.pow(w, 1 / 1.7) * .9 + .1) : 0; };
  let t0 = performance.now(); const paso = t => {
    requestAnimationFrame(paso); const dt = Math.max(.004, Math.min(.05, (t - t0) / 1000)); t0 = t; G.timestamp = t; const M = window.PARTIDA || window.MENU, D = window.DEMO, real = crudos().length > 0, ver = !real && !window.DEMO?.mando && (M ? M.estado === 'juego' || M.estado === 'prologo' : !!(D?.pelea && D.jugando)) && innerWidth > innerHeight;      // una pelea suelta no tiene partida que diga cuándo se juega
    ponVirtual(real ? null : G); if (cap.hidden === ver) { cap.hidden = !ver; document.body.classList.toggle('tactil', ver); if (!ver) suelta(); } if (!ver) return;
    if (D?.E && D.E.tipo === 'teclado') D.E.tipo = 'tactil'; const n = espacio ? 'espacio' : /[?&]bucle=/.test(location.search) ? 'bucle' : paseo && !(D?.explora && D.pelea) ? 'paseo' : D?.E?.modo === 'manos' ? 'manos' : 'arma'; if (n !== juego) monta(n);
    const m = (v, tope) => { const max = tope * dt / .0052, u = Math.max(-max, Math.min(max, v)); return [eje(u, dt, tope), (v - u) * .5]; }; [G.axes[2], giro.x] = m(giro.x, 3.1); [G.axes[3], giro.y] = m(giro.y, 2.1);
  }; ponVirtual(G); requestAnimationFrame(paso);
}
