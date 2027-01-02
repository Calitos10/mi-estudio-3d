"""Segunda parte de personaje.py: convierte el personaje en un modelo animable.
Una sola malla por pieza y una lista de deformaciones. Lo ejecuta personaje.py, que aporta formas y colores."""
import json, os
ABRE_H = (LS[4][1] - LI[4][1]) / 2 * .62; MEDIO = (LS[4][1] + LI[4][1]) / 2; ZB = (LS[4][2] + LI[4][2]) / 2
def rot_x(v, c, a):
    """Gira alrededor del eje X que pasa por c. a puede ser distinto en cada punto."""
    y, z = v[:, 1] - c[1], v[:, 2] - c[2]; return np.stack([v[:, 0], c[1] + y * np.cos(a) - z * np.sin(a), c[2] + y * np.sin(a) + z * np.cos(a)], -1)
def zona(v):
    """Reparto entre mandíbula (1) y cara fija (0). Los labios se separan en la línea de la boca."""
    x = np.abs(v[:, 0]) / (ANB * .88); s = v[:, 1] - MEDIO
    W = 1 - rampa(s, -2.6, 2.6); W *= 1 - rampa(np.abs(v[:, 0]), 4.2, 7.6) * rampa(s, -5, 0)
    p = np.sqrt(np.clip(1 - x * x, 0, 1)) * rampa(v[:, 2], ZB - 3.6, ZB - 1.4)
    w = np.where(s < 0, 1 - (1 - W) * (1 - p), W * (1 - p)); w = w * rampa(v[:, 2], -3.5, 2.0) * rampa(v[:, 1], -13.0, -9.5); return w, s, p
def mandibula(v): w, _, _ = zona(v); return rot_x(v, (0, -.6, -1.8), w * .235)
def cerrar(v):
    """Lleva cada labio entero hasta la línea de unión: el hueco es un elipsoide y se conoce su altura en cada punto."""
    q = 1 - (v[:, 0] / (ANB * .86))**2 - np.clip((v[:, 2] - ZB + 1.0) / 3.2, 0, 1)**2; h = ABRE_H * np.sqrt(np.clip(q, 0, 1)); s = v[:, 1] - MEDIO; a = np.abs(s)
    d = np.where(a < h, s, np.sign(s) * h * np.exp(-(np.maximum(a - h - .55, 0) / 1.1)**2)); o = v.copy(); o[:, 1] -= d * rampa(v[:, 2], ZB - 3.6, ZB - 1.6); return o
def cerca_boca(v, rx=2.6, ry=2.3): return np.exp(-(np.maximum(np.abs(v[:, 0]) - ANB * .8, 0) / (rx * .6))**2 - ((v[:, 1] - MEDIO) / ry)**2) * rampa(v[:, 2], 1.5, 4.5)
def redondo(v): k = cerca_boca(v); o = v.copy(); o[:, 0] *= 1 - .36 * k; o[:, 2] += .75 * k * np.exp(-(v[:, 0] / 2.2)**2) - .1 * k; return o
def ancho(v):
    k = cerca_boca(v); o = v.copy(); o[:, 0] *= 1 + .15 * k; o[:, 2] -= .30 * k * np.clip(np.abs(v[:, 0]) / ANB, 0, 1.3)**2; return o
def sonrisa(v):
    q = np.stack([np.abs(v[:, 0]) - ANB, v[:, 1] - MEDIO], -1); k = np.exp(-(q**2).sum(-1) / (1.7 * (1 if ANB < 3 else 1.35))**2) * rampa(v[:, 2], 1.0 if ANB < 3 else -1, 3.5 if ANB < 3 else 1.5); m = np.exp(-((np.abs(v[:, 0]) - 4.1)**2 + (v[:, 1] + 1.6)**2) / 2.0**2) * rampa(v[:, 2], 1, 3.5)
    o = v.copy(); S_ = P.get('sonrisa', 1); o[:, 1] += S_ * (.62 * k + .28 * m); o[:, 0] += S_ * np.sign(v[:, 0]) * .28 * k; o[:, 2] += .18 * m - .12 * k; return o
