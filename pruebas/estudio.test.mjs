import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validar } from '../estudio.mjs';
import { ajustar, ass, lineas, srt, trocear } from '../motor/subtitulos.mjs';
import { contarCaracteres, explicar, generarVoz, rutaVoz, sinEtiquetas, tiemposEstimados } from '../motor/voz.mjs';
import { ajustarLetras, habla } from '../motor/habla.mjs';
import { medir, mezclar } from '../motor/montaje.mjs';
import { duracionDe, ejecutar } from '../motor/util.mjs';
import { musicaEspacial } from '../motor/musica.mjs';
import { agrupar, assComedia, assPalabras, medirTexto, palabrasDe } from '../motor/palabras.mjs';
import { aRitmo, enLetra } from '../motor/voz.mjs';
const raiz = path.resolve(import.meta.dirname, '..'), ej = () => JSON.parse(fs.readFileSync(path.join(raiz, 'proyectos/prueba-minima/proyecto.json')));

test('acepta el proyecto de ejemplo y rechaza los erróneos', () => {
  validar(ej());
  const a = ej(); a.planos[0].dialogos[0].personaje = 'nadie'; assert.throws(() => validar(a), /nadie/);
  const b = ej(); delete b.titulo; assert.throws(() => validar(b), /titulo/);
});
test('los subtítulos conservan el texto, caben y no se pisan', () => {
  const x = '¿Quién llama a estas horas? Mamá, no abras: la señora de la escalera ya estaba dentro cuando llegué. ¡Corre!';
  const s = ajustar(trocear(tiemposEstimados(x), 22), 60);
  assert.equal(s.map(y => y.texto).join(' '), x);
  s.forEach((y, i) => { const l = lineas(y.texto, 22); assert.ok(l.length <= 2 && l.every(z => z.length <= 22)); assert.ok(y.fin > y.inicio); if (s[i + 1]) assert.ok(y.fin <= s[i + 1].inicio); });
});
test('las etiquetas de interpretación no salen en los subtítulos ni mueven los tiempos', () => {
  const x = '[susurra, con miedo] No abras. [pausa] [frío] Ya estoy dentro.', letras = [...x];
  const s = trocear(sinEtiquetas({ texto: x, letras, inicio: letras.map((_, i) => i / 10), fin: letras.map((_, i) => (i + 1) / 10) }), 22);
  assert.deepEqual(s.map(y => y.texto), ['No abras.', 'Ya estoy dentro.']);
  assert.equal(s[0].inicio, x.indexOf('No') / 10); assert.equal(s[1].inicio, x.indexOf('Ya') / 10);
  for (const mal of ['[susurra No abras.', '[susurra]', '[] Hola', 'Hola sin interpretación']) { const p = ej(); p.planos[0].dialogos[0].texto = mal; assert.throws(() => validar(p), /p01/); }
});
test('las dos líneas quedan equilibradas y la altura se puede cambiar por plano', () => {
  assert.deepEqual(lineas('Y está diciendo tu nombre.', 22), ['Y está diciendo', 'tu nombre.']);
  const c = { fuente: 'Oswald', altura: .17, tamano: .042, max_letras_linea: 22, margen_lateral: .09 }, s = { texto: 'Hola', inicio: 0, fin: 1, color: '#7fd4f7' };
  assert.match(ass([{ ...s, altura: .5 }], [1080, 1920], c), /\\pos\(540,960\)/); assert.doesNotMatch(ass([s], [1080, 1920], c), /pos/);
});
test('formato de tiempos en SRT y ASS', () => {
  const s = [{ texto: 'Hola', inicio: 59.9996, fin: 61.5, color: '#7fd4f7' }];
  assert.match(srt(s, 22), /00:01:00,000 --> 00:01:01,500/);
  assert.match(ass(s, [1080, 1920], { fuente: 'Oswald', altura: .17, tamano: .042, max_letras_linea: 22, margen_lateral: .09 }), /0:01:00\.00,0:01:01\.50.*&H00F7D47F/);
});
test('la voz guardada se reutiliza y cambiar el texto la invalida', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'voz-')), cfg = { modelo: 'm', ajustes: {}, semilla: 1, formato: 'f' }, l = { texto: 'Hola' };
  const r = rutaVoz(d, l, 'v', cfg); fs.writeFileSync(r.mp3, 'x'); fs.writeFileSync(r.json, '{}');
  assert.equal(generarVoz(d, l, 'v', cfg).nuevo, false);
  assert.notEqual(rutaVoz(d, { texto: 'Adiós' }, 'v', cfg).mp3, r.mp3);
  assert.equal(contarCaracteres([l, l]), 8); assert.match(explicar('401'), /clave/); assert.match(explicar('000'), /conexión/);
});
test('la mezcla con voz llega al volumen objetivo sin saturar', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mez-')), mp3 = path.join(d, 'v.mp3'); // tono que hace de voz
  ejecutar('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=f=300:d=2', '-af', 'tremolo=f=4:d=0.9', mp3]);
  const m = medir(mezclar({ voces: [{ mp3, inicio: .5 }], dur: 4, semilla: 7, vol: { objetivo_lufs: -14, pico_max_dbtp: -1 }, dir: d }));
  assert.ok(m.pico <= -1, `pico ${m.pico}`); assert.ok(Math.abs(m.lufs + 14) < 1.5, `volumen ${m.lufs}`);
});
test('una toma con palabras repetidas se descarta y se pide otra (servidor de prueba local)', async () => {
  const { spawn } = await import('node:child_process'); const { once } = await import('node:events');
  const srv = spawn(process.execPath, ['-e', `let n=0;require('http').createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{if(q.url.includes('speech-to-text'))return r.end(JSON.stringify({text:n<2?'Yo, yo ya estoy dentro':'¡Yo ya estoy dentro!'}));n++;const c=[...JSON.parse(b).text];r.end(JSON.stringify({audio_base64:Buffer.from('toma'+n).toString('base64'),alignment:{characters:c,character_start_times_seconds:c.map((_,i)=>i),character_end_times_seconds:c.map((_,i)=>i+1)}}))})}).listen(0,'127.0.0.1',function(){console.log(this.address().port)})`]);
  try {
    const puerto = String((await once(srv.stdout, 'data'))[0]).trim(), d = fs.mkdtempSync(path.join(os.tmpdir(), 'tom-'));
    const cfg = { modelo: 'm', ajustes: {}, semilla: 1, formato: 'mp3', revision: 'x', tomas_maximas: 3, url: `http://127.0.0.1:${puerto}` };
    const r = generarVoz(d, { texto: '[frío] Yo ya estoy dentro.' }, 'v', cfg);
    assert.equal(fs.readFileSync(r.mp3, 'utf8'), 'toma2'); assert.equal(fs.readdirSync(d).length, 2);
    assert.throws(() => generarVoz(d, { texto: '[frío] Otra cosa.' }, 'v', cfg), /Ninguna de las 3/); assert.equal(fs.readdirSync(d).length, 2);
  } finally { srv.kill(); }
});
test('valida objetos en mano y efectos', () => {
  const f = () => JSON.parse(fs.readFileSync(path.join(raiz, 'proyectos/la-llamada/proyecto.json'))); validar(f());
  const a = f(); a.planos[0].objetos[0].claves[1].t = 0; assert.throws(() => validar(a), /orden/);
  const b = f(); b.planos[1].efectos[0].fin = 0; assert.throws(() => validar(b), /efecto/);
  const c = f(); c.planos[1].efectos[0].tipo = 'nada'; assert.throws(() => validar(c), /efectos/);
});
test('los pasos y el pomo suenan cuando ocurren y siempre igual', async () => {
  const { escribirSonidos, sonidosDe } = await import('../motor/sonidos.mjs'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'son-'));
  const s = sonidosDe({ acciones: [{ sonido: 'pomo', inicio: 3, fin: 3.5 }], efectos: [{ tipo: 'pies', inicio: 0, fin: 2, pasos: 3 }] }, 1);
  assert.equal(s.at(-1).inicio, 4); assert.equal(s.at(-1).tipo, 'pomo'); assert.ok(s.length >= 5 && s.slice(0, -1).every(x => x.inicio > 1 && x.inicio <= 3));
  const [a, b] = ['a', 'b'].map(n => fs.readFileSync(escribirSonidos(s, 5, 7, path.join(d, n)))); assert.ok(a.equals(b));
  const x = new Float32Array(a.buffer.slice(a.byteOffset + 44)); assert.ok(x.every(v => Math.abs(v) < 1)); assert.ok(x.some(v => Math.abs(v) > .1));
});
test('no hay claves guardadas en el proyecto', () => {
  for (const f of ejecutar('git', ['ls-files', '-co', '--exclude-standard'], { cwd: raiz }).stdout.trim().split('\n')) {
    if (/\.(mp4|glb|hdr|ttf|png|mp3)$/.test(f) || !fs.existsSync(path.join(raiz, f))) continue;
    assert.doesNotMatch(fs.readFileSync(path.join(raiz, f), 'utf8'), /\bsk_[0-9a-f]{20,}/, f);
  }
});
test('pide la voz bien y guarda audio y tiempos sin guardar la clave (servidor de prueba local)', async () => {
  const { spawn } = await import('node:child_process'); const { once } = await import('node:events');
  const srv = spawn(process.execPath, ['-e', `require('http').createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{const t=JSON.parse(b).text,c=[...t];if(q.headers['xi-api-key']!=='clave-falsa'){r.statusCode=401;return r.end('{}')}r.end(JSON.stringify({audio_base64:Buffer.from('audio').toString('base64'),alignment:{characters:c,character_start_times_seconds:c.map((_,i)=>i/10),character_end_times_seconds:c.map((_,i)=>(i+1)/10)}}))})}).listen(0,'127.0.0.1',function(){console.log(this.address().port)})`]);
  const antes = process.env.ELEVENLABS_API_KEY;
  try {
    const puerto = String((await once(srv.stdout, 'data'))[0]).trim(), d = fs.mkdtempSync(path.join(os.tmpdir(), 'api-'));
    const cfg = { modelo: 'm', ajustes: {}, semilla: 1, formato: 'mp3', url: `http://127.0.0.1:${puerto}` }, l = { texto: '¿Quién "llama"? ñ' };
    process.env.ELEVENLABS_API_KEY = 'clave-falsa';
    const r = generarVoz(d, l, 'v', cfg);
    assert.equal(r.nuevo, true); assert.equal(fs.readFileSync(r.mp3, 'utf8'), 'audio'); assert.equal(r.tiempos.letras.join(''), l.texto);
    assert.equal(generarVoz(d, l, 'v', cfg).nuevo, false);
    for (const f of fs.readdirSync(d)) assert.ok(!fs.readFileSync(path.join(d, f), 'utf8').includes('clave-falsa'));
    process.env.ELEVENLABS_API_KEY = 'mala'; assert.throws(() => generarVoz(d, { texto: 'otra' }, 'v', cfg), /no acepta la clave/);
  } finally { srv.kill(); if (antes === undefined) delete process.env.ELEVENLABS_API_KEY; else process.env.ELEVENLABS_API_KEY = antes; }
});

