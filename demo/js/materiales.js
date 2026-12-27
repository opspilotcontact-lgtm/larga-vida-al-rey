// Dos familias de materiales: lo FIJO (luz con rebotes ya calculada) y lo que SE MUEVE (lee la luz del sitio donde está).
import * as THREE from 'three';

export const sonda = { pos: new THREE.Vector3(0, 1.7, 0), min: new THREE.Vector3(-5, 0, -4), max: new THREE.Vector3(5, 4.2, 4) };

// Reflejo corregido a la caja de la sala: el suelo refleja la ventana donde está, no en el infinito.
const REFLEJO = `
varying vec3 vMundo;
uniform vec3 uSonda, uCajaMin, uCajaMax, uTinte;
vec3 aLaCaja(vec3 r){
  vec3 a = (uCajaMax - vMundo) / r, b = (uCajaMin - vMundo) / r, m = max(a, b);
  float t = max(min(m.x, min(m.y, m.z)), 0.0);
  return vMundo + r * t - uSonda;
}`;
const vMundo = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
    .replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 q = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      q = instanceMatrix * q;
    #endif
      vMundo = (modelMatrix * q).xyz; }`);
};
/** color y fuerza de toda la luz ya calculada: con esto la misma sala pasa de encendida a emergencia o a oscuras */
export const tinte = { value: new THREE.Color(1, 1, 1) };
const uCaja = { uTinte: tinte, uSonda: { value: sonda.pos }, uCajaMin: { value: sonda.min }, uCajaMax: { value: sonda.max } };
const envmap = (extra, radiancia) => THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace('#ifdef USE_ENVMAP', extra + '\n#ifdef USE_ENVMAP')
  .replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', 'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );\n' + radiancia);

export function fijo(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uCaja); vMundo(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', envmap(REFLEJO, 'reflectVec = normalize(aLaCaja(reflectVec));'))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
        .replace('lightMapTexel.rgb * lightMapIntensity', 'lightMapTexel.rgb * lightMapIntensity * uTinte').replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')          // la luz difusa ya viene en el mapa
        + `
#if defined(USE_LIGHTMAP) && defined(USE_ENVMAP)
  { float l = dot(lightMapIrradiance, vec3(.3, .59, .11)) / PI; radiance *= mix(.5, 1.0, smoothstep(0.0, .2, l)) * uTinte; }   // un rincón oscuro no refleja una ventana
#endif`);
  };
  m.customProgramCacheKey = () => 'fijo'; return m;
}

// Luz del entorno en armónicos esféricos, interpolada entre sondas. grupo = { sh: [9 Vector3], k: {value} }
export const grupoLuz = () => ({ sh: Array.from({ length: 9 }, () => new THREE.Vector3()), k: { value: 1 } });
export function movil(m, g) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uCaja, { uSH: { value: g.sh }, uLocal: g.k }); vMundo(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', envmap(REFLEJO + '\nuniform vec3 uSH[9]; uniform float uLocal;', 'reflectVec = normalize(aLaCaja(reflectVec));')
        .replace('return envMapColor.rgb * envMapIntensity;\n\n\t\t#else\n\n\t\t\treturn vec3( 0.0 );\n\n\t\t#endif\n\n\t}\n\n\t#ifdef USE_ANISOTROPY', 'return envMapColor.rgb * envMapIntensity * uLocal * uTinte;\n\n\t\t#else\n\n\t\t\treturn vec3( 0.0 );\n\n\t\t#endif\n\n\t}\n\n\t#ifdef USE_ANISOTROPY'))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
        .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += 1.35 * uTinte * max(vec3(0.0), shGetIrradianceAt( inverseTransformDirection( geometryNormal, viewMatrix ), uSH ));'));
  };
  m.customProgramCacheKey = () => 'movil'; return m;
}

// Mezcla las sondas cercanas a p en el grupo g
export function iluminar(g, p, S, sube = 1) {
  if (!S.lista.length) return; let w = 0; for (const c of g.sh) c.set(0, 0, 0);
  for (const s of S.lista) { const d = s.p.distanceToSquared(p) + .05, k = 1 / (d * d); w += k; for (let i = 0; i < 9; i++) g.sh[i].addScaledVector(s.sh[i], k); }
  for (const c of g.sh) c.multiplyScalar(sube / w);
  const l = c => c.x * .3 + c.y * .59 + c.z * .11; g.k.value = THREE.MathUtils.clamp(l(g.sh[0]) / S.centro, .15, 2.2);
}
