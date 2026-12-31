// Aspecto de cine: luz calculada en Blender en dos capas, reflejos, pantalla del móvil y acabado final.
import * as T from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { crearMensajes } from './mensajes.js';

// Suma la luz de luna, la de la rendija y la de la lámpara. Los pies tapan la rendija y proyectan sombra hacia quien mira.
export const crearFijo = (mapas, u, reflejo) => new T.ShaderMaterial({
  defines: { ANCHA: mapas.lampara ? '.07' : '.34', ...(mapas.lampara && { LAMPARA: 1 }), ...(reflejo && { REFLEJO: 1 }) },
  uniforms: { mapaLuna: { value: mapas.luna }, mapaRendija: { value: mapas.rendija }, mapaLampara: { value: mapas.lampara ?? null }, rendija: u.rendija, luna: u.luna, lampara: u.lampara, pie: u.pie, huella: u.huella, espejo: { value: reflejo?.textura ?? null }, aEspejo: { value: reflejo?.matriz ?? null } },
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = vec2(uv.x, 1. - uv.y); vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `uniform sampler2D mapaLuna, mapaRendija, mapaLampara, espejo; uniform mat4 aEspejo; uniform float rendija, luna, lampara; uniform vec2 pie[2]; uniform vec3 huella[4]; varying vec2 vUv; varying vec3 vP;
    float tapa(vec2 f){ if (f.y <= 0.) return 0.; float z = max(vP.z, 0.), k = (z + .05) / (z + .45), L = ANCHA, a = mix(vP.x, -L, k), b = mix(vP.x, L, k);
      return clamp((min(b, f.x + f.y) - max(a, f.x - f.y)) / (b - a), 0., 1.); }
    #ifdef LAMPARA
    vec3 tope(vec3 c){ return c * min(1., 9. / max(max(c.r, max(c.g, c.b)), .001)); }
    #else
    vec3 tope(vec3 c){ return min(c, vec3(14.)); }
    #endif
    void main(){ float o = clamp(tapa(pie[0]) + tapa(pie[1]), 0., 1.); o = mix(o, o * .35, smoothstep(.03, .3, vP.y));
      vec3 c = texture2D(mapaLuna, vUv).rgb * luna + tope(texture2D(mapaRendija, vUv).rgb) * rendija * (1. - .94 * o) * (1. - smoothstep(1.85, 1.98, vP.y) * step(vP.z, .06));
      #ifdef LAMPARA
      c += min(texture2D(mapaLampara, vUv).rgb, vec3(9.)) * lampara;
      for (int i = 0; i < 4; i++) { vec2 q = vP.xz - huella[i].xy; c *= 1. - huella[i].z * exp(-max(vP.y, 0.) * 14.) * (.62 * exp(-dot(q, q) / .012) + .25 * exp(-dot(q, q) / .07)); }
      #endif
      #ifdef REFLEJO
      vec3 ojo = normalize(cameraPosition - vP); float brillo = step(vP.y, .003), fr = .035 + .80 * pow(1. - clamp(ojo.y, 0., 1.), 4.); vec4 e = aEspejo * vec4(vP, 1.); vec2 g = e.xy / e.w; vec3 r = vec3(0.); float t = 0.;
      float veta = .75 + .5 * fract(sin(floor(vP.x / .13) * 91.7) * 437.5);
      for (int i = -2; i <= 2; i++) for (int j = -3; j <= 3; j++) { float w = exp(-float(i * i) * .3 - float(j * j) * .16); r += w * min(texture2D(espejo, g + vec2(float(i) * .0035, float(j) * .0065) / max(.5, e.w * .35)).rgb, vec3(6.)); t += w; }
      c += r / t * fr * veta * mix(.05, .9, brillo);
      #endif
      gl_FragColor = vec4(c, 1.); }`
});

// Espejo del suelo (y = 0): dibuja la escena vista desde abajo y la guarda para que el suelo la refleje.
export function crearReflejo(r, s, w, h, ocultar) {
  const rt = new T.WebGLRenderTarget(w >> 1, h >> 1, { type: T.HalfFloatType }), k = new T.PerspectiveCamera(), matriz = new T.Matrix4(), dir = new T.Vector3(), up = new T.Vector3();
  return { textura: rt.texture, matriz, dibujar(c) {
    c.updateMatrixWorld(); c.getWorldDirection(dir); up.set(0, 1, 0).transformDirection(c.matrixWorld); k.projectionMatrix.copy(c.projectionMatrix); k.projectionMatrixInverse.copy(c.projectionMatrixInverse);
    k.position.setFromMatrixPosition(c.matrixWorld); k.position.y *= -1; k.up.set(up.x, -up.y, up.z).negate().multiplyScalar(-1); k.lookAt(k.position.clone().add(new T.Vector3(dir.x, -dir.y, dir.z))); k.updateMatrixWorld();
    matriz.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    const v = ocultar.map(o => o.visible), tono = r.toneMapping, som = r.shadowMap.autoUpdate; ocultar.forEach(o => { o.visible = false; }); r.toneMapping = T.NoToneMapping; r.setRenderTarget(rt); r.clear(); r.render(s, k); r.setRenderTarget(null); r.toneMapping = tono; r.shadowMap.autoUpdate = som; ocultar.forEach((o, i) => { o.visible = v[i]; });
  } };
}