test('la boca se cierra en la m, se abre en la a y calla en el silencio', () => {
  const t = tiemposEstimados('[scared] mamá'), l = sinEtiquetas(t), dur = l.fin.at(-1) + .6, b = habla({ tiempos: t, dur }), en = i => Math.round((l.inicio[i] + l.fin[i]) / 2 * 60 - 1.6);
  assert.ok(b.cierra[en(2)] > .5, 'm cerrada'); assert.ok(b.abre[en(3)] > .4, 'a abierta'); assert.ok(b.abre[en(2)] < b.abre[en(3)] / 2); assert.ok(b.abre.at(-1) < .02);
  const mudo = habla({ tiempos: t, dur, volumen: new Array(400).fill(0) }); assert.ok(Math.max(...mudo.abre) < .02);
});
test('las letras se ajustan a las palabras oídas y el cuerpo de un personaje es obligatorio', () => {
  const t = tiemposEstimados('Yo vivo'), g = ajustarLetras(t, [{ texto: 'Yo', inicio: 1, fin: 2 }, { texto: 'vivo.', inicio: 3, fin: 4 }]);
  assert.ok(Math.abs(g[0][0].a - 1) < 1e-6 && Math.abs(g[1].at(-1).b - 4) < 1e-6);
  const n = JSON.parse(fs.readFileSync(path.join(raiz, 'proyectos/prueba-nora/proyecto.json'))); validar(n); delete n.personajes.nora.modelo; assert.throws(() => validar(n), /modelo/);
});

