// El espacio visto desde la órbita: nebulosa, estrellas, sol y la Tierra con nubes y atmósfera.
import * as T from 'three';
import { crearEstadio, crearTorre } from './estadio.js';
export const RUIDO = `float hz(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float nz(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hz(i), hz(i + vec3(1,0,0)), f.x), mix(hz(i + vec3(0,1,0)), hz(i + vec3(1,1,0)), f.x), f.y), mix(mix(hz(i + vec3(0,0,1)), hz(i + vec3(1,0,1)), f.x), mix(hz(i + vec3(0,1,1)), hz(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fz(vec3 p){ float s = 0., a = .5; for (int i = 0; i < OCT; i++) { s += a * nz(p); p = p * 2.03 + 3.1; a *= .5; } return s; }`;

// Nebulosa calculada una vez en un cubo; las estrellas son puntos aparte para que salgan nítidas.
export function crearEspacio(r, azar, { sol, violeta = '#3a1c5e', azul = '#12336e', fondo = '#03040c', brillo = 1, estrellas = 2600, radio = 60000 } = {}) {
  const S = new T.Vector3(...sol).normalize(), g = new T.Group();
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { S: { value: S }, A: { value: new T.Color(azul) }, V: { value: new T.Color(violeta) }, F: { value: new T.Color(fondo) }, k: { value: brillo } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `#define OCT 7\nuniform vec3 S, A, V, F; uniform float k; varying vec3 d; ${RUIDO}
      void main(){ vec3 q = normalize(d), w = vec3(fz(q * 2.1), fz(q * 2.1 + 9.), fz(q * 2.1 + 21.)); float n = fz(q * 2.6 + w * 2.2), b = fz(q * 4.3 + w * 1.6 + 30.), hilo = pow(1. - abs(2. * fz(q * 3.1 + w * 2.6 + 50.) - 1.), 5.);
        vec3 c = F + A * pow(smoothstep(.34, .8, n), 1.6) * .75 + V * pow(smoothstep(.40, .76, b), 1.4) * .95 + mix(A, V, .5) * hilo * .22; c *= .25 + .95 * smoothstep(.25, .7, fz(q * 1.7 + 70.));
        float s = max(dot(q, S), 0.); c += vec3(1., .62, .34) * pow(s, 220.) * .5 + vec3(.75, .42, .55) * pow(s, 30.) * .10; gl_FragColor = vec4(c * k, 1.); }` });
  const caja = new T.Mesh(new T.SphereGeometry(10, 48, 32), m), sola = new T.Scene(); sola.add(caja);
  const cubo = new T.WebGLCubeRenderTarget(1024, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), tono = r.toneMapping; r.toneMapping = T.NoToneMapping; new T.CubeCamera(.1, 50, cubo).update(r, sola); r.toneMapping = tono;
  const p = new Float32Array(estrellas * 3), c = new Float32Array(estrellas * 3), t = new Float32Array(estrellas);
  for (let i = 0; i < estrellas; i++) { const z = azar() * 2 - 1, a = azar() * 6.2832, h = Math.sqrt(1 - z * z), b = .25 + 2.4 * Math.pow(azar(), 7), q = azar(); p.set([h * Math.cos(a) * radio, z * radio, h * Math.sin(a) * radio], i * 3); c.set(q < .2 ? [b, b * .82, b * .62] : q < .5 ? [b * .75, b * .88, b] : [b, b, b], i * 3); t[i] = .7 + 1.7 * Math.pow(azar(), 5); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('color', new T.BufferAttribute(c, 3)); G.setAttribute('tam', new T.BufferAttribute(t, 1));
  const est = new T.Points(G, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, uniforms: { alto: { value: r.domElement.height / 1920 }, veloz: { value: 0 } },
    vertexShader: 'attribute float tam; uniform float alto; varying vec3 k; void main(){ k = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = tam * 5. * alto + 1.; }',
    fragmentShader: 'varying vec3 k; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(k * pow(max(0., 1. - d), 2.2) * 1.8, 1.); }' })); est.frustumCulled = false; g.add(est);
  // Disco del sol con halo.
  const halo = new T.Mesh(new T.PlaneGeometry(radio * .55, radio * .55), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ float d = length(u); float a = smoothstep(1., 0., d); gl_FragColor = vec4(vec3(1., .86, .66) * (smoothstep(.105, .085, d) * 5. + pow(a, 9.) * 1.6) + vec3(1., .55, .28) * pow(a, 4.) * .22, 1.); }' }));
  halo.position.copy(S).multiplyScalar(radio * .98); halo.lookAt(0, 0, 0); g.add(halo); g.frustumCulled = false;
  return { o: g, cubo: cubo.texture, sol: S, halo, est, animar: ojo => g.position.copy(ojo) };
}

