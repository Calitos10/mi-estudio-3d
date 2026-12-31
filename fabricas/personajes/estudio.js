// Plató sencillo para mirar personajes: hojas de caras, poses y objetos en la mano. Lo usa hoja.mjs.
import * as T from 'three';
import { crearActor } from '../../motor/actores.js';
import { crearAcabado } from '../../motor/cine.js';
let ultima, r, s, c, fin, lente, fondo, luces = [], actor, datos, hoja, puesto;
const G = Math.PI / 180;
function pintaFondo([a, b]) { const l = document.createElement('canvas'); l.width = 64; l.height = 512; const g = l.getContext('2d'), f = g.createRadialGradient(32, 190, 10, 32, 256, 330); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 64, 512); const t = new T.CanvasTexture(l); t.colorSpace = T.SRGBColorSpace; return t; }
window.preparar = async (h, w, a) => {
  hoja = h; r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, a); r.toneMapping = T.AgXToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; document.body.append(r.domElement);
  s = new T.Scene(); c = new T.PerspectiveCamera(24, w / a, .05, 60); s.add(c); fondo = pintaFondo(h.fondo); s.background = fondo;
  // reflejos de estudio: dos ventanas de luz, para que ojos y gafas brillen
  const e = new T.Scene(); e.background = new T.Color('#3c3a44'); for (const [x, y, z, an, al, k] of [[-2.6, 2.6, 4, .8, 1.1, 42], [4, 1.5, 2, .5, 2.4, 9], [0, 5, -1, 4, 2, 3.5]]) { const o = new T.Mesh(new T.PlaneGeometry(an, al), new T.MeshBasicMaterial({ color: new T.Color(1, .96, .9).multiplyScalar(k), side: T.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); e.add(o); }
  s.environment = new T.PMREMGenerator(r).fromScene(e, .02).texture; s.environmentIntensity = .55;
  const suelo = new T.Mesh(new T.CircleGeometry(1.1, 64), new T.ShadowMaterial({ opacity: .32 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; s.add(suelo);
  datos = await (await fetch(`/biblioteca/personajes/${h.modelo}/personaje.json`)).json(); lente = { fuerza: 0, foco: 2 };
  fin = crearAcabado(r, s, c, { exposicion: 1.18, brillo: .12, umbral: 1.5, saturacion: 1.16, contraste: 1.06, vineta: .1 }, w, a, h.lente ? lente : null);
};
const FORMAS = { // objetos provisionales, solo para probar el agarre
  tubo: () => { const o = new T.Mesh(new T.CylinderGeometry(.034, .034, .40, 40, 1, true), new T.MeshStandardMaterial({ color: '#b98a56', roughness: .9, side: T.DoubleSide })); o.rotation.x = Math.PI / 2; o.position.set(-.043, -.080, -.05); return o; },
  movil: () => { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(.012, .078, .16), new T.MeshPhysicalMaterial({ color: '#15161c', roughness: .3, clearcoat: 1 })), b = new T.Mesh(new T.PlaneGeometry(.15, .07), new T.MeshBasicMaterial({ color: '#7fd0ff' })); b.position.x = -.0065; b.rotation.y = -Math.PI / 2; g.add(a, b); g.position.set(-.034, -.088, .01); return g; }
};
window.dibujar = async v => {
  ultima = v;
  if (actor) s.remove(actor.raiz); for (const l of luces) s.remove(l, l.target); luces = [];
  const p = { modelo: hoja.modelo, pos: [0, 0], giro: 0, ...v.actor }; actor = await crearActor(datos, p, hoja.semilla ?? 5); s.add(actor.raiz);
  for (const q of v.sujeta ?? []) { const o = FORMAS[q.objeto](); if (q.lado === 'der') { const g = new T.Group(); g.scale.x = -1; g.add(o); actor.huesos.munecaD.add(g); } else actor.huesos.munecaI.add(o); o.traverse(x => { x.castShadow = true; }); }
  const k = v.camara, C = new T.Vector3(...k.mira);
  for (const [x, y, z, f, col, som] of hoja.luces ?? [[-1.4, 1.5, 2.2, 2.6, '#fff0dc', 1], [1.9, .5, 1.2, .8, '#ffd9c0'], [1.6, 1.4, -1.8, 3.2, '#ffb37a'], [-1.8, 1.0, -1.6, 2.0, '#8fb8ff']]) { const o = new T.DirectionalLight(col, f); o.target.position.copy(C); o.position.copy(C).add(new T.Vector3(x, y, z)); if (som) { o.castShadow = true; const q = v.sombra ?? .4, m = o.shadow.camera; m.left = m.bottom = -q; m.right = m.top = q; m.near = .05; m.far = 6; o.shadow.mapSize.set(2048, 2048); o.shadow.bias = -.0006; o.shadow.normalBias = .004; o.shadow.radius = 5; } s.add(o, o.target); luces.push(o); }
  c.fov = k.fov ?? 24; c.position.set(...k.pos); c.lookAt(C); c.updateProjectionMatrix(); c.updateMatrixWorld(); lente.foco = c.position.distanceTo(C);
  actor.animar(0, c.position); actor.animar(v.t ?? 1, c.position); fin(); const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
};
// Para las pruebas en movimiento: el mismo personaje, otro instante.
window.mover = t => { actor.animar(t, c.position); fin(); const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };
