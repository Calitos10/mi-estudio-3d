// El director: convierte un guion corto (guion.json) en el proyecto completo, con cámaras, luces, gestos y tiempos.
import fs from 'node:fs';
import path from 'node:path';
import { ErrorEstudio, leerJSON } from './util.mjs';
const RAIZ = path.resolve(import.meta.dirname, '..'), G = Math.PI / 180;
const mas = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), menos = (a, b) => a.map((x, i) => x - b[i]), largo = a => Math.hypot(...a), uno = a => { const l = largo(a) || 1; return a.map(x => x / l); }, gira = ([x, y, z], g) => [x * Math.cos(g) + z * Math.sin(g), y, -x * Math.sin(g) + z * Math.cos(g)], red = a => a.map(x => Math.round(x * 1000) / 1000);
export const PLANOS = ['general', 'primer', 'muycerca', 'hombro', 'detalle', 'libre', 'cenital', 'ojos', 'negro'];
export const VARIANTES = 5; // formas distintas de rodar cada plano, para que el revisor elija

export function dirigir(g, { duracionVoz, variantes = {}, centros = {} }) {
  const estilos = leerJSON(path.join(RAIZ, 'motor/estilos.json')), est = estilos[g.categoria]; if (!est) throw new ErrorEstudio(`No conozco la categoría "${g.categoria}". Hay: ${Object.keys(estilos).join(', ')}.`);
  const decorado = n => { const f = path.join(RAIZ, 'biblioteca/escenarios', n ?? '', 'escenario.json'); if (!n || !fs.existsSync(f)) throw new ErrorEstudio(`No existe el escenario "${n}" en la biblioteca.`); return leerJSON(f); };
  const modelos = Object.fromEntries(Object.entries(g.personajes).filter(([, p]) => p.modelo).map(([n, p]) => [n, leerJSON(path.join(RAIZ, 'biblioteca/personajes', p.modelo, 'personaje.json'))]));
  const donde = {}, visibles = {}, estado = {}; let generalN = 0, amb = null, movil = null, marca = null, tanteo = null;
  // Lo que añade un plano "libre" de comedia: personajes, objetos sueltos, bocadillos y marcadores.
  const comedia = (s, e, falla, dialogos) => {
    const poses = leerJSON(path.join(RAIZ, 'motor/poses.json')), punto = a => a === 'camara' || Array.isArray(a) ? a : e.puntos?.[a] ?? falla(`el escenario no tiene el punto "${a}". Hay: ${Object.keys(e.puntos ?? {}).join(', ')}.`), plano = {};
    if (s.gente) plano.actores = s.gente.map(({ personaje, puesto, actua = [], ...q }) => {
      if (!modelos[personaje]) falla(`"${personaje}" no tiene modelo.`); const u = puesto ? e.puestos?.[puesto] ?? falla(`el escenario no tiene el puesto "${puesto}". Hay: ${Object.keys(e.puestos ?? {}).join(', ')}.`) : {}, a = { personaje, pos: [0, 0], ...u, ...q, emociones: [], cabeza: [], tronco: [], mira: [], manos: [], puntillas: [], empana: [] };
      for (const [j, k] of actua.entries()) {
        const T = j ? k.t : 0, dura = j ? k.dura : .01, con = x => ({ t: T, ...(dura && { dura }), ...x }); if (k.emocion) a.emociones.push(con({ emocion: k.emocion, fuerza: k.fuerza ?? 1, ...(k.golpe != null && { golpe: k.golpe }) })); if (k.cabeza) a.cabeza.push(con({ giro: k.cabeza })); if (k.tronco) a.tronco.push(con({ giro: k.tronco })); if (k.mira) a.mira.push({ t: T, a: punto(k.mira) }); if (k.puntillas != null) a.puntillas.push(con({ a: k.puntillas })); if (k.empana != null) a.empana.push(con({ a: k.empana }));
        if (k.pose) { const p = k.pose === 'reposo' ? { alto: 1 } : poses[k.pose] ?? falla(`no conozco la pose "${k.pose}". Hay: ${Object.keys(poses).filter(x => x[0] !== '_').join(', ')}.`), f = modelos[personaje].altura / p.alto; for (const lado of ['izq', 'der']) a.manos.push({ t: j ? T : -1, dura: dura ?? .45, lado, ...(p[lado] && { ...p[lado], en: red(p[lado].en.map(x => x * f)) }) }); }
        for (const [lado, m] of Object.entries(k.manos ?? {})) a.manos.push({ t: j ? T : -.5, dura: dura ?? .45, lado, ...m });
      }
      a.manos.sort((x, y) => x.t - y.t); for (const k of ['emociones', 'cabeza', 'tronco', 'mira', 'manos', 'puntillas', 'empana']) if (!a[k].length) delete a[k]; return a;
    });
    for (const k of ['utileria', 'partida', 'monitor', 'espejos', 'sombra', 'quita']) if (s[k] != null) plano[k] = s[k];
    if (s.piezas) { Object.assign(visibles, s.piezas); } const acc = Object.entries(e.piezas ?? {}).filter(([n, q]) => n in visibles && !!visibles[n] === !!q.oculta).map(([n]) => ({ pieza: n, tipo: visibles[n] ? 'mostrar' : 'ocultar', inicio: 0, fin: .01 })); if (acc.length) plano.acciones = acc;
    const v = { ...s.vinetas }, b = (s.dialogos ?? []).map((d, j) => d.bocadillo && { color: g.personajes[d.personaje].bocadillo ?? '#333333', texto: d.texto.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim(), cola: d.personaje, inicio: dialogos[j].inicio, fin: Math.round((dialogos[j].inicio + duracionVoz(d) + .3) * 100) / 100, ...d.bocadillo }).filter(Boolean); if (b.length || s.bocadillos) v.bocadillos = [...b, ...(s.bocadillos ?? [])];
    if (g.marcadores && s.marcadores !== undefined) { if (s.marcadores && s.marcadores !== true && s.marcadores.entran != null) tanteo = Object.fromEntries(g.marcadores.map(m => [m.id, m.valor])); if (s.marcadores && tanteo) { v.marcadores = { lista: g.marcadores.map(m => ({ ...m, valor: tanteo[m.id] })), ...(s.marcadores === true ? {} : s.marcadores) }; for (const k of s.marcadores.cambios ?? []) { if (!(k.id in tanteo)) falla(`no hay marcador "${k.id}".`); tanteo[k.id] = k.valor; } } }
    if (Object.keys(v).length) plano.vinetas = v; marca = s.reloj ?? marca; if (e.marcador && marca) plano.planta = marca;
    const luces = s.luces ?? (s.luz ?? (e.luces_sala ? [s.sala ?? Object.keys(e.salas)[0]] : [])).flatMap(n => (e.luces_sala[n] ?? falla(`no hay luces de "${n}".`)).map(l => ({ punto: true, hacia: [0, 0, 0], ...l }))); return { plano, luces };
  };
  const planos = [...g.escenas, ...(g.portada?.escena ? [{ ...g.portada.escena, portada: true }] : [])].map((s0, i) => {
    const s = s0.plano === 'cenital' ? { ...s0, plano: 'detalle', detalle: s0.detalle ?? 'cenital', con_gente: true } : s0;
    const id = `p${String(i + 1).padStart(2, '0')}`, nomEsc = s.escenario ?? g.escenario, e = decorado(nomEsc), falla = m => { throw new ErrorEstudio(`Escena ${i + 1} (${id}): ${m}`); };
    if (!PLANOS.includes(s.plano)) falla(`no conozco el plano "${s.plano}". Hay: ${PLANOS.join(', ')}.`);
    const capas = [...new Set([...Object.values(e.pases ?? {}).flatMap(x => Object.keys(x)), ...(e.capas ?? [])])];
    for (const x of s.efectos ?? []) if (x.tipo === 'luz' && !capas.includes(x.capa)) falla(`el escenario no tiene la luz "${x.capa}". Hay: ${capas.join(', ')}.`);
    for (const n of [...Object.keys(s.actuan ?? {}), ...Object.keys(s.sitios ?? {}), ...(s.a ? [s.a] : []), ...(s.sobre ? [s.sobre] : []), ...(s.dialogos ?? []).map(d => d.personaje)]) if (!g.personajes[n]) falla(`el personaje "${n}" no está en "personajes". Hay: ${Object.keys(g.personajes).join(', ')}.`);
    Object.assign(donde, s.sitios ?? {}); for (const [n, p] of Object.entries(g.personajes)) if (p.sitio && !(n in donde)) donde[n] = p.sitio; Object.assign(visibles, s.piezas ?? {});
    for (const n of Object.keys(visibles)) if (!e.piezas?.[n]) falla(`el escenario no tiene la pieza "${n}".`);
    const sitio = n => { const q = e.sitios?.[donde[n]]; if (!q) falla(`no existe el sitio "${donde[n]}" para ${n}. Hay: ${Object.keys(e.sitios ?? {}).join(', ')}.`); return q; };
    const estan = Object.keys(modelos).filter(n => donde[n]), cuentan = estan.filter(n => !g.personajes[n].fondo), cab = n => { const q = sitio(n), m = modelos[n]; return [q.pos[0], q.sentado ? q.sentado.asiento + .10 - m.huesos.cadera[1] : m.altura - .002, q.pos[1]]; };
    const cen = n => centros[id]?.[n] ?? cab(n); // dónde está de verdad la cabeza, medido por el revisor
    // Tiempos: las frases van seguidas, con la pausa que pide el estilo.
    let t = s.entrada ?? .35; const dialogos = (s.dialogos ?? []).map(d => { const inicio = d.inicio ?? t; t = inicio + duracionVoz(d) + (d.pausa ?? est.entre_frases); return { personaje: d.personaje, texto: d.texto, ...(d.por && { por: d.por }), inicio: Math.round(inicio * 100) / 100 }; });
    const dur = Math.round(Math.max(s.dura ?? 0, dialogos.length ? t - est.entre_frases + (s.cola ?? est.cola) : 0, 1) * 30) / 30;
    if (s.plano === 'libre') { // la cámara y los extras vienen escritos en el guion
      if (!s.claves) falla('un plano "libre" necesita "claves" con el recorrido de la cámara.');
      amb = { ...e.ambiente, ...s.ambiente }; const d = s.dura ?? dur; const extras = comedia(s, e, falla, dialogos); return { id, escenario: nomEsc, duracion: d, ...(e.salas && { sala: s.sala ?? Object.keys(e.salas)[0] }), ...(s.sonido ?? g.sonido ? { sonido: s.sonido ?? g.sonido } : {}), acabado: { ...(!e.vivo && est.acabado), ...s.acabado }, altura_subtitulos: s.altura_subtitulos ?? (g.subtitulos?.estilo === 'comedia' ? .25 : .17), ...(s.silencio && { silencio: true }), corte: s.cola ?? 0,
        camara: { fov: s.fov ?? 36, pulso: s.pulso ?? est.pulso, desenfoque: s.desenfoque ?? est.desenfoque, ...(s.reflejos && { reflejos: s.reflejos }), claves: s.claves, cenida: true }, luces: extras.luces ?? [], ambiente: amb, ...(s.efectos && { efectos: s.efectos }), ...(s.ruidos && { ruidos: s.ruidos }), ...(s.espacio && { espacio: s.espacio }), ...Object.fromEntries(['orbita', 'nave', 'torre', 'estelas', 'ciudad'].filter(k => s[k]).map(k => [k, s[k]])), ...(s.pantalla && e.movil && { objetos: [{ objeto: 'movil', en: 'mundo', pantalla: s.pantalla, claves: e.movil.claves ?? [{ t: 0, pos: e.movil.pos, giro: e.movil.giro }] }] }), ...(dialogos.length && { dialogos: dialogos.map((x, j) => ({ ...x, ...(s.dialogos[j].sigue && { sigue: true }), ...(s.dialogos[j].bocadillo && { bocadillo: true }), ...Object.fromEntries(['trozos', 'boca', 'escrito'].filter(k => s.dialogos[j][k]).map(k => [k, s.dialogos[j][k]])), ...(s.dialogos[j].cifras && { cifras: s.dialogos[j].cifras }) })) }), ...extras.plano };
    }
    const prota = s.a ?? s.dialogos?.find(d => estan.includes(d.personaje))?.personaje ?? cuentan[0] ?? estan[0], otro = s.sobre ?? cuentan.find(n => n !== prota), frente = s.sobre || cuentan.length < 3 ? otro : null; // con mucha gente, cada uno da la cara hacia donde está sentado
    if (s.plano === 'ojos' && !s.ojos) falla('falta "ojos": de quién es el punto de vista.'); if (s.plano === 'ojos' && !estan.includes(s.ojos)) falla(`"${s.ojos}" no está en la escena.`);
    // A qué mira cada uno: a otro personaje, a un detalle, a la cámara o a un punto.
    const punto = (n, a) => Array.isArray(a) ? a : modelos[a] ? cab(a) : e.detalles?.[a]?.en ?? falla(`${n} mira a "${a}", que no existe.`);
    const actores = s.plano === 'negro' ? [] : estan.filter(n => n !== s.ojos && (s.plano !== 'detalle' || s.con_gente)).map(n => {
      const q = sitio(n), H = cab(n), giro = q.giro ?? 0, L = v => red(gira(v, giro * G)), W = v => red(mas([q.pos[0], 0, q.pos[1]], gira(v, giro * G))), claves = [s.actuan?.[n] ?? {}].flat().map(k => ({ t: 0, ...k })); estado[n] ??= { emocion: 'neutro', fuerza: 1, mira: otro && n === prota ? otro : cuentan.find(x => x !== n) ?? 'camara', gesto: q.mesa ? 'mesa' : 'libre' };
      if (claves[0].t > 0) claves.unshift({ t: 0 });
      const osc = s.oscuro?.[n] ?? g.personajes[n].oscuro, a = { personaje: n, pos: q.pos, giro, ...(osc && { oscuro: osc }), ...(s.ver?.[n] && { ver: s.ver[n] }), ...(q.sentado && { sentado: { ...q.sentado, manta: !!g.personajes[n].manta } }), ...(g.personajes[n].sin_reflejo && { sin_reflejo: true }), emociones: [], cabeza: [], tronco: [], mira: [], manos: [] };
      const mano = (t, lado, en, dedos, palma, forma, dura) => a.manos.push({ t, dura, lado, en: W(en), dedos: L(dedos), palma: L(palma), ...(forma && { forma }) }), hy = H[1], my = q.mesa ? q.mesa + .05 : hy - .55, [mx, mz] = q.manos ?? [.15, .40];
      const GESTOS = {
        libre: (t, d) => ['izq', 'der'].forEach(lado => a.manos.push({ t, dura: d, lado })), mesa: (t, d) => [['izq', 1], ['der', -1]].forEach(([l, x]) => mano(t, l, [x * mx, my, mz], [-x * (q.manos ? .75 : .3), -.05, 1], [0, -1, 0], null, d)),
        senalar: (t, d, k) => { const u = uno(gira(menos(punto(n, k.hacia ?? k.mira ?? estado[n].mira), [H[0], hy - .2, H[2]]), -giro * G)), dedos = uno(mas(u, [0, 1.2, 0])); mano(t, u[0] > 0 ? 'izq' : 'der', mas([u[0] > 0 ? .16 : -.16, hy - .24, .12], u, .16), dedos, [0, -1, 0], 'relajada', d); },
        pensar: (t, d) => mano(t, 'der', [-.07, hy - .21, .15], [.35, 1, -.1], [.2, 0, -1], 'relajada', d), ofrecer: (t, d) => mano(t, 'der', [-.10, my + .10, .43], [.1, .1, 1], [0, 1, 0], 'abierta', d),
        encoger: (t, d) => [['izq', 1], ['der', -1]].forEach(([l, x]) => mano(t, l, [x * .34, hy - .36, .24], [x * .5, .1, 1], [0, 1, .1], 'abierta', d)), taparse: (t, d) => mano(t, 'der', [-.02, hy - .15, .16], [.8, .5, 0], [0, .1, -1], 'relajada', d)
      };
      for (const [j, k] of claves.entries()) {
        const v = estado[n], d = j ? k.dura ?? .45 : .05; Object.assign(v, Object.fromEntries(Object.entries({ fuerza: k.emocion ? 1 : undefined, ...k }).filter(([c, x]) => ['emocion', 'fuerza', 'mira', 'gesto'].includes(c) && x !== undefined)));
        a.emociones.push({ t: k.t, emocion: v.emocion, fuerza: v.fuerza, dura: d }); if (!GESTOS[v.gesto]) falla(`no conozco el gesto "${v.gesto}". Hay: ${Object.keys(GESTOS).join(', ')}.`); if (!j || k.gesto) GESTOS[v.gesto](j ? k.t : -1, j ? .5 : .05, k); // el gesto de partida ya está hecho en el primer fotograma
        // Los ojos van al punto; la cabeza hace casi todo el giro y el tronco acompaña.
        const cam = v.mira === 'camara', u = cam ? null : gira(menos(punto(n, v.mira), H), -giro * G), y = cam ? null : Math.atan2(u[0], u[2]) / G, x = cam ? 0 : -Math.atan2(u[1], Math.hypot(u[0], u[2])) / G; a.mira.push({ t: k.t, a: cam ? 'camara' : red(punto(n, v.mira)) });
        const lim = (z, m) => Math.max(-m, Math.min(m, z)), ext = k.cabeza ?? [0, 0, 0]; a._cam ??= []; if (cam) a._cam.push([a.cabeza.length, ext]); a.cabeza.push({ t: k.t, dura: d, giro: red([lim((x ?? 0) * .7, 28) + ext[0], lim((y ?? 0) * .72, 62) + ext[1], ext[2]]) }); a.tronco.push({ t: k.t, dura: d + .2, giro: red([k.inclina ?? q.inclina ?? 0, lim((y ?? 0) * .22, 22), 0]) });
      }
      for (const m of claves) if (m.come) for (let k = 0, x = m.t + .15 + .37 * (estan.indexOf(n) % 3); x < m.t + m.come; k++, x += .75 + .2 * ((k + estan.indexOf(n)) % 3)) { // manos que se mueven un poco sobre el plato
        const u = k % 2 ? 0 : 1, l = k % 4 < 2 ? 'der' : 'izq', sg = l === 'der' ? -1 : 1; mano(x, l, [sg * mx * (1 + .10 * u), my + .022 * u, mz + .03 * u], [-sg * (q.manos ? .75 : .3), -.05 - .12 * u, 1], [0, -1, 0], null, .5);
      }
      a.manos.sort((x, y) => x.t - y.t);
      for (const m of claves) if (m.mastica) (a.mastica ??= []).push({ t: m.t, dura: m.mastica }); if (s.actuan?.[n] && [s.actuan[n]].flat().some(k => k.temblor)) a.temblor = [s.actuan[n]].flat().find(k => k.temblor).temblor; const acc = [s.accesorios?.[n] ?? g.personajes[n].accesorio].flat().filter(Boolean); if (acc.length) a.accesorios = acc; return a;
    });
    // Cámara: cada plano tiene varias versiones y el revisor se queda con la mejor.
    const va = s.fija ? s.version ?? 0 : variantes[id] ?? s.version ?? 0, gen = e.generales ?? [], lejos = [1, 1, 1.25, 1, 1][va] * (s.distancia ?? 1), ang = [30, 14, 30, 48, -30][va], mov = s.mover ?? (s.plano === 'detalle' || s.plano === 'general' ? 'acercar' : 'acercar'), em = est.empuje * (mov === 'quieta' ? 0 : mov === 'alejar' ? -1 : 1);
    let claves, fov, sujeto = null; const cual = gen[s.general ?? 0] ?? falla('el escenario no tiene planos generales.'), lado = n => { const q = sitio(n), f = frente ? uno(menos(cab(n === prota ? otro : prota), cab(n))) : gira([0, 0, 1], (q.giro ?? 0) * G), c = menos(cual.pos, cab(n)); return { f: uno([f[0], 0, f[2]]), s: Math.sign(f[2] * c[0] - f[0] * c[2]) || 1 }; };
    if (s.plano === 'negro') { fov = 40; claves = [{ t: 0, pos: cual.pos, mira: cual.mira, foco: cual.mira }]; }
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
    for (const a of actores) { const H = cab(a.personaje); for (const [j, ext] of a._cam ?? []) { const u = gira(menos(claves[0].pos, H), -a.giro * G); a.cabeza[j].giro = red([-Math.atan2(u[1], Math.hypot(u[0], u[2])) / G * .7 + ext[0], Math.max(-62, Math.min(62, Math.atan2(u[0], u[2]) / G * .8)) + ext[1], ext[2]]); } delete a._cam; if (!a.manos.length) delete a.manos; }
    // Luces de los personajes: la del sitio, un relleno junto a la cámara y un contorno por detrás.
    amb = { ...e.ambiente, ...amb, ...s.ambiente }; const ambiente = { ...amb }; for (const x of s.efectos ?? []) if (x.tipo === 'luz' && x.capa) amb[x.capa] = x.a; // el siguiente plano empieza con la luz que dejó este
    const C = claves[0].pos, H = sujeto ? cab(sujeto) : s.plano === 'detalle' ? claves[0].mira : estan.length ? estan.map(cab).reduce((a, b) => mas(a, b)).map(x => x / estan.length) : claves[0].mira, u = uno(menos(C, H)), v = [u[2], 0, -u[0]], luces = [];
    const grupos = e.luz_actores && !e.luz_actores.principal && !e.luz_actores.relleno ? Object.entries(e.luz_actores).filter(([c]) => ambiente[c] > 0 || s.efectos?.some(x => x.capa === c)) : [[null, e.luz_actores ?? {}]];
    for (const [con, la] of grupos) { const n0 = luces.length;
    if (la.principal) luces.push({ color: la.principal.color, fuerza: la.principal.fuerza, desde: la.principal.desde, hacia: red(H), ...(la.principal.punto && { punto: true }), sombra: true, alcance: s.plano === 'detalle' ? .35 : 1.5 });
    if (la.relleno) luces.push({ color: la.relleno.color, fuerza: Math.round(la.relleno.fuerza * est.relleno * 100) / 100, desde: la.relleno.desde ?? red(mas(mas(mas(H, u, 1.6), v, .9), [0, .7, 0])), hacia: red(H), ...(la.relleno.punto && { punto: true }) }); if (la.contra) luces.push({ color: la.contra.color, fuerza: Math.round(la.contra.fuerza * est.contra * 100) / 100, desde: red(mas(mas(mas(H, u, -1.4), v, -.8), [0, .9, 0])), hacia: red(H) });
    if (con) luces.slice(n0).forEach(l => { l.con = con; }); }
    luces.push(...(s.luces ?? []).map(l => ({ color: '#ffc896', hacia: red(H), punto: true, ...l })));
    if (s.luz_caras) for (const l of luces) l.fuerza = Math.round(l.fuerza * s.luz_caras * 100) / 100; // el decorado se oscurece, las caras se siguen leyendo
    const acciones = Object.entries(e.piezas ?? {}).filter(([n, q]) => n in visibles && !!visibles[n] === !!q.oculta).map(([n]) => ({ pieza: n, tipo: visibles[n] ? 'mostrar' : 'ocultar', inicio: 0, fin: .01 })); for (const x of s.cambios ?? []) { acciones.push({ pieza: x.pieza, tipo: x.ver ? 'mostrar' : 'ocultar', inicio: x.t, fin: x.t + .01 }); visibles[x.pieza] = x.ver; }
    if (s.pantalla) { if (!e.movil) falla('el escenario no tiene sitio para un móvil ("movil").'); movil = s.pantalla; } const objetos = movil && e.movil ? [{ objeto: 'movil', en: 'mundo', pantalla: movil, claves: [{ t: 0, pos: e.movil.pos, giro: e.movil.giro }] }] : [];
    marca = s.reloj ?? marca; const marca0 = e.marcador && marca; for (const x of s.efectos ?? []) if (x.tipo === 'planta') marca = x.valor;
    const gente = actores.length > 0; return { id, escenario: nomEsc, duracion: dur, ...(s.plano === 'negro' && { negro: true }), ...(quita.length && { quita }), ...(s.sala || e.salas ? { sala: s.sala ?? Object.keys(e.salas ?? {})[0] } : {}), ...(s.sonido ?? g.sonido ? { sonido: s.sonido ?? g.sonido } : {}), acabado: { ...est.acabado, ...e.acabado_fijo }, altura_subtitulos: s.altura_subtitulos ?? .79, ...(s.silencio && { silencio: true }), ...(s.cola < .4 && { corte: s.cola }), ...(sujeto && { sujeto }),
      camara: { fov, pulso: s.pulso ?? est.pulso, desenfoque: est.desenfoque * (s.plano === 'detalle' ? 1.3 : s.plano === 'general' ? .6 : 1) * (s.fotones ? .3 : 1) * (typeof s.nitido === 'number' ? s.nitido : s.nitido ? .45 : 1), claves }, luces, ...(gente && { actores }), ...(acciones.length && { acciones }), ...(s.efectos && { efectos: s.efectos }), ...(Object.keys(ambiente).length && { ambiente }), ...(s.rayos && { rayos: s.rayos }), ...(s.fotones && { fotones: s.fotones }), ...(s.ruidos && { ruidos: s.ruidos }), ...(s.plano === 'general' && { conjunto: true }), ...(objetos.length && { objetos }), ...(marca0 && { planta: marca0 }), ...(s.rotulos && { rotulos: s.rotulos }), ...(dialogos.length && { dialogos }) };
  });
  const personajes = Object.fromEntries(Object.entries(g.personajes).map(([n, { sitio, accesorio, fondo, oscuro, manta, sin_reflejo, bocadillo, ...p }]) => [n, p]));
  return { titulo: g.titulo, formato: g.formato ?? '9:16', semilla: g.semilla ?? 1, uso: g.uso ?? 'personal', categoria: g.categoria, ...(g.publicacion && { publicacion: g.publicacion }), ...(g.portada && { portada: g.portada.escena ? { t: g.portada.t, dibujo: planos.pop() } : g.portada }), ...(g.bucle && { bucle: true }), ...(g.subtitulos && { subtitulos: g.subtitulos }), ...(g.ritmo_voz && { ritmo_voz: g.ritmo_voz }), ...(g.musica && { musica: g.musica }), personajes, planos };
}

