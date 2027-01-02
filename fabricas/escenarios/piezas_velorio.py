"""Piezas del velorio: ataúd con tapa aparte, candeleros, altar, corona, reloj de péndulo, sillas plegables, cuadro, cruz y zócalo pintado.
Capas: velas (ámbar), luna (ventana) y borde (la luz que sale por la junta del ataúd). x derecha, y arriba, z hacia la gente."""
def perfil_x(q, pts, x0, x1, m, mengua=0., suaves=False):
    """Pieza alargada en x con la sección (z, y) dada, en orden; mengua: cuánto se estrecha hacia los pies (x0)."""
    n = len(pts); v = []
    for x, k in ((x0, 1 - mengua), (x1, 1)): v += [(x, y, z * k) for z, y in pts]
    o = malla(q, v, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n))[::-1], list(range(n, 2 * n))], m)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
def barniz(nt, b, c):
    """Madera rojiza pulida: veta larga y fina en x, con manchas oscuras."""
    x = mezcla(nt, ruido(nt, 3.2, 8., (1, 11, 11)), [k * .42 for k in c], [min(1, k * 1.45) for k in c]); une(nt, mezcla(nt, ruido(nt, 26., 4., (.35, 9, 9), .42, .6), [k * .66 for k in c], x), b.inputs['Base Color'])
def cal(nt, b, c):
    """Pared encalada a mano: manchas amplias, brochazos y poro."""
    x = mezcla(nt, ruido(nt, 1.3, 6.), [k * .78 for k in c], [min(1, k * 1.10) for k in c]); x = mezcla(nt, ruido(nt, 5., 7., (1, 1, .4), .5, .72), x, [k * .68 for k in c]); une(nt, x, b.inputs['Base Color'])
    r = nodo(nt, 'ShaderNodeBump', Strength=.30, Distance=.012); une(nt, ruido(nt, 14., 6.), r.inputs['Height']); une(nt, r.outputs[0], b.inputs['Normal'])
def mosaico(nt, b, c): une(nt, mezcla(nt, ruido(nt, 6., 7.), [k * .74 for k in c], [min(1, k * 1.10) for k in c]), b.inputs['Base Color'])
TEX.update(barniz=barniz, cal=cal, mosaico=mosaico)
ORO = lambda r=.26: M('#c8963a', r, m=1)
AT = dict(y0=.60, y1=.95, ym=.985, yt=1.215, z=.31, zt=.155, x0=-.975, x1=.975)          # medidas del ataúd
def _pendiente(s, t, sale=0):
    """Punto de la cara inclinada de delante: s a lo largo, t de 0 (abajo) a 1 (arriba)."""
    a, b = (AT['ym'], AT['z']), (AT['yt'] - .035, AT['zt'] + .02); dy, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dy, dz); return (s, a[0] + dy * t - dz / L * sale, a[1] + dz * t + dy / L * sale)
