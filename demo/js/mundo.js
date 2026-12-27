// El mundo que sigue sin ti: hallazgos, robots caídos, escenas breves, mapa de papel y lo que se cobra después.
// Lógica pura: ni three.js ni DOM. Datos: docs/produccion/mundo-vivo.json y niveles.json. Quien pinta y suena es otro.
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const VACIO = { v: 1, tramo: null, t: 0, ultima: -1e9, tono: null, vars: {}, marcas: {}, percibido: {}, cogido: {}, caido: {}, visto: {}, piezas: {}, lata: {}, pasados: [], semilla: 2030 };
const CUENTAN = { siluetas: 'silueta', nombres: 'nombre' };      // contadores internos: el jugador nunca ve el número

export function crearMundo(datos, niveles, guardado) {
  const E = { ...structuredClone(VACIO), ...structuredClone(guardado || {}) };
  const tramos = niveles.capitulos.flatMap(c => c.tramos.map(t => ({ ...t, cap: c.n }))), orden = new Map(tramos.map((t, i) => [t.id, i]));
  const tramo = id => tramos[orden.get(id)], H = new Map(datos.hallazgos.map(h => [h.id, h])), B = new Map(datos.caidos.cuerpos.map(b => [b.id, b])), S = new Map(datos.situaciones.map(s => [s.id, s]));
  const protegido = id => datos.protegidos.includes(id), antes = (a, b) => orden.get(a) < orden.get(b);

  // Condiciones: [clave, valor] o [clave, '>'|'<', n]. «si» y «no» preguntan si la marca está puesta
  const valor = k => k in CUENTAN ? cuenta(CUENTAN[k]) : E.marcas[k] ?? E.vars[k];
  const cuenta = que => que === 'silueta' ? datos.hallazgos.filter(h => h.premio.silueta && E.cogido[h.id]).length : datos.caidos.cuerpos.filter(b => b.habitado && E.caido[b.id] === 'cerrar').length;
  const una = ([k, op, n]) => { const v = valor(k); return op === '>' ? (+v || 0) > n : op === '<' ? (+v || 0) < n : op === 'si' ? !!v : op === 'no' ? !v : v === op; };
  const cumple = si => (si || []).every(una);

  // Entrar en un tramo. Al cruzar un punto que vacía el arma, lo que llevas encima se queda allí; lo de la lata, no
  function entra(id, t = E.t) {
    if (!orden.has(id)) throw Error('tramo desconocido: ' + id);
    if (id === E.tramo) return;
    if (E.tramo) E.pasados.push(E.tramo);
    E.tramo = id; E.t = Math.max(E.t, t);
    if (datos.vacian.includes(id)) E.piezas = {};
  }

  const aqui = x => x.tramos.includes(E.tramo) && !protegido(E.tramo);
  const disponibles = () => datos.hallazgos.filter(h => aqui(h) && !E.cogido[h.id] && cumple(h.si));
  // La pista ha llegado al jugador (la ha visto u oído). Si se va sin tocarla, el mapa guarda la duda
  const percibe = id => { if (H.has(id) || B.has(id)) E.percibido[id] ||= E.tramo; };

  function coge(id) {
    const h = H.get(id); if (!h || !disponibles().includes(h)) return null;
    percibe(id); E.cogido[id] = E.tramo; if (h.marca) E.marcas[h.marca] = true;
    if (h.premio.pieza) guardaPieza(h.premio.pieza);
    return h.premio;
  }
  function guardaPieza(id) { const p = datos.piezas.find(p => p.id === id); (p?.guarda === 'lata' ? E.lata : E.piezas)[id] = true; }

  // Robot caído. gesto 'coger' (mantener) o 'cerrar' (un toque: solo si dentro hubo alguien). Sin azar oculto: el susto ya se veía
  const caidos = () => datos.caidos.cuerpos.filter(b => aqui(b) && !E.caido[b.id]);
  function registra(id, gesto = 'coger') {
    const b = B.get(id), L = datos.caidos.limites; if (!b || !caidos().includes(b)) return null;
    if (gesto === 'cerrar' && !b.habitado) return null;
    const e = datos.caidos.estados[b.estado], r = { seg: e.seg, ruido: e.ruido, chapa: 0, piezas: 0, pilas: 0, balas: 0, susto: !!b.susto, dano: b.susto ? L.danoSusto : 0, nombre: b.nombre || null };
    percibe(id); E.caido[id] = gesto;
    if (gesto === 'cerrar') return { ...r, ruido: 0, seg: 1 };
    return { ...r, ...botin(b.estado, b.habitado) };
  }
  // Los que rompes tú se abren igual, pero nunca dan balas ni pila: qué pieza sale lo dice arsenal.json
  const abreMio = (estado, habitado) => { const { seg, ruido, chapa, piezas } = datos.caidos.estados[estado]; return habitado ? null : { seg, ruido, chapa, piezas, pilas: 0, balas: 0 }; };
  function botin(estado, habitado) {
    const L = datos.caidos.limites, cap = tramo(E.tramo).cap, { da, chapa, piezas } = datos.caidos.estados[estado], usa = E.vars._botin ||= { balas: {}, pilas: 0 };
    const pilas = da.includes('pila') && usa.pilas < L.pilasTotal ? 1 : 0, quedan = (L.balasPorCapitulo[cap] || 0) - (usa.balas[cap] || 0);
    const balas = !habitado && da.includes('balas') ? Math.min(L.balasPorVez, quedan) : 0;      // un habitado nunca da balas
    usa.pilas += pilas; usa.balas[cap] = (usa.balas[cap] || 0) + balas;
    return { chapa: habitado ? 0 : chapa, piezas: habitado || cap < 3 ? 0 : piezas, pilas, balas };      // de una persona solo sale la pila, y tiene precio
  }

  // Baraja. Una por tramo, nunca en combate ni en escena protegida, con respiro y sin dos risas seguidas.
  // ctx: { combate, hablando, estilo } · estilo 'sigilo' prefiere miedo y asombro; 'frente', risa y ternura
  function situacion(t, ctx = {}) {
    E.t = Math.max(E.t, t); const T = tramo(E.tramo);
    if (!T || protegido(T.id) || T.modo === 'combate' || ctx.combate || ctx.hablando || Object.values(E.visto).includes(T.id)) return null;
    const cabe = datos.situaciones.filter(s => s.tramos.includes(T.id) && !E.visto[s.id] && cumple(s.si)), fija = cabe.find(s => s.fija);
    if (!fija && t - E.ultima < datos.reglas.respiro) return null;
    const mano = fija ? [fija] : cabe.filter(s => !(s.tono === 'risa' && E.tono === 'risa')); if (!mano.length) return null;
    const gusta = { sigilo: ['miedo', 'asombro'], frente: ['risa', 'ternura'] }[ctx.estilo] || [], peso = s => (gusta.includes(s.tono) ? 2 : 1) * (s.si ? 3 : 1);      // lo que nace de algo que hiciste, antes
    const r = azar(E.semilla + orden.get(T.id) * 977)(); let n = r * mano.reduce((a, s) => a + peso(s), 0);
    const s = mano.find(s => (n -= peso(s)) < 0) || mano[0];
    E.visto[s.id] = T.id; E.ultima = t; E.tono = s.tono; if (s.marca && !s.marcaSi) E.marcas[s.marca] = true;
    return s;
  }
  const responde = (id, salida) => { const s = S.get(id); if (E.visto[id] && s.salidas.includes(salida) && s.marcaSi === salida) E.marcas[s.marca] = true; };
  // Avisar de una escena del guion o del combate: comparten el mismo respiro
  const ocurrio = (t, tono = null) => { E.ultima = t; E.tono = tono; };

  // Lo que se cobra en este tramo por lo que hiciste, no hiciste o te pasó
  const cobros = (id = E.tramo) => datos.cadenas.flatMap(c => antes(id, c.tramo) ? [] : c.ramas.filter(r => cumple(r.si)).flatMap(r => r.cobros.filter(k => k.tramo === id).map(k => ({ cadena: c.id, que: k.que }))));

  // Mapa de papel: qué hoja tienes en la mano y qué hay escrito. Nunca dice dónde estás
  function mapa() {
    const h = datos.mapa.hojas.find(h => !antes(E.tramo, h.desde) && !antes(h.hasta, E.tramo) && (!h.necesita || E.marcas[h.necesita])); if (!h) return null;
    const pasado = x => x.tramos.every(t => antes(t, E.tramo)), sitios = [];
    for (const s of datos.mapa.sitios.filter(s => s.hoja === h.id)) {
      if (!cumple(s.si)) continue;
      const cosas = [...(s.hallazgos || []).map(i => H.get(i)), ...(s.caidos || []).map(i => B.get(i))], sabe = cosas.filter(x => E.percibido[x.id]);
      if (s.percibido ? !sabe.length : antes(E.tramo, s.visto)) continue;
      const pend = sabe.filter(x => !E.cogido[x.id] && !E.caido[x.id]), vivas = pend.filter(x => !pasado(x));
      const estado = vivas.length ? 'duda' : pend.length ? 'perdido' : sabe.length ? 'hecho' : s.situacion && E.visto[s.situacion] ? 'oido' : 'visto';
      sitios.push({ id: s.id, papel: s.papel, nombre: s.nombre, estado, dudas: vivas.map(x => x.id), perdidas: pend.filter(pasado).map(x => x.id) });
    }
    return { hoja: h.id, sitios };
  }
  // Lo que estás a punto de dejar atrás: el aviso del mundo, no un cartel
  const cierre = () => datos.cierres.find(c => c.tras === E.tramo) || null;

  return { entra, disponibles, percibe, coge, caidos, registra, abreMio, situacion, responde, ocurrio, cobros, mapa, cierre, valor, cumple, protegido,
    pon: (k, v) => { E.vars[k] = v; }, tiene: id => !!(E.piezas[id] || E.lata[id]), guarda: () => structuredClone(E), get estado() { return E; } };
}
