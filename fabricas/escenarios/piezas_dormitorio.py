# Piezas del dormitorio y la entrada de casa. Las ejecuta decorado.py.
def veta(e):
    """Madera con veta fina y manchas largas. e: escala en cada eje; el pequeño es la dirección de la veta."""
    def f(nt, b, c):
        x = mezcla(nt, ruido(nt, 3.2, 6., e), [q * .66 for q in c], [min(1, q * 1.28) for q in c]); une(nt, mezcla(nt, ruido(nt, 22., 3., e, .42, .60), [q * .58 for q in c], x), b.inputs['Base Color'])
    return f
TEX.update(vetaV=veta((7, 7, .55)), vetaX=veta((.55, 7, 7)), vetaP=veta((7, .55, 7)))
def hoja_puerta(q, d):
    """Hoja con marco y paneles hundidos. Origen: esquina de abajo a la izquierda, mira a +z. Con "giro_pomo" lleva manilla en vez de bola."""
    w, h, g = d['ancho'], d['alto'], d.get('grueso', .024); V_, X_ = ('suave', 'suave') if d.get('pintada') else ('vetaV', 'vetaX'); m, p = M(d.get('color', '#8a5a34'), .42, V_), M(d.get('panel', d.get('color', '#8a5a34')), .46, V_); b = d.get('marco', .085); lado = 1 if d.get('tirador', 'der') == 'der' else -1
    cortes = d.get('cortes', [0, .36, 1]); y = [b * .6 + (h - b * 1.2) * c for c in cortes]
    for x in (b / 2, w - b / 2): q.caja(x, h / 2, 0, b, h, g, m, .004)
    for k, v in enumerate(y): a = b * (1.2 if k in (0, len(y) - 1) else .9); q.caja(w / 2, min(h - a / 2, max(a / 2, v)), 0, w - 2 * b + .004, a, g, M(d.get('color', '#8a5a34'), .42, X_), .004)
    for a, c in zip(y, y[1:]): q.caja(w / 2, (a + c) / 2, -g * .22, w - 2 * b, c - a, g * .4, p, 0); q.caja(w / 2, (a + c) / 2, -g * .10, w - 2 * b - .07, c - a - b - .07, g * .62, p, .009)
    t = M(d.get('metal', '#b98a3a'), .3, m=1); x = w / 2 + lado * (w / 2 - b / 2); yt = d.get('alto_tirador', h * .47)
    if d.get('manilla'): q.caja(x, yt, g / 2 + .004, .04, .20, .008, t, .003); q.cil(x, yt + .03, g / 2 + .03, .010, .05, t, eje='z'); q.caja(x - lado * .055, yt + .03, g / 2 + .052, .125, .020, .014, t, .006); q.cil(x, yt - .055, g / 2 + .009, .007, .004, M('#120c08', .8), eje='z', bis=0)
    else: q.cil(x, yt, g / 2 + .012, .007, .024, t, eje='z'); q.bola(x, yt, g / 2 + .032, .017, t, (1, 1, .8))
def armario(q, d):
    """Cuerpo hueco, sin hojas (van aparte, sueltas). Origen: centro del frente, en el suelo; el fondo va hacia -z. Dentro, negro (grupo "hueco")."""
    w, h, f = d['ancho'], d['alto'], d['fondo']; m, x = M(d.get('color', '#8a5a34'), .42, 'vetaV'), M(d.get('color', '#8a5a34'), .42, 'vetaX'); z = -f / 2
    for s in (-1, 1): q.caja(s * (w / 2 + .012), h / 2, z - .002, .024, h, f, m, .003)
    q.caja(0, h + .010, z + .018, w + .10, .035, f + .07, x, .010); q.caja(0, h + .040, z + .024, w + .15, .028, f + .10, x, .012); q.caja(0, .035, z - .03, w, .07, f - .05, x, .004); q.caja(0, .078, z, w, .018, f, x, .003)
    a = q.g; q.g = 'hueco'; n = M('#050506', .98); q.caja(0, h / 2, -f + .006, w - .002, h - .01, .010, n, 0); [q.caja(s * (w / 2 - .006), h / 2, z, .010, h - .02, f - .02, n, 0) for s in (-1, 1)]; q.caja(0, .092, z - .01, w - .01, .008, f - .03, n, 0); q.caja(0, h - .016, z, w - .01, .010, f - .02, n, 0); q.g = a
