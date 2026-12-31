"""Personajes estilizados hechos por código. Diseño propio.
Uso: python personaje.py <nora|tomas|amparo|leo|vega|oscar> <gesto> [--paso cm] salida.png     (hoja de diseño)
     python personaje.py <nora|tomas|amparo|leo|vega|oscar> exportar [--paso cm] carpeta        (modelo animable para el motor; el bueno, con --paso .08)
Centímetros. Origen: centro de la cabeza. X derecha, Y arriba, Z hacia delante."""
import sys, math
import numpy as np
from skimage.measure import marching_cubes
import bpy
from mathutils import Vector
QUIEN, GESTO, SAL = sys.argv[1], sys.argv[2], sys.argv[-1]
PASO = float(sys.argv[sys.argv.index('--paso') + 1]) if '--paso' in sys.argv else .16
rnd = np.random.default_rng(5)

# ---- Formas ----
def L(p): return np.sqrt((p**2).sum(-1))
def V(*a): return np.array(a, float)
def cap(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; h = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1)
    return L(p - a - h[..., None] * ab) - (ra + (rb - ra) * h)
def elip(p, c, r):
    q = p - np.array(c, float); r = np.array(r, float); k0 = L(q / r); return k0 * (k0 - 1) / np.maximum(L(q / r**2), 1e-6)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def quita(a, b, k): return -une(-a, b, k)
def curva(p, pts, r, k=.25):
    d = None
    for i in range(len(pts) - 1): x = cap(p, pts[i], pts[i + 1], r[i], r[i + 1]); d = x if d is None else une(d, x, k)
    return d
