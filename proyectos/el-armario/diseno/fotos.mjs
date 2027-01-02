// Fotos del propio vídeo para la galería y las tarjetas. Uso: node proyectos/el-armario/diseno/fotos.mjs [nombre...]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { muestras } from '../../../motor/render.mjs'; import { dirigir } from '../../../motor/director.mjs';
const R = path.resolve(import.meta.dirname, '../../..'), g = JSON.parse(fs.readFileSync(path.join(R, 'proyectos/el-armario/guion.json'))), P = dirigir(g, { duracionVoz: () => 1 }).planos, sin = (id, c) => { const { reproductor, tarjetas, ojo, efectos, acciones, objetos, ...p } = structuredClone(P.find(x => x.id === id)); return { ...p, ...c }; };
const ALBA = { noche: 0, farola: 0, amanecer: 1, coche: 0 }, cam = (pos, mira, fov) => ({ fov, pulso: 0, desenfoque: 0, cenida: true, claves: [{ t: 0, pos, mira }] });
const F = {
  'video-cuarto': [sin('p02', {}), .5, [540, 960]],
  'opcion-dormido': [sin('p13', { ambiente: ALBA, camara: cam([.56, .80, .90], [.10, .69, .80], 34), actores: [{ ...sin('p13', {}).actores[0], emociones: [{ t: 0, emocion: 'entreabre' }], mira: [{ t: 0, a: [16, -8] }] }] }), 1, [760, 760]],
  'opcion-puerta': [sin('p25', { ambiente: { ...ALBA, amanecer: 1.15 }, camara: cam([.10, 1.45, -.15], [-.98, 1.10, -2.9], 54), acciones: [{ pieza: 'hoja-izq', tipo: 'girar', grados: -9, inicio: -1, fin: -.9 }] }), 1, [760, 760]]
}, pide = process.argv.slice(2);
await Promise.all(Object.entries(F).filter(([n]) => !pide.length || pide.includes(n)).map(async ([n, [plano, t, tam]]) => { plano.id = n; for (const a of plano.actores ?? []) { a.modelo = g.personajes[a.personaje].modelo; a.habla = []; } const [f] = await muestras({ plano, tam, semilla: 47, tiempos: [t], carpeta: os.tmpdir() }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-q:v', '3', path.join(R, 'biblioteca/objetos/movil/fotos', n + '.jpg')]); fs.rmSync(f); }));
