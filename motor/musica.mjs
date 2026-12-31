// Música sencilla escrita por código a partir del estilo. "silencios": tramos sin música, para que un chiste o un susto respire.
export function musicaDe(m, dur, semilla, silencios = []) {
  if (!m) return []; let z = (semilla * 7919) >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const p = 60 / m.tempo / 2, hz = n => 440 * 2 ** ((n - 69) / 12), frase = () => { let i = Math.floor(azar() * m.escala.length); return Array.from({ length: 8 }, (_, k) => { i = Math.max(0, Math.min(m.escala.length - 1, i + Math.round((azar() - .5) * 4))); return azar() < (k % 2 ? m.densidad : m.densidad + .25) ? m.escala[i] : null; }); };
  const A = frase(), B = frase(), sale = [], calla = t => silencios.some(([a, b]) => t >= a - .02 && t < b);
  for (let k = 0, t = .05; t < dur - .3; k++, t = .05 + k * p) {
    if (calla(t)) continue; const compas = Math.floor(k / 8), f = [A, A, B, A][Math.floor(k / 8) % 4], b = m.bajo[compas % m.bajo.length];
    if (k % 4 === 0) sale.push({ tipo: 'nota', inicio: t, dur: .5, vol: m.volumen * 1.25, hz: hz(m.raiz - 24 + b + (k % 8 ? 7 : 0)), caida: m.caida * .6 });
    if (f[k % 8] != null) sale.push({ tipo: 'nota', inicio: t + (azar() - .5) * .012, dur: .4, vol: m.volumen * (.75 + azar() * .3), hz: hz(m.raiz + f[k % 8]), caida: m.caida });
  }
  return sale;
}

