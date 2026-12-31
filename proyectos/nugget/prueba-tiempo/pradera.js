// Prueba de tiempo: figuras PROVISIONALES para medir pelo, hierba y 10.000 leones. No es el diseño bueno.
import * as T from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { crearAcabado } from '../../../motor/cine.js';

let z = 404; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const reloj = { value: 0 }, corre = { value: 1 };
// Luz común: sol cálido de lado, cielo lila y bruma de atardecer.
const LUZ = `const vec3 SOL = vec3(-.72, .42, .55); vec3 luz(vec3 n, float ao){ float d = dot(n, normalize(SOL)); return (vec3(1.75, 1.22, .74) * pow(clamp(d * .6 + .4, 0., 1.), 1.5) + mix(vec3(.24, .20, .13), vec3(.42, .40, .60), n.y * .5 + .5)) * ao; }
vec3 bruma(vec3 c, float z){ return mix(c, vec3(.60, .38, .42), 1. - exp(-max(z - 30., 0.) * .0035)); }`;
// Paso al galope: cada pata gira en su cadera y el cuerpo sube, baja y cabecea. "fase" es distinta en cada león.
const PASO = `uniform float reloj, corre; vec3 galope(vec3 p, float pata, float fase, inout vec3 n){ float w = reloj * 13. + fase; if (pata > .5) { float del = step(pata, 2.5), a = corre * sin(w + (del > .5 ? 0. : 2.4) + mod(pata, 2.) * .7) * .85; float hz = del > .5 ? .62 : -.62, y = .92; vec2 q = vec2(p.z - hz, p.y - y); a *= smoothstep(.1, -.5, q.y) * .4 + .6; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a)); q = m * q; p.z = q.x + hz; p.y = q.y + y; n.zy = m * n.zy; }
  float c = corre * sin(w + .6) * .11; p.y += p.z * c + corre * abs(sin(w * .5)) * .16; return p; }`;

function bola([x, y, h], [a, b, c], color, pata = 0, seg = 16, bulto = 0) {
  const g = new T.SphereGeometry(1, seg, Math.max(4, seg * .7 | 0)), p = g.attributes.position, k = new T.Color(color), n = p.count, col = new Float32Array(n * 3), pt = new Float32Array(n).fill(pata);
  for (let i = 0; i < n; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), r = 1 + bulto * (Math.sin(X * 9 + Y * 7) * Math.sin(Z * 8 - Y * 5)), s = .86 + .14 * Y; p.setXYZ(i, X * a * r + x, Y * b * r + y, Z * c * r + h); col.set([k.r * s, k.g * s, k.b * s], i * 3); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('pata', new T.BufferAttribute(pt, 1)); return g;
}
const piel = ['#c98a3c', '#7a3d18'];
function leon(seg, melena = piel[1]) {
  const L = [bola([0, 1.12, -.1], [.4, .42, .86], piel[0], 0, seg), bola([0, 1.45, .92], [.7, .74, .42], melena, 0, seg, .07), bola([0, 1.52, 1.18], [.4, .42, .36], '#d79a48', 0, seg), bola([0, 1.36, 1.46], [.25, .17, .2], '#ecc88c', 0, seg)];
  for (const [i, x, h] of [[1, .24, .62], [2, -.24, .62], [3, .24, -.62], [4, -.24, -.62]]) L.push(bola([x, .55, h], [.13, .5, .15], piel[0], i, Math.max(5, seg * .6 | 0)), bola([x, .1, h + .08], [.16, .1, .21], '#b97a32', i, Math.max(5, seg * .6 | 0)));
  if (seg > 8) L.push(bola([0, 1.2, 1.44], [.2, .15, .17], '#5c1210', 0, seg), ...[-.12, -.04, .04, .12].map(x => bola([x, 1.27, 1.6], [.028, .065, .03], '#fff4dc', 0, 6)), ...[-.16, .16].flatMap(x => [bola([x, 1.64, 1.47], [.085, .1, .06], '#fff6dd', 0, 10), bola([x, 1.63, 1.525], [.035, .045, .02], '#150a05', 0, 8)]), bola([0, 1.45, 1.65], [.08, .055, .05], '#3a1a12', 0, 10));
  return mergeGeometries(L);
}
function pollo(color = '#ffc61e') { return mergeGeometries([bola([0, .42, 0], [.46, .42, .44], color, 0, 32), bola([0, 1.02, .03], [.52, .47, .48], color, 0, 32), bola([.47, .46, .02], [.09, .24, .2], '#f5b310', 0, 16), bola([-.47, .46, .02], [.09, .24, .2], '#f5b310', 0, 16)]); }

