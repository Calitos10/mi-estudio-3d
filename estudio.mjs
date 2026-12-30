#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import { ErrorEstudio, duracionDe, ejecutar, leerJSON } from './motor/util.mjs';
import { energia, habla } from './motor/habla.mjs';
import { completarPalabras, contarCaracteres, generarVoz, quitarEtiquetas, rutaVoz, sinEtiquetas, tiemposEstimados } from './motor/voz.mjs';
import { ajustar, ass, srt, trocear } from './motor/subtitulos.mjs';
import { muestras, renderizar } from './motor/render.mjs';
import { escribirSonidos, sonidosDe } from './motor/sonidos.mjs';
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
      for (const a of q.actores ?? []) if (!p.personajes[a.personaje]?.modelo) e.push(`${q.id}: "${a.personaje}" sale en pantalla pero no tiene "modelo".`);
      for (const o of q.objetos ?? []) if (o.claves.some((k, i) => i && k.t <= o.claves[i - 1].t)) e.push(`${q.id}: las posiciones de "${o.objeto}" no van en orden de tiempo.`);
      for (const x of q.efectos ?? []) if (x.fin <= x.inicio) e.push(`${q.id}: un efecto termina antes de empezar.`);
      for (const a of q.acciones ?? []) if (a.fin <= a.inicio) e.push(`${q.id}: una acción termina antes de empezar.`);
    }
  }
  if (e.length) throw new ErrorEstudio('El proyecto tiene errores:\n- ' + e.join('\n- '));
  return p;
}

const boca = (v, inicio, dur, cfg) => ({ inicio, ...habla({ tiempos: v.tiempos, palabras: v.mp3 && completarPalabras(v, cfg.voz), volumen: v.mp3 && energia(v.mp3), dur }) });
const conActores = (q, p, bocas) => q.actores ? { ...q, actores: q.actores.map(a => ({ ...a, modelo: p.personajes[a.personaje].modelo, habla: bocas[a.personaje] ?? [] })) } : q;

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
  let t0 = 0; const planos = [], voces = [], subs = [], sonidos = [];
  for (const q of p.planos) {
    let dur = q.duracion; const bocas = {};
    for (const d of q.dialogos ?? []) {
      const pj = p.personajes[d.personaje], v = op.sinVoz ? { tiempos: tiemposEstimados(d.texto) } : generarVoz(audioDir, d, pj.voz, cfg.voz, di);
      const largo = v.mp3 ? duracionDe(v.mp3) : v.tiempos.fin.at(-1);
      dur = Math.max(dur, d.inicio + largo + .4);
      if (q.actores?.some(a => a.personaje === d.personaje)) (bocas[d.personaje] ??= []).push(boca(v, d.inicio, largo, cfg));
      if (v.mp3) voces.push({ mp3: v.mp3, inicio: t0 + d.inicio, dur: largo, por: d.por });
      for (const s of trocear(sinEtiquetas(v.tiempos), cfg.subtitulos.max_letras_linea)) subs.push({ ...s, inicio: s.inicio + t0 + d.inicio, fin: s.fin + t0 + d.inicio, color: pj.color, altura: q.altura_subtitulos });
    }
    dur = Math.ceil(dur * fps - 1e-6) / fps; planos.push({ ...conActores(q, p, bocas), duracion: dur }); sonidos.push(...sonidosDe({ ...q, duracion: dur }, t0, voces.filter(v => v.inicio >= t0))); t0 += dur;
  }
  const listos = ajustar(subs.sort((a, b) => a.inicio - b.inicio), t0), tmp = path.join(dir, '.temporal'), sal = path.join(dir, 'salida');
  fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(sal, { recursive: true });
  const r = await renderizar({ planos, tam, fps, semilla: p.semilla, cache: path.join(RAIZ, '.cache/planos'), aviso: di });
  di(`Imagen: ${r.hechos} trozos nuevos, ${r.reutilizados} reutilizados.`);
  const base = path.join(sal, op.sinVoz ? `${nombre}-borrador-sin-voz` : nombre), ruta = path.join(tmp, 'subtitulos.ass');
  fs.writeFileSync(ruta, ass(listos, tam, cfg.subtitulos)); fs.writeFileSync(base + '.srt', srt(listos, cfg.subtitulos.max_letras_linea));
  montar({ trozos: r.trozos, audio: mezclar({ voces, efectos: sonidos.length ? escribirSonidos(sonidos, t0, p.semilla, path.join(tmp, 'efectos.wav')) : null, dur: t0, semilla: p.semilla, vol: cfg.volumen, dir: tmp }), ass: ruta, dir: tmp, salida: base + '.mp4', dur: t0, titulo: p.titulo });
  ejecutar('ffmpeg', ['-v', 'error', '-y', '-ss', String(listos.length ? (listos[0].inicio + listos[0].fin) / 2 : t0 / 2), '-i', base + '.mp4', '-frames:v', '1', '-update', '1', base + '-portada.png']);
  if (p.publicacion) fs.writeFileSync(base + '-publicacion.txt', p.publicacion + '\n');
  const control = comprobar(base + '.mp4', { tam, fps, dur: t0, conVoz: voces.length > 0, vol: cfg.volumen });
  for (const c of control) di(`${c.bien ? 'BIEN ' : 'FALLO'} ${c.prueba}: ${c.dato}`);
  if (control.some(c => !c.bien)) throw new ErrorEstudio('El vídeo no pasa el control de calidad.');
  if (op.sinVoz) di('AVISO: borrador SIN VOZ. Los tiempos de los subtítulos son estimados.');
  di(`Listo: ${path.relative(RAIZ, base)}.mp4`);
  return { mp4: base + '.mp4', subs: listos, ...r };
}

