// Gente sentada en un velorio (o cualquier reunión): con una lista de sillas y una postura por grupo, escribe lo que hace cada uno.
// En el guion: "grupo": { quien, menos, cerca, pose, cambios: [{ t, pose, quien, dura }], actua: { id: { ... } }, tu: { ... } }
const G = Math.PI / 180, lim = (x, m) => Math.max(-m, Math.min(m, x)), red = a => a.map(x => Math.round(x * 1000) / 1000), gira = ([x, y, z], g) => [x * Math.cos(g) + z * Math.sin(g), y, -x * Math.sin(g) + z * Math.cos(g)];
const azar = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
export const POSES = { // cabeza: inclinación hacia delante; mira: a dónde se vuelve; manos: juntas en alto o en el regazo
  atenta: { cabeza: 5, tronco: 2, mira: 'ataud', emocion: 'tristeza', fuerza: .55 },
  reza: { cabeza: 13, tronco: 4, mira: 'ataud', emocion: 'rezo', manos: 'rosario', reza: true },
  quieta: { cabeza: 13, tronco: 4, mira: 'ataud', emocion: 'rezo', manos: 'rosario', quieto: .9 },
  dormida: { cabeza: 43, tronco: 9, mira: 'frente', emocion: 'cerrados', quieto: .8, ladea: 9 },
  alzada: { cabeza: -5, tronco: -2, mira: 'frente', emocion: 'cerrados', quieto: 1 },
  vuelta: { cabeza: 2, tronco: 0, mira: 'tu', emocion: 'cerrados', quieto: 1 }
};
export function sentar(g, e, falla) {
  const d = e.velorio; if (!d?.gente) falla('este escenario no tiene sillas con gente ("velorio.gente").');
  const ids = d.gente.map(q => q.id), esta = (l, n) => !l || l === 'todos' || l.includes(n); for (const n of [...[g.quien ?? []], [g.menos ?? []], [g.cerca ?? []], [Object.keys(g.actua ?? {})], ...(g.cambios ?? []).map(c => [c.quien ?? []])].flat(3)) if (n !== 'todos' && !ids.includes(n)) falla(`no hay nadie llamado "${n}" en la sala. Están: ${ids.join(', ')}.`);
  const sale = d.gente.flatMap((q, i) => {
    if (!esta(g.quien, q.id) || g.menos?.includes(q.id)) return []; const giro = (q.giro ?? 180) + 2.5 * azar(i, 1), pos = q.silla, cab = [pos[0], 1.29, pos[1]], rosario = !q.modelo.startsWith('compadre'), propio = g.actua?.[q.id] ?? {};
    const a = { personaje: q.id, modelo: q.modelo + (g.cerca?.includes(q.id) ? '' : '-ligero'), pos, giro, sentado: { asiento: d.asiento ?? .475, brazos: .575, ancho: .055, alcance: .27, manta: !q.modelo.startsWith('compadre'), avance: .40, cruza: .55, forma: 'agarra' }, emociones: [], cabeza: [], tronco: [], manos: [], reza: [], ...(q.talla && { talla: q.talla }), ...(q.tintes && { tintes: q.tintes }) };
    const claves = [{ t: 0, pose: g.pose ?? 'atenta' }, ...(g.cambios ?? []).filter(c => esta(c.quien, q.id) && !c.menos?.includes(q.id))];
    claves.forEach((c, j) => {
      const P = POSES[c.pose]; if (!P) falla(`no conozco la postura "${c.pose}". Hay: ${Object.keys(POSES).join(', ')}.`);
      const t = c.t + (j ? .035 * (1 + azar(i, j + 2)) : 0), dura = j ? c.dura ?? .5 : .05, a_ = P.mira === 'ataud' ? d.mira ?? [0, 1.0, -2.05] : P.mira === 'tu' ? g.hacia ?? d.tu : null, u = a_ && gira(a_.map((x, k) => x - cab[k]), -giro * G), Y = (u ? Math.atan2(u[0], u[2]) / G : 3 * azar(i, 5)) * (P.mira === 'ataud' ? .8 : 1), tr = lim(Y * (P.mira === 'tu' ? .34 : .2), 38), ca = lim(Y - tr, 84);
      a.cabeza.push({ t, dura, giro: red([P.cabeza + 2.5 * azar(i, 7) + (P.ladea ? 3 * azar(i, 8) : 0), ca + (P.ladea ? .6 * P.ladea * azar(i, 9) : 0), (P.ladea ?? 2) * azar(i, 11)]) }); a.tronco.push({ t, dura: dura + .15, giro: red([P.tronco + 1.5 * azar(i, 12), tr, 1.5 * azar(i, 13)]) }); a.emociones.push({ t, dura: Math.min(dura, .35), emocion: P.emocion, fuerza: P.fuerza ?? 1 });
      if (P.manos === 'rosario' && rosario) { a.rosario = true; for (const [lado, x] of [['izq', 1], ['der', -1]]) a.manos.push({ t: j ? t : -1, dura, lado, en: red(gira([x * .050, .84, .29], giro * G).map((v, k) => v + [pos[0], 0, pos[1]][k])), dedos: red(gira([-x * .62, .42, .66], giro * G)), palma: red(gira([-x * .75, 0, -.65], giro * G)), forma: 'agarra' }); } else if (a.manos.length) for (const lado of ['izq', 'der']) a.manos.push({ t, dura, lado });
      if (P.reza && rosario) a.reza.push([c.t, claves[j + 1]?.t ?? 999, .85 + .15 * azar(i, 14)]); if (P.quieto) a.quieto = Math.max(a.quieto ?? 0, claves.length === 1 ? P.quieto : P.quieto * .6);
    });
    if (!a.manos.length) delete a.manos; if (!a.reza.length) delete a.reza; return [{ ...a, ...propio, ...(propio.sentado && { sentado: { ...a.sentado, ...propio.sentado } }) }];
  });
  if (g.tu) { const { pos = [d.tu[0], d.tu[2]], ...x } = g.tu; sale.push({ personaje: 'tu', modelo: d.cuerpo ?? 'compadre', pos, giro: 180, sentado: { asiento: d.asiento ?? .475, brazos: .575, ancho: .13, alcance: .25, manta: false, avance: .40 }, solo: ['ropa', 'mano', 'pantalon', 'zapato'], emociones: [{ t: 0, emocion: 'neutro' }], ...x }); }
  return sale;
}
