"""Cápsula para dormir: hueco acolchado, aro de luz, almohada, cinturones, cesta con zapatos y quien duerme dentro bajo su manta.
La luz (del aro y de las cápsulas vecinas) se calcula en Blender y se guarda en cada punto, para poder repetir miles.
Uso: node posar.mjs carpeta; python capsula.py hornear <variante|vacia> [--muestras N] posados trabajo   (uno por variante, se pueden lanzar a la vez)
     python capsula.py juntar trabajo destino
Metros. X derecha, Y arriba, Z hacia el pasillo. Origen: centro de la base del módulo, de 1,10 x 2,40."""
import sys, json, os, math, base64
import numpy as np
V = lambda *a: np.array(a, float); rampa = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
ANCHO, ALTO, A, Y0, Y1, FR = 1.10, 2.40, .43, .11, 2.27, .34           # módulo, medio ancho del hueco, y de abajo y arriba, plano del frente
SUBE = .34                                                             # la persona apoya los pies por encima de la cesta
T = lambda **k: k
VAR = {
 'alba': T(m='alba', manta=((.03, .40, .56), (.80, .80, .76), 1)), 'hugo': T(m='hugo', manta=((.16, .19, .30), (.50, .28, .08), 2)), 'nora': T(m='nora', manta=((.42, .10, .07), (.70, .58, .42), 1)), 'tomas': T(m='tomas', manta=((.07, .20, .13), (.55, .50, .36), 3)),
 'amparo': T(m='amparo', manta=((.34, .14, .30), (.66, .56, .52), 2)), 'leo': T(m='leo', manta=((.09, .20, .42), (.66, .66, .62), 1)),
 'nora2': T(m='nora', ropa=(.10, .30, .46), pelo=(.35, .35, .45), piel=(.48, .42, .40), manta=((.62, .44, .10), (.24, .12, .05), 2)), 'leo2': T(m='leo', ropa=(.62, .075, .055), pelo=(9, 5.2, 1.6), manta=((.28, .30, .34), (.62, .62, .60), 3)),
 'alba2': T(m='alba', ropa=(.62, .50, .10), pelo=(.20, .22, .30), piel=(.50, .44, .42), manta=((.44, .30, .16), (.70, .64, .50), 1)), 'hugo2': T(m='hugo', ropa=(.30, .13, .46), pelo=(4.2, 2.2, .8), manta=((.06, .30, .34), (.10, .44, .46), 2)),
 'tomas2': T(m='tomas', ropa=(.50, .26, .045), pelo=(.16, .10, .07), piel=(.62, .55, .52), manta=((.12, .14, .24), (.40, .42, .50), 1)), 'alba3': T(m='alba', ropa=(.60, .58, .54), pelo=(3.6, 1.3, .55), manta=((.50, .13, .20), (.72, .60, .58), 3)) }

