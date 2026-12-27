// Cacharreo: metal calculado por sus modos de vibración, sin grabaciones. Cada pieza suena a su forma y nunca dos veces igual.
const rnd = (a, b) => a + Math.random() * (b - a);
const BARRA = [1, 2.756, 5.404, 8.933, 13.34, 18.64], placa = (n, k = .62) => { const r = []; for (let i = 1; i <= 7; i++) for (let j = 1; j <= 7; j++) r.push((i * i + k * j * j) / (1 + k)); return r.sort((a, b) => a - b).slice(0, n); };
const ANILLO = [1, 1.51, 2.31, 2.83, 3.87, 5.4, 6.62, 8.1, 9.7];

// f0 grave de la pieza · r proporciones de los modos · t lo que tarda en callar · b brillo · n ruido del roce al chocar · d duración
export const PIEZAS = {
  chapa: { f0: [118, 165], r: placa(26), t: .34, b: .82, n: .5, d: .9 },
  carcasa: { f0: [74, 96], r: placa(22, .8), t: .26, b: .62, n: .75, d: .8 },
  viga: { f0: [190, 250], r: [...BARRA, 1.42, 3.7, 6.9], t: .5, b: .72, n: .35, d: 1.5 },
  barra: { f0: [560, 760], r: BARRA, t: .75, b: .8, n: .25, d: 1.5 },
  engranaje: { f0: [780, 1050], r: ANILLO, t: .62, b: .85, n: .3, d: 1.3 },
  lata: { f0: [330, 470], r: placa(16, .5), t: .11, b: .8, n: .45, d: .4 },
  tuerca: { f0: [2300, 4200], r: [1, 1.62, 2.41, 3.3], t: .07, b: .7, n: .35, d: .22 },
  plancha: { f0: [46, 68], r: placa(30, .7), t: .5, b: .86, n: .6, d: 1.3 },                                  // chapa grande que ondea
  bidon: { f0: [92, 128], r: [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5, 4.06, 4.6, 5.3], t: .36, b: .74, n: .55, d: 1.1 },      // hueco, con aire dentro
  tubo: { f0: [235, 340], r: [1, 1.96, 2.76, 3.01, 5.4, 6.1, 8.93], t: .24, b: .74, n: .4, d: .8 },
  yunque: { f0: [410, 540], r: [...BARRA, 1.9, 4.1, 7.3], t: .13, b: .92, n: .9, d: .5 },                     // macizo y corto
  cazo: { f0: [610, 900], r: ANILLO, t: .2, b: .8, n: .35, d: .6 }
};

function modal(sr, q) {
  const n = sr * q.d | 0, a = new Float32Array(n), f0 = rnd(...q.f0), pos = rnd(.12, .45);
  q.r.forEach((r, i) => {
    const f = f0 * r * rnd(.975, 1.025); if (f > sr * .45) return;
    // el punto del golpe decide qué modos suenan; los agudos callan antes
    const am = Math.pow(q.b, i) * (.25 + Math.abs(Math.sin(Math.PI * pos * (i + 1)))) * rnd(.6, 1.2), tau = q.t * rnd(.7, 1.3) / (1 + f / 5200), w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (tau * sr)), c = 2 * k * Math.cos(w), k2 = k * k;
    let y1 = am * Math.sin(w) * k, y2 = 0; for (let j = 0; j < n; j++) { const y = c * y1 - k2 * y2; a[j] += y2; y2 = y1; y1 = y; }
  });
  let lp = 0; const m = sr * .018 | 0; for (let j = 0; j < m; j++) { const e = Math.pow(1 - j / m, 3); lp += ((Math.random() * 2 - 1) - lp) * .7; a[j] += lp * e * q.n * 3; }
  return normal(a);
}
function normal(a, pico = .9) { let m = 1e-6; for (const v of a) m = Math.max(m, Math.abs(v)); const n = a.length, f = Math.min(n, 900); for (let i = 0; i < n; i++) a[i] *= pico / m * (i > n - f ? (n - i) / f : 1); return a; }
const suma = (a, b, en, k) => { for (let i = 0, j = en | 0; i < b.length && j < a.length; i++, j++) a[j] += b[i] * k; };

