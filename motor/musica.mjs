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

// Música de espacio: un acorde largo por plano, arpegio con eco y, desde el plano "inquieta", un fondo grave que roza, latidos y tensión hasta el golpe.
// tramos: [{ de, a, fuerza, inquieta, final }] en segundos.
export function musicaEspacial(m, tramos, semilla) {
  let z = (semilla * 7919) >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hz = n => 440 * 2 ** ((n - 69) / 12), s = [], V = m.volumen, partes = tramos.flatMap(x => { const n = Math.max(1, Math.round((x.a - x.de) / (x.inquieta ? 5 : 4.4))), d = (x.a - x.de) / n; return Array.from({ length: n }, (_, i) => ({ ...x, de: x.de + i * d, a: x.de + (i + 1) * d })); });
  const juntas = []; for (const x of partes) { const u = juntas.at(-1); if (u && !u.inquieta && !x.inquieta && u.a - u.de < 1.6) { u.a = x.a; u.fuerza = Math.max(u.fuerza, x.fuerza); } else juntas.push({ ...x }); }
  const luz = m.acordes, sombra = m.sombras; let i = 0, j = 0;
  for (const x of juntas) {
    const d = x.a - x.de, ac = x.inquieta ? sombra[j++ % sombra.length] : luz[i++ % luz.length], f = x.fuerza;
    s.push({ tipo: x.inquieta ? 'bruma' : 'colchon', inicio: Math.max(0, x.de - .25), dur: d + 1.1, vol: V * f * (x.inquieta ? 1.05 : 1), notas: ac.map(hz) });
    s.push({ tipo: 'nota', inicio: x.de, dur: .5, vol: V * f * 1.3, hz: hz(ac[0]), caida: 1.1 });
    if (!x.inquieta) { const p = 60 / m.tempo / 2, orden = [1, 2, 3, 2, 4, 3, 2, 3]; for (let k = 0, t = x.de + .05; t < x.a - .1; k++, t += p) { const n = ac[orden[k % 8] % ac.length] + 12 + (orden[k % 8] >= ac.length ? 12 : 0), v = V * f * (.42 + .16 * azar()); for (const [r, g] of [[0, 1], [p * 1.5, .42], [p * 3, .2]]) s.push({ tipo: 'nota', inicio: t + r, dur: .4, vol: v * g, hz: hz(n), caida: 2.6 }); } }
    else for (let t = x.de + 1.2 + azar(); t < x.a - .5; t += 2.4 + azar() * 1.4) { const n = ac[1 + Math.floor(azar() * (ac.length - 1))] + 24 + (azar() < .4 ? 1 : 0); for (const [r, g] of [[0, 1], [.42, .5], [.84, .25], [1.26, .12]]) s.push({ tipo: 'nota', inicio: t + r, dur: .4, vol: V * f * .30 * g, hz: hz(n), caida: 1.8 }); }
    if (x.final) { for (let t = x.final - 4.2, k = 0; t < x.final - .25; k++, t += Math.max(.52, .95 - k * .1)) if (t >= x.de) s.push({ tipo: 'latido', inicio: t, dur: .6, vol: V * (1.1 + k * .22) }); if (x.final < x.a && x.final >= x.de) s.push({ tipo: 'subida', inicio: x.final - 2.6, dur: 2.55, vol: V * 1.5 }); }
  }
  return s;
}