def ataud(q, d):
    """Caja del ataúd sobre su tarima, con asas y molduras. La tapa va aparte (tapa_ataud)."""
    W = M(d.get('madera', '#7a2a18'), .16, 'barniz'); g = ORO(); a = AT
    def paso(y): k = min(1, max(0, (y - a['y0'] - .03) / (a['y1'] - a['y0'] - .07))); return .855 + .110 * k, .225 + .073 * k      # medio largo y medio fondo a cada altura
    ys = [a['y0'] + .03, a['y1'] - .04, a['y1']]; v = [(sx * paso(y)[0], y, sz * paso(y)[1]) for y in ys for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    malla(q, v, [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(2) for i in range(4)] + [(3, 2, 1, 0)], W, False)
    q.caja(0, a['y0'] + .018, 0, 1.76, .045, .50, W, .014); q.caja(0, a['y0'] + .046, 0, 1.735, .010, .475, g, .003); q.caja(0, a['y1'] - .012, 0, 1.99, .030, .635, W, .010); q.caja(0, a['y1'] - .034, 0, 1.962, .010, .614, g, .003)
    inc = math.degrees(math.atan2(paso(.9)[1] - paso(.65)[1], .25)); zc = lambda y: paso(y)[1]
    for sx in (-1, 1):
        for sz in (-1, 1): q.tubo([(sx * paso(y)[0], y, sz * paso(y)[1]) for y in (ys[0] + .01, ys[1])], .008, g)                          # aristas doradas
    for x in (-.565, 0, .565):                                                           # paneles hundidos con filete dorado
        y = .775; z = zc(y); q.caja(x, y, z + .003, .50, .215, .016, W, .007, (inc, 0, 0)); q.caja(x, y, z + .008, .43, .155, .014, M('#4d170c', .2, 'barniz'), .005, (inc, 0, 0))
        for d_, h in ((.084, .006), (-.084, .006)): q.caja(x, y + d_, zc(y + d_) + .0125, .445, h, .007, g, .002, (inc, 0, 0))
        for u in (-.222, .222): q.caja(x + u, y, z + .0125, .006, .172, .007, g, .002, (inc, 0, 0))
    y, z = .785, zc(.785) + .075                                                          # asa corrida con soportes
    q.cil(0, y, z, .0135, 1.50, g, eje='x'); [q.bola(s * .76, y, z, .024, g) for s in (-1, 1)]
    for x in (-.565, -.19, .19, .565):
        q.cil(x, y, z - .032, .010, .075, g, eje='z'); q.cil(x, y, z - .066, .036, .010, g, eje='z'); q.cil(x, y, z, .020, .036, g, eje='x')
def tapa_ataud(q, d):
    """Tapa con dos caras inclinadas y una ventanita en la de delante. vx: dónde queda la ventanita."""
    W = M(d.get('madera', '#7a2a18'), .15, 'barniz'); g = ORO(); a = AT; vx, w, t0, t1 = d.get('vx', .46), d.get('vw', .40), d.get('t0', .11), d.get('t1', .91); x0, x1 = a['x0'], a['x1']
    q.caja(0, a['y1'] + .022, 0, 1.99, .030, .645, W, .010)
    # cara de delante por trozos, para dejar el hueco de la ventanita
    CH = .13; mete = lambda s_, t: s_ + (CH * t if s_ == x0 else -CH * t if s_ == x1 else 0)      # los extremos también se inclinan
    def cara(s0, s1, a0, a1, m, g_=.02): e = [(mete(s0, a0), a0), (mete(s1, a0), a0), (mete(s1, a1), a1), (mete(s0, a1), a1)]; v = [_pendiente(*k) for k in e] + [_pendiente(*k, -g_) for k in e]; malla(q, v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m)
    cara(x0, vx - w / 2, 0, 1, W); cara(vx + w / 2, x1, 0, 1, W); cara(vx - w / 2, vx + w / 2, 0, t0, W); cara(vx - w / 2, vx + w / 2, t1, 1, W)
    zs, ys = a['zt'] + .02, a['yt'] - .035; malla(q, [(x0, a['ym'], -a['z']), (x1, a['ym'], -a['z']), (x1 - CH, ys, -zs), (x0 + CH, ys, -zs)], [(3, 2, 1, 0)], W)
    for x, xx, c in ((x0, x0 + CH, (0, 1, 2, 3)), (x1, x1 - CH, (3, 2, 1, 0))):
        malla(q, [(x, a['ym'], a['z']), (x, a['ym'], -a['z']), (xx, ys, -zs), (xx, ys, zs)], [c], W)
        for z_ in (-1, 1): q.tubo([(x, a['ym'] + .008, z_ * a['z']), (xx, ys, z_ * zs)], .007, g)      # aristas doradas
    q.caja(0, a['yt'] - .022, 0, 1.975 - 2 * CH, .032, 2 * zs + .03, W, .012); q.caja(0, a['yt'] - .002, 0, 1.50, .020, .20, W, .008); q.caja(0, a['yt'] - .040, 0, 1.955 - 2 * CH, .007, 2 * zs + .022, g, .002)
    q.caja(0, a['ym'] + .004, 0, 1.965, .008, .628, g, .002)
    n = (0, a['z'] - zs, ys - a['ym'])                                                     # marco dorado de la ventanita, doble
    for e, r in ((.012, .0095), (-.006, .0055)):
        c = [_pendiente(vx + sx * (w / 2 + e), t, .006) for sx, t in ((-1, t0 - e * 3.4), (1, t0 - e * 3.4), (1, t1 + e * 3.4), (-1, t1 + e * 3.4))]
        for i in range(4): A_, B_ = c[i], c[(i + 1) % 4]; q.tubo([A_, B_], r, g); q.bola(*A_, r * 1.35, g)
    for sx in (-1, 1): q.bola(*_pendiente(vx + sx * (w / 2 + .035), .5, .004), .013, g, (1, 1, .6))
    # hueco a oscuras: no hay nada que ver dentro
    k = M('#060405', .95); v = [_pendiente(vx - w / 2, t0, -.004), _pendiente(vx + w / 2, t0, -.004), _pendiente(vx + w / 2, t1, -.004), _pendiente(vx - w / 2, t1, -.004)]; f = [(p[0], p[1] - .05, p[2] - .10) for p in v]; malla(q, v + f, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], k)
    for s in (-.18,):                                                                      # crucifijo dorado en la tapa
        for dx, dy, ww, hh in ((0, 0, .016, .150), (0, .024, .088, .016)): p = _pendiente(s + dx, .52, .006); inc = -math.degrees(math.atan2(a['z'] - zs, ys - a['ym'])); q.caja(p[0], p[1] + dy * .86, p[2] - dy * .5, ww, hh, .010, g, .003, (inc, 0, 0))
