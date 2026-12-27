// El carguero que responde: cajas de reparto con su etiqueta, los estantes del rincón y el pasillo. Cada caja es una decisión:
// abrirla despacio (callado, entero) o reventarla de un toque (ya, medio premio y ruido). Con la lista pasando, el ruido te descubre aunque estés escondido.
// El reparto cambia en cada partida. Los textos de las etiquetas son [PROPUESTA].
import * as THREE from 'three';
import { escuchaEncargos } from './encargos.js';

export function vivir({ X, scene, salas, vestir }) {
  const mats = {}, mat = s => mats[s] ||= (() => { const m = new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: .85 }); vestir(m, 'aire', { sala: salas.find(q => q.n === s), clave: 'viva' }); return m; })();
  /** la etiqueta blanca pegada: lo que dice que ahí se puede mirar. ry: hacia dónde da la cara */
  const etiqueta = (s, [x, y, z], ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .13, .008), mat(s)); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  const Z = 0, E = Math.PI / 2;
  const caja = (id, p, ry, rotulo, sabe, s = 'bodega') => { etiqueta(s, p, ry); return { id, p, radio: 1.8, fino: .82, seg: 2.4, que: 'Abrir sin ruido', roce: ['m_chapa', { v: .08, r: .7 }], son: ['recoger', { v: .3 }], sabe, dice: rotulo,
    toque: { que: 'Reventar la tapa', son: ['golpeSeco', { v: .6, r: .9 }], ruido: 9, dice: rotulo, sabe } }; };
  const lee = (id, p, ry, titulo, cuerpo, sabe, s = 'bodega') => { etiqueta(s, p, ry); return { id, p, radio: 1.8, fino: .84, que: 'Leer el albarán', veces: Infinity, lee: { titulo, cuerpo }, sabe }; };
  const cajas = [
    caja('v_c1', [2.9, 1.1, -.78], Z, 'FERRETERÍA · 1 caja, surtida.', null),
    caja('v_c2', [3.85, 1.1, -.58], Z, 'BOTIQUÍN DEL COLEGIO · sin estrenar.', null),
    caja('v_c3', [-3.1, 1.1, -14.48], Z, 'TRASTERO 4.º B · no se sabe.', null),
    caja('v_c4', [3.4, 1.1, -14.38], Z, 'ARMERÍA DEL COTO · cartuchos, varios.', null),
    caja('v_c5', [2.4, 1.1, -28.18], Z, 'TALLER MECÁNICO · caja de abajo.', null),
    caja('v_c6', [6.57, 1.1, -17.4], E, 'ESTANCO · 1 cajón.', null),
    caja('v_c7', [6.7, 1.12, -.68], Z, 'GUANTERAS · 40 ud. revueltas.', null),
    caja('v_c8', [-4.7, 1.12, -1.78], Z, 'PESCADERÍA · hielo aparte.', null),
    caja('v_r1', [-6.37, 1.15, -20.6], E, 'DEVOLUCIONES · pendiente.', null, 'rincon'),
    caja('v_r2', [-6.37, 1.15, -24.7], E, 'SIN DUEÑO CONOCIDO · pilas.', null, 'rincon'),
    caja('v_r3', [-3.95, 1.15, -24.52], Z, 'REPUESTOS · no tocar (Capataz).', null, 'rincon'),
    caja('v_tripu', [3.9, 1.12, -28.34], Z, 'DE LA TRIPULACIÓN · cuando había.', ['La caja de la tripulación', 'Aquí hubo tripulación. Dejaron esto sin abrir.'])
  ];
  escuchaEncargos((q, t) => X.dice(t, q));
  X.pon(cajas,
    lee('v_cartas', [3.9, .62, -28.34], Z, 'LUIS MARI · correos', 'Una saca atada con su etiqueta.\nTres sobres con tu calle: el bar, el portal de las bombonas y la puerta de Hank.', ['La saca de Luis Mari', 'Tres cartas para tu calle. Te las llevas.']),
    lee('v_albaran', [-3.07, .75, -3.5], E, 'Albarán de recogida', 'Recogida 3:12. Todo lo del pueblo que no se mueva.\nLo que se mueva, también.\nEntrega: arriba.', ['El albarán', 'Lo recogen todo a la misma hora y lo suben.']),
    lee('v_parte', [-6.37, 1.45, -22.1], E, 'Parte del almacén', 'Cuatrocientos ganchos. Uno libre.\nNota del encargado: «El que falte, que se presente. No se admiten excusas ni bajas».', ['El gancho libre', 'Cuatrocientos ganchos y uno sin nada. Lo tienen apuntado.'], 'rincon'),
    { id: 'v_estanteria', p: [.95, 1.15, 3.1], radio: 1.7, que: 'Mirar en la estantería', seg: 1.2, roce: ['m_lata', { v: .12 }], son: ['recoger', {}] });
  X.reparte(['v_c1', 'v_c2', 'v_c3', 'v_c4', 'v_c5', 'v_c6', 'v_c7', 'v_c8', 'v_r1', 'v_r2', 'v_r3', 'v_tripu', 'v_estanteria'],
    [{ chapa: 2 }, { trapo: 2 }, { pieza: 'muelle' }, { balas: 8 }, { pieza: 'tubo' }, { balas: 6, trapo: 1 }, { pieza: 'altavoz' }, { bujia: 2 }, { balas: 6 }, { pila: 2 }, { pieza: 'foco' }, { balas: 4, chapa: 1 }, { pila: 1, trapo: 1 }]);
  // reventada: la mitad de lo que había
  for (const p of cajas) p.toque.da = Object.fromEntries(Object.entries(p.da).map(([k, n]) => [k, typeof n === 'number' ? Math.ceil(n / 2) : n]));
}
