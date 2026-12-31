"""León: melena enorme, hocico ancho, colmillos exagerados, cejas gruesas. Fiero de broma. Diseño propio."""
import numpy as np
from escultor import *
H, E = V(0, 1.47, .98), 1.42                              # centro y tamaño de la cabeza
def hl(p): return (p - H) / E
def en(f): return lambda p: f(hl(p)) * E                  # pieza escrita en medidas de cabeza
def aqui(*c): return tuple(float(x) for x in H + V(*c) * E)
OJO, RO = (.100, .088, .165), .066
BOCA = lambda q: elip(q, (0, -.142, .235), (.118, .036, .215))
TIERRA, CREMA, LOMO, OSCURO = color('#c98d45'), color('#f0dcb4'), color('#95602a'), color('#3a1a0c')
MEL1, MEL2, MEL3 = color('#a85a1e'), color('#6a2f12'), color('#2e140a')

def pinta_piel(p, n):
    q, x = hl(p), np.abs(p[:, 0]); c = np.tile(TIERRA, (len(p), 1)); c = mezcla(c, LOMO, rampa(n[:, 1], .1, .95) * rampa(p[:, 1], .85, 1.2) * (p[:, 2] < .7) * .75)
    c = mezcla(c, CREMA, rampa(-n[:, 1], .1, .9) * rampa(p[:, 1], .55, .8) * (p[:, 2] < .75) * .7); c = mezcla(c, CREMA, rampa(p[:, 1], .24, .03) * .45); c *= 1 + .10 * ruido(p, 7)[:, None]
    cab = p[:, 2] > .86; cab = cab & (p[:, 1] > 1.0); a = np.abs(q[:, 0])
    morro = rampa(q[:, 2], .24, .31) * rampa(q[:, 1], .03, -.03); menton = rampa(q[:, 1], -.13, -.19); c = mezcla(c, CREMA, cab * np.maximum(morro, menton) * .95)
    c = mezcla(c, CREMA, cab * .75 * np.exp(-((a - OJO[0])**2 / .0032 + (q[:, 1] - .02)**2 / .0009))); c = mezcla(c, LOMO, cab * .7 * rampa(q[:, 1], .16, .26)); c = mezcla(c, color('#c07a30'), cab * .7 * np.exp(-a**2 / .0014) * rampa(q[:, 1], .02, .10))
    for i, (bx, by) in enumerate([(.075, -.045), (.10, -.062), (.085, -.082), (.115, -.09), (.062, -.070)]): c = mezcla(c, OSCURO, cab * .8 * np.exp(-((a - bx)**2 + (q[:, 1] - by)**2) / .00003) * (q[:, 2] > .28))
    ojo = L(np.stack([a, q[:, 1], q[:, 2]], 1) - V(*OJO)); c = mezcla(c, OSCURO, cab * rampa(ojo, RO * 1.36, RO * 1.14)); surco = np.exp(-a**2 / .000022) * rampa(q[:, 1], .0, -.02) * (q[:, 2] > .36); c = mezcla(c, OSCURO, cab * surco * .9)
    dentro = cab & (np.abs(BOCA(q)) < .013); c = np.where(dentro[:, None], color('#7a1a1c'), c); labio = cab & (np.abs(BOCA(q)) < .020) & ~dentro; c = np.where(labio[:, None], OSCURO, c)
    oreja = elip(np.stack([a, q[:, 1], q[:, 2]], 1), (.235, .245, -.015), (.062, .072, .03), (0, 25, -28)) < .012; c = np.where((oreja & cab & (n[:, 2] > .2))[:, None], color('#e2a98a'), c)
    cj = cab & (np.abs(q[:, 1] - .178 + .12 * (a - .1)) < .026) & (a > .025) & (a < .185) & (n[:, 2] > .15); c = np.where(cj[:, None], color('#5a2a10'), c); borla = L((p - V(0, .80, -1.90)) / V(1, 1, 1)) < .16; c = np.where(borla[:, None], MEL2, c); alm = (p[:, 1] < .012); c = np.where(alm[:, None], OSCURO, c)
    return np.concatenate([c, np.where(dentro, .16, np.where(labio, .2, .05))[:, None]], 1)
