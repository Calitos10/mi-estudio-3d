// Música original de comedia romántica, sintetizada nota a nota: saxo de balada con acompañamiento, y trastada de cuerdas pellizcadas y tuba.
// Devuelve muestras mono a 48 kHz. Todo sale de fórmulas: no hay grabaciones de nadie.
import fs from 'node:fs';
export const FM = 48000;
const hz = n => 440 * 2 ** ((n - 69) / 12), lim = (x, a, b) => Math.min(b, Math.max(a, x)), sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const dado = s => { let z = s >>> 0; return () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const resonador = (f, q) => { const w = 2 * Math.PI * f / FM, a = Math.sin(w) / (2 * q), b0 = a, a0 = 1 + a, a1 = -2 * Math.cos(w), a2 = 1 - a; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = (b0 * (x - x2) - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };

// Saxo tenor. notas: [{ t, dur, n, fuerza, desde }]: n en MIDI; "desde" es el semitono desde el que sube arrastrando la nota.
export function saxo(sale, t0, notas, vol = .2, semilla = 3) {
  const az = dado(semilla), forma = [resonador(480, 2.2), resonador(1050, 3), resonador(2300, 3.5), resonador(3600, 3)], soplo = resonador(2600, .8), cuerpo = resonador(210, .9);
  let fase = 0, lp = 0, grave = 0, ultima = null, amp = 0; const fin = Math.max(...notas.map(q => q.t + q.dur)) + .35;
  for (let i = 0; i < fin * FM; i++) {
    const t = i / FM; let k = null; for (const q of notas) if (t >= q.t) k = q; if (!k) continue;
    const u = t - k.t, dentro = u < k.dur, ligado = ultima && k !== notas[0], arr = Math.exp(-u / (k.desde ? .075 : .022)), base = k.n + (k.desde ?? (ligado ? -.6 : -1.5)) * arr, cae = dentro ? 0 : (u - k.dur) * -3;
    const vib = sv((u - .28) / .45) * .23 * Math.sin(2 * Math.PI * (4.9 + .5 * sv(u / 2)) * t); const f = hz(base + vib + cae + .03 * Math.sin(t * 23));
    const meta = dentro ? (k.fuerza ?? .8) * (.62 + .38 * Math.exp(-u * 3) + .22 * sv((u - .3) / .8) * sv((k.dur - u) / .3)) : 0; amp += (meta - amp) * (dentro ? .0011 : .00022);
    fase += f / FM; fase -= Math.floor(fase);
    // caña: pulso asimétrico que se abre con la fuerza, y un poco de gruñido en el ataque
    const ab = .30 + .10 * amp, p = fase < ab ? .5 - .5 * Math.cos(2 * Math.PI * fase / ab) : -.32 * Math.sin(Math.PI * (fase - ab) / (1 - ab)), gru = 1 + .20 * Math.exp(-u * 9) * Math.sin(2 * Math.PI * 71 * t);
    let x = Math.tanh((p * 2.4 - .35) * (1 + 1.3 * amp)) * gru; const ruido = az() * 2 - 1, aire = soplo(ruido) * (.10 + .30 * Math.exp(-u * 14)) * (.6 + .4 * (fase < ab));
    x = .55 * x + 1.25 * forma[0](x) + .95 * forma[1](x) + .60 * forma[2](x) * (.4 + amp) + .30 * forma[3](x) * amp + .35 * cuerpo(x) + aire; grave += (x - grave) * .016; x -= grave; lp += (x - lp) * (.16 + .30 * amp); // sin el empuje sordo de los graves
    const j = Math.round(t0 * FM) + i; if (j >= 0 && j < sale.length) sale[j] += lp * amp * vol; if (dentro) ultima = k;
  }
}
const suma = (sale, t0, dur, f) => { const a = Math.round(t0 * FM); for (let i = 0; i < dur * FM; i++) { const j = a + i; if (j >= 0 && j < sale.length) sale[j] += f(i / FM, i); } };
export const piano = (s, t, n, dur, v = .1) => { const f = hz(n); suma(s, t, dur + .5, u => { const e = Math.min(1, u * 250) * Math.exp(-u * 1.7) * (u > dur ? Math.exp(-(u - dur) * 9) : 1), w = 2 * Math.PI * f * u; return v * e * (Math.sin(w + 1.1 * Math.exp(-u * 4) * Math.sin(w)) + .35 * Math.sin(2.001 * w) * Math.exp(-u * 3) + .10 * Math.sin(7 * w) * Math.exp(-u * 26)); }); };
export const contrabajo = (s, t, n, dur, v = .2) => { const f = hz(n); suma(s, t, dur + .2, u => { const e = Math.min(1, u * 120) * Math.exp(-u * 2.6) * (u > dur ? Math.exp(-(u - dur) * 18) : 1), w = 2 * Math.PI * f * u * (1 + .004 * Math.exp(-u * 20)); return v * e * (Math.sin(w) + .5 * Math.sin(2 * w) * Math.exp(-u * 5) + .22 * Math.sin(3 * w) * Math.exp(-u * 9)); }); };
export const escobilla = (s, t, v = .03, largo = .16, az = dado(9)) => { let a = 0, b = 0; suma(s, t, largo * 3, u => { const r = az() * 2 - 1; a += (r - a) * .75; b += (a - b) * .25; return v * (a - b) * Math.min(1, u * 90) * Math.exp(-u / largo * 1.8); }); };
export const pellizco = (s, t, n, v = .16, az = dado(Math.round(t * 1000) + n)) => { const N = Math.round(FM / hz(n)), c = Float32Array.from({ length: N }, () => az() * 2 - 1); for (let k = 0; k < 2; k++) for (let i = 1; i < N; i++) c[i] = (c[i] + c[i - 1]) / 2; let i = 0; suma(s, t, .55, u => { const a = c[i], b = c[(i + 1) % N]; c[i] = (a + b) * .4945; i = (i + 1) % N; return v * 2.2 * a * (u > .4 ? Math.exp(-(u - .4) * 25) : 1); }); };
export const tuba = (s, t, n, dur, v = .2) => { const f = hz(n); suma(s, t, dur + .08, u => { const e = Math.min(1, u * 45) * (u > dur ? Math.max(0, 1 - (u - dur) / .08) : 1) * (.75 + .25 * Math.exp(-u * 8)), w = 2 * Math.PI * f * u * (1 - .02 * Math.exp(-u * 40)); return v * e * Math.tanh(1.5 * Math.sin(w) + .5 * Math.sin(2 * w + .3) + .22 * Math.sin(3 * w)); }); };
// Sala pequeña: cuatro ecos realimentados y dos difusores.
export function sala(x, mezcla = .22, largo = .8) { const P = [1557, 1617, 1491, 1422, 1277].map(n => ({ b: new Float32Array(n), i: 0, l: 0 })), A = [225, 556].map(n => ({ b: new Float32Array(n), i: 0 })), g = .70 + .2 * largo; return x.map(s => { let y = 0; for (const c of P) { const o = c.b[c.i]; c.l += (o - c.l) * .55; c.b[c.i] = s + c.l * g; c.i = (c.i + 1) % c.b.length; y += o; } y /= 5; for (const a of A) { const o = a.b[a.i], z = y + o * .5; a.b[a.i] = z; a.i = (a.i + 1) % a.b.length; y = o - z * .5; } return s + y * mezcla; }); }
export function wav(ruta, x) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(FM, 24); b.writeUInt32LE(FM * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(lim(x[i], -1, 1) * 32700), 44 + i * 2); fs.writeFileSync(ruta, b); }

// Balada: dos compases lentos en re bemol mayor. La melodía es propia.
export function balada(s, t0) {
  const p = 60 / 72; [[49, [65, 68, 72]], [46, [65, 68, 73]], [42, [65, 70, 73]], [44, [66, 70, 72]]].forEach(([b, ac], i) => { const t = t0 + i * 2 * p; contrabajo(s, t, b - 12, p * 1.7, .20); contrabajo(s, t + 1.5 * p, b - 5, p * .4, .12); ac.forEach((n, k) => piano(s, t + .03 * k, n, p * 1.8, .040)); [0, 1].forEach(k => { escobilla(s, t + k * p, .030, .30); escobilla(s, t + (k + .66) * p, .018, .08); }); });
  saxo(s, t0 + .10, [{ t: 0, dur: .50 * p, n: 60, desde: -2 }, { t: .5 * p, dur: .5 * p, n: 63 }, { t: p, dur: 1.55 * p, n: 68, desde: -3, fuerza: .95 }, { t: 2.6 * p, dur: .32 * p, n: 65 }, { t: 2.95 * p, dur: 1.4 * p, n: 61, desde: -1, fuerza: .8 }, { t: 4.4 * p, dur: .5 * p, n: 63 }, { t: 4.95 * p, dur: 2.6 * p, n: 65, desde: -2, fuerza: 1 }], .20);
}
// Trastada: pizzicato de puntillas y tuba.
export function trastada(s, t0, compases = 2) {
  const p = 60 / 126, M = [[69, null, 72, 71, 69, null, 64, null], [65, null, 68, 69, 68, null, 63, 64]]; for (let c = 0; c < compases; c++) { const sube = c % 4 >= 2 ? 5 : 0; M[c % 2].forEach((n, i) => { if (n) { n += sube; pellizco(s, t0 + (c * 4 + i / 2) * p, n, .17); if (i % 4 === 0) pellizco(s, t0 + (c * 4 + i / 2) * p, n - 12, .10); } }); [45, 40, 41, 40].forEach((n, i) => tuba(s, t0 + (c * 4 + i) * p, n - (c % 2 && i === 2 ? 1 : 0) + (sube ? -7 : 0), p * .32, .17)); [1, 3].forEach(i => escobilla(s, t0 + (c * 4 + i) * p, .05, .05)); }
}
