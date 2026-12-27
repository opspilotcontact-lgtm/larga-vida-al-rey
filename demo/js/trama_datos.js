// Todo lo que se lee o se oye de la trama en los sitios. Sale de docs/guion; lo cosido va marcado [PROPUESTA] en docs/produccion/trama.md. El motor: trama.js
// Una frase: [QUIEN, texto] o [QUIEN, texto, segundos]. QUIEN sale solo cuando Dave ya sabe su nombre.
export const ORDEN = ['otra-vez', 'laboratorio', 'cuartel', 'espacio', 'carguero', 'calle', 'corona'];
/** lo que se da por hecho al entrar a un capítulo sin haber jugado los de antes */
export const MINIMO = {
  'otra-vez': {}, laboratorio: { aro: true, planos: true, mike: 'sujeto' }, cuartel: { cuerda: true, varela: true, paso: 'corneta' }, espacio: { hankVuelve: true },
  carguero: { casco: 'abajo', nombres: ['pilar', 'luismari'], hank: 'mano' }, calle: {}, corona: {}
};
/** [nombre, lo que pone la etiqueta, lo que se le dice por megafonía] */
export const NOMBRES = {
  pilar: ['Pilar', 'PILAR · panadería', 'Pilar. El horno lo apagó tu hermana.'], luismari: ['Luis Mari', 'LUIS MARI · correos', 'Luis Mari. Correos.'], encarna: ['Encarna', 'ENCARNA', 'Encarna.'], gasolinera: ['El de la gasolinera', 'EL DE LA GASOLINERA', 'El de la gasolinera.'],
  rafael: ['Rafael', 'RAFAEL · taller', 'Rafael. El taller.'], julian: ['Don Julián', 'D. JULIÁN · farmacia', 'Don Julián. La farmacia.'], paqui: ['Paqui', 'PAQUI', 'Paqui.'], merche: ['Merche', 'MERCHE', 'Merche.']
};
/** lo que el final puede recordar, según lo decidido: RECUERDA[clave][valor], o RECUERDA[clave] si basta con que exista. Lo junta recuerdos() en trama.js */
export const RECUERDA = {
  mike: { sujeto: 'A Mike no le soltaste la mano.', solo: 'Mike preguntó si te ibas ya. Te fuiste.' }, hank: { mano: 'Marta ya sabe que la piedra fue idea de Hank.', escotilla: 'Cerraste la escotilla. Hank te lo pidió.', botella: 'Hank lo tiene apuntado: una botella, prestada.' },
  asun: { atada: 'Asun sigue atada a su roca, mirando la Tierra.' }, paso: { fila: 'En el cuartel la fila estuvo completa una noche. Eras tú.' }, varela: 'El sargento Varela sigue tocando silencio. Alguien tiene que tocar.'
};

