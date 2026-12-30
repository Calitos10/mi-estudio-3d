import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';

export class ErrorEstudio extends Error {}
export const huella = (...x) => { const h = createHash('sha256'); for (const v of x) h.update(Buffer.isBuffer(v) ? v : JSON.stringify(v) ?? ''); return h.digest('hex').slice(0, 20); };
export const leerJSON = r => JSON.parse(fs.readFileSync(r, 'utf8'));
export function ejecutar(prog, args, op = {}) {
  const r = spawnSync(prog, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...op });
  if (r.error) throw new ErrorEstudio(`No se puede ejecutar ${prog}: ${r.error.message}`);
  if (r.status !== 0) throw new ErrorEstudio(`${prog} ha fallado:\n${(r.stderr || '').slice(-1500)}`);
  return r;
}
export const duracionDe = f => Number(ejecutar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout);
