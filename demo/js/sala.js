// Carga de la sala horneada, luces en vivo, cristales, pecera y sondas de luz.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LightProbeGenerator } from 'three/addons/lights/LightProbeGenerator.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { fijo, movil, grupoLuz, sonda } from './materiales.js';
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree; THREE.Mesh.prototype.raycast = acceleratedRaycast;
const V3 = THREE.Vector3;

export async function cargar(renderer, avance, sin = []) {
  const man = new THREE.LoadingManager(); let hechos = 0; const TOT = 16; const uno = p => p.then(x => { avance(++hechos / TOT); return x; });
  const ktx = new KTX2Loader(man).setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer);
  const gl = new GLTFLoader(man).setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder), tl = new THREE.TextureLoader(man), R = 'assets/';
  const glb = n => uno(sin.includes(n) ? Promise.resolve({ scene: new THREE.Group() }) : gl.loadAsync(R + n + '.glb')), tex = async (n, srgb = true) => { const t = await uno(tl.loadAsync(R + n)); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const NS = ['piso', 'muros', 'muebles', 'cosas'];
  const [info, luzInfo, piso, muros, muebles, cosas, pez, r7, arma, manos, cuerpo, objetos, ...luz] = await Promise.all([fetch(R + 'sala.json').then(r => r.json()), fetch(R + 'luz.json').then(r => r.json()), ...NS.map(glb), glb('pez'), glb('r7'), glb('arma'), glb('manos'), glb('cuerpo'), glb('objetos'), ...NS.map(n => tex(`luz_${n}.webp`)), tex('pizarra.webp'), tex('noche.webp')]);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const afinar = m => { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = Math.min(8, aniso); };
  const partes = {}; [piso, muros, muebles, cosas].forEach((g, i) => {
    const o = g.scene, l = luz[i]; l.channel = 0;
    o.traverse(m => { if (!m.isMesh) return; const a = m.material; afinar(a); a.lightMap = l; a.lightMapIntensity = 1.8 * Math.PI * luzInfo.rango; a.aoMapIntensity = .3; fijo(a); m.receiveShadow = true; m.castShadow = true; a.shadowSide = THREE.DoubleSide; m.geometry.computeBoundsTree(); m.userData.sup = ['hormigon', 'pared', 'metal', 'metal'][i]; m.updateMatrixWorld(); m.matrixAutoUpdate = false; });
    partes[NS[i]] = o;
  });
  return { info, partes, pez: pez.scene, r7: r7.scene, arma: arma.scene, manos: manos.scene, cuerpo: cuerpo.scene, objetos: objetos.scene, pizarra: luz[4], noche: luz[5], afinar };
}

export function luces(scene, info, alta) {
  const L = {}, d = new THREE.DirectionalLight(new THREE.Color(...info.luna.color), info.luna.E); const dir = new V3(...info.luna.dir), c = new V3(0, 1.6, 0);
  d.position.copy(c).addScaledVector(dir, -9); d.target.position.copy(c); d.castShadow = true; Object.assign(d.shadow.camera, { left: -6.4, right: 6.4, top: 6, bottom: -6, near: .5, far: 22 }); d.shadow.mapSize.setScalar(alta ? 4096 : 2048); d.shadow.bias = -.0006; d.shadow.normalBias = .012; d.shadow.radius = 2.2; scene.add(d, d.target); L.luna = d;
  const f = info.flexo, s = new THREE.SpotLight(new THREE.Color(...f.color), 3.4, 0, f.ang / 2, f.blend, 2); s.position.set(...f.pos); s.target.position.set(...f.pos).addScaledVector(new V3(...f.dir), 1); s.castShadow = true; s.shadow.mapSize.setScalar(alta ? 2048 : 1024); s.shadow.camera.near = .12; s.shadow.camera.far = 9; s.shadow.bias = -.0012; s.shadow.normalBias = .01; s.shadow.radius = 3; scene.add(s, s.target); L.flexo = s;
  const fogon = new THREE.PointLight(0xffb060, 0, 9, 2); scene.add(fogon); L.fogon = fogon;
  const ojo = new THREE.SpotLight(0xff2a12, 0, 9, .42, .9, 1.6); scene.add(ojo, ojo.target); L.ojo = ojo; return L;
}

