#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import { ErrorEstudio, duracionDe, ejecutar, leerJSON } from './motor/util.mjs';
import { contarCaracteres, generarVoz, quitarEtiquetas, rutaVoz, sinEtiquetas, tiemposEstimados } from './motor/voz.mjs';
import { ajustar, ass, srt, trocear } from './motor/subtitulos.mjs';
import { renderizar } from './motor/render.mjs';
import { comprobar, mezclar, montar } from './motor/montaje.mjs';
const RAIZ = import.meta.dirname;

export function validar(p) {
  const ajv = new Ajv({ allErrors: true }), ok = ajv.compile(leerJSON(path.join(RAIZ, 'esquemas/proyecto.schema.json')));
  const e = ok(p) ? [] : ok.errors.map(x => `${x.instancePath || 'proyecto'}: ${x.message}`);
  if (!e.length) {
    if (new Set(p.planos.map(x => x.id)).size !== p.planos.length) e.push('Hay planos con el mismo id.');
    for (const q of p.planos) {
      for (const d of q.dialogos ?? []) if (!p.personajes[d.personaje]) e.push(`${q.id}: el personaje "${d.personaje}" no existe.`);
      for (const d of q.dialogos ?? []) {
        if (/[\[\]]/.test(d.texto.replace(/\[[^\[\]]+\]/g, ''))) e.push(`${q.id}: hay un corchete sin cerrar o una etiqueta vacía en "${d.texto}".`);
        else if (!quitarEtiquetas(d.texto)) e.push(`${q.id}: un diálogo solo tiene etiquetas, sin texto.`);
        else if (!d.texto.trim().startsWith('[')) e.push(`${q.id}: falta la interpretación al principio de "${d.texto}" (por ejemplo "[low voice, serious warning] ...").`);
      }
      for (const a of q.acciones ?? []) if (a.fin <= a.inicio) e.push(`${q.id}: una acción termina antes de empezar.`);
    }
  }
  if (e.length) throw new ErrorEstudio('El proyecto tiene errores:\n- ' + e.join('\n- '));
  return p;
}