test('la escena de cine es válida y suena cuando pisa, cuando pasan tras la puerta y cuando falla la lámpara', async () => {
  const { sonidosDe } = await import('../motor/sonidos.mjs'), n = JSON.parse(fs.readFileSync(path.join(raiz, 'proyectos/la-escalera-cine/proyecto.json'))); validar(n);
  const a = sonidosDe(n.planos[0], 10), pis = a.filter(x => x.tipo === 'pisada'), q = n.planos[0].actores[0].pasos[0]; assert.ok(a.some(x => x.tipo === 'paso')); assert.ok(pis.length >= 4 && pis.every(x => x.inicio >= 10 + q.t && x.inicio <= 10 + q.t + q.dura + .01));
  assert.equal(sonidosDe(n.planos[4], 0).filter(x => x.tipo === 'lampara').length, 2);
  delete n.planos[0].camara.claves; assert.throws(() => validar(n));
});

test('planta menos tres: guion válido, voces ya grabadas, y todo lo que nombra existe en su decorado', () => {
  const dir = path.join(raiz, 'proyectos/planta-menos-tres'), n = JSON.parse(fs.readFileSync(path.join(dir, 'proyecto.json'))); validar(n);
  for (const q of n.planos) {
    const e = JSON.parse(fs.readFileSync(path.join(raiz, 'biblioteca/escenarios', q.escenario, 'escenario.json')));
    for (const k of [...Object.keys(q.ambiente ?? {}), ...(q.efectos ?? []).flatMap(x => x.capa ?? []), ...(q.luces ?? []).flatMap(x => x.con ?? [])]) assert.ok(e.capas.includes(k), `${q.id}: ${k}`);
    for (const a of q.acciones ?? []) assert.ok(e.piezas[a.pieza]); for (const x of q.espejos ?? []) assert.ok(e.espejos[x]); if (q.sala) assert.ok(e.salas[q.sala]);
    for (const [g, f] of Object.entries(e.pases)) for (const x of Object.values(f)) assert.ok(fs.existsSync(path.join(raiz, 'biblioteca/escenarios', q.escenario, x)), `${g}: ${x}`);
  }
  const mal = structuredClone(n), a = mal.planos.find(q => q.acciones).acciones[0]; delete a.mueve; assert.throws(() => validar(mal));
});

test('el interfono, el ascensor, las puertas y los apagones suenan en su momento', async () => {
  const { sonidosDe } = await import('../motor/sonidos.mjs');
  const s = sonidosDe({ duracion: 4, sonido: 'ascensor', acciones: [{ pieza: 'p', tipo: 'deslizar', sonido: 'puertas', inicio: 1, fin: 2 }], efectos: [{ tipo: 'planta', valor: '-2', inicio: .5 }, { tipo: 'planta', valor: '-3', inicio: 1 }, { tipo: 'luz', capa: 'z', a: 0, inicio: 3, fin: 3.1 }] }, 10, [{ por: 'interfono', inicio: 11, dur: 1 }, { inicio: 12, dur: 1 }]);
  assert.deepEqual(s.map(x => x.tipo), ['ascensor', 'tic', 'interfono', 'puertas', 'campana', 'apagon'].sort((a, b) => s.findIndex(x => x.tipo === a) - s.findIndex(x => x.tipo === b))); assert.equal(s.find(x => x.tipo === 'apagon').inicio, 13); assert.ok(Math.abs(s.find(x => x.tipo === 'interfono').inicio - 10.86) < .001);
});