export async function crearTierra(r, { sol, radio = 4600, giro = [0, 0, 0], nubes = .55, textura = '/biblioteca/texturas/tierra/dia.jpg' }) {
  const S = new T.Vector3(...sol).normalize(), g = new T.Group(), tx = await new T.TextureLoader().loadAsync(textura); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = T.RepeatWrapping;
  const u = { tx: { value: tx }, S: { value: S }, t: { value: 0 }, nub: { value: nubes }, ojo: { value: new T.Vector3() } };
  const bola = new T.Mesh(new T.SphereGeometry(radio, 220, 160), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 P, N, W; varying vec2 vUv; void main(){ P = normalize(position); vUv = uv; N = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); W = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `#define OCT 6\nuniform sampler2D tx; uniform vec3 S; uniform float t, nub; varying vec3 P, N, W; varying vec2 vUv; ${RUIDO}
      float nube(vec3 p){ vec3 w = vec3(fz(p * 6. + t * .004), fz(p * 6. + 7.), fz(p * 6. + 15.)) - .5, v = vec3(fz(p * 24. + w * 4.), fz(p * 24. + 5.), fz(p * 24. + 11.)) - .5; float zona = fz(p * 4. + w * 1.5 + 40.), a = fz(p * 13. + w * 7. + v * 1.4), b = fz(p * 70. + v * 6.), h = fz(p * 210. + v * 9.); float d = a * .62 + b * .26 + h * .12 + (zona - .5) * .75 + (nub - .5) * .5; return smoothstep(.47, .78, d); }
      void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - W); float d = fz(P * 85.), e = fz(P * 260.); vec3 k = texture2D(tx, vUv + vec2(d - .5, e - .5) * .0022, -.5).rgb; float mar = smoothstep(.02, .10, k.b - max(k.r, k.g * .95) + .02);
        k = pow(k, vec3(.82)) * 1.25; k = mix(k * (.72 + .56 * d) * (.8 + .4 * e), mix(k, vec3(.012, .10, .30), .45) * (.9 + .2 * d), mar);
        float c = nube(P), s = nube(normalize(P + S * .006)); k *= 1. - .55 * s * (1. - c);
        float l = dot(n, S), dia = smoothstep(-.12, .5, l); k += mar * vec3(1., .85, .6) * pow(max(dot(reflect(-S, n), V), 0.), 26.) * .5; vec3 nb = vec3(.93, .96, 1.) * (.62 + .5 * smoothstep(.15, .9, c)); k = mix(k, nb, c * .9);
        k *= mix(vec3(.02, .035, .08), vec3(1.12, 1.05, .98), dia); float f = pow(1. - max(dot(n, V), 0.), 3.2); k = mix(k, vec3(.22, .52, 1.15), clamp(f * 1.05, 0., .92) * (.18 + dia)); gl_FragColor = vec4(k, 1.); }` })); bola.rotation.set(...giro); g.add(bola);
  const aire = new T.Mesh(new T.SphereGeometry(radio * 1.035, 200, 140), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { S: u.S, R: { value: radio }, C: { value: new T.Vector3() } }, vertexShader: 'varying vec3 W; void main(){ vec4 w = modelMatrix * vec4(position, 1.); W = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 S, C; uniform float R; varying vec3 W; void main(){ vec3 d = normalize(W - cameraPosition), q = C - cameraPosition; float b = dot(q, d); vec3 p = cameraPosition + d * b - C; float h = (length(p) - R) / (R * .035), l = smoothstep(-.35, .55, dot(normalize(p), S)); float a = h < 0. ? 0. : exp(-h * 7.5) * 1.6 + exp(-h * 2.6) * .30 * (1. - h); gl_FragColor = vec4(mix(vec3(.12, .38, 1.), vec3(.6, .85, 1.2), exp(-h * 14.)) * max(a, 0.) * (.12 + l), 1.); }` })); g.add(aire);
  return { o: g, u, colocar: p => { g.position.set(...p); aire.material.uniforms.C.value.set(...p); }, animar: t => { u.t.value = t; } };
}

