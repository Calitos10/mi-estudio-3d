"""Pasillo de noche con puerta de entrada, luna por la ventana y luz bajo la puerta. Diseño propio.
Con --fondo sale el pasillo largo (7,4 m), con sillón y lámpara al final, para filmar en los dos sentidos.
Uso: python pasillo_noche.py [--fondo si] [--vista imagen.png [--ojo x,y,z --mira x,y,z]] [--muestras N] [--tam N] carpeta_de_salida
Blender: X derecha, Y hacia la puerta (la puerta está en Y=0), Z arriba. Metros."""
import bpy, sys, math, time, random
from mathutils import Vector
A = sys.argv; SAL = A[-1]; op = lambda n, d: type(d)(A[A.index(n) + 1]) if n in A else d
random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; R = math.radians
GR = {}   # objeto -> grupo: cerca, resto o metal

def mat(n, c, r=.6, m=0, e=0, tex=None):
    M = bpy.data.materials.new(n); M.use_nodes = True; nt = M.node_tree; b = [x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    if tex: tex(nt, b, c)
    return M
def nodo(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items():
        if hasattr(n, a): setattr(n, a, v)
        else: n.inputs[a].default_value = v
    return n
def mezcla(nt, fac, a, b):
    m = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); nt.links.new(fac, m.inputs['Factor'])
    for i, v in ((6, a), (7, b)):
        if hasattr(v, 'is_linked') or hasattr(v, 'links'): nt.links.new(v, m.inputs[i])
        else: m.inputs[i].default_value = (*v, 1)
    return m.outputs[2]
def coord(nt, esc=(1, 1, 1), giro=(0, 0, 0)):
    g = nodo(nt, 'ShaderNodeNewGeometry'); m = nodo(nt, 'ShaderNodeMapping'); m.inputs['Scale'].default_value = esc; m.inputs['Rotation'].default_value = giro
    nt.links.new(g.outputs['Position'], m.inputs['Vector']); return m.outputs[0]
def pintura(nt, b, c):   # pinceladas suaves: evita el aspecto de plástico
    t = nodo(nt, 'ShaderNodeTexNoise', Scale=3.5, Detail=5.); nt.links.new(coord(nt, (1, 1, .35)), t.inputs['Vector'])
    nt.links.new(mezcla(nt, t.outputs[0], [x * .72 for x in c], [min(1, x * 1.28) for x in c]), b.inputs['Base Color'])
def papel(nt, b, c):     # papel pintado a rayas
    g = coord(nt, (1, 1, 1)); s = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g, s.inputs[0])
    a = nodo(nt, 'ShaderNodeMath', operation='ADD'); nt.links.new(s.outputs[0], a.inputs[0]); nt.links.new(s.outputs[1], a.inputs[1])
    w = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); w.inputs[1].default_value = 2 * math.pi / .085; nt.links.new(a.outputs[0], w.inputs[0])
    q = nodo(nt, 'ShaderNodeMath', operation='SINE'); nt.links.new(w.outputs[0], q.inputs[0])
    r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[1].default_value = .25; r.inputs[2].default_value = .4; nt.links.new(q.outputs[0], r.inputs[0])
    nt.links.new(mezcla(nt, r.outputs[0], c, [x * 1.7 for x in c]), b.inputs['Base Color'])
def tablas(nt, b, c):
    v = coord(nt, giro=(0, 0, R(90))); k = nodo(nt, 'ShaderNodeTexBrick', offset=.37, Scale=1.); nt.links.new(v, k.inputs['Vector'])
    for n, x in (('Brick Width', 1.1), ('Row Height', .13), ('Mortar Size', .0025), ('Bias', 0.)): k.inputs[n].default_value = x
    k.inputs['Color1'].default_value = (*[x * .65 for x in c], 1); k.inputs['Color2'].default_value = (*[x * 1.35 for x in c], 1); k.inputs['Mortar'].default_value = (.01, .006, .004, 1)
    z = nodo(nt, 'ShaderNodeTexNoise', Scale=5., Detail=6.); nt.links.new(coord(nt, (9, .8, 1)), z.inputs['Vector'])
    m = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m.inputs['Factor'].default_value = .7; nt.links.new(k.outputs[0], m.inputs[6])
    nt.links.new(mezcla(nt, z.outputs[0], (.45, .45, .45), (1.4, 1.4, 1.4)), m.inputs[7]); nt.links.new(m.outputs[2], b.inputs['Base Color'])