// Chirrido: el metal se engancha y suelta muchas veces por segundo, y la chapa resuena con cada tirón
function chirrido(sr, d, f0, f1, aspero, modos) {
  const n = sr * d | 0, a = new Float32Array(n), R = modos.map(f => ({ f: f * rnd(.96, 1.04), y1: 0, y2: 0 })); let fase = 0, jit = 0;
  for (const m of R) { const k = Math.exp(-1 / (.012 * sr)); m.c = 2 * k * Math.cos(2 * Math.PI * m.f / sr); m.k = k * k; }
  for (let i = 0; i < n; i++) { const u = i / n; jit += (Math.random() - .5) * .02 - jit * .002; fase += (f0 + (f1 - f0) * u) * (1 + jit * aspero * 6) / sr; let x = (Math.random() * 2 - 1) * .12 * aspero; if (fase >= 1) { fase -= 1; x += rnd(.5, 1); } const e = Math.sin(Math.PI * Math.pow(u, .6)); let s = 0; for (const m of R) { const y = m.c * m.y1 - m.k * m.y2 + x * e; m.y2 = m.y1; m.y1 = y; s += y; } a[i] = s; }
  return normal(a);
}
function hidraulico(sr, d, f0, f1) { const n = sr * d | 0, a = new Float32Array(n); let f = 0, g = 0, lp = 0, lp2 = 0; for (let i = 0; i < n; i++) { const u = i / n, fr = f0 + (f1 - f0) * (u * u * (3 - 2 * u)); f += fr / sr; g += (fr / 9) / sr; const e = Math.min(1, u * 14) * Math.min(1, (1 - u) * 5), bomba = .65 + .35 * Math.sin(6.283 * g); lp += ((Math.random() * 2 - 1) - lp) * .22; lp2 += (lp - lp2) * .05; a[i] = e * bomba * (.34 * Math.sin(6.283 * f) + .16 * Math.sin(12.566 * f + .6) + .08 * Math.sin(6.283 * f * 3.02) + (lp - lp2) * .9); } return normal(a, .8); }
function presion(sr, d) { const n = sr * d | 0, a = new Float32Array(n); let lp = 0, hp = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .75 - .6 * u; lp += ((Math.random() * 2 - 1) - lp) * k; hp += (lp - hp) * .06; a[i] = (lp - hp) * Math.pow(1 - u, 1.4) * Math.min(1, u * 40) * (.7 + .3 * Math.sin(u * d * 6.283 * 7)); } return normal(a, .8); }
// muelle: los agudos corren más que los graves por la espiral, y de ahí el «boing»
function muelle(sr, d, f0) { const n = sr * d | 0, a = new Float32Array(n); for (let k = 0; k < 7; k++) { let f = 0; const b = f0 * (1 + k * .73) * rnd(.97, 1.03), am = Math.pow(.72, k), va = rnd(6, 11); for (let i = 0; i < n; i++) { const t = i / sr; f += b * (1 + 1.6 * Math.exp(-t * 26) + .05 * Math.sin(6.283 * va * t)) / sr; a[i] += am * Math.sin(6.283 * f) * Math.exp(-t * (5 + k * 2.2)); } } return normal(a, .8); }
function gota(sr, f0, f1, d, cuerpo) { const n = sr * d | 0, a = new Float32Array(n); let f = 0; for (let i = 0; i < n; i++) { const u = i / n; f += (f0 + (f1 - f0) * Math.pow(u, .5)) / sr; a[i] = Math.sin(6.283 * f) * Math.exp(-u * cuerpo) * Math.min(1, i / 60); } return normal(a, .8); }

