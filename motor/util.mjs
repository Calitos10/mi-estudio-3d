import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class ErrorEstudio extends Error {}
export const huella = (...x) => { const h = createHash('sha256'); for (const v of x) h.update(Buffer.isBuffer(v) ? v : JSON.stringify(v) ?? ''); return h.digest('hex').slice(0, 20); };
export function leerJSON(r) {
  const corto = path.relative(path.resolve(import.meta.dirname, '..'), r); let texto;
  try { texto = fs.readFileSync(r, 'utf8'); } catch (e) { throw new ErrorEstudio(e.code === 'ENOENT' ? `No existe el archivo ${corto}.` : `No se puede leer ${corto}: ${e.message}`); }
  try { return JSON.parse(texto); } catch (e) {
    if (!texto.trim()) throw new ErrorEstudio(`El archivo ${corto} está vacío.`);
    const n = /position (\d+)/.exec(e.message), linea = n && texto.slice(0, Number(n[1])).split('\n').length;
    throw new ErrorEstudio(`El archivo ${corto} está mal escrito${linea ? ` cerca de la línea ${linea}` : ''}: falta o sobra una coma, una comilla o una llave.`);
  }
}
// Los fallos de las reglas (esquemas/), en español y sin repetir.
export function quejas(errores, raiz) {
  const dice = { enum: x => `solo vale: ${x.params.allowedValues?.join(', ')}`, required: x => `falta "${x.params.missingProperty}"`, additionalProperties: x => `sobra "${x.params.additionalProperty}" (no existe o está mal escrito)`, type: x => `tiene que ser ${{ string: 'un texto', number: 'un número', integer: 'un número entero', array: 'una lista', object: 'un grupo { }', boolean: 'true o false' }[x.params.type] ?? x.params.type}`, minItems: x => `necesita ${x.params.limit} elemento(s) como mínimo`, minimum: x => `el mínimo es ${x.params.limit}`, maximum: x => `el máximo es ${x.params.limit}`, pattern: () => 'tiene letras o un formato que no valen' };
  const util = errores.filter(x => !['oneOf', 'anyOf', 'if'].includes(x.keyword)), hondo = util.filter(x => !util.some(y => y !== x && x.keyword === 'type' && y.instancePath.startsWith(x.instancePath + '/')));
  const donde = r => r.replace(/^\/(escenas|planos)\/(\d+)/, (_, q, n) => `${q === 'escenas' ? 'escena' : 'plano'} ${Number(n) + 1}`).replace(/^\//, '').replaceAll('/', ' › ') || raiz;
  return [...new Set((hondo.length ? hondo : errores).map(x => `${donde(x.instancePath)}: ${dice[x.keyword]?.(x) ?? x.message}`))];
}
export function ejecutar(prog, args, op = {}) {
  const r = spawnSync(prog, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...op });
  if (r.error) throw new ErrorEstudio(`No se puede ejecutar ${prog}: ${r.error.message}`);
  if (r.status !== 0) throw new ErrorEstudio(`${prog} ha fallado:\n${(r.stderr || '').slice(-1500)}`);
  return r;
}
export const duracionDe = f => Number(ejecutar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout);