const guion = (mas = {}) => ({ titulo: 'x', categoria: 'comedia', escenario: 'cocina', personajes: { nora: { nombre: 'Nora', color: '#ffffff', modelo: 'nora', sitio: 'silla-izquierda' }, tomas: { nombre: 'Tomás', color: '#ffffff', modelo: 'tomas', sitio: 'silla-derecha' } }, escenas: [{ plano: 'general', dura: 2 }, { plano: 'primer', dialogos: [{ personaje: 'tomas', texto: '[calm] Hola.' }, { personaje: 'nora', texto: '[calm] Adiós.' }] }, { plano: 'detalle', detalle: 'plato', dura: 1, piezas: { donut: false } }, { plano: 'hombro', a: 'nora', dura: 1 }], ...mas });
test('el director convierte un guion corto en un proyecto válido, en todas las categorías y cámaras', async () => {
  const { dirigir, VARIANTES } = await import('../motor/director.mjs'), estilos = JSON.parse(fs.readFileSync(path.join(raiz, 'motor/estilos.json')));
  for (const categoria of Object.keys(estilos)) for (let v = 0; v < VARIANTES; v++) validar(dirigir(guion({ categoria }), { duracionVoz: () => 1, variantes: { p01: v, p02: v, p03: v, p04: v } }));
  const p = dirigir(guion(), { duracionVoz: () => 1 }), [a, b, c, d] = p.planos; assert.equal(a.conjunto, true); assert.equal(b.sujeto, 'tomas'); assert.ok(b.dialogos[1].inicio >= b.dialogos[0].inicio + 1 && b.duracion > b.dialogos[1].inicio + 1, 'las frases no se pisan');
  assert.equal(c.acciones[0].tipo, 'ocultar'); assert.ok(!c.actores); assert.ok(d.camara.claves[0].pos[0] > .78, 'la cámara va detrás de Tomás'); assert.ok(d.acciones.some(x => x.pieza === 'donut'), 'el dónut sigue sin estar');
});
test('el director explica los errores del guion', async () => {
  const { dirigir } = await import('../motor/director.mjs'), va = g => () => dirigir(guion(g), { duracionVoz: () => 1 });
  assert.throws(va({ categoria: 'opera' }), /comedia/); assert.throws(va({ escenario: 'luna' }), /luna/); assert.throws(va({ escenas: [{ plano: 'detalle', detalle: 'nada' }] }), /plato/); assert.throws(va({ escenas: [{ plano: 'general', sitios: { nora: 'tejado' } }] }), /silla-izquierda/);
});
test('el revisor detecta a quien sale cortado, tapado, a oscuras o de espaldas', async () => {
  const { juzgar } = await import('../motor/director.mjs'), bien = { personaje: 'nora', dentro: 1, tapado: 0, luz: .5, tam: .3, arriba: .1, cara: .8 }, nota = (x, p = { sujeto: 'nora' }) => juzgar([{ actores: [{ ...bien, ...x }] }], p);
  assert.equal(nota({}).nota, 0); for (const [x, m] of [[{ dentro: .5 }, /cortado/], [{ tapado: .6 }, /tapado/], [{ luz: .05 }, /oscuras/], [{ cara: -.6 }, /espaldas/]]) assert.match(nota(x).motivos.join(), m);
  assert.ok(nota({ dentro: 0 }, { conjunto: true }).nota > 1, 'en un plano general tienen que salir todos'); assert.equal(nota({ dentro: 0 }, {}).nota, 0);
});
test('la música sigue el estilo, se repite igual y calla cuando toca', async () => {
  const { musicaDe } = await import('../motor/musica.mjs'), m = JSON.parse(fs.readFileSync(path.join(raiz, 'motor/estilos.json'))).comedia.musica, a = musicaDe(m, 12, 3, [[4, 6]]);
  assert.deepEqual(a, musicaDe(m, 12, 3, [[4, 6]])); assert.ok(a.length > 20); assert.ok(!a.some(n => n.inicio > 4.02 && n.inicio < 5.95)); assert.deepEqual(musicaDe(undefined, 9, 1), []);
});

test('la luz que deja un plano sigue en el siguiente, y cada capa trae sus luces', async () => {
  const { dirigir } = await import('../motor/director.mjs'), p = validar(dirigir(guion({ categoria: 'explicacion', escenario: 'azotea', personajes: { nora: { nombre: 'Nora', color: '#ffffff', modelo: 'nora', sitio: 'baranda-izquierda' } }, escenas: [{ plano: 'general', dura: 2 }, { plano: 'detalle', detalle: 'horizonte', dura: 3, fotones: { modo: 'tarde' }, efectos: [{ tipo: 'luz', capa: 'dia', a: 0, inicio: 0, fin: 2 }, { tipo: 'luz', capa: 'tarde', a: 1, inicio: 0, fin: 2 }] }, { plano: 'general', dura: 2 }] }), { duracionVoz: () => 1 }));
  assert.deepEqual(p.planos.map(q => [q.ambiente.dia, q.ambiente.tarde]), [[1, 0], [1, 0], [0, 1]]); assert.deepEqual(p.planos.map(q => [...new Set(q.luces.map(l => l.con))]), [['dia'], ['dia', 'tarde'], ['tarde']]);
});

