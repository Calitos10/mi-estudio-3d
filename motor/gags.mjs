// Sonidos de comedia hechos por código, y la música que cambia de pieza en cada corte. Mismo formato que las recetas de sonidos.mjs: (azar, dura, datos) => [segundos, t => muestra].
import { balada, contrabajo, FM, escobilla, pellizco, piano, sala, saxo, trastada, tuba } from './comedia.mjs';
const S = f => Math.sin(2 * Math.PI * f), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// Una gota o burbuja: un tono corto que sube.
const gota = (u, f, k = 24) => u < 0 || u > .25 ? 0 : S(f * u + f * 2.2 * u * u) * Math.exp(-u * k) * Math.min(1, u * 900);
export const GAGS = {
  pop: (r, d, s) => { const f = s.hz ?? 520; return [.16, t => gota(t, f, 30)]; },
  corazones: (r, d) => { const l = Array.from({ length: Math.ceil(d * 7) }, (_, i) => [i / 7 + Math.abs(r()) * .1, [523, 587, 659, 784, 880][Math.floor(Math.abs(r()) * 4.99)], .3 + .5 * Math.abs(r())]); return [d + .3, t => l.reduce((a, [e, f, v]) => a + v * gota(t - e, f, 22), 0)]; },
  // Aguja que se arrastra por el disco: la música se corta.
  raya: r => { let a = 0, b = 0, f = 0; return [.42, t => { const w = r(), v = t < .16 ? 1 - 2.2 * t : t < .20 ? .2 : 1.3 * Math.exp(-(t - .20) * 9); f += (500 + 2600 * Math.abs(v)) / 48000; a += (w - a) * (.10 + .35 * Math.abs(v)); b += (a - b) * .05; return ((a - b) * 1.6 + Math.sin(2 * Math.PI * f) * .22 * (1 + w * .5)) * Math.min(1, t * 200) * (t < .2 ? 1 : Math.exp(-(t - .2) * 12)); }]; },
  // Barrido de cámara: aire que pasa.
  barrido: (r, d) => { let a = 0, b = 0; return [d, t => { const u = t / d, e = Math.sin(Math.PI * u) ** 1.6; a += (r() - a) * (.03 + .30 * e); b += (a - b) * .03; return (a - b) * e * 1.5; }]; },
  // Rótulo o marcador que se planta en la pantalla.
  plantado: r => { let b = 0; return [.5, t => { b += (r() - b) * .2; return S(70 * t + 2.2 * (1 - Math.exp(-t * 26))) * Math.exp(-t * 10) * .9 + b * 1.2 * Math.exp(-t * 42); }]; },
  marcador: () => [.9, t => [[659, 0], [880, .07], [1319, .14]].reduce((a, [f, e]) => { const u = t - e; return u < 0 ? a : a + (S(f * u) + .35 * S(f * 2 * u) + .15 * S(f * 3.01 * u)) * Math.exp(-u * 8) * .4; }, 0)],
  sospecha: r => { let b = 0; return [1.1, t => { b += (r() - b) * .15; return (S(98 * t) * .5 + S(103.8 * t) * .4 + S(196 * t) * .2) * Math.exp(-t * 3.2) * Math.min(1, t * 200) + b * .9 * Math.exp(-t * 45) + [[988, .02], [932, .16]].reduce((a, [f, e]) => { const u = t - e; return u < 0 ? a : a + (S(f * u) + .4 * S(2 * f * u)) * Math.exp(-u * 9) * .28; }, 0); }]; },
  // Fideos: sorbo que sube de tono, escupitajo y golpes blandos en el cristal.
  sorbo: (r, d) => { let p = 0, q = 0; return [d, t => { const u = t / d, f = 700 + 1900 * u * u, k = 2 * Math.PI * f / 48000, w = r(); p += k * q; q += k * (w * .5 - p - q * .22); return (p * 1.1 + w * .08) * (.55 + .45 * Math.sin(2 * Math.PI * (17 + 14 * u) * t)) * Math.min(1, t * 20, (d - t) * 25); }]; },
  escupe: r => { let a = 0, b = 0; const l = Array.from({ length: 11 }, () => [.13 + Math.abs(r()) * .30, 90 + Math.abs(r()) * 120, .4 + .6 * Math.abs(r())]); return [.9, t => { const w = r(); a += (w - a) * .30; b += (w - b) * .07; const so = (a - b) * Math.exp(-t * 15) * (.7 + .3 * Math.sin(2 * Math.PI * 38 * t)) * 1.7 * Math.min(1, t * 300); return so + l.reduce((s, [e, f, v]) => { const u = t - e; return u < 0 || u > .2 ? s : s + v * (S(f * u - f * 1.4 * u * u) * Math.exp(-u * 34) * .55 + b * 2.4 * Math.exp(-u * 50)); }, 0); }]; },
  chapoteo: r => { let a = 0, b = 0; const l = Array.from({ length: 16 }, () => [.05 + Math.abs(r()) * .75, 300 + Math.abs(r()) * 900, .15 + .4 * Math.abs(r())]); return [1.2, t => { const w = r(); a += (w - a) * .42; b += (w - b) * .05; return (a - b * .6) * (Math.exp(-t * 9) * .9 + .25 * Math.exp(-t * 3.4)) * Math.min(1, t * 90) + S(110 * t - 60 * t * t) * Math.exp(-t * 14) * .5 + l.reduce((s, [e, f, v]) => s + v * gota(t - e, f), 0); }]; },
  casco: () => [.7, t => [[0, 1], [.16, .5], [.26, .3], [.33, .2]].reduce((s, [e, v]) => { const u = t - e; return u < 0 ? s : s + v * (S(410 * u) + .5 * S(655 * u) + .3 * S(1130 * u)) * Math.exp(-u * 26) * .5; }, 0)],
  borboteo: (r, d) => { const l = Array.from({ length: Math.ceil(d * 15) }, (_, i) => [i / 15 + Math.abs(r()) * .06, 180 + Math.abs(r()) * 420, .3 + .7 * Math.abs(r())]); return [d + .2, t => l.reduce((s, [e, f, v]) => s + v * gota(t - e, f, 28), 0)]; },
  // Móvil que vibra sobre un trasto de metal, con politono de juguete.
  movil: (r, d) => { let b = 0; const M = [76, 79, 83, 79, 76, 79, 84, 79]; return [d, t => { const c = t % 1.2, on = c < .72 ? 1 : 0, n = Math.floor(t / .10), u = t - n * .10, f = 440 * 2 ** ((M[n % 8] - 69) / 12); b += (r() - b) * .3; return on * ((Math.sign(Math.sin(2 * Math.PI * 150 * t)) * .16 + b * .5) * (.6 + .4 * Math.sin(2 * Math.PI * 25 * t)) + (S(f * t) + .4 * S(2 * f * t) + .2 * S(3 * f * t)) * Math.exp(-u * 13) * .42) * Math.min(1, (d - t) * 60); }]; },
  // Timbre de emergencia: martillo sobre campana.
  alarma: (r, d) => [d + .4, t => { const k = Math.min(t, d), n = Math.floor(k * 22), u = t - n / 22; return (S(1180 * t) * .5 + S(1893 * t) * .32 + S(3120 * t) * .16) * Math.exp(-u * (t > d ? 9 : 7)) * .6 + (u < .004 && t < d ? r() * .4 : 0); }],
  boton: r => { let b = 0; return [.3, t => { b += (r() - b) * .35; return [[0, 1], [.09, .5]].reduce((s, [e, v]) => { const u = t - e; return u < 0 ? s : s + v * (S(165 * u) * Math.exp(-u * 60) + b * 1.2 * Math.exp(-u * 130)); }, 0); }]; },
  ronquido: (r, d) => { let p = 0, q = 0; return [d, t => { const u = t / d, dentro = u < .55, k = 2 * Math.PI * (dentro ? 420 : 900) / 48000, w = r(), pul = dentro ? Math.max(0, Math.sin(2 * Math.PI * (31 + 7 * u) * t)) ** 3 : .10; p += k * q; q += k * (w * pul * 1.8 - p - q * .30); const e = dentro ? Math.sin(Math.PI * u / .55) : Math.sin(Math.PI * (u - .55) / .45) * .6; return (p * 1.5 + (dentro ? 0 : S((1250 + 240 * (1 - u)) * t) * .10)) * e; }]; },
  // Redoble de caja que crece y se corta, y remate seco.
  redoble: (r, d) => { let a = 0, b = 0; return [d, t => { const w = r(); a += (w - a) * .5; b += (a - b) * .06; const u = t / d, g = (t * 27) % 1; return ((a - b) * Math.exp(-g * 3.2) * .9 + S(190 * t) * Math.exp(-g * 9) * .22) * (.18 + .82 * u * u) * Math.min(1, (d - t) * 120); }]; },
  remate: r => { let a = 0, b = 0; return [1.5, t => { const w = r(); a += (w - a) * .75; b += (a - b) * .28; const g = (e, f, k) => { const u = t - e; return u < 0 ? 0 : S(f * u - f * .6 * u * u) * Math.exp(-u * k); }; return g(0, 210, 22) * .7 + g(.16, 150, 18) * .8 + (t > .34 ? (a - b) * Math.exp(-(t - .34) * 4.5) * .8 : 0); }]; },
  tiza: (r, d) => { let a = 0, b = 0; return [d, t => { const w = r(), g = (t * 5.3) % 1; a += (w - a) * .6; b += (a - b) * .35; return (a - b) * Math.sin(Math.PI * Math.min(1, g * 1.25)) ** .6 * .7 + (g < .02 ? w * .4 : 0); }]; },
  grillos: (r, d) => [d, t => { const c = t % .62, p = c % .055; return c < .27 ? S(4300 * t) * Math.sin(Math.PI * p / .055) * .35 * Math.min(1, t * 6, (d - t) * 6) : 0; }],
  puntita: () => [.5, t => (S(2900 * t) * .5 + S(5150 * t) * .25) * Math.exp(-t * 22) + (t > .11 ? S(3300 * t) * Math.exp(-(t - .11) * 34) * .25 : 0)],
  // Gluglú de nuez: tragar saliva.
  traga: () => [.42, t => gota(t, 210, 15) * .9 + gota(t - .13, 330, 22) * .7],
  terciopelo: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .015; return (S(55 * t) * .4 + S(110.3 * t) * .15 + b * 2.4) * Math.min(1, t * 5, (d - t) * 5); }]; },
  maquinas: (r, d) => { let b = 0, c = 0; return [d, t => { const w = r(); b += (w - b) * .025; c += (w - c) * .2; const g = (t * 3.1) % 1; return (S(100 * t) * .22 + S(200.4 * t) * .10 + b * 2 + c * Math.exp(-g * 40) * .5 + S(74 * t + .3 * Math.sin(t * 6)) * .3) * .6 * Math.min(1, t * 5, (d - t) * 5); }]; },
};
// Tensión: pellizcos que se acercan medio tono, tictac y un trémolo que crece.
export function tension(s, t0, dur) {
  const p = 60 / 132, n = Math.ceil(dur / (p / 2)); for (let i = 0; i < n; i++) { const t = t0 + i * p / 2, u = i / n; pellizco(s, t, [45, 45, 46, 45, 48, 45, 46, 44][i % 8] + (u > .6 ? 12 : 0), .10 + .10 * u); if (i % 2) escobilla(s, t, .03 + .05 * u, .03); if (i % 4 === 0) tuba(s, t, 33 + (i % 16 >= 8 ? 1 : 0), p * .5, .10 + .06 * u); }
}
// Ensoñación: arpegios de piano y una frase corta de saxo.
export function ensueno(s, t0, dur) { for (let i = 0; i * .105 < dur - .2; i++) piano(s, t0 + i * .105, [61, 65, 68, 72, 75, 77, 80, 84][i % 8 < 5 ? i % 8 : 12 - i % 8 - 4], .5, .055); saxo(s, t0, [{ t: 0, dur: .5, n: 68, desde: -3 }, { t: .5, dur: Math.max(.4, dur - .75), n: 73, desde: -2, fuerza: 1 }], .15); }
// Final en alto: la frase romántica choca con el acorde de susto y se queda colgada.
export function colgado(s, t0, dur) { saxo(s, t0, [{ t: 0, dur: .42, n: 60, desde: -2 }, { t: .42, dur: .42, n: 63 }, { t: .84, dur: .6, n: 68, desde: -3 }], .17); const g = t0 + 1.55; for (const n of [33, 40]) tuba(s, g, n, dur - 1.7, .20); for (const n of [57, 60, 63, 66]) piano(s, g, n, dur - 1.7, .10); contrabajo(s, g, 33, dur - 1.8, .3); }
const PIEZAS = { balada, trastada: (s, t, d) => trastada(s, t, Math.ceil(d / (240 / 126))), tension, ensueno, colgado };
export const piezasMusica = Object.keys(PIEZAS);
// pistas: [{ pieza, de, a, volumen, corta }] en segundos. "corta": acaba en seco; si no, se apaga en 0,25 s.
export function musicaPorPiezas(pistas, dur) {
  const y = new Float32Array(Math.ceil(dur * FM)); for (const q of pistas) {
    const d = q.a - q.de, x = new Float32Array(Math.ceil((d + .02) * FM)); if (q.pieza === 'balada') for (let t = 0; t < d; t += 8 * 60 / 72) balada(x, t); else PIEZAS[q.pieza](x, 0, d);
    const h = sala(x), a = Math.round(q.de * FM), n = Math.min(h.length, y.length - a), f = (q.corta ? .012 : .25) * FM; for (let i = 0; i < n; i++) y[a + i] += h[i] * (q.volumen ?? 1) * lim((d * FM - i) / f) * Math.min(1, i / 200);
  } return y;
}
