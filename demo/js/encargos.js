// Tres encargos opcionales que cruzan capítulos. Aquí no hay sitios ni modelos: cada paso es un punto de cuartel, carguero, espacio o calle, y esto solo mira qué está ya apuntado
// en la bolsa y lo enseña en «Lo que sabes» como albarán a medias. Si no los haces, nadie te riñe. Sin three.js. Premios y frases de cierre [PROPUESTA].
//   escuchaEncargos((quien, texto) => …)   cada sitio dice cómo se oye la frase de cierre
import { bolsa } from './bolsa.js';
import { sabe } from './trama.js';
const s = (...ids) => () => ids.some(i => bolsa.sabido(i));
export const ENCARGOS = [
  { id: 'asun', titulo: 'Encargo: la de la lavandería', pasos: [
      ['Las sábanas: en la del medio, once', s('cuartel.v_doblar')], ['Su ficha, en el cuartel', s('cuartel.ficha')],
      ['La roca, ahí fuera', () => bolsa.sabido('espacio.asun') || !!sabe('asun')], ['Algo suyo, en el bar de tu calle', s('calle.enc_fiambrera')]],
    premio: { balas: 8, bujia: 1, trapo: 2 }, fin: ['DAVE', 'Sale a las seis. Todavía la están esperando.', 3] },
  { id: 'luismari', titulo: 'Encargo: el correo', pasos: [
      ['La saca de Luis Mari (flota ahí fuera, o la subió el carguero)', s('espacio.cartas', 'carguero.v_cartas')], ['La carta del bar', s('calle.enc_carta1')],
      ['La carta del portal de las bombonas', s('calle.enc_carta2')], ['La carta de la puerta de Hank', s('calle.enc_carta3')]],
    premio: { balas: 10, chapa: 2, pila: 1 }, fin: ['DAVE', 'Correo entregado. El resto de la saca, que lo firme él.', 3.2] },
  { id: 'ruiz', titulo: 'Encargo: la chaqueta', pasos: [
      ['Una percha vacía en los barracones', s('cuartel.v_percha')], ['El walkie de la garita', s('cuartel.v_walkie')],
      ['El de la escoba, en tu calle', s('calle.carro_compra')], ['Dejarle el aviso en su carro', s('calle.enc_aviso')]],
    premio: { balas: 8, chapa: 2, pila: 2 }, fin: ['DAVE', 'Ruiz. Varela dice que se la devuelvas. Ahí lo tienes escrito.', 3.4] }
];
let decir = null, mirando = false;
export function revisaEncargos() {
  if (mirando) return; mirando = true;
  for (const e of ENCARGOS) {
    const ya = e.pasos.map(p => p[1]()), n = ya.filter(Boolean).length; if (!n) continue;
    const todo = n === ya.length, texto = todo ? `Cerrado. «${e.fin[1]}»` : `${n} de ${ya.length}. ${e.pasos.map(([t], i) => (ya[i] ? '✓ ' : 'Falta: ') + t).join(' · ')}`;
    bolsa.sabe('encargo.' + e.id, e.titulo, texto);
    if (todo && !bolsa.marcado('encargo.' + e.id)) { bolsa.marca('encargo.' + e.id); bolsa.da(e.premio); decir?.(e.fin[0], e.fin[1], e); }
  }
  mirando = false;
}
export function escuchaEncargos(f) { decir = f; revisaEncargos(); }
bolsa.alCambiar(revisaEncargos);
