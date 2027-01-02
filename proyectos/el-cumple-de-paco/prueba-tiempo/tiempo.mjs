import { muestras } from './motor/render.mjs'; import fs from 'node:fs';
const V = {
 cara: [{ desenfoque: .012, claves: [{ t: 0, pos: [.25, .75, 2.0], mira: [0, .62, .5], foco: [0, .7, .7] }] }, {}],
 horizonte: [{ desenfoque: 0, claves: [{ t: 0, pos: [1.2, 3.4, 5.6], mira: [-.1, .4, -6] }, { t: 4, pos: [1.2, 3.9, 6.2], mira: [-.1, .6, -6] }] }, { giro: Math.PI }],
 aerea: [{ desenfoque: 0, claves: [{ t: 0, pos: [14, 34, 16], mira: [0, 0, -14] }, { t: 4, pos: [14, 36, 16], mira: [0, 0, -14] }] }, { giro: 1 }],
 tarta: [{ desenfoque: .003, claves: [{ t: 0, pos: [.05, .95, -24], mira: [0, .72, 0], foco: [0, .7, -18] }, { t: 4, pos: [.05, .95, -3], mira: [0, .75, 0], foco: [0, .7, 0] }] }, { giro: Math.PI }] };
const n = process.argv[2], tam = [1080, 1920]; fs.mkdirSync('sale', { recursive: true });
const [cam, pr0] = V[n], pradera = { ...pr0, briznas: +(process.argv[3] ?? 45000) }, plano = { id: n, escenario: 'pradera-prueba', duracion: 4, camara: { fov: 46, pulso: 0, cenida: true, ...cam }, pradera };
const go = async tiempos => { const a = Date.now(); await muestras({ plano, tam, semilla: 50, tiempos, carpeta: 'sale' }); return Date.now() - a; };
const a = await go([1]), b = await go([1, 1.2, 1.4, 1.6, 1.8, 2, 2.2]); console.log(n, 'preparar+1:', a, 'ms; por fotograma:', ((b - a) / 6 | 0), 'ms');