test('un archivo mal escrito se explica con su línea, sin jerga', async () => {
  const { leerJSON } = await import('../motor/util.mjs'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-')), f = path.join(d, 'x.json'), dice = t => { fs.writeFileSync(f, t); return () => leerJSON(f); };
  assert.throws(dice('{\n "a": 1\n "b": 2\n}'), /cerca de la línea 3/); assert.throws(dice(''), /vacío/); assert.throws(() => leerJSON(path.join(d, 'no.json')), /No existe el archivo/); fs.rmSync(d, { recursive: true });
});
test('las reglas del guion fallan en español y dicen qué vale', async () => {
  const { quejas } = await import('../motor/util.mjs'), { default: Ajv } = await import('ajv/dist/2020.js'), ok = new Ajv({ allErrors: true, strict: false }).compile(JSON.parse(fs.readFileSync(path.join(raiz, 'esquemas/guion.schema.json'))));
  const va = mas => { ok(guion({ escenas: [mas] })); return quejas(ok.errors, 'guion'); };
  assert.match(va({ plano: 'dron' }).join(), /escena 1 › plano: solo vale: general/); assert.match(va({ plano: 'general', inventado: 1 }).join(), /sobra "inventado"/);
  const g = va({ plano: 'general', actuan: { nora: [{ gesto: 'volar' }] } }); assert.equal(g.length, 1); assert.match(g[0], /gesto: solo vale/);
});
test('lo que no existe se avisa antes de gastar voz', async () => {
  const { hayDeTodo } = await import('../estudio.mjs'), { dirigir } = await import('../motor/director.mjs'), va = g => () => dirigir(guion(g), { duracionVoz: () => 1 });
  assert.throws(() => hayDeTodo({ planos: [{ escenario: 'luna' }], personajes: { a: { modelo: 'pepe' } } }), e => /luna/.test(e.message) && /pepe/.test(e.message) && /azotea/.test(e.message));
  assert.throws(va({ escenas: [{ plano: 'general', actuan: { ana: {} } }] }), /ana.*Hay: nora, tomas/); assert.throws(va({ escenas: [{ plano: 'general', efectos: [{ tipo: 'luz', capa: 'noche', a: 0, inicio: 0, fin: 1 }] }] }), /no tiene la luz "noche"/);
});
test('la caché borra lo más antiguo al pasar del límite, nunca lo que usa el vídeo', async () => {
  const { limpiarCache } = await import('../motor/render.mjs'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-')), pon = (n, horas) => { const f = path.join(d, n); fs.writeFileSync(f, Buffer.alloc(100)); const t = new Date(Date.now() - horas * 36e5); fs.utimesSync(f, t, t); return f; };
  const usado = pon('a.mkv', 9); pon('b.mkv', 8); pon('c.mkv', 1); pon('roto.mkv.tmp', 5); pon('ahora.mkv.tmp', 0); pon('nota.txt', 99);
  limpiarCache(d, new Set([usado]), 320); assert.deepEqual(fs.readdirSync(d).sort(), ['a.mkv', 'ahora.mkv.tmp', 'c.mkv', 'nota.txt']); fs.rmSync(d, { recursive: true });
});

test('bucle: el último plano acaba en el encuadre del primero, con el móvil fijo en la mesa y la figura fuera de la cuenta', async () => {
  const { dirigir } = await import('../motor/director.mjs'), g = JSON.parse(fs.readFileSync(path.join(raiz, 'proyectos/a-las-3-07/guion.json'))), p = validar(dirigir(g, { duracionVoz: () => 1 })), a = p.planos[0].camara.claves[0], z = p.planos.at(-1).camara.claves.at(-1);
  assert.deepEqual([a.pos, a.mira], [z.pos, z.mira]); assert.equal(p.planos.at(-1).objetos[0].pantalla.cambios.at(-1).hora, p.planos[0].objetos[0].pantalla.hora); assert.equal(p.planos[0].objetos[0].en, 'mundo');
  assert.ok(p.planos[8].camara.claves[0].pos[0] > 0, 'la cámara mira a Nora de frente aunque haya alguien detrás'); assert.equal(p.planos[5].planta, '3:07'); assert.ok(p.bucle);
});
test('los subtítulos siguen a las palabras oídas si son las mismas', async () => {
  const { afinar } = await import('../motor/subtitulos.mjs'), g = [{ texto: 'Hola, tú.', inicio: 2, fin: 3 }], w = [{ inicio: .3, fin: .5 }, { inicio: .6, fin: .9 }];
  assert.deepEqual(afinar(g, w), [{ texto: 'Hola, tú.', inicio: .3, fin: .9 }]); assert.deepEqual(afinar(g, w.slice(1)), g); assert.deepEqual(afinar(g, undefined), g);
});
test('los rótulos van aparte de los subtítulos', () => {
  const t = ass([], [1080, 1920], { fuente: 'Oswald', tamano: .056, margen_lateral: .09, altura: .17, max_letras_linea: 22 }, [{ texto: '¿Tú?', inicio: 1, fin: 2 }]); assert.match(t, /Dialogue: 1,0:00:01\.00,0:00:02\.00.*¿Tú\?/);
});
test('números: el control de voz da por buena la misma cifra en letra o en número', () => {
  assert.equal(enLetra(666), 'seiscientos sesenta y seis'); assert.equal(enLetra(100000), 'cien mil'); assert.equal(enLetra(1021), 'mil veintiuno');
});
test('subtítulos palabra a palabra: cifras, grupos y recuadro', () => {
  const texto = 'Nave con cien mil cápsulas y no hay nadie en ninguna.', letras = [...texto], t = { letras, inicio: letras.map((_, i) => i * .05), fin: letras.map((_, i) => i * .05 + .05) };
  const l = palabrasDe(t, null, { 'cien mil': '100.000' }), g = agrupar(l); assert.equal(l[2].texto, '100.000'); assert.ok(Math.abs(l[2].fin - l[2].inicio - .4) < .02);
  assert.ok(g.every(x => x.length > 1), 'ninguna palabra suelta'); assert.ok(medirTexto('MM', 50) > medirTexto('ii', 50));
  const dichas = 'Cada uno que me sigue se queda una cápsula, con su nombre grabado en el cristal.'.split(' ').map((texto, i) => ({ texto, inicio: i, fin: i + .9 })), h = agrupar(dichas); assert.deepEqual(h.flat(), dichas); assert.ok(h.every(x => !['una', 'en', 'su', 'el'].includes(x.at(-1).texto)), 'ningún grupo acaba en artículo o preposición');
  const a = assPalabras(g, [1080, 1920], { destaca: ['nadie'] }); assert.equal(a.match(/\\p1/g).length, 1); assert.match(a, /100\.000/); assert.doesNotMatch(a, /cien/);
});
test('ritmo de voz: acorta el audio y los tiempos a la vez, sin tocar la grabación', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ritmo-')), mp3 = path.join(dir, 'a.mp3'); ejecutar('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=300:duration=2', mp3]); const antes = fs.readFileSync(mp3);
  const v = { mp3, tiempos: { letras: ['a'], inicio: [1], fin: [2], palabras: [{ texto: 'a', inicio: 1, fin: 2 }] } }, r = aRitmo(v, 1.25, path.join(dir, 't'));
  assert.equal(r.tiempos.fin[0], 1.6); assert.equal(r.tiempos.palabras[0].inicio, .8); assert.ok(Math.abs(duracionDe(r.mp3) - 1.6) < .08);
  assert.deepEqual(fs.readFileSync(mp3), antes); assert.equal(v.tiempos.fin[0], 2); assert.equal(aRitmo(v, undefined, dir), v); fs.rmSync(dir, { recursive: true });
});
test('música espacial: cambia de carácter en el plano elegido y la tensión acaba en el golpe', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../motor/estilos.json', import.meta.url))).espacial.musica, n = musicaEspacial(m, [{ de: 0, a: 10, fuerza: 1 }, { de: 10, a: 25, fuerza: 1, inquieta: true, final: 22 }], 5);
  assert.ok(n.filter(x => x.tipo === 'colchon').every(x => x.inicio < 10)); assert.ok(n.filter(x => x.tipo === 'bruma').every(x => x.inicio >= 9.7)); assert.ok(n.some(x => x.tipo === 'latido')); const s = n.find(x => x.tipo === 'subida'); assert.ok(s.inicio + s.dur <= 22);
});
test('"?..." es una pausa para la voz y no se escribe', () => { const letras = [...'¿Quién?... Tú.'], t = { letras, inicio: letras.map((_, i) => i * .1), fin: letras.map((_, i) => i * .1 + .1) }; assert.deepEqual(palabrasDe(t, null, {}).map(w => w.texto), ['¿Quién?', 'Tú.']); });
test('mesa de cuatro: cenital, punto de vista, hombro elegido, cambio de foco, sin reflejo, negro y llegada al primer encuadre', async () => {
  const { dirigir } = await import('../motor/director.mjs'), gente = Object.fromEntries([['nora', 'pasillo'], ['leo', 'aparador'], ['amparo', 'ventana'], ['tomas', 'pared']].map(([n, s]) => [n, { nombre: n, color: '#ffffff', modelo: n, sitio: `silla-${s}`, ...(n === 'nora' && { sin_reflejo: true }), ...(n === 'amparo' && { manta: true }) }]));
  const escenas = [{ plano: 'cenital', dura: 2 }, { plano: 'hombro', a: 'tomas', sobre: 'amparo', dura: 2, foco: [{ t: 0, en: 'amparo' }, { t: 1, en: 'tomas' }] }, { plano: 'ojos', ojos: 'nora', ver_a: 'leo', dura: 2 }, { plano: 'negro', dura: 1 }, { plano: 'cenital', dura: 2, viene: { pos: [0, 2, 2], mira: [0, .8, 0] } }];
  const va = x => validar(dirigir(guion({ categoria: 'terror', escenario: 'comedor', personajes: gente, escenas: x }), { duracionVoz: () => 1 })), [cen, hom, ojo, neg, fin] = va(escenas).planos;
  assert.deepEqual(cen.quita, ['techo', 'lampara']); assert.equal(cen.actores.length, 4); assert.ok(cen.actores.find(a => a.personaje === 'nora').sin_reflejo); assert.deepEqual(cen.actores.map(a => a.sentado.manta), [false, false, true, false]);
  assert.ok(hom.camara.claves[0].pos[0] < -.7, 'la cámara va detrás de Amparo'); assert.deepEqual(hom.camara.claves.map(k => k.t), [0, 1, 2]); assert.ok(hom.camara.claves[0].foco[0] < 0 && hom.camara.claves[1].foco[0] > 0);
  assert.ok(!ojo.actores.some(a => a.personaje === 'nora') && ojo.actores.length === 3); assert.ok(neg.negro && !neg.actores); assert.deepEqual(fin.camara.claves.at(-1).pos, cen.camara.claves[0].pos); assert.deepEqual(fin.camara.claves[0].pos, [0, 2, 2]);
  assert.throws(() => va([{ plano: 'ojos', dura: 1 }]), /ojos/);
});
test('lluvia, trueno, cubiertos, reloj y música grave suenan sin saturar', async () => {
  const { escribirSonidos } = await import('../motor/sonidos.mjs'), f = path.join(os.tmpdir(), `ruido-${process.pid}.wav`);
  for (const tipo of ['lluvia', 'trueno', 'cubierto', 'reloj', 'grave']) { const b = fs.readFileSync(escribirSonidos([{ tipo, inicio: 0, dur: 2, vol: 1 }], 2, 3, f)); let p = 0; for (let i = 44; i < b.length; i += 4) p = Math.max(p, Math.abs(b.readFloatLE(i))); assert.ok(p > .05 && p < 2.5, `${tipo}: pico ${p}`); }
  fs.rmSync(f);
});
test('ciudad: el plano llega al motor con sus ventanas, sus piezas existen y el bucle vuelve al primer encuadre', async () => {
  const { leerJSON } = await import('../motor/util.mjs'), { dirigir } = await import('../motor/director.mjs'), RAIZ = path.resolve(import.meta.dirname, '..'), e = leerJSON(path.join(RAIZ, 'biblioteca/escenarios/ciudad/escenario.json')), p = validar(dirigir(leerJSON(path.join(RAIZ, 'proyectos/ventana-404/guion.json')), { duracionVoz: () => 1 }));
  for (const o of e.objetos) { const d = path.join(RAIZ, 'biblioteca/objetos', o), q = leerJSON(path.join(d, 'objeto.json')); for (const k of ['luna', 'ambar', 'sol']) assert.ok(fs.existsSync(path.join(d, q.pases.cuerpo[k])), `${o}: falta ${k}`); }
  assert.equal(p.planos.length, 11); assert.equal(Math.round(p.planos.reduce((n, x) => n + x.duracion, 0)), 54); assert.equal(p.subtitulos.tam, .033);
  for (const x of p.planos) { const c = x.ciudad; assert.ok(c, x.id); for (const n of [...(c.especiales ?? []), ...(c.siluetas ?? []), ...(c.calcas ?? [])].map(q => q.ventana)) assert.ok(e.ciudad.ventanas[n], `${x.id}: ventana ${n}`); assert.ok((c.cambios ?? []).length <= 6 && (c.especiales ?? []).length <= 6); }
  const a = p.planos[0].camara.claves[0], b = p.planos.at(-1).camara.claves.at(-1); assert.deepEqual([a.pos, a.mira, a.fov], [b.pos, b.mira, b.fov]);
});

