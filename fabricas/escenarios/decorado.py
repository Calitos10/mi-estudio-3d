"""Monta un decorado a partir de una lista de piezas, sin escribir código para cada sitio.
Uso: python decorado.py decorados/cocina.json --hornear carpeta [--tam .72] [--muestras 10]  |  --vista imagen.png
Medidas del .json en metros, como en los guiones: x derecha, y arriba, z hacia la cámara. "giro" en grados."""
import os, json; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'taller.py')).read())
D = json.load(open(A[1])); HOR = op('--hornear', ''); MATS = {}; BR = {}; PIEZAS = {}; LUC = {}
def col(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294 for i in (1, 3, 5))
def suave(nt, b, c): une(nt, mezcla(nt, ruido(nt, 1.6, 4.), [x * .93 for x in c], [min(1, x * 1.05) for x in c]), b.inputs['Base Color'])
TEX = {'liso': None, 'suave': suave, 'pintura': pintura, 'tela': fibra, 'madera': madera((1, 9, 9)), 'maderaX': madera((9, 1, 9)), 'maderaZ': madera((9, 9, 1)), 'hormigon': hormigon, 'cepillado': cepillado}
def M(h, r=.6, tex='liso', m=0, e=0, capa=None):
    k = (h, r, tex, m, e, capa)
    if k not in MATS:
        MATS[k] = mat(f'm{len(MATS)}', col(h), r, m, e, TEX[tex])
        if e: BR.setdefault(capa or D['capas'][0], []).append(MATS[k])
    return MATS[k]
class Pz:
    """Sistema de coordenadas de una pieza: posición y giro propios."""
    def __init__(s, d, g): s.o = d.get('pos', [0, 0, 0]); s.a = R(d.get('giro', 0)); s.g = g; s.e = d.get('escala', 1)
    def p(s, x, y, z): x, y, z = x * s.e, y * s.e, z * s.e; c, n = math.cos(s.a), math.sin(s.a); return (s.o[0] + x * c + z * n, -(s.o[2] - x * n + z * c), s.o[1] + y)
    def caja(s, x, y, z, w, h, d, m, bis=.006, inc=(0, 0, 0)): return caja('p', s.p(x, y, z), (w * s.e, d * s.e, h * s.e), m, s.g, bis * s.e, (R(inc[0]), R(inc[2]), s.a + R(inc[1])))
    def cil(s, x, y, z, r, h, m, r2=None, eje='y', bis=None): return cil('p', s.p(x, y, z), r * s.e, h * s.e, m, s.g, {'y': (0, 0, s.a), 'x': (0, R(90), s.a), 'z': (R(90), 0, s.a)}[eje], bis, None if r2 is None else r2 * s.e)
    def bola(s, x, y, z, r, m, k=(1, 1, 1)): o = bola('p', s.p(x, y, z), r * s.e, m, s.g, (k[0], k[2], k[1])); o.rotation_euler[2] = s.a; return o
    def tubo(s, pts, r, m): return tubo('p', [s.p(*q) for q in pts], r * s.e, m, s.g)
    def luz(s, x, y, z, e, c, capa, hacia=None, tam=.12, t='POINT'): l = luz(t, 'l', s.p(x, y, z), e, col(c), s.p(*hacia) if hacia else None, **({'size': tam} if t == 'AREA' else {'shadow_soft_size': tam})); LUC.setdefault(capa, []).append(l); return l
    def texto(s, t, x, y, z, alto, m, inc=0): return letrero('p', t, s.p(x, y, z), alto * s.e, m, s.g, (math.pi / 2 + R(inc), 0, s.a), .0012)
rnd = random.random

def habitacion(q, d):
    """Suelo, techo y cuatro paredes con huecos. d: x0 x1 z0 z1 alto; huecos: [{pared: 'fondo|izq|der|delante', de, a, y0, y1, tipo}]"""
    x0, x1, z0, z1, H = d['x0'], d['x1'], d['z0'], d['z1'], d['alto']; W = M(d.get('pared', '#e8dcc4'), .85, 'suave'); Z = M(d.get('zocalo', '#f4efe4'), .5); G = .12
    a = q.g; q.g = d.get('grupo_techo', a)   # aparte, para poder quitarlo en un plano cenital
    if d.get('techo', True): q.caja((x0 + x1) / 2, H + .05, (z0 + z1) / 2, x1 - x0 + .24, .1, z1 - z0 + .24, M(d.get('color_techo', '#f3eee2'), .9, 'suave'), 0)
    q.g = a; q.g = 'suelo' if d.get('principal', True) else a; s = d.get('suelo', {}); c = [M(k, s.get('brillo', .35), s.get('tex', 'pintura')) for k in s.get('colores', ['#d9c7a5', '#c2ab84'])]
    q.caja((x0 + x1) / 2, -.035, (z0 + z1) / 2, x1 - x0, .02, z1 - z0, M('#2a1a10', .9), 0)   # base oscura: por las juntas no se ve el vacío
    if s.get('tipo') == 'tablas':
        n = round((x1 - x0) / .14); u = (x1 - x0) / n
        for i in range(n):
            z = z0 - rnd()
            while z < z1: L = .9 + rnd() * .7; a0, a1 = max(z, z0), min(z + L, z1); a1 > a0 and q.caja(x0 + (i + .5) * u, -.01, (a0 + a1) / 2, u - .002, .02, a1 - a0 - .002, random.choice(c), .0015); z += L
    else:
        t = s.get('lado', .4); nx, nz = round((x1 - x0) / t), round((z1 - z0) / t); u, w = (x1 - x0) / nx, (z1 - z0) / nz
        for i in range(nx):
            for j in range(nz): q.caja(x0 + (i + .5) * u, -.01, z0 + (j + .5) * w, u - .003, .02, w - .003, c[(i + j) % len(c)], .0015)
    q.g = a
    for n, L0, L1, fijo, s_ in (('fondo', x0, x1, z0, -1), ('delante', x0, x1, z1, 1), ('izq', z0, z1, x0, -1), ('der', z0, z1, x1, 1)):
        if n in d.get('sin', []): continue
        f = fijo + s_ * G / 2; hor = n in ('fondo', 'delante'); P = lambda u0, u1, y0, y1, m, gr=G, sal=0, bis=0: u1 - u0 > .001 and y1 - y0 > .001 and q.caja(*(((u0 + u1) / 2, (y0 + y1) / 2, f - s_ * sal, u1 - u0, y1 - y0, gr) if hor else (f - s_ * sal, (y0 + y1) / 2, (u0 + u1) / 2, gr, y1 - y0, u1 - u0)), m, bis)
        u = L0; A_ = M(d.get('azulejo', '#7fb8ad'), .18)
        for h in sorted((h for h in d.get('huecos', []) if h['pared'] == n), key=lambda h: h['de']) + [None]:
            P(u, h['de'] if h else L1, 0, H, W); P(u, h['de'] if h else L1, 0, .09, Z, .02, G / 2 + .01, .004)
            if not h: break
            y0, y1 = h.get('y0', 0), h['y1']; P(h['de'], h['a'], 0, y0, W); P(h['de'], h['a'], y1, H, W); K = M(d.get('carpinteria', '#fbf7ee'), .4); e = .06
            for a0, a1, b0, b1, z_ in ((h['de'] - .02, h['de'] + e, y0 - .02 * (y0 > 0), y1 + .02, .05), (h['a'] - e, h['a'] + .02, y0 - .02 * (y0 > 0), y1 + .02, .05), (h['de'], h['a'], y1 - e, y1 + .015, .04)) + (((h['de'], h['a'], y0 - .015, y0 + e, .04),) if y0 else ()): P(a0, a1, b0, b1, K, G + z_, 0, .006)
            if h.get('tipo') == 'ventana':
                m = (h['de'] + h['a']) / 2; P(m - .025, m + .025, y0, y1, K, .05, 0, .005); P(h['de'], h['a'], y0 + (y1 - y0) * .62, y0 + (y1 - y0) * .62 + .035, K, .045, 0, .005); P(h['de'] - .08, h['a'] + .08, y0 - .045, y0 - .015, K, .26, .06, .008)
            u = h['a']

