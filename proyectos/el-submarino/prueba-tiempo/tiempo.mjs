// Uso: node tiempo.mjs <pozo|puerta|agua|proa> [rapido]
import { muestras } from './motor/render.mjs';
const cl = (claves, desenfoque, fov = 58) => ({ fov, pulso: 0, desenfoque, cenida: true, claves: claves.map(([t, pos, mira]) => ({ t, pos, mira, foco: mira })) });
const V = {
  pozo: [cl([[0, [5, 6, 19], [-5, -22, -22]], [4, [4, 9, 18], [-5, -24, -22]]], .0012, 64), { tipo: 'pozo' }],
  puerta: [cl([[0, [-6.9, 1.55, 4.0], [-10.5, 1.45, -2.2]], [4, [-7.1, 1.55, 2.0], [-10.5, 1.45, -3.2]]], .004, 50), { tipo: 'pozo' }],
  agua: [cl([[0, [70, -8, -190], [0, 6, -70]], [4, [74, -6, -180], [0, 6, -70]]], .0006, 50), { tipo: 'agua', medusas: [60, 0, -165] }],
  costado: [cl([[0, [34, 2, -70], [10, 3, -20]], [4, [34, 2, -60], [10, 3, -10]]], .0008, 52), { tipo: 'agua', medusas: [28, 3, -50] }] };
const n = process.argv[2], tam = process.argv[3] ? [540, 960] : [1080, 1920], [camara, submarino] = V[n];
const go = async tiempos => { const a = Date.now(); await muestras({ plano: { id: n, escenario: 'submarino-prueba', duracion: 4, camara, submarino }, tam, semilla: 13, tiempos, carpeta: 'sale' }); return Date.now() - a; };
const a = await go([1]); if (!process.argv[3]) { const b = await go([1, 1.2, 1.4, 1.6, 1.8, 2, 2.2]); console.log(n, 'preparar+1:', a, 'ms; por fotograma:', ((b - a) / 6 | 0), 'ms'); } else console.log(n, a);
