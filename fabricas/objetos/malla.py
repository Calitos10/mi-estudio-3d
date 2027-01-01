"""Piezas básicas para fabricar objetos por código: mallas, cajas con bisel, tubos, letras con volumen y sombra de contacto horneada."""
import math, json, os
import numpy as np
V = lambda *a: np.array(a, float); rampa = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Malla:
    def __init__(s): s.v, s.f, s.c, s.e, s.m, s.v2, s.fijo, s.n = [], [], [], [], [], [], [], 0
    def mete(s, v, f, c, emite=0, metal=0, v2=None, fijo=0):
        v = np.asarray(v, float).reshape(-1, 3); f = np.asarray(f, int).reshape(-1, 3); s.v.append(v); s.v2.append(v if v2 is None else v2); s.fijo.append(fijo); s.f.append(f + s.n); s.c.append(np.broadcast_to(np.asarray(c, float), v.shape).copy()); s.e.append(np.full(len(v), float(emite))); s.m.append(np.full(len(v), float(metal))); s.n += len(v)
    def rejilla(s, P, c, cierra=False, gira=False, **k):
        P = np.asarray(P, float); n, m = P.shape[:2]; i = np.arange(n * m).reshape(n, m); a = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); f = np.concatenate([np.stack([a[0], a[1], a[2]], -1), np.stack([a[0], a[2], a[3]], -1)]); s.mete(P, f[:, ::-1] if gira else f, c if np.ndim(c) == 1 else np.asarray(c).reshape(-1, 3), **k)
    def caja(s, c0, t, col, giro=None, bisel=.12, **k):
        t = np.asarray(t, float) / 2; b = min(t) * bisel * 2; r = []; F = []
        for e in range(3):
            for sg in (-1, 1):
                u, w = (e + 1) % 3, (e + 2) % 3; q = []
                for a, d in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = np.zeros(3); p[e] = sg * t[e]; p[u] = a * (t[u] - b); p[w] = d * (t[w] - b); q.append(p)
                i = len(r); r += q; F += [[i, i + 1, i + 2], [i, i + 2, i + 3]] if sg > 0 else [[i, i + 2, i + 1], [i, i + 3, i + 2]]
        from itertools import product
        pts = np.array(r)                                              # cantos y esquinas: se cierran con el casco convexo de cada arista
        for e in range(3):
            u, w = (e + 1) % 3, (e + 2) % 3
            for su, sw in product((-1, 1), (-1, 1)):
                P = []
                for a in (-1, 1): p = np.zeros(3); p[e] = a * (t[e] - b); p[u] = su * t[u]; p[w] = sw * (t[w] - b); q = p.copy(); q[u] = su * (t[u] - b); q[w] = sw * t[w]; P.append((p, q))
                i = len(r); r += [P[0][0], P[1][0], P[1][1], P[0][1]]; f = [[i, i + 1, i + 2], [i, i + 2, i + 3]]; n = np.cross(r[i + 1] - r[i], r[i + 2] - r[i]); o = np.zeros(3); o[u] = su; o[w] = sw; F += f if n @ o > 0 else [x[::-1] for x in f]
        p = np.array(r); p = p @ np.array(giro).T if giro is not None else p; s.mete(p + np.asarray(c0), F, col, **k)
    def junta(s): return [np.concatenate(x) for x in (s.v, s.f, s.c, s.e, s.m, s.v2)]
