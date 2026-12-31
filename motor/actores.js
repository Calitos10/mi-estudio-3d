// Personajes: carga el modelo animable y calcula su cara y su cabeza en cada instante.
import * as T from 'three';
const G = Math.PI / 180, RITMO = 60, lim = (x, a, b) => Math.min(b, Math.max(a, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
// Qué hace la cara con cada emoción (a fuerza 1).
export const EMOCIONES = {
  neutro: {}, dormido: { parpado: .78, cejas: -.1, pena: .15, sonrisa: -.1, abre: .06 }, calma: { parpado: .10, sonrisa: .15 }, cansancio: { parpado: .24, cejas: -.12, pena: .3, sonrisa: -.15 },
  miedo: { parpado: -.17, cejas: .55, pena: .95, sonrisa: -.45, ancho: .25, abre: .07 }, sorpresa: { parpado: -.2, cejas: 1, pena: .2, abre: .2 },
  tristeza: { parpado: .14, cejas: -.05, pena: 1, sonrisa: -.6 }, enfado: { parpado: .10, cejas: -.55, pena: -.7, sonrisa: -.45 }, alegria: { parpado: .08, cejas: .3, sonrisa: 1, ancho: .3 }, sospecha: { parpado: .2, cejas: -.25, pena: -.3, sonrisa: -.2 },
  // Cara elástica (solo personajes con "elastico"): exageradas, de dibujo animado.
  enamorada: { ojazo: .55, pupila: 1, parpado: .16, cejas: .9, pena: .9, sonrisa: 1.15, ancho: .2, mofletes: .3, achina: .35 }, coqueta: { parpado: .32, cejas: .3, cejaI: .9, sonrisa: .9, mueca: .55, achina: .45, pupila: .5, mofletes: .2 },
  panico: { ojazo: 1.15, pupila: -1, parpado: -.2, cejas: 1.5, pena: 1.1, ancho: .8, ondas: 1, abre: .28, estira: .10 }, pillado: { ojazo: .75, pupila: -.75, parpado: -.12, cejas: 1.1, pena: .9, sonrisa: -.5, ancho: .75, ondas: .55, estira: -.05 },
  grito: { ojazo: 1.3, pupila: -1, parpado: -.2, cejas: 1.9, pena: .7, abre: 1, bocaza: 1.1, estira: .17 }, recelo: { parpado: .22, achina: .75, cejaI: 1.35, cejas: -.35, pena: -.35, sonrisa: -.25, mueca: -.8, pupila: -.25 },
  digno: { parpado: .48, cejas: .95, sonrisa: .2, mueca: .15, ancho: -.25, estira: .08 }, llena: { mofletes: 1.35, redondo: .9, ojazo: .5, cejas: 1, pupila: -.4, parpado: -.05, estira: -.06 }, verguenza: { parpado: .12, cejas: .5, pena: 1.2, sonrisa: .55, ancho: .8, ondas: .45, achina: .4, pupila: -.35, estira: -.09 },
  escucha: { parpado: .1, achina: .35, cejas: 1.1, cejaI: .9, sonrisa: -.2, mueca: -.6, pupila: -.2, estira: .30 },
  seguridad: { parpado: .20, cejas: .15, cejaI: .5, sonrisa: .75, mueca: .3, achina: .15 }, agotado: { parpado: .42, cejas: -.1, pena: .75, sonrisa: -.55, estira: .05, pupila: -.15 }
};
const ACCESORIOS = { // x, y, z, radio, color, estirado
  glaseado: [[.030, -.052, .088, .0085, '#f26d9b', 1.5, .8], [.041, -.057, .083, .0055, '#f26d9b', 1.2, .9], [-.026, -.082, .089, .008, '#f26d9b', 1.4, .7], [-.034, -.078, .087, .005, '#f26d9b'], [.012, -.094, .092, .006, '#f26d9b', .8, 1.4], [.022, -.088, .093, .002, '#ffd23a', 1.8, .7], [-.022, -.060, .093, .002, '#4db6e8', .7, 1.8], [.046, -.076, .078, .002, '#ffffff', 1.6, .8]]
};
// datos.marco: [{ t, pos, giro }] coloca al personaje entero en cualquier sitio (otra planta, tumbado). Las manos y el resto del guion se dan entonces en sus propias medidas.
export async function crearActor(d, datos, semilla) {
  const bin = await (await fetch(`/biblioteca/personajes/${datos.modelo}/${d.modelo}`)).arrayBuffer();
  const raiz = new T.Group(), marco = datos.marco && new T.Group(), H = d.huesos, B = Object.fromEntries(H.orden.map(n => [n, new T.Bone()])), cabeza = new T.Group(), mallas = [], ojos = [], cristales = [], manos = { I: [], D: [] }, mantas = [];
  const V3 = a => new T.Vector3(...a), pon = (n, padre, p) => { padre.add(B[n]); B[n].position.copy(p); }, resta = (a, b) => V3(a).sub(V3(b));
  pon('cadera', raiz, V3(H.cadera)); pon('columna', B.cadera, resta(H.columna, H.cadera)); pon('cuello', B.columna, resta(H.cuello, H.columna)); B.cuello.add(cabeza); cabeza.position.fromArray(H.cuello).negate();
  for (const [L, x] of [['I', 1], ['D', -1]]) {
    pon('brazo' + L, B.columna, resta([x * H.hombro[0], H.hombro[1], H.hombro[2]], H.columna)); B['brazo' + L].rotation.z = x * H.abre; pon('codo' + L, B['brazo' + L], new T.Vector3(0, -H.brazo[0], 0)); pon('muneca' + L, B['codo' + L], new T.Vector3(0, -H.brazo[1], 0));
    pon('muslo' + L, B.cadera, new T.Vector3(x * H.muslo[0], 0, 0)); pon('rodilla' + L, B['muslo' + L], new T.Vector3(0, -H.pierna[0], 0)); pon('pie' + L, B['rodilla' + L], new T.Vector3(0, -H.pierna[1], 0));
  }
  const tronco = new T.Group(); B.columna.add(tronco); tronco.position.fromArray(H.columna).negate(); raiz.updateMatrixWorld(true);
  const esqueleto = new T.Skeleton(H.orden.map(n => B[n])), cuello = B.cuello;
  for (const p of d.partes) {
    const g = new T.BufferGeometry(), n = p.n; g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, p.pos, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bin, p.nor, n * 3), x => x / 127), 3));
    g.setAttribute('color', new T.BufferAttribute(Float32Array.from(new Uint8Array(bin, datos.descansado && p.col2 != null ? p.col2 : p.col, n * 3), x => (x / 255) ** 2), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(bin, p.ind, p.i), 1));
    const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: p.rug, sheen: p.velo ? p.velo * .35 : (p.piel ? .15 : 0), sheenRoughness: .5, sheenColor: p.piel ? '#ff8a60' : '#ffffff', clearcoat: p.barniz ?? 0, clearcoatRoughness: .05 });
    if (datos.oscuro) { const k = 1 - datos.oscuro; m.color.setScalar(k); m.sheen *= k; m.envMapIntensity = k; m.clearcoat *= k; m.specularIntensity = k; } if (p.vidrio) { Object.assign(m, { transparent: true, opacity: .10, depthWrite: false, side: T.DoubleSide }); m.color.set('#ffffff'); cristales.push(m); } if (p.piel) piel(m); if (p.punto) punto(m, p.punto);
    if (p.nombre === 'dientes' || p.nombre === 'lengua') { m.color.multiply(d.elastico && p.nombre === 'dientes' ? new T.Color(.95, .84, .74) : new T.Color(.30, .15, .10)); m.envMapIntensity = .25; m.specularIntensity = .35; } // dentro de la boca hay sombra: ninguna luz la atraviesa
    if (p.nombre === 'camisa') { const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < -.17) { q.setX(i, Math.max(-.085, Math.min(.085, q.getX(i)))); q.setZ(i, Math.max(-.045, q.getZ(i))); } } // que no asome por las axilas de la chaqueta
    if (p.defs.length) {
      g.morphTargetsRelative = true;
      g.morphAttributes.position = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int16Array(bin, q.pos, n * 3), x => x * q.escala), 3));
      g.morphAttributes.normal = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int8Array(bin, q.nor, n * 3), x => x / 63), 3));
    }
    const nueva = X => { const o = new X(g, m); o.castShadow = !p.barniz && !p.vidrio; o.receiveShadow = true; o.frustumCulled = false; o.userData.parte = p.nombre; return o; };
    if (p.hueso === 'ojo') { for (const c of d.ojos) { const o = nueva(T.Mesh); o.position.fromArray(c); cabeza.add(o); ojos.push(o); if (p.defs.length) mallas.push({ o, i: Object.fromEntries(p.defs.map((q, i) => [q.nombre, i])) }); } continue; }
    if (p.hueso === 'rodilla') { for (const L of p.lado ? [p.lado] : ['I', 'D']) B['rodilla' + L].add(nueva(T.Mesh)); continue; }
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
  for (const n of datos.accesorios ?? []) for (const [x, y, z, r, c, sx = 1, sy = 1] of ACCESORIOS[n]) { // adornos pegados a la cara
    const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .6 * (1 - (datos.oscuro ?? 0)) })); o.material.color.multiplyScalar(1 - (datos.oscuro ?? 0)); o.position.set(x, y, z); o.scale.set(sx, sy, .38); o.castShadow = true; cabeza.add(o);
  }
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

  const rebote = x => { x = lim(x, 0, 1) - 1; return 1 + 2.9 * x ** 3 + 1.9 * x ** 2; }; // llega, se pasa un poco y vuelve
  const clave = (lista, t, dur, valor, mezcla, paso = suave) => { // pasa de un valor a otro en "dur" segundos, desde el instante t de cada clave
    if (!lista?.length) return null; let v = valor(lista[0]); for (const k of lista.slice(1)) if (t >= k.t) v = mezcla(v, valor(k), paso((t - k.t) / (k.dura ?? dur))); return v; };
  const mz = (a, b, u) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, (a[k] ?? 0) * (1 - u) + (b[k] ?? 0) * u])), mv = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
  const pisadas = [new T.Vector3(), new T.Vector3()]; if (marco) { marco.rotation.order = 'YXZ'; marco.add(raiz); } const ajuste = new T.Matrix4();
  const animar = (t, camara) => {
    if (marco) { const m = q => clave(datos.marco, t, .5, k => k[q] ?? [0, 0, 0], mv), a = m('pos'), b = m('giro'); marco.position.set(...a); marco.rotation.set(...b.map(x => x * G)); marco.updateMatrix(); ajuste.copy(marco.matrix).invert(); camara = camara.clone().applyMatrix4(ajuste); marco.position.set(0, 0, 0); marco.rotation.set(0, 0, 0); marco.updateMatrixWorld(true); marco.userData = [a, b]; }
    mover(t, camara); if (marco) { const [a, b] = marco.userData; marco.position.set(...a); marco.rotation.set(...b.map(x => x * G)); marco.updateMatrixWorld(true); const de_pie = Math.abs(b[0]) + Math.abs(b[2]) < 20; pisadas.forEach(p => { if (!de_pie) return p.set(0, 0, 0); const q = new T.Vector3(p.x, 0, p.y).applyMatrix4(marco.matrix); p.x = q.x; p.y = q.z; }); }
  };
  const mover = (t, camara) => {
    raiz.visible = !(t >= datos.hasta) && (!datos.ver || datos.ver.some(([a, b]) => t >= a && t < b)); if (!raiz.visible) { pisadas.forEach(p => p.set(0, 0, 0)); return; }
    const e = clave(datos.emociones, t, .35, k => Object.fromEntries(Object.entries(EMOCIONES[k.emocion]).map(([n, x]) => [n, x * (k.fuerza ?? 1)])), mz, d.elastico ? rebote : suave) ?? {};
    if (d.elastico) { let g = e.estira ?? 0; for (const k of (datos.emociones ?? []).slice(1)) { const q = t - k.t; if (q > 0 && q < 1.2) g += .075 * (k.golpe ?? 1) * Math.sin(q * 17) * Math.exp(-q * 5.5); } const C = d.cabezon ?? 1, a = C / Math.sqrt(1 + g); cuello.scale.set(a, C * (1 + g), a); }
    let abre = 0, redondo = 0, ancho = 0, cierra = 0, voz = 0;
    for (const h of datos.habla ?? []) { const x = (t - h.inicio) * RITMO, i = Math.floor(x), u = x - i; if (i < 0 || i >= h.abre.length - 1) continue; const l = k => h[k][i] * (1 - u) + h[k][i + 1] * u; abre = l('abre'); redondo = l('redondo'); ancho = l('ancho'); cierra = l('cierra'); voz = l('fuerza'); }
    let masca = 0; for (const q of datos.mastica ?? []) if (t >= q.t && t < q.t + q.dura) masca = .5 - .5 * Math.cos((t - q.t) * 13.5);
    // Cabeza: posturas del guion, más un vaivén pequeño y acentos al hablar.
    const [cx, cy, cz] = clave(datos.cabeza, t, .6, k => k.giro, mv) ?? [0, 0, 0], ola = (a, b, i) => Math.sin(t * a + f[i]) * .6 + Math.sin(t * b + f[i + 1]) * .4, nervio = datos.temblor ?? 0;
    cuello.rotation.set((cx + ola(.9, 2.1, 0) * .9 - voz * 1.8 + Math.sin(t * 31 + f[6]) * nervio * .25) * G, (cy + ola(.7, 1.7, 2) * 1.3 + Math.sin(t * 27 + f[7]) * nervio * .3) * G, (cz + ola(.6, 1.3, 4) * .9 + voz * .6) * G, 'YXZ');
    const res = Math.sin(t * (1.7 + nervio) + f[5]), an = andar(t), [ix, iy, iz] = clave(datos.tronco, t, .8, k => k.giro, mv) ?? [0, 0, 0], giroR = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), an.y);
    const pun = clave(datos.puntillas, t, .5, k => [k.a], mv)?.[0] ?? 0; raiz.position.set(an.x, altura + an.bote + res * .0012 + .062 * pun, an.z); raiz.rotation.y = an.y; B.columna.rotation.set((ix + (sit ? -7 : 0) + res * .35) * G, iy * G, (iz + ola(.45, .8, 3) * .35) * G); if (sit) cuello.rotation.x += 6 * G;
    raiz.updateMatrixWorld(true); const deCuerpo = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(giroR).add(new T.Vector3(an.x, 0, an.z)), dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(giroR);
    ['I', 'D'].forEach((L, i) => {
      const x = i ? -1 : 1, p = an.pies[i], gp = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.y + x * 6 * G);
      const pie = sit ? deCuerpo(x * .13, d.tobillo + (sit.pie ?? 0), sit.avance ?? .46) : new T.Vector3(x * (H.muslo[0] + .022), d.tobillo + p.alto + .062 * pun, H.cadera[2] - .01).applyQuaternion(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.y)).add(new T.Vector3(p.x, 0, p.z));
      alcanza(B['muslo' + L], B['rodilla' + L], B['pie' + L], H.pierna[0], H.pierna[1], pie, dir(x * .12, 0, 1), true); fija(B['pie' + L], gp.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), p.cab * .28 + .62 * pun))); pisadas[i].set(pie.x, pie.z, sit ? 0 : Math.max(0, 1 - p.alto * 9));
      // Brazos: en reposo cuelgan junto al cuerpo (o descansan en el sillón); el guion puede llevar cada mano a un punto.
      const h = B['brazo' + L], tr = q => orienta(null, new T.Vector3(...q.palma).multiplyScalar(-x).normalize(), new T.Vector3(...q.dedos).normalize().negate()), vai = Math.sin(t * .8 + f[i + 1]) * .006, balanceo = (an.pies[1 - i].cab - p.cab) * .05;
      const reposo = sit ? deCuerpo(x * sit.ancho, sit.brazos + .035, sit.alcance ?? .20) : mundo(h).add(dir(x * .045, -(H.brazo[0] + H.brazo[1]) * .955, .075 + vai + balanceo)); let meta = reposo, w = 0, q = null, forma = 'relajada';
      if (sit) { w = 1; q = tr({ dedos: dir(-x * .12, -.16, 1).toArray(), palma: [0, -1, 0] }); }
      for (const k of datos.manos ?? []) { if (k.lado !== (i ? 'der' : 'izq') || t < k.t) continue; const u = suave((t - k.t) / (k.dura ?? .6)), nw = k.en ? 1 : 0; meta = meta.clone().lerp(k.en ? V3(k.en) : reposo, u); if (k.en) { const n = tr(k); q = w > 0 ? q.clone().slerp(n, u) : n; } w += (nw - w) * u; if (u > .45) forma = k.en ? k.forma ?? 'relajada' : 'relajada'; }
      alcanza(h, B['codo' + L], B['muneca' + L], H.brazo[0], H.brazo[1], meta, dir(x * (sit ? .55 : .5 - .2 * w), sit ? -.75 : -.35 - .75 * w, -1 + .5 * w)); const mu = B['muneca' + L]; mu.quaternion.identity(); if (w > 0) { mu.updateWorldMatrix(false, false); const libre = mu.getWorldQuaternion(new T.Quaternion()); fija(mu, libre.slerp(q, w)); }
      for (const o of manos[L]) o.visible = o.name === forma;
    }); raiz.updateMatrixWorld(true);
    // Mirada: a la cámara, a un punto o a un ángulo. Los ojos llegan antes que la cabeza y dan saltitos.
    const mira = clave(datos.mira, t, .09, k => { const p = k.a === 'camara' ? camara.clone() : Array.isArray(k.a) && k.a.length === 3 ? new T.Vector3(...k.a).applyMatrix4(marco ? ajuste : new T.Matrix4()) : null; if (!p) return k.a; cabeza.worldToLocal(p).sub(new T.Vector3(0, d.ojos[0][1], d.ojos[0][2])); return [Math.atan2(p.x, p.z) / G, Math.atan2(p.y, Math.hypot(p.x, p.z)) / G]; }, mv) ?? [0, 0];
    let s = saltos[0]; for (const q of saltos) if (q[0] <= t) s = q; else break;
    if (d.elastico) ojos.forEach(o => o.scale.setScalar(1 + .30 * (e.ojazo ?? 0))); for (const m of cristales) { const n = clave(datos.empana, t, .8, k => [k.a], mv)?.[0] ?? 0; m.opacity = .07 + .80 * n; m.color.setScalar(n); m.envMapIntensity = .5 * (1 - n); m.roughness = .04 + .8 * n; }
    ojos.forEach((o, i) => o.rotation.set(-lim(mira[1] + s[2], -16, 16) * G, (lim(mira[0] + s[1], -27, 27) + (i ? -1 : 1) * 1.2) * G, 0, 'YXZ'));
    let par = 0; for (const p of parpadeos) { const q = t - p; if (q > 0 && q < .24) par = Math.max(par, q < .075 ? suave(q / .075) : 1 - suave((q - .095) / .145)); }
    const pp = lim(d.reposo.parpado + (e.parpado ?? 0) - lim(mira[1], -16, 16) * .008, -.25, (e.parpado ?? 0) > .95 ? 1 : .8), cl = pp + (1 - pp) * par, ab = lim(abre * .82 + (e.abre ?? 0) * (1 - cierra), 0, 1);
    const w = { mandibula: ab, cerrar: lim(1 - suave(ab / .30) * (1 - cierra), 0, 1), redondo: redondo * .85 + (e.redondo ?? 0), ancho: ancho * .55 + (e.ancho ?? 0) * (1 - redondo), sonrisa: (e.sonrisa ?? 0) + (d.reposo.sonrisa ?? 0), cejas: (e.cejas ?? 0) + voz * .16, pena: e.pena ?? 0, parpado50: cl < .5 ? 2 * cl : 2 - 2 * cl, parpado100: cl < .5 ? 0 : 2 * cl - 1 };
    if (d.elastico) { for (const k of ['ojazo', 'bocaza', 'mofletes', 'mueca', 'ondas', 'cejaI', 'cejaD', 'achina', 'pupila']) w[k] = (e[k] ?? 0) + (d.reposo[k] ?? 0); w.bocaza += lim(abre - .55, 0, 1) * .5; w.cejas += voz * .25; w.mueca *= 1 - .6 * abre; }
    if (masca) { w.mandibula = Math.max(w.mandibula, .20 * masca); w.cerrar = Math.max(w.cerrar, .9); w.redondo = Math.max(w.redondo, .35 * masca); }
    for (const { o, i } of mallas) for (const [k, j] of Object.entries(i)) o.morphTargetInfluences[j] = w[k];
  };
  return { raiz: marco ?? raiz, animar, pisadas, cabeza, huesos: B, piso: datos.marco?.[0].pos?.[1] ?? 0 };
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
