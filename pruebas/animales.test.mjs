import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { cara, esqueleto, galope, sumar } from '../motor/animales.js';
for (const n of ['leon', 'pollito']) test(`${n}: caras y galope mueven huesos que existen, sin valores rotos`, () => {
  const d = JSON.parse(fs.readFileSync(`biblioteca/animales/${n}/animal.json`)), h = new Set(d.huesos.map(x => x[0])), e = esqueleto(d), a = new Float32Array(d.huesos.length * 12);
  assert.equal(fs.statSync(`biblioteca/animales/${n}/modelo.bin`).size >= Math.max(...Object.values(d.partes).map(x => x[0])), true); for (const [x, p] of d.huesos) assert.ok(p === null || h.has(p), `${x} cuelga de ${p}`);
  if (n === 'leon') { for (const k of Object.keys(galope(.3))) assert.ok(h.has(k), k); const x = galope(0), y = galope(1); for (const k in x) x[k].r?.forEach((v, i) => assert.ok(Math.abs(v - y[k].r[i]) < 1e-6, 'la zancada no cierra')); }
  for (let i = 0; i <= 8; i++) { e.colocar(sumar(n === 'leon' ? galope(i / 8) : {}, cara({ abre: i / 8, ojo: i / 8, enfado: 1 - i / 4, belfo: .5 }, d)), a); assert.ok(a.every(Number.isFinite)); }
});
