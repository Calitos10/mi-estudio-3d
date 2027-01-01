"""Piezas del submarino: puerta estanca con ojo de buey, tramo de pasillo, galería del pozo, camarote, compuerta acorazada, manómetro y salas en sección.
Capas: azul (relleno frío), cobre (lámpara de cada puerta), rojo (emergencia), ojo / ojoI / ojoD (luz blanca que sale por el ojo de buey; el color se lo da el motor)."""
def nodo_ao(nt, d=.05): a = nodo(nt, 'ShaderNodeAmbientOcclusion', samples=6); a.inputs['Distance'].default_value = d; return a.outputs['AO']
def rampa(nt, x, a, b, c=0., d=1.):
    r = nodo(nt, 'ShaderNodeMapRange'); [setattr(r.inputs[i], 'default_value', v) for i, v in ((1, a), (2, b), (3, c), (4, d))]; une(nt, x, r.inputs[0]); return r.outputs[0]
def cuenta(nt, op_, a, b):
    m = nodo(nt, 'ShaderNodeMath', operation=op_); [une(nt, v, m.inputs[i]) if hasattr(v, 'links') else setattr(m.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return m.outputs[0]
def relieve(nt, b, h, fuerza=.4, dist=.004): r = nodo(nt, 'ShaderNodeBump', Strength=fuerza, Distance=dist); une(nt, h, r.inputs['Height']); une(nt, r.outputs[0], b.inputs['Normal'])
def marino(oxido=.5, chorro=.5):
    """Pintura naval: nubes, óxido que asoma en los rincones y chorretones."""
    def f(nt, b, c):
        ao = nodo_ao(nt); x = mezcla(nt, ruido(nt, 3.1, 7.), [k * .70 for k in c], [min(1, k * 1.22) for k in c]); x = mezcla(nt, ruido(nt, 60., 4., a=.60, b=.74), x, [min(1, k * 1.5 + .01) for k in c])
        rin = rampa(nt, ao, .50, .95, .22, 0.); man = cuenta(nt, 'ADD', ruido(nt, 2.7, 9., a=.66 - .16 * oxido, b=.80 - .16 * oxido), 0.); ch = ruido(nt, 7., 6., (4, 4, .32), .70 - .14 * chorro, .86 - .14 * chorro); fino = ruido(nt, 34., 6., a=.2, b=.8)
        m = cuenta(nt, 'MULTIPLY', cuenta(nt, 'MAXIMUM', man, cuenta(nt, 'MAXIMUM', cuenta(nt, 'MULTIPLY', ch, .75), cuenta(nt, 'MULTIPLY', rin, 2.2 * oxido))), rampa(nt, fino, 0., .5, .45, 1.15)); ox = mezcla(nt, ruido(nt, 19., 6.), (.060, .022, .012), (.30, .105, .036))
        x = mezcla(nt, rampa(nt, m, .25, .62), x, ox); x = mezcla(nt, 1., x, mezcla(nt, rampa(nt, ao, .25, 1.), (.28, .28, .30), (1, 1, 1)), 'MULTIPLY'); une(nt, x, b.inputs['Base Color']); relieve(nt, b, cuenta(nt, 'ADD', cuenta(nt, 'MULTIPLY', m, .7), cuenta(nt, 'MULTIPLY', fino, .25)), .45, .003)
    return f
def patina(nt, b, c):
    """Latón: brillo desigual, pátina oscura en los rincones y algo de verdín."""
    ao = nodo_ao(nt, .025); x = mezcla(nt, ruido(nt, 11., 6.), [k * .72 for k in c], [min(1, k * 1.2) for k in c]); x = mezcla(nt, rampa(nt, ao, .35, .9), (.085, .045, .015), x); une(nt, mezcla(nt, ruido(nt, 8., 7., a=.66, b=.78), x, (.055, .11, .085)), b.inputs['Base Color']); relieve(nt, b, ruido(nt, 90., 3.), .12, .0015)
TEX.update(marino=marino(.5, .5), marino_viejo=marino(.9, .9), marino_limpio=marino(.22, .25), patina=patina)
LAT, LAT2, VERDE, ACERO_, ACERO2, NAR = '#b98032', '#8c5c22', '#0d5860', '#27475a', '#1a303d', '#c8541a'
def circ(r, n=48, x=0, y=0): return [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def remaches(q, pts, z, r, m, eje='z'): # cabezas redondas, todas en una malla
    for x, y in pts:
        v = [(x, y, z + r * .62)]; n = 8
        for a_, k in ((.55, .52), (1., 0.)): v += [(x + r * a_ * math.cos(2 * math.pi * i / n), y + r * a_ * math.sin(2 * math.pi * i / n), z + r * k) for i in range(n)]
        lote(q, v, [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)] + [[1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n] for i in range(n)], m)
def anilla(q, R_, r, x, y, z, m, n=48): bpy.ops.mesh.primitive_torus_add(major_radius=R_ * q.e, minor_radius=r * q.e, major_segments=n, minor_segments=12, location=q.p(x, y, z), rotation=(R(90), 0, q.a)); return fin(bpy.context.object, 'p', m, q.g, 0)
def volante(q, x, y, z, r, m, radios=5, k=None, eje=.13):
    anilla(q, r, r * .085, x, y, z, m, 56); q.cil(x, y, z - eje / 2, r * .15, eje, m, eje='z'); q.cil(x, y, z + .005, r * .22, .035, m, eje='z', bis=.008); q.bola(x, y, z + .02, r * .12, k or m, (1, 1, .6))
    for i in range(radios): a = math.pi / 2 + i * 2 * math.pi / radios; q.tubo([(x + r * .14 * math.cos(a), y + r * .14 * math.sin(a), z), (x + r * .55 * math.cos(a), y + r * .55 * math.sin(a), z - r * .05), (x + r * .97 * math.cos(a), y + r * .97 * math.sin(a), z)], r * .055, m); q.bola(x + r * math.cos(a), y + r * math.sin(a), z, r * .115, m)
OJO_Y, OJO_R, PASO_M, ALTO_M = 1.60, .215, 2.6, 3.0
def puerta_estanca(q, d):
    """Trozo de pared de 2,6 x 3 m con su puerta. Mira a +z; suelo en y = 0. capa: la de la luz del ojo de buey. sencilla: versión para verla de lejos."""
    s_ = d.get('sencilla'); W, H = PASO_M, ALTO_M; P = M(ACERO_, .55, 'marino', .35); P2 = M(ACERO2, .6, 'marino_viejo', .35); V = M(VERDE, .42, 'marino', .25); V2 = M('#0a3f48', .45, 'marino_viejo', .3); L = M(LAT, .26, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1); K = M('#0c1216', .7); C = M('#8a4a24', .35, 'patina', 1); capa = d.get('capa', 'ojo')
    cap_ = d.get('capa_cobre', 'cobre'); lam = M('#ffbe7a', .4, e=d.get('brillo', 26), capa=cap_)
    if s_:
        perfil(q, [[(W / 2, 0), (W / 2, H), (-W / 2, H), (-W / 2, 0)], circ(OJO_R, 14, 0, OJO_Y)], -.06, .06, P, .001); q.caja(-W / 2, H / 2, .05, .16, H, .11, P2, 0); q.caja(W / 2, H / 2, .05, .16, H, .11, P2, 0); q.caja(0, .5, .008, W, .05, .02, M(NAR, .5, 'marino'), 0)
        o = rizo(1.16, 2.16, .24, 0, 1.17, 3); perfil(q, [o, rizo(.96, 1.96, .18, 0, 1.17, 3)], 0, .09, V2, .002); perfil(q, [rizo(.96, 1.96, .18, 0, 1.17, 3), circ(OJO_R, 14, 0, OJO_Y)], 0, .045, V, .001); perfil(q, [circ(OJO_R + .085, 16, 0, OJO_Y), circ(OJO_R, 14, 0, OJO_Y)], .03, .07, L, .002)
        q.caja(0, 2.40, .09, .34, .09, .12, K, 0); q.caja(0, 2.36, .11, .26, .05, .11, lam, 0); q.cil(0, 2.80, .12, .06, W, C, eje='x', bis=0); q.cil(0, 2.64, .09, .034, W, P2, eje='x', bis=0); bpy.ops.mesh.primitive_torus_add(major_radius=.19, minor_radius=.02, major_segments=14, minor_segments=4, location=q.p(0, .90, .17), rotation=(R(90), 0, q.a)); fin(bpy.context.object, 'p', L, q.g, 0); q.caja(0, .9, .15, .36, .025, .03, L, 0); q.caja(0, .9, .15, .025, .36, .03, L, 0)
    else:
        # Pared: plancha, costillas con remaches, zócalo y pasamanos
        perfil(q, [[(W / 2, 0), (W / 2, H), (-W / 2, H), (-W / 2, 0)], rizo(1.0, 2.0, .20, 0, 1.17)], -.06, .06, P, .002)
        for s in (-1, 1): q.caja(s * W / 2, H / 2, .035, .20, H, .07, P, .008); q.caja(s * W / 2, H / 2, .085, .07, H, .05, P2, .008); remaches(q, [(s * W / 2 - s * .072, .12 + i * .145) for i in range(20)], .07, .014, P)
        for x0, x1 in ((-1.2, -.66), (.66, 1.2)):
            for y in (.52, 1.52, 2.32): q.caja((x0 + x1) / 2, y, .012, x1 - x0, .07, .024, P, .006); remaches(q, [(x0 + .05 + i * (x1 - x0 - .1) / 5, y) for i in range(6)], .024, .011, P)
            q.caja((x0 + x1) / 2, .20, .016, x1 - x0 + .1, .40, .03, P2, .008)
        q.caja(0, 2.30 + .24, .012, 1.3, .05, .024, P, .006)
        # Marco, goma y umbral
        perfil(q, [rizo(1.24, 2.24, .28, 0, 1.17), rizo(1.02, 2.02, .20, 0, 1.17)], -.02, .11, V2, .016); perfil(q, [rizo(1.06, 2.06, .22, 0, 1.17), rizo(.985, 1.985, .19, 0, 1.17)], .0, .105, V2, .01); b = rizo(1.13, 2.13, .24, 0, 1.17, 6); L_ = [0]; [L_.append(L_[-1] + math.dist(b[i], b[i - 1])) for i in range(1, len(b))]; n = 44; pts = []
        for k in range(n): t = (L_[-1] + math.dist(b[0], b[-1])) * k / n; i = next((i for i in range(1, len(b)) if L_[i] >= t), None); pts.append(b[-1] if i is None else tuple(b[i - 1][j] + (b[i][j] - b[i - 1][j]) * (t - L_[i - 1]) / max(1e-6, L_[i] - L_[i - 1]) for j in (0, 1)))
        remaches(q, pts, .09, .014, V2)
        # Hoja: plancha, refuerzo en relieve y nervios
        perfil(q, [rizo(.97, 1.97, .185, 0, 1.17), circ(OJO_R, 48, 0, OJO_Y)], -.03, .085, V, .014); perfil(q, [rizo(.84, 1.84, .15, 0, 1.17), rizo(.78, 1.78, .13, 0, 1.17)], .05, .018, V, .006)
        for y in (.36, .60): q.caja(0, y, .062, .70, .045, .03, V, .010)
        for s in (-1, 1): # cerrojos de palanca y bisagras
            for y in (.42, 1.17, 1.92): q.cil(s * .475, y, .085, .030, .05, L2, eje='z'); q.caja(s * .515, y + .012, .115, .15, .036, .022, L2, .008, (0, 0, s * 14)); q.bola(s * .59, y + .03, .118, .019, L)
        for y in (.62, 1.72): q.cil(-.60, y, .105, .030, .20, V2); q.caja(-.53, y, .095, .17, .085, .03, V2, .008)
        # Ojo de buey: cuerpo de latón en dos escalones, pernos y bisagra
        perfil(q, [circ(OJO_R + .105, 64, 0, OJO_Y), circ(OJO_R + .004, 64, 0, OJO_Y)], .03, .05, L2, .010); perfil(q, [circ(OJO_R + .060, 64, 0, OJO_Y), circ(OJO_R - .012, 64, 0, OJO_Y)], .03, .085, L, .014); perfil(q, [circ(OJO_R + .012, 64, 0, OJO_Y), circ(OJO_R - .014, 64, 0, OJO_Y)], -.05, .10, K, .003)
        for i in range(8): a = math.pi / 8 + i * math.pi / 4; x, y = (OJO_R + .083) * math.cos(a), OJO_Y + (OJO_R + .083) * math.sin(a); o = q.cil(x, y, .087, .0175, .018, L, eje='z', bis=.003); q.cil(x, y, .099, .009, .010, L2, eje='z', bis=.002)
        q.caja(.335, OJO_Y, .085, .05, .11, .04, L, .010); q.cil(.352, OJO_Y, .10, .014, .13, L2)
        # Volante, su caja y la placa de latón (el texto lo pone el motor)
        q.cil(0, .90, .075, .085, .05, V2, eje='z', bis=.01); volante(q, 0, .90, .20, .185, L, 5, L2, .15)
        perfil(q, [rizo(.40, .135, .018, 0, 1.245)], .05, .016, L, .005); [q.cil(s * .178, 1.245, .068, .0085, .008, L2, eje='z', bis=.002) for s in (-1, 1)]; perfil(q, [rizo(.46, .165, .02, 0, 1.985)], .05, .014, K, .004)
        # Lámpara de la puerta: caja, rejilla y cristal
        q.caja(0, 2.455, .06, .40, .05, .13, L2, .012); q.bola(0, 2.395, .085, .062, lam, (2.0, .78, .78)); [q.tubo([(x, 2.43, .085 + .06), (x, 2.335, .085 + .036), (x, 2.335, .085 - .036), (x, 2.43, .03)], .005, L2) for x in (-.10, -.035, .035, .10)]; q.tubo([(-.14, 2.36, .14), (.14, 2.36, .14)], .005, L2)
        # Tuberías y cables que siguen en el tramo de al lado
        for y, z, r, m in ((2.80, .13, .058, C), (2.655, .085, .032, P2), (2.93, .07, .036, P2)): q.cil(0, y, z, r, W, m, eje='x', bis=0)
        for x in (-.92, .92): q.cil(x, 2.80, .13, .078, .05, L2, eje='x', bis=.008); q.caja(x, 2.74, .05, .05, .34, .05, P2, .008)
        q.tubo([(.78, 2.66, .10), (.78, 2.40, .07), (.78, 1.9, .05), (.78, 1.05, .05)], .012, K); q.caja(.78, 1.0, .05, .13, .20, .07, P2, .012); q.cil(.78, 1.03, .09, .022, .03, L, eje='z'); q.cil(.78, .95, .09, .010, .02, M('#a52a18', .4), eje='z')
        suelta_lotes(q)
    # Disco de luz: lo que sale del camarote hacia fuera
    o = q.cil(0, OJO_Y, -.035, OJO_R - .004, .004, M('#ffffff', .5, e=7, capa=capa), eje='z', bis=0); o.name = 'disco'; GR[o] = 'apoyo'; o.visible_shadow = False
    q.luz(0, OJO_Y, -.03, d.get('fuerza_ojo', 16), '#ffffff', capa, (0, OJO_Y - .25, 1), 2 * OJO_R, 'AREA'); LUC[capa][-1].data.shape = 'DISK'
    for k in d.get('vecinas', (-1, 0, 1)): q.luz(k * W, 2.33, .24, d.get('fuerza_cobre', 9), '#ff9a4c', cap_, tam=.09)
def rejilla(q, x0, x1, z0, z1, m, paso=.045, alto=.03, y=0):
    """Suelo de pletinas con su marco."""
    n = round((z1 - z0) / paso); cajas(q, [((x0 + x1) / 2, y - alto, z0 + (i + .5) * (z1 - z0) / n, x1 - x0, alto, .011) for i in range(n)], m); k = round((x1 - x0) / .17); cajas(q, [(x0 + i * (x1 - x0) / k, y - alto, (z0 + z1) / 2, .009, alto - .004, z1 - z0) for i in range(k + 1)], m)
def pasillo_submarino(q, d):
    """Tramo de pasillo de 2,6 m a lo largo de z, con una puerta a cada lado, suelo de rejilla y techo con tuberías."""
    X, H, W = d.get('mitad', 1.25), ALTO_M, PASO_M; P2 = M(ACERO2, .6, 'marino_viejo', .35); P = M(ACERO_, .55, 'marino', .35); N = M(NAR, .5, 'marino', .1); K = M('#0a0e12', .8); L2 = M(LAT2, .36, 'patina', 1); C = M('#8a4a24', .35, 'patina', 1)
    for s, c in ((-1, 'ojoI'), (1, 'ojoD')): puerta_estanca(Pz({'pos': [s * X, 0, 0], 'giro': -s * 90}, 'cuerpo'), {'capa': c, 'vecinas': (-2, -1, 0, 1, 2), **d})
    g = q.g; q.g = 'suelo'; B = M('#3a4a54', .42, 'marino', .6)
    for s in (-1, 1): q.caja(s * (X - .20), .0, 0, .07, .075, W, N, .006); q.caja(s * (X - .075), -.01, 0, .17, .05, W, P2, .004)
    rejilla(q, -X + .235, X - .235, -W / 2, W / 2, B); q.caja(0, -.02, -W / 2 + .02, 2 * X - .5, .06, .05, P2, .004)
    q.caja(0, -.50, 0, 2 * X, .02, W, K, 0); [q.cil(x, -.25, 0, r, W, m, eje='z', bis=0) for x, r, m in ((-.55, .09, C), (-.25, .05, P2), (.15, .07, P2), (.6, .10, C))]
    q.g = 'cuerpo'; q.caja(0, H + .03, 0, 2 * X + .1, .06, W, P, 0); q.caja(0, H - .07, -W / 2, 2 * X, .16, .12, P2, .012); q.caja(0, H - .07, W / 2, 2 * X, .16, .12, P2, .012)
    for x, y, r, m in ((-.72, .17, .085, C), (-.48, .12, .045, P2), (.50, .13, .055, P2), (.74, .18, .095, P)): q.cil(x, H - y, 0, r, W, m, eje='z', bis=0); q.cil(x, H - y, -.5, r * 1.28, .05, L2, eje='z', bis=.006); q.cil(x, H - y, -.43, r * 1.28, .04, L2, eje='z', bis=.006)
    q.caja(0, H - .05, 0, .22, .08, 1.25, P2, .012); q.caja(0, H - .095, 0, .13, .02, 1.12, M('#bfe6ff', .4, e=5, capa='azul'), .004)
    q.cil(0, H - .05, .92, .085, .10, L2); q.bola(0, H - .13, .92, .065, M('#ff3018', .4, e=22, capa='rojo'), (1, 1.1, 1)); [q.tubo([(.085 * math.cos(a), H - .08, .92 + .085 * math.sin(a)), (.07 * math.cos(a), H - .19, .92 + .07 * math.sin(a)), (0, H - .215, .92)], .005, L2) for a in (0, 1.57, 3.14, 4.71)]
    for k in (-2, -1, 0, 1, 2): q.luz(0, H - .12, k * W, d.get('azul', 13), '#8fd0e6', 'azul', (0, 0, k * W), .2, 'AREA'); q.luz(0, H - .26, .92 + k * W, d.get('rojo', 22), '#ff2a14', 'rojo', tam=.07)
    a = Pz({}, 'apoyo'); # los tramos de al lado: dan sombra y rebote, no se guardan
    for s in (-1, 1): [a.caja(k * (X + .03), H / 2, s * W, .06, H, W, P, 0) for k in (-1, 1)]; a.caja(0, H + .03, s * W, 2 * X, .06, W, P, 0); a.caja(0, -.05, s * W, 2 * X, .02, W, P2, 0)
    q.g = g
def galeria(q, d):
    """Un piso del pozo: pared con puerta, suelo de rejilla y barandilla naranja. Mira a +z."""
    s_ = d.get('sencilla'); W, H, F = PASO_M, d.get('alto', 3.2), d.get('fondo', 1.5); g = q.g; q.g = 'cuerpo'; puerta_estanca(Pz({}, 'cuerpo'), {'capa': 'ojo', 'vecinas': (-2, -1, 0, 1, 2), **d}); P2 = M(ACERO2, .6, 'marino_viejo', .35); N = M(NAR, .5, 'marino', .1); B = M('#3a4a54', .42, 'marino', .6)
    q.caja(0, H - .07, -.0, W, H - ALTO_M + .06, .12, P2, .0); q.caja(0, -.07, F, W, .15, .05, N, 0 if s_ else .006); q.caja(0, -.10, F - .05, W, .03, .10, P2, 0); q.caja(-W / 2 + .03, -.10, F / 2, .06, .14, F, P2, 0)
    if s_: q.caja(0, -.015, F / 2, W, .03, F, M('#26333b', .5, 'marino', .6), 0)
    else: rejilla(q, -W / 2, W / 2, .02, F - .04, B, .05); q.cil(.9, -.16, F * .5, .05, F, P2, eje='z', bis=0)
    for y, r in ((1.04, .026), (.70, .016), (.38, .016)): (q.caja(0, y, F - .03, W, r * 2, r * 2, N, 0) if s_ else q.cil(0, y, F - .03, r, W, N, eje='x', bis=0))
    for x in ((-W / 2 + .02,) if s_ else (-W / 2 + .02, -W / 4 + .01, 0, W / 4)): (q.caja(x, .5, F - .03, .05, 1.05, .05, N, 0) if s_ else (q.cil(x, .5, F - .03, .019, 1.05, N, bis=0), q.cil(x, .04, F - .03, .035, .03, N)))
    for k in (-2, -1, 0, 1, 2): q.luz(k * W, H - .28, .75, d.get('rojo', 7), '#ff2a14', 'rojo', tam=.08)
    q.luz(0, 2.2, 9, d.get('azul', 520), '#7fc4dc', 'azul', (0, 1.2, 0), 7, 'AREA'); q.luz(0, 9, 7, d.get('azul', 520) * .6, '#9fd4e6', 'azul', (0, 1.2, 0), 5, 'AREA')
    a = Pz({}, 'apoyo'); a.caja(0, H - .02, F / 2, W * 5, .03, F, P2, 0); a.caja(0, -H, -.05, W * 5, H, .06, P2, 0)
    for s in (-1, 1): a.caja(s * W * 1.5, ALTO_M / 2, -.03, W * 2, ALTO_M, .06, P2, 0)
    q.g = g
def manta(q, d, partes, e, o_):
    """Manta que cae sobre el cuerpo: se calcula la altura del durmiente y se suaviza."""
    import numpy as np
    V_ = np.array([(P[i] * e + o_[0], P[i + 1] * e + o_[1], P[i + 2] * e + o_[2]) for p in partes for P in (p['pos'],) for i in range(0, len(P), 3)]); x0, x1, z0, z1 = d['manta']; n, r = 150, 84; base = d['colchon']; H_ = np.full((n + 1, r + 1), base)
    ix = np.clip(((V_[:, 0] - x0) / (x1 - x0) * n).round().astype(int), -1, n + 1); iz = np.clip(((V_[:, 2] - z0) / (z1 - z0) * r).round().astype(int), -1, r + 1); k = (ix >= 0) & (ix <= n) & (iz >= 0) & (iz <= r); np.maximum.at(H_, (ix[k], iz[k]), V_[k, 1])
    for _ in range(5): H_ = np.maximum.reduce([H_, np.roll(H_, 1, 0), np.roll(H_, -1, 0), np.roll(H_, 1, 1), np.roll(H_, -1, 1)])
    for _ in range(26): G_ = np.pad(H_, 1, mode='edge'); H_ = np.maximum(H_ * .0, (G_[1:-1, 1:-1] * 2 + G_[:-2, 1:-1] + G_[2:, 1:-1] + G_[1:-1, :-2] + G_[1:-1, 2:]) / 6)
    X_, Z_ = np.meshgrid(np.linspace(x0, x1, n + 1), np.linspace(z0, z1, r + 1), indexing='ij'); pl = .010 * np.sin(X_ * 21 + 3 * np.sin(Z_ * 7)) + .008 * np.sin(Z_ * 34 + X_ * 9 + 2 * np.sin(X_ * 5)) + .006 * np.sin(X_ * 47 - Z_ * 23); H_ = H_ + .016 + pl * np.clip((H_ - base) * 9 + .35, 0, 1)
    bo = np.minimum(Z_ - z0, z1 - Z_); H_ -= np.clip(.05 - bo, 0, .05) * 4.2
    v = [(float(X_[i, j]), float(H_[i, j]), float(Z_[i, j])) for j in range(r + 1) for i in range(n + 1)]; o = malla(q, v, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(r) for i in range(n)], M(d.get('color_manta', '#2456a8'), .92, 'tejido')); g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = .012; g.offset = 1; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='g')
    # Doblez de arriba, en color claro
    j0 = [(float(x0 + .03), float(np.interp(z, Z_[0], H_[3])) + .012, float(z)) for z in np.linspace(z0, z1, 40)]
    q.tubo(j0, .022, M('#dfe7ee', .9, 'tejido')); [q.tubo([(x + dx, y - .004, z) for x, y, z in j0], .020, M('#dfe7ee', .9, 'tejido')) for dx in (.03, .055)]
