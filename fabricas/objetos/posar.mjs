// Uso: node posar.mjs carpeta   -> un .json por durmiente, con su malla en la postura de dormir
import fs from 'node:fs'; import path from 'node:path'; import { build } from 'esbuild'; import { chromium } from 'playwright-core';
import { abrir, CHROME } from '../../motor/render.mjs';
const R = path.resolve(import.meta.dirname, '../..'), sal = process.argv[2]; fs.mkdirSync(sal, { recursive: true });
const js = Buffer.from((await build({ entryPoints: [path.join(import.meta.dirname, 'posar_pagina.js')], bundle: true, write: false })).outputFiles[0].contents), nav = await chromium.launch({ executablePath: CHROME });
const pag = await abrir(nav, js, { tam: [64, 64] });
for (const m of ['alba', 'hugo', 'nora', 'tomas', 'amparo', 'leo']) {
  const ficha = JSON.parse(fs.readFileSync(path.join(R, 'biblioteca/personajes', m, 'personaje.json'))), A = ficha.altura, h = A - .555 - (m === 'tomas' ? .02 : 0), zm = m === 'tomas' ? .215 : m === 'amparo' ? .165 : .15, an = m === 'tomas' ? 1.45 : 1;
  const datos = { modelo: m, pos: [0, 0], giro: 0, emociones: [{ t: 0, emocion: 'dormido', fuerza: 1.25 }], cabeza: [{ t: 0, giro: [3, 0, m === 'hugo' ? 7 : m === 'nora' ? -6 : 0] }], mira: [{ t: 0, a: [0, -12] }],
    manos: [{ t: 0, dura: .01, lado: 'izq', en: [.075 * an, h, zm], dedos: [-1, -.30, .10], palma: [0, 0, -1] }, { t: 0, dura: .01, lado: 'der', en: [-.075 * an, h - .07, zm + .012], dedos: [1, -.25, .10], palma: [0, 0, -1] }] };
  if (m === 'alba') { const q = await pag.evaluate(d => window.posar(d), { ficha, datos: { ...datos, emociones: [{ t: 0, emocion: 'calma', fuerza: .5 }], cabeza: [{ t: 0, giro: [-1, 0, 0] }], mira: [{ t: 0, a: [0, 1] }] } }); fs.writeFileSync(path.join(sal, 'alba-abre.json'), JSON.stringify({ partes: q, altura: A })); }
  const p = await pag.evaluate(d => window.posar(d), { ficha, datos }); const n = ficha.partes.map(x => x.nombre); fs.writeFileSync(path.join(sal, m + '.json'), JSON.stringify({ partes: p, altura: A })); console.log(m, p.length, n.join());
}
await nav.close();
