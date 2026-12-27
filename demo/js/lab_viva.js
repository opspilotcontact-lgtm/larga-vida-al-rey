// El laboratorio que responde: lo que ya se ve en la sala se puede tocar. Se enchufa al explorar() de trama_lab.js. Posiciones: tools/demo/sala.py (Blender x,y,z → juego x,z,-y).
// Secreto opcional en tres pasos: la etiqueta de la caja de la estantería, y el reloj (3), las rayas de la pizarra (17) y la cinta (4). Textos [PROPUESTA] salvo la corona (guion 1.2).
const RUEDAS = [['La hora', [1, 3, 6, 9, 12]], ['Las rayas', [2, 8, 12, 17, 20]], ['La canción', [2, 3, 4, 5]]], CLAVE = [3, 17, 4];

export function vivir({ X, T, G, SO, J, calma, ruido }) {
  const di = l => T.di(l), son = (n, o) => SO?.son?.(n, o), nota = (f, s, v = .18) => SO?.pitido?.(f, f, s, v);
  const veces = {}, cuenta = id => (veces[id] = (veces[id] || 0) + 1);
  /** un punto que se puede repetir: la frase sale la primera vez */
  const punto = (id, p, que, extra, frase) => ({ id, p, que, radio: 1.9, fino: .9, veces: Infinity, si: calma, ...extra, hace: () => { const n = cuenta(id), r = extra.hace?.(n); if (frase && n === 1) di(frase); return r; } });
  // ---- lo que se mueve o se apaga
  let come = 0, luz = null, flexo = true, tubo = true, enchufado = true;
  const comida = () => { if (!luz && G.X) { luz = G.X; let t0 = 0; G.X.anim.push(t => { const dt = Math.min(.1, t - t0); t0 = t; if (come <= 0) return; come -= dt; const k = Math.min(1, come, (8 - come) * .7); for (const m of G.X.peces) m.position.y += (1.36 - m.position.y) * Math.max(0, k) * .85; }); } come = 8; };
  const flex = () => { flexo = !flexo; if (G.L) G.L.flexo.intensity = flexo ? 3.4 : 0; if (G.X) G.X.bombilla.visible = flexo; };
  const regleta = () => { tubo = !tubo; if (G.X) G.X.tubo.visible = tubo; };
  const cinta = () => [392, 440, 523, 494].forEach((f, i) => setTimeout(() => nota(f, i < 3 ? .34 : .08), i * 420));

  X.pon(
    punto('l_pez', [4.45, 1.42, -1.95], 'Dar de comer a los peces', { son: ['m_lata', { v: .2 }], hace: () => comida() }, [['DAVE', 'El grande deja comer al pequeño primero. Eso se lo enseñó Mike, dice él.', 3.6]]),
    punto('l_flexo', [3.35, 1.62, -3.36], 'El interruptor del flexo', { fino: .93, son: ['m_cerrojo', { v: .2 }], hace: () => flex() }, [['DAVE', 'Lleva encendido desde la cena. Él no apaga: dice que así vuelve antes.', 3.4]]),
    punto('l_cuadro', [.66, 1.55, -3.82], 'La palanca del cuadro', { son: ['m_cerrojo', { v: .35 }], hace: () => regleta() }, [['DAVE', 'La puso él. Yo sujeté la escalera y me llevé el calambre.', 3]]),
    punto('l_pizarra', [-1.75, 1.75, -3.88], 'Leer la pizarra', { radio: 2.3, fino: .88, sabe: ['La pizarra de Mike', 'Un casco, un robot con corona y diecisiete rayas. Debajo: «dos platos».'] }, [['DAVE', 'Diecisiete rayas. Y debajo, «dos platos».', 2.6], ['DAVE', 'Ha contado las noches que puso mi plato.', 2.6]]),
    punto('l_dos', [1.27, 2.5, -3.86], 'Mirar el cartel', { radio: 2.2, fino: .93 }, [['DAVE', 'DOS. Los aros los hizo él. La corona torcida es mía.', 3]]),
    punto('l_hueco', [2.42, 2.42, -3.9], 'Tocar las chinchetas', { radio: 2.2, fino: .94 }, [['DAVE', 'Cuatro chinchetas y un hueco limpio. Aquí estaba el dibujo de DOS.', 3]]),
    punto('l_reloj', [0, 2.66, -3.8], 'Mirar el reloj', { radio: 2.2, sabe: ['El reloj del laboratorio', 'Parado en las 3:12.'] }, [['DAVE', 'Las tres y doce. Ahí se paró.', 2.4]]),
    punto('l_fono', [0, 1.45, -3.8], 'Descolgar el teléfono', { son: ['m_cerrojo', { v: .2 }], hace: () => { nota(425, 1.4, .08); } }, [['DAVE', 'Ni línea. Este era para llamarme a cenar.', 2.6]]),
    punto('l_cinta', [2.88, 1.03, -3.66], 'Poner la cinta', { fino: .95, son: ['m_cerrojo', { v: .3 }], hace: () => cinta(), sabe: ['La cinta', 'Mike silbando. Cuatro notas, y la última a medias.'] }, [['DAVE', 'Es él silbando. Cuatro notas, y la última se la come.', 3]]),
    punto('l_mecano', [2.32, 1.18, -3.55], 'Girar la manivela de la grúa', { fino: .94, seg: .9, roce: ['m_traqueteo', { v: .15 }] }, [['DAVE', 'La grúa. Él ponía los tornillos y yo decía que la había hecho yo.', 3.4]]),
    punto('l_corona', [2.98, 1.02, -3.44], 'Coger la corona de chapa', { fino: .94, son: ['m_chapa', { v: .2, r: 1.5 }] }, [['DAVE', 'De Lucía. Dice que si no lleva corona no se sabe quién manda.', 3.4], ['DAVE', 'Mike la estaba limando. Para que no le pinche.', 2.6]]),
    punto('l_taza', [2.03, 1.0, -3.62], 'Tocar la taza', { fino: .95, son: ['m_gota', { v: .25 }] }, [['DAVE', 'Fría. Nunca se acaba una.', 2]]),
    punto('l_hoja', [3.6, 1.44, -3.9], 'Leer la hoja de la pared', { fino: .93, lee: { titulo: 'Turnos', cuerpo: 'Comer: cuando te acuerdes.\nDormir: el domingo.\nLlamar a Dave: hoy.\n«Hoy» está repasado tantas veces que ha roto el papel.' } }),
    punto('l_mesa', [2.55, .84, .9], 'Sentarte un momento a la mesa', { seg: 1.8, roce: ['m_lata', { v: .06, r: 1.6 }] }, [['DAVE', 'Puso dos platos. El mío está sin tocar.', 2.6], ['DAVE', 'Le dije que me mataba Sarah. Podía haberme quedado diez minutos.', 3.4]]),
    punto('l_rack', [-4.05, 1.25, -3.14], 'Enchufar el cable suelto', { son: ['chispas1', { v: .2 }], hace: () => { enchufado = !enchufado; if (G.X) G.X.piloto.visible = enchufado; } }, [['DAVE', 'Arriba, los cables peinados por colores. Abajo, un nudo. Ahí dejó de dormir.', 3.8]]),
    punto('l_brazos', [-4.6, .9, -.3], 'Revolver los brazos de repuesto', { sinPared: true, seg: 1.2, veces: 1, roce: ['m_tuerca', { v: .2 }], son: ['m_carcasa', { v: .25 }], da: { trapo: 2, chapa: 1 } }, [['DAVE', 'Brazos sueltos. Yo le traía la chatarra y él le ponía nombre.', 3]]),
    punto('l_portero', [1.55, 1.34, 3.9], 'Llamar desde el portero', { son: ['m_cerrojo', { v: .2, r: 1.6 }], hace: () => { nota(880, .3, .08); } }, [['DAVE', 'Desde aquí le gritaba que bajase la basura.', 2.4]]),
    punto('l_ventana', [5.05, 1.7, 1.2], 'Mirar por la ventana', { radio: 2.2, fino: .8, sinPared: true }, [['DAVE', 'El pueblo sin una luz. En una de esas ventanas está Sarah.', 3]])
  );

  // ---- el secreto: la caja de la estantería
  const CAJA = [-4.6, 1.93, -1.75], puesto = [0, 0, 0], abierta = () => X.hecho('l_caja'); let fallos = 0;
  const abre = () => { if (RUEDAS.some(([, v], i) => v[puesto[i]] !== CLAVE[i])) { son('golpeSeco', { v: .5 }); ruido(fallos++ ? .7 : .55); di([['DAVE', fallos > 1 ? 'Quieto. Despacio, que lo despierto.' : 'No. Y ha sonado.', 2.2]]); return true; }
    X.marca('l_caja'); son('m_chapa', { v: .3 }); X.da({ balas: 12, pieza: 'muelle', chapa: 2 }); X.bolsa.sabe('laboratorio.secreto', 'La caja de Mike', 'Balas, un muelle y diecisiete servilletas: una por cada cena que no bajé.');
    X.lee({ titulo: 'Dentro de la caja', cuerpo: 'Diecisiete servilletas dobladas, una encima de otra.\nEn la de arriba: «No te las apunto. Es para saber cuántas son.\nLa próxima, quédate».' }); di([['DAVE', 'Me guardaba la servilleta.', 2.2]]); return false; };
  const candado = () => X.elige(() => ({ titulo: 'El candado', texto: 'Tres ruedas. En la etiqueta: «La hora. Las rayas. La canción».', salir: 'Dejarlo', ops: [...RUEDAS.map(([n, v], i) => ({ texto: `${n}: ${v[puesto[i]]}`, hace: () => { puesto[i] = (puesto[i] + 1) % v.length; son('m_cerrojo', { v: .12, r: 1.8 }); return true; } })), { texto: 'Tirar de la tapa', hace: abre }] }));
  X.pon(
    { id: 'l_etiqueta', p: CAJA, que: 'Mirar la caja con candado', radio: 2, fino: .9, sinPared: true, veces: Infinity, si: () => calma() && !abierta() && !X.hecho('l_vista'), hace: () => { X.marca('l_vista'); di([['DAVE', '«Para Dave». Con candado, claro.', 2.4], ['DAVE', 'La hora, las rayas, la canción. Todo eso lo tiene aquí dentro.', 3.4]]); }, sabe: ['Una caja para Dave', 'Candado de tres ruedas. «La hora. Las rayas. La canción».'] },
    { id: 'l_candado', p: CAJA, que: 'Probar el candado', radio: 2, fino: .9, sinPared: true, veces: Infinity, si: () => calma() && !abierta() && !!X.hecho('l_vista'), hace: () => { candado(); } }
  );
}
