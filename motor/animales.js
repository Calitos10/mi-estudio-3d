// Animales de la biblioteca: piel con esqueleto, pelaje pelo a pelo, ojos, caras y galope. La luz y las sombras son las de la pradera.
import * as T from 'three';
import { LUZ, solido, uni } from './pradera.js';

const rad = Math.PI / 180, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export async function cargarAnimal(nombre) {
  const base = `/biblioteca/animales/${nombre}/`, d = await (await fetch(base + 'animal.json')).json(), b = await (await fetch(base + d.modelo)).arrayBuffer(), K = { f: Float32Array, I: Uint32Array, B: Uint8Array, h: Int16Array };
  const at = {}; for (const [k, [off, n, t]] of Object.entries(d.partes)) at[k] = new K[t](b, off, n); return { ...d, nombre, at };
}
// Cada hueso gira en su sitio y arrastra a los que cuelgan de él. Postura: { hueso: { r: [grados], m: [metros], s: escala } }.
export function esqueleto(d) {
  const ix = Object.fromEntries(d.huesos.map(([n], i) => [n, i])), M = d.huesos.map(() => new T.Matrix4()), e = new T.Euler(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), a = new T.Matrix4();
  return { ix, M, colocar(pose, destino, fila = 0) {
    d.huesos.forEach(([n, padre, c], i) => { const x = pose[n] ?? {}, r = x.r ?? [0, 0, 0], m = x.m ?? [0, 0, 0], k = x.s ?? 1, [kx, ky, kz] = Array.isArray(k) ? k : [k, k, k]; q.setFromEuler(e.set(r[0] * rad, r[1] * rad, r[2] * rad, 'YXZ')); M[i].compose(p.set(c[0] + m[0], c[1] + m[1], c[2] + m[2]), q, s.set(kx, ky, kz)).multiply(a.makeTranslation(-c[0], -c[1], -c[2])); if (padre) M[i].premultiply(M[ix[padre]]); });
    M.forEach((m, i) => { const o = (fila * M.length + i) * 12, z = m.elements; for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) destino[o + f * 4 + c] = z[c * 4 + f]; });
  } };
}
const tejido = (n, filas) => { const a = new Float32Array(n * 3 * filas * 4), t = new T.DataTexture(a, n * 3, filas, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return { a, t }; };
export const sumar = (...ps) => { const r = {}; for (const p of ps) for (const [k, x] of Object.entries(p ?? {})) { const y = r[k] ??= {}; if (x.r) y.r = (y.r ?? [0, 0, 0]).map((v, i) => v + x.r[i]); if (x.m) y.m = (y.m ?? [0, 0, 0]).map((v, i) => v + x.m[i]); if (x.s != null) { const a = [x.s].flat(), b = [y.s ?? 1].flat(); y.s = [0, 1, 2].map(i => (a[i] ?? a[0]) * (b[i] ?? b[0])); } } return r; };

// ---- Caras: valores sencillos que se convierten en giros de huesos ----
// abre: boca (0 a 1). ojo / ojo_i / ojo_d: 0 cerrado, 1 abierto. bolsa: párpado de abajo. ceja: altura. enfado: inclina cejas y párpados. belfo: enseña los dientes.
export function cara({ abre = 0, ojo = .85, ojo_i, ojo_d, bolsa, ceja = 0, ceja_i, ceja_d, enfado = 0, belfo = 0, oreja = 0 } = {}, tipo) {
  const p = { mandibula: { r: [(tipo.boca ?? [-14, 30])[0] + abre * ((tipo.boca ?? [-14, 30])[1] - (tipo.boca ?? [-14, 30])[0]), 0, 0] } }, q = tipo.cara ?? {}, [z0, z1] = q.cierra ?? [8, 6]; // rendija que queda con el ojo cerrado, en grados
  for (const [s, k] of [['_i', 1], ['_d', -1]]) {
    const a = (s === '_i' ? ojo_i : ojo_d) ?? ojo, b = bolsa ?? a, c = (s === '_i' ? ceja_i : ceja_d) ?? ceja;
    p['parpado' + s] = { r: [-(z0 + (72 - z0) * a), 0, enfado * 24 * k] }; p['bolsa' + s] = { r: [z1 + (62 - z1) * b, 0, enfado * 5 * k] };
    p['ceja' + s] = { m: [-enfado * .012 * k, (c * .035 - Math.max(0, enfado) * .022) * (q.ceja ?? 1), enfado > 0 ? .006 : 0], r: [0, 0, enfado * 20 * k] }; p['belfo' + s] = { m: [belfo * .006 * k, belfo * .030, belfo * .006], r: [-belfo * 10, 0, belfo * 9 * k] }; p['oreja' + s] = { r: [-oreja * 30, 0, -oreja * 25 * k] };
  }
  return p;
}
// ---- Galope: f de 0 a 1 es una zancada. El lomo se encoge y se estira, y cada pata se dobla al recogerse. ----
export function galope(f, fuerza = 1) {
  const w = f * 2 * Math.PI, S = Math.sin, C = Math.cos, k = fuerza, p = {}, recoge = x => { const u = ((x / (2 * Math.PI)) % 1 + 1) % 1; return u < .5 ? 0 : S((u - .5) * 2 * Math.PI) ** 1.3; };
  for (const [s, d] of [['_i', 0], ['_d', .55]]) {
    const a = w + d, r = recoge(a), t = w + Math.PI * .88 + d * .7, q = recoge(t);
    p['hombro' + s] = { r: [(-6 - 44 * C(a)) * k, 0, 0] }; p['codo' + s] = { r: [(72 * r - 6 * Math.max(0, C(a))) * k, 0, 0] }; p['pata' + s] = { r: [(48 * r - 16 * Math.max(0, C(a)) + 18 * Math.max(0, -C(a))) * k, 0, 0] };
    p['muslo' + s] = { r: [(-10 - 42 * C(t)) * k, 0, 0] }; p['rodilla' + s] = { r: [(44 * q + 10 * Math.max(0, -C(t)) - 6) * k, 0, 0] }; p['corvejon' + s] = { r: [(-40 * q + 20 * Math.max(0, -C(t)) + 8 * C(t)) * k, 0, 0] }; p['pie' + s] = { r: [(34 * q + 22 * Math.max(0, -C(t))) * k, 0, 0] };
  }
  const flex = C(w + .15); p.raiz = { m: [0, (.05 + .085 * C(2 * w - .5)) * k, 0], r: [5 * S(w + .3) * k, 0, 0] }; p.lomo = { r: [-7 * flex * k, 0, 0] }; p.pecho = { r: [-6 * flex * k, 0, 0] }; p.cadera = { r: [13 * flex * k, 0, 0] }; p.cuello = { r: [(8 * flex + 4) * k, 0, 0] }; p.cabeza = { r: [(5 * flex - 6 - 4 * S(w + .3)) * k, 0, 0] };
  for (let i = 1; i < 5; i++) p['cola' + i] = { r: [(i === 1 ? 34 : -4) + 13 * S(w - i * .7) * k, 6 * S(w * 1 - i), 0] };
  return p;
}

// ---- Dibujo ----
const PIEL = `uniform sampler2D huesos; uniform float nh, fila, filas;
  #ifdef MANADA
  attribute vec2 fase; uniform float ritmo; uniform float reloj;
  #endif
  mat4 hueso(float i, float f){ int x = int(i + .5) * 3, y = int(f); vec4 a = texelFetch(huesos, ivec2(x, y), 0), b = texelFetch(huesos, ivec2(x + 1, y), 0), c = texelFetch(huesos, ivec2(x + 2, y), 0); return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
  mat4 piel(vec4 h, vec4 w, float f){ w /= max(w.x + w.y + w.z + w.w, .001); mat4 m = hueso(h.x, f) * w.x; if (w.y > .004) m += hueso(h.y, f) * w.y; if (w.z > .004) m += hueso(h.z, f) * w.z; if (w.w > .004) m += hueso(h.w, f) * w.w; return m; }
  float cual(){
  #ifdef MANADA
  return floor(fract(reloj * ritmo * (.94 + .12 * fract(fase.x * 7.3)) + fase.x) * filas);
  #else
  return fila;
  #endif
  }
  float tono(){
  #ifdef MANADA
  return fase.y;
  #else
  return 1.;
  #endif
  }
  mat4 mundo(){
  #ifdef USE_INSTANCING
  return modelMatrix * instanceMatrix;
  #else
  return modelMatrix;
  #endif
  }`;
const TINTE = `uniform vec4 tinte; uniform vec3 cic1, cic2; uniform float cicatriz; // tinte: color nuevo de la zona teñible, conservando sus luces y sombras
  vec3 tenir(vec3 c, float z){ float l = dot(c, vec3(.3, .55, .15)); return mix(c, tinte.rgb * (l / max(tinte.a, .001)), z * step(.001, tinte.a)); }
  float corte(vec3 p){ if (cicatriz < .5) return 0.; vec3 d = cic2 - cic1; float h = clamp(dot(p - cic1, d) / dot(d, d), 0., 1.); return step(cic1.z, p.z) * smoothstep(.026, .015, length((p - cic1 - d * h).xy) / (.45 + 2.2 * h * (1. - h))); }`;
const VARIA = 'varying vec3 vN, vC, vW; varying vec4 vB; varying float vA;';
const lista = (at, k, n, norm) => { const a = at[k], b = new T.BufferAttribute(a, n, norm); b.gpuType = undefined; return b; };
const comunes = (d, tej, v) => ({ ...uni, huesos: { value: tej.t }, nh: { value: d.huesos.length }, fila: { value: 0 }, filas: { value: tej.t.image.height }, ritmo: { value: v.ritmo ?? 1.9 }, tinte: { value: new T.Vector4(0, 0, 0, 0) }, cicatriz: { value: v.cicatriz ? 1 : 0 }, cic1: { value: new T.Vector3(...(v.cicatriz?.[0] ?? [0, 0, 0])) }, cic2: { value: new T.Vector3(...(v.cicatriz?.[1] ?? [0, 1, 0])) } });
function geoPiel(d, nivel) { const at = d.at, g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(at[nivel + '.i'], 1)); for (const [n, k, t, z] of [['position', 'p', 3, false], ['normal', 'n', 4, true], ['aC', 'c', 4, true], ['aH', 'h', 4, false], ['aW', 'w', 4, true], ['aB', 'b', 4, true]]) g.setAttribute(n, new T.BufferAttribute(at[`${nivel}.${k}`], t, z)); return g; }
const matPiel = (u, manada) => new T.ShaderMaterial({ uniforms: u, defines: manada ? { MANADA: 1 } : {}, vertexShader: `attribute vec4 aC, aH, aW, aB; ${PIEL} ${TINTE} ${VARIA} void main(){ float f = cual(); mat4 P = piel(aH, aW, f), M = mundo(); vec4 w = M * P * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(M) * mat3(P) * normal.xyz); vC = tenir(aC.rgb * aC.rgb, aB.y) * tono(); float k = corte(position); vC = mix(vC, vec3(.62, .22, .17), k); vA = aC.a; vB = aB; vB.z = k; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `${LUZ} ${VARIA} void main(){ gl_FragColor = vec4(alumbra(vC, normalize(vN), vW, vA, vB.x), 1.); }` });
const TIRA = (() => { const v = [], ix = [], N = 4; for (let i = 0; i < N; i++) v.push(-1, i / N, 0, 1, i / N, 0); v.push(0, 1, 0); for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ix.push(2 * N - 2, 2 * N - 1, 2 * N); return { p: new T.Float32BufferAttribute(v, 3), i: ix }; })();
const matPelo = (u, manada) => new T.ShaderMaterial({ uniforms: u, defines: manada ? { MANADA: 1 } : {}, side: T.DoubleSide, vertexShader: `attribute vec3 pP; attribute vec4 pT, pN, pC, pH, pW; ${PIEL} ${TINTE} uniform float tiempo, gordo, largo, gorra; uniform vec3 empuje; ${VARIA} varying vec3 vT; varying float vH;
    void main(){ float f = cual(); mat4 P = piel(pH, pW, f), M = mundo(); mat3 R = mat3(M) * mat3(P); vec3 n = normalize(R * pN.xyz), a = (M * P * vec4(pP, 1.)).xyz, t = R * (pT.xyz * 1.2) * largo; float h = position.y, l = length(t), k = corte(pP); if (pP.y > gorra) k = max(k, .75); l *= 1. - k; t *= 1. - k;
      vec3 v = vec3(sin(tiempo * 2.3 + a.x * 3.1 + a.y * 2.) + .5 * sin(tiempo * 5.1 + a.z * 6. + a.x * 9.), .3 * sin(tiempo * 3.7 + a.x * 5.), .4 * sin(tiempo * 2.9 + a.y * 4.)) * .10 + vec3(.05, 0., 0.); t += (v + empuje) * l * smoothstep(.02, .25, l) ;
      vec3 b = a + n * l * .42, c = a + t, p = mix(mix(a, b, h), mix(b, c, h), h), d = normalize(mix(b - a, c - b, h) + 1e-5); float z = max(0., -(viewMatrix * vec4(p, 1.)).z); vec3 o = normalize(cameraPosition - p), s = normalize(cross(d, o)); float g = max(pT.w * .01 * gordo, z * pixel * .55) * (1. - k * k * k);
      p += s * position.x * g * (h < .3 ? .75 + h * .8 : 1.) * (1. - h * h * .8) * .5; vW = p; vT = d; vH = h; vN = normalize(mix(n, normalize(n + d * .8), h)); vC = tenir(pC.rgb * pC.rgb, pN.w) * tono(); vA = pC.a; vB = vec4(min(1., l * 5.), 0., 0., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`.replace('uniform float tiempo', 'uniform float tiempo, pixel'),
  fragmentShader: `${LUZ} ${VARIA} varying vec3 vT; varying float vH; void main(){ gl_FragColor = vec4(alumbraPelo(vC, normalize(vN), normalize(vT), vW, vA, vH, vB.x), 1.); }` });
function geoPelo(d, n) { const at = d.at, g = new T.InstancedBufferGeometry(); g.setAttribute('position', TIRA.p); g.setIndex(TIRA.i); for (const [k, q, t, z] of [['pP', 'p', 3, false], ['pT', 't', 4, true], ['pN', 'n', 4, true], ['pC', 'c', 4, true], ['pH', 'h', 4, false], ['pW', 'w', 4, true]]) g.setAttribute(k, new T.InstancedBufferAttribute(at['pelo.' + q], t, z)); g.instanceCount = Math.min(n, d.pelos); return g; }
// Para la manada: pocos mechones gruesos, metidos en una sola malla que se repite. "cada" elige los pelos largos.
function geoMechones(d, n) { const at = d.at, T_ = at['pelo.t'], lar = []; for (let i = 0; i < d.pelos && lar.length < n; i++) { const l = Math.hypot(T_[i * 4], T_[i * 4 + 1], T_[i * 4 + 2]) / 32767 * 1.2; if (l > .12) lar.push(i); } const m = 5, forma = [-1, 0, 0, 1, 0, 0, -1, .5, 0, 1, .5, 0, 0, 1, 0], g = new T.BufferGeometry(), N = lar.length, ix = [], pos = new Float32Array(N * m * 3); lar.forEach((_, i) => { pos.set(forma, i * m * 3); const a = i * m; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a + 2, a + 3, a + 4); }); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(ix);
  for (const [k, q, t, z] of [['pP', 'p', 3, false], ['pT', 't', 4, true], ['pN', 'n', 4, true], ['pC', 'c', 4, true], ['pH', 'h', 4, false], ['pW', 'w', 4, true]]) { const o = at['pelo.' + q], a = new o.constructor(N * m * t); lar.forEach((j, i) => { for (let v = 0; v < m; v++) for (let c = 0; c < t; c++) a[(i * m + v) * t + c] = o[j * t + c]; }); g.setAttribute(k, new T.BufferAttribute(a, t, z)); } return g; }

const matOjo = (d, u) => new T.ShaderMaterial({ uniforms: { ...uni, ...u }, vertexShader: 'varying vec3 vL, vN, vW; void main(){ vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${LUZ} uniform vec3 iris, iris2, blanco; uniform vec2 mira; uniform float tam, pupila, sombraojo; varying vec3 vL, vN, vW;
    void main(){ vec3 l = normalize(vL), g = normalize(vec3(sin(mira.x) * cos(mira.y), sin(mira.y), cos(mira.x) * cos(mira.y))); vec3 ex = normalize(cross(vec3(0., 1., 0.), g)), ey = cross(g, ex); float a = acos(clamp(dot(l, g), -1., 1.)) / tam; vec2 q = vec2(dot(l, ex), dot(l, ey)); float an = atan(q.y, q.x);
      float fib = .75 + .25 * sin(an * 23. + sin(an * 7.) * 2.) * smoothstep(.2, .9, a) + .15 * sin(an * 41.); vec3 k = mix(iris, iris2, smoothstep(.55, .98, a)) * fib; k *= .75 + .6 * smoothstep(.5, -.9, q.y / sin(tam)); k = mix(vec3(.006, .004, .004), k, smoothstep(pupila - .05, pupila + .05, a)); vec3 b = blanco * (1. - .25 * smoothstep(1.8, 3.2, a)); k = mix(k, vec3(.02, .012, .01), smoothstep(.86, .97, a) * .85); k = mix(k, b, smoothstep(.97, 1.05, a));
      vec3 n = normalize(vN), o = normalize(cameraPosition - vW); float s = sombra(vW, n), ao = mix(1., .45, sombraojo * smoothstep(.15, .85, l.y)); vec3 c = k * (SOLC * s * (.35 + .65 * max(dot(n, SOL), 0.)) + ambiente(n) * 1.35) * ao; float fr = .03 + .5 * pow(clamp(1. - dot(n, o), 0., 1.), 5.); vec3 rf = reflect(-o, n); rf.y = abs(rf.y) * .7 + .08; c += cielo(normalize(rf)) * fr * ao * .8;
      vec3 r = reflect(-o, n), v = normalize(o + vec3(0., .001, 0.)), lado = normalize(cross(vec3(0., 1., 0.), v)), alto = cross(v, lado); vec2 h = vec2(dot(n, lado), dot(n, alto)); c += vec3(2.2, 2.1, 1.95) * smoothstep(.155, .125, length((h - vec2(-.30, .36)) * vec2(1., .92))); c += vec3(1.1, 1.05, 1.) * smoothstep(.065, .045, length(h - vec2(.27, -.28))) * .8; gl_FragColor = vec4(bruma(c, vW), 1.); }` });

// Un animal con todo el detalle.
export function crearAnimal(d, v = {}) {
  const raiz = new T.Group(), tej = tejido(d.huesos.length, 1), hue = esqueleto(d), u = comunes(d, tej, v), up = { ...u, gordo: { value: Math.sqrt(d.pelos / Math.max(1, Math.min(v.pelos ?? d.pelos, d.pelos))) }, largo: { value: v.largo ?? 1 }, empuje: { value: new T.Vector3() }, gorra: { value: v.gorra ?? 99 } }; if (v.color) { const c = new T.Color(v.color); u.tinte.value.set(c.r, c.g, c.b, v.base ?? d.base ?? .4); }
  const piel = new T.Mesh(geoPiel(d, v.nivel ?? 0), matPiel(u)), pelo = new T.Mesh(geoPelo(d, v.pelos ?? d.pelos), matPelo(up)); piel.frustumCulled = pelo.frustumCulled = false; pelo.userData.pelo = up; raiz.add(piel, pelo);
  const o = d.ojos, uo = o && { iris: { value: new T.Color(v.iris ?? o.iris) }, iris2: { value: new T.Color(v.iris2 ?? o.iris2) }, blanco: { value: new T.Color(o.blanco) }, tam: { value: o.tam_iris }, pupila: { value: o.pupila }, sombraojo: { value: o.sombra ?? 1 }, mira: { value: new T.Vector2() } }, cab = new T.Group(); cab.matrixAutoUpdate = false; raiz.add(cab);
  const ojos = (o?.lados ?? []).map(c => { const e = new T.Mesh(new T.SphereGeometry(o.radio, 48, 32), matOjo(d, { ...uo, mira: { value: new T.Vector2() } })); e.position.set(...c); e.scale.set(...(o.escala ?? [1, 1, 1])); cab.add(e); return e; });
  return { raiz, piel, pelo, cab, ojos, d, pelaje: up, poner(...ps) { hue.colocar(sumar(...ps), tej.a); tej.t.needsUpdate = true; cab.matrix.copy(hue.M[hue.ix.cabeza]); cab.matrixWorldNeedsUpdate = true; }, mirar(x, y, bizco = 0, pupila) { ojos.forEach((e, i) => { e.material.uniforms.mira.value.set(x + (i ? 1 : -1) * bizco, y); if (pupila) e.material.uniforms.pupila.value = pupila; }); }, hueso: n => hue.M[hue.ix[n]] };
}
// La manada: miles de ejemplares de verdad, cada uno en un momento distinto de su ciclo. En cada fotograma se dibujan solo los que se ven, con el detalle que pide su tamaño.
// sitios: [[x, z, giro, escala, fase, tono]]. ciclo: postura para f de 0 a 1. ritmo: ciclos por segundo.
const DETALLES = [{ px: 230, nivel: 1, mechones: 2600, gordo: 4.6 }, { px: 70, nivel: 1, mechones: 420, gordo: 11 }, { px: 26, nivel: 2, mechones: 90, gordo: 26 }, { px: 0, nivel: 3, mechones: 0 }];
export function crearManada(d, sitios, { cuadros = 32, ciclo = galope, ritmo = 1.9, ...v } = {}) {
  const tej = tejido(d.huesos.length, cuadros), hue = esqueleto(d), g = new T.Group(), n = sitios.length, y = new T.Vector3(0, 1, 0), q = new T.Quaternion(), m = new T.Matrix4(); for (let i = 0; i < cuadros; i++) hue.colocar(ciclo(i / cuadros), tej.a, i);
  const u = { ...comunes(d, tej, { ...v, ritmo }), reloj: uni.tiempo }, todas = sitios.map(s => m.compose(new T.Vector3(s[0], 0, s[1]), q.setFromAxisAngle(y, s[2]), new T.Vector3(s[3], s[3], s[3])).clone());
  const capas = DETALLES.map(({ px, nivel, mechones, gordo }) => { const fase = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2), mallas = [[geoPiel(d, nivel), matPiel(u, true)], ...(mechones ? [[geoMechones(d, mechones), matPelo({ ...u, gordo: { value: gordo }, largo: { value: 1.05 }, empuje: { value: new T.Vector3(...(v.empuje ?? [0, .1, -.35])) }, gorra: { value: 99 } }, true)]] : [])].map(([geo, mat]) => { geo.setAttribute('fase', fase); const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; if (px < 70) o.userData.sinSombra = true; g.add(o); return o; }); return { px, fase, mallas }; });
  const pie = new T.InstancedMesh(new T.PlaneGeometry(1.9, 3.6).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(.045, .035, .012, .62 * smoothstep(1., .15, length(u))); }' }), n); pie.frustumCulled = false; pie.userData.sinSombra = true; g.add(pie);
  const w = new T.Vector3(), h = new T.Matrix4();
  return { o: g, cuantos: n, colocar(c, alto) { // la sombra de contacto va un poco hacia el lado contrario al sol
    g.updateMatrixWorld(true); h.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).multiply(g.matrixWorld); const e = h.elements, usa = capas.map(() => 0), px = 2 * Math.tan(c.fov * Math.PI / 360) / alto; let p = 0;
    sitios.forEach((s, i) => { w.set(s[0], 1, s[1]); const W = e[3] * w.x + e[7] * w.y + e[11] * w.z + e[15], z = Math.max(W, .5), X = (e[0] * w.x + e[4] * w.y + e[8] * w.z + e[12]) / z, Y = (e[1] * w.x + e[5] * w.y + e[9] * w.z + e[13]) / z, mar = 1 + 3.2 * s[3] / z / Math.tan(c.fov * Math.PI / 360) / Math.min(1, c.aspect); if (W < -2.5 || Math.abs(X) > mar || Math.abs(Y) > mar) return;
      const t = 1.95 * s[3] / (z * px), k = capas.findIndex(x => t >= x.px), a = capas[k], j = usa[k]++; a.mallas.forEach(o => o.setMatrixAt(j, todas[i])); a.fase.setXY(j, s[4], s[5] ?? 1); pie.setMatrixAt(p++, h2.copy(todas[i]).setPosition(s[0] + .35, .035, s[1] - .2)); });
    capas.forEach((a, k) => { a.fase.needsUpdate = true; a.mallas.forEach(o => { o.count = usa[k]; o.visible = usa[k] > 0; o.instanceMatrix.needsUpdate = true; }); }); pie.count = p; pie.instanceMatrix.needsUpdate = true; return usa; } };
}
const h2 = new T.Matrix4();
// Filas apretadas frente a z = 0 y hacia el fondo. "hueco" deja libre el sitio de los leones con todo el detalle: [[x, z, radio]].
export function formar(n, azar, { desde = -4, ancho = 15, crece = .9, paso = 2.5, entre = 1.55, hueco = [], centro = 0, giro = .16 } = {}) {
  const r = []; for (let f = 0; r.length < n; f++) { const k = Math.min(n - r.length, Math.round(ancho + f * crece)), co = (azar() - .5) * entre * 1.6; for (let i = 0; i < k; i++) { const x = centro + (i - (k - 1) / 2 + (azar() - .5) * .8) * entre + co, z = desde - f * paso - azar() * 1.3, a = (azar() - .5) * 2 * giro, e = .9 + azar() * .24, fa = azar(), to = .80 + azar() * .34; if (!hueco.some(h => Math.hypot(x - h[0], (z - h[1]) * .6) < h[2])) r.push([x, z, a, e, fa, to]); } }
  return r;
}
