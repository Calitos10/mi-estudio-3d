// Objetos sueltos hechos con fabricas/objetos/malla.py: geometría con color, sombra de contacto, brillo y metal.
import * as T from 'three';
import { vestir } from './base.js';
export async function cargarObjeto(ctx, nombre) {
  const dir = `/biblioteca/objetos/${nombre}/`, d = await ctx.json(dir + 'objeto.json'), bin = await ctx.bin(dir + d.modelo);
  const geo = n => { const p = d.partes[n], g = new T.BufferGeometry(), c = new Uint8Array(bin, p.col, p.n * 4), col = new Float32Array(p.n * 3), ao = new Float32Array(p.n); for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) col[i * 3 + k] = (c[i * 4 + k] / 255) ** 2; ao[i] = c[i * 4 + 3] / 255; }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin, p.pos, p.n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, p.nor, p.n * 3), 3, true)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('ao', new T.BufferAttribute(ao, 1)); g.setAttribute('dato', new T.BufferAttribute(new Uint8Array(bin, p.dato, p.n * 2), 2, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(bin, p.ind, p.i), 1)); return g; };
  const pieza = (n, m, padre) => { const o = new T.Mesh(geo(n), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; padre?.add(o); return o; };
  return { d, geo, pieza };
}
// Material de esos objetos: desgaste por ruido, metal donde toca y brillo propio. op.destello: uniforme con la posición de un reflejo que cruza la pieza.
export function materialObjeto(ctx, { rug = .62, clave = 'objeto', color = '', final = '', fPars = '', grano = 3, sinBruma = true, uniforms } = {}) {
  return vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: rug, metalness: 0 }), ctx, { clave, sinBruma, uniforms, vPars: 'attribute float ao; attribute vec2 dato; varying float vAO; varying vec2 vDt;', vFin: 'vAO = ao; vDt = dato;', fPars: 'varying float vAO; varying vec2 vDt;' + fPars,
    color: `vec3 an = abs(vNL); vec2 pl = an.y > max(an.x, an.z) ? vL.xz : an.x > an.z ? vL.zy : vL.xy; float mug = fbm(pl * ${grano.toFixed(1)} + 5.), fino = fbm(pl * ${(grano * 9).toFixed(1)}); diffuseColor.rgb *= (.66 + .62 * mug) * (.86 + .28 * fino); ${color}`,
    rugoso: 'roughnessFactor = clamp(mix(roughnessFactor, .42, vDt.y) + (mug - .5) * .5, .2, .95);', metal: 'metalnessFactor = vDt.y * .8;', ao: 'reflectedLight.indirectDiffuse *= vAO; reflectedLight.indirectSpecular *= vAO * vAO; reflectedLight.directDiffuse *= mix(.6, 1., vAO); reflectedLight.directSpecular *= vAO;', final: `outgoingLight += vColor.rgb * vDt.x * 5.; ${final}` });
}
