"""Piezas de nave espacial para el catálogo de decorado.py: cápsula de dormir, pasillo, pasarela, cohete, torre y desierto.
Usa las mismas medidas que el resto: x derecha, y arriba, z hacia la cámara, en metros."""
def rizo(w, h, r, x=0, y=0, n=10):
    """Contorno de un rectángulo de esquinas redondas, en sentido contrario al reloj."""
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4); return [(x + sx * (w / 2 - r) + r * math.cos(R(a0 + 90 * i / n)), y + sy * (h / 2 - r) + r * math.sin(R(a0 + 90 * i / n))) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for i in range(n + 1)]
def perfil(q, bordes, z, prof, m, bis=.008):
    """Plancha con cualquier contorno y huecos, con el canto redondeado. bordes: listas de puntos (x, y); z: cara de atrás."""
    k = bpy.data.curves.new('p', 'CURVE'); k.dimensions = '2D'; k.fill_mode = 'BOTH'; k.extrude = prof / 2 - bis; k.bevel_depth = bis; k.bevel_resolution = 2; k.offset = -bis
    for b in bordes:
        s = k.splines.new('POLY'); s.points.add(len(b) - 1); s.use_cyclic_u = True
        for p, (x, y) in zip(s.points, b): p.co = (x * q.e, y * q.e, 0, 1)
    o = bpy.data.objects.new('p', k); S.collection.objects.link(o); o.location = q.p(0, 0, z + prof / 2); o.rotation_euler = (R(90), 0, q.a); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); return fin(bpy.context.object, 'p', m, q.g, 0)
def malla(q, v, c, m, suave_=True):
    me = bpy.data.meshes.new('p'); me.from_pydata([q.p(*p) for p in v], [], c); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; return fin(o, 'p', m, q.g, 0)
def cuna(q, w, h, r, x, z0, prof, m, fondo=None):
    """Hueco forrado: paredes hacia dentro y fondo."""
    b = rizo(w, h, r, x, 0, 8); n = len(b); redondo = .10; pasos = [(z0, 0)] + [(z0 - prof + redondo * (1 - math.sin(R(a))), redondo * (1 - math.cos(R(a)))) for a in (0, 30, 60, 90)]; v = []
    for z, e in pasos: v += [(p[0], p[1], z) for p in rizo(w - 2 * e, h - 2 * e, max(.02, r - e), x, 0, 8)]
    c = [[k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i][::-1] for k in range(len(pasos) - 1) for i in range(n)] + [[(len(pasos) - 1) * n + i for i in range(n)]]; return malla(q, v, c, m)
def gastado(nt, b, c):
    """Pintura de nave: nubes suaves, chorretones finos y poro."""
    x = mezcla(nt, ruido(nt, 2.4, 6.), [k * .80 for k in c], [min(1, k * 1.06) for k in c]); x = mezcla(nt, ruido(nt, 5., 6., (6, 6, .5), .56, .80), x, [k * .62 for k in c]); une(nt, mezcla(nt, ruido(nt, 46., 4., a=.64, b=.76), x, [k * .80 for k in c]), b.inputs['Base Color'])
