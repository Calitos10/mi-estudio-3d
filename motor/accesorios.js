// Cosas que llevan los animales: ollas (después, cascos, gafas, cintas y globos).
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solido } from './pradera.js';
export function crearOlla(color = '#d3170e', { r = .455, alto = .43 } = {}) {
  const g = new T.Group(), p = (x, y) => new T.Vector2(x, y), R = r, e = .012, met = solido('#a9a6a4', .82), esm = solido(color, .86), torno = pts => new T.LatheGeometry(pts, 96);
  g.add(new T.Mesh(torno([p(R - e, 0), p(R - e, alto * .9), p(R - .06, alto - e), p(0, alto - e)]), solido('#e9e3d6', .7)), new T.Mesh(torno([p(R, .012), p(R * 1.004, alto * .45), p(R, alto * .86), p(R - .012, alto * .94), p(R - .04, alto * .99), p(R - .075, alto), p(0, alto)]), esm)); // boca abajo: dentro crema, fuera esmalte
  const aro = new T.Mesh(new T.TorusGeometry(R + .002, .017, 16, 120), met); aro.rotation.x = Math.PI / 2; aro.position.y = .006; g.add(aro); const base = new T.Mesh(new T.TorusGeometry(R - .085, .007, 10, 96), esm); base.rotation.x = Math.PI / 2; base.position.y = alto; g.add(base);
  for (const k of [-1, 1]) { const c = new T.CatmullRomCurve3([[R - .005, .085], [R + .055, .078], [R + .10, .055], [R + .10, 0], [R + .10, -.055], [R + .055, -.078], [R - .005, -.085]].map(([x, z]) => new T.Vector3(x * k, .105 + (Math.abs(x) - R) * .10, z))), a = new T.Mesh(new T.TubeGeometry(c, 48, .0145, 14), met); g.add(a); for (const z of [-.085, .085]) { const t = new T.Mesh(new T.SphereGeometry(.022, 18, 12), met); t.scale.set(.55, 1, 1); const x = Math.sqrt(R * R - z * z); t.position.set(x * k, .105, z); g.add(t); } }
  return g;
}
export function ponerOlla(a, { color, en = [0, .885, -.02], giro = [-8, 0, 6], medida } = {}) { const o = crearOlla(color, medida); if (a.pelaje.gorra.value > 9) a.pelaje.gorra.value = .985; const g = new T.Group(); g.add(o); a.cab.add(g); a.olla = ({ m = [0, 0, 0], r = [0, 0, 0] } = {}) => { g.position.set(en[0] + m[0], en[1] + m[1], en[2] + m[2]); g.rotation.set(...giro.map((x, i) => (x + r[i]) * Math.PI / 180)); }; a.olla(); }
