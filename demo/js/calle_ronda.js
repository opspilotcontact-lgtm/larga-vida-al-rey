// Quién ronda la calle: uno en el patio de Hank y otro por detrás del solar. El camino recto a la casa de Dave no lo pisa ninguno.
import { ronda } from './ronda.js';
import { pelea } from './calle_pelea.js';
export const LIMITES = { x0: -15, x1: 21.5, z0: -16.2, z1: 18.2 };
const PATIO = [[-3.2, -7.6], [-3.2, -10.8]], ATRAS = [[3, 16], [10.5, 16.2], [5.65, 15.2], [-1, 15.8], [-4, 15.6], [2, 16.2]];
export const crear = async ctx => { const n = ctx.G.explora.semilla, gira = (l, k) => [...l.slice(k), ...l.slice(0, k)]; return pelea(ctx, await ronda(ctx, { limites: LIMITES, casa: [-5.2, -3, Math.PI], rondas: [gira(PATIO, 1 + n % 4), gira(ATRAS, n % 5)] })); };