export const LAB = {
  metas: { mike: 'Llega hasta Mike. Está detrás de la mesa', sujeta: 'Quédate con Mike', cajon: 'Abre el cajón de abajo del banco, donde te ha dicho Mike', planos: 'Coge los planos', walkie: 'Contesta al walkie', sal: 'Vuelve con John: la puerta por la que entraste' },
  entra: [['MIKE', '¿Has traído la cena?', 2.4], ['DAVE', 'Mike. ¿Dónde estás?', 2.2], ['MIKE', 'Detrás de la mesa. No corras, que se despierta.', 3.2]],
  pistaMike: [[['MIKE', 'Agáchate. Si no haces ruido, ni te mira.', 3]], [['MIKE', 'O dale por detrás. El cable le sale de la espalda.', 3.4]], [['MIKE', 'Detrás de la mesa, Dave. Donde la vela.', 3]]],
  // orden: quién eres para él → qué ha pasado → quién lo manda → qué necesita de ti → sujeta. Lo nuevo es [PROPUESTA].
  habla: [['MIKE', '¿Dave? Mi hermano, andando hasta aquí. Con lo vago que eres.', 3.8] /* [PROPUESTA] */, ['DAVE', '¿Quién te ha hecho esto?', 2.2], ['MIKE', 'El R-7. Ese de ahí colgado. Me ha dado un golpe en el costado.', 4] /* [PROPUESTA] */, ['MIKE', 'Me ha mirado, Dave. Como si el que sobrara fuera yo.', 3.8], ['MIKE', 'Las manda con el casco. A todas.', 3], ['MIKE', 'En el cajón de abajo están los planos. Se atasca. Hay que levantarlo un poco.', 4.6], ['MIKE', 'Y el walkie. Hank tiene el otro.', 3] /* [PROPUESTA] */, ['MIKE', 'Sujeta.', 1.8], ['DAVE', '¿El qué?', 1.5], ['MIKE', 'Tú sujeta y no preguntes. Como con la escalera.', 3.4]],
  suelta: [['MIKE', 'Eh. Que no he dicho que sueltes.', 2.4]], teVas: [['MIKE', '¿Te vas ya?', 2.4]], silba: [['', 'Silba. Una nota, dos, tres. En la cuarta se le afloja la mano.', 4.4], ['', 'Falta la quinta.', 2.6]], solo: [['DAVE', 'Mike.', 1.6], ['', 'No contesta. Tiene la mano abierta.', 3]],
  despierta: [['', 'Detrás de ti suena una cadena.', 2]], pistaCajon: [[['DAVE', 'El de abajo. Levantarlo un poco.', 2.4]], [['DAVE', 'El banco de trabajo. Debajo del flexo.', 2.6]]],
  cajon: { titulo: 'El cajón de Mike', cuerpo: [['Un aro de llaves', 'Siete gastadas. Es el suyo.'], ['Unos planos', 'Una plataforma, arriba del todo. En el centro, un casco dibujado a lápiz, y una raya de él a cada máquina del pueblo. Debajo pone: «Se apaga como se encendió. Poniéndoselo».'], ['Un sobre sin abrir', '«Por si algún día tengo que pedirte perdón».'], ['Un walkie', 'El de Mike. Hank tiene el otro.']] },
  sal: [['HANK', '¿Dave? Soy Hank, el de la tienda. Perdona la hora.', 3.2], ['HANK', 'Es el walkie de Mike. Me dio el otro por si pasaba algo.', 3.6] /* [PROPUESTA] */, ['HANK', 'Estoy con uno que dice que sabe qué pasa.', 2.6], ['JOHN', 'John. De ese laboratorio sale una señal. Hacia arriba.', 3.4], ['DAVE', 'Es un casco. Las manda a todas. Tengo los planos.', 3], ['JOHN', '¿Y cómo se apaga?', 1.5], ['DAVE', 'Poniéndoselo.', 1.4], ['JOHN', 'En el cuartel queda una nave. Está lleno de ellos.', 3]]
};