TEX['gastado'] = gastado
def vertices(nt, b, c): a = nodo(nt, 'ShaderNodeAttribute'); a.attribute_name = 'tinte'; une(nt, a.outputs['Color'], b.inputs['Base Color'])   # color propio de cada punto
TEX['vertices'] = vertices
VENT = dict(w=1.62, h=.56, r=.25, x=-.20)   # hueco del cristal de la cápsula
def capsula(q, d):
    """Cápsula de dormir horizontal con su trozo de pared. Capas: frio, ambar, rojo. El cristal lo pone el motor."""
    g = q.g; B = M('#dfe3ea', .34, 'gastado', .35); O = M('#23262e', .45, 'gastado', .2); N = M('#14161c', .6); A = M('#e0701d', .4, 'gastado'); P = M('#4a5062', .5, 'gastado', .4); W, H = d.get('paso', [2.6, 1.22]); v = VENT
    # Pared de detrás: dos planchas, junta, tornillos y rejilla
    for x, w in ((-.02 * W, .92 * W), (.46 * W, .08 * W)): perfil(q, [rizo(w - .012, H - .014, .03, x)] + ([rizo(2.24, .92, .44, -.0, 0)] if w > 1 else []), -.05, .05, P, .006)
    q.caja(0, 0, -.075, W, H, .03, N, 0) if False else None
    for y in (-.4, .4): q.caja(.46 * W, y, .003, .12, .018, .012, O, .003)
    for i in range(7): q.caja(.46 * W, -.15 + i * .05, .002, .13, .017, .012, N, .003)
    for x in (-.49, .425): [q.cil(x * W, y, .004, .014, .012, O, eje='z') for y in (-.52, .52)]
    # Carcasa: aro oscuro, marco claro en dos escalones, junta de goma
    perfil(q, [rizo(2.38, 1.06, .50), rizo(2.10, .80, .38)], -.06, .10, O, .015)
    perfil(q, [rizo(2.26, .95, .455), rizo(v['w'] + .17, v['h'] + .17, v['r'] + .08, v['x'])], .0, .13, B, .026)
    perfil(q, [rizo(v['w'] + .19, v['h'] + .19, v['r'] + .09, v['x']), rizo(v['w'] + .06, v['h'] + .06, v['r'] + .03, v['x'])], .0, .105, O, .014)
    perfil(q, [rizo(v['w'] + .07, v['h'] + .07, v['r'] + .035, v['x']), rizo(v['w'], v['h'], v['r'], v['x'])], .0, .085, N, .008)
    # Remaches, junta vertical y pieza de mandos
    b = rizo(2.14, .83, .40); L = [0]; [L.append(L[-1] + math.dist(b[i], b[i - 1])) for i in range(1, len(b))]
    for k in range(34):
        s = L[-1] * k / 34; i = next(i for i in range(1, len(b)) if L[i] >= s); u = (s - L[i - 1]) / max(1e-6, L[i] - L[i - 1]); x, y = [b[i - 1][j] + (b[i][j] - b[i - 1][j]) * u for j in (0, 1)]
        if not .55 < x < 1.02 or abs(y) > .38: q.cil(x, y, .131, .011, .010, O, eje='z', bis=.003)
    q.caja(.715, 0, .128, .006, .80, .008, N, 0)
    perfil(q, [rizo(.27, .33, .04, .885, .13)], .115, .024, O, .006); perfil(q, [rizo(.225, .285, .025, .885, .13)], .13, .014, M('#0a0e18', .12), .003)
    for i, w in enumerate((.12, .15, .09, .13)): q.caja(.80 + w / 2, .215 - i * .045, .145, w, .011, .003, M('#7fb4ff', .4, e=1.6, capa='frio'), 0)
    for i, w in enumerate((.12, .15, .09, .13)): q.caja(.80 + w / 2, .195 - i * .045, .145, w, .007, .003, M('#ff3a24', .4, e=2.2, capa='rojo') if i % 2 else M('#ffb23e', .4, e=2.2, capa='ambar'), 0)
    perfil(q, [rizo(.27, .17, .04, .885, -.17)], .115, .024, O, .006)
    for x, h, c in ((.80, '#59a8ff', 'frio'), (.885, '#ffb02e', 'ambar'), (.97, '#ff2a18', 'rojo')): q.cil(x, -.17, .142, .026, .012, M('#0c0d12', .3), eje='z', bis=.004); q.cil(x, -.17, .150, .017, .010, M(h, .3, e=5, capa=c), eje='z', bis=.004)
    # Detalles naranjas: grapas a la izquierda y banda de abajo
    for y in (-.20, 0, .20): q.caja(-1.075 + abs(y) * .16, y, .12, .10, .042, .05, A, .010); q.cil(-1.03 + abs(y) * .16, y, .148, .010, .010, O, eje='z', bis=.002)
    q.caja(-.62, -.412, .131, .46, .016, .006, A, .002); q.caja(.12, -.412, .131, .05, .016, .006, A, .002)
    # Hueco de dentro: forro acolchado, tira de luz en el techo y salidas de aire
    F = M('#c9ccd6', .6, 'suave'); cuna(q, 1.86, .76, .30, v['x'], .02, .80, F)
    q.caja(v['x'], .345, -.36, 1.25, .022, .10, M('#ffc56a', .5, e=7.5, capa='ambar'), .006); q.caja(v['x'], .352, -.36, 1.32, .016, .15, O, .004)
    for i in range(6): q.caja(v['x'] - .55 + i * .22, .06, -.775, .012, .50, .02, M('#8f95a5', .6), .004)
    q.luz(v['x'], .31, -.36, d.get('ambar', 11), '#ffab45', 'ambar', (v['x'], -1, -.36), .22, 'AREA'); LUC['ambar'][-1].data.shape = 'RECTANGLE'; LUC['ambar'][-1].data.size = 1.25; LUC['ambar'][-1].data.size_y = .12
