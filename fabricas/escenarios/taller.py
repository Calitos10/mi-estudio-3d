"""Herramientas comunes para fabricar decorados: materiales con textura, piezas biseladas, luces y vista de prueba.
Blender: X derecha, Y profundidad, Z arriba. Metros."""
import bpy, sys, math, random
from mathutils import Vector
A = sys.argv; op = lambda n, d: type(d)(A[A.index(n) + 1]) if n in A else d
R = math.radians; random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
GR = {}   # objeto -> grupo de luz fija ('resto', 'suelo', 'metal'...)

def nodo(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items():
        if hasattr(n, a): setattr(n, a, v)
        else: n.inputs[a].default_value = v
    return n
def une(nt, a, b): nt.links.new(a, b)
def mezcla(nt, fac, a, b, modo='MIX'):
    m = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type=modo)
    if hasattr(fac, 'links'): une(nt, fac, m.inputs['Factor'])
    else: m.inputs['Factor'].default_value = fac
    for i, v in ((6, a), (7, b)):
        if hasattr(v, 'links'): une(nt, v, m.inputs[i])
        else: m.inputs[i].default_value = (*v, 1)
    return m.outputs[2]
def coord(nt, esc=(1, 1, 1), giro=(0, 0, 0), sitio=(0, 0, 0)):
    g = nodo(nt, 'ShaderNodeNewGeometry'); m = nodo(nt, 'ShaderNodeMapping'); m.inputs['Scale'].default_value = esc; m.inputs['Rotation'].default_value = giro; m.inputs['Location'].default_value = sitio
    une(nt, g.outputs['Position'], m.inputs['Vector']); return m.outputs[0]
def ruido(nt, escala, detalle=5., esc=(1, 1, 1), a=.35, b=.65):
    t = nodo(nt, 'ShaderNodeTexNoise', Scale=escala, Detail=detalle); une(nt, coord(nt, esc), t.inputs['Vector']); r = nodo(nt, 'ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = b; une(nt, t.outputs[0], r.inputs[0]); return r.outputs[0]
def mat(n, c, r=.6, m=0, e=0, tex=None):
    M = bpy.data.materials.new(n); M.use_nodes = True; nt = M.node_tree; b = [x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    if tex: tex(nt, b, c)
    return M
def pintura(nt, b, c): une(nt, mezcla(nt, ruido(nt, 3.5, 5., (1, 1, .35)), [x * .72 for x in c], [min(1, x * 1.28) for x in c]), b.inputs['Base Color'])
def fibra(nt, b, c): une(nt, mezcla(nt, ruido(nt, 260., 2.), [x * .5 for x in c], [x * 1.5 for x in c]), b.inputs['Base Color'])
def madera(esc=(1, 9, 9)):
    def f(nt, b, c): une(nt, mezcla(nt, ruido(nt, 4., 7., esc), [x * .5 for x in c], [min(1, x * 1.5) for x in c]), b.inputs['Base Color'])
    return f
def hormigon(nt, b, c):
    """Manchas grandes, poro fino y chorretones verticales."""
    x = mezcla(nt, ruido(nt, 1.1, 8.), [q * .55 for q in c], [min(1, q * 1.3) for q in c]); x = mezcla(nt, ruido(nt, 90., 3., a=.3, b=.5), [q * .55 for q in c], x)
    une(nt, mezcla(nt, ruido(nt, 2.2, 6., (3.5, 3.5, .22), .56, .74), x, [q * .32 for q in c]), b.inputs['Base Color'])
def cepillado(nt, b, c): une(nt, mezcla(nt, ruido(nt, 30., 4., (40, 40, .5)), [x * .75 for x in c], [min(1, x * 1.2) for x in c]), b.inputs['Base Color'])

def fin(o, n, M, g, bis, seg=3):
    o.name = n; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bis: b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.limit_method = 'ANGLE'; bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=.7); o.data.materials.append(M); GR[o] = g; return o
def caja(n, c, s, M, g='resto', bis=.006, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; return fin(o, n, M, g, bis)
def cil(n, c, r, d, M, g='resto', rot=(0, 0, 0), bis=None, r2=None, v=32):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=c, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r2, depth=d, location=c, rotation=rot)
    return fin(bpy.context.object, n, M, g, min(r, d) * .2 if bis is None else bis)
def bola(n, c, r, M, g='resto', s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=c); o = bpy.context.object; o.scale = s; return fin(o, n, M, g, 0)
def tubo(n, pts, r, M, g='resto'):
    """Cable o tubería que pasa por varios puntos."""
    k = bpy.data.curves.new(n, 'CURVE'); k.dimensions = '3D'; k.bevel_depth = r; k.bevel_resolution = 3; s = k.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(n, k); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); return fin(bpy.context.object, n, M, g, 0)
def letrero(n, t, c, alto, M, g='resto', rot=(math.pi / 2, 0, 0), grueso=.002):
    bpy.ops.object.text_add(location=c, rotation=rot); o = bpy.context.object; o.data.body = t; o.data.size = alto; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'; o.data.extrude = grueso; bpy.ops.object.convert(target='MESH'); return fin(bpy.context.object, n, M, g, 0)
def luz(t, n, l, e, c, hacia=None, **k):
    d = bpy.data.lights.new(n, t); d.energy = e; d.color = c
    for a, v in k.items(): setattr(d, a, v)
    o = bpy.data.objects.new(n, d); o.location = l; S.collection.objects.link(o)
    if hacia is not None: o.rotation_euler = (Vector(hacia) - o.location).to_track_quat('-Z', 'Y').to_euler()
    o.visible_glossy = o.visible_camera = False   # la luz auxiliar no sale en espejos
    return o
def vista(ojo, mira, angulo, ruta, foco=None, fondo=(.01, .012, .02), exposicion=0., niebla=0, f=1.2):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*fondo, 1)
    if niebla: v = w.node_tree.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value = niebla; v.inputs['Anisotropy'].default_value = .3; w.node_tree.links.new(v.outputs[0], w.node_tree.nodes['World Output'].inputs['Volume'])
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = R(angulo); o = bpy.data.objects.new('c', c); o.location = ojo; o.rotation_euler = (Vector(mira) - Vector(ojo)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o; c.clip_start = .02
    if foco: c.dof.use_dof = True; c.dof.focus_distance = foco; c.dof.aperture_fstop = f
    S.render.engine = 'CYCLES'; S.cycles.samples = op('--muestras', 40); S.cycles.max_bounces = 5; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = exposicion
    S.render.resolution_x, S.render.resolution_y = 540, 960; S.render.filepath = ruta; bpy.ops.render.render(write_still=True)