export const CUARTEL = {
  metas: { habla: 'Llega a la ventanilla con luz sin que te vean', cruza: 'Llega a la reja del hangar', nave: 'Sube a la nave y ponla en marcha', espera: 'Aguanta hasta que arranque' },
  entra: [['HANK', '¿Esto es robar o es coger prestado?', 2.6], ['JOHN', 'Depende de si volvemos.', 2.2], ['JOHN', 'La nave está al fondo. Hay doce en fila, uno que cuenta y uno en la puerta.', 4.2], ['HANK', 'En la ventanilla hay alguien.', 2.4], ['DAVE', 'Subimos, cojo el casco y me lo pongo. Ya está.', 3], ['HANK', 'Dicho así parece una mudanza.', 2.2], ['DAVE', 'Es una mudanza.', 1.6], ['HANK', 'Yo voy por Marta y por Leo. El teléfono comunica. Si comunica es que hablan, ¿no?', 4.6]],
  hueco: [['HANK', 'Hay un hueco en la fila. ¿Me pongo?', 2.6], ['JOHN', 'No.', 1.1], ['HANK', 'Es que hay sitio.', 1.8]],
  varela: [['¿?', 'Ruiz. ¿Quién te ha dicho que puedes irte?', 3], ['¿?', 'Tú no eres Ruiz.', 1.9], ['DAVE', 'Me dio la chaqueta.', 1.8], ['¿?', 'Entonces está bien. Está bien, ¿no?', 2.6], ['DAVE', 'Usted es el del megáfono.', 2], ['VARELA', 'Era. Sargento Varela. Ahora soy el de la corneta.', 3.2], ['VARELA', 'Si toco, van adonde toca. Si paro, vienen a ver por qué.', 3.6], ['VARELA', 'Toma. El walkie, y el lanzacabos para la reja. Tú dices «ahora» y yo soplo.', 4.2], ['HANK', '¿Y usted no se viene?', 1.8], ['VARELA', '¿Y quién toca?', 2]],
  toques: { formacion: ['Formación', 'Todos a su sitio. El de la puerta, en la puerta'], fagina: ['Fagina', 'El de la puerta se va al comedor y todos miran hacia allí. Luego vuelve'], silencio: ['Silencio', 'Veinte segundos a oscuras. No ven, pero oyen'] },
  van: [['VARELA', 'Van.', 1.2]], calla: [['VARELA', 'Os toca silencio. Son veinte segundos. Luego ya no mando yo.', 3.4]], vuelve: [['VARELA', 'Se acabó. Vuelven.', 1.8]],
  cuenta: [['R-7', 'Falta un bulto.', 1.8]], completo: [['R-7', 'Completo.', 2], ['HANK', 'Te ha contado.', 1.8], ['JOHN', 'No corras. Ahora eres uno de ellos.', 2.8]], pierde: [['JOHN', 'Has corrido. Ya no cuela.', 2.2]], pase: [['R-7', 'Pase.', 1.6]],
  salva: [['VARELA', '¡Fagina! ¡Venga, fagina!', 2], ['VARELA', 'Eso lo hago una vez.', 1.8]], pilla: [['R-7', 'Falta un bulto.', 1.8]], otra: [['JOHN', 'Te han sacado a la puerta. Otra vez.', 2.6]], ojo: [['JOHN', 'Te está mirando. Fuera de ahí.', 2]],
  asun: { titulo: 'La ficha de Asun', cuerpo: 'ASUN · lavandería\nEntra 22:00 · sale 6:00\n\nLa última línea no tiene hora de salida.' },
  nave: [['JOHN', 'Batería.', 1.2], ['JOHN', 'Bombas.', 1.2], ['JOHN', 'Ahora, esperar.', 1.8], ['HANK', '¿Eso es por nosotros?', 2]], cierra: [['HANK', 'Id tirando. Si eso, yo cojo la siguiente.', 2.8], ['JOHN', 'Hank. Dentro.', 1.6]], sube: [['VARELA', 'El de la chaqueta. Que se la devuelvas.', 3]],
  pistas: { habla: [[['JOHN', 'Ve por las sábanas. Entre la tela no se ve nada.', 3]], [['JOHN', 'La ventanilla está al otro lado del patio, a la derecha.', 3.2]], [['HANK', 'Yo me pondría en el hueco. En serio.', 2.6]]], cruza: [[['VARELA', 'Pide otro toque. Con fagina se va el de la puerta.', 3.2]], [['VARELA', 'Con silencio no ven. Pero andando, ¿eh?', 2.8]], [['JOHN', 'La reja. Al fondo, con la nave detrás.', 2.6]]], nave: [[['JOHN', 'Delante del todo, en los asientos.', 2.4]]], espera: [[['JOHN', 'La reja. O pide silencio.', 2.2]]] }
};

export const ESPACIO = {
  metas: { sal: 'Hank se ha caído de la nave. Ve a por él', vuelve: 'Lleva a Hank a la nave', amarra: 'Entra en el carguero como si fueras una devolución' },
  cuerda: [['JOHN', 'El lanzacabos del cuartel da más cuerda que el nuestro.', 3]], sinCuerda: [['JOHN', 'Llevas la cuerda de la nave. Es corta.', 2.4]], porque: [['HANK', 'Si llegamos como devolución, ni nos miran.', 2.8]], asun: [['DAVE', 'Asun. Salía a las seis.', 2.4]]
};

