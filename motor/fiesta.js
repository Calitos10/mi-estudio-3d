// Efectos de fiesta: cachimba que burbujea y se vuelca, humo con volumen, confeti, destellos, fuegos artificiales y título.
import * as T from 'three';
import { azarDe, lim, RUIDO3, suave } from './util3d.js';
const V = a => new T.Vector3(...a), G = Math.PI / 180;
const torno = (p, m, n = 48) => new T.Mesh(new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), n), m);

// { tipo: 'cachimba', en, giro, burbujas: [[a, b]], cae: { t, dura, giro: [x, z] }, manguera: { personaje, lado } | { en: [x, y, z] } }
function cachimba(d, azar, quien) {
  const g = new T.Group(), giro = new T.Group(); g.add(giro); g.position.fromArray(d.en); const oro = new T.MeshPhysicalMaterial({ color: '#d9a23f', metalness: .9, roughness: .24, envMapIntensity: 1.6 }), sombra = o => { o.traverse(x => { if (x.isMesh) { x.castShadow = !x.material.transparent; x.receiveShadow = true; } }); return o; };
  const vidrio = new T.MeshPhysicalMaterial({ color: '#2f8fa0', roughness: .06, transparent: true, opacity: .42, clearcoat: 1, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false }), agua = new T.MeshPhysicalMaterial({ color: '#0f5f70', emissive: '#0a4a58', emissiveIntensity: .35, roughness: .15, transparent: true, opacity: .72 });
  const base = [[.001, .004], [.085, .004], [.098, .02], [.104, .055], [.098, .10], [.078, .145], [.050, .185], [.034, .225], [.031, .262], [.036, .272]]; giro.add(torno(base, vidrio), torno([[.001, .010], [.080, .010], [.093, .024], [.098, .055], [.094, .092], [.086, .118], [.001, .118]], agua));
  giro.add(torno([[.044, .262], [.046, .275], [.040, .290], [.026, .300], [.017, .315], [.015, .350], [.026, .368], [.030, .385], [.022, .402], [.013, .418], [.012, .500], [.022, .515], [.025, .530], [.016, .548], [.011, .565], [.011, .640], [.018, .652], [.018, .664], [.010, .676], [.010, .700]], oro));
  giro.add(torno([[.010, .690], [.085, .694], [.092, .703], [.090, .707], [.012, .700]], oro), torno([[.010, .700], [.014, .725], [.034, .748], [.043, .775], [.044, .795], [.038, .798], [.034, .780], [.001, .776]], new T.MeshPhysicalMaterial({ color: '#b5472b', roughness: .35, clearcoat: .7 })));
  const tubo = new T.Mesh(new T.CylinderGeometry(.006, .006, .24, 10), oro); tubo.position.y = .16; giro.add(tubo); const boca = new T.Mesh(new T.CylinderGeometry(.009, .011, .06, 14), oro); boca.position.set(.035, .300, .012); boca.rotation.z = -1.05; giro.add(boca);
  for (const y of [.045, .075]) { const a = new T.Mesh(new T.TorusGeometry(.1015 - (y > .06 ? .001 : 0), .0022, 8, 60), oro); a.rotation.x = Math.PI / 2; a.position.y = y; giro.add(a); }
  const brasa = [[0, 0], [.016, .008], [-.013, .012], [.002, -.017]].map(([x, z], i) => { const m = new T.MeshBasicMaterial({ color: '#ff5a1a' }), o = new T.Mesh(new T.BoxGeometry(.018, .014, .018), m); o.position.set(x, .800, z); o.rotation.y = i * 1.3; giro.add(o); return m; });
  const luz = new T.PointLight('#ff7a30', .06, 1.2, 2); luz.position.y = .84; giro.add(luz); sombra(giro);
  const N = 26, bur = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshPhysicalMaterial({ color: '#d8f6ff', roughness: .05, transparent: true, opacity: .75, emissive: '#6fd0e0', emissiveIntensity: .25 }), N), M = new T.Matrix4(), f = Array.from({ length: N }, () => [azar(), azar() * 6.283, .3 + azar() * .7, .7 + azar() * .8]); giro.add(bur); bur.frustumCulled = false;
  const goma = new T.MeshPhysicalMaterial({ color: '#7a1f3a', roughness: .55, sheen: .6, sheenColor: '#ff9ab0' }), man = new T.Mesh(new T.BufferGeometry(), goma), boq = new T.Mesh(new T.CylinderGeometry(.0065, .010, .12, 14), oro); man.frustumCulled = false; man.castShadow = boq.castShadow = true;
  const o = new T.Group(); o.add(g, man, boq);
  return { o, animar(t) {
    let k = 0; if (d.cae && t > d.cae.t) { const u = (t - d.cae.t) / d.cae.dura; k = u < 1 ? u * u : 1 - .07 * Math.abs(Math.sin((u - 1) * 9)) * Math.exp(-(u - 1) * 5); } const [rx, rz] = d.cae?.giro ?? [0, 0], b = d.cae ? 1 : 0; giro.rotation.set(rx * k * G, (d.giro ?? 0) * G, rz * k * G); giro.position.y = b * .075 * k; if (d.cae?.mueve) giro.position.add(V(d.cae.mueve).multiplyScalar(k)).setY(.075 * k); else giro.position.x = giro.position.z = 0;
    const act = (d.burbujas ?? []).reduce((s, [a, c]) => Math.max(s, Math.min(1, (t - a) * 4, (c - t) * 4)), 0); f.forEach(([q, a, r, v], i) => { const u = ((t * v * 1.5 + q) % 1), e = act > 0 ? act * (.0045 + .006 * r) * Math.min(1, u * 5) * (u > .93 ? 1.5 : 1) : .0001; bur.setMatrixAt(i, M.makeScale(e, e, e).setPosition(Math.cos(a + t * 2) * .055 * r * (.3 + u), .030 + .092 * u, Math.sin(a + t * 2) * .055 * r * (.3 + u))); }); bur.instanceMatrix.needsUpdate = true;
    brasa.forEach((m, i) => m.color.set('#ff5a1a').multiplyScalar(1.1 + .6 * act + .35 * Math.sin(t * 2.3 + i * 1.7))); luz.intensity = .05 + .05 * act;
    g.updateMatrixWorld(true); const a = new T.Vector3(.062, .316, .012).applyMatrix4(giro.matrixWorld), sal = new T.Vector3(1, .45, .2).transformDirection(giro.matrixWorld), mn = d.manguera; let e = null, dir = new T.Vector3(0, .6, .8);
    const act2 = mn?.personaje && quien(mn.personaje); if (act2 && !(t >= mn.suelta)) { const h = act2.huesos['muneca' + (mn.lado === 'der' ? 'D' : 'I')]; h.updateWorldMatrix(true, false); e = new T.Vector3(0, -.075, .022).applyMatrix4(h.matrixWorld); dir = V(mn.hacia ?? [0, .7, .5]).normalize(); } else e = V(mn?.en ?? [d.en[0] + .35, .02, d.en[2] + .30]);
    const cola = e.clone().addScaledVector(dir, -.05), bajo = a.clone().lerp(cola, .5); bajo.y = Math.max(.03, Math.min(a.y, cola.y) - .22); const c = new T.CatmullRomCurve3([a, a.clone().addScaledVector(sal, .09), bajo, cola.clone().addScaledVector(dir, -.10), cola]); man.geometry.dispose(); man.geometry = new T.TubeGeometry(c, 60, .0085, 10); boq.position.copy(e).addScaledVector(dir, .01); boq.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
  } };
}