def fibra(nt, b, c):
    z = nodo(nt, 'ShaderNodeTexNoise', Scale=260., Detail=2.); nt.links.new(coord(nt), z.inputs['Vector'])
    nt.links.new(mezcla(nt, z.outputs[0], [x * .5 for x in c], [x * 1.5 for x in c]), b.inputs['Base Color'])

def fin(o, n, M, g, bis, seg=4):
    o.name = n; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bis: b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.limit_method = 'ANGLE'; bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=.7); o.data.materials.append(M); GR[o] = g; return o
def caja(n, c, s, M, g='resto', bis=.006, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; return fin(o, n, M, g, bis)
def cil(n, c, r, d, M, g='metal', rot=(0, 0, 0), bis=None, r2=None, v=48):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=c, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r2, depth=d, location=c, rotation=rot)
    return fin(bpy.context.object, n, M, g, min(r, d) * .22 if bis is None else bis, 3)
def bola(n, c, r, M, g='metal', s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=c); o = bpy.context.object; o.scale = s; return fin(o, n, M, g, 0)
def toro(n, c, r, r2, M, g='metal', rot=(0, 0, 0), s=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r2, major_segments=28, minor_segments=10, location=c, rotation=rot); o = bpy.context.object; o.scale = s; return fin(o, n, M, g, 0)
def panel(x, z, w, h, M, y, g):
    """Cuarterón: moldura en escalones y centro elevado."""
    for dx, dz, sx, sz, f in ((0, h / 2, w + .042, .042, 0), (0, -h / 2, w + .042, .042, 0), (w / 2, 0, .042, h - .03, .0015), (-w / 2, 0, .042, h - .03, .0015)): caja('moldura', (x + dx, y - .008 + f, z + dz), (sx, .026, sz), M, g, .009)
    caja('cuarteron', (x, y - .002, z), (w - .075, .026, h - .075), M, g, .0125)