export const CARGUERO = {
  metas: { entra: 'Entra en la bodega sin que te cojan', busca: 'Busca el casco entre la carga', lista: 'Que no te cuenten: cuélgate, escóndete o suelta una fila', hank: 'Hank no viene. Búscalo entre las cápsulas, al fondo a la izquierda', sal: 'Sal por la esclusa del fondo' },
  entra: [['CAPATAZ', '¿Cuántos quedan por etiquetar?', 2.2], ['R-7', 'Carga inestable.', 1.5], ['CAPATAZ', 'No te he preguntado eso.', 1.8], ['R-7', 'Frágil.', 1.3], ['CAPATAZ', 'Eso es tu etiqueta. La llevas en la frente.', 2.8]],
  puerta: [['CAPATAZ', '¿Has oído eso?', 1.6], ['CAPATAZ', 'Ve a mirar.', 1.4]], conducto: [['HANK', 'Yo por ahí no quepo. Os espero arriba.', 2.6]], dentro: [['HANK', 'Llevan etiqueta. Con nombre.', 2.4], ['JOHN', 'Léelas. Alguien tiene que acordarse.', 2.8]],
  marta: [['HANK', 'No están. Marta no está.', 2.4], ['HANK', 'Eso es bueno. ¿No? Eso es bueno.', 2.6]], tuya: [['DAVE', 'Hank. Ven a ver esto. Tengo uno.', 2.6], ['HANK', 'Han escrito bien tu nombre.', 2.2]],
  lena: [['¿?', 'Si tiras de eso, te arranco la mano.', 2.6], ['HANK', 'Somos tres personas.', 1.8], ['¿?', 'He dicho qué.', 1.6]], lenaQue: { titulo: 'Alguien, en lo oscuro', texto: 'Una mujer, detrás de la fila. No está colgada.', ops: ['Buscamos el casco', '¿Quién eres?', 'Bájate. Nos vamos'] },
  lenaR: [[['LENA', 'Aquí solo rebota. Aquí no hay ningún casco. Aquí hay material.', 3.2]], [['LENA', 'Lena. Y baja la voz.', 2]], [['LENA', 'Son cuatrocientos. ¿Cuántas manos tienes?', 2.8]]],
  donde: [['LENA', 'El casco está abajo. En un desguace.', 2.6], ['DAVE', '¿En cuál?', 1.2], ['LENA', 'En el de un pueblo.', 2], ['HANK', 'Pero si ahí llevé yo el lavavajillas.', 2.6], ['LENA', 'Callad. Pasan lista.', 1.8]],
  salvado: [['LENA', 'Ya. Ha pasado.', 1.8]], conFila: [['R-7', 'Carga inestable.', 1.6], ['CAPATAZ', '¿Otra vez? Ve a mirar.', 2]], visto: [['CAPATAZ', 'Hay un bulto en el suelo.', 2], ['LENA', 'Arriba, como los demás.', 2.2]],
  hank: [['HANK', 'Nada, nada. Que me siento un momento.', 2.6], ['DAVE', 'Hank. El traje.', 1.6]],
  decide: { titulo: 'A Hank se le va el aire', texto: 'Queda una botella, la tuya. Y la escotilla de al lado se está abriendo: detrás están Paqui y Merche.', ops: [['Tapar el agujero con la mano', 'Te quedas con él. La escotilla se abre', 'mano'], ['Cerrar la escotilla', 'Paqui y Merche se salvan. Él, no', 'escotilla'], ['Darle tu botella', 'Es la única que tienes', 'botella']] },
  decideR: { mano: [['HANK', 'Aprietas menos que Marta.', 2.4], ['HANK', 'Diles que no me escondí. Bueno. Que me escondí poco.', 3.6], ['HANK', 'Dile que la piedra fue idea mía.', 2.8]], escotilla: [['HANK', 'Ciérrala, anda.', 2], ['', 'La escotilla encaja. Detrás del vaho, una mano se apoya en el cristal.', 3.6], ['HANK', 'Dile que la piedra fue idea mía.', 2.8]], botella: [['HANK', 'No tienes otra. He hecho yo el inventario.', 3]] },
  sal: [['LENA', 'Hay que cerrar.', 1.6], ['JOHN', 'Hay dos salidas. Esta es la mala.', 2.4]], esclusa: [['LENA', 'El cable es corto.', 1.8], ['DAVE', 'Dile que vuelvo enseguida.', 2.2]],
  pistas: { entra: [[['JOHN', 'La compuerta. O el conducto de la izquierda, si no quieres ruido.', 3.4]]], busca: [[['HANK', 'En la fila de la izquierda hay un gancho vacío.', 2.8]], [['¿?', 'Eh. Aquí. El primer pasillo, a la izquierda.', 2.8]]], lista: [[['LENA', 'El gancho libre. A tu lado.', 2.2]]], hank: [[['HANK', 'Estoy detrás de las lamas. Al fondo, a la izquierda.', 2.8]]], sal: [[['JOHN', 'Al fondo del todo. La rueda.', 2]]] }
};

