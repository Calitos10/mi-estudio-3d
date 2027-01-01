"""Nave flecha: casco de paneles, cañón central, dos torres escalonadas, nueve motores y alas que se despliegan. Diseño propio.
Uso: python nave.py [--muestras N] carpeta      -> modelo.bin y objeto.json
Unidades: 1 = 9 metros. X derecha, Y arriba, +Z la punta. Largo 1000 (unos 9 km)."""
import sys, json, os, math
import numpy as np
import bpy
SAL = sys.argv[-1]; MUE = int(sys.argv[sys.argv.index('--muestras') + 1]) if '--muestras' in sys.argv else 24
rnd = np.random.default_rng(11)
V = lambda *a: np.array(a, float)

class Malla:
    def __init__(s): s.v, s.f, s.c, s.n = [], [], [], 0
    def quads(s, p, col):                                             # p: (k,4,3) en orden antihorario visto desde fuera
        p = np.asarray(p, float).reshape(-1, 4, 3); k = len(p); s.v.append(p.reshape(-1, 3)); b = s.n + np.arange(k)[:, None] * 4
        s.f.append(np.concatenate([b + [0, 1, 2], b + [0, 2, 3]], 0)); s.c.append(np.repeat(np.broadcast_to(np.asarray(col, float), (k, 3)), 4, 0)); s.n += 4 * k
    def junta(s): return np.concatenate(s.v), np.concatenate(s.f), np.concatenate(s.c)
def tono(k=1.): g = (.100 + .030 * rnd.random() + (.07 if rnd.random() < .07 else 0) - (.045 if rnd.random() < .12 else 0)) * k; return V(g * (1 + .05 * rnd.normal()), g, g * (1.06 + .05 * rnd.normal()))
def prisma(m, a, b, c, d, n, h, col, base=True):
    """Panel que sale h desde el cuadrilátero abcd, con el canto algo metido (bisel)."""
    a, b, c, d, n = (np.asarray(x, float) for x in (a, b, c, d, n)); q = [a, b, c, d]; cen = sum(q) / 4; lado = min(np.linalg.norm(b - a), np.linalg.norm(c - b)); k = min(.35, .35 * h / max(lado, .01) + .02); t = [x + n * h + (cen - x) * k for x in q]
    m.quads([t], col); m.quads([[q[i], q[(i + 1) % 4], t[(i + 1) % 4], t[i]] for i in range(4)], np.asarray(col) * .8)
def normal(a, b, c): n = np.cross(b - a, c - a); return n / max(np.linalg.norm(n), 1e-9)
def chapa(m, A, B, C, D, nu, nv, h=(.25, 1.4), hueco=.16, detalle=.25, k=1., pinta=None):
    """Cubre el cuadrilátero ABCD (A->B es u, A->D es v) con paneles de tamaños distintos y piezas encima."""
    A, B, C, D = (np.asarray(x, float) for x in (A, B, C, D)); P = lambda u, v: (A * (1 - u) + B * u) * (1 - v) + (D * (1 - u) + C * u) * v; n = normal(A, B, D) if np.linalg.norm(np.cross(B - A, D - A)) > 1e-6 else normal(A, B, C)
    g = np.linspace(0, 1, nu + 1); w = np.linspace(0, 1, nv + 1); m.quads([[P(g[i], w[j]), P(g[i + 1], w[j]), P(g[i + 1], w[j + 1]), P(g[i], w[j + 1])] for i in range(nu) for j in range(nv)], V(.035, .036, .042))
    libre = np.ones((nu, nv), bool)
    for i in range(nu):
        for j in range(nv):
            if not libre[i, j]: continue
            a = b = 1
            while i + a < nu and a < 4 and libre[i + a, j] and rnd.random() < .42: a += 1
            while j + b < nv and b < 3 and libre[i:i + a, j + b].all() and rnd.random() < .36: b += 1
            libre[i:i + a, j:j + b] = False; u0, u1, v0, v1 = g[i], g[i + a], w[j], w[j + b]; p = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; lu, lv = np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[3] - p[0])
            if min(lu, lv) < .5: continue
            eu, ev = min(.3, hueco / lu), min(.3, hueco / lv); q = lambda s, t: P(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t); al = h[0] + (h[1] - h[0]) * rnd.random()**2
            col = tono(k) if pinta is None else pinta(q(.5, .5), tono(k)); prisma(m, q(eu, ev), q(1 - eu, ev), q(1 - eu, 1 - ev), q(eu, 1 - ev), n, al, col)
            if rnd.random() < detalle:                                # piezas pequeñas sobre el panel
                for _ in range(rnd.integers(2, 7)):
                    s, t = .12 + .6 * rnd.random(2); ds, dt = (.06 + .2 * rnd.random(2)) * (1, 1) if rnd.random() < .6 else ((.5, .04) if rnd.random() < .5 else (.04, .5)); s1, t1 = min(.9, s + ds), min(.9, t + dt); o = n * al
                    prisma(m, q(s, t) + o, q(s1, t) + o, q(s1, t1) + o, q(s, t1) + o, n, .25 + 1.3 * rnd.random()**2, tono(k * (.8 + .5 * rnd.random())))
