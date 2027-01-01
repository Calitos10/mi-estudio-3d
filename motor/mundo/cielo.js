// Cielo con horas: cada hora es una paleta y el canal "hora" mezcla entre ellas; "relleno" aclara las sombras (0 atardecer, 1 noche, 2 día, 3 otro mundo).
import * as T from 'three';
import { sombreado } from './base.js';
const HORAS = {
  atardecer: { cenit: '#332a6b', medio: '#9a4c93', horiz: '#ff9a58', atras: '#8a5c9c', sol: '#ffa45e', fuerza: 3.6, halo: 1, niebla: .00030, alt: 260, noche: .42, ambiente: .95, nubeL: '#ffb48c', nubeS: '#6c4484' },
  noche: { cenit: '#050b20', medio: '#0c1d40', horiz: '#1d3a63', atras: '#152c50', sol: '#7fa2e0', fuerza: .55, halo: .12, niebla: .00034, alt: 200, noche: 1, ambiente: 1.0, nubeL: '#2c4470', nubeS: '#0c1630' },
  dia: { cenit: '#2f74cc', medio: '#7db2ec', horiz: '#cfe6f8', atras: '#b4d6f2', sol: '#fff4e2', fuerza: 4.2, halo: .6, niebla: .00026, alt: 300, noche: 0, ambiente: 1.0, nubeL: '#ffffff', nubeS: '#9db8d6' },
  claro: { cenit: '#3f63b8', medio: '#9f9ad0', horiz: '#ffcfa0', atras: '#c3b2da', sol: '#ffd9a8', fuerza: 4.0, halo: .7, niebla: .00022, alt: 260, noche: .12, ambiente: 1.0, nubeL: '#ffe6cf', nubeS: '#8f86b8' },
  extrano: { cenit: '#0a2b33', medio: '#1c6464', horiz: '#7fc9a8', atras: '#2b6b69', sol: '#c9ffd8', fuerza: 1.9, halo: .8, niebla: .0022, alt: 90, noche: .3, ambiente: .9, nubeL: '#9fdcc0', nubeS: '#123c40' },
  espacio: { cenit: '#000106', medio: '#01020a', horiz: '#02040e', atras: '#01020a', sol: '#fff2dc', fuerza: 4.6, halo: .0, niebla: 0, alt: 100, noche: 1, ambiente: .5, nubeL: '#ffffff', nubeS: '#333344' }
};
export async function crearCielo(q, ctx) {
  const { uni, s, r, cerca } = ctx, sol = new T.DirectionalLight('#fff', 1), hemi = new T.HemisphereLight('#fff', '#333', 0), A = q.sombra ?? 620; s.add(sol, sol.target, hemi);
  sol.castShadow = q.sombra !== 0; sol.shadow.mapSize.set(4096, 4096); Object.assign(sol.shadow.camera, { left: -A, right: A, top: A, bottom: -A, near: 1, far: 6000 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = A / 900; sol.shadow.radius = 2; ctx.compartido.sol = sol; ctx.compartido.hemi = hemi;
  const un = { nubeL: { value: new T.Color() }, nubeS: { value: new T.Color() }, uNubes: { value: q.nubes ?? .5 }, uDisco: { value: 1 }, uEstrellas: { value: q.estrellas ?? 1 } };
  const m = sombreado(ctx, { uniforms: un, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 nubeL, nubeS; uniform float uNubes, uDisco, uEstrellas;
    void main(){ vec3 d = normalize(vD); vec3 c = cieloBase(d); float s = dot(d, uSol); c += uSolC * smoothstep(.99955, .99985, s) * 7. * uDisco;
      if (uEstrellas > 0. && uNoche > .6) { vec3 a = abs(d); vec2 p = a.y > max(a.x, a.z) ? d.xz / a.y : a.x > a.z ? d.yz / a.x + 5. : d.xy / a.z + 9.; for (int i = 0; i < 2; i++) { vec2 g = p * (i == 0 ? 90. : 210.), k = floor(g), f = fract(g) - .5; float h = azar(k + float(i) * 31.); vec2 o = vec2(azar(k + 3.), azar(k + 8.)) * .6 - .3; c += vec3(.9, .95, 1.) * smoothstep(.16, .0, length(f - o)) * step(.93, h) * (h - .93) * 24. * uEstrellas * smoothstep(.6, 1., uNoche) * (uNiebla > 0. ? smoothstep(.02, .4, d.y) : 1.); } }
      if (uNubes > 0. && d.y > .004) { vec2 q = d.xz / (d.y + .09) * 2.6 + uT * .012; float n = fbm(q * 2.2 + vec2(3.)), n2 = fbm(q * 2.2 + 3. + normalize(uSol.xz + 1e-4) * .55); float k = smoothstep(1. - uNubes * .95, 1.05 - uNubes * .35, n + .18) * smoothstep(.004, .10, d.y) * (1. - .55 * smoothstep(.3, .9, d.y)); float luz = clamp(.45 + (n - n2) * 2.6 + .55 * pow(max(s, 0.), 3.), 0., 1.6); c = mix(c, mix(nubeS, nubeL, luz) * (1. + .5 * pow(max(s, 0.), 12.)), k * .85); }
      gl_FragColor = vec4(c, 1.); }` });
  const domo = new T.Mesh(new T.SphereGeometry(10, 48, 32), m); domo.frustumCulled = false; domo.renderOrder = -10; s.add(domo); ctx.compartido.domo = domo; ctx.compartido.nubes = un;
  const s2 = new T.Scene(), copia = new T.Mesh(domo.geometry, m); copia.frustumCulled = false; const suelo = new T.Mesh(new T.CircleGeometry(60, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#000' })); suelo.position.y = -6; s2.add(copia); if (q.suelo !== null) s2.add(suelo); const gen = new T.PMREMGenerator(r); let id, ent;
  const C = n => { const h = { ...HORAS[n], ...q.ajustes?.[n] }; return h; }, col = new T.Color();
  return { animar(t) {
    const lista = q.horas ?? ['atardecer'], u = ctx.canal('hora', t, 0), i = Math.min(lista.length - 1, Math.floor(u)), a = C(lista[i]), b = C(lista[Math.min(lista.length - 1, i + 1)]), f = u - i, mz = k => a[k] + (b[k] - a[k]) * f, mc = (o, k) => o.copy(col.set(a[k])).lerp(new T.Color(b[k]), f);
    mc(uni.uCenit.value, 'cenit'); mc(uni.uMedio.value, 'medio'); mc(uni.uHoriz.value, 'horiz'); mc(uni.uAtras.value, 'atras'); mc(uni.uSolC.value, 'sol'); mc(un.nubeL.value, 'nubeL'); mc(un.nubeS.value, 'nubeS'); uni.uNiebla.value = mz('niebla') * ctx.canal('niebla', t, 1); uni.uNieblaAlt.value = mz('alt'); uni.uNoche.value = mz('noche'); uni.uHalo.value = mz('halo');
    const [az, al] = ctx.canal('sol', t, q.sol ?? [180, 4]), g = Math.PI / 180; uni.uSol.value.set(Math.sin(az * g) * Math.cos(al * g), Math.sin(al * g), Math.cos(az * g) * Math.cos(al * g));
    sol.color.copy(uni.uSolC.value); sol.intensity = mz('fuerza') * ctx.canal('fuerza_sol', t, 1); const cen = new T.Vector3(...ctx.canal('centro_sombra', t, q.centro ?? [0, 0, 0])); sol.target.position.copy(cen); sol.position.copy(cen).addScaledVector(uni.uSol.value, 2500); un.uNubes.value = ctx.canal('nubosidad', t, q.nubes ?? .5);
    const nid = [...uni.uCenit.value.toArray(), ...uni.uHoriz.value.toArray(), ...uni.uSol.value.toArray()].map(x => Math.round(x * 60)).join(); if (nid !== id) { id = nid; ent?.dispose(); un.uDisco.value = .15; suelo.material.color.copy(uni.uHoriz.value).multiplyScalar(q.suelo ?? .25); ent = gen.fromScene(s2, .02, .1, 100); un.uDisco.value = 1; s.environment = cerca.environment = ent.texture; }
    hemi.intensity = ctx.canal('relleno', t, q.relleno ?? 0); hemi.color.set(q.relleno_arriba ?? '#9dbcf5'); hemi.groundColor.set(q.relleno_abajo ?? '#3f6cb4');
    s.environmentIntensity = mz('ambiente') * ctx.canal('ambiente', t, 1); cerca.environmentIntensity = s.environmentIntensity * (q.ambiente_cerca ?? 1);
  } };
}