def camarote(q, d):
    """El cuarto que hay detrás de una puerta: z de -0,1 a -3,1. Litera a lo largo de z con alguien dormido, lámpara, balda y ojo de buey al mar."""
    g = q.g; q.g = 'cuarto'; X, H, F = 1.2, 2.45, 3.1; P = M('#2f5563', .6, 'marino_limpio', .1); P2 = M(ACERO2, .6, 'marino', .3); MA = M('#6b4327', .45, 'maderaZ'); L = M(LAT, .26, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1); z0 = -.1
    q.caja(0, -.02, z0 - F / 2, 2 * X, .04, F, M('#4a3526', .6, 'maderaZ'), 0); q.caja(0, H + .02, z0 - F / 2, 2 * X, .04, F, P, 0); [q.caja(s * (X + .03), H / 2, z0 - F / 2, .06, H, F, P, 0) for s in (-1, 1)]; perfil(q, [[(X, 0), (X, H), (-X, H), (-X, 0)], circ(.24, 40, -.55, 1.62)], z0 - F - .05, .05, P, .002); perfil(q, [[(X, 0), (X, H), (-X, H), (-X, 0)], circ(OJO_R + .02, 40, 0, OJO_Y)], z0 - .02, .03, P, .002)
    for s in (-1, 1): [q.caja(s * (X - .03), H / 2, z0 - .35 - i * .8, .06, H, .09, P2, .01) for i in range(4)]; q.caja(s * (X - .012), .55, z0 - F / 2, .03, 1.1, F, MA, .004)
    [q.caja(0, H - .05, z0 - .35 - i * .8, 2 * X, .10, .09, P2, .01) for i in range(4)]; [q.cil(x, H - .17, z0 - F / 2, r, F, m, eje='z', bis=0) for x, r, m in ((.85, .06, M('#8a4a24', .35, 'patina', 1)), (.68, .03, P2))]
    perfil(q, [circ(.33, 48, -.55, 1.62), circ(.235, 48, -.55, 1.62)], z0 - F, .05, L, .012); q.cil(-.55, 1.62, z0 - F - .06, .24, .01, M('#04121c', .08), eje='z', bis=0); [q.cil(-.55 + .285 * math.cos(i * math.pi / 4), 1.62 + .285 * math.sin(i * math.pi / 4), z0 - F + .055, .015, .016, L2, eje='z', bis=.003) for i in range(8)]
    # Litera: armazón, colchón, almohada. La cabeza, al fondo
    bx, bz = d.get('cama', [.52, -1.95]); q.caja(bx, .30, bz, 1.06, .12, 2.12, MA, .015); q.caja(bx - .52, .44, bz, .05, .26, 2.12, MA, .012); q.caja(bx, .60, bz - 1.04, 1.06, .75, .05, MA, .015); [q.caja(bx - .50, .15, bz + s * .98, .07, .30, .07, MA, .01) for s in (-1, 1)]; T_ = M('#e6e0d2', .9, 'tejido'); q.caja(bx, .44, bz, .94, .18, 2.02, T_, .05); q.bola(bx, .585, bz - .74, .30, M('#f4f0e6', .9, 'tejido'), (1.22, .36, .66))
    cj = Pz({'pos': [bx, 0, bz], 'giro': -90}, 'cuarto'); partes = json.load(open(os.path.join(os.path.dirname(os.path.abspath(A[1])), d['persona'])))['partes']; e, en = d.get('talla', 1.06), d.get('en', [.86, .66, 0.])
    for p in partes:
        if p['nombre'] in ('zapato', 'pantalon'): continue
        Q = p['pos']; o = malla(cj, [(Q[i] * e + en[0], Q[i + 1] * e + en[1], Q[i + 2] * e + en[2]) for i in range(0, len(Q), 3)], [p['ind'][i:i + 3] for i in range(0, len(p['ind']), 3)], M(d.get('ropa', '#d9d2c2') if p['nombre'] == 'ropa' else d.get('pelo', '#4a2c18') if p['nombre'] == 'pelo' else d.get('cejas', '#3a2212') if p['nombre'] == 'cejas' else p['color'], p['rug'], p.get('tex', 'liso')))
        if p.get('tinte'): t = o.data.color_attributes.new('tinte', 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', [k for i in range(0, len(p['tinte']), 3) for k in (*p['tinte'][i:i + 3], 1)])
        if p.get('reduce', 1) < 1: k = o.modifiers.new('d', 'DECIMATE'); k.ratio = p['reduce']; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.shade_smooth()
    manta(cj, {'manta': [-.50, 1.0, -.50, .50], 'colchon': .535, **d}, partes, e, en)
    # Balda con libros, mesilla, lámpara de latón encima de la cama, abrigo y fotos
    estante(Pz({'pos': [-X + .14, 1.45, -1.75], 'giro': 90}, 'cuarto'), {'largo': 1.1, 'colores': ['#7a2f2c', '#c99a4a', '#2f5d6b', '#d9cdb0', '#3d6a55', '#8a5a2c']}); q.caja(-.86, .36, -2.75, .50, .72, .48, MA, .012); q.caja(-.86, .55, -2.50, .40, .22, .02, MA, .006); q.bola(-.86, .55, -2.485, .018, L); taza(Pz({'pos': [-.78, .72, -2.68]}, 'cuarto'), {'color': '#d9d2c0'}); q.cil(-.98, .76, -2.72, .07, .08, L, r2=.05)
    lx, ly, lz = d.get('lampara', [-.05, 1.42, -3.05]); q.cil(lx, ly, lz, .05, .04, L, eje='z'); q.tubo([(lx, ly, lz), (lx, ly + .06, lz + .14), (lx, ly + .02, lz + .24)], .012, L); q.cil(lx, ly - .05, lz + .25, .13, .14, M('#f0c98a', .7), r2=.065, bis=.003); q.bola(lx, ly - .10, lz + .25, .05, M('#ffd9a0', .4, e=34, capa='ambar')); q.luz(lx, ly - .17, lz + .27, d.get('ambar', 26), '#ffae5c', 'ambar', tam=.07); q.luz(lx, ly + .10, lz + .30, d.get('ambar', 26) * .35, '#ffae5c', 'ambar', tam=.09)
    hoja(q, 26, 20, lambda u, v: (-X + .09 + .07 * math.sin(u * 15 + v * 2) * (.4 + v), 1.95 - v * 1.05, -.75 - .42 * u - .06 * math.sin(v * 3)), M('#1f2c3a', .95, 'tela'), .01); q.cil(-X + .06, 1.97, -.95, .012, .08, L, eje='x')
    for i, (y, z) in enumerate(((1.85, -1.3), (1.62, -1.62), (1.95, -1.95))): cuadro(Pz({'pos': [X - .035, y, z], 'giro': -90}, 'cuarto'), {'ancho': .22, 'alto': .28, 'marco': '#7a4a2d', 'colores': ['#2f6b7a', '#d9a441', '#7a2f2c'][i:] + ['#d9cdb0'] * i})
    q.luz(-.55, 1.62, z0 - F + .10, 7, '#3f8fb0', 'azul', (.3, .5, -1.5), .4, 'AREA'); q.luz(0, OJO_Y, z0 + .02, 8, '#6fb4d0', 'azul', (.2, .4, -2.4), .35, 'AREA'); q.g = g
NUEVAS += ('puerta_estanca', 'pasillo_submarino', 'galeria', 'camarote')
def compuerta_marco(q, d):
    """Mamparo con el cuello redondo de la cámara acorazada, su túnel, los pilotos y la caja del contador. Centro de la puerta en el origen; suelo en y = -1,9."""
    r, Y = 1.5, -1.9; P = M(ACERO_, .5, 'marino', .4); P2 = M(ACERO2, .55, 'marino_viejo', .4); S_ = M('#5c6b74', .34, 'marino_limpio', .8); L = M(LAT, .26, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1); K = M('#0a0e12', .8); N = M(NAR, .5, 'marino', .1); C = M('#8a4a24', .35, 'patina', 1)
    perfil(q, [[(3.6, Y), (3.6, 5.2), (-3.6, 5.2), (-3.6, Y)], circ(r + .30, 72)], -.08, .08, P, .002)
    for a, b in ((r + .62, r + .26), (r + .46, r + .10)): perfil(q, [circ(a, 96), circ(b, 96)], -.02, .16 if b > r + .2 else .30, P2 if b > r + .2 else S_, .03)
    perfil(q, [circ(r + .14, 96), circ(r + .012, 96)], -.10, .34, L2, .018); remaches(q, [((r + .54) * math.cos(i * math.pi / 18), (r + .54) * math.sin(i * math.pi / 18)) for i in range(36)], .14, .034, P)
    for i in range(12): a = math.pi / 12 + i * math.pi / 6; o = q.caja((r + .28) * math.cos(a), (r + .28) * math.sin(a), .30, .30, .24, .10, S_, .018); o.rotation_euler = (0, -a, 0); [q.cil((r + .28) * math.cos(a) + k * .085 * -math.sin(a), (r + .28) * math.sin(a) + k * .085 * math.cos(a), .355, .022, .02, L, eje='z', bis=.004) for k in (-1, 1)]
    for s in (-1, 1): # costillas, tuberías y franja de peligro
        for x in (2.55, 3.3): q.caja(s * x, 1.65, .06, .16, 7.1, .12, P2, .012); remaches(q, [(s * x + k * .12, Y + .2 + i * .3) for i in range(23) for k in (-1, 1)], .0, .020, P)
        q.cil(s * 2.92, 1.65, .16, .11, 7.1, C, bis=0); [q.cil(s * 2.92, y, .16, .15, .08, L2, bis=.01) for y in (-.6, .9, 2.4, 3.9)]
        q.caja(s * 1.95, 2.75, .05, .34, .08, .16, L2, .012); q.bola(s * 1.95, 2.66, .10, .085, M('#ffbe7a', .4, e=26, capa='cobre'), (1.6, .8, .8)); q.luz(s * 1.95, 2.55, .42, 60, '#ff9a4c', 'cobre', tam=.1)
    for y in (2.25, 4.4): q.caja(0, y, .04, 7.2, .14, .09, P2, .012); remaches(q, [(-3.4 + i * .25, y) for i in range(28)], .085, .020, P)
    # Contador: caja de latón con cinco huecos
    perfil(q, [rizo(1.86, .74, .10, 0, 3.18), rizo(1.42, .40, .03, 0, 3.18)], .0, .30, L2, .03); perfil(q, [rizo(1.58, .52, .05, 0, 3.18), rizo(1.40, .38, .03, 0, 3.18)], .10, .22, L, .012); q.caja(0, 3.18, .02, 1.5, .5, .03, K, 0); remaches(q, [(x, y) for x in (-.84, .84) for y in (2.90, 3.46)], .30, .030, L)
    # Pilotos: uno verde azulado y uno rojo
    for x, h, c, e in ((-1.18, '#19e0b4', 'verde', 30), (1.18, '#ff2a14', 'rojo', 30)): q.cil(x, 3.18, .10, .15, .18, L2, eje='z', bis=.02); q.bola(x, 3.18, .22, .105, M(h, .3, e=e, capa=c), (1, 1, .7)); q.luz(x * .9, 2.9, 1.1, 170, h, c, tam=.25)
    for c, h in (('verde', '#19e0b4'), ('rojo', '#ff2a14')): q.luz(0, 3.9, 3.2, 210, h, c, (0, 0, 0), 1.4, 'AREA'); [q.caja(s * 2.25, .2, .05, .05, 2.3, .05, M(h, .4, e=14, capa=c), .006) for s in (-1, 1)]
    # Suelo de rejilla y umbral
    q.caja(0, Y - .03, 1.6, 7.2, .03, 3.4, K, 0); rejilla(q, -3.5, 3.5, .1, 3.2, M('#3a4a54', .42, 'marino', .6), .06, .05, Y + .05); [q.caja(0, Y + .06, z, 7.2, .07, .07, N, .008) for z in (.14, 3.2)]
    # Túnel: aros que se pierden hacia dentro
    n = 64; v = [(rr * math.cos(2 * math.pi * i / n), rr * math.sin(2 * math.pi * i / n), z) for z, rr in ((-.06, r + .02), (-5., r + .02)) for i in range(n)]; malla(q, v, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], P2)
    for i in range(6): perfil(q, [circ(r + .03, 64), circ(r - .07, 64)], -.5 - i * .8, .12, S_ if i % 2 else L2, .01); i and q.luz(0, 1.1, -.4 - i * .8, 12, '#ff9a4c', 'cobre', tam=.1); q.luz(0, 1.1, -.4 - i * .8, 12, '#ff2a14', 'rojo', tam=.1)
    q.cil(0, 0, -5.1, r + .1, .1, K, eje='z', bis=0); q.luz(0, 4.6, 5, 420, '#8fd0e6', 'azul', (0, 0, 0), 4, 'AREA'); q.luz(-3, 1, 5, 120, '#6fb4d0', 'azul', (0, 0, 0), 3, 'AREA'); suelta_lotes(q)
