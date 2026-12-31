"""El pollito especial: cara de pollito sobre un cuerpo de forzudo, morado, cejas de héroe y patitas de siempre. Diseño propio."""
import numpy as np
from escultor import *
import pollito as P
SUBE = .60                                                # lo que sube la cabeza respecto al pollito normal
MOR, CLA, OSC = color('#8b45d6'), color('#cfa6f5'), color('#4a1c86')

def pinta(p, n):
    q = p - V(0, SUBE, 0); c = P.pinta(q, n)[:, :3]; a = np.abs(p[:, 0]); cab = p[:, 1] > 1.10; lum = (c @ V(.3, .55, .15))[:, None]; c = MOR * (lum / .52); c = mezcla(c, CLA, np.exp(-((a - .16)**2 / .010 + (q[:, 1] - .585)**2 / .0022)) * rampa(q[:, 2], .15, .3) * .5)
    c = mezcla(c, CLA, (~cab) * rampa(n[:, 2], .25, .9) * np.exp(-(a / .30)**4) * rampa(p[:, 1], .36, .46) * .60); surco = P0(p); c = mezcla(c, OSC, (~cab) * rampa(-surco, -.035, .0) * .75); c = mezcla(c, OSC, rampa(q[:, 1], .99, 1.08) * .8)
    ojo = L(np.stack([a, q[:, 1], q[:, 2]], 1) - V(*P.OJO)); c = mezcla(c, color('#2b0f4a'), rampa(ojo, P.RO * 1.16, P.RO * 1.04) * .95); return np.concatenate([np.clip(c, 0, 1), np.full((len(p), 1), .05), np.ones((len(p), 1))], 1)
def P0(p):                                                # surcos entre músculos: pecho, abdomen
    a, y = np.abs(p[..., 0]), p[..., 1]; f = p[..., 2] > .08; d = np.minimum(np.where((y > .42) & (y < 1.02), a, 1), np.min([np.where(a < .15, np.abs(y - h), 1) for h in (.50, .60, .70)], 0)); d = np.minimum(d, np.where(a < .36, np.abs(y - (.795 + .55 * (a - .17)**2)), 1)); return np.where(f, d, 1)
def pelo(p, n):
    q = p - V(0, SUBE, 0); r = P.pelo(q, n); N, a = len(p), np.abs(p[:, 0]); cab = p[:, 1] > 1.10; fl = unidad(np.stack([p[:, 0] * .5, np.full(N, -1.), p[:, 2] * .3], 1)); ojo = L(np.stack([a, q[:, 1], q[:, 2]], 1) - V(*P.OJO)); cresta = np.exp(-(p[:, 0]**2 / .010 + (q[:, 2] + .03)**2 / .030)) * (q[:, 1] > .98)
    largo = np.where(cab, r['largo'] + .13 * cresta, .030); largo = np.where(a > .50, .034 + .02 * (p[:, 1] < .46), largo); r.update(largo=largo, flujo=np.where(cab[:, None], unidad(r['flujo'] + V(0, 3, -.8) * cresta[:, None]), fl), alza=np.where(cab, .46, .26), mechon=np.where(cresta > .3, .75, np.where(cab, .26, .12)), densidad=np.where(cab, 1.2, 1.)); return r