def parpado(v, f):
    """Baja el párpado superior girándolo sobre el ojo. f=1: cerrado."""
    o = v.copy()
    for s in (-1, 1):
        q = v - V(s * OX, OY, OZ); r = L(q); lado = np.clip(s * q[:, 0] / OR, -1.1, 1.1); ang = np.arctan2(q[:, 1], q[:, 2])
        ar = .72 - G['parpado'] * 1.05 - .30 * lado**2 + .06 * lado; ab = -.50 + .22 * lado**2 + .10 * G['parpado']; fin = ar + (ab + .035 - ar) * f; tope = 1.95
        a2 = np.where(ang > ar, fin + (ang - ar) / (tope - ar) * (tope - fin), np.where(ang > ab, ab + (ang - ab) / np.maximum(ar - ab, .05) * (fin - ab), ang)); a2 = np.where((ang > tope) | (ang < -1.6), ang, a2)
        # el borde inferior sube un poco para encontrarse con el de arriba
        peso = rampa(r, OR + 1.5, OR + .36) * rampa(r, OR - .45, OR - .2) * rampa(np.abs(q[:, 0]), OR * 1.22, OR * .96) * rampa(q[:, 2], -.6, .2); d = (a2 - ang) * peso
        w = rot_x(v, (0, OY, OZ), -d); m = np.abs(d) > 1e-4; o[m] = w[m]
    return o
def frente(v, dy_in, dy_out):
    q = np.abs(v[:, 0]); t = np.clip((q - 1.0) / 3.9, 0, 1); k = np.exp(-(np.maximum(np.abs(v[:, 1] - 3.6) - .5, 0) / 1.15)**2) * rampa(v[:, 2], 2.5, 5) * np.exp(-(np.maximum(q - 4.6, 0) / 1.2)**2)
    o = v.copy(); dy = (dy_in * (1 - t)**1.3 + dy_out * t) * k; o[:, 1] += dy; o[:, 2] -= .16 * dy * np.maximum(v[:, 1] - 2.4, 0) * .5; return o
DEF = {'mandibula': mandibula, 'cerrar': cerrar, 'redondo': redondo, 'ancho': ancho, 'sonrisa': sonrisa, 'parpado50': lambda v: parpado(v, .5), 'parpado100': lambda v: parpado(v, 1.), 'cejas': lambda v: frente(v, .75, .75), 'pena': lambda v: frente(v, 1.0, -.22)}

def simplificar(v, c, meta):
    me = bpy.data.meshes.new('x'); me.from_pydata(v.tolist(), [], c.tolist()); o = bpy.data.objects.new('x', me); Sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if len(v) > meta: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = meta / len(v); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); bpy.data.objects.remove(o)
    return a.reshape(-1, 3).astype(float), f.reshape(-1, 3)
def pulir(f, v, n=2):
    """Lleva los puntos a la superficie exacta: quita el dentado de la rejilla."""
    for _ in range(n): v = v - normales(f, v) * np.clip(f(v), -.05, .05)[:, None]
    return v
def quitar(v, c, m):
    """Elimina los puntos marcados, por ejemplo la piel que tapa el pelo."""
    c = c[~m[c].any(1)]; u = np.unique(c); k = np.zeros(len(v), int); k[u] = np.arange(len(u)); return v[u], k[c]
def nor_malla(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; k = np.cross(b - a, c - a); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, f[:, i], k)
    return n / np.maximum(L(n), 1e-9)[:, None]
def oclusion(v, n):
    o = np.zeros(len(v)); s = 1.
    for d in (.35, .8, 1.6, 3.0):
        q = v + n * d; t = np.min([f(q) for f in VEC], 0); o += s * np.clip(d - t, 0, None) / d; s *= .72
    return np.clip(1 - .40 * o, .18, 1)
# ---- Cuerpo entero (cm, con el origen en el centro de la cabeza) y reparto de cada punto entre los huesos ----
N_ = FINO; ALT = float(P.get('alto', 150 if N_ else 160)); EST, GRU = P.get('estira', 1), P.get('grueso', 1); HX = P['hombro'] - (.4 if N_ else 1.6); HOM = V(HX, -18.9, -3.1); ABRE = .60; DB = V(math.sin(ABRE), -math.cos(ABRE), 0)
B1, B2 = P.get('brazos', (25.5, 22.5) if N_ else (28., 24.5)); COD = HOM + DB * B1; MUN = COD + DB * B2; CAD = V(5.6 if N_ else 7.2, -(ALT - P.get('cadera', 81 if N_ else 84)), -2.6)
ROD = V(CAD[0] + .3, -(ALT - P.get('rodilla', 43.5)), -2.0); TOB = V(ROD[0] + .1, -(ALT - 8.5), -3.6); RB = (4.1, 3.5, 2.55) if N_ else (4.9, 4.3, 3.3)
def estira(y): return np.where(y < -20, -20 + (y + 20) / EST, y)
def torso(p):
    if EST != 1 or GRU != 1: p = p.copy(); p[..., 1] = estira(p[..., 1]); p[..., 0] = p[..., 0] / GRU; p[..., 2] = (p[..., 2] + 3) / (1 + (GRU - 1) * .7) - 3
    if N_: d = une(elip(p, (0, -27, -3), (9.0, 13.5, 7.9)), elip(p, (0, -47, -3), (8.7, 25.5, 7.4)), 5.0); return une(d, elip(p, (0, -63, -3), (9.6, 12, 7.8)), 4.0)
    d = une(elip(p, (0, -28, -3), (15.6, 14.5, 9.8)), elip(p, (0, -52, -1.8), (15.6, 29, 11.2)), 5.0); return d
