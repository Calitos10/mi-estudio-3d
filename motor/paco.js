// Paco, el pato: esqueleto propio, plumón, párpados, alas y pico. Se mueve con claves sueltas: cada dato va a su ritmo.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const G = Math.PI / 180, suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const pista = (claves, campo, t, defecto) => { // valor de un dato en un instante; cada clave dice cuándo llega
  let a = null, b = null; for (const k of claves ?? []) { if (k[campo] === undefined) continue; if (k.t <= t) a = k; else { b = k; break; } }
  if (!a) return b ? b[campo] : defecto; if (!b) return a[campo]; const de = Math.max(a.t, b.t - (b.dura ?? Infinity)), u = suave((t - de) / (b.t - de)); return Array.isArray(a[campo]) ? a[campo].map((x, i) => x + (b[campo][i] - x) * u) : a[campo] + (b[campo] - a[campo]) * u;
};
const REPOSO = { pos: [0, 0, 0], giro: 0, inclina: 0, ladea: 0, gira: 0, cuello: [0, 0, 0], cabeza: [0, 0, 0], estira: 0, aplasta: 1, hincha: 0, parpado: .47, pico: 0, alaI: [-36, 3, 0, 0], alaD: [-36, 3, 0, 0], patas: 1, sentado: 0, paso: 0, cola: 0 };
// Hebras: la base de cada una sigue a la piel; se pintan con la luz de la piel para que el conjunto sea suave.
function plumon(geo, huesos, mat0) {
  const g = new T.InstancedBufferGeometry(), a = geo.attributes, ins = (n, k) => g.setAttribute(n, new T.InstancedBufferAttribute(k.array, k.itemSize, k.normalized)); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.8, .55, 0, .8, .55, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  ins('iP', a.position); ins('normal', a.normal); ins('color', a.color); ins('iT', a._t); ins('iL', a._l); ins('skinIndex', a.skinIndex); ins('skinWeight', a.skinWeight); g.instanceCount = a.position.count;
  const m = mat0.clone(); m.side = T.DoubleSide; m.onBeforeCompile = k => {
    k.vertexShader = 'attribute vec3 iP, iT; attribute float iL;\n' + k.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 lado = cross(normal, iT); float az = fract(sin(dot(iP, vec3(127.1, 311.7, 74.7))) * 43758.5); vec3 objectNormal = normalize(normal + lado * (az - .5) * .55 + iT * (fract(az * 17.) - .3) * .5);')
      .replace('#include <begin_vertex>', 'float y = position.y; vec3 transformed = iP + lado * position.x * .00125 + (normal * (.62 * y - .30 * y * y) + iT * .95 * y * (.55 + .45 * y)) * iL; vColor.rgb *= mix(.88, 1.04, y) * (.96 + .08 * az);')
      .replace('#include <color_vertex>', 'vColor = vec4(color, 1.);'); k.fragmentShader = k.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  }; m.customProgramCacheKey = () => 'plumon'; return m.userData = {}, { g, m };
}
export async function crearPaco(d, base, q, reflejo) {
  const todo = (await new GLTFLoader().loadAsync(base + d.modelo)).scene, geo = n => todo.getObjectByName(n).geometry, raiz = new T.Group(), cuerpoG = new T.Group(); raiz.add(cuerpoG);
  const M = o => new T.MeshPhysicalMaterial({ vertexColors: true, ...o }), piel = M({ roughness: .92, sheen: .5, sheenRoughness: .6, sheenColor: '#fff4e0' }), naranja = M({ roughness: .42, clearcoat: .35, clearcoatRoughness: .35 }), pelo = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  // Huesos
  const C = Object.fromEntries(d.huesos.orden.map((n, i) => [n, new T.Vector3(...d.huesos.centros[i])])), B = Object.fromEntries(d.huesos.orden.map(n => [n, new T.Bone()])), padre = { cuello1: 'cuerpo', cuello2: 'cuello1', cabeza: 'cuello2', cola: 'cuerpo' };
  for (const n of d.huesos.orden) { const p = padre[n]; B[n].position.copy(C[n]).sub(p ? C[p] : new T.Vector3()); (p ? B[p] : cuerpoG).add(B[n]); B[n].userData.p0 = B[n].position.clone(); }
  cuerpoG.updateMatrixWorld(true); const esq = new T.Skeleton(d.huesos.orden.map(n => B[n])), piezas = [], con = (g, m, e, donde, som = true) => { const o = new T.SkinnedMesh(g, m); o.frustumCulled = false; o.castShadow = som; o.receiveShadow = true; donde.add(o); o.bind(e, new T.Matrix4()); piezas.push(o); return o; };
  raiz.updateMatrixWorld(true); con(geo('cuerpo'), piel, esq, cuerpoG); const P = plumon(geo('plumon'), esq, pelo); con(P.g, P.m, esq, cuerpoG, false);
  const fijo = (n, m, donde, pos = [0, 0, 0]) => { const o = new T.Mesh(typeof n === 'string' ? geo(n) : n, m); o.position.fromArray(pos); o.castShadow = o.receiveShadow = true; donde.add(o); return o; };
  // Cabeza: pico, ojos, párpados y gorro
  const cab = new T.Group(); cab.position.set(...d.cabeza).sub(C.cabeza); B.cabeza.add(cab); fijo('pico_arriba', naranja, cab); const bajo = new T.Group(); bajo.position.set(0, -.035, .075); cab.add(bajo); fijo('pico_abajo', naranja, bajo, [0, .035, -.075]);
  const negro = new T.MeshPhysicalMaterial({ color: '#0a0809', roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .35 }), luz = new T.MeshBasicMaterial({ color: '#ffffff' }), ojos = d.ojos.map((p, i) => { const g = new T.Group(); g.position.fromArray(p); g.rotation.y = Math.atan2(p[0], p[2]) * .72; cab.add(g); const s = i ? 1 : -1; fijo(new T.SphereGeometry(d.radio_ojo, 48, 32), negro, g).castShadow = false;
    const b = new T.Mesh(new T.SphereGeometry(d.radio_ojo * .20, 16, 12), luz); b.scale.z = .25; b.position.set(.34, -.10, .935).normalize().multiplyScalar(d.radio_ojo * 1.005); b.position.x *= 1; b.lookAt(b.position.clone().multiplyScalar(2)); g.add(b); const b2 = b.clone(); b2.scale.multiplyScalar(.5); b2.position.set(-.34, -.42, .84).normalize().multiplyScalar(d.radio_ojo * 1.005); g.add(b2);
    const lid = new T.Group(); lid.rotation.order = 'ZXY'; g.add(lid); fijo('parpado', piel, lid).castShadow = false; const abajo = new T.Group(); abajo.rotation.order = 'ZXY'; g.add(abajo); fijo('parpado', piel, abajo).rotation.x = Math.PI; return { lid, abajo, s }; });
  const gor = new T.Group(); gor.position.set(.012, .101, -.022); gor.rotation.set(-13 * G, 0, -7 * G); cab.add(gor); fijo('gorro', rayas(M({ roughness: .7, side: T.DoubleSide })), gor); fijo('remate', M({ roughness: .85, sheen: 1, sheenColor: '#ffe27a' }), gor); pompon(gor, [0, .176, 0], .021, '#ffc928');
  const boca = new T.Group(); boca.position.set(0, -.040, .205); cab.add(boca); // donde sujeta las cosas
  // Alas: hombro y codo
  const alas = [-1, 1].map(s => { const g = new T.Group(); g.position.set(d.hombro[0] * s, d.hombro[1], d.hombro[2]).sub(C.cuerpo); B.cuerpo.add(g); const esp = new T.Group(); esp.scale.set(s * 1.05, 1.22, 1.22); g.add(esp); const h = new T.Bone(), c = new T.Bone(); c.position.set(0, -.115, 0); h.add(c); const E = new T.Skeleton([h, c], [new T.Matrix4(), new T.Matrix4().makeTranslation(0, .115, 0)]);
    const pes = n => { const k = geo(n).clone(), a = k.attributes._ala.array, N = a.length, i = new Uint16Array(N * 4), w = new Float32Array(N * 4); for (let j = 0; j < N; j++) { i[j * 4 + 1] = 1; w[j * 4] = 1 - a[j]; w[j * 4 + 1] = a[j]; } k.setAttribute('skinIndex', new T.BufferAttribute(i, 4)); k.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); return k; };
    const local = (g2, m, som) => { const o = new T.SkinnedMesh(g2, m); o.frustumCulled = false; o.castShadow = som; o.receiveShadow = true; esp.add(o); o.bind(E, new T.Matrix4()); return o; }; esp.add(h); local(pes('ala'), piel, true); const k = plumon(pes('plumon_ala'), E, pelo); local(k.g, k.m, false); return { g, h, c, s }; });
  const patas = [-1, 1].map(s => { const g = new T.Group(); g.position.set(d.cadera[0] * s, d.cadera[1], d.cadera[2]); cuerpoG.add(g); g.rotation.y = s * 13 * G; const o = fijo('pata', naranja, g); return { g, s, y: d.cadera[1] }; });
  const claves = q.claves ?? [], en = (n, t) => pista(claves, n, t, REPOSO[n]);
  function pose(t) { const p = {}; for (const n in REPOSO) p[n] = en(n, t); return p; }
  // Rebote: cuello, cola y alas llegan un poco tarde y se pasan; se calcula siempre desde 1,2 s antes, así un trozo suelto sale igual
  function muelle(t, f, k = 130, c = 11) { const n = 72, h = 1.2 / n; let x = f(t - 1.2), v = 0; for (let i = 1; i <= n; i++) { const o = f(t - 1.2 + i * h); v += (k * (o - x) - c * v) * h; x += v * h; } return x - f(t); }
  const cierra = t => { let c = 0; for (const b of q.parpadeos ?? []) { const u = (t - b) / .16; if (u > 0 && u < 2) c = Math.max(c, u < .8 ? suave(u / .8) : 1 - suave((u - .8) / 1.2)); } return c; };
  return { raiz, boca, cab, B, pose, animar(t, reloj = 0) { const ta = t + reloj; // reloj del aliento, para enlazar el final con el principio
  
    const p = pose(t), resp = Math.sin(ta * 2.1) * .006, R1 = muelle(t, x => en('inclina', x) + en('cuello', x)[0] * .6), R2 = muelle(t, x => en('giro', x) + en('gira', x), 90, 9), R3 = muelle(t, x => en('pos', x)[1] * 90 + en('aplasta', x) * 30, 160, 10), des = [0, 2].map(i => muelle(t, x => en('pos', x)[i] * 60, 110, 9));
    raiz.position.fromArray(p.pos); raiz.rotation.set(0, p.giro * G, 0); const ap = p.aplasta + resp + R3 * .004, an = 1 / Math.sqrt(ap); cuerpoG.scale.set(an * (1 + p.hincha * .05), ap, an * (1 + p.hincha * .05)); cuerpoG.position.y = -p.sentado * 0;
    const g0 = p.giro * G, atr = (des[0] * Math.sin(g0) + des[1] * Math.cos(g0)) * .55; // al arrancar, la cabeza se queda atrás
    B.cuerpo.rotation.set((p.inclina + atr * .3) * G, p.gira * G, p.ladea * G); const [cx, cy, cz] = p.cuello, [hx, hy, hz] = p.cabeza;
    for (const n of ['cuello1', 'cuello2']) { B[n].rotation.set((cx * .5 + R1 * .22 + atr * .5) * G, (cy * .5 + R2 * .15) * G, cz * .5 * G); B[n].position.copy(B[n].userData.p0); B[n].position.y += p.estira * .45; } B.cabeza.rotation.set((hx + R1 * .3 + atr * .4) * G, (hy + R2 * .2) * G, hz * G); B.cabeza.position.copy(B.cabeza.userData.p0); B.cabeza.position.y += p.estira * .55;
    B.cola.rotation.set(R1 * .8 * G + Math.sin(ta * 1.3) * .03, (p.cola + R2 * .5) * G, 0);
    const c = Math.max(p.parpado, cierra(t)); for (const o of ojos) { o.lid.rotation.set((-62 + 146 * c) * G, 0, o.s * (-9 + 9 * c) * G); o.abajo.rotation.set((48 - 22 * c) * G, 0, 0); }
    bajo.rotation.x = p.pico * 24 * G; for (const a of alas) { const [ad, ab, gi, co] = a.s < 0 ? p.alaD : p.alaI, v = R3 * -.9 + Math.sin(ta * 2.1 + .6) * .8; a.g.rotation.set(-ad * G, a.s * gi * G, a.s * (ab + v) * G, 'XYZ'); a.h.rotation.set(0, 0, 0); a.c.rotation.set(-co * G, 0, 0); }
    for (const a of patas) { const f = p.paso * Math.PI * 2 + (a.s > 0 ? Math.PI : 0), anda = pasoVivo(claves, t); a.g.position.y = a.y + Math.max(0, Math.sin(f)) * .035 * anda; a.g.rotation.x = (Math.cos(f) * 24 * anda - p.sentado * 78) * G; a.g.position.z = d.cadera[2] + p.sentado * .07; a.g.visible = p.patas > .5; }
  } };
}
const pasoVivo = (k, t) => { const a = pista(k, 'paso', t - .06, 0), b = pista(k, 'paso', t + .06, 0); return Math.min(1, Math.abs(b - a) * 9); };
// Rayas en espiral, con el borde siempre limpio
export function rayas(m) { m.onBeforeCompile = k => { k.vertexShader = 'attribute vec2 _raya; varying vec2 vR;\n' + k.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = _raya;'); k.fragmentShader = 'varying vec2 vR;\n' + k.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat ry = vR.x + vR.y, fy = abs(fract(ry) - .5) - .25, an = max(fwidth(ry), .0001); diffuseColor.rgb *= mix(vec3(.68, .020, .022), vec3(1., .86, .62), smoothstep(-an, an, fy));'); }; m.customProgramCacheKey = () => 'rayas'; return m; }
// Bolita de hebras cortas
export function pompon(donde, pos, r, color, n = 900) {
  const v = [], c = [], C = new T.Color(color), q = new T.Color(); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, k = Math.sqrt(1 - y * y), d = new T.Vector3(Math.cos(a) * k, y, Math.sin(a) * k), l = new T.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(r * .07), L = r * (1.28 + .22 * Math.sin(i * 91.7)); for (const [p, s] of [[d.clone().multiplyScalar(r * .7).add(l), .55], [d.clone().multiplyScalar(r * .7).sub(l), .55], [d.clone().multiplyScalar(L), 1.1]]) { v.push(...p.toArray()); q.copy(C).multiplyScalar(s * (.8 + .2 * Math.max(0, d.y))); c.push(q.r, q.g, q.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(v.map((_, i) => { const b = Math.floor(i / 9) * 9 + 6, l = Math.hypot(v[b], v[b + 1], v[b + 2]); return v[b + i % 3] / l; }), 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 })); o.position.fromArray(pos); donde?.add(o); return o;
}
// Matasuegras: una tira de papel enrollada que se estira al soplar. u = 0 enrollado, 1 estirado.
export function crearMatasuegras() {
  const g = new T.Group(), N = 130, S = 8, LA = .40, geo = new T.BufferGeometry(), pos = new Float32Array((N + 1) * S * 3), col = new Float32Array(pos.length), idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); }
  const A = new T.Color('#e5332e'), K = new T.Color('#fff0d2'), Y = new T.Color('#ffc928'); for (let i = 0; i <= N; i++) { const s = i / N * 15, c = s % 1 < .5 ? A : Math.floor(s) % 2 ? K : Y; for (let j = 0; j < S; j++) col.set([c.r, c.g, c.b], (i * S + j) * 3); } geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(idx);
  const o = new T.Mesh(geo, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide, clearcoat: .3 })), b = new T.Mesh(new T.CylinderGeometry(.0085, .0065, .055, 20).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: '#18a59b', roughness: .3, clearcoat: .6 })); b.position.z = .012; o.castShadow = b.castShadow = true; o.frustumCulled = false; g.add(o, b);
  return { g, poner(u, t = 0) {
    const s0 = u * LA, ds = LA / N, re = LA - s0; let y = 0, z = .038, a = 0; for (let i = 0; i <= N; i++) {
      const s = i * ds, r = Math.sqrt(.008 ** 2 + Math.max(0, LA - s) * .0042 / Math.PI), k = s < s0 ? -.55 * (1 - u) - .5 : 1 / r; if (i) { a += (s < s0 ? k * ds + Math.sin(s * 40 - t * 46) * .012 * u : k * ds); y += Math.sin(a) * ds; z += Math.cos(a) * ds; }
      const in_ = Math.min(1, s / .02) * (s < s0 ? 1 : .32), w = .0135 + .0015 * in_, h = .0012 + .0052 * in_ * u; for (let j = 0; j < S; j++) { const b = j / S * Math.PI * 2, X = Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** .6 * w, H = Math.sin(b) * h; pos.set([X, y + Math.cos(a) * H, z - Math.sin(a) * H], (i * S + j) * 3); }
    } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  } };
}
