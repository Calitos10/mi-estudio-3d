// Se ejecuta dentro del navegador: prepara un plano y dibuja el fotograma del instante pedido.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { crearActor } from './actores.js';
import { crearAcabado, crearFijo, crearPantalla, crearPolvo, crearReflejo, entorno } from './cine.js';
const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
const v = a => new T.Vector3(...a);
let r, s, c, plano, piezas, fases, cine;

window.preparar = async ({ plano: p, escenario: e, objetos = {}, actores = {}, tam: [w, h], semilla }) => {
  plano = p;
  r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(w, h); r.toneMapping = T.AgXToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  document.body.append(r.domElement);
  s = new T.Scene(); s.background = new T.Color(e.fondo);
  const base = `/biblioteca/escenarios/${p.escenario}/`;
  const m = (await new GLTFLoader().loadAsync(base + e.modelo)).scene; s.add(m);
  if (e.pases) cine = await prepararCine(m, base, e, p, objetos, actores, semilla); else {
  const d = new HDRLoader().setDataType(T.FloatType).parse(await (await fetch(base + e.luz)).arrayBuffer());
  // Blender guarda este HDR con la curva sRGB; se deshace para trabajar en lineal.
  for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) { const x = d.data[i]; d.data[i] = x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }
  const half = Uint16Array.from(d.data, x => T.DataUtils.toHalfFloat(Math.min(x, 65000)));
  const luz = new T.DataTexture(half, d.width, d.height, T.RGBAFormat, T.HalfFloatType);
  luz.magFilter = luz.minFilter = T.LinearFilter; luz.needsUpdate = true;
  let fija = 0;
  m.traverse(o => {
    if (e.ocultar?.includes(o.name)) o.visible = false;
    if (o.isMesh && o.name.startsWith(e.malla_con_luz_fija)) { o.material = new T.MeshBasicMaterial({ map: luz }); fija++; } else if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  if (!fija) throw new Error(`Falta la malla ${e.malla_con_luz_fija} en el escenario`);
  }
  for (const l of e.luces) {
    if (l.tipo === 'sol') { const o = new T.DirectionalLight(l.color, l.fuerza); o.position.copy(v(l.desde)); o.target.position.copy(v(l.hacia)); s.add(o, o.target); continue; }
    if (l.tipo === 'cielo') { s.add(new T.HemisphereLight(l.color, l.suelo, l.fuerza)); continue; }
    const o = l.tipo === 'foco' ? new T.SpotLight(l.color, l.fuerza, 8, l.angulo, .7, 1.5) : new T.PointLight(l.color, l.fuerza, 2);
    o.position.copy(v(l.desde)); if (l.hacia) { o.target.position.copy(v(l.hacia)); s.add(o.target); } s.add(o);
  }
  piezas = {};
  for (const [n, q] of Object.entries(e.piezas ?? {})) {
    const g = new T.Group(); g.position.copy(v(q.centro)); s.add(g); s.updateMatrixWorld(true);
    for (const x of q.mallas) { const o = m.getObjectByName(x); if (!o) throw new Error(`Falta la malla ${x}`); g.attach(o); }
    piezas[n] = { g, eje: v(q.eje).normalize() };
  }
  for (const a of p.acciones ?? []) if (!piezas[a.pieza]) throw new Error(`El escenario no tiene la pieza "${a.pieza}"`);
  c = new T.PerspectiveCamera(p.camara.fov, w / h, .05, 50);
    let z = (semilla ^ 0x9e3779b9) >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  fases = Array.from({ length: 6 }, () => azar() * Math.PI * 2);
  if (!cine) return;
  s.add(c); cine.lente = p.camara.desenfoque ? { fuerza: p.camara.desenfoque, foco: 1 } : null; cine.acabado = crearAcabado(r, s, c, e.acabado ?? {}, w, h, cine.lente);
  if (p.polvo) { cine.polvo = crearPolvo(azar, encuadre(p.duracion / 2).mira); s.add(cine.polvo.o); }
  const largo = !!Object.values(e.pases)[0].lampara; if (largo) cine.gente.forEach(a => { a.raiz.visible = false; }); cine.entorno = entorno(r, s, p.camara.reflejos ?? e.reflejos_desde ?? [0, 1.1, 1]); cine.gente.forEach(a => { a.raiz.visible = true; });
};
// Recorrido con varios puntos: curva suave que pasa por todos y sale y llega sin tirones.
function curva(k, campo, t, defecto, recta) { // recta: sin inercia, para que el foco no se adelante
  const a = k.filter(x => x[campo] != null).map(x => ({ t: x.t, v: [x[campo]].flat() })); if (!a.length) return defecto; if (t <= a[0].t) return a[0].v; if (t >= a.at(-1).t) return a.at(-1).v;
  const i = a.findIndex(x => x.t > t) - 1, p = a[i], q = a[i + 1], h = q.t - p.t, u = (t - p.t) / h, pend = j => j <= 0 || j >= a.length - 1 ? null : a[j].v.map((_, c) => (a[j + 1].v[c] - a[j - 1].v[c]) / (a[j + 1].t - a[j - 1].t)), m0 = recta ? null : pend(i), m1 = recta ? null : pend(i + 1), u2 = u * u, u3 = u2 * u;
  return p.v.map((x, c) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * (m0?.[c] ?? 0) + (3 * u2 - 2 * u3) * q.v[c] + (u3 - u2) * h * (m1?.[c] ?? 0));
}
function encuadre(t) {
  const k = plano.camara, u = suave(t / plano.duracion);
  if (!k.claves) return { pos: v(k.desde).lerp(v(k.hasta ?? k.desde), u), mira: v(k.mira_desde).lerp(v(k.mira_hasta ?? k.mira_desde), u), fov: k.fov, inclina: 0 };
  return { pos: v(curva(k.claves, 'pos', t)), mira: v(curva(k.claves, 'mira', t)), fov: curva(k.claves, 'fov', t, [k.fov])[0], inclina: curva(k.claves, 'inclina', t, [0])[0], foco: curva(k.claves, 'foco', t, null, true) };
}
window.dibujar = t => {
  const n = plano.camara.pulso ?? 0, q0 = encuadre(t);
  const tiembla = i => n * (Math.sin(t * 1.7 + fases[i]) + .5 * Math.sin(t * 3.9 + fases[i + 3]));
  c.position.copy(q0.pos).add(new T.Vector3(tiembla(0), tiembla(1), 0));
  c.lookAt(q0.mira.clone().add(new T.Vector3(tiembla(2) * .5, 0, 0))); if (q0.inclina) c.rotateZ(q0.inclina * Math.PI / 180); if (c.fov !== q0.fov) { c.fov = q0.fov; c.updateProjectionMatrix(); }
  if (cine?.lente) { const f = q0.foco; c.updateMatrixWorld(); cine.lente.foco = Math.max(.12, f ? (f.length === 3 ? -v(f).applyMatrix4(c.matrixWorldInverse).z : f[0]) : c.position.distanceTo(q0.mira)); }
  for (const q of Object.values(piezas)) q.g.quaternion.identity();
  for (const a of plano.acciones ?? []) { const q = piezas[a.pieza]; q.g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(q.eje, a.grados * Math.PI / 180 * suave((t - a.inicio) / (a.fin - a.inicio)))); }
  if (!cine) return r.render(s, c);
  animarCine(t); cine.reflejo?.dibujar(c);
  cine.acabado(t);
};

