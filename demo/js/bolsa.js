// Lo que llevas y lo que sabes. Vive en localStorage («demo.mochila»), al lado de la partida, y pasa de un sitio a otro. Sin three.js ni página: la puede usar cualquiera.
//   import { bolsa } from './bolsa.js';
//   bolsa.da({ balas: 4, chapa: 1, pieza: 'muelle', objeto: 'silenciador' })  → apunta y devuelve lo que ha entrado de verdad
//   bolsa.hay('chapa') · bolsa.hay('muelle')       cuántas quedan            bolsa.puede(coste) · bolsa.gasta(coste)   coste = { chapa: 1, muelle: 1 }
//   bolsa.nivel('silenciador')                      0 si no lo tienes         bolsa.sube('silenciador')                 monta o mejora un nivel
//   bolsa.sabe('ruiz', 'Ruiz', 'Barre por la noche.')   lo que se lee en la hoja      bolsa.sabido('ruiz')
//   bolsa.marca('benito', 'cargado') · bolsa.marcado('benito')                 decisiones: quien quiera recordarlas o contestarlas
//   bolsa.lugar('calle')                            { semilla, hechos, n }    lo ya tocado en ese sitio · bolsa.rehaz('calle') lo baraja de nuevo
//   bolsa.alCambiar(f) → quita()  ·  bolsa.nueva()  empezar de cero
const CLAVE = 'demo.mochila', VERSION = 1, MAT = ['balas', 'chapa', 'trapo', 'pila', 'bujia'], TOPE = { balas: 24, chapa: 6, trapo: 6, pila: 4, bujia: 4 };
export const NOMBRES = { balas: ['bala', 'balas', 'una'], chapa: ['chapa', 'chapas', 'una'], trapo: ['trapo', 'trapos', 'un'], pila: ['pila', 'pilas', 'una'], bujia: ['bujía', 'bujías', 'una'], muelle: ['muelle', 'muelles', 'un'], tubo: ['tubo de cobre', 'tubos de cobre', 'un'], oreja: ['oreja de Podenco', 'orejas de Podenco', 'una'], altavoz: ['altavoz', 'altavoces', 'un'], foco: ['foco', 'focos', 'un'], reloj: ['reloj', 'relojes', 'un'] };
const NUM = ['ningún', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
export const cuantas = (k, n) => { const [s, p, u] = NOMBRES[k] || [k, k, 'un']; return n === 1 ? `${u} ${s}` : `${NUM[n] || n} ${p}`; };
const semilla = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch { return Math.random() * 4294967296 >>> 0; } };
const vacia = () => ({ v: VERSION, balas: 0, chapa: 0, trapo: 0, pila: 0, bujia: 0, piezas: {}, objetos: {}, saber: [], marcas: {}, lugares: {}, mundo: null });
const lee = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE)); if (p?.v === VERSION) return { ...vacia(), ...p }; } catch { /* guardado roto o sin permiso: bolsa vacía */ } return vacia(); };
let S = lee(); const oyen = new Set(), guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch { /* navegación privada: dura lo que la página */ } for (const f of oyen) f(S); };

/** las balas que quedaban puestas en el arma al cambiar de sitio (cuentas.js) */
export const CARGADOR = 'demo.cargador';
/** las balas se racionan: con poco encima encuentras algo más; con mucho, casi nada. Ni sobran ni faltan */
const raciona = n => { let puestas = 12, d = 'normal'; try { puestas = +(localStorage.getItem(CARGADOR) ?? 12); d = localStorage.getItem('demo.dificultad') || d; } catch { /* sin guardar */ } const t = S.balas + puestas; return Math.max(1, Math.round(n * (t < 6 ? 1.25 : t < 14 ? 1 : t < 22 ? .6 : .3) * ({ historia: 1.5, dura: .65 }[d] || 1))); };

export const bolsa = {
  get estado() { return S; },
  da(p = {}) { const r = {}; if (p.balas && !p.justas) p = { ...p, balas: raciona(p.balas) }; for (const k of MAT) if (p[k]) { const n = Math.min(p[k], TOPE[k] * (S.objetos.mochila ? 2 : 1) - S[k]); if (n > 0) { S[k] += n; r[k] = n; } } for (const k of [p.pieza, ...(p.piezas || [])].filter(Boolean)) { S.piezas[k] = (S.piezas[k] || 0) + 1; r[k] = (r[k] || 0) + 1; } if (p.objeto && !S.objetos[p.objeto]) { S.objetos[p.objeto] = 1; r.objeto = p.objeto; } guarda(); return r; },
  hay: k => MAT.includes(k) ? S[k] : S.piezas[k] || 0,
  puede: c => Object.entries(c || {}).every(([k, n]) => bolsa.hay(k) >= n),
  gasta(c) { if (!this.puede(c)) return false; for (const [k, n] of Object.entries(c || {})) if (MAT.includes(k)) S[k] -= n; else S.piezas[k] -= n; guarda(); return true; },
  nivel: o => S.objetos[o] || 0,
  sube(o) { S.objetos[o] = (S.objetos[o] || 0) + 1; guarda(); return S.objetos[o]; },
  sabe(id, titulo, texto) { const q = S.saber.find(s => s.id === id); if (q && q.texto === texto) return false; if (q) Object.assign(q, { titulo, texto }); else S.saber.push({ id, titulo, texto }); guarda(); return true; },
  sabido: id => S.saber.some(s => s.id === id),
  marca(k, v = true) { S.marcas[k] = v; guarda(); }, marcado: k => S.marcas[k],
  lugar(n) { return S.lugares[n] ||= { semilla: semilla(), hechos: {}, n: 0 }; },
  hecho(n, id, v = true) { this.lugar(n).hechos[id] = v; guarda(); },
  /** como si hubiera pasado otra gente: todo vuelve a estar por mirar, en otro sitio. Lo que llevas, lo montado y lo que sabes se queda */
  rehaz(n, s = semilla()) { S.lugares[n] = { semilla: s, hechos: {}, n: (S.lugares[n]?.n || 0) + 1 }; guarda(); return S.lugares[n]; },
  mundo(m) { if (m !== undefined) { S.mundo = m; guarda(); } return S.mundo; },
  alCambiar(f) { oyen.add(f); return () => oyen.delete(f); }, guarda, nueva() { S = vacia(); try { localStorage.removeItem(CARGADOR); } catch { /* sin guardar */ } guarda(); }
};
/** lo que ha entrado, dicho en una frase: «Cuatro balas y una chapa» */
export const dicho = r => { const l = Object.entries(r).filter(([k]) => k !== 'objeto').map(([k, n]) => cuantas(k, n)); if (!l.length) return ''; const t = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0]; return t[0].toUpperCase() + t.slice(1) + '.'; };
/** azar que se repite con la misma semilla */
export const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const baraja = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