export const CALLE = {
  metas: { casa: 'Vuelve a casa. La puerta está detrás de la furgoneta' },
  entra: [['LENA', '¿Qué es lo último que recuerdas?', 2.6], ['DAVE', 'El casco.', 1.6], ['LENA', 'Pues hasta ahí eres. Cuarenta días.', 2.8], ['DAVE', '¿Cuarenta? Sarah me mata.', 2.2], ['LENA', 'Sarah va a ver una máquina en la puerta. No a ti.', 3.2], ['LENA', 'El Rey se ha subido el desguace entero. Con el casco.', 3.2], ['LENA', 'Coge lo que puedas y mira si te abren. Luego subimos.', 3.2]]
};

export const CORONA = {
  metas: { sube: 'El casco lo tiene El Rey. Está al fondo', pelea: 'Que El Rey suelte el casco', fin: 'Se apaga como se encendió' },
  pasillo: [['RAFA', 'El de ahí arriba les da órdenes a todas. Le llaman El Rey.', 3.4], ['LENA', 'Dave. El casco. Lo demás es conversación.', 3]], mesa: [['REY', 'Siéntate. Se enfría.', 2.4], ['DAVE', '¿Dónde está mi hermano?', 2.2]],
  mike: { sujeto: [['REY', 'Abajo. Debajo de la higuera. Esperé un rato, por si subía alguien.', 4.2]], solo: [['REY', 'Abajo. Debajo de la higuera. Estaba solo. Tú ya te habías ido.', 4.2]] },
  nombre: [['RAFA', 'Tengo la lista. Voy a leer.', 2.4]], vencido: [['REY', 'No, eso no.', 2], ['REY', 'Siéntate, hermano. Se enfría.', 2.8]]
};

/** a la segunda muerte en el mismo sitio, algo concreto que hacer */
export const PISTAS_MUERTE = {
  r7: 'Pasa agachado, o ponte a su espalda y mantén usar: le arrancas la batería.',
  lista: 'Agáchate detrás de las filas de los lados, o cuélgate de un gancho libre.',
  rey1: 'Cuando va a pegar abre el pecho: dispárale ahí. O a las rodillas.',
  rey2: 'No te pares debajo de lo que cuelga. Esquiva cuando todo se calla.',
  rey3: 'Cojo, pega a ras de suelo. Aléjate cuando se calle y dispara al pecho.'
};
/** hacia dónde está cada objetivo, [x, z]. Si pasas 40 s sin acercarte, se indica */
export const DONDE = {
  [LAB.metas.mike]: [3.85, 2.5], [LAB.metas.sujeta]: [3.85, 2.5], [LAB.metas.cajon]: [3.3, -3.15], [LAB.metas.sal]: [-1.9, 3.35], 'Ya los tienes. Sal por donde has entrado, sin despertarlo': [-1.9, 3.35],
  [CUARTEL.metas.habla]: [7.9, 4], [CUARTEL.metas.cruza]: [.8, -3], [CUARTEL.metas.nave]: [15, -4.35], [CUARTEL.metas.espera]: [5.9, -4.35],
  [CARGUERO.metas.entra]: [0, 0], [CARGUERO.metas.busca]: [-1.2, -11.65], [CARGUERO.metas.lista]: [-1, -11.65], [CARGUERO.metas.hank]: [-5.4, -23.5], [CARGUERO.metas.sal]: [0, -30],
  [CORONA.metas.sube]: [0, 7]
};

/** la hoja de encargo de cada sitio: [recoger, por qué, con quién]. Textos de docs/produccion/hilo.md §1, tal cual. En el bucle va en blanco: solo «Enseguida» */
export const ALBARAN = {
  laboratorio: ['A Mike', 'A las 3:12 se han despertado todas las máquinas del pueblo. Mi hermano está solo ahí arriba, y la luz se ha puesto roja', 'Solo'],
  cuartel: ['Una nave', 'El casco de Mike las manda a todas. Se apagan igual que se encendieron: poniéndoselo. Los planos dicen que está arriba del todo', 'John y Hank'],
  espacio: ['A Hank', 'Se ha soltado. Y sin él no entramos: vamos a pasar por una devolución', 'John'],
  carguero: ['El casco', 'Es la nave de los planos, o eso creemos. Si está aquí, esto se acaba hoy', 'Hank y John'],
  calle: ['Lo que haga falta para subir', 'El casco no estaba arriba: estaba en el desguace de mi pueblo. He tardado cuarenta días y El Rey se lo ha llevado todo', 'Lena'],
  corona: ['El casco', 'Lo tiene El Rey. Si me lo pongo, se paran todas', 'Lena y Rafa, por radio'],
  bucle: ['', '', '']
};
