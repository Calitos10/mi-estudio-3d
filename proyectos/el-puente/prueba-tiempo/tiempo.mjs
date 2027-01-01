// node proyectos/el-puente/prueba-tiempo/tiempo.mjs <carpeta>: los tres planos tipo a 1080 x 1920, tres navegadores a la vez, como en el vídeo.
import path from 'node:path'; import fs from 'node:fs'; import { build } from 'esbuild'; import { chromium } from 'playwright-core'; import { CHROME } from '../../../motor/render.mjs';
const sale = process.argv[2] ?? 'sale'; fs.mkdirSync(sale, { recursive: true }); const js = (await build({ entryPoints: [path.join(import.meta.dirname, 'puente.js')], bundle: true, write: false, minify: true })).outputFiles[0].text;
const V = {
  corre: { fov: 62, sigue: true, pos: [[.25, .42, 60], [.1, .42, 40]], mira: [[0, .5, 40], [0, .5, 20]], foco: 5, desenfoque: .003 },
  aereo: { fov: 50, pos: [[40, 42, -60], [46, 48, -70]], mira: [[2, -6, 90], [2, -6, 90]], foco: 120, desenfoque: 0.001 },
  frente: { fov: 50, noche: true, corta: 0, otro: -9, sigue: true, faro: .9, espesa: .35, pos: [[.5, 2.0, 5.6], [.4, 1.9, 5]], mira: [[0, .5, -9], [0, .5, -9]], foco: 9, desenfoque: .004 } };
const una = async n => { const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('console', m => m.type() === 'error' && console.error(n, m.text())); p.on('pageerror', e => console.error(n, e.message));
  await p.setContent('<style>*{margin:0}canvas{display:block}</style><body>'); await p.addScriptTag({ content: js }); const a = Date.now(); await p.evaluate(v => window.preparar({ w: 1080, h: 1920, vista: v }), V[n]); await p.evaluate(() => window.dibujar(0)); await p.screenshot(); const b = Date.now(), N = 8;
  for (let i = 1; i <= N; i++) { await p.evaluate(t => window.dibujar(t), i / 30); await p.screenshot({ path: path.join(sale, `${n}.png`) }); } console.log(n, 'preparar', b - a, 'ms; por fotograma', Math.round((Date.now() - b) / N), 'ms'); await nav.close(); };
await Promise.all((process.argv[3]?.split(',') ?? Object.keys(V)).map(una));