def tubo(m, pts, r, col, n=8, **k):
    pts = np.array(pts, float); tg = np.gradient(pts, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); a = np.linspace(0, 2 * math.pi, n + 1); P = []
    for p, t in zip(pts, tg): u = np.cross(t, V(.13, .2, 1)); u /= np.linalg.norm(u); w = np.cross(t, u); P.append(p + r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    m.rejilla(P, col, gira=True, **k)

def letras(m, texto, fuente, tam, fondo, col, en=(0, 0, 0), **k):
    """Texto con relieve, centrado en "en" y mirando hacia +Z."""
    import bpy
    c = bpy.data.curves.new('t', 'FONT'); c.body = texto; c.font = bpy.data.fonts.load(fuente, check_existing=True); c.size = tam; c.extrude = fondo / 2; c.bevel_depth = fondo * .16; c.bevel_resolution = 1; c.align_x = 'CENTER'; c.resolution_u = 6; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); bpy.data.objects.remove(o)
    v = v.reshape(-1, 3).astype(float); f = f.reshape(-1, 3); v = v[f].reshape(-1, 3); f = np.arange(len(v)).reshape(-1, 3); v[:, 1] -= (v[:, 1].max() + v[:, 1].min()) / 2; v[:, 0] -= (v[:, 0].max() + v[:, 0].min()) / 2; m.mete(v + V(*en), f, col, **k)
def torno(m, perfil, n, col, en=(0, 0, 0), eje='y', **k):
    a = np.linspace(0, 2 * math.pi, n + 1); P = [[(r * math.cos(t), y, -r * math.sin(t)) if eje == 'y' else (r * math.cos(t), r * math.sin(t), y) for t in a] for r, y in perfil]; m.rejilla(np.array(P) + V(*en), col, gira=True, **k)
def esfera(m, c0, r, col, n=20, **k):
    u, w = np.meshgrid(np.linspace(0, math.pi, n), np.linspace(0, 2 * math.pi, n * 2), indexing='ij'); r = np.broadcast_to(np.asarray(r, float), 3); m.rejilla(np.stack([np.sin(u) * np.cos(w) * r[0], np.cos(u) * r[1], np.sin(u) * np.sin(w) * r[2]], -1) + V(*c0), col, **k)
def exportar(piezas, carpeta, nombre, origen, dist=1.2, muestras=48, extra=None, liso=40):
    """Hornea la sombra de contacto de cada pieza y escribe modelo.bin y objeto.json (posición, normal, color con oclusión en alfa, y brillo/metal)."""
    import bpy
    Sc = bpy.context.scene; Sc.render.engine = 'CYCLES'; Sc.cycles.samples = muestras; w = bpy.data.worlds.new('w'); Sc.world = w; w.light_settings.distance = dist; binario, partes = [], {}
    def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
    for n, m in piezas.items():
        v, f, c, e, me_, _ = m.junta(); me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], f.tolist()); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(liso)); o = bpy.data.objects.new(n, me); Sc.collection.objects.link(o); me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); mt = bpy.data.materials.new('m'); mt.use_nodes = True; me.materials.append(mt)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); a = np.empty(len(me.loops) * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', a); nn = np.array([x.vector[:] for x in me.corner_normals], np.float32); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); ao = a.reshape(-1, 4)[:, 0]; bpy.data.objects.remove(o)
        cla = np.c_[li, np.round(nn * 24)].astype(int); _, pr, inv = np.unique(cla, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv); ao = np.bincount(inv, ao) / cnt; V2 = v[li[pr]]; N2 = nn[pr]; col = np.c_[np.sqrt(np.clip(c[li[pr]], 0, 1)), np.clip(ao, 0, 1)]
        partes[n] = dict(n=len(V2), i=len(inv), pos=mete(V2, '<f4'), nor=mete(np.round(N2 * 127), 'i1'), col=mete(np.round(col * 255), 'u1'), dato=mete(np.round(np.clip(np.c_[e[li[pr]], me_[li[pr]]], 0, 1) * 255), 'u1'), ind=mete(inv, '<u4')); print(n, len(inv) // 3, 'triángulos', flush=True)
    os.makedirs(carpeta, exist_ok=True); b = b''.join(binario); open(carpeta + '/modelo.bin', 'wb').write(b); json.dump(dict(nombre=nombre, origen='Creado por código: ' + origen, licencia='Propio', modelo='modelo.bin', partes=partes, **(extra or {})), open(carpeta + '/objeto.json', 'w'), ensure_ascii=False); print('total', round(len(b) / 1e6, 1), 'MB')