def pelo_piel(p, n):
    q, x = hl(p), np.abs(p[:, 0]); N = len(p); a = np.abs(q[:, 0]); cab = (p[:, 2] > .86) & (p[:, 1] > 1.0); u = lambda k: np.full(N, k, F)
    fl = np.tile(V(0, -.35, -1), (N, 1)); pata = p[:, 1] < .8; fl = np.where(pata[:, None], V(0, -1, -.18), fl); largo = np.where(pata, .026, .034); largo = np.where((n[:, 1] < -.5) & (p[:, 1] > .6), .055, largo); largo = np.where(p[:, 1] < .10, .014, largo)
    codo = (np.abs(p[:, 1] - .70) < .10) & (n[:, 2] < -.4) & (p[:, 2] > .1) & (p[:, 2] < .5); largo = np.where(codo, .085, largo); borla = p[:, 2] < -1.78; largo = np.where(borla, .17, largo); fl = np.where(borla[:, None], V(0, .15, -1), fl)
    cf = np.stack([np.sign(q[:, 0]) * (.35 + a * 2.2), q[:, 1] * 2.2 + .25, u(-.75)], 1); fl = np.where(cab[:, None], cf, fl); lc = .016 + .022 * rampa(a, .10, .22) + .03 * rampa(q[:, 1], .17, .26); lc = np.where((q[:, 2] > .26) & (q[:, 1] < .04), .011, lc)
    ceja = (np.abs(q[:, 1] - .178 + .12 * (a - .1)) < .027) & (a > .025) & (a < .185) & (n[:, 2] > .15); lc = np.where(ceja, .062, lc); barba = (q[:, 1] < -.22) & (q[:, 2] > .16); lc = np.where(barba, .10, lc); fl = np.where((cab & barba)[:, None], V(0, -1, -.1), fl); largo = np.where(cab, lc * 1.2, largo)
    ojo = L(np.stack([a, q[:, 1], q[:, 2]], 1) - V(*OJO)); fuera = cab & ((ojo < RO * 1.20) | (np.abs(BOCA(q)) < .017) | ((q[:, 2] > .37) & (a < .055) & (q[:, 1] > -.03) & (q[:, 1] < .07))); largo = np.where(fuera | (p[:, 1] < .012), 0, largo)
    return dict(largo=largo, densidad=np.where(cab, 3.2, np.where(borla, 5, 1.)), flujo=unidad(fl), alza=np.where(cab & ceja, .5, np.where(cab, .30, np.where(borla, .45, .24))), cae=np.where(borla, .1, .06), revuelto=u(1.), mechon=np.where(ceja & cab, .1, np.where(borla | (barba & cab), .55, .22)), ancho=np.where(cab, .0024, np.where(largo > .06, .0042, .0034)))

def pinta_melena(p, n):
    q = hl(p); r = np.sqrt(q[:, 0]**2 + (q[:, 1] - .02)**2); t = rampa(p[:, 2], .95, .45); c = mezcla(np.tile(MEL1, (len(p), 1)), MEL2, np.clip(t * 1.1 + .25 * ruido(p, 5, 3), 0, 1)); c = mezcla(c, MEL3, rampa(p[:, 1], 1.15, .75) * .75); c = mezcla(c, color('#cf9244'), rampa(p[:, 2], .97, 1.08) * .75)
    return np.concatenate([c, np.full((len(p), 1), .05), np.ones((len(p), 1))], 1)
def pelo_melena(p, n):
    q, N = hl(p), len(p); a = np.abs(q[:, 0]); rad = np.stack([q[:, 0], q[:, 1] - .02, np.zeros(N)], 1); rad = unidad(rad + 1e-5); arriba = rampa(q[:, 1], .10, .30) * rampa(a, .22, .05)
    fl = rad * 1.0 + V(0, -.38, -.62); fl = fl + V(0, .75, .30) * arriba[:, None]; atras = rampa(p[:, 2], .72, .45); fl = mezcla(fl, V(0, -.75, -1) + rad * .35, atras); pecho = rampa(p[:, 1], 1.2, .95); fl = mezcla(fl, V(0, -1, .10) + rad * .25, pecho)
    largo = .37 + .08 * ruido(p, 4, 5); largo = largo * (1 - .40 * rampa(p[:, 2], 1.0, 1.10)); oreja = np.exp(-((a - .225)**2 + (q[:, 1] - .24)**2) / .008) * (q[:, 2] > -.16); largo = largo * (1 - .62 * oreja)
    return dict(largo=np.maximum(largo, .06), densidad=np.where(p[:, 2] > .7, 1.5, 1.), flujo=unidad(fl), alza=np.full(N, .40, F) + .12 * arriba, cae=.16 + .10 * atras, revuelto=np.full(N, 1.2, F), mechon=np.full(N, .72, F), ancho=np.full(N, .0052, F))