def bloque(m, x0, x1, y0, y1, z0, z1, paso=7, caras='xXyYzZ', k=1., **o):
    N = lambda a, b: max(1, int(round(abs(b - a) / paso)))
    F = dict(Y=([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], N(x0, x1), N(z0, z1)), y=([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], N(x0, x1), N(z0, z1)), X=([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], N(z0, z1), N(y0, y1)),
        x=([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], N(z0, z1), N(y0, y1)), Z=([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], N(x0, x1), N(y0, y1)), z=([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], N(x0, x1), N(y0, y1)))
    for c in caras: chapa(m, *F[c], k=k, **o)

# ---- Perfil del casco ----
U = lambda z: (500 - z) / 1000
W = lambda z: 3 + 147 * max(0, U(z))**.95
TE = lambda z: 1.2 + 7 * U(z)
HT = lambda z: 2.2 + 46 * max(0, U(z))**.85
HB = lambda z: 2.0 + 42 * max(0, U(z))**.85
CZ = 330                                                              # aquí empieza el cañón
CW = lambda z: 0 if z >= CZ else (3 + 23 * ((CZ - z) / 830)**.55)
SUE = lambda z: -HB(z) * .30
casco, luces = Malla(), []
def pinta_borde(p, c): b = abs(p[0]) / W(p[2]); return V(.40, .085, .028) * (.75 + .4 * rnd.random()) if b > .90 and rnd.random() < .34 else V(.34, .15, .05) if b > .80 and rnd.random() < .05 else c
Z = np.concatenate([np.linspace(500, 330, 15), np.linspace(330, -500, 60)[1:]])
for z1, z0 in zip(Z[:-1], Z[1:]):                                     # z1 más cerca de la punta
    for s in (1, -1):
        def sec(z): c = CW(z); m1 = c + .42 * (W(z) - c); return dict(c=V(s * c, HT(z), z), m=V(s * m1, HT(z) * .80, z), e=V(s * W(z), TE(z), z), E=V(s * W(z), -TE(z), z), b=V(s * (.50 * W(z)), -HB(z) * .86, z), B=V(0, -HB(z), z), s=V(s * c, SUE(z), z))
        a, b = sec(z1), sec(z0); q = lambda i, j, nu, nv, **o: (chapa(casco, a[i], a[j], b[j], b[i], nu, nv, **o) if s > 0 else chapa(casco, a[j], a[i], b[i], b[j], nu, nv, **o)); n = lambda i, j, p: max(1, int(round(np.linalg.norm(b[j] - b[i]) / p)))
        q('c', 'm', n('c', 'm', 6), 1, h=(.2, 1.0), detalle=.34); q('m', 'e', n('m', 'e', 6), 1, h=(.2, 1.0), pinta=pinta_borde, detalle=.30); q('e', 'E', max(1, n('e', 'E', 7)), 2, h=(.1, .8), detalle=.5, pinta=lambda p, c: V(.46, .10, .03) * (.7 + .5 * rnd.random()) if rnd.random() < .40 else c)
        q('E', 'b', n('E', 'b', 7), 1, h=(.2, 1.1), detalle=.40, pinta=pinta_borde); q('b', 'B', n('b', 'B', 7), 1, h=(.2, 1.1), detalle=.46)
        if z0 < CZ and CW(z1) >= 0: q('s', 'c', n('s', 'c', 5), 3, h=(.2, .9), detalle=.45, k=1.1)
