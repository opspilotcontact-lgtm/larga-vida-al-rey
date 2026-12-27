// Lo que cuenta la sala: pintura de almacén, manchas, huellas y cuentas. Todo se mezcla sobre lo ya pintado (2·src·dst), así que toma la luz horneada sin calcularla.
import * as THREE from 'three';
import { nubes } from './pintura.js';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, su = t => t * t * (3 - 2 * t);
const NEGRA = '"Arial Black", Impact, sans-serif', ESTRECHA = 'Impact, "Arial Black", sans-serif', MANO = '"Ink Free", "Segoe Print", "Comic Sans MS", cursive';
const azar = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- plantillas: cada una es una máscara. Rojo = primer color, verde = segundo, que va encima. [ancho, alto, desgaste 0..1, dibujo]
const A = '#f00', B = '#0f0', pluma = (g, r) => ({
  linea(P, a, col = A, t = 2) { g.strokeStyle = col; g.lineWidth = a; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, y], i) => { x += (r() - .5) * t; y += (r() - .5) * t; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); },
  /** texto encajado a lo ancho; `puente` corta las letras cerradas como una plantilla de verdad */
  texto(t, f, x, y, w, h, col = A, puente = 0) {
    g.font = `${h}px ${f}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const m = g.measureText(t), k = w / m.width, alto = m.actualBoundingBoxAscent, e = h / alto; g.save(); g.translate(x, y + h); g.scale(k, e); g.fillStyle = col; g.fillText(t, 0, 0);
    if (puente) { let q = 0; g.globalCompositeOperation = 'source-over'; g.fillStyle = puente === 2 ? A : '#000'; for (const c of t) { const a = g.measureText(c).width; if (/[OÁADPRGQ9068]/.test(c)) g.fillRect(q + a * .5 - h * .028, -alto * 1.3, h * .056, alto * 1.4); q += a; } } g.restore();
  }
});
const HOJA = {
  zona: [832, 220, .3, (g, w, h, r, p) => p.texto('ZONA 3', ESTRECHA, 16, 14, w - 32, h - 28, A, 1)],
  flecha: [168, 384, .36, (g, w, h) => { g.fillStyle = A; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 8, 150); g.lineTo(8, 150); g.fill(); g.fillRect(w * .32, 166, w * .36, h - 176); }],
  linea: [32, 480, .62, (g, w, h) => { g.fillStyle = A; g.fillRect(4, 4, w - 8, h - 8); }],
  arrastre: [128, 1000, .3, (g, w, h, r, p) => {                 // dos talones de hierro: goma sucia y rayas vivas
    for (const c of [.24, .74]) { for (let i = 0; i < 26; i++) { const x = w * c + (r() - .5) * 26, a = r() * .25, b = .6 + r() * .4, P = []; for (let t = a; t <= b; t += .04) P.push([x + Math.sin(t * 7 + i) * 2.5, 10 + t * (h - 20)]); g.globalAlpha = .1 + r() * .22; p.linea(P, 2 + r() * 7, A, 1.5); } for (let i = 0; i < 7; i++) { const x = w * c + (r() - .5) * 20, a = r() * .7, b = a + .1 + r() * .25, P = []; for (let t = a; t <= b; t += .03) P.push([x + Math.sin(t * 7) * 2.5, 10 + t * (h - 20)]); g.globalAlpha = .5; p.linea(P, 1.2, B, .8); } } g.globalAlpha = 1; }],
  bota: [88, 224, .5, (g, w, h) => {
    g.fillStyle = A; g.beginPath(); g.ellipse(w * .5, h * .3, w * .4, h * .27, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * .47, h * .83, w * .3, h * .13, 0, 0, 7); g.fill(); g.fillRect(w * .28, h * .4, w * .36, h * .3);
    g.fillStyle = '#000'; for (let y = 14; y < h; y += 19) { g.save(); g.translate(w / 2, y); for (const s of [-1, 1]) { g.save(); g.rotate(s * .3); g.fillRect(s > 0 ? 3 : -w, -3, w - 3, 6); g.restore(); } g.restore(); } g.fillRect(0, h * .6, w, h * .09); }],
  pata: [104, 236, .5, (g, w, h) => { g.globalAlpha = .45; g.fillStyle = A; g.fillRect(4, 6, w - 8, h - 12); g.globalAlpha = 1; for (let i = 0; i < 7; i++) g.fillRect(4, 14 + i * (h - 40) / 6.2, w - 8, 15); }],
  peligro: [832, 320, .22, (g, w, h, r, p) => {
    g.fillStyle = A; g.fillRect(8, 8, w - 16, h - 16); g.strokeStyle = B; g.lineWidth = 9; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = B; g.beginPath(); g.moveTo(150, 52); g.lineTo(252, 236); g.lineTo(48, 236); g.fill(); g.fillStyle = A; g.beginPath(); g.moveTo(150, 90); g.lineTo(224, 222); g.lineTo(76, 222); g.fill();
    g.fillStyle = B; g.fillRect(120, 176, 60, 34); p.linea([[150, 122], [150, 150]], 7, B, 0); p.linea([[122, 178], [150, 150], [178, 178]], 6, B, 0); p.texto('PELIGRO', NEGRA, 284, 56, 490, 104, B); p.texto('CARGA SUSPENDIDA', NEGRA, 284, 190, 490, 46, B); p.linea([[56, 268], [776, 268]], 8, B, 0); }],
  entrar: [704, 260, .3, (g, w, h, r, p) => { g.strokeStyle = A; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); p.texto('NO ENTRAR', NEGRA, 48, 46, w - 96, 82, A, 1); p.texto('SOLO', NEGRA, 176, 150, w - 352, 66, A, 1); }],
  kilos: [512, 160, .28, (g, w, h, r, p) => p.texto('90 KG MÁX.', NEGRA, 14, 46, w - 28, 92, A, 1)],
  chorroA: [304, 288, 0, (g, w, h, r) => chorrear(g, w, h, r, 24)],
  chorroB: [104, 336, 0, (g, w, h, r) => chorrear(g, w, h, r, 9)],
  rayas: [592, 168, .3, (g, w, h, r, p) => { for (let i = 0; i < 23; i++) { const G = i / 5 | 0, k = i % 5, x = 22 + G * 116; k < 4 ? p.linea([[x + k * 20, 30 + r() * 8], [x + k * 20 - 4, 128 + r() * 12]], 5.5) : p.linea([[x - 14, 112], [x + 76, 50]], 5.5); } }],
  altura: [288, 512, .16, (g, w, h, r, p) => { g.fillStyle = A; g.textBaseline = 'alphabetic'; p.linea([[14, 6], [14, h - 6]], 3, A, 1); for (const [n, a, m] of TALLAS) { const y = 6 + (1.47 - m) / .5 * (h - 12); p.linea([[8, y], [100, y - 2]], 4.5, A, 1.5); g.font = `italic 46px ${MANO}`; g.save(); g.translate(108, y + 13); g.rotate((r() - .5) * .12); g.fillText(`${n}, ${a}`, 0, 0); g.fillText(`${n}, ${a}`, .8, .6); g.restore(); } }],
  taza: [128, 128, 0, (g, w, h, r) => { g.lineCap = 'butt'; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, v = .5 + .5 * Math.sin(a * 1.5 + 1); g.globalAlpha = .18 + .75 * v * v; g.strokeStyle = A; g.lineWidth = 3 + 4 * v; g.beginPath(); g.arc(64, 64, 50 - (r() < .1 ? 2 : 0), a, a + .105); g.stroke(); } g.globalAlpha = .13; g.fillStyle = A; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill(); g.globalAlpha = 1; }]
};
const TALLAS = [['Dave', 5, 1.08], ['Dave', 7, 1.2], ['Mike', 8, 1.285], ['Mike', 10, 1.4]];
function chorrear(g, w, h, r, n) {
  const k = g.createLinearGradient(0, 0, 0, h * .35); k.addColorStop(0, 'rgba(255,0,0,.45)'); k.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = k; g.fillRect(6, 0, w - 12, h * .35);
  for (let i = 0; i < n; i++) { const x = 8 + r() * (w - 16), l = h * (.32 + .65 * r() * r()), a = 2 + r() * 9, c = g.createLinearGradient(0, 0, 0, l); c.addColorStop(0, `rgba(255,0,0,${.35 + r() * .4})`); c.addColorStop(.7, 'rgba(255,0,0,.28)'); c.addColorStop(.94, 'rgba(255,0,0,.5)'); c.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = c; g.beginPath(); g.moveTo(x - a, 0); g.quadraticCurveTo(x - a * .3, l * .3, x - a * .35, l); g.lineTo(x + a * .35, l); g.quadraticCurveTo(x + a * .3, l * .3, x + a, 0); g.fill(); }
  const L = g.createLinearGradient(0, 0, w, 0); for (const [t, a] of [[0, 1], [.12, 0], [.88, 0], [1, 1]]) L.addColorStop(t, `rgba(0,0,0,${a})`); g.fillStyle = L; g.fillRect(0, 0, w, h);
}
const ANCHO = 2048, ALTO = 1024;
// dónde va cada plantilla en la hoja, con 12 píxeles de aire para que no se mezclen al reducir
const SITIO = { zona: [6, 6], entrar: [850, 6], bota: [1566, 6], pata: [1666, 6], linea: [1870, 6], arrastre: [1914, 6], peligro: [6, 278], altura: [850, 278], flecha: [1150, 278], chorroA: [1330, 278], chorroB: [1646, 278], taza: [1330, 578], rayas: [6, 610], kilos: [6, 790] };
export const repartir = () => Object.fromEntries(Object.keys(SITIO).map(n => [n, [...SITIO[n], HOJA[n][0], HOJA[n][1]]]));
export function pintarHoja(g, R) {
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, ANCHO, ALTO); let s = 11;
  for (const n in R) { const [x, y, w, h] = R[n], r = azar(s += 17); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); HOJA[n][3](g, w, h, r, pluma(g, r)); g.restore(); }
  const I = g.getImageData(0, 0, ANCHO, ALTO), D = I.data, nu = nubes(77); for (const n in R) { const [x, y, w, h] = R[n], d = HOJA[n][2]; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = (j * ANCHO + i) * 4; if (!(D[o] | D[o + 1])) continue; const v = nu(i, j) * .4 + nu(i * .61 | 0, j * .61 | 0) * .35 + nu(j * 3, i * 3) * .25, k = d ? su(C((v - .1 - d * .55) / .1 + .5, 0, 1)) : .45 + .55 * v; D[o] *= k; D[o + 1] *= k; } } return I;
}

// ---- colores: en pintura, el albedo al que se quiere llegar; en mancha, por cuánto se multiplica lo de debajo
const OCRE = [.29, .16, .022], HUESO = [.4, .36, .27], NEGRO = [.014, .012, .01], ROJO = [.26, .028, .018], TIZA = [.5, .48, .42], BARRO = [.42, .35, .27], ACEITE = [.2, .18, .16], OXIDO = [.5, .36, .24], GOMA = [.34, .32, .3], CAFE = [.42, .3, .2];
const S = [0, 1, 0], N = [0, 0, 1], E = [-1, 0, 0], O = [1, 0, 0], M = [0, 0, -1];      // hacia dónde mira cada pared, y el suelo
/** Todo lo que se pega. o = centro, n = normal, giro = hacia dónde apunta lo alto (solo suelo, 0 = −Z), a×h en metros, tipo 1 = pintura, 0 = mancha. */
export const lista = () => {
  const L = [], p = (id, o, n, w, h, a, b, tipo, x = {}) => L.push({ id, o, n, w, h, a, b: b || a, tipo, fuerza: 1, giro: 0, ...x });
  p('zona', [-2.5, 0, .42], S, 1.84, .56, OCRE, null, 1); p('flecha', [.62, 0, .75], S, .42, .96, HUESO, null, 1); p('linea', [1.52, 0, 1.62], S, .09, 3.85, OCRE, null, 1);
  // botas: de la puerta al banco, cada vez con menos barro. Es el camino de todos los días
  for (let i = 0; i < 10; i++) p('bota', [1.13 + (i % 2 ? .1 : -.1) + Math.sin(i * .5) * .03, 0, 3.42 - i * .64], S, .112, .29, BARRO, null, 0, { fuerza: .95 - i * .085, giro: (i % 2 ? -.12 : .12), espejo: i % 2 });
  // el R-7 volviendo solo a su grúa desde la pizarra: pasos de 42 cm, con la derecha más floja
  for (let i = 0; i < 5; i++) p('pata', [.7 - i * .4, 0, -1.92 + (i % 2 ? -.16 : .16) - i * .015], S, .15, .345, ACEITE, null, 0, { fuerza: i % 2 ? .5 : .9, giro: Math.PI / 2 + (i % 2 ? .05 : -.03) });
  p('peligro', [-5, 2.72, -1.72], O, 1.3, .5, [.42, .25, .03], NEGRO, 1); p('kilos', [-5, 2.46, -.12], O, .8, .25, NEGRO, null, 1); p('entrar', [2.4, 1.98, 4], M, 1.14, .42, ROJO, null, 1);
  p('chorroA', [5, .62, .42], E, .95, .9, OXIDO, null, 0); p('chorroB', [5, .66, 2.74], E, .28, .82, OXIDO, null, 0, { fuerza: .8, espejo: 1 }); p('chorroB', [1.1, 2.82, -4], N, .32, 1.03, OXIDO, null, 0); p('chorroB', [2.6, 2.8, -4], N, .28, 1.06, OXIDO, null, 0, { fuerza: .7, espejo: 1 });
  p('rayas', [-.98, .66, -4], N, .7, .2, TIZA, null, 1, { fuerza: .85 }); p('altura', [-1.75, 1.22, 3.86], M, .28, .5, TIZA, null, 1, { fuerza: .9 });
  for (const [x, z, f, g] of [[2.32, -3.28, .9, 0], [1.82, -3.265, .6, 2], [3.24, -3.47, .75, 4]]) p('taza', [x, .936, z], S, .086, .086, CAFE, null, 0, { fuerza: f, giro: g, suelto: 1 }); return L;
};
/** Arrastraron algo pesado de la puerta a la grúa: por dónde pasó (x, z) y qué ancho deja. */
export const ARRASTRE = { via: [[-.35, 3.72], [-.42, 2.7], [-.62, 1.6], [-1.02, .5], [-1.5, -.45], [-2.02, -1.15]], ancho: .44 };

/** esquinas de una calcomanía, separada `d` de su superficie: abajo-izq, abajo-der, arriba-der, arriba-izq */
export function esquinas(q, d = .0012) { const n = new V3(...q.n), v = q.n[1] ? new V3(-Math.sin(q.giro), 0, -Math.cos(q.giro)) : new V3(0, 1, 0), u = v.clone().cross(n), c = new V3(...q.o).addScaledVector(n, d); return [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([a, b]) => c.clone().addScaledVector(u, a * q.w).addScaledVector(v, b * q.h)); }
export function tira(n = 28, d = .0012) { const c = new THREE.CatmullRomCurve3(ARRASTRE.via.map(([x, z]) => new V3(x, d, z)), false, 'centripetal'), F = []; for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), g = c.getTangentAt(t), l = new V3(-g.z, 0, g.x).multiplyScalar(ARRASTRE.ancho / 2); F.push([p.clone().sub(l), p.clone().add(l), t]); } return F; }

/** Cómo se lee la textura de una malla de la sala en un punto: devuelve f(p) → [u, v], válida en todo el plano que pasa por él. */
export function lector(malla) {
  malla.updateWorldMatrix(true, false); const g = malla.geometry, P = g.attributes.position, U = g.attributes.uv, I = g.index, n = P.count, W = Array.from({ length: n }, (_, i) => new V3().fromBufferAttribute(P, i).applyMatrix4(malla.matrixWorld)), e1 = new V3(), e2 = new V3(), no = new V3(), w = new V3();
  return (o, nor) => {
    for (let i = 0; i < I.count; i += 3) {
      const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), A0 = W[a]; w.subVectors(o, A0); if (Math.abs(w.dot(nor)) > .012) continue; e1.subVectors(W[b], A0); e2.subVectors(W[c], A0); no.crossVectors(e1, e2); if (Math.abs(no.dot(nor)) < .98 * no.length() || no.lengthSq() < 1e-12) continue;
      const d11 = e1.dot(e1), d12 = e1.dot(e2), d22 = e2.dot(e2), D = d11 * d22 - d12 * d12, bar = p => { w.subVectors(p, A0); const x = w.dot(e1), y = w.dot(e2); return [(d22 * x - d12 * y) / D, (d11 * y - d12 * x) / D]; }, [s, t] = bar(o); if (s < -.001 || t < -.001 || s + t > 1.001) continue;
      const E1 = e1.clone(), E2 = e2.clone(); return p => { e1.copy(E1); e2.copy(E2); const [x, y] = bar(p); return [U.getX(a) + x * (U.getX(b) - U.getX(a)) + y * (U.getX(c) - U.getX(a)), U.getY(a) + x * (U.getY(b) - U.getY(a)) + y * (U.getY(c) - U.getY(a))]; };
    } return null;
  };
}

/** Se llama con la sala ya en la escena y antes de sondear(). gM no hace falta: la luz la pone lo que hay debajo. */
export function detalles(scene, info, gM) {
  const R = repartir(), lz = document.createElement('canvas'); lz.width = ANCHO; lz.height = ALTO; const tx = new THREE.DataTexture(new Uint8Array(pintarHoja(lz.getContext('2d', { willReadFrequently: true }), R).data.buffer), ANCHO, ALTO); tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.anisotropy = 8; tx.needsUpdate = true;
  const bases = {}; scene.traverse(o => { if (!o.isMesh || !o.material.map) return; for (let q = o; q; q = q.parent) if (q.name === 'piso' || q.name === 'muros') { bases[q.name] ||= o; break; } });
  // si alguien mueve los muebles, lo pintado en el suelo que caiga debajo desaparece en vez de asomar
  const tapado = q => q.n[1] && q.o[1] < .01 && info?.cols?.some(c => c.mat !== 'pared' && c.min[1] < .01 && q.o[0] > c.min[0] && q.o[0] < c.max[0] && q.o[2] > c.min[2] && q.o[2] < c.max[2]), T = lista().filter(q => !tapado(q)), mallas = [];
  for (const [nombre, suelo] of [['piso', true], ['muros', false]]) {
    const K = { position: [], normal: [], uv: [], aBase: [], aColA: [], aColB: [], aQue: [] }, idx = [], base = bases[nombre], leer = base && lector(base);
    const vert = (p, n, u, v, f, q) => { K.position.push(p.x, p.y, p.z); K.normal.push(...n); K.uv.push(u / ANCHO, v / ALTO); K.aBase.push(...(f ? f(p) : [0, 0])); K.aColA.push(...q.a); K.aColB.push(...q.b); K.aQue.push(q.tipo, q.fuerza, f ? 1 : 0); };
    for (const q of T) { if ((q.n[1] > 0 && !q.suelto) !== suelo) continue; const [x, y, w, h] = R[q.id], f = leer && !q.suelto ? leer(new V3(...q.o), new V3(...q.n)) : null, b = K.position.length / 3, [i, d] = q.espejo ? [x + w, x] : [x, x + w]; esquinas(q).forEach((p, k) => vert(p, q.n, k === 1 || k === 2 ? d : i, k < 2 ? y + h : y, f, q)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    if (suelo) { const [x, y, w, h] = R.arrastre, q = { a: GOMA, b: [1.9, 1.85, 1.75], tipo: 0, fuerza: 1 }, F = tira(), b = K.position.length / 3; F.forEach(([i, d, t], k) => { vert(i, S, x, y + t * h, null, q); vert(d, S, x + w, y + t * h, null, q); if (k) { const c = b + k * 2; idx.push(c - 2, c - 1, c + 1, c - 2, c + 1, c); } }); }
    const g = new THREE.BufferGeometry(); for (const k in K) g.setAttribute(k, new THREE.Float32BufferAttribute(K[k], k === 'uv' || k === 'aBase' ? 2 : 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { tHoja: { value: tx }, tBase: { value: base?.material.map || tx }, uGasta: { value: suelo ? 1 : 0 } }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec2 aBase; attribute vec3 aColA, aColB, aQue; varying vec2 vUv, vBase; varying vec3 vA, vB, vQue, vNor, vPos;
        void main(){ vUv = uv; vBase = aBase; vA = aColA; vB = aColB; vQue = aQue; vNor = normal; vPos = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.); }`,
      // para pintar de un color hay que saber qué hay debajo: se lee el mismo mapa que usa la sala y se multiplica por lo que falta. El .035 es el brillo del suelo, que no debe multiplicarse
      fragmentShader: `uniform sampler2D tHoja, tBase; uniform float uGasta; varying vec2 vUv, vBase; varying vec3 vA, vB, vQue, vNor, vPos;
        void main(){
          vec2 m = texture2D(tHoja, vUv).rg * vQue.y; vec3 alb = mix(vec3(.3), texture2D(tBase, vBase).rgb, vQue.z); float l = dot(alb, vec3(.2126, .7152, .0722));
          m *= 1. - .72 * vQue.x * uGasta * smoothstep(.085, .118, l);                       // donde el suelo se peló, la pintura se fue con él
          vec3 a = mix(vA, (vA + .02) / (alb + .035), vQue.x), b = mix(vB, (vB + .02) / (alb + .035), vQue.x), f = mix(mix(vec3(1.), min(a, 9.), m.r), min(b, 9.), m.g);
          float roz = pow(1. - abs(dot(normalize(cameraPosition - vPos), vNor)), 4.); f = mix(f, min(f, vec3(1.)), roz * .75);     // al ras manda el reflejo: no se aclara
          gl_FragColor = vec4(f * .5, 1.); }`
    })); m.name = 'detalles_' + nombre; m.renderOrder = -1; m.userData.sinAO = true; m.raycast = () => {}; m.matrixAutoUpdate = false; scene.add(m); mallas.push(m);
  } return mallas;
}
