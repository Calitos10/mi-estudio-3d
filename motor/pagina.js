// Se ejecuta dentro del navegador: prepara un plano y dibuja el fotograma del instante pedido.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
const v = a => new T.Vector3(...a);
let r, s, c, plano, piezas, fases;

window.preparar = async ({ plano: p, escenario: e, tam: [w, h], semilla }) => {
  plano = p;
  r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(w, h); r.toneMapping = T.AgXToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  document.body.append(r.domElement);
  s = new T.Scene(); s.background = new T.Color(e.fondo);
  const base = `/biblioteca/escenarios/${p.escenario}/`;
  const m = (await new GLTFLoader().loadAsync(base + e.modelo)).scene; s.add(m);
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
  for (const l of e.luces) {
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
};
window.dibujar = t => {
  const k = plano.camara, u = suave(t / plano.duracion), n = k.pulso ?? 0;
  const tiembla = i => n * (Math.sin(t * 1.7 + fases[i]) + .5 * Math.sin(t * 3.9 + fases[i + 3]));
  c.position.copy(v(k.desde).lerp(v(k.hasta ?? k.desde), u)).add(new T.Vector3(tiembla(0), tiembla(1), 0));
  c.lookAt(v(k.mira_desde).lerp(v(k.mira_hasta ?? k.mira_desde), u).add(new T.Vector3(tiembla(2) * .5, 0, 0)));
  for (const q of Object.values(piezas)) q.g.quaternion.identity();
  for (const a of plano.acciones ?? []) { const q = piezas[a.pieza]; q.g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(q.eje, a.grados * Math.PI / 180 * suave((t - a.inicio) / (a.fin - a.inicio)))); }
  r.render(s, c);
};