def pliegues(p, a): return a * np.sin(p[..., 1] * .9 + 1.7 * np.sin(p[..., 0] * .4 + p[..., 2] * .3)) * np.sin(p[..., 1] * .37 + p[..., 0] * .25)
def cap_fuera(p): return une(elip(p, (0, .6, -1.9), (10.4, 12.6, 13.2)), une(elip(p, (0, 7.5, -8.0), (6.0, 6.0, 7.5)), cap(p, (0, -8, -3.6), (0, -13.6, -3.4), 7.9, 8.6), 3), 3.4)
def cap_boca(p): return np.maximum(elip(p, (0, -1.3, 12.0), (7.3, 10.6, 9.0)), -(p[..., 2] - 3.0))
def capucha(p):
    """Capucha puesta: cáscara hueca con el borde grueso. Por dentro se pinta de negro."""
    f = cap_fuera(p); y, z = p[..., 1], p[..., 2]; f = f + .16 * np.sin(y * .62 + z * .35 + 1.2 * np.sin(p[..., 0] * .25)) * rampa(-z, -6, 4) + .22 * np.sin(np.abs(p[..., 0]) * .9 + y * .75) * rampa(-y, 5, 12)
    d = np.maximum(f, -(f + 1.15)); b = cap_boca(p); d = quita(np.maximum(d, z - 9.2), b, .5)
    return une(d, np.sqrt(np.maximum(np.abs(b) - .1, 0)**2 + (f + .5)**2) - .85 + np.maximum(z - 9.6, 0), .5)
def sudadera(p):
    q = par(p); d = une(torso(p), cap(q, (3.5, -16.5, -3), HOM, 3.4, RB[0]), 3.2); b = une(cap(q, HOM, COD, RB[0], RB[1] + .2), cap(q, COD, MUN, RB[1] + .2, RB[2] + .5), .8); t = (q - HOM) @ DB
    b = b + .22 * np.sin(t * .62 + 1.1 * np.sin(q[..., 2] * .6)) * rampa(t, 6, 18) * (1 - rampa(t, B1 - 14, B1 - 7) * (1 - rampa(t, B1 + 7, B1 + 14)) * .2); puno = np.maximum(cap(q, MUN - DB * 5.2, MUN + DB * .4, RB[2] + .25, RB[2]), np.maximum(t - (B1 + B2 + .6), B1 + B2 - 5.5 - t)) + .06 * np.sin(np.arctan2(q[..., 2] - HOM[2], (q - HOM) @ V(math.cos(ABRE), math.sin(ABRE), 0)) * 26)
    d = une(une(d, b, 2.6), puno, .35); e = estira(p[..., 1]); d = d + .20 * np.sin(p[..., 1] * .34 + 1.9 * np.sin(p[..., 0] * .28 + p[..., 2] * .2)) * rampa(-p[..., 1], 30, 60) * (1 - rampa(t, 2, 6))
    d = np.maximum(d, -(e + 70)); a = np.arctan2(p[..., 0], p[..., 2] + 3); d = une(d, np.maximum(torso(p) - .15 + .08 * np.sin(a * 46), np.abs(e + 67.3) - 2.6), .4)
    k = rampa(-e, 46.2, 46.9) * (1 - rampa(-e, 62.0, 62.7)) * (1 - rampa(q[..., 0] - np.clip(4.6 + (-e - 46) * .55, 0, 8.2) * GRU, -.25, .25)) * rampa(p[..., 2], -1, 0); d = d - .55 * k                 # bolsillo delantero
    return une(d, capucha(p), 2.2)
def color_sudadera(v):
    c = np.broadcast_to(np.array(P['ropa']), v.shape).copy(); n = np.clip(.93 + .10 * np.sin(v[:, 0] * 7.1 + 3 * np.sin(v[:, 1] * 3.3)) * np.sin(v[:, 1] * 6.3 + 2 * np.sin(v[:, 2] * 4.1)), 0, 1.1)[:, None]; c = c * n
    dentro = rampa(-cap_fuera(v), .55, .95) * rampa(v[:, 1], -18.2, -17.2) * (v[:, 2] > -99); return c * (1 - .985 * dentro)[:, None]
