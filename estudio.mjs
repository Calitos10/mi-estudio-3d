#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import { ErrorEstudio, duracionDe, ejecutar, leerJSON, quejas } from './motor/util.mjs';
import { energia, habla } from './motor/habla.mjs';
import { aRitmo, completarPalabras, hayVoz, contarCaracteres, generarVoz, quitarEtiquetas, rutaVoz, sinEtiquetas, tiemposEstimados } from './motor/voz.mjs';
import { agrupar, assPalabras, palabrasDe, subsDe } from './motor/palabras.mjs';
import { afinar, ajustar, ass, srt, trocear } from './motor/subtitulos.mjs';
import { dirigir, juzgar, VARIANTES } from './motor/director.mjs';
import { musicaDe, musicaEspacial } from './motor/musica.mjs';
import { CHROME, medirPlanos, muestras, renderizar } from './motor/render.mjs';
import { escribirSonidos, sonidosDe } from './motor/sonidos.mjs';
import { comprobar, mezclar, montar } from './motor/montaje.mjs';
const RAIZ = import.meta.dirname;

export function validar(p) {
  const ajv = new Ajv({ allErrors: true }), ok = ajv.compile(leerJSON(path.join(RAIZ, 'esquemas/proyecto.schema.json')));
  const e = ok(p) ? [] : quejas(ok.errors, 'proyecto');
  if (!e.length) {
    if (new Set(p.planos.map(x => x.id)).size !== p.planos.length) e.push('Hay planos con el mismo id.');
    for (const q of p.planos) {
      for (const d of q.dialogos ?? []) if (!p.personajes[d.personaje]) e.push(`${q.id}: el personaje "${d.personaje}" no existe.`);
      for (const d of q.dialogos ?? []) {
        if (/[\[\]]/.test(d.texto.replace(/\[[^\[\]]+\]/g, ''))) e.push(`${q.id}: hay un corchete sin cerrar o una etiqueta vacía en "${d.texto}".`);
        else if (!quitarEtiquetas(d.texto)) e.push(`${q.id}: un diálogo solo tiene etiquetas, sin texto.`);
        else if (!d.texto.trim().startsWith('[')) e.push(`${q.id}: falta la interpretación al principio de "${d.texto}" (por ejemplo "[low voice, serious warning] ...").`);
      }
      for (const a of q.actores ?? []) if (!a.modelo && !p.personajes[a.personaje]?.modelo) e.push(`${q.id}: "${a.personaje}" sale en pantalla pero no tiene "modelo".`);
      for (const o of q.objetos ?? []) if (o.claves.some((k, i) => i && k.t <= o.claves[i - 1].t)) e.push(`${q.id}: las posiciones de "${o.objeto}" no van en orden de tiempo.`);
      for (const x of q.efectos ?? []) if (x.fin <= x.inicio) e.push(`${q.id}: un efecto termina antes de empezar.`);
      for (const a of q.acciones ?? []) if (a.fin <= a.inicio) e.push(`${q.id}: una acción termina antes de empezar.`);
    }
  }
  if (e.length) throw new ErrorEstudio('El proyecto tiene errores:\n- ' + e.join('\n- '));
  return p;
}

// Decorados, objetos y personajes que pide el proyecto: se comprueba antes de grabar voces.
export function hayDeTodo(p) {
  const e = new Set(), hay = d => fs.existsSync(path.join(RAIZ, 'biblioteca', d)) ? fs.readdirSync(path.join(RAIZ, 'biblioteca', d)) : [], mira = (d, n, que) => { if (!hay(d).includes(n)) e.add(`No existe ${que} "${n}". Hay: ${hay(d).join(', ')}.`); };
  for (const q of p.planos) { mira('escenarios', q.escenario, 'el escenario'); for (const o of q.objetos ?? []) mira('objetos', o.objeto, 'el objeto'); }
  for (const x of Object.values(p.personajes)) if (x.modelo) mira('personajes', x.modelo, 'el personaje');
  if (e.size) throw new ErrorEstudio([...e].join('\n- '));
}

