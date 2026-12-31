"""Gato de dibujo hecho por código, con pajarita. Diseño propio.
Uso: python gato.py <negro|naranja> [--paso cm] carpeta      (modelo animable para motor/gato.js)
Centímetros. Origen: suelo, bajo el cuerpo. X derecha, Y arriba, Z hacia donde mira."""
import os, sys, math, json
import numpy as np
from skimage.measure import marching_cubes
QUIEN, SAL = sys.argv[1], sys.argv[-1]; PASO = float(sys.argv[sys.argv.index('--paso') + 1]) if '--paso' in sys.argv else .22
def L(p): return np.sqrt((p**2).sum(-1))
def V(*a): return np.array(a, float)
def cap(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; h = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); return L(p - a - h[..., None] * ab) - (ra + (rb - ra) * h)
def elip(p, c, r): q = p - np.array(c, float); r = np.array(r, float); k0 = L(q / r); return k0 * (k0 - 1) / np.maximum(L(q / r**2), 1e-6)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def quita(a, b, k): return -une(-a, b, k)
def curva(p, pts, r, k=.4):
    d = None
    for i in range(len(pts) - 1): x = cap(p, pts[i], pts[i + 1], r[i], r[i + 1]); d = x if d is None else une(d, x, k)
    return d
def rampa(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def par(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
G = {'negro': dict(base=(.014, .013, .016), clara=(.80, .77, .72), iris=(.40, .56, .06), pajarita=(.55, .02, .03)), 'naranja': dict(base=(.62, .235, .055), raya=(.36, .10, .018), clara=(.82, .70, .56), iris=(.06, .34, .30), pajarita=(.02, .05, .22))}[QUIEN]

# ---- Formas ----
HD, HT = V(3.3, 15.5, 8.6), V(3.5, 15.2, -9.6)                                                       # hombro y cadera de pie
RD, RT = V(3.3, 8.6, 8.2), V(3.7, 8.4, -11.6); PD, PT = V(3.3, 1.9, 8.6), V(3.7, 1.9, -10.4)              # codo, rodilla y patas
COLA = [V(0, 19, -15.5), V(0, 21.5, -20.5), V(0, 27, -23.5), V(0, 33.5, -23.5), V(0, 38.5, -20.8)]
def pata(q, a, b, c, r0, r1, r2): d = une(cap(q, a, b, r0, r1), cap(q, b, c, r1, r2), 1.2); return une(d, elip(q, c + V(0, -.45, 1.0), (2.05, 1.5, 2.7)), 1.0)
def dedos(d, q, c): return quita(d, np.minimum(cap(q, c + V(-.65, -.5, 3.7), c + V(-.65, .8, 3.3), .16, .14), cap(q, c + V(.65, -.5, 3.7), c + V(.65, .8, 3.3), .16, .14)), .3)
def cola(p, pts=COLA): return curva(p, pts, [2.0, 1.95, 1.9, 1.95, 1.7], 1.0)
def de_pie(p):
    q = par(p); d = une(elip(p, (0, 17.6, 5.2), (5.7, 6.2, 8.2)), elip(p, (0, 17.9, -7.0), (6.1, 6.3, 9.0)), 5); d = une(d, cap(p, (0, 20, 9), (0, 24.5, 12.5), 4.4, 3.9), 3)
    d = une(d, pata(q, HD, RD, PD, 2.9, 2.0, 1.75), 2.0); d = une(d, pata(q, HT, RT, PT, 3.9, 2.1, 1.75), 2.2); d = dedos(dedos(d, q, PD), q, PT); return une(d, cola(p), 1.2)
CS = [V(1.5, 2.2, -9.5), V(8.5, 1.9, -7.5), V(10.2, 1.8, -.5), V(7.8, 1.7, 6.0), V(3.4, 1.7, 9.0)]
def sentado(p):
    q = par(p); d = une(elip(p, (0, 7.6, -4.6), (7.6, 7.4, 7.8)), elip(p, (0, 14.5, .8), (5.6, 9.0, 5.8)), 4.5); d = une(d, cap(p, (0, 20, 2.0), (0, 24, 3.2), 4.4, 3.9), 2.5)
    d = une(d, elip(q, (5.6, 5.2, -1.6), (3.3, 5.0, 6.2)), 1.6); d = une(d, elip(q, (5.6, 1.4, 4.6), (2.1, 1.5, 3.9)), 1.2); return une(d, curva(p, CS, [2.1, 2.0, 1.9, 1.9, 1.4], 1.2), .8)
HS, RS, PS = V(3.0, 15.0, 4.6), V(3.2, 8.4, 5.6), V(2.9, 1.9, 6.6)                                       # pata de delante, sentado
def brazo(p): return cap(p, (0, 0, 0), RS - HS, 2.6, 1.95)
def mano(p): c = PS - RS; d = une(cap(p, (0, 0, 0), c, 1.95, 1.75), elip(p, c + V(0, -.45, 1.0), (2.1, 1.5, 2.7)), 1.0); return dedos(d, p, c)
OJ = V(3.35, 1.3, 6.05); RO = 2.45
def cabeza(p):                                                                                             # origen: centro de la cabeza
    q = par(p); d = une(elip(p, (0, .6, 0), (8.1, 7.1, 7.0)), elip(q, (4.3, -2.2, 1.6), (3.9, 3.6, 4.4)), 2.5); d = une(d, elip(q, (1.55, -2.7, 6.7), (2.15, 1.75, 1.9)), 1.1); d = une(d, elip(p, (0, -4.3, 5.4), (1.9, 1.3, 2.0)), 1.0)
    d = une(d, elip(p, (0, -.9, 7.0), (1.5, 1.7, 1.5)), 1.2); u = q - V(4.7, 5.2, -.4); a = np.array([.36, .93, -.05]); h = u @ (a / np.linalg.norm(a)); lat = L((u - h[..., None] * a) * V(1, 1, 1.75)); ore = np.maximum(lat - 3.3 * (1 - h / 7.2), np.maximum(-h - 1.5, h - 6.4)) - .35; ore = quita(ore, L((u - V(.2, 1.9, 1.7)) * V(1, .55, 1.1)) - 1.9, .5)
    d = une(d, ore, 1.0); d = quita(d, L(q - OJ) - RO, .35); r = L(q - OJ); an = (q[..., 1] - OJ[1]) / RO; parp = np.maximum(np.abs(r - RO - .12) - .28, -(np.abs(an) - .74)); d = une(d, np.maximum(parp, OJ[2] - .8 - q[..., 2]), .5)
    d = quita(d, curva(q, [(0, -2.0, 9.1), (0, -3.1, 9.0), (1.2, -3.85, 8.5), (2.5, -3.5, 7.9)], [.12, .15, .14, .05], .1), .25); return d
def nariz(p): q = par(p); return une(elip(p, (0, -1.15, 8.55), (1.05, .62, .7)), elip(p, (0, -1.6, 8.5), (.5, .6, .6)), .5)
def pajarita(p):
    q = par(p); d = une(elip(q, (3.0, 0, 0), (2.9, 2.0, 1.05)), L(p) - 1.05, .4); return d + .12 * np.sin(q[..., 1] * 3.0)
def collar(p): r = np.sqrt(p[..., 0]**2 + p[..., 2]**2); return np.maximum(np.abs(r - 4.75) - .28, np.abs(p[..., 1]) - .62) - .12

# ---- Colores ----
def rayas(v, f): return rampa(np.sin(f + 1.1 * np.sin(v[:, 1] * .35) + .9 * np.sin(v[:, 0] * .55)), .25, .62)
def pinta(v, blanco, f):
    c = np.broadcast_to(np.array(G['base']), v.shape).copy()
    if 'raya' in G: c += (np.array(G['raya']) - c) * (rayas(v, f) * .85)[:, None]
    c += (np.array(G['clara']) - c) * np.clip(blanco, 0, 1)[:, None]; g = .90 + .10 * np.sin(v[:, 0] * 9 + 3 * np.sin(v[:, 1] * 3)) * np.sin(v[:, 1] * 8 + v[:, 2] * 7); return c * g[:, None]
def c_pie(v): z = v[:, 2]; y = v[:, 1]; b = np.maximum(rampa(y, 5.4, 4.2), rampa(z, 9.0, 12.0) * rampa(np.abs(v[:, 0]), 5.2, 3.4) * rampa(y, 25, 23) ); b = np.maximum(b, rampa(y, 13.6, 12.0) * (np.abs(v[:, 0]) < 3) * (np.abs(z) < 7)); return pinta(v, np.maximum(b, rampa(y, 35.5, 37)), z * .95)
def c_sen(v): y = v[:, 1]; b = np.maximum(rampa(v[:, 2], 2.2, 4.6) * rampa(np.abs(v[:, 0]), 4.6, 3.0) * rampa(y, 3, 6), rampa(v[:, 2], 4.4, 5.6) * rampa(y, 4.5, 3)); return pinta(v, b, y * .85 + v[:, 2] * .3)
def c_cab(v):
    q = np.abs(v[:, 0]); b = np.maximum(rampa(v[:, 1], -.4, -1.9) * rampa(q, 5.6, 3.6) * rampa(v[:, 2], 2.5, 5), rampa(q, 1.5 + 0, .55) * rampa(v[:, 2], 3.5, 6) * rampa(v[:, 1], 6.5, 3.8) * (.0 if QUIEN == 'naranja' else 1)); c = pinta(v, b, np.where(v[:, 1] > 2.5, v[:, 0] * 2.1 + 1.6, v[:, 1] * 1.6))
    u = v - np.stack([np.sign(v[:, 0]) * 4.7, np.full(len(v), 5.2), np.full(len(v), -.4)], -1); o = rampa(L((np.abs(v) - V(4.7, 0, 0) - V(.3, 7.4, 0)) * V(1, .55, 0)), 2.1, 1.2) * rampa(u[:, 2], .1, .7) * (v[:, 1] > 6.2); c += (V(.62, .26, .22) - c) * o[:, None]
    r = np.min([L(v - OJ * V(s, 1, 1)) for s in (1, -1)], 0); c += (V(.012, .009, .010) - c) * rampa(r, RO + .62, RO + .30)[:, None]; m = np.minimum.reduce([curva(par(v), [(0, -2.0, 9.1), (0, -3.1, 9.0), (1.2, -3.85, 8.5), (2.5, -3.5, 7.9)], [.12, .15, .14, .05], .1)]); return c + (V(.10, .03, .03) - c) * rampa(m, .30, .10)[:, None]

# ---- Mallas y exportación ----
def normales(f, v, h=.04): n = np.stack([f(v + np.eye(3)[i] * h) - f(v - np.eye(3)[i] * h) for i in range(3)], -1); return n / np.maximum(L(n), 1e-6)[:, None]
binario, partes = [], []
def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
def pieza(n, f, lo, hi, paso, col, hueso, mat, pesos=None, ao=True):
    ej = [np.arange(a, b, paso) for a, b in zip(lo, hi)]; val = np.empty([len(e) for e in ej], np.float32)
    for i in range(0, len(ej[0]), 12): val[i:i + 12] = f(np.stack(np.meshgrid(ej[0][i:i + 12], ej[1], ej[2], indexing='ij'), -1))
    v, c, _, _ = marching_cubes(val, 0, spacing=(paso,) * 3); v = v + np.array(lo)
    for _ in range(2): v = v - normales(f, v) * np.clip(f(v), -.05, .05)[:, None]
    m = normales(f, v); k = col(v) if callable(col) else np.broadcast_to(np.array(col), v.shape)
    if ao: o = sum(s * np.clip(d - f(v + m * d), 0, None) / d for d, s in ((.6, 1), (1.6, .7), (3.2, .45))); k = k * np.clip(1 - .42 * o, .25, 1)[:, None]
    p = dict(nombre=n, n=len(v), i=len(c) * 3, hueso=hueso, **mat, pos=mete(v / 100, '<f4'), nor=mete(np.round(m * 127), 'i1'), col=mete(np.clip(np.sqrt(np.clip(k, 0, 1)) * 255, 0, 255), 'u1'), ind=mete(c, '<u4'), defs=[])
    if pesos: w = pesos(v); i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); x = np.round(x / x.sum(1, keepdims=True) * 255); x[:, 0] += 255 - x.sum(1); p['hue'] = mete(i, 'u1'); p['pes'] = mete(x, 'u1')
    partes.append(p); print(n, len(v), 'puntos', flush=True)
HUES = ['cuerpo', 'DI1', 'DI2', 'DD1', 'DD2', 'TI1', 'TI2', 'TD1', 'TD2', 'C1', 'C2', 'C3']
def pesos_pie(v):                                                                                          # patas (delante y detrás, izquierda y derecha, dos tramos) y cola en tres
    w = np.zeros((len(v), 12)); x, y, z = v.T; t = rampa(z, -15.6, -19) * rampa(y, 14, 17); a = rampa(y, 15.6, 10.6) * (1 - t) * rampa(np.abs(x), .2, 1.8); b = rampa(y, 10.2, 6.8); dl = rampa(z, -2.5, 2.5)
    for i, (s, m) in enumerate(((1, dl), (-1, dl), (1, 1 - dl), (-1, 1 - dl))): k = a * m * (x * s > 0); w[:, 1 + 2 * i] = k * (1 - b); w[:, 2 + 2 * i] = k * b
    c1, c2 = rampa(y, 21.5, 26), rampa(y, 29, 34); w[:, 9] = t * (1 - c1); w[:, 10] = t * c1 * (1 - c2); w[:, 11] = t * c1 * c2; w[:, 0] = 1 - w.sum(1); return np.clip(w, 0, 1)
PELO = dict(rug=.92, velo=.5, pelaje=1)
pieza('de_pie', de_pie, (-9, -.5, -27), (9, 30, 18), PASO, c_pie, 'pie', PELO, pesos_pie); pieza('sentado', sentado, (-11, -.5, -14), (13.5, 29, 12), PASO, c_sen, 'sentado', PELO)
pieza('brazo', brazo, (-4, -10, -4), (4, 4, 6), PASO, lambda v: pinta(v, rampa(v[:, 2], 6, 8), v[:, 1] * .9), 'brazo', PELO, ao=False); pieza('mano', mano, (-4, -9.5, -4), (4, 4, 7), PASO, lambda v: pinta(v, rampa(v[:, 1], -1.0, -2.2), v[:, 1] * .9), 'mano', PELO, ao=False)
pieza('cabeza', cabeza, (-10, -8, -8.5), (10, 14, 10.5), PASO * .8, c_cab, 'cabeza', PELO); pieza('nariz', nariz, (-2, -3, 7), (2, 0, 10), .10, (.60, .20, .19), 'cabeza', dict(rug=.35, barniz=.4), ao=False)
pieza('pajarita', pajarita, (-7, -3, -2.5), (7, 3, 2.5), .14, G['pajarita'], 'pajarita', dict(rug=.4, velo=.6)); pieza('collar', collar, (-6, -1.5, -6), (6, 1.5, 6), .14, G['pajarita'], 'pajarita', dict(rug=.4, velo=.6), ao=False)
a = np.r_[np.linspace(0, .9, 40), np.linspace(.95, 1.9, 14)]; b = np.linspace(0, 2 * math.pi, 65)[:-1]; A, B = np.meshgrid(a, b, indexing='ij'); u = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3); N = len(b)
F = np.array([t for i in range(len(a) - 1) for j in range(N) for t in ((i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N), (i * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N))]); an = A.ravel(); ii = np.array(G['iris']); pu = L(u[:, :2] / V(.36, .60)) < 1
co = np.where(pu[:, None], V(.003, .003, .004), np.where((an < .86)[:, None], ii * (.5 + 1.0 * rampa(an, .2, .85))[:, None] * (.85 + .15 * np.sin(B.ravel() * 22))[:, None], np.where((an < .93)[:, None], ii * .15, V(.70, .68, .62))))
partes.append(dict(nombre='ojo', n=len(u), i=len(F) * 3, hueso='ojo', rug=.05, barniz=1, pos=mete(u * RO * .985 / 100, '<f4'), nor=mete(np.round(u * 127), 'i1'), col=mete(np.sqrt(np.clip(co, 0, 1)) * 255, 'u1'), ind=mete(F, '<u4'), defs=[]))
os.makedirs(SAL, exist_ok=True); datos = b''.join(binario); open(SAL + '/modelo.bin', 'wb').write(datos); m = lambda a: (np.array(a) / 100).round(5).tolist()
json.dump(dict(nombre='Gato ' + QUIEN, tipo='gato', origen='Creado por código: fabricas/personajes/gato.py', licencia='Propio', modelo='modelo.bin', altura=.33, huesos=dict(orden=HUES, delante=[m(HD), m(RD), m(PD)], detras=[m(HT), m(RT), m(PT)], cola=[m(c) for c in COLA[:3]], brazo=[m(HS), m(RS), m(PS)]), cabeza=dict(de_pie=[0, .285, .150], sentado=[0, .285, .048]), cuello=dict(de_pie=[0, .222, .112], sentado=[0, .212, .024]), ojos=[m(OJ * V(-1, 1, 1)), m(OJ)], radio_ojo=RO / 100, pelo=list(G['base']), partes=partes), open(SAL + '/personaje.json', 'w'), ensure_ascii=False, indent=1); print('total', round(len(datos) / 1e6, 1), 'MB')