def jersey(p):
    if P.get('capucha'): return sudadera(p)
    q = par(p); d = une(torso(p), cap(q, (3.5, -15.9, -3), HOM, 3.2 * AN if N_ else 4.0, RB[0]), 3.2); b = une(cap(q, HOM, COD, RB[0], RB[1]), cap(q, COD, MUN, RB[1], RB[2]), .8)
    t = (q - HOM) @ DB; b = b + .08 * np.sin(t * .95 + .8 * np.sin(q[..., 2] * .8)) * rampa(t, 4, 14); puno = np.maximum(cap(q, MUN - DB * 3.4, MUN + DB * .4, RB[2] + .35, RB[2] + .2), t - (B1 + B2 + .6)); d = une(une(d, b, 2.4), puno, .5)
    d = np.maximum(d + pliegues(p, .05), -(estira(p[..., 1]) + (70 if N_ else 78)))                             # bajo
    c = (estira(p[..., 1]) + (68.6 if N_ else 76.6)); d = une(d, np.maximum(torso(p) - .55, np.abs(c) - 1.5), .5)
    if CHAQUETA:
        v = q[..., 0] - np.clip((p[..., 1] + 31) * .34, .15, 9); a = np.where(p[..., 2] > -4, .55 * rampa(v, 0, .5) * (1 - rampa(v, 1.5, 2.3)), 0)
        return np.maximum(np.where(p[..., 2] > -4, -une(-(d - a), v, .5), d), -(L(np.stack([p[..., 0], p[..., 2] + 2.4], -1)) - 5.2))
    if P.get('escote'): return cuello_redondo(p, d)
    t = np.sqrt((L(np.stack([p[..., 0], (p[..., 2] + 2.4) * 1.06], -1)) - 4.6)**2 + (p[..., 1] + 13.2 + .10 * (p[..., 2] + 2.4))**2) - 1.15; a = np.arctan2(p[..., 0], p[..., 2] + 2.4); return une(d, t - P.get('canale', .10) * np.cos(a * 34), .35)
def camisa2(p): return np.maximum(np.minimum(camisa(p), torso(p) + .9), np.abs(p[..., 0]) - 6.6) if N_ else np.minimum(camisa(p), elip(p, (0, -50, -1.8), (14.4, 27, 10.4)))
def pantalon(p):
    q = par(p); k = P.get('pierna', 1. if N_ else 1.22); d = une(elip(p, (0, CAD[1] + 2, -3), (8.5 * k, 9.5, 6.6 * k)), une(cap(q, CAD, ROD, 5.6 * k, 4.6 * k), cap(q, ROD, TOB + V(0, 1.5, 0), 4.6 * k, 4.3 * k), 1.0), 2.5)
    return np.maximum(d + pliegues(p, .09), -(p[..., 1] - TOB[1] - 1.0))
def zapato(p):                                                                                          # origen en el tobillo, mira a +Z; suela en y = -8.5
    k = 1. if N_ else 1.14; d = une(elip(p, (0, -5.0, 9.0), (3.9 * k, 3.1, 6.2 * k)), elip(p, (0, -4.6, .2), (3.4 * k, 4.6, 4.9 * k)), 3.0); d = une(d, cap(p, (0, -3, -.4), (0, 2.6, -.4), 3.1 * k, 3.1 * k), 1.4)
    d = quita(d, elip(p, (0, 3.2, -.4), (2.6 * k, 2.6, 2.6 * k)), .3); s_ = np.maximum(une(elip(p, (0, -7.4, 9.2), (4.3 * k, 1.6, 6.7 * k)), elip(p, (0, -7.4, .2), (3.8 * k, 1.6, 5.2 * k)), 2.6), -(p[..., 1] + 8.45)); return une(np.maximum(d, -(p[..., 1] + 8.2)), s_, .12)
