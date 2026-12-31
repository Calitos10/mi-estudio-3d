"""Pollito: bola de plumón con cabeza enorme, ojos gigantes, pico pequeño y alitas cortas. Mide 1,2 (se escala al colocarlo). Diseño propio."""
import numpy as np
from escultor import *
OJO, RO = (.172, .765, .215), .142
AMA, CLARO, FUERTE, NAR = color('#ffc928'), color('#ffe787'), color('#f0a010'), color('#ff7d0c')
LABIO = lambda p: .652 - .10 * (p[..., 2] - .30) + .9 * p[..., 0]**2    # línea del pico: baja un poco hacia la punta

def pinta(p, n):
    c = np.tile(AMA, (len(p), 1)); c = mezcla(c, CLARO, np.exp(-(p[:, 0]**2 / .035 + (p[:, 1] - .30)**2 / .045)) * rampa(n[:, 2], .1, .7) * .85); a = np.abs(p[:, 0])
    c = mezcla(c, FUERTE, rampa(p[:, 1], .98, 1.10) * .22 + rampa(-p[:, 2], .2, .45) * .16); c = mezcla(c, color('#ff9e4a'), np.exp(-((a - .285)**2 + (p[:, 1] - .62)**2) / .0040) * rampa(p[:, 2], .1, .2) * .60); c = mezcla(c, CLARO, np.exp(-((a - .16)**2 / .010 + (p[:, 1] - .585)**2 / .0022)) * rampa(p[:, 2], .15, .3) * .5)
    ala = a > .366; c = mezcla(c, FUERTE, ala * rampa(p[:, 1], .36, .20) * .30); c *= 1 + .06 * ruido(p, 9)[:, None]
    ojo = L(np.stack([a, p[:, 1], p[:, 2]], 1) - V(*OJO)); c = mezcla(c, color('#6a3406'), rampa(ojo, RO * 1.16, RO * 1.04) * .95); return np.concatenate([c, np.full((len(p), 1), .05), np.ones((len(p), 1))], 1)
def pelo(p, n):
    N, a = len(p), np.abs(p[:, 0]); cab = p[:, 1] > .54; fl = np.where(cab[:, None], np.stack([p[:, 0] * 1.4, (p[:, 1] - .70) * 1.2 - .25, np.full(N, -.55)], 1), np.stack([p[:, 0] * .8, np.full(N, -1.), p[:, 2] * .8 - .1], 1)); largo = np.where(cab, .052, .064) + .010 * ruido(p, 6, 2)
    cresta = np.exp(-(p[:, 0]**2 + (p[:, 2] - .02)**2) / .006) * (p[:, 1] > 1.0); largo = largo + .10 * cresta; fl = fl + V(0, 2, 0) * cresta[:, None]; ala = (a > .355) & (p[:, 1] < .60); largo = np.where(ala, .055 + .04 * rampa(p[:, 1], .30, .12), largo); fl = np.where(ala[:, None], V(0, -1, -.45), fl); cola = cap(p, (0, .46, -.33), (0, .60, -.41), .058, .018) < .02; largo = np.where(cola, .085, largo); fl = np.where(cola[:, None], V(0, 1, -.85), fl)
    ojo = L(np.stack([a, p[:, 1], p[:, 2]], 1) - V(*OJO)); largo = largo * (.35 + .65 * rampa(ojo, RO * 1.05, RO * 1.55)); pico = L((p - V(0, .665, .36)) / V(1.15, 1, 1)); largo = largo * (.25 + .75 * rampa(pico, .08, .15)); largo = np.where((ojo < RO * 1.04) | (pico < .060), 0, largo)
    return dict(largo=np.maximum(largo, 0), densidad=np.where(cab, 1.25, 1.), flujo=unidad(fl), alza=np.where(ala, .22, .46), cae=np.where(cab, .05, .12), revuelto=np.full(N, 1.7, F), mechon=np.where(ala, .45, .26), ancho=np.full(N, .0036, F))
