"""Piezas del mar: barca con pescante, farol, linterna, proa hundida, peces y rocas.
Uso: .cache/blender/bin/python fabricas/objetos/piezas_mar.py [pieza ...]   -> biblioteca/objetos/<pieza>/modelo.glb
Ejes del motor: x derecha, y arriba, z hacia la cámara. El color de cada vértice guarda: r sombra de contacto, g arista gastada, b azar por tabla.
El nombre del material dice al motor cómo pintarlo (madera, hierro, laton, vidrio, llama, oxido, piel, goma, roca, hueco, cabo, hueso)."""
import json, math, random, sys
from pathlib import Path
import bpy, bmesh
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree
RAIZ = Path(__file__).resolve().parents[2]; S, C, PI = math.sin, math.cos, math.pi
class Pieza:
    """Junta mallas por material; cada trozo lleva su número al azar."""
    def __init__(s): s.v, s.c, s.m, s.a, s.mats = [], [], [], [], []
    def mat(s, n):
        if n not in s.mats: s.mats.append(n)
        return s.mats.index(n)
    def pon(s, v, c, m, azar=None, mover=None):
        b = len(s.v); a = random.random() if azar is None else azar; s.v += [tuple(mover @ Vector(p)) if mover else tuple(p) for p in v]; s.a += [a] * len(v); k = s.mat(m)
        for q in c: s.c.append(tuple(b + i for i in q)); s.m.append(k)
    def bm(s, b, m, mover=None, azar=None):
        b.verts.index_update(); s.pon([v.co[:] for v in b.verts], [[v.index for v in f.verts] for f in b.faces], m, azar, mover); b.free()
    def caja(s, c, t, m, bis=.004, giro=None, seg=2):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
        for v in b.verts: v.co = Vector((v.co.x * t[0], v.co.y * t[1], v.co.z * t[2]))
        if bis: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bis, min(t) * .45), segments=seg, affect='EDGES', profile=.5)
        s.bm(b, m, Matrix.Translation(c) @ (giro or Matrix()))
    def torno(s, perfil, m, mover=None, n=48, cierra=True):
        """Perfil [(radio, altura)] girado alrededor de y."""
        v = [(r * C(2 * PI * i / n), y, r * S(2 * PI * i / n)) for r, y in perfil for i in range(n)]; k = len(perfil)
        c = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(k - 1) for i in range(n)]; s.pon(v, c, m, None, mover)
    def tubo(s, pts, r, m, n=10, tapa=True, cierra=False):
        """Tubo que sigue puntos; r número o función de 0 a 1."""
        P = [Vector(p) for p in pts]; k = len(P); v = []; nor = None
        for i, p in enumerate(P):
            t = ((P[(i + 1) % k] - P[i - 1]) if cierra else P[min(k - 1, i + 1)] - P[max(0, i - 1)]).normalized(); nor = t.orthogonal().normalized() if nor is None else (nor - t * nor.dot(t)).normalized(); o = t.cross(nor); q = r(i / max(1, k - 1)) if callable(r) else r
            v += [p + (nor * C(2 * PI * j / n) + o * S(2 * PI * j / n)) * q for j in range(n)]
        K = k if cierra else k - 1; c = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j) for i in range(K) for j in range(n)]
        if tapa and not cierra: c += [tuple(range(n))[::-1], tuple((k - 1) * n + j for j in range(n))]
        s.pon(v, c, m)
    def rejilla(s, f, nu, nv, m, azar=None, doble=0):
        """Superficie f(u, v) con u, v de 0 a 1. doble: grosor hacia la normal."""
        v = [Vector(f(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1; c = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
        if doble:
            b = bmesh.new(); V = [b.verts.new(p) for p in v]; [b.faces.new([V[i] for i in q]) for q in c]; bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); bmesh.ops.solidify(b, geom=b.faces[:], thickness=doble); return s.bm(b, m, None, azar)
        s.pon(v, c, m, azar)
    def guarda(s, nombre, alcance=.5, rayos=40, angulo=40, datos=None):
        me = bpy.data.meshes.new(nombre); me.from_pydata(s.v, [], s.c); [me.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n)) for n in s.mats]; me.polygons.foreach_set('material_index', s.m)
        az = me.attributes.new('az', 'FLOAT', 'POINT'); az.data.foreach_set('value', s.a); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); bmesh.ops.triangulate(b, faces=b.faces[:]); b.to_mesh(me); b.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angulo)); me.update()
        arbol = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons]); rng = random.Random(5); dirs = [Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized() for _ in range(rayos)]
        vec = [[] for _ in me.vertices]
        for e in me.edges: a, c = e.vertices; vec[a].append(c); vec[c].append(a)
        col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); dat = []
        for i, v in enumerate(me.vertices):
            n, p = v.normal, v.co; g = 0; o = p + n * alcance * .012
            for d in dirs:
                h = (d + n * 1.02).normalized(); q = arbol.ray_cast(o, h, alcance); g += 0 if q[0] is None else 1 - q[3] / alcance
            m = sum(((me.vertices[k].co - p).normalized().dot(n) for k in vec[i]), 0) / max(1, len(vec[i])); dat += [max(0, 1 - g / rayos * 1.15), min(1, max(0, -m * 1.6)), me.attributes['az'].data[i].value, 1]
        col.data.foreach_set('color', dat); me.attributes.remove(me.attributes['az']); me.color_attributes.render_color_index = 0; me.color_attributes.active_color_index = 0
        bpy.ops.object.select_all(action='DESELECT'); ob = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(ob); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        d = RAIZ / 'biblioteca/objetos' / nombre; d.mkdir(parents=True, exist_ok=True); bpy.ops.export_scene.gltf(filepath=str(d / 'modelo.glb'), export_format='GLB', use_selection=True, export_yup=False, export_normals=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='EXPORT', export_animations=False)
        (d / 'objeto.json').write_text(json.dumps({'nombre': nombre, 'origen': f'Creado por código: fabricas/objetos/piezas_mar.py {nombre}', 'licencia': 'Propio', 'modelo': 'modelo.glb', 'mar': True, **(datos or {})}, ensure_ascii=False, indent=1)); print(nombre, len(me.vertices), 'puntos', round((d / 'modelo.glb').stat().st_size / 1e6, 2), 'MB')