def estadio(s, r):
    """Punto a distancia relativa r (0 eje, 1 borde) en la dirección s (0..1) del hueco de extremos redondeados."""
    L_ = Y1 - Y0 - 2 * A; per = 2 * math.pi * A + 2 * L_; d = (s % 1) * per; c0, c1 = Y0 + A, Y1 - A
    if d < L_: return V(A * r, c0 + d)
    d -= L_
    if d < math.pi * A: a = d / A; return V(A * r * math.cos(a), c1 + A * r * math.sin(a))
    d -= math.pi * A
    if d < L_: return V(-A * r, c1 - d)
    a = (d - L_) / A; return V(-A * r * math.cos(a), c0 - A * r * math.sin(a))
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
GRIS, OSC, TELA = V(.30, .31, .33), V(.055, .058, .065), V(.50, .49, .47)
def tubo(m, pts, r, col, n=8, **k):
    pts = np.array(pts, float); tg = np.gradient(pts, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); a = np.linspace(0, 2 * math.pi, n + 1); P = []
    for p, t in zip(pts, tg): u = np.cross(t, V(.13, .2, 1)); u /= np.linalg.norm(u); w = np.cross(t, u); P.append(p + r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    m.rejilla(P, col, gira=True, **k)
def cascaron(m):
    """Hueco acolchado, aro de luz, marco y placas del frente. Igual en todas."""
    S = np.linspace(0, 1, 129); R = np.r_[np.linspace(.002, .74, 24), np.linspace(.78, 1, 9)]; P = []
    for r in R:
        fila = []
        for s in S:
            x, y = estadio(s, r); k = rampa(r, .70, 1.0); z = -.19 + (FR - .075 + .19) * k**1.5
            if r < .9: q = .026 * (1 - k) * (abs(math.sin((x * 1.0 + y) * 15.0)) * abs(math.sin((x * 1.0 - y) * 15.0)))**.30; z += q
            fila.append(V(x, y, z))
        P.append(fila)
    c = np.array([[TELA * (1 - .45 * rampa(r, .84, .96)) for _ in S] for r in R]); m.rejilla(P, c.reshape(-1, 3), fijo=1, metal=.25)
    an = lambda rr, zz, col, **k: m.rejilla([[V(*estadio(s, 1 + r / A), z) for s in S] for r, z in zip(rr, zz)], col, **k)
    an((.0, -.006, .004), (FR - .078, FR - .066, FR - .050), V(.9, .9, .9), emite=1)                                                                       # aro de luz
    an((.004, .004, .012, .040, .050, .050), (FR - .050, FR + .020, FR + .032, FR + .032, FR + .020, FR - .01), GRIS * 1.15, metal=1)                       # marco
    an((.050, .058, .064), (FR, FR - .006, FR), OSC, metal=1)
    hx, y0, y1 = ANCHO / 2 - .012, .012, ALTO - .012; fuera = []                                                                                            # placa del frente: del marco al rectángulo
    for s in S:
        p = estadio(s, 1 + .064 / A); d = p - V(0, np.clip(p[1], Y0 + A, Y1 - A)); d = d / np.linalg.norm(d); t = min([(hx - abs(p[0])) / abs(d[0]) if abs(d[0]) > 1e-6 else 9, ((y1 - p[1]) / d[1] if d[1] > 1e-6 else (y0 - p[1]) / d[1] if d[1] < -1e-6 else 9)]); fuera.append((p, p + d * t))
    for hx_ in (1, -1):
        for yy in (y0, y1): i = int(np.argmin([np.hypot(q[1][0] - hx_ * hx, q[1][1] - yy) for q in fuera])); fuera[i] = (fuera[i][0], V(hx_ * hx, yy))
    m.rejilla([[V(*(p + (q - p) * u), FR) for p, q in fuera] for u in (0, .33, .66, 1)], GRIS * .62, metal=.6); m.rejilla([[V(*q, z) for p, q in fuera] for z in (FR, FR - .05)], OSC, metal=.6)
    for x in (-1, 1):
        for y, h in ((.19, .22), (2.20, .24)): m.caja((x * .462, y, FR + .008), (.12, h, .018), GRIS * .8, metal=.8); [m.caja((x * .462 + a, y + b, FR + .020), (.014, .014, .008), GRIS * 1.3, metal=1) for a in (-.04, .04) for b in (-h / 2 + .03, h / 2 - .03)]
        m.caja((x * .519, 1.20, FR + .012), (.036, 1.4, .024), GRIS * .55, metal=.8)
    for y in (.58, 1.20, 1.82): m.caja((-.500, y, FR + .030), (.055, .16, .036), GRIS * 1.1, metal=1); tubo(m, [(-.482, y - .10, FR + .045), (-.482, y + .10, FR + .045)], .014, GRIS * 1.4, metal=1)
    m.caja((.500, 1.22, FR + .030), (.060, .22, .030), V(.50, .13, .035)); m.caja((.500, 1.22, FR + .050), (.022, .15, .020), GRIS * 1.4, metal=1); m.caja((.500, 1.00, FR + .028), (.040, .060, .016), OSC); m.caja((.500, 1.00, FR + .037), (.022, .012, .004), V(1, 1, 1), emite=.7)
    m.caja((0, .046, FR + .012), (.40, .062, .020), OSC, metal=.5); m.caja((0, .046, FR + .024), (.34, .036, .006), V(.62, .60, .54))
def almohada(m, y):
    u, w = np.meshgrid(np.linspace(-1, 1, 33), np.linspace(-1, 1, 25), indexing='ij'); g = (np.clip(1 - u**4, 0, 1) * np.clip(1 - w**4, 0, 1))**.42; x = .275 * u * (1 - .10 * w * w); yy = y + .165 * w * (1 - .13 * u * u); z = -.170 + .088 * g - .022 * np.exp(-((u / .42)**2 + (w / .55)**2)) + .004 * np.sin(u * 9 + w * 5) * g
    m.rejilla(np.stack([x, yy, z], -1), V(.74, .73, .70)); z2 = -.170 - .01 * g; m.rejilla(np.stack([x, yy, z2], -1), V(.6, .6, .58), gira=True)
def cesta(m, zap, tinte):
    hw = lambda y: math.sqrt(max(.01, A * A - min(0, y - Y0 - A)**2)) - .055; y0, y1 = .195, .40; fz = .20; HIE = GRIS * 1.25
    for y in np.linspace(y0, y1, 7): w = hw(y); tubo(m, [(x, y, fz + .03 * (1 - (x / w)**2)) for x in np.linspace(-w, w, 13)], .0032 if y < y1 - .01 else .0075, HIE, 6, metal=1)
    for x in np.linspace(-.34, .34, 18):
        ys = [y for y in np.linspace(y0, y1, 9) if hw(y) > abs(x)]
        if len(ys) > 1: tubo(m, [(x, y, fz + .03 * (1 - (x / hw(y))**2)) for y in ys], .0028, HIE, 6, metal=1)
    w = hw(y1); [tubo(m, [(s * w, y1, fz), (s * (w + .03), y1, .05), (s * (w + .02), y1, -.10)], .0065, HIE, 6, metal=1) for s in (1, -1)]; m.rejilla([[V(x, .185 + .02 * abs(x), z) for x in np.linspace(-.30, .30, 9)] for z in (.22, -.14)], OSC)
    for s, (px, gy, gx) in ((1, (.088, .16, .42)), (-1, (-.080, -.10, .36))):
        v, f, c = zap; q = v.copy(); q[:, 0] *= s; f2 = f if s > 0 else f[:, ::-1]; cy, sy, cx, sx = math.cos(gy), math.sin(gy), math.cos(gx), math.sin(gx); q = q @ V([1, 0, 0], [0, cx, sx], [0, -sx, cx]) @ V([cy, 0, -sy], [0, 1, 0], [sy, 0, cy]); m.mete(q + V(px, .300, .02), f2, c * tinte)
def cinta(m, pts, n, ancho, col):
    pts = np.array(pts, float); n = np.array(n, float); tg = np.gradient(pts, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); b = np.cross(n, tg); b /= np.linalg.norm(b, axis=1, keepdims=True); P = [[p - q * ancho / 2, p - q * ancho * .38 + k * .004, p + q * ancho * .38 + k * .004, p + q * ancho / 2] for p, q, k in zip(pts, b, n)]; m.rejilla(P, col); m.rejilla(P, col, gira=True)
def hebilla(m, p, giro=0): c, s = math.cos(giro), math.sin(giro); R = V([c, -s, 0], [s, c, 0], [0, 0, 1]); m.caja(p, (.085, .062, .020), GRIS * 1.2, giro=R, metal=1); m.caja(V(*p) + R @ V(0, 0, .011), (.050, .034, .010), V(.60, .10, .05), giro=R)
CIN = V(.10, .105, .12)
def suave2(z, s):
    from scipy.ndimage import gaussian_filter; return gaussian_filter(z, s)
def persona(m, d, op, d2=None):
    """Mete a la persona (sin lo que tapa la manta) y teje la manta encima, apoyada en su cuerpo."""
    from scipy.ndimage import grey_dilation
    piezas = []; cuerpo = []
    for i_, p in enumerate(d['partes']):
        v2 = np.frombuffer(base64.b64decode(d2['partes'][i_]['pos']), '<f4').reshape(-1, 3).astype(float) + V(0, SUBE, 0) if d2 else None
        v = np.frombuffer(base64.b64decode(p['pos']), '<f4').reshape(-1, 3).astype(float); c = np.frombuffer(base64.b64decode(p['col']), '<f4').reshape(-1, 3).astype(float); f = np.frombuffer(base64.b64decode(p['ind']), '<u4').reshape(-1, 3).astype(int); n = p['parte']; v = v + V(0, SUBE, 0)
        if n in ('pantalon', 'zapato', 'dientes', 'lengua', 'manta'): (cuerpo.append(v) if n in ('pantalon',) else 0); continue
        k = np.ones(3)
        if n == 'ropa' and 'ropa' in op: c = c / np.maximum(np.percentile(c, 90, axis=0), 1e-3) * V(*op['ropa']); 
        if n in ('pelo', 'cejas', 'barba') and 'pelo' in op: k = V(*op['pelo'])
        if (n == 'piel' or n.startswith('mano')) and 'piel' in op: k = V(*op['piel'])
        piezas.append((n, v, f, np.clip(c * k, 0, .9), v2))
        if n == 'ropa': cuerpo.append(v)
    H = d['altura'] + SUBE; pecho = H - .465 - (.02 if op['m'] == 'tomas' else 0); PM = .0105; xs = np.arange(-.44, .4401, PM); ys = np.arange(.40, pecho + .001, PM); Z = np.full((len(xs), len(ys)), -.16)
    for v in cuerpo:                                                   # relieve del cuerpo visto de frente, sin los brazos
        lat = .105 if op['m'] != 'tomas' else .165; q = v[(np.abs(v[:, 0]) < lat) & (v[:, 1] > .40)]; i = np.round((q[:, 0] + .44) / PM).astype(int); j = np.round((q[:, 1] - .40) / PM).astype(int); ok = (i >= 0) & (i < len(xs)) & (j >= 0) & (j < len(ys)); np.maximum.at(Z, (i[ok], j[ok]), np.minimum(q[ok, 2], .105 if op['m'] == 'tomas' else .052))
    X, Y = np.meshgrid(xs, ys, indexing='ij'); Z = grey_dilation(Z, size=(7, 7)); Z = np.maximum(suave2(Z, 4.5), suave2(grey_dilation(Z, size=(5, 5)), 2.2) - .012) + .014
    w = np.sqrt(np.maximum(A * A - np.minimum(0, Y - Y0 - A)**2, .01)) * .93; lado = np.abs(X) / w; Z += .010 * np.sin(X * 34 + 2.2 * np.sin(Y * 5.5)) * rampa(Y, pecho, pecho - .5) * .8 + .007 * np.sin(X * 19 - Y * 13 + 1.7 * np.sin(Y * 9)) + .006 * np.sin(X * 47 + Y * 8) * rampa(np.abs(X), .08, .22)
    Z = Z * (1 - rampa(lado, .80, 1.0)) + (-.13) * rampa(lado, .80, 1.0); X = np.clip(X, -w, w); ab = rampa(Y, .47, .40); Z = Z * (1 - ab) + ab * -.12
    c1, c2, tipo = op['manta']; t = (pecho - Y); raya = (np.sin(t * (26 if tipo == 1 else 60)) > (.62 if tipo == 1 else .2)) if tipo < 3 else ((np.sin(t * 40) > .3) ^ (np.sin(X * 40) > .3)); raya = raya | (t < .055); hilo = 1 + .05 * np.sin(X * 900) * np.sin(Y * 900); C = np.where(raya[..., None], V(*c2), V(*c1)) * hilo[..., None]
    m.rejilla(np.stack([X, Y, Z], -1), C.reshape(-1, 3), fijo=1); b = np.stack([X[:, -1], Y[:, -1], Z[:, -1]], -1)                                                     # dobladillo de arriba
    m.rejilla(np.stack([b, b + V(0, .010, -.002), b + V(0, .012, -.012), b + V(0, -.01, -.018)], 1), V(*c2), fijo=1)
    alt = lambda x, y: float(Z[np.clip(int(round((x + .44) / PM)), 0, len(xs) - 1), np.clip(int(round((y - .40) / PM)), 0, len(ys) - 1)])
    for n, v, f, c, v2 in piezas:
        if n in ('ropa', 'camisa', 'botones'):                         # fuera lo que queda debajo de la manta o del colchón; los brazos se quedan por encima
            i = np.clip(np.round((v[:, 0] + .44) / PM).astype(int), 0, len(xs) - 1); j = np.clip(np.round((v[:, 1] - .40) / PM).astype(int), 0, len(ys) - 1); tapa = (v[:, 1] < pecho - .02) & (v[:, 2] < Z[i, j] - .012); f = f[~tapa[f].all(1)]
        f = f[~(v[f][:, :, 2] < -.17).all(1)]; u = np.unique(f); k = np.zeros(len(v), int); k[u] = np.arange(len(u)); m.mete(v[u], k[f], c[u], v2=None if v2 is None else v2[u], fijo=.5 if n == 'piel' and d2 else 0)
    for y, g in ((pecho - .30, .0), (.70, .0)):                         # dos cinturones cruzan por encima
        q = [(x, y + .010 * math.sin(x * 9), max(alt(x, y + o) for o in (-.02, 0, .02)) + .006) for x in np.linspace(-.40, .40, 41)]; z = np.array([p[2] for p in q]); z = suave2(grey_dilation(z, size=5), 1.2); cinta(m, [(p[0], p[1], a) for p, a in zip(q, z)], [(0, 0, 1)] * 41, .045, CIN); hebilla(m, (.12, y, max(alt(.12, y), alt(.10, y)) + .016))
def vacia(m):
    fondo = lambda x, y: -.19 + .018
    for y, s in ((1.07, 1), (1.05, -1), (.72, 1), (.70, -1)):           # cinturones sueltos que cuelgan
        q = [(s * (.40 - .30 * u), y - .17 * u**2 * (1.2 if s > 0 else .8) + .02 * math.sin(u * 6), fondo(0, 0) + .020 * math.sin(math.pi * u) + .10 * (1 - u)**3) for u in np.linspace(0, 1, 15)]; cinta(m, q, [(0, 0, 1)] * 15, .045, CIN)
        if s > 0: hebilla(m, (q[-1][0], q[-1][1], q[-1][2] + .008), .6)
ZAP = dict(alba=(1, 1, 1), hugo=(.10, .16, .40), nora=(.9, .10, .07), tomas=(.28, .14, .07), amparo=(.05, .05, .055), leo=(.60, .58, .52), vacia=(.85, .30, .20), vacia2=(.12, .20, .42), vacia3=(.8, .78, .72))

if sys.argv[1] == 'hornear':
    import bpy
    quien, POS, TRA = sys.argv[2], sys.argv[-2], sys.argv[-1]; MUE = int(sys.argv[sys.argv.index('--muestras') + 1]) if '--muestras' in sys.argv else 160; os.makedirs(TRA, exist_ok=True); sola = quien.startswith('vacia')
    da = json.load(open(f'{POS}/{"alba" if sola else VAR[quien]["m"]}.json')); dz = json.load(open(f'{POS}/alba.json')); z = next(p for p in dz['partes'] if p['parte'] == 'zapato'); zv = np.frombuffer(base64.b64decode(z['pos']), '<f4').reshape(-1, 3).astype(float); zf = np.frombuffer(base64.b64decode(z['ind']), '<u4').reshape(-1, 3).astype(int); zv = zv - (zv.max(0) + zv.min(0)) / 2; zv *= 1.0
    bpy.ops.wm.read_factory_settings(use_empty=True); Sc = bpy.context.scene
    def simplifica(v, f, c, meta, w2=None):
        if len(f) <= meta: return (v, f, c) if w2 is None else (v, f, c, w2)
        from scipy.spatial import cKDTree
        me = bpy.data.meshes.new('x'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('x', me); Sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = meta / len(f); d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); me = o.data
        a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); bpy.data.objects.remove(o); a = a.reshape(-1, 3).astype(float); q = cKDTree(v).query(a)[1]; return (a, t.reshape(-1, 3), c[q]) if w2 is None else (a, t.reshape(-1, 3), c[q], a + (w2 - v)[q])
    za = simplifica(zv, zf, np.ones_like(zv) * .62, 2600); zc = np.ones((len(za[0]), 3)) * .8; zc[za[0][:, 1] < za[0][:, 1].min() + .022] = .95
    def monta(nivel):
        m = Malla(); cascaron(m); H = (da['altura'] if not sola else 1.52) + SUBE; almohada(m, H - .03 if not sola else 1.83); cesta(m, (za[0], za[1], zc), np.array(ZAP.get(quien if sola else VAR[quien]['m'], (1, 1, 1))))
        if sola: vacia(m)
        else: persona(m, da, VAR[quien], json.load(open(f'{POS}/alba-abre.json')) if quien == 'alba' else None)
        M2 = Malla()
        for v, f, c, e, me, w2, fijo, ini in zip(m.v, m.f, m.c, m.e, m.m, m.v2, m.fijo, np.cumsum([0] + [len(x) for x in m.v[:-1]])):
            n = len(f); f = f - ini; ig = w2 is v
            if n > 2500 and fijo < 1: v, f, c, w2 = simplifica(v, f, c, 42000 if fijo else min(max(2500, int(n * .3)), 20000 if quien == 'alba' else 9500), w2)
            if ig: w2 = v
            M2.mete(v, f, c, e[0], me[0], v2=w2)
        return M2.junta()
    v, f, c, e, me_, w2 = monta(0); print(quien, len(f), 'triángulos', flush=True)
    def objeto(n, v, f):
        me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], f.tolist()); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); o = bpy.data.objects.new(n, me); Sc.collection.objects.link(o); return o
    o = objeto('p', v, f); at = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[c, e].astype(np.float32).ravel()); o.data.color_attributes.new('luz', 'FLOAT_COLOR', 'POINT')
    TONO = (.62, .82, 1.) if sola else (1., .60, .27); FU = 9.0 if sola else 10.5
    mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; b = [q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'][0]; k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = 'Col'; nt.links.new(k.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75; b.inputs['Specular IOR Level'].default_value = .25
    mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = FU; nt.links.new(k.outputs[1], mu.inputs[0]); nt.links.new(mu.outputs[0], b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = (*TONO, 1); o.data.materials.append(mt)
    vec = Malla(); cascaron(vec); q = vec.junta(); ve = objeto('v', q[0], q[1]); at = ve.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[q[2], q[3]].astype(np.float32).ravel()); ve.data.materials.append(mt); ve.location = (ANCHO, 0, 0)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            if (i, j) not in ((0, 0), (1, 0)): w = bpy.data.objects.new('v', ve.data); Sc.collection.objects.link(w); w.location = (i * ANCHO, j * ALTO, 0)
    # luz de techo dentro de la cápsula: da forma a la cara
    l = bpy.data.lights.new('l', 'AREA'); l.energy = 2.3 if sola else 2.6; l.color = TONO if sola else (1, .70, .40); l.size = .34; lo = bpy.data.objects.new('l', l); lo.location = (.10, 2.27, .30); lo.rotation_euler = (math.radians(-62), 0, 0); from mathutils import Vector; lo.rotation_euler = (Vector((0, 1.45, 0)) - lo.location).to_track_quat('-Z', 'Y').to_euler(); Sc.collection.objects.link(lo)
    wo = bpy.data.worlds.new('w'); Sc.world = wo; wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = (.05, .09, .15, 1) if sola else (.16, .10, .07, 1); wo.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    Sc.render.engine = 'CYCLES'; Sc.cycles.samples = MUE; Sc.cycles.max_bounces = 5; Sc.cycles.diffuse_bounces = 4; Sc.cycles.sample_clamp_indirect = 4; o.data.color_attributes.active_color_index = 1; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; Sc.render.bake.use_pass_glossy = False
    def hornea(): bpy.ops.object.bake(type='COMBINED', target='VERTEX_COLORS'); a = np.empty(len(v) * 4, np.float32); o.data.color_attributes['luz'].data.foreach_get('color', a); return a.reshape(-1, 4)[:, :3].astype(float)
    extra = {}
    if quien == 'alba': o.data.vertices.foreach_set('co', w2.astype(np.float32).ravel()); o.data.update(); luz2 = hornea(); o.data.vertices.foreach_set('co', v.astype(np.float32).ravel()); o.data.update()
    luz = hornea(); n = np.empty(len(v) * 3, np.float32); o.data.vertices.foreach_get('normal', n); n = n.reshape(-1, 3)
    from scipy.spatial import cKDTree                                  # quita el grano promediando con vecinos que miran hacia el mismo lado
    _, ix = cKDTree(v).query(v, k=7); pe = np.exp(-np.linalg.norm(v[ix] - v[:, None], axis=2)**2 / .006**2) * np.clip((n[ix] * n[:, None]).sum(-1), 0, 1)**4; alb = np.maximum(c, .02)
    def limpia(luz): ir = luz / alb; ir = (ir[ix] * pe[..., None]).sum(1) / pe.sum(1)[:, None]; luz = np.where(e[:, None] > 0, luz, ir * alb); luz[e > 0] = np.array(TONO) * 6 * e[e > 0][:, None]; return luz
    luz = limpia(luz)
    if quien == 'alba': extra = dict(v2=w2, luz2=limpia(luz2))
    mant = np.zeros(len(v)); pers = (v[:, 2] > -.10) & (np.abs(v[:, 0]) < .34) & (v[:, 1] > .5) & (v[:, 1] < (1.35 if sola else da['altura'] + SUBE - .10)) & (e == 0) & (v[:, 2] < .26); mant[pers] = 1 if not sola else 0
    from scipy.spatial import cKDTree
    vl, fl, cl = simplifica(v, f, np.c_[luz, me_, mant], 5200); nl = np.zeros_like(vl); fn = np.cross(vl[fl[:, 1]] - vl[fl[:, 0]], vl[fl[:, 2]] - vl[fl[:, 0]]); [np.add.at(nl, fl[:, i], fn) for i in range(3)]; nl /= np.maximum(np.linalg.norm(nl, axis=1, keepdims=True), 1e-9)
    # Foto de frente para las que se ven muy lejos.
    em = bpy.data.materials.new('e'); em.use_nodes = True; nt = em.node_tree; nt.nodes.clear(); ou = nt.nodes.new('ShaderNodeOutputMaterial'); ee = nt.nodes.new('ShaderNodeEmission'); k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = 'luz'; nt.links.new(k.outputs[0], ee.inputs[0]); nt.links.new(ee.outputs[0], ou.inputs[0]); o.data.color_attributes['luz'].data.foreach_set('color', np.c_[np.sqrt(np.clip(luz / 4, 0, 1)), np.ones(len(v))].astype(np.float32).ravel()); o.data.materials[0] = em
    for x in list(Sc.objects):
        if x != o: bpy.data.objects.remove(x)
    ca = bpy.data.cameras.new('c'); ca.type = 'ORTHO'; ca.ortho_scale = ALTO; co = bpy.data.objects.new('c', ca); co.location = (0, ALTO / 2, 4); Sc.collection.objects.link(co); Sc.camera = co; Sc.render.resolution_x, Sc.render.resolution_y = 234, 512; Sc.cycles.samples = 24; Sc.view_settings.view_transform = 'Raw'; Sc.render.image_settings.file_format = 'PNG'; Sc.render.image_settings.color_mode = 'RGB'; Sc.render.filepath = f'{TRA}/{quien}.png'; bpy.ops.render.render(write_still=True)
    np.savez(f'{TRA}/{quien}.npz', v=v, f=f, n=n, luz=luz, metal=me_, resp=mant, vl=vl, fl=fl, nl=nl, luzl=cl[:, :3], metall=cl[:, 3], respl=cl[:, 4], **extra); print('hecho', quien)
else:
    TRA, SAL = sys.argv[-2], sys.argv[-1]; os.makedirs(SAL, exist_ok=True); binario, partes = [], {}; from PIL import Image
    def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
    nombres = list(VAR) + ['vacia', 'vacia2', 'vacia3']; atlas = Image.new('RGB', (234 * len(nombres), 512))
    for i, q in enumerate(nombres):
        d = np.load(f'{TRA}/{q}.npz'); atlas.paste(Image.open(f'{TRA}/{q}.png').convert('RGB'), (234 * i, 0)); partes[q] = {}
        if 'v2' in d: partes[q]['abre'] = dict(pos=mete(np.round(d['v2'] / 3 * 32767), '<i2'), luz=mete(np.round(np.sqrt(np.clip(np.c_[d['luz2'], np.zeros(len(d['v2']))] / 4, 0, 1)) * 65535), '<u2'))
        for k, l in (('cerca', ''), ('lejos', 'l')): v, f, n, c, me, re = (d[x + l] for x in ('v', 'f', 'n', 'luz', 'metal', 'resp')); partes[q][k] = dict(n=len(v), i=f.size, pos=mete(np.round(v / 3 * 32767), '<i2'), nor=mete(np.round(n * 127), 'i1'), luz=mete(np.round(np.sqrt(np.clip(np.c_[c, np.zeros(len(c))] / 4, 0, 1)) * 65535), '<u2'), dato=mete(np.round(np.c_[me, re] * 255), 'u1'), ind=mete(f, '<u4'))
    atlas.save(SAL + '/lejos.png'); b = b''.join(binario); open(SAL + '/modelo.bin', 'wb').write(b); json.dump(dict(nombre='Cápsula para dormir', origen='Creado por código: fabricas/objetos/capsula.py', licencia='Propio', modelo='modelo.bin', atlas='lejos.png', orden=nombres, medida=[ANCHO, ALTO], hueco=[A, Y0, Y1, FR], sube=SUBE, partes=partes), open(SAL + '/objeto.json', 'w'), ensure_ascii=False); print('total', round(len(b) / 1e6, 1), 'MB')