def flores_ataud(q, d):
    """Ramo tumbado sobre la tapa: hojas largas hacia los lados y flores blancas en el centro. El origen queda en la cresta de la tapa."""
    L, n = d.get('largo', .62), d.get('cuantas', 30)
    l = []
    for i in range(70): t = (i * .618) % 1 * 2 - 1; l.append((q.p(t * L * .36, .012 + .03 * rnd(), .02 + .05 * rnd()), ((1 if t > 0 else -1) * (.55 + .4 * rnd()), -(.25 + .5 * rnd()), .18 * rnd()), .030, .007, .15 + .06 * rnd()))
    hojas(q, l)
    for i in range(n): t = math.sqrt((i + .5) / n); a_ = i * 2.4; x, z = t * L * .40 * math.cos(a_), .035 + t * .085 * math.sin(a_); f, c = BLA(); flor(q, x, .045 + .065 * (1 - t * t) + .012 * rnd(), z, .034 + .014 * rnd(), f, c, (x * 1.6, -.55 - z * 2, .8))
def borde_ataud(q, d):
    """La luz de la junta: solo alumbra alrededor; el motor dibuja el resplandor."""
    m = M('#ff8a30', .5, e=d.get('fuerza', 9), capa='borde'); q.caja(0, AT['y1'] + .004, .318, 1.9, .006, .008, m, 0)
def tarima(q, d):
    """Mesa baja con paño que cae hasta el suelo."""
    w = d.get('ancho', 1.42); mesa_mantel(q, dict(ancho=w, largo=.46, alto=.60, cae=.585, color=d.get('color', '#d8cdb8'), tela='suave')); q.caja(0, .575, .242, w, .018, .008, ORO(), .003); n = int(w / .035)
    for i in range(n): q.cil(-w / 2 + .02 + i * (w - .04) / (n - 1), .548, .248, .0035, .040, ORO(.35), r2=.002, bis=0)