def compuerta_hoja(q, d):
    """La puerta redonda, con las dos caras trabajadas. Centro en el origen."""
    r = 1.49; S_ = M('#56666f', .32, 'marino_limpio', .8); P = M(ACERO_, .5, 'marino', .4); P2 = M(ACERO2, .55, 'marino', .4); L = M(LAT, .26, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1); N = M(NAR, .5, 'marino', .1)
    for a, z, g, m in ((r, -.20, .20, S_), (r - .05, -.30, .12, P2), (r - .015, 0, .10, P), (1.16, .08, .07, P2), (1.06, .13, .05, P)): perfil(q, [circ(a, 96)], z, g, m, .02)
    for a, b, z, g, m in ((r, r - .10, .07, .05, L2), (1.20, 1.11, .10, .06, L), (.64, .57, .17, .05, L2)): perfil(q, [circ(a, 96), circ(b, 96)], z, g, m, .012)
    remaches(q, [(1.30 * math.cos(i * math.pi / 15), 1.30 * math.sin(i * math.pi / 15)) for i in range(30)], .10, .032, L2); remaches(q, [(.90 * math.cos(math.pi / 12 + i * math.pi / 6 + k * .09), .90 * math.sin(math.pi / 12 + i * math.pi / 6 + k * .09)) for i in range(12) for k in (-1, 1)], .18, .024, L2)
    for i in range(12): # guías de los pernos
        a = i * math.pi / 6 + math.pi / 12
        for k in (.80, 1.13): o = q.caja(k * math.cos(a), k * math.sin(a), .245, .10, .21, .13, S_, .012); o.rotation_euler = (0, -a, 0)
    q.cil(0, 0, .22, .50, .12, S_, eje='z', bis=.03); q.cil(0, 0, .30, .40, .08, L2, eje='z', bis=.02); q.cil(0, 0, .42, .09, .26, L, eje='z')
    for s in (-1, 1): q.caja(-1.62, s * .62, .07, .52, .30, .16, P2, .03); q.cil(-1.86, s * .62, .07, .12, .46, S_); q.cil(-1.86, s * .62, .07, .05, .54, L)
    # Cara de dentro
    for a, b, z, m in ((1.25, 1.15, -.36, L2), (.72, .62, -.36, S_)): perfil(q, [circ(a, 96), circ(b, 96)], z, .08, m, .012)
    for i in range(12): a = i * math.pi / 6; o = q.caja(.94 * math.cos(a), .94 * math.sin(a), -.33, .44, .09, .06, S_, .01); o.rotation_euler = (0, -a, 0)
    suelta_lotes(q); q.luz(0, 2.6, 4, 260, '#8fd0e6', 'azul', (0, 0, 0), 3, 'AREA'); [q.luz(s * 1.95, 2.55, .9, 60, '#ff9a4c', 'cobre', tam=.1) for s in (-1, 1)]; [q.luz(0, 2.8, 2.4, 240, h, c, (0, 0, 0), 1.4, 'AREA') for c, h in (('verde', '#19e0b4'), ('rojo', '#ff2a14'))]; [q.luz(0, 1.5, -3, 90, h, c, (0, 0, 0), 2, 'AREA') for c, h in (('azul', '#8fd0e6'), ('cobre', '#ff9a4c'), ('rojo', '#ff2a14'))]