# Nervios a lo largo de la panza y del lomo, para que la velocidad se note al pasar por debajo.
for x, y0 in ((16, 1), (34, .93)):
    for s in (1, -1):
        for z in np.arange(-480, 250, 22): yy = -HB(z) * (y0 - .0); casco_x = s * x * (.3 + .7 * U(z)); bloque(casco, casco_x - 1.6, casco_x + 1.6, yy - 3.0, yy + 3, z, z + 17, paso=6, caras='xXyzZ', detalle=.5)
# ---- Torres escalonadas a los dos lados del cañón ----
for s in (1, -1):
    for x0, x1, z0, z1, a0, a1 in ((26, 88, -470, -190, -6, 16), (27, 76, -462, -238, 16, 31), (28, 65, -452, -286, 31, 46), (29, 54, -440, -330, 46, 62), (32, 46, -424, -366, 62, 76)):
        y0, y1 = HT(-330) * .9 + a0, HT(-330) * .9 + a1; bloque(casco, *((x0, x1) if s > 0 else (-x1, -x0)), y0, y1, z0, z1, paso=6.5, caras='xXYzZ', detalle=.34, k=1.08)
        for y in np.arange(y0 + 3, y1 - 1, 3.1):                       # ventanas de las torres
            for z in np.arange(z0 + 2, z1 - 1, 1.9):
                for x, nx in ((x0 - .95, -1), (x1 + .95, 1)):
                    if rnd.random() < .42: luces.append((s * x, y + .3 * rnd.normal(), z, .16 + .14 * rnd.random(), 0 if rnd.random() < .8 else 1))
            for x in np.arange(x0 + 2, x1 - 1, 1.9):
                for z in (z0 - .95, z1 + .95):
                    if rnd.random() < .42: luces.append((s * x, y, z, .16 + .14 * rnd.random(), 0 if rnd.random() < .8 else 1))
# ---- Bloque de motores ----
MC, MS, MR = 1.0, 31.0, 13.2                                           # centro en altura, separación y radio
bloque(casco, -52, 52, MC - 49, MC + 49, -532, -470, paso=8, caras='xXyYz', h=(.3, 1.8), detalle=.45)
for s in (1, -1): bloque(casco, *sorted((s * 52, s * 128)), -20, 22, -512, -490, paso=8, caras='xXyYz', detalle=.5); bloque(casco, *sorted((s * 56, s * 96)), -27, 30, -520, -500, paso=7, caras='xXyYz', detalle=.5)
# ---- Luces pequeñas del casco ----
for _ in range(5200):
    z = 490 - 985 * rnd.random()**.8; s = 1 if rnd.random() < .5 else -1; r = rnd.random(); w, e = W(z), TE(z)
    if r < .30: x, y = w + .9, (2 * rnd.random() - 1) * e
    elif r < .58: t = rnd.random(); c = CW(z); x0, x1 = c + .42 * (w - c), w; x = x0 + (x1 - x0) * t; y = HT(z) * .8 * (1 - t) + e * t + 1.5
    elif r < .72: t = rnd.random(); c = CW(z); x = c + .42 * (w - c) * t; y = HT(z) * (1 - .2 * t) + 1.5
    else: t = rnd.random(); x = .5 * w + .5 * w * t; y = -(HB(z) * .86 * (1 - t) + e * t) - 1.5
    luces.append((s * x, y, z, .14 + .22 * rnd.random()**3, 0 if rnd.random() < .62 else (1 if rnd.random() < .6 else 2)))
for z in np.arange(-465, CZ - 8, 2.3):                                 # cápsulas: filas de luces en las paredes del cañón
    for y in np.arange(SUE(z) + 2, HT(z) - 1.5, 2.1):
        for s in (1, -1):
            if rnd.random() < .8: luces.append((s * (CW(z) - 1.0), y, z, .30, 3))

