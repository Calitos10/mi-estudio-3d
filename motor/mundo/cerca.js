// Lo que se ve a escala de persona (en metros) mientras el mundo grande sigue detrás: una azotea y un trabajo colgado del casco.
import * as T from 'three';
import { crearChispas } from './volutas.js';
import { cargarObjeto, materialObjeto } from './objeto.js';
const luzSombra = (esc, A, mapa = 2048) => { const l = new T.DirectionalLight('#fff', 1); l.castShadow = true; l.shadow.mapSize.set(mapa, mapa); Object.assign(l.shadow.camera, { left: -A, right: A, top: A, bottom: -A, near: .5, far: 80 }); l.shadow.bias = -.0004; l.shadow.normalBias = .012; l.shadow.radius = 3; esc.add(l, l.target); return l; };
// El sol del mundo grande, repetido para la escena cercana, y la luz de los motores de la nave.
function lucesCerca(ctx, { A = 7, motores = 0, centro = [0, 1, 0], ancla }) {
  const sol = luzSombra(ctx.cerca, A), mot = motores ? luzSombra(ctx.cerca, A) : null, c0 = new T.Vector3(...centro);
  return t => { const s = ctx.compartido.sol; if (s) { sol.color.copy(s.color); sol.intensity = s.intensity * .9; sol.target.position.copy(c0); sol.position.copy(c0).addScaledVector(ctx.uni.uSol.value, 40); }
    if (mot) { const n = ctx.canal('motores', t, 0), N = ctx.compartido.nave; mot.intensity = motores * (n / 9) ** 1.2 * ctx.canal('luz_motores', t, 1); mot.color.set('#a9ccff'); if (N) { N.g.updateMatrixWorld(); const p = N.g.localToWorld(new T.Vector3(0, N.d.motores.centro, N.d.motores.z)).sub(new T.Vector3(...ancla)).normalize(); mot.target.position.copy(c0); mot.position.copy(c0).addScaledVector(p, 40); } } };
}
export async function crearAzotea(q, ctx) {
  const o = await cargarObjeto(ctx, 'azotea'), m = materialObjeto(ctx, { clave: 'azotea', grano: 2.2 }), g = new T.Group(); g.position.set(...(q.en ?? [0, 0, 0])); ctx.cerca.add(g); o.pieza('azotea', m, g); const luz = lucesCerca(ctx, { A: 7.5, motores: q.motores ?? 9, centro: [0, .8, -2], ancla: ctx.plano.ancla ?? [0, 0, 0] });
  // Guirnalda de bombillas cálidas entre dos postes.
  const pts = []; for (const x0 of [-4.4, 0]) for (let i = x0 ? 0 : 1; i <= 14; i++) { const x = x0 + 4.4 * i / 14; pts.push(new T.Vector3(x, 2.62 - .30 * (1 - ((x - x0 - 2.2) / 2.2) ** 2), .14)); }
  const cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, .007, 6), new T.MeshStandardMaterial({ color: '#0a0a0a' })); g.add(cable); const bo = new T.InstancedMesh(new T.SphereGeometry(.034, 14, 10), new T.MeshBasicMaterial({ color: new T.Color(1, .62, .26).multiplyScalar(6) }), 10), m4 = new T.Matrix4(); let k = 0; pts.forEach((p, i) => { if (i % 3 === 1 && k < 10) bo.setMatrixAt(k++, m4.makeTranslation(p.x, p.y - .05, p.z)); }); bo.count = k; g.add(bo);
  const calida = [-2.4, 2.4].map(x => { const l = new T.PointLight('#ff9a4a', 1, 9, 2); l.position.set(x, 2.2, -.1); g.add(l); return l; });
  return { animar(t) { luz(t); const f = ctx.canal('bombillas', t, 1); calida.forEach(l => { l.intensity = 2.6 * f; }); bo.material.color.setRGB(1, .62, .26).multiplyScalar(.6 + 5.4 * f); } };
}
export async function crearTrabajador(q, ctx) {
  const o = await cargarObjeto(ctx, 'inspeccion'), m = materialObjeto(ctx, { clave: 'inspeccion', grano: 2.6 }), g = new T.Group(), N = ctx.cerca; g.rotation.y = (q.giro ?? 90) * Math.PI / 180; N.add(g); o.pieza('casco', m, g); const luz = lucesCerca(ctx, { A: 6, centro: q.persona ?? [0, 0, 0], ancla: ctx.plano.ancla ?? [0, 0, 0] });
  const util = o.pieza('soplete', m, N), punta = new T.Mesh(new T.SphereGeometry(.014, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(.6, .85, 1).multiplyScalar(14) })); util.add(punta); punta.position.z = .255; const arco = new T.PointLight('#9fd0ff', 0, 7, 2); N.add(arco);
  const cuerda = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#c9b48a', roughness: .9 })); cuerda.castShadow = true; cuerda.frustumCulled = false; N.add(cuerda);
  ctx.canales._punta = [0, 0, 0]; const ch = await crearChispas({ cerca: true, canal: 'soldadura', sitio: '_punta', n: 90, vel: 1.9, grosor: .007, vida: .6, dir: q.chispa ?? [1, .3, 0] }, ctx), P = new T.Vector3(), Q = new T.Quaternion();
  return { animar(t) { luz(t); }, despues(t) {
    const a = ctx.compartido.gente?.[q.actor ?? 0]?.a; if (!a) return; const mu = a.huesos.munecaD; mu.updateWorldMatrix(true, false); mu.getWorldPosition(P); mu.getWorldQuaternion(Q); util.quaternion.copy(Q).multiply(new T.Quaternion().setFromEuler(new T.Euler(...(q.agarre ?? [Math.PI / 2, 0, 0])))); util.position.copy(new T.Vector3(...(q.mano ?? [0, -.085, .03])).applyQuaternion(Q).add(P)); util.updateMatrixWorld();
    const w = punta.getWorldPosition(new T.Vector3()); ctx.canales._punta = w.toArray(); const f = ctx.canal('soldadura', t, 1) * (.75 + .25 * Math.sin(t * 83) * Math.sin(t * 47)); arco.position.copy(w).add(new T.Vector3(...(q.chispa ?? [1, .3, 0])).multiplyScalar(.10)); arco.intensity = 5 * f; punta.material.color.setRGB(.6, .85, 1).multiplyScalar(2 + 16 * f);
    const cin = a.huesos.columna.getWorldPosition(new T.Vector3()).add(new T.Vector3(...(q.arnes ?? [.14, .10, 0]))), al = q.cuerda ?? [.25, 9, 0]; cuerda.geometry.dispose(); cuerda.geometry = new T.TubeGeometry(new T.CatmullRomCurve3([cin, cin.clone().lerp(new T.Vector3(...al), .03).add(new T.Vector3(0, .05, 0)), cin.clone().lerp(new T.Vector3(...al), .5), new T.Vector3(...al)]), 40, .013, 8); ch.animar(t);
  } };
}