def candelero(q, d):
    """Candelero de pie, de latón torneado, con vela gruesa. La llama la pone el motor."""
    h = d.get('alto', 1.22); g = ORO(.24); c = M('#e8d9b4', .45, 'suave')
    for y, r0, r1, t in ((.012, .135, .130, .024), (.045, .115, .050, .05), (.10, .045, .030, .07), (h - .10, .016, .036, .08), (h - .035, .040, .062, .05), (h - .004, .074, .078, .014)): q.cil(0, y, 0, r0, t, g, r2=r1, bis=.003)
    q.cil(0, h / 2, 0, .0135, h - .18, g)
    for y, r in ((.16, .030), (.34, .024), (h * .5, .034), (h * .5 + .05, .022), (h * .5 - .05, .022), (h - .17, .028)): q.bola(0, y, 0, r, g, (1, .72, 1))
    v = d.get('vela', .36); q.cil(0, h + v / 2, 0, .030, v, c, bis=.006); q.cil(0, h + v - .002, 0, .0285, .006, M('#fff0c8', .4, e=1.5, capa='velas'), bis=0)
    for i in range(7): a_ = i * 2.4; L = .03 + .09 * rnd(); q.tubo([(.030 * math.cos(a_), h + v - .004, .030 * math.sin(a_)), (.0325 * math.cos(a_), h + v - L * .5, .0325 * math.sin(a_)), (.0315 * math.cos(a_), h + v - L, .0315 * math.sin(a_))], .0042, c)
    q.tubo([(0, h + v, 0), (.001, h + v + .016, .001)], .0016, M('#1a1410', .9)); y = h + v + .055
    if d.get('luz', 1): q.luz(0, y, 0, d.get('fuerza', 7.), '#ffb673', 'velas', tam=.022)
def veladora(q, d):
    """Vela corta en vaso de vidrio rojo."""
    q.cil(0, .045, 0, .027, .09, M(d.get('color', '#8a1f16'), .12), r2=.031, bis=.003); q.cil(0, .0885, 0, .027, .004, M('#ffdf9a', .4, e=5, capa='velas'), bis=0); q.luz(0, .125, 0, d.get('fuerza', .9), '#ff9a48', 'velas', tam=.015)
def flor(q, x, y, z, r, m, c, inc):
    """Flor blanca de pétalos anchos, tipo margarita doble o gladiola vista de frente."""
    b = Vector(q.p(x, y, z)); u = Vector(inc).normalized(); e = Vector((.3, .8, .2)).cross(u).normalized(); w = u.cross(e); n = 8
    for k, (rr, al) in enumerate(((1, .15), (.66, .5))):
        for i in range(n - 2 * k):
            a_ = 2 * math.pi * (i + .5 * k) / (n - 2 * k); d_ = (e * math.cos(a_) + w * math.sin(a_)) * math.cos(al) + u * math.sin(al)
            v = d_.cross(u).normalized(); nn = v.cross(d_).normalized(); p0, p1, p2 = b + u * r * .08, b + d_ * r * rr * .62 + nn * r * .10, b + d_ * r * rr; PET.append((p0, p1 + v * r * .24, p2, p1 - v * r * .24, m, q.g))
    o = bola('p', b + u * r * .12, r * .20, c, q.g, (1, 1, .7)); return o
PET = []
def suelta_petalos():
    """Todos los pétalos de un material en una sola malla."""
    for k in {(id(t[4]), t[5]) for t in PET}:
        l = [t for t in PET if (id(t[4]), t[5]) == k]; v = []; c = []
        for p0, a_, p2, b_, _, _ in l: i = len(v); v += [p0[:], a_[:], p2[:], b_[:]]; c += [(i, i + 1, i + 2, i + 3)]
        me = bpy.data.meshes.new('p'); me.from_pydata(v, [], c); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = .0016; bpy.ops.object.modifier_apply(modifier='g'); fin(o, 'p', l[0][4], l[0][5], 0)
    PET.clear()
def hojas(q, lista, colores=('#2f5a34', '#264c2c', '#3c6b3a')):
    """Muchas hojas en una sola malla por color: una a una, Blender se atasca. lista: [(punto ya en Blender, dirección, ancho, grueso, largo)]."""
    n, k = 10, 6; base = [(math.sin(math.pi * j / k) * math.cos(2 * math.pi * i / n), math.sin(math.pi * j / k) * math.sin(2 * math.pi * i / n), math.cos(math.pi * j / k)) for j in range(k + 1) for i in range(n)]; cara = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(k) for i in range(n)]
    for h, col in enumerate(colores):
        v, c = [], []
        for p_, d_, a, g, l in lista[h::len(colores)]: m = Vector(d_).to_track_quat('Z', 'Y').to_matrix(); b = len(v); v += [(Vector(p_) + m @ Vector((x * a / 2, y * g / 2, z * l / 2)))[:] for x, y, z in base]; c += [tuple(b + i for i in f) for f in cara]
        if not v: continue
        me = bpy.data.meshes.new('p'); me.from_pydata(v, [], c); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth(); fin(o, 'p', M(col, .6), q.g, 0)
