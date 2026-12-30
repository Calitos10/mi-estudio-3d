// Aspecto de cine: luz calculada en Blender en dos capas, reflejos, pantalla del móvil y acabado final.
import * as T from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// Suma la luz de luna y la de la rendija. Los pies tapan la rendija y proyectan sombra hacia quien mira.
export const crearFijo = (luna, rendija, u) => new T.ShaderMaterial({
  uniforms: { mapaLuna: { value: luna }, mapaRendija: { value: rendija }, rendija: u.rendija, luna: u.luna, pie: u.pie },
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = vec2(uv.x, 1. - uv.y); vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `uniform sampler2D mapaLuna, mapaRendija; uniform float rendija, luna; uniform vec2 pie[2]; varying vec2 vUv; varying vec3 vP;
    float tapa(vec2 f){ if (f.y <= 0.) return 0.; float z = max(vP.z, 0.), k = (z + .05) / (z + .45), L = .34, a = mix(vP.x, -L, k), b = mix(vP.x, L, k);
      return clamp((min(b, f.x + f.y) - max(a, f.x - f.y)) / (b - a), 0., 1.); }
    void main(){ float o = clamp(tapa(pie[0]) + tapa(pie[1]), 0., 1.); o = mix(o, o * .35, smoothstep(.03, .3, vP.y));
      gl_FragColor = vec4(texture2D(mapaLuna, vUv).rgb * luna + min(texture2D(mapaRendija, vUv).rgb, vec3(14.)) * rendija * (1. - .94 * o), 1.); }`
});

// Lo que rodea a la puerta se refleja en el latón, la piel y el móvil.
export function entorno(r, s, desde) {
  const o = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType }), k = new T.CubeCamera(.05, 20, o); k.position.set(...desde);
  const tono = r.toneMapping; r.toneMapping = T.NoToneMapping; k.update(r, s); const g = new T.PMREMGenerator(r), e = g.fromCubemap(o.texture).texture; r.toneMapping = tono; return e;
}

export function crearAcabado(r, s, c, a, w, h) {
  r.toneMappingExposure = a.exposicion ?? 1;
  const e = new EffectComposer(r, new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }));
  e.addPass(new RenderPass(s, c)); e.addPass(new UnrealBloomPass(new T.Vector2(w / 2, h / 2), a.brillo ?? .25, a.radio ?? .35, a.umbral ?? 1)); e.addPass(new OutputPass());
  const f = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: a.saturacion ?? 1.2 }, con: { value: a.contraste ?? 1.08 }, vin: { value: a.vineta ?? .35 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vin; varying vec2 vUv;
      void main(){ vec3 x = texture2D(tDiffuse, vUv).rgb; float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat); x = (x - .4) * con + .4;
        vec2 q = (vUv - .5) * vec2(1.05, .95); x *= 1. - vin * smoothstep(.12, .62, dot(q, q) * 1.6);
        x += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(clamp(x, 0., 1.), 1.); }` });
  e.addPass(f); return () => e.render();
}

// Pantalla de llamada: diseño propio, dibujada a partir de los datos del guion.
export function crearPantalla(d) {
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