test('la música se corta en seco en el plano que calla y vuelve después', async () => {
  const { musicaEspacial } = await import('../motor/musica.mjs'), { escribirSonidos } = await import('../motor/sonidos.mjs'), m = JSON.parse(fs.readFileSync('motor/estilos.json')).ciudad.musica, f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mus-')), 'm.wav');
  escribirSonidos(musicaEspacial(m, [{ de: 0, a: 4, fuerza: 1 }, { de: 4, a: 6, fuerza: 1, calla: true }, { de: 6, a: 10, fuerza: 1, inquieta: true }], 7), 10, 7, f);
  const b = fs.readFileSync(f), x = new Float32Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)), hz = b.readUInt32LE(24), pico = (a, z) => { let p = 0; for (let i = Math.round(a * hz); i < z * hz; i++) p = Math.max(p, Math.abs(x[i])); return p; };
  assert.ok(pico(3.5, 3.98) > .01); assert.equal(pico(4.001, 5.99), 0); assert.ok(pico(6.1, 7) > .01);
});

test('viento, interruptor, farola, oleada, tren, zumbido y amanecer suenan sin saturar', async () => {
  const { escribirSonidos } = await import('../motor/sonidos.mjs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ciu-'));
  for (const tipo of ['viento', 'clic', 'farola', 'oleada', 'tren', 'zumbido', 'amanecer']) { const f = path.join(dir, tipo + '.wav'); escribirSonidos([{ tipo, inicio: 0, dur: 3, vol: 1 }], 3.5, 5, f); const b = fs.readFileSync(f), x = new Float32Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)); let p = 0; for (const v of x) { assert.ok(Number.isFinite(v), tipo); p = Math.max(p, Math.abs(v)); } assert.ok(p > .05 && p < 2.5, `${tipo}: ${p}`); }
});

