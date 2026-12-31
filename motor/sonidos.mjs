// Efectos de sonido hechos por código: pasos tras la puerta y pomo. Siempre salen iguales.
import fs from 'node:fs';
const HZ = 48000;
const azar = z => () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const recetas = {
  // Golpe grave y roce apagado: se oye a través de la madera.
  paso: r => { let b = 0; return [.38, t => { b += (r() - b) * .045; return Math.sin(2 * Math.PI * (52 * t + 1.1 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 17) * .8 + b * 1.6 * Math.exp(-t * 13); }]; },
  // Zapato sobre tarima, en la misma habitación.
  pisada: r => { let b = 0; return [.22, t => { b += (r() - b) * .22; return Math.sin(2 * Math.PI * (96 * t + .7 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 34) * .7 + b * Math.exp(-t * 42) * 1.1 + b * .25 * Math.exp(-Math.abs(t - .07) * 60); }]; },
  // Bombilla que falla: zumbido de red entrecortado y chasquidos.
  lampara: (r, d) => { const c = Array.from({ length: 7 }, () => Math.abs(r()) * d); return [d + .05, t => { const on = Math.sin(t * 41) * Math.sin(t * 17.3) > -.1 ? 1 : .15, z = Math.sin(2 * Math.PI * 100 * t) + .6 * Math.sin(2 * Math.PI * 200 * t + 1) + .35 * Math.sin(2 * Math.PI * 700 * t); return z * .12 * on * Math.min(1, (d - t) * 20 + .05) + c.reduce((s, a) => t < a ? s : s + r() * .5 * Math.exp(-(t - a) * 420), 0); }]; },
  // Puertas correderas: arranque, roce grave y golpe al llegar.
  puertas: (r, d) => { let b = 0, h = 0; return [d + .4, t => { const w = r(); b += (w - b) * .06; h += (w - h) * .4; const u = Math.min(1, t / d), roce = t < d ? Math.sin(Math.PI * u) ** .5 * (b * 1.5 + (h - b) * .10 + Math.sin(2 * Math.PI * (68 + 20 * u) * t) * .13) : 0; return roce + [.01, d].reduce((s, a) => t < a ? s : s + Math.exp(-(t - a) * 22) * (Math.sin(2 * Math.PI * 74 * (t - a)) * .7 + b * 1.5), 0); }]; },
  // Timbre de llegada, un poco desafinado.
  campana: () => [2.2, t => [[784, 1], [1571, .45], [2362, .2], [787.5, .7]].reduce((s, [f, a]) => s + a * Math.sin(2 * Math.PI * f * t), 0) * Math.exp(-t * 2.4) * .4 * Math.min(1, t * 300)],
  tic: r => [.12, t => (Math.sin(2 * Math.PI * 1250 * t) * .5 + r() * .25) * Math.exp(-t * 85)],
  // Se corta la corriente de una zona: golpe de contactor y eco grande.
  apagon: r => { let b = 0; return [1.8, t => { b += (r() - b) * .09; return Math.sin(2 * Math.PI * (47 * t + 1.6 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 7) + b * 2.6 * Math.exp(-t * 4) + r() * .5 * Math.exp(-t * 150); }]; },
  // Chasquido y soplo del interfono mientras habla alguien.
  interfono: (r, d) => { let b = 0, h = 0; return [d + .1, t => { const w = r(); b += (w - b) * .35; h += (b - h) * .05; const u = t < .05 ? 1 : t > d - .05 ? .9 : .10; return (b - h) * u * (.8 + .2 * Math.sin(t * 57)) + (t < .02 || (t > d && t < d + .02) ? w * .8 : 0); }]; },
  // Ambientes de cada lugar.
  ascensor: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .02; return (Math.sin(2 * Math.PI * 49 * t) * .5 + Math.sin(2 * Math.PI * 98.6 * t) * .3 + Math.sin(2 * Math.PI * 147 * t + Math.sin(t * 5)) * .12 + b * 3) * (.85 + .15 * Math.sin(t * 7.3)) * Math.min(1, t * 5, (d - t) * 5); }]; },
  oficina: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .05; return (b * 1.3 + Math.sin(2 * Math.PI * 120 * t) * .05) * Math.min(1, t * 5, (d - t) * 5); }]; },
  garaje: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .012; const g = t % 2.3 - 1.1; return (b * 5 + Math.sin(2 * Math.PI * 100 * t) * .10 + Math.sin(2 * Math.PI * 200.6 * t) * .05 + (g > 0 ? Math.sin(2 * Math.PI * (900 + 700 * Math.exp(-g * 30)) * g) * Math.exp(-g * 26) * .5 : 0)) * Math.min(1, t * 5, (d - t) * 5); }]; },
  // Una nota pulsada: pizzicato o arpa según lo que tarde en apagarse.
  nota: (r, d, s) => [Math.min(4, 5 / s.caida), t => { const f = s.hz, k = Math.exp(-t * s.caida); return (Math.sin(2 * Math.PI * f * t) + .45 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * s.caida) + .22 * Math.sin(6 * Math.PI * f * t) * Math.exp(-t * s.caida * 2) + r() * .25 * Math.exp(-t * 260)) * k * Math.min(1, t * 700); }],
  // Cocina de mañana: tictac y algún pájaro fuera.
  cocina: (r, d) => { let b = 0; const p = Array.from({ length: Math.ceil(d / 1.7) }, (_, i) => i * 1.7 + .4 + Math.abs(r()) * .9); return [d, t => { b += (r() - b) * .04; const c = t % 1, q = p.reduce((s, a) => { const u = t - a; if (u < 0 || u > .34) return s; const w = u % .115; return s + Math.sin(2 * Math.PI * (3100 + 900 * Math.sin(w * 55) + (a % 1) * 500) * w) * Math.sin(Math.PI * Math.min(1, w / .085)) * .16; }, 0); return (b * .5 + Math.sin(2 * Math.PI * (c < .5 ? 2100 : 1750) * (t % .5)) * Math.exp(-(t % .5) * 190) * .22 + q) * Math.min(1, t * 5, (d - t) * 5); }]; },
  // Azotea: brisa y pájaros.
  azotea: (r, d) => { let b = 0, c = 0; const p = Array.from({ length: Math.ceil(d / 1.5) }, (_, i) => [i * 1.5 + .3 + Math.abs(r()) * 1.1, 2700 + Math.abs(r()) * 1300, .05 + Math.abs(r()) * .09]); return [d, t => { b += (r() - b) * .03; c += (b - c) * .02; let q = 0; for (const [a, f, v] of p) { const x = t - a; if (x > 0 && x < .4) { const w = x % .13; q += Math.sin(2 * Math.PI * (f + 800 * Math.sin(w * 48)) * w) * Math.sin(Math.PI * Math.min(1, w / .09)) * v; } } return ((b - c) * (.9 + .5 * Math.sin(t * .9)) + q) * Math.min(1, t * 5, (d - t) * 5); }]; },
  brillo: () => [1.6, t => [1568, 2093, 2637, 3136].reduce((s, f, i) => { const u = t - i * .09; return u < 0 ? s : s + Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 4.5) * .22; }, 0)],
  // Cafetería: murmullo lejano y alguna taza.
  cafeteria: (r, d) => { let b = 0, c = 0, e = 0; const p = Array.from({ length: Math.ceil(d / 2.3) }, (_, i) => [i * 2.3 + .5 + Math.abs(r()) * 1.6, 2600 + Math.abs(r()) * 1500, .03 + Math.abs(r()) * .05]); return [d, t => { b += (r() - b) * .09; c += (b - c) * .06; e = (b - c) * (.55 + .3 * Math.sin(t * 5.1) * Math.sin(t * 1.7) + .15 * Math.sin(t * 9.3)); let q = 0; for (const [a, f, v] of p) if (t > a && t < a + .3) q += Math.sin(2 * Math.PI * f * (t - a)) * Math.exp(-(t - a) * 32) * v; return (e * .9 + q) * Math.min(1, t * 5, (d - t) * 5); }]; },
  taza: () => [.5, t => (Math.sin(2 * Math.PI * 2350 * t) + .6 * Math.sin(2 * Math.PI * 3870 * t)) * Math.exp(-t * 24) * .5 + Math.sin(2 * Math.PI * 210 * t) * Math.exp(-t * 45) * .5],
  mordisco: r => { const g = Array.from({ length: 9 }, () => Math.abs(r()) * .24); let b = 0; return [.5, t => { b += (r() - b) * .16; return g.reduce((s, a) => t < a ? s : s + b * Math.min(1, (t - a) * 120) * Math.exp(-(t - a) * 26), 0) * 1.1; }]; },
  arrullo: () => [1.3, t => { const u = t % .62, f = 330 + 60 * Math.sin(Math.PI * Math.min(1, u / .5)); return Math.sin(2 * Math.PI * f * t) * (.75 + .25 * Math.sin(2 * Math.PI * 26 * t)) * Math.max(0, Math.sin(Math.PI * Math.min(1, u / .5))) * .5; }],
  // Nevera vieja de madrugada: zumbido que respira.
  nevera: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .03; return (Math.sin(2 * Math.PI * 100 * t) * .5 + Math.sin(2 * Math.PI * 200.4 * t) * .22 + Math.sin(2 * Math.PI * 301 * t) * .08 + b * 1.6) * (.86 + .14 * Math.sin(t * 3.1)) * Math.min(1, t * 8, (d - t) * 8); }]; },
  // Una respiración contenida: coge aire, tiembla y lo suelta.
  respira: r => { let a = 0, b = 0; return [2.1, t => { const w = r(), dentro = t < .8, u = dentro ? t / .8 : (t - 1.0) / 1.1; if (!dentro && u < 0) return 0; const k = dentro ? .34 : .20; a += (w - a) * k; b += (a - b) * .06; return (a - b) * Math.sin(Math.PI * Math.min(1, u)) ** 1.4 * (dentro ? .8 + .2 * Math.sin(t * 46) : .7) * 1.1; }]; },
  // Bombilla que salta: chasquido y zumbido cortado.
  chispazo: r => [.5, t => (r() * Math.exp(-t * 90) * 1.1 + Math.sign(Math.sin(2 * Math.PI * 100 * t)) * .22 * Math.exp(-t * 9) * (Math.sin(t * 160) > -.2 ? 1 : .1) + r() * .25 * Math.exp(-Math.abs(t - .16) * 130))],
  // Corazón: dos golpes graves.
  latido: () => [.6, t => [[0, 1], [.21, .7]].reduce((s, [a, k]) => t < a ? s : s + k * Math.sin(2 * Math.PI * (58 * (t - a) + .8 * (1 - Math.exp(-(t - a) * 35)))) * Math.exp(-(t - a) * 15), 0)],
  // Tensión que sube y se corta en seco.
  subida: (r, d) => { let b = 0; return [d, t => { const u = t / d; b += (r() - b) * (.02 + .10 * u); return (Math.sin(2 * Math.PI * (62 * t + 9 * t * u)) * .35 + Math.sin(2 * Math.PI * (93.5 * t + 15 * t * u)) * .25 + Math.sin(2 * Math.PI * (412 * t + 40 * t * u) + 2 * Math.sin(t * 31)) * .06 + b * 1.4) * u ** 2; }]; },
  // Lluvia tras el cristal: siseo suave, gotas sueltas en el alféizar y viento muy bajo.
  lluvia: (r, d) => { let b = 0, c = 0, g = 0, f = 900; return [d, t => { const w = r(); b += (w - b) * .28; c += (b - c) * .03; if (Math.abs(r()) > .99965) { g = .5 + .5 * Math.abs(r()); f = 700 + 900 * Math.abs(r()); } g *= .9965; return ((b - c) * (.62 + .10 * Math.sin(t * .7)) + Math.sin(2 * Math.PI * f * t) * g * .14) * .38 * Math.min(1, t * 8, (d - t) * 8); }]; },
  trueno: r => { let b = 0, c = 0; const g = Array.from({ length: 6 }, (_, i) => i * .33 + Math.abs(r()) * .25); return [3.4, t => { const w = r(); b += (w - b) * .012; c += (w - c) * .10; return (b * 9 * g.reduce((s, a) => t < a ? s : s + Math.min(1, (t - a) * 14) * Math.exp(-(t - a) * 2.1), 0) + c * .8 * Math.exp(-t * 7)) * Math.min(1, t * 60, (3.4 - t) * 2); }]; },
  // Un cubierto que toca el plato.
  cubierto: r => { const f = 2300 + 900 * Math.abs(r()), a = .05 + .10 * Math.abs(r()); return [.45, t => [[0, 1], [a, .55]].reduce((s, [q, k]) => { const u = t - q; return u < 0 ? s : s + k * (Math.sin(2 * Math.PI * f * u) * .5 + Math.sin(2 * Math.PI * f * 1.73 * u) * .3 + Math.sin(2 * Math.PI * f * 2.61 * u) * .15 + r() * .3 * Math.exp(-u * 300)) * Math.exp(-u * 30); }, 0)]; },
  // Reloj de pared: un golpe seco de madera, y el siguiente más grave.
  reloj: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .3; const n = Math.floor(t), u = t - n; return (Math.sin(2 * Math.PI * (n % 2 ? 1150 : 1480) * u) * .45 + Math.sin(2 * Math.PI * 310 * u) * .35 + b * .5) * Math.exp(-u * 75); }]; },
  // Música grave casi imperceptible: entra despacio y se deshace.
  grave: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .008; const e = Math.min(1, t / (d * .35), (d - t) / (d * .3)); return (Math.sin(2 * Math.PI * 55 * t) * .5 + Math.sin(2 * Math.PI * 58.3 * t) * .32 + Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * .6)) * .28 + Math.sin(2 * Math.PI * 110.4 * t) * .22 + Math.sin(2 * Math.PI * 233 * t + 1.5 * Math.sin(t * .9)) * .07 + b * 3) * e * e; }]; },
  // ---- Fiesta: instrumentos y efectos ----
  // Cuerdas de orquesta: tres arcos algo desafinados con vibrato, entrada lenta.
  cuerda: (r, d, s) => { const f = s.hz, at = s.ataque ?? .25; let y = 0; const k = Math.min(.5, .05 + f / 6000); return [d + .5, t => { let v = 0; for (const [q, e] of [[1, 0], [1.0045, 2], [.9958, 4]]) { const p = (f * q * t + .0035 * f * Math.sin(2 * Math.PI * 5.2 * t + e) / 5.2 + e * .13) % 1; v += 2 * p - 1; } y += (v / 3 - y) * k; return y * Math.min(1, t / at, (d + .5 - t) / .5) * .8; }]; },
  // Metales: más brillo cuanto más fuerte soplan.
  metal: (r, d, s) => { const f = s.hz; return [d + .2, t => { const e = Math.min(1, t / .06) * Math.min(1, (d + .2 - t) / .2) * (.75 + .25 * Math.exp(-t * 4)); let v = 0; for (let n = 1; n < 9; n++) v += Math.sin(2 * Math.PI * f * n * t + n * .4 + .06 * Math.sin(t * 33)) * Math.exp(-n * (1.25 - .85 * e)) * 1.5; return v * e * .5; }]; },
  // Timbal grande de película.
  timbal: (r, d, s) => { let b = 0; const f = s.hz ?? 62; return [1.6, t => { b += (r() - b) * .10; return Math.sin(2 * Math.PI * (f * t + 1.3 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 4.2) + b * 1.8 * Math.exp(-t * 22) + b * .5 * Math.exp(-t * 6); }]; },
  // Coro celestial: voces en "aaah" con formantes.
  coro: (r, d, s) => { const f = s.hz ?? 440, F = [[800, 130], [1150, 170], [2900, 260]], am = Array.from({ length: 14 }, (_, n) => F.reduce((a, [c, w], i) => a + Math.exp(-((((n + 1) * f - c) / w) ** 2)) * [1, .6, .22][i], .03 / (n + 1))); return [d + .9, t => { let v = 0; for (const [q, e] of [[1, 0], [1.006, 1.7], [.9945, 3.1]]) { const fi = 2 * Math.PI * (f * q * t + .006 * f * Math.sin(2 * Math.PI * 5.4 * t + e) / 5.4 * Math.min(1, t)); for (let n = 0; n < 14; n++) v += am[n] * Math.sin(fi * (n + 1) + e * n); } return (v * .16 + r() * .006) * Math.min(1, t / .5, (d + .9 - t) / .9); }]; },
  bombo: () => [.4, t => Math.sin(2 * Math.PI * (48 * t + 3.4 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 9) * 1.1],
  palmada: r => { let h = 0; return [.25, t => { const w = r(); h += (w - h) * .35; const e = t < .012 ? 1 : t < .024 ? .8 : Math.exp(-(t - .024) * 26); return (w - h) * e * .9; }]; },
  plato: r => { let h = 0; return [.09, t => { const w = r(); h += (w - h) * .7; return (w - h) * Math.exp(-t * 62); }]; },
  bajo: (r, d, s) => { let y = 0; const f = s.hz; return [d + .04, t => { const p = (f * t) % 1; y += ((p < .5 ? 1 : -1) - y) * (.05 + .16 * Math.exp(-t * 12)); return (y * .55 + Math.sin(2 * Math.PI * f * t) * .5) * Math.min(1, t * 300, (d + .04 - t) * 40); }]; },
  sinte: (r, d, s) => { let y = 0; const f = s.hz; return [d + .25, t => { let v = 0; for (const q of [1, 1.007, .993]) v += 2 * ((f * q * t) % 1) - 1; y += (v / 3 - y) * (.10 + .45 * Math.exp(-t * 7)); return y * Math.min(1, t * 200) * Math.exp(-Math.max(0, t - d * .4) * 7) * .8; }]; },
  // Agua de la cachimba: glub, glub.
  burbujeo: (r, d) => { const p = []; for (let a = .02; a < d; a += .035 + Math.abs(r()) * .075) p.push([a, 170 + Math.abs(r()) * 260, .5 + Math.abs(r()) * .5]); let b = 0; return [d + .1, t => { b += (r() - b) * .05; let v = 0; for (const [a, f, k] of p) { const u = t - a; if (u > 0 && u < .12) v += Math.sin(2 * Math.PI * (f * u + f * 3.2 * u * u)) * Math.exp(-u * 34) * k; } return (v * .7 + b * .9) * Math.min(1, t * 12, (d + .1 - t) * 8); }]; },
  maullido: (r, d, s) => { const L = .75, g = s.tono ?? 1; let fi = 0; return [L, t => { const u = t / L, f = g * (520 + 330 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - 120 * u); fi += f / HZ; let v = 0; const c = 900 + 1500 * Math.sin(Math.PI * u); for (let n = 1; n < 9; n++) v += Math.sin(2 * Math.PI * fi * n) * Math.exp(-(((f * n - c) / 700) ** 2)); return (v * .5 + r() * .02) * Math.sin(Math.PI * u) ** .7; }]; },
  ronroneo: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .06; const c = (t * 25) % 1, e = .55 + .45 * Math.sin(2 * Math.PI * t / 1.5); return b * 3 * Math.exp(-c * 5) * e * Math.min(1, t * 3, (d - t) * 3); }]; },
  golpe: r => { let b = 0; return [.6, t => { b += (r() - b) * .12; return Math.sin(2 * Math.PI * (58 * t + 1.4 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 11) + b * 2 * Math.exp(-t * 20); }]; },
  // Aparición mágica: estallido de humo con aire que se abre.
  explosion: r => { let b = 0, c = 0; return [2.2, t => { const w = r(); b += (w - b) * .03; c += (w - c) * (.5 * Math.exp(-t * 3) + .02); return Math.sin(2 * Math.PI * (40 * t + 2.2 * (1 - Math.exp(-t * 24)))) * Math.exp(-t * 4.5) + b * 5 * Math.exp(-t * 2.6) + c * .8 * Math.exp(-t * 2.2); }]; },
  // Fuego artificial: silbido corto, trueno y chisporroteo.
  cohete: r => { const ch = Array.from({ length: 46 }, () => .95 + Math.abs(r()) * 1.5); let b = 0; return [2.9, t => { const w = r(), u = t - .7; b += (w - b) * .045; let v = t < .7 ? Math.sin(2 * Math.PI * (900 * t + 900 * t * t)) * .05 * Math.sin(Math.PI * t / .7) : Math.sin(2 * Math.PI * (44 * u + 1.8 * (1 - Math.exp(-u * 30)))) * Math.exp(-u * 5) * .9 + b * 5 * Math.exp(-u * 4.2); for (const a of ch) if (t > a && t < a + .02) v += w * .22 * Math.exp(-(t - a) * 300); return v; }]; },
  silbido: (r, d) => { let fi = 0; return [d, t => { const u = t / d; fi += (2300 - 1750 * u * u) / HZ; return Math.sin(2 * Math.PI * fi + .4 * Math.sin(t * 40)) * .5 * Math.min(1, t * 30, (d - t) * 20); }]; },
  brisa: (r, d) => { let a = 0, b = 0; return [d, t => { const u = t / d; a += (r() - a) * (.05 + .20 * Math.sin(Math.PI * u)); b += (a - b) * .03; return (a - b) * Math.sin(Math.PI * u) ** 1.3 * 1.2; }]; },
  resbalon: r => { let fi = 0; return [.42, t => { fi += (820 + 1500 * t + 60 * Math.sin(t * 190)) / HZ; return (Math.sin(2 * Math.PI * fi) * .35 + Math.sin(4 * Math.PI * fi) * .2 + r() * .12) * Math.sin(Math.PI * t / .42) ** .6; }]; },
  // Caída con todo: cuerpo, metal que rueda y cristal que no llega a romperse.
  caida: r => { let b = 0; return [1.8, t => { b += (r() - b) * .10; let v = 0; for (const [a, k] of [[0, 1], [.17, .6], [.34, .25]]) { const u = t - a; if (u > 0) v += k * (Math.sin(2 * Math.PI * (62 * u + 1.2 * (1 - Math.exp(-u * 36)))) * Math.exp(-u * 13) + b * 2 * Math.exp(-u * 24)); } for (const [a, f, k] of [[.05, 1240, .5], [.29, 1610, .35], [.52, 1190, .28], [.71, 1720, .2], [.86, 1330, .14], [.98, 1560, .10]]) { const u = t - a; if (u > 0) v += k * (Math.sin(2 * Math.PI * f * u) + .5 * Math.sin(2 * Math.PI * f * 2.41 * u)) * Math.exp(-u * 13); } return v; }]; },
  ovacion: (r, d) => { let b = 0, c = 0; return [d, t => { const w = r(); b += (w - b) * .16; c += (b - c) * .05; return (b - c) * (.8 + .2 * Math.sin(t * 11)) * Math.min(1, t * 3, (d - t) * 1.5) * 1.3; }]; },
  peine: r => { let h = 0; return [.34, t => { const w = r(); h += (w - h) * .5; return (w - h) * (.35 + .65 * (((t * 70) % 1) < .35 ? 1 : .2)) * Math.sin(Math.PI * t / .34) * .55; }]; },
  destello: () => [1.1, t => [2093, 2794, 3520].reduce((s, f, i) => { const u = t - i * .045; return u < 0 ? s : s + Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 7) * .28; }, 0)],
  matasuegras: () => { let fi = 0; return [.75, t => { fi += (390 + 90 * Math.min(1, t * 6) - 160 * Math.max(0, t - .5) * 3 + 14 * Math.sin(t * 150)) / HZ; let v = 0; for (let n = 1; n < 8; n++) v += Math.sin(2 * Math.PI * fi * n) / n ** .7; return v * .28 * Math.min(1, t * 30, (.75 - t) * 9); }]; },
  campanada: () => [3.6, t => [[1, 1], [2.0, .6], [2.76, .45], [5.4, .2], [.5, .5]].reduce((s, [k, a]) => s + a * Math.sin(2 * Math.PI * 392 * k * t) * Math.exp(-t * (.9 + k * .35)), 0) * .4 * Math.min(1, t * 300)],
  // El disco se para de golpe.
  frenazo: r => { let fi = 0; return [.5, t => { fi += 900 * (1 - t / .5) ** 1.5 * (1 + .5 * Math.sin(t * 45)) / HZ; return ((2 * (fi % 1) - 1) * .3 + r() * .22) * Math.min(1, (.5 - t) * 12); }]; },
  chirrido: () => { let fi = 0; return [.9, t => { fi += (430 + 210 * Math.sin(t * 5) + 25 * Math.sin(t * 260)) / HZ; return (2 * (fi % 1) - 1) * .14 * Math.sin(Math.PI * t / .9) * (.6 + .4 * Math.sin(t * 90)); }]; },
  plop: () => [.2, t => Math.sin(2 * Math.PI * (260 * t + 900 * t * t)) * Math.exp(-t * 26) * .8],
  // Muelle que cede, con chirrido metálico, y golpe del pestillo al final.
  pomo: (r, d) => { let b = 0; return [d + .3, t => {
    b += (r() - b) * .3; const u = t / d, roce = u < 1 ? Math.sin(Math.PI * u) * (Math.sin(2 * Math.PI * (310 + 90 * u) * t + 3 * Math.sin(2 * Math.PI * 23 * t)) * .1 + b * .16) * (.6 + .4 * Math.sin(2 * Math.PI * 31 * t)) : 0;
    const g = [.02, d].reduce((s, a) => t < a ? s : s + Math.exp(-(t - a) * 60) * (Math.sin(2 * Math.PI * 1850 * (t - a)) * .16 + Math.sin(2 * Math.PI * 720 * (t - a)) * .25 + b * .4), 0); return roce + g; }]; }
};
// Qué suena y cuándo, a partir de lo que ocurre en los planos.
export function sonidosDe(plano, t0, voces = []) {
  const s = [];
  if (plano.sonido) s.push({ tipo: plano.sonido, inicio: Math.max(0, t0 - .1), dur: plano.duracion + .2, vol: .10 });
  for (const v of voces) if (v.por === 'interfono') s.push({ tipo: 'interfono', inicio: Math.max(0, v.inicio - .14), dur: v.dur + .26, vol: .20 });
  for (const x of plano.ruidos ?? []) s.push({ tipo: x.tipo, inicio: t0 + x.t, dur: x.dura ?? .3, vol: x.volumen ?? .3 });
  for (const e of plano.efectos ?? []) if (e.tipo === 'planta') s.push({ tipo: e.valor === '-3' ? 'campana' : 'tic', inicio: t0 + e.inicio, dur: .2, vol: e.valor === '-3' ? .16 : .22 }); else if (e.tipo === 'luz' && !e.mudo && e.a < .1 && (e.falla || e.fin - e.inicio < .6)) s.push({ tipo: e.falla ? 'lampara' : 'apagon', inicio: t0 + e.inicio, dur: e.fin - e.inicio, vol: e.falla ? .20 : .42 });
  for (const a of plano.acciones ?? []) if (a.sonido) s.push({ tipo: a.sonido, inicio: t0 + a.inicio, dur: a.fin - a.inicio, vol: .3 });
  for (const e of plano.efectos ?? []) if (e.tipo === 'pies') { const n = e.pasos ?? 4; for (const i of [0, 1]) for (let k = 0; k <= n; k++) { const x = (k + .625 - i * .5) / n; if (x > 0 && x <= 1) s.push({ tipo: 'paso', inicio: t0 + e.inicio + x * (e.fin - e.inicio), dur: .38, vol: .5 }); } }
  for (const e of plano.efectos ?? []) if (e.tipo === 'lampara' && e.falla) s.push({ tipo: 'lampara', inicio: t0 + e.inicio, dur: e.fin - e.inicio, vol: .22 });
  for (const a of plano.actores ?? []) { // una pisada cada vez que un pie llega al suelo
    let [x, z] = a.pos;
    for (const q of a.pasos ?? []) { if (!q.a) continue; const D = Math.hypot(q.a[0] - x, q.a[1] - z), n = Math.max(2, Math.ceil(D / .40)); [x, z] = q.a;
      for (let k = 1; k <= 2 * n; k++) { let u = 0; while (u < 1 && u * u * (3 - 2 * u) < k / (2 * n) - 1e-6) u += .005; s.push({ tipo: 'pisada', inicio: t0 + q.t + Math.min(1, u) * q.dura, dur: .2, vol: .16 }); } }
  }
  return s.sort((a, b) => a.inicio - b.inicio);
}
export function escribirSonidos(lista, dur, semilla, ruta) {
  const x = new Float32Array(Math.ceil(dur * HZ));
  lista.forEach((s, n) => { const [d, f] = recetas[s.tipo](azar(semilla * 1000 + n), s.dur, s), a = Math.round(s.inicio * HZ); for (let i = 0; i < d * HZ && a + i < x.length; i++) x[a + i] += f(i / HZ) * s.vol * Math.min(1, i / 60, (d * HZ - i) / 400); });
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + x.length * 4, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(HZ, 24); h.writeUInt32LE(HZ * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(x.length * 4, 40);
  fs.writeFileSync(ruta, Buffer.concat([h, Buffer.from(x.buffer)])); return ruta;
}