# ---- Barca de tingladillo: proa hacia +x, flotación en y = 0 ----
L = 4.4
def manga(u): return .78 * (1 - abs((u - .42) / .58) ** 2.5) + .012 if u > .42 else .78 - .25 * ((.42 - u) / .42) ** 2
def borda(u): return .40 + (.27 * ((u - .4) / .6) ** 2 if u > .4 else .09 * ((.4 - u) / .4) ** 2)
def quilla(u): return -.24 + (.36 * ((u - .42) / .58) ** 5 if u > .42 else .07 * ((.42 - u) / .42) ** 2)
def casco(u, k, fuera=0.):
    k = min(1., max(0., k))
    a, b = quilla(u), borda(u); f = max(0, 1 - (1 - k) ** 2.1) ** .72; g = k ** (1.25 + .25 * u); nx = .8 * (1 - k * .45); x = -L / 2 + L * u + (.13 * k * max(0, (u - .7) / .3) ** 2)
    return Vector((x, a + (b - a) * g - fuera * (1 - k) * .8, manga(u) * f + fuera * (.3 + .7 * k)))
def barca():
    random.seed(3); q = Pieza(); N = 7
    for lado in (1, -1):
        for i in range(N): # cada tabla pisa a la de abajo
            a, b = i / N, min(1, (i + 1) / N + .035)
            def f(u, v, a=a, b=b): p = casco(u, a + (b - a) * v, .016 * (1 - v) + .003); return (p.x, p.y, p.z * lado)
            q.rejilla(f, 64, 4, 'pintada' if i == N - 1 else 'madera', None, .017)
        q.rejilla(lambda u, v: (lambda p: (p.x, p.y + .012 - .0 * v, (p.z - .045 + .075 * v) * lado))(casco(u, 1)), 64, 2, 'madera', .8, .030)
        for i in range(13):
            u = .06 + .066 * i; q.tubo([(lambda p: (p.x, p.y + .008, (max(p.z - .016, 0)) * lado))(casco(u, k / 14)) for k in range(0, 15)], .013, 'madera', 6)
        q.tubo([(lambda p: (p.x, p.y - .06, (p.z - .035) * lado))(casco(.03 + .90 * i / 40, .96)) for i in range(41)], .018, 'madera', 6)
        for x in (.02,): # escálamos
            p = casco((x + L / 2) / L, 1); q.caja((x, p.y + .035, p.z * lado), (.16, .05, .05), 'madera', .008); [q.torno([(.0, .0), (.010, 0), (.010, .10), (.006, .11), (0, .11)], 'hierro', Matrix.Translation((x + d, p.y + .05, p.z * lado)), 12) for d in (-.045, .045)]
    q.rejilla(lambda u, v: (lambda a, b: (-L / 2 + .012, a + (b - a) * v, (u * 2 - 1) * casco(0, max(.001, ((a + (b - a) * v - quilla(0)) / (borda(0) - quilla(0))) ** (1 / 1.25))).z))(quilla(0) + .004, borda(0) + .02), 20, 16, 'pintada', .3, .03)
    q.tubo([(-L / 2 + L * i / 50, quilla(i / 50) - .018, 0) for i in range(51)], .026, 'madera', 8); q.tubo([(lambda p: (p.x + .012, p.y, 0))(casco(1, k / 14)) for k in range(15)] + [(L / 2 + .16, borda(1) + .10, 0)], .030, 'madera', 8)
    for x, an in ((-1.25, .24), (.02, .22), (1.15, .20)): # bancos
        u = (x + L / 2) / L; h = .20; w = casco(u, .80).z * 2 - .03; q.caja((x, h, 0), (an, .030, w), 'maderaZ', .006); q.caja((x, h - .10, 0), (.05, .18, .05), 'madera', .005)
    for i in range(5): z = -.30 + .15 * i; q.caja((-.15, -.135 + .016 * (abs(i - 2)), z), (2.7 - .5 * abs(i - 2), .016, .135), 'madera', .003)
    for lado, x in ((1, -.35), (-1, -.25)): # remos recogidos
        a, b = Vector((-1.95, .36, .18 * lado)), Vector((.95, .245, .33 * lado)); q.tubo([a.lerp(b, i / 12) for i in range(13)], lambda t: .019 + .004 * S(t * PI), 'clara', 10); d = (b - a).normalized(); ang = Matrix.Rotation(math.atan2(d.y, d.x), 4, 'Z') @ Matrix.Rotation(.2 * lado, 4, 'X')
        g = Matrix.Rotation(-math.atan2(d.z, d.x), 4, 'Y'); q.caja(b + d * .30, (.66, .018, .135), 'clara', .008, g @ ang)
    # pescante: poste, brazo, tornapunta y roldana en (0.35, 1.02, 1.35)
    X = .35; q.caja((X, .58, .46), (.085, 1.32, .085), 'maderaY', .010); q.caja((X, 1.20, .84), (.075, .085, 1.10), 'maderaZ', .010); q.tubo([(X, .72, .47), (X, 1.16, .96)], .026, 'madera', 8); [q.caja((X, y, .46), (.095, .03, .095), 'hierro', .003) for y in (.48, 1.12)]; q.caja((X, 1.20, 1.33), (.084, .094, .05), 'hierro', .003)
    for d in (-.034, .034): q.caja((X + d, 1.075, 1.31), (.010, .20, .075), 'hierro', .003)
    q.torno([(0, -.022), (.062, -.022), (.064, -.016), (.046, 0), (.064, .016), (.062, .022), (0, .022)], 'laton', Matrix.Translation((X, 1.04, 1.305)) @ Matrix.Rotation(PI / 2, 4, 'Z'), 32); q.torno([(0, -.05), (.012, -.05), (.012, .05), (0, .05)], 'hierro', Matrix.Translation((X, 1.04, 1.305)) @ Matrix.Rotation(PI / 2, 4, 'Z'), 12)
    q.tubo([(X, 1.15, .80), (X, 1.11, .80)], .006, 'hierro', 8); q.caja((X - .09, .30, .46), (.05, .05, .16), 'hierro', .012)
    # cubo y red vieja
    q.torno([(0, 0), (.10, 0), (.13, .22), (.136, .225), (.128, .225), (.098, .012), (0, .012)], 'hierro', Matrix.Translation((-.72, -.11, -.16)), 32); q.tubo([(-.72 + .132 * C(a), .11 + .10 * S(a), -.16 + .05 * S(a)) for a in [PI * i / 14 for i in range(15)]], .004, 'hierro', 6)
    q.guarda('barca', .45, datos={'pescante': [X, 1.04, 1.35], 'farol': [X, 1.105, .80]})