test('cara elástica: cada gesto usa deformaciones que Vega y Óscar tienen, y los demás personajes no las necesitan', async () => {
  const { EMOCIONES } = await import('../motor/actores.js'), sueltas = ['parpado', 'abre', 'pupila', 'estira', 'temblor'], lee = n => JSON.parse(fs.readFileSync(new URL(`../biblioteca/personajes/${n}/personaje.json`, import.meta.url)));
  for (const n of ['vega', 'oscar']) {
    const p = lee(n), piel = p.partes.find(x => x.nombre === 'piel').defs.map(d => d.nombre); assert.ok(p.elastico);
    for (const [e, g] of Object.entries(EMOCIONES)) for (const k of Object.keys(g)) assert.ok(sueltas.includes(k) || piel.includes(k), `${n}: a "${e}" le falta la deformación "${k}"`);
    assert.ok(p.partes.find(x => x.nombre === 'ojo').defs.some(d => d.nombre === 'pupila')); for (const f of ['relajada', 'abierta', 'agarre', 'tubo', 'puntero']) assert.ok(p.partes.some(x => x.nombre === 'mano-' + f), `${n} no tiene la mano "${f}"`);
  }
  assert.ok(!lee('leo').elastico);
});
test('música de comedia: el saxo suena, no satura y la trastada también', async () => {
  const m = await import('../motor/comedia.mjs'); for (const f of [m.balada, m.trastada]) { const x = new Float32Array(3 * m.FM); f(x, .1); const y = m.sala(x), pico = y.reduce((a, b) => Math.max(a, Math.abs(b)), 0); assert.ok(pico > .1 && pico < 1, `pico ${pico}`); assert.ok(y.every(Number.isFinite)); }
});

