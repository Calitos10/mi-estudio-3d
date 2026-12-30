// Efectos de sonido hechos por código: pasos tras la puerta y pomo. Siempre salen iguales.
import fs from 'node:fs';
const HZ = 48000;
const azar = z => () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const recetas = {
  // Golpe grave y roce apagado: se oye a través de la madera.
  paso: r => { let b = 0; return [.38, t => { b += (r() - b) * .045; return Math.sin(2 * Math.PI * (52 * t + 1.1 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 17) * .8 + b * 1.6 * Math.exp(-t * 13); }]; },
  // Muelle que cede, con chirrido metálico, y golpe del pestillo al final.
  pomo: (r, d) => { let b = 0; return [d + .3, t => {
    b += (r() - b) * .3; const u = t / d, roce = u < 1 ? Math.sin(Math.PI * u) * (Math.sin(2 * Math.PI * (310 + 90 * u) * t + 3 * Math.sin(2 * Math.PI * 23 * t)) * .1 + b * .16) * (.6 + .4 * Math.sin(2 * Math.PI * 31 * t)) : 0;
    const g = [.02, d].reduce((s, a) => t < a ? s : s + Math.exp(-(t - a) * 60) * (Math.sin(2 * Math.PI * 1850 * (t - a)) * .16 + Math.sin(2 * Math.PI * 720 * (t - a)) * .25 + b * .4), 0); return roce + g; }]; }
};
// Qué suena y cuándo, a partir de lo que ocurre en los planos.
export function sonidosDe(plano, t0) {
  const s = [];
  for (const a of plano.acciones ?? []) if (a.sonido) s.push({ tipo: a.sonido, inicio: t0 + a.inicio, dur: a.fin - a.inicio, vol: .3 });
  for (const e of plano.efectos ?? []) if (e.tipo === 'pies') { const n = e.pasos ?? 4; for (const i of [0, 1]) for (let k = 0; k <= n; k++) { const x = (k + .625 - i * .5) / n; if (x > 0 && x <= 1) s.push({ tipo: 'paso', inicio: t0 + e.inicio + x * (e.fin - e.inicio), dur: .38, vol: .5 }); } }
  return s.sort((a, b) => a.inicio - b.inicio);
}
export function escribirSonidos(lista, dur, semilla, ruta) {
  const x = new Float32Array(Math.ceil(dur * HZ));
  lista.forEach((s, n) => { const [d, f] = recetas[s.tipo](azar(semilla * 1000 + n), s.dur), a = Math.round(s.inicio * HZ); for (let i = 0; i < d * HZ && a + i < x.length; i++) x[a + i] += f(i / HZ) * s.vol * Math.min(1, i / 60, (d * HZ - i) / 400); });
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + x.length * 4, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(HZ, 24); h.writeUInt32LE(HZ * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(x.length * 4, 40);
  fs.writeFileSync(ruta, Buffer.concat([h, Buffer.from(x.buffer)])); return ruta;
}
