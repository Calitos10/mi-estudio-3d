"""Piezas de la ciudad de noche: módulos de fachada de 3 x 3,3 m que el motor repite, calle, viaducto, tren y la ventana 404.
Capas de todas: luna, ambar (luz de dentro o de la lámpara) y sol. x derecha, y arriba, z hacia la calle; la fachada está en z = 0."""
def ladrillo(nt, b, c, w=.25, h=.075):
    """Ladrillo con junta hundida; encaja cada 3 m a lo ancho y cada 3,3 m a lo alto."""
    g = nodo(nt, 'ShaderNodeNewGeometry'); s = nodo(nt, 'ShaderNodeSeparateXYZ'); une(nt, g.outputs['Position'], s.inputs[0]); a = nodo(nt, 'ShaderNodeMath', operation='ADD'); une(nt, s.outputs[0], a.inputs[0]); une(nt, s.outputs[1], a.inputs[1]); v = nodo(nt, 'ShaderNodeCombineXYZ'); une(nt, a.outputs[0], v.inputs[0]); une(nt, s.outputs[2], v.inputs[1])
    t = nodo(nt, 'ShaderNodeTexBrick'); t.offset = .5; une(nt, v.outputs[0], t.inputs['Vector']); t.inputs['Scale'].default_value = 1; t.inputs['Brick Width'].default_value = w; t.inputs['Row Height'].default_value = h; t.inputs['Mortar Size'].default_value = .006; t.inputs['Mortar Smooth'].default_value = .25; t.inputs['Bias'].default_value = -.1
    t.inputs['Color1'].default_value = (*[x * .62 for x in c], 1); t.inputs['Color2'].default_value = (*[min(1, x * 1.35) for x in c], 1); t.inputs['Mortar'].default_value = (*[x * .42 + .018 for x in c], 1)
    x = mezcla(nt, ruido(nt, 38., 5., a=.38, b=.62), mezcla(nt, 1., t.outputs['Color'], (.66, .62, .60), 'MULTIPLY'), t.outputs['Color']); une(nt, x, b.inputs['Base Color'])
    n = ruido(nt, 60., 4.); q = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); une(nt, t.outputs['Fac'], q.inputs[0]); q.inputs[1].default_value = -1.; une(nt, n, q.inputs[2]); r = nodo(nt, 'ShaderNodeBump', Strength=.75, Distance=.010); une(nt, q.outputs[0], r.inputs['Height']); une(nt, r.outputs[0], b.inputs['Normal'])
def piedra(nt, b, c):
    """Piedra labrada: poro, manchas y algo de hollín."""
    x = mezcla(nt, ruido(nt, 9., 6.), [k * .74 for k in c], [min(1, k * 1.12) for k in c]); une(nt, mezcla(nt, ruido(nt, 120., 3., a=.36, b=.5), [k * .6 for k in c], x), b.inputs['Base Color']); r = nodo(nt, 'ShaderNodeBump', Strength=.35, Distance=.006); une(nt, ruido(nt, 70., 5.), r.inputs['Height']); une(nt, r.outputs[0], b.inputs['Normal'])
def chapa_vieja(nt, b, c):
    """Metal pintado: roces finos, óxido en gotas."""
    x = mezcla(nt, ruido(nt, 24., 5., (1, 1, .25)), [k * .72 for k in c], [min(1, k * 1.18) for k in c]); une(nt, mezcla(nt, ruido(nt, 7., 8., (3, 3, .5), .60, .72), x, (.10, .045, .022)), b.inputs['Base Color'])
def papel(nt, b, c):
    """Pared de casa con papel de rayas suaves."""
    g = nodo(nt, 'ShaderNodeNewGeometry'); s = nodo(nt, 'ShaderNodeSeparateXYZ'); une(nt, g.outputs['Position'], s.inputs[0]); m = nodo(nt, 'ShaderNodeMath', operation='SINE'); k = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); k.inputs[1].default_value = 62.; une(nt, s.outputs[0], k.inputs[0]); une(nt, k.outputs[0], m.inputs[0]); r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[1].default_value = -.3; r.inputs[2].default_value = .3; une(nt, m.outputs[0], r.inputs[0]); une(nt, mezcla(nt, r.outputs[0], [x * .80 for x in c], c), b.inputs['Base Color'])
TEX.update(ladrillo=ladrillo, piedra=piedra, chapa_vieja=chapa_vieja, papel=papel)
MW, MH = 3.0, 3.3
def muro(q, w, h, x0, x1, y0, y1, g, m, z=0):
    """Paño de w x h con un hueco; las juntas entre módulos no se ven porque no llevan bisel."""
    for a, b, c, d in ((-w / 2, x0, 0, h), (x1, w / 2, 0, h), (x0, x1, 0, y0), (x0, x1, y1, h)):
        if b - a > .001 and d - c > .001: q.caja((a + b) / 2, (c + d) / 2, z - g / 2, b - a, d - c, g, m, 0)
