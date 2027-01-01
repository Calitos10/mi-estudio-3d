"""Animales del mar hechos por código (formas suaves con distancias y cubos marchantes).
Uso: python animales_mar.py carpeta_de_salida [rape calamar pez pepino]
Medida: largo del cuerpo cerca de 1. Cabeza hacia +Z, arriba +Y. Color de vértice: rgb y, en a, lo que mueve el motor:
rape: a = 1 luz del señuelo, .5 diente, .3 ojo; calamar y pez: a = .3 ojo; pepino: a = cuánto se mueve la pata (0 a 1)."""
import sys, os, numpy as np, bpy
from skimage.measure import marching_cubes
SAL = sys.argv[1]; QUE = sys.argv[2:] or ['rape', 'calamar', 'pez', 'pepino']
L = lambda p: np.sqrt((p**2).sum(-1))
def cap(p, a, b, ra, rb): a, b = np.array(a, float), np.array(b, float); ab = b - a; h = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return L(p - a - h[..., None] * ab) - (ra + (rb - ra) * h)
def elip(p, c, r): q = p - np.array(c, float); r = np.array(r, float); k0 = L(q / r); return k0 * (k0 - 1) / np.maximum(L(q / r**2), 1e-6)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def tubo(p, pts, ra, rb): # tubo suave por varios puntos
    d = None; n = len(pts) - 1
    for i in range(n): x = cap(p, pts[i], pts[i + 1], ra + (rb - ra) * i / n, ra + (rb - ra) * (i + 1) / n); d = x if d is None else np.minimum(d, x)
    return d
def arco(a, b, c, n=7): a, b, c = map(lambda x: np.array(x, float), (a, b, c)); return [(1 - t)**2 * a + 2 * t * (1 - t) * b + t * t * c for t in np.linspace(0, 1, n)]
def ruido(p, f): q = p * f; return (np.sin(q[..., 0] * 1.7 + 1.3 * np.sin(q[..., 1] * 1.1)) * np.sin(q[..., 1] * 1.3 + 1.7 * np.sin(q[..., 2] * .9)) * np.sin(q[..., 2] * 1.5 + 1.1 * np.sin(q[..., 0] * 1.2)))
def aleta(p, eje_u, eje_v, o, largo, ancho, gr, radios=9, caida=.5): # abanico fino con radios marcados
    u, v, o = (np.array(x, float) for x in (eje_u, eje_v, o)); u /= L(u); v = v - (v @ u) * u; v /= L(v); w = np.cross(u, v); q = p - o; a, b, c = q @ u, q @ v, q @ w
    an = np.arctan2(b, np.maximum(a, 1e-4)); R_ = np.hypot(a, b); tope = largo * (1 - caida * np.abs(an / ancho)**2) * (1 + .05 * np.cos(an * radios * 2)); g = gr * (1 - .6 * np.clip(R_ / largo, 0, 1)) * (.6 + .5 * np.cos(an * radios * 2))
    return np.maximum(np.maximum(np.abs(c) - np.maximum(g, gr * .25), R_ - tope), (np.abs(an) - ancho) * np.maximum(R_, .02))
def malla(f, lo, hi, paso):
    ej = [np.arange(a, b, paso) for a, b in zip(lo, hi)]; val = np.empty([len(e) for e in ej], np.float32)
    for i in range(0, len(ej[0]), 16): val[i:i + 16] = f(np.stack(np.meshgrid(ej[0][i:i + 16], ej[1], ej[2], indexing='ij'), -1))
    v, c, _, _ = marching_cubes(val, 0, spacing=(paso,) * 3); return v + np.array(lo), c
def normales(f, v, h): n = np.stack([f(v + np.eye(3)[i] * h) - f(v - np.eye(3)[i] * h) for i in range(3)], -1); return n / np.maximum(L(n), 1e-6)[:, None]
def sombra(f, v, n, ds):
    o = np.zeros(len(v)); s = 1.
    for d in ds: o += s * np.clip(d - f(v + n * d), 0, None) / d; s *= .72
    return np.clip(1 - .42 * o, .10, 1)[:, None]