KM = P.get('mano', .92 if N_ else 1.16)
def mano(forma):
    """Mano derecha del personaje en x > 0: origen en la muñeca, dedos hacia -Y, palma hacia -X, pulgar hacia +Z."""
    k = KM; g = P.get('dedo', 1. if N_ else 1.22); D = []
    lar = P.get('largo_dedo', 1); hueso = lar > 1.2
    for i, (z, l) in enumerate(((2.5, 6.6), (.85, 7.3), (-.8, 6.9), (-2.35, 5.5))):
        l = l * lar; c = (.26 + .11 * i, .5 + .07 * i, .4) if forma == 'relajada' else ((.02, .05, .04) if i == 0 else (1.30, 1.55, .9)) if forma == 'indice' else (.62 + .05 * i, .72, .5) if forma == 'garra' else (.03, .06, .05); a = 0; p = V(-.25, -7.2 + .25 * abs(i - 1), z * (1 if forma == 'relajada' else 1.12)); pts = [p]; ab = (z / 2.5) * (.05 if forma == 'relajada' else .16)
        for q, f in zip(c, (.45, .31, .24)): a += q; p = p + V(-math.sin(a), -math.cos(a), math.sin(ab)) * l * f; pts.append(p)
        D.append((pts, [.82 * g, .76 * g, .68 * g, .56 * g]))
    t = [V(-.4, -2.0, 2.2), V(-1.0, -4.1, 4.0), V(-1.6, -6.3, 4.7), V(-2.1, -8.1, 4.8)] if forma == 'relajada' else [V(-.3, -2.0, 2.2), V(-.5, -3.9, 4.4), V(-.6, -5.7, 6.0), V(-.6, -7.2, 7.1)]
    if forma == 'indice': t = [V(-.4, -2.0, 2.2), V(-1.5, -4.2, 3.2), V(-2.6, -6.6, 2.4), V(-3.1, -8.4, .6)]
    elif hueso: t = [t[0]] + [t[0] + (x - t[0]) * (1 + (lar - 1) * .7) for x in t[1:]]
    def f(p):
        p = p / k; d = elip(p, (0, -4.5, 0), (1.25 * g, 4.3, 3.5 if not hueso else 3.15)); d = une(d, cap(p, (0, 1.5, -.1), (0, -2.5, 0), 1.62 * g, 1.75 * g), 1.4); d = quita(d, L(p - V(-2.6, -4.8, -.3)) - 1.7, .9)
        for pts, rr in D: d = une(d, curva(p, [V(.05, -5.2, pts[0][2] * .8)] + pts, [.8 * g] + rr, .12), .42)
        for x, r in [(x, r) for pts, _ in D for x, r in zip(pts[:3], (1.02, .92, .80))] if hueso else (): d = une(d, L(p - x) - r * g, .35)   # nudillos marcados
        return une(d, curva(p, t, [1.15 * g, 1.02 * g, .86 * g, .66 * g], .2), .7) * k
    return f
def color_mano(v):
    c = np.broadcast_to(np.array(P['piel']), v.shape).copy(); y = v[:, 1] / KM; return c + (np.array(P['rubor']) - c) * (.30 * rampa(y, -9, -13))[:, None]
def manta(p):
    if N_: p = p / np.array([.86, .97, .90])
    """Sentado: origen en la cadera, muslos hacia +Z, suelo en y = -56."""
    d = une(cap(par(p), (7, 0, -2), (9, -1.5, 41), 8.8, 7.4), cap(p, (0, 1, -2), (0, 0, 41), 8.8, 7.2), 6); d = une(d, une(cap(par(p), (9, -2, 42), (10, -44, 44), 7.0, 8.6), cap(p, (0, -2, 42), (0, -44, 44), 6.6, 8.2), 6), 5)
    a = np.arctan2(p[..., 0], p[..., 2] - 34); return np.maximum(d + .55 * np.sin(a * 13 + p[..., 1] * .05) * rampa(p[..., 1], -4, -26) + .22 * np.sin(p[..., 0] * .7 + p[..., 2] * .35), -(p[..., 1] + 45))
PEC = P.get('pecho')
HUES = ['columna', 'cuello', 'brazoI', 'codoI', 'munecaI', 'brazoD', 'codoD', 'munecaD', 'cadera', 'musloI', 'rodillaI', 'pieI', 'musloD', 'rodillaD', 'pieD'] + (['pecho'] if PEC else [])
def pesos_jersey(v):
    w = np.zeros((len(v), len(HUES))); q = par(v); t = (q - HOM) @ DB; lat = q[:, 0] - (HX - 1.0) + (q[:, 1] + 19) * -.10; b = rampa(lat, -3.4, 3.4) * rampa(jer_brazo(q), 5.0, 1.2); c = rampa(t, B1 - 4.2, B1 + 4.2)
    for s, i in ((1, 2), (-1, 5)): m = (v[:, 0] * s > 0); w[m, i] = (b * (1 - c))[m]; w[m, i + 1] = (b * c)[m]
    k = rampa(estira(v[:, 1]), -60, -72); w[:, 0] = (1 - b) * (1 - k); w[:, 8] = (1 - b) * k
    if PEC:                                                                                             # espalda en dos tramos, para poder plegarse, y capucha que sigue a la cabeza
        h = rampa(v[:, 1], PEC - 13, PEC + 13); w[:, 15] = w[:, 0] * h; w[:, 0] *= 1 - h; c = rampa(v[:, 1], -17.5, -8.5) * (1 - b); w *= (1 - c)[:, None]; w[:, 1] = c
    return w
