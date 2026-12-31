import { muestras } from './motor/render.mjs'; import fs from 'node:fs';
const cl = (pos, mira) => ({ fov: 45, pulso: 0, desenfoque: .002, cenida: true, claves: [{ t: 0, pos, mira, foco: mira }, { t: 4, pos: pos.map((x, i) => i === 2 ? x - 10 : x), mira, foco: mira }] });
const V = { vuelo: [cl([31, 70, 260], [31, 95, -200]), { }], aerea: [cl([200, 330, 700], [0, 60, -300]), { encendidas: .6, luz: '#ffb978', bajo: '#3a2430', bruma: '#d98a5a', sol: [-.6, .35, -.5] }], cerca: [{ ...cl([31, 40, 6], [19, 42, -14]), desenfoque: .006 }, { encendidas: .3 }] };
const n = process.argv[2], tam = [1080, 1920]; fs.mkdirSync('sale', { recursive: true });
const [camara, ciudad] = V[n]; const go = async tiempos => { const a = Date.now(); await muestras({ plano: { id: n, escenario: 'ciudad-prueba', duracion: 4, camara, ciudad }, tam, semilla: 404, tiempos, carpeta: 'sale' }); return Date.now() - a; };
const a = await go([1]), b = await go([1, 1.2, 1.4, 1.6, 1.8, 2, 2.2]); console.log(n, 'preparar+1:', a, 'ms; por fotograma:', ((b - a) / 6 | 0), 'ms');
