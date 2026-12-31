"""Piezas de un ascensor de latón y de su cuarto de máquinas. Se usan desde decorado.py; medidas en metros."""
LATON = lambda r=.22: M('#cf9a3c', r, m=1)
ACERO = lambda c='#8f979c', r=.35: M(c, r, m=1)
FU = {}
def rotulado(q, t, x, y, z, alto, m, fuente='Figtree-ExtraBold', giro=0, inc=0, grueso=.0012, junta='CENTER'):
    """Texto con letra del estudio, en relieve muy fino: se lee de cerca sin depender de la textura."""
    if fuente not in FU: FU[fuente] = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../motor/fuentes', fuente + '.ttf'))
    bpy.ops.object.text_add(location=q.p(x, y, z), rotation=(math.pi / 2 + R(inc), R(giro), q.a)); o = bpy.context.object; o.data.font = FU[fuente]; o.data.body = t; o.data.size = alto * q.e; o.data.align_x = junta; o.data.align_y = 'CENTER'; o.data.extrude = grueso; o.data.space_line = .82
    bpy.ops.object.convert(target='MESH'); return fin(bpy.context.object, 't', m, q.g, 0)
def panel(q, x, y, z, w, h, m, marco, gr=.016, borde=.018):
    """Tablero con marco en relieve, mirando a +z."""
    q.caja(x, y, z, w, h, gr, m, .003)
    for a, b, c, d in ((x, y + h / 2, w + borde, borde), (x, y - h / 2, w + borde, borde), (x - w / 2, y, borde, h), (x + w / 2, y, borde, h)): q.caja(a, b, z + gr * .5, c, d, gr * 1.3, marco, .005)
class Lado(Pz):
    """Una pared vista de frente: x a lo largo, z hacia dentro."""
    def __init__(s, q, x, z, giro): s.o = q.p(x, 0, z); s.o = [s.o[0], s.o[2], -s.o[1]]; s.a = q.a + R(giro); s.g = q.g; s.e = q.e

