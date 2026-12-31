import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { cara, esqueleto, formar, galope, sumar } from '../motor/animales.js';
import { dirigir } from '../motor/director.mjs';
for (const n of ['leon', 'pollito', 'especial', 'lombriz']) test(`${n}: caras y galope mueven huesos que existen, sin valores rotos`, () => {
  const d = JSON.parse(fs.readFileSync(`biblioteca/animales/${n}/animal.json`)), h = new Set(d.huesos.map(x => x[0])), e = esqueleto(d), a = new Float32Array(d.huesos.length * 12);
  assert.equal(fs.statSync(`biblioteca/animales/${n}/modelo.bin`).size >= Math.max(...Object.values(d.partes).map(x => x[0])), true); for (const [x, p] of d.huesos) assert.ok(p === null || h.has(p), `${x} cuelga de ${p}`);
  if (n === 'leon') { for (const k of Object.keys(galope(.3))) assert.ok(h.has(k), k); const x = galope(0), y = galope(1); for (const k in x) x[k].r?.forEach((v, i) => assert.ok(Math.abs(v - y[k].r[i]) < 1e-6, 'la zancada no cierra')); }
  for (let i = 0; i <= 8; i++) { e.colocar(sumar(n === 'leon' ? galope(i / 8) : {}, cara({ abre: i / 8, ojo: i / 8, enfado: 1 - i / 4, belfo: .5 }, d)), a); assert.ok(a.every(Number.isFinite)); }
});
test('la manada coloca los 10.000 leones, siempre en el mismo sitio y dejando libre el hueco pedido', () => {
  const azar = () => { let i = 0; return () => (i = (i * 16807 + 11) % 2147483647) / 2147483647; }, a = formar(10000, azar(), { hueco: [[0, -20, 6]] }); assert.equal(a.length, 10000); assert.deepEqual(a, formar(10000, azar(), { hueco: [[0, -20, 6]] })); assert.ok(a.every(s => s.length === 6 && s.every(Number.isFinite) && Math.hypot(s[0], (s[1] + 20) * .6) >= 6));
});
test('pradera: cada plano lleva las fichas de sus actores y los fallos del guion se explican', () => {
  const g = p => ({ titulo: 'x', categoria: 'aventura', escenario: 'pradera', personajes: {}, elenco: { a: { es: 'pollito', olla: {} }, b: { es: 'lombriz' }, c: { es: 'pollito' } }, escenas: [{ plano: 'libre', dura: 1, claves: [{ t: 0, pos: [0, 1, 4], mira: [0, 1, 0] }], pradera: p }] }), va = p => dirigir(g(p), { duracionVoz: () => 1 }).planos[0].pradera;
  assert.deepEqual(Object.keys(va({ actores: [{ quien: 'a' }, { quien: 'b', sube: { a: 'a' } }] }).elenco), ['a', 'b']);
  assert.throws(() => va({ actores: [{ quien: 'z' }] }), /no está en "elenco"/); assert.throws(() => va({ actores: [{ quien: 'a' }, { quien: 'a' }] }), /mismo nombre/); assert.throws(() => va({ actores: [{ quien: 'c' }, { quien: 'b', sube: { a: 'c' } }] }), /no lleva olla/); assert.throws(() => va({ actores: [], letreros: [{ tipo: 'duda', t: 0, sobre: 'a' }] }), /no está en el plano/);
});