export function cristales(scene, info, pizTex, pezBase, noche) {
  const X = { anim: [], sinAO: [] }, P = info.pecera, c = new V3(P.c[0], P.c[1], P.c[2]), [w, h, l] = P.t;
  const vidrio = () => fijo(new THREE.MeshStandardMaterial({ color: 0x0c1412, roughness: .06, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 1.4, depthWrite: false }));
  // agua: tono, líneas de luz que se mueven y superficie
  const agua = new THREE.Mesh(new THREE.BoxGeometry(w - .03, h - .07, l - .03), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.); v = -q.xyz; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform float t; varying vec3 p, n, v;
      float c(vec2 q){ float k = 0.; for (int i = 0; i < 3; i++) { float f = float(i); q = mat2(.8, .6, -.6, .8) * q * 1.35 + vec2(t * .11 + f, -t * .08); k += abs(sin(q.x + sin(q.y * 1.3 + t * .5)) * sin(q.y * .9 + sin(q.x + t * .4))); } return pow(clamp(1. - k / 3., 0., 1.), 5.); }
      void main(){ float y = p.y / ${(h - .07).toFixed(3)} + .5; float fr = pow(clamp(1. - abs(dot(normalize(n), normalize(v))), 0., 1.), 3.);
        vec3 a = mix(vec3(.004, .055, .06), vec3(.05, .36, .38), y * y); a += vec3(.35, .95, .9) * c(vec2(p.z * 9., p.y * 4. + p.x * 9.)) * y * .35; a += vec3(.2, .6, .62) * smoothstep(.96, 1., y) + fr * vec3(.05, .16, .17);
        gl_FragColor = vec4(a, .3 + .25 * (1. - y) + fr * .2); }` }));
  agua.position.copy(c).add(new V3(0, h / 2 - .02, 0)); agua.renderOrder = 2; scene.add(agua); X.anim.push(t => { agua.material.uniforms.t.value = t; }); X.sinAO.push(agua);
  const urna = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), vidrio()); urna.position.copy(c).add(new V3(0, h / 2, 0)); urna.renderOrder = 3; urna.userData.sup = 'cristal'; scene.add(urna); X.sinAO.push(urna); X.urna = urna;
  // peces: dos, uno grande y lento que sigue al otro
  let mp; pezBase.traverse(m => { if (m.isMesh) mp = m; }); mp.updateWorldMatrix(true, false); mp.geometry.applyMatrix4(mp.matrixWorld); mp.geometry.deleteAttribute('tangent'); mp.material.emissive = new THREE.Color(0x4a2a12); mp.material.emissiveMap = mp.material.map; mp.material.emissiveIntensity = 1.6;
  X.peces = [[1, 0, 1.0], [.72, 2.3, 1.35]].map(([e, f, v]) => { const m = new THREE.Mesh(mp.geometry, mp.material); m.scale.setScalar(e * 1.25); scene.add(m); m.userData = { f, v }; return m; });
  const q = (t, o) => new V3(c.x + Math.sin(t * .37 + o) * .11, c.y + .33 + Math.sin(t * .23 + o * 2) * .11, c.z + Math.sin(t * .29 + o * 1.7) * .52), a = new V3();
  X.anim.push(t => { for (const m of X.peces) { const u = t * m.userData.v; m.position.copy(q(u, m.userData.f)); a.copy(q(u + .25, m.userData.f)).sub(m.position); m.rotation.y = Math.atan2(a.x, a.z) + Math.sin(u * 7) * .16; m.rotation.x = -a.y * 2; } });
  const nb = 46, bg = new THREE.InstancedMesh(new THREE.SphereGeometry(.0042, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbff4f0, emissive: 0x3f9c98, emissiveIntensity: .8, roughness: .1, transparent: true, opacity: .6 }), nb), mt = new THREE.Matrix4(); bg.frustumCulled = false; scene.add(bg); X.sinAO.push(bg);
  X.anim.push(t => { for (let i = 0; i < nb; i++) { const u = (t * (.22 + (i % 5) * .02) + i * .137) % 1, s = .5 + (i % 4) * .25; mt.makeScale(s, s, s); mt.setPosition(c.x + .13 + Math.sin(u * 14 + i) * .008, c.y + .07 + u * (h - .13), c.z - .5 + Math.cos(u * 11 + i) * .008); bg.setMatrixAt(i, mt); } bg.instanceMatrix.needsUpdate = true; });
  // ventana: cristal y noche fuera
  const vt = info.ventana, gw = new THREE.Mesh(new THREE.PlaneGeometry(vt.z[1] - vt.z[0], vt.y[1] - vt.y[0]), vidrio()); gw.material.opacity = .22; gw.rotation.y = -Math.PI / 2; gw.position.set(5.19, (vt.y[0] + vt.y[1]) / 2, (vt.z[0] + vt.z[1]) / 2); gw.userData.sup = 'cristal'; scene.add(gw); X.sinAO.push(gw); X.vidrioVentana = gw;
  noche.flipY = true; noche.needsUpdate = true; const cielo = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), new THREE.MeshBasicMaterial({ map: noche, color: new THREE.Color(1.2, 1.3, 1.5) })); cielo.rotation.y = -Math.PI / 2; cielo.position.set(15, 3.6, 1); scene.add(cielo);
  // pizarra: tiza sobre negro, con el baño de la regleta de arriba
  const piz = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 1.26), new THREE.MeshBasicMaterial({ map: pizTex })); pizTex.flipY = true; pizTex.needsUpdate = true; piz.position.set(-1.75, 1.78, -3.964); piz.userData.sup = 'madera'; scene.add(piz); X.pizarra = piz;
  // emisores visibles: bombilla, regleta, piloto, llama
  const em = (g, c, f, p, r) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f) })); m.position.set(...p); if (r) m.rotation.set(...r); m.userData.sinAO = true; scene.add(m); return m; };
  X.bombilla = em(new THREE.SphereGeometry(.03, 20, 14), 0xffcf94, 14, info.flexo.pos); X.tubo = em(new THREE.CylinderGeometry(.013, .013, 1.36, 12), 0xffe9c8, 7, [-1.75, 2.672, -3.62], [0, 0, Math.PI / 2]); X.piloto = em(new THREE.BoxGeometry(.03, .1, .24), 0xff2a12, 9, [-4.9, 2.75, .9]);
  const ll = em(new THREE.SphereGeometry(.0048, 12, 10), 0xffa040, 16, info.vela); X.anim.push(t => { const k = 1 + .12 * Math.sin(t * 13) * Math.sin(t * 7.3); ll.scale.set(1, 2.7 * k, 1); ll.position.x = info.vela[0] + Math.sin(t * 3.1) * .0008; });
  return X;
}

// Fotografía la sala ya iluminada: un reflejo general y una rejilla de sondas difusas para lo que se mueve.
export async function sondear(renderer, scene, ocultar, suaves) {
  // las luces suaves solo existen en el horneado: durante la foto se cuelgan como paneles encendidos para que robot, arma y manos también las reciban
  const paneles = new THREE.Group(); for (const l of suaves) { const area = l.tipo === 'AREA', A = area ? l.t[0] * l.t[1] : Math.PI * .02, L = area ? l.W / (4 * A) : l.W / (4 * Math.PI * Math.PI * A), m = new THREE.Mesh(area ? new THREE.PlaneGeometry(l.t[0], l.t[1]) : new THREE.SphereGeometry(Math.sqrt(.02), 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...l.color).multiplyScalar(Math.min(L, 60)) })); if (area) { const M = new THREE.Matrix4().fromArray(l.m); M.decompose(m.position, m.quaternion, m.scale); m.scale.set(1, 1, 1); m.rotateY(Math.PI); m.position.addScaledVector(new V3(...l.dir), l.n === 'cielo' ? .35 : .01); } else m.position.set(...l.pos); paneles.add(m); } scene.add(paneles);
  const vis = ocultar.map(o => o.visible); ocultar.forEach(o => { o.visible = false; }); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  const fotos = [], S = { lista: [], centro: 1 }, l = c => c.x * .3 + c.y * .59 + c.z * .11;
  const foto = (p, n) => { const rt = new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(.05, 40, rt); c.position.copy(p); c.update(renderer, scene); return rt; };
  const g = foto(sonda.pos, 512), pm = new THREE.PMREMGenerator(renderer), env = pm.fromCubemap(g.texture).texture;
  for (const x of [-3.6, -1.6, .4, 2.4, 3.9]) for (const z of [-2.7, -1.1, .7, 2.6]) for (const y of [.5, 1.6]) { const p = new V3(x, y, z); fotos.push([p, foto(p, 32)]); }
  // las lecturas van a la vez: de una en una, una pestaña en segundo plano tardaba minutos
  S.lista = await Promise.all(fotos.map(async ([p, rt]) => { const pr = await LightProbeGenerator.fromCubeRenderTarget(renderer, rt); rt.dispose(); return { p, sh: pr.sh.coefficients.map(c => c.clone()) }; }));
  S.centro = S.lista.reduce((a, s) => a + l(s.sh[0]), 0) / S.lista.length; ocultar.forEach((o, i) => { o.visible = vis[i]; }); scene.remove(paneles); renderer.toneMapping = tm; return { env, S };
}