// Sonidos que cruzan planos: de [plano, segundo] a segundos del vídeo.
export function situar(lista, planos, dir) {
  const en = ([id, t]) => { const i = planos.findIndex(q => q.id === id); if (i < 0) throw new ErrorEstudio(`Una pista pide el plano "${id}", que no existe.`); return planos.slice(0, i).reduce((s, q) => s + q.duracion, 0) + t; }, pistas = [], tipos = [];
  for (const { archivo, tipo, de, a, volumen = .1, coro = 1, funde = 0 } of lista) {
    const inicio = en(de), dur = en(a) - inicio; if (!(dur > 0)) throw new ErrorEstudio(`Una pista acaba antes de empezar (${de} a ${a}).`);
    if (tipo) { tipos.push({ tipo, inicio, dur, vol: volumen }); continue; }
    const f = path.join(dir, archivo); if (!fs.existsSync(f)) throw new ErrorEstudio(`Falta la grabación ${archivo}.`); pistas.push({ archivo: f, inicio, dur, vol: volumen, coro, funde });
  }
  return { pistas, tipos };
}
const boca = (v, inicio, dur, cfg) => ({ inicio, ...habla({ tiempos: v.tiempos, palabras: v.mp3 && completarPalabras(v, cfg.voz), volumen: v.mp3 && energia(v.mp3), dur }) });
const conActores = (q, p, bocas) => q.actores ? { ...q, actores: q.actores.map(a => ({ ...a, modelo: a.modelo ?? p.personajes[a.personaje].modelo, habla: bocas[a.personaje] ?? [] })) } : q;