def farol():
    random.seed(4); q = Pieza(); q.torno([(0, -.30), (.072, -.30), (.076, -.292), (.076, -.262), (.066, -.252), (.050, -.244), (0, -.244)], 'laton'); q.torno([(.064, -.092), (.074, -.090), (.076, -.082), (.060, -.066), (.040, -.046), (.030, -.040), (.030, -.026), (.018, -.016), (0, -.014)], 'laton'); q.torno([(.0635, -.10), (.064, -.086), (0, -.084)], 'laton')
    q.torno([(.050, -.246), (.054, -.235), (.056, -.17), (.054, -.105), (.050, -.094)], 'vidrio')
    for i in range(4): a = PI / 4 + i * PI / 2; q.tubo([(.066 * C(a), -.255, .066 * S(a)), (.066 * C(a), -.088, .066 * S(a))], .0035, 'laton', 8)
    for y in (-.21, -.135): q.tubo([(.066 * C(2 * PI * i / 40), y, .066 * S(2 * PI * i / 40)) for i in range(40)], .0026, 'laton', 6, cierra=True)
    q.tubo([(.016 * C(2 * PI * i / 24), -.002 + .016 * S(2 * PI * i / 24), 0) for i in range(24)], .003, 'laton', 6, cierra=True); q.torno([(0, -.244), (.016, -.244), (.014, -.222), (0, -.220)], 'laton', n=20); q.torno([(0, -.222), (.006, -.216), (.0115, -.200), (.010, -.186), (.005, -.168), (0, -.152)], 'llama', n=20); q.guarda('farol', .08)
