// Pantalla del móvil para el "mándaselo a un amigo": una foto, el panel de compartir, el avión que sale y otras fotos después.
// d: { fotos: [a, b, c...], panel, elige, envia, pasa: [{ t, foto }] } con los segundos de cada cosa. Diseño propio, sin marcas de ninguna aplicación.
import * as T from 'three';
const lim = x => Math.min(1, Math.max(0, x)), liso = x => { x = lim(x); return x * x * (3 - 2 * x); }, rebota = x => { x = lim(x); return x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
export function crearCompartir(d, fotos) {
  const W = 704, H = 1534, l = document.createElement('canvas'); l.width = W; l.height = H; const g = l.getContext('2d'), t = new T.CanvasTexture(l); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
  const material = new T.MeshBasicMaterial({ map: t, color: new T.Color(1, 1, 1).multiplyScalar(d.brillo ?? 1.1) }), caras = [['#ff7a66', '#d63f3f'], ['#8f8dff', '#5a55e0'], ['#3fd6a0', '#1f9d78'], ['#ffb04a', '#ef7f1e']];
  const llena = (f, y0 = 0, zoom = 1) => { const k = Math.max(W / f.width, H / f.height) * zoom, w = f.width * k, h = f.height * k; g.drawImage(f, (W - w) / 2, (H - h) / 2 + y0, w, h); };
  const avion = (x, y, k, giro) => { g.save(); g.translate(x, y); g.rotate(giro); g.scale(k, k); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-26, -20); g.lineTo(30, 0); g.lineTo(-26, 20); g.lineTo(-16, 0); g.fill(); g.fillStyle = '#9fc0ff'; g.beginPath(); g.moveTo(-16, 0); g.lineTo(30, 0); g.lineTo(-20, 6); g.fill(); g.restore(); };
  return { material, dibujar(s) {
    const pasa = (d.pasa ?? []).filter(x => s >= x.t), ult = pasa.at(-1); g.globalAlpha = 1; llena(fotos[pasa.at(-2)?.foto ?? 0], 0, 1 + .015 * s); if (ult) { g.globalAlpha = liso((s - ult.t) / (ult.dura ?? .3)); llena(fotos[ult.foto]); g.globalAlpha = 1; }
    const sube = rebota((s - d.panel) / .45) - liso((s - d.envia - .35) / .3); if (sube > 0) {
      const y = H - 560 * sube; const f = g.createLinearGradient(0, y - 160, 0, y); f.addColorStop(0, '#0000'); f.addColorStop(1, '#0009'); g.fillStyle = f; g.fillRect(0, y - 160, W, 160); g.fillStyle = '#171b2a'; g.beginPath(); g.roundRect(0, y, W, 640, 48); g.fill(); g.fillStyle = '#4a5168'; g.beginPath(); g.roundRect(W / 2 - 46, y + 22, 92, 10, 5); g.fill();
      caras.forEach(([a, b], i) => { const x = 106 + i * 164, Y = y + 158, e = i === 1 ? rebota((s - d.elige) / .3) : 0, r = 62 + 7 * e, q = g.createLinearGradient(0, Y - r, 0, Y + r); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.arc(x, Y, r, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(x, Y, r, 0, 7); g.clip(); g.fillStyle = '#fffd'; g.beginPath(); g.arc(x, Y - 14, 22, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, Y + 54, 42, 38, 0, 0, 7); g.fill(); g.restore();
        if (e > 0) { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(x, Y, r + 10, 0, 7); g.stroke(); g.fillStyle = '#2f7bff'; g.beginPath(); g.arc(x + 48, Y + 48, 24 * e, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 38, Y + 49); g.lineTo(x + 46, Y + 57); g.lineTo(x + 60, Y + 40); g.stroke(); } g.fillStyle = '#5a6178'; g.beginPath(); g.roundRect(x - 40, y + 250, 80, 14, 7); g.fill(); });
      const k = 1 - .07 * Math.exp(-(((s - d.envia) / .09) ** 2)), on = liso((s - d.elige) / .2); g.save(); g.translate(W / 2, y + 380); g.scale(k, k); g.fillStyle = on > .5 ? '#2f7bff' : '#2b3f70'; g.beginPath(); g.roundRect(-270, -56, 540, 112, 56); g.fill(); if (s < d.envia) avion(0, 0, 1.25, -.35); g.restore();
    }
    const v = (s - d.envia) / .55; if (v > 0 && v < 1) { const e = v * v; for (let i = 5; i >= 0; i--) { const q = Math.max(0, e - i * .03); g.globalAlpha = i ? .12 : 1; avion(W / 2 + 420 * q, H - 180 - 1150 * q, 1.4 + 1.6 * q, -.35 - .55 * q); } g.globalAlpha = 1; }
    t.needsUpdate = true;
  } };
}