def encimera(q, d):
    """Muebles bajos con puertas; largo en x, mira hacia +z. fregadero: x."""
    L = d['largo']; C = M(d.get('color', '#5f9c90'), .45, 'pintura'); T_ = M(d.get('tapa', '#c99a62'), .35, 'maderaX'); t = M('#d9a441', .3, m=1); q.caja(0, .05, -.03, L - .02, .1, .50, M('#3a4644', .7)); q.caja(0, .48, -.02, L, .76, .54, C, .004); q.caja(0, .885, 0, L + .03, .045, .64, T_, .008); n = max(1, round(L / .5)); w = L / n
    for i in range(n): x = -L / 2 + (i + .5) * w; q.caja(x, .43, .262, w - .02, .60, .022, C, .008); q.caja(x, .795, .262, w - .02, .10, .022, C, .008); q.cil(x + (w / 2 - .06) * (1 if i % 2 else -1), .62, .29, .008, .11, t); q.cil(x, .795, .29, .008, .11, t, eje='x')
    if 'fregadero' in d: x = d['fregadero']; A_ = M('#c9ced0', .22, m=1); q.caja(x, .905, .0, .52, .012, .40, A_, .004); q.caja(x, .912, .0, .44, .004, .32, M('#6f7678', .3, m=1), .001); q.tubo([(x, .90, -.22), (x, 1.12, -.22), (x, 1.17, -.13), (x, 1.08, -.06)], .013, A_)
def nevera(q, d):
    C = M(d.get('color', '#f0b95a'), .22); q.caja(0, .92, 0, .68, 1.78, .64, C, .05); q.caja(0, .63, .335, .66, 1.14, .05, C, .035); q.caja(0, 1.52, .335, .66, .58, .05, C, .035); m = M('#dfe3e4', .2, m=1); [q.cil(-.26, y, .385, .011, h, m) for y, h in ((1.02, .24), (1.38, .18))]
    for i in range(7): q.caja(-.05 + rnd() * .3, .8 + rnd() * .85, .364, .07 + .05 * rnd(), .07 + .05 * rnd(), .003, M(random.choice(['#ffffff', '#f6e27a', '#ef8f7d', '#8fc7e8', '#b8e0a0']), .7), 0, (0, 0, rnd() * 24 - 12))
def mesa_redonda(q, d):
    r, h = d.get('radio', .55), d.get('alto', .75); q.cil(0, h - .018, 0, r, .036, M(d.get('color', '#f7f1e3'), .25, 'suave'), bis=.012); q.cil(0, h / 2, 0, .04, h - .05, M(d.get('pie', '#c05a3e'), .4)); q.cil(0, .035, 0, .25, .03, M(d.get('pie', '#c05a3e'), .4), r2=.10)
def silla(q, d):
    m, s = M(d.get('madera', '#b87a45'), .45, 'maderaZ'), d.get('asiento', .47); q.caja(0, s - .02, 0, .42, .035, .42, M(d.get('color', '#e0694b'), .7, 'tela'), .015)
    for x in (-.18, .18): q.cil(x, s / 2 - .02, .17, .016, s - .03, m); q.cil(x, .46, -.19, .017, .92, m)
    for y in (.62, .74, .86): q.caja(0, y, -.195, .37, .055, .022, m, .008)
    for z in (-.18, .17): q.cil(0, .2, z, .010, .36, m, eje='x')
def estante(q, d):
    """Balda de pared con cacharros. largo en x."""
    L = d['largo']; q.caja(0, 0, 0, L, .035, .24, M(d.get('madera', '#b87a45'), .45, 'maderaX'), .006); [q.caja(x, -.07, -.03, .025, .12, .16, M('#3c4a4a', .5), .004) for x in (-L * .38, L * .38)]; x = -L / 2 + .08
    while x < L / 2 - .06:
        c = random.choice(d.get('colores', ['#e0694b', '#f0b95a', '#5f9c90', '#f7f1e3', '#41708c', '#8fc7a0'])); k = rnd()
        if k < .4: h = .10 + .09 * rnd(); q.cil(x, .018 + h / 2, 0, .045, h, M(c, .3), r2=.05); q.cil(x, .025 + h, 0, .052, .016, M('#b87a45', .5)); x += .13
        elif k < .7: n = random.randint(2, 4); [q.cil(x + .02, .026 + .017 * i, 0, .075, .012, M(c, .22), r2=.085) for i in range(n)]; x += .20
        else:
            for i in range(random.randint(3, 5)): w = .022 + .02 * rnd(); h = .17 + .06 * rnd(); q.caja(x, .018 + h / 2, 0, w, h, .15, M(random.choice(['#e0694b', '#f0b95a', '#5f9c90', '#41708c', '#a9508a']), .7), .002); x += w + .002
            x += .07
def lampara_colgante(q, d):
    h = d['alto']; m = M(d.get('color', '#e0694b'), .35); y = d.get('techo', 2.6); q.cil(0, (h + y) / 2, 0, .005, y - h, M('#30302e', .5)); q.cil(0, h, 0, .20, .17, m, r2=.05, bis=.004); q.bola(0, h - .06, 0, .055, M(d.get('luz_color', '#ffd9a0'), .4, e=9, capa=d.get('capa', 'lampara'))); q.luz(0, h - .12, 0, d.get('fuerza', 14), d.get('luz_color', '#ffc27a'), d.get('capa', 'lampara'), tam=.10)
def cuadro(q, d):
    w, h = d.get('ancho', .5), d.get('alto', .65); q.caja(0, 0, 0, w + .06, h + .06, .03, M(d.get('marco', '#b87a45'), .4, 'maderaZ'), .006); q.caja(0, 0, .014, w, h, .008, M(d.get('fondo', '#f6e9cf'), .8), 0); c = d.get('colores', ['#e0694b', '#f0b95a', '#41708c'])
    for i in range(3): r = w * (.30 - .07 * i); q.cil((i - 1) * w * .17, (1 - i) * h * .17, .020 + i * .002, r, .002, M(c[i % len(c)], .8), eje='z', bis=0)
def reloj(q, d):
    if 'hora' in d:
        h, mi = d['hora']; k = M('#30302e', .5); q.cil(0, 0, 0, .17, .04, M(d.get('color', '#30302e'), .35), eje='z'); q.cil(0, 0, .018, .145, .012, M('#fffaf0', .5), eje='z', bis=0); [q.caja(.12 * math.sin(i * math.pi / 6), .12 * math.cos(i * math.pi / 6), .027, .010, .010, .003, k, 0) for i in range(12)]
        for g, L, w, z in ((h * 30 + mi / 2, .075, .012, .029), (mi * 6, .115, .008, .031)): v = (math.sin(R(g)), math.cos(R(g))); q.tubo([(-v[0] * .015, -v[1] * .015, z), (v[0] * L, v[1] * L, z)], w / 2, k)
        return
    q.cil(0, 0, 0, .17, .04, M('#e0694b', .35), eje='z'); q.cil(0, 0, .018, .145, .012, M('#fffaf0', .5), eje='z', bis=0); [q.caja(.12 * math.sin(i * math.pi / 6), .12 * math.cos(i * math.pi / 6), .027, .010, .010, .003, M('#30302e', .5), 0) for i in range(12)]; q.caja(.022, .030, .029, .010, .085, .003, M('#30302e', .5), 0, (0, 0, 40)); q.caja(-.045, .015, .031, .008, .115, .003, M('#30302e', .5), 0, (0, 0, -72))