export function fabricar(ctx) {
  const sr = ctx.sampleRate, B = {}, buf = a => { const b = ctx.createBuffer(1, a.length, sr); b.copyToChannel(a, 0); return b; }, crudo = {};
  for (const [n, q] of Object.entries(PIEZAS)) { crudo[n] = Array.from({ length: n === 'tuerca' ? 8 : 5 }, () => modal(sr, q)); B['m_' + n] = crudo[n].map(buf); }
  const uno = n => crudo[n][Math.random() * crudo[n].length | 0];
  // tornillería que se desparrama: cada tuerca rebota cada vez más seguido
  B.m_tornillos = Array.from({ length: 4 }, () => { const a = new Float32Array(sr * 1.7); for (let i = 0; i < 24; i++) { let t = rnd(0, .45) * Math.random(), h = rnd(.12, .3), v = rnd(.3, 1); const s = uno('tuerca'); for (let k = 0; k < 6 && t < 1.55; k++) { suma(a, s, t * sr, v); t += h; h *= .62; v *= .6; } } return buf(normal(a, .8)); });
  // derrumbe: baldas, botes y cubetas, con la tornillería detrás
  B.m_derrumbe = Array.from({ length: 2 }, () => { const a = new Float32Array(sr * 3); suma(a, uno('carcasa'), 0, 1.3); for (let i = 0; i < 34; i++) { const t = Math.pow(Math.random(), 2.2) * 1.9; suma(a, uno(['chapa', 'viga', 'lata', 'barra', 'engranaje', 'lata', 'chapa'][i % 7]), t * sr, rnd(.25, .8) * (1.15 - t * .45)); } for (let i = 0; i < 70; i++) { const t = .1 + Math.pow(Math.random(), 1.6) * 2.6; suma(a, uno('tuerca'), t * sr, rnd(.08, .3)); } return buf(normal(a)); });
  B.m_rejilla = Array.from({ length: 5 }, () => { const a = new Float32Array(sr * .7); let t = 0; for (let i = 0; i < 11; i++) { suma(a, uno(i % 3 ? 'lata' : 'tuerca'), t * sr, rnd(.4, 1) * Math.pow(.84, i)); t += rnd(.008, .03) * (1 + i * .16); } return buf(normal(a, .8)); });
  B.m_muelle = [170, 215, 260, 320].map(f => buf(muelle(sr, .75, f * rnd(.95, 1.05))));
  // traqueteo: media docena de piezas flojas que siguen bailando después del golpe
  B.m_traqueteo = Array.from({ length: 5 }, (_, j) => { const a = new Float32Array(sr * 1.1), paso = rnd(.045, .08); for (let i = 0; i < 13; i++) { const t = i * paso * (1 - i * .018) + rnd(0, .018); if (t < .8) suma(a, uno(['lata', 'tuerca', 'cazo', 'tubo', 'lata'][(i * (j + 2)) % 5]), t * sr, rnd(.3, 1) * Math.pow(.85, i)); } return buf(normal(a, .75)); });
  B.m_cadena = Array.from({ length: 3 }, () => { const a = new Float32Array(sr * .8); for (let i = 0; i < 15; i++) suma(a, uno('tuerca'), (i * .032 + rnd(0, .02)) * sr, rnd(.2, .7)); return buf(normal(a, .7)); });
  B.m_arrastre = Array.from({ length: 4 }, () => buf(chirrido(sr, rnd(.42, .56), rnd(70, 110), rnd(45, 70), 1, [310, 520, 870, 1430, 2600])));
  B.m_chirrido = Array.from({ length: 3 }, () => buf(chirrido(sr, rnd(.3, .5), rnd(420, 560), rnd(620, 900), .35, [980, 1720, 2900, 4300])));
  B.m_desgarro = Array.from({ length: 3 }, () => { const a = chirrido(sr, .62, rnd(150, 210), rnd(38, 60), 1.4, [190, 420, 760, 1300, 2300]); suma(a, uno('chapa'), 0, .7); for (let i = 0; i < 6; i++) suma(a, uno('tuerca'), rnd(.05, .4) * sr, rnd(.15, .4)); suma(a, uno('barra'), .3 * sr, .5); return buf(normal(a)); });
  B.m_servo = [[95, 180], [120, 230], [170, 110]].map(([a, b]) => buf(hidraulico(sr, .7, a, b))); B.m_carga = [buf(hidraulico(sr, .55, 90, 420)), buf(hidraulico(sr, .55, 80, 370))];
  B.m_presion = [.5, .8, 1.3].map(d => buf(presion(sr, d))); B.m_gota = [0, 1, 2].map(() => buf(gota(sr, rnd(620, 760), rnd(1500, 1900), .11, 5)));
  B.m_motor = [(() => { const n = sr * 2, a = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; lp += ((Math.random() * 2 - 1) - lp) * .1; a[i] = (.4 * Math.sin(6.28318 * 58 * t) + .25 * Math.sin(6.28318 * 116 * t + .4) + .12 * Math.sin(6.28318 * 174.5 * t) + .5 * lp) * (.7 + .3 * Math.sin(6.28318 * 7 * t)); } return buf(normal(a, .6)); })()];
  return B;
}