// Unos fotogramas de cada plano, para revisar la imagen antes de hacer el vídeo.
export async function mirar(nombre, tiempos) {
  const dir = path.join(RAIZ, 'proyectos', nombre ?? ''), f = path.join(dir, 'proyecto.json');
  if (!/^[a-z0-9-]+$/.test(nombre ?? '') || !fs.existsSync(f)) throw new ErrorEstudio('Indica el nombre de un proyecto de la carpeta proyectos/.');
  const p = validar(leerJSON(f)), cfg = leerJSON(path.join(RAIZ, 'config/config.json')), carpeta = path.join(dir, '.temporal'); fs.mkdirSync(carpeta, { recursive: true });
  for (const q of p.planos) {
    const bocas = {}; // solo con voces ya grabadas: mirar no gasta
    for (const d of q.dialogos ?? []) { const v = rutaVoz(path.join(dir, 'audio'), d, p.personajes[d.personaje].voz ?? cfg.voz.voz_por_defecto, cfg.voz); if (q.actores?.some(a => a.personaje === d.personaje) && fs.existsSync(v.json)) (bocas[d.personaje] ??= []).push(boca({ ...v, tiempos: leerJSON(v.json) }, d.inicio, duracionDe(v.mp3), { voz: {} })); }
    for (const r of await muestras({ plano: conActores(q, p, bocas), tam: cfg.formato[p.formato], semilla: p.semilla, tiempos: tiempos?.length ? tiempos : [.1, .5, .95].map(x => x * q.duracion), carpeta })) console.log(path.relative(RAIZ, r));
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === path.join(RAIZ, 'estudio.mjs')) {
  const [orden, nombre, ...x] = process.argv.slice(2);
  try {
    const raras = orden === 'mirar' ? x.filter(o => !(Number(o) >= 0)) : x.filter(o => !['--sin-voz', '--autorizo-caracteres'].includes(o));
    if (raras.length) throw new ErrorEstudio(`No conozco la opción ${raras.join(' ')}`);
    const op = { sinVoz: x.includes('--sin-voz'), autorizoCaracteres: x.includes('--autorizo-caracteres') };
    if (orden === 'mirar') await mirar(nombre, x.map(Number));
    else if (orden === 'crear') await crear(nombre, op);
    else throw new ErrorEstudio('Uso: node estudio.mjs crear <proyecto> [--sin-voz] [--autorizo-caracteres], o node estudio.mjs mirar <proyecto>');
  } catch (e) { if (!(e instanceof ErrorEstudio)) throw e; console.error('ERROR: ' + e.message); process.exit(1); }
}
