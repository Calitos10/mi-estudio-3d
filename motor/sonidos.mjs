// Efectos de sonido hechos por código: pasos tras la puerta y pomo. Siempre salen iguales.
import fs from 'node:fs';
import { GAGS } from './gags.mjs';
const HZ = 48000;
const azar = z => () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const suaviza = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const recetas = {
  ...GAGS,
  muestra: (r, d, s) => [d, t => s.datos[Math.round(t * HZ)] ?? 0], // música ya calculada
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
  // Estadio vacío: aire enorme y grave, con golpes lejanos de metal que rebotan.
  estadio: (r, d) => { let b = 0, c = 0; const p = Array.from({ length: Math.ceil(d / 2.6) }, (_, i) => [i * 2.6 + .5 + Math.abs(r()) * 1.2, 190 + Math.abs(r()) * 160]); return [d, t => { b += (r() - b) * .02; c += (b - c) * .05; let q = 0; for (const [e, f] of p) for (const [k, v] of [[0, 1], [.31, .5], [.58, .3], [.93, .18]]) { const u = t - e - k; if (u > 0 && u < 1.4) q += v * Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 5) * Math.min(1, u * 60) * .22; } return (c * 3 + b * .3 + Math.sin(2 * Math.PI * 41 * t) * .08 + q) * Math.min(1, t * 3, (d - t) * 3); }]; },
  // Encender las gradas: un contactor por sector, cada uno con su chispa, y un zumbido que crece. Los golpes se reparten en "dur".
  gradas: (r, d, s) => { const n = s.golpes ?? 8, w = Array.from({ length: n }, (_, i) => i / n * d * .8); let b = 0; return [d + 1.4, t => { b += (r() - b) * .12; let x = 0; for (const e of w) { const u = t - e; if (u > 0 && u < 1.3) x += Math.sin(2 * Math.PI * (58 * u + 1.3 * (1 - Math.exp(-u * 34)))) * Math.exp(-u * 9) * .75 + b * 1.7 * Math.exp(-u * 16) + r() * .28 * Math.exp(-u * 120) + .22 * Math.sin(2 * Math.PI * 58 * (u - .34)) * (u > .34 ? Math.exp(-(u - .34) * 8) : 0); } const k = Math.min(1, t / d) * Math.min(1, Math.max(0, d + 1.4 - t)); return x * .8 + (Math.sin(2 * Math.PI * 100 * t) * .10 + Math.sin(2 * Math.PI * 200 * t) * .06 + Math.sin(2 * Math.PI * 600 * t) * .015) * k; }]; },
  // Apagarlas de golpe: corte seco, caída de tono y eco largo.
  gradas_fuera: r => { let b = 0, c = 0; return [2.8, t => { b += (r() - b) * .10; c += (b - c) * .08; const f = 110 * Math.exp(-t * 2.2) + 32; let e = 0; for (const [k, v] of [[0, 1], [.27, .45], [.55, .28], [.9, .16]]) { const u = t - k; if (u > 0) e += v * (Math.sin(2 * Math.PI * (44 * u + 1.8 * (1 - Math.exp(-u * 28)))) * Math.exp(-u * 6.5) + b * 1.5 * Math.exp(-u * 12)); } return e * .9 + Math.sin(2 * Math.PI * f * t) * .22 * Math.exp(-t * 2.6) + c * 2 * Math.exp(-t * 1.6) + r() * .5 * Math.exp(-t * 160); }]; },
  // Interior de una nave: zumbido hondo que respira y aire de los conductos.
  nave: (r, d) => { let b = 0, c = 0; return [d, t => { b += (r() - b) * .02; c += (r() - c) * .12; return (Math.sin(2 * Math.PI * 43 * t) * .5 + Math.sin(2 * Math.PI * 64.6 * t + Math.sin(t * .9)) * .28 + Math.sin(2 * Math.PI * 129.3 * t) * .08 + b * 2.2 + (c - b) * .14) * .24 * (.85 + .15 * Math.sin(t * 1.3)) * Math.min(1, t * 6, (d - t) * 6); }]; },
  // Llano abierto: viento que sube y baja.
  desierto: (r, d) => { let b = 0, c = 0; return [d, t => { b += (r() - b) * (.03 + .02 * Math.sin(t * 1.1)); c += (b - c) * .015; return (b - c) * 1.6 * (.7 + .3 * Math.sin(t * 1.7 + 1)) * Math.min(1, t * 6, (d - t) * 6); }]; },
  // Motores de cohete: arrancan, rugen y retumban.
  motores: (r, d) => { let a = 0, b = 0, c = 0; return [d + .5, t => { const w = r(); a += (w - a) * .16; b += (w - b) * .025; c += (b - c) * .08; const e = (1 - Math.exp(-t * 5)) * Math.min(1, (d + .5 - t) * 2); return (c * 5.2 + b * 1.6 + a * .32 * (.7 + .3 * Math.sin(t * 61)) + Math.sin(2 * Math.PI * (34 + 6 * t / d) * t) * .38) * e; }]; },
  // Barra de acero que entra de golpe: impacto, resonancia de metal y pestillo.
  cierre: r => { let b = 0; return [1.4, t => { b += (r() - b) * .3; const m = [[212, .5, 5], [347, .34, 6.5], [563, .26, 8], [918, .18, 11], [1490, .10, 16]].reduce((s, [f, k, q]) => s + k * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * q), 0), u = t - .11; return m * .8 + Math.sin(2 * Math.PI * (58 * t + 1.3 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 11) * .9 + b * 1.3 * Math.exp(-t * 60) + (u > 0 ? (b + Math.sin(2 * Math.PI * 1720 * u) * .3) * Math.exp(-u * 70) * .5 : 0); }]; },
  // Golpe de susto: grave que cae, metal que chirría y cola oscura.
  golpe: r => { let b = 0; return [2.6, t => { b += (r() - b) * .05; return Math.sin(2 * Math.PI * (38 * t + 3.4 * (1 - Math.exp(-t * 14)))) * Math.exp(-t * 2.6) * 1.0 + b * 2.2 * Math.exp(-t * 7) + [[587, 1], [622, .9], [880, .5], [932, .45]].reduce((s, [f, k]) => s + k * Math.sin(2 * Math.PI * f * t + 1.5 * Math.sin(2 * Math.PI * 7 * t)), 0) * .13 * Math.exp(-t * 3.2) * Math.min(1, t * 200); }]; },
  // Luz que se enciende y láser que graba.
  encendido: () => [.9, t => (Math.sin(2 * Math.PI * (330 * t + 60 * t * t)) * .4 + Math.sin(2 * Math.PI * 660 * t) * .2) * Math.exp(-t * 5) * Math.min(1, t * 40)],
  grabado: (r, d) => { let b = 0; return [d + .2, t => { const w = r(); b += (w - b) * .5; const e = Math.min(1, t * 20) * Math.min(1, (d + .2 - t) * 8); return ((w - b) * .22 + Math.sin(2 * Math.PI * (2100 + 260 * Math.sin(t * 19)) * t) * .07) * e * (.7 + .3 * Math.sin(t * 90)); }]; },
  // Acorde largo y suave, con muchas voces apenas desafinadas que entran y salen despacio.
  colchon: (r, d, s) => { const v = s.notas.flatMap((f, i) => [-.0028, 0, .0031].map((q, k) => [f * (1 + q), (i ? .6 : 1) / s.notas.length, i * 1.7 + k * 2.1])); return [d, t => { const e = Math.min(1, t / .9) * Math.min(1, (d - t) / 1.1), b = .35 + .25 * Math.sin(t * .7) ; let y = 0; for (const [f, g, p] of v) { const w = 2 * Math.PI * f * t + p; y += g * (Math.sin(w) + b * .5 * Math.sin(2 * w) + b * .22 * Math.sin(3 * w)); } return y * .42 * e * e * (3 - 2 * e); }]; },
  // Fondo inquietante: notas graves que se rozan, aire y un quejido lejano.
  bruma: (r, d, s) => { let a = 0; const v = s.notas.flatMap((f, i) => [0, .011].map((q, k) => [f * (1 + q), (i > 2 ? .35 : 1) / s.notas.length, i * 2.3 + k])); return [d, t => { a += (r() - a) * .03; const e = Math.min(1, t / 1.2) * Math.min(1, (d - t) / 1.1); let y = 0; for (const [f, g, p] of v) { const w = 2 * Math.PI * f * t + p + .6 * Math.sin(t * .8 + p); y += g * (Math.sin(w) + .30 * Math.sin(2 * w) + .16 * Math.sin(3.01 * w)); } return (y * .5 + a * (1.1 + .8 * Math.sin(t * .9)) + Math.sin(2 * Math.PI * (740 + 26 * Math.sin(t * .5)) * t) * .018 * (1 + Math.sin(t * 1.3))) * e * (.8 + .2 * Math.sin(t * 2.1)); }]; },
  // Lluvia tras el cristal: siseo suave, gotas sueltas en el alféizar y viento muy bajo.
  lluvia: (r, d) => { let b = 0, c = 0, g = 0, f = 900; return [d, t => { const w = r(); b += (w - b) * .28; c += (b - c) * .03; if (Math.abs(r()) > .99965) { g = .5 + .5 * Math.abs(r()); f = 700 + 900 * Math.abs(r()); } g *= .9965; return ((b - c) * (.62 + .10 * Math.sin(t * .7)) + Math.sin(2 * Math.PI * f * t) * g * .14) * .38 * Math.min(1, t * 8, (d - t) * 8); }]; },
  trueno: r => { let b = 0, c = 0; const g = Array.from({ length: 6 }, (_, i) => i * .33 + Math.abs(r()) * .25); return [3.4, t => { const w = r(); b += (w - b) * .012; c += (w - c) * .10; return (b * 9 * g.reduce((s, a) => t < a ? s : s + Math.min(1, (t - a) * 14) * Math.exp(-(t - a) * 2.1), 0) + c * .8 * Math.exp(-t * 7)) * Math.min(1, t * 60, (3.4 - t) * 2); }]; },
  // Un cubierto que toca el plato.
  cubierto: r => { const f = 2300 + 900 * Math.abs(r()), a = .05 + .10 * Math.abs(r()); return [.45, t => [[0, 1], [a, .55]].reduce((s, [q, k]) => { const u = t - q; return u < 0 ? s : s + k * (Math.sin(2 * Math.PI * f * u) * .5 + Math.sin(2 * Math.PI * f * 1.73 * u) * .3 + Math.sin(2 * Math.PI * f * 2.61 * u) * .15 + r() * .3 * Math.exp(-u * 300)) * Math.exp(-u * 30); }, 0)]; },
  // Reloj de pared: un golpe seco de madera, y el siguiente más grave.
  reloj: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .3; const n = Math.floor(t), u = t - n; return (Math.sin(2 * Math.PI * (n % 2 ? 1150 : 1480) * u) * .45 + Math.sin(2 * Math.PI * 310 * u) * .35 + b * .5) * Math.exp(-u * 75); }]; },
  // Música grave casi imperceptible: entra despacio y se deshace.
  grave: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .008; const e = Math.min(1, t / (d * .35), (d - t) / (d * .3)); return (Math.sin(2 * Math.PI * 55 * t) * .5 + Math.sin(2 * Math.PI * 58.3 * t) * .32 + Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * .6)) * .28 + Math.sin(2 * Math.PI * 110.4 * t) * .22 + Math.sin(2 * Math.PI * 233 * t + 1.5 * Math.sin(t * .9)) * .07 + b * 3) * e * e; }]; },
  // Ciudad vacía de noche: viento entre torres que sube, baja y silba un poco.
  viento: (r, d) => { let a = 0, b = 0, c = 0, p = 0, q = 0; return [d, t => { const w = r(), T = t + 3; a += (w - a) * .05; b += (a - b) * .012; const f = 330 + 120 * Math.sin(T * .53) + 60 * Math.sin(T * 1.31), k = 2 * Math.PI * f / HZ; p += k * q; q += k * (w * .5 - p - q * .10); c = p; return ((a - b) * 1.5 * (.7 + .3 * Math.sin(T * .8)) + c * .20 * (.5 + .5 * Math.sin(T * .61 + 1)) ** 2) * Math.min(1, t * 5, (d - t) * 5); }]; },
  // Interruptor de una casa: dos piezas de plástico y un soplo de bombilla.
  clic: r => { let b = 0; return [.35, t => { b += (r() - b) * .5; return [[0, 1], [.028, .7]].reduce((s, [a, k]) => { const u = t - a; return u < 0 ? s : s + k * ((b * .9 + Math.sin(2 * Math.PI * 2650 * u) * .4) * Math.exp(-u * 260) + Math.sin(2 * Math.PI * 410 * u) * .5 * Math.exp(-u * 120)); }, 0) + Math.sin(2 * Math.PI * 100 * t) * .05 * Math.exp(-t * 9); }]; },
  // Farola que arranca: contactor lejano, chispa y zumbido corto.
  farola: r => { let b = 0; return [1.3, t => { b += (r() - b) * .14; return Math.sin(2 * Math.PI * (64 * t + 1.2 * (1 - Math.exp(-t * 36)))) * Math.exp(-t * 11) * .8 + b * 1.5 * Math.exp(-t * 18) + r() * .22 * Math.exp(-Math.abs(t - .09) * 110) + (Math.sin(2 * Math.PI * 100 * t) * .10 + Math.sin(2 * Math.PI * 200 * t) * .07) * Math.min(1, t * 9) * Math.exp(-t * 2.4); }]; },
  // Oleada eléctrica: miles de interruptores que pasan de largo y un tono que cae ("cae") o sube.
  oleada: (r, d, s) => { let b = 0, c = 0, g = 0, h = 0; const u0 = s.cae === false ? 0 : 1; return [d + .6, t => { const w = r(), u = Math.min(1, t / d), e = Math.sin(Math.PI * Math.min(1, t / (d + .6))) ** 1.2; b += (w - b) * (.05 + .16 * (u0 ? 1 - u : u)); c += (b - c) * .05; if (Math.abs(r()) > 1 - .004 * e) g = .9; g *= .985; h += (w * g - h) * .6; const f = u0 ? 190 - 120 * u : 70 + 150 * u; return ((b - c) * 1.5 + h * .8 + Math.sin(2 * Math.PI * f * t) * .22 + Math.sin(2 * Math.PI * f * 2.01 * t) * .10) * e; }]; },
  // Tren viejo: motor eléctrico que sube de tono y traqueteo de juntas cada vez más seguido, que se acerca y se aleja.
  tren: (r, d) => { let b = 0, c = 0, fase = 0, m = 0; return [d, t => { const u = t / d, w = r(), v = Math.min(1, .12 + u * 1.1); b += (w - b) * .04; c += (w - c) * .22; fase += (1.1 + 5.2 * v) / HZ; m += (70 + 210 * v) / HZ; const x = fase % 1, e = Math.min(1, t * 2.5) * Math.min(1, (d - t) * 1.4) * (.35 + .65 * Math.exp(-(((u - .62) / .30) ** 2))), golpe = [[0, 1], [.17, .8]].reduce((s, [a, k]) => { const y = (x - a) / (1.1 + 5.2 * v); return y < 0 ? s : s + k * (Math.sin(2 * Math.PI * 86 * y) * Math.exp(-y * 32) + c * .8 * Math.exp(-y * 55)); }, 0); return (b * 3.2 * v + golpe * .8 + Math.sin(2 * Math.PI * m) * .16 + Math.sin(4 * Math.PI * m) * .08 + Math.sin(2 * Math.PI * 7.02 * m) * .02) * e; }]; },
  // Bombilla vieja que no debería estar encendida: zumbido de red con roce y pequeños fallos.
  zumbido: (r, d) => { let b = 0; return [d, t => { b += (r() - b) * .4; const k = Math.sin(t * 5.1) * Math.sin(t * 27) > .82 ? .35 : 1; return (Math.sin(2 * Math.PI * 100 * t) * .42 + Math.sin(2 * Math.PI * 200.3 * t) * .26 + Math.sin(2 * Math.PI * 300.7 * t) * .12 + Math.sin(2 * Math.PI * 1201 * t) * .03 * (1 + Math.sin(t * 13)) + b * .06) * k * (.88 + .12 * Math.sin(t * 5.1)) * Math.min(1, t * 6, (d - t) * 12); }]; },
  // Amanece: acorde mayor ancho que se abre, con campanas arriba.
  amanecer: (r, d, s) => { const n = s.notas ?? [130.8, 196, 261.6, 329.6, 392, 523.3]; let b = 0; return [d, t => { b += (r() - b) * .2; const e = suaviza(t / (d * .45)) * Math.min(1, (d - t) * 60); let y = 0; n.forEach((f, i) => { for (const q of [-.0025, .0025]) { const w = 2 * Math.PI * f * (1 + q) * t + i * 1.7; y += (Math.sin(w) + (.5 * Math.sin(2 * w) + .28 * Math.sin(3 * w)) * e) / (n.length * 1.5); } }); const c = [784, 1047, 1319, 1568].reduce((z, f, i) => { const u = t - d * .42 - i * .13; return u < 0 ? z : z + Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 2.2) * .10; }, 0); return y * e * .9 + c + b * .05 * e; }]; },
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
  for (const { tipo, t, dura, volumen, ...x } of plano.ruidos ?? []) s.push({ ...x, tipo, inicio: t0 + t, dur: dura ?? .3, vol: volumen ?? .3 });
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
  lista.forEach((s, n) => { const [d, f] = recetas[s.tipo](azar(semilla * 1000 + n), s.dur, s), a = Math.round(s.inicio * HZ); const c = s.corta == null ? Infinity : Math.round(s.corta * HZ); for (let i = 0; i < d * HZ && a + i < Math.min(x.length, c); i++) x[a + i] += f(i / HZ) * s.vol * Math.min(1, i / 60, (d * HZ - i) / 400, (c - a - i) / 500); });
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + x.length * 4, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(HZ, 24); h.writeUInt32LE(HZ * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(x.length * 4, 40);
  fs.writeFileSync(ruta, Buffer.concat([h, Buffer.from(x.buffer)])); return ruta;
}