def dedos(cx, cz, k=1):
    fs = [(-.082, -.012, -9), (-.029, .018, -3), (.029, .018, 3), (.082, -.012, 9)]
    return [(lambda q, x=x, z=z, g=g: elip(q, (cx + x * k, .050 * k, cz + z), (.036 * k, .050 * k, .070 * k), (0, g, 0))) for x, z, g in fs]
def crear():
    piel = Masa('piel', ((-.62, -.02, -2.08), (.62, 2.08, 1.72)), .0085, pinta_piel, pelo_piel, blando=.028); piel.pelos, piel.pelo_mechones = 105000, 5200
    piel.mas('pecho', lambda p: elip(p, (0, 1.03, .30), (.31, .36, .47))).mas('lomo', lambda p: elip(p, (0, 1.05, -.18), (.225, .245, .46)), .12).mas('cadera', lambda p: elip(p, (0, 1.06, -.60), (.235, .275, .31)), .10)
    piel.mas('pecho', lambda q: elip(par(q), (.185, 1.13, .47), (.125, .30, .20), (12, 0, 0)), .06).mas('cuello', lambda p: cap(p, (0, 1.15, .52), (0, 1.42, .86), .26, .24), .10)
    piel.mas('hombro', lambda q: une(cap(q, (.215, .98, .47), (.255, .665, .36), .172, .118), elip(q, (.268, .80, .36), (.080, .14, .095)), .05), .07, True).mas('codo', lambda q: une(cap(q, (.255, .665, .36), (.25, .25, .47), .116, .092), elip(q, (.266, .56, .40), (.084, .14, .092)), .04), .04, True)
    piel.mas('pata', lambda q: une(cap(q, (.25, .25, .47), (.25, .12, .53), .094, .108), elip(q, (.25, .085, .60), (.150, .092, .165)), .05), .04, True)
    for f in dedos(.25, .735, 1.25): piel.mas('pata', f, .012, True)
    piel.mas('muslo', lambda q: une(elip(q, (.185, .93, -.58), (.135, .255, .235), (-14, 0, 0)), cap(q, (.20, .95, -.58), (.255, .655, -.40), .175, .108), .06), .07, True).mas('rodilla', lambda q: une(cap(q, (.255, .655, -.40), (.24, .37, -.83), .118, .072), elip(q, (.25, .56, -.56), (.082, .11, .13), (35, 0, 0)), .05), .04, True)
    piel.mas('corvejon', lambda q: cap(q, (.24, .37, -.83), (.24, .11, -.72), .074, .082), .03, True).mas('pie', lambda q: elip(q, (.24, .078, -.61), (.132, .086, .165)), .04, True)
    for f in dedos(.24, -.485, 1.12): piel.mas('pie', f, .012, True)
    cola = [(0, 1.16, -.84), (0, 1.12, -1.10), (0, .92, -1.36), (0, .74, -1.62), (0, .76, -1.86)]
    for i, h in enumerate(['cola1', 'cola2', 'cola3', 'cola4']): piel.mas(h, lambda p, i=i: cap(p, cola[i], cola[i + 1], .046 - i * .005, .041 - i * .005), .03)
    piel.mas('cola4', lambda p: elip(p, (0, .77, -1.90), (.048, .050, .085)), .03)
    # Cabeza: cráneo, cejas, pómulos, puente, belfos y mandíbula. La boca se esculpe entreabierta.
    c = lambda h, f, k, d=False: piel.mas(h, en(f), k * E, d)
    c('cabeza', lambda q: elip(q, (0, .055, -.02), (.222, .205, .215)), .05); c('ceja', lambda q: cap(q, (.035, .150, .172), (.170, .168, .105), .040, .034), .035, True); c('cabeza', lambda q: elip(par(q), (.150, -.030, .085), (.098, .092, .105)), .06)
    c('cabeza', lambda q: cap(q, (0, .085, .14), (0, .020, .335), .078, .066, (1.12, .9, 1)), .05); c('belfo', lambda q: elip(q, (.070, -.052, .325), (.088, .076, .098), (0, 14, 0)), .028, True); c('belfo', lambda q: elip(q, (.124, -.082, .205), (.052, .058, .115), (0, 14, 0)), .04, True)
    c('mandibula', lambda q: elip(q, (0, -.205, .215), (.112, .048, .175)), .022); c('mandibula', lambda q: elip(q, (0, -.212, .335), (.066, .056, .052)), .03); c('mandibula', lambda q: cap(par(q), (.135, -.11, .02), (.088, -.195, .16), .045, .042), .04)
    c('oreja', lambda q: elip(q, (.228, .238, -.045), (.082, .094, .036), (0, 25, -28)), .02, True)
    piel.menos(en(lambda q: elip(q, (.235, .245, -.012), (.058, .068, .030), (0, 25, -28))), .015).menos(en(lambda q: L(q - V(*OJO)) - RO * 1.02), .012).menos(en(BOCA), .012)
    mel = Masa('melena', ((-.72, .5, -.05), (.72, 2.15, 1.35)), .014, pinta_melena, pelo_melena, blando=.09); mel.pelos, mel.pelo_mechones, mel.dentro_de = 95000, 1500, piel
    mel.mas('cabeza', en(lambda q: elip(q, (0, .030, -.105), (.282, .275, .130))), .05).mas('cuello', lambda p: elip(p, (0, 1.36, .60), (.39, .43, .34)), .12).mas('pecho', lambda p: elip(p, (0, 1.05, .60), (.29, .32, .26)), .12)
    fija = lambda h, g, b: (lambda p, n: np.concatenate([np.tile(color(h), (len(p), 1)), np.full((len(p), 1), b)], 1))
    caja = lambda a, b: (tuple(H + V(*a) * E), tuple(H + V(*b) * E))
    d = Masa('dientes', caja((-.13, -.30, .10), (.13, -.03, .47)), .0055, fija('#fff3d8', 0, .7), blando=.004, brillo=.7, cerca=True)
    for f in [lambda q: curva(q, [(.056, -.095, .372), (.060, -.165, .392), (.056, -.235, .380)], (.021, .015, .003), .004), *[(lambda q, x=x: elip(q, (x, -.126, .405 - x * .25), (.0125, .024, .010))) for x in (.012, .036)], *[(lambda q, z=z, l=l: cap(q, (.102, -.11, z), (.102, -.11 - l, z), .015, .004)) for z, l in ((.31, .060), (.265, .045), (.22, .038))]]: d.mas('cabeza', en(lambda q, f=f: f(par(q))), .001)
    for f in [lambda q: curva(q, [(.076, -.200, .335), (.082, -.145, .358), (.080, -.088, .352)], (.017, .013, .003), .004), *[(lambda q, x=x: elip(q, (x, -.172, .366 - x * .2), (.012, .021, .009))) for x in (.012, .036)], *[(lambda q, z=z: cap(q, (.092, -.19, z), (.094, -.148, z), .014, .004)) for z in (.285, .24)]]: d.mas('mandibula', en(lambda q, f=f: f(par(q))), .001)
    g = Masa('lengua', caja((-.1, -.23, .02), (.1, -.10, .42)), .008, fija('#d8566a', 0, .5), blando=.01, brillo=.5, cerca=True).mas('mandibula', en(lambda q: elip(q, (0, -.176, .22), (.066, .021, .145)))).menos(en(lambda q: cap(q, (0, -.152, .10), (0, -.152, .37), .006, .006)), .012)
    na = Masa('nariz', caja((-.09, -.06, .32), (.09, .09, .47)), .0055, fija('#4a1d18', 0, .62), blando=.01, brillo=.62).mas('cabeza', en(lambda q: elip(q, (0, .032, .392), (.066, .036, .034)))).mas('cabeza', en(lambda q: cap(q, (0, .02, .40), (0, -.022, .402), .026, .010)), .02).menos(en(lambda q: elip(par(q), (.034, .018, .425), (.015, .011, .02), (0, 25, 20))), .008)
    u = Masa('garras', ((-.42, -.01, -.50), (.42, .10, .86)), .006, fija('#33231a', 0, .6), blando=.004, brillo=.6, cerca=True)
    for h, cx, z in (('pata', .25, .812), ('pie', .24, -.418)):
        for x, k in ((-.100, -.012), (-.035, .018), (.035, .018), (.100, -.012)): u.mas(h, lambda q, x=x, k=k, cx=cx, z=z: cap(q, (cx + x, .050, z + k), (cx + x, .016, z + k + .042), .013, .003), .001, True)
    c0 = aqui(*OJO); sup, inf = parpados(c0, RO * E); pp = lambda p, n: np.concatenate([np.tile(color('#a8763a'), (len(p), 1)), np.full((len(p), 1), .1)], 1)
    def pelo_p(p, n):
        N = len(p); return dict(largo=np.where(np.abs(p[:, 1] - c0[1] + .12 * RO * E) < .012, .010, .020), densidad=np.where(p[:, 2] > c0[2] - .02, 1., 0.), flujo=np.tile(V(0, .4, -.6), (N, 1)) + np.stack([np.sign(p[:, 0]) * .6, np.zeros(N), np.zeros(N)], 1), alza=np.full(N, .25, F), cae=np.zeros(N, F), revuelto=np.ones(N, F), mechon=np.full(N, .15, F), ancho=np.full(N, .0030, F))
    ps = Masa('parpados', caja((-.19, -.01, .06), (.19, .19, .27)), .007, pp, pelo_p, blando=.002, brillo=.1); ps.pelos = 9000; ps.mas('parpado', sup, .001, True).mas('bolsa', inf, .001, True)
    d.hasta, d.tope = 2, 1.9                               # los leones de media distancia también enseñan los dientes
    def pinta_ojo(p, n): m = unidad(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - V(*c0)); a = m @ unidad(V(0, 0, 1)[None])[0]; c = np.tile(color('#fbf1da'), (len(p), 1)); c = np.where((a > .82)[:, None], color('#d08a18'), c); return np.concatenate([np.where((a > .966)[:, None], V(.01, .006, .004), c), np.full((len(p), 1), .35)], 1)
    lej = Masa('ojos-lejos', caja((-.19, -.01, .06), (.19, .19, .27)), .0065, pinta_ojo, blando=.002, brillo=.35).mas('cabeza', lambda p: L(par(p) - V(*c0)) - RO * E); lej.desde, lej.tope = 1, 2.6
    huesos = [('raiz', None, (0, 0, 0)), ('cadera', 'raiz', (0, 1.06, -.50)), ('lomo', 'raiz', (0, 1.06, -.10)), ('pecho', 'lomo', (0, 1.06, .20)), ('cuello', 'pecho', (0, 1.18, .55)), ('cabeza', 'cuello', (0, 1.42, .84)), ('mandibula', 'cabeza', aqui(0, -.10, .03))]
    def dos(n, p, c): return [(n + s, p if p in ('cabeza', 'pecho', 'cadera') else p + s, (c[0] * k, c[1], c[2])) for s, k in (('_i', 1), ('_d', -1))]
    for x in [('ceja', 'cabeza', aqui(.10, .155, .13)), ('belfo', 'cabeza', aqui(.09, -.02, .28)), ('oreja', 'cabeza', aqui(.18, .16, -.04)), ('parpado', 'cabeza', c0), ('bolsa', 'cabeza', c0), ('hombro', 'pecho', (.215, 1.0, .48)), ('codo', 'hombro', (.255, .665, .36)), ('pata', 'codo', (.25, .25, .47)), ('muslo', 'cadera', (.20, 1.0, -.60)), ('rodilla', 'muslo', (.255, .655, -.40)), ('corvejon', 'rodilla', (.24, .37, -.83)), ('pie', 'corvejon', (.24, .11, -.72))]: huesos += dos(*x)
    for i in range(4): huesos.append((f'cola{i + 1}', 'cadera' if not i else f'cola{i}', cola[i]))
    return dict(huesos=huesos, masas=[piel, mel, d, g, na, u, ps, lej], ojos=dict(lados=[[c0[0], c0[1], c0[2]], [-c0[0], c0[1], c0[2]]], radio=RO * E, iris='#e8a21c', iris2='#7a3a08', pupila=.36, tam_iris=.60, blanco='#fbf1da'), niveles=[(1, False), (3.4, True), (8, True), (17, True)], datos=dict(altura=1.95, boca=[-14, 30]))