# ---- Piezas sueltas: ala (derecha, dos tramos), motor, compuerta y marca ----
def placa(m, pts, y0, y1, n, **o):
    """Placa con forma de cuadrilátero en planta (x,z) y grosor."""
    a, b, c, d = pts; t = lambda p, y: V(p[0], y, p[1]); chapa(m, t(a, y1), t(b, y1), t(c, y1), t(d, y1), *n, **o); chapa(m, t(b, y0), t(a, y0), t(d, y0), t(c, y0), *n, **o)
    for i in range(4): p, q = pts[i], pts[(i + 1) % 4]; chapa(m, t(p, y0), t(q, y0), t(q, y1), t(p, y1), max(1, int(np.hypot(*(np.array(q) - p)) / 7)), 1, h=(.1, .6), pinta=lambda P, c: V(.50, .115, .035) if rnd.random() < .6 else c)
AR = lambda p, c: V(.50, .115, .035) * (.8 + .4 * rnd.random()) if rnd.random() < .07 else c
ala1, ala2 = Malla(), Malla()                                          # origen en el eje; el ala sale hacia +X y el borde de ataque mira a +Z
placa(ala1, [(0, 16), (185, 2), (185, -44), (0, -62)], -3.2, 3.2, (22, 8), detalle=.3, pinta=AR); bloque(ala1, -14, 14, -6, 6, -40, 14, paso=6, detalle=.6)
for x in (40, 95, 150): bloque(ala1, x - 5, x + 5, 3.2, 5.6, -50, 2, paso=5, detalle=.6); bloque(ala1, x - 5, x + 5, -5.6, -3.2, -50, 2, paso=5, detalle=.6)
placa(ala2, [(0, -2), (118, -20), (118, -38), (0, -40)], -1.9, 1.9, (14, 5), detalle=.3, pinta=AR)
comp = Malla(); bloque(comp, -3, 3, -6.5, 6.5, -62, 62, paso=7, detalle=.6, pinta=lambda p, c: V(.50, .115, .035) if rnd.random() < .3 else c)
def torno(m, perfil, n, col):
    a = np.linspace(0, 2 * math.pi, n + 1); q = []
    for (r0, z0), (r1, z1) in zip(perfil[:-1], perfil[1:]):
        for i in range(n): P = lambda r, z, t: V(r * math.cos(t), r * math.sin(t), z); q.append([P(r0, z0, a[i]), P(r1, z1, a[i]), P(r1, z1, a[i + 1]), P(r0, z0, a[i + 1])])
    m.quads(q, col)
motor = Malla(); R = MR                                                # mira hacia -Z; origen en el centro de la boca
torno(motor, [(R * .98, 9), (R * 1.10, 6), (R * 1.12, -7), (R * 1.04, -9.5), (R * .97, -9.2), (R * .93, -7)], 72, V(.17, .17, .19)); torno(motor, [(R * .93, -7), (R * .86, 2), (R * .80, 9), (R * .74, 14)], 72, V(.09, .09, .10)); torno(motor, [(R * .74, 14), (R * .30, 15), (R * .26, 9), (R * .12, 5), (.01, 4)], 48, V(.12, .12, .13))
torno(motor, [(R * 1.13, 2), (R * 1.19, 1.4), (R * 1.19, -1.4), (R * 1.13, -2)], 72, V(.46, .11, .035))
for i in range(36):                                                    # aletas por fuera y por dentro
    t = 2 * math.pi * i / 36; c, s = math.cos(t), math.sin(t); rot = lambda p: V(p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]); d = .42
    q = [[(R * 1.10, -d, 5), (R * 1.18, -d, 4), (R * 1.18, -d, -6), (R * 1.10, -d, -8)], [(R * 1.10, d, -8), (R * 1.18, d, -6), (R * 1.18, d, 4), (R * 1.10, d, 5)], [(R * 1.18, -d, 4), (R * 1.18, d, 4), (R * 1.18, d, -6), (R * 1.18, -d, -6)]]; motor.quads([[rot(p) for p in f] for f in q], V(.14, .14, .155))
    if i % 2 == 0: q = [[(R * .89, -.25, -5), (R * .62, -.25, 2), (R * .60, -.25, 13), (R * .76, -.25, 13)], [(R * .76, .25, 13), (R * .60, .25, 13), (R * .62, .25, 2), (R * .89, .25, -5)], [(R * .62, .25, 2), (R * .62, -.25, 2), (R * .89, -.25, -5), (R * .89, .25, -5)][::-1]]; motor.quads([[rot(p) for p in f] for f in q], V(.10, .10, .11))