// Objetivo de cámara: desenfoca según la distancia al punto enfocado. "lente" = { fuerza, foco }.
class Objetivo extends Pass {
  constructor(s, c, w, h, lente) {
    super(); this.needsSwap = false; Object.assign(this, { s, c, lente });
    const med = { type: T.HalfFloatType, depthBuffer: false }, a = w >> 1, b = h >> 1; this.lleno = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }); this.m1 = new T.WebGLRenderTarget(a, b, med); this.m2 = new T.WebGLRenderTarget(a, b, med);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', q = (u, f) => new FullScreenQuad(new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }));
    this.u = { tC: { value: this.lleno.texture }, tZ: { value: this.lleno.depthTexture }, tM: { value: this.m1.texture }, px: { value: new T.Vector2(1 / a, 1 / b) }, nf: { value: new T.Vector2(c.near, c.far) }, foco: { value: 1 }, fuerza: { value: 10 } };
    const coc = 'uniform sampler2D tZ; uniform vec2 nf, px; uniform float foco, fuerza; float hondo(vec2 u){ float d = texture2D(tZ, u).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); } float circulo(float z){ return clamp(fuerza * (z - foco) / z, -MAXR, MAXR); }'.replaceAll('MAXR', '24.');
    this.p1 = q(this.u, `uniform sampler2D tC; varying vec2 vUv; ${coc} void main(){ vec2 e = px * .25; float z = min(min(hondo(vUv + e), hondo(vUv - e)), min(hondo(vUv + vec2(e.x, -e.y)), hondo(vUv + vec2(-e.x, e.y)))); vec3 k = texture2D(tC, vUv).rgb; if (any(isnan(k)) || any(isinf(k))) k = texture2D(tC, vUv + px * 1.5).rgb; if (any(isnan(k)) || any(isinf(k))) k = vec3(0.); float b = circulo(z); gl_FragColor = vec4(min(k, vec3(b < -1.5 ? 1.6 : 12.)), b); }`); // delante y borroso: sin manchas claras en los ojos
    this.p2 = q(this.u, `uniform sampler2D tM; varying vec2 vUv; uniform vec2 px; uniform float fuerza; void main(){ vec4 c = texture2D(tM, vUv); float yo = abs(c.a), tot = 1., cerca = 0., n = 0.; vec3 s = c.rgb; float R = min(24., max(fuerza * 1.6, 2.)), r = .8, a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
      for (int i = 0; i < 110; i++) { if (r > R) break; vec4 q = texture2D(tM, vUv + vec2(cos(a), sin(a)) * r * px); float t = abs(q.a); if (q.a > c.a) t = min(t, yo * 2.); float m = smoothstep(r - .9, r + .9, t); s += mix(s / tot, q.rgb, m); tot += 1.; cerca += m * step(q.a, -1.) * step(q.a, c.a - .8); n += 1.; a += 2.39996; r += 2.3 / r + .02; }
      gl_FragColor = vec4(s / tot, max(yo, 5. * cerca / n)); }`);
    this.p3 = q({ ...this.u, tD: { value: this.m2.texture } }, `uniform sampler2D tC, tD; uniform vec2 px; varying vec2 vUv; void main(){ vec4 b = vec4(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) b += texture2D(tD, vUv + px * 2. * vec2(float(i), float(j))) / 9.; vec3 k = texture2D(tC, vUv).rgb; if (any(isnan(k)) || any(isinf(k))) k = b.rgb; gl_FragColor = vec4(mix(k, b.rgb, smoothstep(.35, 1.5, b.a)), 1.); }`);
  }
  render(r, _, leer) {
    const tono = r.toneMapping; r.toneMapping = T.NoToneMapping; r.setRenderTarget(this.lleno); r.clear(); r.render(this.s, this.c); this.u.foco.value = this.lente.foco; this.u.fuerza.value = this.lente.fuerza * this.m1.height;
    r.setRenderTarget(this.m1); this.p1.render(r); r.setRenderTarget(this.m2); this.p2.render(r); r.setRenderTarget(leer); this.p3.render(r); r.toneMapping = tono;
  }
}

