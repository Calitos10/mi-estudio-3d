"""Taller de animales: esculpe pieles continuas, les pone esqueleto y peina el pelaje. Diseño propio, sin modelos de fuera.
Uso: python fabricas/animales/escultor.py <leon|pollito|especial|lombriz> [--borrador]   -> biblioteca/animales/<nombre>/
Metros. El animal mira hacia +z, arriba es +y, su izquierda es +x (sufijo _i); la derecha lleva _d."""
import sys, json, os, importlib, time
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree

F = np.float32
def L(p): return np.sqrt((p * p).sum(-1))
def V(*a): return np.array(a, F)
def cap(p, a, b, ra, rb, chata=None):
    a, b = V(*a), V(*b); ab = b - a; h = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); q = p - a - h[..., None] * ab
    if chata is not None: q = q / V(*chata)
    return L(q) - (ra + (rb - ra) * h)
def giro(p, c, g):                                        # lleva el punto al sistema propio de una pieza girada (grados)
    x, y, z = np.radians(g); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    R = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (p - V(*c)) @ R.astype(F)
def elip(p, c, r, g=None):
    q = giro(p, c, g) if g else p - V(*c); r = V(*r); k0 = L(q / r); return k0 * (k0 - 1) / np.maximum(L(q / r**2), 1e-6)