marca = Malla(); prisma(marca, (-5, 0, 1.9), (5, 0, 1.9), (5, 0, -1.9), (-5, 0, -1.9), (0, 1, 0), .9, V(.62, .47, .27)); prisma(marca, (-5.6, 0, 2.5), (5.6, 0, 2.5), (5.6, 0, -2.5), (-5.6, 0, -2.5), (0, 1, 0), .25, V(.06, .06, .07))

# ---- Sombra de contacto (oclusión) calculada en Blender, punto a punto ----
bpy.ops.wm.read_factory_settings(use_empty=True); Sc = bpy.context.scene; Sc.render.engine = 'CYCLES'; Sc.cycles.samples = MUE; Sc.cycles.device = 'CPU'; w = bpy.data.worlds.new('w'); Sc.world = w
def objeto(n, m, x=None):
    v, f, c = m.junta(); me = bpy.data.meshes.new(n); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * 3); me.update(calc_edges=True)
    o = bpy.data.objects.new(n, me); Sc.collection.objects.link(o); me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); return o
def hornear(o, dist):
    w.light_settings.distance = dist; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; o.data.color_attributes.active_color_index = 0
    m = bpy.data.materials.new('m'); m.use_nodes = True; o.data.materials.append(m); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); a = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', a); return a.reshape(-1, 4)[:, 0]
binario, partes = [], {}
def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
for n, m, dist in (('casco', casco, 22), ('ala1', ala1, 9), ('ala2', ala2, 9), ('compuerta', comp, 9), ('motor', motor, 16), ('marca', marca, 4)):
    o = objeto(n, m); ao = hornear(o, dist); v, f, c = m.junta(); bpy.data.objects.remove(o); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); nn = np.zeros_like(v); [np.add.at(nn, f[:, i], fn) for i in range(3)]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    if n == 'motor': nn[:] = 0; k = np.round(v * 50).astype(int); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); ac = np.zeros((inv.max() + 1, 3)); [np.add.at(ac, inv[f[:, i]], fn) for i in range(3)]; nn = ac[inv]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    col = np.c_[np.sqrt(np.clip(c, 0, 1)), np.clip(ao, 0, 1)]; partes[n] = dict(n=len(v), i=f.size, pos=mete(v, '<f4'), nor=mete(np.round(nn * 127), 'i1'), col=mete(np.round(col * 255), 'u1'), ind=mete(f, '<u4')); print(n, len(f), 'triángulos, sombra media', round(float(ao.mean()), 2), flush=True)
L_ = np.array(luces); partes['luces'] = dict(n=len(L_), pos=mete(L_, '<f4')); print('luces', len(L_))
tope = lambda z: (HT(z) * .80, TE(z), W(z))
marcas = [];                                                           # en la ladera de arriba del borde derecho, cerca de la punta
for i in range(8): z = 408 - 13.5 * i; c = CW(z); x0, x1 = c + .42 * (W(z) - c), W(z); y0, y1 = HT(z) * .80, TE(z); t = .52; marcas.append([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 1.5, z, math.atan2(y1 - y0, x1 - x0)])
perfil = [[float(z), float(CW(z)), float(SUE(z)), float(HT(z))] for z in np.arange(-470, CZ + 1, 20)]
os.makedirs(SAL, exist_ok=True); d = b''.join(binario); open(SAL + '/modelo.bin', 'wb').write(d)
json.dump(dict(nombre='Nave flecha', origen='Creado por código: fabricas/objetos/nave.py', licencia='Propio', modelo='modelo.bin', partes=partes, marcas=marcas, canon=perfil, motores=dict(centro=MC, separacion=MS, radio=MR, z=-534), ala=dict(eje=[112, 1, -262]), perfil=dict(largo=1000, ancho=147)), open(SAL + '/objeto.json', 'w'), ensure_ascii=False); print('total', round(len(d) / 1e6, 1), 'MB')
