// Mide cuánto tarda un fotograma de cada tipo a 1080 x 1920. Uso: node proyectos/nugget/prueba-tiempo/tiempo.mjs <carpeta> [plano...]
import { build } from 'esbuild'; import { chromium } from 'playwright-core'; import path from 'node:path'; import { CHROME } from '../../../motor/render.mjs';
const [sale, ...cuales] = process.argv.slice(2), js = (await build({ entryPoints: [path.join(import.meta.dirname, 'pradera.js')], bundle: true, write: false, minify: true })).outputFiles[0].text;
for (const n of cuales.length ? cuales : ['cara', 'leon', 'estampida', 'aerea', 'ejercito', 'paso']) {
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.error(e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text().slice(0, 1500))); await p.setContent('<style>*{margin:0}canvas{display:block}</style><body>'); await p.addScriptTag({ content: js });
  let a = Date.now(); await p.evaluate(x => { window.preparar(x, 1080, 1920); window.dibujar(1); }, n); const prep = Date.now() - a; await p.screenshot({ path: path.join(sale, n + '.png') });
  a = Date.now(); for (let i = 1; i <= 5; i++) { await p.evaluate(t => window.dibujar(t), 1 + i / 30); await p.screenshot({ type: 'png' }); } console.log(`${n}: preparar ${prep} ms, por fotograma ${(Date.now() - a) / 5 | 0} ms`); if (n === 'paso') for (let i = 0; i < 6; i++) { await p.evaluate(t => window.dibujar(t), 1 + i * .0805); await p.screenshot({ path: path.join(sale, `paso-${i}.png`) }); } await nav.close();
}
