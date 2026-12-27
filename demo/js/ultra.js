// Calidad Ultra, para PC con gráfica dedicada: lo que se suma encima de Alta. La engancha posproceso.js.
// Sombras con el doble de puntos y borde suave, oclusión más fina, texturas sin recortar en oblicuo y
// dibujo por encima de la pantalla (hasta 1,35×) que baja solo si la gráfica no llega y vuelve a subir.
import * as THREE from 'three';

const OBJETIVO_MS = 15, HOLGADO_MS = 10.5, MIN = .8, MAX = 1.35, PIXELES = 3.8e6;

export function ultra(P, renderer, scene) {
  // ---- oclusión
  P.ao.updateGtaoMaterial({ samples: 24 }); P.ao.updatePdMaterial({ samples: 16, rings: 3, radius: 6 });

  // ---- sombras. El tipo entra en el programa de cada material: se rehacen una vez, durante la carga
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
  const vistas = new WeakSet(), aniso = renderer.capabilities.getMaxAnisotropy();
  const repasa = () => scene.traverse(o => {
    if (o.isLight && o.castShadow && o.shadow && !vistas.has(o)) {      // también las que entran más tarde
      vistas.add(o); const s = o.shadow, n = Math.min(o.isPointLight ? 1024 : 4096, s.mapSize.x * 2);
      if (n > s.mapSize.x) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
      s.radius = o.isPointLight ? 2.5 : o.isDirectionalLight ? 3 : 4; s.needsUpdate = true;
    }
    if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
      const t = m[k]; if (t && t.anisotropy < aniso && !t.isRenderTargetTexture && !t.isDataTexture && t.image) { t.anisotropy = aniso; t.needsUpdate = true; }
    }
  });
  repasa();

  // ---- resolución que se ajusta sola. Solo cambia el tamaño interior: el lienzo no se toca y no parpadea
  const tam0 = P.tam; let base = null, escala = 1.2, tope = MAX;
  const aplica = () => base && tam0(base[0], base[1], base[2] * escala);
  P.tam = (w, h, pr) => { base = [w, h, pr]; tope = Math.max(1, Math.min(MAX, Math.sqrt(PIXELES / (w * h * pr * pr)))); escala = Math.min(escala, tope); aplica(); };

  const gl = renderer.getContext(), reloj = gl.getExtension('EXT_disjoint_timer_query_webgl2'), pend = [], gpu = [], entre = [];
  let antes = 0, cambio = 0, repaso = 0, inicio = 0, malas = 0;
  const mediana = l => [...l].sort((a, b) => a - b)[l.length >> 1];
  const pinta = P.co.render.bind(P.co);
  P.co.render = dt => {
    const ahora = performance.now(), paso = ahora - antes; antes = ahora;
    if (paso > 250) { gpu.length = entre.length = 0; cambio = ahora; }      // carga, pausa o ventana escondida
    else entre.push(paso);
    if (ahora - repaso > 2000) { repaso = ahora; repasa(); }
    let q = null;
    if (reloj && pend.length < 4) { q = gl.createQuery(); gl.beginQuery(reloj.TIME_ELAPSED_EXT, q); }
    pinta(dt);
    if (q) { gl.endQuery(reloj.TIME_ELAPSED_EXT); pend.push(q); }
    while (pend.length && gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)) {
      const r = pend.shift(); if (!gl.getParameter(reloj.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(r, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(r);
    }
    if (!inicio) inicio = ahora;
    if (entre.length < 50 || ahora - cambio < 2000 || ahora - inicio < 6000) return;      // los tirones de la carga no cuentan
    const t = mediana(entre), g = gpu.length > 10 ? mediana(gpu) : null; let e = escala;
    malas = t > 17.6 || g > OBJETIVO_MS ? malas + 1 : 0;      // dos tandas seguidas: un tirón suelto no baja nada
    if (malas >= 2) { e = Math.max(MIN, escala - .1); malas = 0; }
    else if (!malas && (g !== null ? g < HOLGADO_MS : t < 14 || ahora - cambio > 20000)) e = Math.min(tope, escala + .05);      // con la sincronía a 60 no se ve el margen: se prueba de vez en cuando
    P.medida = { escala, fps: 1000 / t, gpu: g }; gpu.length = entre.length = 0;
    if (Math.abs(e - escala) > .01) { escala = e; cambio = ahora; aplica(); }
  };
}