def jer_brazo(q): return une(cap(q, HOM, COD, RB[0], RB[1]), cap(q, COD, MUN, RB[1], RB[2]), .8)
def pesos_pantalon(v):
    w = np.zeros((len(v), len(HUES))); a = rampa(v[:, 1], CAD[1] + 5, CAD[1] - 7); c = rampa(v[:, 1], ROD[1] + 5, ROD[1] - 5); m = rampa(v[:, 0], -1.2, 1.2)
    for f, i in ((m, 9), (1 - m, 12)): w[:, i] = f * a * (1 - c); w[:, i + 1] = f * a * c
    w[:, 8] = 1 - a; return w
def cuatro(w): i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); x = np.round(x / x.sum(1, keepdims=True) * 255); x[:, 0] += 255 - x.sum(1); return i, x
VEC = [piel, jersey, pelo] + (([barba] if BARBA else []) + ([camisa2] if CHAQUETA else []))
binario, partes = [], []
def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
def parte(nombre, v, f, n, col, hueso, mat, defs=(), pesos=None):
    p = dict(nombre=nombre, n=len(v), i=len(f) * 3, hueso=hueso, **mat, pos=mete(v / 100, '<f4'), nor=mete(np.round(n * 127), 'i1') , col=mete(np.clip(np.sqrt(np.clip(np.broadcast_to(col, v.shape), 0, 1)) * 255, 0, 255), 'u1'), ind=mete(f, '<u4'), defs=[])
    if pesos is not None: i, x = cuatro(pesos(v)); p['hue'] = mete(i, 'u1'); p['pes'] = mete(x, 'u1')
    b0 = nor_malla(v, f)
    for d in defs:
        w = DEF[d](v); dv = w - v; m = np.abs(dv).max()
        if m < 1e-3: continue
        n2 = n + nor_malla(w, f) - b0; n2 /= np.maximum(L(n2), 1e-6)[:, None]; e = m / 100 / 32000
        p['defs'].append(dict(nombre=d, escala=e, pos=mete(np.round(dv / 100 / e), '<i2'), nor=mete(np.round((n2 - n) * 63), 'i1')))
    partes.append(p); print(nombre, len(v), 'puntos', [d['nombre'] for d in p['defs']], flush=True)
def pieza(nombre, f, lo, hi, paso, meta, col, hueso, mat, defs=(), ao=True, tapa=None, pesos=None):
    v, c = malla(f, lo, hi, paso); v, c = quitar(v, c, tapa(v)) if tapa else (v, c); v, c = simplificar(v, c, meta); v = pulir(f, v); n = normales(f, v); k = col(v) if callable(col) else np.broadcast_to(np.array(col), v.shape)
    if ao: k = k * oclusion(v, n)[:, None] ** np.array([.8, 1.05, 1.15])
    parte(nombre, v, c, n, k, hueso, mat, defs, pesos)
