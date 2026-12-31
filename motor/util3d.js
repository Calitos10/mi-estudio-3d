// Cuentas que comparten personajes, gatos y efectos.
export const lim = (x, a, b) => Math.min(b, Math.max(a, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, mezclaV = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
// Pasa de un valor a otro en "dur" segundos, desde el instante t de cada clave.
export const clave = (lista, t, dur, valor, mezcla) => { if (!lista?.length) return null; let v = valor(lista[0]); for (const k of lista.slice(1)) if (t >= k.t) { const f = lim((t - k.t) / (k.dura ?? dur), 0, 1); v = mezcla(v, valor(k), k.cae ? f * f : suave(f)); } return v; };
export const azarDe = semilla => { let z = semilla >>> 0; return () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const RUIDO3 = `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb3(vec3 p){ return .55 * n3(p) + .28 * n3(p * 2.1 + 3.) + .14 * n3(p * 4.3 + 7.); }`;
