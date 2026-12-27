// Lo que flota fuera del camino: seis cosas sueltas en el campo de rocas, para registrar al pasar. No son cuerpos: no chocan ni tiran de la cuerda.
// Ir cuesta (hay que saltar al vacío y volver) y abrirlas te empuja. Lo que dan va a la bolsa; el aire y las balas, además, a lo que llevas puesto. Textos [PROPUESTA].
import * as THREE from 'three';
import { bolsa, dicho } from './bolsa.js';
import { escuchaEncargos } from './encargos.js';
const V3 = THREE.Vector3, ALCANCE = 2.5, AVISO = 20;
const COSAS = [
  { id: 'herramientas', p: [24, -10, 13], n: 'Una bolsa de herramientas', forma: [.55, .28, .3], color: 0x6a4a24, da: { pieza: 'muelle', chapa: 1 } },
  { id: 'fiambrera', p: [40, 9, 18], n: 'Una fiambrera cerrada', forma: [.34, .14, .24], color: 0x8a2f22, da: { trapo: 2, pila: 1 } },
  { id: 'parte', p: [50, 11, 32], n: 'Una carpeta con un parte', forma: [.3, .02, .4], color: 0xcfc6b0, da: { bujia: 1 }, sabe: ['El parte de la antena', '«Cambiar la antena. Si tardo, la cena que no me la guarde nadie».'] },
  { id: 'cartuchos', p: [66, -15, 8], n: 'Una caja de cartuchos', forma: [.3, .2, .2], color: 0x3d4433, da: { balas: 6 }, balas: 4 },
  { id: 'aire', p: [76, 10, 15], n: 'Una botella de emergencia', forma: [.16, .6, .16], color: 0x2f7a4a, aire: 3 },
  { id: 'saca', p: [68, 20, -23], n: 'Un petate suelto', forma: [.7, .34, .34], color: 0x4a4f38, da: { pieza: 'tubo', chapa: 2 } },
  // los encargos (guion 5.0f y 5.0g) [PROPUESTA]
  { id: 'asun', p: [32, -7, 21], n: 'Un retal de sábana atado a una roca', forma: [.5, .4, .06], color: 0xd8d2c2, sabe: ['La roca', '«¿Son las seis? Que yo salgo a las seis».'] },
  { id: 'cartas', p: [57, 11, -5], n: 'Una saca de cartas', forma: [.5, .6, .3], color: 0x7a6a45, sabe: ['La saca de Luis Mari', '«LUIS MARI · correos». Tres sobres para tu calle.'] }
];

export function vivir({ scene, A, aviso }) {
  const hechos = bolsa.lugar('espacio').hechos, l = [];
  for (const c of COSAS) {
    if (hechos[c.id]) continue;
    const g = new THREE.Group(); g.position.set(...c.p); scene.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(...c.forma), new THREE.MeshStandardMaterial({ color: c.color, roughness: .8, emissive: c.color, emissiveIntensity: .12 })); m.castShadow = m.receiveShadow = true; g.add(m);
    const faro = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, .9) })); faro.position.y = c.forma[1] / 2 + .08; faro.userData.sinAO = true; g.add(faro);      // el aviso discreto: un piloto que parpadea
    g.rotation.set(l.length, l.length * 2.1, .4); l.push({ ...c, g, faro, v: g.position, visto: false });
  }
  escuchaEncargos((q, t) => aviso(t, 5));
  const d = new V3(); let foco = null, t = 0;
  return {
    l, get foco() { return foco; },
    /** usar: se ha pulsado y no hay otra cosa que hacer con el botón */
    paso(dt, usar) {
      t += dt; foco = null; let mejor = ALCANCE;
      for (const c of l) { c.g.rotation.x += dt * .12; c.g.rotation.y += dt * .19; c.faro.visible = (t + c.v.x) % 2.2 < .35; const r = c.v.distanceTo(A.p); if (r < mejor) { mejor = r; foco = c; } if (!c.visto && r < AVISO && r > ALCANCE) { c.visto = true; aviso('Algo parpadea ahí, fuera del camino', 3); } }
      if (!foco || !usar) return;
      const c = foco, r = c.da ? bolsa.da(c.da) : {}; bolsa.hecho('espacio', c.id); if (c.sabe) bolsa.sabe('espacio.' + c.id, ...c.sabe); if (c.balas) A.balas += c.balas;
      const antes = A.aire; if (c.aire) A.aire = Math.min(8, A.aire + c.aire);
      if (!A.agarre) A.v.addScaledVector(d.copy(A.p).sub(c.v).normalize(), .7);      // lo arrancas de un tirón y el tirón también es tuyo
      aviso(`${c.n}. ${c.aire ? (A.aire - antes > .2 ? 'Te llena el traje' : 'El traje ya iba lleno') : dicho(r) || (c.da ? 'No te cabe más' : '')}${c.sabe ? ' ' + c.sabe[1] : ''}`, c.sabe ? 7 : 4);
      scene.remove(c.g); l.splice(l.indexOf(c), 1); foco = null;
    }
  };
}
