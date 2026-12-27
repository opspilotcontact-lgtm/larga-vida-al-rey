// Entrega siempre UN mando y con los botones en su sitio. Va antes que nadie: los demás siguen llamando a navigator.getGamepads().
// Por qué: el navegador puede dar varios aparatos (volantes, receptores, mandos virtuales) y no todos numeran igual los botones.
const crudos = () => { try { return [...(Navigator.prototype.getGamepads?.call(navigator) || [])].filter(p => p && p.connected !== false && p.buttons.length >= 8); } catch { return []; } };
const B0 = { pressed: false, touched: false, value: 0 }, bt = (v, p = v > .35) => ({ pressed: p, touched: p, value: v }), eje = v => Number.isFinite(v) && Math.abs(v) <= 1 ? v : 0;
/** la cruceta que llega como un eje: ocho pasos de -1 a 1 en el sentido del reloj desde arriba; suelta, fuera de ese rango */
const cruceta = v => { if (!Number.isFinite(v) || v < -1.05 || v > 1.05) return [0, 0, 0, 0]; const i = Math.round((v + 1) * 3.5); return [i === 7 || i <= 1, i >= 3 && i <= 5, i >= 5 && i <= 7, i >= 1 && i <= 3]; };
const SONY = /054c|sony|dualshock|dualsense|wireless controller|playstation/i;
// Los mandos en modo Nintendo llegan a Safari (iPhone, iPad, Mac) por la letra y no por el sitio: su A está a la derecha, y «aceptar» caía ahí. SDL lo corrige igual (SDL_mfijoystick.m, has_nintendo_buttons).
// Safari se reconoce por el nombre que pone, «… Extended Gamepad»; los demás navegadores ya los dan por el sitio.
const NINTENDO = /057e|nintendo|pro controller|joy-?con|switch/i, XBOX = /xbox|xinput|045e/i, dejado = (k, d) => { try { return localStorage.getItem('demo.' + k) || d; } catch { return d; } };
/** lo elegido en Ajustes: cruce = auto | si | no · dibujo = auto | ps | xbox | nintendo */
export const perfil = { cruce: dejado('mando.cruce', 'auto'), dibujo: dejado('mando.dibujo', 'auto') };
export const esNintendo = id => NINTENDO.test(id) && !XBOX.test(id), cruzado = id => perfil.cruce === 'auto' ? esNintendo(id) && /extended gamepad/i.test(id) : perfil.cruce === 'si';
/** qué letras se enseñan */
export const dibujoDe = id => perfil.dibujo !== 'auto' ? perfil.dibujo : XBOX.test(id) ? 'xbox' : esNintendo(id) ? 'nintendo' : 'ps';
export function normal(p) { const q = coloca(p); if (!cruzado(p.id)) return q; const B = [...q.buttons]; [B[0], B[1], B[2], B[3]] = [B[1], B[0], B[3], B[2]]; return { id: q.id, index: q.index, connected: true, mapping: 'standard', timestamp: q.timestamp, vibrationActuator: q.vibrationActuator, axes: q.axes, buttons: B }; }
function coloca(p) {
  if (p.mapping === 'standard') return p; const b = i => p.buttons[i] || B0, a = p.axes, L = Array.from({ length: 17 }, (_, i) => b(i)), M = { id: p.id, index: p.index, connected: true, mapping: 'standard', timestamp: p.timestamp, vibrationActuator: p.vibrationActuator };
  const quieto = reposo.get(p.id + p.index) || [];
  if (SONY.test(p.id) && p.buttons.length >= 12 && a.length >= 6) { L[0] = b(1); L[1] = b(2); L[2] = b(0); M.axes = [a[0], a[1], a[2], a[5]].map(eje); }      // PlayStation sin traducir: □ ✕ ○ △ y la palanca derecha en 2 y 5
  else M.axes = [a[0], a[1], a[2] || 0, (a.length >= 6 && Math.abs(quieto[3] ?? 0) > .9 ? a[4] : a[3]) || 0].map(eje);
  if (a.length >= 10 || p.buttons.length < 16) { const c = cruceta(a.length >= 10 ? a[9] : NaN); if (a.length >= 10) c.forEach((on, i) => { L[12 + i] = bt(+on); }); }
  M.buttons = L; return M;
}
// el que se está usando: el último que ha cambiado algo; hasta entonces, el que mejor pinta tiene
const reposo = new Map(), antes = new Map(); let elegido = null;
const firma = p => p.buttons.map(b => b.pressed || b.value > .35 ? 1 : 0).join('') + '|' + p.axes.map(v => Math.round(v * 3)).join();
let virtual = null; export const ponVirtual = g => { virtual = g; };      // el de la pantalla táctil, solo si no hay otro
export function mandos() {
  const L = crudos(); for (const p of L) { const k = p.id + p.index, f = firma(p); if (!reposo.has(k)) reposo.set(k, [...p.axes]); const v = antes.get(k); if (v !== undefined && v !== f) elegido = k; antes.set(k, f); }
  if (!L.length) return virtual ? [virtual] : []; const p = L.find(q => q.id + q.index === elegido) || L.find(q => q.mapping === 'standard') || L.find(q => q.buttons.length > 10) || L[0]; return [normal(p)];
}
export { crudos };
try { Object.defineProperty(navigator, 'getGamepads', { value: mandos, configurable: true, writable: true }); } catch { /* no deja: queda el del navegador */ }
