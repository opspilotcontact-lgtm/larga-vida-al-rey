// Mando de consola, teclado y ratón hablando el mismo idioma: cada lado del cuerpo tiene su botón.
import { dibujoDe } from './mando.js';      // un solo mando y con los botones en su sitio
const aj = (k, d) => { try { return localStorage.getItem('demo.' + k) ?? d; } catch { return d; } };
const zona = (v, d = .15) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d), curva = v => Math.sign(v) * Math.pow(Math.abs(v), 1.7);
// Mando estándar: 0 ✕ · 1 ○ · 2 □ · 3 △ · 4 L1 · 5 R1 · 6 L2 · 7 R2 · 8 opciones izq. · 9 opciones · 10 L3 · 11 R3 · 12 arriba
const BOTON = { usar: 0, esquivar: 1, recargar: 2, cambiar: 3, izq: 4, der: 5, apuntar: 6, disparar: 7, otro: 8, pausa: 9, correr: 10, agachar: 11, tirar: 12 };
const TECLA = { usar: ['KeyE'], esquivar: ['Space'], recargar: ['KeyR'], cambiar: ['KeyQ'], izq: ['KeyF'], der: ['KeyV'], otro: ['KeyT'], tirar: ['KeyG'], correr: ['ShiftLeft'], agachar: ['KeyC', 'ControlLeft'] };
export const ROTULO = {
  tactil: { usar: 'Usar', izq: 'Izq.', der: 'Der.', izqArma: 'Puños', derArma: 'Puños', cambiar: 'Puños', esquivar: 'Esquivar', tirar: 'Lanzar' },
  teclado: { usar: 'E', izq: 'Clic izq.', der: 'Clic der.', izqArma: 'F', derArma: 'V', cambiar: 'Q', esquivar: 'Espacio', tirar: 'G' },
  ps: { usar: '✕', izq: 'L1', der: 'R1', izqArma: 'L1', derArma: 'R1', cambiar: '△', esquivar: '○', tirar: '↑' },
  xbox: { usar: 'A', izq: 'LB', der: 'RB', izqArma: 'LB', derArma: 'RB', cambiar: 'Y', esquivar: 'B', tirar: '↑' },
  nintendo: { usar: 'B', izq: 'L', der: 'R', izqArma: 'L', derArma: 'R', cambiar: 'X', esquivar: 'A', tirar: '↑' }
};

