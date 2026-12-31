// PRUEBA DE TIEMPO: ciudad repetida por código, luz por ventana calculada en la fachada.
import * as T from 'three';
const RUIDO = `float hz(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
 float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hz(i), hz(i+vec2(1,0)), f.x), mix(hz(i+vec2(0,1)), hz(i+vec2(1,1)), f.x), f.y); }`;
export async function crearCiudad(r, s, e, p, azar) {
  const d = { ...e.ciudad, ...p.ciudad }, cajas = [], N = d.lado ?? 17, paso = 62;
  let ventanas = 0; const pon = (x, y, z, w, h, l, tipo, sem) => cajas.push([x, y, z, w, h, l, tipo, sem]);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) for (const [ox, oz] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) {
    if (d.hueco && Math.hypot(i * paso + ox - d.hueco[0], j * paso + oz - d.hueco[1]) < d.hueco[2]) continue;
    const w = 16 + azar() * 8, l = 16 + azar() * 8, h = 60 + 190 * azar() ** 2.2 + 60 * azar(), sem = azar() * 1000, tipo = azar() < .5 ? 0 : 1, x = i * paso + ox, z = j * paso + oz;
    ventanas += Math.floor(h / 3.4) * Math.floor(w / 2.6) * 2 + Math.floor(h / 3.4) * Math.floor(l / 2.6) * 2;
    const c = h * (.55 + .2 * azar()); pon(x, 0, z, w, c, l, tipo, sem); pon(x, c, z, w * .82, h - c, l * .82, tipo, sem + 7);
    pon(x, c - .6, z, w + 1.4, 1.1, l + 1.4, 3, sem); pon(x, h - .5, z, w * .82 + 1.2, 1.4, l * .82 + 1.2, 3, sem); pon(x + 2, h, z - 2, 3.4, 5, 3.4, 3, sem); pon(x, 4.4, z, w + .9, .7, l + .9, 3, sem);
  }
  const g = new T.InstancedBufferGeometry(), b = new T.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); g.index = b.index; for (const k of ['position', 'normal']) g.setAttribute(k, b.attributes[k]);
  g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(cajas.flatMap(q => q.slice(0, 4))), 4)); g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(cajas.flatMap(q => q.slice(4))), 4)); g.instanceCount = cajas.length;
  const u = { luz: { value: new T.Color(d.luz ?? '#5b86d8') }, bajo: { value: new T.Color(d.bajo ?? '#0b1730') }, bruma: { value: new T.Color(d.bruma ?? '#0a1530') }, sol: { value: new T.Vector3(...(d.sol ?? [-.5, .6, .4])).normalize() }, enc: { value: d.encendidas ?? 0 }, den: { value: d.densidad ?? .0016 } };
  const m = new T.ShaderMaterial({ uniforms: u, vertexShader: 'attribute vec4 a, b; varying vec3 P, N, O; varying vec4 D; void main(){ vec3 q = position * vec3(a.w, b.x, b.y); O = q; P = q + a.xyz; N = normal; D = vec4(a.w, b); D = vec4(abs(normal.x) > .5 ? b.y : a.w, b.x, b.z, b.w); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }',
    fragmentShader: `uniform vec3 luz, bajo, bruma, sol; uniform float enc, den; varying vec3 P, N, O; varying vec4 D; ${RUIDO}
    void main(){ vec3 V = P - cameraPosition; float R = length(V); V /= R; vec3 n = normalize(N); float uu = abs(n.x) > .5 ? O.z * sign(-n.x) : O.x * sign(n.z), px = max(fwidth(uu), fwidth(O.y));
      vec3 base = D.z > .5 ? vec3(.17, .085, .06) : vec3(.10, .115, .14); base *= .75 + .5 * nz(vec2(uu, O.y) * .4 + D.w); float al = .0; vec3 em = vec3(0.);
      if (abs(n.y) < .5 && D.z < 2.5) {
        float nx = floor(D.x / 2.6), pw = D.x / nx, ph = 3.4; vec2 q = vec2(uu + D.x * .5, O.y), id = floor(q / vec2(pw, ph)), f = q - (id + .5) * vec2(pw, ph);
        if (px < .06) { vec2 lad = vec2(uu, O.y) / vec2(.25, .075); lad.x += .5 * mod(floor(lad.y), 2.); vec2 j = abs(fract(lad) - .5); base *= mix(1., .72 + .28 * step(j.x, .46) * step(j.y, .40), smoothstep(.06, .02, px) * step(.5, D.z)) ; base *= .85 + .3 * hz(floor(lad)) ; }
        vec2 t = vec2(.72, 1.02), w = abs(f - vec2(0., .1)) - t; float dentro = smoothstep(px, -px, max(w.x, w.y)), marco = smoothstep(px, -px, max(w.x, w.y) - .12) ;
        base = mix(base, vec3(.20, .19, .18), marco * .7); base *= 1. - .55 * smoothstep(.45, 0., f.y - 1.12) * step(1.12, f.y) * step(abs(f.x), .84);
        float cruz = max(smoothstep(.035 + px, .035, abs(f.x)), smoothstep(.035 + px, .035, abs(f.y - .35))) * smoothstep(.12, .03, px);
        float h1 = hz(id + D.w * 1.7 + n.xz * 31.), on = step(1. - enc, h1);
        vec3 rf = reflect(V, n); vec3 vid = mix(vec3(.006, .009, .016), luz * .30, .10 + .5 * pow(1. - abs(dot(V, n)), 4.)) * (.6 + .8 * smoothstep(-.1, .6, rf.y));
        vec3 cuarto = vec3(1., .56, .20) * (.5 + .7 * h1);
        if (px < .10 && on > .5) { // cuarto con fondo: se ve moverse al pasar
          vec3 r3 = vec3(abs(n.x) > .5 ? V.z * sign(-n.x) : V.x * sign(n.z), V.y, max(-dot(V, n), .02)); vec3 o = vec3(f.x, f.y - .1, 0.); vec3 ta = (sign(r3) * vec3(1.25, 1.55, 3.4) - o * vec3(1., 1., 0.)) / r3; float k = min(ta.x, min(ta.y, ta.z)); vec3 h = o + r3 * k; float at = 1. / (1. + .5 * dot(h - vec3(.2, 1.2, 1.5), h - vec3(.2, 1.2, 1.5)));
          cuarto = vec3(1., .60, .25) * at * (k == ta.z ? 1.5 : k == ta.y ? .7 : 1.) * 2.2; float cort = smoothstep(.02, -.02, .72 - abs(f.x) - .26 - .05 * sin(f.y * 3.)) ; cuarto = mix(cuarto, vec3(1., .50, .20) * (.45 + .25 * sin(f.x * 60.)), cort * .85); }
        vec3 c = mix(vid, cuarto, on); base = mix(base, vec3(0.), dentro * (1. - cruz)); em = c * dentro * (1. - cruz * .95);
      } else if (abs(n.y) > .5) base *= .7;
      float dif = max(dot(n, sol), 0.), cielo = .35 + .35 * n.y + .3 * smoothstep(0., 120., P.y); vec3 c = base * (luz * (dif * 1.5 + cielo * .7) + bajo) + em;
      float ni = 1. - exp(-pow(R * den, 1.3) * (1. + 1.8 * exp(-max(P.y, 0.) / 26.))); gl_FragColor = vec4(mix(c, bruma * (1. + .7 * exp(-max(P.y, 0.) / 60.)), ni), 1.); }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; s.add(o);
  const suelo = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 P; void main(){ P = position; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }', fragmentShader: `uniform vec3 luz, bruma; uniform float den; varying vec3 P; ${RUIDO} void main(){ float R = length(P - cameraPosition); vec2 q = abs(mod(P.xz + 31., 62.) - 31.); float ac = smoothstep(23., 23.4, max(q.x, q.y)); vec3 c = mix(vec3(.05, .055, .07), vec3(.018, .02, .028), ac) * (.7 + .6 * nz(P.xz * .7)) * luz * 1.4; float ni = 1. - exp(-pow(R * den, 1.3) * 2.8); gl_FragColor = vec4(mix(c, bruma * 1.7, ni), 1.); }` })); s.add(suelo);
  s.background = new T.Color(d.bruma ?? '#0a1530'); console.error(`torres ${cajas.length / 6 | 0}, ventanas ${ventanas}`); window.ventanas = ventanas;
  return { animar() { } };
}