BLA = lambda: (M(random.choice(['#f4efe2', '#efe6d2', '#f7f3ea']), .7), M(random.choice(['#d9b24a', '#c9a93f', '#e6dcb0']), .7))
VER = lambda: M(random.choice(['#2f5a34', '#264c2c', '#3c6b3a']), .6)
def ramo(q, d):
    """Jarrón con flores blancas. alto: del ramo; cuantas: flores."""
    h, n = d.get('alto', .5), d.get('cuantas', 16); j = M(d.get('jarron', '#d8d2c2'), .25, 'suave'); hj = d.get('altoj', .20); q.cil(0, hj * .28, 0, .045, hj * .56, j, r2=.072); q.cil(0, hj * .72, 0, .072, hj * .34, j, r2=.040); q.cil(0, hj * .95, 0, .040, hj * .12, j, r2=.052)
    for i in range(n):
        t = math.sqrt((i + .5) / n); a_ = i * 2.4 + .3 * rnd(); r = .62 * h * t * d.get('abre', .62); y = hj + h * (1 - .45 * t * t) * (.86 + .14 * rnd()); x, z = r * math.cos(a_), r * math.sin(a_) * .8; q.tubo([(0, hj * .8, 0), (x * .45, hj + (y - hj) * .55, z * .45), (x, y, z)], .0026, VER()); f, c = BLA(); flor(q, x, y, z, .034 + .016 * rnd(), f, c, (x * 2.2 / h, -(z * 2.2 / h + .55), .9 - .5 * t))
    l = []
    for i in range(int(n * 1.2)): a_ = i * 2.4 + 1; v = Vector((math.cos(a_) * .7, math.sin(a_) * .7, .8)); l.append((Vector(q.p(0, hj, 0)) + v * h * (.28 + .3 * rnd()), v, .045, .008, .17 * h / .5))
    hojas(q, l)
def corona(q, d):
    """Corona de flores en su caballete, con cinta."""
    R_, y = d.get('radio', .36), d.get('alto', 1.28); w = M('#5a3a22', .6, 'madera'); [q.tubo([(s * .05, y + R_ + .06, -.05), (s * .34, 0, .06)], .012, w) for s in (-1, 1)]; q.tubo([(0, y + R_, -.06), (0, 0, -.42)], .012, w)
    l = []
    for i in range(150): a_ = i * 2.39996; k = R_ + .085 * math.cos(i * 1.7); l.append((q.p(k * math.cos(a_), y + k * math.sin(a_), .01), (math.cos(a_ + 1.3), -.5, math.sin(a_ + 1.3)), .035, .010, .11))
    hojas(q, l)
    for i in range(d.get('cuantas', 64)): a_ = i * 2 * math.pi / 32 + .1 * rnd(); k = R_ + (.045 if i % 2 else -.045) + .02 * (rnd() - .5); f, c = BLA(); flor(q, k * math.cos(a_), y + k * math.sin(a_), .055 + .02 * rnd(), .040 + .012 * rnd(), f, c, (.5 * math.cos(a_) * (1 if i % 2 else -.6), -1, .5 * math.sin(a_) * (1 if i % 2 else -.6)))
    t = M('#e9e0cc', .5, 'suave'); w_, h_ = R_ * 2 + .16, .105; f = lambda u, v: ((u - .5) * w_, y - .02 + (v - .5) * h_ + .05 * (1 - 4 * (u - .5) ** 2) * -1, .118 + .016 * math.cos((u - .5) * 3.0)); hoja(q, 40, 3, f, t, .002)
    T_X = 'DESCANSE EN PAZ'; n = len(T_X); k = M('#3a1420', .6)
    for i, l in enumerate(T_X):
        if l == ' ': continue
        u = .5 + (i - (n - 1) / 2) / n * .84; x, yy, z = f(u, .5); inc = math.degrees(math.atan((f(u + .01, .5)[1] - f(u - .01, .5)[1]) / (.02 * w_))); o = letrero('p', l, q.p(x, yy, z + .004), .062, k, q.g, (math.pi / 2, R(-inc), q.a), .0012)
    for s in (-1, 1): hoja(q, 4, 16, lambda u, v: (s * (R_ + .05 + .05 * v) + (u - .5) * .075, y - .05 - .42 * v, .09 + .018 * math.sin(v * 9 + s)), t, .002)