def linterna():
    random.seed(6); q = Pieza(); P = [(0, .125), (.014, .125), (.020, .120), (.022, .112), (.022, .098), (.026, .094)]
    for i in range(9): y = .088 - i * .0145; P += [(.0265, y), (.0265, y - .009), (.0240, y - .011), (.0240, y - .0135)]
    P += [(.026, -.046), (.030, -.056), (.040, -.074), (.043, -.082), (.043, -.110), (.0445, -.112), (.0445, -.122), (.040, -.125), (.037, -.118)]; q.torno(P, 'goma', n=56); q.torno([(.0438, -.088), (.0455, -.090), (.0455, -.100), (.0438, -.102)], 'laton', n=56); q.torno([(.037, -.118), (.030, -.098), (.014, -.088), (0, -.086)], 'espejo', n=40); q.torno([(.0385, -.117), (.02, -.1185), (0, -.119)], 'lente', n=40); q.caja((0, .03, .027), (.012, .030, .008), 'laton', .003); q.guarda('linterna', .05)
# ---- Proa hundida: roda en x = 0, popa hacia -x; cubierta hacia y = 20 ----
def ancho(d): return 13.6 * (1 - math.exp(-(d / 15.) ** 1.12))
def alto(d): return 20 + 2.6 * max(0, 1 - d / 46) ** 2
def golpe(p, k=1.): return Vector((0, 0, 1)) * (noise.noise(p * .11) * 1.1 + noise.noise(p * .35) * .30) * k
def costado(d, k):
    y = alto(d) * k; f = (.46 + .54 * max(0, k) ** .75) * (1 - .5 * max(0, .12 - k) / .12); z = ancho(d) * f + .10; x = -d + 1.3 * (k - .5) * math.exp(-d / 6); p = Vector((x, y, z)); g = min(1, d / 9); return p + golpe(p, g)
