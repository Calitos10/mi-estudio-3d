"""Segunda parte de personaje.py: convierte el personaje en un modelo animable.
Una sola malla por pieza y una lista de deformaciones. Lo ejecuta personaje.py, que aporta formas y colores."""
import json, os
ABRE_H = (LS[4][1] - LI[4][1]) / 2 * .62; MEDIO = (LS[4][1] + LI[4][1]) / 2; ZB = (LS[4][2] + LI[4][2]) / 2
def rot_x(v, c, a):
    """Gira alrededor del eje X que pasa por c. a puede ser distinto en cada punto."""
    y, z = v[:, 1] - c[1], v[:, 2] - c[2]; return np.stack([v[:, 0], c[1] + y * np.cos(a) - z * np.sin(a), c[2] + y * np.sin(a) + z * np.cos(a)], -1)
def zona(v):
    """Reparto entre mandíbula (1) y cara fija (0). Los labios se separan en la línea de la boca."""
    x = np.abs(v[:, 0]) / (ANB * .88); s = v[:, 1] - MEDIO
    W = 1 - rampa(s, -2.6, 2.6); W *= 1 - rampa(np.abs(v[:, 0]), 4.2, 7.6) * rampa(s, -5, 0)
    p = np.sqrt(np.clip(1 - x * x, 0, 1)) * rampa(v[:, 2], ZB - 3.6, ZB - 1.4)
    w = np.where(s < 0, 1 - (1 - W) * (1 - p), W * (1 - p)); w = w * rampa(v[:, 2], -3.5, 2.0) * rampa(v[:, 1], -13.0, -9.5); return w, s, p
def mandibula(v): w, _, _ = zona(v); return rot_x(v, (0, -.6, -1.8), w * .235)
def cerrar(v):
    """Lleva cada labio entero hasta la línea de unión: el hueco es un elipsoide y se conoce su altura en cada punto."""
    q = 1 - (v[:, 0] / (ANB * .86))**2 - np.clip((v[:, 2] - ZB + 1.0) / 3.2, 0, 1)**2; h = ABRE_H * np.sqrt(np.clip(q, 0, 1)); s = v[:, 1] - MEDIO; a = np.abs(s)
    d = np.where(a < h, s, np.sign(s) * h * np.exp(-(np.maximum(a - h - .55, 0) / 1.1)**2)); o = v.copy(); o[:, 1] -= d * rampa(v[:, 2], ZB - 3.6, ZB - 1.6); return o
def cerca_boca(v, rx=2.6, ry=2.3): return np.exp(-(np.maximum(np.abs(v[:, 0]) - ANB * .8, 0) / (rx * .6))**2 - ((v[:, 1] - MEDIO) / ry)**2) * rampa(v[:, 2], 1.5, 4.5)
def redondo(v): k = cerca_boca(v); o = v.copy(); o[:, 0] *= 1 - .36 * k; o[:, 2] += .75 * k * np.exp(-(v[:, 0] / 2.2)**2) - .1 * k; return o
def ancho(v):
    k = cerca_boca(v); o = v.copy(); o[:, 0] *= 1 + .15 * k; o[:, 2] -= .30 * k * np.clip(np.abs(v[:, 0]) / ANB, 0, 1.3)**2; return o
def sonrisa(v):
    q = np.stack([np.abs(v[:, 0]) - ANB, v[:, 1] - MEDIO], -1); k = np.exp(-(q**2).sum(-1) / 1.7**2) * rampa(v[:, 2], 1.0, 3.5); m = np.exp(-((np.abs(v[:, 0]) - 4.1)**2 + (v[:, 1] + 1.6)**2) / 2.0**2) * rampa(v[:, 2], 1, 3.5)
    o = v.copy(); o[:, 1] += .62 * k + .28 * m; o[:, 0] += np.sign(v[:, 0]) * .28 * k; o[:, 2] += .18 * m - .12 * k; return o