def silla_plegable(q, d):
    """Silla plegable de lámina roja, con tubo y roces."""
    m = M(d.get('color', '#a3231b'), .34, 'chapa_vieja'); t = M('#8f2019', .32); s = .455
    for x in (-.205, .205): q.tubo([(x, .012, .245), (x, .455, -.055), (x, .88, -.205)], .0115, t); q.tubo([(x * .9, .012, -.235), (x * .9, .44, .165)], .0115, t); q.cil(x * .96, .30, .05, .014, .03, M('#b9b4a8', .35, m=1), eje='x')
    hoja(q, 14, 14, lambda u, v: ((u - .5) * .385, s + .006 - .012 * math.cos((u - .5) * 3.1) * math.sin(v * 3.1), .195 - .39 * v), m, .008); q.caja(0, s - .006, .195, .385, .022, .012, m, .005)
    hoja(q, 14, 8, lambda u, v: ((u - .5) * .395, .655 + .205 * v, -.128 - .072 * v - .028 * math.cos((u - .5) * 3.0)), m, .007); [q.cil(0, y, z, .0095, .40, t, eje='x') for y, z in ((.10, .185), (.10, -.165), (.872, -.212))]
def mesa_altar(q, d):
    """Mesa del altar con mantel blanco bordado."""
    w, l, h = d.get('ancho', 1.0), d.get('largo', .52), d.get('alto', .80); mesa_mantel(q, dict(ancho=w, largo=l, alto=h, cae=.50, color='#d9cfba', tela='suave')); b = M('#a8322a', .8); v_ = M('#3c6b3a', .8); r_ = M('#c98a2e', .8)
    for i in range(13): x = -w / 2 + .055 + i * (w - .11) / 12; q.bola(x, h - .36, l / 2 + .022, .017, (b, r_)[i % 2], (1, 1, .3)); [q.bola(x + s * .022, h - .378, l / 2 + .022, .010, v_, (1.5, .7, .3)) for s in (-1, 1)]
    q.caja(0, h - .425, l / 2 + .020, w - .02, .010, .004, b, 0); q.caja(0, h - .30, l / 2 + .018, w - .02, .006, .004, b, 0)
def olla(q, d):
    """Olla de barro roja, vidriada, con asas y café."""
    b = M('#a5401f', .22, 'suave'); k = M('#6a2412', .3, 'suave'); P_ = ((0, .050), (.02, .078), (.06, .102), (.10, .106), (.14, .092), (.165, .076), (.185, .082)); n = 40; v = [(r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n)) for y, r in P_ for i in range(n)]
    malla(q, v, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(len(P_) - 1) for i in range(n)], b); q.cil(0, .002, 0, .05, .004, k, bis=0); q.cil(0, .168, 0, .076, .004, M('#1c0c06', .08), bis=0)
    q.tubo([(.083 * math.cos(i * math.pi / 16), .186, .083 * math.sin(i * math.pi / 16)) for i in range(33)], .006, b)
    for s in (-1, 1): q.tubo([(s * .084, .158, 0), (s * .135, .150, 0), (s * .134, .100, 0), (s * .102, .082, 0)], .010, b)
    for i in range(18): a_ = i * 2 * math.pi / 18; q.bola(.1075 * math.cos(a_), .10 + .006 * (i % 2), .1075 * math.sin(a_), .0065, M('#d9a860' if i % 2 else '#33150b', .4), (1, 1, 1))
    q.tubo([(.10 * math.cos(i * math.pi / 16), .126, .10 * math.sin(i * math.pi / 16)) for i in range(33)], .0022, M('#d9a860', .4))