export async function crear(nombre, op = {}) {
  if (!/^[a-z0-9-]+$/.test(nombre ?? '')) throw new ErrorEstudio('Indica el nombre de un proyecto de la carpeta proyectos/.');
  const dir = path.join(RAIZ, 'proyectos', nombre), f = path.join(dir, 'proyecto.json');
  const di = op.aviso ?? console.log;
  if (fs.existsSync(path.join(dir, 'guion.json'))) { planificar(nombre); if (!fs.existsSync(path.join(dir, 'camaras.json'))) di(`AVISO: cámaras sin revisar. Antes conviene: node estudio.mjs revisar ${nombre}`); } // manda el guion: nunca se dibuja un plan viejo
  if (!fs.existsSync(f)) throw new ErrorEstudio(`No existe proyectos/${nombre}/guion.json ni proyecto.json`);
  const p = validar(leerJSON(f)), cfg = leerJSON(path.join(RAIZ, 'config/config.json')), tam = cfg.formato[p.formato], fps = cfg.fps; hayDeTodo(p); // antes de gastar voz
  for (const x of Object.values(p.personajes)) x.voz ??= cfg.voz.voz_por_defecto;
  const lineas = p.planos.flatMap(q => q.dialogos ?? []), audioDir = path.join(dir, 'audio');
  if (!op.sinVoz) {
    if (!/^eleven_v[34]/.test(cfg.voz.modelo) && lineas.some(l => l.texto.includes('['))) throw new ErrorEstudio(`El modelo ${cfg.voz.modelo} leería en alto las etiquetas entre corchetes. Usa eleven_v4.`);
    const n = contarCaracteres(lineas.filter(l => !fs.existsSync(rutaVoz(audioDir, l, p.personajes[l.personaje].voz, cfg.voz).mp3)));
    di(`Voz: ${contarCaracteres(lineas)} caracteres en total, ${n} por generar.`);
    if (contarCaracteres(lineas) > cfg.voz.limite_caracteres && !op.autorizoCaracteres) throw new ErrorEstudio(`El vídeo supera ${cfg.voz.limite_caracteres} caracteres. Hace falta permiso: --autorizo-caracteres`);
  }
  // Las voces mandan: si una frase dura más que su plano, el plano se alarga.
  let t0 = 0; const planos = [], voces = [], subs = [], sonidos = [], rotulos = [], dichas = [], porPalabra = p.subtitulos?.estilo === 'palabras';
  const colean = []; // frases que siguen sonando en planos posteriores: los labios también las siguen ahí
  for (const q of p.planos) {
    let dur = q.duracion; const bocas = {};
    for (const c of colean) if (c.fin > t0 && q.actores?.some(a => a.personaje === c.quien)) (bocas[c.quien] ??= []).push({ ...c.boca, inicio: Math.round((c.de - t0) * 1e3) / 1e3 });
    for (const d of q.dialogos ?? []) {
      const pj = p.personajes[d.personaje], v0 = op.sinVoz ? { tiempos: tiemposEstimados(d.texto) } : generarVoz(audioDir, d, pj.voz, cfg.voz, di); if (v0.mp3) completarPalabras(v0, cfg.voz); const v = aRitmo(v0, p.ritmo_voz, path.join(dir, '.temporal'), d.salta);
      const largo = v.mp3 ? duracionDe(v.mp3) : v.tiempos.fin.at(-1);
      if (!d.sigue) dur = Math.max(dur, d.inicio + largo + (q.corte ?? .4));
      if (!d.por && q.actores?.some(a => a.personaje === d.personaje)) (bocas[d.personaje] ??= []).push(boca(v, d.inicio, largo, cfg));
      if (!d.por && d.sigue && p.planos.some(x => x.actores?.some(a => a.personaje === d.personaje))) colean.push({ quien: d.personaje, de: t0 + d.inicio, fin: t0 + d.inicio + largo, boca: boca(v, 0, largo, cfg) });
      if (v.mp3) voces.push({ mp3: v.mp3, inicio: t0 + d.inicio, dur: largo, por: d.por });
      if (porPalabra) dichas.push(...palabrasDe(sinEtiquetas(v.tiempos), v.mp3 && completarPalabras(v, cfg.voz), d.cifras).map(w => ({ ...w, ...(q.altura_palabras && { altura: q.altura_palabras }), ...(p.subtitulos.cursiva?.includes(d.personaje) && { quien: pj.nombre, color: pj.color }), inicio: w.inicio + t0 + d.inicio, fin: w.fin + t0 + d.inicio })));
      else for (const s of afinar(trocear(sinEtiquetas(v.tiempos), cfg.subtitulos.max_letras_linea), v.mp3 && completarPalabras(v, cfg.voz))) subs.push({ ...s, inicio: s.inicio + t0 + d.inicio, fin: s.fin + t0 + d.inicio, color: pj.color, altura: q.altura_subtitulos });
    }
    dur = Math.ceil(dur * fps - 1e-6) / fps; rotulos.push(...(q.rotulos ?? []).map(x => ({ ...x, inicio: t0 + x.inicio, fin: t0 + x.fin }))); planos.push({ ...conActores(q, p, bocas), duracion: dur }); sonidos.push(...sonidosDe({ ...q, duracion: dur }, t0, voces.filter(v => v.inicio >= t0))); t0 += dur;
  }
  const est = p.categoria && leerJSON(path.join(RAIZ, 'motor/estilos.json'))[p.categoria]; let tq = 0; const calla = planos.flatMap(q => { const a = tq; tq += q.duracion; return q.silencio ? [[a, tq]] : []; });
  if (est?.musica?.tipo === 'espacial') { let a = 0; sonidos.push(...musicaEspacial(est.musica, planos.map((q, i) => { const de = a; a += q.duracion; return { de, a, fuerza: p.musica?.fuerza?.[q.id] ?? 1, inquieta: !!p.musica?.inquieta && i >= planos.findIndex(x => x.id === p.musica.inquieta), final: p.musica?.golpe?.plano === q.id ? de + p.musica.golpe.t : null, calla: p.musica?.calla === q.id }; }), p.semilla)); }
  else if (est?.musica) sonidos.push(...musicaDe(est.musica, t0, p.semilla, calla));
  if (p.bucle && subs[0]?.inicio < .5) subs[0].inicio = 0; // al repetirse, el texto está desde el primer fotograma
  const mez = { fondo: est?.fondo, agacha: est?.agacha, ...p.mezcla }, { pistas, tipos } = situar(p.pistas ?? [], planos, dir); sonidos.push(...tipos);
  // Los vídeos anteriores se agruparon con el ancho normal: se respeta.
  const grupos = agrupar(dichas, p.subtitulos?.cursiva ? p.subtitulos.max : undefined); if (porPalabra) subs.push(...subsDe(grupos)); const listos = ajustar(subs.sort((a, b) => a.inicio - b.inicio), t0), tmp = path.join(dir, '.temporal'), sal = path.join(dir, 'salida');
  fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(sal, { recursive: true });
  const mezcla = () => mezclar({ voces, efectos: sonidos.length ? escribirSonidos(sonidos, t0, p.semilla, path.join(tmp, 'efectos.wav')) : null, dur: t0, semilla: p.semilla, vol: cfg.volumen, dir: tmp, fondo: mez.fondo, calla, bucle: p.bucle, agacha: mez.agacha, pistas });
  if (op.soloSonido) { // para revisar sonido, tiempos y subtítulos sin dibujar nada
    const ass_ = path.join(tmp, 'subtitulos.ass'); fs.writeFileSync(ass_, porPalabra ? assPalabras(grupos, tam, p.subtitulos) : ass(listos, tam, cfg.subtitulos, rotulos)); const audio = mezcla(); di(`Sonido: ${path.relative(RAIZ, audio)} (${t0.toFixed(1)} s)`); return { audio, ass: ass_, subs: listos, voces, sonidos, planos, dur: t0 };
  }
  const r = await renderizar({ planos, tam, fps, semilla: p.semilla, cache: path.join(RAIZ, '.cache/planos'), aviso: di });
  di(`Imagen: ${r.hechos} trozos nuevos, ${r.reutilizados} reutilizados.`);
  const base = path.join(sal, op.sinVoz ? `${nombre}-borrador-sin-voz` : nombre), ruta = path.join(tmp, 'subtitulos.ass');
  fs.writeFileSync(ruta, porPalabra ? assPalabras(grupos, tam, p.subtitulos) : ass(listos, tam, cfg.subtitulos, rotulos)); fs.writeFileSync(base + '.srt', srt(listos, cfg.subtitulos.max_letras_linea));
  montar({ trozos: r.trozos, audio: mezcla(), ass: ruta, dir: tmp, salida: base + '.mp4', dur: t0, titulo: p.titulo });
  ejecutar('ffmpeg', ['-v', 'error', '-y', '-ss', String(listos.length ? (listos[0].inicio + listos[0].fin) / 2 : t0 / 2), '-i', base + '.mp4', '-frames:v', '1', '-update', '1', base + '-portada.png']);
  if (p.portada?.escena) { const [f] = await muestras({ plano: conActores(p.portada.escena, p, {}), tam, semilla: p.semilla, tiempos: [0], carpeta: tmp }); fs.copyFileSync(f, base + '-portada.png'); } // una imagen compuesta aparte
  else if (p.portada) { // un fotograma elegido, sin subtítulos, sacado del vídeo ya dibujado
    const i = planos.findIndex(q => q.id === p.portada.plano); if (i < 0) throw new ErrorEstudio(`La portada pide el plano "${p.portada.plano}", que no existe.`); const lista = path.join(tmp, 'lista.txt'), en = planos.slice(0, i).reduce((s, q) => s + q.duracion, 0) + p.portada.t;
    ejecutar('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-ss', String(en), '-frames:v', '1', '-update', '1', base + '-portada.png']); }
  if (p.publicacion) fs.writeFileSync(base + '-publicacion.txt', p.publicacion + '\n');
  const control = comprobar(base + '.mp4', { tam, fps, dur: t0, conVoz: voces.length > 0, vol: cfg.volumen });
  for (const c of control) di(`${c.bien ? 'BIEN ' : 'FALLO'} ${c.prueba}: ${c.dato}`);
  if (control.some(c => !c.bien)) throw new ErrorEstudio('El vídeo no pasa el control de calidad.');
  if (op.sinVoz) di('AVISO: borrador SIN VOZ. Los tiempos de los subtítulos son estimados.');
  di(`Listo: ${path.relative(RAIZ, base)}.mp4`);
  return { mp4: base + '.mp4', subs: listos, ...r };
}