def crear():
    m = Masa('plumon', ((-.62, .04, -.62), (.62, 1.22, .56)), .0085, pinta, pelo, blando=.05); m.pelos, m.pelo_mechones = 150000, 9000
    m.mas('cuerpo', lambda p: elip(p, (0, .345, -.01), (.345, .285, .335))).mas('cuerpo', lambda p: elip(p, (0, .30, .06), (.275, .22, .29)), .08).mas('cabeza', lambda p: elip(p, (0, .775, .0), (.385, .325, .345)), .09).mas('cabeza', lambda q: elip(par(q), (.215, .635, .115), (.155, .125, .175)), .07)
    m.mas('cola', lambda p: cap(p, (0, .36, -.27), (0, .60, -.41), .082, .018), .06)
    m.mas('ala', lambda q: elip(q, (.355, .405, -.01), (.060, .135, .130), (10, 0, 20)), .02, True)
    for z, y in ((-.085, .300), (-.02, .275), (.045, .290)): m.mas('ala', lambda q, z=z, y=y: elip(q, (.400, y, z - .02), (.034, .062, .040), (12, 0, 20)), .03, True)
    m.menos(lambda q: L(q - V(*OJO)) - RO * 1.0, .015)
    liso = lambda h, b, lab=None: (lambda p, n: np.concatenate([np.tile(color(h), (len(p), 1)) if lab is None else lab(p, n), np.full((len(p), 1), b)], 1))
    def cp(p, n):
        c = mezcla(np.tile(NAR, (len(p), 1)), color('#ffab3d'), rampa(n[:, 1], .3, .95) * .7); c = mezcla(c, color('#c9540a'), np.exp(-((np.abs(p[:, 0]) - .026)**2 + (p[:, 1] - .706)**2 + (p[:, 2] - .372)**2) / .00004) * .9)
        plano = np.abs(p[:, 1] - LABIO(p)) < .006; dentro = plano & (np.abs(n[:, 1]) > .7) & (np.abs(p[:, 0]) < .070 - .40 * np.clip(p[:, 2] - .32, 0, 1)) & (p[:, 2] < .425); return np.where(dentro[:, None], color('#b3262e'), c)
    hazpico = lambda: Masa('pico', ((-.15, .54, .20), (.15, .79, .53)), .005, liso('', .42, cp), blando=.003, brillo=.42)
    arriba = lambda p: une(elip(p, (0, .655, .300), (.092, .072, .105)), curva(p, [(0, .672, .33), (0, .668, .41), (0, .640, .478)], (.052, .036, .010), .02), .045); abajo = lambda p: une(elip(p, (0, .645, .295), (.076, .055, .090)), cap(p, (0, .640, .34), (0, .634, .432), .036, .012), .035)
    k = hazpico().mas('cabeza', lambda p: -une(-arriba(p), p[..., 1] - LABIO(p) - .0015, .005)); k2 = hazpico().mas('mandibula', lambda p: -une(-abajo(p), LABIO(p) - .0015 - p[..., 1], .005))
    fa = Masa('garganta', ((-.08, .56, .18), (.08, .72, .41)), .006, liso('#7a1018', .1), blando=.01, brillo=.1, cerca=True).mas('cabeza', lambda p: elip(p, (0, .643, .291), (.066, .050, .093)))
    g = Masa('lengua', ((-.07, .60, .24), (.07, .66, .42)), .006, liso('#f0707c', .6), blando=.01, brillo=.6, cerca=True).mas('mandibula', lambda p: elip(p, (0, .640, .335), (.036, .010, .062)))
    f = Masa('patas', ((-.30, -.01, -.16), (.30, .20, .24)), .006, liso('#f58a1e', .28), blando=.01, brillo=.28)
    f.mas('pata', lambda q: cap(q, (.135, .14, .01), (.135, .035, .02), .026, .022), .01, True)
    for x, z in ((-.055, .135), (.0, .160), (.058, .130), (.0, -.075)): f.mas('pata', lambda q, x=x, z=z: une(cap(q, (.135, .026, .02), (.135 + x, .018, .02 + z), .021, .016), L(q - V(.135 + x, .018, .02 + z)) - .021, .01), .015, True)
    sup, inf = parpados(OJO, RO, 1.05, .10)
    borde = lambda p: np.abs(p[:, 1] - OJO[1] + .10 * RO)    # distancia a la raya del ojo cerrado
    def pl(p, n): N = len(p); return dict(largo=(.024 * rampa(borde(p), .004, .055)).astype(F), densidad=np.where((p[:, 2] > .19) & (borde(p) > .007), 1., 0.), flujo=np.tile(V(0, .5, -.5), (N, 1)) + np.stack([np.sign(p[:, 0]) * .7, np.zeros(N), np.zeros(N)], 1), alza=np.full(N, .25, F), cae=np.zeros(N, F), revuelto=np.ones(N, F), mechon=np.full(N, .15, F), ancho=np.full(N, .0034, F))
    ps = Masa('parpados', ((-.35, .59, .04), (.35, .94, .39)), .0085, lambda p, n: np.concatenate([mezcla(np.tile(color('#f7b81e'), (len(p), 1)), color('#6a3406'), rampa(borde(p), .0095, .0045) * .85), np.full((len(p), 1), .05), np.ones((len(p), 1))], 1), pl, blando=.002).mas('parpado', sup, .001, True).mas('bolsa', inf, .001, True); ps.pelos = 14000
    huesos = [('raiz', None, (0, 0, 0)), ('cuerpo', 'raiz', (0, .10, 0)), ('cabeza', 'cuerpo', (0, .55, -.02)), ('mandibula', 'cabeza', (0, .640, .265)), ('cola', 'cuerpo', (0, .38, -.28))]
    for n, p, c in [('parpado', 'cabeza', OJO), ('bolsa', 'cabeza', OJO), ('ala', 'cuerpo', (.335, .52, 0)), ('pata', 'raiz', (.135, .13, .01))]: huesos += [(n + s, p, (c[0] * q, c[1], c[2])) for s, q in (('_i', 1), ('_d', -1))]
    return dict(huesos=huesos, masas=[m, k, k2, fa, g, f, ps], ojos=dict(lados=[list(OJO), [-OJO[0], OJO[1], OJO[2]]], radio=RO, iris='#9a5216', iris2='#3a1808', pupila=.70, tam_iris=1.28, blanco='#fff8ea', sombra=.8), niveles=[(1, False), (3, True)], datos=dict(altura=1.2, boca=[0, 38], cara=dict(cierra=[-3, 0]), base=.52))
