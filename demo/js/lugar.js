// Pasear por un lugar: demo/?lugar=carguero · &vista=1..6 los planos de Blender · &arma con las manos y la X-56D · &stats · &calidad=alta|media
// Un lugar puede pedir pelea (&pelea=<nombre>): lleva arma, manos, vida y a quien pelee, en su propio archivo (PROPIO.peleas)
// Todo lo que cambia de un sitio a otro llega en assets/lugares/<nombre>/lugar.json; lo que solo hace ese sitio, en LUGARES.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Luz, vestir, enMetros, BALANCEO } from './lugar_luz.js';
import { gente, vaiven } from './lugar_gente.js';
import { Espejo, Bruma } from './lugar_aire.js';
import { montar } from './posproceso.js';
import { efectos } from './efectos.js';
import { humo, aireLugar } from './humo.js';
import { grupoLuz } from './materiales.js';
import { Jugador } from './jugador.js';
import { Entrada } from './entrada.js';
import { crearAmbiente } from './ambiente.js';
import * as SO from './sonido.js';
import { inventario } from './inventario.js';
import * as carguero from './lugar_carguero.js';
import * as calle from './lugar_calle.js';
import * as corona from './lugar_corona.js';
import * as cuartel from './lugar_cuartel.js';
import * as casas from './lugar_casas.js';
const LUGARES = { carguero, calle, corona, cuartel, ...casas };
const V3 = THREE.Vector3, M4 = THREE.Matrix4, $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), G = window.DEMO = { listo: false, jugando: false }, NOMBRE = Q.get('lugar'), PROPIO = LUGARES[NOMBRE], PELEA = PROPIO?.peleas?.[Q.get('pelea')], EST = PROPIO?.estados ? (PROPIO.estados.includes((Q.get('estado') || '').toLowerCase()) ? Q.get('estado').toLowerCase() : PROPIO.estados[0]) : '', R = `assets/lugares/${NOMBRE}/${EST && EST + '/'}`;
const guarda = (k, d) => { try { return localStorage.getItem('demo.' + k) ?? d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem('demo.' + k, v); } catch { /* sin almacenamiento */ } }, amor = THREE.MathUtils.damp;

const renderer = new THREE.WebGLRenderer({ canvas: $('#lienzo'), antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const gi = renderer.getContext(), ext = gi.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? gi.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gi.getParameter(gi.RENDERER), integrada = /intel|uhd|iris|swiftshader|basic render/i.test(gpu); G.gpu = gpu;
const calidad = Q.get('calidad') || guarda('calidad', integrada ? 'media' : 'alta'), alta = calidad !== 'media', scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .035, PROPIO?.lejos || 60); scene.background = new THREE.Color(0);
{ const q = new URLSearchParams(location.search); document.querySelectorAll('[name=calidad]').forEach(r => { r.checked = r.value === calidad; r.onchange = () => { pon('calidad', r.value); q.set('calidad', r.value); location.search = q; }; }); $('#gpu').textContent = integrada ? 'Tu navegador está usando la gráfica integrada. En Windows: Configuración › Pantalla › Gráficos › tu navegador › Alto rendimiento.' : ''; }
document.title = 'Larga vida al Rey · ' + PROPIO.titulo; $('h1').textContent = PROPIO.titulo; $('.caja > p').textContent = PROPIO.texto; $('table').innerHTML = '<thead><tr><td></td><th>Ratón y teclado</th><th>Mando</th></tr></thead><tbody><tr><th>Andar</th><td>W A S D</td><td>Palanca izq.</td></tr><tr><th>Mirar</th><td>Ratón</td><td>Palanca der.</td></tr><tr><th>Usar</th><td>E</td><td>✕</td></tr><tr><th>Linterna</th><td>G</td><td>↑</td></tr><tr><th>Correr, agacharte</th><td>Mayús, C</td><td>L3, R3</td></tr></tbody>'; $('.nota').textContent = PROPIO.nota || ''; $('#vida').hidden = true;

/** Sin arma no hace falta bajar sus 19 MB: el cuerpo del jugador se monta sobre piezas vacías con los mismos nombres. */
function hueco() { const p = (...n) => { const g = new THREE.Group(); for (const k of n) { const o = new THREE.Mesh(new THREE.BoxGeometry(.001, .001, .001), new THREE.MeshBasicMaterial()); o.name = k; g.add(o); } return g; }; return { arma: p('arma', 'cargador', 'cerrojo', 'gatillo', 'Led_ini', 'Led_fin', 'Visor', 'Boca', 'Expulsion'), manos: p('manoI', 'manoD'), cuerpo: p('puno', 'bota', 'tramo', 'cuchillo') }; }

/** una malla larga se parte en tramos que comparten vértices: lo que queda a la espalda no se dibuja */
function trocear(m, lado) {
  const g = m.geometry, ix = g.index, p = g.attributes.position; if (!ix || ix.count < 9000) return; const por = new Map(); for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), k = Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / lado) + ',' + Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / lado / 2); let l = por.get(k); if (!l) por.set(k, l = []); l.push(a, b, c); } if (por.size < 2) return;
  const v = new V3(), pa = m.parent; for (const l of por.values()) { const q = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) q.setAttribute(n, a); q.setIndex(new THREE.BufferAttribute(p.count > 65535 ? new Uint32Array(l) : new Uint16Array(l), 1)); const b = q.boundingBox = new THREE.Box3(); for (const i of l) b.expandByPoint(v.fromBufferAttribute(p, i)); q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(q, m.material); o.name = m.name; pa.add(o); } m.removeFromParent();
}