def rampa(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def par(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q      # simetría

# ---- Datos de cada personaje ----
P = {
 'nora': dict(piel=(.50, .225, .125), rubor=(.60, .15, .09), labio=(.42, .085, .065), iris=(.10, .22, .10), pelo=(.032, .013, .009), ropa=(.62, .27, .035), ropa2=(.70, .62, .50),
   ancho=6.9, menton=(0, -6.6, 3.3, 2.15), mandibula=(4.9, 5.3, 5.6), pomulo=2.35, nariz=(.46, .86, 8.35), ala=.52, cuello=2.75, hombro=10.4, ojo=1.95, ceja=.27, labios=.60),
 'tomas': dict(piel=(.62, .33, .22), rubor=(.66, .19, .13), labio=(.46, .17, .13), iris=(.10, .20, .34), pelo=(.30, .29, .28), ropa=(.055, .13, .15), ropa2=(.36, .07, .055),
   ancho=7.7, menton=(0, -7.2, 3.2, 3.3), mandibula=(6.3, 6.1, 6.1), pomulo=2.9, nariz=(.85, 1.62, 9.4), ala=.98, cuello=4.3, hombro=16.8, ojo=1.72, ceja=.52, labios=.5),
 'amparo': dict(piel=(.60, .345, .245), rubor=(.62, .22, .16), labio=(.44, .15, .125), iris=(.20, .25, .26), pelo=(.70, .68, .64), ropa=(.040, .034, .060), ropa2=(.62, .55, .47),
   ancho=6.8, menton=(0, -6.5, 3.5, 2.35), mandibula=(5.4, 5.6, 5.7), pomulo=2.55, nariz=(.56, 1.12, 8.75), ala=.70, cuello=2.7, hombro=10.6, ojo=1.70, ceja=.20, labios=.40,
   peinado='mono', chaqueta=True, arrugas=.17, pestana=(.10, .07, .06), an=.86, alto=143, estira=.94, grueso=1.17, cadera=78, rodilla=42, pantalon=(.042, .034, .046), zapato=(.03, .025, .028), falda=(.075, .045, .070), parpado=.33),
 'leo': dict(piel=(.64, .37, .265), rubor=(.66, .23, .17), labio=(.47, .175, .14), iris=(.115, .055, .025), pelo=(.020, .014, .012), ropa=(.66, .61, .51), ropa2=(.7, .7, .7),
   ancho=6.65, menton=(0, -7.5, 3.5, 2.35), mandibula=(5.1, 6.0, 5.7), pomulo=2.45, nariz=(.52, .98, 8.75), ala=.60, cuello=2.85, hombro=11.1, ojo=1.86, ceja=.36, labios=.46,
   peinado='flequillo', escote=True, an=.86, alto=167, estira=1.12, grueso=1.06, cadera=89, rodilla=47.5, brazos=(28.5, 25), mano=1.05, dedo=1.04, pantalon=(.050, .052, .060), zapato=(.30, .28, .25), parpado=.20),
 # Familia cómica: ojos grandes, cabeza grande y cara elástica (deformaciones de más en animable.py)
 'vega': dict(piel=(.66, .37, .265), rubor=(.80, .20, .17), labio=(.40, .022, .040), iris=(.17, .075, .022), pelo=(.010, .009, .014), ropa=(.022, .085, .36), ropa2=(.80, .74, .64),
   ancho=7.0, menton=(0, -6.7, 3.6, 1.7), mandibula=(5.35, 5.0, 5.6), pomulo=2.95, nariz=(.36, .68, 8.4), ala=.36, cuello=2.2, hombro=10.4, ojo=2.75, ojo_en=(3.3, .75, 4.55), ceja=.30, labios=.60, arriba=.90, abajo=-.66, ceja_y=1.35, boca=(2.05, -4.45), nariz_y=-1.65,
   peinado='melena', chaqueta=True, traje='sastre', elastico=True, cabezon=1.66, pestana=(.006, .005, .007), alto=134, estira=.86, grueso=1.04, cadera=73, rodilla=39.5, brazos=(22.5, 20), mano=1.08, pantalon=(.018, .066, .28), zapato=(.16, .008, .016), parpado=.14, reposo=dict(sonrisa=.28, mofletes=.12)),
 'oscar': dict(piel=(.70, .40, .29), rubor=(.78, .23, .16), labio=(.50, .20, .165), iris=(.055, .22, .12), pelo=(.24, .070, .018), ropa=(.050, .205, .085), ropa2=(.75, .70, .60),
   ancho=6.35, menton=(0, -8.6, 3.5, 2.1), mandibula=(4.6, 6.6, 5.5), pomulo=2.2, nariz=(.62, 1.22, 9.7), ala=.74, cuello=2.3, hombro=10.6, ojo=2.6, ojo_en=(3.05, 1.0, 4.65), ceja=.44, labios=.44, arriba=.84, abajo=-.60, ceja_y=1.25, boca=(2.5, -5.0), nariz_y=-2.15, orejas=1.32,
   peinado='mopa', chaqueta=True, traje='mono', elastico=True, cabezon=1.52, ojeras=(.33, .11, .20), sombra=(.40, .24, .17), alto=165, estira=1.08, grueso=.96, cadera=91, rodilla=49, brazos=(29, 26), mano=1.22, dedo=1.02, pantalon=(.046, .19, .080), zapato=(.20, .085, .03), bajo=8.5, parpado=.30),
}[QUIEN]
FINO = QUIEN != 'tomas'                                    # familia de proporciones: la de Nora (fina) o la de Tomás (ancha)
PEINADO, CHAQUETA = P.get('peinado', 'rizos' if FINO else 'calva'), P.get('chaqueta', not FINO)
G = {'neutro': dict(abre=0, parpado=.44, ceja=.05, frunce=0, comisura=.30, mira=(0, 0)),
     'miedo': dict(abre=.55, parpado=.06, ceja=.75, frunce=.75, comisura=-.3, mira=(-.12, .02)),
     'habla': dict(abre=.55, parpado=.28, ceja=.25, frunce=.1, comisura=.1, mira=(0, 0)),
     # Postura de fabricación: labios separados y ojos abiertos; el motor los cierra deformando la malla.
     'exportar': dict(abre=.30, mand=0, parpado=.20, ceja=0, frunce=0, comisura=0, mira=(0, 0)),
     'enfado': dict(abre=.12, parpado=.5, ceja=-.55, frunce=-.8, comisura=-.35, mira=(0, 0))}[GESTO]
G.setdefault('mand', G['abre'])
OX, OY, OZ = P.get('ojo_en', (3.15, .9, 5.35 if FINO else 5.5)); OR = P['ojo']; AR0, AB0, CEY = P.get('arriba', .72), P.get('abajo', -.50), P.get('ceja_y', 0); ELAS = P.get('elastico', False); TRAJE = P.get('traje')

def craneo(p):
    q = par(p); q[..., 0] = np.sqrt(q[..., 0]**2 + .5) - .35 * np.exp(-q[..., 0]); m = P['menton']; a = 1.9 * G['mand']
    d = une(elip(p, (0, 2.6, -1.2), (P['ancho'], 8.3, 8.4)), elip(p, (0, -3.4 - a * .35, 1.0), P['mandibula']), 3.2)
    d = une(d, L(p - V(m[0], m[1] - a, m[2] - .25 * a)) - m[3], 2.6)
    d = une(d, L(q - (V(3.75, -1.7, 3.95) if FINO else V(4.0, -2.2, 3.9))) - P['pomulo'], 2.6)
    d = quita(d, elip(q, (OX + .1, OY + .2, 8.4), (OR * 1.2, OR * .95, 1.5)) if ELAS else elip(q, (3.3, 1.1, 8.3), (2.5, 1.9, 1.35 if FINO else 1.6)), 1.6)                       # cuencas
    d = une(d, cap(q, (1.2, 3.0 + CEY, 6.75), (4.6, 3.1 + CEY, 5.2), .75, .6), 1.5)                   # arco de las cejas
    return d
def superficie(x, y, f=None, ext=0):
    z = np.linspace(13, 0, 1301); v = (f or craneo)(np.stack([np.full_like(z, x), np.full_like(z, y), z], -1)); i = np.argmax(v < ext); return z[i]
def sobre(x, y, d=0): return V(x, y, superficie(x, y) + d)
ANB, BY = P.get('boca', (2.25, -4.05) if FINO else (2.35, -4.45))      # media anchura y altura de la boca
def linea_boca(s, n=9):
    """s=+1 labio superior, -1 inferior."""
    r = []
    for t in np.linspace(-1, 1, n):
        x = t * ANB * (1 - .10 * G['abre']); y = BY + G['comisura'] * t * t * 1.2 + (s * (.24 + G['abre'] * (.55 if s > 0 else 2.0))) * (1 - t * t)**.6
        if s > 0: y += .16 * math.exp(-((abs(t) - .28) / .2)**2) - .05 * math.exp(-(t / .12)**2)
        r.append(sobre(x, y, -.20 - .25 * abs(t)**3))
    return r
LS, LI = linea_boca(1), linea_boca(-1)
gl = P['labios']; RS = [gl * (.32 + .55 * (1 - t * t)**.7) for t in np.linspace(-1, 1, 9)]; RI = [gl * (.32 + .78 * (1 - t * t)**.7) for t in np.linspace(-1, 1, 9)]
def labios(p): return une(curva(p, LS, RS), curva(p, LI, RI), .10)
def hueco(p):
    if G['abre'] < .05: return cap(p, LS[1] + V(0, -.2, .75), LS[-2] + V(0, -.2, .75), .06, .06) * 0 + 9
    c = (LS[4] + LI[4]) / 2; h = (LS[4][1] - LI[4][1]) / 2 * (.62 if GESTO == 'exportar' else 1); return elip(p, (0, c[1], c[2] - 1.0), (ANB * .86, max(h, .12), 3.2))
def parpados(p):
    q = par(p) - V(OX, OY, OZ); r = L(q); casc = np.abs(r - (OR + .06)) - .13
    ang = np.arctan2(q[..., 1], np.maximum(q[..., 2], 1e-3)); lado = q[..., 0] / OR
    arriba = AR0 - G['parpado'] * 1.05 - .30 * lado**2 + .06 * lado; abajo = AB0 + .22 * lado**2 + .10 * G['parpado']
    abre = np.minimum(arriba - ang, ang - abajo) * OR * .9
    abre = np.minimum(abre, q[..., 2] - .5)
    if GESTO == 'exportar': return np.maximum(quita(casc - .03, -abre, .22), -(q[..., 2] + .9))   # borde redondeado
    return np.maximum(np.maximum(casc, abre), -(q[..., 2] + .9))
def nariz(p):
    q = par(p); a, b, z = P['nariz']; y = P.get('nariz_y', -1.75 if FINO else -2.0)
    d = une(cap(p, (0, 1.7, 7.0), (0, y + .5, z - .5), a, b * .82), L(p - V(0, y, z - .35)) - b, .7)
    d = une(d, elip(q, (b * .95, y - .22, z - 1.25), (P['ala'], P['ala'] * .85, P['ala'] * 1.15)), .45)
    return quita(d, elip(q, (b * .52, y - .98 * b, z - .85), (.30, .34, .5)), .25)
def oreja(p):
    q = par(p) - V(P['ancho'] + .15, .1, -1.0); c, s = math.cos(.5), math.sin(.5); q = np.stack([q[..., 0] * c + q[..., 2] * s, q[..., 1], -q[..., 0] * s + q[..., 2] * c], -1)
    k = P.get('orejas', 1.0 if FINO else 1.22); d = elip(q, (0, 0, 0), (.62, 2.05 * k, 1.35 * k)); return quita(d, elip(q, (.62, .25, .1), (.5, 1.4 * k, .82 * k)), .35)
def piel(p):
    d = craneo(p); d = une(d, nariz(p), .75); d = une(d, oreja(p), .5)
    d = une(d, cap(p, (0, -5.5, -1.6), (0, -15, -2.6), P['cuello'], P['cuello'] * 1.08), .9)
    d = np.minimum(d, 1e9); d = quita(d, L(par(p) - V(OX, OY, OZ)) - OR * 1.0, .12); d = une(d, parpados(p), .42)
    d = une(d, labios(p), .30)
    if G['abre'] >= .05: d = quita(d, hueco(p), .18)
    f = P.get('arrugas', .13 if not FINO else 0)
    if f:                                                                                    # arrugas suaves
        for y, h, a in ((5.0, .13, 3.0), (5.75, .15, 3.7), (6.5, .11, 2.8)) if not FINO else ((4.3, f * .55, 2.6), (5.0, f * .7, 3.1)): d = d + h * np.exp(-((p[..., 1] - y - .30 * np.cos(p[..., 0] * .8) + .10 * np.sin(p[..., 0] * 1.7 + y)) / (.15 if not FINO else .24))**2) * (1 - rampa(np.abs(p[..., 0]), a * .45, a * 1.15)) * rampa(p[..., 2], 1, 3)
        q = par(p); d = quita(d, curva(q, [sobre(1.9, -1.9, .06), sobre(2.9, -3.1, .06), sobre(3.4, -4.4, .04)], [.13, .15, .08]), .5)
        if FINO:                                                                              # patas de gallo y ojeras
            for a, b in (((5.25, 1.2), (6.15, 1.75)), ((5.3, .75), (6.25, .8)), ((5.2, .3), (6.05, -.1))): d = quita(d, cap(q, sobre(*a, .05), sobre(*b, .05), .10, .03), .45)
            d = quita(d, curva(q, [sobre(1.75, -1.15, .05), sobre(3.1, -1.65, .05), sobre(4.5, -1.2, .05)], [.05, .10, .05]), .35)
            d = quita(d, curva(q, [sobre(2.75, -4.6, .05), sobre(2.95, -5.6, .05)], [.07, .06]), .3)
    return d

# ---- Pelo, cejas y ropa ----
def cara_libre(d):
    """¿Esta dirección desde el centro cae en la cara?"""
    return d[2] > .30 and d[1] < .50 + .10 * abs(d[0])
def direcciones(n):
    i = np.arange(n) + .5; f = np.arccos(1 - 2 * i / n); t = math.pi * (1 + 5**.5) * i; return np.stack([np.cos(t) * np.sin(f), np.cos(f), np.sin(t) * np.sin(f)], -1)
RIZOS = []
if PEINADO == 'rizos':
    def rizo(c, r): RIZOS.append((np.array(c, float), r, rnd.normal(size=3), rnd.random() * 6))
    for d in direcciones(190):
        if d[1] < -.35 or cara_libre(d) or (d[1] < .2 and d[2] > .30): continue
        rizo(V(0, 2.0, -1.3) + d * V(7.9, 8.8, 8.7) * (1 + .05 * rnd.normal()), 1.7 + .4 * rnd.random())
    for y, rx, rz in ((-.6, 8.5, 8.2), (-2.6, 8.9, 8.2), (-4.6, 8.7, 7.8), (-6.4, 7.9, 6.8)):             # caída hasta la mandíbula
        for a in np.linspace(-100, 100, 15): t = math.radians(a + 5 * rnd.normal()); rizo((rx * math.sin(t), y + .5 * rnd.normal(), -1.4 - rz * math.cos(t)), 1.65 + .4 * rnd.random())
    for x, y in ((-5.7, 6.3), (-4.0, 7.3), (-2.2, 7.2), (-.3, 7.9), (1.8, 8.2), (3.8, 7.6), (5.4, 6.4), (6.5, 4.6), (-6.6, 4.5), (-7.0, 2.4), (7.0, 2.6)): rizo((x, y, max(1.2, superficie(np.clip(x, -5.8, 5.8), min(y, 7.6)) * .86)), 1.45 + .35 * rnd.random())
if PEINADO == 'flequillo':                                                                       # mechones peinados hacia un lado, con flequillo
    CO = V(.22, .86, -.46); CO /= np.linalg.norm(CO); TA = np.cross(CO, V(0, 0, 1)); TA /= np.linalg.norm(TA); TB = np.cross(TA, CO)      # remolino en la coronilla: cada mechón sale de ahí
    def en(fi, te, alto): e = CO * math.cos(fi) + (TA * math.cos(te) + TB * math.sin(te)) * math.sin(fi); return V(0, 2.4, -1.2) + e * V(P['ancho'] + .55, 8.75, 8.9) * (1 + alto)
    for fi0, n in ((.02, 6), (.30, 11), (.58, 16), (.88, 20), (1.18, 23), (1.48, 22)):
        for k in range(n):
            te = 2 * math.pi * (k + .35 * rnd.normal()) / n; giro = .55 + .12 * rnd.normal(); fi1 = fi0; baja = .5 * rnd.normal()
            while fi1 < fi0 + 1.05:
                q0 = en(fi1 + .05, te + giro * (fi1 + .05), 0)
                if q0[1] < (4.7 if q0[2] > 3 else 2.9 if q0[2] > -1.5 else -1.5) + baja: break
                fi1 += .05
            if fi1 - fi0 < .3: continue
            sube = .055 + .035 * rnd.random() + .05 * max(0, q0[2]) / 8; r = .78 + .22 * rnd.random()
            RIZOS.append(([en(fi0 + (fi1 - fi0) * t, te + giro * (fi0 + (fi1 - fi0) * t), sube * math.sin(math.pi * (.12 + .76 * t))) for t in (0, .22, .45, .68, .86, 1)], [r * .6, r * .95, r, r * .85, r * .55, .12]))
MUELLES = []
if PEINADO == 'mopa':                                                                            # mata de rizos: muelles sobre una base de pelo, con mucho volumen arriba
    uni_ = lambda x: x / np.linalg.norm(x)
    def muelle(c, fuera, r):
        n_ = fuera / np.linalg.norm(fuera); e = V(0, -1, 0) + .60 * rnd.normal(size=3) + V(n_[0], 0, n_[2]) * .5; e -= n_ * (e @ n_) * .80; e /= np.linalg.norm(e); u = np.cross(e, V(.3, .5, .8)); u /= np.linalg.norm(u); MUELLES.append((np.array(c, float), e, u, np.cross(e, u), r, rnd.random() * 6))
    for d in direcciones(270):
        if d[1] < (.04 if d[2] > -.30 else -.40) or (d[2] > .25 and d[1] < .52 + .16 * abs(d[0])): continue
        a = max(0, d[1]); muelle(V(0, 2.1, -1.2) + d * V(7.8 + 1.4 * a, 8.8 + 2.7 * a, 8.8 + 1.0 * a) * (1 + .05 * rnd.normal()), d, .92 + .30 * rnd.random())
    for k in range(16): a = rnd.uniform(-2.6, 2.6); d = V(math.sin(a) * .8, .75 + .3 * rnd.random(), -math.cos(a) * .55); d /= np.linalg.norm(d); MUELLES.append((V(0, 2.1, -1.2) + d * V(9.0, 11.9, 9.6), *(lambda e: (e, *(lambda u: (u, np.cross(e, u)))(np.cross(e, V(.3, .2, .9)) / np.linalg.norm(np.cross(e, V(.3, .2, .9)))))) (uni_(d + .45 * rnd.normal(size=3))), .78 + .2 * rnd.random(), rnd.random() * 6))
    for x, y in ((-5.4, 7.9), (-3.9, 7.7), (-2.3, 8.3), (-.7, 7.7), (.9, 8.4), (2.5, 7.8), (4.0, 8.2), (5.3, 7.5), (6.2, 6.0), (-6.4, 6.1)): muelle((x, y, -1.2 + 9.2 * math.sqrt(max(0, 1 - (x / 7.9)**2 - ((y - 2.1) / 9.6)**2))), V(x * .05, .25, .9), .80 + .22 * rnd.random())
def mopa(p):
    y, z = p[..., 1], p[..., 2]; borde = np.minimum(y + 3.4 - 5.6 * rampa(z, -3.5, -1.2) - 5.6 * rampa(z, .6, 3.6), 9 + y * 0); a = rampa(y, 3, 10)
    d = craneo(p) - (.75 + 1.0 * a) * rampa(borde, -.1, 2.0) + 1.6 * rampa(-borde, 0, .5) + .10 * np.sin(p[..., 0] * 2.3 + 1.5 * np.sin(z * 1.1)) * np.sin(y * 2.1 + z)
    for c, e, u, w, r, f in MUELLES:
        q = p - c; m = L(q) < r + 2.9
        if not m.any(): continue
        qq = q[m]; h = qq @ e; a_, b_ = qq @ u, qq @ w; ro = np.sqrt(a_**2 + b_**2); paso = 1.08; H = 2.35; pu = rampa(np.abs(h), H * .45, H); r_ = r * (1 - .62 * pu); k = h - paso * (np.arctan2(b_, a_) + f) / (2 * math.pi); k = k - paso * np.round(k / paso)
        d[m] = une(d[m], np.minimum(np.sqrt((ro - r_)**2 + (k * .92)**2) - .47 * (1 - .35 * pu), np.maximum(ro - r_ * .95, np.abs(h) - H * .8)) + np.maximum(np.abs(h) - H, 0) * .8, .13)
    return np.maximum(d, -(craneo(p) + .9))
def melena(p):                                                                                   # corte recto por la mandíbula, raya a un lado
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); f = 1 + .05 * rampa(y, 1, -4.6) - .20 * rampa(y, -4.8, -7.9)
    yy = np.maximum(y - 1.6, 0); cil = (np.sqrt((x / (8.9 * f))**2 + ((z + 1.4) / (9.0 * f))**2 + (yy / 9.7)**2) - 1) * 8.8; bajo = -6.6 - .13 * z + .5 * np.exp(-(z - 2)**2 / 9)
    d = -une(-cil, y - bajo, 1.1)
    a = np.arctan2(x - 2.3 * rampa(y, 3, 9), z + 1.6); d = d - .22 * np.sin(a * 7 + 1.2 * np.sin(y * .25)) - .075 * np.sin(a * 23 + .9 * np.sin(y * .4)) - .03 * np.sin(a * 61 + y * .2)
    raya = 8.6 - .085 * np.maximum(2.4 - x, 0)**1.75 - .42 * np.maximum(x - 2.4, 0)**1.45                 # línea del pelo sobre la frente: cae a los dos lados de la raya
    hueco_ = np.maximum(np.maximum(y - raya, .6 - z), ax - (6.75 - 1.05 * rampa(y, -1, -7.5))); d = quita(d, hueco_, .9)
    d = quita(d, np.maximum((np.sqrt((x / 7.0)**2 + ((z + 1.4) / 6.8)**2) - 1) * 6.8, y + 3.2), .8)       # hueca por dentro, para el cuello
    return np.maximum(d, -(craneo(p) + .9))
MONO = V(0, 11.3, -5.6)
def pelo(p):
    y, z = p[..., 1], p[..., 2]; ax = np.abs(p[..., 0])
    if PEINADO == 'mono':                                                                      # recogido tirante hacia un moño alto
        linea = -6.2 + 12.0 * rampa(z, -4.6, 3.0) - .035 * ax**2 * rampa(z, 1, 4) + .35 * np.exp(-(ax / 1.1)**2) * -1; borde = np.minimum(y - linea, 9 + z * 0)
        e = MONO / np.linalg.norm(MONO); u = V(1, 0, 0); w = np.cross(e, u); a = np.arctan2(p @ w, p @ u); surco = np.sin(a * 23 + .8 * np.sin(p @ e * .5)) + .5 * np.sin(a * 51 + 1.3)
        d = craneo(p) - .30 * rampa(borde, -.05, .5) - .75 * rampa(borde, .2, 4.2) + 1.6 * rampa(-borde, 0, .4) + .075 * surco * rampa(borde, 0, 1)
        q = p - MONO; b = elip(p, MONO, (3.7, 3.2, 3.5)); giro = np.arctan2(q @ w, q @ u); b = b - .17 * np.sin(giro * 2 + (q @ e) * 3.4 + L(q) * .6) - .05 * np.sin(giro * 9 + (q @ e) * 7)
        d = une(d, b, .7); g = MONO - e * 2.7; t = p - g; tt = t @ e; d = np.minimum(d, np.sqrt((np.sqrt(np.maximum(L(t)**2 - tt**2, 0)) - 2.75)**2 + tt**2) - .42)
        return np.maximum(d, -(craneo(p) + .9))
    if PEINADO == 'flequillo':
        borde = np.minimum(np.minimum(y + 5.2 - 7.4 * rampa(z, -3.6, -1.6) - 5.2 * rampa(z, .9, 3.6), 9 + y * 0), 9 + y * 0)
        d = craneo(p) - (.55 + .75 * rampa(y, 3, 8)) * rampa(borde, -.1, 1.5) + 1.6 * rampa(-borde, 0, .5) + .045 * np.sin(y * 3.4 - z * 2.2 + np.sin(z)) + .03 * np.sin(z * 6 + y * 2)
        for pts, r in RIZOS:
            c = np.mean(pts, 0); m = L(p - c) < np.max(L(np.array(pts) - c)) + 2.2
            if m.any(): x = curva(p[m], pts, r, .3); d[m] = une(d[m], x, .13)
        return np.maximum(d, -(craneo(p) + .9))
    if PEINADO == 'melena': return melena(p)
    if PEINADO == 'mopa': return mopa(p)
    if FINO:
        d = np.full(p.shape[:-1], 9.)
        for c, r, e, f in RIZOS:                                                               # cada rizo: bola con espiral marcada
            q = p - c; l = L(q); m = l < r + 1.6
            if not m.any(): continue
            e = e / np.linalg.norm(e); u = np.cross(e, V(.3, .5, .8)); u /= np.linalg.norm(u); w = np.cross(e, u); qq = q[m]
            esp = np.sin(np.arctan2(qq @ w, qq @ u) + (qq @ e) * 4.6 + f); d[m] = une(d[m], l[m] - r - .15 * esp, .22)
        return np.maximum(d, -(craneo(p) + .25))
    q = par(p); y, z = p[..., 1], p[..., 2]; borde = np.minimum(np.minimum(5.6 + .5 * np.sin(z * 1.3) - y, 1.9 + .30 * (y - 1.5) - z), y + 5.5 - 7.6 * rampa(z, -3.4, -2.2))
    d = craneo(p) - 1.25 * rampa(borde, -.1, 2.2) + 1.6 * rampa(-borde, 0, .5) + .10 * np.sin(y * 2.6 - z * 1.7 + 1.1 * np.sin(z * .8 + y * .5)) + .05 * np.sin(y * 6 - z * 3)
    return np.maximum(d, -(craneo(p) + .9))
BARBA = []
if QUIEN == 'tomas':
    for y0, largo, r, n, x1 in ((-5.2, 2.4, .80, 8, 5.3), (-6.6, 2.7, .95, 8, 4.7), (-7.9, 3.0, 1.0, 7, 3.7), (-9.0, 3.0, 1.05, 5, 2.4)):
        for x in np.linspace(-x1, x1, n):
            x = x + .3 * rnd.normal(); y = y0 + .3 * rnd.normal()
            if y > -7.2 and abs(x) < 3.1: continue
            z = min(superficie(np.clip(x, -5.2, 5.2), max(y, -8.6)), 7.4); a = V(x, y, z + .15); k = 1.2 * G['mand']; l = largo * (1 + .10 * np.clip(rnd.normal(), -1, 1)); giro = .5 * rnd.normal()
            BARBA.append((a, V(x * .93 + giro * .4, y - l * .5 - k * .5, z + .55), V(x * .70 + giro * .6, y - l - k, z - .1), r * (1 + .15 * rnd.normal())))
def barba(p):
    q = par(p); x, y = q[..., 0], p[..., 1]; arco = np.where(x < 3.1, -2.9 * np.sqrt(np.maximum(1 - (x / 3.1)**2, 0)), 0) * (1 + .55 * G['mand'])
    borde = np.minimum(-3.0 + .74 * np.maximum(x - 3.1, 0)**1.35 + arco - y, np.minimum(p[..., 2] - .15 + .45 * np.minimum(y + 1.5, 0), y + 11.5))
    d = craneo(p) - (1.0 - .45 * rampa(x, 5.2, 7.2)) * rampa(borde, -.05, 1.5) + 1.6 * rampa(-borde, 0, .5)
    for a, m, b, r in BARBA: d = une(d, une(cap(p, a, m, r * .7, r), cap(p, m, b, r, .26), .4), .5)
    for s in (0, 1):                                                                             # bigote en dos mechones con surcos
        pts = [sobre(.15, -2.95, .25), sobre(1.5, -3.25, .45), sobre(2.9, -4.1, .3), sobre(3.7, -5.4, .25)]; d = une(d, curva(q, pts, [.42, .72, .62, .16], .4), .2)
    surco = .06 * np.sin(p[..., 0] * 6 + 1.9 * np.sin(p[..., 1] * .8 + p[..., 0] * .4)) + .035 * np.sin(p[..., 0] * 13 + p[..., 1] * 1.5)
    d = d + surco
    return quita(np.maximum(d, -(craneo(p) + .9)), labios(p) - .10 if G['abre'] < .05 else np.minimum(labios(p) - .1, hueco(p) - .1), .15)
def ceja_pts(s):
    r = []
    for t in np.linspace(0, 1, 16 if ELAS else 6):
        x = 1.35 + 3.5 * t; y = 3.05 + CEY + .75 * math.sin(math.pi * min(1, t * .85 + .12)) + G['ceja'] * .75 + G['frunce'] * (1 - t)**1.5 * 1.0 - .25 * t; r.append(sobre(x, y, .02))
    return r
CEJ = ceja_pts(1)
def cejas(p):
    q = par(p); c = P['ceja']; d = curva(q, CEJ, [c * k for k in np.interp(np.linspace(0, 1, len(CEJ)), np.linspace(0, 1, 6), (.8, 1.05, 1.0, .82, .55, .15))], .5 if not ELAS else .12); return d + (.012 if not ELAS else 0) * np.sin(q[..., 0] * 8 - q[..., 1] * 9)
AN = P.get('an', .82 if FINO else 1)
def ropa(p):
    q = par(p); h = P['hombro']; d = une(elip(p, (0, -27, -3), (h * .86, 13.5, 8.2)), cap(q, (4, -15.8, -3), (h, -18.8, -3.2), 3.3 * AN, 4.3 * AN), 3.2)
    d = une(d, cap(q, (h, -18.8, -3.2), (h + 1.6, -34, -2.0), 4.3 * AN, 3.8 * AN), 1.6)
    if GESTO == 'exportar': d = une(d, une(elip(p, (0, -46, -3), (h * .84, 26, 7.9)), cap(q, (h + 1.6, -34, -2.0), (h + 1.2, -56, .5), 3.8 * AN, 3.0 * AN), 1.2), 2.0)   # hasta la cadera
    d = d + .10 * np.sin(p[..., 1] * 1.3 + 2 * np.sin(p[..., 0] * .35)) * np.clip((q[..., 0] - 6) / 5, 0, 1)
    if CHAQUETA:                                                                          # chaqueta abierta en V, con solapa redondeada
        v = q[..., 0] - np.clip((p[..., 1] + 31) * .34, .15, 9); a = np.where(p[..., 2] > -4, .55 * rampa(v, 0, .5) * (1 - rampa(v, 1.5, 2.3)), 0)
        return np.maximum(np.where(p[..., 2] > -4, -une(-(d - a), v, .5), d), -(L(np.stack([p[..., 0], p[..., 2] + 2.4], -1)) - 5.2))
    if P.get('escote'): return cuello_redondo(p, d)
    e = L(p - V(0, 0, 0) * 0); t = np.sqrt((L(np.stack([p[..., 0], (p[..., 2] + 2.4) * 1.06], -1)) - 4.6)**2 + (p[..., 1] + 13.2 - .10 * (p[..., 2] + 2.4) * -1)**2) - 1.15
    a = np.arctan2(p[..., 0], p[..., 2] + 2.4); return une(d, t - .10 * np.cos(a * 34), .35)
def cuello_redondo(p, d):
    e = np.stack([p[..., 0], (p[..., 2] + 2.5) * 1.05], -1); d = np.maximum(d, -np.maximum(L(e) - 4.7, -(p[..., 1] + 19)))
    t = np.sqrt((L(e) - 5.05)**2 + ((p[..., 1] + 13.8 + .30 * (p[..., 2] + 2.5)) * .8)**2) - .85; a = np.arctan2(p[..., 0], p[..., 2] + 2.5); return une(d, t - .06 * np.cos(a * 40), .3)
def camisa(p):
    d = une(elip(p, (0, -27, -3), (P['hombro'] * (.82 if not FINO else .80), 13.0, 7.7 if not FINO else 7.3)), cap(par(p), (3, -15.6, -3), (9 if not FINO else 6.5, -17.5, -3), 3.0 if not FINO else 2.4, 3.4 if not FINO else 2.5), 3)
    if FINO: t = np.sqrt((L(np.stack([p[..., 0], (p[..., 2] + 2.4) * 1.04], -1)) - 3.75)**2 + ((p[..., 1] + 13.0 + .24 * (p[..., 2] + 2.4)) * .42)**2) - .42; return une(d, t, .8)
    t = np.sqrt((L(np.stack([p[..., 0], (p[..., 2] + 2.4) * 1.04], -1)) - 4.7)**2 + ((p[..., 1] + 13.4 + .20 * (p[..., 2] + 2.4)) * .5)**2) - .95; return une(d, t, .7)

# ---- Mallas ----
def malla(f, lo, hi, paso):
    ej = [np.arange(a, b, paso) for a, b in zip(lo, hi)]; val = np.empty([len(e) for e in ej], np.float32)
    for i in range(0, len(ej[0]), 12): val[i:i + 12] = f(np.stack(np.meshgrid(ej[0][i:i + 12], ej[1], ej[2], indexing='ij'), -1))
    v, c, _, _ = marching_cubes(val, 0, spacing=(paso,) * 3); return v + np.array(lo), c
def normales(f, v, h=.03):
    n = np.stack([f(v + np.eye(3)[i] * h) - f(v - np.eye(3)[i] * h) for i in range(3)], -1); return n / np.maximum(L(n), 1e-6)[:, None]
bpy.ops.wm.read_factory_settings(use_empty=True); Sc = bpy.context.scene
def objeto(n, v, c, nor, col, rug, sss=0, velo=0, barniz=0):
    me = bpy.data.meshes.new(n); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1).tolist(), [], c.tolist()); me.update()
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.broadcast_to(col, v.shape), np.ones(len(v))].astype(np.float32).ravel()); me.shade_smooth()
    if nor is not None: me.normals_split_custom_set_from_vertices(np.stack([nor[:, 0], -nor[:, 2], nor[:, 1]], -1).tolist())
    o = bpy.data.objects.new(n, me); Sc.collection.objects.link(o); m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = [q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'][0]
    k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = 'Col'; nt.links.new(k.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .5; b.inputs['Sheen Weight'].default_value = velo; b.inputs['Coat Weight'].default_value = barniz
    me.materials.append(m); return o
S = lambda x: np.clip(x, 0, 1)[:, None]
def color_piel(v):
    q = par(v)
    col = np.broadcast_to(np.array(P['piel']), v.shape).copy()
    rub = np.maximum.reduce([(.38 if FINO else .5) * np.exp(-(L(q - sobre(4.3, -1.9)) / 2.3)**2), .6 * np.exp(-(L(v - V(0, -1.9, P['nariz'][2])) / 1.5)**2), .5 * np.exp(-(L(q - V(P['ancho'] + .3, .1, -1)) / 2.2)**2)]); col += (np.array(P['rubor']) - col) * rub[:, None]
    lab = S(1 - labios(v) / .13) * S((np.abs(v[:, 1] - BY) < 4) * 1.); col += (np.array(P['labio']) - col) * lab * (.85 if FINO else .7)
    if 'ojeras' in P: k = np.exp(-(np.maximum(np.abs(q[:, 0] - OX) - .9, 0) / .8)**2 - ((q[:, 1] - (OY - OR * .98 + .10 * (q[:, 0] - OX)**2)) / .62)**2) * rampa(v[:, 2], 2, 5); col += (np.array(P['ojeras']) - col) * (.72 * k)[:, None]
    if 'sombra' in P:                                                                                  # barba de dos días: puntitos y una sombra
        k = rampa(v[:, 1], -2.6, -4.6) * rampa(v[:, 1], -13.5, -10.5) * rampa(v[:, 2], -1.5, 1.5) * (1 - np.clip(lab[:, 0], 0, 1)); k = np.maximum(k, .9 * np.exp(-((v[:, 1] - BY - 1.25) / .55)**2 - (np.maximum(np.abs(v[:, 0]) - 1.7, 0) / .7)**2) * rampa(v[:, 2], 4, 6)); col += (np.array(P['sombra']) - col) * (k * (.22 + .42 * (np.random.default_rng(3).random(len(v)) > .86)))[:, None]
    if G['abre'] < .05:                                                                                # línea de unión de los labios
        t = np.clip(v[:, 0] / ANB, -1, 1); med = BY + G['comisura'] * t * t * 1.2; lin = np.exp(-((v[:, 1] - med) / .085)**2) * (np.abs(v[:, 0]) < ANB * 1.04) * (v[:, 2] > 3); col += (V(.07, .015, .012) - col) * (.92 * lin)[:, None]
    if G['abre'] >= .05: den = S(1 - (hueco(v) - .03) / .12) * S(v[:, 2] > 1); col += (V(.09, .012, .012) - col) * den
    pes = S(1 - np.abs(np.arctan2(q[:, 1] - OY, np.maximum(q[:, 2] - OZ, .01)) - (AR0 - G['parpado'] * 1.05 - .30 * ((q[:, 0] - OX) / OR)**2 + .06 * (q[:, 0] - OX) / OR)) / .10) * S((L(q - V(OX, OY, OZ)) < OR + .42) * 1.); col += (np.array(P.get('pestana', np.array(P['pelo']) * .6)) - col) * pes * (.95 if FINO else .45)
    return col
if GESTO == 'exportar': exec(compile(open(__file__.replace('personaje.py', 'animable.py')).read(), 'animable.py', 'exec')); sys.exit()
v, c = malla(piel, (-10.5, -16, -11), (10.5, 12.5, 12), PASO); n = normales(piel, v); col = color_piel(v)
objeto('piel', v, c, n, col, .46, .22)
for n_, f, lo, hi, co, rug, paso in ([('pelo', pelo, (-13, -9, -14), (13, 16, 11), P['pelo'], .42, PASO * 1.1)] + ([('barba', barba, (-9.8, -14.5, -5), (9.8, 5, 11), P['pelo'], .6, PASO)] if BARBA else [])
    + [('cejas', cejas, (-6, 1, 3), (6, 7, 9.5), np.array(P['pelo']) * (.75 if QUIEN == 'tomas' else 1), .6, PASO * .7), ('ropa', ropa, (-24, -32, -14), (24, -8, 9), P['ropa'], .9, PASO * 1.8)] + ([('camisa', camisa, (-14, -32, -11), (14, -8, 7), P['ropa2'], .85, PASO * 1.6)] if CHAQUETA else [])):
    v, c = malla(f, lo, hi, paso); objeto(n_, v, c, normales(f, v), np.array(co), rug, velo=.4 if n_ in ('ropa', 'camisa') else 0)
for s in (-1, 1):                                                                                   # ojos: esfera con el polo hacia delante, así el iris sale redondo
    a = np.r_[np.linspace(0, .9, 46), np.linspace(.95, math.pi, 30)]; b = np.linspace(0, 2 * math.pi, 65)[:-1]; A, B = np.meshgrid(a, b, indexing='ij'); u = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3)
    gx, gy = G['mira']; giro = np.array([[math.cos(gx), 0, math.sin(gx)], [0, 1, 0], [-math.sin(gx), 0, math.cos(gx)]]); w = u @ giro.T; w[:, 1] += gy * w[:, 2]
    N = len(b); F = np.array([[i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N] for i in range(len(a) - 1) for j in range(N)]); an = A.ravel(); ii = np.array(P['iris'])
    ray = (.75 + .5 * (np.sin(B.ravel() * 16) * .5 + .5))[:, None]; co = np.where((an < .235)[:, None], V(.004, .004, .005), np.where((an < .50)[:, None], ii * ray * (.55 + 1.7 * (np.maximum(an - .235, 0) / .27)[:, None]), np.where((an < .555)[:, None], ii * .22, V(.80, .77, .74))))
    objeto('ojo', V(s * OX, OY, OZ) + w * OR * .985, F, None, co, .08, barniz=1)
if FINO:
    pass
if G['abre'] >= .05:
    y, z = LS[4][1], LS[4][2]; t = lambda p: np.maximum(np.abs(L(np.stack([p[..., 0], (p[..., 2] - z + 3.4) * .9], -1)) - 2.35) - .25, np.abs(p[..., 1] - (y + (.02 if FINO else .30))) - .46) - .1
    v, c = malla(t, (-4, y - 2, z - 3.3), (4, y + 1.5, z + 1), .1); objeto('dientes', v, c, normales(t, v), V(.74, .70, .62), .25)
    k = LI[4]; t = lambda p: elip(p, (0, k[1] + .15, k[2] - 2.3), (1.5, .6, 1.9)); v, c = malla(t, (-3, k[1] - 2, k[2] - 5), (3, k[1] + 2, k[2] + 1), .12); objeto('lengua', v, c, normales(t, v), V(.42, .09, .08), .35)

# ---- Foto con la luz de la fase 2: luna, resplandor cálido y relleno ----
def luz(l, e, co, s):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.color = co; d.size = s; d.shape = 'DISK'; o = bpy.data.objects.new('l', d); o.location = l; o.rotation_euler = (Vector((0, 0, -3)) - o.location).to_track_quat('-Z', 'Y').to_euler(); Sc.collection.objects.link(o)
luz((-45, -60, 45), 62000, (.80, .88, 1), 26); luz((60, 10, -5), 60000, (1, .52, .22), 24); luz((30, -90, 5), 12000, (1, .86, .74), 50); luz((-35, 55, 45), 30000, (.45, .6, 1), 20)
w = bpy.data.worlds.new('w'); Sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.035, .05, .10, 1)
Sc.render.engine = 'CYCLES'; Sc.cycles.samples = 40; Sc.cycles.use_denoising = True; Sc.cycles.max_bounces = 4; Sc.view_settings.view_transform = 'AgX'; Sc.view_settings.look = 'AgX - Medium High Contrast'; Sc.render.resolution_x, Sc.render.resolution_y = 600, 720
cam = bpy.data.cameras.new('c'); cam.lens = 85; o = bpy.data.objects.new('c', cam); Sc.collection.objects.link(o); Sc.camera = o
for i, l in enumerate([(0, -98, 1), (-62, -76, 3)] if GESTO == 'neutro' else [(26, -94, 1)]):
    o.location = l; o.rotation_euler = (Vector((0, 0, -4.5)) - o.location).to_track_quat('-Z', 'Y').to_euler(); Sc.render.filepath = SAL.replace('.png', f'-{i}.png'); bpy.ops.render.render(write_still=True)