def curva(p, pts, r, k=.02):
    d = None
    for i in range(len(pts) - 1): x = cap(p, pts[i], pts[i + 1], r[i], r[i + 1]); d = x if d is None else une(d, x, k)
    return d
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def quita(a, b, k): return -une(-a, b, k)
def rampa(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def par(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def color(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055)**2.4).astype(F)
def mezcla(a, b, t): return a + (b - a) * np.asarray(t)[..., None]
def ruido(p, f, semilla=0):                               # ruido suave para manchas de color
    s = np.zeros(p.shape[:-1], F); r = np.random.default_rng(semilla)
    for _ in range(7): k = r.normal(size=3) * f; s += np.sin(p @ k.astype(F) + r.uniform(0, 6.28))
    return s / 7**.5

class Masa:
    """Una piel: partes que se funden (cada una con su hueso) y huecos que se restan."""
    def __init__(s, nombre, caja, paso, pinta, pelo=None, blando=.03, brillo=0., cerca=False):
        s.nombre, s.caja, s.paso, s.pinta, s.pelo, s.blando, s.brillo, s.cerca, s.partes, s.huecos = nombre, caja, paso, pinta, pelo, blando, brillo, cerca, [], []
    def mas(s, hueso, f, k=.05, doble=False): s.partes.append((hueso, f, k, doble)); return s
    def menos(s, f, k=.02): s.huecos.append((f, k)); return s
    def dist(s, p):
        q, d = par(p), None
        for h, f, k, doble in s.partes: x = f(q if doble else p); d = x if d is None else une(d, x, k)
        for f, k in s.huecos: d = quita(d, f(q), k)
        return d
    def pesos(s, p, huesos):
        q, W = par(p), np.zeros((len(p), len(huesos)), F); D = np.stack([f(q if doble else p) for _, f, _, doble in s.partes], 1); m = D.min(1)
        for i, (h, _, _, doble) in enumerate(s.partes):
            w = np.exp(-np.clip((D[:, i] - m) / s.blando, 0, 40))
            if doble: W[p[:, 0] >= 0, huesos.index(h + '_i')] += w[p[:, 0] >= 0]; W[p[:, 0] < 0, huesos.index(h + '_d')] += w[p[:, 0] < 0]
            else: W[:, huesos.index(h)] += w
        o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return o.astype(np.uint8), w / w.sum(1, keepdims=True)
    def malla(s, paso):
        a, b = V(*s.caja[0]), V(*s.caja[1]); n = np.ceil((b - a) / paso).astype(int) + 1; e = 4; ng = (n + e - 1) // e + 1
        ejes = [a[i] + np.arange(ng[i]) * paso * e for i in range(3)]; G = np.stack(np.meshgrid(*ejes, indexing='ij'), -1).astype(F); g = s.dist(G.reshape(-1, 3)).reshape(ng)
        n = (ng - 1) * e + 1; vol = np.repeat(np.repeat(np.repeat(g[:-1, :-1, :-1], e, 0), e, 1), e, 2); vol = np.pad(vol, [(0, n[i] - vol.shape[i]) for i in range(3)], mode='edge').astype(F)
        c = np.lib.stride_tricks.sliding_window_view(np.abs(g), (2, 2, 2)).min((3, 4, 5)) < paso * e * 1.9; cerca = np.repeat(np.repeat(np.repeat(c, e, 0), e, 1), e, 2); cerca = np.pad(cerca, [(0, n[i] - cerca.shape[i]) for i in range(3)], mode='edge')
        ix = np.argwhere(cerca)
        for i in range(0, len(ix), 400000): j = ix[i:i + 400000]; vol[j[:, 0], j[:, 1], j[:, 2]] = s.dist((a + j * paso).astype(F))
        v, f, _, _ = marching_cubes(vol, 0, spacing=(paso,) * 3); v = (v + a).astype(F); return v, f[:, ::-1].astype(np.uint32)
    def normal(s, p, h=.0015): return unidad(np.stack([s.dist(p + V(*(h * (i == j) for j in range(3)))) - s.dist(p - V(*(h * (i == j) for j in range(3)))) for i in range(3)], 1) + V(0, 1e-7, 0))
def unidad(v): return (v / np.maximum(L(v)[..., None], 1e-8)).astype(F)

def suelda(v, f, masa):                                   # corrige el sentido de los triángulos con la normal de la forma
    n = masa.normal(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); return (f if (c * n[f[:, 0]]).sum(1).mean() > 0 else f[:, ::-1]), n
def fuera_de(m, v, f):                                    # lo que queda metido dentro de otra piel no se ve: fuera
    if getattr(m, 'dentro_de', None) is None: return v, f
    f = f[(m.dentro_de.dist(v) > -.012)[f].any(1)]; u, i = np.unique(f, return_inverse=True); return v[u], i.reshape(f.shape).astype(np.uint32)
def sombra(v, n, todas):                                  # rincones: cuánto cielo tapa el propio cuerpo
    o = np.zeros(len(v), F)
    for h, k in ((.02, .30), (.05, .28), (.12, .26), (.24, .22)): d = np.min([m.dist(v + n * h) for m in todas], 0); o += k * np.clip((h - d) / h, 0, 1)
    return np.clip(1 - o, .12, 1)

def peinar(masa, v, f, n, ao, cuantos, rnd, huesos):
    """Pelo a pelo: raíz, dirección, largo y mechón. El fichero va barajado: usar los primeros N da un pelaje más ligero."""
    A = v[f]; area = L(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])); info = masa.pelo(A.mean(1), unidad(n[f].mean(1))); peso = area * info['densidad'] * (info['largo'] > 0)
    t = rnd.choice(len(f), cuantos, p=peso / peso.sum()); u = rnd.random((cuantos, 2)); m = u.sum(1) > 1; u[m] = 1 - u[m]; b = np.stack([1 - u.sum(1), u[:, 0], u[:, 1]], 1).astype(F)
    p = (A[t] * b[..., None]).sum(1); nn = unidad((n[f[t]] * b[..., None]).sum(1)); a = (ao[f[t]] * b).sum(1); i = masa.pelo(p, nn)
    largo = i['largo'] * rnd.uniform(.62, 1.12, cuantos); flujo = i['flujo']; flujo = flujo - nn * (flujo * nn).sum(1, keepdims=True); flujo = unidad(flujo + rnd.normal(0, .16, flujo.shape) * i['revuelto'][:, None])
    d = unidad(nn * i['alza'][:, None] + flujo * (1 - i['alza'][:, None])); punta = p + d * largo[:, None]; punta[:, 1] -= largo * i['cae']
    g = i['mechon']; k = g > 0                              # mechones: las puntas vecinas se juntan
    if k.any():
        ix = np.flatnonzero(k); nm = max(12, int((masa.pelo_mechones if hasattr(masa, 'pelo_mechones') else 900))); guia = ix[rnd.choice(len(ix), nm, replace=False)]; _, j = cKDTree(p[guia]).query(p[ix]); gx = guia[j]
        fuerza = g[ix] * rnd.uniform(.75, 1, len(ix)); lg = np.maximum(largo[ix], largo[gx] * .7); obj = p[gx] + (punta[gx] - p[gx]) * (rnd.uniform(.8, 1.12, nm)[j] * lg / np.maximum(largo[gx], 1e-4))[:, None]
        punta[ix] = punta[ix] * (1 - fuerza[:, None]) + obj * fuerza[:, None]
        tono = rnd.uniform(.80, 1.16, nm)[j]
    pin = np.asarray(masa.pinta(p, nn)); zona = pin[:, 4] if pin.shape[1] > 4 else np.zeros(cuantos, F); c = pin[:, :3] * rnd.uniform(.86, 1.14, (cuantos, 1))
    if k.any(): c[ix] *= tono[:, None]
    vivo = np.ones(cuantos, bool) if getattr(masa, 'dentro_de', None) is None else masa.dentro_de.dist(p) > -.004
    hu, pe = masa.pesos(p, huesos); r = dict(p=p, n=nn, z=zona.astype(F), punta=punta - p, c=c, ao=a, ancho=i['ancho'] * rnd.uniform(.8, 1.2, cuantos), h=hu, w=pe); return {k: x[vivo] for k, x in r.items()}