def parpado(v, f):
    """Baja el párpado superior girándolo sobre el ojo. f=1: cerrado."""
    o = v.copy()
    for s in (-1, 1):
        q = v - V(s * OX, OY, OZ); r = L(q); lado = np.clip(s * q[:, 0] / OR, -1.1, 1.1); ang = np.arctan2(q[:, 1], q[:, 2])
        ar = .72 - G['parpado'] * 1.05 - .30 * lado**2 + .06 * lado; ab = -.50 + .22 * lado**2 + .10 * G['parpado']; fin = ar + (ab + .035 - ar) * f; tope = 1.95
        a2 = np.where(ang > ar, fin + (ang - ar) / (tope - ar) * (tope - fin), np.where(ang > ab, ab + (ang - ab) / np.maximum(ar - ab, .05) * (fin - ab), ang)); a2 = np.where((ang > tope) | (ang < -1.6), ang, a2)
        # el borde inferior sube un poco para encontrarse con el de arriba
        peso = rampa(r, OR + 1.5, OR + .36) * rampa(r, OR - .45, OR - .2) * rampa(np.abs(q[:, 0]), OR * 1.22, OR * .96) * rampa(q[:, 2], -.6, .2); d = (a2 - ang) * peso
        w = rot_x(v, (0, OY, OZ), -d); m = np.abs(d) > 1e-4; o[m] = w[m]
    return o
def frente(v, dy_in, dy_out):
    q = np.abs(v[:, 0]); t = np.clip((q - 1.0) / 3.9, 0, 1); k = np.exp(-(np.maximum(np.abs(v[:, 1] - 3.6) - .5, 0) / 1.15)**2) * rampa(v[:, 2], 2.5, 5) * np.exp(-(np.maximum(q - 4.6, 0) / 1.2)**2)
    o = v.copy(); dy = (dy_in * (1 - t)**1.3 + dy_out * t) * k; o[:, 1] += dy; o[:, 2] -= .16 * dy * np.maximum(v[:, 1] - 2.4, 0) * .5; return o
DEF = {'mandibula': mandibula, 'cerrar': cerrar, 'redondo': redondo, 'ancho': ancho, 'sonrisa': sonrisa, 'parpado50': lambda v: parpado(v, .5), 'parpado100': lambda v: parpado(v, 1.), 'cejas': lambda v: frente(v, .75, .75), 'pena': lambda v: frente(v, 1.0, -.22)}

def simplificar(v, c, meta):
    me = bpy.data.meshes.new('x'); me.from_pydata(v.tolist(), [], c.tolist()); o = bpy.data.objects.new('x', me); Sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if len(v) > meta: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = meta / len(v); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); bpy.data.objects.remove(o)
    return a.reshape(-1, 3).astype(float), f.reshape(-1, 3)
def pulir(f, v, n=2):
    """Lleva los puntos a la superficie exacta: quita el dentado de la rejilla."""
    for _ in range(n): v = v - normales(f, v) * np.clip(f(v), -.05, .05)[:, None]
    return v
def quitar(v, c, m):
    """Elimina los puntos marcados, por ejemplo la piel que tapa el pelo."""
    c = c[~m[c].any(1)]; u = np.unique(c); k = np.zeros(len(v), int); k[u] = np.arange(len(u)); return v[u], k[c]
def nor_malla(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; k = np.cross(b - a, c - a); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, f[:, i], k)
    return n / np.maximum(L(n), 1e-9)[:, None]
VEC = [piel, ropa, pelo] + ([barba, camisa] if QUIEN == 'tomas' else [])
def oclusion(v, n):
    o = np.zeros(len(v)); s = 1.
    for d in (.35, .8, 1.6, 3.0):
        q = v + n * d; t = np.min([f(q) for f in VEC], 0); o += s * np.clip(d - t, 0, None) / d; s *= .72
    return np.clip(1 - .40 * o, .18, 1)
binario, partes = [], []
def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
def parte(nombre, v, f, n, col, hueso, mat, defs=()):
    p = dict(nombre=nombre, n=len(v), i=len(f) * 3, hueso=hueso, **mat, pos=mete(v / 100, '<f4'), nor=mete(np.round(n * 127), 'i1') , col=mete(np.clip(np.sqrt(np.clip(np.broadcast_to(col, v.shape), 0, 1)) * 255, 0, 255), 'u1'), ind=mete(f, '<u4'), defs=[])
    b0 = nor_malla(v, f)
    for d in defs:
        w = DEF[d](v); dv = w - v; m = np.abs(dv).max()
        if m < 1e-3: continue
        n2 = n + nor_malla(w, f) - b0; n2 /= np.maximum(L(n2), 1e-6)[:, None]; e = m / 100 / 32000
        p['defs'].append(dict(nombre=d, escala=e, pos=mete(np.round(dv / 100 / e), '<i2'), nor=mete(np.round((n2 - n) * 63), 'i1')))
    partes.append(p); print(nombre, len(v), 'puntos', [d['nombre'] for d in p['defs']], flush=True)