test('comedia: el guion llega al motor con puestos, poses, objetos, bocadillos y marcadores que recuerdan su valor', async () => {
  const { dirigir } = await import('../motor/director.mjs'), { UTILES } = await import('../motor/utileria.js'), lee = f => JSON.parse(fs.readFileSync(path.join(raiz, f))), g = () => lee('proyectos/ascensor-dia-1/guion.json'), va = q => validar(dirigir(q, { duracionVoz: () => 1 })), p = va(g()), poses = lee('motor/poses.json');
  assert.equal(p.planos.length, 25); const s = p.planos.reduce((n, q) => n + q.duracion, 0); assert.ok(s >= 55 && s <= 60, `${s} s`);
  for (const q of p.planos) {
    for (const u of q.utileria ?? []) { assert.ok(UTILES.includes(u.objeto), `${q.id}: ${u.objeto}`); if (u.mano) assert.ok(q.actores.some(a => a.personaje === u.mano.actor), `${q.id}: nadie sujeta ${u.objeto}`); }
    for (const b of q.vinetas?.bocadillos ?? []) if (typeof b.cola === 'string') assert.ok(q.actores.some(a => a.personaje === b.cola), `${q.id}: bocadillo sin dueño`);
  }
  const val = (q, id) => q.vinetas.marcadores.lista.find(m => m.id === id).valor, con = p.planos.filter(q => q.vinetas?.marcadores); assert.equal(val(con[0], 'sospecha'), '0 %'); assert.equal(val(con.at(-1), 'sospecha'), '40 %'); assert.equal(val(con.at(-1), 'oscar'), '0');
  for (const [n, q] of Object.entries(poses)) if (n[0] !== '_') for (const l of ['izq', 'der']) if (q[l]) assert.ok([q[l].en, q[l].palma, q[l].dedos].every(v => v.length === 3 && v.every(Number.isFinite)), n);
  const mal = g(); mal.escenas[0].gente[0].puesto = 'luna'; assert.throws(() => va(mal), /luna/); const mal2 = g(); mal2.escenas[0].gente[0].actua[0].pose = 'volar'; assert.throws(() => va(mal2), /volar/);
});
test('subtítulos de comedia: las palabras destacadas van en su color, nada se sale de la pantalla y cada plano manda en su altura', () => {
  const w = (texto, inicio, altura) => ({ texto, inicio, fin: inicio + .3, altura }), gr = agrupar([w('Vega', 0, .25), w('llama', .4, .25), w('al', .7, .25), w('técnico.', 1, .25), w('Electroencefalografista', 3, .11), w('extraordinariamente.', 3.4, .11)], 17), t = assComedia(gr, [1080, 1920], { destaca: { 'técnico': '#ffd34d' } }), l = t.split('\n').filter(x => x.startsWith('Dialogue'));
  assert.equal(l.length, 6); assert.ok(l[3].includes('&H4dd3ff&') && !l[0].includes('&H4dd3ff&')); const ys = l.map(x => Number(x.match(/pos\((\d+),(\d+)\)/)[2])); assert.ok(ys[5] > ys[3]);
  for (const x of l) { const c = Number(x.match(/pos\((\d+)/)[1]), px = Number(x.match(/\\fs(\d+)/)[1]) / 1.2, a = medirTexto(x.split('}').at(-1), px); assert.ok(c - a / 2 > 20 && c + a / 2 < 1060, x); }
});

test('gags: cada sonido suena sin saturar y está permitido en los guiones', async () => {
  const { GAGS } = await import('../motor/gags.mjs'), { escribirSonidos } = await import('../motor/sonidos.mjs'), q = JSON.parse(fs.readFileSync(path.join(raiz, 'esquemas/proyecto.schema.json'))).properties.planos.items.properties, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gag-'));
  for (const tipo of Object.keys(GAGS)) { assert.ok(q.ruidos.items.properties.tipo.enum.includes(tipo), tipo); const f = path.join(dir, tipo + '.wav'); escribirSonidos([{ tipo, inicio: 0, dur: 1.2, vol: 1 }], 2, 5, f); const b = fs.readFileSync(f), x = new Float32Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)); let p = 0; for (const v of x) { assert.ok(Number.isFinite(v), tipo); p = Math.max(p, Math.abs(v)); } assert.ok(p > .05 && p < 3, `${tipo}: ${p}`); }
  fs.rmSync(dir, { recursive: true });
});
test('música por piezas: cada una suena en su tramo y la que corta deja silencio', async () => {
  const { musicaPorPiezas, piezasMusica } = await import('../motor/gags.mjs'), hz = 48000, pico = (x, a, b) => { let p = 0; for (let i = Math.round(a * hz); i < b * hz; i++) p = Math.max(p, Math.abs(x[i])); return p; };
  for (const pieza of piezasMusica) { const x = musicaPorPiezas([{ pieza, de: .5, a: 3, corta: true }], 4); assert.equal(pico(x, 0, .49), 0); assert.ok(pico(x, .5, 3) > .05 && pico(x, .5, 3) < 1.6, pieza); assert.equal(pico(x, 3.001, 4), 0); }
});
test('trozos de una toma: repetir uno hace un tartamudeo y los tiempos siguen al sonido', async () => {
  const { enTrozos } = await import('../motor/voz.mjs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tro-')), mp3 = path.join(dir, 'toma.mp3'); ejecutar('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=f=300:d=1', mp3]);
  const v = { mp3, tiempos: { texto: 'Hola', letras: [...'Hola'], inicio: [.2, .3, .4, .5], fin: [.3, .4, .5, .6] } }, r = enTrozos(v, [[.2, .4], [.2, .8]], dir); assert.equal(r.tiempos.letras.join(''), 'HoHola'); assert.ok(Math.abs(r.tiempos.inicio[2] - .2) < 1e-6); assert.ok(Math.abs(duracionDe(r.mp3) - .8) < .02); assert.equal(enTrozos(v, undefined, dir), v); fs.rmSync(dir, { recursive: true });
});