def compuerta_volante(q, d): volante(q, 0, 0, 0, .40, M(LAT, .24, 'patina', 1), 6, M(LAT2, .36, 'patina', 1), .1); [q.cil(.40 * math.cos(a), .40 * math.sin(a), .06, .022, .12, M(LAT, .24, 'patina', 1), eje='z') for a in (math.pi / 2 + i * math.pi / 3 for i in range(6))]; luces_puerta(q)
def compuerta_perno(q, d): S_ = M('#8d9aa2', .22, 'cepillado', .95); q.cil(0, 0, 0, .062, .86, S_, eje='x', bis=.014); q.cil(-.36, 0, 0, .082, .05, M(LAT, .26, 'patina', 1), eje='x'); luces_puerta(q)
def luces_puerta(q): q.luz(0, 2.6, 4, 260, '#8fd0e6', 'azul', (0, 0, 0), 3, 'AREA'); [q.luz(s * 1.95, 2.55, .9, 60, '#ff9a4c', 'cobre', tam=.1) for s in (-1, 1)]; [q.luz(0, 2.8, 2.4, 240, h, c, (0, 0, 0), 1.4, 'AREA') for c, h in (('verde', '#19e0b4'), ('rojo', '#ff2a14'))]
def manometro(q, d):
    """Manómetro de latón pegado a la pared; la esfera, la aguja y el cristal los pone el motor."""
    L = M(LAT, .22, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1); C = M('#8a4a24', .35, 'patina', 1); K = M('#0c1216', .7); r = .25
    q.cil(0, 0, .05, .17, .10, L2, eje='z', bis=.01); perfil(q, [circ(r + .045, 80), circ(r - .01, 80)], .06, .09, L2, .016); perfil(q, [circ(r + .030, 80), circ(r - .004, 80)], .09, .085, L, .014); q.cil(0, 0, .085, r, .03, K, eje='z', bis=0); remaches(q, [((r + .034) * math.cos(i * math.pi / 5 + .3), (r + .034) * math.sin(i * math.pi / 5 + .3)) for i in range(10)], .148, .011, L2)
    q.cil(0, -.33, .09, .040, .14, L); q.cil(0, -.42, .09, .058, .07, L2, bis=.008); q.tubo([(0, -.44, .09), (0, -.62, .09), (.02, -.80, .075), (.02, -1.5, .07)], .030, C); q.cil(0, -.62, .14, .05, .05, L, eje='z'); volante(q, 0, -.62, .20, .075, M('#a52a18', .4, 'marino_limpio'), 4, L, .06)
    for s in (-1, 1): q.tubo([(s * .30, 0, .05), (s * .38, -.02, .05), (s * .40, .10, .05), (s * .40, 1.1, .05)], .014, L2)
    suelta_lotes(q); q.luz(0, 1.2, 1.1, 14, '#8fd0e6', 'azul', (0, 0, 0), .6, 'AREA'); q.luz(-.5, 1.3, .8, 16, '#ff2a14', 'rojo', tam=.10); q.luz(.9, .9, .6, 12, '#ff9a4c', 'cobre', tam=.08); q.luz(-1.0, .05, .35, 10, '#ffffff', 'ojo', tam=.2)
