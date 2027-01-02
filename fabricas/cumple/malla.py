"""Herramientas de malla con numpy: formas suaves, sombra de contacto por vértice y salida a GLB. Y arriba, metros, el frente mira a +Z."""
import json, math, struct
import bpy  # trae mathutils
import numpy as np
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
rng = np.random.default_rng(50)

def lin(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class Malla:
    """v, f, c (color lineal), n (normales) y datos sueltos por vértice."""
    def __init__(s, v, f, c='#ffffff', n=None, **d):
        s.v = np.asarray(v, float); s.f = np.asarray(f, int).reshape(-1, 3); s.c = np.tile(lin(c), (len(s.v), 1)) if isinstance(c, str) else np.asarray(c, float); s.n = s.normales() if n is None else np.asarray(n, float); s.d = d
    def normales(s):
        # Normales suaves que respetan las aristas vivas solo si los vértices están separados
        t = s.v[s.f]; k = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n = np.zeros_like(s.v)
        for i in range(3): np.add.at(n, s.f[:, i], k)
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    def mueve(s, t=(0, 0, 0), giro=(0, 0, 0), escala=1.):
        e = np.ones(3) * escala; M = rot(giro); s.v = (s.v * e) @ M.T + np.array(t, float); n = (s.n / e) @ M.T; s.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return s
    def copia(s): return Malla(s.v.copy(), s.f.copy(), s.c.copy(), s.n.copy(), **{k: x.copy() for k, x in s.d.items()})

def rot(g):
    x, y, z = np.radians(g); cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])

def une(*l):
    l = [x for q in l for x in (q if isinstance(q, (list, tuple)) else [q])]; k = 0; f = []
    for m in l: f.append(m.f + k); k += len(m.v)
    claves = set().union(*[m.d for m in l]); ancho = {c: next(m.d[c].shape[1] for m in l if c in m.d) for c in claves}
    return Malla(np.vstack([m.v for m in l]), np.vstack(f), np.vstack([m.c for m in l]), np.vstack([m.n for m in l]), **{c: np.vstack([m.d.get(c, np.zeros((len(m.v), ancho[c]))) for m in l]) for c in claves})

def rejilla(P, cierra_u=False, color='#ffffff', voltea=False):
    """Superficie a partir de una tabla de puntos [filas, columnas, 3]."""
    a, b = P.shape[:2]; i = np.arange(a * b).reshape(a, b); w = np.hstack([i, i[:, :1]]) if cierra_u else i
    q = [w[:-1, :-1], w[:-1, 1:], w[1:, 1:], w[1:, :-1]]; f = np.vstack([np.stack([q[0], q[1], q[2]], -1).reshape(-1, 3), np.stack([q[0], q[2], q[3]], -1).reshape(-1, 3)])
    return Malla(P.reshape(-1, 3), f[:, ::-1] if voltea else f, color)
def torno(perfil, n=24, color='#ffffff', onda=None):
    """Gira un perfil [(radio, altura)...], de abajo arriba por fuera."""
    a = np.arange(n) / n * 2 * np.pi; p = np.asarray(perfil, float); R = p[:, :1] * np.ones(n)
    if onda is not None: R = R * onda(a[None], p[:, 1:2])
    return rejilla(np.stack([R * np.sin(a), p[:, 1:2] * np.ones(n), R * np.cos(a)], -1), True, color)
def tubo(pts, r, n=10, color='#ffffff', tapas=True):
    p = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(p),)); t = np.gradient(p, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); u = np.cross(t[0], [0, 0, 1] if abs(t[0][2]) < .8 else [1, 0, 0]); F = []
    for k in t: u = u - k * (u @ k); u /= np.linalg.norm(u); F.append((u.copy(), np.cross(k, u)))
    if tapas: e = .4 * r; p = np.vstack([p[0] - t[0] * e[0], p[0] - t[0] * e[0], p, p[-1] + t[-1] * e[-1], p[-1] + t[-1] * e[-1]]); r = np.concatenate([[1e-5, r[0] * .75], r, [r[-1] * .75, 1e-5]]); F = [F[0], F[0], *F, F[-1], F[-1]]
    a = np.arange(n) / n * 2 * np.pi; return rejilla(np.stack([p[i] + r[i] * (np.outer(np.cos(a), F[i][0]) + np.outer(np.sin(a), F[i][1])) for i in range(len(p))]), True, color)
