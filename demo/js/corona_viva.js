// La Corona que responde: lo del pueblo que El Rey se ha llevado, en el camino hasta él, con curas y balas para la pelea. Todos los textos son [PROPUESTA].
// Mientras dura la pelea solo se ofrece lo útil. Posiciones: assets/lugares/corona/lugar.json y tools/demo/corona.py.
import { explorar } from './explora.js';

export function vivir(ctx) {
  const { G, J, SO } = ctx, X = G.explora = explorar({ ...ctx, lugar: 'corona' });
  const calma = () => !G.rey || ['sentado', 'muerto', 'libre'].includes(G.rey.est);
  const di = l => { if (G.trama?.di) G.trama.di(l); else for (const [q, t] of l) X.dice(t, q); };
  const vistos = new Set(), nota = (f, s) => SO?.pitido?.(f, f, s, .1);
  /** se puede repetir: la frase sale la primera vez de cada visita */
  const cosa = (id, p, que, extra, frase) => ({ id, p, que, radio: 2, fino: .88, veces: Infinity, sinPared: true, si: calma, ...extra, hace: () => { extra.hace?.(); if (!vistos.has(id)) { vistos.add(id); di(frase); } } });
  /** útil: una sola vez, y también en mitad de la pelea */
  const util = (id, p, que, extra, frase) => ({ id, p, que, radio: 2, fino: .85, seg: .7, sinPared: true, roce: ['m_lata', { v: .15 }], son: ['m_chapa', { v: .3 }], ...extra, hace: () => { extra.hace?.(); if (frase) di(frase); } });

  X.pon(
    cosa('c_letrero', [1.36, 1.5, 16.5], 'Raspar la plantilla', { seg: 1.4, roce: ['m_tuerca', { v: .2 }] }, [['DAVE', 'Debajo de LÁZARO hay pintura verde. Es la persiana de la panadería.', 3.2]]),
    cosa('c_persiana', [-1.36, 1.3, 19.6], 'Golpear la chapa', { son: ['m_plancha', { v: .35, r: 1.3 }] }, [['DAVE', 'Puertas de coche, persianas, buzones. Esto era una calle.', 2.8]]),
    util('c_alcoba', [-2.2, 1.2, 13.2], 'Registrar el hueco', { radio: 2.3, da: { balas: 8, trapo: 1 } }, [['DAVE', 'Cartuchos en una caja de puros. Alguien los escondió bien.', 2.8]]),
    cosa('c_rueda', [-3.35, .6, 4], 'Empujar la rueda', { son: ['m_cadena', { v: .35 }] }, [['DAVE', 'El columpio del patio. Se ha traído hasta el columpio.', 2.6]]),
    cosa('c_nota', [-.21, .82, .03], 'Leer el papel de la mesa', { radio: 1.9, fino: .93, sabe: ['Un papel en la mesa', '«Van 3», con la letra de Antonio.'] }, [['DAVE', 'La letra de Antonio. Se ha llevado hasta las cuentas del bar.', 3]]),
    cosa('c_vaso', [.2, .86, .25], 'Mirar el vaso', { radio: 1.9, fino: .94 }, [['DAVE', 'Una pegatina. Es lo único que no lleva LÁZARO encima.', 2.8]]),
    cosa('c_pez', [-3.1, 1.2, -5.95], 'Dar unos golpecitos a la pecera', { son: ['cristal', { v: .12, r: 1.6 }] }, [['DAVE', 'Un pez solo. Alguien le sigue echando de comer.', 2.6]]),
    cosa('c_micro', [-1.28, 1.25, -7.06], 'Soplar en el micrófono', { radio: 2.1, hace: () => { nota(210, .5); J.ruido = 6; } }, [['DAVE', 'Es el micro de las rifas de la feria.', 2.2]]),
    cosa('c_fuego', [-2.95, .95, 6.9], 'Calentarte las manos', { seg: 1.5, roce: ['m_gota', { v: .08, r: .5 }] }, [['DAVE', 'Arde madera de los bancos de la plaza. Aún se lee un nombre rayado.', 3.2]]),
    util('c_bidon', [6.8, 1, 2], 'Mirar detrás del bidón', { da: { balas: 6, chapa: 1 } }),
    util('c_guantera', [3.66, 1.1, .2], 'Abrir la guantera', { da: { balas: 8 } }, [['DAVE', 'El coche del cartero. Con el sello del pueblo en la guantera.', 2.8]]),
    util('c_botiquin', [-3.66, 1.1, 5], 'Abrir el maletero', { hace: () => J.curar(50) }, [['DAVE', 'El botiquín de la escuela. Esparadrapo y mercromina. Algo hace.', 3]]),
    util('c_botiquin2', [-3.66, 1.1, -5], 'Sacar el botiquín del coche', { hace: () => J.curar(50) }),
    util('c_furgoneta', [-8.6, 1, 4.1], 'Registrar la furgoneta', { radio: 2.3, da: { balas: 8, pila: 1 } }, [['DAVE', 'La furgoneta del tapicero. Sin asientos y sin bocinas.', 2.6]])
  );
  return X;
}