def cortina(q, x0, x1, y0, y1, z, m, ondas=5, recoge=0.):
    """Tela con pliegues; recoge: cuánto se cierra abajo, como atada."""
    n, r = 48, 10; v = []
    for j in range(r + 1):
        t = j / r; e = 1 - recoge * math.exp(-((t - .38) / .22) ** 2)
        for i in range(n + 1): u = i / n; v.append((x0 + (x1 - x0) * u * e, y0 + (y1 - y0) * t, z + .030 * math.sin(u * ondas * 2 * math.pi + 1.2 * math.sin(t * 2.5)) * (1 - .35 * t) + .012 * math.sin(u * ondas * 4.3 * math.pi)))
    o = malla(q, v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(r) for i in range(n)], m); g = o.modifiers.new('g', 'SOLIDIFY'); g.thickness = .006; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='g'); bpy.ops.object.shade_smooth(); return o
def cuarto(q, w, y0, y1, z0, prof, pared, suelo, techo='#d9cdb8'):
    """Habitación cerrada con las caras hacia dentro: desde fuera no se ve."""
    a, b, c, d = -w / 2, w / 2, z0, z0 - prof; P = M(pared, .85, 'papel')
    for v, m in (([(a, y0, d), (b, y0, d), (b, y1, d), (a, y1, d)], P), ([(a, y0, c), (a, y0, d), (a, y1, d), (a, y1, c)], M(pared, .85)), ([(b, y0, d), (b, y0, c), (b, y1, c), (b, y1, d)], M(pared, .85)), ([(a, y0, c), (b, y0, c), (b, y0, d), (a, y0, d)], M(suelo, .5, 'maderaX')), ([(a, y1, d), (b, y1, d), (b, y1, c), (a, y1, c)], M(techo, .9))): malla(q, v, [(0, 1, 2, 3)], m)
    q.caja(0, y0 + .05, d + .012, w, .10, .02, M('#e9dfca', .5), .003)
def ventana_madera(q, w, y0, y1, z, m):
    """Ventana de guillotina de dos hojas con cuarterones."""
    h = y1 - y0; c = (y0 + y1) / 2
    for x in (-1, 1): q.caja(x * (w / 2 - .035), c, z, .07, h, .13, m, .008)
    for y in (y0 + .035, y1 - .035): q.caja(0, y, z, w - .13, .07, .13, m, .008)
    for a, b, k in ((y0 + .07, c + .025, .012), (c - .025, y1 - .07, -.03)):
        for x in (-1, 1): q.caja(x * (w / 2 - .095), (a + b) / 2, z + k, .05, b - a, .04, m, .006)
        for y in (a + .025, b - .025): q.caja(0, y, z + k, w - .24, .05, .04, m, .006)
    q.caja(0, (c + y1 - .07) / 2, z - .03, .026, y1 - c - .09, .03, m, .005)
def casa(q, w, y0, y1, z, prof, d):
    """Interior visto desde la calle: papel, cuadro, estante con libros, lámpara de mesa y lámpara de techo encendidas."""
    su = d.get('suelta'); cuarto(q, 1.62 if su else w, .70 if su else y0, 2.84 if su else y1, z, prof, d.get('pared', '#b98a5c'), '#5a3a22'); f = z - prof; O = M('#3a2416', .5, 'maderaX'); Z = '#ffb45a'
    q.caja(-.62, y0 + 1.62, f + .02, .46, .58, .03, O, .006); q.caja(-.62, y0 + 1.62, f + .038, .37, .49, .006, M('#d8c7a0', .8), 0); q.caja(-.62, y0 + 1.55, f + .043, .37, .20, .004, M('#4f6a6a', .8), 0)
    if not su: q.caja(.66, y0 + 1.86, f + .12, .84, .035, .24, O, .005); q.caja(.66, y0 + 1.42, f + .12, .84, .035, .24, O, .005); x = .28
    for i in range(0 if su else 13):
        a = .032 + .026 * ((i * 7) % 5) / 4; h = .22 + .10 * ((i * 5) % 7) / 6; q.caja(x + a / 2, y0 + (1.4375 if i % 13 < 13 else 0) + h / 2, f + .12, a, h, .17, M(('#7c2f25', '#2f4a57', '#c9a55c', '#40573a', '#8a5a34')[i % 5], .7), .003); x += a + .004
    if not su: q.cil(.42, y0 + 1.96, f + .12, .055, .16, M('#4a7a78', .3), r2=.035); q.bola(.42, y0 + 2.12, f + .12, .11, M('#3f5f35', .8), (1, .9, 1)); q.caja(.80, y0 + 1.96, f + .12, .16, .17, .05, O, .004)
    y1 = 2.84 if su else y1; q.tubo([(0, y1, z - prof * .5), (0, y1 - .20, z - prof * .5), (0, y1 - .30, z - prof * .5)], .006, M('#1a1614', .5)); q.cil(0, y1 - .37, z - prof * .5, .19, .15, M('#e0b070', .8), r2=.09, bis=.002); q.bola(0, y1 - .44, z - prof * .5, .055, M('#ffdca0', .4, e=30, capa='ambar'))
    q.luz(0, y1 - .55, z - prof * .5, d.get('fuerza', 62), Z and '#ffb866', 'ambar', None, .10)
    q.luz(0, y1 - .10, z - .04, d.get('frente', 9), '#ffb866', 'ambar', (0, y0, z + .5), .5, 'AREA')