def exportar(nombre, d, borrador=False):
    t0 = time.time(); huesos = [h[0] for h in d['huesos']]; masas = d['masas']; rnd = np.random.default_rng(11); sale = os.path.join(os.path.dirname(__file__), '../../biblioteca/animales', nombre); os.makedirs(sale, exist_ok=True)
    binario, indice, off = [], {}, 0
    def mete(clave, a):
        nonlocal off; a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4); indice[clave] = [off, int(a.size), {'float32': 'f', 'uint32': 'I', 'uint8': 'B', 'int16': 'h'}[a.dtype.name]]; binario.append(b); off += len(b)
    u8 = lambda x: np.clip(np.round(x * 255), 0, 255).astype(np.uint8); i16 = lambda x, k: np.clip(np.round(x * k), -32767, 32767).astype(np.int16); solidas = [m for m in masas if (m.pelo or m.brillo < .3) and not hasattr(m, 'desde')]; niveles, pelos = [], []
    for nv, (escala, solo) in enumerate(d['niveles']):
        P, N, C, A, H, W, B, I, base = [], [], [], [], [], [], [], [], 0
        for m in masas:
            if nv >= getattr(m, 'hasta', 1 if m.cerca else 9) or nv < getattr(m, 'desde', 0): continue
            paso = m.paso * min(escala, getattr(m, 'tope', 99)) * (1.5 if borrador and nv == 0 else 1); v, f = m.malla(paso); v, f = fuera_de(m, v, f); f, n = suelda(v, f, m); ao = sombra(v, n, solidas) if m in solidas else np.full(len(v), .85, F) if hasattr(m, 'desde') else np.clip(sombra(v, n, solidas), .25, 1); c = np.asarray(m.pinta(v, n)); br = c[:, 3] if c.shape[1] > 3 else np.full(len(v), m.brillo, F); h, w = m.pesos(v, huesos)
            P.append(v); N.append(n); C.append(np.sqrt(np.clip(c[:, :3], 0, 1))); A.append(ao); H.append(h); W.append(w); B.append(np.stack([br, c[:, 4] if c.shape[1] > 4 else 0 * br, 0 * br, 0 * br], 1)); I.append(f + base); base += len(v)
            if nv == 0 and m.pelo: n_p = int(m.pelos * (.45 if borrador else 1)); pelos.append(peinar(m, v, f, n, ao, n_p, rnd, huesos))
        for k, a in (('p', np.concatenate(P)), ('n', i16(np.concatenate([np.concatenate(N), np.zeros((base, 1))], 1), 32767)), ('c', u8(np.concatenate([np.concatenate(C), np.concatenate(A)[:, None]], 1))), ('h', np.concatenate(H)), ('w', u8(np.concatenate(W))), ('b', u8(np.concatenate(B))), ('i', np.concatenate(I).astype(np.uint32))): mete(f'{nv}.{k}', a)
        niveles.append([base, int(sum(len(x) for x in I))]); print(f'{nombre} nivel {nv}: {base} vértices, {niveles[-1][1]} triángulos ({time.time() - t0:.0f} s)', flush=True)
    if not pelos: pelos.append(dict(p=np.zeros((0, 3), F), n=np.zeros((0, 3), F), z=np.zeros(0, F), punta=np.zeros((0, 3), F), c=np.zeros((0, 3), F), ao=np.zeros(0, F), ancho=np.zeros(0, F), h=np.zeros((0, 4), np.uint8), w=np.zeros((0, 4), F)))
    q = {k: np.concatenate([x[k] for x in pelos]) for k in pelos[0]}; o = rnd.permutation(len(q['p'])); q = {k: x[o] for k, x in q.items()}; K = 32767 / 1.2
    mete('pelo.p', q['p']); mete('pelo.t', i16(np.concatenate([q['punta'] / 1.2, q['ancho'][:, None] * 100], 1), 32767)); mete('pelo.n', i16(np.concatenate([q['n'], q['z'][:, None]], 1), 32767)); mete('pelo.c', u8(np.concatenate([np.sqrt(np.clip(q['c'], 0, 1)), q['ao'][:, None]], 1))); mete('pelo.h', q['h']); mete('pelo.w', u8(q['w']))
    open(os.path.join(sale, 'modelo.bin'), 'wb').write(b''.join(binario)); json.dump(dict(modelo='modelo.bin', huesos=[[n, p, [round(float(x), 5) for x in c]] for n, p, c in d['huesos']], ojos=d['ojos'], niveles=niveles, pelos=len(o), partes=indice, **d.get('datos', {})), open(os.path.join(sale, 'animal.json'), 'w'), ensure_ascii=False)
    print(f'{nombre}: {len(o)} pelos, {off / 1e6:.1f} MB, {time.time() - t0:.0f} s')