def placa_grande(q, d):
    """Placa de latón para el primer plano del grabado."""
    L = M(LAT, .24, 'patina', 1); L2 = M(LAT2, .34, 'patina', 1); V = M(VERDE, .42, 'marino', .25); q.caja(0, -.4, -.03, 2.4, 3.2, .06, V, 0); q.cil(0, -.828, .03, .204, .12, M('#0a3f48', .45, 'marino_viejo', .3), eje='z', bis=.02); volante(q, 0, -.828, .33, .444, L, 5, L2, .33); perfil(q, [rizo(.96, .40, .05)], 0, .030, L2, .010); perfil(q, [rizo(.90, .34, .035)], .02, .020, L, .006); [q.cil(s * .405, y, .040, .018, .012, L2, eje='z', bis=.004) for s in (-1, 1) for y in (-.125, .125)]; [q.caja(s * .405, y, .047, .026, .004, .002, M('#1a0f06', .8), 0, (0, 0, 30 * s + y * 200)) for s in (-1, 1) for y in (-.125, .125)]
    e_ = 2.4; oy = (OJO_Y - 1.245) * e_; perfil(q, [circ((OJO_R + .105) * e_, 128, 0, oy), circ((OJO_R + .004) * e_, 128, 0, oy)], -.05, .13, L2, .024); perfil(q, [circ((OJO_R + .060) * e_, 128, 0, oy), circ((OJO_R - .012) * e_, 128, 0, oy)], -.05, .204, L, .034); [(q.cil((OJO_R + .083) * e_ * math.cos(a), oy + (OJO_R + .083) * e_ * math.sin(a), .087, .042, .043, L, eje='z', bis=.007), q.cil((OJO_R + .083) * e_ * math.cos(a), oy + (OJO_R + .083) * e_ * math.sin(a), .114, .022, .024, L2, eje='z', bis=.005)) for a in (math.pi / 8 + i * math.pi / 4 for i in range(8))]; q.cil(0, oy, -.01, OJO_R * e_, .01, M('#05080a', .2), eje='z', bis=0); q.luz(-.6, .8, 1.2, 20, '#8fd0e6', 'azul', (0, 0, 0), .8, 'AREA'); q.luz(.3, 1.0, .5, 9, '#ff9a4c', 'cobre', tam=.10); q.luz(0, 1.3, .3, 8, '#ffffff', 'ojo', tam=.3); q.luz(-.7, 1.0, .8, 10, '#ff2a14', 'rojo', tam=.1)
