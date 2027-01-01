import { muestras } from './motor/render.mjs'; import fs from 'node:fs';
const cam = (pos, mira, x = {}) => ({ fov: 45, pulso: 0, desenfoque: .002, cenida: true, claves: [{ t: 0, pos, mira, foco: mira }, { t: 4, pos, mira, foco: mira }], ...x });
const V = {
  'superficie-alta': [cam([0, 70, 26], [0, 0, -6]), { }],
  'superficie-baja': [cam([0, 1.3, 4.5], [0, .2, -3]), { }],
  'bajo-el-agua': [cam([.7, -4.2, 2.6], [0, -3.6, 0]), { debajo: true, haces: true, cuerda: [0, -14], luz: .42 }],
  'cuerda-cerca': [cam([.10, -3, .42], [0, -3, 0]), { debajo: true, haces: true, cuerda: [-1, -5], vaiven: 0, luz: .4 }],
  'fondo': [cam([1.7, 2.1, 4.6], [0, .5, 0]), { debajo: true, fondo: true, cuerda: [9, -3], luz: .05, lin: 6, vaiven: .05 }],
};
fs.mkdirSync('sale', { recursive: true });
const [n, rapido] = process.argv.slice(2), [camara, mar] = V[n], tam = rapido ? [540, 960] : [1080, 1920];
const go = async tiempos => { const a = Date.now(); await muestras({ plano: { id: n, escenario: 'mar-prueba', duracion: 4, camara, mar }, tam, semilla: 11, tiempos, carpeta: 'sale' }); return Date.now() - a; };
if (rapido) await go([1]); else { const a = await go([1]), b = await go([1, 1.2, 1.4, 1.6, 1.8, 2, 2.2]); console.log(n, 'por fotograma:', ((b - a) / 6 | 0), 'ms'); }