def elipsoide(r, s=24, t=14, color='#ffffff'):
    r = np.ones(3) * r; a = np.linspace(-np.pi / 2, np.pi / 2, t + 1); m = torno(np.stack([np.cos(a), np.sin(a)], 1), s, color); m.n = m.v.copy(); return m.mueve(escala=r)
def caja(w, h, d, r=.006, k=2, color='#ffffff'):
    """Caja con cantos redondeados."""
    T = np.concatenate([-1 - 0 * np.arange(k + 1), 1 + 0 * np.arange(k + 1)]); A = np.concatenate([np.linspace(-1, 0, k + 1), np.linspace(0, 1, k + 1)]); H = np.array([w, h, d]) / 2; r = min(r, H.min() * .98); l = []
    for e in range(3):
        for s in (-1, 1):
            x, y = (e + 1) % 3, (e + 2) % 3; U, V = np.meshgrid(np.arange(len(T)), np.arange(len(T)), indexing='ij'); q = np.zeros((*U.shape, 3)); nn = np.zeros_like(q)
            nn[..., x] = np.tan(A[U] * np.pi / 4); nn[..., y] = np.tan(A[V] * np.pi / 4); nn[..., e] = s; nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
            b = np.zeros_like(q); b[..., x] = T[U]; b[..., y] = T[V]; b[..., e] = s; q = b * (H - r) + nn * r; m = rejilla(q, color=color, voltea=s > 0); m.n = nn.reshape(-1, 3); l.append(m)
    return une(l)
def simple(w, h, d, color='#ffffff'):
    l = []
    for e in range(3):
        for s in (-1, 1):
            x, y = (e + 1) % 3, (e + 2) % 3; q = np.zeros((2, 2, 3)); q[1, :, x] = 1; q[0, :, x] = -1; q[:, 1, y] = 1; q[:, 0, y] = -1; q[..., e] = s; l.append(rejilla(q * np.array([w, h, d]) / 2, color=color, voltea=s > 0))
    return une(l)
def afuera(m, c, k=(1, 1, 1)):
    """Da la vuelta a la superficie si mira hacia el punto c."""
    if np.einsum('ij,ij->i', m.n, (m.v - np.array(c)) * np.array(k)).mean() < 0: m.n = -m.n; m.f = m.f[:, ::-1]
    return m

# ---- Formas blandas por campo de distancia ----
def une_suave(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def resta_suave(a, b, k): h = np.clip(.5 - .5 * (a + b) / k, 0, 1); return a * (1 - h) - b * h + k * h * (1 - h)
def s_elipse(p, c, r): q = (p - np.array(c)); r = np.array(r); a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r ** 2, axis=-1); return a * (a - 1) / np.maximum(b, 1e-6)
def s_capsula(p, a, b, ra, rb): a, b = np.array(a, float), np.array(b, float); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - h[..., None] * d, axis=-1) - (ra + (rb - ra) * h)
def de_campo(f, a, b, paso, color='#ffffff'):
    a, b = np.array(a, float), np.array(b, float); e = [np.arange(a[i], b[i] + paso, paso) for i in range(3)]; G = np.stack(np.meshgrid(*e, indexing='ij'), -1); v, t, _, _ = marching_cubes(f(G), 0, spacing=(paso,) * 3); v = v + a
    h = paso * .5; n = np.stack([f(v + np.eye(3)[i] * h) - f(v - np.eye(3)[i] * h) for i in range(3)], -1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); m = Malla(v, t, color, n); k = np.einsum('ij,ij->i', np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), n[t[:, 0]])
    if (k < 0).mean() > .5: m.f = m.f[:, ::-1]
    return m

