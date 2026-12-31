// Congela a un personaje en una postura y lo guarda como malla quieta, para meterlo en un decorado con su luz calculada.
// Uso: node fabricas/personajes/posar.mjs postura.json salida.json
// postura: { modelo, actor: {lo mismo que en "actores" de proyecto.json}, giro: [x, y, z] en grados, partes: { nombre: {color, rug, tex, reduce} | null } }
import fs from 'node:fs'; import path from 'node:path'; import { build } from 'esbuild'; import { chromium } from 'playwright-core'; import { CHROME } from '../../motor/render.mjs';
const RAIZ = path.resolve(import.meta.dirname, '../..'), [f, sal] = process.argv.slice(2), d = JSON.parse(fs.readFileSync(f));
const js = (await build({ stdin: { resolveDir: RAIZ, contents: `import * as T from 'three'; import { crearActor } from './motor/actores.js';
  window.posar = async (def, q) => { const a = await crearActor(def, { modelo: q.modelo, ...q.actor }, 1); a.raiz.updateMatrixWorld(true); a.animar(q.t ?? 5, new T.Vector3(0, 1.4, 3)); a.raiz.updateMatrixWorld(true);
    const giro = new T.Matrix4().makeRotationFromEuler(new T.Euler(...q.giro.map(x => x * Math.PI / 180), 'YXZ')), sale = [], v = new T.Vector3(); let n = 0;
    a.raiz.traverse(o => { if (!o.isMesh) return; for (let k = o; k; k = k.parent) if (!k.visible) return; o.skeleton?.update(); const m = o.isSkinnedMesh ? giro.clone().multiply(o.matrixWorld) : giro.clone().multiply(o.matrixWorld), g = o.geometry, pos = []; for (let i = 0; i < g.attributes.position.count; i++) { o.getVertexPosition(i, v).applyMatrix4(m); pos.push(+v.x.toFixed(5), +v.y.toFixed(5), +v.z.toFixed(5)); }
      const c = g.attributes.color, k = [0, 0, 0], tinte = Array.from(c.array, x => +x.toFixed(3)); for (let i = 0; i < c.count; i++) for (let j = 0; j < 3; j++) k[j] += c.array[i * 3 + j] / c.count; const ind = Array.from(g.index.array); if (m.determinant() < 0) for (let i = 0; i < ind.length; i += 3) [ind[i], ind[i + 1]] = [ind[i + 1], ind[i]];
      sale.push({ n: n++, nombre: o.userData.parte, color: '#' + new T.Color(...k).getHexString(), rug: o.material.roughness, pos, ind, tinte }); }); return sale; };` }, bundle: true, write: false })).outputFiles[0].text;
const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await nav.newPage();
await p.route('**/*', r => { const x = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname)); return x.startsWith(path.join(RAIZ, 'biblioteca') + path.sep) && fs.existsSync(x) && fs.statSync(x).isFile() ? r.fulfill({ path: x }) : r.fulfill({ contentType: 'text/html', body: '<body>' }); });
await p.goto('http://estudio.local/'); await p.addScriptTag({ content: js });
const def = JSON.parse(fs.readFileSync(path.join(RAIZ, 'biblioteca/personajes', d.modelo, 'personaje.json'))), partes = (await p.evaluate(([a, b]) => window.posar(a, b), [def, d])); await nav.close();
const bien = partes.filter(x => d.partes?.[x.nombre] !== null).map(x => ({ ...x, ...d.partes?.[x.nombre] }));
const E = [0, 1, 2].map(j => { const l = bien.flatMap(x => x.pos.filter((_, i) => i % 3 === j)); return [l.reduce((a, b) => Math.min(a, b)), l.reduce((a, b) => Math.max(a, b))].map(x => +x.toFixed(3)); });
fs.writeFileSync(sal, JSON.stringify({ partes: bien })); console.log(bien.map(x => `${x.n} ${x.nombre} ${x.color} ${x.pos.length / 3}`).join('\n'), '\ncaja', JSON.stringify(E));