// ---- Escenarios con dos luces fijas (luna y rendija), objetos en mano y acabado de cine ----
async function prepararCine(m, base, e, p, objetos, actores, semilla) {
  const uni = { rendija: { value: 1 }, luna: { value: 1 }, lampara: { value: 1 }, huella: { value: Array.from({ length: 4 }, () => new T.Vector3()) }, pie: { value: [new T.Vector2(9, 0), new T.Vector2(9, 0)] } }, carga = new EXRLoader();
  const mapa = async f => { const t = await carga.loadAsync(base + f); t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const suelo = e.pases.suelo && m.getObjectByName('suelo'), oculta = [], reflejo = suelo ? crearReflejo(r, s, r.domElement.width, r.domElement.height, oculta) : null; if (suelo) oculta.push(suelo);
  for (const [n, f] of Object.entries(e.pases)) {
    const o = m.getObjectByName(n); if (!o) throw new Error(`Falta la malla ${n} en el escenario`);
    const mat = crearFijo({ luna: await mapa(f.luna), rendija: await mapa(f.rendija), lampara: f.lampara && await mapa(f.lampara) }, uni, n === 'suelo' && reflejo); o.traverse(x => { if (x.isMesh) x.material = mat; });
  }
  if (reflejo && p.luces?.some(l => l.sombra)) for (const n of Object.keys(e.pases)) { // los personajes dan sombra sobre el decorado ya iluminado
    const l = []; m.getObjectByName(n).traverse(x => { if (x.isMesh) l.push(x); }); for (const x of l) { const k = new T.Mesh(x.geometry, new T.ShadowMaterial({ opacity: p.sombra ?? .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, depthWrite: false })); k.receiveShadow = true; x.add(k); oculta.push(k); }
  }
  const puestos = [];
  for (const q of p.objetos ?? []) {
    const d = objetos[q.objeto], g = (await new GLTFLoader().loadAsync(`/biblioteca/objetos/${q.objeto}/${d.modelo}`)).scene, grupo = new T.Group(); grupo.add(g);
    let pan = null;
    g.traverse(o => {
      if (!o.isMesh) return; o.frustumCulled = false; const n = o.material.name, x = d.materiales?.[n] ?? {};
      if (n === d.pantalla) { pan = crearPantalla(q.pantalla); o.material = pan.material; return; }
      o.material = new T.MeshPhysicalMaterial({ vertexColors: !!o.geometry.attributes.color, color: o.geometry.attributes.color ? '#ffffff' : o.material.color, roughness: x.rugosidad ?? .6, metalness: x.metal ?? 0, sheen: x.velo ?? 0, sheenColor: x.color_velo ?? '#ffffff', sheenRoughness: .5, clearcoat: x.barniz ?? 0 });
    });
    for (const l of d.luces ?? []) { const o = new T.PointLight(l.color, l.fuerza, l.alcance, 2); o.position.copy(v(l.en)); grupo.add(o); }
    c ??= null; puestos.push({ q, grupo, pan });
  }
  if (puestos.length) await document.fonts.load('40px Oswald').catch(() => { });
  const gente = [], lamparas = [];
  for (const [i, q] of (p.actores ?? []).entries()) { const a = await crearActor(actores[q.modelo], q, semilla * 31 + i * 977); s.add(a.raiz); gente.push(a); }
  for (const l of p.luces ?? []) { // luces propias del plano, para personajes y objetos
    const o = new T.DirectionalLight(l.color, l.fuerza); o.position.copy(v(l.desde)); o.target.position.copy(v(l.hacia)); s.add(o, o.target); if (l.con) lamparas.push([o, l]);
    if (l.sombra) { o.castShadow = true; const k = o.shadow.camera; const z = l.alcance ?? .55; k.left = k.bottom = -z; k.right = k.top = z; k.near = .05; k.far = 4 + z * 3; o.shadow.mapSize.set(2048, 2048); o.shadow.bias = -.0012; o.shadow.normalBias = .008; o.shadow.radius = 5; }
  }
  return { uni, puestos, gente, reflejo, lamparas };
}
const tramo = (claves, t) => { // interpolación suave entre posiciones clave
  let i = claves.findIndex(k => k.t > t); if (i < 0) i = claves.length; const a = claves[Math.max(0, i - 1)], b = claves[Math.min(i, claves.length - 1)];
  const u = b.t > a.t ? suave((t - a.t) / (b.t - a.t)) : 0; return [0, 1].map(j => { const n = ['pos', 'giro'][j]; return v(a[n]).lerp(v(b[n]), u); });
};
function animarCine(t) {
  const n = plano.camara.pulso ?? 0, u = cine.uni;
  for (const { q, grupo, pan } of cine.puestos) {
    if (!grupo.parent) c.add(grupo);
    const [a, b] = tramo(q.claves, t);
    // La mano respira un poco por su cuenta: si va pegada a la cámara parece una pegatina.
    grupo.position.copy(a).add(new T.Vector3(Math.sin(t * 1.3 + fases[1]) * .0022, Math.sin(t * 1.05 + fases[2]) * .003, 0));
    grupo.rotation.set(...[b.x + Math.sin(t * .9 + fases[3]) * .5, b.y + Math.sin(t * 1.1 + fases[4]) * .7, b.z + Math.sin(t * .8 + fases[5]) * .5].map(x => x * Math.PI / 180));
    pan?.dibujar(t);
  }
  cine.polvo?.animar(t, c.position); cine.gente.forEach((a, i) => { a.animar(t, c.position); if (i < 2) a.pisadas.forEach((q, j) => u.huella.value[i * 2 + j].copy(q)); });
  const niv = { luna: 1, rendija: 1, lampara: 1, ...plano.ambiente }; let lam = niv.lampara;
  let g = 1; u.pie.value.forEach(p => p.set(9, 0));
  for (const x of plano.efectos ?? []) {
    if (x.tipo === 'parpadeo' && t >= x.inicio && t <= x.fin) g *= 1 - x.fuerza * Math.abs(Math.sin(t * 23 + fases[0]) * Math.sin(t * 9.1 + fases[1]));
    if (x.tipo === 'lampara' && t >= x.inicio) { const k = Math.min(1, (t - x.inicio) / Math.max(.01, x.fin - x.inicio)), b = k < 1 && x.falla ? (Math.sin(t * 41 + fases[2]) * Math.sin(t * 17.3 + fases[4]) > -.1 ? 1 : .08) : 1; lam = (lam + (x.a - lam) * (x.falla ? (k < 1 ? 0 : 1) : suave(k))) * b; }
    if (x.tipo === 'pies' && t >= x.inicio) { // dos pasos alternos hasta quedarse quieto ante la puerta
      const k = Math.min(1, (t - x.inicio) / (x.fin - x.inicio)), pasos = x.pasos ?? 4;
      for (const i of [0, 1]) { const f = k * pasos + i * .5, e = Math.floor(f) + suave((f % 1) * 1.6), av = Math.min(1, Math.max(0, (e - i * .5) / pasos)); u.pie.value[i].set(x.desde + (x.hasta - x.desde) * (k >= 1 ? 1 : av) + (i ? .085 : -.085), .048); }
    }
  }
  u.rendija.value = g * niv.rendija; u.luna.value = niv.luna; u.lampara.value = lam; for (const [o, l] of cine.lamparas) o.intensity = l.fuerza * lam;
  s.environment = cine.entorno; s.environmentIntensity = 1;
}