def pecio():
    random.seed(9); q = Pieza(); F, T = 40., 72.
    for s in (1, -1):
        esp = lambda p: (p[0], p[1], p[2] * s)
        q.rejilla(lambda u, v: esp(costado(T * u ** 1.35, v if T * u ** 1.35 < F else v * (alto(F) - 2.7) / alto(F))), 190, 62, 'oxido', .5)
        # amurada rota por tramos
        q.rejilla(lambda u, v: esp(costado(1. + (F - 1.) * u, 1) + Vector((0, 1.05 * v * (1 if noise.noise(Vector((u * 9, s, 0))) > -.28 else .25), 0))), 150, 2, 'oxido', .6, .10)
        for h in (.52, .66, .80): # cintón y portillos
            if h == .80: q.tubo([esp(costado(.3 + (F - .3) * i / 120, .915) + Vector((0, 0, .05))) for i in range(121)], .12, 'oxido', 6)
            d = 7. + 2.2 * (h > .6)
            while d < T - 3:
                p = costado(d, h); n = (costado(d + .2, h) - costado(d - .2, h)).cross(costado(d, h + .01) - p).normalized(); n = -n if n.z < 0 else n; t = Vector((0, 1, 0)); o = t.cross(n).normalized(); t = n.cross(o); c = p + n * .05
                q.tubo([esp(c + (t * C(2 * PI * i / 18) + o * S(2 * PI * i / 18)) * .31) for i in range(18)], .06, 'oxido', 6, cierra=True); q.pon([esp(c + n * .01 + (t * C(2 * PI * i / 18) + o * S(2 * PI * i / 18)) * .29) for i in range(18)], [tuple(range(18))], 'hueco'); d += 1.9 if int(d * 3) % 4 else 3.4
        # ancla en su escobén
        p = costado(6.2, .80); q.tubo([esp(p + Vector((.55 * C(2 * PI * i / 24), .75 * S(2 * PI * i / 24), .12))) for i in range(24)], .20, 'oxido', 8, cierra=True); q.pon([esp(p + Vector((.5 * C(2 * PI * i / 20), .7 * S(2 * PI * i / 20), .16))) for i in range(20)], [tuple(range(20))], 'hueco')
        q.caja(esp(p + Vector((0, -1.0, .40))), (.34, 2.6, .30), 'oxido', .06); q.caja(esp(p + Vector((0, -2.35, .46))), (1.5, .55, .5), 'oxido', .12)
        for a in (-1, 1): q.caja(esp(p + Vector((a * .95, -1.65, .55))), (.34, 1.7, .22), 'oxido', .08, Matrix.Rotation(-a * .30, 4, 'Z'))
        # barandilla doblada
        for i in range(74):
            d = .6 + i * .53
            if noise.noise(Vector((d * .22, 3 * s, 1))) > .22: continue
            b = costado(d, 1) + Vector((0, 1.0, 0)); k = .35 * noise.noise(Vector((d * .5, s, 5))); q.tubo([esp(b), esp(b + Vector((k * .3, 1.1, k)))], .032, 'oxido', 6)
        for h in (.38, .74, 1.1):
            l = []
            for i in range(161):
                d = .6 + i * .244
                if noise.noise(Vector((d * .22, 3 * s, 1))) > .22 or d > F - .6:
                    if len(l) > 3: q.tubo(l, .022, 'oxido', 5)
                    l = []; continue
                k = .35 * noise.noise(Vector((d * .5, s, 5))); l.append(esp(costado(d, 1) + Vector((k * .3 * h, 1.0 + h, k * h))))
            if len(l) > 3: q.tubo(l, .022, 'oxido', 5)
    def cub(d, v, y): p = costado(d, 1); z = p.z * (v * 2 - 1); return Vector((p.x, y(d) + .18 * (1 - (v * 2 - 1) ** 2) + .16 * noise.noise(Vector((d * .3, z * .3, 2))), z))
    q.rejilla(lambda u, v: cub(.2 + (F - .2) * u, v, lambda d: alto(d) - .1), 90, 30, 'cubierta', .4); q.rejilla(lambda u, v: cub(F + (T - F) * u, v, lambda d: alto(d) - 2.8), 50, 24, 'cubierta', .4)
    q.rejilla(lambda u, v: (-F, alto(F) - 2.9 + 2.9 * v, costado(F, 1).z * (u * 2 - 1)), 30, 6, 'oxido', .5)
    # grúa de proa, cabrestantes, bitas, cadenas, escotilla y mástil caído
    y = lambda d: alto(d) + .05
    q.tubo([(-5.5, y(5), 0), (-5.5, y(5) + 2.3, 0)], .26, 'oxido', 12); q.tubo([(-5.9, y(5) + 2.0, 0), (-3.4, y(3) + 2.7, 0), (-1.4, y(1) + 3.5, .1)], lambda t: .24 - .10 * t, 'oxido', 10); q.tubo([(-5.5, y(5) + 2.4, 0), (-1.5, y(1) + 3.6, .1)], .035, 'oxido', 5)
    for s in (1, -1):
        for d, z in ((9, 2.2), (13, 3.3)): q.torno([(0, 0), (.75, 0), (.75, .15), (.42, .30), (.36, .75), (.52, 1.0), (.62, 1.1), (.55, 1.22), (0, 1.25)], 'oxido', Matrix.Translation((-d, y(d), z * s)), 24)
        for d in (17, 24, 31): [q.torno([(0, 0), (.24, 0), (.22, .75), (.31, .82), (.28, .95), (0, .98)], 'oxido', Matrix.Translation((-d - e, y(d), (ancho(d) - 1.9) * s)), 18) for e in (0, .9)]
        for i in range(26): d = 6.4 + i * .30; q.tubo([(-d + .20 * C(a) * (1 if i % 2 else .8), y(d) + .10 + (.09 * S(a) if i % 2 else .02), (1.5 + .03 * i) * s + (.09 * S(a) if not i % 2 else 0)) for a in [2 * PI * k / 12 for k in range(12)]], .045, 'oxido', 5, cierra=True)
    for a, b, t in (((-20.2, 0, 0), (0, .9, 5.2), 1), ((-25.8, 0, 0), (0, .9, 5.2), 1), ((-23, 0, 2.6), (5.6, .9, 0), 0), ((-23, 0, -2.6), (5.6, .9, 0), 0)): q.caja((a[0], y(22) + .4, a[2]), (max(.16, b[0]), b[1], max(.16, b[2])), 'oxido', .03)
    q.caja((-23, y(22) + .1, 0), (5.4, .05, 5.0), 'hueco', 0)
    q.tubo([Vector((-46, alto(46) - 2.5, 1.)).lerp(Vector((-69, alto(60) + 7.2, 2.2)), i / 20) + Vector((0, -.6 * S(PI * i / 20), 0)) for i in range(21)], lambda t: .62 - .30 * t, 'oxido', 14)
    # casetas de la cubierta, ya medio hundidas
    for n, (a, b, w) in enumerate(((60, 72, 9.), (62, 72, 8.2), (64, 72, 7.))):
        h = alto(60) - 2.7 + n * 2.7
        def pared(u, v, a=a, w=w, h=h, n=n): z = (u * 2 - 1) * w; return Vector((-a - .05 * z * z * .3 - (.5 + .5 * n) * noise.noise(Vector((z * .3, v, n))), h + 2.7 * v - .5 * n * max(0, noise.noise(Vector((z * .2, 7, n)))), z))
        q.rejilla(pared, 40, 6, 'oxido', .7, .12); q.rejilla(lambda u, v, a=a, b=b, w=w, h=h: (-a + .6 - (b - a) * v, h + 2.7 + .25 * noise.noise(Vector((u * 6, v * 5, 3))), (u * 2 - 1) * (w + .4)), 30, 14, 'cubierta', .5, .12)
        for s in (1, -1): q.rejilla(lambda u, v, a=a, b=b, w=w, h=h: (-a - (b - a) * u, h + 2.7 * v, w * s), 12, 4, 'oxido', .7, .1)
        for i in range(9): z = -w * .8 + w * 1.6 * i / 8; p = pared((z / w + 1) / 2, .55); q.pon([(p.x + .12, p.y + b2, z + a2) for a2, b2 in ((-.42, -.6), (.42, -.6), (.42, .6), (-.42, .6))], [(0, 1, 2, 3)], 'hueco')
    # carámbanos de óxido: cuelgan de los bordes, portillos y anclas
    def gota(p, n, l, r):
        k = 9; f = random.random() * 9; q.tubo([p + n * (.05 + .18 * l * .2 * S(PI * min(1, 1.3 * i / k))) + Vector((.07 * S(i * 1.3 + f), -l * i / k, .05 * S(i * 1.9 + f))) for i in range(k + 1)], lambda t: r * (1 - t) ** .6 * (1 + .45 * S(t * 23 + f)) + .006, 'carambano', 6, False)
    for s in (1, -1):
        for i in range(1500):
            d = .3 + (T - 2) * random.random() ** 1.5; w = random.random(); h = (1. if d < F else .87) if w < .36 else .915 if w < .62 else random.choice((.52, .66, .80)) - .012 if w < .80 else .30 + .6 * random.random(); p = costado(d, h)
            if noise.noise(Vector((d * .5, h * 9, 11 * s))) < -.22: continue
            l = (.35 + 2.6 * random.random() ** 2.6) * (1.3 if w < .62 else .8); gota(Vector((p.x, p.y, p.z * s)), Vector((.15, 0, s)), l, .05 + .075 * random.random() * (1 + .3 * l))
        for i in range(26): p = costado(6.2 + 2.2 * (random.random() - .5), .80) + Vector((0, -2.5 + .4 * random.random(), .5)); gota(Vector((p.x, p.y, p.z * s)), Vector((0, 0, s)), .5 + 1.6 * random.random(), .08)
    q.guarda('pecio', 5., 28, 50)