def cabina_laton(q, d):
    """Cabina elegante. d: ancho, fondo, alto; rejilla: [x, z, lado]. Grupos: cabina, sueloC, espejo y frente (solo se ve en los reflejos)."""
    W, F, H = d['ancho'] / 2, d['fondo'] / 2, d['alto']; L = LATON(); L2 = LATON(.32); P = M('#8d2b3a', .45, 'pintura'); N = M('#70492a', .30, 'madera'); C = M('#f3e3bd', .5, 'suave'); O = M('#2a1712', .5); a = q.g
    q.g = 'sueloC'; n = 10; u, w = 2 * (W - .07) / n, 2 * (F - .07) / 9; q.caja(0, -.03, 0, 2 * W, .04, 2 * F, O, 0)
    for i in range(n):
        for j in range(9): q.caja(-W + .07 + (i + .5) * u, -.006, -F + .07 + (j + .5) * w, u - .002, .012, w - .002, M(('#f6ead0', '#2a2430')[(i + j) % 2], .12, 'suave'), .001)
    for x, z, s, t in ((0, F - .035, 2 * W, .06), (0, -F + .035, 2 * W, .06), (W - .035, 0, .06, 2 * F - .14), (-W + .035, 0, .06, 2 * F - .14)): q.caja(x, -.004, z, s, .014, t, L, .002)
    def pared(w, largo, espejo=False, g='cabina'):
        w.g = g; w.caja(0, H / 2, -.04, largo + .16, H, .06, M('#4a2a1c', .7), 0); k = 3 if largo > 1.8 else 2; u = largo / k
        for i in range(k):
            x = -largo / 2 + (i + .5) * u; panel(w, x, .40, .006, u - .10, .52, N, L2); panel(w, x, .40, .016, u - .22, .38, N, L2, borde=.008)
            if not espejo: panel(w, x, 1.38, .006, u - .10, .92, L2, L); panel(w, x, 1.38, .012, u - .24, .74, P, L, borde=.010); [w.caja(x + s * (u / 2 - .16), 1.38, .022, .008, .62, .006, L, .002) for s in (-1, 1)]
        for i in range(k + 1): x = -largo / 2 + i * u; e = .018 if i in (0, k) else 0; s = 1 if i == 0 else -1; h = .97 if espejo and 0 < i < k else H; w.caja(x + s * e, h / 2, .012, .05, h, .035, L, .006); h == H and w.caja(x + s * e, 1.92, .022, .075, .05, .05, L, .006); w.caja(x + s * e, .10, .022, .075, .16, .05, L, .006)
        for y, h, z in ((.05, .10, .02), (.735, .045, .016), (.79, .02, .024), (H - .10, .035, .026), (H - .055, .03, .045), (H - .02, .04, .065)): w.caja(0, y, z / 2, largo, h, z + .02, L, .005)
        w.cil(0, .90, .085, .017, largo - .22, L, eje='x'); [(w.cil(x, .90, .045, .010, .08, L, eje='z'), w.cil(x, .90, .02, .026, .012, L, eje='z'), w.bola(s * (largo / 2 - .11), .90, .085, .024, L)) for s in (-1, 1) for x in (s * (largo / 2 - .22),)]
    izq, der, fon, fre = Lado(q, -W, 0, 90), Lado(q, W, 0, -90), Lado(q, 0, -F, 0), Lado(q, 0, F, 180); pared(izq, 2 * F); pared(der, 2 * F); pared(fon, 2 * W, True)
    # espejo del fondo con marco escalonado
    fon.g = 'cabina'; y0, y1, m = 1.0, 1.86, W - .13; fon.caja(0, (y0 + y1) / 2, .004, 2 * m, y1 - y0, .014, O, 0)
    for k, (b, z) in enumerate(((.035, .034), (.018, .046))):
        for x, y, w_, h_ in ((0, y1 + .01 * k, 2 * m + .05, b), (0, y0 - .01 * k, 2 * m + .05, b), (-m - .01 * k, (y0 + y1) / 2, b, y1 - y0), (m + .01 * k, (y0 + y1) / 2, b, y1 - y0)): fon.caja(x, y, z / 2, w_, h_, z, L, .005)
    for s in (-1, 1): [fon.cil(s * (m - .03 - .035 * i), y1 - .03 - .035 * (2 - i), .02, .012, .012, L, eje='z') for i in range(3)]
    fon.g = 'espejo'; fon.caja(0, (y0 + y1) / 2, .013, 2 * m - .02, y1 - y0 - .02, .004, M('#dfe6e4', .05), 0)
    # techo, con lámpara redonda y hueco para la rejilla
    q.g = 'cabina'; rx, rz, rl = d['rejilla']; r = rl / 2
    for x0, x1, z0, z1 in ((-W, rx - r, -F, F), (rx + r, W, -F, F), (rx - r, rx + r, -F, rz - r), (rx - r, rx + r, rz + r, F)): q.caja((x0 + x1) / 2, H + .02, (z0 + z1) / 2, x1 - x0, .04, z1 - z0, C, 0)
    for s in (-1, 1): q.caja(rx + s * (r + .012), H - .008, rz, .035, .03, rl + .06, L, .005); q.caja(rx, H - .008, rz + s * (r + .012), rl + .06, .03, .035, L, .005)
    for i in range(7): q.caja(rx - r + (i + .5) * rl / 7, H + .004, rz, .012, .018, rl, L, .003)
    q.caja(rx, H + .006, rz, rl, .010, .014, L, .002); lx, lz = d.get('lampara', [-.32, .05])
    for i, (rad, y) in enumerate(((.34, .012), (.30, .026), (.25, .040))): q.cil(lx, H - y, lz, rad, .022, L, bis=.005)
    q.cil(lx, H - .055, lz, .215, .03, M('#ffe2a8', .4, e=5, capa='cabina'), bis=.012)
    for i in range(8): b = i * math.pi / 4; q.caja(lx + .235 * math.cos(b), H - .056, lz + .235 * math.sin(b), .02, .014, .05, L, .003, (0, 90 - math.degrees(b), 0))
    # taburete de terciopelo
    if d.get('taburete'):
        x, z = d['taburete']; T_ = M('#8c1f35', .8, 'tela'); q.cil(x, .335, z, .17, .07, T_, bis=.03); q.cil(x, .295, z, .168, .022, L); q.bola(x, .372, z, .012, L)
        for i in range(4): b = math.pi / 4 + i * math.pi / 2; c_, s_ = math.cos(b), math.sin(b); q.tubo([(x + .12 * c_, .29, z + .12 * s_), (x + .145 * c_, .15, z + .145 * s_), (x + .155 * c_, .012, z + .155 * s_)], .010, L); q.bola(x + .155 * c_, .012, z + .155 * s_, .015, L)
        q.tubo([(x + .142 * math.cos(b / 12 * math.pi), .11, z + .142 * math.sin(b / 12 * math.pi)) for b in range(25)], .006, L)
    # el frente solo sale en el espejo: puertas de latón con abanico
    pared(fre, 2 * W, True, 'frente'); fre.caja(0, 1.0, .03, 1.16, 1.86, .03, L2, .004); fre.caja(0, 1.0, .048, .008, 1.84, .006, O, 0)
    for s in (-1, 1):
        for i in range(7): b = R(8 + i * 13); fre.caja(s * (.02 + .24 * math.sin(b)), .92 + .42 * math.cos(b) * .9, .05, .010, .44, .008, L, .002, (0, 0, -s * math.degrees(b)))
        fre.caja(s * .28, .42, .05, .42, .55, .008, P, .003)
    fre.caja(0, 1.97, .04, .40, .10, .02, O, .004)