export class Entrada {
  constructor() {
    this.K = {}; this.P = {}; this.raton = { 0: false, 2: false }; this.mano = {}; this.antes = {}; this.nuevo = {}; this.suelto = {}; this.fijo = {}; this.mover = { x: 0, y: 0 }; this.mirar = { x: 0, y: 0 }; this.modo = 'arma'; this.tipo = 'teclado'; this.conmutado = { correr: false, agachar: false }; this.vibra = aj('vibracion', '1') !== '0';
    // inv: eje vertical al revés · alterna: apuntar, correr y agacharse cambian al pulsar en vez de mantener · directo: esta escena no usa esos tres para eso · quita: acciones que aquí no existen · alPausa: quien quiera la pausa en vez de la página
    this.inv = aj('invertir', '0') === '1'; this.alterna = aj('mantener', '1') === '0'; this.directo = false; this.quita = []; this.alPausa = null; this.tecla = {}; this.fijoMira = false;
    addEventListener('keydown', e => { if (!e.repeat) this.P[e.code] = true; this.K[e.code] = true; this.tipo = 'teclado'; }); addEventListener('keyup', e => { this.K[e.code] = false; }); addEventListener('blur', () => this.vaciar());
  }
  vaciar() { this.K = {}; this.P = {}; this.raton[0] = this.raton[2] = this.fijoMira = false; }
  /** por lo que se multiplica el movimiento vertical del ratón */
  get sy() { return this.inv ? -1 : 1; }
  boton(b, on) { this.raton[b] = on; if (on) { this.P[b] = true; this.tipo = 'teclado'; } }
  get r() { return ROTULO[this.tipo]; }
  pad() { for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.buttons.length > 7) return p; return null; }
  /** Lee todo una vez por fotograma. nuevo = recién pulsado, suelto = recién soltado, mano = mantenido */
  leer(falso = null) {
    const g = falso || this.pad(), h = {}, P = this.P, otra = {}, tk = n => (TECLA[n] || []).some(c => (P[c] && (otra[n] = true), this.K[c] || P[c])), rt = (b, n) => (P[b] && (otra[n] = true), this.raton[b] || !!P[b]); for (const n in BOTON) h[n] = tk(n); this.P = {};      // P: lo que se ha pulsado desde la última lectura, aunque ya se haya soltado. Un clic más corto que un fotograma también cuenta
    const cuerpo = this.modo === 'manos'; if (cuerpo) { h.izq = rt(0, 'izq') || h.izq; h.der = rt(2, 'der') || h.der; } else { h.disparar = rt(0, 'disparar') || h.disparar; h.apuntar = rt(2, 'apuntar') || h.apuntar; }
    let x = (this.K.KeyD ? 1 : 0) - (this.K.KeyA ? 1 : 0), y = (this.K.KeyW ? 1 : 0) - (this.K.KeyS ? 1 : 0); this.mirar.x = this.mirar.y = 0;
    const alt = this.alterna && !this.directo; if (alt) for (const n of ['correr', 'agachar']) { const on = h[n]; if (on && (!this.tecla[n] || otra[n])) this.conmutado[n] = !this.conmutado[n]; this.tecla[n] = on; h[n] = false; }
    if (g) {
      let toca = false; for (const [n, i] of Object.entries(BOTON)) { const b = g.buttons[i], on = !!b && (b.pressed || b.value > .35); if (on) { toca = true; if (this.directo || n !== 'correr' && n !== 'agachar') h[n] = true; } if (!this.directo && (n === 'correr' || n === 'agachar')) { if (on && !this.fijo[n]) this.conmutado[n] = !this.conmutado[n]; this.fijo[n] = on; } }
      const a = g.axes, lx = zona(a[0]), ly = zona(a[1]), rx = zona(a[2] || 0, .1), ry = zona(a[3] || 0, .1); if (lx || ly || rx || ry) toca = true; if (lx || ly) { x = lx; y = -ly; } this.mirar.x = curva(rx) * 3.1; this.mirar.y = curva(ry) * 2.1 * this.sy; if (toca) this.tipo = g.index === 9 ? 'tactil' : dibujoDe(g.id); this.g = g;
    }
    if ((g || alt) && !this.directo) { if (y < .4 && (!alt || this.yAntes >= .4)) this.conmutado.correr = false; if (this.conmutado.correr) { h.correr = true; this.conmutado.agachar = false; } if (this.conmutado.agachar) h.agachar = true; } this.yAntes = y;
    if (alt) { const on = !!h.apuntar; if (on && (!this.tecla.apuntar || otra.apuntar)) this.fijoMira = !this.fijoMira; else if (cuerpo) this.fijoMira = false; this.tecla.apuntar = on; h.apuntar = this.fijoMira; } else this.fijoMira = false; for (const n of this.quita) h[n] = false;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } this.mover.x = x; this.mover.y = y; for (const n in h) { this.nuevo[n] = h[n] && (!this.antes[n] || !!otra[n]); this.suelto[n] = !h[n] && !!this.antes[n]; } this.mano = h; this.antes = h; if (this.alPausa && this.nuevo.pausa) { this.nuevo.pausa = false; this.alPausa(); } return this;
  }
  /** golpe en la mano: fuerte = motor grave, fino = motor agudo */
  temblar(fuerte, fino, ms) { if (this.tipo === 'teclado' || !this.vibra) return; this.g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, fuerte), weakMagnitude: Math.min(1, fino) })?.catch?.(() => {}); }
  /** golpe de un lado del cuerpo: el mando lleva el motor gordo en la empuñadura izquierda y el fino en la derecha */
  golpear(s, f, ms) { if (s === 'izq') this.temblar(f, f * .22, ms); else this.temblar(f * .3, Math.min(1, f * 1.15), ms); }
}
