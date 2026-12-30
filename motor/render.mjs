// Dibuja cada plano por trozos de 2 segundos. Cada trozo queda guardado: si se corta, continúa.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { ErrorEstudio, huella, leerJSON } from './util.mjs';
const RAIZ = path.resolve(import.meta.dirname, '..'), ORIGEN = 'http://estudio.local';
const CHROME = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f) && fs.statSync(f).isFile());
const TROZO = 60;

export async function renderizar({ planos, tam, fps, semilla, cache, aviso = () => { } }) {
  if (!CHROME) throw new ErrorEstudio('No encuentro Chrome. Indica su ruta en la variable CHROME.');
  fs.mkdirSync(cache, { recursive: true });
  const js = Buffer.from((await build({ entryPoints: [path.join(RAIZ, 'motor/pagina.js')], bundle: true, write: false, minify: true })).outputFiles[0].contents);
  const salidas = []; let nav, hechos = 0, reutilizados = 0;
  try {
    for (const { dialogos, ...plano } of planos) { // el diálogo no cambia la imagen
      const dir = path.join(RAIZ, 'biblioteca/escenarios', plano.escenario);
      if (!fs.existsSync(path.join(dir, 'escenario.json'))) throw new ErrorEstudio(`No existe el escenario "${plano.escenario}" en la biblioteca.`);
      const escenario = leerJSON(path.join(dir, 'escenario.json'));
      const id = huella(js, plano, escenario, fs.readFileSync(path.join(dir, escenario.modelo)), fs.readFileSync(path.join(dir, escenario.luz)), tam, fps, semilla);
      const total = Math.round(plano.duracion * fps); let pag;
      for (let a = 0; a < total; a += TROZO) {
        const b = Math.min(total, a + TROZO), f = path.join(cache, `${id}-${a}-${b}.mkv`); salidas.push(f);
        if (fs.existsSync(f)) { reutilizados++; continue; }
        nav ??= await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
        pag ??= await abrir(nav, js, { plano, escenario, tam, semilla });
        const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-threads', '2', '-f', 'matroska', f + '.tmp'], { stdio: ['pipe', 'ignore', 'pipe'] });
        let err = ''; ff.stderr.on('data', d => err += d); ff.stdin.on('error', () => { });
        const cierre = once(ff, 'close');
        for (let i = a; i < b; i++) {
          await pag.evaluate(t => window.dibujar(t), i / fps);
          if (!ff.stdin.write(await pag.screenshot({ type: 'png' }))) await Promise.race([once(ff.stdin, 'drain'), cierre]);
          if (ff.exitCode !== null) break;
        }
        ff.stdin.end(); const [cod] = await cierre;
        if (cod !== 0) throw new ErrorEstudio('No se ha podido guardar el plano: ' + err);
        fs.renameSync(f + '.tmp', f); hechos++; aviso(`${plano.id}: ${b}/${total} fotogramas`);
      }
      await pag?.close();
    }
  } finally { await nav?.close(); }
  return { trozos: salidas, hechos, reutilizados };
}
async function abrir(nav, js, datos) {
  const p = await nav.newPage({ viewport: { width: datos.tam[0], height: datos.tam[1] } });
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin !== ORIGEN) return r.abort();
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><style>*{margin:0}canvas{display:block}</style><body>' });
    const f = path.join(RAIZ, decodeURIComponent(u.pathname));
    return f.startsWith(path.join(RAIZ, 'biblioteca') + path.sep) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
  });
  await p.goto(ORIGEN + '/'); await p.addScriptTag({ content: js.toString() });
  await p.evaluate(d => window.preparar(d), datos);
  return p;
}
