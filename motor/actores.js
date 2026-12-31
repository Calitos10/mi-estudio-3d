// Personajes: carga el modelo animable y calcula su cara y su cabeza en cada instante.
import * as T from 'three';
import { clave, lim, mezclaV as mv, suave } from './util3d.js';
const G = Math.PI / 180, RITMO = 60;
// Qué hace la cara con cada emoción (a fuerza 1).
export const EMOCIONES = {
  neutro: {}, dormido: { parpado: .78, cejas: -.1, pena: .15, sonrisa: -.1, abre: .06 }, calma: { parpado: .10, sonrisa: .15 }, cansancio: { parpado: .24, cejas: -.12, pena: .3, sonrisa: -.15 },
  miedo: { parpado: -.17, cejas: .55, pena: .95, sonrisa: -.45, ancho: .25, abre: .07 }, sorpresa: { parpado: -.2, cejas: 1, pena: .2, abre: .2 },
  tristeza: { parpado: .14, cejas: -.05, pena: 1, sonrisa: -.6 }, enfado: { parpado: .10, cejas: -.55, pena: -.7, sonrisa: -.45 }, risa: { parpado: .16, cejas: .35, sonrisa: 1, ancho: .45, abre: .25 }, alegria: { parpado: .08, cejas: .3, sonrisa: 1, ancho: .3 }, sospecha: { parpado: .2, cejas: -.25, pena: -.3, sonrisa: -.2 },
  ido: { parpado: .44, cejas: .22, pena: .18, sonrisa: .12, abre: .05 }, embobado: { parpado: -.18, cejas: .85, pena: .25, sonrisa: .55, abre: .16 }, boquiabierto: { parpado: -.22, cejas: 1.1, pena: .15, abre: .62 }, galan: { parpado: .26, cejas: .30, sonrisa: .75, ancho: .15 }, aguanta: { parpado: .22, cejas: .55, pena: .2, sonrisa: .95, ancho: -.35 }, emocion: { parpado: .02, cejas: .45, pena: 1, sonrisa: .35 }, valiente: { parpado: .10, cejas: -.45, pena: -.35, sonrisa: .25 }
};
const ACCESORIOS = { // x, y, z, radio, color, estirado
  glaseado: [[.030, -.052, .088, .0085, '#f26d9b', 1.5, .8], [.041, -.057, .083, .0055, '#f26d9b', 1.2, .9], [-.026, -.082, .089, .008, '#f26d9b', 1.4, .7], [-.034, -.078, .087, .005, '#f26d9b'], [.012, -.094, .092, .006, '#f26d9b', .8, 1.4], [.022, -.088, .093, .002, '#ffd23a', 1.8, .7], [-.022, -.060, .093, .002, '#4db6e8', .7, 1.8], [.046, -.076, .078, .002, '#ffffff', 1.6, .8]]
};
export async function crearActor(d, datos, semilla) {
  const bin = await (await fetch(`/biblioteca/personajes/${datos.modelo}/${d.modelo}`)).arrayBuffer();
  const raiz = new T.Group(), H = d.huesos, B = Object.fromEntries(H.orden.map(n => [n, new T.Bone()])), cabeza = new T.Group(), mallas = [], ojos = [], uni = { t: { value: 0 } }, manos = { I: [], D: [] }, mantas = [];
  const V3 = a => new T.Vector3(...a), pon = (n, padre, p) => { padre.add(B[n]); B[n].position.copy(p); }, resta = (a, b) => V3(a).sub(V3(b));
  pon('cadera', raiz, V3(H.cadera)); pon('columna', B.cadera, resta(H.columna, H.cadera)); pon('cuello', B.columna, resta(H.cuello, H.columna)); B.cuello.add(cabeza); cabeza.position.fromArray(H.cuello).negate();
  for (const [L, x] of [['I', 1], ['D', -1]]) {
    pon('brazo' + L, B.columna, resta([x * H.hombro[0], H.hombro[1], H.hombro[2]], H.columna)); B['brazo' + L].rotation.z = x * H.abre; pon('codo' + L, B['brazo' + L], new T.Vector3(0, -H.brazo[0], 0)); pon('muneca' + L, B['codo' + L], new T.Vector3(0, -H.brazo[1], 0));
    pon('muslo' + L, B.cadera, new T.Vector3(x * H.muslo[0], 0, 0)); pon('rodilla' + L, B['muslo' + L], new T.Vector3(0, -H.pierna[0], 0)); pon('pie' + L, B['rodilla' + L], new T.Vector3(0, -H.pierna[1], 0));
  }
  const tronco = new T.Group(); B.columna.add(tronco); tronco.position.fromArray(H.columna).negate(); raiz.updateMatrixWorld(true);
  const brillos = []; if (d.retrato) for (const dk of [[.17, .22, .9], [-.20, -.14, .9]]) for (const c of d.ojos) { const k = new T.Vector3(...dk).normalize().multiplyScalar(d.radio_ojo ?? .0184), o = new T.Mesh(new T.SphereGeometry(.0024, 12, 8), new T.MeshBasicMaterial({ color: '#fff6ea' })); o.position.fromArray(c).add(k); o.scale.z = .35; o.castShadow = false; cabeza.add(o); brillos.push(o); } // punto de luz en los ojos
  const esqueleto = new T.Skeleton(H.orden.map(n => B[n])), cuello = B.cuello;
  for (const p of d.partes) {
    const g = new T.BufferGeometry(), n = p.n; g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, p.pos, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bin, p.nor, n * 3), x => x / 127), 3));
    g.setAttribute('color', new T.BufferAttribute(Float32Array.from(new Uint8Array(bin, p.col, n * 3), x => (x / 255) ** 2), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(bin, p.ind, p.i), 1));
    const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: p.rug, sheen: p.velo ? p.velo * .35 : (p.piel ? .15 : 0), sheenRoughness: .5, sheenColor: p.piel ? '#ff8a60' : '#ffffff', clearcoat: p.barniz ?? 0, clearcoatRoughness: .05 });
    if (datos.oscuro) { const k = 1 - datos.oscuro; m.color.setScalar(k); m.sheen *= k; m.envMapIntensity = k; m.clearcoat *= k; m.specularIntensity = k; } if (p.piel) piel(m); if (p.punto) punto(m, p.punto);
    if (d.retrato && (p.nombre === 'pelo' || p.nombre === 'cejas')) { m.specularIntensity = .55; m.envMapIntensity = .6; }
    if (p.brilla) brillante(m, p.rug < .36); if (p.nombre === 'pelo' && datos.viento) ondea(m, uni, datos.viento, -.03, -.17); if (p.nombre === 'falda' && datos.viento) ondea(m, uni, datos.viento * .7, H.cadera[1] + .06, H.cadera[1] - .24);
    if (p.nombre === 'ojo' && datos.ojos_rojos) rojos(m, datos.ojos_rojos);
    if (p.nombre === 'dientes' || p.nombre === 'lengua') { m.color.multiply(d.retrato && p.nombre === 'dientes' ? new T.Color(.95, .84, .74) : new T.Color(.30, .15, .10)); m.envMapIntensity = .25; m.specularIntensity = .35; } // dentro de la boca hay sombra: ninguna luz la atraviesa
    if (p.nombre === 'camisa') { const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < -.17) { q.setX(i, Math.max(-.085, Math.min(.085, q.getX(i)))); q.setZ(i, Math.max(-.045, q.getZ(i))); } } // que no asome por las axilas de la chaqueta
    if (p.hueso === 'muneca') { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > -.004) { const k = suave((y + .004) / .03); q.setXYZ(i, q.getX(i) * (1 - .55 * k), -.004 + (y + .004) * .45, q.getZ(i) * (1 - .55 * k)); } } } // el arranque de la mano no asoma por el puño al doblarla
    if (p.nombre === 'zapato' && datos.calcetines) { for (const L of ['I', 'D']) B['pie' + L].add(calcetin(datos.calcetines, d.tobillo)); continue; }
    if (p.defs.length) {
      g.morphTargetsRelative = true;
      g.morphAttributes.position = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int16Array(bin, q.pos, n * 3), x => x * q.escala), 3));
      g.morphAttributes.normal = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int8Array(bin, q.nor, n * 3), x => x / 63), 3));
    }
    const nueva = X => { const o = new X(g, m); o.castShadow = !p.barniz; o.receiveShadow = true; o.frustumCulled = false; return o; };
    if (p.hueso === 'ojo') { for (const c of d.ojos) { const o = nueva(T.Mesh); o.position.fromArray(c); cabeza.add(o); ojos.push(o); } continue; }
    if (p.hueso === 'muneca') { for (const L of ['I', 'D']) { const o = nueva(T.Mesh); if (L === 'D') o.scale.x = -1; o.name = p.nombre.split('-')[1]; B['muneca' + L].add(o); manos[L].push(o); } continue; }
    if (p.hueso === 'pie') { for (const L of ['I', 'D']) B['pie' + L].add(nueva(T.Mesh)); continue; }
    if (p.hueso === 'cadera') { const o = nueva(T.Mesh); o.visible = !!datos.sentado && datos.sentado.manta !== false; B.cadera.add(o); mantas.push(o); continue; }
    let o;
    if (p.hueso === 'cuello' || p.hueso === 'piel') { // piel del cuello y ropa: cada punto se reparte entre varios huesos
      let si, sw;
      if (p.hue != null) { si = Uint16Array.from(new Uint8Array(bin, p.hue, n * 4)); sw = Float32Array.from(new Uint8Array(bin, p.pes, n * 4), x => x / 255); }
      else { const pos = g.attributes.position; si = new Uint16Array(n * 4); sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = suave((pos.getY(i) + .135) / .055); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; } }
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); o = nueva(T.SkinnedMesh); raiz.add(o); o.updateMatrixWorld(true); o.bind(esqueleto);
    } else { o = nueva(T.Mesh); (p.hueso === 'cabeza' ? cabeza : tronco).add(o); }
    if (p.defs.length) mallas.push({ o, i: Object.fromEntries(p.defs.map((q, i) => [q.nombre, i])) });
  }
  const tieneGafas = d.partes.some(p => p.nombre === 'gafas'), lentes = tieneGafas || datos.accesorios?.includes('gafas-sol') ? ponGafas(cabeza, tieneGafas, datos) : null, lagrima = datos.lagrima ? ponLagrima(cabeza, d, bin, uni) : null;
  for (const n of datos.accesorios ?? []) for (const [x, y, z, r, c, sx = 1, sy = 1] of ACCESORIOS[n] ?? []) { // adornos pegados a la cara
    const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .6 * (1 - (datos.oscuro ?? 0)) })); o.material.color.multiplyScalar(1 - (datos.oscuro ?? 0)); o.position.set(x, y, z); o.scale.set(sx, sy, .38); o.castShadow = true; cabeza.add(o);
  }
  // Dónde está el cuerpo y dónde pisa cada pie en el instante t. Cada desplazamiento se reparte en pasos.
  const altura = datos.sentado ? datos.sentado.asiento + .10 - H.cadera[1] : (datos.altura ?? d.altura) - (datos.pasos ? .016 : .002);
  const andar = t => {
    let x = datos.pos[0], z = datos.pos[1], y = (datos.giro ?? 0) * G, bote = 0; const pies = [0, 1].map(() => ({ x, z, y, alto: 0, cab: 0 }));
    for (const q of datos.pasos ?? []) {
      if (t < q.t) break; const lin = lim((t - q.t) / q.dura, 0, 1), [bx, bz] = q.a ?? [x, z], by = q.giro != null ? q.giro * G : y, D = Math.hypot(bx - x, bz - z), n = Math.max(q.a ? 2 : 1, Math.ceil(D / (datos.zancada ?? .40))), s = (q.lineal ? lin : suave(lin)) * n;
      const g = [0, .5].map(r => { const f = Math.max(0, s - r), k = Math.floor(f), u = lim((f - k) * 2, 0, 1); return [Math.min(n, k + suave(u)), f > 0 && f < n ? Math.sin(Math.PI * u) : 0]; });
      g.forEach(([p, a], i) => { const u = p / n; pies[i] = { x: x + (bx - x) * u, z: z + (bz - z) * u, y: y + (by - y) * u, alto: a * Math.min(.075, .025 + D * .06) * (datos.brio ?? 1), cab: a }; });
      const u = s / n; bote = -.014 * Math.sin(Math.PI * 2 * s) ** 2 * Math.min(1, D) * (datos.brio ?? 1); x += (bx - x) * u; z += (bz - z) * u; y += (by - y) * u; if (u < 1) break;
    }
    return { x, z, y, bote, pies };
  };
  const q1 = new T.Quaternion(), m1 = new T.Matrix4(), mundo = o => o.getWorldPosition(new T.Vector3());
  const orienta = (o, X, Y) => { const x = X.clone().addScaledVector(Y, -X.dot(Y)).normalize(); return new T.Quaternion().setFromRotationMatrix(m1.makeBasis(x, Y, new T.Vector3().crossVectors(x, Y))); };
  const fija = (o, q) => { o.parent.getWorldQuaternion(q1).invert(); o.quaternion.copy(q1.multiply(q)); o.updateWorldMatrix(false, false); };
  // Dobla un miembro de dos tramos para que su punta llegue al destino. "hacia" indica dónde queda el codo o la rodilla.
  const alcanza = (a, b, c, l1, l2, meta, hacia, pierna) => {
    const P = mundo(a), u = meta.clone().sub(P), D = lim(u.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .9985); u.normalize(); const q = hacia.clone().addScaledVector(u, -hacia.dot(u)).normalize(), co = lim((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1);
    const e = u.clone().multiplyScalar(co).addScaledVector(q, Math.sqrt(1 - co * co)), f = P.clone().addScaledVector(u, D).sub(P.clone().addScaledVector(e, l1)).normalize(), X = pierna ? new T.Vector3().crossVectors(q, u) : new T.Vector3().crossVectors(u, q);
    fija(a, orienta(a, X, e.clone().negate())); fija(b, orienta(b, X, f.clone().negate())); c.updateWorldMatrix(true, false);
  };
  let z = semilla >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const f = Array.from({ length: 8 }, () => azar() * 6.283), parpadeos = [], saltos = [[0, 0, 0]];
  for (let t = .5 + azar() * 1.5; t < 120; t += azar() < .15 ? .32 : 1.7 + azar() * 2.8) parpadeos.push(t);
  for (let t = .4; t < 120; t += .5 + azar() * 1.3) saltos.push([t, (azar() - .5) * 3.2, (azar() - .5) * 1.8]);

  const mz = (a, b, u) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, (a[k] ?? 0) * (1 - u) + (b[k] ?? 0) * u]));
  const mc = (a, b, u) => Object.fromEntries(Object.keys(b).map(k => [k, Array.isArray(b[k]) ? mv(a[k] ?? b[k], b[k], u) : (a[k] ?? b[k]) + (b[k] - (a[k] ?? b[k])) * u])), marco = new T.Group(), mk = datos.marco; marco.add(raiz);
  const pisadas = [new T.Vector3(), new T.Vector3()];
  const animar = (t, camaraMundo) => {
    uni.t.value = t; const camara = camaraMundo.clone(); marco.position.set(0, 0, 0); marco.scale.setScalar(1); if (mk) camara.sub(V3(mk.pos)).divideScalar(mk.escala); const local = p => mk ? p.sub(V3(mk.pos)).divideScalar(mk.escala) : p;
    raiz.visible = !(t >= datos.hasta) && (!datos.ver || datos.ver.some(([a, b]) => t >= a && t < b)); if (!raiz.visible) { pisadas.forEach(p => p.set(0, 0, 0)); return; }
    const e = clave(datos.emociones, t, .35, k => Object.fromEntries(Object.entries(EMOCIONES[k.emocion]).map(([n, x]) => [n, x * (k.fuerza ?? 1)])), mz) ?? {};
    let abre = 0, redondo = 0, ancho = 0, cierra = 0, voz = 0;
    for (const h of datos.habla ?? []) { const x = (t - h.inicio) * RITMO, i = Math.floor(x), u = x - i; if (i < 0 || i >= h.abre.length - 1) continue; const l = k => h[k][i] * (1 - u) + h[k][i + 1] * u; abre = l('abre'); redondo = l('redondo'); ancho = l('ancho'); cierra = l('cierra'); voz = l('fuerza'); }
    let masca = 0; for (const q of datos.mastica ?? []) if (t >= q.t && t < q.t + q.dura) masca = .5 - .5 * Math.cos((t - q.t) * 13.5);
    // Cabeza: posturas del guion, más un vaivén pequeño y acentos al hablar.
    const [cx, cy, cz] = clave(datos.cabeza, t, .6, k => k.giro, mv) ?? [0, 0, 0], ola = (a, b, i) => Math.sin(t * a + f[i]) * .6 + Math.sin(t * b + f[i + 1]) * .4, nervio = datos.temblor ?? 0;
    cuello.rotation.set((cx + ola(.9, 2.1, 0) * .9 - voz * 1.8 + Math.sin(t * 31 + f[6]) * nervio * .25) * G, (cy + ola(.7, 1.7, 2) * 1.3 + Math.sin(t * 27 + f[7]) * nervio * .3) * G, (cz + ola(.6, 1.3, 4) * .9 + voz * .6) * G, 'YXZ');
    const cu = datos.cuerpo ? clave(datos.cuerpo, t, .8, ({ t, dura, cae, ...k }) => k, mc) : null, sit = cu ? { ancho: cu.brazos[0], brazos: cu.brazos[1] - .035, alcance: cu.brazos[2] } : datos.sentado, res = Math.sin(t * (1.7 + nervio) + f[5]), an = cu ? { x: cu.cadera[0], z: cu.cadera[2], y: cu.giro[1] * G, bote: 0, pies: [0, 1].map(() => ({ x: 0, z: 0, y: cu.giro[1] * G, alto: 0, cab: 0 })) } : andar(t), [ix, iy, iz] = clave(datos.tronco, t, .8, k => k.giro, mv) ?? [0, 0, 0], giroR = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), an.y);
    raiz.position.set(an.x, altura + an.bote + res * .0012, an.z); raiz.rotation.y = an.y; B.columna.rotation.set((ix + (sit && !cu ? -7 : 0) + res * .35) * G, iy * G, (iz + ola(.45, .8, 3) * .35) * G); if (sit && !cu) cuello.rotation.x += 6 * G;
    if (cu) { // postura libre: la cadera manda, y la cabeza se mantiene derecha aunque el tronco esté tumbado
      raiz.rotation.set(cu.giro[0] * G, cu.giro[1] * G, cu.giro[2] * G, 'YXZ'); raiz.position.fromArray(cu.cadera).sub(V3(H.cadera).applyQuaternion(raiz.quaternion)); raiz.position.y += res * .0012; if (cu.tronco) { B.columna.rotation.x += cu.tronco[0] * G; B.columna.rotation.y += cu.tronco[1] * G; B.columna.rotation.z += cu.tronco[2] * G; }
      raiz.updateMatrixWorld(true); const libre = cuello.quaternion.clone(), firme = B.columna.getWorldQuaternion(new T.Quaternion()).invert().multiply(giroR).multiply(libre); cuello.quaternion.copy(libre).slerp(firme, cu.firme ?? .85);
    }
    raiz.updateMatrixWorld(true); const deCuerpo = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(giroR).add(new T.Vector3(an.x, 0, an.z)), dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(giroR);
    const rec = cu?.gatea > .02 ? Math.hypot(cu.cadera[0] - datos.cuerpo[0].cadera[0], cu.cadera[2] - datos.cuerpo[0].cadera[2]) : 0, gat = o => { const c = ((rec / .40 + o) % 1 + 1) % 1; return c < .6 ? [.12 - .24 * c / .6, 0] : [-.12 + .24 * suave((c - .6) / .4), Math.sin(Math.PI * (c - .6) / .4) * .055]; }; // a gatas: lo apoyado no resbala
    ['I', 'D'].forEach((L, i) => {
      const x = i ? -1 : 1, p = an.pies[i], gp = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.y + x * 6 * G);
      const gm = cu?.gatea ? gat(i * .5).map(v => v * cu.gatea) : [0, 0], gp2 = cu?.gatea ? gat(.5 - i * .5).map(v => v * cu.gatea) : [0, 0], pc = cu && (i ? cu.der : cu.izq);
      const pie = cu ? deCuerpo(pc[0], pc[1] + gp2[1] * .4, pc[2] + gp2[0]) : sit ? deCuerpo(x * .13, d.tobillo + (sit.pie ?? 0), sit.avance ?? .46) : new T.Vector3(x * (H.muslo[0] + .022), d.tobillo + p.alto, H.cadera[2] - .01).applyQuaternion(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.y)).add(new T.Vector3(p.x, 0, p.z));
      alcanza(B['muslo' + L], B['rodilla' + L], B['pie' + L], H.pierna[0], H.pierna[1], pie, cu ? dir(x * cu.rodilla[0], cu.rodilla[1], cu.rodilla[2]) : dir(x * .12, 0, 1), true); fija(B['pie' + L], gp.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), cu ? cu.punta * G : p.cab * .28 * (datos.brio ?? 1)))); pisadas[i].set(pie.x, pie.z, sit ? 0 : Math.max(0, 1 - p.alto * 9));
      // Brazos: en reposo cuelgan junto al cuerpo (o descansan en el sillón); el guion puede llevar cada mano a un punto.
      const h = B['brazo' + L], tr = q => orienta(null, new T.Vector3(...q.palma).multiplyScalar(-x).normalize(), new T.Vector3(...q.dedos).normalize().negate()), vai = Math.sin(t * .8 + f[i + 1]) * .006, balanceo = (an.pies[1 - i].cab - p.cab) * .05 * (datos.brio ? datos.brio * 1.9 : 1);
      const reposo = sit ? deCuerpo(x * sit.ancho, sit.brazos + .035 + gm[1], (sit.alcance ?? .20) + gm[0]) : mundo(h).add(dir(x * .045, -(H.brazo[0] + H.brazo[1]) * .955, .075 + vai + balanceo)); const k0Local = !!datos.manos?.some(k => k.local); let meta = reposo, w = 0, q = null, forma = 'relajada';
      if (sit) { w = 1; q = cu ? tr({ dedos: dir(-x * cu.dedos[0], cu.dedos[1], cu.dedos[2]).toArray(), palma: dir(-x * cu.palma[0], cu.palma[1], cu.palma[2]).toArray() }) : tr({ dedos: dir(-x * .12, -.16, 1).toArray(), palma: [0, -1, 0] }); }
      for (const k of datos.manos ?? []) { if (k.lado !== (i ? 'der' : 'izq') || t < k.t) continue; const u = suave((t - k.t) / (k.dura ?? .6)), nw = k.en ? 1 : 0; const des = k.en ? k.local ? deCuerpo(...k.en) : local(V3(k.en)) : reposo; meta = meta.clone().lerp(des, u); if (k.en) { const n = tr(k.local ? { dedos: dir(...k.dedos).toArray(), palma: dir(...k.palma).toArray() } : k); q = w > 0 ? q.clone().slerp(n, u) : n; } w += ((k.en || !sit ? nw : 1) - w) * u; if (u > .45) forma = k.en ? k.forma ?? 'relajada' : 'relajada'; }
      alcanza(h, B['codo' + L], B['muneca' + L], H.brazo[0], H.brazo[1], meta, dir(x * (sit ? .55 : .5 - .2 * w), sit ? -.75 : -.35 - .75 * w, -1 + .5 * w)); const mu = B['muneca' + L]; mu.quaternion.identity(); if (w > 0) { mu.updateWorldMatrix(false, false); const libre = mu.getWorldQuaternion(new T.Quaternion()); fija(mu, libre.slerp(q, w)); const an2 = 2 * Math.acos(Math.min(1, Math.abs(mu.quaternion.w))), tope = 58 * G; if ((cu || k0Local) && an2 > tope) { mu.quaternion.slerp(new T.Quaternion(), 1 - tope / an2); mu.updateWorldMatrix(false, false); } } // la muñeca no se parte
      for (const o of manos[L]) o.visible = o.name === forma;
    }); raiz.updateMatrixWorld(true);
    // Mirada: a la cámara, a un punto o a un ángulo. Los ojos llegan antes que la cabeza y dan saltitos.
    const mira = clave(datos.mira, t, .09, k => { const p = k.a === 'camara' ? camara.clone() : Array.isArray(k.a) && k.a.length === 3 ? local(new T.Vector3(...k.a)) : null; if (!p) return k.a; cabeza.worldToLocal(p).sub(new T.Vector3(0, d.ojos[0][1], d.ojos[0][2])); return [Math.atan2(p.x, p.z) / G, Math.atan2(p.y, Math.hypot(p.x, p.z)) / G]; }, mv) ?? [0, 0];
    let s = saltos[0]; for (const q of saltos) if (q[0] <= t) s = q; else break;
    ojos.forEach((o, i) => o.rotation.set(-lim(mira[1] + s[2], -16, 16) * G, (lim(mira[0] + s[1], -27, 27) + (i ? -1 : 1) * 1.2) * G, 0, 'YXZ'));
    let par = 0; for (const p of parpadeos) { const q = t - p; if (q > 0 && q < .24) par = Math.max(par, q < .075 ? suave(q / .075) : 1 - suave((q - .095) / .145)); }
    const pp = lim(d.reposo.parpado + (e.parpado ?? 0) - lim(mira[1], -16, 16) * .008, -.25, .8), cl = pp + (1 - pp) * par, ab = lim(abre * .82 + (e.abre ?? 0) * (1 - cierra), 0, 1);
    const w = { mandibula: ab, cerrar: lim(1 - suave(ab / .30) * (1 - cierra), 0, 1), redondo: redondo * .85, ancho: ancho * .55 + (e.ancho ?? 0) * (1 - redondo), sonrisa: e.sonrisa ?? 0, cejas: (e.cejas ?? 0) + voz * .16, pena: e.pena ?? 0, parpado50: cl < .5 ? 2 * cl : 2 - 2 * cl, parpado100: cl < .5 ? 0 : 2 * cl - 1 };
    const be = Array.isArray(datos.brillo_ojos) ? clave(datos.brillo_ojos, t, .5, k => [k.cuanto], mv)[0] : datos.brillo_ojos ?? 1; brillos.forEach((o, i) => { o.visible = cl < .5 && (i < 2 || be > 1.05); const e = i < 2 ? be * (1 + .10 * (be - 1) * Math.sin(t * 9 + i)) : Math.max(0, be - 1) * (.75 + .15 * Math.sin(t * 7 + i)); o.scale.set(e, e, .35 * Math.min(e, 1.4)); }); lentes?.(t); lagrima?.(t, datos.lagrima); if (masca) { w.mandibula = Math.max(w.mandibula, .20 * masca); w.cerrar = Math.max(w.cerrar, .9); w.redondo = Math.max(w.redondo, .35 * masca); }
    for (const { o, i } of mallas) for (const [k, j] of Object.entries(i)) o.morphTargetInfluences[j] = w[k];
    if (mk) { marco.position.fromArray(mk.pos); marco.scale.setScalar(mk.escala); marco.updateMatrixWorld(true); pisadas.forEach(p => p.set(0, 0, 0)); } // figura diminuta: se anima a tamaño normal y se encoge al final
  };
  return { raiz: marco, animar, pisadas, cabeza, huesos: B };
}
// Cristales de las gafas: se empañan, o se vuelven oscuros. Quien no lleva gafas estrena unas de sol.
function ponGafas(cabeza, propias, datos) {
  const sol = datos.accesorios?.includes('gafas-sol'), negro = new T.MeshPhysicalMaterial({ color: '#07080b', roughness: .06, clearcoat: 1, clearcoatRoughness: .03, side: T.DoubleSide }), u = { v: { value: 0 }, t: { value: 0 } }, curva = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 3.5 * p.getX(i) ** 2); g.computeVertexNormals(); return g; };
  const vaho = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float v, t; varying vec2 q; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float r = length(q - .5) * 2., m = n(q * 7. + t * .15) * .6 + n(q * 19.) * .4, a = smoothstep(1. - v * 1.35, 1.35 - v * 1.35, r * .75 + m * .35) * .90; float luz = .80 + .25 * (1. - q.y) * .4 + .14 * smoothstep(.09, .0, abs(q.x + q.y * .6 - .95)); vec2 g = q * vec2(26., 22.); float gota = smoothstep(.30, .16, length(fract(g) - .5)) * step(.72, h(floor(g))); gl_FragColor = vec4(vec3(.93, .87, .80) * luz * (1. - .18 * gota * v), clamp(a * smoothstep(0., .12, v), 0., .93) + .05 * smoothstep(.05, .0, abs(q.x + q.y * .5 - .85))); }` });
  for (const s of [1, -1]) {
    if (propias) { const g = curva2(new T.CircleGeometry(.0280, 40), s * .0325), o = new T.Mesh(g, sol ? negro : vaho); o.position.set(s * .0325, .0048, .0842); o.renderOrder = 5; o.castShadow = false; cabeza.add(o); continue; }
    if (!sol) continue; const f = new T.Shape(), w = .0305, h = .0225; f.moveTo(-w * .86, h * .72); f.quadraticCurveTo(0, h * 1.12, w * .95, h); f.quadraticCurveTo(w * 1.12, h * .9, w, h * .2); f.quadraticCurveTo(w * .86, -h * 1.05, w * .1, -h * 1.05); f.quadraticCurveTo(-w * .75, -h, -w * .86, h * .72);
    const g = new T.ExtrudeGeometry(f, { depth: .0022, bevelEnabled: true, bevelSize: .0022, bevelThickness: .0012, bevelSegments: 3, curveSegments: 20 }); if (s < 0) { g.scale(-1, 1, 1); const ix = g.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); } } const o = new T.Mesh(curva2(g, s * .0335), negro); o.position.set(s * .0335, .0055, .0850); o.castShadow = true; cabeza.add(o);
    const pata = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.062, .017, .073], [.0745, .016, .055], [.080, .013, .010], [.079, .004, -.022]].map(([x, y, z]) => new T.Vector3(x * s, y, z))), 20, .0024, 8), negro); cabeza.add(pata);
  }
  if (sol && !propias) cabeza.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.009, .014, .0855], [0, .0165, .0875], [.009, .014, .0855]].map(a => new T.Vector3(...a))), 10, .0026, 8), negro));
  return t => { u.t.value = t; u.v.value = clave(datos.vaho, t, .8, k => [k.cuanto], mv)?.[0] ?? 0; };
}
const curva2 = (g, x0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 3.2 * ((p.getX(i) + x0) ** 2 - x0 * x0 * 0)); g.computeVertexNormals(); return g; };
// Una lágrima que nace en el ojo y baja por la mejilla, pegada a la piel. datos: { t, dura, lado }
function ponLagrima(cabeza, d, bin) {
  const p = d.partes.find(q => q.nombre === 'piel'), v = new Float32Array(bin, p.pos, p.n * 3), en = (x, y) => { let z = -1; for (let i = 0; i < v.length; i += 3) if (v[i + 2] > z && Math.abs(v[i] - x) < .003 && Math.abs(v[i + 1] - y) < .003) z = v[i + 2]; return z; };
  const s = -1, xs = u => s * (.040 + .006 * Math.sin(u * 2.4)), ys = u => -.012 - .052 * u, pts = Array.from({ length: 13 }, (_, i) => new T.Vector3(xs(i / 12), ys(i / 12), en(xs(i / 12), ys(i / 12)))), m = new T.MeshPhysicalMaterial({ color: '#dff0ff', roughness: .03, clearcoat: 1, transparent: true, opacity: .62, envMapIntensity: 2 }), gota = new T.Mesh(new T.SphereGeometry(.0046, 20, 16), m), g2 = new T.Mesh(new T.SphereGeometry(.0013, 8, 8), new T.MeshBasicMaterial({ color: '#ffffff' })), curva = new T.CatmullRomCurve3(pts), n = 24, rastro = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: .22, clearcoat: 1, depthWrite: false }));
  gota.scale.set(.9, 1.35, .6); g2.position.set(.0015, .0018, .0040); gota.add(g2); cabeza.add(gota, rastro); let ult = -1;
  return (t, q) => { const u = lim((t - q.t) / q.dura, 0, 1), k = suave(u) * .92; gota.visible = rastro.visible = t > q.t; if (!gota.visible) return; const c = curva.getPoint(k); gota.position.copy(c); gota.position.z += .0008; const e = suave((t - q.t) / .5); gota.scale.set(.9 * e, (1.15 + .5 * Math.sin(Math.PI * u)) * e, .6 * e); if (k > .03 && k !== ult) { ult = k; rastro.geometry.dispose(); rastro.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: n }, (_, i) => curva.getPoint(k * i / (n - 1)))), n, .0012, 6); } };
}
// Un pie en calcetín, con puntera y talón de otro color.
function calcetin(color, alto) {
  const c = new T.CatmullRomCurve3([[0, .075, -.004], [0, .02, -.004], [0, -alto + .050, -.012], [0, -alto + .036, .030], [0, -alto + .034, .085], [0, -alto + .031, .122]].map(a => new T.Vector3(...a))), n = 48, k = 24, p = [], q = [], ix = [], base = new T.Color(color), claro = new T.Color('#f3ead8'), f = c.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) { const u = i / n, P = c.getPointAt(u), r = (.034 + .003 * Math.sin(u * 9)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - .82) / .18) ** 2.4)) + .0004; for (let j = 0; j < k; j++) { const a = j / k * 6.2832, N = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)); P.clone().addScaledVector(N, r); p.push(P.x + N.x * r * 1.05, Math.max(-alto + .002, P.y + N.y * r), P.z + N.z * r); const w = u > .84 || Math.abs(u - .52) < .07 || (u > .03 && u < .08) || (u > .13 && u < .18) ? claro : base; q.push(w.r, w.g, w.b); if (i < n) { const A = i * k + j, B = i * k + (j + 1) % k; ix.push(A, B, A + k, B, B + k, A + k); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: .5, sheenColor: '#ffffff', side: T.DoubleSide })); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}
// Pelo y faldas al viento: se mueve más cuanto más lejos de la raíz. y0: donde empieza; y1: donde es máximo.
function ondea(m, uni, fuerza, y0, y1) {
  m.onBeforeCompile = encadena(m.onBeforeCompile, s => { s.uniforms.uT = uni.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float k = smoothstep(${y0.toFixed(3)}, ${y1.toFixed(3)}, position.y); k *= k * ${fuerza.toFixed(3)}; float a = uT * 3.1 + position.y * 16. + position.x * 7.; transformed += k * vec3(.030 * sin(a) + .012 * sin(a * 2.3 + 1.), .018 + .014 * sin(a * 1.4 + 2.), -.055 + .022 * sin(a * .9)); }`); });
}
const encadena = (a, b) => (s, r) => { a?.(s, r); b(s, r); };
// Ojos irritados: el blanco tira a rojo, más hacia los bordes.
function rojos(m, k) { m.onBeforeCompile = encadena(m.onBeforeCompile, s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ float b = smoothstep(.30, .55, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1., .50, .46), b * ${k.toFixed(2)}); }`); }); }
// Lentejuelas y tejido dorado: cada celda refleja la luz hacia un lado distinto y suelta destellos.
function brillante(m, dorado) {
  m.metalness = dorado ? .62 : .45; m.roughness = dorado ? .34 : .28; m.envMapIntensity = 1.5;
  const c = dorado ? 520 : 330, a = dorado ? .34 : .50;
  m.onBeforeCompile = encadena(m.onBeforeCompile, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLen;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLen = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLen; vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q = vLen * ${c.toFixed(1)}; q.x += .5 * mod(floor(q.y), 2.); vec3 e = h33(floor(q) + 40.) - .5; float lejos = 1. - smoothstep(.35, 1.2, length(fwidth(q))); normal = normalize(normal + e * ${a.toFixed(2)} * (.45 + .55 * lejos)); }`).replace('#include <opaque_fragment>', `{ vec3 q = vLen * ${c.toFixed(1)}; q.x += .5 * mod(floor(q.y), 2.); vec3 H = h33(floor(q) + 91.); vec3 V = normalize(vViewPosition); float d = pow(max(0., sin(dot(V, H * 34.) + H.x * 40.)), 40.) * step(${dorado ? '.90' : '.86'}, H.y); outgoingLight += diffuseColor.rgb * d * ${dorado ? '5.' : '7.'} + vec3(1., .92, .78) * d * ${dorado ? '.9' : '.35'}; }\n#include <opaque_fragment>`); });
}
// Tejido de punto: columnas de puntadas en V dibujadas en relieve. De lejos se desvanece para que no parpadee.
function punto(m, paso) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTela;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTela = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTela;
float tela(vec3 p) { float u = (abs(p.x) - abs(p.z + .03)) / ${paso.toFixed(5)}, a = abs(fract(u) - .5) * 2., v = p.y / ${(paso * .72).toFixed(5)} + a * .9; float h = sin(3.14159 * fract(v)); return h * .6 * smoothstep(0., .25, a) * smoothstep(1., .8, a) + .4 * smoothstep(0., .3, a); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float telaLejos = 1. - smoothstep(.18, .5, length(fwidth(vTela)) / ${paso.toFixed(5)}); float telaH = tela(vTela); diffuseColor.rgb *= mix(1., .62 + .5 * telaH, telaLejos);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float e = ${(paso * .16).toFixed(6)} * telaLejos; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
  float hx = tela(vTela + dFdx(vTela)) - telaH, hy = tela(vTela + dFdy(vTela)) - telaH; normal = normalize(abs(det) * normal - sign(det) * e * (hx * r1 + hy * r2)); }`);
  };
}
// La luz se cuela un poco bajo la piel: la sombra empieza más tarde y con un borde rojizo.
function piel(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\n\tvec3 irradiance = dotNL * directLight.color;',
    'float crudoNL = dot( geometryNormal, directLight.direction ); float dotNL = saturate( crudoNL );\n\n\tvec3 irradiance = saturate( ( vec3( crudoNL ) + vec3( .34, .14, .09 ) ) / vec3( 1.34, 1.14, 1.09 ) ) * directLight.color;'))
    .replace('#include <opaque_fragment>', 'outgoingLight *= mix( .12, 1., smoothstep( .013, .035, vColor.g ) ); // el hueco de la boca va pintado oscuro: que tampoco brille\n#include <opaque_fragment>'); };
}
