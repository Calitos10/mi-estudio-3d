# Fotos inventadas para la galería del móvil. Uso: blender-python galeria.py <foto> <salida.jpg>
import bpy, math, random, sys
from mathutils import Vector as V, noise
foto, sale = sys.argv[1:3]; random.seed(foto); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = bpy.context.collection
def lin(h): return [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (1, 3, 5)] + [1]
def M(c, r=.7, emi=0, metal=0, velo=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal; b.inputs['Sheen Weight'].default_value = velo
    if emi: b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = emi
    return m
def pon(me, m, pos=(0, 0, 0), liso=True):
    o = bpy.data.objects.new('o', me); C.objects.link(o); me.materials.append(m); o.location = pos
    if liso: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def malla(n, k, f, m, pos=(0, 0, 0), cierra=False):
    vs = [f(i / (n - 1), j / (k - 1)) for j in range(k) for i in range(n)]; me = bpy.data.meshes.new('x'); me.from_pydata(vs, [], [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(k - 1) for i in range(n - 1)]); me.update(); return pon(me, m, pos)
def bola(x, y, z, r, m, e=(1, 1, 1), g=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=(x, y, z), rotation=[math.radians(a) for a in g]); o = bpy.context.object; o.scale = e; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def caja(x, y, z, a, b, c, m, g=(0, 0, 0), bis=.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=[math.radians(q) for q in g]); o = bpy.context.object; o.scale = (a, b, c); o.data.materials.append(m); bpy.ops.object.transform_apply(location=False, rotation=False); q = o.modifiers.new('b', 'BEVEL'); q.width = bis; q.segments = 3; return o
def torno(p, m, pos=(0, 0, 0), n=64): return malla(n + 1, len(p), lambda u, v: (lambda r, z: (r * math.cos(u * 2 * math.pi), r * math.sin(u * 2 * math.pi), z))(*p[round(v * (len(p) - 1))]), m, pos)
def luz(t, pos, hacia, f, c, tam=1):
    l = bpy.data.lights.new('l', t); l.energy = f; l.color = lin(c)[:3]
    if t == 'SUN': l.angle = tam * .02
    else: l.size = tam
    o = bpy.data.objects.new('l', l); C.objects.link(o); o.location = pos; o.rotation_euler = (V(hacia) - V(pos)).to_track_quat('-Z', 'Y').to_euler()
def cielo(a, b, f=1):
    w = S.world = bpy.data.worlds.new('w'); w.use_nodes = True; n = w.node_tree; g, c, r = n.nodes.new('ShaderNodeNewGeometry'), n.nodes.new('ShaderNodeSeparateXYZ'), n.nodes.new('ShaderNodeValToRGB'); n.links.new(g.outputs['Incoming'], c.inputs[0]); k = n.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = -1; n.links.new(c.outputs['Z'], k.inputs[0]); n.links.new(k.outputs[0], r.inputs[0]); r.color_ramp.elements[0].color = lin(b); r.color_ramp.elements[1].color = lin(a); r.color_ramp.elements[1].position = .5; n.links.new(r.outputs[0], n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value = f
def cam(pos, hacia, fov, foco=None, ap=2.8):
    c = bpy.data.cameras.new('c'); c.angle = math.radians(fov); o = bpy.data.objects.new('c', c); C.objects.link(o); o.location = pos; o.rotation_euler = (V(hacia) - V(pos)).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    if foco: c.dof.use_dof = True; c.dof.focus_distance = foco; c.dof.aperture_fstop = ap
def playa(sol):
    cielo('#3f8fd8' if sol else '#4a4f8c', '#cfeaf7' if sol else '#ffb27a', .9); luz('SUN', (3, -2, 5), (0, 0, 0), 4 if sol else 1.5, '#fff2d8' if sol else '#ff9a5c', 2)
    malla(90, 90, lambda u, v: ((u - .5) * 60, 9 + v * 90, .05 * math.sin(u * 60 + v * 40) + .06 * noise.noise((u * 40, v * 60, 1)) - .12), M('#1f9bb5' if sol else '#3b5f8c', .12)); malla(120, 120, lambda u, v: ((u - .5) * 40, -6 + v * 18, .10 * noise.noise((u * 14, v * 9, 3)) + .04 * noise.noise((u * 60, v * 40, 3)) - max(0, v - .72) * 1.6), M('#e8cf9c' if sol else '#b58c74', .95))
    [malla(80, 4, lambda u, v, y=y: ((u - .5) * 40, y + v * .35 + .5 * math.sin(u * 17 + y), -.05 + .05 * math.sin(v * 3)), M('#ffffff', .6)) for y in (8.2, 9.4, 11.6)]
    if sol:
        r, b = M('#e2574c', .8), M('#f6f1e4', .8)
        for i in range(10): malla(8, 14, lambda u, v, i=i: ((lambda a, R: (-1.3 + R * math.cos(a) + .35 * v * 0, 2.2 + R * math.sin(a), 2.3 - .75 * (R / 1.5) ** 2))((i + u) * math.pi / 5, v * 1.5)), r if i % 2 else b)
        caja(-1.3, 2.2, 1.1, .05, .05, 2.4, M('#f0ead8', .5)); caja(.2, 1.2, .06, .9, 1.9, .03, M('#2f7f9a', .95, velo=.5), (0, 0, -18)); caja(.2, 1.2, .068, .6, 1.5, .03, M('#f2c14e', .95), (0, 0, -18)); bola(1.5, 2.4, .25, .28, M('#f6f1e4', .4)); cam((.5, -3.6, 1.7), (-.2, 4, .9), 52)
    else: bola(1.5, 60, 4.5, 3.2, M('#ffd08a', .5, 6)); [bola(x, 2 + i * .7, .03, .11, M('#8f6a58', .95), (.6, 1.2, .25)) for i in range(9) for x in (.25 * (-1) ** i,)]; cam((0, -3.6, 1.6), (.2, 6, 1.0), 48)
def perro(cerca):
    cielo('#8fc2e8', '#eef3ea', .9); luz('SUN', (-3, -4, 5), (0, 0, 0), 3.2, '#fff0d0', 4); p, cl, n, o = M('#b9773c', .9, velo=.6), M('#f0dcbd', .9, velo=.6), M('#1a1412', .25), M('#8a5226', .9, velo=.6)
    malla(60, 60, lambda u, v: ((u - .5) * 14, -3 + v * 14, .05 * noise.noise((u * 20, v * 20, 1)) - .02), M('#5f9a45', .95)); [bola((random.random() - .5) * 9, 4 + random.random() * 4, .7 + random.random(), .6 + random.random() * .8, M(random.choice(['#4f8a3c', '#6aa04a', '#3f7434']), .95)) for _ in range(26)]
    bola(0, .25, .62, .46, p, (.95, .8, 1.15)); bola(0, .05, .55, .34, cl, (.8, .7, 1.1)); bola(0, 0, 1.25, .40, p, (1, .92, .92)); bola(0, -.30, 1.12, .215, cl, (1, 1.05, .8)); bola(0, -.50, 1.20, .062, n, (1.25, .8, .9)); [(bola(s * .36, .02, 1.20, .17, o, (.45, .9, 1.7), (0, s * -14, 0)), bola(s * .155, -.335, 1.345, .054, n), bola(s * .155 + .016, -.383, 1.365, .012, M('#ffffff', .2, 2)), bola(s * .16, -.27, 1.46, .05, cl, (1.2, .5, .6))) for s in (-1, 1)]; malla(20, 12, lambda u, v: ((u - .5) * .13 * (1 - .25 * v ** 3), -.47 - .05 * math.sin(v * 2), 1.02 - .19 * v), M('#e8707a', .4)); bpy.ops.mesh.primitive_torus_add(major_radius=.30, minor_radius=.035, location=(0, .05, .92)); bpy.context.object.data.materials.append(M('#2f6fb0', .5)); bpy.ops.object.shade_smooth(); bola(0, -.30, .84, .05, M('#f2c14e', .3, metal=1)); cam(*(((.25, -2.5, 1.45), (0, 0, 1.08), 42, 2.1, 1.2) if cerca == 1 else ((-1.25, -1.35, 1.75), (0, -.1, 1.15), 38, 1.6, 1.2)))
def cafe(arriba):
    cielo('#d8c7ae', '#f3e6d2', .5); luz('AREA', (-2.4, 1.4, 2.4), (0, 0, 0), 130, '#ffe2b8', 1.2); malla(40, 40, lambda u, v: ((u - .5) * 6, (v - .5) * 6, 0), M('#7a4c2c', .45)); [caja(x, 0, .001, .012, 6, .004, M('#4a2c18', .7)) for x in (-1.2, -.6, 0.02, .62, 1.2)]; b = M('#f2efe8', .18)
    torno([(0, .02), (.34, .03), (.55, .07), (.56, .08), (.36, .05), (0, .045)], b); torno([(0, .06), (.16, .06), (.28, .14), (.345, .30), (.36, .42), (.345, .425), (.33, .40), (.325, .37)], b); torno([(0, .372), (.33, .372)], M('#a8693a', .3)); crema = M('#f7ead2', .35)
    for k, (w, y) in enumerate(((.17, .07), (.135, .0), (.10, -.06), (.06, -.115))): malla(30, 6, lambda u, v: ((u - .5) * 2 * w * (1 - .0 * v), y + .035 * (v - .5) - .07 * abs((u - .5) * 2) ** 1.5 + .05, .376 + .004 * math.sin(v * math.pi)), crema)
    bpy.ops.mesh.primitive_torus_add(major_radius=.10, minor_radius=.024, location=(.42, 0, .25), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(b); bpy.ops.object.shade_smooth(); caja(-.62, -.16, .03, .035, .5, .014, M('#c9ced2', .2, metal=1), (0, 0, 14)); bola(-.68, .12, .035, .055, M('#c9ced2', .2, metal=1), (.8, 1.3, .25), (0, 0, 14))
    for i in range(9): a = -.6 + i * .15; bola(.95 + .23 * math.cos(a * 2.2), .62 + .25 * math.sin(a * 2.2), .10, .11 - .008 * abs(i - 4), M('#c98a3e', .45), (.8, 1, .95))
    caja(.95, .62, .02, .85, .85, .02, M('#e9e2d4', .8), (0, 0, 20)); cam(*(((0, -.25, 2.3), (.12, .12, 0), 46, 2.0, 4) if arriba else ((-.35, -1.65, .95), (.1, .1, .24), 46, 1.7, 1.4)))
def montes(nieve):
    cielo('#3a7cc4' if nieve else '#50508a', '#dcebf5' if nieve else '#ffbe94', .9); luz('SUN', (-5, -2, 4) if nieve else (-6, 3, 1.6), (0, 0, 0), 4.5 if nieve else 3.5, '#fff4e0' if nieve else '#ff9a66', 1)
    def h(x, y): p = V((x * .16, y * .16, 7 if nieve else 3)); return 5.2 * (noise.ridged_multi_fractal(p, 1, 2.1, 6, 1., 2.) / 2.2 - .35) * min(1, max(0, (y - 2) / 9)) + .25 * noise.noise((x * .5, y * .5, 1))
    me = malla(260, 260, lambda u, v: (lambda x, y: (x, y, h(x, y)))((u - .5) * 46, v * 44), M('#5d6b4a', .95)).data; sn, ro = M('#f4f8ff', .6), M('#6d6660' if nieve else '#54485e', .95); me.materials.append(ro); me.materials.append(sn)
    for p in me.polygons: z = p.center.z + .5 * noise.noise(p.center * 1.3); p.material_index = 2 if z > (1.9 if nieve else 3.0) and p.normal.z > .55 else 1 if z > .6 or p.normal.z < .7 else 0
    pin = M('#2f5138' if nieve else '#2b2f45', .95)
    for _ in range(120): x, y = (random.random() - .5) * 22, 1 + random.random() * 7; z = h(x, y); t = .5 + random.random() * .5; [torno([(t * .34 * (1 - k * .24), z + t * (.25 + k * .42)), (0, z + t * (.95 + k * .42))], pin, (x, y, 0), 9) for k in range(3)]
    cam((0, -3.5, 1.9), (0, 14, 2.7), 46)
{'playa': lambda: playa(1), 'playa-tarde': lambda: playa(0), 'perro': lambda: perro(1), 'perro-lado': lambda: perro(2), 'cafe': lambda: cafe(0), 'cafe-arriba': lambda: cafe(1), 'montes': lambda: montes(1), 'montes-tarde': lambda: montes(0)}[foto]()
S.render.engine = 'CYCLES'; S.cycles.samples = 20; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 480, 560; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 90; S.render.filepath = sale; S.render.threads_mode = 'FIXED'; S.render.threads = 2; bpy.ops.render.render(write_still=True)