def planta(q, d):
    h = d.get('alto', .5); q.cil(0, .07 * h / .5, 0, .055 * h / .5, .14 * h / .5, M(d.get('color', '#c9683f'), .7), r2=.075 * h / .5)
    for i in range(int(d.get('hojas', 16))): a, inc = i * 2.4, .15 + .85 * rnd(); L = h * (.45 + .45 * rnd()); v = Vector((math.cos(a) * math.sin(inc), math.sin(a) * math.sin(inc), math.cos(inc))); b = Vector(q.p(0, .13 * h / .5, 0)); o = bola('p', b + v * L * .52, .5, M(random.choice(['#3f8f4f', '#2f7a45', '#66a85a']), .5), q.g, (.12 * h, .010, L)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = v.to_track_quat('Z', 'Y')
def taza(q, d): q.cil(0, .045, 0, .036, .09, M(d.get('color', '#41708c'), .2), r2=.042); q.cil(0, .0895, 0, .0375, .003, M('#3a1d0e', .8), bis=0); q.tubo([(.0405 * math.cos(i * math.pi / 16), .0905, .0405 * math.sin(i * math.pi / 16)) for i in range(33)], .0026, M(d.get('color', '#41708c'), .2)); q.tubo([(.036, .07, 0), (.068, .065, 0), (.068, .03, 0), (.036, .022, 0)], .006, M(d.get('color', '#41708c'), .2))
def plato(q, d): m = M(d.get('color', '#8fc7e8'), .15); q.cil(0, .006, 0, .075, .010, m, r2=.125, bis=.002); q.cil(0, .012, 0, .118, .004, M('#ffffff', .15), r2=.128, bis=.001)
def cafetera(q, d): m = M('#c9ced0', .25, m=1); k = M('#2b2b2b', .4); q.cil(0, .05, 0, .06, .10, m, r2=.045); q.cil(0, .14, 0, .042, .09, m, r2=.06); q.cil(0, .195, 0, .058, .02, m, r2=.01); q.bola(0, .215, 0, .012, k); q.tubo([(.05, .18, 0), (.10, .17, 0), (.095, .09, 0)], .009, k)
def frutero(q, d): q.cil(0, .035, 0, .06, .07, M('#f7f1e3', .3), r2=.15); [q.bola(.075 * math.cos(i * 1.3), .085 + .02 * (i % 2), .075 * math.sin(i * 1.3), .042, M(c, .4)) for i, c in enumerate(('#e5602f', '#f0b23a', '#d8412f', '#f0b23a', '#8fb53a'))]
def caja_rosa(q, d): m = M('#f09ab0', .7); q.caja(0, .012, 0, .30, .02, .24, m, .002); [q.caja(x, .04, z, w, .07, p, m, .002) for x, z, w, p in ((-.148, 0, .005, .24), (.148, 0, .005, .24), (0, .118, .30, .005), (0, -.118, .30, .005))]; q.caja(0, .165, -.165, .30, .005, .24, m, .002, (68, 0, 0))
def sofa(q, d):
    m = M(d.get('color', '#41708c'), .9, 'tela'); L = d.get('largo', 1.7); q.caja(0, .24, 0, L, .30, .8, m, .05); q.caja(0, .58, -.32, L, .55, .22, m, .08); [q.caja(x, .42, 0, .2, .42, .82, m, .07) for x in (-L / 2, L / 2)]; [q.caja(x, .60, -.12, .42, .40, .14, M(c, .9, 'tela'), .06, (-14, 0, 8)) for x, c in ((-.4, '#f0b95a'), (.45, '#e0694b'))]
def alfombra(q, d): a = q.g; q.g = 'suelo'; q.cil(0, .004, 0, d.get('radio', 1.0), .008, M(d.get('color', '#e8a48f'), .95, 'tela'), bis=0); q.cil(0, .006, 0, d.get('radio', 1.0) * .82, .008, M(d.get('color2', '#f4e3c8'), .95, 'tela'), bis=0); q.g = a
def lampara_pie(q, d): q.cil(0, .015, 0, .14, .03, M('#d9a441', .3, m=1)); q.cil(0, .75, 0, .012, 1.46, M('#d9a441', .3, m=1)); q.cil(0, 1.55, 0, .21, .28, M('#fff1d6', .8), r2=.14, bis=.003)
def donut(q, d):
    def t(y, r, r2, k, m):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r2, major_segments=64, minor_segments=24, location=q.p(0, y, 0)); o = bpy.context.object; o.scale = (1, 1, k); return fin(o, 'p', m, q.g, 0)
    t(.028, .040, .027, .92, M('#d39a52', .6, 'pintura')); o = t(.035, .040, .0275, .86, M(d.get('color', '#f26d9b'), .16))
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        if v.co.z < -.004 + .005 * math.sin(a * 7) + .003 * math.sin(a * 11): v.co.z = -.004 + .005 * math.sin(a * 7); v.co.x *= .985; v.co.y *= .985
    for i in range(46): a, r = rnd() * 6.28, .040 + (rnd() - .5) * .034; z = .035 + .0275 * .86 * math.sqrt(max(0, 1 - ((r - .040) / .0275) ** 2)); caja('p', q.p(r * math.cos(a), z, r * math.sin(a)), (.0085, .0024, .0024), M(random.choice(['#ffffff', '#ffd23a', '#4db6e8', '#7ad06a', '#ff8a3c']), .4), q.g, .0008, (0, 0, rnd() * 3.1))
def migas(q, d):
    for i in range(60): a, r = rnd() * 6.28, .09 * rnd(); q.bola(r * math.cos(a), .0145, r * math.sin(a), .0012 + .0034 * rnd() ** 2, M(random.choice(['#d39a52', '#c4853d', '#d39a52', '#f26d9b', '#ffd23a', '#4db6e8']), .7), (1.2, .7, .9))
    q.bola(-.03, .014, .03, .016, M('#f26d9b', .16), (1.5, .16, .8)); q.bola(.035, .014, -.012, .010, M('#f26d9b', .16), (1.2, .2, 1))
def paloma(q, d):
    g, k = M('#8d99a6', .7, 'pintura'), M('#5d6b78', .6); q.bola(0, .10, 0, .085, g, (.85, .85, 1.35)); q.bola(0, .15, .085, .05, M('#5f8f86', .35), (.9, 1.3, .9)); q.bola(0, .222, .105, .042, k); q.cil(0, .218, .155, .009, .035, M('#e0a03a', .5), r2=.002, eje='z'); q.caja(0, .10, -.14, .07, .015, .13, k, .006, (-14, 0, 0))
    for s in (-1, 1): q.bola(s * .036, .232, .122, .012, M('#ffb52e', .1)); q.bola(s * .044, .233, .126, .0065, M('#0a0a0a', .05)); q.bola(s * .062, .11, -.02, .06, k, (.35, .75, 1.5)); q.cil(s * .03, .02, .01, .005, .05, M('#e0694b', .5))
    c = M(d.get('sombrero', '#c0392b'), .6, 'tela'); q.cil(0, .262, .10, .062, .007, c); q.cil(0, .292, .10, .036, .055, c, r2=.032); q.cil(0, .274, .10, .0372, .014, M('#f6e27a', .6), bis=0)
def exterior(q, d):
    """Cielo, árboles y casas al otro lado de una ventana, mirando hacia +z."""
    N = d.get('noche', 1); L = d.get('ancho', 9); q.caja(0, 2, -4, L * 1.6, 9, .02, M(d.get('cielo', '#8fd0f5'), .9, e=d.get('brillo', 1.6)), 0)
    for i in range(5): x = -L * .45 + i * L * .22 + rnd() * .4; h = 1.6 + 1.5 * rnd(); q.caja(x, h / 2 - .8, -3.2, 1.3, h + .8, .6, M(random.choice(['#f3c9a0', '#f7e3b5', '#e8a48f', '#cfe0d8']), .9, 'pintura', e=.5 * N), .01); q.cil(x, h - .2, -3.2, .95, .5, M('#c9683f', .8, e=.35 * N), r2=.02, bis=0); [q.caja(x + a, h * .35 + b, -2.89, .2, .3, .02, M('#5f86a0', .3), 0) for a in (-.3, .3) for b in (0, .6)]
    for i in range(7): x = -L * .42 + i * L * .14 + rnd() * .3; q.cil(x, -.1, -1.9, .05, 1.2, M('#7a5230', .8)); [q.bola(x + (rnd() - .5) * .5, .75 + (rnd() - .3) * .5, -1.9 + (rnd() - .5) * .4, .32 + .12 * rnd(), M(random.choice(['#5fa84f', '#79bb5a', '#4a9450']), .9, 'pintura', e=.25 * N)) for _ in range(5)]
