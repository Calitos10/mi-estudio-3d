"""Lombriz: rosa, anillada, ojos saltones y boca de «yo no quería venir». Se esculpe recta, de pie, y se dobla por sus huesos. Diseño propio."""
import numpy as np
from escultor import *
ALTO, R, N = .80, .050, 9                                 # largo del cuerpo, grosor y tramos
OJO, RO = (.047, .872, .030), .046
ROSA, CLARO, FUERTE, SILLA = color('#ee8f97'), color('#ffc2bd'), color('#c85a6c'), color('#f7ab9f')

def anillo(y): return np.cos(2 * np.pi * y / .0365)
def boca(p): x = p[..., 0]; return L(np.stack([np.clip(np.abs(x) - .030, 0, 1), p[..., 1] - (.786 - 7. * x * x), np.maximum(.045 - p[..., 2], 0)], -1))   # línea caída por los lados
def cuerpo(p):
    y = p[..., 1]; g = R * (.62 + .38 * rampa(y, -.01, .16)) * (1 + .095 * anillo(y) * rampa(.80, y, 0) + .16 * rampa(y, .47, .50) * rampa(-y, -.62, -.59)); h = np.clip(y, .012, ALTO)
    return (np.sqrt(p[..., 0]**2 + p[..., 2]**2 + (y - h)**2) - g) * .82
def pinta(p, n):
    y = p[:, 1]; c = np.tile(ROSA, (len(p), 1)); c = mezcla(c, FUERTE, rampa(-anillo(y), .1, 1.) * (y < .76) * .85); c = mezcla(c, CLARO, rampa(n[:, 2], .0, .9) * .55); silla = rampa(y, .475, .495) * rampa(-y, -.615, -.595); c = mezcla(c, SILLA * (1 - .12 * rampa(-anillo(y), .3, 1))[:, None], silla * .8)
    c = mezcla(c, color('#ff7f8c'), np.exp(-((np.abs(p[:, 0]) - .050)**2 + (y - .806)**2) / .00022) * rampa(p[:, 2], .0, .04) * .7); c = mezcla(c, color('#6d1f33'), rampa(-boca(p), -.0085, -.0045)); c *= 1 + .05 * ruido(p, 22)[:, None]
    return np.concatenate([c, np.full((len(p), 1), .42)], 1)
def crear():
    m = Masa('piel', ((-.13, -.06, -.12), (.13, .95, .14)), .0036, pinta, blando=.045, brillo=.25)
    for i in range(N): a, b = i * ALTO / N, (i + 1) * ALTO / N; m.mas(f'b{i}', lambda p, a=a, b=b, i=i: np.maximum(cuerpo(p), np.maximum(a - p[..., 1] if i else -1e3, p[..., 1] - b if i < N - 1 else -1e3)), .002)
    m.mas('cabeza', lambda p: elip(p, (0, .815, .004), (.068, .066, .064)), .03).mas('cabeza', lambda q: elip(par(q), (OJO[0], .862, .012), (.044, .042, .040)), .02).menos(lambda q: boca(q) - .0042, .006).menos(lambda q: L(q - V(*OJO)) - RO, .006)
    sup, inf = parpados(OJO, RO, 1.05, .10); pal = lambda p, n: np.concatenate([np.tile(color('#e57f8b'), (len(p), 1)), np.full((len(p), 1), .4)], 1)
    ps = Masa('parpados', ((-.11, .81, -.03), (.11, .94, .09)), .0032, pal, blando=.001, brillo=.25).mas('parpado', sup, .0005, True).mas('bolsa', inf, .0005, True)
    huesos = [('raiz', None, (0, 0, 0))] + [(f'b{i}', f'b{i-1}' if i else 'raiz', (0, i * ALTO / N, 0)) for i in range(N)] + [('cabeza', f'b{N-1}', (0, .755, 0)), ('mandibula', 'cabeza', (0, .78, .03))]
    for n in ('parpado', 'bolsa'): huesos += [(n + s, 'cabeza', (OJO[0] * q, OJO[1], OJO[2])) for s, q in (('_i', 1), ('_d', -1))]
    return dict(huesos=huesos, masas=[m, ps], ojos=dict(lados=[list(OJO), [-OJO[0], OJO[1], OJO[2]]], radio=RO, iris='#5a3a1c', iris2='#24120a', pupila=.60, tam_iris=.62, blanco='#fffaf0', sombra=.9), niveles=[(1, False), (2.4, True)], datos=dict(altura=.93, boca=[0, 0]))
