import fs from 'node:fs';
import path from 'node:path';
import { ejecutar } from './util.mjs';
const FUENTES = path.resolve(import.meta.dirname, 'fuentes');
const esc = s => s.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");

export function medir(f) {
  const t = ejecutar('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-']).stderr;
  const j = JSON.parse(t.slice(t.lastIndexOf('{'), t.lastIndexOf('}') + 1));
  return { lufs: Number(j.input_i), pico: Number(j.input_tp) };
}
// Altavoz pequeño: sin graves ni agudos, comprimido y algo saturado.
const INTERFONO = 'highpass=f=420,highpass=f=420,lowpass=f=3000,lowpass=f=3000,acompressor=threshold=.08:ratio=5:makeup=2.5,asoftclip=type=tanh,volume=1.25,';
// Altavoz de un móvil: más claro que el interfono. Pasillo: la voz llega de lejos, apagada y con eco.
const POR = { interfono: INTERFONO, movil: 'highpass=f=330,highpass=f=330,lowpass=f=3800,acompressor=threshold=.05:ratio=4:makeup=3,volume=1.1,', pasillo: 'highpass=f=140,lowpass=f=4200,aecho=.85:.75:37|61|97|143:.34|.27|.20|.13,volume=1.7,',
  // Desde dentro de una caja de madera: sin agudos, con la resonancia de las tablas y un rebote muy corto.
  madera: 'highpass=f=110,equalizer=f=240:t=q:w=1.2:g=5,equalizer=f=900:t=q:w=1:g=3,lowpass=f=1500,lowpass=f=2600,aecho=.9:.7:9|17|29:.35|.25|.15,volume=1.35,' };
