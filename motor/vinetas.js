// Lo que va dibujado encima de la imagen, como en un tebeo: bocadillos, marcadores, rótulos, opciones y destellos.
import * as T from 'three';
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), salta = u => { u = lim(u) - 1; return 1 + 2.7 * u ** 3 + 1.7 * u ** 2; };
const COLORES = { granate: ['#8e1b3a', '#ffffff'], azul: ['#1f56b8', '#ffffff'], verde: ['#2c8a4b', '#ffffff'], naranja: ['#f07a1a', '#ffffff'] };
export function crearVinetas(d, w, h) {
  const l = document.createElement('canvas'); l.width = w; l.height = h; l.style.cssText = 'position:absolute;left:0;top:0'; document.body.append(l); const g = l.getContext('2d'), U = w / 1080; // unidades: píxeles de un vídeo de 1080 de ancho
  const letra = (px, f = 'Figtree', p = 800) => { g.font = `${f === 'Figtree' ? p : 600} ${px * U}px ${f}`; };
  const parte = (t, max) => { const r = []; for (const s of t.split('\n')) { let a = ''; for (const p of s.split(' ')) { const n = a ? a + ' ' + p : p; if (a && g.measureText(n).width > max) { r.push(a); a = p; } else a = n; } r.push(a); } return r; };
  const caja = (x, y, a, b, r) => { g.beginPath(); g.roundRect(x, y, a, b, r); };
  const texto = (s, x, y, color, borde, gr) => { g.lineJoin = 'round'; if (gr) { g.strokeStyle = borde; g.lineWidth = gr * U; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); };
  const enPantalla = (c, camara, actores) => { if (Array.isArray(c) && c.length === 2) return [c[0] * w, c[1] * h]; const p = Array.isArray(c) ? new T.Vector3(...c) : actores[c]?.cabeza.localToWorld(new T.Vector3(0, -.055, .11)); if (!p) return null; p.project(camara); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
  const bocadillo = (b, t, camara, actores) => {
    if (t < b.inicio || t > b.fin) return; const e = salta((t - b.inicio) / .22) * (1 - lim((t - b.fin + .10) / .10)); if (e <= .01) return;
    const [fo, ti] = COLORES[b.color] ?? [b.color, '#ffffff'], tam = b.tam ?? 58; letra(tam); const L = parte(b.texto, (b.ancho ?? .62) * w), an = Math.max(...L.map(s => g.measureText(s).width)) + 84 * U, al = (L.length * tam * 1.14 + 54) * U, cx = b.pos[0] * w, cy = b.pos[1] * h, X = lim(cx, an / 2 + 34 * U, w - an / 2 - 34 * U), Q = enPantalla(b.cola, camara, actores);
    g.save(); g.translate(X, cy); g.scale(e, e); g.rotate((b.giro ?? 0) * Math.PI / 180 + .008 * Math.sin(t * 5)); if (b.tiembla) g.translate(Math.sin(t * 67) * 4 * U, Math.cos(t * 59) * 3 * U);
    const forma = () => { g.beginPath(); if (b.forma === 'onda') { const n = 46; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = Math.sign, ca = Math.cos(a), sa = Math.sin(a), k = 1 + .035 * Math.sin(a * 11 + t * 9), x = q(ca) * Math.abs(ca) ** .42 * an / 2 * k, y = q(sa) * Math.abs(sa) ** .42 * al / 2 * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); } else g.roundRect(-an / 2, -al / 2, an, al, Math.min(al / 2, 62 * U)); };
    const pico = () => { if (!Q) return; const qx = Q[0] - X, qy = Q[1] - cy, D = Math.hypot(qx, qy) || 1, larga = Math.min(D * .8, (b.larga ?? 105) * U + al / 2), ux = qx / D, uy = qy / D, bx = lim(qx * .25, -an * .30, an * .30), by = Math.sign(qy) * al * .30, n = 34 * U; g.beginPath(); g.moveTo(bx - n * (Math.abs(uy) + .2), by + n * ux * .4); g.quadraticCurveTo(bx + ux * larga * .4, by + uy * larga * .5, ux * larga + bx * .3, uy * larga); g.quadraticCurveTo(bx + ux * larga * .55 + n * .5, by + uy * larga * .4, bx + n * (Math.abs(uy) + .2), by - n * ux * .4); g.closePath(); };
    g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 26 * U; g.shadowOffsetY = 8 * U; g.strokeStyle = '#ffffff'; g.lineWidth = 15 * U; forma(); g.stroke(); g.shadowColor = 'transparent'; pico(); g.stroke(); g.fillStyle = fo; pico(); g.fill(); forma(); g.fill();
    g.globalAlpha = .16; g.fillStyle = '#ffffff'; caja(-an / 2 + 26 * U, -al / 2 + 12 * U, an - 52 * U, 9 * U, 5 * U); g.fill(); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((s, i) => texto(s, 0, (i - (L.length - 1) / 2) * tam * 1.14 * U + 3 * U, ti)); g.restore();
  };
  const marcadores = (m, t) => {
    g.textBaseline = 'middle'; g.textAlign = 'left'; let y = (m.y ?? .052) * h; const x0 = (m.x ?? .036) * w;
    m.lista.forEach((q, i) => {
      const e0 = (t - (m.entran != null ? m.entran + i * (m.paso ?? .16) : -9)) / .24, tarda = (m.cambios ?? []).filter(k => k.id === q.id && t >= k.t).at(-1), v = tarda?.valor ?? q.valor, g0 = tarda ? t - tarda.t : 9, e = salta(e0) * (1 + .38 * Math.exp(-g0 * 7) * Math.cos(g0 * 24)), al = 50 * U; if (e0 <= 0) { y += al + 10 * U; return; }
      letra(33); const a = g.measureText(q.texto).width, b = v === '' ? 0 : g.measureText(' ' + v).width, ic = q.corazon ? 40 * U : 0, an = a + b + ic + 40 * U; g.save(); g.translate(x0, y + al / 2); g.scale(e, e); if (g0 < .5) g.rotate(Math.sin(g0 * 40) * .05 * Math.exp(-g0 * 6));
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12 * U; caja(0, -al / 2, an, al, 14 * U); g.fillStyle = g0 < .6 ? '#d9201f' : 'rgba(18,16,28,.80)'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 4 * U; g.strokeStyle = q.color ?? '#ffffff'; g.stroke(); let x = 20 * U;
      if (ic) { g.save(); g.translate(x + 14 * U, 1 * U); g.scale(14 * U, 14 * U); g.beginPath(); g.moveTo(0, .95); g.bezierCurveTo(-1.5, -.1, -1, -1.15, 0, -.45); g.bezierCurveTo(1, -1.15, 1.5, -.1, 0, .95); g.fillStyle = q.color ?? '#ff4d73'; g.fill(); g.restore(); x += ic; } texto(q.texto, x, 2 * U, '#ffffff'); texto(' ' + v, x + a, 2 * U, g0 < .6 ? '#ffffff' : q.color ?? '#ffd34d'); g.restore(); y += al + 10 * U;
    });
  };
  const rotulo = (r, t) => {
    if (t < r.inicio || t > (r.fin ?? 1e9)) return; const u = (t - r.inicio) / (r.entra ?? .22), e = (r.efecto === 'golpe' ? 1 + 1.6 * (1 - lim(u)) ** 3 : salta(u)) * (1 - lim((t - (r.fin ?? 1e9) + .12) / .12)) * (r.late ? 1 + .035 * Math.sin((t - r.inicio) * 10 + (r.fase ?? 0)) : 1); letra(r.tam ?? 110, r.letra ?? 'Figtree'); const L = r.texto.split('\n'), al = (r.tam ?? 110) * 1.02 * U, an = Math.max(...L.map(s => g.measureText(s).width));
    g.save(); g.globalAlpha = lim(u * 3); g.translate(r.pos[0] * w, r.pos[1] * h); g.rotate((r.giro ?? 0) * Math.PI / 180); g.scale(e, e); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (r.fondo) { const a = an + 70 * U, b = al * L.length + 40 * U; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24 * U; g.shadowOffsetY = 9 * U; caja(-a / 2, -b / 2, a, b, 26 * U); g.fillStyle = r.fondo; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 9 * U; g.strokeStyle = r.borde ?? '#ffffff'; g.stroke(); }
    L.forEach((s, i) => texto(s, 0, (i - (L.length - 1) / 2) * al + 4 * U, r.color ?? '#ffffff', r.borde_letra ?? '#17121f', r.fondo ? 0 : (r.grosor ?? 26))); g.restore();
  };
  return { animar(t, camara, actores, partida) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (partida) partida(g, w, h, U);
    if (d.tubo) { const a = g.createRadialGradient(w / 2, h / 2, h * .30, w / 2, h / 2, h * .62); a.addColorStop(0, 'rgba(0,14,10,0)'); a.addColorStop(1, 'rgba(0,10,8,.72)'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,20,14,.13)'; for (let y = (t * 40 % 7) * U; y < h; y += 7 * U) g.fillRect(0, y, w, 2.6 * U); g.beginPath(); g.rect(0, 0, w, h); g.roundRect(34 * U, 34 * U, w - 68 * U, h - 68 * U, 130 * U); g.fillStyle = '#17150f'; g.fill('evenodd'); g.lineWidth = 9 * U; g.strokeStyle = '#d9cfb4'; g.beginPath(); g.roundRect(25 * U, 25 * U, w - 50 * U, h - 50 * U, 138 * U); g.stroke(); } // se mira desde dentro de un monitor
    for (const f of d.destellos ?? []) { const u = (t - f.t) / (f.dura ?? .18); if (u < 0 || u > 1) continue; g.globalAlpha = (1 - u) * (f.fuerza ?? .8); g.fillStyle = f.color ?? '#ffffff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    if (d.marcadores) marcadores(d.marcadores, t); for (const r of d.rotulos ?? []) rotulo(r, t); for (const b of d.bocadillos ?? []) bocadillo(b, t, camara, actores);
  } };
}
