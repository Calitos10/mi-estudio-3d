// Gatos: andan, se sientan, miran, mueven la cola y se tapan los ojos con las patas.
import * as T from 'three';
import { clave, lim, mezclaV, suave } from './util3d.js';
const G = Math.PI / 180;

// ruta: [{ t, pos: [x, y, z], giro }] sitios por los que pasa; pose: de_pie | sentado; tapa: [{ t, dura, cuanto }] patas sobre los ojos (1 tapado, .5 espiando)
export async function crearGato(d, datos, semilla) {
  const bin = await (await fetch(`/biblioteca/personajes/${datos.modelo}/${d.modelo}`)).arrayBuffer(), raiz = new T.Group(), pose = datos.pose ?? 'de_pie', H = d.huesos, V = a => new T.Vector3(...a), grupos = {}, uni = { t: { value: 0 } };
  const cab = new T.Group(), cuerpo = new T.Group(), lazo = new T.Group(), ojos = [], tapas = []; raiz.add(cuerpo); cuerpo.add(cab, lazo); cab.position.fromArray(d.cabeza[pose]); lazo.position.fromArray(d.cuello[pose]); lazo.rotation.x = pose === 'de_pie' ? .75 : .22;
  const arco = new T.Mesh(new T.BufferGeometry()); arco.visible = false;
  const B = Object.fromEntries(H.orden.map(n => [n, new T.Bone()])), pon = (n, p, a, b) => { B[p].add(B[n]); B[n].position.copy(V(a)).sub(V(b)); };
  for (const [k, l] of [['D', H.delante], ['T', H.detras]]) for (const [m, s] of [['I', 1], ['D', -1]]) { const e = a => [a[0] * s, a[1], a[2]]; pon(k + m + 1, 'cuerpo', e(l[0]), [0, 0, 0]); pon(k + m + 2, k + m + 1, e(l[1]), e(l[0])); }
  pon('C1', 'cuerpo', H.cola[0], [0, 0, 0]); pon('C2', 'C1', H.cola[1], H.cola[0]); pon('C3', 'C2', H.cola[2], H.cola[1]); cuerpo.add(B.cuerpo); raiz.updateMatrixWorld(true); const esq = new T.Skeleton(H.orden.map(n => B[n]));
  const brazos = [1, -1].map(s => { const h = new T.Group(), c = new T.Group(), a = H.brazo; h.position.set(a[0][0] * s, a[0][1], a[0][2]); cuerpo.add(h); cuerpo.add(c); return { s, h, c, L1: V(a[1]).distanceTo(V(a[0])), L2: V(a[2]).distanceTo(V(a[1])), d1: V(a[1]).sub(V(a[0])).normalize(), d2: V(a[2]).sub(V(a[1])).normalize(), codo: new T.Vector3(a[1][0] * s, a[1][1], a[1][2]), mano: new T.Vector3(a[2][0] * s, a[2][1], a[2][2]) }; });
  for (const p of d.partes) {
    if (p.hueso === 'pie' && pose !== 'de_pie' || ['sentado', 'brazo', 'mano'].includes(p.hueso) && pose === 'de_pie') continue;
    const g = new T.BufferGeometry(), n = p.n; g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, p.pos, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bin, p.nor, n * 3), x => x / 127), 3)); g.setAttribute('color', new T.BufferAttribute(Float32Array.from(new Uint8Array(bin, p.col, n * 3), x => (x / 255) ** 2), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(bin, p.ind, p.i), 1));
    const base = () => new T.MeshPhysicalMaterial({ vertexColors: true, roughness: p.rug, clearcoat: p.barniz ?? 0, clearcoatRoughness: .05, sheen: p.velo ? .25 : 0, sheenRoughness: .6, sheenColor: '#ffffff' });
    const pone = padre => {
      const capas = p.pelaje ? 7 : 1; for (let i = 0; i < capas; i++) {
        const m = base(); if (p.pelaje) pelaje(m, i / capas, uni); let o;
        if (p.hue != null) { if (!g.attributes.skinIndex) { g.setAttribute('skinIndex', new T.BufferAttribute(Uint16Array.from(new Uint8Array(bin, p.hue, n * 4)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(Float32Array.from(new Uint8Array(bin, p.pes, n * 4), x => x / 255), 4)); } o = new T.SkinnedMesh(g, m); padre.add(o); o.updateMatrixWorld(true); o.bind(esq); }
        else { o = new T.Mesh(g, m); padre.add(o); }
        o.castShadow = !i && !p.barniz; o.receiveShadow = true; o.frustumCulled = false; if (i) o.renderOrder = i;
      }
    };
    if (p.hueso === 'ojo') { for (const c of d.ojos) { const q = new T.Group(); q.position.fromArray(c); cab.add(q); pone(q); ojos.push(q); } continue; }
    if (p.hueso === 'brazo') brazos.forEach(b => { const q = new T.Group(); q.scale.x = b.s; b.h.add(q); pone(q); }); else if (p.hueso === 'mano') brazos.forEach(b => { const q = new T.Group(); q.scale.x = b.s; b.c.add(q); pone(q); });
    else pone(p.hueso === 'cabeza' ? cab : p.hueso === 'pajarita' ? lazo : cuerpo);
  }
  // Párpados: media esfera del color del pelo que baja. Punto de luz y bigotes.
  const pelo = new T.Color(...d.pelo), mp = new T.MeshStandardMaterial({ color: pelo.clone().multiplyScalar(1.1), roughness: .9, side: T.DoubleSide }), rb = d.radio_ojo;
  d.ojos.forEach((c, i) => { const l = new T.Mesh(new T.SphereGeometry(rb * 1.05, 32, 14, 0, 6.2832, 0, 1.5), mp); l.position.fromArray(c); cab.add(l); tapas.push(l); const b = new T.Mesh(new T.SphereGeometry(.0042, 12, 8), new T.MeshBasicMaterial({ color: '#fff6ea' })); b.position.copy(V(c)).add(new T.Vector3(.24, .34, .9).normalize().multiplyScalar(rb * .99)); b.scale.z = .3; cab.add(b); });
  const mb = new T.MeshBasicMaterial({ color: '#cfc8ba', transparent: true, opacity: .75 }); for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const a = new T.Vector3(s * .026, -.022 - i * .006, .078), b = new T.Vector3(s * (.105 - .008 * i), -.010 - i * .018, .066), q = new T.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).add(new T.Vector3(0, .008, .010)), b); cab.add(new T.Mesh(new T.TubeGeometry(q, 10, .00045, 4), mb)); }
  let z = semilla >>> 0; const azar = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }, f = [0, 0, 0, 0].map(() => azar() * 6.283), parp = []; for (let t = .8 + azar() * 2; t < 120; t += 2.2 + azar() * 3) parp.push(t);
  const ruta = datos.ruta ?? [{ t: 0, pos: [datos.pos[0], 0, datos.pos[1]], giro: datos.giro ?? 0 }], Y = new T.Vector3(0, -1, 0), q0 = new T.Quaternion(), une = (o, de, a, b) => { o.position.copy(a); o.quaternion.setFromUnitVectors(de, b.clone().sub(a).normalize()); };
  return { raiz, cabeza: cab, pisadas: [new T.Vector3(), new T.Vector3()], llevado: datos.sobre, animar(t, camara, gente) {
    raiz.visible = !(t >= datos.hasta) && (!datos.ver || datos.ver.some(([a, b]) => t >= a && t < b)); if (!raiz.visible) return; uni.t.value = t;
    // Sitio: anda a ritmo constante entre puntos; en brazos, va pegado al cuerpo de quien lo lleva.
    let paso = 0, quieto = 1; if (datos.sobre) { const q = gente(datos.sobre.personaje), h = q.huesos.columna; h.updateWorldMatrix(true, false); const m = h.matrixWorld.clone().multiply(new T.Matrix4().compose(V(datos.sobre.pos), new T.Quaternion().setFromEuler(new T.Euler(...(datos.sobre.giro ?? [0, 0, 0]).map(x => x * G), 'YXZ')), new T.Vector3(1, 1, 1))); m.decompose(raiz.position, raiz.quaternion, raiz.scale); raiz.scale.setScalar(datos.escala ?? 1); }
    else { let i = ruta.findIndex(k => k.t > t); if (i < 0) i = ruta.length; const a = ruta[Math.max(0, i - 1)], b = ruta[Math.min(i, ruta.length - 1)], u = b.t > a.t ? lim((t - a.t) / (b.t - a.t), 0, 1) : 0, s = b.frena ? u + (u - u * u) * .9 * u : u, A = V(a.pos), C = V(b.pos), D = A.distanceTo(C); for (let j = 1; j < i && j < ruta.length; j++) paso += V(ruta[j].pos).distanceTo(V(ruta[j - 1].pos)); raiz.position.copy(A).lerp(C, Math.min(1, s)); if (i > 0 && i < ruta.length) paso += D * Math.min(1, s); quieto = D > .01 && u > 0 && u < 1 ? 0 : 1; let ga = a.giro ?? 0, gb = b.giro ?? ga; raiz.rotation.set(0, (ga + (gb - ga) * suave(u)) * G, 0); raiz.scale.setScalar(datos.escala ?? 1); }
    const ph = paso / (.30 * (datos.escala ?? 1)) * 6.2832, viva = paso > 0 && !quieto ? 1 : quieto && paso > 0 ? .0 : 0, k = datos.ruta?.length > 1 ? (quieto ? .25 : 1) : 0;
    if (pose === 'de_pie') { for (const [n, o] of [['DI', 0], ['TD', .5], ['DD', 3.14], ['TI', 3.64]]) { const c = Math.sin(ph + o), l = Math.max(0, Math.cos(ph + o)), tr = n[0] === 'T'; B[n + 1].rotation.x = -(.44 * c + (tr ? .05 : .12) * l) * k; B[n + 2].rotation.x = (tr ? .85 : .95) * l * k; } cuerpo.position.y = (Math.abs(Math.sin(ph)) * .006 - .002) * k; cuerpo.rotation.z = Math.sin(ph) * .035 * k; B.cuerpo.rotation.y = 0;
      const c = Math.sin(t * 1.3 + f[0]), e = Math.sin(t * 1.3 + f[0] - .8); B.C1.rotation.set(.08 * e, 0, .16 * c); B.C2.rotation.z = .30 * e; B.C3.rotation.z = .45 * Math.sin(t * 1.3 + f[0] - 1.5); }
    // Cabeza y ojos.
    const [cx, cy, cz] = clave(datos.cabeza, t, .4, q => q.giro, mezclaV) ?? [0, 0, 0], tp = clave(datos.tapa, t, .35, q => [q.cuanto], mezclaV)?.[0] ?? 0, tap = Math.min(1, tp * 1.6), res = Math.sin(t * 2.1 + f[1]); cab.position.fromArray(d.cabeza[pose]).add(new T.Vector3(Math.sin(ph) * .004 * k, res * .0012 - .040 * tap, .012 * tap)); cuerpo.scale.set(1 + res * .004, 1, 1 + res * .004);
    let my = 0, mx = 0; if (datos.mira) { const p = clave(datos.mira, t, .3, q => q.a === 'camara' ? camara.toArray() : q.a, mezclaV), v = cuerpo.worldToLocal(V(p)).sub(cab.position); my = lim(Math.atan2(v.x, v.z) / G, -70, 70); mx = lim(-Math.atan2(v.y, Math.hypot(v.x, v.z)) / G, -40, 35); }
    cab.rotation.set((mx * .85 + cx + 16 * tap + Math.sin(t * .9 + f[2]) * 1.4) * G, (my * .85 + cy + Math.sin(t * .7 + f[3]) * 2) * G, (cz + Math.sin(t * .6 + f[0]) * 1.5) * G, 'YXZ'); ojos.forEach(o => o.rotation.set(lim(mx * .15, -10, 10) * G, lim(my * .2, -14, 14) * G, 0));
    let par = 0; for (const p of parp) { const q = t - p; if (q > 0 && q < .3) par = Math.max(par, Math.sin(Math.PI * q / .3)); } const lid = Math.max(datos.parpado ?? .10, par, datos.ojos_cerrados ? 1 : 0); tapas.forEach(l => { l.rotation.x = -1.35 + lid * 2.45; });
    // Patas de delante, sentado: apoyadas, o sobre los ojos.
    if (pose === 'sentado') { cab.updateMatrix(); brazos.forEach((b, i) => {
      const w = tp > .5 && tp < 1 ? (i ? tp - (1 - tp) * .9 : 1) : tap, sube = suave(Math.min(1, w * 1.05)), P = b.mano.clone().lerp(new T.Vector3(b.s * .030, .013 - (1 - w) * .02, .098).applyMatrix4(cab.matrix), sube); P.z += Math.sin(Math.PI * sube) * .03; const S = b.h.position, u = P.clone().sub(S), D = lim(u.length(), .03, b.L1 + b.L2 - .0005); u.normalize(); const hint = new T.Vector3(b.s * .55, -.5, .55 + (1 - sube) * .3).addScaledVector(u, -hint0(b.s, sube).dot(u)).normalize(), co = lim((b.L1 ** 2 + D * D - b.L2 ** 2) / (2 * b.L1 * D), -1, 1), E = sube < .001 ? b.codo.clone() : S.clone().addScaledVector(u, b.L1 * co).addScaledVector(hint, b.L1 * Math.sqrt(1 - co * co));
      une(b.h, new T.Vector3(b.d1.x * b.s, b.d1.y, b.d1.z), S.clone(), E); une(b.c, new T.Vector3(b.d2.x * b.s, b.d2.y, b.d2.z), E, sube < .001 ? b.mano : S.clone().addScaledVector(u, D)); }); }
  } };
}
const hint0 = (s, k) => new T.Vector3(s * .55, -.5, .55 + (1 - k) * .3);
// Pelo corto: capas que se separan de la piel y dejan ver solo las hebras.
function pelaje(m, k, uni) {
  if (k) { m.alphaTest = .5; m.side = T.FrontSide; }
  m.onBeforeCompile = s => {
    s.uniforms.t = uni.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPelo;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvPelo = position; transformed += normal * ${(k * .0062).toFixed(5)} + vec3(0., ${(-k * k * .0030).toFixed(5)}, ${(-k * k * .0022).toFixed(5)});`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPelo; float hp(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 c = vPelo * 620.; vec3 e = floor(c); float h = hp(e), r = length(fract(c) - .5 - (vec3(hp(e + 3.1), hp(e + 7.7), hp(e + 1.3)) - .5) * .5); ${k ? `if (h < ${(k * .92).toFixed(3)} || r > ${(.78 - .50 * k).toFixed(3)}) discard;` : ''} diffuseColor.rgb *= ${(.62 + .55 * k).toFixed(3)} + .25 * h; }`);
  };
}