// Nota de un plano según lo que se ve: 0 perfecto. Devuelve también los motivos.
export function juzgar(medidas, plano) {
  if (plano.negro) return { nota: 0, motivos: [] };
  const m = []; let nota = 0; const pon = (k, t) => { nota += k; if (!m.includes(t)) m.push(t); }, hablan = new Set((plano.dialogos ?? []).filter(d => !d.por).map(d => d.personaje));
  for (const x of medidas) {
    if (x.dentro_decorado) pon(6, 'la cámara está metida en un mueble o en una pared');
    for (const a of x.actores) { const s = a.personaje === plano.sujeto || !!plano.conjunto, cerca = a.tam > .55; if (!s && (plano.sujeto || !hablan.has(a.personaje))) continue; // quien habla fuera de cuadro no cuenta
      const peso = s ? 1 : .4;
      if (a.dentro < (cerca ? .8 : .97)) pon(3 * peso * (1 - a.dentro) + .5, `${a.personaje} sale cortado`); if (a.tapado > .2) pon(3 * peso * a.tapado, `${a.personaje} queda tapado`);
      if (s && a.luz < .16) pon(2, `${a.personaje} sale a oscuras`); if (s && a.luz > .86) pon(1.5, `${a.personaje} sale quemado`); if (s && a.tam < (plano.conjunto ? .06 : .10)) pon(1, `${a.personaje} se ve muy pequeño`); if (s && !cerca && a.dentro > .9 && a.arriba < .02) pon(1, `${a.personaje} roza el borde de arriba`); if (a.personaje === plano.sujeto && a.cara < -.1) pon(1, `${a.personaje} sale de espaldas`); }
  }
  return { nota: Math.round(nota * 100) / 100, motivos: m };
}