export async function crear(nombre, op = {}) {
  if (!/^[a-z0-9-]+$/.test(nombre ?? '')) throw new ErrorEstudio('Indica el nombre de un proyecto de la carpeta proyectos/.');
  const dir = path.join(RAIZ, 'proyectos', nombre), f = path.join(dir, 'proyecto.json');
  if (!fs.existsSync(f)) throw new ErrorEstudio(`No existe proyectos/${nombre}/proyecto.json`);
  const p = validar(leerJSON(f)), cfg = leerJSON(path.join(RAIZ, 'config/config.json')), tam = cfg.formato[p.formato], fps = cfg.fps, di = op.aviso ?? console.log;
  for (const x of Object.values(p.personajes)) x.voz ??= cfg.voz.voz_por_defecto;
  const lineas = p.planos.flatMap(q => q.dialogos ?? []), audioDir = path.join(dir, 'audio');
  if (!op.sinVoz) {
    if (!/^eleven_v[34]/.test(cfg.voz.modelo) && lineas.some(l => l.texto.includes('['))) throw new ErrorEstudio(`El modelo ${cfg.voz.modelo} leería en alto las etiquetas entre corchetes. Usa eleven_v4.`);
    const n = contarCaracteres(lineas.filter(l => !fs.existsSync(rutaVoz(audioDir, l, p.personajes[l.personaje].voz, cfg.voz).mp3)));
    di(`Voz: ${contarCaracteres(lineas)} caracteres en total, ${n} por generar.`);
    if (contarCaracteres(lineas) > cfg.voz.limite_caracteres && !op.autorizoCaracteres) throw new ErrorEstudio(`El vídeo supera ${cfg.voz.limite_caracteres} caracteres. Hace falta permiso: --autorizo-caracteres`);
  }
  // Las voces mandan: si una frase dura más que su plano, el plano se alarga.
  let t0 = 0; const planos = [], voces = [], subs = [];
  for (const q of p.planos) {
    let dur = q.duracion;
    for (const d of q.dialogos ?? []) {
      const pj = p.personajes[d.personaje], v = op.sinVoz ? { tiempos: tiemposEstimados(d.texto) } : generarVoz(audioDir, d, pj.voz, cfg.voz, di);
      const largo = v.mp3 ? duracionDe(v.mp3) : v.tiempos.fin.at(-1);
      dur = Math.max(dur, d.inicio + largo + .4);
      if (v.mp3) voces.push({ mp3: v.mp3, inicio: t0 + d.inicio });
      for (const s of trocear(sinEtiquetas(v.tiempos), cfg.subtitulos.max_letras_linea)) subs.push({ ...s, inicio: s.inicio + t0 + d.inicio, fin: s.fin + t0 + d.inicio, color: pj.color });
    }
    dur = Math.ceil(dur * fps - 1e-6) / fps; planos.push({ ...q, duracion: dur }); t0 += dur;
  }
  const listos = ajustar(subs.sort((a, b) => a.inicio - b.inicio), t0), tmp = path.join(dir, '.temporal'), sal = path.join(dir, 'salida');
  fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(sal, { recursive: true });
  const r = await renderizar({ planos, tam, fps, semilla: p.semilla, cache: path.join(RAIZ, '.cache/planos'), aviso: di });
  di(`Imagen: ${r.hechos} trozos nuevos, ${r.reutilizados} reutilizados.`);
  const base = path.join(sal, op.sinVoz ? `${nombre}-borrador-sin-voz` : nombre), ruta = path.join(tmp, 'subtitulos.ass');
  fs.writeFileSync(ruta, ass(listos, tam, cfg.subtitulos)); fs.writeFileSync(base + '.srt', srt(listos, cfg.subtitulos.max_letras_linea));
  montar({ trozos: r.trozos, audio: mezclar({ voces, dur: t0, semilla: p.semilla, vol: cfg.volumen, dir: tmp }), ass: ruta, dir: tmp, salida: base + '.mp4', dur: t0, titulo: p.titulo });
  ejecutar('ffmpeg', ['-v', 'error', '-y', '-ss', String(listos.length ? (listos[0].inicio + listos[0].fin) / 2 : t0 / 2), '-i', base + '.mp4', '-frames:v', '1', '-update', '1', base + '-portada.png']);
  if (p.publicacion) fs.writeFileSync(base + '-publicacion.txt', p.publicacion + '\n');
  const control = comprobar(base + '.mp4', { tam, fps, dur: t0, conVoz: voces.length > 0, vol: cfg.volumen });
  for (const c of control) di(`${c.bien ? 'BIEN ' : 'FALLO'} ${c.prueba}: ${c.dato}`);
  if (control.some(c => !c.bien)) throw new ErrorEstudio('El vídeo no pasa el control de calidad.');
  if (op.sinVoz) di('AVISO: borrador SIN VOZ. Los tiempos de los subtítulos son estimados.');
  di(`Listo: ${path.relative(RAIZ, base)}.mp4`);
  return { mp4: base + '.mp4', subs: listos, ...r };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === path.join(RAIZ, 'estudio.mjs')) {
  const [orden, nombre, ...x] = process.argv.slice(2);
  try {
    const raras = x.filter(o => !['--sin-voz', '--autorizo-caracteres'].includes(o));
    if (raras.length) throw new ErrorEstudio(`No conozco la opción ${raras.join(' ')}`);
    const op = { sinVoz: x.includes('--sin-voz'), autorizoCaracteres: x.includes('--autorizo-caracteres') };
    if (orden !== 'crear') throw new ErrorEstudio('Uso: node estudio.mjs crear <proyecto> [--sin-voz] [--autorizo-caracteres]');
    await crear(nombre, op);
  } catch (e) { if (!(e instanceof ErrorEstudio)) throw e; console.error('ERROR: ' + e.message); process.exit(1); }
}