def barra(q, d):
    """Barra de bar a lo largo de z, con listones en las dos caras y reposapiés en la izquierda."""
    L, h, w = d['largo'], d.get('alto', .96), d.get('ancho', .56); C = M(d.get('color', '#2f5d50'), .5, 'suave'); q.caja(0, (h - .05) / 2 + .05, 0, w - .14, h - .10, L - .08, C, .004); q.caja(0, .04, 0, w - .18, .08, L - .12, M('#2b2b2b', .7)); q.caja(0, h - .025, 0, w, .05, L, M(d.get('tapa', '#a8703f'), .28, 'maderaZ'), .012); n = round(L / .09); u = (L - .08) / n
    for i in range(n): [q.caja(s * (w / 2 - .062), h / 2, -L / 2 + .04 + (i + .5) * u, .02, h - .14, u - .012, C, .006) for s in (-1, 1)]
    m = round((w - .14) / .09); [q.caja((i + .5 - m / 2) * (w - .14) / m, h / 2, L / 2 - .032, (w - .14) / m - .012, h - .14, .02, C, .006) for i in range(m)]
    q.cil(-w / 2 - .03, .20, 0, .018, L - .3, M('#d9a441', .25, m=1), eje='z')
def taburete(q, d):
    a = d.get('asiento', .68); m = M('#2b2b2b', .4, m=1); q.cil(0, a - .03, 0, .185, .06, M(d.get('color', '#b5522f'), .55, 'tela'), bis=.018); q.cil(0, a - .066, 0, .17, .012, M('#d9a441', .3, m=1)); q.cil(0, a / 2, 0, .022, a - .1, m); q.cil(0, .012, 0, .20, .022, m, r2=.17); q.tubo([(.15 * math.cos(i * math.pi / 10), .25, .15 * math.sin(i * math.pi / 10)) for i in range(21)], .010, m); [q.tubo([(0, .25, 0), (.15 * math.cos(k), .25, .15 * math.sin(k))], .008, m) for k in (0, 2.1, 4.2)]
def espresso(q, d):
    m, k, r = M('#cfd3d4', .22, m=1), M('#2b2b2b', .4), M(d.get('color', '#b5322b'), .25); q.caja(0, .30, -.03, .74, .26, .42, r, .03); q.caja(0, .445, -.03, .72, .03, .40, m, .008); q.caja(0, .09, -.10, .70, .18, .26, m, .01); q.caja(0, .035, .05, .72, .05, .44, m, .008); q.caja(0, .30, .185, .60, .12, .012, m, .004)
    for x in (-.18, .18): q.cil(x, .155, .10, .045, .05, m); q.cil(x, .13, .10, .038, .03, k); q.cil(x, .13, .20, .013, .15, k, eje='z'); q.cil(x + .09, .32, .20, .022, .03, k, eje='z'); q.caja(x - .07, .32, .194, .05, .05, .006, M('#fff3d0', .4), .002)
    for s in (-1, 1): q.tubo([(s * .33, .22, .16), (s * .36, .16, .20), (s * .355, .07, .21)], .007, m)
    for i in range(7): q.cil(-.27 + i * .09, .46 + .03, -.03 + .08 * (i % 2), .035, .06, M(random.choice(['#ffffff', '#f3e4cb', '#b5522f']), .2), r2=.042)
def paquete(q, d):
    """Bolsa de producto: papel, etiqueta con marca y cierre doblado. marca, lema."""
    p = M(d.get('papel', '#2f5d50'), .55, 'suave'); w, h, g = .15, .235, .085; o = q.caja(0, h / 2, 0, w, h, g, p, .012)
    for v in o.data.vertices:
        if v.co.z > .05: v.co.y *= .45
    q.caja(0, h + .012, 0, w + .004, .034, .024, p, .005); q.caja(0, h + .012, .0135, w + .008, .012, .004, M('#d9a441', .3, m=1), .001); f = g / 2
    q.caja(0, .098, f + .0008, w - .026, .122, .0022, M('#fff3dc', .75), .001); t = M(d.get('tinta', '#b5522f'), .6); q.texto(d.get('marca', 'LUNES'), 0, .098, f + .003, .040, t); q.texto(d.get('linea', 'CAFÉ'), 0, .134, f + .003, .018, M('#2f5d50', .6)); q.texto(d.get('lema', 'nunca es tarde'), 0, .062, f + .003, .0125, M('#2f5d50', .6)); [q.caja(0, y, f + .0028, w - .05, .0016, .001, t, 0) for y in (.120, .075)]
def granos(q, d):
    """Granos de café esparcidos. ancho, fondo, cuantos, libre: radio sin granos en el centro."""
    i = 0
    while i < d.get('cuantos', 60):
        x, z = (rnd() - .5) * d.get('ancho', .4), (rnd() - .5) * d.get('fondo', .3)
        if math.hypot(x, z) < d.get('libre', 0): continue
        i += 1; a = rnd() * 3.1; o = q.bola(x, .0042, z, .0062, M(random.choice(['#4a2612', '#5a3018', '#3d1f0f']), .3), (.95, .68, 1.35)); o.rotation_euler[2] = a; c, s = math.cos(-a), math.sin(-a); q.tubo([(x + s * k, .0083 - abs(k) * .12, z + c * k) for k in (-.0065, -.002, .002, .0065)], .0006, M('#1f0f07', .7))
def azulejos(q, d):
    """Paño de azulejos alargados, mirando a +z. ancho, alto."""
    W, H, a, b = d['ancho'], d['alto'], .15, .075; q.caja(0, H / 2, -.006, W, H, .008, M('#d8d2c4', .9), 0)
    for j in range(int(H / b)):
        x = -W / 2 - (a / 2 if j % 2 else 0)
        while x < W / 2 - .01: x0, x1 = max(x, -W / 2), min(x + a, W / 2); x1 - x0 > .01 and q.caja((x0 + x1) / 2, (j + .5) * b, 0, x1 - x0 - .005, b - .005, .012, M(random.choice(d.get('colores', ['#2f6b5b', '#33705f', '#2a6153'])), .15), .003); x += a
def pizarra(q, d):
    w, h = d.get('ancho', .8), d.get('alto', 1.1); q.caja(0, 0, 0, w + .07, h + .07, .03, M('#a8703f', .45, 'maderaZ'), .006); q.caja(0, 0, .013, w, h, .008, M('#26302d', .85, 'suave'), 0); c = M('#f6efe0', .9); q.texto(d['lineas'][0], 0, h * .36, .019, h * .115, M('#f0b95a', .9)); n = len(d['lineas']) - 1
    for i, t in enumerate(d['lineas'][1:]): q.texto(t, 0, h * (.19 - .60 * i / max(1, n - 1)), .019, h * .070, c)
def rotulo(q, d): q.texto(d['texto'], 0, 0, .012, d.get('alto', .3), M(d.get('color', '#ffd08a'), .4, e=d.get('luz', 0), capa='lampara' if d.get('luz') else None))
def cajas(q, l, m):
    """Muchas cajas en una sola malla (rápido). l: (x, y, z, ancho, alto, fondo) con y en la base."""
    v, c = [], []
    for x, y, z, w, h, f in l:
        n = len(v); v += [q.p(x + a * w / 2, y + b * h, z + e * f / 2) for b in (0, 1) for a, e in ((-1, 1), (1, 1), (1, -1), (-1, -1))]; c += [tuple(n + i for i in k) for k in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7))]
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], c); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; return fin(o, 'p', m, q.g, 0)
def ciudad(q, d):
    """Tejados y edificios alrededor de una azotea. radio0, radio1: distancia; suelo: altura de la calle; encendidas: capa en la que se encienden ventanas."""
    P = d.get('colores', ['#f0dcc0', '#e8b99a', '#f5ead6', '#d9a58a', '#c9d3d6', '#e6cf9f']); por, osc, luz_, tej = {}, [], [], []; y0 = d.get('suelo', -9)
    for i in range(d.get('cuantos', 110)):
        a = rnd() * 6.283; r = d.get('radio0', 7) + (d.get('radio1', 34) - d.get('radio0', 7)) * rnd() ** .8; x, z = r * math.sin(a), r * math.cos(a); w, f = 2.2 + 2.6 * rnd(), 2.2 + 2.2 * rnd(); alto = -y0 + (-2.6 + 2.2 * rnd() if r < 13 else -1.0 + r * (.03 + .17 * rnd() ** 1.6)); c = random.choice(P); por.setdefault(c, []).append((x, y0, z, w, alto, f)); t = y0 + alto
        tej += [(x, t, z, w + .16, .12, f + .16)]
        if rnd() < .6: por[c].append((x + (rnd() - .5) * w * .5, t, z, .9, .8, .9))
        s = -1 if z > 0 else 1; e = -1 if x > 0 else 1
        for k in range(4):
            for j in range(int(w / .8)): (luz_ if rnd() < .38 else osc).append((x - w / 2 + .5 + j * .8, t - 1.15 - k * 1.15, z + s * (f / 2 + .01), .36, .62, .03))
            for j in range(int(f / .8)): (luz_ if rnd() < .38 else osc).append((x + e * (w / 2 + .01), t - 1.15 - k * 1.15, z - f / 2 + .5 + j * .8, .03, .62, .36))
    for c, l in por.items(): cajas(q, l, M(c, .9))
    cajas(q, tej, M('#b8623f', .9)); cajas(q, osc, M('#4a6478', .3)); cajas(q, luz_, M('#ffcf87', .4, e=d.get('fuerza', 5), capa=d['encendidas']) if d.get('encendidas') else M('#4a6478', .3)); q.caja(0, y0 - .1, 0, 90, .1, 90, M('#8a8f8a', .9), 0)