const mate = () => new T.ShaderMaterial({ uniforms: { reloj, corre }, vertexColors: true, vertexShader: `attribute float pata;
  #ifdef USE_INSTANCING
  attribute float fase;
  #endif
  ${PASO} varying vec3 vN, vC; varying float vZ, vA; void main(){ vec3 n = normal, p = position; float f = 0.; mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  f = fase; M = modelMatrix * instanceMatrix;
  #endif
  p = galope(p, pata, f, n); vC = color; vN = normalize(mat3(M) * n); vA = smoothstep(-.1, .9, p.y) * .55 + .45; vec4 q = viewMatrix * M * vec4(p, 1.); vZ = -q.z; gl_Position = projectionMatrix * q; }`, fragmentShader: `${LUZ} varying vec3 vN, vC; varying float vZ, vA; void main(){ gl_FragColor = vec4(bruma(vC * luz(normalize(vN), vA), vZ), 1.); }` });
// Pelo a pelo: cada pelo es una tira fina que nace de la piel, se tumba, tiembla con el viento y se aclara en la punta.
const tira = new T.BufferGeometry(); { const v = [], ix = [], N = 3; for (let i = 0; i < N; i++) v.push(-1, i / N, 0, 1, i / N, 0); v.push(0, 1, 0); for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ix.push(2 * N - 2, 2 * N - 1, 2 * N); tira.setAttribute('position', new T.Float32BufferAttribute(v, 3)); tira.setIndex(ix); }
function pelo(geo, n, largo, ancho, cae = .35, fase = 0) {
  const m = new MeshSurfaceSampler(new T.Mesh(geo)); m.setRandomGenerator(azar); m.build(); const P = [], N = [], C = [], D = [], p = new T.Vector3(), q = new T.Vector3(), c = new T.Color(), pt = geo.attributes.pata, pos = geo.attributes.position;
  for (let i = 0; i < n; i++) { m.sample(p, q, c); const l = typeof largo === 'function' ? largo(p, c) : [largo, 0]; if (!l) continue; P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); const b = .82 + azar() * .36; C.push(c.r * b, c.g * b, c.b * b); D.push(l[0] * (.6 + azar() * .7), azar() * 6.283, l[1]); }
  const g = new T.InstancedBufferGeometry(); g.index = tira.index; g.setAttribute('position', tira.attributes.position); for (const [k, a, s] of [['aP', P, 3], ['aN', N, 3], ['aC', C, 3], ['aD', D, 3]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), s)); g.instanceCount = P.length / 3;
  const o = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { reloj, corre, ancho: { value: ancho }, cae: { value: cae }, fase: { value: fase } }, vertexShader: `attribute vec3 aP, aN, aC, aD; uniform float ancho, cae, fase; ${PASO} varying vec3 vN, vC; varying float vZ, vA;
    void main(){ vec3 n = aN, p = galope(aP, aD.z, fase, n); float h = position.y, l = aD.x; vec3 e = normalize(cross(n, vec3(.3, .9, .2) + .01)), f = cross(n, e), d = normalize(n + (e * cos(aD.y) + f * sin(aD.y)) * .55 + vec3(0., -cae, 0.));
      p += d * l * h + vec3(sin(reloj * 3. + aP.x * 5. + aP.y * 4.) * .1, -cae * .5, 0.) * l * h * h; vec4 w = modelMatrix * vec4(p, 1.); vec3 o = normalize(cameraPosition - w.xyz), s = normalize(cross(mat3(modelMatrix) * d, o)); w.xyz += s * position.x * ancho * (1. - h * .7);
      vC = aC * mix(.62, 1.22, h); vA = smoothstep(-.1, .8, aP.y) * .5 + .5; vN = normalize(mat3(modelMatrix) * mix(n, d, .35)); vec4 q = viewMatrix * w; vZ = -q.z; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `${LUZ} varying vec3 vN, vC; varying float vZ, vA; void main(){ gl_FragColor = vec4(bruma(vC * luz(normalize(vN), vA), vZ), 1.); }` })); o.frustumCulled = false; return o;
}
function hierba(n, centro, radio, alto) { // se junta cerca de la cámara; más allá manda el color del suelo
  const g = new T.InstancedBufferGeometry(), A = new Float32Array(n * 4); g.index = tira.index; g.setAttribute('position', tira.attributes.position);
  for (let i = 0; i < n; i++) { const r = radio * azar() ** .85, a = azar() * 6.283; A.set([centro[0] + r * Math.cos(a), centro[1] + r * Math.sin(a), alto * (.45 + azar() * .8), azar() * 6.283], i * 4); }
  g.setAttribute('aG', new T.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
  const o = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { reloj }, vertexShader: `attribute vec4 aG; uniform float reloj; varying vec3 vC; varying float vZ; void main(){ float h = position.y; vec3 w = vec3(aG.x, h * aG.z, aG.y); float v = sin(reloj * 1.7 + aG.x * .55 + aG.y * .3) * .5 + .5; vec2 d = vec2(cos(aG.w), sin(aG.w)) * .22 + vec2(.42, .1) * v; w.xz += d * h * h * aG.z; float lejos = distance(cameraPosition, w); w.xz += normalize(vec2(-(cameraPosition.z - w.z), cameraPosition.x - w.x)) * position.x * max(.011, lejos * .0011) * (1. - h * .6); vC = mix(vec3(.10, .12, .02), mix(vec3(.62, .55, .13), vec3(.42, .50, .10), fract(aG.w * 3.7)), h) * (1. + .25 * v); vec4 q = viewMatrix * vec4(w, 1.); vZ = -q.z; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `${LUZ} varying vec3 vC; varying float vZ; void main(){ gl_FragColor = vec4(bruma(vC * vec3(1.5, 1.2, .95), vZ), 1.); }` })); o.frustumCulled = false; return o;
}
const RUIDO = 'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }';
function mundo() {
  const g = new T.Group(), suelo = new T.Mesh(new T.PlaneGeometry(1600, 1600), new T.ShaderMaterial({ vertexShader: 'varying vec3 vP; varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vec4 q = viewMatrix * w; vZ = -q.z; gl_Position = projectionMatrix * q; }', fragmentShader: `${LUZ} ${RUIDO} varying vec3 vP; varying float vZ; void main(){ float n = ru(vP.xz * .22) * .5 + ru(vP.xz * 1.3) * .3 + ru(vP.xz * 7.) * .2; gl_FragColor = vec4(bruma(mix(vec3(.30, .30, .06), vec3(.78, .66, .20), n), vZ), 1.); }` })); suelo.rotation.x = -Math.PI / 2; g.add(suelo);
  const cielo = new T.Mesh(new T.SphereGeometry(900, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `${RUIDO} varying vec3 vP; void main(){ float y = vP.y; vec3 c = mix(vec3(1.25, .72, .38), vec3(.86, .52, .66), smoothstep(.02, .16, y)); c = mix(c, vec3(.30, .42, .82), smoothstep(.14, .62, y)); vec2 u = vP.xz / (y + .18) * 1.3; float n = ru(u * 1.4) * .6 + ru(u * 3.2) * .3 + ru(u * 7.) * .1; c = mix(c, vec3(1.25, .82, .80), smoothstep(.5, .78, n) * .75 * smoothstep(.03, .2, y)); float a = atan(vP.x, vP.z), m = .075 + .035 * sin(a * 5.) + .02 * sin(a * 11. + 1.); c = mix(c, vec3(.50, .40, .66), smoothstep(m + .004, m - .004, y)); gl_FragColor = vec4(c, 1.); }` })); g.add(cielo); return g;
}
function polvo(puntos) { const g = new T.PlaneGeometry(1, 1), o = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { reloj }, vertexShader: 'varying vec2 u; varying float s; void main(){ u = uv; s = instanceMatrix[3].x + instanceMatrix[3].z; vec4 q = viewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); q.xy += position.xy * instanceMatrix[0].x; gl_Position = projectionMatrix * q; }', fragmentShader: `${RUIDO} uniform float reloj; varying vec2 u; varying float s; void main(){ vec2 p = u * 2. - 1.; float n = ru(u * 3. + s * 7. + vec2(0., -reloj * .7)) * .65 + ru(u * 7. + s) * .35, a = smoothstep(1., .1, length(p)) * smoothstep(.25, .8, n); gl_FragColor = vec4(.95, .72, .50, a * .5); }` }), puntos.length); const m = new T.Matrix4(); puntos.forEach(([x, y, zz, k], i) => o.setMatrixAt(i, m.makeScale(k, k, k).setPosition(x, y, zz))); o.frustumCulled = false; o.renderOrder = 5; return o; }
const tono = c => new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(c) } }, vertexShader: 'varying vec3 vN, vO; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vO = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', side: T.DoubleSide, fragmentShader: `${LUZ} uniform vec3 c; varying vec3 vN, vO; void main(){ vec3 n = normalize(vN); float e = pow(max(dot(n, normalize(normalize(SOL) + normalize(vO))), 0.), 90.), f = pow(1. - max(dot(n, normalize(vO)), 0.), 4.); gl_FragColor = vec4(c * luz(n, 1.) + e * 2.2 * vec3(1., .9, .75) + f * vec3(.35, .28, .36), 1.); }` });
function nugget(color = '#ffbe0a', cacerola = '#c4130c', pelos = 90000) {
  const g = new T.Group(), c = pollo(color), m = (geo, k, x, y, zz) => { const o = new T.Mesh(geo, tono(k)); o.position.set(x, y, zz); g.add(o); return o; };
  g.add(new T.Mesh(c, mate()), pelo(c, pelos, p => p.z > .3 && p.y > .82 && p.y < 1.2 && Math.abs(p.x) < .36 ? [.035, 0] : [.085, 0], .0032 * Math.sqrt(90000 / pelos), .25));
  for (const x of [-.2, .2]) { m(new T.SphereGeometry(.155, 32, 24), '#0a0605', x, 1.02, .4); const b = new T.Mesh(new T.SphereGeometry(.042, 16, 12), new T.MeshBasicMaterial({ color: '#ffffff' })); b.position.set(x - .05, 1.09, .54); g.add(b); }
  const pico = m(new T.ConeGeometry(.075, .15, 20), '#ff7a12', 0, .87, .55); pico.rotation.x = Math.PI / 2;
  const olla = new T.Group(); olla.position.set(0, 1.3, -.02); olla.rotation.set(-.1, 0, .09); g.add(olla); for (const [geo, k, p, r] of [[new T.CylinderGeometry(.5, .47, .46, 48, 1, true), cacerola, [0, .2, 0]], [new T.CircleGeometry(.5, 48), cacerola, [0, .43, 0], [-Math.PI / 2, 0, 0]], [new T.TorusGeometry(.485, .022, 12, 64), '#8d8d92', [0, -.03, 0], [Math.PI / 2, 0, 0]], [new T.TorusGeometry(.1, .024, 10, 24), '#55555c', [.53, .24, 0], [Math.PI / 2, 0, 0]], [new T.TorusGeometry(.1, .024, 10, 24), '#55555c', [-.53, .24, 0], [Math.PI / 2, 0, 0]]]) { const o = new T.Mesh(geo, tono(k)); o.position.set(...p); if (r) o.rotation.set(...r); olla.add(o); }
  return g;
}
const pataDe = p => p.y < .98 && Math.abs(p.x) > .1 && Math.abs(Math.abs(p.z) - .66) < .32 && Math.hypot(p.x / .4, (p.y - 1.12) / .42) > .99 || p.y < .6 ? (p.z > 0 ? 1 : 3) + (p.x < 0 ? 1 : 0) : 0; // el pelo de una pata se mueve con ella
function conPelo(geo, n, giro = 0, fase = 0) { const q = new T.Group(), m = mate(); if (fase) { geo = geo.clone(); } q.add(new T.Mesh(geo, m), pelo(geo, n, p => p.y > 1.02 && Math.hypot(p.x, p.y - 1.45) > .42 && p.z > .5 && p.z < 1.3 ? [.3, 0] : p.z > 1.36 ? null : [.045, pataDe(p)], .005 * Math.sqrt(120000 / n), .25, fase)); q.rotation.y = giro; return q; }
function manada(total, frente, dir = 1) { // tres detalles según la distancia al frente
  const g = new T.Group(), niveles = [[16, 60], [10, 1100], [5, total]], filas = []; let n = 0;
  for (let f = 0; n < total; f++) { const ancho = 44 + f * 2.2, k = Math.min(total - n, ancho / 1.55 | 0); for (let i = 0; i < k; i++, n++) filas.push([(i - k / 2 + azar() * .7) * 1.55, frente - f * 2.5 - azar() * 1.6, .85 + azar() * .3, azar() * 6.283]); }
  filas.sort((a, b) => Math.hypot(a[0], (a[1] - frente) * .6) - Math.hypot(b[0], (b[1] - frente) * .6));
  let a = 0; const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3(0, 1, 0); for (const [seg, b] of niveles) { const l = filas.slice(a, b); a = b; const geo = leon(seg); geo.setAttribute('fase', new T.InstancedBufferAttribute(new Float32Array(l.map(x => x[3])), 1)); const o = new T.InstancedMesh(geo, mate(), l.length); l.forEach((x, i) => o.setMatrixAt(i, m.compose(new T.Vector3(x[0], 0, x[1]), q.setFromAxisAngle(e, (azar() - .5) * .25), new T.Vector3(x[2], x[2], x[2])))); o.frustumCulled = false; g.add(o); }
  const pts = []; for (let i = 0; i < 90; i++) pts.push([(azar() - .5) * 60, .7, frente + 1.2 - azar() * 6, 3 + azar() * 3]); for (let i = 0; i < 90; i++) pts.push([(azar() - .5) * 260, 2, frente - 30 - azar() * 260, 14 + azar() * 14]); pts.sort((p, k) => p[2] - k[2]); g.add(polvo(pts)); return g;
}
const PLANOS = {
  cara: { fov: 30, pos: [0, 1.05, 4.2], mira: [0, 1.0, 0], foco: 3.8, lente: .02, monta(s) { corre.value = 0; s.add(nugget(), hierba(60000, [0, -5], 14, .34)); } },
  leon: { fov: 30, pos: [.8, 1.0, 6.4], mira: [0, 1.25, 0], foco: 5, lente: .016, monta(s) { const g = leon(28); corre.value = 0; for (const [x, h, n, a] of [[0, 0, 120000, .1], [-1.7, -2, 40000, .2], [1.8, -2.4, 40000, -.1]]) { const q = conPelo(g, n, a); q.position.set(x, 0, h); s.add(q); } s.add(manada(1200, -6), hierba(60000, [0, -4], 16, .34)); } },
  // Lo más caro: doce leones de primera fila con pelo, corriendo, y 3.000 detrás.
  estampida: { fov: 40, pos: [0, .9, 15], mira: [0, 2.2, -10], foco: 13, lente: .008, monta(s) { corre.value = 1; const g = leon(22); for (let i = 0; i < 12; i++) { const q = conPelo(g, 45000, (azar() - .5) * .2); q.position.set((i % 6 - 2.5) * 1.75 + (i > 5 ? .8 : 0), 0, (i > 5 ? -2.6 : 0) + azar() * 1.4); s.add(q); } s.add(manada(3000, -5), hierba(90000, [0, 2], 22, .34)); } },
  aerea: { fov: 45, pos: [0, 24, 38], mira: [0, 0, -6], foco: 45, lente: .001, monta(s) { corre.value = 1; const n = nugget(); n.scale.setScalar(1.3); n.position.set(0, 0, 17); n.rotation.y = Math.PI; s.add(n, manada(10000, -4), hierba(160000, [0, 6], 60, .34)); } },
  ejercito: { fov: 34, pos: [0, 1.6, 11], mira: [0, 1.9, 0], foco: 10.6, lente: .008, monta(s) { corre.value = 0; const C = ['#ffbe0a', '#e8e0d0', '#6f6a78', '#b06a34', '#241f2c', '#f2a0b4', '#ffe48a'], O = ['#c4130c', '#1450c8', '#e0a010', '#188a48', '#7a35c0', '#e06a20', '#20a8a8']; for (let i = 0; i < 13; i++) { const q = nugget(C[i % 7], O[i * 3 % 7], 45000); q.position.set(i ? (i % 5 - 2) * 1.02 + (i > 5 ? .5 : 0) : 0, 0, i ? -(1 + (i / 5 | 0)) * .95 : 0); s.add(q); } s.add(hierba(90000, [0, 0], 18, .3)); } },
  paso: { fov: 40, pos: [9, 1.3, .2], mira: [0, 1.15, .2], foco: 9, lente: .004, monta(s) { corre.value = 1; s.add(conPelo(leon(28), 90000), hierba(50000, [-2, 0], 12, .3)); } },
};
window.preparar = (n, w, h) => {
  const p = PLANOS[n], r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w, h); r.toneMapping = T.AgXToneMapping; document.body.append(r.domElement);
  const s = new T.Scene(), c = new T.PerspectiveCamera(p.fov, w / h, .1, 1200); s.add(mundo(), c); p.monta(s); c.position.set(...p.pos); c.lookAt(...p.mira); c.updateMatrixWorld();
  const fin = crearAcabado(r, s, c, { saturacion: 1.2, contraste: 1.06, vineta: .18, brillo: .2, radio: .5 }, w, h, { fuerza: p.lente, foco: p.foco, cieloNitido: false });
  const gl = r.getContext(), px = new Uint8Array(4); window.dibujar = t => { reloj.value = t; fin(t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
};
