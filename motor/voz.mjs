// Voces de ElevenLabs. La clave llega de un secreto de red del entorno (la añade el proxy)
// o de ELEVENLABS_API_KEY. Nunca se escribe en archivos, mensajes ni argumentos.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ErrorEstudio, huella, leerJSON } from './util.mjs';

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

export function generarVoz(carpeta, linea, voz, cfg) {
  const r = rutaVoz(carpeta, linea, voz, cfg);
  if (fs.existsSync(r.mp3) && fs.existsSync(r.json)) return { ...r, tiempos: leerJSON(r.json), nuevo: false };
  const cuerpo = { text: linea.texto, model_id: cfg.modelo, voice_settings: cfg.ajustes, seed: cfg.semilla };
  const url = `${cfg.url ?? "https://api.elevenlabs.io"}/v1/text-to-speech/${voz}/with-timestamps?output_format=${cfg.formato}`;
  const clave = process.env.ELEVENLABS_API_KEY;
  // Todo entra por la entrada estándar: así la clave no aparece en la lista de procesos.
  const conf = [`url = ${JSON.stringify(url)}`, 'silent', 'max-time = 120', 'header = "Content-Type: application/json"',
    clave ? `header = ${JSON.stringify('xi-api-key: ' + clave)}` : '', `data-raw = ${JSON.stringify(JSON.stringify(cuerpo))}`,
    'write-out = "\\n%{http_code}"'].filter(Boolean).join('\n');
  const p = spawnSync('curl', ['-K', '-'], { input: conf, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (p.error) throw new ErrorEstudio(`No se puede ejecutar curl: ${p.error.message}`);
  const corte = p.stdout.lastIndexOf('\n'), estado = p.stdout.slice(corte + 1).trim(), texto = p.stdout.slice(0, corte);
  if (estado !== '200') throw new ErrorEstudio(explicar(estado, texto));
  const d = JSON.parse(texto);
  if (!d.audio_base64 || !d.alignment) throw new ErrorEstudio('ElevenLabs ha respondido sin audio o sin tiempos.');
  fs.mkdirSync(carpeta, { recursive: true });
  const tiempos = { texto: linea.texto, letras: d.alignment.characters, inicio: d.alignment.character_start_times_seconds, fin: d.alignment.character_end_times_seconds };
  fs.writeFileSync(r.mp3, Buffer.from(d.audio_base64, 'base64'));
  fs.writeFileSync(r.json, JSON.stringify(tiempos));
  return { ...r, tiempos, nuevo: true };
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
