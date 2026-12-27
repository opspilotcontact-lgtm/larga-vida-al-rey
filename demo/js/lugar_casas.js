// La casa de Dave a los cuarenta días: ?lugar=casa (docs/produccion/casas.md). El taller de Rafa aún no está.
// Aquí se abren puertas, cajones y nevera, y se encienden y apagan las velas. Lo que se lee o se registra está en info.puntos_uso, sin hacer nada todavía:
// quien le dé vida usa G.propio.al('calendario', { texto: 'Leer', usar() {} }) · G.propio.abre(nombre, sí) · G.propio.enciende('vela_0', sí) · G.propio.piezas
import * as THREE from 'three';
const V3 = THREE.Vector3, Y = new V3(0, 1, 0), amor = THREE.MathUtils.damp;

/** el dibujo de una llama, una vez para todas */
function llama() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const mancha = (x, y, rx, ry, paradas) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [k, col] of paradas) q.addColorStop(k, col); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  mancha(32, 70, 30, 58, [[0, 'rgba(255,150,50,.28)'], [1, 'rgba(255,120,30,0)']]); mancha(32, 80, 9, 34, [[0, 'rgba(255,236,190,1)'], [.55, 'rgba(255,170,60,.95)'], [1, 'rgba(255,110,20,0)']]); mancha(32, 96, 5, 9, [[0, 'rgba(90,120,255,.5)'], [1, 'rgba(90,120,255,0)']]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** ¿hay un tabique entre los dos puntos? (solo en planta: lo que se toca no está detrás de una pared) */
function tapado(cols, a, b) {
  for (const c of cols) {
    if (c.mat !== 'pared' || c.max[1] < 1.6) continue; let t0 = 0, t1 = .9;
    for (const i of [0, 2]) { const o = i ? a.z : a.x, d = (i ? b.z : b.x) - o; if (Math.abs(d) < 1e-6) { if (o < c.min[i] || o > c.max[i]) { t0 = 2; break; } continue; } let x = (c.min[i] - o) / d, y = (c.max[i] - o) / d; if (x > y) [x, y] = [y, x]; t0 = Math.max(t0, x); t1 = Math.min(t1, y); }
    if (t0 < t1) return true;
  }
  return false;
}

const lugar = def => {
  const L = {
    nota: '', brillo: { strength: .12, radius: .5, threshold: 1.7 }, exposicion: 1, grano: .25, brilla: {}, grupoDe: () => '', unaPasada: true, sinEspejo: [], agua: {}, lejos: 40,
    suelo: 'suelo', tapan: [], bruma: { densidad: .006, color: [1, .93, .82], luz: 1, largo: 14, techo: 3 }, ...def
  };
  L.crear = ctx => crear(ctx, L);
  return L;
};

function crear({ G, scene, info, luz, mov, J, E, cam, SO, aviso }, def) {
  const Q = new URLSearchParams(location.search), mueve = info.mueve || {}, piezas = {}, extras = {}, caja = (min, max, mat = 'madera') => { const c = { min: [...min], max: [...max], mat }; J.cols.push(c); info.cols.push(c); return c; };
  // la cama del dormitorio y la loza del aseo dejaban menos hueco que un cuerpo desde sus puertas: su choque se recorta
  for (const c of info.cols) if ((c.mat === 'tela' || c.mat === 'loza') && c.max[2] < 0 && Math.abs(c.min[0] - 2.05) < .01) c.min[0] = 2.3;
  // ---- puertas, cajones y nevera
  for (const [n, d] of Object.entries(mueve)) {
    const g = mov[n]; if (!g) { console.warn('falta la pieza', n); continue; } if (d.tipo === 'quieto') continue;
    const p = piezas[n] = { ...d, n, g, casa: g.position.clone(), reposo: g.quaternion.clone(), abierto: !!d.abierta, k: d.abierta ? 1 : 0, tocado: false, t: new V3(...d.tirador) };
    if (d.col) { p.caja = caja(d.col.min, d.col.max); p.alto = d.col.max[1]; if (p.abierto) p.caja.max[1] = 0; }
  }
  const coloca = p => {
    if (p.tipo === 'gira') p.g.quaternion.setFromAxisAngle(Y, p.cierra + (p.abre - p.cierra) * p.k);
    else p.g.position.set(p.casa.x + p.eje[0] * p.cuanto * p.k, p.casa.y + p.eje[1] * p.cuanto * p.k, p.casa.z + p.eje[2] * p.cuanto * p.k);
  };
  const abre = (n, on, ya) => {
    const p = piezas[n]; if (!p) return false; on = on ?? !p.abierto;
    if (!on && p.caja && Math.hypot(J.pos.x - Math.max(p.caja.min[0], Math.min(p.caja.max[0], J.pos.x)), J.pos.z - Math.max(p.caja.min[2], Math.min(p.caja.max[2], J.pos.z))) < .32) return false;      // no se cierra encima de nadie
    p.abierto = on; p.tocado = true; if (p.caja) p.caja.max[1] = on ? 0 : p.alto; if (ya) { p.k = +on; coloca(p); } else SO.son('m_chirrido', { v: .18, p: p.t, r: p.tipo === 'gira' ? 1.1 : 1.8 }); return true;
  };
  // ---- velas: la llama, y su grupo de luz
  const tex = llama(), velas = {};
  for (const q of info.puntos_uso.filter(q => /^vela_\d/.test(q.n))) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(3.2, 2.6, 2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(q.pos[0], q.pos[1] + .012, q.pos[2]); s.scale.set(.036, .072, 1); scene.add(s);
    velas[q.n] = { s, g: q.n.replace('_', ''), on: true, fase: q.pos[0] * 7 + q.pos[2] * 3 };
  }
  const enciende = (n, on) => { const v = velas[n]; if (!v) return false; v.on = on ?? !v.on; v.s.visible = v.on; luz.poner(v.g, v.on ? 1 : 0); return true; };
  const fuera = def.fuera?.(scene) || [];

  // ---- qué se puede tocar: lo que esté a mano y más en el centro de la mirada
  const PUNTO = Object.fromEntries(info.puntos_uso.map(q => [q.n, new V3(...q.pos)]));
  const vivos = () => {
    const l = [];
    for (const p of Object.values(piezas)) l.push({ n: p.n, p: p.tipo === 'desliza' ? p.t.clone().addScaledVector(new V3(...p.eje), p.cuanto * p.k) : p.t, texto: (p.abierto ? 'Cerrar ' : 'Abrir ') + nombre(p.n), usar: () => abre(p.n) });
    for (const [n, v] of Object.entries(velas)) l.push({ n, p: PUNTO[n], texto: v.on ? 'Apagar la vela' : 'Encender la vela', usar: () => { enciende(n); SO.son('recoger', { v: .2, r: v.on ? 1.6 : 2.4 }); } });
    for (const n of def.sinCorriente || []) if (PUNTO[n]) l.push({ n, p: PUNTO[n], texto: def.nombres[n] || n, usar: () => { SO.son('recoger', { v: .25, r: 3 }); aviso('No hay corriente.', 2.2); } });
    for (const [n, x] of Object.entries(extras)) if (PUNTO[n]) l.push({ n, p: PUNTO[n], texto: x.texto, usar: x.usar });
    return l;
  };
  const nombre = n => Object.entries(def.nombres).find(([k]) => n.startsWith(k))?.[1] || n.replace(/_\d+$/, '').replace(/_/g, ' ');
  const ojo = new V3(), dir = new V3(), h = new V3(); let uso = null;
  const busca = () => {
    cam.getWorldPosition(ojo); dir.set(0, 0, -1).applyQuaternion(cam.quaternion); let mejor = null, nota = .8;
    for (const q of vivos()) { h.copy(q.p).sub(ojo); const d = h.length(); if (d > 2.1) continue; const k = h.dot(dir) / d - d * .02; if (k > nota && !tapado(info.cols, ojo, q.p)) { nota = k; mejor = q; } }
    return mejor;
  };
  // lo que pide la dirección: &apagadas sin velas, &abierto con todo abierto
  if (Q.has('apagadas')) for (const n in velas) enciende(n, false);
  if (Q.has('abierto')) for (const n in piezas) abre(n, true, true);
  for (const p of Object.values(piezas)) if (p.abierto) coloca(p);

  return {
    piezas, velas, puntos: info.puntos_uso, abre, enciende, al: (n, x) => { extras[n] = x; }, ocultarEspejo: fuera,
    usa: n => { const q = vivos().find(x => x.n === n); if (q) q.usar(); return !!q; },
    accion() { uso = busca(); return uso ? { id: uso.n, texto: uso.texto } : null; },
    ambiente(AM) { for (const c of def.calla || []) AM.capa(c, 0, .1); },
    paso(dt, simular, t) {
      if (simular && uso && E.nuevo.usar) { uso.usar(); uso = null; }
      for (const p of Object.values(piezas)) if (p.tocado) { p.k = amor(p.k, +p.abierto, p.tipo === 'gira' ? 4.5 : 8, dt); if (Math.abs(p.k - p.abierto) < .002) { p.k = +p.abierto; p.tocado = false; } coloca(p); }
      for (const v of Object.values(velas)) if (v.on) { const k = 1 + .09 * Math.sin(t * 11 + v.fase) * Math.sin(t * 3.7 + v.fase * 2) + .04 * Math.sin(t * 23 + v.fase); v.s.scale.set(.036 * (2 - k), .072 * k, 1); }
    }
  };
}

/** el día de fuera, que solo se ve por los huecos */
const dia = (scene, w, h, pos, giro, color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color) })); m.position.set(...pos); m.rotation.y = giro; m.userData.sinAO = true; scene.add(m); return m; };

export const casa = lugar({
  titulo: 'La casa de Dave', texto: 'Cuarenta días después. Siguen aquí.', principal: 'salon', sonidoDe: 'casa', calla: ['nevera', 'reloj', 'contador'],
  inicio: { p: [0, 0, 2.95], yaw: 0 }, menu: { de: [.95, 1.65, -1.9], a: [-2.2, .85, 1.6], lente: 18 },
  sinCorriente: ['interruptor_porche', 'interruptor_recibidor', 'radio', 'lunita'],
  nombres: { puerta_calle: 'la puerta de la calle', puerta_lucia: 'la puerta de Lucía', puerta_aseo: 'el aseo', puerta_cuarto: 'el dormitorio', puerta_nevera: 'la nevera', puerta_armario: 'el armario', cajon: 'el cajón', armarito: 'el armario', interruptor_porche: 'Luz del porche', interruptor_recibidor: 'Encender la luz', radio: 'Encender la radio', lunita: 'Encender la luz de noche' },
  fuera: scene => [dia(scene, 1.1, 2.6, [0, 1.3, 4.15], Math.PI, [.5, .56, .62])]
});