def cama_capsula(q, d):
    """Colchón y almohada; con "persona", alguien dormido (archivo de fabricas/personajes/posar.mjs)."""
    v = VENT; T_ = M('#e8e4dc', .85, 'tejido'); q.caja(v['x'], -.30, -.38, 1.66, .10, .62, T_, .045); q.caja(v['x'], -.345, -.38, 1.70, .05, .66, M('#59607a', .8, 'tejido'), .02)
    o = q.bola(v['x'] - .62, -.225, -.38, .17, M('#f6f4ef', .85, 'tejido'), (1.0, .42, 1.45))
    if d.get('persona'):
        for p in json.load(open(os.path.join(os.path.dirname(os.path.abspath(A[1])), d['persona'])))['partes']:
            P = p['pos']; e, (ox, oy, oz) = d.get('talla', 1), d.get('en', [0, 0, 0]); o = malla(q, [(P[i] * e + ox, P[i + 1] * e + oy, P[i + 2] * e + oz) for i in range(0, len(P), 3)], [p['ind'][i:i + 3] for i in range(0, len(p['ind']), 3)], M(p['color'], p['rug'], p.get('tex', 'liso')))
            if p.get('tinte'): t = o.data.color_attributes.new('tinte', 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', [k for i in range(0, len(p['tinte']), 3) for k in (*p['tinte'][i:i + 3], 1)])
            if p.get('reduce', 1) < 1: k = o.modifiers.new('d', 'DECIMATE'); k.ratio = p['reduce']; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
            bpy.ops.object.shade_smooth()
NUEVAS = ('capsula', 'cama_capsula')
def modulo_pasillo(q, d):
    """Tramo de pasillo que el motor repite: suelo con dos guías de luz, columnas, techo y focos. Las paredes se llenan de cápsulas aparte."""
    X, H, L, y0 = d.get('mitad', 5.2), d.get('alto', 15.6), d.get('largo', 5.2), .5; g = q.g; S1 = M('#3a4152', .30, 'gastado', .5); S2 = M('#2b303d', .42, 'gastado', .4); K = M('#1a1d26', .5); C = M('#8f97a8', .4, 'gastado', .4)
    q.g = 'suelo'
    for i in range(4):
        for j in range(2): q.caja(-1.2375 + .825 * i, -.03, -L / 4 + j * L / 2, .815, .06, L / 2 - .012, S1, .005)
    for s in (-1, 1):
        q.caja(s * 1.76, -.045, 0, .20, .05, L, K, 0); q.caja(s * 1.735, -.012, 0, .075, .022, L, M('#5fa4ff', .4, e=9, capa='frio'), 0); q.caja(s * 1.795, -.012, 0, .040, .022, L, M('#ff2a16', .4, e=9, capa='rojo'), 0)
        for j in range(4): q.caja(s * 3.16, -.03, -L / 2 + L / 8 + j * L / 4, 2.56, .06, L / 4 - .014, S2, .005)
        for j in range(26): q.caja(s * 4.72, -.02, -L / 2 + .1 + j * .2, .5, .05, .10, K, .004)
        q.caja(s * 4.72, -.09, 0, .6, .05, L, K, 0)
    q.g = 'estructura'
    for s in (-1, 1):
        q.caja(s * (X - .12), y0 / 2, 0, .24, y0, L, S2, .02); q.caja(s * (X - .245), y0 - .10, 0, .02, .05, L, M('#8cc0ff', .4, e=5, capa='frio'), 0); q.caja(s * (X - .245), y0 - .17, 0, .02, .035, L, M('#ff3018', .4, e=6, capa='rojo'), 0)
        q.caja(s * (X - .10), H / 2, -L / 2, .20, H, .13, C, .02); q.caja(s * (X - .205), H / 2, -L / 2, .02, H, .05, K, .004)
        for k in range(9): q.caja(s * (X - .20), .9 + k * 1.7, -L / 2, .05, .10, .15, M('#e0701d', .4, 'gastado'), .01) if k % 3 == 0 else q.cil(s * (X - .20), .9 + k * 1.7, -L / 2 + .06, .02, .05, K, eje='x')
    q.caja(0, H - .10, -L / 2, 2 * X, .46, .26, C, .03); q.caja(0, H + .15, 0, 2 * X, .10, L, S2, 0)
    for x in (-3.4, 0, 3.4):
        q.caja(x, H - .02, 0, 1.9, .22, .62, K, .03); q.caja(x, H - .14, 0, 1.7, .03, .42, M('#d5e6ff', .4, e=16, capa='frio'), .01); q.caja(x, H - .14, .27, 1.7, .03, .06, M('#ff2a16', .4, e=14, capa='rojo'), .01)
        for k in (-1, 0, 1): # los focos de los tramos vecinos también iluminan este
            for c, e, col_ in (('frio', d.get('luz', 900), '#9cc2ff'), ('rojo', d.get('luz', 900) * .45, '#ff2a18')): q.luz(x, H - .2, k * L, e, col_, c, (x, 0, k * L), 1.0, 'AREA')
    for s in (-1, 1): [q.tubo([(s * a, H - .32 - .05 * i, -L / 2), (s * a, H - .34 - .05 * i, 0), (s * a, H - .32 - .05 * i, L / 2)], .05, S2) for i, a in enumerate((1.7, 1.9, 4.4))]
    q.g = 'apoyo'
    for s in (-1, 1): q.caja(s * (X + .1), H / 2, 0, .1, H, L * 5, M('#6d7484', .6), 0)
    for k in (-2, -1, 1, 2): q.caja(0, -.1, k * L, 2 * X, .1, L, M('#2b303d', .5), 0); q.caja(0, H + .2, k * L, 2 * X, .1, L, M('#2b303d', .5), 0)
    q.g = g
def puerta_redonda(q, d):
    """Compuerta circular al fondo, con cristal que brilla."""
    r = d.get('radio', 3.2); C = M('#9aa3b5', .35, 'gastado', .5); K = M('#1c2029', .5); anillo = lambda a, n=56: [(a * math.cos(2 * math.pi * i / n), a * math.sin(2 * math.pi * i / n)) for i in range(n)]
    perfil(q, [anillo(r * 1.32), anillo(r)], 0, .5, K, .05); perfil(q, [anillo(r * 1.12), anillo(r * .84)], .1, .7, C, .06); perfil(q, [anillo(r * .86), anillo(r * .80)], .1, .75, M('#e0701d', .4), .02)
    q.cil(0, 0, .12, r * .82, .05, M('#a9ceff', .4, e=5, capa='frio'), eje='z', bis=0); q.cil(0, 0, .16, r * .30, .05, M('#e2efff', .4, e=9, capa='frio'), eje='z', bis=0); q.cil(0, 0, .20, r * .25, .05, M('#ff2a18', .4, e=1.4, capa='rojo'), eje='z', bis=0)
    for i in range(8): a = i * math.pi / 4; o = q.caja(math.cos(a) * r * .56, math.sin(a) * r * .56, .30, r * .52, .13, .16, K, .02); o.rotation_euler = (0, -a, 0)
    perfil(q, [anillo(r * .34), anillo(r * .26)], .2, .25, C, .02)
    for i in range(24): a = i * math.pi / 12; q.cil(math.cos(a) * r * 1.22, math.sin(a) * r * 1.22, .52, .07, .06, C, eje='z')
    X, H, y = d.get('mitad', 5.2), d.get('alto', 15.6), q.o[1]; perfil(q, [[(X, -y), (X, H - y), (-X, H - y), (-X, -y)], anillo(r * 1.25)], -.1, .2, M('#39415a', .5, 'gastado', .3), .01)
def pasarela(q, d):
    """Tramo de pasarela con barandilla, del ancho de una cápsula y la altura de una fila."""
    W, H = d.get('paso', [2.6, 1.22]); C = M('#8d95a6', .38, 'gastado', .5); K = M('#1b1e27', .5); y = -H / 2
    q.caja(0, 0, -.42, W, H, .04, M('#2c3140', .5, 'gastado', .3), 0); q.caja(0, y + .05, .20, W, .10, 1.24, M('#4a5164', .4, 'gastado', .5), .012); q.caja(0, y + .05, .83, W, .16, .05, C, .012); q.caja(0, y + .02, .862, W, .02, .012, M('#e0701d', .5), 0)
    q.caja(0, H / 2 - .04, -.2, W, .08, .44, K, .01); q.caja(0, H / 2 - .085, -.1, W * .7, .012, .08, M('#cfe0ff', .4, e=5, capa='frio'), 0); q.caja(0, H / 2 - .085, -.02, W * .7, .012, .05, M('#ff2a16', .4, e=5, capa='rojo'), 0)
    for h in (.42, .72, 1.02): q.cil(0, y + .1 + h * .92, .80, .020 if h < 1 else .030, W, C, eje='x', bis=0)
    for x in (-W / 2 + .02, 0): q.cil(x, y + .1 + .47, .80, .022, .94, C, bis=0)
    for i in range(5): q.caja(-W / 2 + W * (i + .5) / 5, .02, -.395, W / 5 - .03, H - .34, .02, M('#39404f', .5, 'gastado', .3), .006)
def ventanal(q, d):
    """Ventana grande con cuarterones. Ocupa varias cápsulas; fuera se ve el cielo del motor."""
    W, H = d['tam']; C = M('#aab2c2', .35, 'gastado', .45); K = M('#20242f', .5); n, m = d.get('partes', [3, 3]); perfil(q, [rizo(W, H, .02), rizo(W - .5, H - .5, .22)], -.25, .45, K, .02); perfil(q, [rizo(W - .28, H - .28, .30), rizo(W - .56, H - .56, .20)], .0, .32, C, .03)
    for i in range(1, n): q.caja(-W / 2 + W * i / n, 0, .02, .085, H - .5, .12, C, .014)
    for i in range(1, m): q.caja(0, -H / 2 + H * i / m, .02, W - .5, .085, .12, C, .014)
    b = rizo(W - .34, H - .34, .30, n=4)
    for x, y in b[::2]: q.cil(x * .985, y * .985, .325, .028, .02, K, eje='z', bis=.004)
    q.caja(0, -H / 2 + .2, .42, W - .4, .06, .30, C, .015)
NUEVAS += ('modulo_pasillo', 'puerta_redonda', 'pasarela', 'ventanal')
LOTES = {}
def lote(q, v, c, m):
    """Junta muchas piezas pequeñas del mismo material en una sola malla: fabricarlas de una en una es lentísimo."""
    V, C = LOTES.setdefault((q.g, m.name), (m, [], []))[1:]; n = len(V); V += [q.p(*p) for p in v]; C += [[n + i for i in f] for f in c]
def suelta_lotes(q):
    for (g, _), (m, v, c) in list(LOTES.items()):
        me = bpy.data.meshes.new('p'); me.from_pydata(v, [], c); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; fin(o, 'p', m, g, 0)
    LOTES.clear()
def cajita(q, x, y, z, w, h, p, m, giro=0):
    """Caja sin bisel, girada sobre el eje vertical, para detalles pequeños que se repiten."""
    cx, sx = math.cos(giro), math.sin(giro); lote(q, [(x + a * cx + b * sx, y + e, z - a * sx + b * cx) for a in (-w / 2, w / 2) for e in (-h / 2, h / 2) for b in (-p / 2, p / 2)], [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], m)
def torno(q, pts, m, a0=-112, a1=112, n=48, x=0, z=0, cierra=False):
    """Superficie de revolución: pts = [(radio, y)] de abajo arriba. Ángulo 0 = hacia la cámara. La cara de atrás no se fabrica si no se ve."""
    v = [(x + r * math.sin(R(a0 + (a1 - a0) * i / n)), y, z + r * math.cos(R(a0 + (a1 - a0) * i / n))) for r, y in pts for i in range(n + 1)]; k = n + 1
    lote(q, v, [[j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i] for j in range(len(pts) - 1) for i in range(n)], m)
def apagado(m, base='#0a1020'):
    """Ventana que de día es cristal oscuro y solo brilla con su capa de luz."""
    next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*col(base), 1); return m