def botonera(q, d):
    """Placa con altavoz, pantalla de planta, botones y botón de emergencia. Mira a +z; centro del altavoz en y = 0."""
    L, L2, K, B = LATON(.18), LATON(.34), M('#1a1210', .6), M('#f7ecd0', .35); q.caja(0, -.36, .008, .34, 1.02, .016, L2, .012)
    for s in (-1, 1): q.caja(s * .165, -.36, .016, .012, .98, .014, L, .004)
    for y in (.145, -.865): q.caja(0, y, .016, .33, .012, .014, L, .004); [q.cil(s * .145, y - .025 * (1 if y > 0 else -1), .020, .008, .008, L, eje='z') for s in (-1, 1)]
    q.cil(0, 0, .018, .118, .014, L, eje='z', bis=.005); q.cil(0, 0, .026, .102, .006, K, eje='z', bis=0)
    for j in range(-6, 7): h = math.sqrt(max(0, .100 ** 2 - (j * .0155) ** 2)); h > .02 and q.caja(j * .0155, 0, .030, .0055, 2 * h, .006, L, .002)
    q.tubo([(.108 * math.cos(i * math.pi / 24), .108 * math.sin(i * math.pi / 24), .030) for i in range(49)], .007, L)
    q.caja(0, -.185, .018, .20, .085, .012, L, .006); q.caja(0, -.185, .025, .175, .062, .004, K, 0)
    for i in range(12):
        x, y = (-.075, .075)[i % 2] if i < 12 else 0, -.285 - (i // 2) * .062; on = i == 11; q.cil(x, y, .020, .024, .014, L, eje='z', bis=.004); q.cil(x, y, .028, .019, .010, M('#ffcf6a', .4, e=4, capa='cabina') if on else B, eje='z', bis=.004); rotulado(q, str(i + 1), x, y, .0335, .021, M('#4a2412', .6))
    y = -.745; q.cil(0, y, .020, .062, .012, M('#f1c21b', .4), eje='z', bis=.003); q.cil(0, y, .030, .050, .012, L, eje='z', bis=.004); q.g, a = d.get('grupo_boton', q.g), q.g; q.cil(0, y, .046, .040, .034, M('#d9201f', .22), eje='z', bis=.012); q.g = a
    rotulado(q, 'EMERGENCIA', 0, -.828, .018, .026, M('#7a1410', .6))

def seccion_edificio(q, d):
    """Forjado cortado entre dos plantas y paredes del hueco. d: x, y0, y1, z0, z1, hueco: [x, z, lado], abajo, ancho_hueco"""
    X, y0, y1, z0, z1 = d['x'], d['y0'], d['y1'], d['z0'], d['z1']; hx, hz, hl = d['hueco']; r = hl / 2; C = M('#b9a58c', .9, 'hormigon'); K = M('#e2553f', .8, 'pintura'); m = (y0 + y1) / 2; a = q.g
    for x0, x1, a0, a1 in ((-X, hx - r, z0, z1), (hx + r, X, z0, z1), (hx - r, hx + r, z0, hz - r)) + (() if d.get('conducto') else ((hx - r, hx + r, hz + r, z1),)): q.caja((x0 + x1) / 2, m, (a0 + a1) / 2, x1 - x0, y1 - y0, a1 - a0, C, 0)
    q.caja(0, y1 - .022, z1 + .006, 2 * X, .045, .03, M('#d9b13b', .6), .004); q.caja(0, y0 + .022, z1 + .006, 2 * X, .045, .03, LATON(), .004)
    for i in range(int(2 * X / .16)): x = -X + .08 + i * .16; q.cil(x, m - .10, z1 + .004, .011, .02, ACERO('#6b4a3a'), eje='z'); i % 2 and q.cil(x, m + .10, z1 + .004, .011, .02, ACERO('#6b4a3a'), eje='z')
    if d.get('conducto'):   # el corte deja a la vista el conducto que une las dos salas
        for s in (-1, 1): q.caja(hx + s * (r - .006), m, z1 - .30, .012, y1 - y0 - .06, .62, ACERO('#c6cdd2'), .002)
        for i in range(3): q.caja(hx, y0 + .10 + i * .09, hz + r + .02, hl, .008, .03, ACERO('#c6cdd2'), .002)
    for x, rad, c in ((-1.15, .07, '#c8703a'), (-.92, .04, '#4f8f86'), (-.55, .055, '#c8703a'), (1.18, .075, '#4f8f86')): q.cil(x, m, z1 + .012, rad, .05, ACERO(c, .4), eje='z'); q.cil(x, m, z1 + .036, rad * .78, .006, M('#120d0c', .9), eje='z', bis=0)
    for i in range(60): q.bola(-X + rnd() * 2 * X, y0 + .06 + rnd() * (y1 - y0 - .12), z1 - .004, .010 + rnd() * .016, M(random.choice(['#8f7c66', '#d6c5aa', '#77675a']), .9), (1, .8, .5))
    # tubo de cobre por el que baja la voz, a la vista en el corte
    q.tubo(d['voz'], .020, ACERO('#d57a3e', .25)); [q.cil(*p, .030, .02, LATON(), eje='y') for p in (d['voz'][0], d['voz'][-1])]
    b, w = d['abajo'], d['ancho_hueco']; ladr = lambda nt, m_, c: ladrillo(nt, m_, c); TEX.setdefault('ladrillo', ladr); q.g = 'hueco'; V = M('#5c6f86', .9, 'ladrillo'); q.caja(0, (b + y0) / 2, z0 - .03, 2 * w, y0 - b, .06, V, 0); [q.caja(s * (w + .10), (b + y0) / 2, (z0 + z1) / 2, .20, y0 - b, z1 - z0, V, 0) for s in (-1, 1)]; q.caja(0, b - .05, (z0 + z1) / 2, 2 * w + .4, .10, z1 - z0, C, 0)
    for s in (-1, 1): q.caja(s * (w - .07), (b + y0) / 2, -.1, .05, y0 - b, .07, ACERO('#c6cdd2'), .004); [q.caja(s * (w - .03), b + .3 + i * .55, -.1, .08, .06, .16, ACERO('#e08a3c'), .004) for i in range(5)]
    for i in range(3): q.tubo([(-w + .13 + i * .03, y0, .25), (-w + .11 + i * .035, (b + y0) / 2 + .2 * i, .28), (-w + .14 + i * .03, b, .25)], .008, M(('#e0492f', '#2f86c9', '#f0b52e')[i], .5))
    q.g = a

def cuarto_maquinas(q, d):
    """Paredes, techo y suelo del cuarto, abierto por delante. d: x, z0, z1, alto, hueco: [x, z, lado]"""
    X, z0, z1, H = d['x'], d['z0'], d['z1'], d['alto']; hx, hz, hl = d['hueco']; r = hl / 2; A_ = M('#2f7d68', .55, 'pintura'); B_ = M('#d8c48f', .8, 'hormigon'); C = M('#4b5a56', .85, 'hormigon'); R_ = M('#ef8a2c', .5); a = q.g
    for p, largo in ((Lado(q, 0, z0, 0), 2 * X), (Lado(q, -X, (z0 + z1) / 2, 90), z1 - z0), (Lado(q, X, (z0 + z1) / 2, -90), z1 - z0)):
        p.g = a; p.o[1] = q.o[1]; p.caja(0, .52, -.05, largo + .2, 1.04, .10, A_, 0); p.caja(0, (1.04 + H) / 2, -.05, largo + .2, H - 1.04, .10, B_, 0); p.caja(0, 1.05, .004, largo, .035, .02, R_, .004); p.caja(0, .06, .01, largo, .12, .03, M('#24433c', .6), .006)
    q.caja(0, H + .06, (z0 + z1) / 2, 2 * X + .2, .12, z1 - z0, C, 0)
    for x in (-1.2, 0, 1.2): q.caja(x, H - .06, (z0 + z1) / 2, .05, .12, z1 - z0, R_, .004); q.caja(x, H - .125, (z0 + z1) / 2, .15, .018, z1 - z0, R_, .004); q.caja(x, H - .008, (z0 + z1) / 2, .15, .018, z1 - z0, R_, .004)
    q.caja(0, H + .06, z1 + .004, 2 * X + .2, .13, .03, M('#d9b13b', .6), .004)
    for i, (y, rad, c) in enumerate(((H - .24, .05, '#d57a3e'), (H - .36, .032, '#4aa58c'), (H - .44, .024, '#d9b13b'))):
        q.cil(0, y, z0 + .07, rad, 2 * X, ACERO(c, .35), eje='x'); [q.cil(x, y, z0 + .07, rad * 1.35, .05, ACERO(c, .3), eje='x') for x in (-1.5, -.5, .6, 1.5)]
    q.tubo([(X - .08, H - .2, z0 + .4), (X - .08, 1.5, z0 + .42), (X - .08, .9, z0 + .6), (X - .08, .02, z0 + .6)], .035, ACERO('#4aa58c', .35)); q.cil(X - .13, 1.2, z0 + .52, .07, .02, M('#d9201f', .4), eje='x')
    # suelo de chapa con la rejilla que da al ascensor
    q.g = 'sueloS'; S_ = [M(c, .42, 'gastado') for c in ('#6f7f86', '#667680')]; n, k = 8, 5; u, w = 2 * X / n, (z1 - z0) / k
    for x0, x1, a0, a1 in ((-X, hx - r, z0, z1), (hx + r, X, z0, z1), (hx - r, hx + r, z0, hz - r), (hx - r, hx + r, hz + r, z1)): q.caja((x0 + x1) / 2, .004, (a0 + a1) / 2, x1 - x0, .012, a1 - a0, S_[0], 0)
    for i in range(int(2 * X / .11)):
        for j in range(int((z1 - z0) / .11)):
            x, z = -X + (i + .5) * .11, z0 + (j + .5) * .11
            if abs(x - hx) < r + .09 and abs(z - hz) < r + .09: continue
            q.caja(x, .011, z, .042, .006, .010, S_[1], .002, (0, 45 if (i + j) % 2 else -45, 0))
    for s in (-1, 1):
        for e in range(8): c = M(('#f3c022', '#1c1a18')[e % 2], .5); t = -r - .06 + (e + .5) * (hl + .12) / 8; q.caja(hx + t, .014, hz + s * (r + .03), (hl + .12) / 8, .016, .06, c, .001); q.caja(hx + s * (r + .03), .014, hz + t, .06, .016, (hl + .12) / 8, c, .001)
    for i in range(6): q.caja(hx - r + (i + .5) * hl / 6, .008, hz, .014, .022, hl, ACERO(), .003)
    q.caja(hx, .006, hz, hl, .012, .014, ACERO(), .002); q.g = a

def motor_ascensor(q, d):
    """Motor con rueda de cables. Mira a +z; ocupa 1,3 x 0,7 m."""
    V, V2, N, K = M('#2f8f6b', .32, 'gastado'), M('#256e54', .4), M('#ef7d2a', .35, 'gastado'), M('#22252a', .6); A = ACERO()
    q.caja(0, .06, 0, 1.36, .12, .62, M('#e3b02d', .5, 'gastado'), .012); [q.cil(x, .125, z, .022, .03, A) for x in (-.62, .62) for z in (-.25, .25)]
    q.caja(-.28, .19, 0, .62, .14, .40, V2, .02); q.cil(-.28, .47, 0, .235, .58, V, eje='x', bis=.03)
    for i in range(18): b = i * math.pi / 9; q.caja(-.28, .47 + .245 * math.cos(b), .245 * math.sin(b), .48, .045, .010, V2, .003, (math.degrees(b), 0, 0))
    q.cil(-.60, .47, 0, .205, .09, K, eje='x', bis=.03); [q.cil(-.648, .47 + .13 * math.cos(b * math.pi / 5), .13 * math.sin(b * math.pi / 5), .022, .012, M('#0c0d10', .8), eje='x', bis=0) for b in range(10)]
    q.caja(-.28, .735, .02, .30, .075, .26, V2, .015); q.caja(-.28, .776, .02, .32, .012, .28, A, .004); q.caja(-.28, .47, .262, .20, .10, .012, LATON(), .004); rotulado(q, '12 PLANTAS\n0 AVERÍAS', -.28, .47, .270, .026, K)
    q.cil(.09, .47, 0, .05, .22, A, eje='x'); [q.caja(x, .32, 0, .045, .52, .20, V2, .012) for x in (.17, .57)]; q.cil(.37, .47, 0, .37, .20, N, eje='x', bis=.012)
    for i in range(4): q.tubo([(.31 + i * .04, .47 + .375 * math.cos(b * math.pi / 16), .375 * math.sin(b * math.pi / 16)) for b in range(-9, 26)], .009, A); q.tubo([(.31 + i * .04, .47, .378), (.31 + i * .04, .2, .378), (.31 + i * .04, -.05, .378)], .009, A)
    for i in range(6): b = i * math.pi / 3 + .3; q.cil(.475, .47 + .20 * math.cos(b), .20 * math.sin(b), .062, .010, K, eje='x', bis=0)
    q.cil(.49, .47, 0, .085, .05, A, eje='x'); q.tubo([(-.50, .24, .2), (-.75, .10, .32), (-.95, .03, .28), (-1.2, .03, .35)], .018, K)

def puesto_vigilancia(q, d):
    """Mesa con monitor antiguo, micrófono de juguete y trastos. La pantalla se dibuja aparte; mira a +z, centro en (0, 1.02, .165)."""
    N, K, C, G_ = M('#8a5a34', .5, 'maderaX'), M('#23262b', .5), M('#d9cfb4', .55), ACERO(); q.caja(0, .70, 0, .92, .035, .56, N, .006); [q.caja(x, .34, z, .045, .69, .045, G_, .004) for x in (-.42, .42) for z in (-.24, .24)]; q.caja(0, .30, -.02, .84, .02, .44, N, .004)
    # monitor de tubo
    q.caja(0, .735, -.02, .34, .035, .30, C, .012); q.caja(0, 1.01, .06, .60, .50, .18, C, .035); q.caja(0, 1.01, -.13, .46, .38, .26, C, .07)
    for x, y, w, h in ((0, 1.235, .56, .045), (0, .795, .56, .055), (-.265, 1.015, .05, .43), (.265, 1.015, .05, .43)): q.caja(x, y, .158, w, h, .035, C, .014)
    q.caja(0, 1.02, .146, .50, .40, .012, M('#0b1210', .3), 0); [q.cil(.10 + i * .045, .793, .178, .012, .014, K, eje='z') for i in range(3)]; q.bola(-.2, .793, .176, .007, M('#5dff7a', .3, e=8, capa='pantalla')); rotulado(q, 'CÁMARA 1', -.08, .793, .1768, .024, K)
    q.tubo([(-.12, 1.26, 0), (-.20, 1.42, -.02), (-.26, 1.55, -.02)], .004, G_); q.tubo([(-.10, 1.26, 0), (.02, 1.42, -.02), (.12, 1.50, -.02)], .004, G_); [q.bola(*p, .011, M('#ef7d2a', .4)) for p in ((-.26, 1.55, -.02), (.12, 1.50, -.02))]
    q.caja(-.05, .725, .215, .36, .018, .10, K, .004); [q.caja(-.205 + i * .0285, .737, .185 + j * .027, .022, .010, .020, C, .003) for i in range(12) for j in range(3)]
    for i, (x, c, t) in enumerate(((-.36, '#fff07a', '«PLANTA\nDOCE»'), (.365, '#ff9ec4', 'NO\nTOSER'))): q.caja(x, 1.06 - .1 * i, .182 if i else .176, .085, .085, .002, M(c, .8), 0, (0, 0, (8, -7)[i])); rotulado(q, t, x, 1.06 - .1 * i, .184 if i else .178, .017, K, giro=(8, -7)[i])
    for x, y, z, c in ((.36, .735, .12, '#ef7d2a'), (-.38, .735, .17, '#4aa58c')): q.cil(x, y + .03, z, .033, .085, M(c, .3), r2=.04); q.cil(x, y + .071, z, .035, .004, M('#2a140a', .4), bis=0); q.tubo([(x + .036, y + .055, z), (x + .066, y + .05, z), (x + .06, y + .02, z), (x + .034, y + .012, z)], .006, M(c, .3))
    # amplificador casero, con el cable de la voz
    q.caja(-.05, .39, .06, .40, .16, .24, M('#b5452f', .45, 'gastado'), .012); [q.cil(-.18 + i * .09, .40, .186, .022, .016, G_, eje='z') for i in range(4)]; [q.bola(-.18 + i * .09, .445, .182, .007, M(('#5dff7a', '#ffb52e')[i % 2], .3, e=8, capa='pantalla')) for i in range(4)]; q.tubo([(.15, .38, .1), (.30, .20, .22), (.45, .05, .30), (.80, .02, .35)], .010, K)

def cuadro_palanca(q, d):
    """Armario eléctrico con pilotos y palanca grande. Mira a +z; ancho .52."""
    G_, K, A = M('#5f7d86', .45, 'gastado'), M('#1d2024', .6), ACERO(); q.caja(0, 1.10, .06, .52, .86, .12, G_, .012); q.caja(-.085, 1.10, .124, .30, .80, .012, M('#6d8d96', .42, 'gastado'), .008); q.caja(.165, 1.10, .124, .15, .62, .016, K, .008)
    q.caja(-.085, 1.33, .134, .19, .19, .004, M('#f3c022', .5), .01, (0, 0, 45)); [q.caja(x, y, .137, .016, h, .004, K, .001, (0, 0, g)) for x, y, h, g in ((-.090, 1.372, .085, -24), (-.085, 1.332, .055, 72), (-.082, 1.290, .090, -24))]; rotulado(q, 'NO TOCAR', -.085, 1.12, .132, .044, M('#d9201f', .5)); rotulado(q, '(YO SÍ)', -.085, 1.075, .132, .026, K)
    [q.bola(-.18 + i * .062, .95, .134, .013, M(('#ff4a2e', '#ffb52e', '#5dff7a', '#5dff7a')[i], .3, e=7, capa='sala')) for i in range(4)]; [q.caja(-.18 + i * .062, .87, .134, .03, .06, .02, K, .004) for i in range(4)]
    rotulado(q, 'LUZ', .165, 1.375, .134, .036, M('#f7ecd0', .5)); y = 1.16
    for s in (-1, 1): q.caja(.165 + s * .035, y, .155, .012, .10, .06, A, .003); q.tubo([(.165 + s * .035, y, .17), (.165 + s * .035, y + .10, .235), (.165 + s * .035, y + .16, .275)], .008, A)
    q.cil(.165, y, .17, .012, .10, A, eje='x'); q.cil(.165, y + .165, .28, .021, .15, M('#e02a20', .28), eje='x', bis=.008)
    for i in range(5): x = -.2 + i * .1; q.tubo([(x, 1.53, .06), (x + .03 * math.sin(i), 1.75, .05), (x * .6, 1.92, .05)], .013, M(('#e0492f', '#2f86c9', '#f0b52e', '#22252a', '#3aa56f')[i], .5))

def hamaca(q, d):
    """Hamaca de rayas colgada de dos cables. Largo en x, centro abajo en y = 0."""
    L, S_, n, k = d.get('largo', 1.7) / 2, d.get('cae', .30), 40, 16; v, c = [], []; cs = [M(h, .9, 'tejido') for h in ('#f2a03c', '#f7ecd0', '#e0492f', '#2f9c8a')]
    f = lambda i, j: (L * (2 * i / n - 1), S_ * (2 * i / n - 1) ** 2 + (.20 + .04 * abs(2 * i / n - 1)) * abs(2 * j / k - 1) ** 2.2, (.29 * (1 - .45 * abs(2 * i / n - 1) ** 3)) * math.sin((2 * j / k - 1) * 1.45))
    for t in range(4):
        vv, cc = [], []
        for j in range(k):
            if (j // 2) % 4 != t: continue
            b = len(vv); vv += [f(i, jj) for i in range(n + 1) for jj in (j, j + 1)]; cc += [(b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2) for i in range(n)]
        me = bpy.data.meshes.new('h'); me.from_pydata([q.p(*p) for p in vv], [], cc); o = bpy.data.objects.new('h', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .010; bpy.ops.object.modifier_apply(modifier='s'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT'); fin(o, 'h', cs[t], q.g, 0)
    for s in (-1, 1):
        e = 0 if s < 0 else n; P = (s * (L + .22), S_ + .34, 0); [q.tubo([f(e, j), tuple((a + b) / 2 for a, b in zip(f(e, j), P)), P], .005, M('#e9dcc0', .8)) for j in range(0, k + 1, 2)]; q.cil(*P, .022, .05, ACERO(), eje='x'); q.tubo([P, (s * (L + .28), S_ + .62, -.02), (s * (L + .30), S_ + 1.0, -.06)], .014, M('#e0492f', .5))

def vaso_fideos(q, x, y, z, giro, c, tapa=False, inc=(0, 0, 0)):
    b = M('#fbf4e4', .45); k = q.caja; q.cil(x, y + .05, z, .036, .10, b, r2=.048, bis=.002); q.cil(x, y + .05, z, .0385, .05, M(c, .45), r2=.0455, bis=0); q.cil(x, y + .100, z, .051, .006, b, bis=.002)
    if tapa: q.cil(x, y + .098, z, .044, .004, M('#e9b75a', .6), bis=0); [q.tubo([(x + .032 * math.cos(i * 1.3 + j * .8), y + .101 + .004 * (j % 2), z + .032 * math.sin(i * 1.3 + j * .8)) for j in range(5)], .0035, M('#f3cf7a', .5)) for i in range(5)]
def torres_vasos(q, d):
    """Vasos de fideos apilados. torres: [[x, z, cuántos]]"""
    CC = ['#e0492f', '#f0a52e', '#2f9c8a', '#d94f7c']
    for x, z, n in d['torres']:
        fx, fz, y = x, z, 0
        for i in range(n): vaso_fideos(q, fx, y, fz, 0, CC[(i + int(abs(x) * 10)) % 4], i == n - 1); y += .062; fx += .009 * math.sin(i * .9 + x * 7); fz += .006 * math.cos(i * 1.3 + z * 5)
    for x, z, a in d.get('caidos', []): q.cil(x, .046, z, .036, .10, M('#fbf4e4', .45), r2=.048, eje='x', bis=.002); q.cil(x, .046, z, .0385, .05, M(CC[a % 4], .45), r2=.0455, eje='x', bis=0)

def cactus_seco(q, d):
    """Cactus muerto en su maceta, con cartel. La base está en y = 0."""
    B_, C, P = M('#c4623a', .7, 'pintura'), M('#b48a48', .75, 'pintura'), M('#efe2b0', .6); q.cil(0, .065, 0, .062, .13, B_, r2=.082); q.cil(0, .135, 0, .092, .030, B_); q.cil(0, .147, 0, .078, .012, M('#4a3324', .95), bis=0)
    def brazo(pts, r0, r1):
        n = 40; W = [Vector(p) for p in pts]; c = []
        for i in range(n + 1): t = i / n * (len(W) - 1); j = min(int(t), len(W) - 2); u = t - j; g = lambda k: W[max(0, min(len(W) - 1, k))]; c.append(.5 * ((2 * g(j)) + (g(j + 1) - g(j - 1)) * u + (2 * g(j - 1) - 5 * g(j) + 4 * g(j + 1) - g(j + 2)) * u * u + (3 * g(j) - g(j - 1) - 3 * g(j + 1) + g(j + 2)) * u ** 3))
        k, v, f = 44, [], []
        for i, p in enumerate(c):
            d_ = (c[min(n, i + 1)] - c[max(0, i - 1)]).normalized(); X_ = d_.cross(Vector((0, 0, 1))).normalized(); Y_ = X_.cross(d_); s = i / n; r = (r0 + (r1 - r0) * s) * math.sqrt(max(.0, 1 - max(0, (s - .86) / .14) ** 2)) * (1 - .10 * math.sin(s * 9))
            for j in range(k): b = 2 * math.pi * j / k; rr = r * (.88 + .16 * abs(math.cos(b * 5.5))); v.append(p + X_ * rr * math.cos(b) + Y_ * rr * math.sin(b))
            if 0 < i < n - 1 and i % 3 == 0:
                for j in range(11): b = 2 * math.pi * j / 11 + math.pi / 11 * 0; e = (X_ * math.cos(b) + Y_ * math.sin(b)); a_ = p + e * r * 1.02; q.tubo([tuple(a_), tuple(a_ + e * .018 + Vector((0, -.008, 0)))], .0010, P)
        f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n) for j in range(k)]; me = bpy.data.meshes.new('c'); me.from_pydata([q.p(*p) for p in v], [], f); o = bpy.data.objects.new('c', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT'); fin(o, 'c', C, q.g, 0)
    brazo([(0, .14, 0), (.004, .22, 0), (-.012, .30, .004), (-.055, .365, .012), (-.112, .36, .022), (-.128, .30, .028)], .046, .036); brazo([(.03, .22, 0), (.085, .235, .004), (.112, .20, .010), (.116, .15, .014)], .024, .018)
    q.caja(.012, .064, .098, .150, .062, .006, M('#fff3d4', .7), .002, (-8, 0, -3)); rotulado(q, d.get('nombre', 'PACO'), .012, .064, .1035, .046, M('#2a1a14', .7), giro=-3, inc=-8)

def bobina(q, d):
    """Carrete de cable que hace de mesa."""
    N = M('#b07a45', .6, 'maderaX'); q.cil(0, .03, 0, .30, .045, N); q.cil(0, .66, 0, .30, .045, N); q.cil(0, .34, 0, .13, .60, N); [q.tubo([(.145 * math.cos(b * math.pi / 8), .10 + i * .035 + b * .035 / 16, .145 * math.sin(b * math.pi / 8)) for b in range(17)], .017, M('#e0492f', .5)) for i in range(15)]; [q.cil(.22 * math.cos(b * math.pi / 3), .686, .22 * math.sin(b * math.pi / 3), .012, .010, ACERO()) for b in range(6)]
def calendario(q, d):
    """Calendario de pared con los días tachados y la fecha rodeada. Mira a +z."""
    P, T_, K = M('#fff6e0', .75), M('#e0492f', .6), M('#2b2320', .7); q.caja(0, 0, .006, .46, .60, .010, P, .003); q.caja(0, .245, .013, .46, .11, .006, T_, .002); [q.tubo([(x, .275, .012), (x, .315, .026), (x, .305, -.002)], .004, ACERO()) for x in (-.15, 0, .15)]; rotulado(q, d.get('titulo', 'FIN DE LA OBRA'), 0, .245, .0175, .042, P)
    rotulado(q, d.get('grande', '12 DÍAS'), 0, .115, .0125, .125, T_); n = d.get('tachados', 14)
    for i in range(28):
        x, y = -.189 + (i % 7) * .063, -.02 - (i // 7) * .068; q.caja(x, y, .0115, .056, .060, .002, M('#f4e3bd' if i < n else '#fffaf0', .8), 0)
        rotulado(q, str(i + 1), x, y, .0135, .026, K)
        if i < n: [q.tubo([(x - .020 * s, y - .021, .0150), (x + .001, y + .002, .0155), (x + .021 * s, y + .020, .0150)], .0022, T_) for s in (-1, 1)]
    i = n + 11; x, y = -.189 + (i % 7) * .063, -.02 - (i // 7) * .068; [q.tubo([(x + (.036 + .003 * v) * math.cos(b * math.pi / 12 + v), y + (.034 + .002 * v) * math.sin(b * math.pi / 12 + v), .016) for b in range(27)], .0026, T_) for v in (0, 1)]
def cartel(q, d):
    """Cartel de pared con texto. d: tam, color, tinta, lineas: [[texto, y, alto]]"""
    w, h = d['tam']; q.caja(0, 0, .008, w, h, .014, M(d.get('color', '#fff6e0'), .6), .004, (0, 0, d.get('gira', 0))); d.get('borde') and [q.caja(x, y, .016, a, b, .004, M(d['borde'], .6), .001) for x, y, a, b in ((0, h / 2 - .012, w - .02, .008), (0, -h / 2 + .012, w - .02, .008), (-w / 2 + .012, 0, .008, h - .02), (w / 2 - .012, 0, .008, h - .02))]
    for t, y, a, *c in d['lineas']: rotulado(q, t, 0, y, .0165, a, M(c[0] if c else d.get('tinta', '#2b2320'), .6), giro=d.get('gira', 0))
def calcetines(q, d):
    """Cuerda con calcetines desparejados. Va de (0,0,0) a "hasta"."""
    b = d['hasta']; n = d.get('n', 5); f = lambda t: tuple(b[i] * t - (d.get('cae', .10) * 4 * t * (1 - t) if i == 1 else 0) for i in range(3)); q.tubo([f(i / 10) for i in range(11)], .004, M('#efe2c4', .8)); CC = ['#e0492f', '#f0b52e', '#2f9c8a', '#d94f7c', '#5b7fd6', '#ef8a2c']
    for i in range(n):
        x, y, z = f((i + .7) / (n + .4)); m = M(CC[i % 6], .95, 'tejido'); w = M('#fbf4e4', .95, 'tejido'); s = 1 if i % 2 else -1; q.cil(x, y - .075, z, .026, .13, m, bis=.008); q.cil(x, y - .018, z, .028, .035, w, bis=.006); q.bola(x, y - .140, z, .030, m); o = q.bola(x + s * .032, y - .150, z, .027, m, (1.6, .9, 1)); q.bola(x + s * .065, y - .151, z, .024, w); [q.cil(x, y - .055 - .03 * j, z, .0268, .010, w, bis=0) for j in range(2) if i % 3 == 0]; q.caja(x, y + .004, z, .010, .036, .012, M('#c99a62', .6), .002)
def bombillas(q, d):
    """Guirnalda de luces de colores entre dos puntos."""
    b = d['hasta']; n = d.get('n', 9); f = lambda t: tuple(b[i] * t - (d.get('cae', .16) * 4 * t * (1 - t) if i == 1 else 0) for i in range(3)); q.tubo([f(i / 14) for i in range(15)], .005, M('#22252a', .7)); CC = ['#ffb040', '#ff6a3a', '#6dffa0', '#ffd66a']
    for i in range(n): x, y, z = f((i + .5) / n); q.cil(x, y - .016, z, .010, .024, M('#22252a', .6)); q.bola(x, y - .044, z, .019, M(CC[i % 4], .3, e=9, capa='sala'), (.85, 1.2, .85))
def lampara_taller(q, d):
    """Lámpara colgante de chapa. La bombilla está en y = 0."""
    q.tubo([(0, .16, 0), (.01, .4, 0), (0, d.get('cuelga', .6), 0)], .007, M('#22252a', .7)); q.cil(0, .075, 0, .17, .13, M(d.get('color', '#ef7d2a'), .35), r2=.05, bis=.004); q.cil(0, .155, 0, .035, .05, ACERO()); q.bola(0, .012, 0, .042, M('#ffd9a0', .3, e=22, capa='sala'))
NUEVAS += ('cabina_laton', 'botonera', 'seccion_edificio', 'cuarto_maquinas', 'motor_ascensor', 'puesto_vigilancia', 'cuadro_palanca', 'hamaca', 'torres_vasos', 'cactus_seco', 'bobina', 'calendario', 'cartel', 'calcetines', 'bombillas', 'lampara_taller')