T_ = list(DEF); PEL = np.array(P['pelo'])
pieza('piel', piel, (-10.5, -16, -11), (10.5, 12.5, 12), PASO, 10**9, color_piel, 'cuello', dict(rug=.48, piel=1), T_, tapa=lambda v: (pelo(v) < -.35) | (jersey(v) < -.5) | ((v[:, 2] < 0) & (L(v - V(0, 1, 0)) < 5.5)))
if PEINADO != 'nada': pieza('pelo', pelo, (-13, -9, -14), (13, 14, 10) if PEINADO in ('rizos', 'calva') else (13, 16, 12), .16, 42000, PEL, 'cabeza', dict(rug=dict(rizos=.40, flequillo=.42).get(PEINADO, .6)))
if PEINADO != 'nada': pieza('cejas', cejas, (-6, 1, 3), (6, 7, 9.5), .10, 5000, PEL * (.75 if QUIEN == 'tomas' else 1), 'cabeza', dict(rug=.6), ('cejas', 'pena'), False)
if BARBA: pieza('barba', barba, (-9.8, -14.5, -5), (9.8, 5, 11), .14, 40000, PEL, 'cabeza', dict(rug=.65), ('mandibula', 'cerrar', 'redondo', 'ancho', 'sonrisa'))
if CHAQUETA: pieza('camisa', camisa2, (-14, -80, -14), (14, -8, 9), .30, 9000, P['ropa2'], 'columna', dict(rug=.85, velo=.4))
X_ = MUN[0] + 8
if P.get('capucha'):
    pieza('ropa', jersey, (-X_, CAD[1] - 12, -17), (X_, 15, 13), .36, 90000, color_sudadera, 'piel', dict(rug=.95, velo=.35), pesos=pesos_jersey)
    def cordones(p):
        d = None
        for s_, y1 in ((-1, -40), (1, -37)):
            pts = []
            for y_, x_ in ((-12.6, 3.3), (-16.5, 3.5), (-22, 3.1), (-29, 3.5), (y1, 3.2)):
                zz = np.linspace(16, -2, 1801); vv = jersey(np.stack([np.full_like(zz, s_ * x_), np.full_like(zz, y_), zz], -1)); pts.append(V(s_ * x_, y_, zz[np.argmax(vv < 0)] + .30))
            x = curva(p, pts, [.27] * 5, .2); x = une(x, cap(p, pts[-1], pts[-1] + V(0, -1.7, .05), .46, .42), .05); d = x if d is None else np.minimum(d, x)
        return d + .012 * np.sin(p[..., 1] * 7)
    def w_pecho(v): w = np.zeros((len(v), 16)); w[:, 15] = 1; return w
    pieza('cordones', cordones, (-5, -45, -2), (5, -10, 14), .14, 9000, (.80, .80, .78), 'piel', dict(rug=.8, velo=.2), pesos=w_pecho, ao=False)
else: pieza('ropa', jersey, (-48, -84, -14), (48, -8, 12), .33, 46000, P['ropa'], 'piel', dict(rug=.92, velo=.5, punto=P.get('punto', .0085 if N_ else .0065)), pesos=pesos_jersey)
pieza('pantalon', pantalon, (-20, -ALT + 5, -14), (20, CAD[1] + 12, 12), .42, 16000, P.get('pantalon', (.030, .036, .058) if N_ else (.075, .055, .042)), 'piel', dict(rug=.9, velo=.3), pesos=pesos_pantalon, ao=False)
pieza('zapato', zapato, (-6, -9.5, -8), (6, 6, 19), .22, 9000, P.get('zapato', (.20, .022, .018) if N_ else (.11, .05, .028)), 'pie', dict(rug=.35 if N_ else .8, barniz=.4 if N_ else 0, velo=0 if N_ else .5), ao=False)
for f_ in ('relajada', 'abierta') + (('indice', 'garra') if PEC else ()): pieza('mano-' + f_, mano(f_), (-9 if not PEC else -20, -19 if not PEC else -30, -7), (4, 3.5, 11 if not PEC else 14), .15, 14000, color_mano, 'muneca', dict(rug=.5, piel=1), ao=False)
if not N_ or 'falda' in P: pieza('manta', manta, (-26, -46, -14), (26, 12, 60), .5, 18000, P.get('falda', (.085, .028, .036)), 'cadera', dict(rug=.95, velo=.6, punto=.012), ao=False)
if QUIEN == 'amparo':                                                                                  # pendientes de perla y botones
    per = lambda p: np.minimum(L(par(p) - V(P['ancho'] + 1.05, -2.35, -.2)) - .52, L(par(p) - V(P['ancho'] + .85, -1.75, -.35)) - .24); pieza('pendientes', per, (-9, -4, -2), (9, 0, 2), .10, 3000, (.80, .74, .64), 'cabeza', dict(rug=.18, barniz=1), ao=False)
    zt = {y: next(z for z in np.linspace(14, 0, 1401) if jersey(V(1.5, y, z)[None])[0] < 0) for y in (-36, -44, -52, -60)}; bot = lambda p: np.min([elip(p, (1.5, y, z + .05), (.85, .85, .32)) for y, z in zt.items()], 0); pieza('botones', bot, (0, -62, 0), (3, -34, 14), .10, 3000, (.30, .19, .10), 'columna', dict(rug=.35, barniz=.5), ao=False)