// Planeta de fantasía: franjas o manchas, aire y anillos con su sombra.
export function crearPlaneta({ pos, radio, giro = [0, 0, 0], colores = ['#0f6f78', '#3fb9b6', '#d9c79a'], tipo = 'franjas', aire = '#6fe6ff', anillos, sol, luz = 1 }) {
  const g = new T.Group(), S = new T.Vector3(...sol).normalize(), k = colores.map(c => new T.Color(c)); g.position.set(...pos); g.rotation.set(...giro); g.updateMatrixWorld(true); const eje = new T.Vector3(0, 1, 0).applyQuaternion(g.quaternion), A = anillos ?? { de: 9, a: 9 };
  const u = { S: { value: S }, a: { value: k[0] }, b: { value: k[1] }, c: { value: k[2] }, aire: { value: new T.Color(aire) }, luz: { value: luz }, eje: { value: eje }, C: { value: g.position }, R: { value: radio }, an: { value: new T.Vector2(A.de, A.a) }, t: { value: 0 } };
  const perfil = 'float banda(float x){ return clamp(.35 + .9 * nz(vec3(x * 60., 2., 1.)) * nz(vec3(x * 17., 5., 3.)) + .5 * nz(vec3(x * 190., 8., 1.)) - .25, 0., 1.) * smoothstep(0., .04, x) * smoothstep(1., .95, x) * (1. - .85 * smoothstep(.03, .0, abs(x - .62))); }', vs = 'varying vec3 P, N, W; void main(){ P = position; N = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); W = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  g.add(new T.Mesh(new T.SphereGeometry(radio, 160, 120), new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: `#define OCT 6\nuniform vec3 S, a, b, c, aire, eje, C; uniform vec2 an; uniform float R, luz, t; varying vec3 P, N, W; ${RUIDO} ${perfil}
    void main(){ vec3 p = normalize(P), n = normalize(N), V = normalize(cameraPosition - W); vec3 w = vec3(fz(p * 3.), fz(p * 3. + 8.), fz(p * 3. + 17.)) - .5; float f = ${tipo === 'franjas' ? 'fz(vec3(p.x * 1.6 + w.x, p.y * 11. + w.y * 2.6, p.z * 1.6 + w.z)), h = fz(vec3(p.xz * 5. + w.xz * 5., p.y * 26. + w.y * 9.).xzy)' : 'fz(p * 3.4 + w * 2.6), h = fz(p * 11. + w * 5.)'}; vec3 k = mix(a, b, smoothstep(.32, .62, f)); k = mix(k, c, smoothstep(.55, .78, h * .6 + f * .5) * .75); k *= .72 + .56 * h;
      float l = dot(n, S), d = smoothstep(-.10, .75, l), so = 1.; float q = dot(S, eje); if (abs(q) > .001) { float s = dot(C - W, eje) / q; if (s > 0.) { float x = (length(W + S * s - C) / R - an.x) / (an.y - an.x); if (x > 0. && x < 1.) so = 1. - .6 * banda(x); } }
      k *= mix(vec3(.015, .03, .05), vec3(1.05, 1., .95), d * so) * luz; float r = pow(1. - max(dot(n, V), 0.), 3.); k += aire * r * (.04 + d) * .75 * luz; gl_FragColor = vec4(k, 1.); }` })));
  if (anillos) { const q = new T.RingGeometry(radio * A.de, radio * A.a, 220, 1); q.rotateX(-Math.PI / 2); const o = new T.Mesh(q, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: u, vertexShader: vs, fragmentShader: `uniform vec3 S, a, b, c, C; uniform vec2 an; uniform float R, luz; varying vec3 P, N, W; ${RUIDO.replace(/float fz[\s\S]*$/, '')} ${perfil}
    void main(){ float x = (length(P) / R - an.x) / (an.y - an.x), f = banda(x); vec3 q = W - C; float l = dot(q, S), s = l < 0. ? smoothstep(.97, 1.03, length(q - S * l) / R) : 1.; vec3 k = mix(vec3(.86, .80, .66), mix(b, vec3(1.), .35), nz(vec3(x * 23., 1., 7.))) * (.10 + .95 * s) * luz; gl_FragColor = vec4(k, f * .92); }` })); o.renderOrder = 1; g.add(o); }
  return { o: g, animar: t => { u.t.value = t; } };
}
// Estelas de luz: estrellas que pasan rápido cuando la nave acelera.
function crearEstelas(azar, { inicio, fin, eje = [0, 1, 0], largo = 900, cuantas = 260 }) {
  const E = new T.Vector3(...eje).normalize(), g = new T.PlaneGeometry(1, 1), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float a; varying vec2 u; void main(){ float x = 1. - abs(u.x * 2. - 1.); gl_FragColor = vec4(vec3(.65, .82, 1.2) * x * x * sin(u.y * 3.14159) * a, 1.); }' });
  const o = new T.InstancedMesh(g, m, cuantas), base = Array.from({ length: cuantas }, () => [(azar() - .5) * 5200, azar(), -600 - azar() * 5000, .5 + azar()]), M = new T.Matrix4(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), E); o.frustumCulled = false; o.renderOrder = 3;
  return { o, animar: (t, c) => { const u = (t - inicio) / (fin - inicio), a = u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI); m.uniforms.a.value = a * 1.2; o.visible = a > 0; base.forEach(([x, y, z, v], i) => { const h = ((y - t * v * 1.6) % 1 + 1) % 1 - .5, p = new T.Vector3(x, 0, z).addScaledVector(E, h * 6000).applyQuaternion(c.quaternion).add(c.position); M.compose(p, c.quaternion.clone().multiply(q), new T.Vector3(3.2, largo * a * v, 1)); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; } };
}
// Monta el escenario orbital de un plano a partir de los datos: espacio, Tierra, planetas, nave y torre.
export async function crearOrbita(r, s, e, p, azar) {
  const d = { ...e.orbita, ...p.orbita }, sol = d.sol, partes = [], pon = x => { s.add(x.o); partes.push(x); return x; };
  const esp = pon(crearEspacio(r, azar, { ...d.espacio, sol })); s.background = esp.cubo;
  if (d.tierra) { const t = pon(await crearTierra(r, { sol: d.solTierra, ...d.tierra })); t.colocar(d.tierra.pos); } const mundos = (d.planetas ?? []).map(q => pon(crearPlaneta({ sol: d.solTierra, ...q })));
  // Lo que se refleja en el metal: nebulosa, dos focos de estudio y el planeta debajo.
  const env = new T.Scene(), bola = (r1, c, q) => { const o = new T.Mesh(new T.SphereGeometry(r1, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(...c) })); o.position.set(...q); env.add(o); }; env.background = esp.cubo; bola(7, [16, 13, 10], [-40, 42, 20]); bola(5, [5, 6, 9], [45, 20, 30]); bola(46, d.rebote ?? [.22, .42, .85], [0, -62, -6]);
  const tono = r.toneMapping; r.toneMapping = T.NoToneMapping; s.environment = new T.PMREMGenerator(r).fromScene(env, .02).texture; r.toneMapping = tono;
  const foco = (c, f, q) => { const l = new T.DirectionalLight(c, f); l.position.set(...q); s.add(l, l.target); return l; }, L = { principal: 2.6, relleno: .9, abajo: .8, ...d.luz }, k = foco('#ffe9cf', L.principal, [-900, 1000, 620]); foco('#7fa0ff', L.relleno, [800, 200, 500]); foco(d.color_abajo ?? '#4f8dff', L.abajo, [0, -900, 200]);
  k.castShadow = true; k.shadow.mapSize.set(4096, 4096); Object.assign(k.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 10, far: 3000 }); k.shadow.bias = -.0006; k.shadow.normalBias = 1.2;
  let nave = null; if (p.nave !== null) { nave = crearEstadio(r, { espacio: esp, azar, cerca: p.nave?.dentro ? p.camara.claves.map(k => k.pos) : null, ...p.nave }); s.add(nave.o); } if (p.torre) s.add(crearTorre(p.torre === true ? {} : p.torre)); if (p.estelas) partes.push((x => (s.add(x.o), x))(crearEstelas(azar, p.estelas)));
  return { animar: (t, c, tramo) => { c.updateMatrixWorld(); esp.animar(c.position); partes.slice(1).forEach(x => x.animar(t, c)); if (!nave) return; if (p.nave?.claves) { const [a, b] = tramo(p.nave.claves.map(q => ({ giro: [0, 0, 0], ...q })), t); nave.o.position.copy(a); nave.o.rotation.set(...b.toArray().map(x => x * Math.PI / 180)); nave.o.updateMatrixWorld(true); k.position.copy(nave.o.position).add(new T.Vector3(-900, 1000, 620)); k.target.position.copy(nave.o.position); k.target.updateMatrixWorld(); } nave.animar(t, c.position); } };
}