def guarda(nombre, f, color, lo, hi, paso, reduce, licencia, sombras):
    bpy.ops.wm.read_factory_settings(use_empty=True); v, c = malla(f, lo, hi, paso); n = normales(f, v, paso * .5); col = np.asarray(color(v), np.float32); col[:, :3] *= sombra(f, v, n, sombras); print(nombre, len(v), 'puntos')
    me = bpy.data.meshes.new(nombre); g = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], -1); me.from_pydata(g(v).tolist(), [], c[:, ::-1].tolist()); me.update(); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', col.ravel())
    for q in me.polygons: q.use_smooth = True
    me.normals_split_custom_set_from_vertices(g(n).tolist()); o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); m = bpy.data.materials.new('piel'); m.use_nodes = True; nt = m.node_tree; b = [q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'][0]; k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = 'Col'; nt.links.new(k.outputs[0], b.inputs['Base Color']); nt.links.new(k.outputs[1], b.inputs['Alpha']); me.materials.append(m)
    if reduce < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = reduce; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    os.makedirs(f'{SAL}/{nombre}', exist_ok=True); bpy.ops.export_scene.gltf(filepath=f'{SAL}/{nombre}/modelo.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False); open(f'{SAL}/{nombre}/objeto.json', 'w').write('{\n  "nombre": "%s",\n  "origen": "Creado por código: fabricas/objetos/animales_mar.py",\n  "licencia": "Propio",\n  "modelo": "modelo.glb"\n}\n' % licencia)
mezcla = lambda a, b, k: np.array(a) * (1 - k[:, None]) + np.array(b) * k[:, None]; paso = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- Rape abisal: boca enorme, dientes finos, piel rugosa y señuelo con luz ----
RX, RY = .37, .25; rng = np.random.default_rng(13)
def labio(a): # borde de la boca: a en grados, 0 a la derecha, 90 arriba
    a = np.radians(a); return np.array([RX * np.cos(a), -.06 + RY * np.sin(a), .43 - .30 * np.cos(a)**2 + (.05 if np.sin(a) < 0 else -.03) * abs(np.sin(a))])
DIENTES = []
for s, desde, n in ((1, 18, 13), (-1, -165, 14)):
    for i in range(n): a = desde + (147 if s > 0 else 150) * i / (n - 1) + rng.uniform(-3, 3); o = labio(a); l = rng.uniform(.09, .24) * (1.1 if i % 2 else .7); DIENTES.append((o, o + np.array([-o[0] * .10, -s * l * .6, .05]), o + np.array([-o[0] * .22, -s * l, .02]), .0135 + .006 * rng.random()))
SEN = arco([0, .40, .22], [0, .98, .50], [0, .62, .98], 12)
def r_dientes(p): return np.min([np.minimum(cap(p, a, b, r, r * .72), cap(p, b, c, r * .72, r * .10)) for a, b, c, r in DIENTES], 0)
def r_cuerpo(p):
    x = elip(p, [0, 0, 0], [.43, .47, .53]); x = une(x, elip(p, [0, -.02, -.45], [.24, .29, .48]), .22); x = une(x, cap(p, [0, 0, -.75], [0, .02, -1.05], .11, .06), .12)
    x = une(x, elip(p, [0, -.27, .28], [.37, .13, .26]), .10) # mandíbula de abajo, hacia fuera
    for s in (-1, 1): x = une(x, elip(p, [s * .30, .20, .24], [.12, .10, .14]), .07)
    x = -une(-x, elip(p, [0, -.05, .46], [.335, .205, .50]), .035); lb = np.min([cap(p, labio(a), labio(a + 12), .036, .036) for a in range(0, 360, 12)], 0); x = une(x, lb, .045)
    return x - .011 * ruido(p, 19.) - .006 * ruido(p, 43.) - .03 * np.maximum(0, ruido(p + 3., 8.))**2
def r_ojos(p): return np.minimum(elip(p, [.325, .235, .33], [.052, .052, .052]), elip(p, [-.325, .235, .33], [.052, .052, .052]))
def r_aletas(p):
    x = aleta(p, [0, .15, -1], [0, 1, 0], [0, .02, -.98], .50, .95, .012, 8); x = np.minimum(x, aleta(p, [0, .8, -.6], [0, .3, 1], [0, .28, -.52], .34, .8, .011, 7)); x = np.minimum(x, aleta(p, [0, -.8, -.6], [0, .3, 1], [0, -.24, -.60], .28, .7, .011, 6))
    for s in (-1, 1): x = np.minimum(x, aleta(p, [s * .8, .05, -.6], [0, 1, .1], [s * .36, -.08, -.20], .34, .9, .011, 7))
    return x
def r_senuelo(p): return np.minimum(tubo(p, SEN, .020, .009), np.minimum(elip(p, SEN[-1], [.052, .062, .052]), tubo(p, arco(SEN[-1], SEN[-1] + np.array([.02, -.10, .03]), SEN[-1] + np.array([-.02, -.19, .0])), .008, .003)))
def rape(p): return np.minimum(np.minimum(une(une(r_cuerpo(p), r_aletas(p), .05), np.minimum(r_senuelo(p), 9), .03), r_dientes(p)), r_ojos(p))
def c_rape(v):
    k = np.zeros((len(v), 4)); base = mezcla([.085, .055, .040], [.20, .125, .080], paso(-.3, .5, ruido(v, 15.) + .5 * ruido(v, 37.))); base = mezcla([1, 1, 1], [1.5, 1.35, 1.2], paso(.05, -.4, v[:, 1])) * base; dentro = paso(.03, -.03, elip(v, [0, -.05, .46], [.37, .24, .56])) * paso(.47, .30, v[:, 2]); base = base * (1 - dentro[:, None]) + np.array([.16, .022, .020]) * dentro[:, None]; k[:, :3] = base
    al = r_aletas(v) < .006; k[al, :3] = [.13, .065, .045]; di = r_dientes(v) < .002; k[di] = [.86, .82, .66, .5]; o = r_ojos(v) < .003; q = v[o] * [np.sign(1), 1, 1]; c = np.where(np.abs(q[:, :1]) > 0, np.abs(q) - [.325, .235, .33], 0); pu = (c @ np.array([.45, .25, .86])) / .052; k[o] = np.where((pu > .80)[:, None], [.004, .004, .006, .3], np.where((pu > .5)[:, None], [.45, .50, .42, .3], [.20, .18, .13, .3])); s = (L(v - SEN[-1]) < .075); k[s] = [.55, 1., .85, 1.]; return k

# ---- Calamar ----
def angu(i, n): return 2 * np.pi * (i + .5) / n
def k_brazos(p):
    d = None
    for i in range(8): a = angu(i, 8); e = np.array([np.cos(a), np.sin(a), 0]); l = 1.0 + .18 * ((i * 5) % 3); x = tubo(p, arco(e * .085 + [0, 0, -.16], e * .24 + [0, 0, -.6], e * .11 + [0, 0, -.16 - l], 9), .046, .007); d = x if d is None else np.minimum(d, x)
    for s in (-1, 1): d = np.minimum(d, np.minimum(tubo(p, arco([s * .06, -.05, -.16], [s * .13, -.16, -1.0], [s * .10, -.02, -1.85], 12), .018, .011), elip(p, [s * .10, -.02, -1.92], [.034, .020, .14])))
    return d
def calamar(p):
    R_ = np.interp(p[..., 2], [.02, .10, .35, .75, 1.10, 1.28], [.165, .20, .215, .165, .075, .012]); x = (np.hypot(p[..., 0], p[..., 1] * 1.06) - R_) * .9; x = np.maximum(np.maximum(x, .02 - p[..., 2]), p[..., 2] - 1.30); al = np.maximum(np.abs(p[..., 1]) - .016 * np.clip(1.4 - np.abs(p[..., 0]) * 2., .25, 1), (np.abs(p[..., 0]) / .50 + np.abs((p[..., 2] - .90) / .36)**1.5 - 1) * .28); x = une(x, al, .05)
    c = elip(p, [0, 0, -.06], [.135, .125, .15]); x = une(x, c, .02); x = une(x, cap(p, [0, -.14, .06], [0, -.15, -.08], .05, .035), .03); x = une(x, k_brazos(p), .035); return np.minimum(x, k_ojos(p))
def k_ojos(p): return np.minimum(elip(p, [.125, .01, -.06], [.050, .062, .062]), elip(p, [-.125, .01, -.06], [.050, .062, .062]))
def c_cal(v): k = np.zeros((len(v), 4)); m = paso(-.1, .45, ruido(v, 30.) + .6 * ruido(v, 61.)); b = mezcla([.62, .30, .27], [.50, .075, .065], m); b = mezcla([1, 1, 1], [1.35, 1.5, 1.45], paso(.05, -.18, v[:, 1])) * b; k[:, :3] = b; o = k_ojos(v) < .002; r = np.hypot(v[o][:, 1] - .01, v[o][:, 2] + .06); k[o] = np.where((r < .026)[:, None], [.004, .004, .008, .3], np.where((r < .045)[:, None], [.75, .62, .30, .3], [.55, .55, .58, .3])); return k

# ---- Pez de banco ----
def z_ojos(p): return np.minimum(elip(p, [.058, .03, .36], [.018, .032, .032]), elip(p, [-.058, .03, .36], [.018, .032, .032]))
def pez(p): x = elip(p, [0, 0, .08], [.075, .17, .44]); x = une(x, cap(p, [0, 0, -.28], [0, 0, -.42], .040, .026), .06); x = une(x, aleta(p, [0, .75, -.66], [0, .3, 1], [0, 0, -.40], .26, .32, .009, 4), .02); x = une(x, aleta(p, [0, -.75, -.66], [0, .3, 1], [0, 0, -.40], .26, .32, .009, 4), .02); x = une(x, aleta(p, [0, .7, -.7], [0, .5, 1], [0, .11, .12], .22, .55, .008, 6), .02); x = une(x, aleta(p, [0, -.7, -.7], [0, .5, 1], [0, -.11, -.05], .15, .5, .008, 5), .02); return np.minimum(x, z_ojos(p))
def c_pez(v): k = np.zeros((len(v), 4)); k[:, :3] = mezcla([.62, .70, .72], [.05, .13, .19], paso(.0, .09, v[:, 1])); li = np.exp(-((v[:, 1] - .025) / .012)**2) * paso(.3, .2, v[:, 2]); k[:, :3] += li[:, None] * np.array([.25, .22, .05]); o = z_ojos(v) < .002; r = np.hypot(v[o][:, 1] - .03, v[o][:, 2] - .36); k[o] = np.where((r < .018)[:, None], [.004, .004, .006, .3], [.8, .78, .6, .3]); return k

# ---- Pepino de mar translúcido que camina (holoturia de patas) ----
PATAS = [(s, .34 - .135 * i) for i in range(6) for s in (-1, 1)]
def p_patas(p): return np.min([tubo(p, arco([s * .15, .25, z], [s * .34, .22, z * 1.06], [s * .30, .035, z * 1.12], 7), .050, .032) for s, z in PATAS] + [elip(p, [s * .30, .024, z * 1.12], [.042, .024, .046]) for s, z in PATAS], 0)
def p_ant(p): return np.min([tubo(p, arco([s * .09, .50, z], [s * .16, .80, z + d * .2], [s * .24, .86, z + d], 10), .026, .010) for s, z, d in ((1, .16, .30), (-1, .16, .26), (1, -.20, -.34), (-1, -.20, -.28))], 0)
def p_boca(p): return np.min([tubo(p, arco([.06 * np.cos(a), .22 + .05 * np.sin(a), .46], [.15 * np.cos(a), .19 + .11 * np.sin(a), .55], [.12 * np.cos(a), .10 + .08 * np.sin(a), .62], 6), .018, .011) for a in (i * 2 * np.pi / 9 for i in range(9))] + [L(p - np.array([.12 * np.cos(a), .10 + .08 * np.sin(a), .62])) - .023 for a in (i * 2 * np.pi / 9 for i in range(9))], 0)
def pepino(p): x = elip(p, [0, .34, 0], [.235, .215, .50]); x = x - .010 * np.sin(p[..., 2] * 38) * np.clip(1 - np.abs(p[..., 2]) * 1.9, 0, 1) - .006 * ruido(p, 17.); x = une(x, p_patas(p), .07); x = une(x, p_ant(p), .05); return une(x, p_boca(p), .03)
def c_pep(v): k = np.zeros((len(v), 4)); b = mezcla([.92, .42, .46], [.98, .66, .64], paso(.2, .55, v[:, 1])); tri = np.exp(-((np.hypot(v[:, 0], v[:, 1] - .33) - .0) / .30)**2); k[:, :3] = b * (.8 + .2 * tri[:, None]); k[:, 3] = np.where(v[:, 1] < .26, np.clip((.26 - v[:, 1]) / .24, 0, 1) * (np.abs(v[:, 0]) > .12), 0); return k
if 'rape' in QUE: guarda('rape', rape, c_rape, [-.78, -.62, -1.55], [.78, 1.02, 1.12], .0078, .75, 'Rape abisal con señuelo luminoso', (.02, .05, .11, .22))
if 'calamar' in QUE: guarda('calamar', calamar, c_cal, [-.56, -.32, -2.12], [.56, .32, 1.36], .0085, .8, 'Calamar', (.02, .05, .1))
if 'pez' in QUE: guarda('pez', pez, c_pez, [-.12, -.30, -.68], [.12, .36, .56], .0075, .16, 'Pez de banco', (.02, .05))
if 'pepino' in QUE: guarda('pepino-mar', pepino, c_pep, [-.45, -.03, -.72], [.45, .95, .70], .0085, .45, 'Pepino de mar translúcido que camina', (.02, .05, .1))