def cama_base(q, d):
    """Somier de madera y cabecero acolchado. El colchón, la sábana y la manta los pone el motor. Origen: centro de la cabecera en el suelo; los pies, hacia -z."""
    w, L, h = d['ancho'], d['largo'], d.get('alto', .30); m, x = M(d.get('color', '#6b4a33'), .45, 'vetaV'), M(d.get('color', '#6b4a33'), .45, 'vetaX')
    for s in (-1, 1): q.caja(s * (w / 2 + .014), h - .08, -L / 2, .03, .17, L, M(d.get('color', '#6b4a33'), .45, 'vetaP'), .006)
    q.caja(0, h - .08, -L - .005, w + .06, .17, .03, x, .006); q.caja(0, h - .06, -L / 2, w, .03, L, x, 0); [q.caja(sx * (w / 2 - .04), h / 4, z, .06, h / 2, .06, m, .006) for sx in (-1, 1) for z in (-.1, -L + .06)]
    if not d.get('cabecero'): q.caja(0, h - .06, .005, w + .06, .21, .03, x, .006); return
    t = M(d.get('tela', '#3f5068'), .9, 'tejido'); n = 4; u = (w + .08) / n; q.caja(0, .58, .035, w + .10, 1.0, .035, x, .008); [q.caja(-(w + .08) / 2 + (i + .5) * u, y, .008, u - .004, .30, .05, t, .024) for i in range(n) for y in (.62, .92)]
def mesilla(q, d):
    """Mesilla con un cajón y un hueco. Origen: centro, en el suelo; mira hacia +z."""
    w, h, p = d.get('ancho', .44), d.get('alto', .56), d.get('fondo', .36); m, x = M(d.get('color', '#9a6a40'), .4, 'vetaV'), M(d.get('color', '#9a6a40'), .38, 'vetaX'); q.caja(0, h - .012, 0, w + .02, .024, p + .02, x, .007); [q.caja(s * (w / 2 - .011), h / 2, 0, .022, h - .03, p, m, .004) for s in (-1, 1)]; q.caja(0, h * .52, 0, w - .04, .018, p - .01, x, .003); q.caja(0, .09, 0, w - .04, .018, p - .01, x, .003); q.caja(0, h / 2, -p / 2 + .008, w - .03, h - .05, .012, m, 0)
    q.caja(0, h * .75, p / 2 - .004, w - .052, h * .38, .020, x, .005); q.bola(0, h * .75, p / 2 + .02, .014, M('#b98a3a', .3, m=1))
    for i, (c, a) in enumerate((('#7d3b34', .03), ('#d9cdb4', .022), ('#2f5566', .034))): q.caja(.01 * (i - 1), .10 + .018 + i * .03, .02, .24 - .02 * i, .026, .17, M(c, .7), .003, (0, 6 * i - 5, 0))
def lampara_mesa(q, d):
    c = M(d.get('pie', '#c9b79a'), .35); q.cil(0, .008, 0, .062, .016, M('#8a6a3a', .35, m=1)); q.bola(0, .075, 0, .058, c, (1, 1.15, 1)); q.cil(0, .15, 0, .010, .06, M('#8a6a3a', .35, m=1)); q.cil(0, .245, 0, .125, .17, M(d.get('pantalla', '#d8c7a4'), .9, 'suave'), r2=.085, bis=.003); q.tubo([(.05, .012, -.05), (.10, .004, -.10), (.13, -.02, -.17), (.13, -.30, -.19)], .003, M('#26221e', .6))
def vaso(q, d):
    """Vaso con agua: sin transparencia, se imita con tonos claros y un borde que brilla."""
    v, a = M('#b9cfdb', .06), M('#8fb0c4', .05); q.cil(0, .004, 0, .029, .008, v); q.cil(0, .034, 0, .0285, .060, a, r2=.031); q.cil(0, .0645, 0, .0312, .002, M('#dcecf5', .03), bis=0)
    for y in (.1085,): q.tubo([(.034 * math.cos(t), y, .034 * math.sin(t)) for t in [i * math.pi / 8 for i in range(17)]], .0013, M('#e6f2fa', .05))
    for i in range(10): t = i * math.pi / 5 + .2; q.tubo([(.031 * math.cos(t), .066, .031 * math.sin(t)), (.034 * math.cos(t), .108, .034 * math.sin(t))], .0006, M('#cfe2ee', .05))
def persiana(q, d):
    """Lamas con rendijas. Origen: centro del hueco; las lamas van a lo largo de x y miran a +z. alto, ancho, paso y hueco (rendija)."""
    w, h, p, r = d['ancho'], d['alto'], d.get('paso', .075), d.get('hueco', .018); n = int(round(h / p)); m = M(d.get('color', '#b9b2a4'), .5)
    for i in range(n): q.caja(0, -h / 2 + (i + .5) * p, 0, w, p - r, .014, m, .004)
    for x in (-w / 2, w / 2): q.caja(x, 0, 0, .03, h, .03, m, .003)