pared = mat('pared', (.075, .10, .17), .8, tex=papel); zoc = mat('zocalo', (.11, .15, .26), .5, tex=pintura); puerta = mat('puerta', (.085, .17, .33), .42, tex=pintura)
marco = mat('marco', (.15, .20, .34), .45, tex=pintura); suelo = mat('suelo', (.20, .085, .038), .36, tex=tablas); techo = mat('techo', (.16, .18, .25), .9)
laton = mat('laton', (.83, .50, .17), .27, 1); felpa = mat('felpudo', (.16, .10, .055), .95, tex=fibra); borde = mat('ribete', (.05, .012, .014), .9, tex=fibra)
negro = mat('negro', (.012, .013, .018), .4); barro = mat('barro', (.30, .10, .05), .5, tex=pintura); tela = mat('tela', (.22, .03, .035), .75); madera = mat('madera', (.13, .05, .022), .35); blanco = mat('interruptor', (.45, .43, .38), .35)
FONDO = '--fondo' in A; ANCHO, LARGO, ALTO = .98, 7.4 if FONDO else 4.2, 2.62; SUE = 'suelo' if FONDO else 'cerca'
# Arquitectura
caja('suelo', (0, -.72, -.05), (2 * ANCHO, 1.9, .1), suelo, SUE, 0); caja('suelo2', (0, -(1.67 + LARGO + .09) / 2, -.05), (2 * ANCHO, LARGO + .09 - 1.67, .1), suelo, 'suelo' if FONDO else 'resto', 0)
caja('techo', (0, -LARGO / 2 + .2, ALTO + .05), (2 * ANCHO, LARGO + .4, .1), techo, bis=0); caja('fondo', (0, -LARGO, ALTO / 2), (2 * ANCHO, .1, ALTO), pared, bis=0)
caja('ladoD', (ANCHO + .05, -LARGO / 2 + .2, ALTO / 2), (.1, LARGO + .4, ALTO), pared, bis=0)
# Pared izquierda con ventana (queda fuera de plano): por ella entra la luna
V0, V1, Z0, Z1 = -2.75, -1.55, 1.12, 2.3
for y0, y1, z0, z1 in ((-LARGO, V0, 0, ALTO), (V1, .2, 0, ALTO), (V0, V1, 0, Z0), (V0, V1, Z1, ALTO)): caja('ladoI', (-ANCHO - .05, (y0 + y1) / 2, (z0 + z1) / 2), (.1, y1 - y0, z1 - z0), pared, bis=0)
for i in (1, 2): caja('barrote', (-ANCHO - .05, V0 + (V1 - V0) * i / 3, (Z0 + Z1) / 2), (.05, .045, Z1 - Z0), marco, bis=0)
caja('travesano', (-ANCHO - .05, (V0 + V1) / 2, (Z0 + Z1) / 2 + .1), (.05, V1 - V0, .045), marco, bis=0)
for s in (-1, 1):
    caja('muro', (s * (.56 + ANCHO) / 2, .06, ALTO / 2), (ANCHO - .56, .12, ALTO), pared, 'cerca', 0)
    caja('jamba', (s * .543, -.028, 1.045), (.125, .07, 2.09), marco, 'cerca', .012); caja('jamba2', (s * .585, -.05, 1.05), (.03, .05, 2.1), marco, 'cerca', .01)
    caja('rodapie', (s * (.62 + ANCHO) / 2, -.014, .085), (ANCHO - .61, .03, .17), zoc, 'cerca', .01)
    caja('friso', (s * (.62 + ANCHO) / 2, -.008, .5), (ANCHO - .61, .016, 1.), zoc, 'cerca', 0); caja('liston', (s * (.62 + ANCHO) / 2, -.018, 1.), (ANCHO - .61, .036, .045), zoc, 'cerca', .012)
    panel(s * .8, .56, .2, .62, zoc, -.018, 'cerca')
    for y in (-.45, -1.2, -1.95, -2.7) + ((-5.2, -5.95, -6.7) if FONDO else ()): caja('panelL', (s * (ANCHO - .012), y, .56), (.024, .55, .6), zoc, bis=.011)
    caja('rodapieL', (s * (ANCHO - .012), -LARGO / 2, .085), (.03, LARGO, .17), zoc, bis=.01); caja('frisoL', (s * (ANCHO - .004), -LARGO / 2, .5), (.012, LARGO, 1.), zoc, bis=0); caja('listonL', (s * (ANCHO - .015), -LARGO / 2, 1.), (.04, LARGO, .045), zoc, bis=.012)
    caja('cornisaL', (s * (ANCHO - .03), -LARGO / 2, ALTO - .04), (.07, LARGO, .08), marco, bis=.02)