def nave(q, d):
    """Cohete de pasajeros: casco claro con franjas azules y naranjas, ojo de buey, paneles solares y tres motores. y = 0 en la boca de los motores."""
    g = q.g; Bl = [M(h, .33, 'gastado', .45) for h in ('#e6e8ec', '#d9dde4', '#eef0f2', '#cfd4dd')]; O = M('#1b1e27', .5); Na = M('#ee7d1e', .4, 'gastado'); Az = M('#2f78e0', .4, 'gastado'); G = M('#8b93a3', .36, 'gastado', .6); Gs = M('#4c525f', .42, 'gastado', .6); Lz = apagado(M('#ffc25a', .12, e=5, capa='luces')); r = 1.5
    def panel(y0, y1, a0, a1, m, rr=r, s=.012, n=6): torno(q, [(rr - .02, y0 + s), (rr, y0 + s + .012), (rr, y1 - s - .012), (rr - .02, y1 - s)], m, a0 + s * 40, a1 - s * 40, n)
    q.g = 'cuerpo'
    # Motores
    Cu = M('#8a5a44', .34, 'cepillado', .7); Cu2 = M('#5e3d31', .4, 'cepillado', .7)
    for x, z in ((-.82, .35), (.82, .35), (0, .62)):
        torno(q, [(.50, 0), (.485, .25), (.43, .75), (.34, 1.25), (.24, 1.65), (.22, 2.0)], Cu, 0, 360, 40, x, z); torno(q, [(.20, 1.8), (.40, .75), (.455, .25), (.475, 0)], M('#241611', .6), 0, 360, 40, x, z)
        for y, a in ((.02, .505), (.42, .475), (.80, .43), (1.16, .365), (1.48, .29)): torno(q, [(a - .01, y - .03), (a + .018, y - .02), (a + .018, y + .02), (a - .01, y + .03)], Cu2, 0, 360, 40, x, z)
    # Faldón acanalado y banda de peligro
    torno(q, [(1.2, 1.55), (1.84, 1.7), (1.86, 1.78), (1.80, 1.9), (1.78, 4.05), (1.84, 4.10), (1.84, 4.18)], Gs, n=72)
    for i in range(45): a = R(-110 + 5 * i); cajita(q, 1.80 * math.sin(a), 2.95, 1.80 * math.cos(a), .075, 2.1, .09, Gs, a)
    for i in range(56): torno(q, [(1.835, 4.18), (1.835, 4.42)], M('#f0b21c' if i % 2 else '#15161b', .45), -112 + 4 * i, -108 + 4 * i, 2)
    torno(q, [(1.84, 4.42), (1.86, 4.47), (1.70, 4.62), (1.5, 4.74)], G, n=60)
    # Casco por secciones
    ys = [4.74 + 1.02 * i for i in range(13)]; torno(q, [(1.478, 4.7), (1.478, ys[-1] + .1)], O, n=60)
    for i, (y0, y1) in enumerate(zip(ys, ys[1:])):
        q.g = 'centro' if 7.6 < (y0 + y1) / 2 < 14.6 else 'cuerpo'; a = -112
        while a < 111:
            b = min(112, a + random.choice((22.4, 28, 33.6))); b = 112 if 112 - b < 12 else b; panel(y0 + .30, y1 - .26, a, b, random.choice(Bl)); a = b
        for ya, yb in ((y0 + .02, y0 + .10), (y0 + .24, y0 + .31), (y1 - .27, y1 - .20), (y1 - .06, y1)): panel(ya, yb, -112, 112, Bl[1], n=60, s=.004)
        for yb in (y0 + .10, y1 - .20): # ventanillas entre dos aros
            for k in range(34): torno(q, [(1.483, yb + .012), (1.483, yb + .128)], Lz, -110.5 + 6.5 * k, -110.5 + 6.5 * k + 4.7, 2)
            for k in range(35): torno(q, [(1.5, yb), (1.5, yb + .14)], Bl[1], -112.3 + 6.5 * k, -112.3 + 6.5 * k + 1.8, 1)
        torno(q, [(1.5, y1 - .05), (1.565, y1 - .04), (1.575, y1), (1.565, y1 + .04), (1.5, y1 + .05)], G, n=60)
        for k in range(15): t = R(-105 + 15 * k); (abs(y1 - d.get('ojo', 11.37)) < .8 and k == 7) or cajita(q, 1.575 * math.sin(t), y1, 1.575 * math.cos(t), .10, .13, .05, Bl[0], t)
        c = (Na, Az)[i % 2]; torno(q, [(1.503, y0 + .50), (1.506, y0 + .505), (1.506, y0 + .555), (1.503, y0 + .56)], c, n=60)
        for k in range(4): t = R(random.uniform(-85, 85)); cajita(q, 1.503 * math.sin(t), y0 + .66, 1.503 * math.cos(t), .12, .07, .02, M('#c8a254', .4, m=.6), t)
    # Ojo de buey: aro remachado, junta naranja y cristal
    y = d.get('ojo', 11.37); q.g = 'centro'; anillo = lambda a, n=48: [(a * math.cos(2 * math.pi * i / n), y + a * math.sin(2 * math.pi * i / n)) for i in range(n)]
    perfil(q, [anillo(.66), anillo(.44)], 1.33, .27, Bl[2], .03); perfil(q, [anillo(.475), anillo(.415)], 1.40, .235, Na, .02); perfil(q, [anillo(.70), anillo(.50)], 1.30, .22, O, .01)
    for i in range(20): t = 2 * math.pi * i / 20; q.cil(.57 * math.cos(t), y + .57 * math.sin(t), 1.603, .024, .02, Gs, eje='z', bis=.005)
    q.cil(0, y, 1.42, .43, .02, apagado(M('#ffcf7a', .1, e=3, capa='luces'), '#0c1526'), eje='z', bis=0)
    # Collar, morro y antena
    q.g = 'cuerpo'; Y = ys[-1]; torno(q, [(1.5, Y), (1.62, Y + .05), (1.64, Y + .12), (1.64, Y + .30), (1.60, Y + .36)], Na, n=60)
    for k in range(33): t = R(-112 + 7 * k); cajita(q, 1.60 * math.sin(t), Y + .47, 1.60 * math.cos(t), .11, .22, .06, Bl[2], t)
    torno(q, [(1.55, Y + .30), (1.55, Y + .58), (1.62, Y + .60), (1.62, Y + .68), (1.55, Y + .70)], G, n=60); morro = [(1.55 * math.cos(R(a)) ** .72, Y + .70 + 3.6 * math.sin(R(a))) for a in range(0, 89, 6)]
    for i in range(len(morro) - 1):
        for k in range(12): torno(q, [(morro[i][0], morro[i][1] + .008), (morro[i + 1][0], morro[i + 1][1])], M(random.choice(('#8f97a6', '#9aa2b0', '#868e9d', '#a3abb8')), .30, 'gastado', .7), -112 + 18.67 * k + .5, -112 + 18.67 * (k + 1), 4)
    q.cil(0, Y + 4.7, 0, .05, 1.2, G, r2=.012); q.bola(0, Y + 5.32, 0, .05, M('#ff4020', .4, e=6, capa='luces'))
    # Paneles solares
    q.g = 'paneles'; C = M('#1d4fb0', .14, 'cepillado', .35); C2 = M('#2f6bd0', .14, 'cepillado', .35); y = d.get('ojo', 11.37) - .1
    for s in (-1, 1):
        q.cil(s * 2.4, y, -.1, .07, 2.0, G, eje='x'); q.caja(s * 2.75, y, -.1, 1.5, .13, .10, Bl[1], .02)
        for yy in (y + 1.72, y - 1.72):
            q.caja(s * 2.75, yy, -.1, 1.42, 3.05, .07, Bl[0], .02); q.caja(s * 2.75, yy, -.062, 1.28, 2.91, .03, O, 0)
            for i in range(5):
                for j in range(11): cajita(q, s * 2.75 + (i - 2) * .254, yy + (j - 5) * .263, -.044, .240, .249, .012, C if (i + j) % 3 else C2)
    q.g = g; suelta_lotes(q)