// Muchas voces a partir de una: cada copia, con otro tono, otro paso, otro momento y otro lado, y el eco de la sala.
const COPIAS = [[1, 1, 0, .5], [.94, .97, 5.3, .35], [1.07, 1.03, 9.1, .68], [.89, 1.02, 13.6, .22], [1.12, .98, 2.7, .8], [.97, 1.05, 7.4, .6], [1.03, .95, 15.2, .4], [.85, 1, 11.3, .5]];
export function hacerCoro(q, i, dir) {
  const sal = path.join(dir, `pista-${i}.wav`), c = COPIAS.slice(0, q.coro), f = c.map(([tono, paso, ds, lado], k) => `[0:a]aresample=48000,aformat=channel_layouts=mono,asetrate=${Math.round(48000 * tono)},aresample=48000,atempo=${(paso / tono).toFixed(4)},atrim=start=${ds},asetpts=PTS-STARTPTS,pan=stereo|c0=${(1 - lado).toFixed(2)}*c0|c1=${lado.toFixed(2)}*c0[c${k}]`).join(';'), fin = q.funde || .012;
  const bruto = sal + '.tmp.wav'; ejecutar('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '-1', '-t', String(q.dur * 1.3 + 30), '-i', q.archivo, '-filter_complex', `${f};${c.map((_, k) => `[c${k}]`).join('')}amix=${c.length}:normalize=0,highpass=f=150,lowpass=f=${c.length > 1 ? 2400 : 1900},aecho=.8:.6:43|71|113:.28|.2|.13,atrim=end=${q.dur}[s]`, '-map', '[s]', '-c:a', 'pcm_f32le', bruto]);
  ejecutar('ffmpeg', ['-v', 'error', '-y', '-i', bruto, '-af', `volume=${(-20 - medir(bruto).lufs).toFixed(2)}dB,afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, q.dur - fin)}:d=${fin}`, '-c:a', 'pcm_f32le', sal]); fs.rmSync(bruto); return sal; // todas las pistas salen a -20 LUFS: "volumen" decide
}
// "agacha": la música y los efectos bajan cuando hay voz, y las frases se acercan al mismo volumen.
// Ambiente hecho por código (ruido grave y zumbido); baja solo cuando hay voz.
export function mezclar({ voces, efectos, dur, semilla, vol, dir, fondo = 'tenso', calla = [], bucle, agacha, pistas = [] }) {
  const bruto = path.join(dir, 'mezcla.wav'), sal = path.join(dir, 'audio.wav');
  const ent = ['-f', 'lavfi', '-i', `anoisesrc=color=brown:seed=${semilla}:r=48000:a=0.5:d=${dur}`, '-f', 'lavfi', '-i', `sine=f=55:r=48000:d=${dur}`];
  voces.forEach(v => ent.push('-i', v.mp3)); if (efectos) ent.push('-i', efectos); else pistas = []; pistas.forEach((q, i) => ent.push('-i', hacerCoro(q, i, dir)));
  let f = `[0]lowpass=f=320,volume=${{ claro: .07, quieto: .05 }[fondo] ?? .35}[r];[1]tremolo=f=0.2:d=0.6,volume=${['claro', 'quieto'].includes(fondo) ? 0 : .5}[z];[r][z]amix=2:normalize=0${bucle ? '' : `,afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, dur - .5)}:d=0.5`}${calla.map(([a, b]) => `,volume=0:enable='between(t,${a.toFixed(3)},${b.toFixed(3)})'`).join('')},aformat=channel_layouts=stereo[amb]`;
  if (efectos) f += `;[${voces.length + 2}]aformat=channel_layouts=stereo${pistas.length ? `[ef0];${pistas.map((q, i) => `[${voces.length + 3 + i}]adelay=${Math.round(q.inicio * 1000)}:all=1,volume=${q.vol}[pi${i}]`).join(';')};[ef0]${pistas.map((_, i) => `[pi${i}]`).join('')}amix=${pistas.length + 1}:normalize=0[ef]` : '[ef]'}`;
  if (voces.length) {
    f += ';' + voces.map((v, i) => `[${i + 2}]aresample=48000,${agacha ? `volume=${(.7 * (-23 - medir(v.mp3).lufs)).toFixed(1)}dB,` : ''}${POR[v.por] ?? ''}aformat=channel_layouts=stereo,adelay=${Math.round(v.inicio * 1000)}:all=1[v${i}]`).join(';');
    f += `;${voces.map((_, i) => `[v${i}]`).join('')}amix=${voces.length}:normalize=0,apad=whole_dur=${dur},${agacha && efectos ? 'asplit=3[va][vb][vc];[ef][vc]sidechaincompress=threshold=0.03:ratio=2.6:attack=30:release=350[ef2]' : 'asplit[va][vb]'};[amb][va]sidechaincompress=threshold=0.02:ratio=8:attack=40:release=400[ab];[ab][vb]${efectos ? `${agacha ? '[ef2]' : '[ef]'}amix=3` : 'amix=2'}:normalize=0[m]`;
  } else f += efectos ? ';[amb][ef]amix=2:normalize=0[m]' : ';[amb]anull[m]';
  ejecutar('ffmpeg', ['-v', 'error', '-y', ...ent, '-filter_complex', f, '-map', '[m]', '-t', String(dur), '-ar', '48000', '-c:a', 'pcm_f32le', bruto]);
  // Con voz se lleva al volumen objetivo; sin voz el ambiente queda bajo.
  const g = (voces.length ? vol.objetivo_lufs : -30) - medir(bruto).lufs, prueba = path.join(dir, 'prueba.m4a');
  // Comprimir a AAC puede subir los picos: se mide ya comprimido y, si se pasa, se baja el límite.
  for (let lim = vol.pico_max_dbtp - .7, i = 0; i < 4; i++) {
    ejecutar('ffmpeg', ['-v', 'error', '-y', '-i', bruto, '-af', `volume=${g.toFixed(2)}dB,aresample=192000,alimiter=limit=${(10 ** (lim / 20)).toFixed(4)}:level=0,aresample=48000`, '-c:a', 'pcm_s24le', sal]);
    ejecutar('ffmpeg', ['-v', 'error', '-y', '-i', sal, '-c:a', 'aac', '-b:a', '192k', prueba]); const pasa = medir(prueba).pico - vol.pico_max_dbtp; if (pasa <= 0) break; lim -= pasa + .1;
  }
  return sal;
}
export function montar({ trozos, audio, ass, dir, salida, dur, titulo }) {
  const lista = path.join(dir, 'lista.txt');
  fs.writeFileSync(lista, trozos.map(f => `file '${f.replace(/'/g, "'\\''")}'\n`).join(''));
  ejecutar('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-i', audio, '-map', '0:v', '-map', '1:a', '-vf', `subtitles=filename='${esc(ass)}':fontsdir='${esc(FUENTES)}'`, '-t', String(dur),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-threads', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '192k', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact', '-metadata', `title=${titulo}`, '-movflags', '+faststart', salida]);
}
export function comprobar(f, { tam, fps, dur, conVoz, vol }) {
  const i = JSON.parse(ejecutar('ffprobe', ['-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', f]).stdout);
  const v = i.streams.find(x => x.codec_type === 'video'), a = i.streams.find(x => x.codec_type === 'audio'), m = medir(f), q = [];
  const ok = (n, c, d) => q.push({ prueba: n, bien: !!c, dato: d });
  ok('Tamaño', v.width === tam[0] && v.height === tam[1], `${v.width}x${v.height}`);
  ok('Fotogramas', +v.nb_read_packets === Math.round(dur * fps) && v.r_frame_rate === `${fps}/1`, `${v.nb_read_packets} a ${v.r_frame_rate}`);
  ok('Formatos', v.codec_name === 'h264' && a?.codec_name === 'aac', `${v.codec_name} y ${a?.codec_name}`);
  ok('Duración', Math.abs(+i.format.duration - dur) < .08, `${(+i.format.duration).toFixed(2)} s`);
  ok('Sin saturar', m.pico <= vol.pico_max_dbtp + .1, `pico ${m.pico} dBTP`);
  if (conVoz) ok('Volumen', Math.abs(m.lufs - vol.objetivo_lufs) <= 1.5, `${m.lufs} LUFS`);
  return q;
}
