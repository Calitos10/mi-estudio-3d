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
// tramos: [{ de, a, fuerza, inquieta, final, calla }] en segundos. "calla": la música se corta en seco al empezar ese tramo y no suena en él.
export function musicaEspacial(m, tramos, semilla) {
  let z = (semilla * 7919) >>> 0; const azar = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hz = n => 440 * 2 ** ((n - 69) / 12), s = [], V = m.volumen, partes = tramos.flatMap(x => { const n = Math.max(1, Math.round((x.a - x.de) / (x.inquieta ? 5 : 4.4))), d = (x.a - x.de) / n; return Array.from({ length: n }, (_, i) => ({ ...x, de: x.de + i * d, a: x.de + (i + 1) * d })); });
  const mudos = tramos.filter(x => x.calla), juntas = []; for (const x of partes) { if (x.calla) continue; const u = juntas.at(-1); if (u && !u.inquieta && !x.inquieta && u.a - u.de < 1.6) { u.a = x.a; u.fuerza = Math.max(u.fuerza, x.fuerza); } else juntas.push({ ...x }); }
  const luz = m.acordes, sombra = m.sombras; let i = 0, j = 0;
  // "marcha": cuerdas graves en corcheas, timbales y una llamada de trompa. El compás corre igual por debajo de todos los planos; "fuerza" decide cuánto empuja.
  const C = 60 / m.tempo / 2, marcha = (x, ac) => {
    if (x.inquieta) return; const f = x.fuerza, h = x.llamada ?? f >= 1;
    for (let k = Math.ceil((x.de - .02) / C); k * C < x.a - .05; k++) { const t = k * C, e = k % 8, v = V * f * ([1.5, .8, .9, 1.2, .8, .9, 1.3, .9][e]) * (.92 + .16 * azar());
      s.push({ tipo: 'cuerda', inicio: t, dur: C * .8, vol: v, hz: hz(ac[0] + (e === 3 || e === 6 ? 12 : e === 7 ? 7 : 0)) });
      if (e === 0 || e === 3 || (e === 6 && f >= 1)) s.push({ tipo: 'timbal', inicio: t, dur: 1, vol: V * f * (e ? 1.1 : 1.9), hz: hz(ac[0] + (ac[0] < 36 ? 12 : 0)) });
      if (e % 2 === 0) s.push({ tipo: 'nota', inicio: t, dur: .4, vol: V * f * .34, hz: hz(ac[1 + (k / 2) % 4] + 12), caida: 3 }); }
    if (h) { let t = Math.ceil((x.de - .02) / C) * C; for (const [n, c] of [[2, 1.5], [3, .5], [4, 2], [3, 1], [4, 3]]) { const l = Math.min(c * 2 * C, x.a - t - .1); if (l < .2) break; s.push({ tipo: 'trompa', inicio: t, dur: l * .9, vol: V * f * 1.0, hz: hz(ac[n]) }); t += c * 2 * C; } }
  };
  for (const x of juntas) {
    const d = x.a - x.de, ac = x.inquieta ? sombra[j++ % sombra.length] : luz[i++ % luz.length], f = x.fuerza;
    s.push({ tipo: x.inquieta ? 'bruma' : 'colchon', inicio: Math.max(0, x.de - .25), dur: d + 1.1, vol: V * f * (x.inquieta ? 1.05 : 1), notas: ac.map(hz) });
    s.push({ tipo: 'nota', inicio: x.de, dur: .5, vol: V * f * 1.3, hz: hz(ac[0]), caida: 1.1 });
    if (m.marcha) marcha(x, ac, d);
    else if (!x.inquieta) { const p = 60 / m.tempo / 2, orden = [1, 2, 3, 2, 4, 3, 2, 3]; for (let k = 0, t = x.de + .05; t < x.a - .1; k++, t += p) { const n = ac[orden[k % 8] % ac.length] + 12 + (orden[k % 8] >= ac.length ? 12 : 0), v = V * f * (.42 + .16 * azar()); for (const [r, g] of [[0, 1], [p * 1.5, .42], [p * 3, .2]]) s.push({ tipo: 'nota', inicio: t + r, dur: .4, vol: v * g, hz: hz(n), caida: 2.6 }); } }
    if (x.inquieta) for (let t = x.de + 1.2 + azar(); t < x.a - .5; t += 2.4 + azar() * 1.4) { const n = ac[1 + Math.floor(azar() * (ac.length - 1))] + 24 + (azar() < .4 ? 1 : 0); for (const [r, g] of [[0, 1], [.42, .5], [.84, .25], [1.26, .12]]) s.push({ tipo: 'nota', inicio: t + r, dur: .4, vol: V * f * .30 * g, hz: hz(n), caida: 1.8 }); }
    if (x.final) { for (let t = x.final - 4.2, k = 0; t < x.final - .25; k++, t += Math.max(.52, .95 - k * .1)) if (t >= x.de) s.push({ tipo: 'latido', inicio: t, dur: .6, vol: V * (1.1 + k * .22) }); if (x.final < x.a && x.final >= x.de) s.push({ tipo: 'subida', inicio: x.final - 2.6, dur: 2.55, vol: V * 1.5 }); }
  }
  for (const x of s) { const c = mudos.find(q => x.inicio < q.a); if (c) if (x.inicio < c.de) x.corta = c.de; else if (x.tipo === 'nota') x.dur = 0; else x.inicio = c.a; } // un eco que cae dentro del silencio no suena
  return s.filter(x => x.dur > 0);
}
