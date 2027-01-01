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
const POR = { interfono: INTERFONO, movil: 'highpass=f=330,highpass=f=330,lowpass=f=3800,acompressor=threshold=.05:ratio=4:makeup=3,volume=1.1,', pasillo: 'highpass=f=140,lowpass=f=4200,aecho=.85:.75:37|61|97|143:.34|.27|.20|.13,volume=1.7,' };
// Ambiente hecho por código (ruido grave y zumbido); baja solo cuando hay voz.
export function mezclar({ voces, efectos, dur, semilla, vol, dir, fondo = 'tenso', calla = [], bucle, cine }) {
  const bruto = path.join(dir, 'mezcla.wav'), sal = path.join(dir, 'audio.wav');
  const ent = ['-f', 'lavfi', '-i', `anoisesrc=color=brown:seed=${semilla}:r=48000:a=0.5:d=${dur}`, '-f', 'lavfi', '-i', `sine=f=55:r=48000:d=${dur}`];
  voces.forEach(v => ent.push('-i', v.mp3)); if (efectos) ent.push('-i', efectos);
  let f = `[0]lowpass=f=320,volume=${fondo === 'claro' ? .07 : .35}[r];[1]tremolo=f=0.2:d=0.6,volume=${fondo === 'claro' ? 0 : .5}[z];[r][z]amix=2:normalize=0${bucle ? '' : `,afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, dur - .5)}:d=0.5`}${calla.map(([a, b]) => `,volume=0:enable='between(t,${a.toFixed(3)},${b.toFixed(3)})'`).join('')},aformat=channel_layouts=stereo[amb]`;
  if (efectos) f += `;[${voces.length + 2}]aformat=channel_layouts=stereo[ef]`;
  if (cine && efectos) { // música y efectos en estéreo: se apartan un poco cuando habla la voz, y no hay ruido de fondo
    const e = voces.length; f = `[${e + 2}]aformat=channel_layouts=stereo,highpass=f=28[ef]`;
    if (e) f += ';' + voces.map((v, i) => `[${i + 2}]aresample=48000,highpass=f=70,acompressor=threshold=.10:ratio=2.6:attack=6:release=120:makeup=1.7,equalizer=f=3200:t=q:w=1.1:g=2.2,aformat=channel_layouts=mono,pan=stereo|c0=c0|c1=c0,atrim=start=${Math.max(0, -v.inicio).toFixed(4)},asetpts=PTS-STARTPTS,adelay=${Math.round(Math.max(0, v.inicio) * 1000)}:all=1[v${i}]`).join(';') + `;${voces.map((_, i) => `[v${i}]`).join('')}amix=${e}:normalize=0,apad=whole_dur=${dur},volume=1.25,asplit[va][vb];[ef][va]sidechaincompress=threshold=0.030:ratio=3.2:attack=25:release=260[eb];[eb][vb]amix=2:normalize=0[m]`; else f += ';[ef]anull[m]';
  } else if (voces.length) {
    f += ';' + voces.map((v, i) => `[${i + 2}]aresample=48000,${POR[v.por] ?? ''}aformat=channel_layouts=stereo,adelay=${Math.round(v.inicio * 1000)}:all=1[v${i}]`).join(';');
    f += `;${voces.map((_, i) => `[v${i}]`).join('')}amix=${voces.length}:normalize=0,apad=whole_dur=${dur},asplit[va][vb];[amb][va]sidechaincompress=threshold=0.02:ratio=8:attack=40:release=400[ab];[ab][vb]${efectos ? '[ef]amix=3' : 'amix=2'}:normalize=0[m]`;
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