# ---- Peces: cabeza hacia +x ----
def rape():
    random.seed(12); q = Pieza(); R = lambda t: .155 * (max(0, S(PI * min(1, (t + .03) ** .62))) ** .8) * (1 - .55 * t) + .012
    def cuerpo(u, v):
        a = 2 * PI * v; r = R(u); x = .24 - .52 * u; y = r * C(a) * 1.12; z = r * S(a) * .82; bo = math.exp(-(u / .16) ** 2); y += -.02 * u + (.075 * bo * (1 if C(a) > 0 else -1) * abs(C(a)) ** .5 if u < .4 else 0); x += -.10 * bo * (1 - abs(C(a))) + (.045 * bo if C(a) < 0 else 0); p = Vector((x, y, z)); return p * (1 + .05 * noise.noise(p * 22)) + Vector((0, 0, 0))
    q.rejilla(cuerpo, 60, 56, 'piel', .5); q.rejilla(lambda u, v: (.20 - .16 * u, .050 * C(2 * PI * v) * (1 - u), .085 * S(2 * PI * v) * (1 - u * .6)), 10, 24, 'hueco', .5)
    for s in (1, -1):
        for i in range(13): # dientes
            a = PI * (i + .5) / 13; z = .100 * C(a); x = .085 + .135 * S(a); l = .030 + .038 * random.random(); q.tubo([(x, -.088 * s, z), (x + .004, (-.088 + l * .6) * s, z * .97), (x - .006, (-.088 + l) * s, z * .93)], lambda t: .0055 * (1 - t) + .0005, 'hueso', 6)
        q.torno([(0, .012), (.010, .008), (.014, 0), (.010, -.006)], 'ojo', Matrix.Translation((.085, .098, .078 * s)) @ Matrix.Rotation(PI / 2 * s, 4, 'X'), 18)
        q.rejilla(lambda u, v: (-.05 - .11 * u, -.02 + (v - .5) * (.05 + .11 * u), (.105 + .05 * u + .008 * S(v * 26)) * s), 8, 26, 'aleta', .4, .003)
    q.rejilla(lambda u, v: (-.27 - .17 * u, (v - .5) * (.05 + .20 * u), .010 * S(v * 30) * u), 10, 32, 'aleta', .4, .003)
    for a, b, s in ((-.10, -.22, 1), (-.12, -.22, -1)): q.rejilla(lambda u, v: (a + (b - a) * v - .05 * u, s * (.055 - .02 * v + .09 * u), .006 * S(v * 24) * u), 8, 20, 'aleta', .4, .003)
    c = [(.10, .145, 0), (.13, .22, 0), (.20, .275, 0), (.285, .285, .004), (.345, .250, .008)]; q.tubo([Vector(c[i // 6]).lerp(Vector(c[min(4, i // 6 + 1)]), (i % 6) / 6) for i in range(25)], lambda t: .0055 - .003 * t, 'piel', 8); q.torno([(0, .021), (.012, .016), (.019, .004), (.018, -.008), (.009, -.018), (0, -.020)], 'cebo', Matrix.Translation((.347, .236, .008)), 24); q.guarda('pez-abisal', .12)
def pez():
    random.seed(13); q = Pieza(); R = lambda t: .034 * max(0, S(PI * t ** .72)) ** .75 + .003
    q.rejilla(lambda u, v: (.11 - .20 * u, R(u) * C(2 * PI * v), R(u) * .48 * S(2 * PI * v)), 30, 20, 'escama', .5); q.rejilla(lambda u, v: (-.085 - .055 * u * (.55 + .9 * abs(v - .5)), (v - .5) * (.012 + .075 * u), 0), 6, 12, 'aleta', .4, .0015); q.rejilla(lambda u, v: (.03 - .06 * v - .015 * u, .030 + .022 * u * (1 - v), 0), 4, 8, 'aleta', .4, .0015)
    for s in (1, -1): q.torno([(0, .004), (.0045, .003), (.006, 0)], 'ojo', Matrix.Translation((.088, .006, .0115 * s)) @ Matrix.Rotation(PI / 2 * s, 4, 'X'), 12)
    q.guarda('pez-plata', .03)
def rocas():
    for n in range(3):
        random.seed(20 + n); q = Pieza(); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=5, radius=1)
        for v in b.verts: p = v.co.copy(); o = Vector((n * 7.3, 0, 0)); k = 1 + .55 * noise.noise(p * .9 + o) + .22 * noise.noise(p * 2.3 + o) + .07 * noise.noise(p * 7 + o) - .10 * abs(noise.noise(p * 4 + o)); v.co = Vector((p.x * k * 1.15, max(p.y * k * .62, -.25), p.z * k))
        q.bm(b, 'roca'); q.guarda(f'roca-mar-{n + 1}', .8, angulo=60)
def repisa():
    """Borde de un talud: el pecio descansa arriba y delante cae la pared. Mismos ejes que el pecio (roda en x = 0)."""
    random.seed(31); q = Pieza()
    def f(u, v):
        a = -2.75 + 5.5 * u; k = v * 1.9; e = 1 + 2.2 * min(1, max(0, (abs(a) - 1.35) / .9)) ** 2; R = 1 + .16 * noise.noise(Vector((u * 7, 1, 0))) + .07 * noise.noise(Vector((u * 21, 4, 0)))
        if k < .9: r = (k / .9) ** .8 * R; y = 2.6 + 1.5 * noise.noise(Vector((r * 3, a * 2, 3))) - 1.6 * max(0, (k - .66) / .24) ** 2
        else: r = R + .09 * (k - .9) + .07 * noise.noise(Vector((u * 26, k * 7, 2))) * min(1, (k - .9) * 8); y = 1. - 46 * (k - .9)
        p = Vector((-34 + 40 * r * (e if C(a) < 0 else 1) * C(a), y, 21 * r * min(e, 1.5) * S(a))); w = min(1, max(0, (k - .8) * 5)); return p + Vector((C(a), .5, S(a))) * (1.5 * noise.noise(p * .28) + .8 * abs(noise.noise(p * .75)) + .25 * noise.noise(p * 2.1)) * w
    q.rejilla(f, 420, 190, 'risco', .5); q.guarda('repisa-mar', 4., 28, 70)
TODO = {'repisa': repisa, 'barca': barca, 'farol': farol, 'linterna': linterna, 'pecio': pecio, 'pez-abisal': rape, 'pez-plata': pez, 'rocas': rocas}
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); [TODO[n]() for n in (sys.argv[1:] or TODO)]
