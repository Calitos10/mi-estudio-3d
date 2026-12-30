// Fenómenos de la luz: cielo que cambia con las capas, prisma que reparte los colores y fotones que rebotan.
import * as T from 'three';
const RUIDO = 'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 11.; a *= .5; } return s; }';
const col = x => ({ value: new T.Color(x) });

// Cúpula de cielo. e.cielo: { dia: {arriba, abajo, nube}, tarde: {arriba, medio, abajo, nube}, sol: dirección }. Mezcla según el nivel de las capas "dia" y "tarde".
export function crearCielo(d, niveles) {
  const u = { t: { value: 0 }, nd: niveles.dia, nt: niveles.tarde, sol: { value: new T.Vector3(...d.sol).normalize() }, da: col(d.dia.arriba), db: col(d.dia.abajo), dn: col(d.dia.nube), ta: col(d.tarde.arriba), tm: col(d.tarde.medio), tb: col(d.tarde.abajo), tn: col(d.tarde.nube) };
  const o = new T.Mesh(new T.SphereGeometry(42, 48, 32), new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, nd, nt; uniform vec3 sol, da, db, dn, ta, tm, tb, tn; varying vec3 q; ${RUIDO}
      void main(){ vec3 v = normalize(q); float y = max(v.y, 0.); vec3 a = mix(db, da, 1. - exp(-y * 3.6)) * 1.0; vec3 b = mix(mix(tb * .92, tm, smoothstep(.02, .20, y)), ta, smoothstep(.16, .60, y));
        vec2 p = v.xz / (y + .28) * 1.5 + vec2(t * .012, t * .004); float k = fb(p + fb(p * 1.7) * .7), c = smoothstep(.60, .86, k) * smoothstep(.02, .16, y), g = smoothstep(.55, .9, k);
        a = mix(a, dn * mix(1.25, .95, g), c * .9); b = mix(b, mix(tn * 1.15, ta * 1.1, g * .8), c * .8);
        float baja = 1. - nt; vec3 s = normalize(vec3(sol.x, sol.y + .32 * baja, sol.z)); float m = max(dot(v, s), 0.); b += vec3(1., .62, .28) * (pow(m, 14.) * .30 + pow(m, 220.) * 1.2) + vec3(1., .74, .40) * smoothstep(.9990, .9993, m) * 5.;
        gl_FragColor = vec4(a * nd + b * nt, 1.); }` }));
  o.frustumCulled = false; o.renderOrder = -9; return { o, animar: (t, c) => { u.t.value = t; o.position.copy(c.position); } };
}

// Prisma de cristal: entra un rayo blanco por la izquierda y sale abierto en colores por la derecha. "rayos": { inicio } de cada plano.
export function crearPrisma({ en, radio: R }, rayos) {
  const g = new T.Group(), f = new T.Shape(), P = [90, 210, 330].map(a => [Math.cos(a * Math.PI / 180) * R, Math.sin(a * Math.PI / 180) * R]); P.forEach((p, i) => i ? f.lineTo(...p) : f.moveTo(...p)); f.closePath();
  const z = R * .95, cr = new T.Mesh(new T.ExtrudeGeometry(f, { depth: z, bevelEnabled: false }), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 P, N, L; void main(){ L = position; vec4 p = modelMatrix * vec4(position, 1.); P = p.xyz; N = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 P, N, L; void main(){ vec3 V = normalize(cameraPosition - P), n = normalize(N); float f = pow(1. - abs(dot(n, V)), 3.), b = smoothstep(.0, 1., (L.x * .5 + L.y) / ${(2 * R).toFixed(4)} + .5); gl_FragColor = vec4(vec3(.62, .82, 1.) * (.035 + .10 * b * b + .5 * f), 1.); }` })); cr.position.z = -z / 2;
  { const br = new T.MeshBasicMaterial({ color: new T.Color('#dff2ff').multiplyScalar(1.15) }), Y = new T.Vector3(0, 1, 0), une = (a, b) => { const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(R * .012, R * .012, d.length(), 8), br); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); g.add(o); }, q = (i, s) => new T.Vector3(...P[i % 3], s * z / 2); for (let i = 0; i < 3; i++) { une(q(i, 1), q(i + 1, 1)); une(q(i, -1), q(i + 1, -1)); une(q(i, 1), q(i, -1)); } } // aristas que brillan
  g.add(cr);
  const u = { a: { value: 0 }, b: { value: 0 }, R: { value: R }, t: { value: 0 } }, w = R * 7, luz = new T.Mesh(new T.PlaneGeometry(w, w), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float a, b, R, t; varying vec2 q; ${RUIDO}
      vec3 arco(float x){ vec3 c = clamp(abs(mod(x * 4.6 + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); return c * c * (3. - 2. * c); }
      void main(){ vec2 E = vec2(-R * .433, R * .25), S = vec2(R * .433, R * .22), d = normalize(vec2(.62, -.52)), p = q - E; float x = dot(p, d), y = dot(p, vec2(-d.y, d.x)); vec3 c = vec3(0.);
        float polvo = .85 + .3 * n(q * 90. + t * vec2(.8, .3)); float w = R * .055; c += vec3(1., .97, .9) * (exp(-y * y / (w * w)) * 1.9 + exp(-abs(y) / (w * 2.2)) * .22) * step(x, 0.) * smoothstep(R * 4.6 * a, R * 4.6 * a - R * .5, x + R * 4.6) * smoothstep(0., .05, a) * polvo;
        vec2 k = S - E; float L = length(k); vec2 e = k / L; float i = dot(p, e), j = dot(p, vec2(-e.y, e.x)); float dentro = smoothstep(.0, .15, b) * step(0., i) * step(i, L); c += vec3(.95, .97, 1.) * exp(-pow(j / (w * (1. + i / L)), 2.)) * dentro * .7;
        vec2 r = q - S; float l = length(r), an = atan(r.y, r.x), z0 = -.30, z1 = -.98, v = (an - z0) / (z1 - z0), an2 = smoothstep(0., .07, v) * smoothstep(1., .93, v); if (r.x > 0.) c += arco(v * .98) * an2 * smoothstep(R * 4.2 * b, R * 4.2 * b - R * .8, l) * 1.55 * (1. - .10 * l / R) * polvo * smoothstep(0., .1, b);
        gl_FragColor = vec4(c * smoothstep(3.5, 3.0, max(abs(q.x), abs(q.y)) / R), 1.); }` })); g.add(luz); g.position.fromArray(en); g.rotation.y = -.30;
  const s = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  return { o: g, animar: t => { luz.visible = !!rayos; if (rayos) { u.t.value = t; u.a.value = s((t - rayos.inicio) / .5); u.b.value = s((t - rayos.inicio - .55) / 1.1); } } };
}

// Granos de luz de todos los colores que cruzan el aire. El azul choca y rebota; el rojo y el naranja siguen rectos.
const COLORES = [['#ff3b30', .13], ['#ff8a1f', .16], ['#ffd02e', .13], ['#4fd06a', .08], ['#2f7bff', .38], ['#7a5cff', .12]];
const MODOS = { dia: { de: [2.6, 7.0, -5.0], abre: [.42, .5, .5], va: [-.62, -.80, .10], largo: 8.4, v: 1.7, primero: [1.6, 5.4], salta: 1.5 }, tarde: { de: [-2.0, 2.85, -8.6], abre: [.35, .30, .5], va: [.33, -.21, 1], largo: 7.6, v: 2.1, primero: [.3, 3.6], salta: 1.5 } };
export function crearFotones({ modo, inicio = 0 }, azar) {
  const m = MODOS[modo], N = modo === 'dia' ? 190 : 210, va = new T.Vector3(...m.va).normalize(), geo = new T.SphereGeometry(1, 12, 8), o = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), N), aire = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: .5, depthWrite: false }), N * 2), grupo = new T.Group(); grupo.add(o, aire); o.frustumCulled = aire.frustumCulled = false;
  const dir = () => { const z = azar() * 2 - 1, a = azar() * 6.283, s = Math.sqrt(1 - z * z); return new T.Vector3(Math.cos(a) * s, Math.sin(a) * s, z * .55).normalize(); };
  const F = Array.from({ length: N }, (_, i) => {
    let x = azar(), k = 0; while (k < COLORES.length - 1 && x > COLORES[k][1]) x -= COLORES[k++][1]; const c = new T.Color(COLORES[k][0]).multiplyScalar(k > 3 ? 2.6 : 1.9); o.setColorAt(i, c);
    const p = new T.Vector3(...m.de).add(new T.Vector3((azar() - .5) * 2 * m.abre[0], (azar() - .5) * 2 * m.abre[1], (azar() - .5) * 2 * m.abre[2])), pasos = [{ p, d: va, l: m.largo }], azul = modo === 'tarde' ? k > 2 || (k === 2 && azar() < .7) : k > 3 || (k === 3 && azar() < .35);
    if (azul) { pasos[0].l = m.primero[0] + azar() * (m.primero[1] - m.primero[0]); for (let j = 0; j < 3; j++) { const a = pasos.at(-1); pasos.push({ p: a.p.clone().addScaledVector(a.d, a.l), d: dir(), l: m.salta * (.6 + azar() * .8) }); } }
    return { pasos, total: pasos.reduce((s, q) => s + q.l, 0), fase: azar(), azul };
  });
  const M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), E = new T.Vector3(), W = new T.Vector3(); let n = 0;
  F.forEach(f => f.pasos.slice(1, 3).forEach(q => { aire.setMatrixAt(n++, M.compose(q.p, Q.identity(), E.setScalar(.016))); })); aire.count = n;
  return { o: grupo, animar: t => {
    const sale = Math.min(1, Math.max(0, (t - inicio) / .8)); F.forEach((f, i) => {
      let s = ((t * m.v / f.total + f.fase) % 1) * f.total, j = 0; const borde = Math.min(1, s * 2.5, (f.total - s) * 2); while (s > f.pasos[j].l && j < f.pasos.length - 1) s -= f.pasos[j++].l; const q = f.pasos[j], golpe = j ? Math.exp(-s * 7) : 0, r = .033 * (1 + 1.3 * golpe) * borde * sale;
      Q.setFromUnitVectors(Z, q.d); o.setMatrixAt(i, M.compose(W.copy(q.p).addScaledVector(q.d, s), Q, E.set(r, r, r * (3.2 - 2. * golpe))));
    }); o.instanceMatrix.needsUpdate = true;
  } };
}