// Vapor de una taza: una cortina suave que siempre mira a la cámara.
export function crearHumo({ en, alto, ancho = alto * .75, fuerza = .5 }) {
  const u = { t: { value: 0 }, fuerza: { value: fuerza } }, g = new T.PlaneGeometry(ancho, alto); g.translate(0, alto / 2, 0);
  const o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, fuerza; varying vec2 q; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float y = q.y, x = (q.x - .5) * 2. + (n(vec2(y * 2.2 - t * .55, 3.)) - .5) * 1.1 * y; float hilo = 0.; for (int i = 0; i < 3; i++) { float c = (float(i) - 1.) * .22 + (n(vec2(y * 3. - t * .8, float(i) * 9.)) - .5) * .9 * y; float w = .07 + .16 * y; hilo += exp(-pow((x - c) / w, 2.)) * pow(n(vec2(x * 2., y * 4. - t * 1.1 + float(i) * 5.)), 1.6) * 1.5; }
      float a = hilo * smoothstep(0., .10, y) * pow(1. - y, 1.4) * smoothstep(1., .35, abs(q.x - .5) * 2.) * fuerza; gl_FragColor = vec4(vec3(1., .9, .78), clamp(a, 0., .8)); }` })); o.position.fromArray(en); o.frustumCulled = false;
  return { o, animar: (t, ojo) => { u.t.value = t + 20; o.rotation.y = Math.atan2(ojo.x - en[0], ojo.z - en[2]); } };
}
// Motas de polvo que flotan delante de la cámara.
export function crearPolvo(azar, centro) {
  const n = 170, p = new Float32Array(n * 3), base = Array.from({ length: n }, () => [centro.x + (azar() - .5) * 1.8, .1 + azar() * 2.2, centro.z + (azar() - .5) * 4.5, azar() * 6.28]), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const o = new T.Points(g, new T.PointsMaterial({ size: .0042, color: '#b9c8ff', transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); o.frustumCulled = false;
  return { o, animar: (t, ojo) => { base.forEach(([x, y, z, f], i) => { const q = [x + Math.sin(t * .23 + f) * .09, y + Math.sin(t * .17 + f * 2) * .07 - t * .006, z + Math.cos(t * .19 + f) * .09]; if (Math.hypot(q[0] - ojo.x, q[1] - ojo.y, q[2] - ojo.z) < 1.1) q[1] = -9; p.set(q, i * 3); }); g.attributes.position.needsUpdate = true; } };
}

// Lo que rodea a la puerta se refleja en el latón, la piel y el móvil.
export function entorno(r, s, desde) {
  const o = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType }), k = new T.CubeCamera(.05, 20, o); k.position.set(...desde);
  const tono = r.toneMapping; r.toneMapping = T.NoToneMapping; k.update(r, s); const g = new T.PMREMGenerator(r), e = g.fromCubemap(o.texture).texture; r.toneMapping = tono; return e;
}

// Estela de un giro brusco de cámara: arrastra la imagen ya terminada en la dirección del movimiento.
export function crearEstela(r, w, h) {
  const tex = new T.FramebufferTexture(w, h), u = { t: { value: tex }, d: { value: new T.Vector2() } }; tex.minFilter = tex.magFilter = T.LinearFilter;
  const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); s.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 x = vec3(0.); float n = 0.;
      for (int i = 0; i < 48; i++) { vec2 q = vUv + d * ((float(i) + g) / 48. - .5); float k = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.) + .0001; x += pow(texture2D(t, q).rgb, vec3(2.2)) * k; n += k; } gl_FragColor = vec4(pow(x / n, vec3(1. / 2.2)), 1.); }` }))); s.children[0].frustumCulled = false;
  return { dibujar([x, y]) { if (Math.hypot(x * w, y * h) < 5) return; u.d.value.set(x, y); r.setRenderTarget(null); r.copyFramebufferToTexture(tex); const a = r.autoClear, m = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.needsUpdate = false; r.render(s, c); r.autoClear = a; r.shadowMap.needsUpdate = m; } };
}
export function crearAcabado(r, s, c, a, w, h, lente) {
  r.toneMappingExposure = a.exposicion ?? 1;
  const e = new EffectComposer(r, new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }));
  e.addPass(lente ? new Objetivo(s, c, w, h, lente) : new RenderPass(s, c)); e.addPass(new UnrealBloomPass(new T.Vector2(w / 2, h / 2), a.brillo ?? .25, a.radio ?? .35, a.umbral ?? 1)); e.addPass(new OutputPass());
  const f = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: a.saturacion ?? 1.2 }, con: { value: a.contraste ?? 1.08 }, vin: { value: a.vineta ?? .35 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vin; varying vec2 vUv;
      void main(){ vec3 x = texture2D(tDiffuse, vUv).rgb; float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat); x = (x - .4) * con + .4;
        vec2 q = (vUv - .5) * vec2(1.05, .95); x *= 1. - vin * smoothstep(.12, .62, dot(q, q) * 1.6);
        x += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(clamp(x, 0., 1.), 1.); }` });
  e.addPass(f); return () => e.render();
}

// Pantalla de llamada: diseño propio, dibujada a partir de los datos del guion.
export function crearPantalla(d, foto) {
  if (d.tipo) return crearMensajes(d, foto);
  const W = 704, H = 1534, l = document.createElement('canvas'); l.width = W; l.height = H; const g = l.getContext('2d'), t = new T.CanvasTexture(l); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const material = new T.MeshBasicMaterial({ map: t, color: new T.Color(1, 1, 1).multiplyScalar(d.brillo ?? 1) }); t.flipY = false;
  const txt = (x, y, tam, s, color = '#fff') => { g.font = `${tam}px Oswald`; g.fillStyle = color; g.textAlign = 'center'; g.fillText(s, x, y); };
  const disco = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const auricular = (x, y, k, giro) => { g.save(); g.translate(x, y); g.rotate(giro); g.scale(k, k); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 13; g.beginPath(); g.arc(0, 26, 38, Math.PI * 1.18, Math.PI * 1.82); g.stroke(); g.lineWidth = 21; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 35, 5); g.lineTo(q * 37, 15); g.stroke(); } g.restore(); };
  const dibujar = s => {
    const seg = Math.floor(s + (d.contador_desde ?? 0)), f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#15233f'); f.addColorStop(.55, '#0c1730'); f.addColorStop(1, '#080d1c'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    txt(96, 78, 38, d.hora ?? '03:07'); g.fillStyle = '#fff'; [14, 21, 28, 35].forEach((a, i) => g.fillRect(540 + i * 13, 78 - a, 8, a)); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(610, 48, 50, 28); g.fillRect(616, 54, 12, 16); g.fillRect(663, 56, 5, 12); disco(W / 2, 62, 15, '#02040a');
    // ondas que laten con la llamada
    for (let i = 0; i < 3; i++) { const u = ((s * .55 + i / 3) % 1); g.strokeStyle = `rgba(255,120,80,${.45 * (1 - u)})`; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, 400, 120 + 95 * u, 0, 7); g.stroke(); }
    disco(W / 2, 400, 118, '#d9552f'); txt(W / 2, 458, 150, d.inicial ?? '?');
    txt(W / 2, 700, d.nombre.length > 14 ? 76 : 92, d.nombre); txt(W / 2, 790, 50, d.estado ?? `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`, '#8fd8f0');
    [['Silencio', 150], ['Teclado', W / 2], ['Altavoz', W - 150]].forEach(([n, x], i) => {
      disco(x, 1040, 68, i === 2 ? '#f2f5fb' : '#24365a'); g.strokeStyle = g.fillStyle = i === 2 ? '#0c1730' : '#fff'; g.lineWidth = 7; g.lineCap = 'round';
      if (i === 0) { g.beginPath(); g.roundRect(x - 12, 1005, 24, 44, 12); g.fill(); g.beginPath(); g.arc(x, 1036, 25, 0, Math.PI); g.moveTo(x, 1062); g.lineTo(x, 1074); g.stroke(); }
      if (i === 1) for (let q = 0; q < 9; q++) { g.beginPath(); g.arc(x - 24 + 24 * (q % 3), 1016 + 24 * Math.floor(q / 3), 6.5, 0, 7); g.fill(); }
      if (i === 2) { g.beginPath(); g.moveTo(x - 32, 1030); g.lineTo(x - 18, 1030); g.lineTo(x, 1012); g.lineTo(x, 1068); g.lineTo(x - 18, 1050); g.lineTo(x - 32, 1050); g.fill(); for (const q of [14, 28]) { g.beginPath(); g.arc(x + 4, 1040, q, -.8, .8); g.stroke(); } }
      txt(x, 1160, 34, n, '#c4cfe4');
    });
    disco(W / 2, 1330, 82, '#e2333f'); auricular(W / 2, 1318, 1, 0); t.needsUpdate = true;
  };
  return { material, dibujar };
}