# ---- Salas vistas en sección: abiertas por delante (z = 0), fondo hacia -z ----
def celda(q, w, h, f, pared, suelo):
    K = M('#c05a24', .5, 'marino', .2); S_ = M(ACERO2, .55, 'marino', .3); W_ = M(pared, .7, 'marino_limpio'); q.caja(0, h / 2, -f, w, h, .06, W_, 0); q.caja(0, .05, -f / 2, w, .10, f, M(suelo, .6, 'maderaX' if suelo == '#5a3a24' else 'marino'), 0); q.caja(0, h - .03, -f / 2, w, .10, f, S_, 0); [q.caja(s * (w / 2 - .03), h / 2, -f / 2, .07, h, f, W_, 0) for s in (-1, 1)]
    q.caja(0, .03, .03, w, .18, .05, K, .01); [q.caja(s * (w / 2 - .01), h / 2, .03, .12, h, .05, K, .01) for s in (-1, 1)]; remaches(q, [(-w / 2 + .15 + i * .25, .03) for i in range(int(w / .25))], .055, .025, S_)
def sec_camarote(q, d):
    w, h, f = 3.0, 3.0, 2.6; celda(q, w, h, f, '#2f5563', '#5a3a24'); MA = M('#6b4327', .45, 'maderaX'); L = M(LAT, .26, 'patina', 1); q.caja(.45, .45, -1.7, 2.0, .16, .95, MA, .02); [q.caja(x, .30, -1.3, .08, .5, .08, MA, .01) for x in (-.5, 1.4)]; q.caja(.45, .62, -1.7, 1.92, .18, .88, M('#e6e0d2', .9, 'tejido'), .06); q.caja(.72, .70, -1.66, 1.36, .17, .96, M(d.get('manta', '#2456a8'), .92, 'tejido'), .07); q.bola(-.28, .80, -1.7, .24, M('#f4f0e6', .9, 'tejido'), (.9, .5, 1.5)); q.caja(1.43, .70, -1.7, .06, .8, .98, MA, .02); q.caja(-.57, .80, -1.7, .06, 1.0, .98, MA, .02)
    estante(Pz({'pos': [.5, 1.75, -2.42]}, q.g), {'largo': 1.3, 'colores': ['#7a2f2c', '#c99a4a', '#2f5d6b', '#d9cdb0', '#3d6a55']}); q.caja(-1.05, .45, -2.2, .5, .7, .5, MA, .02); perfil(Pz({'pos': [-1.0, 0, -f + .04]}, q.g), [rizo(.62, 1.9, .14, 0, 1.15)], 0, .05, M(VERDE, .4, 'marino'), .01); perfil(Pz({'pos': [-1.0, 0, -f + .06]}, q.g), [circ(.17, 24, 0, 1.6), circ(.10, 24, 0, 1.6)], .02, .05, L, .01); cuadro(Pz({'pos': [1.05, 2.3, -f + .06]}, q.g), {'ancho': .34, 'alto': .26, 'marco': '#7a4a2d', 'colores': ['#2f6b7a', '#d9a441', '#7a2f2c']})
    lamp(q, .1, h - .1, -1.2, 62); q.cil(0, h - .22, -.5, .05, w, M('#8a4a24', .35, 'patina', 1), eje='x', bis=0); relleno(q, w, h); suelta_lotes(q)
