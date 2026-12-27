// Lo de Mike (el aro de pruebas o su primer casco: datos.casco.forma): las dos manos, unos segundos mandando en otra máquina y lo que cuesta. Números en docs/produccion/arsenal.json, «casco». Lo crea y lo llama arsenal.js.
// No toca a nadie: a la máquina se lo pide con mandar/guia/pega/sueltaMando (o forcejea/sinOrden, y oye si dentro hay alguien). La que no los tenga, no hace caso.
import * as THREE from 'three';
const V3 = THREE.Vector3, C = THREE.MathUtils.clamp, L = THREE.MathUtils.lerp, PI = Math.PI, ss = (a, b, x) => { x = C((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, onda = (a, b, c, d, x) => ss(a, b, x) - ss(c, d, x), am = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
// camino del casco en la cámara: [cuándo 0..1, x, y, z, giro, cabeceo]. Te mira, le das la vuelta, sube y baja
const SUBE = [[0, 0, -.62, -.44, 0, -.5], [.2, 0, -.165, -.55, 0, .1], [.33, 0, -.15, -.53, .12, .06], [.55, 0, -.10, -.46, PI, .05], [.72, 0, .26, -.27, PI, .3], [.8, 0, .28, -.02, PI, .12], [.93, 0, 0, 0, PI, 0]];
const BAJA = [[0, 0, 0, 0, PI, 0], [.28, 0, .27, -.04, PI, .15], [.5, 0, .2, -.32, PI, .3], [1, 0, -.7, -.46, PI + .3, -.3]], ENSENA = [[0, 0, -.62, -.44, 0, -.5], [.3, 0, -.165, -.55, 0, .1], [.68, 0, -.15, -.52, .5, .08], [1, 0, -.66, -.44, .2, -.4]];
const en = (K, u) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = ss(a[0], b[0], u); return a.map((v, j) => L(v, b[j], k)); };
/** lo único que cambia entre el aro y el casco, además del modelo y las bujías: cuánto te tapa y por dónde se coge */
const VISTA = { casco: { ancho: [1.1, 1.32, 1], velo: 1, tinte: 1, tapa: 1, negro: 1, baja: 0, mano: 0 }, aro: { ancho: [1, 1, 1], velo: .45, tinte: .35, tapa: .72, negro: .55, baja: -.075, mano: .15 } };      // puesto, la ventana se abre un poco más de lo que da la chapa: si no, solo se ve una rendija

export class Casco {
  constructor(A) {
    Object.assign(this, { A, d: A.datos.casco, f: A.datos.casco.formas[A.datos.casco.forma], w: VISTA[A.datos.casco.forma], tengo: false, bujias: 0, fase: 'no', t: 0, m: null, velo: 0, tQ: null, oido: A.op.oido || null, notas: 0 });
    this.luces = new Float32Array(8); const g = this.g = new THREE.Group(); g.rotation.order = 'YXZ'; g.visible = false; this.brazos = new THREE.Group(); this.brazos.visible = false; A.J.cam.add(g, this.brazos);
    // una sola lámina delante de la cámara: oscurece los bordes, tiñe, destella y pinta los ocho contactos
    this.U = { velo: { value: 0 }, noche: { value: 0 }, tinte: { value: 0 }, flash: { value: 0 }, asp: { value: 1.78 }, t: { value: 0 }, p: { value: this.luces }, roto: { value: 0 } };
    const q = this.lam = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform float velo, noche, tinte, flash, asp, t, roto; uniform float p[8]; float r(float n){ return fract(sin(n) * 43758.5453); }
      void main(){ vec2 q = u * vec2(1., 1.06); float d = length(q * vec2(.78, 1.)); float luz = mix(1., 1. - .82 * smoothstep(.62, 1.12, d), velo) * (1. - noche);
        vec3 s = vec3(.004, .017, .010) * tinte * (1. - .5 * d); float f = floor(t * 14.), y = r(f) * 2. - 1.; s += vec3(.10, .15, .17) * roto * step(.965, r(floor(u.y * 90.) + f)) * smoothstep(.35, .0, abs(u.y - y)); luz *= 1. - .16 * roto * step(.8, r(f + 3.));
        for (int i = 0; i < 8; i++) { float a = 3.14159 / 8. + float(i) * 3.14159 / 4.; vec2 c = vec2(sin(a) * .87, cos(a) * .80), e = (u - c) * vec2(asp, 1.); float k = dot(e, e); s += p[i] * (vec3(.55, .80, 1.) * exp(-k * 5200.) * 1.5 + vec3(.10, .22, .40) * exp(-k * 210.)); }
        s += vec3(.80, .93, 1.) * flash; gl_FragColor = vec4(s, clamp(luz * (1. - flash), 0., 1.)); }` })); q.frustumCulled = false; q.renderOrder = 90; q.visible = false; A.J.cam.add(q);
    // lo que ve ella, por la lupa. Una imagen pequeña, y solo mientras mandas
    this.rt = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType }); if (A.op.directo) { this.rt.isXRRenderTarget = true; this.rt.texture.colorSpace = THREE.SRGBColorSpace; }      // si el juego pinta directo a pantalla, que la lupa use los mismos programas: si no, three los cambia dos veces por fotograma (10 ms)
    this.ojo = new THREE.PerspectiveCamera(74, 1, .06, 40); this.ojo.rotation.order = 'YXZ'; this.lupaU = { m: { value: this.rt.texture }, on: { value: 0 }, t: this.U.t, dir: { value: A.op.directo ? 1 : 0 } };
    this.lente = new THREE.Mesh(new THREE.CircleGeometry(.0305, 40), new THREE.ShaderMaterial({ uniforms: this.lupaU, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D m; uniform float on, t, dir; void main(){ vec2 q = u * 2. - 1.; float d = dot(q, q); vec2 w = u + q * d * .06; vec3 c = texture2D(m, w).rgb; c = mix(c, pow(c, vec3(2.2)), dir); float g = dot(c, vec3(.3, .6, .1)); g = pow(g, .8) * 1.5 * (.86 + .14 * sin(u.y * 190. - t * 9.));
        vec3 a = mix(vec3(.16, .055, .008), vec3(1.5, .72, .18) * g + vec3(.05, .016, .002), on); a *= 1. - .75 * smoothstep(.55, 1., d); a += vec3(.55, .30, .10) * smoothstep(.10, .0, length(q - vec2(-.45, .5)) - .05) * .35; gl_FragColor = vec4(a, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.lente.renderOrder = 85; this.lente.visible = false; this.lente.frustumCulled = false;
  }
  get activo() { return this.fase !== 'no' && this.fase !== 'resaca'; }
  get mandando() { return this.fase === 'manda' ? this.m : null; }
  /** cuántas veces más te lo puedes poner con lo que llevas */
  /** cambia de forma: solo para probar las dos en el banco. Conserva los usos que quedan */
  async forma(k) { if (this.activo) return; const u = this.bujias / this.f.porUso; this.d.forma = k; this.f = this.d.formas[k]; this.w = VISTA[k]; this.bujias = u * this.f.porUso; this.mod?.removeFromParent(); this.lente.removeFromParent(); this.brazos.clear(); this.mod = this.buj = this.listo = null; await this.carga(); }
  usos(m = null) { return Math.floor(this.bujias / this.pide(m)); }
  tipo(m) { return m?.habitado ? 'habitado' : m?.tipo in this.d.segunQuien ? m.tipo : m?.humanizado || m?.elite ? 'HUMANIZADO' : 'R7'; }
  pide(m) { return (m ? this.d.segunQuien[this.tipo(m)].usos : 1) * this.f.porUso; }
  /** dárselo con lo que traiga puesto, contado en usos. En 4.5, coge(1) */
  coge(n = 1) { this.tengo = true; this.bujias = Math.max(this.bujias, 0); this.mas(n); this.A.avisa('casco', { bujias: this.bujias }); return this.carga(); }
  /** 5.10: se pierde con lo puesto. Si estaba en la guantera de la nave, guarda antes estado() y luego repone() */
  pierde() { if (this.activo) this.guardaYa(); this.tengo = false; this.bujias = 0; }
  mas(usos) { const n = usos * this.f.porUso; this.bujias = Math.min(this.d.usos.total * this.f.porUso, this.bujias + n); if (n) this.A.avisa('bujias', { n, hay: this.bujias }); this.pintaBujias(); }

  // ================================================ modelo
  carga() {
    return this.listo ||= this.A.gl.loadAsync(this.A.R + this.f.archivo + '_1.glb').then(({ scene: o }) => {
      const N = this.N = {}, an = Math.min(8, this.A.renderer.capabilities.getMaxAnisotropy()); let mat; o.traverse(q => { if (q.name && !q.name.startsWith('eje_')) N[q.name] = q; if (q.isMesh) { q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; q.raycast = () => {}; mat ||= q.material; } });
      for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (mat[k]) mat[k].anisotropy = an; this.A.op.vestir?.(mat, 'casco'); this.mat = mat; this.dentro = mat.clone(); this.dentro.color.setScalar(.30); this.dentro.emissiveIntensity = .4; this.dentro.envMapIntensity = .35; this.negra = mat.clone(); this.negra.color.set(0x15110e); this.negra.roughness = 1; this.negra.metalness = 0;
      const cuerpo = n => { const l = []; N[n]?.traverse(q => { if (q.isMesh && (n !== 'casco' || !this.suelto(q))) l.push(q); }); return l; }; this.chapa = cuerpo('casco'); this.buj = [1, 2, 3, 4, 5, 6, 7, 8].map(i => cuerpo('bujia_' + i)); this.cristal = cuerpo('visor'); this.lupa = cuerpo('lupa'); this.mod = o; this.g.add(o);
      // un punto frío en la punta de cada bujía sana, para verlas de un vistazo cuando lo tienes en las manos
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(170,215,255,.75)'); r.addColorStop(1, 'rgba(60,120,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace;
      this.puntos = this.buj.map((l, i) => { const a = PI / 8 + i * PI / 4, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color(1.6, 1.9, 2.4) })), b = N['bujia_' + (i + 1)]; s.position.copy(b.position).add(new V3(Math.sin(a) * Math.sin(.628), Math.cos(.628), Math.cos(a) * Math.sin(.628)).multiplyScalar(.024)); s.scale.setScalar(.03); N.casco.add(s); return s; });
      o.updateWorldMatrix(true, true); const p = this.cen = new THREE.Box3().setFromObject(N.lupa).getCenter(new V3()); this.g.worldToLocal(p); this.g.add(this.lente); this.monta(); this.pintaBujias(); return this;
    });
  }
  suelto(q) { for (let p = q; p; p = p.parent) if (/^(bujia_|visor|lupa)/.test(p.name)) return true; return false; }
  /** las dos manos: la izquierda del juego, y su reflejo */
  monta() {
    const M = this.A.manos.manoI; if (!M) return; const P = AGARRA; for (const s of [-1, 1]) { const b = new THREE.Group(), c = M.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); c.visible = true; c.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.castShadow = false; q.raycast = () => {}; q.visible = true; } }); const e = new THREE.Group(); e.add(c); e.position.set(-P.c[0], -P.c[1], -P.c[2]); const g = new THREE.Group(); g.rotation.set(...P.r, 'YXZ'); g.add(e); b.scale.x = -s; b.add(g); b.userData.s = s; this.brazos.add(b); }
  }
  pintaBujias() { if (!this.buj) return; const n = Math.min(8, this.bujias); this.buj.forEach((l, i) => { const ok = i < n; for (const q of l) q.material = ok ? this.puesto ? this.dentro : this.mat : this.negra; this.puntos[i].visible = ok && !this.puesto; }); }
  viste(puesto) { this.puesto = puesto; for (const q of this.chapa) q.material = puesto ? this.dentro : this.mat; for (const q of [...this.cristal, ...this.lupa]) q.visible = !puesto; this.lente.visible = puesto; if (puesto) { this.lente.position.copy(this.cen); this.lente.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(OJOS, this.cen, new V3(0, 1, 0))); } this.pintaBujias(); }

  // ================================================ a quién
  /** la que tienes delante, a la vista y a su alcance */
  objetivo() {
    const { o, d } = this.A.mira(); let r = null, k = this.d.angulo; for (const m of this.A.maquinas) { if (m.vivo === false) continue; const p = m.P.clone(); p.y += 1.15; const v = p.sub(o), l = v.length(); if (l > this.d.alcance) continue; const a = v.divideScalar(l).angleTo(d); if (a > k) continue; const h = this.A.op.rayo?.(o, v, l); if (h && h.maquina !== m && h.distance < l - .7) continue; k = a; r = m; } return r;
  }
  /** las dos manos al casco. Si no hay a quién o faltan bujías, solo lo levantas y lo miras: así se cuentan */
  usa() {
    const A = this.A, J = A.J; if (!this.tengo || this.activo || !J.vivo || J.preso || J.rec >= 0 || J.tTumba > 0 || A.vista || A.faena || A.girando || !this.mod) return false; const m = this.objetivo(), q = m && this.d.segunQuien[this.tipo(m)]; let no = null;
    if (this.bujias <= 0) no = 'casco_muerto'; else if (!m) no = 'casco_nadie'; else if (q.soloEn && !A.op.encuentro?.(q.soloEn)) no = 'casco_rey_aun_no'; else if (this.bujias < this.pide(m)) no = 'faltan_bujias';
    this.m = no ? null : m; this.q = q; this.vuelve = { izq: A.lado.izq.hay?.id, der: A.lado.der.hay?.id }; A.guardaTodo(); J.pelea.bajaGuardia?.(); this.pon('espera'); this.tras = no ? 'ensena' : 'pone'; if (no) A.avisa(no, { hay: this.bujias, m }); return true;
  }
  pon(f) { this.fase = f; this.t = 0; this.ev = new Set(); }
  una(k, f) { if (!this.ev.has(k)) { this.ev.add(k); f(); } }
  ocupa(si) { const A = this.A; for (const s of ['izq', 'der']) { if (si) A.J.pelea.ocupar(s, { pose: null, boton: true, arsenal: 'casco' }); else if (A.J.pelea.lado[s].ocupado?.arsenal === 'casco') A.J.pelea.liberar(s); A.ocultaPelea(s, si); } }

  // ================================================ mandos: antes de J.paso. Devuelve true si se queda con todo
  mandos(dt, E) {
    const c = this.A.datos.controles.casco, J = this.A.J; if (!this.tengo) return false; const cb = !!E.mano.cambiar, q3 = cb && !this.qA; this.qA = cb; if (cb && !q3 && this.tQ == null) E.nuevo.cambiar = false;      // seguir apretando no es volver a pulsar: mientras lo llevas, E.mano se vacía en cada fotograma
    const k3 = !!E.K?.[c.tecla] || !!this.A.falso?.[c.tecla], n3 = k3 && !this.k3; this.k3 = k3;
    if (!this.activo) {
      if (this.tQ != null) { this.tQ += dt; if (!E.mano.cambiar) { this.tQ = null; E.nuevo.cambiar = true; } else { E.nuevo.cambiar = false; if (this.tQ > c.mantener) { this.tQ = null; this.usa(); } } } else if (E.nuevo.cambiar) { E.nuevo.cambiar = false; this.tQ = dt; if (!E.mano.cambiar) { this.tQ = null; E.nuevo.cambiar = true; } }
      if (n3) this.usa(); if (!this.activo) return false;
    }
    const mu = E.mover, izq = E.mano.izq || E.mano[E.tipo === 'teclado' ? 'disparar' : 'apuntar'], der = E.mano.der || E.mano[E.tipo === 'teclado' ? 'apuntar' : 'disparar']; this.dos = !!izq && !!der;
    if (this.fase === 'manda' && this.m && !this.q.forcejeo) {
      const s = Math.sin(J.yaw), k = Math.cos(J.yaw); this.m.guia?.(-s * mu.y + k * mu.x, -k * mu.y - s * mu.x, dt); if (izq && !this.a?.izq) this.golpe('izq'); if (der && !this.a?.der) this.golpe('der');
    } this.a = { izq: !!izq, der: !!der }; if ((n3 && this.t > .1 || q3) && this.fase === 'manda') this.acaba('suelta');
    const q = this.fase === 'espera' || this.fase === 'ensena' ? .4 : 0; mu.x *= q; mu.y *= q; for (const n in E.nuevo) if (n !== 'pausa') { E.nuevo[n] = false; E.mano[n] = false; } return true;
  }
  golpe(l) { const m = this.m, o = this.cerca(); m.pega?.(l, o); this.A.avisa('casco_golpe', { m, l, a: o }); this.oido?.golpe?.(); }
  /** la otra máquina más próxima a la que mandas */
  cerca(max = 2.2) { const m = this.m; return this.A.maquinas.filter(x => x !== m && x.vivo !== false && x.P.distanceTo(m.P) < max).sort((a, b) => a.P.distanceTo(m.P) - b.P.distanceTo(m.P))[0] || null; }

  // ================================================ dentro
  contacto() {
    const A = this.A, J = A.J, m = this.m, q = this.q; if (!m || m.vivo === false) { this.acaba('nadie'); return; } if (m.habitado) { A.avisa('hay_alguien', { m }); m.oye?.(); this.oido?.voz?.(); this.acaba('alguien'); return; }
    this.quema = this.pide(m); this.bujias -= this.quema; J.hp = Math.max(this.d.vidaMinima, J.hp - this.d.vida); this.hp0 = J.hp; J.temblor?.(.25); J.entrada?.temblar?.(.3, .8, 260); A.suena(this.d.ruido, 'casco', m.P); this.notas++; A.avisa('recuerdo', { van: this.notas }); this.yaw0 = J.yaw; this.pitch0 = J.pitch; this.flojo = 0; this.pon('manda');
    if (q.forcejeo) { m.forcejea?.(q.manda); for (const x of A.maquinas) if (x !== m && x.vivo !== false) x.sinOrden?.(q.manda + q.despues); A.avisa('casco_forcejeo', { m, seg: q.manda }); } else { m.mandar?.(q.manda, { manda: 'casco' }); if (m.tipo === 'CAPATAZ') for (const x of A.maquinas) if (x !== m && x.vivo !== false && !x.habitado) x.sigue?.(m, q.manda); A.avisa('casco_manda', { m, seg: q.manda, tipo: this.tipo(m) }); }
  }
  acaba(por) { if (this.fase === 'manda') { if (this.q.forcejeo) this.m.sueltaMando?.(0); else this.m.sueltaMando?.(this.q.despues); } this.A.avisa('casco_fuera', { por, m: this.m, hay: this.bujias }); this.oido?.fuera?.(); this.quema = 0; this.pon('quita'); }
  /** después de J.paso */
  paso(dt) {
    const A = this.A, J = A.J, U = this.U, s = this.d.segundos; U.t.value = (U.t.value + dt) % 1000; if (this.fase === 'no') return; this.t += dt; const t = this.t; U.flash.value = am(U.flash.value, 0, 7, dt); let velo = 0, noche = 0, tinte = 0, roto = 0, tapa = 0;
    if (!J.vivo && this.activo) { if (this.fase === 'manda') this.m.sueltaMando?.(0); this.guardaYa(); return; }
    if (this.fase === 'espera') { if (A.lado.izq.est === 'vacio' && A.lado.der.est === 'vacio' && A.bajaRig > .8) { this.ocupa(true); this.viste(false); this.g.visible = this.brazos.visible = true; this.lam.visible = true; J.rig.visible = false; this.pon(this.tras); A.avisa('casco_coge'); this.oido?.coge?.(); } }
    if (this.fase === 'ensena') { this.pose(en(ENSENA, t / 1.7), t, 1); if (t > 1.7) this.guardaYa(); }
    else if (this.fase === 'pone') {
      const k = t / s.poner; this.pose(en(SUBE, k), t, k); if (k > .33) this.una('v', () => { A.avisa('casco_vuelta'); this.oido?.vuelta?.(); }); if (k > .76) this.una('b', () => { A.avisa('casco_baja'); this.oido?.baja?.(); }); noche = onda(.66, .78, .9, 1, k) * .97; velo = ss(.78, .95, k); tapa = ss(.7, .92, k); tinte = velo;
      if (k > .82 && !this.puesto) this.viste(true); const n = Math.min(8, this.bujias); for (let i = 0; i < 8; i++) { const e = .84 + i * .018; if (k > e) this.una('c' + i, () => { if (i < n) this.luces[i] = 1.5; A.avisa('casco_contacto', { i }); this.oido?.contacto?.(i); }); if (this.luces[i]) this.luces[i] = am(this.luces[i], .5, 5, dt); }
      if (this.quieto(dt, .5)) { this.acaba('golpe'); return; } if (k >= 1) { U.flash.value = .85; this.oido?.destello?.(); this.contacto(); }
    } else if (this.fase === 'manda') {
      const q = this.q, u = t / q.manda; velo = 1; tinte = 1; tapa = 1; roto = q.forcejeo ? .9 : .22 + .5 * ss(.75, 1, u); this.pose([0, 0, 0, 0, PI, 0], t, 1); const n = Math.min(8, this.bujias + this.quema); for (let i = 0; i < 8; i++) { const gasta = i >= n - this.quema && i < n; this.luces[i] = i >= n ? 0 : gasta ? Math.max(0, 1 - u) * (.75 + .5 * Math.sin(U.t.value * 31 + i * 2)) : .32; } this.apunta(dt); this.miraElla(); this.oido?.manda?.(u, q.forcejeo);
      if (q.forcejeo) { J.temblor?.(.5 * dt * 4); this.flojo = this.dos ? 0 : this.flojo + dt; if (this.flojo > .6) { this.acaba('se_escapa'); return; } }
      if (J.hp < this.hp0 - .5) { this.acaba('golpe'); return; } if (this.m.vivo === false) { this.acaba('cae'); return; } if (u >= 1) { this.acaba('tiempo'); return; }
    } else if (this.fase === 'quita') { const k = t / s.quitar; this.pose(en(BAJA, k), t, k); noche = onda(0, .1, .16, .4, k) * .95; velo = 1 - ss(.1, .35, k); tapa = 1 - .55 * ss(.15, .4, k); if (k > .16 && this.puesto) { this.viste(false); this.luces.fill(0); } if (k >= 1) this.guardaYa(true); }
    else if (this.fase === 'resaca') { const k = t / s.resaca; velo = .55 * (1 - k) * (.75 + .25 * Math.sin(t * 7.5)); tapa = .45 * (1 - ss(0, 1, k)); for (let i = 0; i < 8; i++) this.luces[i] = 0; if (k >= 1) { this.pon('no'); this.lam.visible = false; this.oido?.tapa?.(0); this.A.avisa('casco_resaca_fin'); return; } }
    const W = this.w; U.velo.value = velo * W.velo; U.noche.value = noche * W.negro; U.tinte.value = tinte * W.tinte; U.roto.value = roto; U.asp.value = J.cam.aspect || 1.78; this.oido?.tapa?.(tapa * W.tapa);
  }
  quieto(dt, d) { if (this.hpA == null || this.t <= dt * 1.5) this.hpA = this.A.J.hp; const r = this.A.J.hp < this.hpA - d; return r; }
  /** los ojos siguen a la máquina; si mueves la vista, un poco hacia cada lado */
  apunta(dt) { const J = this.A.J, m = this.m, x = m.P.x - J.pos.x, z = m.P.z - J.pos.z, y = Math.atan2(-x, -z), d = ang(J.yaw - y); J.yaw = y + C(d, -.5, .5); const p = Math.atan2(m.P.y + 1.1 - J.alto, Math.hypot(x, z)); J.pitch = p + C(J.pitch - p, -.35, .35); const k = 1 - Math.exp(-2.2 * dt); J.yaw -= ang(J.yaw - y) * k; J.pitch -= (J.pitch - p) * k; }
  miraElla() {
    if (((this.cuadro = (this.cuadro || 0) + 1) & 1) || this.A.op.sinLupa) return; const A = this.A, r = A.renderer, m = this.m, o = this.ojo, e = m.ojos?.(); if (e) { o.position.copy(e.p); o.rotation.set(e.pitch || 0, e.yaw + PI, 0); } else { o.position.set(m.P.x + Math.sin(m.yaw) * .24, m.P.y + 1.62, m.P.z + Math.cos(m.yaw) * .24); o.rotation.set(-.06, m.yaw + PI, 0); }
    this.mios ||= A.J.cam.children.filter(q => { let l = false; q.traverse(x => { l ||= x.isLight; }); return !l; }); const v = [...new Set([...this.mios, this.g, this.brazos, this.lam])].map(q => [q, q.visible]);      // fuera tus manos, pero no las luces: apagar una obliga a rehacer los programas
    v.forEach(q => { q[0].visible = false; }); const s = r.shadowMap.autoUpdate, t = r.getRenderTarget(), i = r.info.autoReset; r.shadowMap.autoUpdate = false; r.info.autoReset = false; r.setRenderTarget(this.rt); r.clear(); r.render(A.scene, o); r.setRenderTarget(t); r.shadowMap.autoUpdate = s; r.info.autoReset = i; v.forEach(q => { q[0].visible = q[1]; }); this.lupaU.on.value = 1;
  }
  pose(p, t, k) {
    const g = this.g, w = this.puesto, a = AGARRA; g.scale.set(...(w ? this.w.ancho : [1, 1, 1])); g.rotation.set(p[5], p[4], 0, 'YXZ'); const o = OJOS.clone().multiply(g.scale).applyEuler(g.rotation), x = ss(.25, 0, Math.hypot(p[1], p[2], p[3])); g.position.set(p[1], p[2], p[3]).addScaledVector(o, -Math.max(x, w ? 1 : 0)); if (!w) { g.position.y += this.w.baja * (1 - x); g.position.x += Math.sin(t * 2.1) * .002; g.position.y += Math.sin(t * 1.7) * .003; } if (this.fase !== 'manda') this.lupaU.on.value = 0;
    const arr = w ? 1 : 0; for (const b of this.brazos.children) { const s = b.userData.s; b.position.set(g.position.x + s * a.x, g.position.y + a.y + this.w.mano - .1 * arr, g.position.z + a.z); b.rotation.set(L(0, .5, ss(.1, .3, p[2])), 0, 0); b.visible = !w || this.fase !== 'manda'; }
  }
  /** fuera del todo: vuelve lo que llevabas en las manos */
  guardaYa(resaca = false) {
    const A = this.A; this.viste(false); this.g.visible = this.brazos.visible = false; A.J.rig.visible = true; this.luces.fill(0); this.ocupa(false); this.lupaU.on.value = 0; const v = this.vuelve || {}; this.vuelve = null; this.m = null; if (resaca) this.pon('resaca'); else { this.pon('no'); this.lam.visible = false; this.oido?.tapa?.(0); } if (A.J.vivo) for (const s of ['izq', 'der']) if (v[s] && A.carga.busca(v[s])) A.sacar(v[s]);
  }
  estado() { return { tengo: this.tengo, bujias: this.bujias, notas: this.notas }; }
  repone(e) { if (this.activo) this.guardaYa(); Object.assign(this, { tengo: !!e?.tengo, bujias: e?.bujias || 0, notas: e?.notas || 0 }); this.pintaBujias(); return this.tengo ? this.carga() : null; }
}
const OJOS = new V3(0, .030, .052);
/** dónde coge la mano izquierda del juego lo que sujeta (c, en sus ejes), cómo se gira y dónde va respecto al casco (x a cada lado) */
export const AGARRA = { c: [-.01, .02, -.26], r: [.15, .1, .5], x: .15, y: -.055, z: .03 };
