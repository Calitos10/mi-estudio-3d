// Voz en off colocada en segundos del vídeo entero (puede cruzar cortes): acorta pausas, ajusta el ritmo y dice cuándo suena cada palabra.
import fs from 'node:fs';
import path from 'node:path';
import { duracionDe, ejecutar, huella } from './util.mjs';
import { normalizar, quitarEtiquetas } from './voz.mjs';
// Une las palabras del guion con los tiempos oídos en la grabación.
export function palabrasDe(texto, oidas) {
  const guion = quitarEtiquetas(texto).split(' ').filter(w => normalizar(w)), trozos = oidas.flatMap(w => { const n = normalizar(w.texto).split(' ').filter(Boolean); return n.map((x, i) => ({ texto: x, inicio: w.inicio + (w.fin - w.inicio) * i / n.length, fin: w.inicio + (w.fin - w.inicio) * (i + 1) / n.length })); }); let k = 0;
  return guion.map(w => { const n = normalizar(w).split(' ').length, a = trozos[k], b = trozos[k + n - 1]; k += n; if (!a || !b) throw new Error(`La palabra "${w}" no aparece en la grabación.`); return { texto: w, inicio: a.inicio, fin: b.fin }; });
}
// Qué tramos de la grabación se conservan para que ninguna pausa pase de "pausa" segundos.
export function tramos(palabras, largo, { pausa = Infinity, antes = .05, cola = .30 } = {}) {
  const r = [{ de: Math.max(0, palabras[0].inicio - antes), a: 0 }];
  for (let i = 1; i < palabras.length; i++) { const h = palabras[i].inicio - palabras[i - 1].fin; if (h > pausa + .04) { r.at(-1).a = palabras[i - 1].fin + pausa * .62; r.push({ de: palabras[i].inicio - pausa * .38, a: 0 }); } }
  r.at(-1).a = Math.min(largo, palabras.at(-1).fin + cola); return r;
}
export function recolocar(palabras, t, ritmo, en, antes = .05) {
  let ya = 0; const m = t.map(x => { const d = { ...x, sale: ya }; ya += x.a - x.de; return d; }), lugar = s => { const q = m.find(x => s <= x.a + .02) ?? m.at(-1); return (q.sale + Math.max(0, s - q.de)) / ritmo; }, base = lugar(palabras[0].inicio);
  return { dur: ya / ritmo, inicio: en - base, palabras: palabras.map(w => ({ texto: w.texto, inicio: en - base + lugar(w.inicio), fin: en - base + lugar(w.fin) })) };
}
export function prepararFrase(v, linea, carpeta) {
  const w = palabrasDe(linea.texto, v.tiempos.palabras), largo = duracionDe(v.mp3), ritmo = linea.ritmo ?? 1, t = tramos(w, largo, { pausa: linea.pausa }), r = recolocar(w, t, ritmo, linea.en), f = path.join(carpeta, `frase-${huella(path.basename(v.mp3), t, ritmo)}.wav`);
  if (!fs.existsSync(f)) ejecutar('ffmpeg', ['-v', 'error', '-y', '-i', v.mp3, '-filter_complex', `${t.length > 1 ? `[0]asplit=${t.length}${t.map((_, i) => `[i${i}]`).join('')};` : ''}${t.map((x, i) => `[${t.length > 1 ? `i${i}` : 0}]atrim=${x.de.toFixed(4)}:${x.a.toFixed(4)},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st=${Math.max(0, x.a - x.de - .03).toFixed(4)}:d=0.03[t${i}]`).join(';')};${t.map((_, i) => `[t${i}]`).join('')}concat=n=${t.length}:v=0:a=1,aresample=48000${ritmo === 1 ? '' : `,rubberband=tempo=${ritmo}:pitchq=quality:formant=preserved:transients=smooth`}[s]`, '-map', '[s]', '-c:a', 'pcm_s24le', f]);
  return { mp3: f, ...r };
}
