// Todo lo que se puede llevar y todo lo que se puede montar, en UN solo sitio: lo leen el inventario y el banco de la calle. Cómo se añade algo: docs/produccion/inventario.md
// Los costes son los de docs/produccion/arsenal.json; donde allí no se pide nada, chapa y trapo.

/** img: nombre en assets/inventario/*.webp · dib: dibujo de abajo (lo que no tiene modelo) */
export const COSAS = {
  balas: { nombre: 'Balas', dib: 'balas', que: 'Munición de la X-56D. Aquí no se fabrica: se encuentra.' },
  chapa: { nombre: 'Chapa', dib: 'chapa', que: 'Recortes de carcasa. Para atar y reforzar lo que montas.' },
  trapo: { nombre: 'Trapo', dib: 'trapo', que: 'Tela y cinta. Sujeta, envuelve y tapa.' },
  pila: { nombre: 'Pila', dib: 'pila', que: 'Con un trapo te haces un apaño. En el banco de Rafa también te repone.' },
  bujia: { nombre: 'Bujía', dib: 'bujia', que: 'Es para el casco de Mike.' },
  muelle: { nombre: 'Muelle', img: 'muelle', que: 'Vástago brillante dentro de un muelle gordo. Sale del brazo de un R-7.' },
  tubo: { nombre: 'Tubo de cobre', img: 'tubo', que: 'Codo de cobre con aletas. Suena a nota.' },
  altavoz: { nombre: 'Altavoz', img: 'altavoz', que: 'Rejilla redonda y cono negro. Al moverlo dice media palabra.' },
  oreja: { nombre: 'Oreja de Podenco', img: 'oreja', que: 'Pantalla larga y blanda. Se dobla sola hacia los ruidos.' },
  foco: { nombre: 'Ojo', img: 'foco', que: 'Lente roja con reja. Todavía refleja.' },
  reloj: { nombre: 'Reloj de fichar', img: 'reloj', que: 'Esfera blanca con ranura para la tarjeta.' },
  silenciador: { nombre: 'La Oreja', img: 'oreja_1', equipo: true, que: 'En la boca del arma: un tiro ya no despierta la calle. De lejos la bala hace la mitad.' },
  cargador_ampliado: { nombre: 'Dos por uno', img: 'dosporuno', equipo: true, que: 'Dos cargadores atados: le das la vuelta en vez de recargar. Pesa al apuntar.' },
  linterna_acoplable: { nombre: 'Linterna en el arma', img: 'acople', equipo: true, que: 'La luz va donde apuntas. También te delata.' },
  inhibidor: { nombre: 'El Descanso', img: 'descanso', equipo: true, que: 'Metes una tarjeta, suena la campana y las máquinas paran un momento.' },
  etiquetadora: { nombre: 'La Etiquetadora', img: 'etiquetadora', equipo: true, que: 'Una etiqueta en la espalda de una máquina vacía y otra viene a llevársela.' },
  cuatro_notas: { nombre: 'Las cuatro notas', img: 'notas', equipo: true, que: 'Cuatro tubos con su muesca. Las máquinas cercanas contestan.' },
  pistola_humana: { nombre: 'No mirar', img: 'pistola', equipo: true, que: 'Seis balas, una mano libre.' },
  arma_maquina: { nombre: 'La Reglamentaria', img: 'reglamentaria', equipo: true, que: 'No hace daño: clava un pie, una pinza o una puerta.' },
  mochila: { nombre: 'La del segundo', img: 'mochila', que: 'Seis cosas en vez de cuatro. Caben el doble de materiales.' },
  apano: { nombre: 'Apaño', dib: 'apano', que: 'Trapo y pila contra la herida. Te repone y se gasta.' }
};

/** d: trazos sobre un cuadro de 64, del mismo grosor y la misma tinta */
export const DIBUJOS = {
  balas: 'M18 54V26q0-10 6-16q6 6 6 16v28zM18 46h12M36 54V26q0-10 6-16q6 6 6 16v28zM36 46h12',
  chapa: 'M10 18l34-8l12 14l-8 28l-32 2l-8-20zM20 24h.5M42 20h.5M42 44h.5M22 46h.5M26 36l18-6',
  trapo: 'M12 16q14 6 26-2l14 8q-6 12 2 26q-14-4-24 4l-18-4q8-16 0-32zM22 28q10 4 18-1M24 40q8 3 14 0',
  pila: 'M20 16h24v40H20zM27 16v-6h10v6M20 26h24M27 40h10M32 35v10',
  bujia: 'M26 8h12v12H26zM22 20h20v10H22zM25 30h14v12H25zM25 34h14M25 38h14M29 42h6v8M26 56h9v-6',
  apano: 'M12 40l28-28l12 12l-28 28zM24 28l12 12M32 26v.5M38 32v.5M26 32v.5M32 38v.5',
  bolsa: 'M12 26h40l-4 28H16zM22 26q0-16 10-16t10 16M12 36h40M29 36v7h6v-7'
};

/** donde: 'mano' se hace en cualquier sitio, desde el inventario · 'banco' pide el de Rafa. nivel: el que queda */
export const RECETAS = [
  { da: 'cargador_ampliado', nivel: 1, donde: 'mano', cuesta: { chapa: 1, trapo: 1 }, que: 'Dos cargadores atados. El segundo entra en un gesto.' },
  { da: 'silenciador', nivel: 1, donde: 'mano', cuesta: { oreja: 1, trapo: 1 }, que: 'Una oreja de Podenco en la boca del arma: no te oyen hasta que estás encima.' },
  { da: 'linterna_acoplable', nivel: 1, donde: 'mano', cuesta: { chapa: 1, trapo: 1 }, que: 'La luz va donde apuntas.' },
  { da: 'apano', donde: 'mano', gasto: true, propuesta: true, cura: 50, cuesta: { trapo: 1, pila: 1 }, que: 'Te repone media vida.' },      // [PROPUESTA] no está en arsenal.json
  { da: 'cargador_ampliado', nivel: 2, donde: 'banco', cuesta: { muelle: 1, chapa: 1 }, que: 'Dieciséis balas en vez de doce, y gira solo.' },
  { da: 'silenciador', nivel: 2, donde: 'banco', cuesta: { oreja: 1, tubo: 1 }, que: 'Aguanta una pelea entera.' },
  { da: 'linterna_acoplable', nivel: 2, donde: 'banco', cuesta: { foco: 1 }, que: 'Un ojo de R-7 con párpado.' }
];

/** lo que ofrece el banco de la calle, con la forma que ya usa calle_viva.js */
export const MONTAJES = ['cargador_ampliado', 'silenciador', 'linterna_acoplable'].map(id => ({ id, nombre: COSAS[id].nombre, n: RECETAS.filter(r => r.da === id).sort((a, b) => a.nivel - b.nivel).map(r => ({ cuesta: r.cuesta, que: r.que })) }));