def fachada_ladrillo(q, d):
    """Ventana de guillotina con cortinas, alféizar y dintel de piedra. suelta: solo la ventana arrancada de su pared, para la 404."""
    L = M(d.get('color', '#5b2f22'), .82, 'ladrillo'); P = M(d.get('piedra', '#8b8478'), .75, 'piedra'); F = M(d.get('marco', '#c9c1ae'), .45, 'chapa_vieja'); w, a, b = 1.46, .80, 2.72; g = .34
    if d.get('suelta'):   # borde roto: hiladas de ladrillo de largo irregular
        for i in range(-2, 31):
            y = a - .03 + i * .075
            if y > b + .22: break
            for s_ in (-1, 1): u = .16 + .125 * ((i * 7 + (s_ > 0) * 3) % 4) / 1.5 + .06 * math.sin(i * 1.9 + s_); x = w / 2 + u / 2; q.caja(s_ * x, y, -g / 2, u, .069, g, M(d.get('color', '#5b2f22'), .82, 'ladrillo'), .006)
        for i in range(3): u = w + .25 - .28 * i + .1 * math.sin(i * 3.); q.caja(.05 * math.sin(i * 5.), a - .22 - i * .075, -g / 2, u, .069, g, L, .006); q.caja(-.04 * math.sin(i * 4.), b + .27 + i * .075, -g / 2, u, .069, g, L, .006)
    else: muro(q, MW, MH, -w / 2, w / 2, a, b, g, L); q.caja(0, 3.21, .015, MW, .09, .11, P, 0); q.caja(0, 3.15, .005, MW, .03, .07, P, 0)
    q.caja(0, a - .055, .035, w + .34, .11, .46, P, .014); q.caja(0, a - .135, .06, w + .12, .05, .20, P, .010)
    for i in range(7): x = (i - 3) * .262; k = i == 3; q.caja(x, b + .13 + .02 * k, .012 + .03 * k, .256, .26 + .05 * k, .10 + .06 * k, P, .010, (0, 0, 0))
    ventana_madera(q, w, a, b, -.21, F); casa(q, 2.5, .34, 3.0, -g, d.get('fondo', 1.35), d); T1 = M(d.get('tela', '#c98f4e'), .9, 'tejido')
    if d.get('cortina', True): cortina(q, -w / 2 - .06, -w / 2 + .40, a - .25, b + .10, -.43, T1, 4, .22); cortina(q, w / 2 + .06, w / 2 - .40, a - .25, b + .10, -.43, T1, 4, .22)
    q.tubo([(-w / 2 - .1, b + .10, -.43), (0, b + .10, -.43), (w / 2 + .1, b + .10, -.43)], .012, M('#6b4a24', .4))
def fachada_metal(q, d):
    """Torre moderna: nervios de metal, antepecho con remaches y ventanal de tres hojas con persiana."""
    C = M(d.get('color', '#3a4350'), .46, 'chapa_vieja', .35); N = M('#1b2027', .5, 'chapa_vieja', .3); w, a, b, g = 2.56, .86, 2.98, .30
    muro(q, MW, MH, -w / 2, w / 2, a, b, g, C)
    for x in (-1.5, 1.5): q.caja(x, MH / 2, .06, .15, MH, .20, N, 0); q.caja(x, MH / 2, .165, .05, MH, .02, C, 0)
    q.caja(0, .42, .012, 2.58, .56, .03, N, .010); q.caja(0, .42, .030, 2.44, .42, .02, C, .008); q.caja(0, .80, .05, 2.72, .06, .16, N, .008); q.caja(0, 3.05, .04, 2.72, .06, .14, N, .008)
    for i in range(6):
        for y in (.25, .59): q.cil(-1.1 + i * .44, y, .043, .013, .012, N, eje='z')
    for x in (-w / 2 + .03, -.43, .43, w / 2 - .03): q.caja(x, (a + b) / 2, -.17, .055, b - a, .09, N, .006)
    for y in (a + .03, b - .03, b - .50): q.caja(0, y, -.17, w - .06, .05, .08, N, .006)
    cuarto(q, 2.86, .30, 3.06, -g, 1.30, '#8d8a86', '#4a4744', '#c9c9c9'); f = -g - 1.30; q.caja(0, 3.035, -.95, 1.9, .03, .14, M('#ffd9a0', .4, e=11, capa='ambar'), .004); q.caja(0, 3.05, -.95, 1.98, .02, .20, N, .003); q.luz(0, 2.96, -.95, 48, '#ffc887', 'ambar', (0, 0, -.8), .5, 'AREA')
    q.caja(-.35, 1.03, -1.05, 1.5, .045, .62, M('#6b4a30', .5, 'maderaX'), .006); q.caja(-.55, 1.30, -1.12, .56, .36, .03, M('#15181d', .4), .008); q.caja(-.55, 1.09, -1.12, .06, .10, .04, N, .003); q.caja(.72, 1.0, f + .22, .62, 1.38, .40, M('#5b6470', .5, 'chapa_vieja'), .010)
    for y in (.62, .98, 1.34): q.caja(.72, y, f + .425, .56, .30, .012, M('#6c7683', .5), .006); q.caja(.72, y + .07, f + .44, .16, .02, .02, N, .003)
    q.caja(-.2, 2.25, f + .02, 1.0, .62, .02, M('#c8c0ae', .8), .004)
    for i in range(int(d.get('laminas', 9))): q.caja(-.862, b - .10 - i * .055, -.27, .80, .006, .045, M('#a9a497', .5), 0, (28, 0, 0))