def sombra(mallas, tapan=None, lejos=.25, rayos=40, fuerza=.8, suelo=None):
    """Oscurece cada vértice según lo tapado que está (rincones, patas, debajo del asiento)."""
    t = une(tapan or mallas); V, F = t.v, t.f
    if suelo is not None: V = np.vstack([V, [[-9, suelo, -9], [9, suelo, -9], [9, suelo, 9], [-9, suelo, 9]]]); k = len(t.v); F = np.vstack([F, [[k, k + 2, k + 1], [k, k + 3, k + 2]]])
    arbol = BVHTree.FromPolygons(V.tolist(), F.tolist()); i = np.arange(rayos); z = 1 - (i + .5) / rayos; a = i * 2.39996; D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1)
    for m in (mallas if isinstance(mallas, list) else [mallas]):
        o = np.ones(len(m.v))
        for j, (p, n) in enumerate(zip(m.v, m.n)):
            if np.linalg.norm(n) < .5: continue
            x = np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]); x /= np.linalg.norm(x); y = np.cross(n, x); s = 0
            for d in D:
                h = arbol.ray_cast((p + n * .0015).tolist(), (x * d[0] + y * d[1] + n * d[2]).tolist(), lejos)
                if h[0] is not None: s += 1 - (h[3] / lejos) ** 1.5
            o[j] = 1 - fuerza * s / rayos
        m.c = m.c * o[:, None]
    return mallas

def glb(ruta, mallas):
    """mallas: {nombre de material: Malla}. Cada una sale como un objeto con ese nombre."""
    b = bytearray(); vistas, acc, nodos, ms, mats = [], [], [], [], []
    def mete(a, tipo, destino):
        while len(b) % 4: b.append(0)
        a = np.ascontiguousarray(a); vistas.append({'buffer': 0, 'byteOffset': len(b), 'byteLength': a.nbytes, 'target': destino}); b.extend(a.tobytes()); q = {'bufferView': len(vistas) - 1, 'componentType': {'float32': 5126, 'uint32': 5125, 'uint16': 5123}[a.dtype.name], 'count': len(a), 'type': tipo}
        if tipo == 'VEC3': q['min'] = a.min(0).tolist(); q['max'] = a.max(0).tolist()
        acc.append(q); return len(acc) - 1
    for n, m in mallas.items():
        at = {'POSITION': mete(m.v.astype('f4'), 'VEC3', 34962), 'NORMAL': mete(m.n.astype('f4'), 'VEC3', 34962), 'COLOR_0': mete(np.clip(m.c, 0, 1).astype('f4'), 'VEC3', 34962)}
        for k, x in m.d.items(): at[k] = mete(x.astype('u2' if k == 'JOINTS_0' else 'f4'), {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[x.shape[1]], 34962)
        mats.append({'name': n}); ms.append({'name': n, 'primitives': [{'attributes': at, 'indices': mete(m.f.astype('u4').reshape(-1), 'SCALAR', 34963), 'material': len(mats) - 1}]}); nodos.append({'mesh': len(ms) - 1, 'name': n})
    while len(b) % 4: b.append(0)
    j = json.dumps({'asset': {'version': '2.0', 'generator': 'mi-estudio-3d'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodos)))}], 'nodes': nodos, 'meshes': ms, 'materials': mats, 'accessors': acc, 'bufferViews': vistas, 'buffers': [{'byteLength': len(b)}]}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(ruta, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + bytes(b))
    print(f'{ruta}: {sum(len(m.f) for m in mallas.values())} caras, {(28 + len(j) + len(b)) / 1e6:.2f} MB')
