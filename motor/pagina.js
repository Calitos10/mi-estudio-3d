// Se ejecuta dentro del navegador: prepara un plano y dibuja el fotograma del instante pedido.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { crearActor } from './actores.js';
import { crearCapas, crearEspejo, crearMarcador } from './capas.js';
import { crearCielo, crearFotones, crearPrisma } from './luz.js';
import { crearAcabado, crearEstela, crearFijo, crearHumo, crearPantalla, crearPolvo, crearReflejo, entorno } from './cine.js';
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
  if (e.capas) cine = await prepararCapas(m, base, e, p, objetos, actores, semilla); else if (e.pases) cine = await prepararCine(m, base, e, p, objetos, actores, semilla); else {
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
    g.visible = !q.oculta; piezas[n] = { g, oculta: !!q.oculta, centro: v(q.centro), eje: q.eje && v(q.eje).normalize() };
  }
  for (const a of p.acciones ?? []) if (!piezas[a.pieza]) throw new Error(`El escenario no tiene la pieza "${a.pieza}"`);
  c = new T.PerspectiveCamera(p.camara.fov, w / h, .05, 50);
    let z = (semilla ^ 0x9e3779b9) >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  fases = Array.from({ length: 6 }, () => azar() * Math.PI * 2);
  if (!cine) return;
  s.add(c); cine.lente = p.camara.desenfoque ? { fuerza: p.camara.desenfoque, foco: 1 } : null; cine.acabado = crearAcabado(r, s, c, { ...e.acabado, ...p.acabado }, w, h, cine.lente);
  if (p.camara.estela) cine.estela = crearEstela(r, w, h);
  cine.humos = (e.humos ?? []).map(crearHumo); cine.humos.forEach(h => s.add(h.o));
  cine.extras = [e.cielo && crearCielo(e.cielo, cine.uni.niveles), e.prisma && crearPrisma(e.prisma, p.rayos), p.fotones && crearFotones(p.fotones, azar)].filter(Boolean); cine.extras.forEach(x => s.add(x.o)); cine.sueltos = cine.extras.slice(e.cielo ? 1 : 0).map(x => x.o);
  if (p.polvo) { cine.polvo = crearPolvo(azar, encuadre(p.duracion / 2).mira); s.add(cine.polvo.o); }
  if (e.capas) return; const largo = !!Object.values(e.pases)[0].lampara; if (largo) cine.gente.forEach(a => { a.raiz.visible = false; }); cine.entorno = entorno(r, s, p.camara.reflejos ?? e.reflejos_desde ?? [0, 1.1, 1]); cine.gente.forEach(a => { a.raiz.visible = true; });
};
// Recorrido con varios puntos: curva suave que pasa por todos y sale y llega sin tirones.
function curva(k, campo, t, defecto, recta) { // recta: sin inercia, para que el foco no se adelante; sin_rebote: ni se pasa de largo ni coge carrerilla antes de un giro brusco
  const a = k.filter(x => x[campo] != null).map(x => ({ t: x.t, v: [x[campo]].flat() })); if (!a.length) return defecto; if (t <= a[0].t) return a[0].v; if (t >= a.at(-1).t) return a.at(-1).v;
  const i = a.findIndex(x => x.t > t) - 1, p = a[i], q = a[i + 1], h = q.t - p.t, u = (t - p.t) / h, pend = j => j <= 0 || j >= a.length - 1 ? null : a[j].v.map((x, c) => { if (!plano.camara.sin_rebote) return (a[j + 1].v[c] - a[j - 1].v[c]) / (a[j + 1].t - a[j - 1].t); const s0 = (x - a[j - 1].v[c]) / (a[j].t - a[j - 1].t), s1 = (a[j + 1].v[c] - x) / (a[j + 1].t - a[j].t); return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); }), m0 = recta ? null : pend(i), m1 = recta ? null : pend(i + 1), u2 = u * u, u3 = u2 * u;
  return p.v.map((x, c) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * (m0?.[c] ?? 0) + (3 * u2 - 2 * u3) * q.v[c] + (u3 - u2) * h * (m1?.[c] ?? 0));
}
function encuadre(t) {
  const k = plano.camara, u = suave(t / plano.duracion);
  if (!k.claves) return { pos: v(k.desde).lerp(v(k.hasta ?? k.desde), u), mira: v(k.mira_desde).lerp(v(k.mira_hasta ?? k.mira_desde), u), fov: k.fov, inclina: 0 };
  return { pos: v(curva(k.claves, 'pos', t)), mira: v(curva(k.claves, 'mira', t)), fov: curva(k.claves, 'fov', t, [k.fov])[0], inclina: curva(k.claves, 'inclina', t, [0])[0], foco: curva(k.claves, 'foco', t, null, true) };
}
window.dibujar = t => {
  if (plano.negro) { r.setRenderTarget(null); r.setClearColor('#000000', 1); return r.clear(); }
  const n = plano.camara.pulso ?? 0, q0 = encuadre(t);
  const tf = t + (plano.fase ?? 0), tiembla = i => n * (Math.sin(tf * 1.7 + fases[i]) + .5 * Math.sin(tf * 3.9 + fases[i + 3]));
  c.position.copy(q0.pos).add(new T.Vector3(tiembla(0), tiembla(1), 0));
  c.lookAt(q0.mira.clone().add(new T.Vector3(tiembla(2) * .5, 0, 0))); if (q0.inclina) c.rotateZ(q0.inclina * Math.PI / 180); if (c.fov !== q0.fov) { c.fov = q0.fov; c.updateProjectionMatrix(); }
  if (cine?.lente) { const f = q0.foco; c.updateMatrixWorld(); cine.lente.foco = Math.max(.12, f ? (f.length === 3 ? -v(f).applyMatrix4(c.matrixWorldInverse).z : f[0]) : c.position.distanceTo(q0.mira)); }
  for (const q of Object.values(piezas)) { q.g.quaternion.identity(); q.g.position.copy(q.centro); q.g.visible = !q.oculta; }
  for (const a of plano.acciones ?? []) { const q = piezas[a.pieza]; if (a.tipo === 'ocultar' || a.tipo === 'mostrar') { if (t >= a.inicio) q.g.visible = a.tipo === 'mostrar'; continue; } if (a.tipo === 'deslizar') { q.g.position.addScaledVector(v(a.mueve), suave((t - a.inicio) / (a.fin - a.inicio))); continue; } q.g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(q.eje, a.grados * Math.PI / 180 * suave((t - a.inicio) / (a.fin - a.inicio)))); }
  if (!cine) return r.render(s, c);
  animarCine(t); if (cine.capas) capasListas(); else cine.reflejo?.dibujar(c);
  cine.acabado(t); if (plano.camara.estela) cine.estela.dibujar(barrido(t));
};
// Cuánto se mueve la imagen mientras el obturador está abierto (1/60 s): en un giro brusco deja estela.
function barrido(t) {
  const d = .5 / 60 * plano.camara.estela, p = [t - d, t + d].map(x => { const q = encuadre(Math.min(plano.duracion, Math.max(0, x))); return c.position.clone().add(q.mira.sub(q.pos)).project(c); });
  const x = (p[1].x - p[0].x) / 2, y = (p[1].y - p[0].y) / 2, l = Math.hypot(x, y); return l > .5 ? [x / l * .5, y / l * .5] : [x, y];
}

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
  return { uni, reflejo, ...await poblar(p, objetos, actores, semilla) };
}
// Objetos en mano, personajes y luces propias del plano.
async function poblar(p, objetos, actores, semilla) {
  const puestos = [];
  for (const q of p.objetos ?? []) {
    const d = objetos[q.objeto], g = (await new GLTFLoader().loadAsync(`/biblioteca/objetos/${q.objeto}/${d.modelo}`)).scene, grupo = new T.Group(); grupo.add(g);
    let pan = null; const foto = d.reflejo && q.pantalla?.reflejo ? await new T.ImageLoader().loadAsync(`/biblioteca/objetos/${q.objeto}/${d.reflejo}`) : null;
    g.traverse(o => {
      if (!o.isMesh) return; o.frustumCulled = false; const n = o.material.name, x = d.materiales?.[n] ?? {};
      if (d.ocultar?.includes(n)) { o.visible = false; return; }
      if (n === d.pantalla) { pan = crearPantalla(q.pantalla, foto); o.material = pan.material; return; }
      o.material = new T.MeshPhysicalMaterial({ vertexColors: !!o.geometry.attributes.color, color: o.geometry.attributes.color ? '#ffffff' : o.material.color, roughness: x.rugosidad ?? .6, metalness: x.metal ?? 0, sheen: x.velo ?? 0, sheenColor: x.color_velo ?? '#ffffff', sheenRoughness: .5, clearcoat: x.barniz ?? 0 });
    });
    for (const l of d.luces ?? []) { const o = new T.PointLight(l.color, l.fuerza, l.alcance, 2); o.position.copy(v(l.en)); grupo.add(o); }
    c ??= null; puestos.push({ q, grupo, pan });
  }
  if (puestos.length) await document.fonts.load('40px Oswald').catch(() => { });
  const gente = [], lamparas = [];
  for (const [i, q] of (p.actores ?? []).entries()) { const a = await crearActor(actores[q.modelo], { fase: p.fase ?? 0, ...q }, semilla * 31 + i * 977); s.add(a.raiz); gente.push(a); }
  for (const l of [...(p.luces ?? [])].sort((a, b) => !!a.rejilla - !!b.rejilla)) { // luces propias del plano, para personajes y objetos
    if (l.foco) { // linterna o rendija: sombras nítidas, como las rayas que deja una puerta de lamas
      const o = new T.SpotLight(l.color, l.fuerza, l.corta ?? 0, l.foco * Math.PI / 360, .5, 2); o.position.copy(v(l.desde)); o.target.position.copy(v(l.hacia)); s.add(o, o.target); if (l.con) lamparas.push([o, l]);
      if (l.sombra) { o.castShadow = true; o.shadow.mapSize.set(2048, 2048); o.shadow.camera.userData.rejilla = !!l.rejilla; o.shadow.camera.near = .1; o.shadow.camera.far = l.corta ?? 6; o.shadow.bias = -.0006; o.shadow.normalBias = .004; o.shadow.radius = l.borde ?? 2.5; } continue;
    }
    if (l.punto) { const o = new T.PointLight(l.color, l.fuerza, l.corta ?? 0, 2); o.position.copy(v(l.desde)); s.add(o); if (l.con) lamparas.push([o, l]); if (l.sombra) { o.castShadow = true; o.shadow.mapSize.set(1024, 1024); o.shadow.camera.near = .08; o.shadow.camera.far = 6; o.shadow.bias = -.004; o.shadow.normalBias = .012; o.shadow.radius = 6; } continue; } // una lámpara de verdad: ilumina a cada uno desde su sitio
    const o = new T.DirectionalLight(l.color, l.fuerza); o.position.copy(v(l.desde)); o.target.position.copy(v(l.hacia)); s.add(o, o.target); if (l.con) lamparas.push([o, l]);
    if (l.sombra) { o.castShadow = true; const k = o.shadow.camera; const z = l.alcance ?? .55; k.left = k.bottom = -z; k.right = k.top = z; k.near = .05; k.far = 4 + z * 3; o.shadow.mapSize.set(2048, 2048); const fina = z < .5 ? .25 : 1; o.shadow.bias = -.0012 * fina; o.shadow.normalBias = .008 * fina; o.shadow.radius = 5; }
  }
  return { puestos, gente, lamparas };
}
const tramo = (claves, t) => { // interpolación suave entre posiciones clave
  let i = claves.findIndex(k => k.t > t); if (i < 0) i = claves.length; const a = claves[Math.max(0, i - 1)], b = claves[Math.min(i, claves.length - 1)];
  const u = b.t > a.t ? suave((t - a.t) / (b.t - a.t)) : 0; return [0, 1].map(j => { const n = ['pos', 'giro'][j]; return v(a[n]).lerp(v(b[n]), u); });
};
// Para el revisor: cuánto se ve de cada personaje, qué lo tapa y qué luz tiene en la cara.
window.medir = () => {
  const L = document.createElement('canvas'), W = L.width = r.domElement.width, H = L.height = r.domElement.height, x = L.getContext('2d', { willReadFrequently: true }); x.drawImage(r.domElement, 0, 0);
  const solidas = []; for (const o of Object.values(cine.mallas ?? {})) o.traverse(q => { let v = true; for (let k = q; k; k = k.parent) v &&= k.visible; if (q.isMesh && v && !q.material.isShadowMaterial) solidas.push(q); });
  const ojo = c.getWorldPosition(new T.Vector3()), rayo = new T.Raycaster(), corta = (p, lejos) => { rayo.set(ojo, p.clone().sub(ojo).normalize()); rayo.far = Math.max(.01, lejos); return rayo.intersectObjects(solidas, false)[0]?.distance; };
  const frente = c.getWorldDirection(new T.Vector3()), lado = new T.Vector3().crossVectors(frente, c.up).normalize(), cab = cine.gente.map(a => a.cabeza.getWorldPosition(new T.Vector3()));
  return { dentro_decorado: corta(ojo.clone().add(frente), .22) != null, actores: cine.gente.map((a, i) => {
    const C = cab[i], R = .125, pts = [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6], [.45, .45], [-.45, .45], [.45, -.45], [-.45, -.45]].map(([u, w]) => C.clone().addScaledVector(lado, u * R).add(new T.Vector3(0, w * R, 0))), D = C.distanceTo(ojo);
    const tapa = pts.filter(p => { const d = p.distanceTo(ojo), u = p.clone().sub(ojo).normalize(); if (corta(p, d - .14) != null) return true; return cab.some((q, j) => { if (j === i) return false; const k = q.clone().sub(ojo).dot(u); if (k < .05 || k > d - .2) return false; const e = ojo.clone().addScaledVector(u, k); return e.distanceTo(q) < .13 || (e.y < q.y - .12 && Math.hypot(e.x - q.x, e.z - q.z) < .2); }); }).length / pts.length;
    const n = C.clone().project(c), h = R / D / Math.tan(c.fov * Math.PI / 360), an = h / c.aspect, den = (z, q) => Math.max(0, Math.min(1, z + q) - Math.max(-1, z - q)) / (2 * q), dentro = n.z < 1 && n.z > -1 ? den(n.x, an) * den(n.y, h) : 0;
    let luz = 0; if (dentro > .3) { const g = Math.max(2, h * H * .35 | 0), px = x.getImageData(Math.max(0, Math.min(W - g, (n.x + 1) / 2 * W - g / 2)) | 0, Math.max(0, Math.min(H - g, (1 - n.y) / 2 * H - g * .3)) | 0, g, g).data; for (let k = 0; k < px.length; k += 4) luz += (px[k] * .3 + px[k + 1] * .59 + px[k + 2] * .11) / 255; luz /= px.length / 4; }
    const cara = a.cabeza.getWorldDirection(new T.Vector3()).dot(ojo.clone().sub(C).normalize()); return { personaje: plano.actores[i].personaje, centro: C.toArray(), cara, dentro, tapado: tapa, luz, tam: h, arriba: (1 - n.y - h) / 2 };
  }) };
};
// Una luz que cambia de nivel, de golpe, poco a poco o fallando.
function cambia(n, x, t) {
  if (t < x.inicio) return n; const k = Math.min(1, (t - x.inicio) / Math.max(.01, x.fin - x.inicio)), b = k < 1 && x.falla ? (Math.sin(t * 41 + fases[2]) * Math.sin(t * 17.3 + fases[4]) > -.1 ? 1 : .08) : 1;
  return (n + (x.a - n) * (x.falla ? (k < 1 ? 0 : 1) : suave(k))) * b;
}
// ---- Escenarios con capas de luz libres ----
async function prepararCapas(m, base, e, p, objetos, actores, semilla) {
  const val = x => ({ value: x }), niveles = Object.fromEntries(e.capas.map(k => [k, val(1)])), sala = e.salas?.[p.sala ?? Object.keys(e.salas)[0]] ?? { min: [-5, 0, -5], max: [5, 3, 5], centro: [0, 1.2, 0] }, centro = p.camara.reflejos ?? sala.centro;
  const cubo = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), ojo = new T.CubeCamera(.05, 40, cubo), nada = new T.WebGLCubeRenderTarget(1); ojo.position.set(...centro);
  const com = { niveles, cubo: val(cubo.texture), cajaA: val(v(sala.min)), cajaB: val(v(sala.max)), centro: val(v(centro)), huella: val(Array.from({ length: 4 }, () => new T.Vector3())), espejando: val(0), tiempo: val(0), niebla: val(new T.Color(0, 0, 0)), densidad: val(e.niebla?.densidad ?? 0) }, carga = new EXRLoader();
  const mapa = async f => { const t = await carga.loadAsync(base + f); t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const W = r.domElement.width, H = r.domElement.height, espejos = Object.fromEntries((p.espejos ?? Object.keys(e.espejos ?? {})).map(k => { const q = e.espejos[k], f = q.limpio ? .8 : .5; return [k, Object.assign(crearEspejo(r, s, W * f | 0, H * f | 0, q.punto, q.normal), { q, limpio: q.limpio, charcos: q.charcos, vidrio: q.vidrio })]; })), sombras = [], mallas = {}, rejilla = new T.ShaderMaterial({ uniforms: { tapa: { value: 0 } }, vertexShader: 'uniform float tapa; void main(){ gl_Position = tapa > .5 ? projectionMatrix * modelViewMatrix * vec4(position, 1.) : vec4(2., 2., 2., 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
  const lisos = (p.luces ?? []).filter(l => l.foco && l.sombra && !l.rejilla).length, soloLisos = T.ShaderChunk.shadowmask_pars_fragment.replaceAll('NUM_SPOT_LIGHT_SHADOWS', String(lisos)); // las rayas de la rejilla ya están pintadas en el decorado: su sombra solo cae sobre la gente

  for (const [n, f] of Object.entries(e.pases)) {
    const o = mallas[n] = m.getObjectByName(n); if (!o) throw new Error(`Falta la malla ${n} en el escenario`);
    const mp = {}; for (const [k, x] of Object.entries(f)) mp[k] = await mapa(x);
    const esp = Object.values(espejos).find(x => x.q.mallas.includes(n)), mat = crearCapas(mp, com, esp, e.tonos?.[n]); o.traverse(x => { if (x.isMesh) { x.material = mat; if (e.piezas?.[n]) x.castShadow = true; if (e.dan_sombra?.includes(n)) { x.castShadow = true; x.customDepthMaterial = x.customDistanceMaterial = rejilla; x.onBeforeShadow = (_, o, c1, camara) => { rejilla.uniforms.tapa.value = camara.userData.rejilla ? 1 : 0; rejilla.uniformsNeedUpdate = true; }; } } });
    if (p.luces?.some(l => l.sombra) && !esp?.limpio && !e.sin_sombra?.includes(n)) { const l = []; o.traverse(x => { if (x.isMesh) l.push(x); }); for (const x of l) { const k = new T.Mesh(x.geometry, new T.ShadowMaterial({ opacity: p.sombra ?? e.sombra ?? .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, depthWrite: false })); if (e.dan_sombra) k.material.onBeforeCompile = z => { z.fragmentShader = z.fragmentShader.replace('#include <shadowmask_pars_fragment>', soloLisos); }; k.receiveShadow = true; x.add(k); sombras.push(k); } }
  }
  const res = await poblar(p, objetos, actores, semilla); if (e.niebla) s.fog = new T.FogExp2('#000000', e.niebla.densidad);
  const marcador = e.marcador && crearMarcador(e.marcador); if (marcador) s.add(marcador.o);
  for (const n of p.quita ?? []) { if (!mallas[n]) throw new Error(`El escenario no tiene "${n}" para quitarlo`); mallas[n].visible = false; }
  r.shadowMap.autoUpdate = false; return { capas: com, e, uni: com, espejos, sombras, mallas, marcador, ojo, cubo, nada, pmrem: new T.PMREMGenerator(r), ...res };
}
function animarCapas(t) {
  const u = cine.capas, x0 = plano.efectos ?? []; u.tiempo.value = t + (plano.reloj0 ?? 0);
  for (const [k, n] of Object.entries(u.niveles)) { let g = plano.ambiente?.[k] ?? 1; for (const x of x0) if (x.tipo === 'luz' && x.capa === k) g = cambia(g, x, t); n.value = g; }
  for (const [o, l] of cine.lamparas) { const k = u.niveles[l.con]?.value ?? 1; o.intensity = l.fuerza * k; if (o.castShadow) o.shadow.intensity = Math.min(1, k); }
  if (cine.e.niebla) { const z = cine.e.niebla, k = z.capas.reduce((a, c) => a + u.niveles[c].value, 0) / z.capas.length; if (z.colores) { u.niebla.value.set(0); for (const [c, x] of Object.entries(z.colores)) u.niebla.value.add(new T.Color(x).multiplyScalar(u.niveles[c].value)); } else u.niebla.value.set(z.color).multiplyScalar(k * (z.fuerza ?? 1)); s.fog.color.copy(u.niebla.value); s.background = u.niebla.value.clone(); }
  if (cine.marcador) { let p = plano.planta ?? ''; for (const x of x0) if (x.tipo === 'planta' && t >= x.inicio) p = x.valor; cine.marcador.poner(p, x0.some(x => x.tipo === 'planta' && t < x.inicio)); }
}
// Antes de cada fotograma: sombras una sola vez, y reflejos sin los adornos que no se ven en ellos.
function capasListas() {
  const u = cine.capas, tono = r.toneMapping, quita = (l, f) => { const a = l.map(o => o.visible); l.forEach(o => { o.visible = false; }); f(); l.forEach((o, i) => { o.visible = a[i]; }); };
  r.toneMapping = T.NoToneMapping; r.shadowMap.needsUpdate = true; u.espejando.value = 1;
  const id = Object.values(u.niveles).map(n => Math.round(n.value * 25)).join() + (plano.acciones ?? []).map(() => Object.values(piezas).map(q => [q.g.visible, ...q.g.position.toArray().map(x => x.toFixed(2))])).join();
  if (cine.id !== id) { // el brillo del metal y de la piel sigue a las luces que hay encendidas
    cine.id = id; u.cubo.value = cine.nada.texture; quita([...cine.sombras, ...cine.gente.map(a => a.raiz), ...cine.puestos.map(q => q.grupo), ...(cine.polvo ? [cine.polvo.o] : []), ...(cine.humos ?? []).map(h => h.o), ...(cine.sueltos ?? [])], () => cine.ojo.update(r, s)); u.cubo.value = cine.cubo.texture; r.shadowMap.needsUpdate = true; // la captura de reflejos, sin gente, había gastado las sombras de este fotograma
    cine.ent?.dispose(); cine.ent = cine.pmrem.fromCubemap(cine.cubo.texture); s.environment = cine.ent.texture; s.environmentIntensity = 1;
  }
  for (const x of Object.values(cine.espejos)) quita([...cine.sombras, ...x.q.mallas.map(n => cine.mallas[n]), ...cine.gente.filter((a, i) => plano.actores[i].sin_reflejo).map(a => a.raiz)], () => x.dibujar(c));
  u.espejando.value = 0; r.toneMapping = tono;
}
function animarCine(t) {
  const n = plano.camara.pulso ?? 0, u = cine.uni;
  for (const { q, grupo, pan } of cine.puestos) {
    if (q.en === 'mundo') { if (!grupo.parent) { s.add(grupo); grupo.rotation.order = 'YXZ'; } const [a, b] = tramo(q.claves, t); grupo.position.copy(a); grupo.rotation.set(...b.toArray().map(x => x * Math.PI / 180)); pan?.dibujar(t); continue; }
    if (!grupo.parent) c.add(grupo);
    const [a, b] = tramo(q.claves, t);
    // La mano respira un poco por su cuenta: si va pegada a la cámara parece una pegatina.
    grupo.position.copy(a).add(new T.Vector3(Math.sin(t * 1.3 + fases[1]) * .0022, Math.sin(t * 1.05 + fases[2]) * .003, 0));
    grupo.rotation.set(...[b.x + Math.sin(t * .9 + fases[3]) * .5, b.y + Math.sin(t * 1.1 + fases[4]) * .7, b.z + Math.sin(t * .8 + fases[5]) * .5].map(x => x * Math.PI / 180));
    pan?.dibujar(t);
  }
  cine.polvo?.animar(t, c.position); (cine.humos ?? []).forEach(h => h.animar(t, c.position)); (cine.extras ?? []).forEach(x => x.animar(t, c)); cine.gente.forEach((a, i) => { a.animar(t, c.position); if (i < 2) a.pisadas.forEach((q, j) => u.huella.value[i * 2 + j].copy(q)); });
  if (cine.capas) return animarCapas(t);
  const niv = { luna: 1, rendija: 1, lampara: 1, ...plano.ambiente }; let lam = niv.lampara;
  let g = 1; u.pie.value.forEach(p => p.set(9, 0));
  for (const x of plano.efectos ?? []) {
    if (x.tipo === 'parpadeo' && t >= x.inicio && t <= x.fin) g *= 1 - x.fuerza * Math.abs(Math.sin(t * 23 + fases[0]) * Math.sin(t * 9.1 + fases[1]));
    if (x.tipo === 'lampara') lam = cambia(lam, x, t);
    if (x.tipo === 'pies' && t >= x.inicio) { // dos pasos alternos hasta quedarse quieto ante la puerta
      const k = Math.min(1, (t - x.inicio) / (x.fin - x.inicio)), pasos = x.pasos ?? 4;
      for (const i of [0, 1]) { const f = k * pasos + i * .5, e = Math.floor(f) + suave((f % 1) * 1.6), av = Math.min(1, Math.max(0, (e - i * .5) / pasos)); u.pie.value[i].set(x.desde + (x.hasta - x.desde) * (k >= 1 ? 1 : av) + (i ? .085 : -.085), .048); }
    }
  }
  u.rendija.value = g * niv.rendija; u.luna.value = niv.luna; u.lampara.value = lam; for (const [o, l] of cine.lamparas) o.intensity = l.fuerza * lam;
  s.environment = cine.entorno; s.environmentIntensity = 1;
}