y, z = LS[4][1], LS[4][2]
if ANB > 3:                                                                                              # dientes separados, arriba y abajo
    def diente(p, arriba):
        d = None
        for j, a_ in enumerate(np.linspace(-1.02, 1.02, 8) if arriba else np.linspace(-.92, .92, 7)):
            c = V(math.sin(a_) * 3.55, (y - .18 if arriba else LI[4][1] + .10) + .30 * abs(a_)**2 * (1 if arriba else 1), z - 3.35 + math.cos(a_) * 2.75); c[1] += P.get('sonrisa', 1) * .70 * math.exp(-((abs(c[0]) - ANB) / 2.3)**2); q_ = p - c; u = q_[..., 0] * math.cos(a_) - q_[..., 2] * math.sin(a_); w_ = q_[..., 0] * math.sin(a_) + q_[..., 2] * math.cos(a_); h_ = (.78 if arriba else .62) * (1 + .12 * math.sin(j * 2.3)); an_ = .20 * (1 + .20 * math.sin(j * 1.7 + 1)); t_ = q_[..., 1] + (.25 if arriba else -.25)
            x = L(np.stack([np.maximum(np.abs(u) - an_ * (1 - .12 * t_ * (-1 if arriba else 1)), 0), np.maximum(np.abs(t_) - h_, 0), np.maximum(np.abs(w_) - .12, 0)], -1)) - .13; d = x if d is None else np.minimum(d, x)
        return d
    for n_, ar in (('dientes', True), ('dientes-abajo', False)): pieza(n_, lambda p, ar=ar: diente(p, ar), (-5.5, -9, -2), (5.5, 1.6, 9), .07, 9000, (.56, .52, .40), 'cabeza', dict(rug=.28), () if ar else ('mandibula',), False)
else: pieza('dientes', lambda p: np.maximum(np.abs(L(np.stack([p[..., 0], (p[..., 2] - z + 3.4) * .9], -1)) - 2.35) - .25, np.abs(p[..., 1] - (y + (.02 if FINO else .30))) - .46) - .1, (-4, y - 2, z - 3.3), (4, y + 1.5, z + 1), .12, 2500, (.62, .58, .50), 'cabeza', dict(rug=.25), (), False)
k_ = LI[4]; pieza('lengua', lambda p: elip(p, (0, k_[1] - .15, k_[2] - 2.6), (1.5, .55, 1.9)), (-3, k_[1] - 2, k_[2] - 5), (3, k_[1] + 2, k_[2] + 1), .14, 1500, (.30, .06, .055), 'cabeza', dict(rug=.35), ('mandibula',), False)
a = np.r_[np.linspace(0, .9, 46), np.linspace(.95, math.pi, 30)]; b = np.linspace(0, 2 * math.pi, 65)[:-1]; A, B = np.meshgrid(a, b, indexing='ij'); u = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3); N = len(b)
F = np.array([t for i in range(len(a) - 1) for j in range(N) for t in ((i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N), (i * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N))]); an = A.ravel(); ii = np.array(P['iris'])
ray = (.75 + .5 * (np.sin(B.ravel() * 16) * .5 + .5))[:, None]; co = np.where((an < .235)[:, None], V(.004, .004, .005), np.where((an < .50)[:, None], ii * ray * (.55 + 1.7 * (np.maximum(an - .235, 0) / .27)[:, None]), np.where((an < .555)[:, None], ii * .22, V(.66, .63, .60))))
parte('ojo', u * OR * .985, F, u, co, 'ojo', dict(rug=.06, barniz=1))
os.makedirs(SAL, exist_ok=True); datos = b''.join(binario); open(SAL + '/modelo.bin', 'wb').write(datos)
json.dump(dict(nombre=QUIEN.capitalize().replace('Tomas', 'Tomás'), origen='Creado por código: fabricas/personajes/personaje.py', licencia='Propio', modelo='modelo.bin', ojos=[[-OX / 100, OY / 100, OZ / 100], [OX / 100, OY / 100, OZ / 100]], cuello=[0, -.085, -.02], reposo=dict(parpado=P.get('parpado', .26)), altura=ALT / 100, tobillo=.085,
    huesos=dict(orden=HUES, **(dict(pecho=[0, PEC / 100, -.03]) if PEC else {}), cuello=[0, -.085, -.02], columna=[0, (CAD[1] + 4) / 100, -.03], cadera=[0, CAD[1] / 100, CAD[2] / 100], hombro=(HOM / 100).tolist(), abre=ABRE, brazo=[B1 / 100, B2 / 100], muslo=[CAD[0] / 100, 0, 0], pierna=[float(-(ROD - CAD)[1]) / 100, float(-(TOB - ROD)[1]) / 100]), partes=partes), open(SAL + '/personaje.json', 'w'), ensure_ascii=False, indent=1)
print('total', round(len(datos) / 1e6, 1), 'MB')