def pieza(nombre, f, lo, hi, paso, meta, col, hueso, mat, defs=(), ao=True, tapa=None):
    v, c = malla(f, lo, hi, paso); v, c = quitar(v, c, tapa(v)) if tapa else (v, c); v, c = simplificar(v, c, meta); v = pulir(f, v); n = normales(f, v); k = col(v) if callable(col) else np.broadcast_to(np.array(col), v.shape)
    if ao: k = k * oclusion(v, n)[:, None] ** np.array([.8, 1.05, 1.15])
    parte(nombre, v, c, n, k, hueso, mat, defs)
T_ = list(DEF); PEL = np.array(P['pelo'])
pieza('piel', piel, (-10.5, -16, -11), (10.5, 12.5, 12), PASO, 10**9, color_piel, 'cuello', dict(rug=.48, piel=1), T_, tapa=lambda v: (pelo(v) < -.35) | (ropa(v) < -.5) | ((v[:, 2] < 0) & (L(v - V(0, 1, 0)) < 5.5)))
pieza('pelo', pelo, (-13, -9, -14), (13, 14, 10), .16, 42000, PEL, 'cabeza', dict(rug=.40 if QUIEN == 'nora' else .6))
pieza('cejas', cejas, (-6, 1, 3), (6, 7, 9.5), .10, 5000, PEL * (.75 if QUIEN == 'tomas' else 1), 'cabeza', dict(rug=.6), ('cejas', 'pena'), False)
if QUIEN == 'tomas': pieza('barba', barba, (-9.8, -14.5, -5), (9.8, 5, 11), .14, 40000, PEL, 'cabeza', dict(rug=.65), ('mandibula', 'cerrar', 'redondo', 'ancho', 'sonrisa')); pieza('camisa', camisa, (-14, -32, -11), (14, -8, 7), .24, 9000, P['ropa2'], 'cuerpo', dict(rug=.85, velo=.4))
pieza('ropa', ropa, (-26, -58, -14), (26, -8, 9), .27, 34000, P['ropa'], 'cuerpo', dict(rug=.92, velo=.5, punto=.0085 if QUIEN == 'nora' else .0065))
y, z = LS[4][1], LS[4][2]
pieza('dientes', lambda p: np.maximum(np.abs(L(np.stack([p[..., 0], (p[..., 2] - z + 3.4) * .9], -1)) - 2.35) - .25, np.abs(p[..., 1] - (y + (.02 if QUIEN == 'nora' else .30))) - .46) - .1, (-4, y - 2, z - 3.3), (4, y + 1.5, z + 1), .12, 2500, (.62, .58, .50), 'cabeza', dict(rug=.25), (), False)
k_ = LI[4]; pieza('lengua', lambda p: elip(p, (0, k_[1] - .15, k_[2] - 2.6), (1.5, .55, 1.9)), (-3, k_[1] - 2, k_[2] - 5), (3, k_[1] + 2, k_[2] + 1), .14, 1500, (.30, .06, .055), 'cabeza', dict(rug=.35), ('mandibula',), False)
a = np.r_[np.linspace(0, .9, 46), np.linspace(.95, math.pi, 30)]; b = np.linspace(0, 2 * math.pi, 65)[:-1]; A, B = np.meshgrid(a, b, indexing='ij'); u = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3); N = len(b)
F = np.array([t for i in range(len(a) - 1) for j in range(N) for t in ((i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N), (i * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N))]); an = A.ravel(); ii = np.array(P['iris'])
ray = (.75 + .5 * (np.sin(B.ravel() * 16) * .5 + .5))[:, None]; co = np.where((an < .235)[:, None], V(.004, .004, .005), np.where((an < .50)[:, None], ii * ray * (.55 + 1.7 * (np.maximum(an - .235, 0) / .27)[:, None]), np.where((an < .555)[:, None], ii * .22, V(.66, .63, .60))))
parte('ojo', u * OR * .985, F, u, co, 'ojo', dict(rug=.06, barniz=1))
os.makedirs(SAL, exist_ok=True); datos = b''.join(binario); open(SAL + '/modelo.bin', 'wb').write(datos)
json.dump(dict(nombre=QUIEN.capitalize().replace('Tomas', 'Tomás'), origen='Creado por código: fabricas/personajes/personaje.py', licencia='Propio', modelo='modelo.bin', ojos=[[-OX / 100, OY / 100, OZ / 100], [OX / 100, OY / 100, OZ / 100]], cuello=[0, -.085, -.02], reposo=dict(parpado=.26), partes=partes), open(SAL + '/personaje.json', 'w'), ensure_ascii=False, indent=1)
print('total', round(len(datos) / 1e6, 1), 'MB')
