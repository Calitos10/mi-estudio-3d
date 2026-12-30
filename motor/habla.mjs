// Del audio y sus tiempos a los movimientos de la boca. 60 valores por segundo.
import { spawnSync } from 'node:child_process';
import { ErrorEstudio } from './util.mjs';
import { normalizar, sinEtiquetas } from './voz.mjs';
export const RITMO = 60;
// Cada letra: apertura de mandíbula, labios redondos y labios estirados. "cierra" junta los labios.
const FORMAS = { a: [.82, 0, .25], e: [.48, 0, .6], i: [.24, 0, .95], y: [.24, 0, .8], o: [.55, .8, 0], u: [.27, 1, 0], w: [.27, 1, 0], m: [.02, 0, .1, 1], b: [.04, 0, .1, 1], p: [.04, 0, .1, 1], v: [.06, 0, .15, .9], f: [.12, 0, .3, .55], l: [.28, 0, .25], r: [.24, .1, .2], j: [.32, .1, .1], g: [.26, .1, .15], c: [.2, .05, .3], q: [.2, .3, .1], k: [.22, 0, .2] };
const OTRA = [.18, .05, .3];

export function energia(mp3) {
  const p = spawnSync('ffmpeg', ['-v', 'error', '-i', mp3, '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  if (p.status !== 0) throw new ErrorEstudio('No se puede leer el audio de la voz.');
  const x = new Float32Array(p.stdout.buffer.slice(p.stdout.byteOffset, p.stdout.byteOffset + (p.stdout.length & ~3))), n = 24000 / RITMO, r = [];
  for (let i = 0; i < x.length; i += n) { let s = 0, k = 0; for (let j = i; j < Math.min(x.length, i + n); j++, k++) s += x[j] * x[j]; r.push(Math.sqrt(s / k)); }
  const alto = [...r].sort((a, b) => a - b)[Math.floor(r.length * .92)] || 1;
  return r.map(v => Math.min(1, v / alto));
}
const suaviza = (x, ms) => { const s = ms * RITMO / 1000, n = Math.ceil(s * 3); return x.map((_, i) => { let a = 0, b = 0; for (let k = -n; k <= n; k++) { const g = Math.exp(-(k * k) / (2 * s * s)); a += g * (x[i + k] ?? 0); b += g; } return a / b; }); };

// eleven_v4 da los tiempos por letra con algo de error: se ajustan a los de cada palabra transcrita.
export function ajustarLetras(t, palabras) {
  const l = sinEtiquetas(t), grupos = []; let g = null;
  l.letras.forEach((c, i) => { if (!normalizar(c)) { if (/\s/.test(c)) g = null; return; } if (!g) grupos.push(g = []); g.push({ c: normalizar(c), a: l.inicio[i], b: l.fin[i] }); });
  const ok = palabras?.length === grupos.length && grupos.every((w, i) => w.map(x => x.c).join('') === normalizar(palabras[i].texto).replaceAll(' ', ''));
  if (ok) grupos.forEach((w, i) => { const a = w[0].a, k = (palabras[i].fin - palabras[i].inicio) / Math.max(.01, w.at(-1).b - a); for (const x of w) { x.a = palabras[i].inicio + (x.a - a) * k; x.b = palabras[i].inicio + (x.b - a) * k; } });
  return grupos;
}
export function habla({ tiempos, palabras, volumen, dur }) {
  const n = Math.ceil(dur * RITMO) + 1, m = [0, 1, 2, 3].map(() => new Array(n).fill(0));
  for (const w of ajustarLetras(tiempos, palabras)) w.forEach((x, i) => {
    const sig = w[i + 1]?.c, ant = w[i - 1]?.c;
    if (x.c === 'h' || (x.c === 'u' && (ant === 'q' || (ant === 'g' && /[ei]/.test(sig ?? ''))))) return;
    const f = FORMAS[x.c] ?? OTRA, a = Math.max(0, Math.round((x.a - .035) * RITMO)), b = Math.min(n, Math.max(a + 2, Math.round((x.b - .02) * RITMO)));
    for (let k = a; k < b; k++) f.forEach((v, j) => { m[j][k] = Math.max(m[j][k], v); });
  });
  const e = volumen ? suaviza(Array.from({ length: n }, (_, i) => volumen[i] ?? 0), 28) : new Array(n).fill(.8), abre = suaviza(m[0], 30), cierra = suaviza(m[3], 17);
  const red = v => Math.round(v * 1000) / 1000, sube = Math.max(.01, ...cierra) > .05 ? 1.35 : 1;
  const cie = cierra.map(v => Math.min(1, v * sube));
  return { abre: abre.map((v, i) => red(v * (.3 + .7 * e[i] ** .6) * Math.min(1, e[i] * 9) * (1 - .92 * cie[i]))), redondo: suaviza(m[1], 45).map(red), ancho: suaviza(m[2], 45).map(red), cierra: cie.map(red), fuerza: suaviza(e, 90).map(red) };
}