def fachada_balcon(q, d):
    """Casa con balcón: puerta de cristal, losa, barandilla de hierro, maceta y ropa olvidada."""
    L = M(d.get('color', '#7b7468'), .85, 'piedra'); P = M('#a09684', .75, 'piedra'); F = M('#26352f', .4, 'chapa_vieja'); H = M('#15181b', .45, 'chapa_vieja', .5); w, a, b, g = 1.56, .26, 2.70, .34
    muro(q, MW, MH, -w / 2, w / 2, a, b, g, L)
    for i in range(1, 6): q.caja(0, i * .55, .002, MW, .018, .006, M('#4c463c', .9), 0) if i * .55 < a or i * .55 > b + .3 else [q.caja(s_ * (w / 2 + .13 + (1.5 - w / 2 - .13) / 2), i * .55, .002, 1.5 - w / 2 - .13, .018, .006, M('#4c463c', .9), 0) for s_ in (-1, 1)]
    for s_ in (-1, 1): q.caja(s_ * (w / 2 + .065), (a + b) / 2, .03, .13, b - a, .08, P, .010)
    q.caja(0, b + .09, .05, w + .36, .18, .14, P, .012); q.caja(0, b + .20, .08, w + .50, .05, .22, P, .010)
    q.caja(0, .17, .50, 2.44, .14, 1.02, P, .016); q.caja(0, .08, .48, 2.30, .05, .92, P, .010)
    for s_ in (-1, 1): q.caja(s_ * .86, -.03, .28, .16, .18, .50, P, .02); q.caja(s_ * .86, -.14, .16, .16, .12, .26, P, .02)
    for y, r in ((1.18, .022), (.34, .012), (1.06, .010)): q.tubo([(-1.16, y, .02), (-1.16, y, .5), (-1.16, y, .955)], r, H); q.tubo([(1.16, y, .02), (1.16, y, .5), (1.16, y, .955)], r, H); q.tubo([(-1.16, y, .955), (0, y, .955), (1.16, y, .955)], r, H)
    for i in range(19): q.cil(-1.16 + i * 2.32 / 18, .70, .955, .0085, .95, H, bis=0, )
    for i in range(1, 8): [q.cil(s_ * 1.16, .70, .955 - i * .118, .0085, .95, H, bis=0) for s_ in (-1, 1)]
    for x in (-w / 2 + .035, 0, w / 2 - .035): q.caja(x, (a + b) / 2, -.20, .075 if x else .10, b - a, .09, F, .008)
    for y in (a + .10, b - .035, b - .55, a + .72): q.caja(0, y, -.20, w - .08, .05 if y > a + .2 else .20, .07, F, .006)
    casa(q, 2.5, .20, 3.0, -g, 1.35, {**d, 'pared': '#8f9a84'}); T1 = M('#d9cdb4', .9, 'tejido'); cortina(q, -w / 2 - .05, -w / 2 + .52, a, b + .08, -.44, T1, 5, .1); cortina(q, w / 2 + .05, w / 2 - .34, a, b + .08, -.44, T1, 4, .1)
    q.cil(.86, .37, .70, .15, .26, M('#8a4a2c', .8, 'suave'), r2=.19); [q.tubo([(.86 + .05 * math.cos(i * 1.3), .48, .70 + .05 * math.sin(i * 1.3)), (.86 + .12 * math.cos(i * 1.3), .74 + .05 * (i % 3), .70 + .12 * math.sin(i * 1.3)), (.86 + .24 * math.cos(i * 1.3), .82 + .10 * (i % 3), .70 + .20 * math.sin(i * 1.3))], .010, M('#4a4a30', .9)) for i in range(9)]
    q.caja(-.70, .50, .55, .40, .025, .40, M('#5a3b24', .6, 'maderaX'), .005); [q.caja(-.70 + x * .18, .37, .55 + z * .18, .025, .26, .025, H, 0) for x in (-1, 1) for z in (-1, 1)]; q.caja(-.70, .76, .36, .40, .30, .025, M('#5a3b24', .6, 'maderaX'), .006)
