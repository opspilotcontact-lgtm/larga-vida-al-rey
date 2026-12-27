// El cuartel que responde: taquillas, cestos, mesas y papeles de quien pasó aquí la noche. Se enchufa al explorar() de trama_cuartel.js; las siete cosas de allí siguen donde estaban.
// El reparto cambia en cada partida (semilla del lugar en la bolsa). Los textos de los papeles son [PROPUESTA].
import * as THREE from 'three';
import { escuchaEncargos } from './encargos.js';
const PAPEL = 0xcfc6b0, VERDE = 0x3d4433, MADERA = 0x5d4630;

export function vivir({ X, scene, salas, vestir, mov, oye, J }) {
  const mats = {}, mat = (c, s) => mats[c + s] ||= (() => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .85 }); vestir(m, 'aire', { sala: salas.find(q => q.n === s), clave: 'viva' }); return m; })();
  const caja = (w, h, d, c, s, x, y, z, en = scene, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, s)); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; en.add(m); return m; };
  /** caja con tapa: al abrirla se queda abierta. (x, y, z) es su base */
  const arca = (s, x, y, z, ry = 0, c = VERDE) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); caja(.52, .3, .36, c, s, 0, .15, 0, g); const t = new THREE.Group(); t.position.set(0, .3, -.18); g.add(t); caja(.54, .035, .38, c, s, 0, .018, .18, t); g.updateMatrixWorld(true); return { o: t, eje: 'x', a: -1.9, seg: .6 }; };
  const papel = (id, s, p, ry, titulo, cuerpo, sabe) => { caja(.2, .006, .27, PAPEL, s, p[0], p[1], p[2], scene, ry); return { id, p: [p[0], p[1] + .03, p[2]], radio: 1.9, fino: .84, que: 'Leer el papel', veces: Infinity, lee: { titulo, cuerpo }, sabe }; };
  const registra = (id, p, que, gira, extra = {}) => ({ id, p, que, radio: 1.9, fino: .82, seg: 1.1, roce: ['m_lata', { v: .15 }], son: ['m_chapa', { v: .25 }], gira, ...extra });
  const llave = () => { if (mov.llave_tubo) mov.llave_tubo.visible = false; }, l = X.P.get('llave'); if (l) { l.que = 'Coger la llave de tubo'; l.da = { pieza: 'tubo', chapa: 1 }; l.hace = llave; if (X.hecho('llave')) llave(); }

  escuchaEncargos((q, t) => X.dice(t, q));
  caja(.09, .17, .05, 0x20261c, 'barracones', -14.85, .95, -4.4);      // el walkie colgado
  X.pon(
    // ---- los encargos [PROPUESTA]
    papel('v_percha', 'barracones', [-.9, .03, -11.55], .25, 'La etiqueta de una percha', 'RUIZ, bordado a mano.\nLa percha está vacía.', ['La percha de Ruiz', 'Falta una chaqueta. En la etiqueta pone RUIZ.']),
    { id: 'v_walkie', p: [-14.85, .97, -4.4], radio: 1.9, fino: .85, que: 'Escuchar el walkie', veces: Infinity, sinPared: true, son: ['m_cerrojo', { v: .2, r: 1.8 }], sabe: ['El walkie', '«La chaqueta es de Ruiz. Que se la devuelvas».'], hace: () => X.dice('La chaqueta es de Ruiz. Que se la devuelvas.', 'VARELA') },
    // ---- la lavandería: lo de Asun
    registra('v_cesto', [-9.55, .5, 11.7], 'Registrar el cesto', arca('lavanderia', -9.55, .02, 11.75, Math.PI, MADERA), { roce: ['desenvainar', { v: .1, r: .6 }] }),
    registra('v_caldera', [-9.5, .55, 9.05], 'Mirar detrás de la caldera', arca('lavanderia', -9.5, .2, 9.0, 0), { seg: 1.6 }),
    registra('v_rincon', [-11.65, .45, 11.85], 'Abrir la caja del fondo', arca('lavanderia', -11.65, .02, 11.95, Math.PI / 2)),
    papel('v_doblar', 'lavanderia', [-10.1, 1.12, 4.45], .3, 'Encargos', 'Doce sábanas por cuerda. En la del medio, once.\nLa que falta me la llevo a casa a coserla. Salgo a las seis.\n— A.', ['La sábana que falta', 'En la cuerda del medio hay once. Asun iba a coserla en casa.']),
    // ---- el comedor: una sola puerta. Lo de dentro suena, y al que la guarda le llega
    papel('v_menu', 'comedor', [9.2, .785, 9.55], -.2, 'Menú de la semana', 'Lunes: lentejas. Martes: el de ayer. Miércoles: el de ayer.\nDebajo, con otra letra: «Yo caliento, pero que alguien venga».', ['El comedor', 'La mesa está puesta y la olla fría.']),
    registra('v_bandejas', [6.05, .97, 8.45], 'Mirar entre las bandejas', null, { roce: ['m_plancha', { v: .12, r: 1.4 }], son: ['m_lata', {}], ruido: 8 }),
    registra('v_despensa', [14.45, .45, 11.95], 'Abrir el arcón del fondo', arca('comedor', 14.45, .02, 12.0, Math.PI), { ruido: 8 }),
    registra('v_rancho', [5.6, .45, 11.9], 'Abrir la caja del pan', arca('comedor', 5.6, .02, 11.98, Math.PI, MADERA), { ruido: 7 }),
    registra('v_sitio', [12.25, .5, 8.95], 'Mirar debajo del sitio sin plato', null, { seg: 1.4, roce: ['m_tuerca', { v: .15 }] }),
    // ---- los tres barracones
    registra('v_b1', [-14.4, .5, -11.7], 'Registrar la taquilla', arca('barracones', -14.45, .02, -11.8)),
    registra('v_b2', [-2.6, .5, -11.7], 'Abrir el petate', arca('barracones', -2.6, .02, -11.8), { roce: ['desenvainar', { v: .1, r: .6 }] }),
    registra('v_b3', [4.4, .5, -11.7], 'Registrar la taquilla', arca('barracones', 4.4, .02, -11.8)),
    papel('v_luz', 'barracones', [-6.9, .03, -11.6], .5, 'Cuadrante de puertas', 'EL ÚLTIMO APAGA LA LUZ.\nEsta semana, barracón 2: Ortega.\nAl lado, a lápiz: «Ortega no ha entrado todavía. La dejo encendida».', ['La luz del barracón 2', 'La tenía que apagar el último. Sigue encendida.']),
    papel('v_carta', 'barracones', [2.2, .03, -11.5], -.4, 'Una carta sin mandar', 'Mamá: esta noche toca guardia tranquila. Han traído máquinas para cargar y lo hacen todo ellas.\nEl domingo hay visitas. Trae calcetines.', ['Domingo, visitas', 'Alguien pidió calcetines para el domingo.']),
    // ---- patio, garita y escobas
    registra('v_garita', [-14.55, .85, -3.15], 'Registrar la garita', null),
    registra('v_banqueta', [-7.6, .6, 4.55], 'Mirar debajo de la banqueta', null, { seg: .8 }),
    { id: 'v_escobas', p: [-14.85, 1.1, -5.2], radio: 1.9, que: 'Contar las escobas', veces: Infinity, sabe: ['Trece ganchos', 'Trece ganchos y doce escobas. Falta una.'], dice: 'Trece ganchos. Doce escobas.' },
    { id: 'v_altavoz', p: [-8.75, 2.4, 4], radio: 2.3, fino: .85, seg: 2.4, que: 'Arrancar el altavoz', roce: ['m_tuerca', { v: .25 }], son: ['m_carcasa', { r: 1.2 }], ruido: 9, da: { pieza: 'altavoz' }, sinPared: true },
    // ---- el hangar, detrás de la reja
    registra('v_cuadro', [6.3, 1.45, -1], 'Sacar el fusible del cuadro', null, { seg: 1.8, roce: ['m_tuerca', { v: .25 }], ruido: 8, sinPared: true }),
    registra('v_bidones', [11.2, 1, -10.6], 'Mirar detrás de los bidones', null, { ruido: 7, son: ['golpeSeco', { v: .3 }] })
  );
  X.reparte(['v_cesto', 'v_caldera', 'v_rincon', 'v_bandejas', 'v_despensa', 'v_rancho', 'v_sitio', 'v_b1', 'v_b2', 'v_b3', 'v_garita', 'v_banqueta', 'v_cuadro', 'v_bidones'],
    [{ trapo: 2 }, { pieza: 'muelle' }, { balas: 6 }, { chapa: 1, trapo: 1 }, { balas: 4, chapa: 1 }, { pila: 1 }, { balas: 5 }, { bujia: 1 }, { chapa: 2 }, { balas: 4, trapo: 1 }, { pila: 1, chapa: 1 }, { balas: 6 }, { balas: 5, trapo: 1 }, { chapa: 3 }]);
}