// Del guion corto (guion.json) al proyecto. Con las voces ya grabadas usa su duración real; si no, la estima.
const leerGuion = nombre => {
  if (!/^[a-z0-9-]+$/.test(nombre ?? '')) throw new ErrorEstudio('Indica el nombre de un proyecto de la carpeta proyectos/.'); const dir = path.join(RAIZ, 'proyectos', nombre), f = path.join(dir, 'guion.json'); if (!fs.existsSync(f)) throw new ErrorEstudio(`No existe proyectos/${nombre}/guion.json`);
  const g = leerJSON(f), ok = new Ajv({ allErrors: true, strict: false }).compile(leerJSON(path.join(RAIZ, 'esquemas/guion.schema.json'))); if (!ok(g)) throw new ErrorEstudio('El guion tiene errores:\n- ' + quejas(ok.errors, 'guion').join('\n- ')); return { dir, g };
};
export function planificar(nombre, elegido) {
  const fc = path.join(RAIZ, 'proyectos', nombre ?? '', 'camaras.json'), { variantes = {}, centros = {} } = elegido ?? (fs.existsSync(fc) ? leerJSON(fc) : {}); // lo que decidió el revisor
  const { dir, g } = leerGuion(nombre), cfg = leerJSON(path.join(RAIZ, 'config/config.json')); let estimadas = 0;
  const duracionVoz = d => { const pj = g.personajes[d.personaje]; if (!pj) throw new ErrorEstudio(`El personaje "${d.personaje}" no existe.`); const v = rutaVoz(path.join(dir, 'audio'), d, pj.voz ?? cfg.voz.voz_por_defecto, cfg.voz); const k = g.ritmo_voz ?? 1; if (fs.existsSync(v.mp3)) return (duracionDe(v.mp3) - (d.salta ?? 0)) / k; estimadas++; return tiemposEstimados(d.texto).fin.at(-1) / k; };
  hayDeTodo({ planos: [], personajes: g.personajes });
  const p = validar(dirigir(g, { duracionVoz, variantes, centros })); fs.writeFileSync(path.join(dir, 'proyecto.json'), JSON.stringify(p, null, 1) + '\n'); return { p, estimadas, dur: p.planos.reduce((s, q) => s + q.duracion, 0) };
}
// Graba solo las voces, para conocer su duración antes de colocar las cámaras.
export function voces(nombre, di = console.log) {
  const { dir, g } = leerGuion(nombre), cfg = leerJSON(path.join(RAIZ, 'config/config.json')), l = g.escenas.flatMap(s => s.dialogos ?? []); planificar(nombre);
  if (contarCaracteres(l) > cfg.voz.limite_caracteres) throw new ErrorEstudio(`El guion supera ${cfg.voz.limite_caracteres} caracteres.`); di(`Voz: ${contarCaracteres(l)} caracteres en total.`); for (const d of l) generarVoz(path.join(dir, 'audio'), d, g.personajes[d.personaje].voz ?? cfg.voz.voz_por_defecto, cfg.voz, di);
}
// Mide cada plano y, si algo sale cortado, tapado o a oscuras, prueba otras cámaras y se queda con la mejor.
export async function revisar(nombre, solo = [], di = console.log) {
  const fc = path.join(leerGuion(nombre).dir, 'camaras.json'), antes = solo.length && fs.existsSync(fc) ? leerJSON(fc) : {}, mejor = {}, elegidas = { ...antes.variantes }, centros = { ...antes.centros }, toca = id => !solo.length || solo.includes(id); 
  const mide = q => medirPlanos({ planos: q.map(x => conActores(x, p, {})), semilla: p.semilla }); let { p } = planificar(nombre, { variantes: Object.fromEntries(Object.entries(elegidas).filter(([id]) => !toca(id))) }), faltan = p.planos.map(q => q.id).filter(toca); if (!faltan.length) throw new ErrorEstudio(`No existe el plano ${solo.join(', ')}.`); const suyos = p.planos.filter(q => toca(q.id));
  (await mide(suyos)).forEach((m, i) => { const c = centros[suyos[i].id] = {}; for (const a of m[0].actores) c[a.personaje] = [0, 1, 2].map(k => m.reduce((s, x) => s + x.actores.find(b => b.personaje === a.personaje).centro[k], 0) / m.length); });
  for (let v = 0; v < VARIANTES && faltan.length; v++) {
    ({ p } = planificar(nombre, { variantes: { ...elegidas, ...Object.fromEntries(faltan.map(id => [id, v])) }, centros })); const q = p.planos.filter(x => faltan.includes(x.id)), m = await mide(q);
    q.forEach((x, i) => { const j = juzgar(m[i], x); if (!mejor[x.id] || j.nota < mejor[x.id].nota - .01) { mejor[x.id] = { ...j, v }; elegidas[x.id] = v; } }); faltan = faltan.filter(id => mejor[id].nota > .15);
  }
  for (const [id, x] of Object.entries(mejor)) di(`${x.nota <= .15 ? 'BIEN ' : 'OJO  '} ${id}: cámara ${x.v}${x.motivos.length ? ` (${x.nota}): ${x.motivos.join('; ')}` : ''}`);
  const red = (k, x) => typeof x === 'number' ? Math.round(x * 1000) / 1000 : x; fs.writeFileSync(fc, JSON.stringify({ variantes: elegidas, centros }, red, 1) + '\n'); planificar(nombre); return mejor;
}

