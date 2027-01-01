// Cuerda de tres cabos torcidos por código: recta, colgando, en nudo o enrollada. También las chapas de latón con nombre grabado.
import * as T from 'three';
export const GROSOR = .026, VUELTA = 30, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), paso = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 11.3) * 43758.5453; return x - Math.floor(x); };
const A = new T.Vector3(), B = new T.Vector3();
// Recorre los puntos [{ p, m }] (m: metros de cuerda, para que el dibujo viaje con ella) y devuelve la malla de la cuerda y sus fibras sueltas.
export class Cabo {
  constructor(material, { lados = 10, pelos = 0, matPelo, radio = GROSOR } = {}) {
    Object.assign(this, { lados, pelos, radio, cap: 0 }); this.o = new T.Group(); this.malla = new T.Mesh(new T.BufferGeometry(), material); this.malla.frustumCulled = false; this.o.add(this.malla);
    if (pelos) { this.pelo = new T.Mesh(new T.BufferGeometry(), matPelo); this.pelo.frustumCulled = false; this.o.add(this.pelo); this.capP = 0; }
  }
  reserva(n) {
    if (n <= this.cap) return; this.cap = Math.ceil(n * 1.3); const V = this.cap * 3 * (this.lados + 1), g = this.malla.geometry, L = this.lados + 1, idx = [];
    for (const [k, c] of [['position', 3], ['normal', 3], ['hebra', 3], ['q', 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(V * c), c).setUsage(T.DynamicDrawUsage));
    for (let i = 0; i < this.cap - 1; i++) for (let s = 0; s < 3; s++) for (let j = 0; j < this.lados; j++) { const a = (i * 3 + s) * L + j, b = a + 3 * L; idx.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(idx);
  }
  poner(pts, ojo, { transporta = false, tuerce = 1, punta: pu = 0, pelado = 1 } = {}) {
    const n = pts.length, R = this.radio, L = this.lados + 1; if (n < 2) { this.o.visible = false; return; } this.o.visible = true; this.reserva(n);
    const g = this.malla.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, H = g.attributes.hebra.array, Q = g.attributes.q.array, t = new T.Vector3(), x = new T.Vector3(), z = new T.Vector3(), marcos = []; let k = 0;
    for (let i = 0; i < n; i++) {
      t.copy(pts[Math.min(n - 1, i + 1)].p).sub(pts[Math.max(0, i - 1)].p).normalize(); if (!transporta || !i) { x.set(0, 0, 1).cross(t); if (x.lengthSq() < .01) x.set(1, 0, 0).cross(t); x.normalize(); } else x.addScaledVector(t, -x.dot(t)).normalize(); z.crossVectors(t, x);
      const { p, m } = pts[i], fin = pu ? Math.abs(pts.at(-1).m - m) : 1, r = R * (fin < .009 ? Math.sqrt(Math.max(.02, 1 - (1 - fin / .009) ** 2)) : 1), fa = pts[n - 1].m < pts[0].m ? Math.PI - m * VUELTA * tuerce * GROSOR / R : m * VUELTA * tuerce * GROSOR / R; if (this.pelos) marcos.push([t.clone(), x.clone(), z.clone()]);
      for (let s = 0; s < 3; s++) { const f0 = fa + s * 2.0943951;
        for (let j = 0; j < L; j++) { const b = (j / this.lados - .5) * 2.0943951, ro = r * (.56 * Math.cos(b) + Math.sqrt(.2916 - .3136 * Math.sin(b) ** 2)), f = f0 + b, cf = Math.cos(f), sf = Math.sin(f), c0 = Math.cos(f0) * .56 * r, s0 = Math.sin(f0) * .56 * r, ux = ro * cf, uz = ro * sf;
          P[k] = p.x + x.x * ux + z.x * uz; P[k + 1] = p.y + x.y * ux + z.y * uz; P[k + 2] = p.z + x.z * ux + z.z * uz;
          let nx = (ux - c0) / (.54 * r), nz = (uz - s0) / (.54 * r); const kv = VUELTA * tuerce * GROSOR / R, hx = -uz * kv, hz = ux * kv, hl = Math.hypot(1, hx, hz), dn = (nx * hx + nz * hz) / hl; // dirección del cabo: sube girando
          const ax = hx / hl, az = hz / hl, at = 1 / hl; nx -= ax * dn; nz -= az * dn; const nt = -at * dn;
          N[k] = x.x * nx + z.x * nz + t.x * nt; N[k + 1] = x.y * nx + z.y * nz + t.y * nt; N[k + 2] = x.z * nx + z.z * nz + t.z * nt;
          H[k] = x.x * ax + z.x * az + t.x * at; H[k + 1] = x.y * ax + z.y * az + t.y * at; H[k + 2] = x.z * ax + z.z * az + t.z * at; Q[k] = b; Q[k + 1] = m; Q[k + 2] = s; k += 3; } }
    }
    for (const a of ['position', 'normal', 'hebra', 'q']) { g.attributes[a].needsUpdate = true; } g.setDrawRange(0, (n - 1) * 3 * this.lados * 6); if (this.pelos) this.peina(pts, marcos, ojo, pelado);
  }
  // Fibras que se escapan: finas, curvas y pegadas siempre al mismo metro de cuerda.
  peina(pts, marcos, ojo, pelado) {
    const m0 = Math.min(pts[0].m, pts.at(-1).m), m1 = Math.max(pts[0].m, pts.at(-1).m), sg = pts.at(-1).m > pts[0].m ? 1 : -1, j0 = Math.ceil(m0 * this.pelos), j1 = Math.floor(m1 * this.pelos), n = Math.max(0, j1 - j0), g = this.pelo.geometry, K = 5;
    if (n > this.capP) { this.capP = Math.ceil(n * 1.3); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.capP * K * 6), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.capP * K * 6), 3).setUsage(T.DynamicDrawUsage)); const idx = []; for (let i = 0; i < this.capP; i++) for (let j = 0; j < K - 1; j++) { const a = (i * K + j) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); }
    if (!n) { g.setDrawRange(0, 0); return; } const P = g.attributes.position.array, N = g.attributes.normal.array, R = this.radio, d = new T.Vector3(), q = new T.Vector3(), w = new T.Vector3(), nn = new T.Vector3(); let k = 0, i0 = 0;
    for (let j = j0; j < j1; j++) { const m = (j + hash(j, 1)) / this.pelos; while (i0 < pts.length - 2 && (pts[i0 + 1].m - m) * sg < 0) i0++; const a = pts[i0], b = pts[i0 + 1] ?? a, u = lim((m - a.m) / ((b.m - a.m) || 1)), [t, x, z] = marcos[i0], f = hash(j, 2) * 6.283, l = (.005 + .015 * hash(j, 3) ** 2) * pelado, sube = hash(j, 4) > .5 ? 1 : -1;
      nn.copy(x).multiplyScalar(Math.cos(f)).addScaledVector(z, Math.sin(f)); q.copy(a.p).lerp(b.p, u).addScaledVector(nn, R * .93); d.copy(nn).multiplyScalar(.25 + .5 * hash(j, 5)).addScaledVector(t, sube).addScaledVector(A.crossVectors(t, nn), (hash(j, 6) - .5) * 1.2).normalize(); const cur = (hash(j, 7) - .35) * 1.3;
      for (let s = 0; s < K; s++) { const an = .00042 * (1 - s / K * .75); w.crossVectors(d, B.copy(ojo).sub(q)).normalize().multiplyScalar(an); P.set([q.x - w.x, q.y - w.y, q.z - w.z, q.x + w.x, q.y + w.y, q.z + w.z], k); N.set([nn.x, nn.y, nn.z, nn.x, nn.y, nn.z], k); k += 6; q.addScaledVector(d, l / (K - 1)); d.addScaledVector(nn, cur * .4).addScaledVector(A.crossVectors(t, nn), (hash(j, 8) - .5) * .5).normalize(); } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.setDrawRange(0, n * (K - 1) * 6);
  }
}
// ---- Nudo doble de pescador: cada cabo se enrolla en el otro. g: 0 suelto, 1 atado y apretado. lado 1: el de arriba, que se enrolla hacia abajo; -1: el de abajo. ----
const SEP = .05; // lo que se apartan las dos cuerdas mientras el nudo está flojo
export function punta(g, lado, { vueltas = 2.25, cola = .085, sube = .16, fase = 0, t = 0 } = {}) {
  const apr = paso(.40, 1, g), R = .0535 * (1 + 1.5 * (1 - apr)), avance = (.0545 + .05 * (1 - apr)), giro = vueltas * Math.PI * 2 * paso(0, .74, g ** .85), por = Math.hypot(R, avance / (2 * Math.PI)), Lw = giro * por, tot = vueltas * Math.PI * 2 * .054 + .03 + cola, pts = [], ds = .0045; let m = 0;
  for (let y = sube; y > 0; y -= .006) pts.push({ p: new T.Vector3((1 - apr) * SEP * paso(sube, 0, y) * lado, y * lado, 0), m: -y }); // tramo recto antes de enrollarse
  const en = s => { const a = s / por, r = R * (1 - Math.exp(-a * 1.9)), f = a * lado * -1 + fase; return new T.Vector3(r * Math.cos(f) + (1 - apr) * SEP * lado * Math.exp(-a * 2), -lado * (a / (2 * Math.PI) * avance + .004), r * Math.sin(f)); };
  for (; m < Math.min(Lw, tot - .02); m += ds) pts.push({ p: en(m), m });
  const p = en(m), d = m > .01 ? en(m).sub(en(m - .006)).normalize() : new T.Vector3(0, -lado, 0), libre = new T.Vector3(p.x, 0, p.z).normalize().multiplyScalar(.55).add(new T.Vector3(.12 * Math.sin(t * 3), -lado * .9, .1 * Math.cos(t * 2.4))).normalize();
  for (const r0 = Math.max(.07, (tot - m) * .45); m < tot; m += ds) { pts.push({ p: p.clone(), m }); d.lerp(libre, ds / r0 * 1.1).normalize(); p.addScaledVector(d, ds); }
  // Con el nudo flojo, la cuerda dobla en curva: nada de pliegues donde acaba el tramo recto.
  if (apr < 1) { const w = pts.map(x => (1 - apr) * paso(-sube, -sube + .06, x.m) * (1 - paso(.10, .17, x.m)) * .9); for (let k = 0; k < 70; k++) { const q = pts.map(x => x.p.clone()); for (let i = 1; i < pts.length - 1; i++) if (w[i]) pts[i].p.lerp(q[i - 1].add(q[i + 1]).multiplyScalar(.5), w[i]); } }
  return pts;
}
// Recorte por letras: atlas con un nombre por casilla.
export function atlas(nombres) {
  const W = 2048, H = 350, n = Math.ceil(nombres.length / 2), l = document.createElement('canvas'); l.width = W; l.height = H * n; const g = l.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, l.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  nombres.forEach((x, i) => { let z = [...x].length < 4 ? 300 : 230; do { g.font = `800 ${z}px Figtree`; z -= 6; } while (g.measureText(x).width > 930); g.save(); g.translate((i % 2 + .5) * 1024, (Math.floor(i / 2) + .5) * H + z * .04); g.fillText(x, 0, 0); g.restore(); });
  const t = new T.CanvasTexture(l); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return { t, filas: n };
}
export const CHAPA = { an: .19, al: .096, gr: .0034 };
export function formaChapa() {
  const { an, al, gr } = CHAPA, r = .017, s = new T.Shape(), x = an / 2, y = al / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const h = new T.Path(); h.absarc(0, y - .0135, .0062, 0, Math.PI * 2, true); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: gr - .0016, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 3, curveSegments: 20 }); g.translate(0, -(y - .0135), -gr / 2 + .0008); return g; // el agujero queda en el origen
}
