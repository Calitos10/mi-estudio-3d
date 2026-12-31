import path from 'node:path';
import os from 'node:os';
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { cara, esqueleto, formar, galope, sumar } from '../motor/animales.js';
import { dirigir } from '../motor/director.mjs';
import { musicaEpica, tramosDe } from '../motor/musica.mjs';
import { escribirSonidos, sonidosDe } from '../motor/sonidos.mjs';
import { conPausas } from '../motor/voz.mjs';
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
test('estilo epica: cada parte suena desde su plano y el silencio corta en seco', () => {
  const planos = [{ id: 'p01', duracion: 3 }, { id: 'p02', duracion: 3 }, { id: 'p03', duracion: 3 }], r = tramosDe({ partes: [{ desde: 'p01', modo: 'comica' }, { desde: 'p02', modo: 'epica' }], calla: [{ desde: 'p02', t: 1, hasta: 'p03' }] }, planos), n = musicaEpica({ tempo: 138, volumen: .05 }, r.partes, 3, r.calla);
  assert.deepEqual(r.calla, [[4, 6]]); assert.deepEqual(r.partes.map(x => [x.de, x.a]), [[0, 3], [3, 9]]); assert.ok(n.some(x => x.tipo === 'timbal' && x.inicio >= 3)); assert.ok(!n.some(x => x.inicio > 4 && x.inicio < 5.95)); assert.ok(n.filter(x => x.inicio < 4).every(x => x.corta <= 4 + 1e-9)); assert.throws(() => tramosDe({ partes: [{ desde: 'p09', modo: 'epica' }] }, planos), /p09/);
});
test('pradera: las entradas y salidas suenan solas, y en silencio si se pide', () => {
  const s = q => sonidosDe({ duracion: 3, pradera: { elenco: { a: {} }, ...q } }, 10).map(x => x.tipo);
  assert.deepEqual(s({ actores: [{ quien: 'a', entra: { como: 'cae', t: 1 } }] }), ['pop', 'bote']); assert.deepEqual(s({ actores: [{ quien: 'a', entra: { como: 'cae', t: 1, silencio: true } }] }), []); assert.deepEqual(s({ actores: [{ quien: 'a', sale: 1 }] }), ['pop']); assert.ok(s({ actores: [{ quien: 'a', entra: { como: 'rueda', t: .5, dura: 1 } }] }).includes('rodar'));
});
test('todos los sonidos de la pradera y de la orquesta dan una onda sana', () => {
  const tipos = ['cuerda', 'metal', 'timbal', 'caja', 'platillo', 'estampida', 'rugido', 'pio', 'pop', 'bote', 'salto', 'olla', 'tierra', 'rodar', 'choque', 'aire', 'grillos', 'redoble', 'goma', 'ping'];
  for (const tipo of tipos) { const f = path.join(os.tmpdir(), `onda-${process.pid}.wav`); escribirSonidos([{ tipo, inicio: 0, dur: .8, vol: 1, hz: tipo === 'bote' ? 1 : 220 }], 1, 5, f); const b = fs.readFileSync(f), x = new Float32Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)); fs.rmSync(f); let m = 0; for (const v of x) { assert.ok(Number.isFinite(v), tipo); m = Math.max(m, Math.abs(v)); } assert.ok(m > .02 && m < 6, `${tipo}: ${m}`); }
});
test('una pausa dentro de la frase mueve solo lo que viene después', () => {
  const v = { tiempos: { texto: '[x] un pío que', letras: ['a', 'b'], inicio: [0, 1.2], fin: [.5, 1.5], palabras: [{ texto: 'pío', inicio: .2, fin: .9 }, { texto: 'que', inicio: 1.1, fin: 1.4 }] } }, r = conPausas(v, [{ tras: 'pío', dura: .5 }], '/tmp').tiempos;
  assert.deepEqual(r.palabras.map(w => +w.inicio.toFixed(2)), [.2, 1.6]); assert.deepEqual(r.inicio.map(x => +x.toFixed(2)), [0, 1.7]); assert.throws(() => conPausas(v, [{ tras: 'gato', dura: 1 }], '/tmp'), /gato/);
});
