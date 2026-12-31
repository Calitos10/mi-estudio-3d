// El director: convierte un guion corto (guion.json) en el proyecto completo, con cámaras, luces, gestos y tiempos.
import fs from 'node:fs';
import path from 'node:path';
import { ErrorEstudio, leerJSON } from './util.mjs';
const RAIZ = path.resolve(import.meta.dirname, '..'), G = Math.PI / 180;
const mas = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), menos = (a, b) => a.map((x, i) => x - b[i]), largo = a => Math.hypot(...a), uno = a => { const l = largo(a) || 1; return a.map(x => x / l); }, gira = ([x, y, z], g) => [x * Math.cos(g) + z * Math.sin(g), y, -x * Math.sin(g) + z * Math.cos(g)], red = a => a.map(x => Math.round(x * 1000) / 1000);
export const PLANOS = ['general', 'primer', 'muycerca', 'hombro', 'detalle', 'cenital', 'ojos', 'libre', 'negro'];
export const VARIANTES = 5; // formas distintas de rodar cada plano, para que el revisor elija

export function dirigir(g, { duracionVoz, variantes = {}, centros = {} }) {
  const estilos = leerJSON(path.join(RAIZ, 'motor/estilos.json')), est = estilos[g.categoria]; if (!est) throw new ErrorEstudio(`No conozco la categoría "${g.categoria}". Hay: ${Object.keys(estilos).join(', ')}.`);
  const decorado = n => { const f = path.join(RAIZ, 'biblioteca/escenarios', n ?? '', 'escenario.json'); if (!n || !fs.existsSync(f)) throw new ErrorEstudio(`No existe el escenario "${n}" en la biblioteca.`); return leerJSON(f); };
  const modelos = Object.fromEntries(Object.entries(g.personajes).filter(([, p]) => p.modelo).map(([n, p]) => [n, leerJSON(path.join(RAIZ, 'biblioteca/personajes', p.modelo, 'personaje.json'))]));
  const donde = {}, visibles = {}, estado = {}; let generalN = 0, amb = null, movil = null, marca = null, fase = 0, dura0 = 0; // fase: segundos que lleva la toma si los planos van seguidos
  const planos = g.escenas.map((s0, i) => {
    const s = s0.plano === 'cenital' ? { ...s0, plano: 'detalle', detalle: s0.detalle ?? 'cenital', con_gente: true } : s0;
    const id = `p${String(i + 1).padStart(2, '0')}`, nomEsc = s.escenario ?? g.escenario, e = decorado(nomEsc), falla = m => { throw new ErrorEstudio(`Escena ${i + 1} (${id}): ${m}`); };
    if (!PLANOS.includes(s.plano)) falla(`no conozco el plano "${s.plano}". Hay: ${PLANOS.join(', ')}.`);
    const capas = [...new Set(Object.values(e.pases ?? {}).flatMap(x => Object.keys(x)))];
    for (const x of s.efectos ?? []) if (x.tipo === 'luz' && !capas.includes(x.capa)) falla(`el escenario no tiene la luz "${x.capa}". Hay: ${capas.join(', ')}.`);
    for (const n of [...Object.keys(s.actuan ?? {}), ...Object.keys(s.sitios ?? {}), ...(s.a ? [s.a] : []), ...(s.sobre ? [s.sobre] : []), ...(s.dialogos ?? []).map(d => d.personaje)]) if (!g.personajes[n]) falla(`el personaje "${n}" no está en "personajes". Hay: ${Object.keys(g.personajes).join(', ')}.`);
    Object.assign(donde, s.sitios ?? {}); for (const [n, p] of Object.entries(g.personajes)) if (p.sitio && !(n in donde)) donde[n] = p.sitio; Object.assign(visibles, s.piezas ?? {});
    for (const n of Object.keys(visibles)) if (!e.piezas?.[n]) falla(`el escenario no tiene la pieza "${n}".`);
    const sitio = n => { const q = e.sitios?.[donde[n]]; if (!q) falla(`no existe el sitio "${donde[n]}" para ${n}. Hay: ${Object.keys(e.sitios ?? {}).join(', ')}.`); return q; };
    const estan = Object.keys(modelos).filter(n => donde[n]), cuentan = estan.filter(n => !g.personajes[n].fondo), pasos = Object.fromEntries(estan.map(n => [n, [s.actuan?.[n] ?? []].flat().filter(k => k.anda).map(k => { const q = typeof k.anda.a === 'string' ? e.sitios?.[k.anda.a] ?? falla(`${n} anda hacia "${k.anda.a}", que no existe. Hay: ${Object.keys(e.sitios ?? {}).join(', ')}.`) : { pos: k.anda.a }, giro = k.anda.giro ?? q.giro; return { t: k.t ?? 0, dura: k.anda.dura ?? 1.2, ...(q.pos && { a: q.pos }), ...(giro !== undefined && { giro }) }; })]));
    const cuerpo = (n, t = 0) => { const q = sitio(n), r = { pos: q.pos, giro: q.giro ?? 0 }; for (const k of pasos[n] ?? []) if (k.t <= t) { r.pos = k.a ?? r.pos; r.giro = k.giro ?? r.giro; } return r; }; // dónde acaba tras los pasos que ya ha empezado a dar
    const cab = (n, t = 0) => { const q = sitio(n), m = modelos[n], { pos } = cuerpo(n, t); return [pos[0], q.sentado ? q.sentado.asiento + .10 - m.huesos.cadera[1] : (q.altura ?? m.altura) - .002, pos[1]]; };
    const cen = n => centros[id]?.[n] ?? cab(n); // dónde está de verdad la cabeza, medido por el revisor
    // Tiempos: las frases van seguidas, con la pausa que pide el estilo.
    let t = s.entrada ?? .35; const dialogos = (s.dialogos ?? []).map(d => { const inicio = d.inicio ?? t; t = inicio + duracionVoz(d) + (d.pausa ?? est.entre_frases); return { personaje: d.personaje, texto: d.texto, ...(d.por && { por: d.por }), inicio: Math.round(inicio * 100) / 100 }; });
    const dur = Math.round(Math.max(s.dura ?? 0, dialogos.length ? t - est.entre_frases + (s.cola ?? est.cola) : 0, 1) * 30) / 30;
    const prota = s.a ?? s.dialogos?.find(d => estan.includes(d.personaje))?.personaje ?? cuentan[0] ?? estan[0], otro = s.sobre ?? cuentan.find(n => n !== prota), frente = s.sobre || cuentan.length < 3 ? otro : null; // con mucha gente, cada uno da la cara hacia donde está sentado
    if (s.plano === 'ojos' && !s.ojos) falla('falta "ojos": de quién es el punto de vista.'); if (s.plano === 'ojos' && !estan.includes(s.ojos)) falla(`"${s.ojos}" no está en la escena.`);
    // A qué mira cada uno: a otro personaje, a un detalle, a la cámara o a un punto.
    const punto = (n, a, t = 0) => Array.isArray(a) ? a : modelos[a] ? cab(a, t) : e.detalles?.[a]?.en ?? falla(`${n} mira a "${a}", que no existe.`);
    const libre = s.plano === 'libre' ? (s.camara ?? falla('falta "camara": por dónde va la cámara.')).map(({ mueve = [0, 0, 0], ...k }) => ({ ...k, ...(k.mira && { mira: mas(punto('La cámara', k.mira, k.t), mueve) }), ...(k.foco && typeof k.foco !== 'number' && { foco: punto('La cámara', k.foco, k.t) }) })) : null; if (libre && !(libre[0].pos && libre[0].mira)) falla('la primera clave de "camara" necesita "pos" y "mira".');
    const camEn = t => { const k = libre.filter(x => x.pos), i = k.findIndex(x => x.t > t); if (i < 0) return k.at(-1).pos; if (!i) return k[0].pos; const u = (t - k[i - 1].t) / (k[i].t - k[i - 1].t); return k[i - 1].pos.map((x, j) => x + (k[i].pos[j] - x) * u); };
    const actores = s.plano === 'negro' ? [] : estan.filter(n => n !== s.ojos && (s.plano !== 'detalle' || s.con_gente)).map(n => {
      const q = sitio(n), giro0 = q.giro ?? 0; let H = cab(n), giro = giro0, pos = q.pos; const L = v => red(gira(v, giro * G)), W = v => red(mas([pos[0], 0, pos[1]], gira(v, giro * G))), claves = [s.actuan?.[n] ?? {}].flat().map(k => ({ t: 0, ...k })); estado[n] ??= { emocion: 'neutro', fuerza: 1, mira: otro && n === prota ? otro : cuentan.find(x => x !== n) ?? 'camara', gesto: q.mesa ? 'mesa' : 'libre' };
      if (claves[0].t > 0) claves.unshift({ t: 0 });
      const osc = s.oscuro?.[n] ?? g.personajes[n].oscuro, art = modelos[n].dedos ? (modelos[n].huesos.brazo[0] + modelos[n].huesos.brazo[1]) / .48 : 1, a = { personaje: n, pos: q.pos, giro, ...(q.altura && { altura: q.altura }), ...(g.personajes[n].quieto && { quieto: true }), ...(pasos[n].length && { pasos: pasos[n] }), ...(osc && { oscuro: osc }), ...(s.ver?.[n] && { ver: s.ver[n] }), ...(q.sentado && { sentado: { ...q.sentado, manta: !!g.personajes[n].manta } }), ...(g.personajes[n].sin_reflejo && { sin_reflejo: true }), emociones: [], cabeza: [], tronco: [], mira: [], manos: [] };
      const mano = (t, lado, en, dedos, palma, forma, dura) => a.manos.push({ t, dura, lado, en: W(en), dedos: L(dedos), palma: L(palma), ...(forma && { forma }) }), hy = H[1], my = q.mesa ? q.mesa + .05 : hy - .55, [mx, mz] = q.manos ?? [.15, .40];
      const GESTOS = {
        libre: (t, d) => ['izq', 'der'].forEach(lado => a.manos.push({ t, dura: d, lado })), mesa: (t, d) => [['izq', 1], ['der', -1]].forEach(([l, x]) => mano(t, l, [x * mx, my, mz], [-x * (q.manos ? .75 : .3), -.05, 1], [0, -1, 0], null, d)),
        senalar: (t, d, k) => { const u = uno(gira(menos(punto(n, k.hacia ?? k.mira ?? estado[n].mira), [H[0], hy - .2, H[2]]), -giro * G)), dedos = uno(mas(u, [0, 1.2, 0])); mano(t, u[0] > 0 ? 'izq' : 'der', mas([u[0] > 0 ? .16 : -.16, hy - .24, .12], u, .16), dedos, [0, -1, 0], 'relajada', d); },
        pensar: (t, d) => mano(t, 'der', [-.07, hy - .21, .15], [.35, 1, -.1], [.2, 0, -1], 'relajada', d), ofrecer: (t, d) => mano(t, 'der', [-.10, my + .10, .43], [.1, .1, 1], [0, 1, 0], 'abierta', d),
        encoger: (t, d) => [['izq', 1], ['der', -1]].forEach(([l, x]) => mano(t, l, art < 1 ? [x * .20, hy - .27, .13] : [x * .34, hy - .36, .24], [x * .5, .1, 1], [0, 1, .1], 'abierta', d)), taparse: (t, d) => mano(t, 'der', [-.02, hy - .15, .16], [.8, .5, 0], [0, .1, -1], 'relajada', d),
        // Gestos pensados para manos con dedos articulados.
        asustar: (t, d) => [['izq', 1], ['der', -1]].forEach(([l, x]) => mano(t, l, [x * (.13 + .06 * art), hy - .13, .10 + .10 * art], [x * .25, 1, .12], [x * -.15, -.1, 1], 'abierta', d)),
        pecho: (t, d) => { mano(t, 'der', [-.055, hy - .245, .045 + .15 * art], [.80, .62, .05], [.1, 0, -1], 'coger', d); mano(t, 'izq', [.050, hy - .250, .065 + .15 * art], [-.80, .55, .05], [-.1, 0, -1], 'coger', d); },
        apartar: (t, d, k) => { const u = uno(gira(menos(punto(n, k.hacia ?? k.mira ?? estado[n].mira, t), [H[0], hy - .15, H[2]]), -giro * G)), x = u[0] > 0 ? 1 : -1, b = .44 * art; mano(t, x > 0 ? 'izq' : 'der', mas([x * .08, hy - .16, 0], u, b), uno([u[0] * .35, 1, u[2] * .35]), u, 'abierta', d); mano(t, x > 0 ? 'der' : 'izq', [-x * .13, hy - .33, .12], [x * .3, .1, 1], [0, -1, .1], 'suave', d); },
        contar: (t, d, k) => { mano(t, 'der', [-.115, hy - .185, .06 + .14 * art], [-.10, 1, .06], [.12, 0, 1], ['uno', 'dos', 'tres', 'cuatro', 'cinco'][(k.dedos ?? 1) - 1], d); if (!estado[n].contando) mano(t, 'izq', [.06, hy - .285, .05 + .14 * art], [-.8, .45, .1], [-.1, .1, -1], 'suave', d); estado[n].contando = true; },
        silencio: (t, d) => { // el dedo va a los labios, que giran con la cabeza
          const m = estado[n].mira, u = m === 'camara' && !libre ? [0, 0, 1] : gira(menos(m === 'camara' ? camEn(t) : punto(n, m, t), H), -giro * G), g = Math.max(-45, Math.min(45, Math.atan2(u[0], u[2]) / G * .8)), R = v => gira(v, g * G);
          mano(t, 'der', mas(R([.008, 0, .147]), [0, hy - .124, 0]), R([.16, 1, -.10]), R([1, -.25, -.35]), 'indice', d); mano(t, 'izq', [.05, hy - .28, .05 + .14 * art], [-.8, .4, .1], [-.1, .1, -1], 'suave', d); }
      };
      for (const [j, k] of claves.entries()) {
        ({ pos, giro } = cuerpo(n, k.t)); H = cab(n, k.t); if (k.gesto && k.gesto !== 'contar') delete estado[n].contando;
        const v = estado[n], d = j ? k.dura ?? .45 : .05; Object.assign(v, Object.fromEntries(Object.entries({ fuerza: k.emocion ? 1 : undefined, ...k }).filter(([c, x]) => ['emocion', 'fuerza', 'mira', 'gesto'].includes(c) && x !== undefined)));
        a.emociones.push({ t: k.t, emocion: v.emocion, fuerza: v.fuerza, dura: d }); if (!GESTOS[v.gesto]) falla(`no conozco el gesto "${v.gesto}". Hay: ${Object.keys(GESTOS).join(', ')}.`); if (!j || k.gesto) GESTOS[v.gesto](j ? k.t : -1, j ? .5 : .05, k); // el gesto de partida ya está hecho en el primer fotograma
        // Los ojos van al punto; la cabeza hace casi todo el giro y el tronco acompaña.
        const cam = v.mira === 'camara', u = cam ? null : gira(menos(punto(n, v.mira, k.t), H), -giro * G), y = cam ? null : Math.atan2(u[0], u[2]) / G, x = cam ? 0 : -Math.atan2(u[1], Math.hypot(u[0], u[2])) / G; a.mira.push({ t: k.t, a: cam ? 'camara' : red(punto(n, v.mira, k.t)), ...(k.ojos && { dura: k.ojos }) });
        const lim = (z, m) => Math.max(-m, Math.min(m, z)), ext = k.cabeza ?? [0, 0, 0]; a._cam ??= []; if (cam) a._cam.push([a.cabeza.length, ext, k.t]); const suelta = k.solo_ojos && a.cabeza.length ? { ...a.cabeza.at(-1), t: k.t } : null; if (suelta) { if (cam) a._cam.pop(); a.emociones.at(-1).t = k.t; continue; } // miran los ojos y la cabeza no acompaña
         a.cabeza.push({ t: k.t, dura: d, giro: red([lim((x ?? 0) * .7, 28) + ext[0], lim((y ?? 0) * .72, 62) + ext[1], ext[2]]) }); a.tronco.push({ t: k.t, dura: d + .2, giro: red([k.inclina ?? q.inclina ?? 0, lim((y ?? 0) * .22, 22), 0]) });
      }
      for (const m of claves) if (m.come) for (let k = 0, x = m.t + .15 + .37 * (estan.indexOf(n) % 3); x < m.t + m.come; k++, x += .75 + .2 * ((k + estan.indexOf(n)) % 3)) { // manos que se mueven un poco sobre el plato
        const u = k % 2 ? 0 : 1, l = k % 4 < 2 ? 'der' : 'izq', sg = l === 'der' ? -1 : 1; mano(x, l, [sg * mx * (1 + .10 * u), my + .022 * u, mz + .03 * u], [-sg * (q.manos ? .75 : .3), -.05 - .12 * u, 1], [0, -1, 0], null, .5);
      }
      for (const m of claves) for (const k of m.manos ?? []) a.manos.push({ dura: .6, ...k, t: k.t ?? m.t }); // manos llevadas a un punto exacto del decorado
      for (const m of claves) if (m.inquieto) { // dedos que no paran: se frotan, se cierran, vuelven
        const base = a.manos.filter(k => k.en && k.t <= m.t).slice(-2); for (let k = 0, x = m.t + .35; x < m.t + m.inquieto; k++, x += .34 + .13 * ((k * 7) % 4)) { const b = base[k % 2]; if (!b) break; const s_ = Math.sin(k * 2.4), c_ = .22 + .16 * ((k * 5) % 3); a.manos.push({ ...b, t: Math.round(x * 100) / 100, dura: .32, en: red(mas(b.en, [.006 * s_, .007 * Math.cos(k * 1.7), .004 * s_])), forma: [c_ + .16, c_ + .30, c_ + .22, c_ + .34, .30 + .2 * s_].map(z => Math.round(Math.max(0, Math.min(1, z)) * 100) / 100) }); }
      }
      a.manos.sort((x, y) => x.t - y.t);
      for (const m of claves) if (m.mastica) (a.mastica ??= []).push({ t: m.t, dura: m.mastica }); if (s.actuan?.[n] && [s.actuan[n]].flat().some(k => k.temblor)) a.temblor = [s.actuan[n]].flat().find(k => k.temblor).temblor; const acc = [s.accesorios?.[n] ?? g.personajes[n].accesorio].flat().filter(Boolean); if (acc.length) a.accesorios = acc; return a;
    });
    // Cámara: cada plano tiene varias versiones y el revisor se queda con la mejor.
    const va = s.fija ? s.version ?? 0 : variantes[id] ?? s.version ?? 0, gen = e.generales ?? [], lejos = [1, 1, 1.25, 1, 1][va] * (s.distancia ?? 1), ang = [30, 14, 30, 48, -30][va], mov = s.mover ?? (s.plano === 'detalle' || s.plano === 'general' ? 'acercar' : 'acercar'), em = est.empuje * (mov === 'quieta' ? 0 : mov === 'alejar' ? -1 : 1);
    let claves, fov, sujeto = null; const cual = gen[s.general ?? 0] ?? falla('el escenario no tiene planos generales.'), lado = n => { const q = sitio(n), f = frente ? uno(menos(cab(n === prota ? otro : prota), cab(n))) : gira([0, 0, 1], (q.giro ?? 0) * G), c = menos(cual.pos, cab(n)); return { f: uno([f[0], 0, f[2]]), s: Math.sign(f[2] * c[0] - f[0] * c[2]) || 1 }; };
    if (libre) { fov = libre[0].fov ?? 40; claves = libre.map(k => ({ ...k, ...(k.mira && !k.foco && { foco: k.mira }) })); }
    else if (s.plano === 'negro') { fov = 40; claves = [{ t: 0, pos: cual.pos, mira: cual.mira, foco: cual.mira }]; }
    else if (s.plano === 'ojos') { // lo que ve un personaje, que no sale; "atras" aleja la cámara para que quepan más
      const H = cab(s.ojos), [x, y] = s.ver_a ? [punto(s.ojos, s.ver_a), 0] : [cab(prota), 0], u = uno(menos(x, H)), p = mas(mas(H, [0, .05, 0]), u, .08 - (s.atras ?? 0)); sujeto = !s.ver_a || modelos[s.ver_a] ? prota : null; fov = 40; claves = [{ t: 0, pos: p, mira: x, foco: x }, { t: dur, pos: mas(p, u, .10 * em), mira: x, foco: x }]; }
    else if (s.plano === 'general') { const k = gen[((s.general ?? generalN++) + va) % gen.length], u = uno(menos(k.mira, k.pos)); fov = k.fov + (va > 1 ? 6 : 0); const foco = estan.length ? cab(prota) : k.mira; claves = [{ t: 0, pos: k.pos, mira: k.mira, foco }, { t: dur, pos: mas(k.pos, u, .28 * em), mira: k.mira, foco }]; }
    else if (s.plano === 'detalle') { const k = e.detalles?.[s.detalle] ?? falla(`no existe el detalle "${s.detalle}". Hay: ${Object.keys(e.detalles ?? {}).join(', ')}.`), p = mas(k.en, k.desde, lejos); fov = k.fov ?? 34; claves = [{ t: 0, pos: p, mira: k.en, foco: k.en }, { t: dur, pos: mas(p, k.desde, -.14 * em), mira: k.en, foco: k.en }]; }
    else {
      sujeto = prota; const H = cen(prota), { f, s: sg } = lado(prota), der = [f[2], 0, -f[0]];
      if (s.plano === 'hombro' && otro) { const P = cen(otro), atras = mas(mas(P, f, .78 * lejos), der, sg * [.25, .31, .28, .25, .20][va]), a = mas(atras, [0, .10 + (va === 3 ? .14 : 0), 0]), m = mas(mas(H, der, -sg * .09), [0, -.10, 0]); fov = 28; claves = [{ t: 0, pos: a, mira: m, foco: H }, { t: dur, pos: mas(a, uno(menos(m, a)), .10 * em), mira: m, foco: H }]; }
      else {
        const mc = s.plano === 'muycerca', d = (mc ? .72 : 1.15) * lejos; fov = mc ? 30 : 32; const u = gira(f, sg * (s.angulo ?? ang) * G), y = s.altura ?? (mc ? .0 : -.02), a = mas(mas(H, u, d), [0, y, 0]), m = mas(mas(H, f, mc ? .02 : .06), [0, mc ? -.035 : -.11, 0]); if (s.aire) { const w = uno([u[2], 0, -u[0]]); m[0] += w[0] * s.aire; m[2] += w[2] * s.aire; } const sen = [s.actuan?.[prota] ?? []].flat().find(k => k.gesto === 'senalar'); if (sen) { const w = uno(menos(punto(prota, sen.hacia ?? sen.mira ?? otro), H)); m[0] += w[0] * .16; m[2] += w[2] * .16; } claves = [{ t: 0, pos: a, mira: m, foco: mas(H, f, .06) }, { t: dur, pos: mas(a, uno(menos(m, a)), (mc ? .07 : .14) * em), mira: m, foco: mas(H, f, .06) }];
      }
    }
    if (s.mover === 'llegar') { const [k0, k1] = claves, atras = menos(k0.pos, k1.pos); claves = [{ ...k0, pos: mas(k0.pos, atras) }, { ...k0, t: k1.t }]; } // acaba justo donde empieza ese mismo encuadre
    if (s.viene) claves = [{ t: 0, ...s.viene, foco: s.viene.mira }, ...(s.viene.pasa ?? []).map((k, j, l) => ({ t: dur * (j + 1) / (l.length + 1), ...k, foco: k.mira })), { ...claves[0], t: dur }].map(({ pasa, ...k }) => k); // llega a este encuadre desde otro sitio
    if (s.fov) fov = s.fov; const quita = [...new Set([...(s.quita ?? []), ...(s.plano === 'detalle' ? e.detalles[s.detalle].quita ?? [] : [])])];
    if (s.foco) { claves = claves.map(({ foco, ...k }) => k); for (const x of s.foco) { const f = modelos[x.en] ? cen(x.en) : punto(prota, x.en), k = claves.find(k => k.t === x.t); if (k) k.foco = f; else claves.push({ t: x.t, foco: f }); } claves.sort((a, b) => a.t - b.t); } // cambio de foco de uno a otro
    if (s.inclina) claves.forEach((k, j) => { k.inclina = j ? s.inclina : s.inclina * .3; }); claves = claves.map(k => ({ ...k, ...(k.pos && { pos: red(k.pos), mira: red(k.mira) }), ...(k.foco && { foco: red(k.foco) }) }));
    // Mirar a la cámara: la cabeza gira hacia donde está.
    for (const a of actores) { for (const [j, ext, t] of a._cam ?? []) { const H = cab(a.personaje, t), u = gira(menos(libre ? camEn(t) : claves[0].pos, H), -cuerpo(a.personaje, t).giro * G); a.cabeza[j].giro = red([-Math.atan2(u[1], Math.hypot(u[0], u[2])) / G * .7 + ext[0], Math.max(-62, Math.min(62, Math.atan2(u[0], u[2]) / G * .8)) + ext[1], ext[2]]); } delete a._cam; if (!a.manos.length) delete a.manos; }
    // Luces de los personajes: la del sitio, un relleno junto a la cámara y un contorno por detrás.
    amb = { ...e.ambiente, ...amb, ...s.ambiente }; const ambiente = { ...amb }; for (const x of s.efectos ?? []) if (x.tipo === 'luz' && x.capa) amb[x.capa] = x.a; // el siguiente plano empieza con la luz que dejó este
    const C = claves[0].pos, H = sujeto ? cab(sujeto) : s.plano === 'detalle' ? claves[0].mira : estan.length ? estan.map(cab).reduce((a, b) => mas(a, b)).map(x => x / estan.length) : claves[0].mira, u = uno(menos(C, H)), v = [u[2], 0, -u[0]], luces = [];
    const fijas = e.luz_actores?.fijas, grupos = fijas ? [] : e.luz_actores && !e.luz_actores.principal && !e.luz_actores.relleno ? Object.entries(e.luz_actores).filter(([c]) => ambiente[c] > 0 || s.efectos?.some(x => x.capa === c)) : [[null, e.luz_actores ?? {}]];
    for (const [con, la] of grupos) { const n0 = luces.length;
    if (la.principal) luces.push({ color: la.principal.color, fuerza: la.principal.fuerza, desde: la.principal.desde, hacia: red(H), ...(la.principal.punto && { punto: true }), sombra: true, alcance: s.plano === 'detalle' ? .35 : 1.5 });
    if (la.relleno) luces.push({ color: la.relleno.color, fuerza: Math.round(la.relleno.fuerza * est.relleno * 100) / 100, desde: la.relleno.desde ?? red(mas(mas(mas(H, u, 1.6), v, .9), [0, .7, 0])), hacia: red(H), ...(la.relleno.punto && { punto: true }) }); if (la.contra) luces.push({ color: la.contra.color, fuerza: Math.round(la.contra.fuerza * est.contra * 100) / 100, desde: red(mas(mas(mas(H, u, -1.4), v, -.8), [0, .9, 0])), hacia: red(H) });
    if (con) luces.slice(n0).forEach(l => { l.con = con; }); }
    luces.push(...(fijas ?? []).filter(l => !l.con || ambiente[l.con] > 0 || s.efectos?.some(x => x.capa === l.con)).map(l => ({ ...l }))); // lámparas del propio decorado: no se mueven con la cámara
    luces.push(...(s.luces ?? []).map(l => ({ color: '#ffc896', hacia: red(H), punto: true, ...l })));
    if (s.luz_caras) for (const l of luces) l.fuerza = Math.round(l.fuerza * s.luz_caras * 100) / 100; // el decorado se oscurece, las caras se siguen leyendo
    const acciones = Object.entries(e.piezas ?? {}).filter(([n, q]) => n in visibles && !!visibles[n] === !!q.oculta).map(([n]) => ({ pieza: n, tipo: visibles[n] ? 'mostrar' : 'ocultar', inicio: 0, fin: .01 })); for (const x of s.cambios ?? []) { acciones.push({ pieza: x.pieza, tipo: x.ver ? 'mostrar' : 'ocultar', inicio: x.t, fin: x.t + .01 }); visibles[x.pieza] = x.ver; }
    if (s.pantalla) { if (!e.movil) falla('el escenario no tiene sitio para un móvil ("movil").'); movil = s.pantalla; } const objetos = movil && e.movil ? [{ objeto: 'movil', en: 'mundo', pantalla: movil, claves: [{ t: 0, pos: e.movil.pos, giro: e.movil.giro }] }] : [];
    for (const n of estan) { const k = [s.actuan?.[n] ?? []].flat().filter(k => typeof k.anda?.a === 'string').at(-1); if (k) donde[n] = k.anda.a; } // el siguiente plano empieza donde se quedó
    marca = s.reloj ?? marca; const marca0 = e.marcador && marca; for (const x of s.efectos ?? []) if (x.tipo === 'planta') marca = x.valor;
    const gente = actores.length > 0; fase = s.sigue ? Math.round((fase + dura0) * 1000) / 1000 : 0; dura0 = dur; return { id, escenario: nomEsc, duracion: dur, ...(fase && { fase }), ...(s.plano === 'negro' && { negro: true }), ...(quita.length && { quita }), ...(s.sala || e.salas ? { sala: s.sala ?? Object.keys(e.salas ?? {})[0] } : {}), ...(s.sonido ?? g.sonido ? { sonido: s.sonido ?? g.sonido } : {}), acabado: { ...est.acabado, ...e.acabado_fijo }, altura_subtitulos: s.altura_subtitulos ?? .79, ...(s.silencio && { silencio: true }), ...(s.cola < .4 && { corte: s.cola }), ...(sujeto && { sujeto }),
      camara: { fov, pulso: s.pulso ?? est.pulso, desenfoque: est.desenfoque * (s.plano === 'detalle' ? 1.3 : s.plano === 'general' ? .6 : 1) * (s.fotones ? .3 : 1) * (typeof s.nitido === 'number' ? s.nitido : s.nitido ? .45 : 1), claves, ...(libre && { sin_rebote: true, estela: s.estela ?? 1.4 }) }, luces, ...(gente && { actores }), ...(acciones.length && { acciones }), ...(s.efectos && { efectos: s.efectos }), ...(Object.keys(ambiente).length && { ambiente }), ...(s.rayos && { rayos: s.rayos }), ...(s.fotones && { fotones: s.fotones }), ...(s.ruidos && { ruidos: s.ruidos }), ...(s.plano === 'general' && { conjunto: true }), ...(libre && { libre: true }), ...(objetos.length && { objetos }), ...(marca0 && { planta: marca0 }), ...(s.rotulos && { rotulos: s.rotulos }), ...(dialogos.length && { dialogos }) };
  });
  const personajes = Object.fromEntries(Object.entries(g.personajes).map(([n, { sitio, accesorio, fondo, oscuro, manta, sin_reflejo, quieto, ...p }]) => [n, p]));
  return { titulo: g.titulo, formato: g.formato ?? '9:16', semilla: g.semilla ?? 1, uso: g.uso ?? 'personal', categoria: g.categoria, ...(g.publicacion && { publicacion: g.publicacion }), ...(g.portada && { portada: g.portada }), ...(g.bucle && { bucle: true }), ...(g.subtitulos && { subtitulos: g.subtitulos }), personajes, planos };
}

