// Convierte los tiempos por letra en subtítulos cortos.
export function trocear(t, max) {
  const palabras = []; let p = null;
  t.letras.forEach((c, i) => {
    if (/\s/.test(c)) { p = null; return; }
    if (!p) palabras.push(p = { texto: '', inicio: t.inicio[i], fin: t.fin[i] });
    p.texto += c; p.fin = t.fin[i];
  });
  const grupos = []; let g = null;
  for (const w of palabras) {
    if (!g || /[.!?…]$/.test(g.texto) || lineas(`${g.texto} ${w.texto}`, max).length > 2) grupos.push(g = { ...w });
    else { g.texto += ' ' + w.texto; g.fin = w.fin; }
  }
  return grupos;
}
export function lineas(texto, max) {
  const r = [];
  for (const w of texto.split(' ')) r.length && (r.at(-1) + ' ' + w).length <= max ? r[r.length - 1] += ' ' + w : r.push(w);
  return r;
}
// Deja cada subtítulo un poco más en pantalla sin pisar el siguiente ni pasar del final.
export function ajustar(subs, final) {
  return subs.map((s, i) => ({ ...s, fin: Math.min(Math.max(s.fin + 0.25, s.inicio + 0.7), subs[i + 1]?.inicio ?? Infinity, final) }));
}
const z = (n, l = 2) => String(n).padStart(l, '0');
const partes = (s, u) => { const n = Math.round(s * u); return [Math.floor(n / u / 3600), Math.floor(n / u / 60) % 60, Math.floor(n / u) % 60, n % u]; };
export const srt = (subs, max) => subs.map((s, i) => {
  const f = x => { const [h, m, q, r] = partes(x, 1000); return `${z(h)}:${z(m)}:${z(q)},${z(r, 3)}`; };
  return `${i + 1}\n${f(s.inicio)} --> ${f(s.fin)}\n${lineas(s.texto, max).join('\n')}\n`;
}).join('\n');
export function ass(subs, [w, h], c) {
  const f = x => { const [H, m, q, r] = partes(x, 100); return `${H}:${z(m)}:${z(q)}.${z(r)}`; };
  const color = x => `&H00${x.slice(5, 7)}${x.slice(3, 5)}${x.slice(1, 3)}`.toUpperCase();
  const mg = Math.round(w * c.margen_lateral), t = Math.round(Math.max(w, h) * c.tamano);
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${w}\nPlayResY: ${h}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: S,${c.fuente},${t},&H00FFFFFF,&H00140C08,&H80000000,0,1,${Math.round(t * .07)},${Math.round(t * .04)},8,${mg},${mg},${Math.round(h * c.altura)}\n\n[Events]\nFormat: Layer, Start, End, Style, Text\n` +
    subs.map(s => `Dialogue: 0,${f(s.inicio)},${f(s.fin)},S,{\\c${color(s.color)}&\\fad(60,40)}${lineas(s.texto.replace(/[{}\\]/g, ''), c.max_letras_linea).join('\\N')}`).join('\n') + '\n';
}