// Dónde empieza cada parte de la música y dónde calla, contado en planos: { partes: [{ desde, t, modo }], calla: [{ desde, t, hasta, hasta_t }] }.
export function tramosDe(m = {}, planos) {
  const ini = {}; let t = 0; for (const q of planos) { ini[q.id] = t; t += q.duracion; } const en = (id, x = 0) => { if (!(id in ini)) throw new Error(`La música nombra el plano "${id}", que no existe.`); return ini[id] + x; };
  const p = (m.partes ?? [{ desde: planos[0].id, modo: 'epica' }]).map(x => ({ ...x, de: en(x.desde, x.t) })).sort((a, b) => a.de - b.de);
  return { partes: p.map((x, i) => ({ ...x, a: p[i + 1]?.de ?? t })), calla: (m.calla ?? []).map(x => [en(x.desde, x.t), en(x.hasta ?? x.desde, x.hasta_t)]) };
}
// Música épica y cómica: pizzicato y tuba para el humor; cuerdas, timbales y metales para la batalla. Cada parte empieza en su corte y el silencio corta en seco.
export function musicaEpica(m, partes, semilla, calla = []) {
  let z = (semilla * 7919) >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hz = n => 440 * 2 ** ((n - 69) / 12), s = [], V = m.volumen, c = 60 / m.tempo / 2; // c: una corchea
  // Tema del pollito, en corcheas: [cuándo, nota, cuánto]. El mismo en broma (mayor) y en épico (menor).
  const TEMA = [[[0, 0, 2], [3, 0, 1], [4, 7, 3], [7, 5, 1]], [[0, 3, 2], [2, 2, 2], [4, 0, 3], [7, 2, 1]], [[0, 3, 2], [3, 3, 1], [4, 10, 3], [7, 8, 1]], [[0, 7, 3], [3, 5, 1], [4, 7, 4]]], MAYOR = { 0: 0, 2: 2, 3: 4, 5: 5, 7: 7, 8: 9, 10: 12 };
  const EPICA = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], COMICA = [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]];
  for (const x of partes) {
    const f = (x.fuerza ?? 1) * V, fin = x.a, mas = (tipo, t, dur, vol, nota, extra) => { if (t < fin - .03 && t >= 0 && !calla.some(([a, b]) => t >= a - .02 && t < b - .02)) { const corta = Math.min(fin + .25, ...calla.filter(([a]) => a > t).map(([a]) => a)); s.push({ tipo, inicio: t, dur, vol, hz: nota == null ? undefined : hz(nota), corta, ...extra }); } };
    const R = 50, n = Math.ceil((fin - x.de) / (8 * c)); // re menor / re mayor
    if (x.modo === 'epica') { mas('platillo', x.de, 1.6, f * 1.1); mas('timbal', x.de, .9, f * 2.6, R - 12); }
    if (x.modo === 'final') { [0, 1, 2, 3].forEach(k => mas('nota', x.de + k * c, .4, f * 1.2, R + 12 + [0, 4, 7, 12][k], { caida: 6 })); }
    for (let b = 0; b < n; b++) { const t0 = x.de + b * 8 * c, i = b % 4;
      if (x.modo === 'epica') { const a = EPICA[i]; for (let k = 0; k < 16; k++) mas('cuerda', t0 + k * c / 2, c * .62, f * (k % 4 ? .62 : 1), R + 12 + [a[0], a[0], a[2], a[0], a[1], a[0], a[2], a[1]][k % 8]); for (const k of [0, 3, 4, 6]) mas('timbal', t0 + k * c, .7, f * (k ? 1.4 : 2.1), R - 12 + a[0] + (a[0] < 0 ? 12 : 0)); for (const k of [2, 6, 7]) mas('caja', t0 + k * c, .25, f * .7); for (const v of a) mas('metal', t0, 7.4 * c, f * .42, R + v); for (const [k, v, d] of TEMA[i]) for (const o of [12, 24]) mas('metal', t0 + k * c, d * c * .92, f * (o === 12 ? .95 : .5), R + v + o); }
      else if (x.modo === 'tension') { for (let k = 0; k < 16; k++) mas('cuerda', t0 + k * c / 2, c * .5, f * (.42 + .40 * Math.min(1, (t0 + k * c / 2 - x.de) / 3)), R + (k % 8 === 6 ? 1 : k % 4 === 0 ? 0 : k % 8 === 3 ? 7 : 0) + 12); for (const k of [0, 4]) mas('timbal', t0 + k * c, .7, f * 1.3, R - 12); [[0, 0], [4, 3], [6, 2]].forEach(([k, v]) => mas('nota', t0 + k * c, .4, f * .9, R + 24 + v + (b % 2 ? 1 : 0), { caida: 8 })); }
      else if (x.modo !== 'final' || b > 0) { const a = COMICA[i], j = v => MAYOR[v] ?? v; for (const k of [0, 4]) mas('metal', t0 + k * c, c * .55, f * .85, R - 12 + a[k ? 2 : 0] + (a[k ? 2 : 0] < 0 ? 12 : 0)); for (const k of [2, 6]) for (const v of a.slice(1)) mas('nota', t0 + k * c, .3, f * .62, R + 12 + v, { caida: 13 }); for (const [k, v] of TEMA[i]) { mas('nota', t0 + k * c + (azar() - .5) * .01, .4, f * 1.35, R + 24 + j(v), { caida: 8 }); mas('nota', t0 + k * c, .4, f * .5, R + 36 + j(v), { caida: 14 }); } if (b % 2) mas('nota', t0 + 7.5 * c, .3, f * .8, R + 24 + 11, { caida: 14 }); }
    }
    if (x.modo === 'final') { const t = fin - .62; for (const v of [0, 12, 16, 19, 24]) mas('nota', t, .5, f * 1.3, R + v, { caida: 3.2 }); mas('timbal', t, .8, f * 1.8, R - 12); }
  }
  return s;
}