def celosia(q, x, y0, y1, w, m, paso=1.15, z=-1.0, g_=.055):
    """Torre de tubos cruzados."""
    for a in (-1, 1):
        for b in (-1, 1): q.caja(x + a * w / 2, (y0 + y1) / 2, z + b * w / 2, .15, y1 - y0, .15, m, .015)
    n = round((y1 - y0) / paso); p = (y1 - y0) / n
    for i in range(n + 1):
        y = y0 + i * p; [q.caja(x, y, z + b * w / 2, w, .09, .09, m, .01) for b in (-1, 1)]; [q.caja(x + a * w / 2, y, z, .09, .09, w, m, .01) for a in (-1, 1)]
        if i < n:
            for b in (-1, 1): [q.tubo([(x - s * w / 2, y, z + b * w / 2), (x + s * w / 2, y + p, z + b * w / 2)], g_, m) for s in (-1, 1)]
            for a in (-1, 1): q.tubo([(x + a * w / 2, y, z - w / 2), (x + a * w / 2, y + p, z + w / 2)], g_, m)
def torre_lanzamiento(q, d):
    """Dos torres con brazos que sujetan la nave y plataforma sobre el vacío."""
    g = q.g; G = M('#9aa3b4', .4, 'gastado', .5); K = M('#4a5060', .45, 'gastado', .4); N = M('#ee7d1e', .4, 'gastado'); q.g = 'torre'
    for s in (-1, 1): celosia(q, s * 5.0, -3.4, 21.5, 1.15, G)
    q.g = 'brazos'
    for s in (-1, 1):
        for y in (7.3, 14.9):
            q.cil(s * 3.55, y, -.45, .17, 2.6, G, eje='x'); q.cil(s * 4.2, y - .5, -.45, .07, 1.4, K, eje='x')
            for i in range(7): o = q.cil(s * (2.5 + i * .32), y, -.45, .185, .05, K, eje='x', bis=.01)
            q.caja(s * 2.02, y, -.35, .46, .52, .60, N, .05); q.caja(s * 1.74, y, -.30, .14, .40, .5, K, .02)
    q.g = 'base'; q.caja(0, -.10, -.2, 13.4, .2, 4.4, K, .03); q.caja(0, -1.05, -.2, 13.4, .16, 4.4, K, .03)
    for z in (1.96, -2.3):
        for i in range(14): x = -6.6 + i * .943; [q.tubo([(x, -.2 if s > 0 else -1.0, z), (x + .943, -1.0 if s > 0 else -.2, z)], .05, G) for s in (1, -1)]
    for i in range(34): q.caja(-6.6 + i * .4, -.10, 2.02, .2, .18, .03, M('#f0b21c' if i % 2 else '#15161b', .5), 0)
    q.caja(0, -.6, -.4, 13.2, .7, 3.8, M('#20242e', .6), 0)
    for s in (-1, 1): [q.caja(s * x, .03, .6, .10, .07, 1.0, M('#cfe2ff', .4, e=8, capa='luces'), .01) for x in (2.6, 3.4, 4.2)]
    for x in (-.82, 0, .82): q.cil(x, .02, .45, .62, .10, M('#2a2e38', .6))
    q.g = g
