// Coloca a un personaje en una postura y entrega su malla ya deformada, para hornearle la luz en Blender.
import * as T from 'three';
import { crearActor } from '../../motor/actores.js';
window.preparar = async () => { };
window.posar = async ({ ficha, datos, t = 3 }) => {
  const a = await crearActor(ficha, datos, 5), s = new T.Scene(); s.add(a.raiz); a.animar(t, new T.Vector3(0, 1.4, 3)); s.updateMatrixWorld(true); const sale = [], p = new T.Vector3();
  let k = 0; a.raiz.traverse(o => { if (!o.isMesh) return; let v = true; for (let q = o; q; q = q.parent) v &&= q.visible; if (!v) return; const g = o.geometry, n = g.attributes.position.count, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); p.toArray(pos, i * 3); } const esp = o.matrixWorld.determinant() < 0; const ix = Uint32Array.from(g.index.array); if (esp) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    const b64 = x => { const u = new Uint8Array(x.buffer, x.byteOffset, x.byteLength); let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(r); };
    sale.push({ parte: o.name, k: k++, rug: o.material.roughness, pos: b64(pos), col: b64(Float32Array.from(g.attributes.color.array)), ind: b64(ix), piel: !!o.material.sheen && o.material.sheenColor.r > o.material.sheenColor.b + .2 }); });
  return sale;
};