// { tipo: 'humo', en, tam: [x, y, z], cuantos, inicio, fin, fuerza, color, luz, sube, golpe }. "golpe": sale disparado desde el centro y se deshace.
function humo(d, azar) {
  const n = d.cuantos ?? 10, tam = d.tam ?? [1, .5, 1], g = new T.Group(), geo = new T.PlaneGeometry(1, 1), base = [];
  for (let i = 0; i < n; i++) {
    const u = { t: { value: 0 }, a: { value: 0 }, s: { value: azar() * 50 }, c1: { value: new T.Color(d.color ?? '#b9a48e') }, c2: { value: new T.Color(d.luz ?? '#ffd6a0') }, L: { value: V(d.hacia_luz ?? [.6, .7, .4]).normalize() }, y0: { value: d.suelo ?? 0 } };
    const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; varying float wy; void main(){ q = uv * 2. - 1.; wy = (modelMatrix * vec4(position, 1.)).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying float wy; uniform float t, a, s, y0; uniform vec3 c1, c2, L; varying vec2 q; ${RUIDO3}
        void main(){ float r = length(q); if (r > 1.) discard; float z = sqrt(1. - r * r); vec3 p = vec3(q, z) * 1.25 + vec3(s, s * .7 - t * .22, t * .13); float n = fb3(p + .7 * fb3(p * 1.3 + 5.)), b = fb3(p + L * .28); float d = smoothstep(.30, .78, n + .34 * z - .20 * r) * smoothstep(1., .45, r) * smoothstep(y0, y0 + .16, wy);
          float luz = clamp(.55 + (n - b) * 3.2 + .35 * dot(vec3(q, z), L), 0., 1.35); gl_FragColor = vec4(mix(c1 * .42, c2, luz * .85), d * a); }` });
    const o = new T.Mesh(geo, m); o.renderOrder = 8; o.frustumCulled = false; g.add(o); const an = azar() * 6.283, ra = Math.sqrt(azar()); base.push({ o, u, p: [Math.cos(an) * ra, azar() - .5, Math.sin(an) * ra], r: .55 + azar() * .6, v: azar() * 2 - 1, f: azar() * 6.283, e: .7 + azar() * .6 });
  }
  const C = V(d.en), ini = d.inicio ?? -9, fin = d.fin ?? 1e6, fu = d.fuerza ?? .5, w = new T.Vector3();
  return { o: g, animar(t, cam) {
    const s = t - ini, on = t >= ini && t <= fin; g.visible = on; if (!on) return;
    for (const b of base) {
      let k, a, e; if (d.golpe) { k = 1 - Math.exp(-s * 3.4 * b.e); a = Math.min(1, s * 14) * Math.exp(-Math.max(0, s - .25) * (d.apaga ?? 1.15)); e = .25 + .95 * k; } else { k = 1; a = Math.min(1, s / 1.2, (fin - t) / 1.2); e = 1; }
      w.set(b.p[0] * tam[0] * .5 * k + Math.sin(t * .35 + b.f) * .06 + (d.viento?.[0] ?? 0) * s, (b.p[1] * tam[1] + (d.golpe ? .35 * tam[1] : 0)) * k + (d.sube ?? .02) * s + Math.sin(t * .28 + b.f * 2) * .03, b.p[2] * tam[2] * .5 * k + (d.viento?.[2] ?? 0) * s).add(C); b.o.position.copy(w); const D = w.distanceTo(cam.position), z = b.r * (d.bola ?? .55) * e; b.o.scale.setScalar(z); b.o.quaternion.copy(cam.quaternion); b.o.rotateZ(b.f + b.v * t * .10); b.u.t.value = t * (d.ritmo ?? 1); b.u.a.value = a * fu * suave((D - z * .35) / .5);
    }
  } };
}

const COLORES = ['#ff3f6e', '#ffd23a', '#36c5f0', '#7be05a', '#ff8a2a', '#b06bff', '#ffffff'];
// { tipo: 'confeti', en, inicio, cuantos, fuerza, suelo, dorado }
function confeti(d, azar) {
  const n = d.cuantos ?? 260, o = new T.InstancedMesh(new T.PlaneGeometry(.022, .034), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .4, metalness: .15, envMapIntensity: 1.3 }), n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), C = V(d.en), f = d.fuerza ?? 1; o.frustumCulled = false; o.castShadow = false;
  const L = Array.from({ length: n }, (_, i) => { o.setColorAt(i, new T.Color(d.dorado ? ['#ffd36a', '#ffb733', '#fff0c0'][i % 3] : COLORES[i % COLORES.length])); const a = azar() * 6.283, h = Math.sqrt(azar()); return { v: [Math.cos(a) * h * 1.7 * f, (2.0 + azar() * 2.6) * f, Math.sin(a) * h * 1.7 * f], k: 1.5 + azar() * 1.4, c: .45 + azar() * .35, g: [azar() * 6, azar() * 6, azar() * 6], w: [4 + azar() * 7, 3 + azar() * 6, 2 + azar() * 4], f: azar() * 6.283, r: d.lluvia ? [(azar() - .5) * d.lluvia[0], azar() * d.lluvia[1], (azar() - .5) * d.lluvia[2]] : [0, 0, 0] }; });
  return { o, animar(t) {
    const s = t - (d.inicio ?? 0); o.visible = s > 0; if (s <= 0) return; const suelo = d.suelo ?? .006;
    L.forEach((q, i) => { let x, y, z, para = 0; if (d.lluvia) { y = C.y + q.r[1] - q.c * s; x = C.x + q.r[0] + Math.sin(s * 1.7 + q.f) * .10; z = C.z + q.r[2] + Math.cos(s * 1.4 + q.f) * .10; } else { const e = (1 - Math.exp(-q.k * s)) / q.k; x = C.x + q.v[0] * e + Math.sin(s * 2.1 + q.f) * .06 * Math.min(1, s); z = C.z + q.v[2] * e + Math.cos(s * 1.8 + q.f) * .06 * Math.min(1, s); y = C.y + (q.v[1] + q.c * 2.2) * e - q.c * s * Math.min(1, s * 1.2); }
      if (y < suelo) { y = suelo + .0004 * (i % 9); para = 1; } if (para) E.set(-Math.PI / 2, 0, q.f); else E.set(q.g[0] + q.w[0] * s, q.g[1] + q.w[1] * s, q.g[2] + q.w[2] * s * .4); o.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E), S)); });
    o.instanceMatrix.needsUpdate = true;
  } };
}

// { tipo: 'destellos', en, tam, cuantos, inicio, fin, color }: estrellitas que aparecen y se apagan.
function destellos(d, azar) {
  const n = d.cuantos ?? 24, g = new T.Group(), geo = new T.PlaneGeometry(1, 1), tam = d.tam ?? [1, 1, .4], L = [];
  for (let i = 0; i < n; i++) { const u = { a: { value: 0 }, c: { value: new T.Color(d.color ?? '#ffe6a8') } }, o = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float a; uniform vec3 c; varying vec2 q; void main(){ vec2 p = abs(q); float e = max(0., 1. - pow(pow(p.x, .5) + pow(p.y, .5), 2.) ) , n = exp(-dot(q, q) * 26.); gl_FragColor = vec4(c * (e * 1.6 + n * 2.2) * a, 1.); }' })); o.renderOrder = 9; g.add(o); L.push({ o, u, p: [(azar() - .5) * tam[0], (azar() - .5) * tam[1], (azar() - .5) * tam[2]], f: azar(), v: .55 + azar() * .7, r: .05 + azar() * .09 }); }
  const C = V(d.en); return { o: g, animar(t, cam) { const on = t >= (d.inicio ?? 0) && t <= (d.fin ?? 1e6); g.visible = on; if (!on) return; const e = Math.min(1, (t - (d.inicio ?? 0)) * 3, ((d.fin ?? 1e6) - t) * 3); for (const q of L) { const u = (t * q.v + q.f) % 1, k = Math.sin(Math.PI * u) ** 2; q.u.a.value = k * e * (d.fuerza ?? 1); q.o.position.set(q.p[0], q.p[1] + u * .08, q.p[2]).add(C); q.o.quaternion.copy(cam.quaternion); q.o.scale.setScalar(q.r * (.4 + .8 * k) * (d.bola ?? 1)); } } };
}

// { tipo: 'fuegos', en, ancho, alto, desde, cada, hasta }: cohetes que suben y se abren en flor, con caída y estela.
function fuegos(d, azar) {
  const C = V(d.en), W = d.ancho ?? 14, A = d.alto ?? 5, cada = d.cada ?? .55, N = 150, K = 7, cohetes = [], pal = [['#ff4f7b', '#ffd6e0'], ['#ffcf4a', '#fff3c8'], ['#4fc3ff', '#e2f6ff'], ['#8cff7a', '#f0ffe0'], ['#c07bff', '#f3e0ff'], ['#ff9a3d', '#ffe9c0']];
  for (let t = d.desde ?? -1.5, i = 0; t < (d.hasta ?? 12); t += cada * (.6 + azar() * .8), i++) { const p = C.clone().add(new T.Vector3((azar() - .5) * W, (azar() - .35) * A, (azar() - .5) * 3)), dir = Array.from({ length: N }, () => { const z = azar() * 2 - 1, a = azar() * 6.283, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, z, Math.sin(a) * s, .78 + azar() * .30, azar()]; }); cohetes.push({ t, p, dir, c: pal[(i * 5 + (azar() * 6 | 0)) % 6].map(x => new T.Color(x)), r: 2.2 + azar() * 1.8, vive: 1.9 + azar() * .7 }); }
  const max = 9, tot = max * N * K + max * 12, pos = new Float32Array(tot * 3), col = new Float32Array(tot * 3), tamP = new Float32Array(tot), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('tam', new T.BufferAttribute(tamP, 1));
  const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { alto: { value: 1000 } }, vertexShader: 'attribute float tam; attribute vec3 color; uniform float alto; varying vec3 c; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = max(1.2, tam * alto * projectionMatrix[1][1] / -p.z); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 c; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); gl_FragColor = vec4(c * (exp(-r * 3.2) - .04) * step(r, 1.), 1.); }' })), luz = new T.HemisphereLight('#ffffff', '#ffffff', 0), grupo = new T.Group(); o.frustumCulled = false; o.renderOrder = -2; grupo.add(o, luz); const X = new T.Color(), LZ = new T.Color();
  const lienzo = new T.Vector2(); o.onBeforeRender = r => { r.getDrawingBufferSize(lienzo); o.material.uniforms.alto.value = lienzo.y * .5; };
  return { o: grupo, animar(t) {
    let n = 0, br = 0; LZ.set(0); const pon = (x, y, z, c, s) => { if (n >= tot) return; pos.set([x, y, z], n * 3); col.set([c.r, c.g, c.b], n * 3); tamP[n++] = s; };
    for (const q of cohetes) { const s = t - q.t; if (s < -.7 || s > q.vive + .4) continue;
      if (s < 0) { for (let j = 0; j < 12; j++) { const u = -s + j * .018; pon(q.p.x + Math.sin(u * 30) * .02, q.p.y - u * 9 + u * u * 2, q.p.z, X.set('#ffcf8a').multiplyScalar(1.5 * (1 - j / 12)), .05); } continue; }
      const f = Math.exp(-s * 3) * 1.3; br += f; LZ.add(X.copy(q.c[0]).multiplyScalar(f));
      for (const [x, y, z, v, h] of q.dir) for (let j = 0; j < K; j++) { const u = s - j * .035; if (u < 0) break; const e = q.r * v * (1 - Math.exp(-u * 2.6)), vida = lim(1 - s / q.vive, 0, 1), cen = s > q.vive * .45 ? (Math.sin(t * 40 + h * 90) > .1 ? 1.3 : .35) : 1; pon(q.p.x + x * e, q.p.y + y * e - .55 * u * u, q.p.z + z * e, X.copy(q.c[1]).lerp(q.c[0], Math.min(1, s * 2.4)).multiplyScalar(2.6 * vida ** 1.3 * cen * (1 - j / K) ** 1.6), .085 * (1 - .5 * j / K)); }
      pon(q.p.x, q.p.y, q.p.z, X.copy(q.c[1]).multiplyScalar(1.6 * Math.exp(-s * 9)), 3.2); }
    g.setDrawRange(0, n); for (const k of ['position', 'color', 'tam']) g.attributes[k].needsUpdate = true; if (br > 0) luz.color.copy(LZ).multiplyScalar(1 / Math.max(.001, br)); luz.intensity = Math.min(1.5, br) * (d.luz ?? .8);
  } };
}
// { tipo: 'cielo', arriba, abajo }: noche con estrellas.
function noche(d) {
  const o = new T.Mesh(new T.SphereGeometry(40, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color(d.arriba ?? '#0a1030') }, b: { value: new T.Color(d.abajo ?? '#4a2f66') }, t: { value: 0 } }, vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b; uniform float t; varying vec3 q; float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } void main(){ vec3 v = normalize(q); float y = max(0., v.y); vec3 c = mix(b, a, 1. - exp(-y * 4.)); vec3 g = v * 90.; float k = h(floor(g)), e = smoothstep(.22, .0, length(fract(g) - .5)) * step(.982, k); c += e * (.5 + .5 * sin(t * 3. + k * 900.)) * smoothstep(.05, .4, y); gl_FragColor = vec4(c, 1.); }' })); o.renderOrder = -9; o.frustumCulled = false;
  return { o, animar: (t, c) => { o.material.uniforms.t.value = t; o.position.copy(c.position); } };
}
const TIPOS = { cachimba, humo, confeti, destellos, fuegos, cielo: noche };

export async function crearFiesta(lista, semilla, quien) {
  const o = new T.Group(), l = [], textos = [];
  for (const [i, d] of lista.entries()) {
    if (d.tipo === 'titulo') { await document.fonts.load('40px Oswald').catch(() => { }); const e = document.createElement('div'), H = innerHeight; e.style.cssText = `position:fixed;left:0;right:0;top:${(d.altura ?? .16) * 100}%;text-align:center;font-family:Oswald;line-height:1.02;pointer-events:none;opacity:0`;
      for (const [x, z] of d.lineas) { const f = document.createElement('div'), h = z * H; f.style.cssText = `position:relative;font-size:${h}px;letter-spacing:${h * .02}px`; const capa = c => { const s = document.createElement('span'); s.textContent = x; s.style.cssText = c; f.append(s); }; capa(`position:absolute;left:0;right:0;color:#5a1b06;-webkit-text-stroke:${h * .13}px #4a1405;text-shadow:0 ${h * .05}px ${h * .10}px rgba(0,0,0,.65)`); capa(`position:relative;background:linear-gradient(180deg,#fffbe0 8%,#ffe07a 34%,#f2a81d 56%,#fff0ae 66%,#e08a10 92%);-webkit-background-clip:text;background-clip:text;color:transparent`); e.append(f); }
      document.body.append(e); textos.push([e, d]); continue; }
    if (!TIPOS[d.tipo]) throw new Error(`No conozco el efecto de fiesta "${d.tipo}"`); const x = TIPOS[d.tipo](d, azarDe(semilla * 131 + i * 7919), quien); o.add(x.o); l.push(x);
  }
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#fffaf0;opacity:0;pointer-events:none'; document.body.append(flash);
  return { o, animar: (t, c) => l.forEach(x => x.animar(t, c)), pantalla(t, congela) {
    for (const [e, d] of textos) { const s = t - d.inicio, u = lim(s / .45, 0, 1), k = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; e.style.opacity = s > 0 ? Math.min(1, s * 8) : 0; e.style.transform = `scale(${(s > 0 ? k : 0) * (1 + .012 * Math.sin(Math.max(0, s - .5) * 2.4))}) rotate(-2deg)`; }
    flash.style.opacity = congela != null && t >= congela ? .75 * Math.exp(-(t - congela) * 9) : 0;
  } };
}
