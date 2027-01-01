"""Objetos de la nave y la ciudad: terraza, señales con relieve, puerta de emergencia, mamparo de la punta, equipo de inspección y arcos de roca.
Uso: python enseres.py <azotea|senales|inspeccion|arcos> carpeta"""
import sys, math, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from malla import *
QUE, SAL = sys.argv[1], sys.argv[2]; rnd = np.random.default_rng(3); bpy.ops.wm.read_factory_settings(use_empty=True)
FU = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../motor/fuentes/Montserrat-ExtraBold.ttf')
def giro(ax, ay, az=0): cx, sx, cy, sy, cz, sz = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az); return V([cy, 0, sy], [0, 1, 0], [-sy, 0, cy]) @ V([1, 0, 0], [0, cx, -sx], [0, sx, cx]) @ V([cz, -sz, 0], [sz, cz, 0], [0, 0, 1])
def planta(m, p, r, h, tipo):
    barro = V(.46, .17, .085) if tipo != 1 else V(.16, .17, .18); torno(m, [(r * .70, 0), (r * .96, h * .86), (r * 1.08, h * .87), (r * 1.08, h), (r * .92, h), (r * .90, h * .88), (.01, h * .87)], 28, barro, en=p); esfera(m, V(*p) + V(0, h * .86, 0), (r * .88, .02, r * .88), (.05, .032, .02), 10)
    for i in range(34 if tipo else 46):
        a = rnd.random() * 6.283; al = (.55 + .6 * rnd.random()) * (1.0 if tipo else .62); inc = (.25 + .75 * rnd.random()) * (.55 if tipo else 1.0); d = V(math.cos(a), 0, math.sin(a)); q = []; an = (.035 if tipo else .05) * (.8 + .5 * rnd.random()); lado = np.cross(d, V(0, 1, 0))
        for u in np.linspace(0, 1, 9): c = V(*p) + V(0, h * .88, 0) + d * (r * .25 + inc * u**1.3 * al) + V(0, al * (u - .55 * inc * u**2.6), 0); w = an * math.sin(math.pi * min(1, .12 + .9 * u))**.7 if u < 1 else .001; q.append([c - lado * w, c + V(0, -.012, 0), c + lado * w])
        ver = V(.045, .15, .035) * (.7 + .8 * rnd.random()); m.rejilla(q, ver); m.rejilla(np.array(q) - V(0, .002, 0), ver * .7, gira=True)
