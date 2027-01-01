// Voces de ElevenLabs. La clave llega de un secreto de red del entorno (la añade el proxy)
// o de ELEVENLABS_API_KEY. Nunca se escribe en archivos, mensajes ni argumentos.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ejecutar, ErrorEstudio, huella, leerJSON } from './util.mjs';

export const contarCaracteres = lineas => lineas.reduce((n, l) => n + [...l.texto].length, 0);

// Etiquetas de interpretación entre corchetes, p. ej. "[susurra, con miedo] No abras.": guían la voz y no se leen ni se subtitulan.
export const quitarEtiquetas = texto => texto.replace(/\[[^\[\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
export function sinEtiquetas(t) {
  const r = { ...t, texto: quitarEtiquetas(t.texto), letras: [], inicio: [], fin: [] }; let dentro = false;
  t.letras.forEach((c, i) => {
    if (c === '[') dentro = true;
    if (!dentro) { r.letras.push(c); r.inicio.push(t.inicio[i]); r.fin.push(t.fin[i]); }
    if (c === ']') dentro = false;
  });
  return r;
}

export function rutaVoz(carpeta, linea, voz, cfg) {
  const id = huella(linea.texto, voz, cfg.modelo, cfg.ajustes, cfg.semilla, cfg.formato);
  return { mp3: path.join(carpeta, `${id}.mp3`), json: path.join(carpeta, `${id}.json`) };
}

// Lo que se dice, sin signos ni mayúsculas, para comparar la toma con el guion.
// La transcripción escribe los números en cifra ("666", "100.000") y el guion en letra: se comparan los dos en letra.
export function enLetra(n) {
  const U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidos', 'veintitres', 'veinticuatro', 'veinticinco', 'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve'], D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'], C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  const corto = k => k === 100 ? 'cien' : [C[Math.floor(k / 100)], k % 100 < 30 ? U[k % 100] : D[Math.floor(k % 100 / 10)] + (k % 10 ? ' y ' + U[k % 10] : '')].filter(Boolean).join(' '), mil = Math.floor(n / 1000);
  return n === 0 ? 'cero' : n > 999999 ? String(n) : [mil && (mil === 1 ? '' : corto(mil).replace(/uno$/, 'un') + ' ') + 'mil', corto(n % 1000)].filter(Boolean).join(' ');
}
const cifras = x => x.replace(/\d{1,3}(?:\.\d{3})+(?!\d)|\d+/g, c => enLetra(Number(c.replace(/\./g, ''))));
export const normalizar = x => cifras(quitarEtiquetas(x)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').replace(/\badonde\b/g, 'a donde').trim(); // «adónde» y «a dónde» suenan igual

// Segundo en que cortar si la toma dice la frase entera y luego repite su final tras una pausa; si no es ese caso, null.
export function colaRepetida(palabras, texto) {
  const dicho = palabras.map(w => normalizar(w.texto)), debe = normalizar(texto).split(' '), n = debe.length, k = dicho.length - n;
  if (k < 1 || k > 3 || dicho.slice(0, n).join(' ') !== debe.join(' ') || dicho.slice(n).some(w => w !== debe[n - 1])) return null;
  const a = palabras[n - 1].fin, b = palabras[n].inicio; return b - a >= .08 ? a + (b - a) * .6 : null;
}

// Todo entra por la entrada estándar: así la clave no aparece en la lista de procesos.
function pedir(url, lineas) {
  const clave = process.env.ELEVENLABS_API_KEY;
  const conf = [`url = ${JSON.stringify(url)}`, 'silent', 'max-time = 120', clave ? `header = ${JSON.stringify('xi-api-key: ' + clave)}` : '', ...lineas, 'write-out = "\\n%{http_code}"'].filter(Boolean).join('\n');
  const p = spawnSync('curl', ['-K', '-'], { input: conf, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (p.error) throw new ErrorEstudio(`No se puede ejecutar curl: ${p.error.message}`);
  const corte = p.stdout.lastIndexOf('\n'), estado = p.stdout.slice(corte + 1).trim(), texto = p.stdout.slice(0, corte);
  if (estado !== '200') throw new ErrorEstudio(explicar(estado, texto));
  return JSON.parse(texto);
}

export function generarVoz(carpeta, linea, voz, cfg, aviso = () => { }) {
  const r = rutaVoz(carpeta, linea, voz, cfg);
  if (fs.existsSync(r.mp3) && fs.existsSync(r.json)) return { ...r, tiempos: leerJSON(r.json), nuevo: false };
  const base = cfg.url ?? 'https://api.elevenlabs.io', tomas = cfg.revision ? cfg.tomas_maximas ?? 3 : 1;
  fs.mkdirSync(carpeta, { recursive: true });
  const prueba = r.mp3 + '.toma.mp3'; let oido = '', palabras;
  try {
    for (let i = 0; i < tomas; i++) {
      const cuerpo = { text: linea.texto, model_id: cfg.modelo, voice_settings: cfg.ajustes, seed: cfg.semilla + i };
      const d = pedir(`${base}/v1/text-to-speech/${voz}/with-timestamps?output_format=${cfg.formato}`, ['header = "Content-Type: application/json"', `data-raw = ${JSON.stringify(JSON.stringify(cuerpo))}`]);
      if (!d.audio_base64 || !d.alignment) throw new ErrorEstudio('ElevenLabs ha respondido sin audio o sin tiempos.');
      fs.writeFileSync(prueba, Buffer.from(d.audio_base64, 'base64')); let corte = Infinity;
      if (cfg.revision) { // eleven_v4 puede repetir o añadir palabras: se transcribe y se compara
        const oye = () => { const o = pedir(`${base}/v1/speech-to-text`, [`form-string = "model_id=${cfg.revision}"`, 'form-string = "language_code=es"', 'form-string = "tag_audio_events=false"', `form = ${JSON.stringify(`file=@"${prueba}"`)}`]); oido = o.text ?? ''; palabras = lasPalabras(o); };
        oye(); const sobra = colaRepetida(palabras, linea.texto);
        if (sobra) { // dice todo y repite el final tras una pausa: se corta en la pausa y se vuelve a transcribir
          corte = sobra; const limpia = prueba + '.mp3'; ejecutar('ffmpeg', ['-v', 'error', '-y', '-i', prueba, '-af', `atrim=end=${corte.toFixed(3)},afade=t=out:st=${Math.max(0, corte - .03).toFixed(3)}:d=0.03`, '-c:a', 'libmp3lame', '-b:a', '128k', limpia]); fs.renameSync(limpia, prueba); aviso(`Toma ${i + 1}: se quita el final repetido ("${oido}").`); oye();
        }
        if (normalizar(oido) !== normalizar(linea.texto)) { aviso(`Toma ${i + 1} descartada: se oye "${oido}".`); continue; }
        aviso(`Toma ${i + 1} correcta: se oye "${oido}".`);
      }
      const tiempos = { texto: linea.texto, letras: d.alignment.characters, inicio: d.alignment.character_start_times_seconds.map(x => Math.min(x, corte)), fin: d.alignment.character_end_times_seconds.map(x => Math.min(x, corte)), palabras };
      fs.writeFileSync(r.json, JSON.stringify(tiempos)); fs.renameSync(prueba, r.mp3);
      return { ...r, tiempos, nuevo: true };
    }
  } finally { fs.rmSync(prueba, { force: true }); }
  throw new ErrorEstudio(`Ninguna de las ${tomas} tomas dice exactamente "${quitarEtiquetas(linea.texto)}". La última: "${oido}". Cambia un poco el texto o las etiquetas.`);
}

// ¿Responde ElevenLabs y acepta la clave? Consulta la voz: no gasta caracteres.
export const hayVoz = cfg => `responde, voz "${pedir(`${cfg.url ?? 'https://api.elevenlabs.io'}/v1/voices/${cfg.voz_por_defecto}`, []).name}"`;
const lasPalabras = d => (d.words ?? []).filter(w => w.type === 'word').map(w => ({ texto: w.text, inicio: w.start, fin: w.end }));
// La misma voz algo más rápida o más lenta, sin cambiar el tono. No toca la grabación original.
export function aRitmo(v, ritmo, dir) {
  if (!ritmo || ritmo === 1) return v; const q = x => x / ritmo, t = v.tiempos, tiempos = { ...t, inicio: t.inicio.map(q), fin: t.fin.map(q), ...(t.palabras && { palabras: t.palabras.map(w => ({ ...w, inicio: q(w.inicio), fin: q(w.fin) })) }) };
  if (!v.mp3) return { ...v, tiempos }; fs.mkdirSync(dir, { recursive: true }); const wav = path.join(dir, `${path.basename(v.mp3, '.mp3')}-${ritmo}.wav`);
  if (!fs.existsSync(wav)) ejecutar('ffmpeg', ['-v', 'error', '-y', '-i', v.mp3, '-af', `atempo=${ritmo}`, '-c:a', 'pcm_s16le', wav]); return { ...v, mp3: wav, tiempos };
}
// Para grabaciones anteriores a guardar las palabras: las pide una vez y las deja junto al audio.
export function completarPalabras(r, cfg) {
  if (r.tiempos.palabras || !cfg.revision) return r.tiempos.palabras;
  r.tiempos.palabras = lasPalabras(pedir(`${cfg.url ?? 'https://api.elevenlabs.io'}/v1/speech-to-text`, [`form-string = "model_id=${cfg.revision}"`, 'form-string = "language_code=es"', 'form-string = "tag_audio_events=false"', `form = ${JSON.stringify(`file=@"${r.mp3}"`)}`]));
  fs.writeFileSync(r.json, JSON.stringify(r.tiempos)); return r.tiempos.palabras;
}

export function explicar(estado, texto = '') {
  if (estado === '000' || estado === '') return 'No hay conexión con api.elevenlabs.io: la red de este entorno la bloquea o no responde. Permite ese dominio en el entorno (ver README.md).';
  let detalle = ''; try { const d = JSON.parse(texto).detail; detalle = d?.message ?? d?.status ?? ''; } catch { }
  const por = { 401: 'ElevenLabs no acepta la clave. Revisa el secreto: encabezado xi-api-key y prefijo vacío.', 402: 'El plan de ElevenLabs no permite usar esta voz o no quedan créditos.', 404: 'ElevenLabs no encuentra esa voz.', 429: 'Demasiadas peticiones seguidas a ElevenLabs. Espera un poco.' };
  return `${por[estado] ?? `ElevenLabs ha respondido con el error ${estado}.`} ${detalle}`.trim();
}

// Solo para borradores sin voz: reparto regular de 14 letras por segundo, con pausa tras cada frase.
export function tiemposEstimados(texto) {
  const letras = [...quitarEtiquetas(texto)], inicio = [], fin = []; let t = 0;
  for (const c of letras) { inicio.push(t); t += 1 / 14; fin.push(t); if (/[.!?…]/.test(c)) t += 0.35; }
  return { texto, letras, inicio, fin };
}