def guirnalda(q, d):
    """Cable con bombillas entre dos puntos. a, b: puntos; cae: cuánto cuelga; capa: en la que se enciende."""
    a, b, n = d['a'], d['b'], d.get('bombillas', 12); f = lambda u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - d.get('cae', .4) * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u); q.tubo([f(i / 16) for i in range(17)], .006, M('#2b2b2b', .6))
    for i in range(n): x, y, z = f((i + .5) / n); q.cil(x, y - .03, z, .014, .045, M('#2b2b2b', .5)); q.bola(x, y - .08, z, .034, M('#ffd9a0', .25, e=16, capa=d['capa']), (1, 1.2, 1))
def tendedero(q, d):
    """Cuerda a lo largo de x con ropa tendida que cae con pliegues."""
    L = d['largo']; h = d.get('alto', 2.0); m = M('#d8d2c4', .5); [q.cil(x, h / 2, 0, .025, h, m) for x in (-L / 2, L / 2)]; q.tubo([(-L / 2, h - .04, 0), (0, h - .09, 0), (L / 2, h - .04, 0)], .004, M('#f4efe4', .7)); x = -L / 2 + .12; k = 0
    while x < L / 2 - .3:
        w = min(.55 + .4 * rnd(), L / 2 - .08 - x); H = .7 + .55 * rnd(); fa = rnd() * 6; n, r = 26, 14; v = [q.p(x + w * i / n, h - .085 - H * j / r, (.012 + .05 * j / r) * math.sin(i * .95 + fa + .25 * math.sin(j * .5))) for j in range(r + 1) for i in range(n + 1)]; me = bpy.data.meshes.new('p'); me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(r) for i in range(n)]); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = .006; bpy.ops.object.modifier_apply(modifier='g'); fin(o, 'p', M(d.get('colores', ['#ffffff', '#f0b95a', '#e0694b', '#8fc7e8'])[k % len(d.get('colores', '1234'))], .9, 'tela'), q.g, 0); [q.caja(x + a, h - .075, 0, .014, .06, .03, M('#c99a62', .6), .002) for a in (.05, w - .05)]; x += w + .09; k += 1
def jardinera(q, d):
    L = d['largo']; q.caja(0, .17, 0, L, .34, .34, M(d.get('color', '#b87a45'), .5, 'suave'), .02); q.caja(0, .335, 0, L - .05, .02, .29, M('#4a3322', .95), 0)
    for i in range(int(L / .055)):
        x, z, h = (rnd() - .5) * (L - .12), (rnd() - .5) * .2, .12 + .26 * rnd(); q.tubo([(x, .33, z), (x + (rnd() - .5) * .05, .33 + h * .6, z), (x + (rnd() - .5) * .12, .33 + h, z + (rnd() - .5) * .08)], .004, M('#3f8f4f', .7)); [q.bola(x + (rnd() - .5) * .10, .33 + h * (.4 + .6 * rnd()), z + (rnd() - .5) * .10, .035, M(random.choice(['#3f8f4f', '#66a85a', '#4f9a55']), .7), (1, .45, .8)) for _ in range(3)]
        if rnd() < .55: c = random.choice(d.get('flores', ['#f26d5b', '#ffd23a', '#ffffff', '#f09ab0'])); y = .33 + h; [q.bola(x + .022 * math.cos(k * 1.2566), y, z + .022 * math.sin(k * 1.2566), .016, M(c, .6), (1, .6, 1)) for k in range(5)]; q.bola(x, y + .006, z, .012, M('#f0b23a', .6))
def reloj_digital(q, d):
    """Despertador de números rojos. Los números los pinta el motor: "marcador" en "escenario"."""
    m = M(d.get('color', '#1b1b1f'), .3); q.caja(0, .062, 0, .27, .115, .08, m, .012); q.caja(0, .062, .0405, .235, .088, .003, M('#080203', .15), 0); [q.caja(x, .124, -.005, .035, .012, .02, M('#3a3a40', .4), .003) for x in (-.07, 0, .07)]; [q.caja(x, .004, 0, .03, .008, .06, M('#0c0c0e', .8), 0) for x in (-.1, .1)]
def caja_simple(q, d): q.caja(0, d['tam'][1] / 2, 0, *d['tam'], M(d.get('color', '#e8dcc4'), d.get('brillo', .6), d.get('tex', 'liso'), e=d.get('luz', 0), capa=d.get('capa')), d.get('bisel', .01))
def hoja(q, n, r, f, m, grueso=.003):
    """Tela o lámina: f(u, v) da el punto; n x r divisiones."""
    v = [q.p(*f(i / n, j / r)) for j in range(r + 1) for i in range(n + 1)]; me = bpy.data.meshes.new('p'); me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(r) for i in range(n)]); o = bpy.data.objects.new('p', me); S.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = grueso; bpy.ops.object.modifier_apply(modifier='g'); return fin(o, 'p', m, q.g, 0)
def mesa_mantel(q, d):
    """Mesa rectangular con mantel que cae. ancho en x, largo en z."""
    w, L, h, c, r = d.get('ancho', 1.04), d.get('largo', 1.3), d.get('alto', .75), d.get('cae', .17), .05; m = M(d.get('madera', '#6b4027'), .45, 'maderaZ'); q.caja(0, h - .03, 0, w - .02, .035, L - .02, m, .006); [q.caja(x, h / 2 - .03, z, .06, h - .06, .06, m, .006) for x in (-w / 2 + .10, w / 2 - .10) for z in (-L / 2 + .10, L / 2 - .10)]; t = M(d.get('color', '#7a2f2c'), .85, 'tela'); q.caja(0, h - .004, 0, w, .008, L, t, .003)
    P = 2 * (w + L)
    def borde(u):
        s_ = u * P
        for a, b, k in ((-w / 2, -L / 2, 0), (w / 2, -L / 2, 1), (w / 2, L / 2, 2), (-w / 2, L / 2, 3)):
            n = w if k % 2 == 0 else L
            if s_ <= n + 1e-9: dx, dz = ((1, 0), (0, 1), (-1, 0), (0, -1))[k]; return a + dx * s_, b + dz * s_, dz, -dx, min(s_, n - s_)
            s_ -= n
    def f(u, v): x, z, nx, nz, e = borde(u); o = v * (.012 + .012 * math.sin(u * P * 21 + 1.5 * math.sin(u * P * 5))) * min(1, e / .06); return x + nx * o, h - .001 - c * v, z + nz * o
    hoja(q, 360, 8, f, t)