def fachada_bajo(q, d):
    """Planta baja: pilares de piedra, persiana metálica bajada, cierre, toldo recogido y farolillo."""
    P = M('#6f695f', .78, 'piedra'); N = M('#23282c', .5, 'chapa_vieja', .3); C = M(d.get('color', '#4b5a5c'), .5, 'chapa_vieja', .3)
    muro(q, MW, MH, -1.14, 1.14, .30, 2.56, .30, P); q.caja(0, .15, .03, MW, .30, .08, M('#45413b', .8, 'piedra'), 0); q.caja(0, 3.20, .06, MW, .12, .20, P, 0); q.caja(0, 2.62, .05, 2.46, .10, .16, N, .010); q.caja(0, 2.88, .035, 2.40, .36, .07, M('#2f3a3a', .55, 'chapa_vieja'), .012)
    for i in range(24): q.caja(0, .35 + i * .092, -.15, 2.26, .082, .035, C, .014)
    q.caja(0, .33, -.13, 2.26, .07, .06, N, .008); q.caja(0, .55, -.115, .20, .09, .03, N, .008); q.caja(0, 1.4, -.30, 2.4, 2.6, .02, N, 0)
    q.tubo([(1.30, 2.10, .02), (1.30, 2.18, .16), (1.30, 2.08, .22)], .012, N); q.cil(1.30, 1.96, .22, .07, .20, M('#ffcf90', .5, e=5, capa='ambar'), r2=.05); q.cil(1.30, 2.08, .22, .085, .03, N); q.luz(1.30, 1.90, .30, 4, '#ffb866', 'ambar', None, .05)
def esquina(q, d):
    """Tira de esquina de 1,2 m, sin ventana."""
    m = d.get('tipo', 'ladrillo'); w = 1.2; P = M('#8b8478' if m == 'ladrillo' else '#a09684', .75, 'piedra')
    if m == 'metal': C = M('#3a4350', .46, 'chapa_vieja', .35); N = M('#1b2027', .5, 'chapa_vieja', .3); q.caja(0, MH / 2, -.1, w, MH, .2, C, 0); [q.caja(x, MH / 2, .03, .10, MH, .08, N, 0) for x in (-.55, .55)]; q.caja(0, .80, .02, w, .03, .05, N, 0); q.caja(0, 3.05, .02, w, .03, .05, N, 0); return
    q.caja(0, MH / 2, -.1, w, MH, .2, M('#5b2f22', .82, 'ladrillo') if m == 'ladrillo' else M('#7b7468', .85, 'piedra'), 0)
    for i in range(6): q.caja((-1) ** i * .09, .275 + i * .55, .02, .92, .525, .09, P, .016)
    if m == 'ladrillo': q.caja(0, 3.21, .015, w, .09, .11, P, 0)
def cornisa(q, d):
    """Remate de 3 m para el borde de la azotea: ménsulas, molduras y peto."""
    P = M('#8b8478', .75, 'piedra'); q.caja(0, .10, .06, MW, .20, .24, P, 0); q.caja(0, .52, .30, MW, .16, .78, P, 0); q.caja(0, .66, .38, MW, .12, .94, P, 0); q.caja(0, .78, .42, MW, .10, 1.02, P, 0); q.caja(0, 1.20, -.02, MW, .74, .24, P, 0); q.caja(0, 1.60, -.02, MW, .10, .36, P, 0)
    for i in range(5): x = -1.2 + i * .6; q.caja(x, .32, .26, .20, .26, .46, P, .018); q.caja(x, .18, .16, .16, .14, .24, P, .018)
    for i in range(3): q.caja(-1 + i, 1.20, .105, .74, .44, .03, P, .012)
NUEVAS += ('fachada_ladrillo', 'fachada_metal', 'fachada_balcon', 'fachada_bajo', 'esquina', 'cornisa')
def farola(q, d):
    """Farola de hierro de 6,4 m con brazo y campana. La luz mira hacia +x."""
    H = M('#1e2529', .45, 'chapa_vieja', .5); q.cil(0, .14, 0, .20, .28, H, r2=.17); q.cil(0, .50, 0, .13, .46, H, r2=.10); q.cil(0, .75, 0, .125, .05, H); q.cil(0, 3.2, 0, .075, 5.0, H, r2=.050); [q.cil(0, y, 0, .085, .05, H) for y in (2.2, 4.9, 5.7)]
    q.tubo([(0, 5.7, 0), (.06, 6.25, 0), (.50, 6.55, 0), (1.05, 6.42, 0)], .034, H); q.tubo([(0, 5.0, 0), (.34, 5.55, 0), (.60, 6.48, 0)], .016, H); q.cil(1.05, 6.36, 0, .07, .14, H); q.cil(1.05, 6.20, 0, .30, .20, H, r2=.08, bis=.004); q.cil(1.05, 6.095, 0, .315, .025, H); q.bola(1.05, 6.06, 0, .20, M('#ffd9a0', .3, e=14, capa='ambar'), (1, .55, 1)); q.luz(1.05, 5.85, 0, 260, '#ffb866', 'ambar', None, .14)
