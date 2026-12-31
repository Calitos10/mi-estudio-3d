// Subtítulos palabra a palabra: arriba y centrados, la que se dice en blanco, las anteriores atenuadas y un recuadro azul en las destacadas.
import fs from 'node:fs';
import path from 'node:path';
const LETRA = 'Figtree ExtraBold', RUTA = path.join(import.meta.dirname, 'fuentes/Figtree-ExtraBold.ttf');
const limpia = s => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
// Lo que mide cada letra, leído de la propia fuente: así el recuadro encaja sin adivinar.
let fuente; function letras() {
  if (fuente) return fuente; const b = fs.readFileSync(RUTA), tab = {}; for (let i = 0; i < b.readUInt16BE(4); i++) { const p = 12 + i * 16; tab[b.toString('latin1', p, p + 4)] = b.readUInt32BE(p + 8); }
  const em = b.readUInt16BE(tab.head + 18), n = b.readUInt16BE(tab.hhea + 34), asc = b.readUInt16BE(tab['OS/2'] + 74), desc = b.readUInt16BE(tab['OS/2'] + 76), mapa = new Map();
  for (let i = 0; i < b.readUInt16BE(tab.cmap + 2); i++) { const o = tab.cmap + b.readUInt32BE(tab.cmap + 8 + i * 8); if (b.readUInt16BE(o) !== 4) continue; const s = b.readUInt16BE(o + 6) / 2;
    for (let k = 0; k < s; k++) { const fin = b.readUInt16BE(o + 14 + k * 2), ini = b.readUInt16BE(o + 16 + s * 2 + k * 2), d = b.readInt16BE(o + 16 + s * 4 + k * 2), ro = o + 16 + s * 6 + k * 2, r = b.readUInt16BE(ro); for (let c = ini; c <= fin && c < 65535; c++) { const g = r ? b.readUInt16BE(ro + r + (c - ini) * 2) : c; mapa.set(c, g && (g + d) & 65535); } } }
  return fuente = { em, alto: (asc + desc) / em, ancho: c => b.readUInt16BE(tab.hmtx + Math.min(mapa.get(c) ?? 0, n - 1) * 4) / em };
}
export const medirTexto = (s, px) => [...s].reduce((a, c) => a + letras().ancho(c.codePointAt(0)), 0) * px;
// Palabras con su tiempo. "cifras" cambia lo dicho en letra por el número escrito: { "cien mil": "100.000" }.
export function palabrasDe(t, exactas, cifras = {}) {
  let l = [], p = null; t.letras.forEach((c, i) => { if (/\s/.test(c)) { p = null; return; } if (!p) l.push(p = { texto: '', inicio: t.inicio[i], fin: t.fin[i] }); p.texto += c; p.fin = t.fin[i]; });
  if (exactas?.length === l.length) l = l.map((w, i) => ({ ...w, inicio: exactas[i].inicio, fin: exactas[i].fin }));
  for (const [dicho, escrito] of Object.entries(cifras)) { const d = dicho.split(' ').map(limpia); for (let i = 0; i + d.length <= l.length; i++) if (d.every((x, k) => limpia(l[i + k].texto) === x)) { const u = l[i + d.length - 1]; l.splice(i, d.length, { texto: escrito + (u.texto.match(/[^\p{L}\p{N}]+$/u)?.[0] ?? ''), inicio: l[i].inicio, fin: u.fin }); } }
  for (const w of l) w.texto = w.texto.replace(/([?!])\.+$/, '$1'); // "?..." es una pausa para la voz, no se escribe
  // La transcripción suele escribir las cifras juntas: se prueba con ellas ya cambiadas.
  if (exactas?.length === l.length) l = l.map((w, i) => ({ ...w, inicio: exactas[i].inicio, fin: exactas[i].fin }));
  return l;
}
// Grupos de una o dos líneas; se corta al acabar la frase y, si ya hay bastante, en las comas.
export function agrupar(l, max = 19) {
  const r = []; let g = null;
  for (const w of l) {
    const u = g?.at(-1), cabe = g && partir([...g, w], max).length <= 2;
    if (!g || /[.!?…:]["»]?$/.test(u.texto) || (/,$/.test(u.texto) && g.length > 2) || !cabe || w.inicio - u.fin > .9) r.push(g = []); g.push(w);
  }
  // Una palabra sola al final de la frase se lleva a sus vecinas.
  for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if (b.length > 1 || /[.!?…:,]["»]?$/.test(a.at(-1).texto)) continue; while (a.length > 3 && b.length < 3) b.unshift(a.pop()); }
  // Un grupo no acaba en «una», «en», «hasta»...: esas palabras pasan al siguiente si caben en sus dos líneas.
  for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; while (a.length > 2 && FLOJAS.has(limpia(a.at(-1).texto)) && !/[.!?…:,]["»]?$/.test(a.at(-1).texto) && partir([a.at(-1), ...b], max).length <= 2) b.unshift(a.pop()); }
  return r;
}
const FLOJAS = new Set('a al ante con de del desde e el en hasta la las lo los me mi ni no o para pero por que se sin su sus te tu u un una y'.split(' '));
function partir(g, max) { const r = []; let n = 0; for (const w of g) { if (!r.length || n + 1 + w.texto.length > max) { r.push([w]); n = w.texto.length; } else { r.at(-1).push(w); n += 1 + w.texto.length; } } return r; }
const z = n => String(n).padStart(2, '0'), hora = s => { const c = Math.max(0, Math.round(s * 100)); return `${Math.floor(c / 360000)}:${z(Math.floor(c / 6000) % 60)}:${z(Math.floor(c / 100) % 60)}.${z(c % 100)}`; };
export function assPalabras(grupos, [W, H], { destaca = [], altura = .165, tam = .0285, max = 19 } = {}) {
  const px = Math.round(H * tam), fs = Math.round(px * letras().alto), sep = medirTexto(' ', px) * 1.15, alto = px * 1.32, on = new Set(destaca.map(limpia)), ev = [];
  const pon = (capa, a, b, t) => b - a > .005 && ev.push(`Dialogue: ${capa},${hora(a)},${hora(b)},P,,0,0,0,,${t}`);
  grupos.forEach((g, n) => {
    const fin = Math.min(g.at(-1).fin + .45, grupos[n + 1]?.[0].inicio ?? Infinity);
    partir(g, max).forEach((l, j) => {
      const a = l.map(w => medirTexto(w.texto, px)), caja = l.map(w => on.has(limpia(w.texto)) ? px * .16 : 0), y = Math.round(H * altura + j * alto); let x = W / 2 - (a.reduce((s, q) => s + q, 0) + sep * (l.length - 1) + 2 * caja.reduce((s, q) => s + q, 0)) / 2;
      l.forEach((w, i) => {
        x += caja[i]; const c = Math.round(x + a[i] / 2), k = g.indexOf(w), sig = Math.min(g[k + 1]?.inicio ?? fin, fin), pos = `\\an5\\pos(${c},${y})`, T = w.texto.replace(/[{}\\]/g, ''), sale = '\\fad(60,0)';
        pon(0, w.inicio, fin, `{${pos}${sale}\\1a&HFF&\\3c&H140A04&\\3a&H20&\\bord${Math.round(px * .20)}\\blur${Math.round(px * .15)}}${T}`); // halo oscuro: se lee sobre cualquier fondo
        if (caja[i]) { const m = px * .17, A = Math.round(a[i] + 2 * m), B = Math.round(px * 1.22), r = Math.round(px * .2); pon(1, w.inicio, fin, `{\\an7\\pos(${Math.round(c - A / 2)},${Math.round(y - B / 2)})${sale}\\1c&HE8642A&\\1a&H28&\\3c&HFFC08A&\\3a&H10&\\bord${Math.max(1, Math.round(px * .045))}\\p1}m ${r} 0 l ${A - r} 0 b ${A} 0 ${A} 0 ${A} ${r} l ${A} ${B - r} b ${A} ${B} ${A} ${B} ${A - r} ${B} l ${r} ${B} b 0 ${B} 0 ${B} 0 ${B - r} l 0 ${r} b 0 0 0 0 ${r} 0`); }
        pon(2, w.inicio, caja[i] ? fin : sig, `{${pos}${sale}\\bord0}${T}`); if (!caja[i]) pon(2, sig, fin, `{${pos}\\bord0\\1c&HDCCFC4&\\1a&H28&}${T}`);
        x += a[i] + caja[i] + sep;
      });
    });
  });
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 2\nScaledBorderAndShadow: yes\nYCbCr Matrix: TV.709\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: P,${LETRA},${fs},&H00FFFFFF,&H00140A04,&H80000000,0,1,0,0,5,0,0,0\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${ev.join('\n')}\n`;
}
// Estilo de comedia: abajo, letra grande con borde grueso y cada palabra entra con un salto. "destaca": { palabra: "#color" }, más grandes.
export function assComedia(grupos, [W, H], { destaca = {}, altura = .25, tam = .036, max = 17 } = {}) {
  const on = new Map(Object.entries(destaca).map(([k, v]) => [limpia(k), v])), bgr = c => `&H${c.slice(5, 7)}${c.slice(3, 5)}${c.slice(1, 3)}&`, ev = [], base = H * tam;
  grupos.forEach((g, n) => {
    const fin = Math.min(g.at(-1).fin + .35, grupos[n + 1]?.[0].inicio ?? Infinity), L = partir(g, max), abajo = H * (1 - (g[0].altura ?? altura));
    L.forEach((l, j) => {
      let px = l.map(w => on.has(limpia(w.texto)) ? base * 1.24 : base); const mide = () => l.reduce((s, w, i) => s + medirTexto(w.texto, px[i]), 0) + base * .30 * (l.length - 1), sobra = W * .88 / mide(); if (sobra < 1) px = px.map(x => x * sobra);
      const y = Math.round(abajo - (L.length - 1 - j) * base * 1.32); let x = (W - mide()) / 2;
      l.forEach((w, i) => {
        const a = medirTexto(w.texto, px[i]), c = Math.round(x + a / 2), color = on.get(limpia(w.texto)), T = w.texto.replace(/[{}\\]/g, ''), fs = Math.round(px[i] * letras().alto); x += a + base * .30; if (fin - w.inicio < .02) return;
        ev.push(`Dialogue: ${color ? 2 : 1},${hora(w.inicio)},${hora(fin)},P,,0,0,0,,{\\an5\\pos(${c},${y})\\fs${fs}\\bord${Math.round(base * .15)}\\shad${Math.round(base * .05)}\\1c${bgr(color ?? '#ffffff')}\\fscx70\\fscy70\\t(0,70,\\fscx112\\fscy112)\\t(70,140,\\fscx100\\fscy100)}${T}`);
      });
    });
  });
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 2\nScaledBorderAndShadow: yes\nYCbCr Matrix: TV.709\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: P,${LETRA},${Math.round(base)},&H00FFFFFF,&H001A0F14,&H60000000,0,1,0,0,5,0,0,0\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${ev.join('\n')}\n`;
}
export const subsDe = grupos => grupos.map(g => ({ texto: g.map(w => w.texto).join(' '), inicio: g[0].inicio, fin: g.at(-1).fin }));
