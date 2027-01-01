// Subtítulos palabra por palabra: la que suena va en blanco y las anteriores en gris claro. Se guardan en una capa aparte del vídeo.
import { normalizar } from './voz.mjs';
const CANTIDADES = [[['cien', 'mil'], '100.000'], [['diez', 'mil'], '10.000'], [['mil'], '1.000']];
export function cifras(w) {
  const r = []; for (let i = 0; i < w.length;) { const c = CANTIDADES.find(([n]) => n.every((x, k) => w[i + k] && normalizar(w[i + k].texto) === x)); if (!c) { r.push(w[i++]); continue; } const u = w[i + c[0].length - 1]; r.push({ texto: c[1] + (u.texto.match(/[^\p{L}\p{N}]+$/u)?.[0] ?? ''), inicio: w[i].inicio, fin: u.fin }); i += c[0].length; } return r;
}
// Grupos de una o dos líneas: se corta en los signos y en las pausas, y cada frase se reparte en trozos parecidos.
const ancho = w => w.reduce((s, x) => s + x.texto.length + 1, -1);
const reparte = (w, n, vale) => { // divide en n partes seguidas con la más larga lo más corta posible
  if (n === 1) return vale(w) ? [w] : null; let mejor = null, nota = Infinity;
  for (let i = 1; i <= w.length - n + 1; i++) { if (!vale(w.slice(0, i))) break; const r = reparte(w.slice(i), n - 1, vale); if (!r) continue; const k = Math.max(ancho(w.slice(0, i)), ...r.map(ancho)); if (k < nota) { nota = k; mejor = [w.slice(0, i), ...r]; } } return mejor; };
const enLineas = (w, max, n) => { for (let k = 1; k <= n; k++) { const r = reparte(w, k, x => ancho(x) <= max || x.length === 1); if (r) return r; } return null; };
export function agrupar(w, max, lineas = 2) {
  const f = []; for (const x of w) { const u = f.at(-1)?.at(-1); if (!u || /[.!?…]$/.test(u.texto) || x.inicio - u.fin > .45 || (/,$/.test(u.texto) && f.at(-1).length > 1)) f.push([x]); else f.at(-1).push(x); }
  return f.flatMap(x => { for (let n = 1; ; n++) { const r = reparte(x, n, y => !!enLineas(y, max, lineas)); if (r) return r.map(y => enLineas(y, max, lineas)); } });
}
export function assPalabras(grupos, [w, h], c) {
  const f = x => { const n = Math.max(0, Math.round(x * 100)); return `${Math.floor(n / 360000)}:${String(Math.floor(n / 6000) % 60).padStart(2, '0')}:${String(Math.floor(n / 100) % 60).padStart(2, '0')}.${String(n % 100).padStart(2, '0')}`; }, t = Math.round(h * c.tamano), y = Math.round(h * c.altura), limpia = s => s.replace(/[{}\\]/g, ''), ev = [];
  grupos.forEach((g, k) => { const l = g.lineas.flat(), paso = Math.round(t * 1.12), y0 = y + paso * (2 - g.lineas.length) / 2;
    l.forEach((x, i) => { const a = i ? x.inicio : g.inicio, b = i < l.length - 1 ? l[i + 1].inicio : g.fin; if (b - a < .005) return; let n = 0;
      g.lineas.forEach((li, j) => { const pinta = (gris, blanco, oculto, entra) => li.map(q => { const m = n++; return m < i ? `{\\1c${gris}\\1a&H00&\\fscx100\\fscy100}${limpia(q.texto)}` : m > i ? `{\\1a&HFF&\\fscx100\\fscy100}${limpia(q.texto)}` : `{\\1c${blanco}\\1a${entra ? '&H90&' : '&H00&'}\\fscx${entra ? 95 : 100}\\fscy${entra ? 95 : 100}${entra ? '\\t(0,70,\\1a&H00&\\fscx100\\fscy100)' : ''}}${limpia(q.texto)}`; }).join(' '), n0 = n;
        const sombra = li.map(q => { const m = n++; return `{\\1a${m > i ? '&HFF&' : '&H48&'}\\3a${m > i ? '&HFF&' : '&H6A&'}}${limpia(q.texto)}`; }).join(' '); ev.push(`Dialogue: 0,${f(a)},${f(b)},P,,0,0,0,,{\\an8\\pos(${w / 2},${Math.round(y0 + j * paso + t * .05)})\\1c&H000000&\\3c&H000000&\\bord${Math.round(t * .09)}\\blur${Math.round(t * .13)}}${sombra}`); n = n0;
        ev.push(`Dialogue: 1,${f(a)},${f(b)},P,,0,0,0,,{\\an8\\pos(${w / 2},${Math.round(y0 + j * paso)})\\bord0\\shad0}${pinta('&HC9C5C2&', '&HFFFFFF&', null, a > .02 || k > 0)}`); }); }); });
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${w}\nPlayResY: ${h}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: P,${c.fuente},${t},&H00FFFFFF,&H00000000,&H00000000,0,1,0,0,8,40,40,0\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${ev.join('\n')}\n`;
}
// Cada grupo se queda un momento más si nadie lo pisa.
export const rotular = (palabras, c, final) => { const g = agrupar(c.cifras === false ? palabras : cifras(palabras), c.max_letras_linea, c.lineas ?? 2).map(l => ({ lineas: l, texto: l.map(x => x.map(y => y.texto).join(' ')).join('\n'), inicio: l[0][0].inicio, fin: l.at(-1).at(-1).fin })); return g.map((x, i) => ({ ...x, inicio: Math.max(0, x.inicio), fin: Math.min(x.fin + .30, g[i + 1]?.inicio ?? Infinity, final) })); };