def lamp(q, x, y, z, e, largo=.55): q.cil(x, y - largo / 2, z, .012, largo, M('#1a1a1a', .6)); q.cil(x, y - largo, z, .20, .16, M(LAT, .3, 'patina', 1), r2=.06, bis=.004); q.bola(x, y - largo - .08, z, .085, M('#ffffff', .4, e=30, capa='ojo')); q.luz(x, y - largo - .18, z + .05, e, '#ffffff', 'ojo', tam=.1)
def relleno(q, w, h): q.luz(0, h * .9, 6, 34 * w * h / 9, '#7fc4dc', 'azul', (0, h / 2, -1), 4, 'AREA')
def sec_ojos(q, d):
    """Sala de los ojos de buey: dos cristales enormes con el mar detrás y un banco."""
    w, h, f = 4.2, 3.0, 2.6; celda(q, w, h, f, '#27475a', '#5a3a24'); L = M(LAT, .24, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1)
    for s in (-1, 1): x = s * .98; z = Pz({'pos': [x, 1.68, -f + .03]}, q.g); z.cil(0, 0, .03, .74, .02, M('#ffffff', .2, e=1.7, capa='ojo'), eje='z', bis=0); perfil(z, [circ(.94, 56), circ(.72, 56)], .03, .14, L, .03); remaches(z, [(.84 * math.cos(i * math.pi / 6), .84 * math.sin(i * math.pi / 6)) for i in range(12)], .17, .045, L2); z.caja(0, 0, .06, 1.45, .05, .05, L2, .01); z.caja(0, 0, .06, .05, 1.45, .05, L2, .01); q.luz(x, 1.7, -f + .5, 30, '#ffffff', 'ojo', (x * .8, .6, 1), .7, 'AREA')
    q.caja(0, .48, -1.5, 3.0, .12, .6, M('#7a2f2c', .8, 'tela'), .05); [q.caja(x, .26, -1.5, .1, .36, .5, M('#6b4327', .45, 'maderaZ'), .01) for x in (-1.3, 0, 1.3)]; q.caja(0, .85, -1.22, 3.0, .5, .10, M('#7a2f2c', .8, 'tela'), .04); planta(Pz({'pos': [1.72, .1, -1.9]}, q.g), {'alto': 1.1, 'color': '#8a5a2c'}); relleno(q, w, h); suelta_lotes(q)