def semaforo(q, d):
    """Semáforo apagado, papelera e hidrante para las esquinas."""
    H = M('#20262a', .5, 'chapa_vieja', .4); A = M('#8f6a1c', .5, 'chapa_vieja'); q.cil(0, .10, 0, .14, .20, H); q.cil(0, 1.7, 0, .055, 3.2, H); q.caja(0, 2.75, .14, .30, .92, .20, A, .02)
    for i in range(3): q.cil(0, 3.04 - i * .29, .25, .10, .03, M(('#3a0f0c', '#3a2c0c', '#0f2a16')[i], .15), eje='z'); q.cil(0, 3.10 - i * .29, .31, .12, .16, A, eje='z') if False else q.caja(0, 3.145 - i * .29, .30, .22, .015, .16, A, .004)
    q.cil(1.1, .42, .1, .22, .80, M('#2f4038', .5, 'chapa_vieja', .3), r2=.25); q.cil(1.1, .84, .1, .27, .05, H); R_ = M('#7a1c14', .45, 'chapa_vieja'); q.cil(-1.0, .30, .2, .13, .56, R_); q.bola(-1.0, .60, .2, .14, R_, (1, .8, 1)); q.cil(-1.0, .05, .2, .18, .08, R_); q.cil(-1.0, .42, .2, .06, .40, R_, eje='x'); q.cil(-1.0, .42, .33, .07, .10, R_, eje='z')
VL = 9.0
def viaducto(q, d):
    """Tramo de 9 m de vía elevada a 7,4 m (a lo largo de z): vigas remachadas, celosía, patas, traviesas y raíles."""
    H = M('#39454a', .55, 'chapa_vieja', .3); N = M('#1f262a', .55, 'chapa_vieja', .3); T_ = M('#4a3a2c', .8, 'maderaX'); A = M('#9aa4aa', .25, m=1)
    for x in (-1.9, 1.9):
        q.caja(x, 6.95, 0, .10, .95, VL, H, 0); q.caja(x, 7.44, 0, .42, .06, VL, H, 0); q.caja(x, 6.46, 0, .42, .06, VL, H, 0)
        for i in range(9): q.caja(x + (.07 if x > 0 else -.07), 6.95, -4 + i, .06, .86, .10, N, .004)
        for i in range(30): [q.cil(x + (.21 if x > 0 else -.21) * .7, y, -4.35 + i * .3, .020, .02, N, eje='y', bis=0) for y in (7.48, 6.50)]
    for z in (-3, 0, 3): q.caja(0, 6.70, z, 3.7, .34, .16, N, .006)
    for i in range(15): q.caja(0, 7.55, -4.2 + i * .6, 3.6, .14, .24, T_, .010)
    for x in (-.72, .72): q.caja(x, 7.70, 0, .07, .12, VL, A, 0); q.caja(x, 7.635, 0, .14, .02, VL, N, 0)
    for x in (-1.9, 1.9):
        q.caja(x, 3.3, 0, .34, 6.3, .10, H, .004); q.caja(x - .15, 3.3, 0, .05, 6.3, .34, H, .004); q.caja(x + .15, 3.3, 0, .05, 6.3, .34, H, .004); q.caja(x, .22, 0, .80, .44, .80, M('#6f695f', .8, 'piedra'), .03); q.caja(x, .47, 0, .55, .05, .55, N, .005)
        q.tubo([(x, 4.9, 0), (x, 5.9, .9), (x, 6.44, 1.7)], .055, H); q.tubo([(x, 4.9, 0), (x, 5.9, -.9), (x, 6.44, -1.7)], .055, H)
        q.tubo([(x * 1.12, 7.6, -4.5), (x * 1.12, 8.5, -4.5)], .02, N); q.tubo([(x * 1.12, 7.6, 0), (x * 1.12, 8.5, 0)], .02, N); q.caja(x * 1.12, 8.5, 0, .035, .035, VL, N, 0); q.caja(x * 1.12, 8.1, 0, .02, .02, VL, N, 0)
    for a, b in ((-1.9, 1.9), (1.9, -1.9)): q.tubo([(a, 1.2, 0), (0, 3.4, 0), (b, 5.9, 0)], .045, N)
    q.caja(0, 5.95, 0, 3.8, .26, .20, H, .006)