def reloj_pendulo(q, d):
    """Caja de reloj de pared; la esfera lleva números, y las agujas y el péndulo los mueve el motor."""
    W = M('#4a2414', .3, 'maderaZ'); k = M('#2c140b', .35, 'maderaZ'); g = ORO(); q.caja(0, .02, .045, .36, .80, .09, W, .010); q.caja(0, .455, .055, .42, .05, .12, W, .012); q.caja(0, .50, .05, .30, .05, .09, W, .014); q.bola(0, .55, .05, .026, g); [q.bola(s * .18, .505, .06, .018, g) for s in (-1, 1)]; q.caja(0, -.40, .055, .40, .045, .11, W, .012); q.caja(0, -.44, .05, .28, .05, .08, W, .014)
    q.cil(0, .19, .094, .165, .020, g, eje='z', bis=.006, v=128); q.cil(0, .19, .100, .148, .018, M('#e9dfc6', .45, 'suave'), eje='z', bis=0, v=128)
    for i in range(60): a_ = i * math.pi / 30; L = .012 if i % 5 == 0 else .006; q.caja(.138 * math.sin(a_), .19 + .138 * math.cos(a_), .1095, .0035 if i % 5 == 0 else .0015, L, .001, M('#1c130c', .6), 0, (0, 0, -i * 6))
    for i, t in enumerate(('XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI')): a_ = i * math.pi / 6; letrero('p', t, q.p(.112 * math.sin(a_), .19 + .112 * math.cos(a_), .1095), .027, M('#1c130c', .6), q.g, (math.pi / 2, R(i * 30) if abs(math.cos(a_)) > .01 or 1 else 0, q.a), .0006)
    q.caja(0, -.19, .0905, .23, .30, .004, k, 0)                                          # hueco del péndulo
    for s in (-1, 1): q.caja(s * .125, -.19, .097, .020, .335, .020, W, .005)
    for y in (-.355, -.028): q.caja(0, y, .097, .27, .020, .020, W, .005)