// ---- Música por tramos: cada tema es una pequeña partitura. "musica": [{ tema, desde: 'p01', hasta: 'p03', mas, corta, volumen }] ----
const hz = n => 440 * 2 ** ((n - 69) / 12);
export const TEMAS = {
  // Épica de película: cuerdas largas en re menor, timbales y una llamada de metales que tarda en llegar.
  epica(n, d) {
    const P = 60 / 72, C = 4 * P, ac = [[38, 50, 57, 62, 65], [34, 46, 58, 62, 65], [41, 53, 57, 60, 65], [36, 48, 55, 60, 64]], mel = [[0, 74, 2], [2, 77, 1], [3, 76, 1], [4, 74, 3], [7, 72, 1], [8, 72, 2], [10, 77, 1], [11, 79, 1], [12, 76, 4]];
    for (let k = 0; k * C < d; k++) { ac[k % 4].forEach((x, i) => n('cuerda', k * C, C, x, i ? .5 : .9, { ataque: .45 })); for (const [b, v] of [[0, 1], [2.5, .45], [3, .7]]) n('timbal', (k * 4 + b) * P, 1, 34, v * .9); }
    for (let k = 0; k * 4 * C < d; k++) for (const [b, x, l] of mel) n('metal', (k * 16 + b) * P, l * P * .95, x - 12, .42);
    for (let t = 0, i = 0; t < d; t += P / 2, i++) n('cuerda', t, .10, ac[Math.floor(t / C) % 4][1 + i % 4] + 12, .30, { ataque: .01 });
  },
  celestial(n, d) {
    const C = 2.2, ac = [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 67, 72, 76]]; for (let k = 0; k * C < d; k++) { ac[k % 4].forEach((x, i) => n('coro', k * C, C, x, .5 - i * .06)); n('cuerda', k * C, C, ac[k % 4][0] - 24, .4, { ataque: .6 }); [0, 1, 2, 3, 2, 1].forEach((j, i) => n('nota', k * C + i * C / 6, .4, ac[k % 4][j] + 12, .30, { caida: 2.2 })); }
  },
  // Entrada elegante, con bajo que camina y chasquidos.
  galan(n, d) { const P = 60 / 96, b = [45, 48, 50, 51, 52, 51, 50, 48]; for (let k = 0; k * P < d; k++) { n('nota', k * P, .5, b[k % 8] - 5, .85, { caida: 4 }); if (k % 2) n('plato', k * P, .1, 60, .55); if (k % 8 === 2 || k % 8 === 5) [60, 64, 67, 71].forEach(x => n('sinte', (k + .5) * P, .18, x - 5, .16)); } },
  // Discurso heroico: marcial, crece hasta el final.
  heroica(n, d) {
    const P = 60 / 92, C = 4 * P, ac = [[41, 53, 57, 60], [46, 53, 58, 62], [43, 55, 58, 62], [48, 55, 60, 64]], mel = [[0, 65, 1.5], [1.5, 65, .5], [2, 69, 1], [3, 72, 1], [4, 74, 3], [7, 72, 1], [8, 70, 1.5], [9.5, 70, .5], [10, 74, 1], [11, 77, 1], [12, 76, 4]];
    for (let k = 0; k * C < d; k++) { const f = .55 + .45 * Math.min(1, k * C / Math.max(1, d - C)); ac[k % 4].forEach((x, i) => n('cuerda', k * C, C, x, (i ? .5 : .85) * f, { ataque: .2 })); for (const [b, v] of [[0, 1], [1.5, .4], [2, .7], [3, .5], [3.5, .5]]) n('timbal', (k * 4 + b) * P, 1, 34, v * f * .8); }
    for (let k = 0; k * 4 * C < d; k++) for (const [b, x, l] of mel) n('metal', (k * 16 + b) * P, l * P * .92, x - 12, .45);
  },
  // Fiesta: bombo a negras, palmas, bajo a contratiempo y melodía pegadiza.
  fiesta(n, d) {
    const P = 60 / 126, C = 4 * P, ac = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], mel = [[0, 76], [.75, 76], [1.5, 79], [2.5, 76], [3, 74], [4, 72], [4.75, 72], [5.5, 74], [6.5, 76], [8, 79], [8.75, 79], [9.5, 81], [10.5, 79], [11, 76], [12, 74], [13, 71], [14, 74], [15, 76]];
    for (let k = 0; k * P < d; k++) { n('bombo', k * P, .3, 36, 1.1); if (k % 2) n('palmada', k * P, .2, 60, .5); n('plato', (k + .5) * P, .1, 60, .42); n('plato', (k + .25) * P, .1, 60, .16); n('plato', (k + .75) * P, .1, 60, .16); const a = ac[Math.floor(k / 4) % 4]; n('bajo', (k + .5) * P, P * .42, a[0] - 24, .75); }
    for (let k = 0; k * C < d; k++) { const a = ac[k % 4]; for (const b of [0, .75, 1.5, 2.5, 3.25]) a.forEach(x => n('sinte', k * C + b * P, .16, x + 12, .20)); a.forEach(x => n('cuerda', k * C, C, x, .16, { ataque: .1 })); }
    for (let k = 0; k * 4 * C < d; k++) for (const [b, x] of mel) n('sinte', (k * 16 + b) * P, .26, x, .42);
  }
};
export function porTramos(tramos, planos, semilla) {
  const ini = {}, fin = {}; let t = 0; for (const q of planos) { ini[q.id] = t; t += q.duracion; fin[q.id] = t; } const sale = [];
  for (const m of tramos) {
    for (const p of [m.desde, m.hasta ?? m.desde]) if (!(p in ini)) throw new Error(`La música pide el plano "${p}", que no existe.`);
    const a = ini[m.desde] + (m.mas ?? 0), b = Math.min(fin[m.hasta ?? m.desde], m.corta ? a + m.corta : Infinity), v = m.volumen ?? .06;
    TEMAS[m.tema]((tipo, s, dur, nota, vol, mas) => { if (a + s < b - .05) sale.push({ tipo, inicio: a + s, dur: Math.min(dur, b - a - s), hz: hz(nota), vol: vol * v, caida: 4, ...mas }); }, b - a);
  }
  return sale;
}