def vagon(q, d):
    """Vagón antiguo de 15 m a lo largo de z; el frente mira a +z. La vía está en y = 0."""
    C = M('#5d6a70', .34, 'chapa_vieja', .5); V = M('#23413f', .4, 'chapa_vieja', .2); N = M('#14181b', .5); L = 14.6; W = 2.7; q.caja(0, .62, 0, W - .3, .34, L, N, .02); q.caja(0, .95, 0, W, .36, L, V, .02); q.caja(0, 3.35, 0, W, .30, L, C, .06); q.caja(0, 3.58, 0, W - .6, .20, L - .3, C, .08)
    I = M('#c8a878', .7); q.caja(0, 1.10, 0, W - .1, .05, L - .1, M('#4a3a2c', .7), 0); q.caja(0, 3.24, 0, W - .1, .04, L - .1, M('#d8d2c2', .8), 0); [q.caja(x, 3.20, 0, .16, .03, L - .8, M('#ffd9a0', .4, e=9, capa='ambar'), 0) for x in (-.5, .5)]
    n = 9; p = L / n
    for s_ in (-1, 1):
        x = s_ * (W / 2 - .04); q.caja(x, 1.42, 0, .08, .62, L, C, 0); q.caja(x, 3.02, 0, .08, .42, L, C, 0); q.caja(x * 1.005, 1.72, 0, .09, .05, L, V, .004); q.caja(x * 1.005, 2.82, 0, .09, .04, L, V, .004)
        for i in range(n + 1): q.caja(x, 2.2, min(L / 2 - .12, max(-L / 2 + .12, -L / 2 + i * p)), .08, 1.3, .24, C, .01)
        for i in (1, 4, 7): z = -L / 2 + (i + .5) * p; q.caja(x * 1.01, 2.05, z, .06, 1.95, .05, V, .004); [q.caja(x * 1.01, 1.45, z + k * .34, .07, .80, .60, V, .012) for k in (-1, 1)]
        for i in range(n):
            if i not in (1, 4, 7): z = -L / 2 + (i + .5) * p; q.caja(s_ * .95, 1.42, z, .55, .12, 1.2, M('#6e3a1e', .6, 'tejido'), .03); q.caja(s_ * 1.18, 1.75, z, .10, .60, 1.2, M('#6e3a1e', .6, 'tejido'), .03)
    for s_ in (-1, 1):
        z = s_ * (L / 2 - .03); q.caja(0, 1.45, z, W, .70, .08, C, .02); q.caja(0, 3.02, z, W, .42, .08, C, .02); [q.caja(x, 2.25, z, .24 if abs(x) > 1 else .16, 1.2, .08, C, .01) for x in (-1.22, -.42, .42, 1.22)]; q.caja(0, 2.02, z + s_ * .03, .72, 1.85, .05, V, .01) if s_ < 0 else None
        [q.cil(x, 1.36, z + s_ * .05, .15, .10, N, eje='z') for x in (-.95, .95)]; [q.cil(x, 1.36, z + s_ * .105, .115, .02, M('#fff0cc', .2, e=26, capa='ambar') if s_ > 0 else M('#4a1010', .2), eje='z') for x in (-.95, .95)]; q.caja(0, .55, z + s_ * .12, .5, .3, .3, N, .03)
    q.caja(0, 3.02, L / 2 + .03, 1.1, .24, .03, M('#ffb24a', .4, e=2.2, capa='ambar'), .004)
    for z in (-L * .33, L * .33):
        q.caja(0, .42, z, 2.1, .22, 2.4, N, .03)
        for k in (-.8, .8): [q.cil(x, .42, z + k, .42, .12, M('#2a2f33', .35, m=1), eje='x') for x in (-.72, .72)]
    for z in (-4.5, -1.5, 1.5, 4.5): q.luz(0, 2.9, z, 34, '#ffc887', 'ambar', None, .2)
def estacion(q, d):
    """Tramo de 9 m de andén elevado, al lado de la vía: suelo de tablas, columnas, marquesina, banco y rótulos de luz."""
    H = M('#33463f', .5, 'chapa_vieja', .3); N = M('#1f262a', .55, 'chapa_vieja', .3); T_ = M('#6a5138', .7, 'maderaX'); q.caja(0, 8.45, 0, 3.6, .14, VL, N, 0)
    for i in range(30): q.caja(0, 8.55, -4.35 + i * .3, 3.6, .06, .285, T_, .004)
    q.caja(-1.72, 8.59, 0, .16, .03, VL, M('#c9a23a', .6), 0)
    for z in (-3, 3):
        q.caja(.9, 4.1, z, .26, 8.2, .26, H, .01); q.caja(.9, 10.2, z, .15, 3.4, .15, H, .01); q.tubo([(.9, 11.0, z), (.2, 11.6, z), (-.9, 11.92, z)], .045, H); q.tubo([(.9, 11.0, z), (1.3, 11.6, z), (1.7, 11.95, z)], .045, H); q.caja(.9, 8.75, z, .30, .30, .30, H, .02); q.caja(0, 8.2, z, 3.6, .30, .18, H, .005)
    q.caja(-.35, 12.10, 0, 3.0, .07, VL, H, 0, (0, 0, -5)); q.caja(1.55, 12.10, 0, .9, .07, VL, H, 0, (0, 0, 9)); q.caja(-1.84, 12.10, 0, .05, .36, VL, H, 0); [q.caja(-1.86, 11.86, -4.35 + i * .3, .03, .16, .17, H, .004) for i in range(30)]
    q.caja(.9, 9.05, 0, .50, .06, 2.2, T_, .01); q.caja(1.12, 9.42, 0, .05, .50, 2.2, T_, .01); [q.caja(.9, 8.8, z, .46, .46, .06, N, .005) for z in (-.95, .95)]
    q.caja(1.76, 9.1, 0, .05, 1.0, VL, H, 0); [q.caja(1.76, 10.2, z, .07, 1.3, .07, H, .004) for z in (-4.4, -1.5, 1.5, 4.4)]
    for z in (-2.9, 0, 2.9): q.caja(-.35, 11.93, z, .18, .06, 1.7, M('#ffb45a', .4, e=13, capa='ambar'), .004); q.luz(-.35, 11.8, z, 85, '#ff9d3c', 'ambar', None, .25)
    q.caja(-1.35, 11.30, 0, .10, .46, 2.3, N, .01); [q.caja(-1.35 + s_ * .055, 11.30, 0, .012, .34, 2.15, M('#ff8a22', .4, e=5, capa='ambar'), 0) for s_ in (-1, 1)]; [q.tubo([(-1.35, 11.53, z), (-1.35, 12.05, z)], .012, N) for z in (-.9, .9)]
