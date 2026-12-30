"""Decorados de «Planta menos tres»: oficina, ascensor y garaje. Diseño propio.
Boceto: python planta.py <oficina|ascensor|garaje> --vista imagen.png [--muestras N]
Para el motor: python planta.py <oficina|sotano> --hornear carpeta [--tam 1] [--muestras 28]. "sotano" une ascensor y garaje: las puertas se abren de verdad."""
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'taller.py')).read())
CUAL = A[1]; HOR = op('--hornear', '')
def boceto(*a, **k):
    if not HOR: vista(*a, **k)
negro = mat('negro', (.012, .013, .018), .4); acero = mat('acero', (.55, .56, .58), .3, 1, tex=cepillado); laton = mat('laton', (.83, .50, .17), .27, 1); blanco = mat('blanco', (.50, .49, .45), .5)

if CUAL == 'oficina':   # 6,4 x 10 m; ventanal a la izquierda, ascensor al fondo
    X, Y, Z = 3.2, 10.0, 2.75
    moq = mat('moqueta', (.040, .055, .10), .95, tex=fibra); moq2 = mat('moqueta2', (.055, .085, .14), .95, tex=fibra); pared = mat('pared', (.16, .20, .30), .8, tex=pintura); techo = mat('techo', (.20, .22, .28), .9, tex=pintura); perfil = mat('perfil', (.09, .11, .16), .4)
    mesa = mat('mesa', (.34, .19, .09), .4, tex=madera((9, 1, 9))); tela = mat('silla', (.03, .17, .19), .9, tex=fibra); tela2 = mat('panel', (.10, .15, .26), .95, tex=fibra); pantalla = mat('pantalla', (.006, .008, .014), .12); papel = mat('papel', (.55, .53, .48), .8); hoja_ = mat('hojas', (.03, .11, .05), .6); rojo = mat('rojo', (.42, .05, .035), .5); amar = mat('nota', (.65, .47, .08), .7)
    for i in range(13):
        for j in range(20): caja('losa', (-3 + i * .5, .25 + j * .5, -.01), (.496, .496, .02), moq if (i + j) % 2 else moq2, 'suelo', 0)
    for i in range(6):
        for j in range(9):
            if j % 3 == 1 and i in (1, 4): continue
            caja('placa', (-2.75 + i * 1.1, .6 + j * 1.1, Z + .02), (1.08, 1.08, .03), techo, bis=.006)
    apag = mat('difusor', (.30, .33, .38), .4); enc = mat('difusorOn', (1, .80, .55), e=5.)
    for i in (1, 4):
        for j in (1, 4, 7): x, y = -2.75 + i * 1.1, .6 + j * 1.1; caja('luminaria', (x, y, Z + .03), (1.0, 1.0, .02), enc if HOR and j == 4 else apag, bis=0); [caja('lama', (x, y - .4 + k * .2, Z + .01), (1.0, .012, .04), blanco, bis=0) for k in range(5)]; [caja('lama', (x - .4 + k * .2, y, Z + .01), (.012, 1.0, .04), blanco, bis=0) for k in range(5)]
    if HOR: caja('delante', (0, -1.55, Z / 2), (2 * X, .1, Z), pared, bis=0); caja('dchaD', (X + .05, -.75, Z / 2), (.1, 1.5, Z), pared, bis=0); caja('izqD', (-X, -.75, Z / 2), (.12, 1.5, Z), pared, bis=0); caja('sueloD', (0, -.75, -.01), (2 * X, 1.5, .02), moq, 'suelo', 0); caja('techoD', (0, -.75, Z + .02), (2 * X, 1.5, .03), techo, bis=0); caja('puertaD', (1.2, -1.49, 1.02), (.92, .04, 2.04), perfil, bis=.01)
    caja('dcha', (X + .05, Y / 2, Z / 2), (.1, Y, Z), pared, bis=0); caja('zocD', (X - .01, Y / 2, .06), (.02, Y, .12), perfil, bis=.004)
    # Ventanal con ciudad de noche
    caja('antepecho', (-X, Y / 2, .35), (.12, Y, .7), pared, bis=.01); caja('repisa', (-X + .08, Y / 2, .715), (.26, Y, .03), blanco, bis=.008); caja('dintel', (-X, Y / 2, Z - .1), (.12, Y, .3), pared, bis=0)
    for k in range(8): caja('montante', (-X, .02 + k * 1.42, 1.65), (.07, .06, 1.95), perfil, bis=.008)
    caja('travesano', (-X, Y / 2, 1.9), (.05, Y, .045), perfil, bis=.006)
    for k in (0, 2, 3, 6): [caja('estor', (-X + .09, .73 + k * 1.42, Z - .28 - .045 * q), (.05, 1.30, .004), blanco, bis=0, rot=(0, R(28), 0)) for q in range((9, 14, 6, 20)[(0, 2, 3, 6).index(k)])]
    casas = mat('edificio', (.012, .018, .035), .9); vent = [mat(f'v{i}', c, e=e) for i, (c, e) in enumerate((((1, .62, .25), 2.6), ((.55, .75, 1), 1.8), ((1, .8, .5), 1.4)))]
    for k in range(15):
        y, x, h, w_ = -4 + k * 1.75 + random.random(), -11 - 9 * random.random(), 1 + 6.5 * random.random(), 1.2 + random.random(); caja('torre', (x, y, h / 2 - 3), (w_, w_, h + 5), casas, 'fuera', 0)
        for a in range(int((h + 3) / .5)):
            for b_ in range(5):
                if random.random() < .30: caja('luzv', (x + w_ / 2 + .01, y - w_ * .4 + b_ * w_ * .2, a * .5 - 2.6), (.01, .13, .2), random.choice(vent), 'fuera', 0)
    def silla(x, y, g):
        c, s = math.cos(R(g)), math.sin(R(g)); P = lambda a, b, z: (x + a * c - b * s, y + a * s + b * c, z); caja('asiento', P(0, 0, .47), (.48, .47, .08), tela, bis=.035, rot=(0, 0, R(g))); caja('respaldo', P(0, -.23, .82), (.44, .07, .52), tela, bis=.032, rot=(R(8), 0, R(g))); caja('soporte', P(0, -.27, .56), (.06, .03, .26), negro, bis=.008, rot=(0, 0, R(g))); cil('piston', (x, y, .28), .025, .34, acero)
        for k in range(5): q = R(72 * k + g); caja('aspa', (x + .15 * math.cos(q), y + .15 * math.sin(q), .09), (.3, .04, .035), negro, bis=.01, rot=(0, 0, q)); bola('rueda', (x + .29 * math.cos(q), y + .29 * math.sin(q), .04), .034, negro)
        for q in (-1, 1): caja('reposa', P(q * .27, .02, .68), (.05, .28, .03), negro, bis=.012, rot=(0, 0, R(g))); caja('brazoS', P(q * .27, .02, .57), (.03, .05, .2), negro, bis=.006, rot=(0, 0, R(g)))
    def puesto(x, y, d, lleno=1, mampara=1):
        """d=+1: quien se sienta mira hacia +Y."""
        caja('tablero', (x, y, .735), (1.5, .72, .032), mesa, bis=.008); caja('faldon', (x, y + d * .34, .52), (1.44, .02, .38), perfil, bis=.004); mampara and (caja('mampara', (x, y + d * .385, 1.02), (1.5, .035, .52), tela2, bis=.012), caja('ribete', (x, y + d * .385, 1.285), (1.5, .042, .014), acero, bis=.003))
        for q in (-.7, .7): caja('pata', (x + q, y, .36), (.04, .62, .72), perfil, bis=.006)
        if not mampara: return
        m = y + d * .17; caja('monitor', (x + .05, m, 1.06), (.62, .035, .37), negro, bis=.010); caja('cristal', (x + .05, m - d * .0185, 1.065), (.585, .002, .33), pantalla, bis=0); caja('cuelloM', (x + .05, m + d * .03, .86), (.05, .03, .22), negro, bis=.006); caja('baseM', (x + .05, m + d * .01, .757), (.24, .17, .012), negro, bis=.005)
        caja('teclado', (x + .02, y - d * .13, .76), (.43, .14, .016), negro, bis=.005); [caja('teclas', (x + .02, y - d * .13 - .045 + k * .03, .7705), (.40, .021, .006), perfil, bis=.002) for k in range(4)]; bola('raton', (x + .34, y - d * .13, .762), .5, negro, s=(.058, .1, .032))
        if lleno:
            r = random.random; cil('taza', (x - .42 + .1 * r(), y - d * .02, .795), .038, .09, random.choice((rojo, blanco, tela)), r2=.043); [caja('hojas', (x - .52 + .02 * r(), y - d * (.17 + .02 * r()), .754 + k * .003), (.21, .297, .0025), papel, bis=0, rot=(0, 0, R(-9 + 18 * r()))) for k in range(5)]
            [caja('nota', (x - .5 + k * .1, y + d * (.385 - .02), 1.12 + .05 * r()), (.076, .002, .076), random.choice((amar, papel, rojo)), bis=0, rot=(0, R(-6 + 12 * r()), 0)) for k in range(4)]; tubo('cable', [(x + .05, m + d * .05, .80), (x + .2, y + d * .3, .76), (x + .3, y + d * .33, .5), (x + .33, y + d * .30, .02)], .005, negro)
    for x, y, d in ((-1.75, 1.7, 1), (1.75, 2.5, 1), (-1.75, 4.3, 1), (1.75, 5.0, 1), (-1.75, 6.9, 1)): puesto(x, y, d); silla(x + .1 * random.random(), y - .62, random.choice((-24, 14, 30)))
    # Mesa de Nora, encarada a la cámara, con flexo encendido
    puesto(.55, 7.35, -1, 0, 0); silla(.55, 8.05, 180); [caja('hojas', (.45 + .02 * k, 7.40, .754 + k * .003), (.21, .297, .0025), papel, bis=0, rot=(0, 0, R(5 * k - 8))) for k in range(5)]; cil('taza', (.12, 7.30, .795), .038, .09, blanco, r2=.043); caja('portatil', (.62, 7.38, .762), (.33, .23, .016), perfil, bis=.005)
    bomb = mat('bombilla', (1, .60, .25), e=30); caja('baseF', (1.12, 7.45, .765), (.15, .15, .025), rojo, bis=.01); tubo('flexo', [(1.12, 7.45, .78), (1.20, 7.50, 1.10), (1.02, 7.40, 1.32)], .009, laton); cil('campana', (.96, 7.37, 1.30), .095, .13, rojo, rot=(0, R(-24), 0), r2=.035, bis=.004); bola('bombilla', (.93, 7.37, 1.25), .035, bomb)
    # Mesa en primer término con interfono
    caja('mesaP', (.15, .52, .735), (1.7, .75, .035), mesa, bis=.01); caja('interB', (.30, .62, .80), (.21, .20, .06), negro, bis=.014, rot=(R(14), 0, R(8))); [caja('rejilla', (.245 + .001 * k, .555 + .017 * k, .8135 + .0042 * k), (.085, .006, .012), perfil, bis=.001, rot=(R(14), 0, R(8))) for k in range(7)]
    [caja('botonI', (.335 + .03 * a, .575 + .032 * b + .004 * a, .818 + .008 * b), (.022, .022, .014), blanco, bis=.004, rot=(R(14), 0, R(8))) for a in range(3) for b in range(3)]; led = mat('led', (1, .10, .04), e=40); bola('ledI', (.262, .692, .848), .0085, led); caja('auricular', (.15, .63, .845), (.052, .22, .035), negro, bis=.015, rot=(R(12), 0, R(8))); tubo('rizo', [(.15, .53, .82), (.02, .45, .76), (-.06, .60, .757), (.10, .76, .757), (.24, .73, .79)], .0055, negro)
    cil('lapicero', (-.22, .70, .80), .04, .1, tela); [cil('lapiz', (-.22 + .012 * k, .70, .87), .004, .16, m_, rot=(R(6 * k - 9), R(5 * k), 0)) for k, m_ in enumerate((amar, rojo, blanco, negro))]; caja('libreta', (-.42, .50, .765), (.16, .22, .02), rojo, bis=.004, rot=(0, 0, R(-14)))
    # Fondo: mampara de cristal y ascensor
    caja('fondo', (0, Y + .05, Z / 2), (2 * X, .1, Z), pared, bis=0); caja('zocF', (0, Y - .01, .06), (2 * X, .02, .12), perfil, bis=.004); puertaA = mat('puertaA', (.50, .52, .55), .35, 1, tex=cepillado)
    for q in (-1, 1): caja('hojaA', (-1.0 + q * .27, Y - .02, 1.05), (.535, .03, 2.1), puertaA, 'resto', .004); caja('jambaA', (-1.0 + q * .62, Y - .03, 1.1), (.14, .07, 2.2), acero, bis=.01)
    caja('dintelA', (-1.0, Y - .03, 2.23), (1.38, .07, .22), acero, bis=.01); caja('marcador', (-1.0, Y - .068, 2.23), (.30, .01, .12), negro, bis=.003); letrero('num', '4', (-1.0, Y - .075, 2.23), .10, mat('cifra', (1, .30, .05), e=14)); caja('placaB', (-.20, Y - .015, 1.1), (.09, .02, .17), acero, bis=.004); cil('botonA', (-.20, Y - .03, 1.12), .018, .01, mat('botonL', (1, .55, .18), e=18), rot=(R(90), 0, 0), bis=0)
    letrero('salida', 'SALIDA', (.75, Y - .045, 2.42), .10, mat('verdeL', (.08, 1, .35), e=6)); caja('cajaS', (.75, Y - .02, 2.42), (.56, .04, .17), mat('verdeO', (.01, .08, .035), .5), bis=.006)
    # Archivador, plantas, papelera, impresora, perchero
    for k in range(3): caja('archivo', (X - .28, 8.2 + k * .46, .66), (.52, .44, 1.32), perfil, bis=.012); [(caja('cajonA', (X - .545, 8.2 + k * .46, .2 + q * .32), (.02, .41, .29), pared, bis=.006), caja('tiradorA', (X - .562, 8.2 + k * .46, .28 + q * .32), (.015, .12, .015), acero, bis=.003)) for q in range(4)]
    for x, y, h in ((-2.75, 9.45, 1.25), (2.75, .9, 1.0), (-2.7, 3.0, .85)):
        cil('tiesto', (x, y, .17), .14, .34, blanco, r2=.18)
        for i in range(18): a, inc = i * 2.4, .2 + .75 * random.random(); L_ = h * (.45 + .4 * random.random()); d = Vector((math.cos(a) * math.sin(inc), math.sin(a) * math.sin(inc), math.cos(inc))); o = bola('hoja', Vector((x, y, .33)) + d * L_ * .55, .5, hoja_, s=(.085, .008, L_)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    caja('impresora', (2.8, 6.6, .55), (.62, .6, 1.1), blanco, bis=.03); caja('bandeja', (2.45, 6.6, .75), (.2, .42, .02), negro, bis=.005); cil('papelera', (2.55, 7.6, .16), .12, .32, negro, r2=.14); [bola('bolaP', (2.55 + .09 * random.random() - .04, 7.6 + .1 * random.random() - .05, .33), .045, papel) for _ in range(4)]; bola('bolaP', (2.2, 7.35, .04), .042, papel)
    for z in range(3): caja('pizarra', (X - .02, 4.1, 1.5), (.03, 1.7, 1.0), blanco, bis=.01) if z == 0 else tubo('trazo', [(X - .038, 3.5 + z * .3 + q * .17, 1.35 + z * .13 + .15 * math.sin(q * 1.4)) for q in range(6)], .006, (rojo, tela)[z - 1])
    luz('AREA', 'ciudad', (-6, 4.5, 3.2), 620, (.30, .48, 1), (0, 5, .6), shape='RECTANGLE', size=9, size_y=3); luz('AREA', 'cielo', (0, 5, 2.6), 16, (.30, .42, 1), (0, 5, 0), shape='RECTANGLE', size=6, size_y=9)
    luz('SPOT', 'flexo', (.93, 7.37, 1.24), 170, (1, .58, .24), (.6, 7.35, .74), spot_size=R(125), spot_blend=.7, shadow_soft_size=.03); luz('POINT', 'rebote', (.55, 7.45, .95), 14, (1, .60, .30), shadow_soft_size=.25); luz('AREA', 'ledL', (.27, .66, .95), .35, (1, .12, .05), (.2, .6, .7), size=.06); luz('POINT', 'botonLz', (-.2, 9.8, 1.12), 1.3, (1, .5, .2)); luz('POINT', 'salidaL', (.75, 9.7, 2.4), 2.2, (.1, 1, .4))
    boceto((.13, -.30, 1.04), (.10, 7.2, .98), 48, op('--vista', ''), foco=7.6, exposicion=.7, f=1.6)

ANTES = set(bpy.data.objects) if CUAL != 'sotano' else None
if CUAL == 'ascensor' or CUAL == 'sotano':   # 1,7 x 1,6 m; puertas en Y = 0, espejo al fondo
    X, Y, Z = .85, 1.6, 2.32
    mad = mat('nogal', (.13, .062, .034), .32, tex=madera((9, 9, .9))); marco = mat('marcoL', (.50, .40, .27), .32, 1, tex=cepillado); suel1, suel2 = mat('marmol', (.30, .25, .19), .22, tex=pintura), mat('marmol2', (.055, .035, .028), .22, tex=pintura); esp = mat('espejo', (.82, .84, .82), .02, 1); techo = mat('techo', (.13, .08, .05), .5)
    for i in range(6):
        for j in range(6): caja('losa', (-X + .142 + i * .2834, .134 + j * .267, -.01), (.281, .264, .02), suel1 if (i + j) % 2 else suel2, 'suelo', .001)
    for s in (-1, 1):
        caja('lado', (s * (X + .03), Y / 2, Z / 2), (.06, Y, Z), marco, bis=0)
        for k in range(3):
            for z, h in ((.52, .78), (1.62, 1.12)): caja('panel', (s * (X - .008), .30 + k * .50, z), (.03, .44, h), mad, bis=.012)
        caja('pasoL', (s * (X - .02), Y / 2, .06), (.04, Y, .12), marco, bis=.006); cil('baranda', (s * (X - .07), Y / 2 + .03, .98), .018, 1.35, laton, rot=(R(90), 0, 0)); [cil('anclaje', (s * (X - .035), y, .98), .010, .07, laton, rot=(0, R(90), 0)) for y in (.3, .85, 1.4)]
    caja('fondo', (0, Y + .03, Z / 2), (2 * X, .06, Z), marco, bis=0); caja('panelF', (0, Y - .008, .50), (1.60, .03, .74), mad, bis=.012); caja('espejo', (0, Y - .012, 1.60), (1.50, .012, 1.18), esp, bis=0); [caja('mE', (x, Y - .02, z), (a, .03, b), laton, bis=.006) for x, z, a, b in ((0, 2.205, 1.56, .035), (0, .995, 1.56, .035), (-.765, 1.6, .035, 1.24), (.765, 1.6, .035, 1.24))]
    cil('barandaF', (0, Y - .08, .93), .018, 1.5, laton, rot=(0, R(90), 0))
    # Techo con rosetón de luz
    caja('techo', (0, Y / 2, Z + .03), (2 * X, Y, .06), techo, bis=0); emi = mat('plafon', (1, .74, .46), e=3.2)
    for i in range(3):
        for j in range(3): caja('plafon', (-.46 + i * .46, .34 + j * .46, Z - .005), (.36, .36, .012), emi, bis=0)
    for k in range(4): caja('lamaT', (-.69 + k * .46, Y / 2, Z - .022), (.05, 1.46, .045), marco, bis=.006); caja('lamaT', (0, .11 + k * .46, Z - .022), (1.44, .05, .045), marco, bis=.006)
    # Frente: puertas, dintel con marcador y botonera
    pa = mat('hoja', (.55, .45, .32), .34, 1, tex=cepillado)
    for s in (-1, 1): caja('puerta', (s * .275, -.02, 1.03), (.548, .035, 2.06), pa, 'metal', .003); [caja('nervio', (s * (.10 + .115 * k), -.0, 1.03), (.012, .012, 1.9), laton, 'metal', .003) for k in range(4)]; caja('frente', (s * .70, -.02, Z / 2), (.30, .07, Z), marco, bis=.006)
    caja('dintel', (0, -.02, 2.20), (1.12, .07, .26), marco, bis=.006); caja('cajaM', (0, .022, 2.19), (.40, .02, .17), negro, bis=.006); HOR or letrero('cifra', '-3', (0, .036, 2.19), .13, mat('cifra', (1, .20, .03), e=7), rot=(R(90), 0, R(180)))
    caja('botonera', (.70, .022, 1.20), (.17, .014, .62), acero, bis=.005); luzb = mat('botonOn', (1, .55, .16), e=12); num = mat('num', (.02, .02, .02), .5)
    for k, t in enumerate(('0', '1', '2', '3', '4')): cil('boton', (.70, .034, .99 + k * .085), .026, .014, luzb if t == '0' else blanco, rot=(R(90), 0, 0), bis=.003); letrero('n', t, (.70, .0425, .99 + k * .085), .030, num, rot=(R(90), 0, R(180)), grueso=.0005)
    cil('alarma', (.70, .034, .925), .02, .014, mat('alarma', (.6, .04, .02), .4), rot=(R(90), 0, 0), bis=.003); [caja('rej', (.70, .031, 1.42 + .012 * k), (.09, .004, .005), negro, bis=0) for k in range(6)]
    luz('AREA', 'plafonL', (0, .8, 2.27), 17, (1, .74, .46), (0, .8, 0), size=1.25); luz('AREA', 'cifraL', (0, .08, 2.15), .8, (1, .18, .04), (0, .8, 1.2), size=.25)
    if HOR: pass
    elif '--frente' in A: vista((-.25, 1.50, 1.42), (.18, 0, 1.42), 66, op('--vista', ''), exposicion=.1)
    else: vista((.60, .16, 1.48), (-.22, 1.6, 1.36), 66, op('--vista', ''), exposicion=.1)

if CUAL == 'sotano':   # el ascensor se gira: queda detrás de sus puertas, mirando al garaje
    from mathutils import Matrix
    for o in list(bpy.data.objects): o.matrix_world = Matrix.Rotation(math.pi, 4, 'Z') @ o.matrix_world
    for o in GR: GR[o] = {'puerta': 'puertaI' if o.matrix_world.translation.x < 0 else 'puertaD', 'suelo': 'sueloC', 'espejo': 'espejo'}.get('puerta' if GR[o] == 'metal' else ('espejo' if o.name.startswith('espejo') else GR[o]), 'cabina')
    if len({'puertaI', 'puertaD'} & set(GR.values())) != 2: raise SystemExit('faltan puertas')
    DE_CABINA = set(GR)
if CUAL in ('garaje', 'sotano'):   # 12 x 26 m; el ascensor queda en Y = 0
    X, Y, Z = 6., 26., 2.7
    horm = mat('hormigon', (.21, .23, .21), .85, tex=hormigon); osc = mat('hormigonO', (.12, .135, .125), .9, tex=hormigon); suelo_ = mat('suelo', (.10, .115, .105), .38, tex=hormigon); amar = mat('amarillo', (.62, .40, .03), .6, tex=pintura); nega = mat('franja', (.018, .02, .02), .6); lin = mat('linea', (.42, .44, .38), .7, tex=pintura); tubM = mat('tuberia', (.26, .06, .035), .5, tex=pintura); tubG = mat('conducto', (.33, .36, .36), .4, .6, tex=pintura)
    b = [x for x in suelo_.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0]; r_ = ruido(suelo_.node_tree, .55, 3., a=.47, b=.56); q_ = nodo(suelo_.node_tree, 'ShaderNodeMapRange'); q_.inputs[3].default_value = .62; q_.inputs[4].default_value = .05; une(suelo_.node_tree, r_, q_.inputs[0]); une(suelo_.node_tree, q_.outputs[0], b.inputs['Roughness'])   # charcos
    caja('suelo', (0, Y / 2, -.05), (2 * X, Y, .1), suelo_, 'suelo', 0); caja('techo', (0, Y / 2, Z + .1), (2 * X, Y, .2), osc, bis=0); caja('fondo', (0, Y, Z / 2), (2 * X, .2, Z), horm, bis=0)
    for s in (-1, 1): caja('lado', (s * X, Y / 2, Z / 2), (.2, Y, Z), horm, bis=0); caja('bandaL', (s * (X - .105), Y / 2, .55), (.01, Y, .5), mat('verdeP', (.03, .17, .10), .7, tex=pintura), bis=0)
    for k in range(6):
        y = 2.6 + k * 4.2; caja('viga', (0, y, Z - .16), (2 * X, .42, .34), osc, bis=.02)
        for s in (-1, 1):
            x = s * 2.35; caja('columna', (x, y, Z / 2), (.46, .46, Z), horm, bis=.03)
            for j in range(5): caja('franja', (x, y, .13 + j * .2), (.468, .468, .1), amar if j % 2 == 0 else nega, bis=.03)
            letrero('planta', '-3', (x, y - .236, 1.75), .34, mat('num', (.45, .47, .40), .7))
            for j in range(2): yy = y + j * 2.1; caja('raya', (s * 4.4, yy, .003), (2.7, .09, .005), lin, 'suelo', 0)
    # Fluorescentes: unos encendidos y otros no
    ons = [mat(f'tuboOn{i}', (.62, 1, .74), e=22) for i in range(3)]; zona = {0: 0, 2: 1, 4: 2, 5: 2}; off = mat('tuboOff', (.3, .34, .31), .4)
    for k in range(6):
        y = 1.5 + k * 4.2; e = k not in (1, 3); caja('regleta', (0, y, Z - .07), (.16, 1.4, .06), blanco, bis=.01); [cil('tubo', (q, y, Z - .115), .016, 1.28, ons[zona[k]] if e else off, rot=(R(90), 0, 0), bis=0) for q in (-.045, .045)]
        if e: luz('AREA', f'fluor{zona[k]}', (0, y, Z - .16), (34, 0, 42, 0, 46, 60)[k], (.58, 1, .70), (0, y, 0), shape='RECTANGLE', size=.2, size_y=1.3)
    for x, r, m_ in ((-1.25, .055, tubM), (-1.05, .04, tubM), (1.3, .15, tubG)): cil('tuberia', (x, Y / 2, Z - .36 if r < .1 else Z - .5), r, Y, m_, rot=(R(90), 0, 0), bis=0); [cil('brida', (x, 1 + k * 3.1, Z - .36 if r < .1 else Z - .5), r + .018, .07, m_, rot=(R(90), 0, 0), bis=.006) for k in range(8)]
    # Coches bajo lonas
    def lona(x, y, g, c):
        M = mat('lona', c, .8, tex=pintura); bpy.ops.mesh.primitive_grid_add(x_subdivisions=70, y_subdivisions=120, size=1, location=(x, y, 0), rotation=(0, 0, R(g))); o = bpy.context.object; f = lambda q, a, b_: max(0, min(1, (q - a) / (b_ - a)))
        for v in o.data.vertices:
            a, b2 = v.co.x * 2.1, v.co.y * 4.9; q = lambda e0, e1, w_: (lambda t: t * t * (3 - 2 * t))(f(w_, e0, e1)); lado = q(0, .16, 1.0 - abs(a)); morro = q(0, .22, 2.35 - abs(b2)); m = min(lado, morro)
            perfil_ = .80 + .10 * q(-2.3, -1.2, b2) * q(-2.3, -1.6, -b2) + .52 * q(-1.75, -.75, b2) * q(-1.25, -.25, -b2) * q(.12, .42, 1.0 - abs(a)); z = m * perfil_ + .012 * m * math.sin(b2 * 5 + a * 7); pl = .035 * (1 - m) * math.sin((a if abs(b2) > 2.1 else b2) * 15 + 2 * math.sin(b2 * 3)); v.co = (a + (math.copysign(pl, a) if abs(a) > .85 else 0), b2 + (math.copysign(pl, b2) if abs(b2) > 2.1 else 0), max(.17, z)); v.co.y *= .88
        bpy.ops.object.shade_smooth(); o.data.materials.append(M); GR[o] = 'resto'
        for q in (-1, 1):
            for w_ in (-1.45, 1.5): c_, s_ = math.cos(R(g)), math.sin(R(g)); cil('rueda', (x + q * .86 * c_ - w_ * .88 * s_, y + q * .86 * s_ + w_ * .88 * c_, .30), .30, .2, negro, rot=(0, R(90), R(g)))
    lona(-3.75, 8.9, 89, (.10, .16, .22)); lona(3.75, 8.8, 91, (.34, .32, .27)); lona(-3.75, 17.3, 90, (.24, .10, .07)); lona(3.75, 4.75, 88, (.12, .20, .15))
    # Garita al fondo, extintor, cono, desagüe, carrito
    caja('garita', (3.6, 23.6, 1.1), (2.0, 1.8, 2.2), horm, bis=.03); caja('cristalG', (3.2, 22.69, 1.45), (1.0, .02, .8), mat('ventG', (1, .70, .32), e=1.6), bis=0); luz('AREA', 'garitaL', (3.2, 22.6, 1.45), 14, (1, .65, .3), (3.0, 20, .4), size=.9)
    cil('extintor', (-2.35, 2.33, .95), .065, .42, mat('extR', (.55, .03, .02), .35)); cil('boquilla', (-2.35, 2.33, 1.19), .02, .08, negro); [(cil('cono', (x, y, .24), .15, .46, mat('naranja', (.75, .16, .02), .5), r2=.025), caja('baseC', (x, y, .015), (.36, .36, .03), nega, bis=.01), cil('banda', (x, y, .27), .099, .09, lin, r2=.072)) for x, y in ((1.55, 4.3), (1.9, 5.0))]
    for k in range(14): caja('rejaD', (0, 1.0 + .0, .004), (.0, 0, 0), nega, bis=0) if k < 0 else caja('rejaD', (-.65 + k * .1, 7.0, .004), (.03, .3, .006), nega, 'suelo', 0)
    for k in range(4): tubo('gotera', [(-1.25 + .3 * k, 9 + 3 * k, Z - .4), (-1.25 + .3 * k, 9 + 3 * k, Z - .52)], .012, tubM)
    caja('flecha', (0, 5.0, .003), (.14, 1.5, .004), lin, 'suelo', 0); [caja('flecha', (q * .19, 5.62, .003), (.14, .62, .004), lin, 'suelo', 0, rot=(0, 0, R(q * 42))) for q in (-1, 1)]; letrero('salidaG', 'SALIDA', (-3.6, Y - .13, 2.2), .24, mat('verdeL', (.08, 1, .35), e=4))
    boceto((-.35, -.6, 1.25), (.12, 12, 1.05), 54, op('--vista', ''), exposicion=.35, niebla=.022, fondo=(0, 0, 0))
    if CUAL == 'sotano':
        for q in (-1, 1): caja('muro', (q * 3.46, -.03, Z / 2), (5.1, .14, Z), horm, bis=0)
        caja('muroA', (0, -.03, 2.53), (1.84, .14, .40), horm, bis=0); letrero('nivel', '-3', (1.35, .045, 1.75), .42, mat('num', (.45, .47, .40), .7), rot=(R(90), 0, R(180)))
        for o in GR:
            if o not in DE_CABINA: GR[o] = 'sueloG' if GR[o] == 'suelo' else 'garaje'

if HOR:
    L_ = lambda *n: [o for o in bpy.data.objects if o.type == 'LIGHT' and o.name.split('.')[0] in n]; M_ = lambda *n: [m for m in bpy.data.materials if m.name.split('.')[0] in n]
    if CUAL == 'oficina':
        [luz('AREA', 'techoL', (x, 5.0, 2.68), 48, (1, .80, .54), (x, 5.0, 0), size=1.0) for x in (-1.65, 1.65)]
        for o in GR:
            y = o.matrix_world.translation.y; n = o.name.split('.')[0]
            if GR[o] == 'resto' and n not in ('placa', 'luminaria', 'lama', 'dcha', 'dchaD', 'izqD', 'montante', 'pizarra', 'zocD'): GR[o] = 'delante' if .1 < y < .9 and abs(o.matrix_world.translation.x) < 1.1 and n not in ('estor', 'sueloD') else 'fondo' if y > 6.4 else 'resto'
        T_ = ['noche', 'flexo', 'interfono', 'techo']
        hornear(HOR, {'noche': dict(luces=L_('ciudad', 'cielo', 'salidaL', 'botonLz'), mats=M_('v0', 'v1', 'v2', 'verdeL', 'cifra', 'botonL')), 'flexo': dict(luces=L_('flexo', 'rebote'), mats=M_('bombilla')), 'interfono': dict(luces=L_('ledL'), mats=M_('led')), 'techo': dict(luces=L_('techoL'), mats=M_('difusorOn'))},
            {'resto': (2200, T_), 'fondo': (2000, T_), 'suelo': (1100, T_), 'delante': (1300, T_), 'fuera': (900, ['noche'])}, {'noche': (.03, .05, .13)})
    else:
        def puertas(J, capa, g):   # el garaje se ilumina con las puertas abiertas; el ascensor, con ellas cerradas
            a = 0 if capa is None or g.startswith('puerta') or (capa == 'cabina' and g in ('cabina', 'sueloC', 'espejo')) else .56
            J['puertaI'].location.x, J['puertaD'].location.x = -a, a; bpy.context.view_layer.update()
        T_ = ['cabina', 'zona1', 'zona2', 'zona3']
        hornear(HOR, {'cabina': dict(luces=L_('plafonL', 'cifraL'), mats=M_('plafon', 'botonOn')), 'zona1': dict(luces=L_('fluor0'), mats=M_('tuboOn0')), 'zona2': dict(luces=L_('fluor1'), mats=M_('tuboOn1')), 'zona3': dict(luces=L_('fluor2', 'garitaL'), mats=M_('tuboOn2', 'ventG', 'verdeL'))},
            {'garaje': (2400, T_), 'sueloG': (1500, T_), 'cabina': (2000, T_[:3]), 'sueloC': (500, T_[:3]), 'puertaI': (640, T_[:2]), 'puertaD': (640, T_[:2]), 'espejo': (64, ['cabina'])}, antes=puertas)
