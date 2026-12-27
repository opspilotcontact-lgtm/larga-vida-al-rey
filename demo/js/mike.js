// Mike en el laboratorio: sentado en el suelo, herido y vivo. Solo lo que se ve (postura, manos, mirada, luz, tu mano y el walkie); la escena la lleva trama_lab.js.
import * as THREE from 'three';
import { LAB } from './trama_datos.js';
const V3 = THREE.Vector3, am = THREE.MathUtils.damp;

const CUELLO = '.66';
export function mikeHerido({ H, scene, cam, SITIO }) {
  const yaw = -Math.PI / 2, f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), der = new V3(-f.z, 0, f.x), base = new V3(...SITIO);
  /** un punto medido desde él: delante, a su derecha, altura */
  const de = (a, d, y) => base.clone().addScaledVector(f, a).addScaledVector(der, d).setY(y);
  const ante = { x: base.x + f.x * 1.15, z: base.z + f.z * 1.15, yaw: Math.atan2(f.x, f.z) };
  // la luz viene de atrás y de un lado: lo recorta desde la entrada y le deja la cara en sombra
  const luz = new THREE.PointLight(0xffc58a, 3.2, 3.6, 2); luz.position.copy(de(.15, -.85, 1.35)); scene.add(luz);
  const relleno = new THREE.PointLight(0xffb070, .5, 2.2, 2); relleno.position.copy(de(.9, .5, .45)); scene.add(relleno);
  if (H) {
    H.volver(SITIO[0], SITIO[2], yaw); H.sentado = { alto: 0, incl: .02 };
    H.root.traverse(o => { if (o.isMesh && o.material.name !== 'pelo' && !o.name.startsWith('mano_') && !o.material.userData.mike) { o.material.userData.mike = 1; o.material.color?.multiply(new THREE.Color(.5, .62, .72)); } }); // bata de faena: no es la blanca del prólogo
    // la cara queda en lo oscuro (guion, cap. 2): por encima del cuello no le da la luz
    H.root.traverse(o => { if (!o.isMesh || o.name.startsWith('mano_') || o.material.userData.oscuro) return; const m = o.material, antes = m.onBeforeCompile, clave = m.customProgramCacheKey?.bind(m); m.userData.oscuro = 1;
      m.onBeforeCompile = (sh, r) => { antes?.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSitioM;').replace('#include <project_vertex>', '#include <project_vertex>\nvSitioM = (modelMatrix * vec4(transformed, 1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSitioM;').replace('#include <opaque_fragment>', `float osc = smoothstep(${CUELLO}, ${CUELLO} + .1, vSitioM.y) * (1. - smoothstep(.24, .32, distance(vSitioM.xz, vec2(${base.x.toFixed(3)}, ${base.z.toFixed(3)}))));\noutgoingLight *= 1. - .93 * osc;\n#include <opaque_fragment>`); };
      m.customProgramCacheKey = () => 'mike' + (clave ? clave() : ''); m.needsUpdate = true; });
    H.paso(0);
  }
  // tu mano y el walkie, con formas simples
  const malla = (geo, color, x, y, z, rx = 0, rz = 0, em = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: .8, emissive: color, emissiveIntensity: em })); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); return m; };
  const tuya = new THREE.Group(), PIEL = 0x8d6450; tuya.add(malla(new THREE.CapsuleGeometry(.034, .045, 4, 10), PIEL, 0, -.012, .035, 1.35), malla(new THREE.CylinderGeometry(.032, .046, .3, 10), 0x252b33, 0, -.055, .25, 1.33), malla(new THREE.CapsuleGeometry(.011, .05, 3, 8), PIEL, .03, .028, .012, 1.1, -.5));
  for (let i = 0; i < 4; i++) tuya.add(malla(new THREE.CapsuleGeometry(.0105, .05, 3, 8), PIEL, -.036 + i * .022, -.038, -.008, .5, .9));
  const radio = new THREE.Group(), piloto = malla(new THREE.SphereGeometry(.006, 8, 6), 0xff2a18, -.014, .042, .019, 0, 0, 2.5);
  radio.add(malla(new THREE.BoxGeometry(.058, .11, .03), 0x23282a, 0, 0, 0, 0, 0, .25), malla(new THREE.CylinderGeometry(.006, .008, .07, 8), 0x0e1011, .018, .09, 0), malla(new THREE.BoxGeometry(.04, .038, .004), 0x59615e, 0, -.022, .017, 0, 0, .2), piloto);
  tuya.visible = radio.visible = false; scene.add(tuya, radio);
  const dicho = new Set(LAB.habla.concat(LAB.entra, LAB.suelta, LAB.teVas).filter(q => q[0] === 'MIKE').map(q => q[1]));
  const izq = de(.2, -.38, .1), mira = de(1, 0, .55); let t = 0, pide = false, apagado = 0, visto = 0;

  return {
    ante, luz,
    /** ¿lo tienes delante y cerca? Para ponerle nombre la primera vez */
    seVe() { const d = cam.getWorldDirection(new V3()), a = de(0, 0, .6).sub(cam.position), l = a.length(); visto = l < 7.5 && d.dot(a.normalize()) > .9 ? visto + 1 : 0; return visto > 20; },
    paso(dt, { f: fase, k, frase, mano, walkie }) {
      radio.visible = walkie; if (walkie) { radio.position.set(.13, -.1, -.34).applyQuaternion(cam.quaternion).add(cam.position); radio.quaternion.copy(cam.quaternion); piloto.visible = Math.sin((t + performance.now() / 1000) * 9) > -.3; }
      const muerto = k >= 4 || fase === 'luto' || fase === 'hecho' && pide, habla = dicho.has(frase);
      if (frase === 'Sujeta.' || fase === 'mano') pide = true;
      apagado = am(apagado, muerto ? 1 : 0, fase === 'luto' ? .8 : .5, dt); luz.intensity = 3.2 * (1 - .75 * apagado); relleno.intensity = .5 * (1 - .85 * apagado);
      if (!H) return; if (!muerto) t += dt;
      const lejos = cam.position.distanceTo(base) > 5.5;
      mira.lerp(muerto ? de(.35, .1, 0) : lejos ? de(1, .35, .45) : cam.position, 1 - Math.exp(-(muerto ? 1.4 : 2.5) * dt)); H.mira = mira;
      H.paso(muerto ? 0 : dt);
      if (!muerto) H.rotar('Spine2', der, Math.sin(t * 2.1) * .028); // respira
      const pecho = H.b.Spine1.getWorldPosition(new V3());
      H.alcanzar({ p: pecho.clone().addScaledVector(f, .12).addScaledVector(der, .1).add(new V3(0, -.09, 0)), dedo: .08, polo: -.6, fuera: 1, mano: der.clone().multiplyScalar(-1).addScaledVector(f, .2).normalize() }, 1, 'Right'); // en el costado
      const meta = muerto ? de(.32, -.42, .09) : pide ? de(.56, -.08, .7) : habla ? de(.34, -.3, .62 + Math.sin(t * 3) * .03) : de(.2, -.38, .1);
      izq.lerp(meta, 1 - Math.exp(-(muerto ? 2.2 : 3.5) * dt));
      H.alcanzar({ p: izq, dedo: .06, polo: -1, fuera: .7, mano: f.clone().setY(muerto ? -.3 : pide ? .1 : .5).normalize() }, 1, 'Left');
      tuya.visible = mano; if (mano) { H.b.LeftHand.getWorldPosition(tuya.position).addScaledVector(f, .06); tuya.lookAt(cam.position.x, cam.position.y - .25, cam.position.z); if (muerto) tuya.position.y += .012; }
    }
  };
}