def desierto(q, d):
    """Llanura de arena con ondas, piedras, cristales altos y montañas al fondo."""
    from mathutils import noise as nz; g = q.g; Ar = M(d.get('arena', '#d98c6e'), .9, 'suave'); N3 = lambda x, z, e: nz.noise((x * e, z * e, 3.7))
    def alto(x, z):
        l = max(0, min(1, (-z - 6) / 40)); o = x * .25 + z + 3.0 * N3(x, z, .06) + 1.2 * N3(x, z, .2); f = (o * 1.15) % 1; onda = (f / .72 if f < .72 else (1 - f) / .28); return 1.5 * N3(x, z, .035) * l + .35 * N3(x, z, .09) + .075 * onda ** 1.5 * (.55 + .8 * abs(N3(x, z, .12))) + .02 * N3(x, z, 1.3)
    q.alto = alto
    def campo(x0, x1, z0, z1, nx, nzz, m): malla(q, [(x0 + (x1 - x0) * i / nx, alto(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nzz), z0 + (z1 - z0) * j / nzz) for j in range(nzz + 1) for i in range(nx + 1)], [[j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1] for j in range(nzz) for i in range(nx)], m)
    q.g = 'cerca'; campo(-9, 9, -14, 9, 260, 420, Ar); q.g = 'lejos'; campo(-70, 70, -120, -14, 300, 260, Ar); campo(-70, -9, -14, 9, 60, 60, Ar); campo(9, 70, -14, 9, 60, 60, Ar)
    q.g = 'piedras'
    for i in range(90):
        z = -random.uniform(-1, 1) ** 2 * 30 + random.uniform(-2, 4); x = random.uniform(-6, 6) * (1 + max(0, -z) * .06); s = random.uniform(.03, .13) * (1 + max(0, -z) * .05); o = q.bola(x, alto(x, z) + s * .2, z, s, M(random.choice(('#a8604a', '#8d4d42', '#b9745a')), .85, 'suave'), (random.uniform(.8, 1.6), .6, random.uniform(.8, 1.4)))
        for v in o.data.vertices: v.co *= 1 + .35 * nz.noise(v.co * (6 / max(.05, s)) * .12 + Vector((i, 0, 0)))
    def cristal(x, z, h, r, inc, giro, c, base=None):
        y = (alto(x, z) if base is None else base) - .15; n = 6; a0 = random.random(); v = []
        for rr, yy in ((r * .82, 0), (r, h * .55), (r * .86, h * .80)): v += [(rr * math.cos(2 * math.pi * (i + a0) / n) * (1 + .16 * (i % 2)), yy + (.10 * h * math.cos(2 * math.pi * i / n) if yy > h * .7 else 0), rr * math.sin(2 * math.pi * (i + a0) / n)) for i in range(n)]
        v.append((r * .15, h, 0)); cx, sx, cg, sg = math.cos(inc), math.sin(inc), math.cos(giro), math.sin(giro); w = []
        for a, b, e in v: a, b = a * cx + b * sx, -a * sx + b * cx; w.append((x + a * cg - e * sg, y + b, z + a * sg + e * cg))
        o = malla(q, w, [[k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n] for k in range(2) for i in range(n)] + [[2 * n + i, 3 * n, 2 * n + (i + 1) % n] for i in range(n)], M(*c)); bpy.ops.object.shade_flat()
    TONOS = [('#9a5fe0', .12, 'liso', .0, .30, 'dia'), ('#7d49d0', .12, 'liso', .0, .22, 'dia'), ('#b98cf2', .10, 'liso', .0, .42, 'dia'), ('#56c4e6', .10, 'liso', .0, .34, 'dia')]
    q.g = 'cristales'
    for x, z, h, n in d.get('grupos', []):
        for i in range(n): a = random.uniform(0, 6.28); k = random.uniform(0, 1); cristal(x + math.cos(a) * h * .30 * k, z + math.sin(a) * h * .25 * k, h * (1 - .62 * k) * random.uniform(.8, 1.1), h * random.uniform(.075, .125), .42 * k + random.uniform(0, .08), a, random.choice(TONOS if i % 4 else TONOS[3:]))
    for i in range(d.get('sueltos', 40)): z = -random.uniform(16, 90); x = random.uniform(-.55, .55) * -z * 1.1; cristal(x, z, random.uniform(.8, 2.4), random.uniform(.12, .3), random.uniform(0, .35), random.uniform(0, 6.28), random.choice(TONOS))
    q.g = 'montes'
    for k, (z, h, c) in enumerate(((-150, 15, '#8d5a78'), (-190, 26, '#9a6f94'), (-235, 36, '#a98bb0'))):
        w = 260; n = 200; v = []; 
        for i in range(n + 1): x = -w + 2 * w * i / n; y = h * (.30 + .75 * abs(nz.noise((x * .018 + k * 9, k * 3.3, 0)))) + h * .22 * nz.noise((x * .07, k * 5., 1)) + h * .06 * nz.noise((x * .3, k, 2)); v += [(x, -8, z), (x, max(2, y) * .5, z - 6), (x, max(3, y), z - 14)]
        malla(q, v, [[i * 3 + j, (i + 1) * 3 + j, (i + 1) * 3 + j + 1, i * 3 + j + 1] for i in range(n) for j in range(2)], M(c, .95, 'suave'))
    q.g = g
NUEVAS += ('nave', 'torre_lanzamiento', 'desierto')
def barra_cierre(q, d):
    """Barra de acero que bloquea una cápsula: viga con cantos, tornillos y franjas de aviso."""
    C = M('#7d8494', .34, 'gastado', .6); K = M('#15161b', .5); q.caja(0, 0, .25, .17, 1.62, .11, C, .018); q.caja(0, 0, .312, .10, 1.50, .02, M('#5b6170', .4, 'gastado', .5), .008)
    for y in (-.72, .72): q.caja(0, y, .24, .25, .15, .17, C, .02); [q.cil(x, y, .33, .026, .02, K, eje='z', bis=.005) for x in (-.07, .07)]
    for i in range(7): o = q.caja(0, -.18 + i * .06, .326, .172, .032, .014, M('#f0a01c' if i % 2 == 0 else '#15161b', .45), 0)
    q.cil(0, .40, .33, .035, .02, K, eje='z', bis=.006); q.cil(0, -.44, .33, .035, .02, K, eje='z', bis=.006)
NUEVAS += ('barra_cierre',)