async function empezar() {
  const T0 = performance.now(), ms = G.carga = {}, ya = n => { ms[n] = Math.round(performance.now() - T0); }; const avance = [0, 0, 0], pinta = () => { $('#barra i').style.transform = `scaleX(${avance[0] * .3 + avance[1] * .4 + avance[2] * .3})`; };
  const ktx = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer), gl = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder), glb = (n, i) => gl.loadAsync(n, e => { if (e.total) { avance[i] = e.loaded / e.total; pinta(); } }).then(g => { avance[i] = 1; pinta(); return g.scene; });
  const info = G.info = await fetch(R + 'lugar.json').then(r => { if (!r.ok) throw new Error('No existe ese lugar'); return r.json(); }), con = Q.has('arma') || !!PELEA;
  const [fijo, comun, previo, gent, luz, ...cosas] = await Promise.all([glb(R + 'fijo.glb', 0), info.comun ? gl.loadAsync(R + info.comun).then(g => g.scene) : null, PROPIO.cargar?.({ R, info, alta }) || {}, info.copias.some(c => c.pose) ? glb(R + 'gente.glb', 1) : null, Luz.cargar(renderer, info, R, !alta, k => { avance[2] = k; pinta(); }, PROPIO.ganancia), ...(con ? ['arma', 'manos', 'cuerpo'].map(n => gl.loadAsync(`assets/${n}.glb`).then(g => g.scene)) : [])]); ya('descarga');
  if (PROPIO.puerta) luz.conPuerta(PROPIO.puerta); const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), tex = m => { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = aniso; };

  // ---- salas: cada una con su reflejo, que se fotografía al final
  const salas = info.salas.map(s => ({ ...s, uSonda: { value: new V3(...s.sonda) }, uMin: { value: new V3(...s.min) }, uMax: { value: new V3(...s.max) }, uLum: { value: 1 }, mats: new Set() })), dentro = (s, p) => p.x >= s.min[0] && p.x <= s.max[0] && p.z >= s.min[2] && p.z <= s.max[2], salaDe = p => [...salas].reverse().find(s => dentro(s, p)) || salas[1] || salas[0], S0 = salas.find(s => s.n === PROPIO.principal) || salas[0];
  const viste = (m, modo, op) => { tex(m); m.aoMapIntensity = { mapa: 0, puntos: .5, aire: .7 }[modo] ?? .6; op.sala.mats.add(m); return vestir(m, modo, luz, op); }, espejo = alta ? new Espejo(PROPIO.agua?.[EST] || 0) : null, N = {}, pat = {}, mov = {}; info.mat = {};
  enMetros(fijo); if (gent) enMetros(gent); const color = {}; for (const o of [...fijo.children]) { const c = o.name[0]; (c === 'f' ? N : c === 'p' ? pat : c === 't' ? color : mov)[o.name.slice(2)] = o; } const mallas = o => { const l = []; o.traverse(m => { if (m.isMesh) l.push(m); }); return l; };
  // lo común a los estados trae malla y relieve; su color viene con el estado, en un triángulo suelto
  if (comun) { enMetros(comun); for (const o of [...comun.children]) { const g = o.name.slice(2), t = color[g] && mallas(color[g])[0]; N[g] = o; if (t) for (const m of mallas(o)) { const q = t.material.clone(); q.normalMap = m.material.normalMap; q.normalScale.copy(m.material.normalScale); m.material = q; } } }
  fijo.traverse(o => { if (o.isMesh && ['etiquetas', 'pegatinas'].includes(o.material.name)) { info.mat[o.material.name] = o.material; o.material.map.anisotropy = aniso; } });

  // ---- lo que no se mueve
  const nave = new THREE.Group(); scene.add(nave); const centro = new V3(), caja = new THREE.Box3();
  if (PROPIO.trocear) for (const o of Object.values(N)) for (const m of mallas(o)) trocear(m, PROPIO.trocear);
  for (const [g, o] of Object.entries(N)) for (const m of mallas(o)) {
    caja.setFromObject(m); caja.getCenter(centro); const sala = salas.find(s => s.n === PROPIO.sala?.[g]) || salaDe(centro), v = PROPIO.cristal?.(m.material.name); nave.attach(m); m.matrixAutoUpdate = false; m.userData.grupo = g; m.castShadow = !!PROPIO.tapan?.includes(g);
    if (v) { m.material = viste(v, 'puntos', { sala, base: info.puntos['f:' + g], dorso: info.puntos[`f:${g}:dorso`] - info.puntos['f:' + g], trasluz: true, ...v.userData.op }); m.userData.sinAO = true; m.renderOrder = 3; }
    else if (info.mapa[g]) m.material = viste(m.material, 'mapa', { sala, rect: info.mapa[g], reflejo: g === PROPIO.suelo ? espejo : null, ...PROPIO.opPagina?.(g, previo) }); else { const q = m.material = m.material.clone(); if (g === 'papel') q.side = THREE.DoubleSide; viste(q, 'puntos', { sala, base: info.puntos['f:' + g], clave: g, ...PROPIO.opMaterial?.(q.name) }); }
    if (g === PROPIO.suelo) espejo?.ocultar.push(m);
  }
  // ---- lo que se repite
  const ultimo = m => { const a = m.geometry.attributes._luz; let k = 0; for (let i = 0; i < a.count; i++) k = Math.max(k, a.getX(i)); return k; };
  const lam = [], porPat = {}; for (const c of info.copias) if (!c.pose) (porPat[c.n] ||= []).push(c); G.copias = {};
  for (const [n, cs] of Object.entries(porPat)) {
    const o = pat[n]; if (!o) { console.warn('falta el patrón', n); continue; } for (const m of mallas(o)) {
      const brilla = PROPIO.brilla[n], v = PROPIO.cristal?.(m.material.name), por = {}; for (const c of cs) { const p = new V3(c.m[12], c.m[13], c.m[14]), s = brilla ? salas[0] : salaDe(p); (por[s.n] ||= { s, l: [] }).l.push(c); }
      for (const { s, l } of Object.values(por)) {
        let mat; const g = m.geometry.clone(); if (brilla) mat = new THREE.MeshBasicMaterial({ color: 0xffffff }); else if (v) mat = viste(v.clone(), 'puntos', { sala: s, copias: true, trasluz: true, dorso: ultimo(m) + 1, ...v.userData.op }); else mat = viste(m.material.clone(), 'puntos', { sala: s, copias: true, cuelga: !!PROPIO.cuelga?.(n), ...(PROPIO.toque?.[n] ? { clave: n, toque: s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + PROPIO.toque[n]); } } : {}) });
        const q = new THREE.InstancedMesh(g, mat, l.length); l.forEach((c, i) => q.setMatrixAt(i, new M4().fromArray(c.m))); if (!brilla) g.setAttribute('aBase', new THREE.InstancedBufferAttribute(Float32Array.from(l, c => c.base), 1)); if (PROPIO.cuelga?.(n)) g.setAttribute('aBal', new THREE.InstancedBufferAttribute(Float32Array.from(l.flatMap(c => { const w = vaiven(c.m[12], c.m[13], c.m[14]); return [c.m[13], w.amp, w.fase]; })), 3)); if (v) { q.userData.sinAO = true; q.renderOrder = 3; } q.computeBoundingSphere(); scene.add(q); (G.copias[n] ||= []).push(q); q.userData.lista = l;
        if (brilla) { q.userData.sinAO = true; lam.push({ q, l, f: brilla }); l.forEach((c, i) => q.setColorAt(i, new THREE.Color(0))); }
      }
    }
  }
  const enReflejo = on => { for (const { q } of lam) q.material.color.setScalar(on ? PROPIO.lamparas || 1 : 1); propio?.enReflejo?.(on); };      // en Blender la lámpara también sale en los reflejos, y brilla mucho más que el tubo que se ve
  const pintaLamparas = () => { const c = new THREE.Color(); for (const { q, l, f } of lam) { l.forEach((k, i) => { const g = PROPIO.grupoDe(k), t = luz.nivel[g] ?? 1; q.setColorAt(i, c.set(info.luces[g]?.color || '#ffffff').multiplyScalar(f * t + .002)); }); q.instanceColor.needsUpdate = true; } };
  // ---- lo que se mueve: lee la luz del aire allí donde esté
  for (const [k, o] of Object.entries(mov)) { const d = info.moviles[k]; if (!d) continue; const g = new THREE.Group(); new M4().fromArray(d.estado || d.m).decompose(g.position, g.quaternion, g.scale); o.position.set(0, 0, 0); o.quaternion.identity(); g.add(o); scene.add(g); g.updateMatrixWorld(true); for (const m of mallas(o)) { const quieto = d.base != null, op = PROPIO.opMaterial?.(m.material.name, k) || {}; m.material = m.material.clone(); viste(m.material, quieto ? 'puntos' : 'aire', { sala: salaDe(g.position), base: d.base, ...op }); m.castShadow = true; if (m.material.emissiveMap) m.material.emissive.set(0xffffff); } mov[k] = g; g.userData.casa = d; } G.mov = mov;
  let propio = null; const GE = gent ? gente(scene, info, gent, luz, S0, { media: !alta, tex }) : null; if (GE) for (const q of GE.mallas) S0.mats.add(q.material); ya('escena');

  // ---- cosas propias del sitio, jugador y cámara
  const L = { fogon: new THREE.PointLight(0xffb060, 0, 9, 2), luna: { shadow: {} }, flexo: { shadow: {} } }, gM = grupoLuz(), F = efectos(scene, gM, info.cols); scene.add(L.fogon);
  const lin = new THREE.SpotLight(0xfff0d8, 0, 26, .33, .65, 2); lin.position.set(.16, -.14, -.05); lin.target.position.set(0, -.02, -4); cam.add(lin, lin.target); lin.castShadow = false;
  const E = new Entrada(), D = con ? { arma: cosas[0], manos: cosas[1], cuerpo: cosas[2] } : hueco(); if (con) for (const o of Object.values(D)) o.traverse(m => { if (m.isMesh && !m.material.userData.sala) viste(m.material, 'aire', { sala: S0, clave: 'yo' }); });
  const J = new Jugador(cam, scene, D, F, L, info.cols.filter(c => c.max[1] > .1), E); J.robots = []; J.robot = null; J.cambiarModo('historia', true); J.pos.set(...PROPIO.inicio.p); J.yaw = PROPIO.inicio.yaw; J.pitch = 0;
  propio = PROPIO.crear({ previo, nave, THREE, scene, renderer, info, luz, salas, mov, gente: GE, J, E, G, SO, cam, F, alta, vestir: viste, gent, copias: G.copias, aviso: (t, d) => aviso(t, d) }); for (const o of propio.ocultarEspejo || []) espejo?.ocultar.push(o);
  if (espejo) { for (const n of PROPIO.sinEspejo || []) for (const q of G.copias[n] || []) espejo.ocultar.push(q); espejo.ocultar.push(...nave.children.filter(m => (PROPIO.sinEspejo || []).includes(m.userData.grupo)), J.rig); }

  // humo, fuego y explosiones: solo donde el lugar los pide. Sus dos luces entran antes de compilar, para que un golpe no dé un tirón
  const H = PROPIO.humos ? await humo(renderer, { cam, aire: aireLugar(luz), F, alta, vestir: m => viste(m, 'aire', { sala: S0, clave: 'restos' }) }) : null; if (H) { scene.add(H.grupo); H.pisar = propio.pisar || null; espejo?.ocultar.push(H.grupo); }

  // la pelea, si el lugar la tiene y se pide: entra antes de compilar, con su luz puesta
  const PE = PELEA ? await (await PELEA()).crear({ renderer, scene, cam, J, E, F, H, SO, salas, propio, info, alta, vestir: viste, aviso: (t, d) => aviso(t, d), jugar: on => jugar(on), G, inicio: PROPIO.inicio }) : null;

  scene.traverse(o => { if (o.isMesh && !o.userData.sinAO) o.receiveShadow = true; });
  // ---- fotos de los reflejos: con todo encendido, una por sala
  luz.sumar(); pintaLamparas(); const pm = new THREE.PMREMGenerator(renderer), rtc = new THREE.WebGLCubeRenderTarget(alta ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); J.rig.visible = false; if (GE) for (const b of GE.cuerpos) b.visible = true;
  renderer.setRenderTarget(rtc); renderer.clear(); renderer.setRenderTarget(null); const vacio = pm.fromCubemap(rtc.texture).texture; for (const s of salas) for (const m of s.mats) m.envMap = vacio; propio.fotos?.(true); PE?.fotos(true); enReflejo(true);      // del mismo tamaño que las buenas: así cada material se compila una sola vez
  renderer.setRenderTarget(rtc); const comp = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await comp; ya('compilado');
  for (const s of salas) { const c = new THREE.CubeCamera(.1, cam.far, rtc); c.position.copy(s.uSonda.value); if (GE) GE.todos(c.position); c.update(renderer, scene); s.env = pm.fromCubemap(rtc.texture).texture; s.uLum.value = Math.max(1e-4, luz.en(c.position).lum); } for (const s of salas) for (const m of s.mats) { m.envMap = s.env; } propio.fotos?.(false); PE?.fotos(false); enReflejo(false); rtc.dispose(); ya('reflejos');

  let prof = null; const P = montar(renderer, scene, cam, L, calidad), bruma = new Bruma(cam, luz, () => prof || P.ao.normalRenderTarget.depthTexture, { ...PROPIO.bruma, foco: propio.foco }); P.co.insertPass(bruma, 2); H?.montar(P); P.fin.fuerzaHaces.value = 0; P.fin.grano.value = PROPIO.grano ?? 1; P.ao.blendIntensity = .55; Object.assign(P.bl, PROPIO.brillo || {});
  // la oclusión necesita saber la profundidad. En vez de dibujar el lugar otra vez, se aprovecha la que ya dejó la imagen: la mitad de triángulos y de llamadas
  if (PROPIO.unaPasada) { for (const r of [P.co.renderTarget1, P.co.renderTarget2]) { r.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); } P.ao.setGBuffer(P.co.readBuffer.depthTexture); const pinta = P.ao.render.bind(P.ao); P.ao.render = (r, w, l, ...x) => { prof = P.ao.gtaoMaterial.uniforms.tDepth.value = P.ao.pdMaterial.uniforms.tDepth.value = l.depthTexture; pinta(r, w, l, ...x); }; }
  P.ao.normalMaterial.onBeforeCompile = s => { s.uniforms.uT = luz.u.uT; s.vertexShader = '#define USE_CUELGA\n' + s.vertexShader.replace('#include <common>', '#include <common>\n' + BALANCEO).replace('#include <project_vertex>', 'vec4 enM = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n enM = instanceMatrix * enM;\n#endif\nenM = modelMatrix * enM;\n#ifdef USE_INSTANCING\n enM = cuelga(enM);\n#endif\nvec4 mvPosition = viewMatrix * enM; gl_Position = projectionMatrix * mvPosition;'); };
  const tam = () => { const pr = (calidad === 'ultra' ? Math.min(2, Math.max(1.5, devicePixelRatio)) : Math.min(devicePixelRatio, alta ? 1.5 : 1)) * (+Q.get('escala') || (integrada ? .8 : 1)); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); P.tam(innerWidth, innerHeight, pr); espejo?.tam(innerWidth * pr, innerHeight * pr); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', tam); tam();

  // ---- entrada, sonido y rótulos
  let AM = null, tAv = 0; const aviso = (t, d = 3) => { $('#aviso').textContent = t; tAv = d; }, sonar = () => SO.iniciar({ sala: false }).then(() => { if (AM) return; AM = G.AM = crearAmbiente(SO.ctx(), SO.bus()); AM.lugar(PROPIO.sonidoDe || (NOMBRE === 'calle' && EST === 'c' ? 'calle_seca' : NOMBRE)); propio.ambiente?.(AM); });
  addEventListener('keydown', e => { if (G.jugando && ['Tab', 'Space', 'ControlLeft'].includes(e.code)) e.preventDefault(); }); const C = v => Math.max(-180, Math.min(180, v)); addEventListener('mousemove', e => { if (document.pointerLockElement) J.raton(C(e.movementX), C(e.movementY)); }); addEventListener('mousedown', e => { if (document.pointerLockElement) E.boton(e.button, true); }); addEventListener('mouseup', e => E.boton(e.button, false)); addEventListener('contextmenu', e => e.preventDefault());
  const jugar = on => { G.jugando = on; document.body.classList.toggle('jugando', on); E.vaciar(); if (on) G.vista = null; }; G.jugar = jugar; document.addEventListener('pointerlockchange', () => jugar(!!document.pointerLockElement)); $('#entrar').onclick = async () => { sonar(); try { await renderer.domElement.requestPointerLock({ unadjustedMovement: true }); } catch { try { await renderer.domElement.requestPointerLock(); } catch { aviso('Vuelve a pulsar para capturar el ratón.'); } } }; const se = $('#sens'); se.value = guarda('sens', 1); J.sens = +se.value; se.oninput = () => { J.sens = +se.value; pon('sens', se.value); };

  // ---- planos fijos, iguales a los de Blender
  const mira = (de, a, lente) => { cam.position.set(...de); cam.up.set(0, 1, 0); cam.lookAt(...a); cam.fov = 2 * Math.atan(18 / lente / (16 / 9)) * 180 / Math.PI; cam.updateProjectionMatrix(); }, ej = v => [v[0], v[2], -v[1]]; let exFija = null;
  const vista = G.verVista = n => { const v = info.vistas[n] || info.vistas['0' + n]; if (!v) return false; G.vista = v; propio.vista?.(n.padStart(2, '0'), v); exFija = 2 ** v.exp; J.rig.visible = false; document.body.classList.add('jugando'); return true; };
  /** Alguien vivo en el lugar. Interfaz de maquinas.md §9. Lee la luz horneada del aire donde esté, y la suya (la del Farolero) se suma encima.
   *  await DEMO.alojar('podenco', { p: [x, y, z], yaw }) · quien quiera moverlo por su cuenta pone `solo: true` y llama a paso() */
  const vivos = G.vivos = [], bases = {}; G.alojar = async (tipo, { p = [0, 0, 0], yaw = 0, cerebro = null, solo = false, ...op } = {}) => {
    const mq = await import('./maquina.js'), mod = await import(`./${tipo}.js`), Clase = mod[tipo[0].toUpperCase() + tipo.slice(1)], base = await (bases[tipo] ||= mq.cargarMaquina(renderer, `assets/${tipo}.glb`)), v = new Clase(base, scene, { F, cols: info.cols, alSonar: e => mq.suena?.(e, SO), sombra: alta ? 512 : 0, ...op });
    const nacer = v.nacer.bind(v), ropa = () => { const s = salaDe(v.P); v.root.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.userData.sala) { viste(o.material, 'aire', { sala: s, clave: tipo }); o.material.envMap = s.env || null; } }); }; v.nacer = (...a) => { const q = nacer(...a); ropa(); return q; }; v.nacer({ p: new V3(...p), yaw }); if (cerebro) v.cerebro = cerebro; v.solo = solo; vivos.push(v); return v; };
  // la bombilla que lleva alguien encima solo dibuja en su sombra lo que tiene a mano: lo de más allá apenas lo alumbra y costaba media calle, seis veces por fotograma
  const cajas = nave.children.filter(m => m.castShadow).map(m => [m, new THREE.Box3().setFromObject(m)]), sueltas = Object.values(mov).map(g => [mallas(g), g]), lz = new V3(); const candiles = () => { const { alcance, ritmo } = PROPIO.sombraViva, L = vivos.filter(v => v.luz?.castShadow).map(v => { v.ritmo = Math.max(ritmo, v.ritmo || 1); return v.luz.getWorldPosition(new V3()); }); if (!L.length) return; for (const [m, c] of cajas) m.castShadow = L.some(p => c.distanceToPoint(p) < alcance); for (const [ms, g] of sueltas) { const s = L.some(p => g.getWorldPosition(lz).distanceTo(p) < alcance); for (const m of ms) m.castShadow = s; } };
  G.echar = v => { const i = vivos.indexOf(v); if (i >= 0) vivos.splice(i, 1); for (const r of v.restos) r.o.removeFromParent(); v.root.removeFromParent(); };
  Object.assign(G, { J, E, F, H, P, S: salas, luz, GE, espejo, bruma, scene, cam, renderer, THREE, SO, propio, lin });

  let alto = 0, t = 0, prev = performance.now(), n = 0, acc = 0, expo = null, linOn = false; const st = $('#datos'), pc = new V3(), dir = new V3(), arr = new V3(), s1 = { rgb: new V3(), dir: new V3(), lum: 0 }; if (Q.has('stats')) st.hidden = false; renderer.info.autoReset = false;
  const cuadro = (dt, simular = true) => {
    if (inventario.frena()) return; const real = dt; if (PE && simular) dt = PE.tiempo(dt); t += dt; luz.u.uT.value = t; E.modo = PE ? J.pelea.modo : 'arma'; E.leer(G.mando); if (E.nuevo.pausa || !simular && !G.vista && E.tipo !== 'teclado' && E.nuevo.usar) { const on = !G.jugando; if (on) sonar(); else document.exitPointerLock?.(); jugar(on); simular = on; } if (!con) for (const k of ['disparar', 'apuntar', 'cambiar', 'izq', 'der', 'recargar', 'esquivar']) E.nuevo[k] = E.mano[k] = false;
    if (E.nuevo.tirar && simular && !(PE && J.pelea.lanzar())) { linOn = !linOn; SO.son('recoger', { v: .3, r: 2.2 }); } lin.intensity = amor(lin.intensity, linOn ? 30 : 0, 30, dt);
    if (simular && !G.vista) { J.paso(dt, t); if (propio.pisar) cam.position.y += alto = amor(alto, propio.pisar(J.pos.x, J.pos.z), 12, dt); J.rig.visible &&= con; for (const l of [J.pelea.lado.izq, J.pelea.lado.der]) { l.eb.visible &&= con; l.ec.visible = con; } GE?.rozar(J.pos, Math.hypot(J.v.x, J.v.z), dt); } else if (G.vista) mira(ej(G.vista.de), ej(G.vista.a), G.vista.lente); else { const i = PROPIO.menu; mira([i.de[0] + Math.sin(t * .11) * .25, i.de[1], i.de[2]], i.a, i.lente); J.rig.visible = false; for (const l of [J.pelea.lado.izq, J.pelea.lado.der]) l.eb.visible = l.ec.visible = false; }
    if (PROPIO.sombraViva) candiles();
    PE?.paso(dt, simular && !G.vista);
    for (const v of vivos) if (!v.solo) v.paso(dt, J); propio.paso(dt, simular && !G.vista, t); F.paso(dt); H?.paso(dt); if (luz.sumar()) pintaLamparas(); cam.updateMatrixWorld(); cam.getWorldPosition(pc); GE?.paso(cam, espejo); SO.oyente(pc.clone(), dir.set(0, 0, -1).applyQuaternion(cam.quaternion), arr.set(0, 1, 0).applyQuaternion(cam.quaternion)); AM?.oyente(pc);
    // la vista se acostumbra: cada sala tiene su exposición y, si se apaga, los ojos se abren
    const s = salaDe(pc), lum = luz.en(pc, s1).lum, ex = exFija && G.vista ? exFija : 2 ** (s.exp + Math.min(2.4, Math.max(-.35, Math.log2(s.uLum.value / Math.max(lum, 1e-5)) * .45))) * (+Q.get('exp') || 1); expo = expo === null || G.vista ? ex : amor(expo, ex, 1.5, dt); const f = P.fin; f.toneMappingExposure.value = expo * (PROPIO.exposicion || 1); f.t.value = t % 10; f.mira.value = 0; f.danio.value = 0; f.negro.value = propio.negro ?? 1; tAv -= dt; $('#aviso').style.opacity = tAv > 0 ? 1 : 0; $('#cruz').style.opacity = 0; PE?.rotulos(f, simular && !G.vista, real);
    const a = simular && propio.accion?.(), el = $('#accion'); el.style.opacity = a ? 1 : 0; if (a) { el.firstChild.textContent = E.r.usar; el.children[1].textContent = a.texto; el.lastChild.style.transform = `scaleX(${a.k || 0})`; }
    renderer.info.reset(); if (espejo) { espejo.on = dir.set(0, 0, -1).applyQuaternion(cam.quaternion).y < .45; if (espejo.on) { enReflejo(true); espejo.pintar(renderer, scene, cam); enReflejo(false); } } P.co.render(dt);
  }; G.cuadro = cuadro;
  const bucle = () => { requestAnimationFrame(bucle); if (G.manual) return; const a = performance.now(), dt = Math.min(.05, (a - prev) / 1000); prev = a; cuadro(dt, G.jugando); n++; acc += dt; if (acc > .5) { G.fps = n / acc; if (!st.hidden) st.textContent = `${G.fps.toFixed(0)} fps · ${renderer.info.render.calls} llamadas · ${(renderer.info.render.triangles / 1e6).toFixed(2)} M triángulos · ${calidad} · ${gpu.replace(/ANGLE \(|Direct3D.*$/g, '')}`; n = acc = 0; } };
  await propio.alojados?.(); $('#entrar').textContent = 'Encendiendo los tubos…'; await new Promise(r => setTimeout(r, 30)); for (let i = 0; i < 3; i++) { cuadro(1 / 60, i === 1); const px = new Uint8Array(4); gi.readPixels(0, 0, 1, 1, gi.RGBA, gi.UNSIGNED_BYTE, px); } if (H) { cam.updateMatrixWorld(); H.calentar(() => { P.co.render(1 / 60); const px = new Uint8Array(4); gi.readPixels(0, 0, 1, 1, gi.RGBA, gi.UNSIGNED_BYTE, px); }); PROPIO.humos(H, info); } ya('listo'); prev = performance.now();
  if (Q.has('vista')) vista(Q.get('vista')); $('#entrar').disabled = false; $('#entrar').textContent = 'Entrar'; $('#barra').hidden = true; G.listo = true; bucle();
}
if (!PROPIO) { $('#entrar').textContent = 'No se ha podido cargar'; $('#gpu').textContent = 'No conozco ese lugar. Prueba con: ' + Object.keys(LUGARES).join(', '); } else empezar().catch(e => { console.error(e); $('#entrar').textContent = 'No se ha podido cargar'; $('#gpu').textContent = String(e?.message || e); });
