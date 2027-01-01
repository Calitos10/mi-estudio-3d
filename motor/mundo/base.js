// Mundos grandes (ciudades, naves, planetas, interiores enormes) hechos con piezas: cada pieza se pide en escenario.json y se mueve con los "canales" del plano.
import * as T from 'three';
import { crearAcabado } from '../cine.js';
import { crearActor } from '../actores.js';
import { crearCielo } from './cielo.js';
import { crearNave } from './nave.js';
import { crearCiudad, crearMar } from './ciudad.js';
import { crearNubes, crearChispas } from './volutas.js';
import { crearAzotea, crearTrabajador } from './cerca.js';
import { crearCapsulas } from './capsulas.js';
import { crearLetreros } from './letreros.js';
import { crearEspacio, crearFondoMarino, crearArcos } from './planeta.js';
const PIEZAS = { cielo: crearCielo, nave: crearNave, ciudad: crearCiudad, mar: crearMar, nubes: crearNubes, chispas: crearChispas, azotea: crearAzotea, trabajador: crearTrabajador, capsulas: crearCapsulas, espacio: crearEspacio, fondo_marino: crearFondoMarino, arcos: crearArcos, letreros: crearLetreros };
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mezcla = (a, b, u) => a + (b - a) * u;
export const liso = (a, b, x) => { const u = lim((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const generador = semilla => { let z = semilla >>> 0; return () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// Funciones comunes a todos los materiales: ruido, color del cielo en una dirección, bruma y sombra de la nave.
export const COMUN = `
uniform sampler2D uRuido; uniform float uT, uNiebla, uNieblaAlt, uNoche, uHalo, uNaveOn; uniform vec3 uSol, uSolC, uCenit, uMedio, uHoriz, uAtras, uNaveP;
vec4 ruido4(vec2 p){ return texture2D(uRuido, p / 256.); }
float ruido(vec2 p){ return texture2D(uRuido, p / 256.).r; }
float fbm(vec2 p){ float a = 0., k = .5; for (int i = 0; i < 5; i++) { a += k * ruido(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; k *= .5; } return a; }
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 cieloBase(vec3 d){ float h = max(d.y, 0.), s = max(dot(d, uSol), 0.); vec3 hz = mix(uAtras, uHoriz, pow(.5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSol.xz + 1e-4)), 1.6)); vec3 c = mix(hz, uMedio, smoothstep(0., .26, h)); c = mix(c, uCenit, smoothstep(.10, .80, h)); return c + uSolC * (pow(s, 7.) * .10 + pow(s, 48.) * .32) * uHalo; }
vec3 bruma(vec3 c, vec3 p){ vec3 v = p - cameraPosition; float d = length(v), h = max(0., .5 * (p.y + cameraPosition.y)); float f = 1. - exp(-d * uNiebla * exp(-h / uNieblaAlt)); v /= max(d, 1e-4); return mix(c, cieloBase(normalize(vec3(v.x, max(v.y, .015), v.z))) * .96, f); }
float flecha(vec2 q, float borde){ float u = (500. - q.y) / 1000.; float w = 3. + 147. * pow(clamp(u, 0., 1.), .95); return smoothstep(borde, -borde, abs(q.x) - w) * smoothstep(-borde, borde, (1. - u) * 1000.) * smoothstep(-borde, borde, u * 1000.); }
vec2 sombraNave(vec3 p){ if (uNaveOn < .5) return vec2(1.); float H = max(uNaveP.y - p.y, 0.); vec2 q = p.xz - uNaveP.xz; float s = flecha(q + uSol.xz / max(uSol.y, .05) * H, 6. + H * .03), a = flecha(q, 20. + H * .45); return vec2(1. - s, 1. - a * .80 * exp(-H / 700.)); }
`;
// Viste un material de three con el ruido y la bruma comunes. "parche" añade código propio en puntos conocidos.
export function vestir(m, ctx, parche = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, ctx.uni, parche.uniforms ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vL; varying vec3 vNL;\n${parche.vPars ?? ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${parche.vInicio ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vW = (modelMatrix * q).xyz; } vL = position; vNL = normal;\n${parche.vFin ?? ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vL; varying vec3 vNL;\n${COMUN}\n${parche.fPars ?? ''}`);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${parche.color ?? ''}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${parche.rugoso ?? ''}`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${parche.metal ?? ''}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${parche.normal ?? ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${parche.emite ?? ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${parche.ao ?? ''}`).replace('#include <opaque_fragment>', `${parche.final ?? ''}\n#include <opaque_fragment>`).replace('#include <fog_fragment>', parche.sinBruma ? '' : 'gl_FragColor.rgb = bruma(gl_FragColor.rgb, vW);');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => parche.clave ?? JSON.stringify(parche, (k, v) => k === 'uniforms' ? undefined : v); return m;
}
export const sombreado = (ctx, o) => new T.ShaderMaterial({ ...o, uniforms: { ...ctx.uni, ...o.uniforms }, fragmentShader: COMUN + o.fragmentShader });
function texturaRuido(azar) {
  const n = 256, d = new Uint8Array(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = azar() * 256; const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
// Valor de un canal en el instante t. Claves [t, valor]; con un tercer dato "recta" no suaviza. Vale también un número fijo.
export function canal(k, t, def = 0) {
  if (k == null) return def; if (!Array.isArray(k)) return k; if (!Array.isArray(k[0])) return k; if (t <= k[0][0]) return k[0][1]; if (t >= k.at(-1)[0]) return k.at(-1)[1];
  const i = k.findIndex(x => x[0] > t) - 1, a = k[i], b = k[i + 1], r = (t - a[0]) / (b[0] - a[0]), u = b[2] === 'recta' ? r : b[2] === 'acelera' ? r * r * r : b[2] === 'frena' ? 1 - (1 - r) ** 3 : r * r * (3 - 2 * r); return Array.isArray(a[1]) ? a[1].map((x, j) => x + (b[1][j] - x) * u) : a[1] + (b[1] - a[1]) * u;
}

// Estela de la cámara: cada punto se emborrona según lo que se ha movido en la pantalla desde el fotograma anterior.
const ESTELA = { uniforms: { tDiffuse: { value: null }, tZ: { value: null }, inv: { value: new T.Matrix4() }, antes: { value: new T.Matrix4() }, nf: { value: new T.Vector4() }, fuerza: { value: .5 }, calma: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse, tZ; uniform mat4 inv, antes; uniform vec4 nf; uniform float fuerza, calma; varying vec2 vUv;
  void main(){ float d = texture2D(tZ, vUv).r; if (nf.z > 0.) { if (d < .1) { d /= .1; float z = nf.z * nf.w / (nf.w - d * (nf.w - nf.z)) / 9.; d = (nf.y - nf.x * nf.y / z) / (nf.y - nf.x); } else d = (d - .1) / .9; }
    vec4 p = inv * vec4(vec3(vUv, d) * 2. - 1., 1.); p /= p.w; vec4 q = antes * p; vec2 v = q.w > 0. ? (vUv - (q.xy / q.w * .5 + .5)) * fuerza : vec2(0.); float l = length(v), tope = .075; if (l > tope) v *= tope / l; v *= smoothstep(.0006, .002, l);
    vec3 c = texture2D(tDiffuse, vUv).rgb; if (dot(v, v) < 1e-7) { gl_FragColor = vec4(c, 1.); return; } float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5, n = 1.; c = min(c, vec3(20.));
    for (int i = 0; i < 14; i++) { float u = (float(i) + .5 + j) / 14. - .5; c += min(texture2D(tDiffuse, vUv + v * u).rgb, vec3(20.)); n += 1.; } gl_FragColor = vec4(c / n, 1.); }` };

export async function crearMundo({ plano: p, escenario: e, objetos, actores, tam: [w, h], semilla }, r, encuadre) {
  const s = new T.Scene(), cerca = new T.Scene(), az = generador(semilla * 977 + 13), val = x => ({ value: x }), k = p.camara;
  const c = new T.PerspectiveCamera(k.fov ?? 50, w / h, k.cerca ?? e.camara?.cerca ?? .5, k.lejos ?? e.camara?.lejos ?? 9000), c2 = new T.PerspectiveCamera(50, w / h, .05, 400); s.add(c);
  const uni = { uRuido: val(texturaRuido(generador(7))), uT: val(0), uNiebla: val(0), uNieblaAlt: val(400), uNoche: val(0), uHalo: val(1), uSol: val(new T.Vector3(0, 1, 0)), uSolC: val(new T.Color(1, 1, 1)), uCenit: val(new T.Color(0, 0, 0)), uMedio: val(new T.Color(0, 0, 0)), uHoriz: val(new T.Color(0, 0, 0)), uAtras: val(new T.Color(0, 0, 0)), uNaveOn: val(0), uNaveP: val(new T.Vector3()) };
  const ctx = { T, r, s, cerca, c, c2, uni, azar: az, semilla, plano: p, escenario: e, tam: [w, h], canales: { ...e.canales, ...p.canales }, compartido: {}, objetos,
    bin: async u => await (await fetch(u)).arrayBuffer(), json: async u => await (await fetch(u)).json(), textura: async (u, srgb = true) => { const t = await new T.TextureLoader().loadAsync(u); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; } };
  ctx.canal = (n, t, d) => canal(ctx.canales[n], t, d);
  await document.fonts.load('800 40px Rotulo').catch(() => { });
  const piezas = []; for (const q of [...e.mundo, ...(p.mundo ?? [])]) { if (p.sin?.includes(q.pieza)) continue; if (!PIEZAS[q.pieza]) throw new Error(`No existe la pieza de mundo "${q.pieza}"`); piezas.push(await PIEZAS[q.pieza](q, ctx)); }
  const gente = []; for (const [i, q] of (p.actores ?? []).entries()) { const a = await crearActor(actores[q.modelo], q, semilla * 31 + i * 977); a.raiz.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); (q.cerca ? cerca : s).add(a.raiz); gente.push({ a, q }); ctx.compartido.gente = gente; }
  const hayCerca = cerca.children.length > 0, ancla = new T.Vector3(...(p.ancla ?? [0, 0, 0])), lente = { fuerza: k.desenfoque ?? .0005, foco: 1, corte: hayCerca }, gl = r.getContext();
  const pinta = () => { // lo cercano (en metros) y lo lejano (en unidades de mundo) se reparten la profundidad
    if (!hayCerca) return r.render(s, c); r.autoClear = false; gl.depthRange(.1, 1); r.render(s, c); gl.depthRange(0, .1); r.render(cerca, c2); gl.depthRange(0, 1); r.autoClear = true; };
  const estela = { ...ESTELA }; const acabado = crearAcabado(r, s, c, { ...e.acabado, ...p.acabado }, w, h, lente, { pinta, estela, lejos: [c.near, c.far, hayCerca ? c2.near : 0, c2.far] });
  const coloca = (cam, t) => { const q = encuadre(t), n = k.pulso ?? 0, tem = ctx.canal('tiembla', t, 0), g = (a, b, f) => n * (Math.sin(t * a + f) + .5 * Math.sin(t * b + f * 2)) + tem * (Math.sin(t * 71 + f * 3) + Math.sin(t * 113 + f * 5) * .7);
    cam.position.copy(q.pos).add(new T.Vector3(g(1.7, 3.9, 1), g(1.5, 3.3, 2.2), 0)); cam.up.set(...(k.arriba ?? [0, 1, 0])); cam.lookAt(q.mira.clone().add(new T.Vector3(g(1.4, 3.7, 3.1) * .5, g(1.9, 4.1, .4) * .5, 0))); if (q.inclina) cam.rotateZ(q.inclina * Math.PI / 180); cam.fov = q.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return q; };
  const aux = new T.PerspectiveCamera(50, w / h, c.near, c.far), vp = x => new T.Matrix4().multiplyMatrices(x.projectionMatrix, x.matrixWorldInverse);
  return { c, dibujar(t) {
    uni.uT.value = t + (p.reloj0 ?? 0); coloca(aux, Math.max(0, t - 1 / 30)); if (t < 1 / 60) { coloca(aux, 1 / 30); } const antes = vp(aux), q = coloca(c, t);
    if (hayCerca) { c2.position.copy(c.position).sub(ancla).multiplyScalar(e.escala ?? 9); c2.quaternion.copy(c.quaternion); c2.fov = c.fov; c2.updateProjectionMatrix(); c2.updateMatrixWorld(); }
    lente.fuerza = Array.isArray(k.desenfoque) ? canal(k.desenfoque, t) : k.desenfoque ?? .0005; lente.foco = Math.max(.02, q.foco ? (q.foco.length === 3 ? c.position.distanceTo(new T.Vector3(...q.foco)) : q.foco[0]) : c.position.distanceTo(q.mira));
    for (const x of piezas) x.animar?.(t, c); for (const { a, q: d } of gente) a.animar(t, d.cerca ? c2.position : c.position); for (const x of piezas) x.despues?.(t, c);
    const E = acabado.estela; E.antes.value.copy(antes); E.inv.value.copy(vp(c)).invert(); E.fuerza.value = ctx.canal('estela', t, 1) * (k.obturador ?? .6);
    r.shadowMap.autoUpdate = true; acabado();
  } };
}
