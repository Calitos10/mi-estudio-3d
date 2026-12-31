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
    if (!g || /[.!?…]$/.test(g.texto) || lineas(`${g.texto} ${w.texto}`, max).length > 2) grupos.push(g = { ...w, palabras: [w.inicio] });
    else { g.texto += ' ' + w.texto; g.fin = w.fin; g.palabras.push(w.inicio); }
  }
  return grupos;
}
// El reparto por letras a veces llega tarde en los susurros: si la transcripción tiene las mismas palabras, mandan sus tiempos.
export function afinar(grupos, palabras) {
  const n = grupos.map(g => g.texto.split(' ').length); if (!palabras || n.reduce((a, b) => a + b, 0) !== palabras.length) return grupos; let i = 0;
  return grupos.map((g, k) => { const suyas = palabras.slice(i, i += n[k]); return { ...g, inicio: suyas[0].inicio, fin: suyas.at(-1).fin, ...(g.palabras && { palabras: suyas.map(p => p.inicio) }) }; });
}
export function lineas(texto, max) {
  const r = [];
  for (const w of texto.split(' ')) r.length && (r.at(-1) + ' ' + w).length <= max ? r[r.length - 1] += ' ' + w : r.push(w);
  if (r.length !== 2) return r;
  // Dos líneas de largo parecido, sin dejar una palabra suelta.
  const w = texto.split(' '); let mejor = r;
  for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')]; if (Math.max(...p.map(x => x.length)) < Math.max(...mejor.map(x => x.length))) mejor = p; }
  return mejor;
}
// Deja cada subtítulo un poco más en pantalla sin pisar el siguiente ni pasar del final.
export function ajustar(subs, final) {
  return subs.map((s, i) => ({ ...s, fin: Math.min(Math.max(s.fin + 0.25, s.inicio + 0.7), subs[i + 1]?.inicio ?? Infinity, final) }));
}
// Rótulo con palabras de otro color: colores: { "DENTRO": "#ff3b30" }.
const pintar = s => Object.entries(s.colores ?? {}).reduce((t, [p, x]) => t.replace(p, `{\\c${tono(x)}&}${p}{\\c${tono(s.color ?? '#ffffff')}&}`), s.texto.replace(/[{}\\]/g, ''));
const tono = x => `&H00${x.slice(5, 7)}${x.slice(3, 5)}${x.slice(1, 3)}`.toUpperCase();
const z = (n, l = 2) => String(n).padStart(l, '0');
const partes = (s, u) => { const n = Math.round(s * u); return [Math.floor(n / u / 3600), Math.floor(n / u / 60) % 60, Math.floor(n / u) % 60, n % u]; };
export const srt = (subs, max) => subs.map((s, i) => {
  const f = x => { const [h, m, q, r] = partes(x, 1000); return `${z(h)}:${z(m)}:${z(q)},${z(r, 3)}`; };
  return `${i + 1}\n${f(s.inicio)} --> ${f(s.fin)}\n${lineas(s.texto, max).join('\n')}\n`;
}).join('\n');
// Cada palabra aparece cuando se dice, en su sitio definitivo: el texto no baila.
function progresivo(s, max) {
  let i = 0; return lineas(s.texto.replace(/[{}\\]/g, ''), max).map(l => l.split(' ').map(p => { const a = Math.max(0, Math.round(((s.palabras?.[i++] ?? s.inicio) - s.inicio) * 1000)); return a < 40 ? `{\\alpha&H00&}${p}` : `{\\alpha&HFF&\\t(${a - 30},${a + 50},\\alpha&H00&)}${p}`; }).join(' ')).join('\\N');
}
export function ass(subs, [w, h], c, rotulos = []) {
  const f = x => { const [H, m, q, r] = partes(x, 100); return `${H}:${z(m)}:${z(q)}.${z(r)}`; };
  const color = tono;
  const mg = Math.round(w * c.margen_lateral), t = Math.round(Math.max(w, h) * c.tamano);
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${w}\nPlayResY: ${h}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: S,${c.fuente},${t},&H00FFFFFF,&H00140C08,&H80000000,0,1,${Math.round(t * (c.borde ?? .07))},${Math.round(t * .04)},8,${mg},${mg},${Math.round(h * c.altura)}\n\n[Events]\nFormat: Layer, Start, End, Style, Text\n` +
    subs.map(s => `Dialogue: 0,${f(s.inicio)},${f(s.fin)},S,{\\c${color(s.color)}&\\fad(${s.inicio > 0 ? 60 : 0},40)${s.altura === undefined ? '' : `\\pos(${w / 2},${Math.round(h * s.altura)})`}${s.cursiva ? '\\fax-0.16' : ''}}${c.progresivo ? progresivo(s, c.max_letras_linea) : lineas(s.texto.replace(/[{}\\]/g, ''), c.max_letras_linea).join('\\N')}`).join('\n') + '\n' +
    rotulos.map(s => `Dialogue: 1,${f(s.inicio)},${f(s.fin)},S,{\\fs${Math.round(t * (s.tam ?? .6))}\\bord${Math.max(2, Math.round(t * (c.borde ? c.borde * (s.tam ?? .6) * .9 : .04)))}\\fad(${s.salta ? 60 : 250},200)\\pos(${w / 2},${Math.round(h * (s.altura ?? .7))})${s.color ? `\\c${color(s.color)}&` : ''}${s.salta ? '\\fscx70\\fscy70\\t(0,130,\\fscx107\\fscy107)\\t(130,230,\\fscx100\\fscy100)' : ''}}${pintar(s)}\n`).join('');
}