def silla_ropa(q, d):
    silla(q, d); t = [M('#56616f', .9, 'tejido'), M('#8c4a3c', .9, 'tejido')]
    hoja(q, 26, 26, lambda u, v: ((u - .5) * .44, .93 - .52 * abs(v - .42) * 1.5 + .012 * math.sin(u * 19 + v * 5), -.195 + (.035 if v > .42 else -.035) * min(1, abs(v - .42) * 9) + .010 * math.sin(u * 25)), t[0], .006)
    hoja(q, 26, 26, lambda u, v: ((u - .5) * .40 + .02 * math.sin(v * 9), .482 + .035 * abs(math.sin(u * 7 + v * 4)) * (1 - abs(2 * v - 1) ** 3), (v - .5) * .36 + .02 * math.sin(u * 8)), t[1], .006)
def radiador(q, d):
    m = M('#e4e0d6', .35); n = d.get('n', 11); [q.caja((i - (n - 1) / 2) * .06, .36, 0, .05, .56, .07, m, .018) for i in range(n)]; [q.cil(0, y, 0, .016, n * .06, m, eje='x') for y in (.13, .59)]
def poster(q, d):
    """Lámina sin marco: montañas de papel recortado."""
    w, h = d.get('ancho', .5), d.get('alto', .7); q.caja(0, 0, .002, w, h, .004, M('#e9dfc8', .8), 0); c = d.get('colores', ['#d98a4a', '#7a4a52', '#3c4f6b', '#22304a']); q.cil(w * .12, h * .18, .0048, w * .14, .002, M('#f2c14e', .8), eje='z', bis=0)
    for i, k in enumerate(c): hoja(q, 30, 1, lambda u, v, i=i: ((u - .5) * (w - .04), -h / 2 + .02 + v * (h * (.58 - .13 * i) + h * .07 * math.sin(u * (7 + 3 * i) + i * 2) + h * .03 * math.sin(u * 23 + i)), .006 + .0015 * i), M(k, .8), .001)
def zapatillas(q, d):
    """Un par de zapatillas de deporte, juntas. Miran a +z."""
    t, s, k = M(d.get('color', '#c8d0d6'), .8, 'tejido'), M('#f1eee6', .5), M(d.get('detalle', '#3a5f8a'), .7)
    for x, gi in ((-.062, 4), (.062, -7)):
        c, n = math.cos(R(gi)), math.sin(R(gi)); P = lambda a, y, z: (x + a * c + z * n, y, -a * n + z * c)
        hoja(q, 28, 14, lambda u, v: P(.045 * math.sin(u * 2 * math.pi) * (1 - .10 * math.cos(u * 2 * math.pi)) * (1 - .45 * v ** 1.6), .026 + .085 * v ** .8 * (1 - .52 * max(0, math.cos(u * 2 * math.pi)) ** .8 * v), .135 * math.cos(u * 2 * math.pi) * (1 - .42 * v) - .038 * v), t, .007)
        hoja(q, 28, 2, lambda u, v: P(.050 * math.sin(u * 2 * math.pi) * (1 - .10 * math.cos(u * 2 * math.pi)), .002 + .028 * v, .142 * math.cos(u * 2 * math.pi)), s, .010); q.bola(*P(0, .030, .088), .046, t, (.88, .75, .98)); q.bola(*P(0, .018, 0), .05, M('#22262c', .9), (.72, .2, 2.0)); q.bola(*P(0, .065, .022), .030, t, (.9, .8, 1.7)); q.bola(*P(0, .07, -.105), .034, k, (.85, 1.1, .5))
        for i in range(5): z = .065 - i * .020; y = .068 + i * .0085; q.tubo([P(-.026, y, z), P(0, y + .010, z + .004), P(.026, y, z)], .0032, s)
def llaves(q, d):
    """Manojo con aro y llavero."""
    m, l = M('#c9ced2', .22, m=1), M('#d0a24a', .25, m=1); q.tubo([(.018 * math.cos(t), .004, .018 * math.sin(t)) for t in [i * math.pi / 8 for i in range(17)]], .0014, m)
    for g, k, L in ((20, m, .050), (62, l, .046), (-28, m, .044)):
        c, n = math.cos(R(g)), math.sin(R(g)); P = lambda a, z: (a * c + z * n, .005, -a * n + z * c); q.cil(*P(0, .030), .012, .0025, k, bis=.0006); q.caja(*P(0, .030 + .012 + L / 2), .007, .0022, L, k, .0005, (0, g, 0)); [q.caja(*P(.0055, .030 + .012 + L * f), .006, .0022, .005, k, .0004, (0, g, 0)) for f in (.55, .72, .90)]
    q.cil(-.045, .004, -.012, .017, .005, M(d.get('llavero', '#c0392f'), .4))
