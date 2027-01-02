// Personajes: carga el modelo animable y calcula su cara y su cabeza en cada instante.
import * as T from 'three';
const G = Math.PI / 180, RITMO = 60, lim = (x, a, b) => Math.min(b, Math.max(a, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
// Qué hace la cara con cada emoción (a fuerza 1).
export const EMOCIONES = {
  neutro: {}, durmiendo: { parpado: 1.4, cejas: -.1, pena: .12, abre: .03 }, entreabre: { parpado: .62, cejas: .25, pena: .5 }, murmura: { parpado: 1.4, cejas: .05, pena: .2, abre: .30 }, mueca: { sonrisa: 1.25, ancho: .9, abre: .42, cejas: -.2 }, dormido: { parpado: .78, cejas: -.1, pena: .15, sonrisa: -.1, abre: .06 }, calma: { parpado: .10, sonrisa: .15 }, cansancio: { parpado: .24, cejas: -.12, pena: .3, sonrisa: -.15 },
  miedo: { parpado: -.17, cejas: .55, pena: .95, sonrisa: -.45, ancho: .25, abre: .07 }, sorpresa: { parpado: -.2, cejas: 1, pena: .2, abre: .2 },
  tristeza: { parpado: .14, cejas: -.05, pena: 1, sonrisa: -.6 }, enfado: { parpado: .10, cejas: -.55, pena: -.7, sonrisa: -.45 }, alegria: { parpado: .08, cejas: .3, sonrisa: 1, ancho: .3 }, sospecha: { parpado: .2, cejas: -.25, pena: -.3, sonrisa: -.2 }
};
const ACCESORIOS = { // x, y, z, radio, color, estirado
  glaseado: [[.030, -.052, .088, .0085, '#f26d9b', 1.5, .8], [.041, -.057, .083, .0055, '#f26d9b', 1.2, .9], [-.026, -.082, .089, .008, '#f26d9b', 1.4, .7], [-.034, -.078, .087, .005, '#f26d9b'], [.012, -.094, .092, .006, '#f26d9b', .8, 1.4], [.022, -.088, .093, .002, '#ffd23a', 1.8, .7], [-.022, -.060, .093, .002, '#4db6e8', .7, 1.8], [.046, -.076, .078, .002, '#ffffff', 1.6, .8]]
};
export async function crearActor(d, datos, semilla) {
  const bin = await (await fetch(`/biblioteca/personajes/${datos.modelo}/${d.modelo}`)).arrayBuffer();
  const hondo = d.huesos.pecho != null, sale = { value: 0 }, deBoca = []; // capucha: la cara no existe hasta que "boca" la deja salir de la sombra, y solo de la nariz para abajo
  const raiz = new T.Group(), H = d.huesos, B = Object.fromEntries(H.orden.map(n => [n, new T.Bone()])), cabeza = new T.Group(), mallas = [], ojos = [], manos = { I: [], D: [] }, mantas = [];
  const V3 = a => new T.Vector3(...a), pon = (n, padre, p) => { padre.add(B[n]); B[n].position.copy(p); }, resta = (a, b) => V3(a).sub(V3(b));
  pon('cadera', raiz, V3(H.cadera)); pon('columna', B.cadera, resta(H.columna, H.cadera)); if (H.pecho) pon('pecho', B.columna, resta(H.pecho, H.columna)); const espalda = B.pecho ?? B.columna, HE = H.pecho ?? H.columna; pon('cuello', espalda, resta(H.cuello, HE)); /* con "pecho", la espalda se dobla en dos tramos */ B.cuello.add(cabeza); cabeza.position.fromArray(H.cuello).negate();
  for (const [L, x] of [['I', 1], ['D', -1]]) {
    pon('brazo' + L, espalda, resta([x * H.hombro[0], H.hombro[1], H.hombro[2]], HE)); B['brazo' + L].rotation.z = x * H.abre; pon('codo' + L, B['brazo' + L], new T.Vector3(0, -H.brazo[0], 0)); pon('muneca' + L, B['codo' + L], new T.Vector3(0, -H.brazo[1], 0));
    pon('muslo' + L, B.cadera, new T.Vector3(x * H.muslo[0], 0, 0)); pon('rodilla' + L, B['muslo' + L], new T.Vector3(0, -H.pierna[0], 0)); pon('pie' + L, B['rodilla' + L], new T.Vector3(0, -H.pierna[1], 0));
  }
  const tronco = new T.Group(); B.columna.add(tronco); tronco.position.fromArray(H.columna).negate(); raiz.updateMatrixWorld(true);
  const esqueleto = new T.Skeleton(H.orden.map(n => B[n])), cuello = B.cuello;
  for (const p of d.partes) {
    const g = new T.BufferGeometry(), n = p.n; g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, p.pos, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bin, p.nor, n * 3), x => x / 127), 3));
    g.setAttribute('color', new T.BufferAttribute(Float32Array.from(new Uint8Array(bin, p.col, n * 3), x => (x / 255) ** 2), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(bin, p.ind, p.i), 1));
    const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: p.rug, sheen: p.velo ? p.velo * .35 : (p.piel ? .15 : 0), sheenRoughness: .5, sheenColor: p.piel ? '#ff8a60' : '#ffffff', clearcoat: p.barniz ?? 0, clearcoatRoughness: .05 });
    if (datos.oscuro) { const k = 1 - datos.oscuro; m.color.setScalar(k); m.sheen *= k; m.envMapIntensity = k; m.clearcoat *= k; m.specularIntensity = k; } if (p.piel) piel(m, hondo && p.nombre === 'piel' ? sale : null); if (p.punto) punto(m, p.punto);
    if (p.nombre.startsWith('dientes') || p.nombre === 'lengua') { m.color.multiply(new T.Color(.30, .15, .10)); m.envMapIntensity = .25; m.specularIntensity = .35; } // dentro de la boca hay sombra: ninguna luz la atraviesa
    if (p.nombre === 'camisa') { const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < -.17) { q.setX(i, Math.max(-.085, Math.min(.085, q.getX(i)))); q.setZ(i, Math.max(-.045, q.getZ(i))); } } // que no asome por las axilas de la chaqueta
    if (p.defs.length) {
      g.morphTargetsRelative = true;
      g.morphAttributes.position = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int16Array(bin, q.pos, n * 3), x => x * q.escala), 3));
      g.morphAttributes.normal = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int8Array(bin, q.nor, n * 3), x => x / 63), 3));
    }
    const nueva = X => { const o = new X(g, m); o.castShadow = !p.barniz; o.receiveShadow = true; o.frustumCulled = false; o.userData.parte = p.nombre; if (hondo && (p.nombre === 'piel' || p.nombre.startsWith('dientes') || p.nombre === 'lengua')) deBoca.push(o); return o; };
    if (p.hueso === 'ojo') { if (hondo) continue; for (const c of d.ojos) { const o = nueva(T.Mesh); o.position.fromArray(c); cabeza.add(o); ojos.push(o); } continue; }
    if (p.hueso === 'muneca') { for (const L of ['I', 'D']) { const o = nueva(T.Mesh); if (L === 'D') o.scale.x = -1; o.name = p.nombre.split('-')[1]; B['muneca' + L].add(o); manos[L].push(o); } continue; }
    if (p.hueso === 'pie') { for (const L of ['I', 'D']) B['pie' + L].add(nueva(T.Mesh)); continue; }
    if (p.hueso === 'cadera') { const o = nueva(T.Mesh); o.visible = !!datos.sentado && datos.sentado.manta !== false; B.cadera.add(o); mantas.push(o); continue; }
    let o;
    if (p.hueso === 'cuello' || p.hueso === 'piel') { // piel del cuello y ropa: cada punto se reparte entre varios huesos
      let si, sw;
      if (p.hue != null) { si = Uint16Array.from(new Uint8Array(bin, p.hue, n * 4)); sw = Float32Array.from(new Uint8Array(bin, p.pes, n * 4), x => x / 255); }
      else { const pos = g.attributes.position; si = new Uint16Array(n * 4); sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = suave((pos.getY(i) + .135) / .055); si[i * 4] = H.orden.indexOf(H.pecho ? 'pecho' : 'columna'); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; } }
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); o = nueva(T.SkinnedMesh); raiz.add(o); o.updateMatrixWorld(true); o.bind(esqueleto);
    } else { o = nueva(T.Mesh); (p.hueso === 'cabeza' ? cabeza : tronco).add(o); }
    if (p.defs.length) mallas.push({ o, i: Object.fromEntries(p.defs.map((q, i) => [q.nombre, i])) });
  }
  for (const n of datos.accesorios ?? []) for (const [x, y, z, r, c, sx = 1, sy = 1] of ACCESORIOS[n]) { // adornos pegados a la cara
    const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .6 * (1 - (datos.oscuro ?? 0)) })); o.material.color.multiplyScalar(1 - (datos.oscuro ?? 0)); o.position.set(x, y, z); o.scale.set(sx, sy, .38); o.castShadow = true; cabeza.add(o);
  }
  if (hondo) { const o = new T.Mesh(new T.SphereGeometry(1, 32, 24), new T.MeshBasicMaterial({ color: '#000000', fog: false })); o.position.set(0, .002, -.022); o.scale.set(.088, .108, .088); cabeza.add(o); o.userData.negro = true; deBoca.negro = o; const n = new T.Mesh(o.geometry, o.material); n.position.set(0, -.085, -.034); n.scale.set(.070, .070, .066); cabeza.add(n); }
  // Dónde está el cuerpo y dónde pisa cada pie en el instante t. Cada desplazamiento se reparte en pasos.
  const sit = datos.sentado, altura = sit ? sit.asiento + .10 - H.cadera[1] : (datos.altura ?? d.altura) - (datos.pasos ? .016 : .002);
  const andar = t => {
    let x = datos.pos[0], z = datos.pos[1], y = (datos.giro ?? 0) * G, bote = 0; const pies = [0, 1].map(() => ({ x, z, y, alto: 0, cab: 0 }));
    for (const q of datos.pasos ?? []) {
      if (t < q.t) break; const [bx, bz] = q.a ?? [x, z], by = q.giro != null ? q.giro * G : y, D = Math.hypot(bx - x, bz - z), n = Math.max(q.a ? 2 : 1, Math.ceil(D / .40)), s = suave((t - q.t) / q.dura) * n;
      const g = [0, .5].map(r => { const f = Math.max(0, s - r), k = Math.floor(f), u = lim((f - k) * 2, 0, 1); return [Math.min(n, k + suave(u)), f > 0 && f < n ? Math.sin(Math.PI * u) : 0]; });
      g.forEach(([p, a], i) => { const u = p / n; pies[i] = { x: x + (bx - x) * u, z: z + (bz - z) * u, y: y + (by - y) * u, alto: a * Math.min(.075, .025 + D * .06), cab: a }; });
      const u = s / n; bote = -.014 * Math.sin(Math.PI * 2 * s) ** 2 * Math.min(1, D); x += (bx - x) * u; z += (bz - z) * u; y += (by - y) * u; if (u < 1) break;
    }
    return { x, z, y, bote, pies };
  };
  const marcha = datos.marcha && crearMarcha(datos.marcha, datos), cama = datos.acostado ? new T.Group() : null; if (cama) { cama.add(raiz); cama.matrixAutoUpdate = false; } if (datos.tapado != null) { const pl = [new T.Plane(new T.Vector3(0, 0, 1), -datos.tapado)]; raiz.traverse(o => { if (o.isMesh && ['ropa', 'pantalon', 'zapato', 'cordones'].includes(o.userData.parte) || o.userData?.parte?.startsWith('mano')) { o.material.clippingPlanes = pl; o.material.clipShadows = true; } }); } const quieto = 1 - (datos.quieto ?? 0);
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

  const clave = (lista, t, dur, valor, mezcla) => { // pasa de un valor a otro en "dur" segundos, desde el instante t de cada clave
    if (!lista?.length) return null; let v = valor(lista[0]); for (const k of lista.slice(1)) if (t >= k.t) v = mezcla(v, valor(k), suave((t - k.t) / (k.dura ?? dur))); return v; };
  const mz = (a, b, u) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, (a[k] ?? 0) * (1 - u) + (b[k] ?? 0) * u])), mv = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
  const pisadas = [new T.Vector3(), new T.Vector3()];
  const animar = (t, camara) => {
    if (cama) { cama.matrix.identity(); cama.updateMatrixWorld(true); } raiz.visible = !(t >= datos.hasta) && (!datos.ver || datos.ver.some(([a, b]) => t >= a && t < b)); if (!raiz.visible) { pisadas.forEach(p => p.set(0, 0, 0)); return; }
    if (datos.apaga) { const k = 1 - suave(lim((t - datos.apaga[0]) / (datos.apaga[1] - datos.apaga[0]), 0, 1)); raiz.traverse(o => { const m = o.material; if (!m?.isMeshPhysicalMaterial) return; const b = m.userData.base ??= { c: m.color.clone(), e: m.envMapIntensity, s: m.sheen, r: m.specularIntensity }; m.color.copy(b.c).multiplyScalar(k); m.envMapIntensity = b.e * k; m.sheen = b.s * k; m.specularIntensity = b.r * k; }); if (k < .004) { raiz.visible = false; return; } } // se lo traga la oscuridad
    const e = clave(datos.emociones, t, .35, k => Object.fromEntries(Object.entries(EMOCIONES[k.emocion]).map(([n, x]) => [n, x * (k.fuerza ?? 1)])), mz) ?? {};
    let abre = 0, redondo = 0, ancho = 0, cierra = 0, voz = 0;
    for (const h of datos.habla ?? []) { const x = (t - h.inicio) * RITMO, i = Math.floor(x), u = x - i; if (i < 0 || i >= h.abre.length - 1) continue; const l = k => h[k][i] * (1 - u) + h[k][i + 1] * u; abre = l('abre'); redondo = l('redondo'); ancho = l('ancho'); cierra = l('cierra'); voz = l('fuerza'); }
    let masca = 0; for (const q of datos.mastica ?? []) if (t >= q.t && t < q.t + q.dura) masca = .5 - .5 * Math.cos((t - q.t) * 13.5);
    // Cabeza: posturas del guion, más un vaivén pequeño y acentos al hablar.
    const [cx, cy, cz] = clave(datos.cabeza, t, .6, k => k.giro, mv) ?? [0, 0, 0], ola = (a, b, i) => Math.sin(t * a + f[i]) * .6 + Math.sin(t * b + f[i + 1]) * .4, nervio = datos.temblor ?? 0;
    cuello.rotation.set((cx + ola(.9, 2.1, 0) * .9 * quieto - voz * 1.8 + Math.sin(t * 31 + f[6]) * nervio * .25) * G, (cy + ola(.7, 1.7, 2) * 1.3 * quieto + Math.sin(t * 27 + f[7]) * nervio * .3) * G, (cz + ola(.6, 1.3, 4) * .9 * quieto + voz * .6) * G, 'YXZ');
    const res = Math.sin(t * (1.7 + nervio) + f[5]) * (datos.quieto ? .25 : 1), an = marcha ? marcha(t) : andar(t), [ix, iy, iz] = clave(datos.tronco, t, .8, k => k.giro, mv) ?? [0, 0, 0], giroR = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), an.y);
    raiz.position.set(an.x, altura + an.bote - (an.baja ?? 0) + res * .0012, an.z); raiz.rotation.y = an.y; B.columna.rotation.set((ix + (sit ? -7 : 0) + res * .35) * G, iy * G, (iz + ola(.45, .8, 3) * .35 * quieto) * G); if (B.pecho) { const p = clave(datos.pecho, t, .8, k => k.giro, mv) ?? [0, 0, 0]; B.pecho.rotation.set(p[0] * G, p[1] * G, p[2] * G, 'YXZ'); B.columna.rotation.order = 'YXZ'; } if (sit) cuello.rotation.x += 6 * G;
    raiz.updateMatrixWorld(true); const deCuerpo = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(giroR).add(new T.Vector3(an.x, 0, an.z)), dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(giroR);
    ['I', 'D'].forEach((L, i) => {
      const x = i ? -1 : 1, p = an.pies[i], gp = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.y + x * 6 * G);
      const pie = sit ? deCuerpo(x * .13, d.tobillo + (sit.pie ?? 0), sit.avance ?? .46) : new T.Vector3(x * (H.muslo[0] + .022), d.tobillo + p.alto, H.cadera[2] - .01).applyQuaternion(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.y)).add(new T.Vector3(p.x, 0, p.z));
      alcanza(B['muslo' + L], B['rodilla' + L], B['pie' + L], H.pierna[0], H.pierna[1], pie, dir(x * .12, 0, 1), true); fija(B['pie' + L], gp.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), p.cab * .28))); pisadas[i].set(pie.x, pie.z, sit ? 0 : Math.max(0, 1 - p.alto * 9));
      // Brazos: en reposo cuelgan junto al cuerpo (o descansan en el sillón); el guion puede llevar cada mano a un punto.
      const h = B['brazo' + L], tr = q => orienta(null, new T.Vector3(...q.palma).multiplyScalar(-x).normalize(), new T.Vector3(...q.dedos).normalize().negate()), vai = Math.sin(t * .8 + f[i + 1]) * .006, balanceo = (an.pies[1 - i].cab - p.cab) * .05;
      let reposo = sit ? deCuerpo(x * sit.ancho, sit.brazos + .035, sit.alcance ?? .20) : mundo(h).add(dir(x * .045, -(H.brazo[0] + H.brazo[1]) * .955, .075 + vai + balanceo)); if (marcha) reposo.y = Math.max(.20, reposo.y); let meta = reposo, w = 0, q = null, forma = 'relajada';
      if (sit) { w = 1; q = tr({ dedos: dir(-x * .12, -.16, 1).toArray(), palma: [0, -1, 0] }); }
      for (const k of datos.manos ?? []) { if (k.lado !== (i ? 'der' : 'izq') || t < k.t) continue; const u = suave((t - k.t) / (k.dura ?? .6)), nw = k.en ? 1 : 0; meta = meta.clone().lerp(k.en ? V3(k.en) : reposo, u); if (k.en) { const n = tr(k); q = w > 0 ? q.clone().slerp(n, u) : n; } w += (nw - w) * u; if (u > .45) forma = k.en ? k.forma ?? 'relajada' : 'relajada'; }
      alcanza(h, B['codo' + L], B['muneca' + L], H.brazo[0], H.brazo[1], meta, dir(x * (sit ? .55 : .5 - .2 * w), sit ? -.75 : -.35 - .75 * w, -1 + .5 * w)); const mu = B['muneca' + L]; mu.quaternion.identity(); if (w > 0) { mu.updateWorldMatrix(false, false); const libre = mu.getWorldQuaternion(new T.Quaternion()); fija(mu, libre.slerp(q, w)); }
      for (const o of manos[L]) o.visible = o.name === forma;
    }); raiz.updateMatrixWorld(true);
    // Mirada: a la cámara, a un punto o a un ángulo. Los ojos llegan antes que la cabeza y dan saltitos.
    const mira = clave(datos.mira, t, .09, k => { const p = k.a === 'camara' ? camara.clone() : Array.isArray(k.a) && k.a.length === 3 ? new T.Vector3(...k.a) : null; if (!p) return k.a; cabeza.worldToLocal(p).sub(new T.Vector3(0, d.ojos[0][1], d.ojos[0][2])); return [Math.atan2(p.x, p.z) / G, Math.atan2(p.y, Math.hypot(p.x, p.z)) / G]; }, mv) ?? [0, 0];
    let s = saltos[0]; for (const q of saltos) if (q[0] <= t) s = q; else break;
    ojos.forEach((o, i) => o.rotation.set(-lim(mira[1] + s[2], -16, 16) * G, (lim(mira[0] + s[1], -27, 27) + (i ? -1 : 1) * 1.2) * G, 0, 'YXZ'));
    let par = 0; for (const p of parpadeos) { const q = t - p; if (q > 0 && q < .24) par = Math.max(par, q < .075 ? suave(q / .075) : 1 - suave((q - .095) / .145)); }
    const pp = lim(d.reposo.parpado + (e.parpado ?? 0) - lim(mira[1], -16, 16) * .008, -.25, (e.parpado ?? 0) > .85 ? 1 : .8), cl = pp + (1 - pp) * par, ab = lim(abre * .82 + (e.abre ?? 0) * (1 - cierra), 0, 1);
    const w = { mandibula: ab, cerrar: lim(1 - suave(ab / .30) * (1 - cierra), 0, 1), redondo: redondo * .85, ancho: ancho * .55 + (e.ancho ?? 0) * (1 - redondo), sonrisa: e.sonrisa ?? 0, cejas: (e.cejas ?? 0) + voz * .16, pena: e.pena ?? 0, parpado50: cl < .5 ? 2 * cl : 2 - 2 * cl, parpado100: cl < .5 ? 0 : 2 * cl - 1 };
    if (masca) { w.mandibula = Math.max(w.mandibula, .20 * masca); w.cerrar = Math.max(w.cerrar, .9); w.redondo = Math.max(w.redondo, .35 * masca); }
    if (hondo) { const b = clave(datos.boca, t, .6, k => [k.n], mv)?.[0] ?? 0; sale.value = b; deBoca.forEach(o => { o.visible = b > .001; if (o.userData.parte !== 'piel') o.material.color.setScalar(.9 * b); }); deBoca.negro.visible = b <= .001; }
    for (const { o, i } of mallas) for (const [k, j] of Object.entries(i)) o.morphTargetInfluences[j] = w[k];
    if (cama) { // tumbado: la cabeza va a "pos", el cuerpo se alarga hacia -z y "rollo" gira sobre sí mismo (0, boca arriba)
      const k = clave(datos.acostado, t, .5, k => [...k.pos, k.rollo ?? 0, k.giro ?? 0, k.cabecea ?? 0], mv), M = cama.matrix; raiz.updateMatrixWorld(true); const c = raiz.position;
      M.makeTranslation(k[0], k[1], k[2]).multiply(m1.makeRotationY(k[4] * G)).multiply(m1.makeRotationX((90 - k[5]) * G)).multiply(m1.makeRotationY((180 + k[3]) * G)).multiply(m1.makeTranslation(-c.x, -c.y, -c.z)); cama.updateMatrixWorld(true); pisadas.forEach(p => p.set(0, 0, 0)); }
  };
  return { raiz: cama ?? raiz, animar, pisadas, cabeza };
}
// Andar con pies que pisan de verdad: el cuerpo sigue su recorrido y cada pie da un paso cuando se queda atrás.
// claves: { t, dura, pos: [x, z] o por: [[x, z], ...], giro, mira_camino, baja (metros que bajan las caderas), pies: [separación, adelanto], alto (altura del paso) }
export function crearMarcha(claves, datos) {
  const ini = { x: datos.pos[0], z: datos.pos[1], y: (datos.giro ?? 0), baja: 0, sep: .10, del: 0, alto: .06 };
  const cuerpo = t => {
    let s = { ...ini }; for (const k of claves) {
      if (t < k.t) break; const d = Math.max(.01, k.dura ?? .8), u0 = lim((t - k.t) / d, 0, 1), u = k.seguido ? u0 : suave(u0), n = { ...s }; let rumbo = null;
      if (k.pos || k.por) { const p = [[s.x, s.z], ...(k.por ?? []), ...(k.pos ? [k.pos] : [])], c = new T.CatmullRomCurve3(p.map(q => new T.Vector3(q[0], 0, q[1])), false, 'centripetal'), q = p.length > 2 ? c.getPointAt(u) : new T.Vector3(p[0][0] + (p[1][0] - p[0][0]) * u, 0, p[0][1] + (p[1][1] - p[0][1]) * u); n.x = q.x; n.z = q.z; if (k.mira_camino) { const a = p.length > 2 ? c.getTangentAt(u) : new T.Vector3(p[1][0] - p[0][0], 0, p[1][1] - p[0][1]); rumbo = Math.atan2(a.x, a.z) / G; } }
      const gira = (a, b, f) => a + (((b - a) % 360 + 540) % 360 - 180) * f; if (rumbo != null) { n.y = gira(s.y, rumbo, suave(u0 * 4)); if (k.giro != null) n.y = gira(n.y, k.giro, suave((u0 - .72) / .28)); } else if (k.giro != null) n.y = gira(s.y, k.giro, u);
      if (k.baja != null) n.baja = s.baja + (k.baja - s.baja) * u; if (k.pies) { n.sep = s.sep + (k.pies[0] - s.sep) * u; n.del = s.del + (k.pies[1] - s.del) * u; } if (k.alto != null) n.alto = k.alto; s = n;
    } return s; };
  const quiere = (t, i) => { const s = cuerpo(t), a = s.y * G, x = i ? -s.sep : s.sep; return { x: s.x + x * Math.cos(a) + s.del * Math.sin(a), z: s.z - x * Math.sin(a) + s.del * Math.cos(a), y: a, alto: s.alto }; };
  const fin = Math.max(...claves.map(k => k.t + (k.dura ?? .8))) + 2, pasos = [[], []], pie = [quiere(-.1, 0), quiere(-.1, 1)], hasta = [-9, -9]; let ultimo = 1;
  for (let t = 0; t < fin; t += 1 / 60) {
    if (t < hasta[0] - .06 || t < hasta[1] - .06) continue; const v = [0, 1].map(i => { const q = quiere(t, i); return Math.hypot(q.x - pie[i].x, q.z - pie[i].z) + Math.abs(Math.atan2(Math.sin(q.y - pie[i].y), Math.cos(q.y - pie[i].y))) * .12; }), c = cuerpo(t), c2 = cuerpo(t + .25), vel = Math.hypot(c2.x - c.x, c2.z - c.z) / .25, i = vel > .15 ? 1 - ultimo : v[0] > v[1] ? 0 : 1;
    if (v[i] < (vel > .15 ? .12 : .035)) continue; const dur = lim(.62 - vel * .22, .34, .62), q = quiere(t + dur + (vel > .15 ? dur * .55 : 0), i); pasos[i].push({ t, dur, de: pie[i], a: q }); pie[i] = q; hasta[i] = t + dur; ultimo = i;
  }
  const de0 = [quiere(-.1, 0), quiere(-.1, 1)];
  return t => { const s = cuerpo(t), pies = [0, 1].map(i => { let p = { ...de0[i], alto: 0, cab: 0 }; for (const k of pasos[i]) { if (t < k.t) break; const u = lim((t - k.t) / k.dur, 0, 1), e = suave(u), h = Math.sin(Math.PI * u); p = { x: k.de.x + (k.a.x - k.de.x) * e, z: k.de.z + (k.a.z - k.de.z) * e, y: k.de.y + Math.atan2(Math.sin(k.a.y - k.de.y), Math.cos(k.a.y - k.de.y)) * e, alto: h * k.a.alto, cab: h * .8 }; } return p; });
    const sep = Math.hypot(pies[0].x - pies[1].x, pies[0].z - pies[1].z); return { x: s.x, z: s.z, y: s.y * G, baja: s.baja, bote: -Math.min(.05, Math.max(0, sep - .2) ** 2 * .22), pies }; };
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
function piel(m, sale) {
  m.customProgramCacheKey = () => 'piel' + !!sale;
  m.onBeforeCompile = s => { if (sale) { s.uniforms.sale = sale; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCara;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCara = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCara; uniform float sale;').replace('#include <opaque_fragment>', 'outgoingLight *= sale * smoothstep( -.006, -.026, vCara.y ) * smoothstep( .012, .05, vCara.z ); // de la nariz para arriba, negro\n#include <opaque_fragment>'); }
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\n\tvec3 irradiance = dotNL * directLight.color;',
    'float crudoNL = dot( geometryNormal, directLight.direction ); float dotNL = saturate( crudoNL );\n\n\tvec3 irradiance = saturate( ( vec3( crudoNL ) + vec3( .34, .14, .09 ) ) / vec3( 1.34, 1.14, 1.09 ) ) * directLight.color;'))
    .replace('#include <opaque_fragment>', 'outgoingLight *= mix( .12, 1., smoothstep( .013, .035, vColor.g ) ); // el hueco de la boca va pintado oscuro: que tampoco brille\n#include <opaque_fragment>'); };
}
