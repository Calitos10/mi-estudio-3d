// Ciudad de noche: pocos módulos horneados que se repiten. De cerca, con marco, cortina y cuarto; de lejos, la foto de ese mismo módulo con la luz calculada ventana a ventana.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { crearActor } from './actores.js';
import { crearEspejo } from './capas.js';
import { crearBotones, crearCalcas } from './espacio.js';
const G = Math.PI / 180, V = a => new T.Vector3(...a), val = value => ({ value }), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = x => { x = lim(x); return x * x * (3 - 2 * x); }, col = c => new T.Color(c);
const ANCHO = 3, ALTO = 3.3, ESQ = 1.2, TIPOS = ['ladrillo', 'metal', 'balcon'], CAPAS = ['luna', 'ambar', 'sol'], EV = 6, ES = 6;

// ---- Luz común a todo: cielo, bruma, luna, sol, farolas y qué ventanas están encendidas ----
const COMUN = `
uniform float baja, t, dia, luna, altSol, den, altNiebla, base, ambar, solF; uniform vec3 dL, dS, cenitN, horizN, lunaC, solC, focoC, focoP; uniform vec4 ev[${EV}], evC[${EV}], evD[${EV}], es[${ES}], esC[${ES}], fa; uniform float faB, faF, esT[${ES}];
float hz(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * nz(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec3 cielo(vec3 d){ float y = max(d.y, 0.); vec3 n = mix(horizN, cenitN, smoothstep(0., .55, y));
  float s = max(dot(normalize(vec3(d.x, max(d.y, 0.), d.z)), dS), 0.); vec3 a = mix(vec3(.36, .36, .56), vec3(1.02, .52, .28), pow(s, 4.)); a = mix(a, vec3(.14, .30, .66), smoothstep(.03, .36, y)); a += vec3(1.25, .62, .22) * (pow(s, 14.) * .34 + pow(s, 90.) * .8); return mix(n, a, dia); }
vec3 bruma(vec3 c, vec3 P){ vec3 v = P - cameraPosition; float R = length(v); v /= R; float dy = v.y * R, k = abs(dy) < .5 ? 1. : (1. - exp(-dy / altNiebla)) / (dy / altNiebla); float o = R * den * (exp(-max(cameraPosition.y, 0.) / altNiebla) * k * baja * (.55 + .9 * nz(P.xz * .011 + P.y * .01 + t * .02)) + .22);
  return mix(cielo(normalize(vec3(v.x, max(v.y, 0.) * .6 + .015, v.z))) * mix(1., .80, dia), c, exp(-pow(o, 1.25))); }
// Encendida o no: x para esta ventana, y la media de su zona (para cuando de lejos ya no se distinguen).
vec2 encendida(float h, float h2, vec3 C){ vec2 on = vec2(step(1. - base, h), base); 
  for (int i = 0; i < ${EV}; i++) { if (evD[i].x <= 0.) continue; float D = distance(C, evC[i].xyz); if (D > evD[i].y) continue; float k = t - ev[i].x - ev[i].y * h2 - (ev[i].z > 0. ? D / ev[i].z : 0.), u = smoothstep(0., evD[i].x, k); if (k <= 0.) continue; float f = evD[i].z > 0. && u < 1. ? step(.0, sin(k * 90. + h * 40.)) * .8 + .2 : 1.; on.x = mix(on.x, evC[i].w, u * step(1. - ev[i].w, fract(h * 7.31 + evD[i].w))  * f); on.y = mix(on.y, evC[i].w, u * ev[i].w); }
  return on; }
vec4 especial(vec3 C){ for (int i = 0; i < ${ES}; i++) if (es[i].w >= 0. && abs(C.y - es[i].y) < 1.2 && distance(C, es[i].xyz) < esC[i].w) return vec4(esC[i].rgb * es[i].w, 1. + esT[i]); return vec4(0.); }
// "tinte": cuánto cede el color del papel, las cortinas y los muebles ante el de la luz (0 nada, 1 del todo).
vec3 tenir(vec3 a, float k){ return mix(a, vec3(dot(a, vec3(.36, .50, .14))) * 1.15, clamp(k, 0., 1.)); }
vec3 tonoAmbar(float h){ return mix(vec3(1.12, .72, .40), vec3(1.05, .98, .86), h) * (.55 + .75 * fract(h * 13.7)); }
float farolaOn(vec2 p){ float D = floor(distance(p, fa.zw) / 24.) * 24., k = t - fa.x - D / max(fa.y, .01); return max(faB, step(0., k) * (k < .35 ? step(0., sin(k * 80.)) * .7 + .15 : 1.)); }
vec2 farolaCerca(vec3 P){ float sx = abs(P.x), sg = P.x < 0. ? -1. : 1., x; if (sx < 48.) x = 16.55; else { float c = 78. + 68. * floor((sx - 78.) / 68. + .5); x = c + (sx < c ? -6.15 : 6.15); } float a = P.z > 0. ? P.z - 18. : -P.z, m = mod(a, 76.), q = a - m + 10. + 20. * clamp(floor((m - 10.) / 20. + .5), 0., 2.); return vec2(sg * x, P.z > 0. ? q + 18. : -q); }
vec3 farol(vec3 P, vec3 n){ if (faF <= 0. || P.y > 30.) return vec3(0.); vec2 f = farolaCerca(P); vec3 L = vec3(f.x, 6., f.y) - P; float d2 = dot(L, L); L /= sqrt(d2); return vec3(1., .60, .27) * faF * farolaOn(f) * (max(dot(n, L), 0.) * .85 + .15) * smoothstep(0., .25, L.y + .25) * 95. / (d2 + 5.) * exp(-d2 / 700.); }
// mL y mS: lo horneado con luna y con sol.
vec3 alumbra(vec3 mL, vec3 mS, vec3 P, vec3 n){ float ao = mix(.34, 1., smoothstep(-6., 75., P.y)), so = smoothstep(altSol - 16., altSol + 16., P.y + (hz(floor(P.xz / 41.)) - .5) * 70.);
  float g = dot(mL, vec3(.3, .5, .2)); vec3 c = mix(vec3(g), mL, .30) * lunaC * luna * (.30 + 1.15 * max(dot(n, dL), 0.)) * ao + mS * solF * (vec3(.22, .36, .78) * ao + solC * 2.6 * max(dot(n, vec3(.93, .30, .19)), 0.) * so); vec3 pig = mix(vec3(g), mL * vec3(1.25, 1., .72), .6) * 1.5; c += pig * farol(P, n);
  vec3 L = focoP - P; float d2 = dot(L, L); c += pig * focoC * (max(dot(n, L / sqrt(d2)), 0.) + .12) / (2.5 + d2 * .05); return c; }
// Lo que refleja un cristal de esta ciudad: cielo y, debajo, la fachada oscura de enfrente.
vec3 enfrente(vec3 R){ float az = atan(R.x, R.z) * 9., b = .16 + .55 * hz(vec2(floor(az), 3.)); vec3 c = cielo(R); return mix(cielo(vec3(R.x, 0., R.z)) * .16, c, smoothstep(b - .02, b + .02, R.y)); }
vec3 tope(vec3 c){ return c * min(1., 9. / max(max(c.r, max(c.g, c.b)), .001)); }
`;
const NIEBLA_FIN = `c = bruma(c, vP); gl_FragColor = vec4(c, 1.);`;

