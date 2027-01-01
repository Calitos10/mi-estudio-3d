// Dibuja cada plano por trozos de 2 segundos. Cada trozo queda guardado: si se corta, continúa.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { ErrorEstudio, huella, leerJSON } from './util.mjs';
const RAIZ = path.resolve(import.meta.dirname, '..'), ORIGEN = 'http://estudio.local';
export const CHROME = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f) && fs.statSync(f).isFile());
const TROZO = 60;

export async function renderizar({ planos, tam, fps, semilla, cache, aviso = () => { } }) {
  if (!CHROME) throw new ErrorEstudio('No encuentro Chrome. Indica su ruta en la variable CHROME.');
  fs.mkdirSync(cache, { recursive: true });
  const js = Buffer.from((await build({ entryPoints: [path.join(RAIZ, 'motor/pagina.js')], bundle: true, write: false, minify: true })).outputFiles[0].contents);
  const salidas = [], pendientes = []; let hechos = 0, reutilizados = 0;
  for (const { dialogos, altura_subtitulos, sonido, ruidos, silencio, sujeto, conjunto, rotulos, corte, ...plano } of planos) { // el diálogo no cambia la imagen
    const dir = path.join(RAIZ, 'biblioteca/escenarios', plano.escenario);
    if (!fs.existsSync(path.join(dir, 'escenario.json'))) throw new ErrorEstudio(`No existe el escenario "${plano.escenario}" en la biblioteca.`);
    const escenario = leerJSON(path.join(dir, 'escenario.json')), objetos = {}, extra = [];
    for (const { objeto } of plano.objetos ?? []) {
      const d = path.join(RAIZ, 'biblioteca/objetos', objeto);
      if (!fs.existsSync(path.join(d, 'objeto.json'))) throw new ErrorEstudio(`No existe el objeto "${objeto}" en la biblioteca.`);
      objetos[objeto] = leerJSON(path.join(d, 'objeto.json')); extra.push(objetos[objeto], fs.readFileSync(path.join(d, objetos[objeto].modelo)), ...(plano.objetos.find(q => q.objeto === objeto).pantalla?.fotos ?? []).map(f => fs.readFileSync(path.join(d, 'fotos', f))), ...(objetos[objeto].reflejo ? [fs.readFileSync(path.join(d, objetos[objeto].reflejo))] : []));
    }
    for (const objeto of susObjetos(escenario, plano)) { const d = path.join(RAIZ, 'biblioteca/objetos', objeto), q = objetos[objeto] = leerObjeto(objeto); extra.push(q, ...[q.modelo, q.lejos, ...Object.values(q.pases ?? {}).flatMap(x => Object.values(x))].filter(Boolean).map(f => fs.readFileSync(path.join(d, f)))); }
    if (plano.espacio?.ojo_de_buey) extra.push(fs.readFileSync(path.join(RAIZ, 'biblioteca/objetos/nave/fotos', plano.espacio.ojo_de_buey.foto)));
    for (const f of plano.submarino?.movil?.fotos ?? []) extra.push(fs.readFileSync(path.join(RAIZ, 'biblioteca/objetos/mano-pulgar/fotos', f)));
    const actores = losActores(plano); for (const [n, d] of Object.entries(actores)) extra.push(d, fs.readFileSync(path.join(RAIZ, 'biblioteca/personajes', n, d.modelo)));
    const luces = escenario.vivo ? (escenario.texturas ?? []).map(f => path.relative(dir, path.join(RAIZ, 'biblioteca', f))) : escenario.pases ? Object.values(escenario.pases).flatMap(x => Object.values(x)) : escenario.luz ? [escenario.luz] : [];
    const id = huella(js, plano, escenario, escenario.modelo ? fs.readFileSync(path.join(dir, escenario.modelo)) : '', ...luces.map(f => fs.readFileSync(path.join(dir, f))), ...extra, tam, fps, semilla);
    const total = Math.round(plano.duracion * fps);
    for (let a = 0; a < total; a += TROZO) {
      const b = Math.min(total, a + TROZO), f = path.join(cache, `${id}-${a}-${b}.mkv`); salidas.push(f);
      if (fs.existsSync(f)) { fs.utimesSync(f, new Date(), new Date()); reutilizados++; } else if (pendientes.some(x => x.f === f)) reutilizados++;
      else pendientes.push({ f, a, b, total, id, plano, datos: { plano, escenario, objetos, actores, tam, semilla } });
    }
  }
  limpiarCache(cache, new Set(salidas));
  // Varios navegadores a la vez, dejando un núcleo libre. Cada trozo es independiente del resto.
  const n = Math.min(pendientes.length, Number(process.env.ESTUDIO_PROCESOS) || Math.min(3, Math.max(1, os.availableParallelism() - 1)));
  const trabajador = async () => {
    const abre = () => chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    let nav = await abre();
    try {
      let pag, de;
      for (let x; x = pendientes.shift();) {
        try {
          if (de !== x.id) { await pag?.close(); pag = await abrir(nav, js, x.datos); de = x.id; }
          await dibujarTrozo(pag, x, fps);
        } catch (e) { // si el navegador se cae, se abre otro y se repite el trozo una vez
          if (x.repetido || e instanceof ErrorEstudio) throw e;
          aviso(`${x.plano.id}: el navegador ha fallado, repito el trozo.`); pendientes.unshift({ ...x, repetido: true }); await nav.close().catch(() => { }); nav = await abre(); pag = de = undefined; continue;
        }
        hechos++; aviso(`${x.plano.id}: fotogramas ${x.a + 1}-${x.b} de ${x.total}`);
      }
    } finally { await nav.close(); }
  };
  const r = await Promise.allSettled(Array.from({ length: n }, trabajador)), mal = r.find(x => x.status === 'rejected');
  if (mal) throw mal.reason;
  return { trozos: salidas, hechos, reutilizados };
}
// La caché no crece sin fin: fuera los restos a medias y, si pasa del límite, lo más antiguo que no use este vídeo.
export function limpiarCache(cache, enUso, limite = 3e9) {
  const f = fs.readdirSync(cache).filter(n => /\.mkv(\.tmp)?$/.test(n)).map(n => { const ruta = path.join(cache, n), s = fs.statSync(ruta); return { ruta, tam: s.size, uso: s.mtimeMs }; }).sort((a, b) => a.uso - b.uso);
  let total = f.reduce((n, x) => n + x.tam, 0), borrados = 0; const viejo = Date.now() - 36e5;
  for (const x of f) if (x.ruta.endsWith('.tmp') ? x.uso < viejo : total > limite && !enUso.has(x.ruta)) { fs.rmSync(x.ruta, { force: true }); total -= x.tam; borrados++; }
  return borrados;
}
async function dibujarTrozo(pag, { f, a, b }, fps) {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-threads', '2', '-f', 'matroska', f + '.tmp'], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; ff.stderr.on('data', d => err += d); ff.stdin.on('error', () => { });
  const cierre = once(ff, 'close');
  try {
    for (let i = a; i < b; i++) {
      await pag.evaluate(t => window.dibujar(t), i / fps);
      if (!ff.stdin.write(await pag.screenshot({ type: 'png' }))) await Promise.race([once(ff.stdin, 'drain'), cierre]);
      if (ff.exitCode !== null) break;
    }
  } catch (e) { ff.kill(); throw e; }
  ff.stdin.end(); const [cod] = await cierre;
  if (cod !== 0) throw new ErrorEstudio('No se ha podido guardar el plano: ' + err);
  fs.renameSync(f + '.tmp', f);
}
// Fotogramas sueltos para revisar una imagen sin hacer el vídeo.
export async function muestras({ plano, tam, semilla, tiempos, carpeta }) {
  const js = Buffer.from((await build({ entryPoints: [path.join(RAIZ, 'motor/pagina.js')], bundle: true, write: false, minify: true })).outputFiles[0].contents);
  const escenario = leerJSON(path.join(RAIZ, 'biblioteca/escenarios', plano.escenario, 'escenario.json')), objetos = Object.fromEntries((plano.objetos ?? []).map(q => [q.objeto, leerJSON(path.join(RAIZ, 'biblioteca/objetos', q.objeto, 'objeto.json'))])); for (const n of susObjetos(escenario, plano)) objetos[n] = leerObjeto(n);
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const { dialogos, ...p } = plano, pag = await abrir(nav, js, { plano: p, escenario, objetos, actores: losActores(p), tam, semilla }), r = [];
    for (const t of tiempos) { await pag.evaluate(x => window.dibujar(x), t); const f = path.join(carpeta, `${plano.id}-${t.toFixed(2)}.png`); await pag.screenshot({ path: f }); r.push(f); }
    return r;
  } finally { await nav.close(); }
}
const leerObjeto = n => { const f = path.join(RAIZ, 'biblioteca/objetos', n, 'objeto.json'); if (!fs.existsSync(f)) throw new ErrorEstudio(`No existe el objeto "${n}" en la biblioteca.`); return leerJSON(f); };
// Objetos que trae puestos el escenario (cápsulas, nave...) y los que añade el plano.
const susObjetos = (e, p) => [...new Set([...(e.objetos ?? []), ...(e.repetidos ?? []).map(q => q.objeto), ...(e.conjuntos ?? []).map(q => q.objeto), ...(p.espacio?.barras ? ['barra-cierre'] : []), ...delSubmarino(p.submarino)])];
// Cada plano del submarino carga solo las piezas que usa: así, al cambiar una, no se repiten los demás planos.
export const delSubmarino = (d = {}) => [d.pasillo && ['sub-pasillo', d.pasillo.camarote && 'sub-camarote', d.pasillo.manometro && 'sub-manometro', ...(d.pasillo.pozo ? ['sub-galeria', 'sub-galeria-lejos', 'sub-escalera', 'sub-balcon'] : [])], d.compuerta && ['marco', 'hoja', 'volante', 'perno'].map(n => 'sub-compuerta-' + n), d.placa && ['sub-placa'], d.seccion && ['sub-sec-camarote', 'sub-sec-ojos', 'sub-sec-maquinas'], d.movil && ['mano-pulgar'], d.mar?.vida && [d.mar.vida.rape && 'rape', d.mar.vida.calamares && 'calamar', d.mar.vida.pepinos && 'pepino-mar', d.mar.vida.peces && 'pez']].flat().filter(Boolean);
function losActores(plano) {
  return Object.fromEntries([...(plano.actores ?? []), ...(plano.ciudad?.siluetas ?? [])].map(({ modelo }) => {
    const f = path.join(RAIZ, 'biblioteca/personajes', modelo, 'personaje.json'); if (!fs.existsSync(f)) throw new ErrorEstudio(`No existe el personaje "${modelo}" en la biblioteca.`);
    return [modelo, leerJSON(f)];
  }));
}
// Mide varios planos en pequeño, tres a la vez. Devuelve las medidas en el mismo orden.
export async function medirPlanos({ planos, semilla, tam = [270, 480] }) {
  const js = Buffer.from((await build({ entryPoints: [path.join(RAIZ, 'motor/pagina.js')], bundle: true, write: false, minify: true })).outputFiles[0].contents), cola = [...planos.entries()], sale = [];
  await Promise.all(Array.from({ length: Math.min(3, planos.length) }, async () => {
    const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    try { for (let x; x = cola.shift();) { const [i, { dialogos, ...p }] = x, escenario = leerJSON(path.join(RAIZ, 'biblioteca/escenarios', p.escenario, 'escenario.json')), pag = await abrir(nav, js, { plano: p, escenario, objetos: Object.fromEntries((p.objetos ?? []).map(q => [q.objeto, leerJSON(path.join(RAIZ, 'biblioteca/objetos', q.objeto, 'objeto.json'))])), actores: losActores(p), tam, semilla }); sale[i] = []; for (const k of [.15, .55, .92]) sale[i].push(await pag.evaluate(t => { window.dibujar(t); return window.medir(); }, k * p.duracion)); await pag.close(); } } finally { await nav.close(); }
  }));
  return sale;
}
async function abrir(nav, js, datos) {
  const p = await nav.newPage({ viewport: { width: datos.tam[0], height: datos.tam[1] } });
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin !== ORIGEN) return r.abort();
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><style>@font-face{font-family:Oswald;src:url(/motor/fuentes/Oswald-SemiBold.ttf)}@font-face{font-family:Figtree;font-weight:800;src:url(/motor/fuentes/Figtree-ExtraBold.ttf)}@font-face{font-family:Figtree;font-weight:500;src:url(/motor/fuentes/Figtree-Medium.ttf)}*{margin:0}canvas{display:block}</style><body>' });
    const f = path.join(RAIZ, decodeURIComponent(u.pathname));
    return ['biblioteca', 'motor/fuentes'].some(x => f.startsWith(path.join(RAIZ, x) + path.sep)) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
  });
  p.on('pageerror', e => console.error('Navegador: ' + e.message)); p.on('console', m => m.type() === 'error' && console.error('Navegador: ' + m.text()));
  await p.goto(ORIGEN + '/'); await p.addScriptTag({ content: js.toString() });
  await p.evaluate(d => window.preparar(d), datos);
  return p;
}