if QUE == 'azotea':
    m = Malla(); LX, LZ = 4.6, 6.0                                     # suelo en y = 0; la barandilla queda en z = 0 y mira hacia +Z
    for i in range(16):
        for j in range(13): c = V(.34, .30, .27) * (.82 + .30 * rnd.random()); m.caja((-LX + .30 + i * .60, -.03 + .004 * rnd.normal(), -.34 - j * .60), (.585, .06, .585), c, bisel=.07)
    m.caja((0, -.12, -3.4), (LX * 2 + 1.2, .12, 8.4), V(.10, .10, .10)); m.caja((0, .16, .14), (LX * 2 + 1.2, .46, .30), V(.52, .44, .38), bisel=.05); m.caja((0, .41, .14), (LX * 2 + 1.3, .06, .40), V(.58, .54, .50), bisel=.2); m.caja((0, -1.9, .2), (LX * 2 + 1.1, 3.6, .22), V(.42, .34, .29))
    hi = V(.045, .047, .052)
    for x in np.arange(-LX, LX + .1, 1.15): m.caja((x, .76, .14), (.045, .68, .045), hi, metal=1)
    for y in (.60, .78): tubo(m, [(x, y, .14) for x in np.linspace(-LX - .5, LX + .5, 5)], .011, hi, metal=1)
    tubo(m, [(x, 1.11, .14) for x in np.linspace(-LX - .5, LX + .5, 5)], .030, V(.30, .17, .085), 12)
    def silla(x, z, g, col):
        R = giro(0, g); q = lambda a, b, c: R @ V(a, b, c) + V(x, 0, z); mad = V(.36, .20, .10)
        for s in (-1, 1): tubo(m, [q(s * .29, 0, .30), q(s * .29, .33, .24), q(s * .29, .40, -.10), q(s * .29, .90, -.46)], .018, mad, 10); tubo(m, [q(s * .29, 0, -.42), q(s * .29, .36, -.02), q(s * .29, .56, .22)], .018, mad, 10); m.caja(q(s * .31, .585, .02), (.065, .025, .62), mad, giro=R)
        perf = [(.36, .27 - .36 * k / 7) if k <= 7 else (.36 + .54 * (k - 7) / 9, -.09 - .36 * (k - 7) / 9) for k in range(17)]
        P = [[q(a, b - .05 * (1 - (a / .27)**2) * math.sin(math.pi * u), c) for a in np.linspace(-.27, .27, 9)] for u, (b, c) in zip(np.linspace(0, 1, 17), perf)]; C = np.array([[col if (k // 2) % 2 else V(.72, .69, .62) for _ in range(9)] for k in range(17)]); m.rejilla(P, C.reshape(-1, 3)); m.rejilla(np.array(P) - V(0, .006, 0), C.reshape(-1, 3) * .8, gira=True)
    silla(-1.42, -1.35, .42, V(.62, .17, .08)); silla(1.52, -1.20, -.50, V(.07, .25, .32))
    R = giro(0, -.25); c = V(.80, 0, -1.75); m.caja(c + V(0, .17, 0), (.52, .32, .33), V(.62, .06, .045), giro=R, bisel=.18); m.caja(c + V(0, .365, 0), (.55, .075, .36), V(.80, .78, .74), giro=R, bisel=.3); m.caja(c + R @ V(0, .20, .168), (.20, .09, .012), V(.80, .78, .74), giro=R); tubo(m, [c + R @ V(s, .33, .0) + V(0, 0, 0) for s in (-.285,)] + [c + R @ V(-.285, .47, .0), c + R @ V(.285, .47, 0), c + R @ V(.285, .33, 0)], .011, V(.75, .73, .70), 8)
    m.caja((-.95, .19, -.72), (.42, .03, .42), V(.34, .19, .10)); [tubo(m, [(-.95 + a * .17, 0, -.72 + b * .17), (-.95 + a * .15, .18, -.72 + b * .15)], .012, hi, 8, metal=1) for a in (-1, 1) for b in (-1, 1)]
    for x, col in ((-1.03, (.60, .10, .05)), (-.88, (.08, .25, .33))): torno(m, [(.026, .205), (.033, .207), (.033, .315), (.029, .322), (.024, .318)], 20, V(*col), en=(x, 0, -.70 + .06 * x), metal=1)
    for x, z, r, h, t in ((-2.55, -.42, .24, .40, 1), (-3.25, -.55, .19, .30, 0), (2.60, -.45, .22, .36, 0), (3.20, -.60, .27, .46, 1), (-2.9, -1.1, .17, .26, 0), (3.5, -1.5, .18, .28, 0)): planta(m, (x, 0, z), r, h, t)
    pts = []
    for x0, x1 in ((-4.4, 0), (0, 4.4)): pts += [(x, 2.62 - .30 * (1 - ((x - (x0 + x1) / 2) / 2.2)**2), .12) for x in np.linspace(x0, x1, 15)]
    bombillas = Malla()
    for s in (-4.4, 4.4): tubo(m, [(s, .4, .14), (s, 2.65, .14)], .025, hi, metal=1)
    exportar(dict(azotea=m), SAL, 'Terraza con barandilla', 'fabricas/objetos/enseres.py', dist=.9, muestras=64)
if QUE == 'senales':
    crema, nar, osc, hi = V(.80, .68, .47), V(.78, .22, .035), V(.085, .09, .10), V(.28, .29, .31); p, sa, pu, mp, col = Malla(), Malla(), Malla(), Malla(), Malla()
    def placa(m, pts, z0, z1, c, b=.02):
        P = np.array(pts, float); cen = P.mean(0); Q = P + (cen - P) / np.linalg.norm(cen - P, axis=1, keepdims=True) * b; n = len(P); a = lambda q, z: np.c_[q, np.full(n, z)]; v = [*a(P, z0), *a(P, z1 - b), *a(Q, z1), V(*cen, z1), V(*cen, z0)]; f = []
        for i in range(n): j = (i + 1) % n; f += [[i, j, n + j], [i, n + j, n + i], [n + i, n + j, 2 * n + j], [n + i, 2 * n + j, 2 * n + i], [2 * n + i, 2 * n + j, 3 * n], [j, i, 3 * n + 1]]
        v = np.array(v); f = np.array(f); m.mete(v[f].reshape(-1, 3), np.arange(len(f) * 3).reshape(-1, 3), c)
    fl = lambda k, h: [(-1.75 + k, -h), (1.15, -h), (1.15, -h - .27 + k * .6), (2.05 - k * 1.5, 0), (1.15, h + .27 - k * .6), (1.15, h), (-1.75 + k, h)]
    placa(p, fl(0, .44), -.07, .03, nar); placa(p, fl(.085, .36), .03, .075, crema, .012); letras(p, 'LA PUNTA', FU, .52, .09, V(.30, .060, .012), en=(-.17, -.0, .105))
    for x, y in ((-1.56, .27), (-1.56, -.27), (1.0, .27), (1.0, -.27)): torno(p, [(.001, .105), (.034, .100), (.040, .075)], 16, hi, en=(x, y, 0), eje='z', metal=1)
    R4 = [(-1.75, -.40), (1.75, -.40), (1.75, .40), (-1.75, .40)]; placa(sa, R4, -.07, .03, V(.20, .21, .225)); placa(sa, [(x * .95, y * .80) for x, y in R4], .03, .06, osc, .012); letras(sa, 'LA SALIDA', FU, .50, .07, V(.74, .73, .70), en=(0, 0, .095))
    for x, y in ((-1.58, .24), (-1.58, -.24), (1.58, .24), (1.58, -.24)): torno(sa, [(.001, .10), (.034, .095), (.040, .07)], 16, hi, en=(x, y, 0), eje='z', metal=1)
    for x in (-1.25, .75): col.caja((x, 1.9, -.10), (.09, 2.6, .07), hi * .8, metal=1); col.caja((x, .62, -.085), (.17, .16, .06), hi, metal=1)
    col.caja((-.25, 3.1, -.10), (2.6, .12, .12), hi * .8, metal=1)
    bis = Malla()                                                      # bisagras: la segunda señal cuelga de la primera
    for x in (-1.25, 1.05): bis.caja((x, -.50, -.03), (.10, .16, .05), hi, metal=1)
    # Puerta de emergencia: marco, dos hojas con franjas, volante y pistones.
    W, H = 5.6, 6.4; gr = V(.20, .21, .225)
    for s in (-1, 1):
        for i in range(9):                                             # franjas inclinadas, con volumen
            y0 = i * H / 8; c = V(.62, .035, .025) if i % 2 else V(.72, .71, .68); P = [(s * .04, y0 + .02), (s * W / 2, y0 + .02 - .75), (s * W / 2, y0 + H / 8 - .02 - .75), (s * .04, y0 + H / 8 - .02)]; P = P if s > 0 else P[::-1]; placa(pu, P, 0, .12, c * (.9 + .15 * rnd.random()), .03)
        for y in (1.3, 3.2, 5.1): pu.caja((s * 1.55, y, .17), (2.2, .20, .10), gr, metal=1); [torno(pu, [(.001, .05), (.045, .045), (.05, 0)], 14, gr * 1.5, en=(s * 1.55 + a, y, .215), eje='z', metal=1) for a in (-.95, 0, .95)]
        tubo(pu, [(s * 2.45, .6, .26), (s * 2.45, 5.8, .26)], .075, gr * 1.3, 14, metal=1); tubo(pu, [(s * 2.45, 2.4, .26), (s * 2.45, 4.0, .26)], .12, gr * .8, 14, metal=1)
    an = np.linspace(0, 2 * math.pi, 49); tubo(pu, [(.62 * math.cos(a), 2.25 + .62 * math.sin(a), .42) for a in an], .055, V(.62, .035, .025), 12); torno(pu, [(.001, .50), (.15, .48), (.20, .42), (.20, .12)], 24, gr * 1.4, en=(0, 2.25, 0), eje='z', metal=1); [tubo(pu, [(0, 2.25, .42), (.62 * math.cos(a), 2.25 + .62 * math.sin(a), .42)], .035, gr * 1.3, 10, metal=1) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
    for s in (-1, 1): pu.caja((s * (W / 2 + .35), H / 2, .15), (.70, H + 1.3, .55), gr * .9, metal=1, bisel=.08); [pu.caja((s * (W / 2 + .35), y, .44), (.34, .50, .06), V(.70, .50, .04) if k % 2 else V(.05, .05, .055)) for k, y in enumerate(np.arange(.3, H + .3, .5))]
    pu.caja((0, H + .40, .15), (W + 1.4, .80, .55), gr * .9, metal=1, bisel=.08); pu.caja((0, H + .38, .46), (3.4, .16, .10), V(1, .10, .05), emite=.9)
    def pared(m, x0, x1, y0, y1, z, hueco=None, paso=1.25):
        nx, ny = max(1, round((x1 - x0) / paso)), max(1, round((y1 - y0) / paso)); dx, dy = (x1 - x0) / nx, (y1 - y0) / ny; m.caja(((x0 + x1) / 2, (y0 + y1) / 2, z - .3), (x1 - x0, y1 - y0, .3), V(.04, .04, .045)) if hueco is None else 0
        for i in range(nx):
            for j in range(ny):
                cx, cy = x0 + (i + .5) * dx, y0 + (j + .5) * dy
                if hueco and hueco(cx, cy): continue
                e = .10 + .22 * rnd.random()**2; m.caja((cx, cy, z - .1 + e / 2), (dx - .035, dy - .035, e + .2), V(.13, .135, .15) * (.75 + .5 * rnd.random()), metal=.7, bisel=.06)
                if rnd.random() < .35: m.caja((cx + .2 * rnd.normal(), cy + .2 * rnd.normal(), z + e + .05), (.2 + .5 * rnd.random(), .12 + .3 * rnd.random(), .12), V(.16, .165, .18), metal=.8)
                if rnd.random() < .16: m.caja((cx, cy - dy * .3, z + e + .01), (.26, .035, .03), V(.7, .9, 1), emite=.7)
        for k in range(5): x = x0 + (x1 - x0) * rnd.random(); (tubo(m, [(x, y0, z + .42), (x, y1, z + .42)], .07 + .05 * rnd.random(), V(.17, .15, .13), 12, metal=1) if not (hueco and abs(x) < 4.3) else 0)
    pared(pu, -8.2, 8.2, -9, 24, 0, lambda x, y: abs(x) < W / 2 + .9 and -.4 < y < H + 1.0)
    # Mamparo de la punta: la pared del fondo con una ventana en forma de flecha.
    ven = lambda x, y: y > .8 and y < 9.2 and abs(x) < (9.2 - y) * .46; pared(mp, -8.2, 8.2, -9, 24, 0, ven, 1.0)
    for a, b in (((-3.95, .6), (3.95, .6)), ((3.95, .6), (0, 9.5)), ((0, 9.5), (-3.95, .6))): tubo(mp, [(*a, .35), (*b, .35)], .24, V(.26, .24, .22), 16, metal=1); tubo(mp, [(a[0] * .9, a[1] + (.3 if a[1] < 1 else -.7), .30), (b[0] * .9, b[1] + (.3 if b[1] < 1 else -.7), .30)], .05, V(1, .55, .2), 10, emite=.30)
    exportar(dict(punta=p, salida=sa, soporte=col, bisagra=bis, puerta=pu, mamparo=mp), SAL, 'Señales, puerta de emergencia y mamparo de la punta', 'fabricas/objetos/enseres.py', dist=1.0, muestras=40)
if QUE == 'inspeccion':
    m, h = Malla(), Malla(); gr = V(.16, .165, .18)                     # trozo de casco a escala de persona: mira hacia +Z
    for i in range(-9, 10):
        for j in range(-11, 12):
            d = math.hypot(i / 9, j / 11); 
            if d > 1 or rnd.random() < (d - .55) * 1.6: continue
            e = .03 + .10 * rnd.random()**2; m.caja((i * .82, j * .82, e / 2), (.80, .80, e), gr * (.75 + .5 * rnd.random()) if rnd.random() > .06 else V(.42, .10, .035), metal=.6, bisel=.05)
            for a in (-.34, .34):
                for b in (-.34, .34): torno(m, [(.001, e + .012), (.016, e + .010), (.020, e)], 8, gr * 1.6, en=(i * .82 + a, j * .82 + b, 0), eje='z', metal=1)
            if rnd.random() < .22: m.caja((i * .82 + .1 * rnd.normal(), j * .82 + .1 * rnd.normal(), e + .06), (.18 + .3 * rnd.random(), .14 + .3 * rnd.random(), .12), gr * (.8 + .6 * rnd.random()), metal=.7)
            if rnd.random() < .05: m.caja((i * .82, j * .82, e + .02), (.20, .05, .03), V(1, .75, .4), emite=.8)
    for x, r in ((-2.1, .07), (-2.32, .05), (2.5, .09)): tubo(m, [(x, y, .22) for y in np.linspace(-7.6, 7.6, 9)], r, V(.20, .17, .14), 12, metal=1); [m.caja((x, y, .14), (.26, .10, .22), gr, metal=.8) for y in np.arange(-7, 7.5, 1.6)]
    for y in np.arange(-6.2, 6.3, .42): tubo(m, [(1.35, y, .05), (1.35, y, .20), (1.75, y, .20), (1.75, y, .05)], .016, V(.60, .42, .05), 8, metal=1)
    tubo(h, [(0, 0, -.17), (0, 0, .10)], .019, V(.05, .05, .055), 12); torno(h, [(.022, .10), (.034, .12), (.030, .19), (.014, .23), (.010, .25)], 16, V(.60, .42, .05), eje='z', metal=1); h.caja((0, -.045, -.05), (.03, .10, .045), V(.05, .05, .055)); tubo(h, [(0, 0, -.17), (0, -.05, -.24), (.03, -.22, -.22), (.06, -.42, -.05)], .008, V(.04, .04, .04), 8)
    exportar(dict(casco=m, soplete=h), SAL, 'Casco visto de cerca y herramienta de inspección', 'fabricas/objetos/enseres.py', dist=.5, muestras=40)
if QUE == 'arcos':
    from skimage.measure import marching_cubes
    bpy.app.debug = False
    def ruido3(p, s=0): return np.sin(p[..., 0] * 1.7 + s + 1.3 * np.sin(p[..., 1] * 1.1 + s)) * np.sin(p[..., 1] * 1.9 + 2 * s + np.sin(p[..., 2] * 1.3)) * np.sin(p[..., 2] * 1.6 - s)
    def roca(semilla, R, alto, gr):
        paso = alto / 46; ext = R + gr * 2.4; ej = [np.arange(-ext, ext, paso), np.arange(-gr * 1.2, alto + gr * 2, paso), np.arange(-gr * 2.4, gr * 2.4, paso)]; X = np.stack(np.meshgrid(*ej, indexing='ij'), -1); y = X[..., 1] / alto; a = np.arctan2(y, X[..., 0] / R); cen = np.stack([np.cos(np.clip(a, -.25, math.pi + .25)) * R, np.sin(np.clip(a, -.25, math.pi + .25)) * alto, .25 * gr * np.sin(a * 3 + semilla)], -1)
        g = gr * (.62 + .55 * np.abs(np.cos(a))**2.2 + .12 * np.sin(a * 5 + semilla)); d = np.linalg.norm((X - cen) * V(1, .9, .85), axis=-1) - g; k = 3.2 / gr; d += gr * (.20 * ruido3(X * k * .6, semilla) + .11 * ruido3(X * k * 1.5, semilla + 2) + .055 * ruido3(X * k * 3.4, semilla + 5)) + gr * .05 * np.sin(X[..., 1] * 9 / gr + 2 * ruido3(X * k * .5, 1))
        v, f, n, _ = marching_cubes(d.astype(np.float32), 0, spacing=(paso,) * 3); v = v + V(*[e[0] for e in ej]); h = v[:, 1] / alto; est = .5 + .5 * np.sin(v[:, 1] * 9 / gr + 2 * ruido3(v * k * .5, 1)); c = V(.13, .135, .12) * (.6 + .7 * est[:, None]); mu = rampa(n[:, 1] * -1 if False else ruido3(v * k * .8, 3) + .4, .1, .7)[:, None] * rampa(h, .05, .5)[:, None]; c = c * (1 - .6 * mu) + V(.045, .12, .06) * .6 * mu; c = np.where(h[:, None] < .03, V(.03, .045, .04), c); m = Malla(); m.mete(v, f[:, ::-1], c); return m
    exportar(dict(a=roca(1, 1.0, 1.25, .26), b=roca(2.3, .75, 1.7, .20), c=roca(4.1, 1.35, 1.0, .30)), SAL, 'Arcos de roca', 'fabricas/objetos/enseres.py', dist=.6, muestras=32, liso=80)
