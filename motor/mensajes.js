// Pantalla del móvil con mensajes de voz: chat abierto, chat grabando un audio o móvil bloqueado con un aviso.
import * as T from 'three';
const mezcla = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k)), liso = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export function crearMensajes(d, foto) {
  const W = 704, H = 1534, l = document.createElement('canvas'); l.width = W; l.height = H; const g = l.getContext('2d'), t = new T.CanvasTexture(l); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
  const material = new T.MeshBasicMaterial({ map: t, color: new T.Color(1, 1, 1).multiplyScalar(d.brillo ?? 1) }), seg = s => `0:${String(Math.max(0, Math.floor(s))).padStart(2, '0')}`;
  const txt = (x, y, tam, s, color = '#fff', al = 'left') => { g.font = `${tam}px Oswald`; g.fillStyle = color; g.textAlign = al; g.fillText(s, x, y); }, disco = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, placa = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const barras = (x, y, w, n, alto, hasta, vivo) => { for (let i = 0; i < n; i++) { const a = alto * (.18 + .82 * Math.abs(Math.sin(i * 1.9) * Math.sin(i * .53 + 1)) * (vivo ? .75 + .25 * Math.sin(vivo * 9 + i) : 1)), q = w / n; placa(x + i * q, y - a / 2, q * .55, a, 4, i / n < hasta ? '#ffd24a' : '#7d8fb8'); } };
  const cara = (x, y, r) => { disco(x, y, r, '#e2a13a'); disco(x, y - r * .18, r * .52, '#2a1d1a'); disco(x, y - r * .06, r * .34, '#b87350'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); disco(x, y + r * 1.02, r * .62, '#7a4a12'); g.restore(); };
  const micro = (x, y, k, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.roundRect(-13, -38, 26, 48, 13); g.fill(); g.beginPath(); g.arc(0, -4, 26, 0, Math.PI); g.moveTo(0, 22); g.lineTo(0, 36); g.stroke(); g.restore(); };
  // Lo que se refleja en el cristal: una foto del decorado, muy tenue, que se suma a la pantalla.
  const reflejo = (f, k) => { if (!f || !foto) return; const h = 980 * k, w = h * foto.width / foto.height, x = 40 + (W - 40) / 2 - w / 2, y = (d.tipo === 'bloqueo' ? 760 : 590) - 120 * (k - 1); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = f; g.beginPath(); g.rect(0, 268, W, H); g.clip(); g.drawImage(suave(), x, y, w, h); g.restore(); };
  let hecha; const suave = () => { if (hecha) return hecha; hecha = document.createElement('canvas'); const w = hecha.width = foto.width, h = hecha.height = foto.height, q = hecha.getContext('2d'); q.filter = `blur(${w / 200}px)`; q.drawImage(foto, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'destination-in'; for (const [x, y] of [[w, 0], [0, h]]) { const d = q.createLinearGradient(0, 0, x, y); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(.28, '#000'); d.addColorStop(.72, '#000'); d.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = d; q.fillRect(0, 0, w, h); } return hecha; }; // sin bordes
  const dibujar = s => {
    let hora = d.hora; for (const x of d.cambios ?? []) if (s >= x.t) hora = x.hora; const a = d.audio, u = a?.suena ? (s - a.suena[0]) / (a.suena[1] - a.suena[0]) : 0, sale = a?.desde == null ? 1 : liso((s - a.desde) / .3);
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#16203a'); f.addColorStop(1, '#080c18'); g.fillStyle = f; g.fillRect(0, 0, W, H); reflejo(d.reflejo?.fuerza, d.reflejo?.tam ?? 1);
    if (d.tipo === 'bloqueo') {
      txt(W / 2, 400, 270, hora, '#ffffff', 'center'); txt(W / 2, 132, 44, 'Hoy, de madrugada', '#b9c6e6', 'center'); placa(34, 500, W - 68, 330, 46, '#e9eefb'); cara(118, 596, 56); txt(196, 588, 56, d.nombre, '#10182c'); txt(196, 646, 40, 'Audio', '#51607f'); txt(W - 66, 600, 74, a.hora, '#d5262f', 'right');
      disco(118, 750, 34, '#1b2742'); g.fillStyle = '#fff'; for (const x of [104, 122]) g.fillRect(x, 734, 10, 32); placa(176, 700, W - 250, 98, 24, '#1b2742'); barras(196, 750, W - 290, 26, 74, u, u > 0 ? s : 0);
    } else {
      txt(44, 84, 58, hora); g.fillStyle = '#fff'; [14, 21, 28, 35].forEach((x, i) => g.fillRect(540 + i * 13, 78 - x, 8, x)); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(610, 48, 50, 28); g.fillRect(616, 54, 12, 16);
      g.fillStyle = '#22304f'; g.fillRect(0, 118, W, 150); cara(96, 193, 54); txt(176, 190, 62, d.nombre); txt(176, 242, 36, d.graba ? 'grabando audio…' : 'en línea', '#8fd8f0');
      if (a && sale > 0) { const y = 330 + 40 * (1 - sale); g.globalAlpha = sale; placa(34, y, W - 68, 250, 40, '#2c3d66'); const suena = u > 0 && u < 1; disco(106, y + 100, 48, '#ffd24a'); g.fillStyle = '#141d33'; if (suena || a.suena) { g.fillRect(88, y + 78, 13, 44); g.fillRect(111, y + 78, 13, 44); } else { g.beginPath(); g.moveTo(92, y + 74); g.lineTo(92, y + 126); g.lineTo(134, y + 100); g.fill(); }
        barras(184, y + 100, W - 270, 28, 96, u, suena ? s : 0); txt(70, y + 216, 42, a.dura ?? '0:06', '#b9c6e6'); txt(W - 70, y + 222, 74, a.hora, '#ff6b5e', 'right'); g.globalAlpha = 1; }
      if (d.graba) { const q = s - d.graba.desde, late = .5 + .5 * Math.sin(s * 7); placa(34, 1010, W - 68, 150, 75, '#2a1420'); disco(108, 1085, 22 + 5 * late, '#ff3b30'); txt(160, 1108, 66, seg(q + (d.graba.contador ?? 0))); barras(322, 1085, 200, 12, 90, 1, s); disco(W - 108, 1085, 88 + 8 * late, '#ff3b30'); micro(W - 108, 1085, 1.35, '#fff'); }
    }
    if (d.apagado) { const k = 1 - liso((s - d.apagado[0]) / Math.max(.01, d.apagado[1] - d.apagado[0])); if (k > 0) { g.fillStyle = `rgba(3,5,11,${k})`; g.fillRect(0, 0, W, H); } }
    t.needsUpdate = true;
  };
  return { material, dibujar };
}
