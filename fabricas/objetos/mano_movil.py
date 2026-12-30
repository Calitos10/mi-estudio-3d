"""Mano izquierda sujetando un móvil, vista en primera persona. Diseño propio hecho por código.
Uso: python mano_movil.py [--vista carpeta] carpeta_de_salida
Unidades de trabajo: centímetros. Origen: centro de la pantalla. X derecha, Y arriba, Z hacia quien mira."""
import sys, math
import numpy as np
from skimage.measure import marching_cubes
import bpy
SAL = sys.argv[-1]; PASO = .05

def L(p): return np.sqrt((p**2).sum(-1))
def cap(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a
    h = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return L(p - a - h[..., None] * ab) - (ra + (rb - ra) * h)
def elip(p, c, r):
    q = (p - np.array(c, float)); r = np.array(r, float)
    k0 = L(q / r); k1 = L(q / r**2); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def caja(p, c, h, r):
    q = np.abs(p - np.array(c, float)) - np.array(h, float) + r
    return L(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def une(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)

# Cada dedo: nudillo, articulación, articulación, punta y radios.
DEDOS = [
    ([-1.6, 1.9, -2.5], [3.2, 2.5, -2.5], [4.85, 2.35, .1], [3.75, 2.25, .86], [.95, .9, .82, .72]),
    ([-1.6, -.1, -2.7], [3.4, .55, -2.6], [5.0, .4, .1], [3.7, .3, .88], [.98, .93, .85, .74]),
    ([-1.6, -2.1, -2.7], [3.3, -1.45, -2.5], [4.9, -1.55, .1], [3.72, -1.6, .86], [.95, .9, .82, .72]),
    ([-1.6, -3.9, -2.5], [3.0, -3.3, -2.3], [4.65, -3.35, .05], [3.72, -3.35, .76], [.85, .78, .7, .62]),
]
PULGAR = ([-3.6, -6.6, -2.2], [-5.0, -3.5, -.6], [-4.95, -.9, .75], [-3.75, 1.35, 1.2], [1.6, 1.25, 1.05, .88])
def dedo(p, d):
    a, b, c, e, r = d
    x = une(cap(p, a, b, r[0], r[1]), cap(p, b, c, r[1], r[2]), .35)
    return une(x, cap(p, c, e, r[2], r[3]), .3)
def mano(p):
    m = caja(p, [-2.0, -2.6, -2.75], [2.9, 4.6, 1.15], 1.1)
    m = une(m, elip(p, [-3.2, -5.2, -2.2], [2.2, 3.2, 1.7]), .9)      # base del pulgar
    m = une(m, cap(p, [-2.0, -6.4, -2.9], [-2.4, -11, -3.4], 2.35, 2.05), 1.6)  # muñeca
    m = une(m, cap(p, [-2.4, -11, -3.4], [-3.2, -17, -4.4], 2.05, 2.3), .5)
    f = None
    for d in DEDOS:
        x = dedo(p, d); f = x if f is None else une(f, x, .12)
    m = une(m, f, .55)
    return une(m, dedo(p, PULGAR), .6)
def marco(d, largo, ancho):
    """Sistema de la uña: eje a lo largo del dedo y normal hacia quien mira."""
    c, e = np.array(d[2], float), np.array(d[3], float); eje = (e - c) / np.linalg.norm(e - c)
    return e, eje
def unas(p):
    r = None; zs = []
    for d, n in [(x, [.12, .0, .99]) for x in DEDOS] + [(PULGAR, [-.22, .05, .97])]:
        e, eje = marco(d, 0, 0); n = np.array(n, float); n -= (n @ eje) * eje; n /= np.linalg.norm(n); t = np.cross(n, eje); R = d[4][3]
        q = p - (e + n * R * .8 + eje * R * .18)
        l = np.stack([q @ t, q @ eje, q @ n], -1)
        # Superelipse: borde de uña redondeado, no ovalado.
        s = (np.abs(l[..., 0] / (R * .62))**2.8 + np.abs(l[..., 1] / (R * .82))**2.8)**(1 / 2.8)
        x = np.maximum((s - 1) * R * .6, np.abs(l[..., 2]) - R * .6); r = x if r is None else np.minimum(r, x)
    return r
def movil(p, crece=0): return caja(p, [0, 0, -.42], [3.75 + crece, 7.9 + crece, .42 + crece], .4)
def manga(p):
    ej = [np.array([-2.55, -11.6, -3.55]), np.array([-3.6, -20, -4.9])]
    x = cap(p, ej[0], ej[1], 2.95, 3.6); u = ej[1] - ej[0]; u = u / np.linalg.norm(u); s = (p - ej[0]) @ u
    q = p - ej[0]; v1 = np.cross(u, [0, 0, 1.]); v1 /= np.linalg.norm(v1); v2 = np.cross(u, v1); ang = np.arctan2(q @ v2, q @ v1)
    puno = np.clip((2.4 - s) / .3, 0, 1)
    x = x - .07 * np.cos(ang * 26) * puno + .1 * puno                            # puño de punto
    x = x - (1 - puno) * (.13 * np.sin(s * 1.9 + 1.3 * np.sin(ang * 2)) + .1 * np.sin(s * 3.1 + ang * 3))  # pliegues
    x = np.maximum(x, -s + .02); dentro = cap(p, ej[0] - u * 3, ej[1], 2.3, 2.8)
    return np.maximum(x, -dentro)

def malla(f, lo, hi, paso):
    ej = [np.arange(a, b, paso) for a, b in zip(lo, hi)]; val = np.empty([len(e) for e in ej], np.float32)
    for i in range(0, len(ej[0]), 16):
        g = np.stack(np.meshgrid(ej[0][i:i + 16], ej[1], ej[2], indexing='ij'), -1); val[i:i + 16] = f(g)
    v, c, _, _ = marching_cubes(val, 0, spacing=(paso,) * 3); v = v + np.array(lo)
    return v, c
def normales(f, v, h=.02):
    n = np.stack([f(v + np.eye(3)[i] * h) - f(v - np.eye(3)[i] * h) for i in range(3)], -1); return n / np.maximum(L(n), 1e-6)[:, None]
def todo(p): return np.minimum(np.minimum(mano(p), movil(p)), manga(p))
def oclusion(v, n):
    o = np.zeros(len(v)); s = 1.
    for d in (.15, .35, .7, 1.2, 2.0): o += s * np.clip(d - todo(v + n * d), 0, None) / d; s *= .72
    return np.clip(1 - .42 * o, .12, 1)

def objeto(nombre, v, c, n, color, mat):
    me = bpy.data.meshes.new(nombre); x = np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1) / 100   # Blender: Z arriba
    me.from_pydata(x.tolist(), [], c.tolist()); me.update()
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[color, np.ones(len(v))].astype(np.float32).ravel())
    for q in me.polygons: q.use_smooth = True
    me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], -1).tolist())
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    m = bpy.data.materials.new(mat); m.use_nodes = True; nt = m.node_tree; b = [q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'][0]
    k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = 'Col'; nt.links.new(k.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55
    me.materials.append(m); return o
def simplifica(o, r):
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = r; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')

bpy.ops.wm.read_factory_settings(use_empty=True)
def piel(p):
    m = mano(p); u = unas(p); borde = np.exp(-((u - .06) / .055)**2)
    k = np.clip(-u / .14 + .3, 0, 1); m = m - .05 * k * k * (3 - 2 * k) + .028 * borde      # uña levantada y surco alrededor
    return np.maximum(m, -movil(p, .015))                        # la piel se aplasta contra el móvil
v, c = malla(piel, [-9, -15.5, -8], [7, 5, 3], PASO); n = normales(piel, v)
print('mano', len(v))
u = np.clip(-unas(v) / .05, 0, 1)[:, None]; ao = oclusion(v, n)[:, None]
puntas = np.min([L(v - np.array(d[3])) for d in DEDOS + [PULGAR]] + [L(v - np.array(d[2])) * 1.15 for d in DEDOS + [PULGAR]], 0)
rubor = np.clip(1 - puntas / 1.7, 0, 1)[:, None] * .55
base = np.array([.60, .27, .155]); roja = np.array([.64, .18, .10]); una = np.array([.80, .50, .42])
col = base * (1 - rubor) + roja * rubor; col = col * (1 - u) + una * u
col = col * (ao ** np.array([.75, 1.1, 1.25]))                    # sombra cálida, como la piel
simplifica(objeto('mano', v, c, n, col, 'piel'), .3)
v, c = malla(manga, [-9, -20, -10.5], [3.5, -11, 1], .1); n = normales(manga, v); ao = oclusion(v, n)[:, None]
simplifica(objeto('manga', v, c, n, np.array([.10, .20, .17]) * ao, 'tela'), .35)

def liso(n, hx, hy, r, z0, z1, mat, col, rug, metal, bisel):
    """Placa con esquinas redondeadas, en metros."""
    pts = [(sx * (hx - r) + r * math.cos(a), sy * (hy - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + 90 * i / 12) for i in range(13)]]
    N = len(pts); V = [(x, -z0, y) for x, y in pts] + [(x, -z1, y) for x, y in pts]
    F = [list(range(N, 2 * N)), list(range(N))[::-1]] + [[i, (i + 1) % N, N + (i + 1) % N, N + i] for i in range(N)]
    me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    uv = me.uv_layers.new()
    for l in me.loops: q = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (q.x / hx / 2 + .5, q.z / hy / 2 + .5)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if bisel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = 4; b.angle_limit = 1; bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=.7); o.select_set(False)
    m = bpy.data.materials.new(mat); m.use_nodes = True; b = [q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal; me.materials.append(m); return o
liso('cuerpo', .0375, .079, .0105, -.0084, 0, 'carcasa', (.02, .022, .03), .32, .6, .0018)
liso('pantalla', .0352, .0767, .0085, -.001, .00025, 'pantalla', (0, 0, 0), .2, 0, 0)

if '--vista' in sys.argv:
    from mathutils import Vector
    Sc = bpy.context.scene; car = sys.argv[sys.argv.index('--vista') + 1]
    def luz(l, e, c, s):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.color = c; d.size = s; o = bpy.data.objects.new('l', d); o.location = l; o.rotation_euler = (Vector((0, 0, -.03)) - o.location).to_track_quat('-Z', 'Y').to_euler(); Sc.collection.objects.link(o)
    luz((-.3, -.4, .4), 5, (.9, .93, 1), .2); luz((.4, -.1, -.1), 3, (1, .6, .35), .2)
    w = bpy.data.worlds.new('w'); Sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.12, .13, .18, 1)
    cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(50); o = bpy.data.objects.new('c', cam); Sc.collection.objects.link(o); Sc.camera = o
    Sc.render.engine = 'CYCLES'; Sc.cycles.samples = 24; Sc.cycles.use_denoising = True; Sc.render.resolution_x = 540; Sc.render.resolution_y = 800
    for i, l in enumerate([(0, -.3, -.02), (.2, -.2, .02), (-.2, -.2, 0)]):
        o.location = l; o.rotation_euler = (Vector((0, 0, -.03)) - o.location).to_track_quat('-Z', 'Y').to_euler(); Sc.render.filepath = f'{car}/mano{i}.png'; bpy.ops.render.render(write_still=True)
bpy.ops.export_scene.gltf(filepath=SAL + '/modelo.glb', export_lights=False, export_cameras=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