def servicio(q, d):
    """Sitio de un comensal: plato con cena, cubiertos y servilleta. Mismo giro que quien se sienta. vaso: false lo quita; comida: 0 a 1."""
    b = M(d.get('color', '#f4efe2'), .14); q.cil(0, .008, 0, .078, .012, b, r2=.132, bis=.002, ); q.cil(0, .0155, 0, .124, .005, b, r2=.136, bis=.001); q.cil(0, .017, 0, .092, .004, M('#e6dcc6', .2), bis=0); n = d.get('comida', 1); q.cil(.004, .021, .004, .046 + .034 * n, .010, M('#7a3f1c', .22), r2=.040 + .030 * n, bis=.003)
    for i in range(int(13 * n) + 4):
        a, k = i * 2.4, .070 * math.sqrt((i + .5) / 17); x, z = k * math.cos(a), k * math.sin(a)
        if i % 3 == 0: q.caja(x, .031, z, .026, .018, .021, M('#5a2c17', .5, 'suave'), .006, (rnd() * 30, rnd() * 90, rnd() * 30))
        elif i % 3 == 1: q.bola(x, .030, z, .0125, M('#e3b85c', .45), (1.15, .8, 1))
        else: q.bola(x, .029, z, .0068, M('#6f9a3a', .4)); q.bola(x + .013, .028, z + .008, .0062, M('#d9762b', .4))
    A_ = M('#d5d9dc', .2, m=1); q.caja(.166, .003, -.005, .062, .005, .19, M(d.get('servilleta', '#e9dfc8'), .9, 'tela'), .002)
    q.caja(.166, .009, -.045, .010, .004, .115, A_, .002); q.caja(.166, .009, .030, .026, .004, .032, A_, .003); [q.caja(.166 + x, .009, .068, .0036, .0035, .046, A_, .001) for x in (-.0105, -.0035, .0035, .0105)]
    q.caja(-.162, .005, -.055, .012, .006, .095, A_, .002); q.caja(-.164, .005, .045, .019, .003, .115, A_, .001)
    if d.get('vaso', True): v = M('#3d6f8c', .08); x, z = -.165, .165; q.cil(x, .055, z, .030, .108, v, r2=.036, bis=.004); q.cil(x, .1095, z, .0325, .002, M('#5a1a20', .1), bis=0); q.tubo([(x + .0345 * math.cos(i * math.pi / 16), .109, z + .0345 * math.sin(i * math.pi / 16)) for i in range(33)], .0022, M('#a8d0e2', .08))
def cazuela(q, d):
    c = M(d.get('color', '#a5502f'), .3, 'suave'); q.cil(0, .045, 0, .095, .085, c, r2=.115, bis=.01); q.cil(0, .083, 0, .103, .008, M('#6e3717', .2), bis=0); [q.tubo([(s * .108, .07, -.03), (s * .145, .072, 0), (s * .108, .07, .03)], .009, c) for s in (-1, 1)]; q.tubo([(.11 * math.cos(i * math.pi / 16), .089, .11 * math.sin(i * math.pi / 16)) for i in range(33)], .006, c)
    for i in range(14): a, k = i * 2.4, .088 * math.sqrt((i + .5) / 14); q.bola(k * math.cos(a), .088, k * math.sin(a), .014 if i % 2 else .010, M(('#e3b85c', '#5a2c17', '#d9762b')[i % 3], .4), (1.1, .7, 1))
def pan(q, d):
    q.caja(0, .010, 0, .24, .018, .15, M('#a9713f', .5, 'maderaX'), .006); [q.bola(-.06 + .045 * i, .045, 0, .034, M('#c98a45', .7, 'suave'), (.55, .95, 1.5)) for i in range(4)]
def aparador(q, d):
    """Mueble bajo con cajones y puertas; largo en x, mira hacia +z."""
    L, h, p = d.get('largo', 1.5), d.get('alto', .86), d.get('fondo', .42); C = M(d.get('color', '#6b4027'), .4, 'madera'); K = M(d.get('puerta', '#7a4a2d'), .4, 'maderaZ'); t = M('#d9a441', .3, m=1); q.caja(0, (h - .03 + .10) / 2, 0, L, h - .13, p, C, .008); q.caja(0, h - .015, 0, L + .05, .03, p + .04, C, .008); [q.cil(x, .05, z, .018, .10, C, r2=.026) for x in (-L / 2 + .08, L / 2 - .08) for z in (-p / 2 + .06, p / 2 - .06)]; n = d.get('puertas', 3); w = L / n
    for i in range(n):
        x = -L / 2 + (i + .5) * w; q.caja(x, .38, p / 2 + .008, w - .03, .46, .02, K, .008); q.caja(x, .38, p / 2 + .017, w - .13, .36, .012, C, .010); q.caja(x, h - .135, p / 2 + .008, w - .03, .15, .02, K, .008); q.bola(x, h - .135, p / 2 + .03, .014, t); q.bola(x + w * .36 * (1 if i == 0 else -1), .40, p / 2 + .03, .012, t)