def sec_maquinas(q, d):
    """Sala de máquinas de siete pisos de alto: caldera con fuego, turbina, engranajes, pistones y pasarelas."""
    w, h, f = 7.4, 21.0, 4.2; K = M('#c05a24', .5, 'marino', .2); S_ = M(ACERO2, .55, 'marino_viejo', .3); P = M('#33424a', .45, 'marino_viejo', .5); C = M('#8a4a24', .30, 'patina', 1); L = M(LAT, .24, 'patina', 1); L2 = M(LAT2, .36, 'patina', 1); N = M(NAR, .5, 'marino', .1); F = M('#ffffff', .4, e=16, capa='ojo'); D_ = M('#5c6b74', .34, 'marino_limpio', .8)
    q.caja(0, h / 2, -f, w, h, .08, S_, 0); q.caja(0, .05, -f / 2, w, .1, f, S_, 0); q.caja(0, h - .03, -f / 2, w, .1, f, S_, 0); [q.caja(s * (w / 2 - .04), h / 2, -f / 2, .08, h, f, S_, 0) for s in (-1, 1)]; q.caja(0, .03, .03, w, .18, .05, K, .01); [q.caja(s * (w / 2 - .01), h / 2, .03, .12, h, .05, K, .01) for s in (-1, 1)]
    for i in range(7): q.caja(-w / 2 + .6 + i * 1.03, h / 2, -f + .10, .14, h, .12, P, 0)
    # Abajo, la caldera con tres bocas de fuego
    q.cil(0, 2.1, -2.3, 1.75, 6.0, P, eje='x', bis=.12); [q.cil(x, 2.1, -2.3, 1.82, .16, L2, eje='x', bis=.03) for x in (-2.6, -1.0, 1.0, 2.6)]
    for x in (-1.8, 0, 1.8): z = Pz({'pos': [x, 1.75, -.62]}, q.g); z.cil(0, 0, 0, .44, .03, F, eje='z', bis=0); perfil(z, [circ(.60, 40), circ(.40, 40)], -.06, .16, L2, .03); [z.caja(k * .15, 0, .05, .035, .84, .03, S_, .004) for k in (-2, -1, 0, 1, 2)]; q.luz(x, 1.7, .35, 260, '#ffffff', 'ojo', tam=.25)
    # En medio, la turbina con sus aros y un engranaje grande
    for i, r in enumerate((1.05, 1.25, 1.42, 1.52, 1.42, 1.25, 1.05)): q.cil(-2.1 + i * .62, 7.6, -2.3, r, .46, D_ if i % 2 else P, eje='x', bis=.05); q.cil(-2.1 + i * .62 + .28, 7.6, -2.3, r * .8, .12, L2, eje='x', bis=.01)
    q.cil(0, 7.6, -2.3, .22, 7.2, L, eje='x')
    for x, y, r, m in ((-1.35, 12.0, 1.45, L2), (1.02, 12.75, 1.0, D_), (2.35, 11.55, .72, L)):
        n = round(r * 15); b = [(r * (1.0 if (k // 2) % 2 else .89) * math.cos(math.pi * k / n / 1. * .5 * 1), r * (1.0 if (k // 2) % 2 else .89) * math.sin(math.pi * k / n * .5)) for k in range(4 * n)]; z = Pz({'pos': [x, y, -1.5]}, q.g); perfil(z, [b] + [circ(r * .20, 24, r * .52 * math.cos(a), r * .52 * math.sin(a)) for a in (i * math.pi * .4 for i in range(5))], -.12, .26, m, .015); z.cil(0, 0, .1, r * .20, .3, L, eje='z')
    for i, x in enumerate((-2.6, -1.3, 0, 1.3, 2.6)): dy = (.0, .35, .6, .2, .45)[i]; q.cil(x, 15.6, -2.3, .46, 1.7, P, bis=.05); q.cil(x, 16.5, -2.3, .52, .14, L2, bis=.02); q.cil(x, 17.1 + dy * .5, -2.3, .11, 1.5 + dy, D_); q.cil(x, 17.9 + dy, -2.3, .30, .18, L, bis=.03)
    for y in (4.6, 9.9, 14.2, 19.0): # pasarelas
        q.caja(0, y, -.75, w - .1, .07, 1.1, P, .01); q.caja(0, y, -.20, w - .1, .13, .05, N, .01); [q.caja(0, y + k, -.22, w - .1, .045, .045, N, 0) for k in (.45, .9)]; [q.caja(-w / 2 + .3 + i * .97, y + .45, -.22, .045, .9, .045, N, 0) for i in range(8)]
    for x, y0, y1 in ((3.1, 4.6, 9.9), (-3.1, 9.9, 14.2), (3.1, 14.2, 19.0)): [q.caja(x + k * .22, (y0 + y1) / 2, -.95, .05, y1 - y0, .05, N, 0) for k in (-1, 1)]; [q.caja(x, y0 + .15 + i * .3, -.95, .44, .035, .035, N, 0) for i in range(int((y1 - y0) / .3))]
    for x, r, m in ((-3.25, .20, C), (-2.85, .11, L2), (3.3, .17, C)): q.cil(x, h / 2, -f + .5, r, h, m, bis=0); [q.cil(x, y, -f + .5, r * 1.3, .1, L2, bis=.01) for y in range(2, 21, 3)]
    for y, z in ((5.4, -3.2), (10.9, -3.3), (14.9, -3.3)): q.cil(0, y, z, .18, w, C, eje='x', bis=0); [q.cil(x, y, z, .24, .1, L2, eje='x', bis=.01) for x in (-2, 0, 2)]
    for x, y in ((-2.4, 9.5), (.4, 9.5), (2.6, 9.5), (-1.6, 13.9), (1.9, 13.9), (-2.2, 18.7), (.8, 18.7), (-1.5, 4.35), (2.1, 4.35)): q.cil(x, y - .1, -.8, .17, .12, L2, r2=.07); q.bola(x, y - .2, -.8, .095, F); q.luz(x, y - .45, -.45, 190, '#ffffff', 'ojo', tam=.12)
    for x, y in ((-2.9, 6.4), (2.7, 6.3), (-.2, 10.9), (3.0, 16.3)): q.cil(x, y, -1.0, .24, .1, L2, eje='z', bis=.015); q.cil(x, y, -.94, .19, .02, M('#e9e0c8', .5), eje='z', bis=0)
    q.luz(0, 15, 9, 1900, '#7fc4dc', 'azul', (0, 10, -2), 9, 'AREA'); suelta_lotes(q)
NUEVAS += ('compuerta_marco', 'compuerta_hoja', 'compuerta_volante', 'compuerta_perno', 'manometro', 'placa_grande', 'sec_camarote', 'sec_ojos', 'sec_maquinas')
def escalera(q, d):
    """Un tramo de escalera metálica: sube un piso (3,2 m) hacia +x, con descansillos y barandillas. De lado a lado, centrada en el origen; el fondo es -z."""
    H, l, w = 3.2, 4.4, .95; S_ = M(ACERO2, .55, 'marino_viejo', .4); N = M(NAR, .5, 'marino', .1); B = M('#3a4a54', .42, 'marino', .6); a = math.atan2(H, l); n = 15
    for z in (.02, w): o = q.caja(0, H / 2 - .06, z, math.hypot(l, H) + .1, .20, .045, S_, .006); o.rotation_euler = (0, -a, 0)
    cajas(q, [(-l / 2 + (i + .5) * l / n, (i + .5) * H / n, w / 2, .30, .035, w - .06) for i in range(n)], B); cajas(q, [(-l / 2 + (i + .5) * l / n - .15, (i + .5) * H / n + .004, w / 2, .03, .03, w - .06) for i in range(n)], N)
    for z in (.02, w):
        for k, r in ((1.0, .024), (.55, .015)): o = q.cil(0, H / 2 + k, z, r, math.hypot(l, H), N, eje='x', bis=0); o.rotation_euler = (0, math.pi / 2 - a, 0)
        for i in range(5): x = -l / 2 + .15 + i * (l - .3) / 4; q.cil(x, (x + l / 2) * H / l + .5, z, .017, 1.0, N, bis=0)
    for s in (-1, 1): y = H if s > 0 else 0; x = s * (l / 2 + .55); q.caja(x, y - .05, w / 2, 1.1, .05, w, B, .004); q.caja(x + s * .55, y - .05, w / 2, .05, .14, w, N, .006); [q.cil(x + s * .52, y + .5, z, .019, 1.05, N, bis=0) for z in (.02, w)]; [q.cil(x + s * .52, y + k, w / 2, .02, w, N, eje='z', bis=0) for k in (.55, 1.02)]; s < 0 and q.cil(x + s * .5, H / 2, w - .05, .05, H, S_, bis=0)
    q.luz(0, 5, 7, 520, '#7fc4dc', 'azul', (0, 1.2, 0), 6, 'AREA'); q.luz(0, 9, 3, 260, '#9fd4e6', 'azul', (0, 1.2, 0), 5, 'AREA'); [q.luz(k * PASO_M, 2.33, -1.2, 16, '#ff9a4c', 'cobre', tam=.15) for k in (-2, -1, 0, 1, 2)]; [q.luz(k * PASO_M, 2.9, -.7, 7, '#ff2a14', 'rojo', tam=.1) for k in (-1, 0, 1)]
NUEVAS += ('escalera',)
def balcon(q, d):
    """Suelo de rejilla y barandilla naranja, sin pared: la salida de un pasillo al pozo."""
    W, F = PASO_M, 1.5; N = M(NAR, .5, 'marino', .1); P2 = M(ACERO2, .6, 'marino_viejo', .35); q.caja(0, -.07, F, W, .15, .05, N, .006); q.caja(0, -.10, F - .05, W, .03, .10, P2, 0); rejilla(q, -W / 2, W / 2, .02, F - .04, M('#3a4a54', .42, 'marino', .6), .05)
    for y, r in ((1.04, .026), (.70, .016), (.38, .016)): q.cil(0, y, F - .03, r, W, N, eje='x', bis=0)
    for x in (-W / 2 + .02, -W / 4 + .01, 0, W / 4, W / 2 - .02): q.cil(x, .5, F - .03, .019, 1.05, N, bis=0); q.cil(x, .04, F - .03, .035, .03, N)
    for k in (-1, 1): q.luz(k * W, 2.33, .24, 9, '#ff9a4c', 'cobre', tam=.09); q.luz(k * W, 2.9, .75, 7, '#ff2a14', 'rojo', tam=.08)
    q.luz(0, 2.2, 9, 520, '#7fc4dc', 'azul', (0, 1.2, 0), 7, 'AREA'); q.luz(0, 9, 7, 312, '#9fd4e6', 'azul', (0, 1.2, 0), 5, 'AREA'); q.luz(0, 2.4, -1.2, 20, '#ff9a4c', 'cobre', tam=.1)
NUEVAS += ('balcon',)