// Nota de un plano según lo que se ve: 0 perfecto. Devuelve también los motivos.
export function juzgar(medidas, plano) {
  if (plano.negro) return { nota: 0, motivos: [] };
  const m = []; let nota = 0; const pon = (k, t) => { nota += k; if (!m.includes(t)) m.push(t); }, hablan = new Set((plano.dialogos ?? []).filter(d => !d.por).map(d => d.personaje));
  for (const x of medidas) {
    if (x.dentro_decorado) pon(6, 'la cámara está metida en un mueble o en una pared'); if (plano.libre) continue; // la cámara libre la decide el guion
    for (const a of x.actores) { const s = a.personaje === plano.sujeto || !!plano.conjunto, cerca = a.tam > .55; if (!s && (plano.sujeto || !hablan.has(a.personaje))) continue; // quien habla fuera de cuadro no cuenta
      const peso = s ? 1 : .4;
      if (a.dentro < (cerca ? .8 : .97)) pon(3 * peso * (1 - a.dentro) + .5, `${a.personaje} sale cortado`); if (a.tapado > .2) pon(3 * peso * a.tapado, `${a.personaje} queda tapado`);
      if (s && a.luz < .16) pon(2, `${a.personaje} sale a oscuras`); if (s && a.luz > .86) pon(1.5, `${a.personaje} sale quemado`); if (s && a.tam < (plano.conjunto ? .06 : .10)) pon(1, `${a.personaje} se ve muy pequeño`); if (s && !cerca && a.dentro > .9 && a.arriba < .02) pon(1, `${a.personaje} roza el borde de arriba`); if (a.personaje === plano.sujeto && a.cara < -.1) pon(1, `${a.personaje} sale de espaldas`); }
  }
  return { nota: Math.round(nota * 100) / 100, motivos: m };
}