def crear():
    m = Masa('plumon', ((-.98, .06, -.56), (.98, 1.84, .56)), .0095, pinta, pelo, blando=.045); m.pelos, m.pelo_mechones = 165000, 9000
    m.mas('cuerpo', lambda p: elip(p, (0, .90, -.02), (.42, .24, .26))).mas('cuerpo', lambda p: elip(p, (0, .55, .0), (.235, .27, .20)), .10).mas('cuerpo', lambda p: elip(p, (0, .34, .0), (.26, .15, .21)), .06).mas('cuerpo', lambda p: elip(p, (0, 1.10, -.04), (.30, .12, .20)), .08)
    m.mas('cuerpo', lambda q: elip(par(q), (.185, .905, .165), (.195, .125, .125), (0, 12, 8)), .025)
    for y in (.455, .550, .645, .738): m.mas('cuerpo', lambda q, y=y: elip(par(q), (.072, y, .175), (.074, .049, .050)), .012)
    m.mas('cabeza', lambda p: elip(p, (0, .775 + SUBE, .0), (.375, .32, .335)), .07).mas('cabeza', lambda q: elip(par(q), (.205, .635 + SUBE, .115), (.150, .125, .17)), .07)
    m.mas('ala', lambda q: elip(q, (.525, .955, -.01), (.185, .175, .185)), .045, True).mas('ala', lambda q: une(cap(q, (.60, .86, .0), (.68, .60, .02), .125, .100), elip(q, (.655, .735, .075), (.110, .145, .100), (0, 0, 14)), .03), .035, True)
    m.mas('codo', lambda q: une(cap(q, (.68, .58, .02), (.655, .36, .13), .112, .080), elip(q, (.715, .50, .06), (.085, .125, .095)), .03), .03, True).mas('codo', lambda q: elip(q, (.645, .285, .165), (.085, .080, .095)), .03, True)
    for x, z in ((.605, .235), (.650, .255), (.695, .235)): m.mas('codo', lambda q, x=x, z=z: elip(q, (x, .245, z), (.030, .060, .045), (-18, 0, 0)), .014, True)
    m.mas('pata', lambda q: une(cap(q, (.150, .33, .0), (.175, .19, .02), .135, .085), elip(q, (.17, .27, .06), (.10, .11, .09)), .04), .05, True).menos(lambda q: L(q - V(P.OJO[0], P.OJO[1] + SUBE, P.OJO[2])) - P.RO, .015)
    b = P.crear(); por = {x.nombre + str(i): x for i, x in enumerate(b['masas'])}; pico, pico2, fa, g, patas, ps = [por[k] for k in ('pico1', 'pico2', 'garganta3', 'lengua4', 'patas5', 'parpados6')]
    ps = mover(ps, (0, SUBE, 0)); tam = ps.pinta; ps.pinta = lambda p, n: np.concatenate([np.tile(color('#7a37c4'), (len(p), 1)), tam(p, n)[:, 3:]], 1); patas = mover(patas, (.04, 0, .02)); patas.partes = [(h, (lambda q, f=f: f(q)), k, d) for h, f, k, d in patas.partes]
    cj = Masa('cejas', ((-.36, .90 + SUBE, .10), (.36, 1.06 + SUBE, .42)), .008, lambda p, n: np.concatenate([np.tile(color('#1f0a38'), (len(p), 1)), np.full((len(p), 1), .05), np.zeros((len(p), 1))], 1), lambda p, n: dict(largo=np.full(len(p), .055, F), densidad=np.ones(len(p), F), flujo=np.stack([np.sign(p[:, 0]) * 1., np.full(len(p), .35), np.zeros(len(p))], 1).astype(F), alza=np.full(len(p), .4, F), cae=np.zeros(len(p), F), revuelto=np.ones(len(p), F), mechon=np.full(len(p), .3, F), ancho=np.full(len(p), .0040, F)), blando=.01); cj.pelos, cj.pelo_mechones = 9000, 260
    cj.mas('ceja', lambda q: curva(q, [(.055, .925 + SUBE, .338), (.155, .945 + SUBE, .322), (.270, .925 + SUBE, .245)], (.026, .034, .018), .02), .01, True)
    huesos = [('raiz', None, (0, 0, 0)), ('cuerpo', 'raiz', (0, .30, 0)), ('cabeza', 'cuerpo', (0, .55 + SUBE, -.02)), ('mandibula', 'cabeza', (0, .640 + SUBE, .265))]
    for n, p, c in [('parpado', 'cabeza', P.OJO), ('bolsa', 'cabeza', P.OJO)]: huesos += [(n + s, p, (c[0] * q, c[1] + SUBE, c[2])) for s, q in (('_i', 1), ('_d', -1))]
    for n, p, c in [('ceja', 'cabeza', (.155, .94 + SUBE, .32)), ('ala', 'cuerpo', (.50, .97, 0)), ('codo', 'ala', (.68, .59, .02)), ('pata', 'raiz', (.17, .28, .01))]: huesos += [(n + s, p + (s if p == 'ala' else ''), (c[0] * q, c[1], c[2])) for s, q in (('_i', 1), ('_d', -1))]
    o = dict(b['ojos'], lados=[[s * P.OJO[0], P.OJO[1] + SUBE, P.OJO[2]] for s in (1, -1)], iris='#ffb02e', iris2='#7a3408', pupila=.55); return dict(huesos=huesos, masas=[m] + [mover(x, (0, SUBE, 0)) for x in (pico, pico2, fa, g)] + [patas, ps, cj], ojos=o, niveles=[(1, False), (3, True)], datos=dict(altura=1.85, boca=[0, 52], base=.2, cara=dict(ceja=1.3)))
