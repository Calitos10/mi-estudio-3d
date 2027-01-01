// Cuánto tarda un fotograma en un cuarto de noche con dos personajes, a 1080 x 1920. Uso: node tiempo.mjs general|cerca|solo
import fs from 'node:fs'; import { dirigir } from '../../../motor/director.mjs'; import { muestras } from '../../../motor/render.mjs';
const [n, sal] = process.argv.slice(2), P = { general: { plano: 'general', general: 0 }, cerca: { plano: 'muycerca', a: 'tu' }, solo: { plano: 'detalle', detalle: 'pasillo' } }[n];
const g = { titulo: 'x', categoria: 'terror', escenario: 'cocina-noche', personajes: { tu: { nombre: 'Tú', color: '#ffffff', modelo: 'leo', sitio: 'silla-izquierda' }, el: { nombre: 'Él', color: '#ffffff', modelo: 'tomas', oscuro: .8, sitio: 'silla-derecha' } },
  escenas: [{ ...P, dura: 4, actuan: { tu: { emocion: 'dormido' } } }] };
const plano = dirigir(g, { duracionVoz: () => 1 }).planos[0]; plano.id = n; for (const x of plano.actores ?? []) x.modelo = g.personajes[x.personaje].modelo; fs.mkdirSync(sal, { recursive: true });
const ir = async tiempos => { const a = Date.now(); await muestras({ plano, tam: [1080, 1920], semilla: 47, tiempos, carpeta: sal }); return Date.now() - a; };
const a = await ir([1]), b = await ir(Array.from({ length: 9 }, (_, i) => 1 + i / 30)); console.log(n, 'preparar + 1:', a, 'ms; por fotograma:', Math.round((b - a) / 8), 'ms');