def cajonera(q, d):
    """Mueble de entrada con el cajón de arriba abierto. Origen: centro en el suelo; mira a +z. abre: cuánto sale el cajón."""
    w, h, p, a = d.get('ancho', .8), d.get('alto', .86), d.get('fondo', .36), d.get('abre', .2); m, x, t = M(d.get('color', '#6f4a2e'), .4, 'vetaV'), M(d.get('color', '#6f4a2e'), .38, 'vetaX'), M('#b98a3a', .3, m=1); c = M('#4a3322', .6, 'vetaX'); q.caja(0, h - .014, 0, w + .03, .028, p + .03, x, .008); [q.caja(s * (w / 2 - .012), h / 2, 0, .024, h - .03, p, m, .004) for s in (-1, 1)]; q.caja(0, h / 2, -p / 2 + .008, w - .03, h - .05, .014, m, 0); q.caja(0, .06, 0, w - .03, .02, p, x, .003)
    y0 = h - .03 - .16
    for y, z in ((y0 + .08, a), (y0 - .10, 0), (y0 - .28, 0), (y0 - .46, 0)): q.caja(0, y, p / 2 - .002 + z, w - .055, .150 if y > y0 else .165, .022, x, .006); q.caja(0, y, p / 2 + .016 + z, .10, .012, .012, t, .004)
    q.caja(0, y0 - .008, 0, w - .05, .010, p - .02, c, 0); q.caja(0, y0 + .012, a, w - .08, .010, p - .03, c, 0); [q.caja(s * (w / 2 - .045), y0 + .07, a, .012, .12, p - .03, c, .002) for s in (-1, 1)]; q.caja(0, y0 + .07, a - p / 2 + .03, w - .08, .12, .012, c, .002)
    o = q.p(0, 0, 0); q2 = Pz({'pos': [q.o[0] + 0, q.o[1] + y0 + .018, q.o[2]], 'giro': math.degrees(q.a)}, q.g); z0 = a + p / 2
    def mueve(dx, dz, g): P = q.p(dx, y0 + .018, dz); return Pz({'pos': [P[0], P[2], -P[1]], 'giro': math.degrees(q.a) + g}, q.g)
    llaves(mueve(.03, z0 - .13, 35), d); u = mueve(-.20, z0 - .14, -12); u.caja(0, .004, 0, .13, .006, .08, M('#efe7d2', .8), .001); u.caja(.02, .008, .01, .12, .004, .075, M('#d8dfe6', .8), .001, (0, 14, 0)); u = mueve(.24, z0 - .12, 20); u.cil(0, .012, 0, .020, .024, M('#2f3438', .5)); u.caja(-.01, .010, -.06, .035, .018, .075, M('#8c3b32', .6), .004); u = mueve(-.06, z0 - .16, 70); u.cil(0, .006, 0, .004, .14, M('#3f6ea0', .4), eje='x')
def felpudo(q, d): a = q.g; q.g = 'suelo'; q.caja(0, .007, 0, d.get('ancho', .7), .014, d.get('largo', .42), M('#7a5c3c', .98, 'tela'), .004); q.caja(0, .009, 0, d.get('ancho', .7) - .07, .014, d.get('largo', .42) - .07, M('#5d4630', .98, 'tela'), .003); q.g = a
def perchero(q, d):
    m = M('#5b3a26', .45, 'vetaX'); q.caja(0, 0, .012, .62, .09, .022, m, .006); [(q.cil(x, -.01, .05, .008, .06, M('#b98a3a', .3, m=1), eje='z'), q.bola(x, -.01, .082, .014, M('#b98a3a', .3, m=1))) for x in (-.22, 0, .22)]
    hoja(q, 30, 24, lambda u, v: ((u - .5) * (.20 + .24 * v) - .22 * 0 + .22, -.02 - .78 * v, .075 + .045 * math.sin(u * math.pi) * (.5 + v) + .012 * math.sin(u * 22) * v), M('#2f4258', .95, 'tejido'), .012)
def cable(q, d):
    """Cable fino por los puntos que se digan, con su clavija al principio."""
    m = M(d.get('color', '#d9dce0'), .5); q.tubo([tuple(x) for x in d['por']], d.get('grueso', .0021), m); a, b = d['por'][0], d['por'][1]; q.cil((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, .0042, .022, m, eje='x')
NUEVAS += ('cable', 'hoja_puerta', 'armario', 'cama_base', 'mesilla', 'lampara_mesa', 'vaso', 'persiana', 'silla_ropa', 'radiador', 'poster', 'zapatillas', 'llaves', 'cajonera', 'felpudo', 'perchero')