def vela(q, d): h = d.get('alto', .2); t = M('#c9973f', .3, m=1); q.cil(0, .008, 0, .042, .016, t); q.cil(0, h / 2, 0, .008, h, t); q.cil(0, h, 0, .018, .016, t, r2=.024); q.cil(0, h + .055, 0, .011, .11, M('#f3ead6', .5)); q.tubo([(0, h + .11, 0), (.001, h + .122, 0)], .0014, M('#1a1410', .9))
def foto(q, d):
    """Foto enmarcada de pie. imagen: ruta junto a la lista; inclina: grados hacia atrás."""
    w, h, g = d['ancho'], d['alto'], d.get('inclina', 8); c, n = math.cos(R(g)), math.sin(R(g)); K = M(d.get('marco', '#b98a3a'), .32, 'suave'); y = lambda v, z: (v * c + z * n, -v * n + z * c); b = .026
    for x, v, ww, hh in ((0, b / 2 - .001, w + 2 * b, b), (0, h + b * 1.5, w + 2 * b, b), (-w / 2 - b / 2, h / 2 + b, b, h + 2 * b), (w / 2 + b / 2, h / 2 + b, b, h + 2 * b)): Y, Z = y(v, 0); q.caja(x, Y, Z, ww, hh, .024, K, .006, (-g, 0, 0))
    Y, Z = y(h / 2 + b, -.004); q.caja(0, Y, Z, w, h, .006, M('#8a8072', .5), 0, (-g, 0, 0)); r_ = os.path.join(os.path.dirname(os.path.abspath(A[1])), d.get('imagen', '')); m = M('#ffffff', .22, 'liso', 0, 0, 'foto') if os.path.isfile(r_) else M('#b9a88a', .5)
    o = hoja(q, 1, 1, lambda u, v: ((u - .5) * w, *(lambda t: (t[0], t[1]))(y(v * h + b, .0005))), m, 0)
    if os.path.isfile(r_):
        nt = m.node_tree; i = nt.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(r_); a = o.data.attributes.new('foto', 'FLOAT_VECTOR', 'POINT'); z = [q.p(*(lambda u, v: ((u - .5) * w, *y(v * h + b, .0005)))(*e)) for e in ((0, 0), (1, 0), (0, 1), (1, 1))]
        for k, p_ in enumerate(o.data.vertices): e = min(range(4), key=lambda e: (Vector(z[e]) - o.matrix_world @ p_.co).length); a.data[k].vector = (e % 2, e // 2, 0)
        t = nt.nodes.new('ShaderNodeAttribute'); t.attribute_name = 'foto'; nt.links.new(t.outputs['Vector'], i.inputs[0]); nt.links.new(i.outputs[0], next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
def cortinas(q, d):
    """Barra y dos cortinas a los lados de una ventana. ancho: hueco; alto: altura de la barra; mira a +z."""
    w, h, b = d['ancho'], d.get('alto', 2.3), d.get('bajo', .06); k = M('#8a5a2c', .35, m=1); q.cil(0, h, .02, .013, w + .75, k, eje='x'); [q.bola(s * (w / 2 + .39), h, .02, .026, k) for s in (-1, 1)]; t = M(d.get('color', '#b9a27c'), .9, 'tela'); a = d.get('tela', .34)
    for s in (-1, 1): hoja(q, 90, 14, lambda u, v: (s * (w / 2 + .34 - a * u * (1 - .10 * math.sin(v * math.pi))), h - .01 - (h - b) * v, .02 + (.018 + .012 * v) * math.sin(u * 44 + s + .5 * math.sin(v * 3))), t, .004)
def friso(q, d):
    """Zócalo alto de madera a lo largo de x, mirando a +z."""
    L, h = d['largo'], d.get('alto', .95); C = M(d.get('color', '#5b3a26'), .5, 'maderaZ'); n = max(1, round(L / .5)); w = L / n; q.caja(0, h / 2, .008, L, h, .016, C, 0); q.caja(0, h, .022, L, .035, .044, C, .006); q.caja(0, .07, .018, L, .14, .036, C, .005); [q.caja(-L / 2 + i * w, h / 2, .018, .07, h, .02, C, .004) for i in range(n + 1)]
def alfombra_recta(q, d):
    a = q.g; q.g = 'suelo'; w, L = d['ancho'], d['largo']; q.caja(0, .004, 0, w, .008, L, M(d.get('color', '#6d2f2c'), .95, 'tela'), 0); q.caja(0, .006, 0, w - .16, .008, L - .16, M(d.get('centro', '#c9a77a'), .95, 'tela'), 0); q.caja(0, .008, 0, w - .22, .008, L - .22, M(d.get('color', '#6d2f2c'), .95, 'tela'), 0); q.g = a
def arbol_navidad(q, d):
    h = d.get('alto', 1.7); q.cil(0, .12, 0, .16, .24, M('#8a3b2a', .6), r2=.19); q.cil(0, .3, 0, .04, .3, M('#5a3a22', .8)); V_ = [M(c, .75, 'pintura') for c in ('#2f6b3e', '#3b7d49', '#275a35')]
    for i in range(420):
        t = math.sqrt(rnd()) ; y = .32 + (h - .32) * (1 - t); r = .50 * h / 1.7 * t * (.82 + .25 * rnd()); a = i * 2.4; v = Vector((math.cos(a), math.sin(a), -.35)); b = Vector(q.p(r * .75 * math.cos(a), y, r * .75 * math.sin(a))); o = bola('p', b, .5, random.choice(V_), q.g, (.075, .045, .20)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = v.to_track_quat('Z', 'Y')
    for i in range(70): t = math.sqrt((i + .5) / 70); y = .34 + (h - .36) * (1 - t); r = .50 * h / 1.7 * t + .03; a = i * 2.4; (q.bola(r * math.cos(a), y, r * math.sin(a), .032, M(('#c93a2e', '#d9a441', '#e9e2d2')[i % 3], .2)) if i % 2 else q.bola(r * math.cos(a), y, r * math.sin(a), .013, M('#ffdf9a', .3, e=12, capa=d.get('capa', 'lampara'))))
    q.bola(0, h + .03, 0, .06, M('#ffd76a', .3, e=4, capa=d.get('capa', 'lampara')))
def sofa_mullido(q, d):
    """Sofá grande con asientos y respaldos blandos; mira a +z. largo, plazas, cojines."""
    L, n, c = d.get('largo', 2.2), d.get('plazas', 3), d.get('color', '#b5683a'); m = M(c, .92, 'tela'); m2 = M(d.get('color2', c), .92, 'tela'); w = (L - .40) / n; q.caja(0, .17, 0, L - .06, .18, .86, m, .04); [q.caja(s * (L / 2 - .10), .34, .0, .22, .50, .90, m, .09) for s in (-1, 1)]; q.caja(0, .52, -.36, L - .10, .66, .20, m, .09)
    for i in range(n): x = (i + .5 - n / 2) * w; q.caja(x, .325, .06, w - .012, .17, .74, m2, .065); q.caja(x, .62, -.21, w - .02, .46, .20, m2, .085, (-13, 0, 0))
    [q.cil(x, .04, z, .022, .08, M('#3a2417', .5), r2=.03) for x in (-L / 2 + .12, L / 2 - .12) for z in (-.34, .34)]
    for x, y, z, g, k in d.get('cojines', []): q.caja(x, y, z, .36, .34, .12, M(k, .9, 'tela'), .055, (-16, 0, g))
def mesa_baja(q, d):
    """Mesa de centro de madera con balda. ancho, fondo, alto."""
    w, f, h = d.get('ancho', 1.1), d.get('fondo', .56), d.get('alto', .36); m = M(d.get('color', '#8a5630'), .32, 'maderaX'); q.caja(0, h - .02, 0, w, .04, f, m, .014); q.caja(0, .12, 0, w - .10, .02, f - .10, m, .006); [q.cil(x, (h - .04) / 2, z, .018, h - .04, m, r2=.028) for x in (-w / 2 + .07, w / 2 - .07) for z in (-f / 2 + .07, f / 2 - .07)]
def cuenco(q, d):
    """Cuenco lleno. que: uvas | palomitas | patatas."""
    k, r = d.get('que', 'uvas'), d.get('radio', .085); c = M(d.get('color', '#f4efe2'), .2); q.cil(0, .028, 0, r * .55, .056, c, r2=r, bis=.004); n = {'uvas': 26, 'palomitas': 60, 'patatas': 34}[k]
    for i in range(n):
        a, u = i * 2.4, math.sqrt((i + .5) / n); x, z = r * .84 * u * math.cos(a), r * .84 * u * math.sin(a); y = .052 + .034 * (1 - u * u) + .010 * rnd()
        if k == 'uvas': q.bola(x, y, z, .0145, M(random.choice(['#9cbf4a', '#8bb03d', '#b2cc62']), .18), (1, 1.15, 1))
        elif k == 'palomitas': [q.bola(x + .007 * (rnd() - .5) * 2, y + .006 * rnd(), z + .007 * (rnd() - .5) * 2, .0085, M(random.choice(['#fff3d0', '#ffe9ae', '#fffaf0']), .8)) for _ in range(2)]
        else: q.caja(x, y, z, .040, .003, .034, M(random.choice(['#eab548', '#f0c363', '#dfa53a']), .5), .001, (rnd() * 70 - 35, rnd() * 180, rnd() * 70 - 35))
def botella(q, d):
    """Botella de cava con papel dorado."""
    v = M(d.get('color', '#16361f'), .08); o = M('#d9a441', .28, m=1); q.cil(0, .095, 0, .042, .19, v, bis=.008); q.cil(0, .225, 0, .042, .07, v, r2=.016, bis=0); q.cil(0, .275, 0, .0165, .10, o, r2=.0155); q.cil(0, .332, 0, .019, .022, o); q.caja(0, .10, .0405, .056, .075, .006, M('#f3e8cc', .6), .002); q.caja(0, .10, .044, .040, .012, .002, o, 0)
def copa(q, d):
    v = M(d.get('color', '#cfe0e6'), .06); q.cil(0, .003, 0, .030, .005, v); q.cil(0, .045, 0, .0032, .085, v); q.cil(0, .125, 0, .012, .085, v, r2=.022, bis=0); q.cil(0, .130, 0, .0125, .068, M('#e8c25a', .15), r2=.0205, bis=0)
def gorro_fiesta(q, d):
    """Cucurucho de fiesta con pompón."""
    c, k = d.get('color', '#c0305a'), d.get('color2', '#f0c23a'); q.cil(0, .075, 0, .058, .15, M(c, .45), r2=.003, bis=0); q.bola(0, .155, 0, .016, M(k, .9)); [q.tubo([((.058 * (1 - u) + .003 * u + .001) * math.cos(a + u * 5), .15 * u, (.058 * (1 - u) + .003 * u + .001) * math.sin(a + u * 5)) for u in [j / 10 for j in range(11)]], .0025, M(k, .4)) for a in (0, 2.1, 4.2)]
def hoja_puerta(q, d):
    """Puerta con cuarterones, abierta o cerrada con una acción: usar con "suelta" y "bisagra". ancho en x, desde la bisagra (x = 0)."""
    w, h = d.get('ancho', .9), d.get('alto', 2.02); m = M(d.get('color', '#f1e7d2'), .4); o = M('#d9a441', .25, m=1); q.caja(w / 2, h / 2, 0, w - .01, h, .045, m, .006)
    for s in (-1, 1): [q.caja(w / 2, y, s * .024, w - .26, a, .012, m, .012) for y, a in ((h * .27, h * .36), (h * .72, h * .42))]; q.cil(w - .075, .98, s * .035, .024, .012, o, eje='z'); q.cil(w - .125, .98, s * .062, .010, .11, o, eje='x'); q.cil(w - .075, .98, s * .048, .009, .03, o, eje='z')
def farola(q, d):
    """Farola clásica de calle. capa: en la que se enciende."""
    m = M('#22262a', .45); h = d.get('alto', 3.1); q.cil(0, .10, 0, .13, .20, m, r2=.07); q.cil(0, h / 2, 0, .035, h, m, r2=.028); [q.cil(0, y, 0, .055, .05, m) for y in (.9, h - .12)]; q.cil(0, h + .20, 0, .09, .30, M('#ffd9a0', .3, e=d.get('brillo', 9), capa=d.get('capa')), r2=.13, bis=0); q.cil(0, h + .39, 0, .17, .10, m, r2=.03); q.bola(0, h + .47, 0, .03, m)
    if d.get('fuerza'): q.luz(0, h + .1, 0, d['fuerza'], '#ffb766', d.get('capa', D['capas'][0]), tam=.16)
def fachada(q, d):
    """Edificio de calle que mira a +z: ventanas, balcones y tienda abajo. ancho, plantas, capa: ventanas encendidas."""
    W, n = d.get('ancho', 5), d.get('plantas', 4); H = 3.1 + n * 2.7; c = M(d.get('color', '#c98f6a'), .85, 'pintura'); cl = M('#eadfc8', .7); osc = M('#1c2a3a', .15); k = [M(x, .5, e=d.get('brillo', 2.4), capa=d.get('capa')) for x in ('#ffcf87', '#ffbd6b', '#ffe0a8')]; hi = M('#23272b', .5)
    por = {}; mm = M(d.get('madera', '#2f5d50'), .5)
    def B(x, y, z, w, h, f, m): por.setdefault(m, []).append((x, y - h / 2, z, w, h, f))   # todo junto en pocas mallas: rápido
    B(0, H / 2, -1.5, W, H, 3, c); B(0, H + .12, -1.42, W + .16, .24, 3.2, cl); B(0, 3.0, .06, W, .16, .20, cl); B(0, .22, .03, W, .44, .08, M('#6f6a64', .8)); m = max(2, round(W / 1.45)); u = W / m
    for i in range(m):
        x = -W / 2 + (i + .5) * u; B(x, 1.45, .02, u - .34, 2.1, .06, random.choice(k) if rnd() < .7 else osc); [B(x + s * (u / 2 - .15), 1.45, .05, .08, 2.25, .10, mm) for s in (-1, 1)]; B(x, 2.62, .05, u - .22, .14, .10, mm); B(x, .62, .06, u - .30, .40, .06, mm); B(x, 1.5, .055, .04, 1.9, .05, mm)
        if rnd() < .6: q.caja(x, 2.45, .42, u - .24, .05, .85, M(random.choice(['#b5322b', '#d9a441', '#2f6b5b', '#f1e7d2']), .8, 'tela'), 0, (24, 0, 0))
        for j in range(n):
            y = 3.4 + j * 2.7; B(x, y + .95, .0, .82, 1.75, .06, random.choice(k) if rnd() < .55 else osc); [B(x + a, y + .95, .035, b, e, .05, cl) for a, b, e in ((-.44, .09, 1.95), (.44, .09, 1.95), (0, .04, 1.75))]; B(x, y + 1.88, .05, 1.0, .12, .12, cl); B(x, y, .26, 1.2, .07, .52, cl); B(x, y + .78, .50, 1.18, .03, .03, hi); [B(x - .57 + a * .114, y + .40, .50, .014, .76, .014, hi) for a in range(11)]
    for m_, l in por.items(): cajas(q, l, m_)
def adoquines(q, d):
    """Calle empedrada en abanico sencillo: filas alternas. ancho en x, largo en z."""
    W, L, a, b = d['ancho'], d['largo'], d.get('lado', .20), d.get('lado', .20) * .62; por = {}
    for j in range(int(L / b)):
        x = -W / 2 - (a / 2 if j % 2 else 0)
        while x < W / 2: por.setdefault(random.randrange(4), []).append((x + a / 2, -.05 + .004 * rnd(), -L / 2 + (j + .5) * b, a - .014, .05, b - .012)); x += a
    q.caja(0, -.055, 0, W, .04, L, M('#15161a', .9), 0)
    for i, l in por.items(): cajas(q, l, M(('#4a4c55', '#565862', '#41434c', '#5d5a5c')[i], d.get('brillo', .42), 'pintura'))
CATALOGO = {k: v for k, v in globals().items() if k in ('habitacion', 'encimera', 'nevera', 'mesa_redonda', 'silla', 'estante', 'lampara_colgante', 'cuadro', 'reloj', 'planta', 'taza', 'plato', 'cafetera', 'frutero', 'caja_rosa', 'sofa', 'alfombra', 'lampara_pie', 'donut', 'migas', 'paloma', 'exterior', 'caja_simple', 'barra', 'taburete', 'espresso', 'paquete', 'granos', 'azulejos', 'pizarra', 'rotulo', 'ciudad', 'guirnalda', 'tendedero', 'jardinera', 'reloj_digital', 'mesa_mantel', 'servicio', 'cazuela', 'pan', 'aparador', 'vela', 'foto', 'cortinas', 'friso', 'alfombra_recta', 'arbol_navidad', 'sofa_mullido', 'mesa_baja', 'cuenco', 'botella', 'copa', 'gorro_fiesta', 'hoja_puerta', 'farola', 'fachada', 'adoquines')}
for d in D['piezas']:
    if d['pieza'] not in CATALOGO: raise SystemExit(f"No existe la pieza {d['pieza']}. Hay: {', '.join(sorted(CATALOGO))}")
    g = d.get('suelta') or d.get('grupo', 'muebles'); q = Pz(d, g); CATALOGO[d['pieza']](q, d)
    if d['pieza'] in ('exterior', 'ciudad'):   # el paisaje pintado no tapa el sol
        for o in GR:
            if GR[o] == g: o.visible_shadow = False
    if d.get('suelta'): PIEZAS[g] = dict(mallas=[g], centro=d['pos'] if d.get('bisagra') else [0, 0, 0], **({'eje': [0, 1, 0]} if d.get('bisagra') else {}), **({'oculta': True} if d.get('oculta') else {}))
C3 = lambda p: (p[0], -p[2], p[1])
for l in D['luces']:
    k = dict(angle=R(l.get('suave', 1.5))) if l['tipo'] == 'SUN' else dict(shadow_soft_size=l.get('radio', .12)) if l['tipo'] == 'POINT' else dict(shape='RECTANGLE', size=l['ancho'], size_y=l['alto']); o = luz(l['tipo'], 'l', C3(l['pos']), l['fuerza'], col(l['color']), C3(l['hacia']), **k); LUC.setdefault(l['capa'], []).append(o)
if '--vista' in A: v = D['vista']; vista(C3(v['pos']), C3(v['mira']), v['fov'], op('--vista', ''), exposicion=v.get('exposicion', 0)); sys.exit()
def aparta(J, capa, g):   # lo que se puede quitar no deja su sombra pintada en el resto
    for n in PIEZAS: J[n].location.z = 0 if capa is None or n == g else 40
    bpy.context.view_layer.update()
CAP = D['capas']; T_ = D['mapas']; tam = {g: (T_.get(g, T_.get('*', 900)), CAP if g not in D.get('solo_primera', []) else CAP[:1]) for g in dict.fromkeys(GR.values())}
hornear(HOR, {c: dict(luces=LUC.get(c, []), mats=BR.get(c, [])) for c in CAP}, tam, {c: col(v) for c, v in D.get('mundo', {}).items()}, aparta)
esc = {**D['escenario'], 'origen': f'Creado por código: fabricas/escenarios/decorado.py {os.path.basename(A[1])}', 'licencia': 'Propio', 'modelo': 'modelo.glb', 'capas': CAP, 'pases': {g: {c: f'{c}-{g}.exr' for c in cs} for g, (_, cs) in tam.items()}, 'piezas': PIEZAS}
json.dump(esc, open(HOR + '/escenario.json', 'w'), ensure_ascii=False, indent=1)