def cuadro_virgen(q, d):
    """Cuadro con marco dorado. imagen: junto a la lista; sin ella queda el fondo liso."""
    w, h = d['ancho'], d['alto']; g = M('#b5832f', .30, 'suave', m=.85)
    for e, b, z in ((.028, .056, .022), (.006, .018, .030), (.058, .014, .032)):
        for s in (-1, 1): q.caja(s * (w / 2 + e), 0, z / 2, b, h + 2 * e + b, z, g, .005); q.caja(0, s * (h / 2 + e), z / 2, w + 2 * e + b, b, z, g, .005)
    for a_ in (-1, 1):
        for b_ in (-1, 1): q.bola(a_ * (w / 2 + .03), b_ * (h / 2 + .03), .022, .030, g, (1, 1, .5))
    ruta = os.path.join(os.path.dirname(os.path.abspath(A[1])), d.get('imagen', '')); hay = os.path.isfile(ruta); m = mat('cuadro', (.10, .16, .15), .5); P_ = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; o = malla(q, [(x, y, .006) for x, y in P_], [(0, 1, 2, 3)], m)
    if hay:
        u = o.data.attributes.new('foto', 'FLOAT_VECTOR', 'POINT')
        for i, c in enumerate(((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0))): u.data[i].vector = c
        nt = m.node_tree; i = nt.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(ruta); t = nt.nodes.new('ShaderNodeAttribute'); t.attribute_name = 'foto'; nt.links.new(t.outputs['Vector'], i.inputs[0]); nt.links.new(i.outputs[0], next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
def cruz(q, d): h = d.get('alto', .42); W = M('#3d1e10', .38, 'maderaZ'); q.caja(0, 0, .016, .040, h, .026, W, .005); q.caja(0, h * .16, .016, h * .62, .040, .026, W, .005); g = ORO(); [q.caja(x, y, .016, .046 if x == 0 else .012, .012 if x == 0 else .046, .030, g, .003) for x, y in ((0, h / 2), (0, -h / 2), (-h * .31, h * .16), (h * .31, h * .16))]
def zocalo_pintado(q, d):
    """Zócalo pintado a lo largo de x, con franja arriba. mira a +z."""
    L, h = d['largo'], d.get('alto', 1.0); q.caja(0, h / 2, .002, L, h, .004, M(d.get('color', '#35674f'), .55, 'cal'), 0); q.caja(0, h + .025, .003, L, .055, .006, M(d.get('franja', '#8e2a20'), .55, 'cal'), 0); q.caja(0, .05, .010, L, .10, .020, M('#23382f', .5, 'suave'), .004)
def puerta_tablas(q, d):
    """Puerta de tablones pintada, con herrajes. ancho, alto; mira a +z."""
    w, h = d['ancho'], d['alto']; n = 5; m = M(d.get('color', '#8c2a20'), .5, 'chapa_vieja'); [q.caja(-w / 2 + (i + .5) * w / n, h / 2, 0, w / n - .004, h - .01, .04, m, .005) for i in range(n)]
    for y in (.28, h * .55, h - .25): q.caja(0, y, .028, w - .03, .11, .022, m, .005); [q.bola(-w / 2 + (i + .5) * w / n, y + s * .03, .041, .007, M('#2a2420', .5, m=1)) for i in range(n) for s in (-1, 1)]
    q.caja(w / 2 - .09, 1.02, .030, .045, .16, .012, M('#2a2420', .5, m=1), .003); q.tubo([(w / 2 - .09, 1.0, .036), (w / 2 - .09, 1.0, .075), (w / 2 - .17, 1.0, .080)], .009, M('#2a2420', .45, m=1))
def vigas(q, d):
    """Vigas de madera en el techo, a lo largo de x."""
    m = M('#3f2415', .6, 'maderaX'); n = d['cuantas']; [q.caja(0, d['alto'] - .07, d['z0'] + (i + .5) * (d['z1'] - d['z0']) / n, d['largo'], .14, .11, m, .010) for i in range(n)]
def noche(q, d):
    """Patio de noche tras la ventana: cielo azul, tapia, árbol y una azotea. Mira a +z."""
    q.caja(0, 1.8, -5, 14, 8, .02, M(d.get('cielo', '#1c2f5c'), .9, e=d.get('brillo', .55), capa='luna'), 0); q.caja(0, .35, -2.6, 9, 1.9, .15, M('#4a5878', .9, 'hormigon'), .01); q.caja(-1.6, 1.3, -3.6, 2.4, 1.5, .5, M('#3c4a6c', .9, 'hormigon'), .01); q.caja(-1.9, 1.75, -3.34, .34, .42, .02, M('#0c1220', .4), .004)
    k = M('#161d30', .9, 'pintura'); hj = M('#22304a', .8); ramas = [((1.0, -.5, -2.2), (.95, 1.2, -2.25), (.7, 1.9, -2.2))] + [((.82, 1.55, -2.22), (.82 + .5 * math.cos(a_), 1.95 + .25 * math.sin(a_ * 2), -2.2), (.75 + .95 * math.cos(a_), 2.15 + .5 * abs(math.sin(a_)), -2.2)) for a_ in (.2, .9, 1.7, 2.4, 3.0)]
    for i, r in enumerate(ramas): q.tubo(list(r), .05 if i == 0 else .016, k)
    l = []
    for i in range(900): r = ramas[1 + i % 5]; t = .35 + .65 * rnd(); l.append((q.p(*[r[1][j] + (r[2][j] - r[1][j]) * t + (rnd() - .5) * (.42 if j < 2 else .2) for j in range(3)]), (rnd() - .5, rnd() - .5, rnd() - .5), .05, .010, .11))
    hojas(q, l, ('#22304a', '#1b273e'))
NUEVAS = (*NUEVAS, 'ataud', 'tapa_ataud', 'borde_ataud', 'flores_ataud', 'tarima', 'candelero', 'veladora', 'ramo', 'corona', 'silla_plegable', 'mesa_altar', 'olla', 'reloj_pendulo', 'cuadro_virgen', 'cruz', 'zocalo_pintado', 'puerta_tablas', 'vigas', 'noche')