def azotea_404(q, d):
    """Azotea del edificio de tres plantas (11,4 x 11,4 m, suelo en y = 0): peto, cornisa, chimenea, caseta, claraboya y tendedero."""
    P = M('#8b8478', .75, 'piedra'); L = M('#5b2f22', .82, 'ladrillo'); A = 5.7; q.caja(0, -.05, 0, 11.4, .10, 11.4, M('#26272a', .9, 'hormigon'), 0)
    for x, z, w, l in ((0, A, 11.9, .34), (0, -A, 11.9, .34), (A, 0, .34, 11.9), (-A, 0, .34, 11.9)):
        s_ = 1 if (x + z) > 0 else -1; fx = abs(x) > 0; q.caja(x, .30, z, w - .5 if not fx else .30, .60, l - .5 if fx else .30, L, 0); q.caja(x, .64, z, w, .10, l + .10 if not fx else l, P, .012) if not fx else q.caja(x, .64, z, w + .10, .10, l, P, .012)
        c = s_ * .30; q.caja(x + (c if fx else 0), .02, z + (0 if fx else c), 12.3 if not fx else .55, .16, .55 if not fx else 12.3, P, .012); q.caja(x + (c * .7 if fx else 0), -.14, z + (0 if fx else c * .7), 12.0 if not fx else .40, .16, .40 if not fx else 12.0, P, .012)
        for i in range(17): k = -5.6 + i * .7; q.caja(x + c * .8 if fx else k, -.30, z + (k if fx else c * .8), .20 if not fx else .36, .22, .36 if not fx else .20, P, .015)
    q.caja(-3.9, .75, -3.2, .95, 1.6, .80, L, 0); q.caja(-3.9, 1.60, -3.2, 1.12, .12, .96, P, .012); [q.cil(-4.1 + i * .4, 1.85, -3.2, .12, .42, M('#8a4a2c', .8), r2=.10) for i in range(2)]
    q.caja(3.6, 1.05, -3.3, 2.2, 2.1, 2.6, L, 0); q.caja(3.6, 2.16, -3.3, 2.5, .12, 2.9, P, .012); q.caja(3.3, .92, -1.98, .86, 1.84, .06, M('#2f3a3a', .5, 'chapa_vieja', .3), .01); q.caja(3.3, 2.0, -1.90, .16, .10, .12, M('#ffd9a0', .4, e=0.01, capa='ambar'), .01)
    H = M('#1b2023', .5); [q.tubo([(x, 0, -1.2), (x, 1.7, -1.2)], .025, H) for x in (-4.6, -1.6)]; [q.tubo([(-4.6, y, -1.2), (-3.1, y - .10, -1.2), (-1.6, y, -1.2)], .006, H) for y in (1.65,)]
    for x, w, c in ((-4.0, .55, '#c9c1ae'), (-3.2, .48, '#6a7f8c'), (-2.4, .60, '#b6a58a')): cortina(q, x - w / 2, x + w / 2, .72, 1.56, -1.2, M(c, .9, 'tejido'), 2)
    q.tubo([(1.0, 0, -4.4), (1.0, 3.4, -4.4)], .022, H); [q.tubo([(1.0 - w, y, -4.4), (1.0 + w, y, -4.4)], .010, H) for y, w in ((3.3, .5), (3.05, .62), (2.8, .74))]
def deposito(q, d):
    """Depósito de agua de madera sobre patas, 6 m de alto: remata las torres."""
    T_ = M('#4a3627', .8, 'maderaZ'); H = M('#23292d', .5, 'chapa_vieja', .3); q.cil(0, 3.7, 0, 1.55, 2.6, T_, r2=1.45, bis=.01); q.cil(0, 5.45, 0, 1.75, .95, M('#2d3236', .6, 'chapa_vieja'), r2=.06, bis=0); [q.cil(0, y, 0, 1.58 - .02 * i, .05, H, bis=0) for i, y in enumerate((2.7, 3.3, 3.9, 4.6))]; q.caja(0, 2.33, 0, 3.2, .14, 3.2, H, .01)
    for x in (-1.25, 1.25): [q.caja(x, 1.15, z, .16, 2.3, .16, H, .005) for z in (-1.25, 1.25)]; q.tubo([(x, .2, -1.25), (x, 2.2, 1.25)], .03, H); q.tubo([(x, 2.2, -1.25), (x, .2, 1.25)], .03, H); q.tubo([(-1.25, .2, x), (1.25, 2.2, x)], .03, H)
    q.tubo([(0, 0, 0), (0, 2.4, 0)], .12, H)
NUEVAS += ('farola', 'semaforo', 'viaducto', 'vagon', 'estacion', 'azotea_404', 'deposito')
def ventana_suelta(q, d): fachada_ladrillo(q, {**d, 'suelta': True})
NUEVAS += ('ventana_suelta',)