// Unos fotogramas de cada plano, para revisar la imagen antes de hacer el vídeo.
export async function mirar(nombre, tiempos) {
  const dir = path.join(RAIZ, 'proyectos', nombre ?? ''), f = path.join(dir, 'proyecto.json');
  if (!/^[a-z0-9-]+$/.test(nombre ?? '') || !fs.existsSync(f)) throw new ErrorEstudio('Indica el nombre de un proyecto de la carpeta proyectos/.');
  const p = validar(leerJSON(f)), cfg = leerJSON(path.join(RAIZ, 'config/config.json')), carpeta = path.join(dir, '.temporal'); fs.mkdirSync(carpeta, { recursive: true });
  for (const q of p.planos) {
    const bocas = {}; // solo con voces ya grabadas: mirar no gasta
    for (const d of q.dialogos ?? []) { const v = rutaVoz(path.join(dir, 'audio'), d, p.personajes[d.personaje].voz ?? cfg.voz.voz_por_defecto, cfg.voz); if (!d.por && q.actores?.some(a => a.personaje === d.personaje) && fs.existsSync(v.json)) (bocas[d.personaje] ??= []).push(boca({ ...v, tiempos: leerJSON(v.json) }, d.inicio, duracionDe(v.mp3), { voz: {} })); }
    for (const r of await muestras({ plano: conActores(q, p, bocas), tam: cfg.formato[p.formato], semilla: p.semilla, tiempos: tiempos?.length ? tiempos : [.1, .5, .95].map(x => x * q.duracion), carpeta })) console.log(path.relative(RAIZ, r));
  }
}