def mover(m, D):                                          # la misma pieza en otro sitio
    D = V(*D); n = Masa(m.nombre, (V(*m.caja[0]) + D, V(*m.caja[1]) + D), m.paso, lambda p, k: m.pinta(p - D, k), m.pelo and (lambda p, k: m.pelo(p - D, k)), m.blando, m.brillo, m.cerca); n.partes = [(h, (lambda p, f=f: f(p - D)), k, d) for h, f, k, d in m.partes]; n.huecos = [((lambda p, f=f: f(p - D)), k) for f, k in m.huecos]
    for a in ('pelos', 'pelo_mechones'):
        if hasattr(m, a): setattr(n, a, getattr(m, a))
    return n
def parpados(c, R, k=1.07, corte=.12):
    """Dos casquetes sobre el ojo, esculpidos cerrados; el motor los gira para abrirlos."""
    def f(arriba):
        def g(q): u = q - V(*c); r = L(u); casca = np.abs(r - R * k) - R * .055; return -une(-casca, (u[..., 1] + corte * R if arriba else -u[..., 1] - corte * R), R * .05)
        return g
    return f(True), f(False)

if __name__ == '__main__':
    sys.modules['escultor'] = sys.modules['__main__']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); n = sys.argv[1]; exportar(n, importlib.import_module(n).crear(), '--borrador' in sys.argv)