// Material de una pieza horneada. ventana: el ámbar lo decide la propia ventana; si no, lo trae cada copia.
function materialPieza(mapas, u, ventana, hueco) {
  return new T.ShaderMaterial({ side: T.FrontSide, uniforms: { ...u, mL: val(mapas.luna), mA: val(mapas.ambar), mS: val(mapas.sol), hueco: val(new T.Vector4(...(hueco || [0, 0, 0, 0]))) }, defines: { ...(ventana && { VENTANA: 1 }), ...(hueco && { HUECO: 1 }) },
    vertexShader: `attribute vec4 color, iC, iD; varying vec4 vB; varying vec2 vUv; varying vec3 vP, vN; varying vec3 vA, vL; varying float vT, vK; varying vec3 vO; ${COMUN}
      void main(){ vK = 0.; vL = position; { mat4 I = modelMatrix * instanceMatrix; vO = transpose(mat3(I)) * (cameraPosition - I[3].xyz); } vB = color; vUv = vec2(uv.x, 1. - uv.y); mat4 M = modelMatrix * instanceMatrix; vec4 p = M * vec4(position, 1.); vP = p.xyz; vN = mat3(M) * normal; vT = iD.a;
        #ifdef VENTANA
        vec4 e = especial(iC.xyz); float h = hz(iD.xy), h2 = hz(iD.yx + 5.); vA = e.a > .5 ? e.rgb : tonoAmbar(h2) * encendida(h, h2, iC.xyz).x * ambar; vK = max(0., e.a - 1.);
        #else
        vA = iD.rgb * (iC.w > .5 ? farolaOn(iC.xz) * faF : 1.);
        #endif
        gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform sampler2D mL, mA, mS; varying vec4 vB; varying vec2 vUv; varying vec3 vP, vN; varying vec3 vA, vL; varying float vT, vK; varying vec3 vO; uniform vec4 hueco; ${COMUN}
      void main(){
        #ifdef HUECO
        if (vL.z < -.32) { vec3 d = vL - vO; vec3 q = vO + d * ((hueco.w - vO.z) / d.z); if (abs(q.x) > hueco.x * .5 + .04 || abs(q.y - hueco.z) > hueco.y * .5 + .05) discard; } // el cuarto solo existe a través del cristal
        #endif
        vec3 n = normalize(vN), V = normalize(cameraPosition - vP); vec3 a = tenir(tope(texture2D(mA, vUv).rgb), vK);
        #ifdef VENTANA
        a *= 1. - smoothstep(-.32, -.22, vL.z) * smoothstep(.95, 1.2, abs(vL.x)); // que la luz del cuarto no asome por las juntas
        #endif
        vec3 tin = vec3(.92 + .16 * fract(vT * 3.7), .97 + .06 * fract(vT * 5.3), .92 + .16 * fract(vT * 9.1)) * (.55 + .8 * fract(vT * 17.3));
        vec3 c = alumbra(texture2D(mL, vUv).rgb * tin, texture2D(mS, vUv).rgb * tin, vP, n); float mono = step(vA.r * .35, vA.g) * step(vA.b, vA.r * 1.05); c += mix(vec3(dot(a, vec3(.42))), a, mono) * vA;
        float r = vB.a, f = pow(1. - clamp(dot(n, V), 0., 1.), 5.); if (r < .7) c += enfrente(reflect(-V, n)) * (vB.rgb + (max(vec3(1. - r), vB.rgb) - vB.rgb) * f) * (1. - r) * mix(.8, .4, dia);
        ${NIEBLA_FIN} }` });
}
// Cristal de cada ventana: reflejo, dos brillos inclinados y polvo en el borde.
const materialCristal = u => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: u,
  vertexShader: `attribute vec4 iC, iD; varying vec3 vP, vN, vA; varying vec2 q; varying float vH; ${COMUN} void main(){ q = uv; vec4 p = instanceMatrix * vec4(position, 1.); vP = p.xyz; vN = mat3(instanceMatrix) * vec3(0., 0., 1.); vec4 e = especial(iC.xyz); float h = hz(iD.xy), h2 = hz(iD.yx + 5.); vH = h2; vA = e.a > .5 ? e.rgb : tonoAmbar(h2) * encendida(h, h2, iC.xyz).x; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `varying vec3 vP, vN, vA; varying vec2 q; varying float vH; ${COMUN} void main(){ vec3 V = normalize(cameraPosition - vP), n = normalize(vN + .010 * (vec3(nz(vP.xy * 1.3 + vP.z), nz(vP.yz * 1.3 + 9.), 0.) - .5)); float NV = clamp(dot(n, V), 0., 1.), F = .05 + .95 * pow(1. - NV, 5.), on = clamp(max(vA.r, vA.g), 0., 1.);
    vec3 c = enfrente(reflect(-V, n)) * F * 1.15; float d = q.x * .8 + q.y * .5 + V.x * .7 + vH * .4, s = smoothstep(0., .03, fract(d) - .30) * smoothstep(0., .03, .44 - fract(d)) + .6 * smoothstep(0., .02, fract(d) - .50) * smoothstep(0., .02, .54 - fract(d)); vec2 e = min(q, 1. - q); float po = smoothstep(.10, 0., min(e.x, e.y)) * (.4 + .6 * fb(q * 9. + vH * 30.));
    c += cielo(vec3(0., .5, .5)) * (s * .10 + po * .22 + .02) * (1. - .6 * on); float a = .10 + .30 * po * (1. - .5 * on); float k = exp(-pow(length(cameraPosition - vP) * den * .8, 1.25)); gl_FragColor = vec4(c * k, a * k); }` });

// ---- Piezas ----
async function cargarPieza(n, d) {
  const b = `/biblioteca/objetos/${n}/`, gl = new GLTFLoader(), ex = new EXRLoader(), malla = async f => { const m = (await gl.loadAsync(b + f)).scene; m.updateMatrixWorld(true); let q; m.traverse(o => { if (o.isMesh) q = o; }); return q.geometry.clone().applyMatrix4(q.matrixWorld); };
  const [geo, lejos, ...ts] = await Promise.all([malla(d.modelo), d.lejos ? malla(d.lejos) : null, ...CAPAS.map(async k => { const t = await ex.loadAsync(b + d.pases.cuerpo[k]); t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })]);
  for (const g of d.tapa ? [geo, lejos] : []) if (g) { // cuadro añadido: tapa dos caras que coinciden en el modelo y se pisan
    const n = g.attributes.position.count, mas = (k, v) => { const a = g.attributes[k], z = a.itemSize, q = new a.array.constructor((n + 4) * z); q.set(a.array.subarray(0, n * z)); for (let i = 0; i < 4; i++) for (let j = 0; j < z; j++) q[(n + i) * z + j] = v ? v[i][j] : a.array[d.tapa.como * z + j]; g.setAttribute(k, new T.BufferAttribute(q, z, a.normalized)); };
    for (const k of Object.keys(g.attributes)) mas(k, { position: d.tapa.pos, uv: d.tapa.uv, normal: Array(4).fill([0, 1, 0]) }[k]); const i = Array.from(g.index.array); i.push(n, n + 1, n + 2, n, n + 2, n + 3); g.setIndex(i);
  }
  return { d, geo, lejos, mapas: Object.fromEntries(CAPAS.map((k, i) => [k, ts[i]])) };
}
class Copias { // un objeto repetido muchas veces, con su versión ligera
  constructor(s, geo, mat, n) { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const [k, v] of Object.entries(geo.attributes)) g.setAttribute(k, v); this.c = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.d = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('iC', this.c); g.setAttribute('iD', this.d); this.x = new T.InstancedMesh(g, mat, n); this.x.frustumCulled = false; this.max = n; this.n = 0; s.add(this.x); }
  pon(m, c, d) { if (this.n >= this.max) return; this.x.setMatrixAt(this.n, m); this.c.array.set(c, this.n * 4); this.d.array.set(d, this.n * 4); this.n++; }
  fin() { this.x.count = this.n; this.x.visible = this.n > 0; this.x.instanceMatrix.needsUpdate = this.c.needsUpdate = this.d.needsUpdate = true; this.n = 0; }
}
// Foto de frente de cada módulo, una por capa de luz: es lo que se ve de lejos.
function fotos(r, lista) {
  const L = 512, n = lista.length, tono = r.toneMapping; r.toneMapping = T.NoToneMapping; const sale = {}, rt = new T.WebGLRenderTarget(L, L, { type: T.FloatType, samples: 4 }), antes = r.getClearColor(new T.Color()), px = new Float32Array(L * L * 4);
  for (const k of CAPAS) {
    const todo = new Uint16Array(L * L * 4 * n);
    lista.forEach((p, i) => { const [w, h] = p.d.paso, e = new T.Scene(), c = new T.OrthographicCamera(-w / 2, w / 2, h, 0, .1, 40); c.position.set(0, 0, 20); const m = new T.ShaderMaterial({ uniforms: { m: val(p.mapas[k]) }, vertexShader: 'varying vec2 u; void main(){ u = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D m; varying vec2 u; void main(){ vec3 c = texture2D(m, u).rgb; gl_FragColor = vec4(c * min(1., 6. / max(max(c.r, max(c.g, c.b)), .001)), 1.); }' });
      e.add(new T.Mesh(p.geo, m)); r.setRenderTarget(rt); r.setClearColor('#000', 1); r.clear(); r.render(e, c); r.readRenderTargetPixels(rt, 0, 0, L, L, px); const o = i * L * L * 4; for (let j = 0; j < px.length; j++) todo[o + j] = T.DataUtils.toHalfFloat(px[j]); });
    const t = sale[k] = new T.DataArrayTexture(todo, L, L, n); t.type = T.HalfFloatType; t.format = T.RGBAFormat; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  }
  r.setRenderTarget(null); r.setClearColor(antes, 1); r.toneMapping = tono; rt.dispose(); return sale;
}

// ---- Plano de la ciudad: manzanas de 52 x 60 m; la avenida (x = 0) acaba en el edificio de tres plantas ----
export function planoCiudad(d, azar) {
  const l = [], pon = (x, z, nx, nz, ny, tipo, y0 = 0, extra) => { l.push({ x, z, nx, nz, ny, tipo, y0, W: nx * ANCHO + 2 * ESQ, L: nz * ANCHO + 2 * ESQ, H: ny * ALTO, sem: 1 + l.length, ...extra }); return l.at(-1); };
  const torre = (x, z, nx, nz, ny, tipo, e) => { const r = azar(); if (!e?.recta && ny > 34 && nx > 4 && nz > 4 && r < .62) { const b = Math.round(ny * (.55 + r * .4)); pon(x, z, nx, nz, b, tipo, 0, { ...e, sigue: true }); const m = Math.round((ny - b) * .55), alta = nx > 5 && nz > 5 && m > 5; pon(x, z, nx - 2, nz - 2, alta ? m : ny - b, tipo, b * ALTO, alta ? { ...e, sigue: true } : e); if (alta) pon(x, z, nx - 4, nz - 4, ny - b - m, tipo, (b + m) * ALTO, e); } else pon(x, z, nx, nz, ny, tipo, 0, e); };
  // Los que se reconocen siempre: el de tres plantas, sus dos vecinos y el de detrás.
  pon(0, -9.2, 3, 3, 3, 0, 0, { nombre: 'tres', rojiza: 1 }); torre(-14.3, -13.3, 4, 6, d.vecinos?.[0] ?? 46, 0, { nombre: 'izq', recta: true }); torre(14.3, -13.3, 4, 6, d.vecinos?.[1] ?? 58, 1, { nombre: 'der', recta: true }); torre(0, -38, 12, 6, 84, 2, { nombre: 'fondo', recta: true });
  const N = d.lado ?? 13;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let j = -N; j < (d.detras ?? 8); j++) {
    const xa = 21.5 + 68 * i, za = j >= 0 ? 21.5 + 76 * j : 76 * (j + 1) - 56.5; let n1 = 4 + Math.floor(azar() * 4), n2 = 13 - n1 - (azar() < .4 ? 1 : 0); n2 = Math.max(4, Math.min(7, n2)); if (n1 + n2 > 13) n1 = 13 - n2;
    for (const [c, nx] of [[0, n1], [1, n2]]) { const W = nx * 3 + 2.4, x = c ? xa + 45 - W / 2 : xa + W / 2; let m1 = 5 + Math.floor(azar() * 5), m2 = Math.min(9, 15 - m1);
      for (const [f, nz] of [[0, m1], [1, m2]]) { const L = nz * 3 + 2.4, z = f ? za + 53 - L / 2 : za + L / 2, q = azar(); torre(s * x, z, nx, nz, Math.round(24 + 62 * azar() ** 1.5 + (azar() < .16 ? 46 : 0)), q < .44 ? 0 : q < .72 ? 1 : 2, i === 0 && j === 0 && c === 0 && f === 0 ? { nombre: s < 0 ? 'cerca' : 'cercaD', recta: true } : undefined); } }
  }
  return l;
}
// Dónde está la ventana [columna, fila] de una cara: 0 mira a +z, 1 a +x, 2 a -z, 3 a -x.
function casilla(b, cara, i, j) {
  const fw = cara % 2 ? b.L : b.W, hd = (cara % 2 ? b.W : b.L) / 2, u = -fw / 2 + ESQ + ANCHO * (i + .5), a = cara * Math.PI / 2, c = [1, 0, -1, 0][cara], s = [0, 1, 0, -1][cara];
  return { m: new T.Matrix4().makeRotationY(a).setPosition(b.x + u * c + hd * s, b.y0 + j * ALTO, b.z - u * s + hd * c), C: [b.x + u * c + hd * s, b.y0 + (j + .5) * ALTO, b.z - u * s + hd * c], k: [i + cara * 17 + b.sem, j + Math.round(b.y0 / ALTO) + b.sem * 3] };
}

export async function crearCiudad(r, s, e, p, azar, { objetos, actores = {}, semilla = 1 }) {
  const d = { ...e.ciudad, ...p.ciudad }, P = Object.fromEntries(await Promise.all(Object.keys(objetos).map(async n => [n, await cargarPieza(n, objetos[n])]))), torres = planoCiudad(d, azar), por = Object.fromEntries(torres.filter(b => b.nombre).map(b => [b.nombre, b]));
  const u = { t: val(0), dia: val(0), luna: val(1), altSol: val(200), den: val(.002), baja: val(1), altNiebla: val(d.alto_niebla ?? 30), base: val(d.encendidas ?? 0), ambar: val(1), solF: val(0), dL: val(V(d.dir_luna ?? [-.78, .52, .36]).normalize()), dS: val(V(d.dir_sol ?? [.23, .10, -.96]).normalize()), cenitN: val(col('#04091c')), horizN: val(col('#1b3468')), lunaC: val(col('#7fa6f2')), solC: val(col('#ff9c52')), focoC: val(new T.Color(0, 0, 0)), focoP: val(new T.Vector3(0, -999, 0)),
    ev: val([]), evC: val([]), evD: val([]), es: val([]), esC: val([]), esT: val([]), fa: val(new T.Vector4(1e6, 100, 0, 0)), faB: val(0), faF: val(0) };
  // Ventanas con nombre: la de TÚ, la 404, la última y el ático.
  const sitio = n => { const q = e.ciudad.ventanas[n]; if (!q) throw new Error(`No existe la ventana "${n}"`); if (q.pos) { const m = new T.Matrix4().makeRotationY((q.giro ?? 0) * G).setPosition(...q.pos); return { m, C: [q.pos[0], q.pos[1] + ALTO / 2, q.pos[2]] }; } return casilla(por[q.torre], q.cara, ...q.celda); };
  for (let i = 0; i < EV; i++) { const q = d.cambios?.[i], C = q?.centro ? (typeof q.centro === 'string' ? sitio(q.centro).C : q.centro) : [0, 0, 0]; u.ev.value.push(new T.Vector4(q?.inicio ?? 0, q?.reparto ?? 0, q?.vel ?? 0, q?.parte ?? 1)); u.evC.value.push(new T.Vector4(...C, q?.a ?? 1)); u.evD.value.push(new T.Vector4(q ? q.dura ?? .12 : 0, q?.radio ?? 1e6, q?.falla ? 1 : 0, (q?.semilla ?? 0) * .173)); }
  const esp = (d.especiales ?? []).map(q => ({ ...q, C: sitio(q.ventana).C, c: col(q.color ?? '#ffffff') })); for (let i = 0; i < ES; i++) { u.es.value.push(new T.Vector4(...(esp[i]?.C ?? [0, -9e3, 0]), esp[i] ? 0 : -1)); u.esC.value.push(new T.Vector4(...(esp[i] ? esp[i].c.toArray() : [0, 0, 0]), esp[i]?.radio ?? 1.2)); u.esT.value.push(esp[i]?.tinte ?? 0); }
  if (d.farolas) { u.faB.value = d.farolas.base ?? 0; u.faF.value = d.farolas.fuerza ?? 1; if (d.farolas.inicio != null) u.fa.value.set(d.farolas.inicio, d.farolas.vel ?? 300, ...(d.farolas.centro ?? [0, 0])); }

  // Copias de cerca
  const tipos = [...TIPOS, 'bajo'], mats = {}, cop = {}, nueva = (n, max, ventana) => { mats[n] ??= materialPieza(P[n].mapas, u, ventana, n === 'ventana-404' && P[n].d.cristal); const cerca = new Copias(s, P[n].geo, mats[n], P[n].lejos ? max : max * 3); return cop[n] = { cerca, lejos: P[n].lejos ? new Copias(s, P[n].lejos, mats[n], max * 4) : cerca }; };
  tipos.forEach(n => nueva('fachada-' + n, 420, n !== 'bajo')); for (const [n, m] of [['cornisa', 500], ['farola', 60], ['semaforo', 30], ['viaducto', 40], ['vagon', 6], ['estacion', 6], ['azotea-404', 1], ['deposito', 60]]) if (P[n]) nueva(n, m); nueva('ventana-404', 1, true);
  const mc = materialCristal(u), hoja = q => { const g = new T.PlaneGeometry(q[0], q[1]); g.translate(0, q[2], q[3]); return g; }, vidrio = Object.fromEntries(TIPOS.map(n => [n, new Copias(s, hoja(P['fachada-' + n].d.cristal), mc, 900)])); vidrio['404'] = new Copias(s, hoja(P['ventana-404'].d.cristal), mc, 1); for (const v of Object.values(vidrio)) v.x.renderOrder = 5;

  // De lejos: una caja por torre
  const foto = fotos(r, [...tipos.map(n => P['fachada-' + n]), ...TIPOS.map(n => P['esquina-' + n])]), cajas = [], caja = (x, y, z, w, h, l, tipo, sem, tinte = 0) => cajas.push([x, y, z, sem, w, h, l, tipo, tinte]);
  for (const b of torres) { caja(b.x, b.y0, b.z, b.W, b.H, b.L, b.tipo, b.sem, b.rojiza ? .137 : hz(b.sem)); if (b.nombre === 'tres') continue; const y = b.y0 + b.H; caja(b.x, y + .44, b.z, b.W + 1.7, .42, b.L + 1.7, 8, b.sem); caja(b.x, y, b.z, b.W + .5, .44, b.L + .5, 8, b.sem); caja(b.x, y + .8, b.z, b.W, .8, b.L, 8, b.sem); if (b.sigue) continue; if (b.sem % 3 !== 1) caja(b.x + b.W * .2, y, b.z - b.L * .15, 5.5, 4.2, 5, 9, b.sem); if (b.sem % 4 === 0) caja(b.x - b.W * .22, y, b.z - b.L * .2, 3.2, 2.4, 6.5, 9, b.sem);
    for (let i = 0; i < 3; i++) { const q = hz(b.sem * 3.1 + i * 7.7), w = hz(b.sem * 5.3 + i * 3.1); caja(b.x + (q - .5) * (b.W - 4), y, b.z + (w - .5) * (b.L - 4), 1.6 + q * 1.6, 1.1 + w, 1.5 + w * 2, 8.8, b.sem); }
    if (b.ny > 40 && b.sem % 2) { caja(b.x, y, b.z, b.W * .55, 5.5, b.L * .55, 9, b.sem); caja(b.x, y + 5.5, b.z, 1.1, 9, 1.1, 9, b.sem); caja(b.x, y + 14.5, b.z, .45, 6 + b.sem % 11, .45, 9, b.sem); } }
  const gc = new T.InstancedBufferGeometry(), bx = new T.BoxGeometry(1, 1, 1); bx.translate(0, .5, 0); gc.index = bx.index; for (const k of ['position', 'normal']) gc.setAttribute(k, bx.attributes[k]);
  gc.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(cajas.flatMap(q => q.slice(0, 4))), 4)); gc.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(cajas.flatMap(q => q.slice(4, 8))), 4)); gc.setAttribute('tt', new T.InstancedBufferAttribute(new Float32Array(cajas.map(q => q[8])), 1)); gc.instanceCount = cajas.length;
  const uL = { ...u, fL: val(foto.luna), fA: val(foto.ambar), fS: val(foto.sol), ojo: val(new T.Vector3()), lod: val(46), lodC: val(80) };
  const lejos = new T.Mesh(gc, new T.ShaderMaterial({ uniforms: uL, vertexShader: 'attribute vec4 a, b; attribute float tt; varying vec3 vP, O; flat varying vec3 vN; flat varying vec4 vA, vB; flat varying float vT; void main(){ vec3 q = position * b.xyz; O = q; vP = q + a.xyz; vN = normal; vA = a; vB = b; vT = tt; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray fL, fA, fS; uniform vec3 ojo; uniform float lod, lodC; varying vec3 vP, O; flat varying vec3 vN; flat varying vec4 vA, vB; flat varying float vT; ${COMUN}
      void main(){ vec3 n = vN, V = normalize(cameraPosition - vP), c; float tipo = vB.w;
        if (abs(n.y) > .5 || tipo > 7.5) { vec3 al = tipo > 8.5 ? vec3(.10, .055, .045) : tipo > 7.5 ? vec3(.20, .195, .18) : vec3(.05, .053, .06); if (n.y > .5) al = mix(vec3(.030, .033, .038), vec3(.062, .064, .068), fb(vP.xz * .45)) * (1. - .35 * step(.93, max(fract(vP.x / 3.), fract(vP.z / 4.)))); else if (n.y < -.5) al *= .35;
          if (tipo > 7.5 && tipo < 8.5 && abs(n.y) < .5) { if (distance(ojo, vec3(clamp(ojo.x, vA.x - vB.x * .5, vA.x + vB.x * .5), vA.y, clamp(ojo.z, vA.z - vB.z * .5, vA.z + vB.z * .5))) < lodC) discard; float uu = abs(n.x) > .5 ? O.z : O.x; al *= .7 + .3 * step(.3, fract(uu / .6)); } else if (tipo > 7.5 && tipo < 8.5 && distance(ojo, vec3(clamp(ojo.x, vA.x - vB.x * .5, vA.x + vB.x * .5), vA.y, clamp(ojo.z, vA.z - vB.z * .5, vA.z + vB.z * .5))) < lodC) discard;
          if (tipo > 8.5 && abs(n.y) < .5 && min(vB.x, vB.z) > 1.4) { float uu = abs(n.x) > .5 ? O.z : O.x, an = abs(n.x) > .5 ? vB.z : vB.x, y = O.y / vB.y, px = max(fwidth(uu), fwidth(O.y)), on = mix(.72 + .28 * smoothstep(.0, .12, abs(fract(uu / .42) - .5) - .12), .86, smoothstep(.12, .35, px)); al *= on * (.80 + .35 * fb(vP.xz * .7 + vP.y * .4)); float re = step(abs(uu + an * .16), an * .17) * step(abs(y - .54), .20); al = mix(al, vec3(.020) + .05 * mix(step(.5, fract(O.y / .26)), .5, smoothstep(.10, .25, px)), re); al *= mix(1., .55, step(y, .07)) * mix(1., 1.5, step(.93, y)); }
          c = alumbra(al * 1.6, al * 2., vP, n); }
        else {
          bool lat = abs(n.x) > .5; float fw = lat ? vB.z : vB.x, uu = (lat ? -O.z * n.x : O.x * n.z) + fw * .5, cara = n.z > .5 ? 0. : n.x > .5 ? 1. : n.z < -.5 ? 2. : 3.; vec2 q = vec2(uu, O.y); float j = floor(q.y / ${ALTO}), capa, on = 0.; vec2 w; vec3 am = vec3(0.); float vid = 0., ti = 0.;
          vec2 dx = dFdx(q), dy = dFdy(q); float ancho = ${ANCHO.toFixed(1)};
          if (uu < ${ESQ} || uu > fw - ${ESQ}) { ancho = ${ESQ}; capa = 4. + tipo; w = vec2((uu < ${ESQ} ? uu : uu - fw + ${ESQ}) / ${ESQ}, fract(q.y / ${ALTO})); }
          else { float i = floor((uu - ${ESQ}) / ${ANCHO.toFixed(1)}); float pu = -fw * .5 + ${ESQ} + ${ANCHO.toFixed(1)} * (i + .5); vec3 C = vec3(vA.x, vA.y + (j + .5) * ${ALTO}, vA.z) + (lat ? vec3(vB.x * .5 * n.x, 0., -pu * n.x) : vec3(pu * n.z, 0., vB.z * .5 * n.z)); if (distance(C, ojo) < lod) discard;
            bool bajo = j < .5 && vA.y < .1; capa = bajo ? 3. : tipo; w = vec2((uu - ${ESQ}) / ${ANCHO.toFixed(1)} - i, fract(q.y / ${ALTO}));
            if (!bajo) { vec2 k = vec2(i + cara * 17. + vA.w, j + floor(vA.y / ${ALTO} + .5) + vA.w * 3.); float h = hz(k), h2 = hz(k.yx + 5.); vec4 e = especial(C); vec2 en = encendida(h, h2, C); float px = max(length(dx), length(dy)) / 3.; on = mix(en.x, en.y, smoothstep(.45, 1.4, px)); am = e.a > .5 ? e.rgb : tonoAmbar(mix(h2, .5, smoothstep(.45, 1.4, px))) * on * ambar; ti = max(0., e.a - 1.); vid = step(abs(w.x - .5), tipo > .5 && tipo < 1.5 ? .43 : .22) * step(abs(w.y - .54), .29); } }
          vec2 gx = vec2(dx.x / ancho, dx.y / ${ALTO}), gy = vec2(dy.x / ancho, dy.y / ${ALTO}); w = clamp(w, .002, .998); vec3 a = tenir(textureGrad(fA, vec3(w, capa), gx, gy).rgb, ti), tin = vec3(.92 + .16 * fract(vT * 3.7), .97 + .06 * fract(vT * 5.3), .92 + .16 * fract(vT * 9.1)) * (.55 + .8 * fract(vT * 17.3));
          c = alumbra(textureGrad(fL, vec3(w, capa), gx, gy).rgb * tin, textureGrad(fS, vec3(w, capa), gx, gy).rgb * tin, vP, n); float mono = step(am.r * .35, am.g) * step(am.b, am.r * 1.05); c += mix(vec3(dot(a, vec3(.42))), a, mono) * am * (1. + min(1.2, distance(ojo, vP) / 500.));
          c += enfrente(reflect(-V, n)) * vid * (.05 + .95 * pow(1. - clamp(dot(n, V), 0., 1.), 5.)) * .8 + solC * solF * vid * pow(max(dot(reflect(-V, normalize(n + .06 * vec3(hz(vA.xz), 0., 0.))), dS), 0.), 60.) * 3.; }
        ${NIEBLA_FIN} }` })); lejos.frustumCulled = false; s.add(lejos);

  // Suelo: asfalto, aceras, pasos de peatones, luz de farola y charcos
  const esj = d.charcos ? crearEspejo(r, s, r.domElement.width >> 1, r.domElement.height >> 1, [0, 0, 0], [0, 1, 0]) : null;
  const suelo = new T.Mesh(new T.PlaneGeometry(7000, 7000).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { ...u, espejo: val(esj?.textura ?? null), aEspejo: val(esj?.matriz ?? new T.Matrix4()) }, defines: esj ? { CHARCOS: 1 } : {}, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D espejo; uniform mat4 aEspejo; varying vec3 vP; ${COMUN}
      void main(){ vec2 p = vP.xz; float R = distance(cameraPosition, vP), sx = abs(p.x), bx = sx - 18., mx = bx < 0. ? bx : mod(bx, 68.), az = p.y > 0. ? p.y - 18. : -p.y, mz = az < 0. ? az : mod(az, 76.);
        float dx = bx < 0. ? bx : mx < 52. ? min(mx, 52. - mx) : -min(mx - 52., 68. - mx), dz = az < 0. ? -min(-az, 18. + az) : mz < 60. ? min(mz, 60. - mz) : -min(mz - 60., 76. - mz); if (bx < 0. && p.y < 0. && az < 60.) dx = 18.; float ac = min(dx, dz), px = max(fwidth(p.x), fwidth(p.y));
        float fino = smoothstep(.25, .02, px), g = nz(p * 9.) * .5 + nz(p * 31.) * .5; vec3 as = vec3(.052, .055, .062) * (.75 + .5 * fb(p * .22)) * mix(1., .75 + .5 * g, fino); as *= 1. - .5 * fino * smoothstep(.06, .0, abs(fb(p * .35 + 4.) - .5)) * step(.4, nz(p * .11)); as *= .8 + .35 * smoothstep(.3, .7, fb(p * vec2(.10, .05) + 20.));
        float li = 0.; bool av = bx < 0. && ac < 0.; if (dx < 0. && dz > 5.5) { if (bx < 0.) { li = max(li, smoothstep(.10 + px, .10, abs(sx - .22)) * .8); li = max(li, smoothstep(.09 + px, .09, abs(sx - 7.5)) * step(.45, fract(p.y / 7.))); } else li = smoothstep(.09 + px, .09, abs(mx - 60.)) * step(.45, fract(p.y / 7.)); }
        if (dx < 0. && dz > 1.2 && dz < 4.6) li = max(li, step(.45, fract(p.x / 1.15)) * smoothstep(1.2, 1.3, dz)); if (dz < 0. && dx > 1.2 && dx < 4.6) li = max(li, step(.45, fract(p.y / 1.15))); li *= .55 + .45 * smoothstep(.35, .6, nz(p * 3.)); as = mix(as, bx < 0. && sx < 1. ? vec3(.34, .25, .07) : vec3(.33, .33, .32), li * .8);
        vec2 bo = p - vec2(4.2, 7.) - floor((p - vec2(4.2, 7.)) / vec2(15., 38.) + .5) * vec2(15., 38.); float ta = length(bo); if (ta < .42 && ac < 0.) as = vec3(.035) * (.6 + .8 * step(.5, fract(bo.x * 9.)) * step(.5, fract(bo.y * 9.)));
        vec2 lo = abs(fract(p / 1.5) - .5); vec3 be = vec3(.135, .13, .125) * (.75 + .5 * hz(floor(p / 1.5))) * mix(1., .8 + .4 * g, fino) * mix(1., .55, smoothstep(.485 - px, .49, max(lo.x, lo.y)) * smoothstep(.4, .1, px)); be = mix(vec3(.21, .205, .195), be, smoothstep(.22, .26 + px, ac));
        float acera = smoothstep(-px, px, ac); vec3 al = mix(as * (1. - .7 * exp(min(ac, 0.) * 5.) * step(ac, 0.)), be, acera), c = alumbra(al * 1.5, al * 1.9, vP, vec3(0., 1., 0.));
        #ifdef CHARCOS
        vec3 V = normalize(cameraPosition - vP); float k = fb(p * .30 + 3.1) + .10 * exp(min(ac, 0.) * .8) * step(ac, 0.), agua = smoothstep(.50, .56, k) * (1. - acera), hu = .35 * (1. - acera); vec4 e = aEspejo * vec4(vP, 1.); vec2 h = e.xy / e.w + (vec2(nz(p * 6.), nz(p.yx * 6. + 3.)) - .5) * mix(.022, .003, agua); vec3 re = vec3(0.); float w = 0.; for (int i = -3; i <= 3; i++) { float q = exp(-float(i * i) * .16); re += q * min(texture2D(espejo, h + vec2(0., float(i)) * mix(.012, .0016, agua)).rgb, vec3(5.)); w += q; }
        float F = .04 + .96 * pow(1. - clamp(V.y, 0., 1.), 4.); c = c * (1. - .5 * agua) + re / w * F * max(agua, hu * .5);
        #endif
        ${NIEBLA_FIN} }` })); s.add(suelo);

  // Cielo con luna, estrellas, nubes y sol
  const cup = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ uniforms: { ...u, rojo: val(0) }, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 q; uniform float rojo; ${COMUN} void main(){ vec3 d = normalize(q), c = cielo(d); vec2 p = d.xz / (max(d.y, 0.) + .22); float n = fb(p * 1.5 + fb(p * 2.1) * 1.2), nb = smoothstep(.44, .78, n) * smoothstep(.02, .16, d.y); vec3 lu = normalize(vec3(-.17, .13, -.98)); float m = dot(d, lu), an = acos(clamp(m, -1., 1.)), noche = 1. - dia;
      vec2 e = d.xz / (d.y + .4) * 110., ce = floor(e); float es_ = step(.985, hz(ce)) * smoothstep(.35, .0, length(fract(e) - .5)) * smoothstep(.12, .5, d.y); c += vec3(.8, .88, 1.) * es_ * noche * .55 * (1. - nb);
      vec3 ln = mix(vec3(1.1, 1.18, 1.3), vec3(1.5, .35, .2), rojo); float cr = .78 + .35 * fb((d.xy - lu.xy) * 34.); c += ln * noche * (smoothstep(.0325, .0315, an) * 1.7 * cr + exp(-an * 9.) * .16 + exp(-an * 36.) * .3) * (1. - nb * .75);
      vec3 cn = cielo(vec3(d.x, .02, d.z)) * mix(.9, 1.05, dia) + ln * noche * exp(-an * 4.) * .14; float s = max(dot(d, dS), 0.); cn = mix(cn, mix(vec3(.62, .42, .50), vec3(1.5, .72, .34), pow(s, 6.)), dia * smoothstep(.80, .45, n) * .8); c = mix(c, cn, nb * mix(.55, .75 - .5 * pow(max(dot(d, dS), 0.), 60.), dia)); c += dia * vec3(1.6, 1.0, .5) * (smoothstep(.9988, .9992, s) * 7. + pow(s, 500.) * 2.); gl_FragColor = vec4(c, 1.); }` })); cup.scale.setScalar((e.lejos ?? 3500) * .93); cup.frustumCulled = false; cup.renderOrder = -20; s.add(cup); s.background = null;

  // Halos de las farolas: puntos que se ven a cientos de metros
  const pf = []; if (d.farolas) for (const x of [16.55, ...Array.from({ length: 12 }, (_, i) => [71.85 + 68 * i, 84.15 + 68 * i]).flat()]) for (let j = -13; j < 8; j++) for (const m of [10, 30, 50]) for (const g of [-1, 1]) pf.push(g * x, 6.05, j >= 0 ? 18 + 76 * j + m : -(76 * (-j - 1) + m));
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(new Float32Array(pf), 3)); const halos = new T.Points(gp, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...u, alto: val(r.domElement.height) }, vertexShader: `uniform float alto; varying float k; ${COMUN} void main(){ vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; float R = -v.z; k = farolaOn(position.xz) * faF * exp(-pow(R * den * .55, 1.25)); gl_PointSize = clamp(alto * 2.6 / R, 2.5, 420.); k *= mix(.16, 1.3, smoothstep(30., 260., R)); }`, fragmentShader: 'varying float k; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .62, .28) * k * (exp(-d * d * 7.) - .0009) * smoothstep(1., .8, d), 1.); }' })); halos.frustumCulled = false; halos.renderOrder = 6; if (pf.length) s.add(halos);

  // Tren, vía y estación. La vía corre a lo largo de la avenida, en x = 9.
  const via = 9, fijas = []; const fijo = (n, x, y, z, giro = 0, luz = [0, 0, 0], esFarola = 0, sem = .2, k = 1) => fijas.push({ n, m: new T.Matrix4().makeRotationY(giro * G).scale(V([k, k, k])).setPosition(x, y, z), c: [x, y, z, esFarola], d: [...luz, sem], p: V([x, y, z]) });
  const est = d.estacion?.en ?? 15; for (let z = 10.5; z < 700; z += 9) fijo('viaducto', via, 0, z); for (let i = 0; i < 4; i++) fijo('estacion', via + 3.3, 0, est + i * 9); fijo('azotea-404', 0, 9.9, -9.2);
  for (const g of [-1, 1]) for (let j = -2; j < 8; j++) for (const m of [10, 30, 50]) { const z = j >= 0 ? 18 + 76 * j + m : -(76 * (-j - 1) + m); if (z > -61 && z < 0) continue; fijas.push({ n: 'farola', m: new T.Matrix4().makeRotationY(g > 0 ? Math.PI : 0).setPosition(g * 17.6, 0, z), c: [g * 16.55, 6, z, 1], d: [1, 1, 1, .2], p: V([g * 17.6, 3, z]) }); }
  for (let j = 0; j < 8; j++) for (const [x, z, g] of [[-19, 18 + 76 * j + .9, 180], [19, 18 + 76 * j + .9, 180], [-19, 76 * j + 77.2, 0], [19, 76 * j + 77.2, 0]]) fijo('semaforo', x, 0, z, g);
  for (const b of torres) if (!b.sigue && b.nombre !== 'tres' && b.sem % 3 === 1) fijo('deposito', b.x - b.W * .18, b.y0 + b.H, b.z + b.L * .12, b.sem * 37);
  const alcance = { viaducto: 420, estacion: 300, farola: 260, semaforo: 90, deposito: 260, 'azotea-404': 200 };

  // Siluetas de personas (personajes de la biblioteca, a contraluz)
  const gente = []; r.localClippingEnabled = true;
  for (const [i, q] of (d.siluetas ?? []).entries()) {
    const a = await crearActor(actores[q.modelo], { oscuro: .93, ...q, pos: [0, 0] }, semilla * 31 + i * 977), w = new T.Group(), z = sitio(q.ventana), dentro = new T.Matrix4().multiplyMatrices(z.m, new T.Matrix4().makeRotationY((q.gira ?? 0) * G).setPosition(q.en?.[0] ?? 0, q.en?.[1] ?? .36, q.en?.[2] ?? -.85)); w.matrixAutoUpdate = false; w.add(a.raiz); s.add(w);
    if (q.ojos != null) a.raiz.traverse(o => { if (o.isMesh && /^(ojo|cornea|iris|globo)/.test(o.userData.parte ?? '')) { o.material = new T.MeshBasicMaterial({ vertexColors: true, color: col(q.color ?? '#ffffff').lerp(col('#ffffff'), .45).multiplyScalar(q.ojos) }); } });
    if (q.oculta) a.raiz.traverse(o => { if (q.oculta.includes(o.userData.parte)) o.visible = false; });
    let repisa = null; if (q.corta) { repisa = new T.Plane(new T.Vector3(0, 1, 0), 0); a.raiz.traverse(o => { if (o.isMesh) o.material.clippingPlanes = [repisa]; }); } // nada del cuerpo por debajo de la repisa, se mire desde donde se mire
    const luces = (q.luces ?? [{ en: [.1, 2.35, -1.25], color: q.color ?? '#ffb060', fuerza: 5 }, { en: [0, 2.2, .1], color: q.color ?? '#ffb060', fuerza: .35 }]).map(l => { const o = new T.PointLight(l.color, l.fuerza, 4, 2); o.position.copy(V(l.en).applyMatrix4(z.m)); s.add(o); return { o, f: l.fuerza }; }); gente.push({ a, w, dentro, q, luces, repisa, m: z.m });
  }
  const calcas = d.calcas?.length ? (await document.fonts.load('800 40px Figtree'), crearCalcas(d.calcas.map((q, i) => ({ ...q, celda: [i, 0] })), { repetidos: [{ nombre: 'capsulas', celdas: d.calcas.map((q, i) => ({ c: i, f: 0, m: sitio(q.ventana).m })) }] }, { niebla: val(new T.Color(0, 0, 0)), densidad: val(0) })) : null; if (calcas) s.add(calcas.o);
  if (p.espacio?.botones) await document.fonts.load('800 40px Figtree'); const botones = p.espacio?.botones ? crearBotones(p.espacio.botones, r.domElement.width, r.domElement.height) : null;
  r.setRenderTarget(null);

  const clave = (l, t, n, x) => { const a = (l ?? []).filter(k => k[n] != null); if (!a.length) return x; let i = a.findIndex(k => k.t > t); if (i < 0) return a.at(-1)[n]; if (!i) return a[0][n]; const q = a[i - 1], w = a[i], k = (t - q.t) / (w.t - q.t); return q[n] + (w[n] - q[n]) * (w.ritmo === 'recta' ? k : w.ritmo === 'acelera' ? k * k : w.ritmo === 'frena' ? 1 - (1 - k) ** 2 : suave(k)); };
  const noche = { cenit: col('#070d1e'), horiz: col('#2b4670'), luna: new T.Color(1.00, 1.55, 2.60) }, roja = { cenit: col('#0c0306'), horiz: col('#5a1210'), luna: new T.Color(2.9, .36, .17) };
  return { animar(t, c) {
    c.updateMatrixWorld(); const ojo = c.position, frente = c.getWorldDirection(new T.Vector3()), tan = Math.tan(c.fov * G / 2), lod = Math.min(75, (d.lod ?? 46) * .36 / tan), diag = Math.hypot(tan, tan * c.aspect) * 1.1, K = d.luz;
    u.t.value = t; const rojo = clave(K, t, 'rojo', 0); u.dia.value = clave(K, t, 'dia', 0); u.luna.value = clave(K, t, 'luna', 1); u.altSol.value = clave(K, t, 'alt', 260); u.solF.value = clave(K, t, 'sol', u.dia.value); u.den.value = clave(K, t, 'niebla', .0021); u.baja.value = clave(K, t, 'baja', 1); u.altNiebla.value = clave(K, t, 'alto', d.alto_niebla ?? 30); u.ambar.value = clave(K, t, 'ambar', 1); cup.material.uniforms.rojo.value = rojo;
    u.cenitN.value.copy(noche.cenit).lerp(roja.cenit, rojo); u.horizN.value.copy(noche.horiz).lerp(roja.horiz, rojo); u.lunaC.value.copy(noche.luna).lerp(roja.luna, rojo);
    let foco = null; esp.forEach((q, i) => { let n = q.claves ? clave(q.claves, t, 'n', 1) : 1; if (q.falla) for (const [a, b] of q.falla) if (t > a && t < b) n *= Math.sin(t * 83) * Math.sin(t * 31 + 1) > -.15 ? 1 : .12; if (q.late) n *= 1 + .10 * Math.sin(t * 5.1) + .05 * Math.sin(t * 27); u.es.value[i].w = Math.max(0, n) ; q.n = n; if (q.foco) foco = q; }); if (foco) { u.focoP.value.set(...foco.C).add(V(foco.sale ?? [0, .2, 1.1])); u.focoC.value.copy(foco.c).multiplyScalar(foco.foco * Math.max(0, foco.n)); }
    uL.ojo.value.copy(ojo); uL.lod.value = lod; uL.lodC.value = 80; cup.position.copy(ojo);
    const v = new T.Vector3(), ve = (x, y, z, m) => { v.set(x, y, z).sub(ojo); const D = v.length(), f = v.dot(frente); return d.charcos ? f > -m : f > -m && (f < m || Math.sqrt(Math.max(0, D * D - f * f)) < f * diag + m * 1.5); };
    for (const b of torres) {
      const dx = Math.max(0, Math.abs(ojo.x - b.x) - b.W / 2), dz = Math.max(0, Math.abs(ojo.z - b.z) - b.L / 2); if (Math.hypot(dx, dz) > Math.max(lod, 80)) continue;
      if (b.nombre !== 'tres') { const y = b.y0 + b.H, D = Math.hypot(dx, y - ojo.y, dz); if (D < 80) for (let cara = 0; cara < 4; cara++) { const n = cara % 2 ? b.nz : b.nx, fw = cara % 2 ? b.L : b.W, k = (fw + .5) / (n * 3), hd = (cara % 2 ? b.W : b.L) / 2, C = [1, 0, -1, 0][cara], S = [0, 1, 0, -1][cara]; for (let i = 0; i < n; i++) { const a = (i + .5 - n / 2) * 3 * k, x = b.x + a * C + hd * S, z = b.z - a * S + hd * C; if (!ve(x, y, z, 4)) continue; const D2 = v.length(); cop.cornisa[D2 < 16 ? 'cerca' : 'lejos'].pon(new T.Matrix4().makeRotationY(cara * Math.PI / 2).scale(V([k, 1, 1])).setPosition(x, y, z), [x, y, z, 0], [0, 0, 0, hz(b.sem)]); } } }
      if (Math.hypot(dx, dz) > lod) continue; const tinte = b.rojiza ? .137 : hz(b.sem);
      for (let cara = 0; cara < 4; cara++) { const lado = [ojo.z - b.z - b.L / 2, ojo.x - b.x - b.W / 2, b.z - b.L / 2 - ojo.z, b.x - b.W / 2 - ojo.x][cara]; if (lado < 0) continue; const n = cara % 2 ? b.nz : b.nx, j0 = Math.max(0, Math.floor((ojo.y - lod - b.y0) / ALTO) - 1), j1 = Math.min(b.ny, Math.ceil((ojo.y + lod - b.y0) / ALTO) + 1);
        for (let i = 0; i < n; i++) for (let j = j0; j < j1; j++) { const q = casilla(b, cara, i, j), D = Math.hypot(q.C[0] - ojo.x, q.C[1] - ojo.y, q.C[2] - ojo.z); if (D >= lod || !ve(...q.C, 2.6)) continue; const bajo = j === 0 && b.y0 === 0, n = bajo ? 'bajo' : TIPOS[b.tipo], o = cop['fachada-' + n]; o[D < 14 * .36 / tan ? 'cerca' : 'lejos'].pon(q.m, [...q.C, 0], bajo ? [0, 0, 0, tinte] : [...q.k, 0, tinte]); if (!bajo) vidrio[n].pon(q.m, [...q.C, 0], [...q.k, 0, 0]); } }
    }
    const le = col(d.estacion?.color ?? '#ffb070').multiplyScalar(clave(d.estacion?.claves, t, 'n', 0)).toArray(); for (const q of fijas) { if (!cop[q.n]) continue; if (q.n === 'estacion') q.d.splice(0, 3, ...le); const D = q.p.distanceTo(ojo); if (D > (alcance[q.n] ?? 200) || !ve(q.p.x, q.p.y, q.p.z, 14)) continue; const o = cop[q.n]; (D > (q.n === 'viaducto' || q.n === 'estacion' ? 45 : 22) ? o.lejos : o.cerca).pon(q.m, q.c, q.d); }
    if (d.tren) { const z = clave(d.tren.claves, t, 'z', d.tren.z ?? 60), n = clave(d.tren.claves, t, 'luz', d.tren.luz ?? 0), f = d.tren.falla && t > d.tren.falla[0] && t < d.tren.falla[1] ? (Math.sin(t * 71) > -.1 ? 1 : .1) : 1; for (let i = 0; i < 4; i++) { const zz = z - (d.tren.sentido ?? 1) * i * 15.4; if (cop.vagon) (Math.abs(zz - ojo.z) > 60 ? cop.vagon.lejos : cop.vagon.cerca).pon(new T.Matrix4().makeRotationY(d.tren.sentido === -1 ? Math.PI : 0).setPosition(via, 7.72, zz), [via, 9, zz, 0], [n * f, n * f, n * f, .2]); } }
    { const z = sitio('cuatro'); cop['ventana-404'].cerca.pon(z.m, [...z.C, 0], [9, 9, 0, .137]); vidrio['404'].pon(z.m, [...z.C, 0], [9, 9, 0, 0]); }
    for (const o of new Set(Object.values(cop).flatMap(x => [x.cerca, x.lejos]))) o.fin(); for (const o of Object.values(vidrio)) o.fin();
    for (const g of gente) { g.w.matrix.identity(); g.w.updateMatrixWorld(true); const oj = ojo.clone().applyMatrix4(new T.Matrix4().copy(g.dentro).invert()); g.a.animar(t, oj); g.w.matrix.copy(g.dentro); g.w.updateMatrixWorld(true); if (g.repisa) { const A = new T.Vector3(-1, g.q.corta, -.2).applyMatrix4(g.m), B = new T.Vector3(1, g.q.corta, -.2).applyMatrix4(g.m); g.repisa.setFromCoplanarPoints(ojo, A, B); if (g.repisa.distanceToPoint(new T.Vector3(0, 2.6, -.8).applyMatrix4(g.m)) < 0) g.repisa.negate(); } const q = esp.find(x => x.ventana === g.q.ventana), k = q ? Math.max(0, q.n) : 1; g.luces.forEach(l => { l.o.intensity = l.f * k; }); }
    calcas?.animar(t); if (calcas) calcas.o.children.forEach((o, i) => { const q = d.calcas[i], x = q.con && esp.find(x => x.ventana === q.con); if (x) o.visible = x.n > .05; }); botones?.animar(t);
    if (esj) { suelo.visible = halos.visible = false; const tono = r.toneMapping; r.toneMapping = T.NoToneMapping; esj.dibujar(c); r.toneMapping = tono; suelo.visible = halos.visible = true; }
  } };
  function hz(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
}