// Repasa que la sesión tiene todo lo necesario. No gasta caracteres.
export function comprobarSesion(di = console.log) {
  const cfg = leerJSON(path.join(RAIZ, 'config/config.json')), r = [], ve = (prueba, f, remedio) => { let dato, bien = true; try { dato = f(); } catch (e) { bien = false; dato = `${e.message.split('\n')[0]} ${remedio}`.trim(); } r.push({ prueba, bien, dato }); };
  ve('Node', () => { if (Number(process.versions.node.split('.')[0]) < 20) throw new Error(`versión ${process.versions.node}.`); return process.versions.node; }, 'Hace falta la 20 o posterior.');
  ve('FFmpeg', () => { ejecutar('ffprobe', ['-version']); const f = ejecutar('ffmpeg', ['-hide_banner', '-filters']).stdout, c = ejecutar('ffmpeg', ['-hide_banner', '-encoders']).stdout; for (const [n, t] of [[' ass ', f], ['loudnorm', f], ['libx264', c]]) if (!t.includes(n)) throw new Error(`le falta ${n.trim()}.`); return 'con subtítulos y h264'; }, 'Instala ffmpeg completo.');
  ve('Navegador', () => { if (!CHROME) throw new Error('no encuentro Chrome.'); return CHROME; }, 'Indica su ruta en la variable CHROME.');
  ve('Biblioteca', () => { let n = 0; for (const [d, j] of [['escenarios', 'escenario.json'], ['personajes', 'personaje.json'], ['objetos', 'objeto.json']]) for (const x of fs.readdirSync(path.join(RAIZ, 'biblioteca', d))) { const b = path.join(RAIZ, 'biblioteca', d, x), q = leerJSON(path.join(b, j)); for (const f of [...(q.vivo ? (q.texturas ?? []).map(t => '../../' + t) : d === 'escenarios' && !q.modelo ? [] : [q.modelo ?? 'modelo.glb']), ...Object.values(q.pases ?? {}).flatMap(y => Object.values(y))]) if (!fs.existsSync(path.join(b, f))) throw new Error(`falta ${d}/${x}/${f}.`); n++; } return `${n} piezas completas`; }, 'Recupéralo con git.');
  ve('Espacio en disco', () => { const s = fs.statfsSync(RAIZ), g = s.bavail * s.bsize / 1e9; if (g < 2) throw new Error(`quedan ${g.toFixed(1)} GB.`); return `${g.toFixed(0)} GB libres`; }, 'Borra .cache/, que se vuelve a crear sola.');
  ve('ElevenLabs', () => hayVoz(cfg.voz), 'Pasos en README.md.');
  for (const x of r) di(`${x.bien ? 'BIEN ' : 'FALLO'} ${x.prueba}: ${x.dato}`); return r;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === path.join(RAIZ, 'estudio.mjs')) {
  const [orden, nombre, ...x] = process.argv.slice(2);
  try {
    const raras = orden === 'mirar' ? x.filter(o => !(Number(o) >= 0)) : orden === 'revisar' ? x.filter(o => !/^p\d+$/.test(o)) : x.filter(o => !['--sin-voz', '--autorizo-caracteres'].includes(o));
    if (raras.length) throw new ErrorEstudio(`No conozco la opción ${raras.join(' ')}`);
    const op = { sinVoz: x.includes('--sin-voz'), autorizoCaracteres: x.includes('--autorizo-caracteres') };
    if (orden === 'mirar') await mirar(nombre, x.map(Number));
    else if (orden === 'crear') await crear(nombre, op);
    else if (orden === 'sonido') await crear(nombre, { ...op, soloSonido: true });
    else if (orden === 'planificar') { const r = planificar(nombre); console.log(`Planos: ${r.p.planos.length}. Duración: ${r.dur.toFixed(1)} s${r.estimadas ? ` (${r.estimadas} frases sin grabar: tiempo estimado)` : ''}.`); }
    else if (orden === 'voces') voces(nombre);
    else if (orden === 'comprobar') { if (comprobarSesion().some(r => !r.bien)) process.exitCode = 1; }
    else if (orden === 'revisar') await revisar(nombre, x);
    else throw new ErrorEstudio('Uso: node estudio.mjs crear <proyecto> [--sin-voz] [--autorizo-caracteres], o node estudio.mjs planificar | voces | sonido | revisar | mirar <proyecto>, o node estudio.mjs comprobar');
  } catch (e) {
    console.error('ERROR: ' + (e instanceof ErrorEstudio ? e.message : e.code === 'ENOSPC' ? 'No queda espacio en el disco. Borra .cache/, que se vuelve a crear sola.' : `Fallo inesperado del programa. Lo ya grabado y dibujado está guardado: repite la orden y seguirá donde estaba.\n${e.stack ?? e}`)); process.exit(1);
  }
}