caja('dintel', (0, .06, (2.06 + ALTO) / 2), (1.12, .12, ALTO - 2.06), pared, 'cerca', 0); caja('marcoS', (0, -.031, 2.1), (1.2, .07, .11), marco, 'cerca', .012); caja('marcoS2', (0, -.045, 2.17), (1.3, .1, .04), marco, 'cerca', .012)
caja('cornisa', (0, -.03, ALTO - .04), (2 * ANCHO, .07, .08), marco, bis=.02)
# Puerta con rendija de 2,2 cm
caja('hoja', (0, .03, 1.036), (.975, .05, 2.028), puerta, 'cerca', .004)
for x in (-.235, .235): panel(x, 1.54, .33, .8, puerta, .004, 'cerca'); panel(x, .5, .33, .62, puerta, .004, 'cerca')
# Latón
PX, PZ = .405, 1.0
caja('placaP', (PX, -.0, PZ - .03), (.062, .014, .25), laton, 'metal', .006); cil('roseta', (PX, -.016, PZ + .02), .029, .016, laton, rot=(R(90), 0, 0))
cil('cuello', (PX, -.043, PZ + .02), .0115, .055, laton, rot=(R(90), 0, 0)); cil('manilla', (PX - .062, -.068, PZ + .02), .0125, .135, laton, rot=(0, R(90), 0), r2=.0095); bola('punta', (PX - .132, -.068, PZ + .02), .0165, laton); bola('codo', (PX, -.068, PZ + .02), .0155, laton)
cil('ojoA', (PX, -.0085, PZ - .083), .0085, .003, negro, rot=(R(90), 0, 0), bis=0); caja('ojoB', (PX, -.0085, PZ - .1), (.0065, .003, .026), negro, 'metal', 0)
for z in (PZ - .145, PZ + .083): cil('tornillo', (PX, -.0085, z), .0052, .004, laton, rot=(R(90), 0, 0))
cil('mirilla', (0, -.0, 1.565 + .02), .02, .016, laton, rot=(R(90), 0, 0)); cil('lente', (0, -.009, 1.585), .0105, .004, negro, rot=(R(90), 0, 0)); caja('mirB', (0, .002, 1.585), (.06, .012, .06), puerta, 'cerca', .004)
for z in (.3, 1.05, 1.8): cil('bisagra', (-.492, -.012, z), .0095, .1, laton); bola('bisB', (-.492, -.012, z + .055), .0105, laton); bola('bisB', (-.492, -.012, z - .055), .0105, laton)
CZ = 1.235   # cadena de seguridad
caja('guia', (.385, -.008, CZ), (.15, .034, .036), laton, 'metal', .005); caja('ranura', (.385, -.0255, CZ), (.115, .003, .009), negro, 'metal', .001); caja('anclaje', (.545, -.068, CZ + .02), (.045, .012, .06), laton, 'metal', .005)
a, b = Vector((.335, -.032, CZ)), Vector((.545, -.082, CZ + .02)); bola('boton', a, .0105, laton); N = 21
for i in range(N):
    t = (i + .5) / N; p = a.lerp(b, t) - Vector((0, 0, .105 * 4 * t * (1 - t))); q = Vector((b.x - a.x, b.y - a.y, b.z - a.z - .105 * 4 * (1 - 2 * t)))
    e = q.to_track_quat('X', 'Z').to_euler(); o = toro('eslabon', p, .0072, .0019, laton, s=(1.35, .85, 1)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q.to_track_quat('X', 'Z') @ Vector((1, 0, 0)).rotation_difference(Vector((1, 0, 0))) @ __import__('mathutils').Quaternion((1, 0, 0), R(90 * (i % 2) + 20))
# Vida: felpudo, paragüero, llaves, interruptor y cuadro
caja('felpudo', (0, -.39, .004), (.78, .44, .008), felpa, 'cerca', .003)
for y in (-.165, -.575): caja('ribete', (0, y - .02, .0055), (.79, .03, .011), borde, 'cerca', .004)
for x in (-.385, .385): caja('ribete', (x, -.39, .0055), (.03, .44, .011), borde, 'cerca', .004)
cil('paraguero', (.79, -.24, .22), .085, .44, barro, 'resto', r2=.115, bis=.01); cil('hueco', (.79, -.24, .437), .1, .01, negro, 'resto', bis=0)
cil('paraguas', (.80, -.22, .52), .022, .5, tela, 'resto', rot=(R(-6), R(5), 0), r2=.042, bis=.006); cil('baston', (.822, -.195, .83), .0085, .16, madera, 'resto', rot=(R(-6), R(5), 0))
for i in range(9): t = math.pi * i / 8; bola('puno', (.83 - .03 + .03 * math.cos(t), -.187, .905 + .03 * math.sin(t)), .0105, madera, 'resto')
caja('llavero', (.79, -.012, 1.5), (.2, .022, .075), madera, 'resto', .006)
for x in (.73, .79, .85): cil('gancho', (x, -.035, 1.49), .0045, .035, laton, rot=(R(90), 0, 0)); 
toro('aro', (.73, -.042, 1.468), .017, .002, laton, rot=(R(90), 0, 0))
for d, r in ((-.007, 7), (.008, -9)): caja('llave', (.73 + d, -.042, 1.42), (.009, .003, .06), laton, 'metal', .001, (0, R(r), 0)); cil('cabeza', (.73 + d * 1.0, -.042, 1.443), .011, .003, laton, rot=(R(90), 0, 0))
caja('interruptor', (-.75, -.006, 1.2), (.082, .012, .082), blanco, 'resto', .005); caja('tecla', (-.75, -.013, 1.2), (.05, .01, .05), blanco, 'resto', .004, (R(5), 0, 0))
for dy, dz, sy, sz in ((0, .19, .34, .03), (0, -.19, .34, .03), (.155, 0, .03, .4), (-.155, 0, .03, .4)): caja('cuadro', (ANCHO - .015, -.62 + dy, 1.62 + dz), (.03, sy, sz), madera, bis=.007)
caja('lamina', (ANCHO - .006, -.62, 1.62), (.01, .3, .37), mat('lamina', (.35, .30, .22), .7), bis=0); bola('luna', (ANCHO - .01, -.6, 1.69), .045, mat('disco', (.5, .2, .08), .7), 'resto', (.05, 1, 1)); caja('monte', (ANCHO - .01, -.62, 1.52), (.006, .3, .15), mat('monte', (.05, .08, .1), .7), bis=0)
if FONDO:
    alf = mat('alfombra', (.20, .028, .03), .95, tex=fibra); alb = mat('orla', (.42, .24, .09), .95, tex=fibra); verde = mat('sillon', (.05, .16, .13), .85, tex=pintura); hoja_ = mat('hojas', (.03, .10, .04), .6); crema = mat('ceramica', (.42, .36, .28), .3)
    pant = mat('pantalla', (1, .60, .27), e=3.2); abr1, abr2 = mat('abrigo', (.055, .07, .10), .9, tex=pintura), mat('gabardina', (.30, .19, .09), .85, tex=pintura)
    caja('alfombra', (0, -3.35, .005), (.86, 4.3, .01), alf, 'suelo', .003); [caja('orla', (x, -3.35, .0065), (.03, 4.2, .011), alb, 'suelo', .002) for x in (-.37, .37)]; [caja('orla', (0, y, .0065), (.77, .03, .011), alb, 'suelo', .002) for y in (-1.25, -5.45)]
    for s, y in ((1, -4.15), (-1, -3.75)):                                                              # puertas laterales cerradas
        x = s * ANCHO; caja('hojaL', (x - s * .012, y, 1.02), (.05, .80, 2.04), puerta, bis=.006)
        for dy in (-.45, .45): caja('jambaL', (x - s * .025, y + dy, 1.05), (.085, .11, 2.1), marco, bis=.012)
        caja('dintelL', (x - s * .025, y, 2.12), (.09, 1.02, .11), marco, bis=.012)
        for z, h in ((1.5, .78), (.52, .62)):
            for dy in (-.18, .18): caja('cuartL', (x - s * .038, y + dy, z), (.03, .25, h), puerta, bis=.013)
        bola('pomoL', (x - s * .085, y + .32, 1.0), .028, laton); cil('ejeL', (x - s * .06, y + .32, 1.0), .011, .05, laton, rot=(0, R(90), 0))
    # Consola con planta y marco; espejo encima
    for dy in (-.36, .36):
        for dx in (.03, .25): cil('pata', (ANCHO - dx - .02, -2.72 + dy, .37), .016, .74, madera, 'resto', r2=.022)
    caja('consola', (ANCHO - .16, -2.72, .76), (.31, .86, .04), madera, bis=.01); caja('cajon', (ANCHO - .15, -2.72, .69), (.27, .76, .10), madera, bis=.006); bola('tirador', (ANCHO - .295, -2.72, .69), .013, laton)
    cil('maceta', (ANCHO - .16, -2.48, .855), .055, .15, crema, 'resto', r2=.075, bis=.01)
    for i in range(16):
        a, inc = i * 2.4, .35 + .55 * random.random(); L_ = .16 + .14 * random.random(); d = Vector((math.cos(a) * math.sin(inc), math.sin(a) * math.sin(inc), math.cos(inc))); p = Vector((ANCHO - .17, -2.48, .92)) + d * L_ * .6
        bola('hoja', p, .5, hoja_, 'resto', (.035, .006, L_ * .62)); o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    caja('retrato', (ANCHO - .12, -2.95, .87), (.02, .15, .19), laton, 'metal', .005, (0, R(-12), 0)); caja('foto', (ANCHO - .132, -2.95, .872), (.006, .12, .155), crema, 'resto', .001, (0, R(-12), 0))
    for dy, dz, sy, sz in ((0, .36, .5, .04), (0, -.36, .5, .04), (.24, 0, .04, .74), (-.24, 0, .04, .74)): caja('marcoE', (ANCHO - .018, -2.72 + dy, 1.55 + dz), (.035, sy, sz), madera, bis=.009)
    caja('espejo', (ANCHO - .006, -2.72, 1.55), (.01, .46, .7), mat('espejo', (.10, .14, .20), .1), bis=0)
    for y, z, h in ((-3.05, 1.55, .3), (-5.3, 1.62, .42), (-5.9, 1.55, .3)):                             # cuadros
        s = -1 if y == -5.3 else 1; w_ = h * .8
        if y == -3.05: s = -1
        for dy, dz, sy, sz in ((0, h / 2, w_ + .03, .025), (0, -h / 2, w_ + .03, .025), (w_ / 2, 0, .025, h), (-w_ / 2, 0, .025, h)): caja('cuadroF', (s * (ANCHO - .014), y + dy, z + dz), (.028, sy, sz), madera, bis=.006)
        caja('laminaF', (s * (ANCHO - .005), y, z), (.008, w_, h), crema, bis=0); bola('siluetaF', (s * (ANCHO - .01), y, z - .02), .5, zoc, 'resto', (.006, w_ * .5, h * .55))
    # Perchero con abrigos, cerca de la puerta
    caja('perchero', (-ANCHO + .02, -.86, 1.72), (.04, .7, .09), madera, bis=.008)
    for y, m, l, g in ((-.68, abr1, .98, .15), (-1.0, abr2, .82, .13)):
        cil('gancho', (-ANCHO + .07, y, 1.70), .008, .09, laton, rot=(0, R(90), 0)); bola('hombrera', (-ANCHO + .105, y, 1.58), .5, m, 'resto', (.17, .30, .20)); caja('cuerpoA', (-ANCHO + .10, y, 1.60 - l / 2), (g, .29, l), m, bis=.055)
        caja('manga', (-ANCHO + .13, y + .15, 1.30), (.10, .09, .62), m, bis=.04, rot=(R(5), 0, 0)); caja('manga', (-ANCHO + .13, y - .15, 1.30), (.10, .09, .62), m, bis=.04, rot=(R(-5), 0, 0)); caja('solapa', (-ANCHO + .18, y + .03, 1.42), (.02, .07, .3), m, bis=.008, rot=(R(12), 0, 0))
    # Sillón mirando a la puerta, mesita y lámpara de pie
    cx, cy = -.10, -6.45
    caja('asiento', (cx, cy + .06, .31), (.62, .68, .26), verde, bis=.07, rot=(0, 0, 0)); caja('cojin', (cx, cy + .08, .43), (.54, .60, .15), verde, bis=.065); caja('respaldo', (cx, cy - .30, .72), (.72, .20, .98), verde, bis=.09, rot=(R(8), 0, 0))
    for s in (-1, 1):
        caja('brazo', (cx + s * .37, cy + .05, .40), (.15, .74, .44), verde, bis=.06); cil('rollo', (cx + s * .37, cy + .05, .60), .085, .74, verde, 'resto', rot=(R(90), 0, 0), bis=.03); caja('oreja', (cx + s * .335, cy - .20, .98), (.11, .26, .42), verde, bis=.05)
        for dy in (-.25, .36): cil('pataS', (cx + s * .30, cy + dy, .09), .028, .18, madera, 'resto', r2=.02)
    caja('mesita', (.62, cy + .22, .52), (.36, .36, .03), madera, bis=.01); cil('pieM', (.62, cy + .22, .27), .022, .5, madera, 'resto'); cil('baseM', (.62, cy + .22, .015), .13, .03, madera, 'resto'); cil('taza', (.58, cy + .27, .575), .036, .08, crema, 'resto', r2=.042); toro('asa', (.535, cy + .27, .575), .022, .006, crema, 'resto', rot=(R(90), 0, 0))
    caja('libro', (.67, cy + .16, .55), (.13, .19, .035), alf, bis=.004, rot=(0, 0, R(14)))
    cil('pieL', (.64, cy - .14, .72), .012, 1.4, laton); cil('baseL', (.64, cy - .14, .015), .14, .03, laton)
    cil('tulipa', (.64, cy - .14, 1.52), .20, .26, pant, 'resto', r2=.13, bis=0, v=40); T_ = bpy.context.object; T_.visible_shadow = False
    for z, r_ in ((1.39, .2), (1.65, .13)): toro('aroT', (.64, cy - .14, z), r_, .005, laton)
    for dx, dz, sx, sz in ((0, .33, .9, .04), (0, -.33, .9, .04), (.44, 0, .04, .7), (-.44, 0, .04, .7)): caja('cuadroG', (-.1 + dx, -LARGO + .065, 1.72 + dz), (sx, .035, sz), madera, bis=.009)
    caja('laminaG', (-.1, -LARGO + .055, 1.72), (.86, .01, .64), mat('mar', (.07, .13, .17), .7, tex=pintura), bis=0)
    caja('rodapieF', (0, -LARGO + .065, .085), (2 * ANCHO, .03, .17), zoc, bis=.01); caja('frisoF', (0, -LARGO + .055, .5), (2 * ANCHO, .012, 1.), zoc, bis=0); caja('listonF', (0, -LARGO + .07, 1.), (2 * ANCHO, .04, .045), zoc, bis=.012); caja('cornisaF', (0, -LARGO + .08, ALTO - .04), (2 * ANCHO, .07, .08), marco, bis=.02)
    for y in (-2.1, -5.0): cil('cable', (0, y, ALTO - .16), .005, .32, negro, 'resto', bis=0); cil('campana', (0, y, ALTO - .38), .15, .14, crema, 'resto', r2=.04, bis=.004)
res = caja('resplandor', (0, .1, .012), (1.0, .004, .03), mat('luzrendija', (1, .36, .07), e=26), 'cerca', 0); caja('detras', (0, .35, .012), (1.1, .4, .02), negro, 'cerca', 0).hide_render = True

def luz(t, n, l, e, c, hacia=None, **k):
    d = bpy.data.lights.new(n, t); d.energy = e; d.color = c
    for a, v in k.items(): setattr(d, a, v)
    o = bpy.data.objects.new(n, d); o.location = l; S.collection.objects.link(o)
    if hacia is not None: o.rotation_euler = (Vector(hacia) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o
vc = Vector((-ANCHO, (V0 + V1) / 2, (Z0 + Z1) / 2)); foco = Vector((.02, 0, 1.12))
luna = [luz('SUN', 'luna', vc - (foco - vc), 5.5, (.50, .66, 1), foco, angle=R(1.1)), luz('AREA', 'cielo', (0, -3.4, 2.2), 15, (.36, .47, 1), (0, 0, .9), size=1.4), luz('AREA', 'cenital', (0, -1.2, 2.5), 5, (.42, .5, 1), (0, -1.0, 0), size=1.6)]
rend = [luz('AREA', 'rendija', (0, .085, .024), 9, (1, .36, .07), (0, -1, .03), shape='RECTANGLE', size=.97, size_y=.03), luz('AREA', 'reflejo', (0, -.55, .02), 1.5, (1, .33, .08), (0, .05, 1.1), size=.7)]
lamp = [luz('POINT', 'lampara', (.64, -6.59, 1.50), 26, (1, .60, .26), shadow_soft_size=.09), luz('AREA', 'reboteL', (.3, -6.3, 2.5), 5, (1, .58, .28), (0, -5.6, 0), size=.8)] if FONDO else []
if FONDO: luna.append(luz('AREA', 'cielo2', (-.4, -4.9, 2.4), 7, (.36, .47, 1), (0, -4.6, 0), size=1.2))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .07, .16, 1)
c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = R(58); cam = bpy.data.objects.new('c', c); cam.location = (0, op('--lejos', -1.9), 1.4); S.collection.objects.link(cam); S.camera = cam; cam.rotation_euler = (Vector((.03, 0, .98)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
if '--ojo' in A: P_ = lambda n: Vector(tuple(map(float, op(n, '0,0,0').split(',')))); cam.location = P_('--ojo'); cam.rotation_euler = (P_('--mira') - cam.location).to_track_quat('-Z', 'Y').to_euler(); c.angle = R(op('--angulo', 58.))
S.render.engine = 'CYCLES'; S.cycles.max_bounces = 5; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.cycles.samples = op('--muestras', 40)
if '--vista' in A:
    S.render.resolution_x, S.render.resolution_y = 540, 960; S.render.filepath = op('--vista', ''); bpy.ops.render.render(write_still=True); sys.exit()

bpy.data.objects.remove(bpy.data.objects['detras'])
def viva(o):
    try: return bool(o.name)
    except ReferenceError: return False
J = {}
for g in ('cerca', 'resto') + (('suelo',) if FONDO else ()):
    os_ = [o for o in GR if viva(o) and GR[o] == g]; bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]; bpy.ops.object.join(); o = J[g] = bpy.context.object; o.name = o.data.name = g; bpy.ops.object.transform_apply()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0015); bpy.ops.object.mode_set(mode='OBJECT')
B = S.render.bake; B.view_from = 'ACTIVE_CAMERA'; B.margin = 6
if FONDO: B.use_pass_glossy = False   # los brillos los pone el motor según la cámara
def limpiar(im, ruta):
    """Quita el ruido sin tarjeta gráfica: se fotografía el mapa de frente con el limpiador de Cycles. Guarda EXR lineal comprimido."""
    n = im.size[0]; E = bpy.data.scenes.new('limpia'); me = bpy.data.meshes.new('l'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for l, q in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = q
    m = bpy.data.materials.new('l'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); i = nt.nodes.new('ShaderNodeTexImage'); i.image = im; i.interpolation = 'Closest'
    e = nt.nodes.new('ShaderNodeEmission'); u = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(i.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], u.inputs[0]); me.materials.append(m)
    E.collection.objects.link(bpy.data.objects.new('l', me)); k = bpy.data.cameras.new('l'); k.type = 'ORTHO'; k.ortho_scale = 1; o = bpy.data.objects.new('lc', k); o.location = (0, 0, 1); E.collection.objects.link(o); E.camera = o
    E.render.engine = 'CYCLES'; E.cycles.samples = 1; E.cycles.use_denoising = True; E.cycles.denoising_input_passes = 'RGB'; E.cycles.pixel_filter_type = 'BOX'; E.cycles.filter_width = .01; E.render.resolution_x = E.render.resolution_y = n
    f = E.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGB'; f.color_depth = '16'; f.exr_codec = 'DWAA'; E.render.filepath = ruta; bpy.ops.render.render(write_still=True, scene=E.name); bpy.data.scenes.remove(E)
solo = op('--pase', 'todo'); T = op('--tam', 1366)
for p, on, off in (('luna', luna, rend + lamp), ('rendija', rend, luna + lamp)) + ((('lampara', lamp, luna + rend),) if FONDO else ()):
    for g, o in J.items():
        n = {'cerca': T * 3 // 2, 'resto': T, 'suelo': T * 3 // 4}[g] if not FONDO else {'cerca': 1600, 'resto': 2400, 'suelo': 1400}[g]
        if solo not in ('todo', f'{p}-{g}'): continue
        for x in on: x.hide_render = False
        for x in off: x.hide_render = True
        w.node_tree.nodes['Background'].inputs[1].default_value = .5 if p == 'luna' else 0
        [x for x in bpy.data.materials['luzrendija'].node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0].inputs['Emission Strength'].default_value = 26 if p == 'rendija' else 0
        if FONDO: [x for x in pant.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0].inputs['Emission Strength'].default_value = 3.2 if p == 'lampara' else 0
        im = bpy.data.images.new(f'{p}-{g}', n, n, float_buffer=True)
        for m in o.data.materials: k = m.node_tree.nodes.new('ShaderNodeTexImage'); k.image = im; m.node_tree.nodes.active = k
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        t = time.time(); bpy.ops.object.bake(type='COMBINED', margin=6); limpiar(im, f'{SAL}/{p}-{g}.exr'); print('HORNEADO', p, g, n, round(time.time() - t), 's', flush=True)
if solo in ('todo', 'modelo'):
    for g, o in J.items(): m = bpy.data.materials.new('fijo-' + g); o.data.materials.clear(); o.data.materials.append(m)
    bpy.ops.export_scene.gltf(filepath=SAL + '/modelo.glb', export_lights=False, export_cameras=False)
