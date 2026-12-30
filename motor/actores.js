// Personajes: carga el modelo animable y calcula su cara y su cabeza en cada instante.
import * as T from 'three';
const G = Math.PI / 180, RITMO = 60, lim = (x, a, b) => Math.min(b, Math.max(a, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
// Qué hace la cara con cada emoción (a fuerza 1).
export const EMOCIONES = {
  neutro: {}, calma: { parpado: .10, sonrisa: .15 }, cansancio: { parpado: .24, cejas: -.12, pena: .3, sonrisa: -.15 },
  miedo: { parpado: -.17, cejas: .55, pena: .95, sonrisa: -.45, ancho: .25, abre: .07 }, sorpresa: { parpado: -.2, cejas: 1, pena: .2, abre: .2 },
  tristeza: { parpado: .14, cejas: -.05, pena: 1, sonrisa: -.6 }, enfado: { parpado: .10, cejas: -.55, pena: -.7, sonrisa: -.45 }, alegria: { parpado: .08, cejas: .3, sonrisa: 1, ancho: .3 }, sospecha: { parpado: .2, cejas: -.25, pena: -.3, sonrisa: -.2 }
};
export async function crearActor(d, datos, semilla) {
  const bin = await (await fetch(`/biblioteca/personajes/${datos.modelo}/${d.modelo}`)).arrayBuffer();
  const raiz = new T.Group(), cuello = new T.Bone(), cuerpo = new T.Bone(), cabeza = new T.Group(), mallas = [], ojos = [];
  raiz.add(cuerpo); cuerpo.add(cuello); cuello.position.fromArray(d.cuello); cuello.add(cabeza); cabeza.position.fromArray(d.cuello).negate(); raiz.updateMatrixWorld(true);
  const esqueleto = new T.Skeleton([cuerpo, cuello]);
  for (const p of d.partes) {
    const g = new T.BufferGeometry(), n = p.n; g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, p.pos, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bin, p.nor, n * 3), x => x / 127), 3));
    g.setAttribute('color', new T.BufferAttribute(Float32Array.from(new Uint8Array(bin, p.col, n * 3), x => (x / 255) ** 2), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(bin, p.ind, p.i), 1));
    const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: p.rug, sheen: p.velo ? p.velo * .35 : (p.piel ? .15 : 0), sheenRoughness: .5, sheenColor: p.piel ? '#ff8a60' : '#ffffff', clearcoat: p.barniz ?? 0, clearcoatRoughness: .05 });
    if (p.piel) piel(m); if (p.punto) punto(m, p.punto);
    if (p.defs.length) {
      g.morphTargetsRelative = true;
      g.morphAttributes.position = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int16Array(bin, q.pos, n * 3), x => x * q.escala), 3));
      g.morphAttributes.normal = p.defs.map(q => new T.BufferAttribute(Float32Array.from(new Int8Array(bin, q.nor, n * 3), x => x / 63), 3));
    }
    const nueva = X => { const o = new X(g, m); o.castShadow = !p.barniz; o.receiveShadow = true; o.frustumCulled = false; return o; };
    if (p.hueso === 'ojo') { for (const c of d.ojos) { const o = nueva(T.Mesh); o.position.fromArray(c); cabeza.add(o); ojos.push(o); } continue; }
    let o;
    if (p.hueso === 'cuello') { // la piel del cuello se reparte entre cuerpo y cabeza
      const pos = g.attributes.position, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const w = suave((pos.getY(i) + .135) / .055); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); o = nueva(T.SkinnedMesh); raiz.add(o); o.updateMatrixWorld(true); o.bind(esqueleto);
    } else { o = nueva(T.Mesh); (p.hueso === 'cabeza' ? cabeza : raiz).add(o); }
    if (p.defs.length) mallas.push({ o, i: Object.fromEntries(p.defs.map((q, i) => [q.nombre, i])) });
  }
  raiz.position.set(datos.pos[0], datos.altura ?? 1.5, datos.pos[1]); raiz.rotation.y = (datos.giro ?? 0) * G;
  let z = semilla >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const f = Array.from({ length: 8 }, () => azar() * 6.283), parpadeos = [], saltos = [[0, 0, 0]];
  for (let t = .5 + azar() * 1.5; t < 120; t += azar() < .15 ? .32 : 1.7 + azar() * 2.8) parpadeos.push(t);
  for (let t = .4; t < 120; t += .5 + azar() * 1.3) saltos.push([t, (azar() - .5) * 3.2, (azar() - .5) * 1.8]);

  const clave = (lista, t, dur, valor, mezcla) => { // pasa de un valor a otro en "dur" segundos, desde el instante t de cada clave
    if (!lista?.length) return null; let v = valor(lista[0]); for (const k of lista.slice(1)) if (t >= k.t) v = mezcla(v, valor(k), suave((t - k.t) / (k.dura ?? dur))); return v; };
  const mz = (a, b, u) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, (a[k] ?? 0) * (1 - u) + (b[k] ?? 0) * u])), mv = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
  const animar = (t, camara) => {
    const e = clave(datos.emociones, t, .35, k => Object.fromEntries(Object.entries(EMOCIONES[k.emocion]).map(([n, x]) => [n, x * (k.fuerza ?? 1)])), mz) ?? {};
    let abre = 0, redondo = 0, ancho = 0, cierra = 0, voz = 0;
    for (const h of datos.habla ?? []) { const x = (t - h.inicio) * RITMO, i = Math.floor(x), u = x - i; if (i < 0 || i >= h.abre.length - 1) continue; const l = k => h[k][i] * (1 - u) + h[k][i + 1] * u; abre = l('abre'); redondo = l('redondo'); ancho = l('ancho'); cierra = l('cierra'); voz = l('fuerza'); }
    // Cabeza: posturas del guion, más un vaivén pequeño y acentos al hablar.
    const [cx, cy, cz] = clave(datos.cabeza, t, .6, k => k.giro, mv) ?? [0, 0, 0], ola = (a, b, i) => Math.sin(t * a + f[i]) * .6 + Math.sin(t * b + f[i + 1]) * .4, nervio = datos.temblor ?? 0;
    cuello.rotation.set((cx + ola(.9, 2.1, 0) * .9 - voz * 1.8 + Math.sin(t * 31 + f[6]) * nervio * .25) * G, (cy + ola(.7, 1.7, 2) * 1.3 + Math.sin(t * 27 + f[7]) * nervio * .3) * G, (cz + ola(.6, 1.3, 4) * .9 + voz * .6) * G, 'YXZ');
    const res = Math.sin(t * (1.7 + nervio) + f[5]); raiz.position.y = (datos.altura ?? 1.5) + res * .0012; cuerpo.rotation.z = ola(.45, .8, 3) * .35 * G; raiz.updateMatrixWorld(true);
    // Mirada: a la cámara, a un punto o a un ángulo. Los ojos llegan antes que la cabeza y dan saltitos.
    const mira = clave(datos.mira, t, .09, k => { const p = k.a === 'camara' ? camara.clone() : Array.isArray(k.a) && k.a.length === 3 ? new T.Vector3(...k.a) : null; if (!p) return k.a; cabeza.worldToLocal(p).sub(new T.Vector3(0, d.ojos[0][1], d.ojos[0][2])); return [Math.atan2(p.x, p.z) / G, Math.atan2(p.y, Math.hypot(p.x, p.z)) / G]; }, mv) ?? [0, 0];
    let s = saltos[0]; for (const q of saltos) if (q[0] <= t) s = q; else break;
    ojos.forEach((o, i) => o.rotation.set(-lim(mira[1] + s[2], -16, 16) * G, (lim(mira[0] + s[1], -27, 27) + (i ? -1 : 1) * 1.2) * G, 0, 'YXZ'));
    let par = 0; for (const p of parpadeos) { const q = t - p; if (q > 0 && q < .24) par = Math.max(par, q < .075 ? suave(q / .075) : 1 - suave((q - .095) / .145)); }
    const pp = lim(d.reposo.parpado + (e.parpado ?? 0) - lim(mira[1], -16, 16) * .008, -.25, .8), cl = pp + (1 - pp) * par, ab = lim(abre * .82 + (e.abre ?? 0) * (1 - cierra), 0, 1);
    const w = { mandibula: ab, cerrar: lim(1 - suave(ab / .30) * (1 - cierra), 0, 1), redondo: redondo * .85, ancho: ancho * .55 + (e.ancho ?? 0) * (1 - redondo), sonrisa: e.sonrisa ?? 0, cejas: (e.cejas ?? 0) + voz * .16, pena: e.pena ?? 0, parpado50: cl < .5 ? 2 * cl : 2 - 2 * cl, parpado100: cl < .5 ? 0 : 2 * cl - 1 };
    for (const { o, i } of mallas) for (const [k, j] of Object.entries(i)) o.morphTargetInfluences[j] = w[k];
  };
  return { raiz, animar };
}
// Tejido de punto: columnas de puntadas en V dibujadas en relieve. De lejos se desvanece para que no parpadee.
function punto(m, paso) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTela;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTela = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTela;
float tela(vec3 p) { float u = (abs(p.x) - p.z) / ${paso.toFixed(5)}, a = abs(fract(u) - .5) * 2., v = p.y / ${(paso * .72).toFixed(5)} + a * .9; float h = sin(3.14159 * fract(v)); return h * .6 * smoothstep(0., .25, a) * smoothstep(1., .8, a) + .4 * smoothstep(0., .3, a); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float telaLejos = 1. - smoothstep(.18, .5, length(fwidth(vTela)) / ${paso.toFixed(5)}); float telaH = tela(vTela); diffuseColor.rgb *= mix(1., .62 + .5 * telaH, telaLejos);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float e = ${(paso * .16).toFixed(6)} * telaLejos; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
  float hx = tela(vTela + dFdx(vTela)) - telaH, hy = tela(vTela + dFdy(vTela)) - telaH; normal = normalize(abs(det) * normal - sign(det) * e * (hx * r1 + hy * r2)); }`);
  };
}
// La luz se cuela un poco bajo la piel: la sombra empieza más tarde y con un borde rojizo.
function piel(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\n\tvec3 irradiance = dotNL * directLight.color;',
    'float crudoNL = dot( geometryNormal, directLight.direction ); float dotNL = saturate( crudoNL );\n\n\tvec3 irradiance = saturate( ( vec3( crudoNL ) + vec3( .34, .14, .09 ) ) / vec3( 1.34, 1.14, 1.09 ) ) * directLight.color;')); };
}
