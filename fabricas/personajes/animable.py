"""Segunda parte de personaje.py: convierte el personaje en un modelo animable.
Una sola malla por pieza y una lista de deformaciones. Lo ejecuta personaje.py, que aporta formas y colores."""
import json, os, pickle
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
    q = np.stack([np.abs(v[:, 0]) - ANB, v[:, 1] - MEDIO], -1); k = np.exp(-(q**2).sum(-1) / 1.7**2) * rampa(v[:, 2], 1.0, 3.5); m = np.exp(-((np.abs(v[:, 0]) - 4.1)**2 + (v[:, 1] + 1.6)**2) / 2.0**2) * rampa(v[:, 2], 1, 3.5)
    o = v.copy(); o[:, 1] += .62 * k + .28 * m; o[:, 0] += np.sign(v[:, 0]) * .28 * k; o[:, 2] += .18 * m - .12 * k; return o
def parpado(v, f):
    """Baja el párpado superior girándolo sobre el ojo. f=1: cerrado."""
    o = v.copy()
    for s in (-1, 1):
        q = v - V(s * OX, OY, OZ); r = L(q); lado = np.clip(s * q[:, 0] / OR, -1.1, 1.1); ang = np.arctan2(q[:, 1], q[:, 2])
        ar = AR0 - G['parpado'] * 1.05 - .30 * lado**2 + .06 * lado; ab = AB0 + .22 * lado**2 + .10 * G['parpado']; fin = ar + (ab + .035 - ar) * f; tope = 1.95
        a2 = np.where(ang > ar, fin + (ang - ar) / (tope - ar) * (tope - fin), np.where(ang > ab, ab + (ang - ab) / np.maximum(ar - ab, .05) * (fin - ab), ang)); a2 = np.where((ang > tope) | (ang < -1.6), ang, a2)
        # el borde inferior sube un poco para encontrarse con el de arriba
        peso = rampa(r, OR + 1.5, OR + .36) * rampa(r, OR - .45, OR - .2) * rampa(np.abs(q[:, 0]), OR * 1.22, OR * .96) * rampa(q[:, 2], -.6, .2); d = (a2 - ang) * peso
        w = rot_x(v, (0, OY, OZ), -d); m = np.abs(d) > 1e-4; o[m] = w[m]
    return o
def frente(v, dy_in, dy_out):
    q = np.abs(v[:, 0]); t = np.clip((q - 1.0) / 3.9, 0, 1); k = np.exp(-(np.maximum(np.abs(v[:, 1] - 3.6 - CEY) - .5, 0) / 1.15)**2) * rampa(v[:, 2], 2.5, 5) * np.exp(-(np.maximum(q - 4.6, 0) / 1.2)**2)
    o = v.copy(); dy = (dy_in * (1 - t)**1.3 + dy_out * t) * k; o[:, 1] += dy; o[:, 2] -= .16 * dy * np.maximum(v[:, 1] - 2.4 - CEY, 0) * .5; return o
DEF = {'mandibula': mandibula, 'cerrar': cerrar, 'redondo': redondo, 'ancho': ancho, 'sonrisa': sonrisa, 'parpado50': lambda v: parpado(v, .5), 'parpado100': lambda v: parpado(v, 1.), 'cejas': lambda v: frente(v, .75, .75), 'pena': lambda v: frente(v, 1.0, -.22)}

# ---- Cara elástica: deformaciones de dibujo animado, para los personajes con "elastico" ----
def ojazo(v):
    o = v.copy()                                                                                   # el ojo entero crece un 30 % y empuja lo que tiene alrededor
    for s in (-1, 1): q = v - V(s * OX, OY, OZ); o += q * (.30 * rampa(L(q), OR * 2.0, OR * 1.05) * rampa(q[:, 2], -2.8, -.2))[:, None]
    return o
def bocaza(v): w, s, p = zona(v); k = cerca_boca(v, 2.6, 4.5) * rampa(s, .4, -2.2); o = rot_x(v, (0, -.6, -1.8), w * .16); o[:, 1] -= 1.9 * w; o[:, 0] *= 1 + .10 * k; return o
def mofletes(v): q = par(v); k = np.exp(-(((q - V(4.6, -3.3, 4.4)) / V(3.0, 2.9, 4.6))**2).sum(-1)**1.4) * rampa(v[:, 1], -9.5, -6.5); o = v.copy(); o[:, 0] += np.sign(v[:, 0]) * 1.6 * k * rampa(q[:, 0], .6, 3.4); o[:, 2] += (.35 if QUIEN == 'vega' else .8) * k; return o      # con gafas, los mofletes crecen a lo ancho
def mueca(v): k = cerca_boca(v, 3.4, 2.6); o = v.copy(); o[:, 0] += .95 * k; o[:, 1] += .26 * v[:, 0] * k; o[:, 2] -= .035 * (o[:, 0]**2 - v[:, 0]**2) * k; return o
def ondas(v): k = cerca_boca(v, 2.2, 1.6); o = v.copy(); o[:, 1] += .34 * np.sin(v[:, 0] * 3.5) * k; return o
def una_ceja(v, s): w = frente(v, 1.0, 1.15); return v + (w - v) * rampa(v[:, 0] * s, -.4, 1.0)[:, None]
def achina(v):
    o = v.copy()                                                                                   # párpado de abajo hacia arriba: ojos que sonríen o que sospechan
    for s in (-1, 1):
        q = v - V(s * OX, OY, OZ); r = L(q); lado = np.clip(s * q[:, 0] / OR, -1.1, 1.1); ang = np.arctan2(q[:, 1], q[:, 2]); ab = AB0 + .22 * lado**2 + .10 * G['parpado']
        d = .40 * np.clip((ang + 1.55) / (ab + 1.55), 0, 1) * (ang < ab + .06) * rampa(r, OR + 1.5, OR + .36) * rampa(r, OR - .45, OR - .2) * rampa(np.abs(q[:, 0]), OR * 1.22, OR * .96) * rampa(q[:, 2], -.6, .2); w = rot_x(v, (0, OY, OZ), -d); m = d > 1e-4; o[m] = w[m]
    return o
def pupila(v): a = np.arccos(np.clip(v[:, 2] / (OR * .985), -1, 1)); b = np.interp(a, [0, .235, .555, .95, math.pi], [0, .41, .62, .95, math.pi]); k = np.where(a > 1e-5, np.sin(b) / np.maximum(np.sin(a), 1e-6), 1); return np.stack([v[:, 0] * k, v[:, 1] * k, np.cos(b) * OR * .985], -1)
def sonrisa2(v): return v + (sonrisa(v) - v) * np.array([2.6, 1.75, 1.3])
if ELAS: DEF.update(sonrisa=sonrisa2, ojazo=ojazo, bocaza=bocaza, mofletes=mofletes, mueca=mueca, ondas=ondas, cejaI=lambda v: una_ceja(v, 1), cejaD=lambda v: una_ceja(v, -1), achina=achina)
ELAS_C = ('ojazo', 'cejaI', 'cejaD') if ELAS else ()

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
ROD = V(CAD[0] + .3, -(ALT - P.get('rodilla', 43.5)), -2.0); TOB = V(ROD[0] + .1, -(ALT - 8.5), -3.6); RB = (4.1, 3.5, 3.0 if TRAJE else 2.55) if N_ else (4.9, 4.3, 3.3)
def estira(y): return np.where(y < -20, -20 + (y + 20) / EST, y)
def torso(p):
    if EST != 1 or GRU != 1: p = p.copy(); p[..., 1] = estira(p[..., 1]); p[..., 0] = p[..., 0] / GRU; p[..., 2] = (p[..., 2] + 3) / (1 + (GRU - 1) * .7) - 3
    if N_: d = une(elip(p, (0, -27, -3), (9.0, 13.5, 7.9)), elip(p, (0, -47, -3), (8.7, 25.5, 7.4)), 5.0); return une(d, elip(p, (0, -63, -3), (9.6, 12, 7.8)), 4.0)
    d = une(elip(p, (0, -28, -3), (15.6, 14.5, 9.8)), elip(p, (0, -52, -1.8), (15.6, 29, 11.2)), 5.0); return d
def pliegues(p, a): return (.45 if TRAJE else 1) * a * np.sin(p[..., 1] * .9 + 1.7 * np.sin(p[..., 0] * .4 + p[..., 2] * .3)) * np.sin(p[..., 1] * .37 + p[..., 0] * .25)
def jersey(p):
    q = par(p); d = une(torso(p), cap(q, (3.5, -15.9, -3), HOM, 3.2 * AN if N_ else 4.0, RB[0]), 3.2); b = une(cap(q, HOM, COD, RB[0], RB[1]), cap(q, COD, MUN, RB[1], RB[2]), .8)
    t = (q - HOM) @ DB; b = b + (.02 if TRAJE else .08) * np.sin(t * .95 + .8 * np.sin(q[..., 2] * .8)) * rampa(t, 4, 14); puno = np.maximum(cap(q, MUN - DB * 3.4, MUN + DB * .4, RB[2] + .35, RB[2] + .2), t - (B1 + B2 + .6)); d = une(d, b, 2.4); d = d if TRAJE == 'sastre' else une(d, puno, .5)
    d = np.maximum(d + pliegues(p, .05), -(estira(p[..., 1]) + (70 if N_ else 78)))                             # bajo
    c = (estira(p[..., 1]) + (68.6 if N_ else 76.6)); d = d if TRAJE == 'sastre' else une(d, np.maximum(torso(p) - .55, np.abs(c) - 1.5), .5)
    if TRAJE: return cortar(p, q, d)
    if CHAQUETA:
        v = q[..., 0] - np.clip((p[..., 1] + 31) * .34, .15, 9); a = np.where(p[..., 2] > -4, .55 * rampa(v, 0, .5) * (1 - rampa(v, 1.5, 2.3)), 0)
        return np.maximum(np.where(p[..., 2] > -4, -une(-(d - a), v, .5), d), -(L(np.stack([p[..., 0], p[..., 2] + 2.4], -1)) - 5.2))
    if P.get('escote'): return cuello_redondo(p, d)
    t = np.sqrt((L(np.stack([p[..., 0], (p[..., 2] + 2.4) * 1.06], -1)) - 4.6)**2 + (p[..., 1] + 13.2 + .10 * (p[..., 2] + 2.4))**2) - 1.15; a = np.arctan2(p[..., 0], p[..., 2] + 2.4); return une(d, t - .10 * np.cos(a * 34), .35)
def cortar(p, q, d):
    """Chaqueta de traje con solapas, o mono de trabajo con cremallera, cuello y bolsillo."""
    y, z = p[..., 1], p[..., 2]; bot, pend, tope = (-39, .235, 6.4) if TRAJE == 'sastre' else (-27.5, .42, 5.6); v = q[..., 0] - np.clip((y - bot) * pend, .03, tope); al = np.clip((y - bot) * (.21 if TRAJE == 'sastre' else .36), 0, 4.6 if TRAJE == 'sastre' else 3.4)
    if TRAJE == 'sastre': al = al * (1 - .55 * np.exp(-((y + 22.5 + .25 * v) / .75)**2)); al = al * rampa(y, -13.5, -16.5) + 1.6 * rampa(y, -16.5, -13.5)
    a = .62 * rampa(v, -.1, .4) * (1 - rampa(v, al - .35, al + .20)) * (al > .25)
    if TRAJE == 'mono':
        b = np.maximum(np.abs(p[..., 0] - 6.0) - 2.7, np.abs(estira(y) + 31) - 2.9); a = a + .34 * (1 - rampa(b, -.12, .12)) + .16 * (1 - rampa(np.maximum(np.abs(p[..., 0] - 6.0) - 2.9, np.abs(estira(y) + 28.7) - .75), -.1, .1))
        a = a + .30 * (1 - rampa(np.abs(q[..., 0] - .75), .5, .75)) * (y < bot + 1)                          # tapeta de la cremallera
    if TRAJE == 'sastre': b = np.maximum(np.abs(q[..., 0] - 5.6) - 2.6, np.abs(estira(y) + 55 + .12 * q[..., 0]) - .9); a = a + .28 * (1 - rampa(b, -.12, .12)); a = a - .30 * np.exp(-((L(p - V(0, 0, 0)) * 0 + p[..., 0]) / .16)**2) * (y < bot)
    fr = z > -4; a = a * rampa(z, -4, -2.6); return np.maximum(np.where(fr, -une(-(d - a), v, .55), d), -(L(np.stack([p[..., 0], z + 2.4], -1)) - (4.7 if TRAJE == 'mono' else 5.2)))
def camisa2(p): return np.maximum(np.minimum(camisa(p), torso(p) + .9), np.abs(p[..., 0]) - 6.6) if N_ else np.minimum(camisa(p), elip(p, (0, -50, -1.8), (14.4, 27, 10.4)))
def pantalon(p):
    q = par(p); k = 1. if N_ else 1.22; d = une(elip(p, (0, CAD[1] + 2, -3), (8.5 * k, 9.5, 6.6 * k)), une(cap(q, CAD, ROD, 5.6 * k, 4.6 * k), cap(q, ROD, TOB + V(0, 1.5, 0), 4.6 * k, 4.3 * k), 1.0), 2.5)
    return np.maximum(d + pliegues(p, .09), -(p[..., 1] - TOB[1] - P.get('bajo', 1.0)))
def zapato(p):                                                                                          # origen en el tobillo, mira a +Z; suela en y = -8.5
    k = 1. if N_ else 1.14; d = une(elip(p, (0, -5.0, 9.0), (3.9 * k, 3.1, 6.2 * k)), elip(p, (0, -4.6, .2), (3.4 * k, 4.6, 4.9 * k)), 3.0); d = une(d, cap(p, (0, -3, -.4), (0, 2.6, -.4), 3.1 * k, 3.1 * k), 1.4)
    d = quita(d, elip(p, (0, 3.2, -.4), (2.6 * k, 2.6, 2.6 * k)), .3); s_ = np.maximum(une(elip(p, (0, -7.4, 9.2), (4.3 * k, 1.6, 6.7 * k)), elip(p, (0, -7.4, .2), (3.8 * k, 1.6, 5.2 * k)), 2.6), -(p[..., 1] + 8.45)); return une(np.maximum(d, -(p[..., 1] + 8.2)), s_, .12)
KM = P.get('mano', .92 if N_ else 1.16)
CURVA = dict(relajada=lambda i: (.26 + .11 * i, .5 + .07 * i, .4), abierta=lambda i: (.03, .06, .05), agarre=lambda i: (.55, 1.05, .95), tubo=lambda i: (.22, .62, .62), puntero=lambda i: (.04, .10, .06) if i == 0 else (1.0, 1.45, 1.0))   # cuánto se dobla cada dedo
PULGAR = dict(relajada=((-.4, -2.0, 2.2), (-1.0, -4.1, 4.0), (-1.6, -6.3, 4.7), (-2.1, -8.1, 4.8)), abierta=((-.3, -2.0, 2.2), (-.5, -3.9, 4.4), (-.6, -5.7, 6.0), (-.6, -7.2, 7.1)), agarre=((-.4, -2.0, 2.2), (-1.9, -3.5, 3.5), (-3.9, -4.3, 3.4), (-5.6, -5.3, 2.7)),
    tubo=((-.4, -2.0, 2.2), (-1.5, -3.2, 4.0), (-3.4, -4.0, 4.6), (-5.4, -4.7, 4.3)), puntero=((-.4, -2.0, 2.2), (-1.7, -4.0, 3.5), (-3.0, -6.0, 3.0), (-3.5, -7.8, 1.9)))
def mano(forma):
    """Mano derecha del personaje en x > 0: origen en la muñeca, dedos hacia -Y, palma hacia -X, pulgar hacia +Z."""
    k = KM; g = P.get('dedo', 1. if N_ else 1.22); D = []
    for i, (z, l) in enumerate(((2.5, 6.6), (.85, 7.3), (-.8, 6.9), (-2.35, 5.5))):
        c = CURVA[forma](i); a = 0; p = V(-.25, -7.2 + .25 * abs(i - 1), z * (1 if forma == 'relajada' else 1.12)); pts = [p]; ab = (z / 2.5) * (.05 if forma == 'relajada' else .16)
        for q, f in zip(c, (.45, .31, .24)): a += q; p = p + V(-math.sin(a), -math.cos(a), math.sin(ab)) * l * f; pts.append(p)
        D.append((pts, [.82 * g, .76 * g, .68 * g, .56 * g]))
    t = [V(*x) for x in PULGAR[forma]]
    def f(p):
        p = p / k; d = elip(p, (0, -4.5, 0), (1.25 * g, 4.3, 3.5)); d = une(d, cap(p, (0, .3 if TRAJE else 1.5, -.1), (0, -2.5, 0), 1.62 * g, 1.75 * g), 1.4); d = quita(d, L(p - V(-2.6, -4.8, -.3)) - 1.7, .9)
        for pts, rr in D: d = une(d, curva(p, [V(.05, -5.2, pts[0][2] * .8)] + pts, [.8 * g] + rr, .12), .42)
        return une(d, curva(p, t, [1.15 * g, 1.02 * g, .86 * g, .66 * g], .2), .7) * k
    return f
def color_mano(v):
    c = np.broadcast_to(np.array(P['piel']), v.shape).copy(); y = v[:, 1] / KM; return c + (np.array(P['rubor']) - c) * (.30 * rampa(y, -9, -13))[:, None]
def manta(p):
    if N_: p = p / np.array([.86, .97, .90])
    """Sentado: origen en la cadera, muslos hacia +Z, suelo en y = -56."""
    d = une(cap(par(p), (7, 0, -2), (9, -1.5, 41), 8.8, 7.4), cap(p, (0, 1, -2), (0, 0, 41), 8.8, 7.2), 6); d = une(d, une(cap(par(p), (9, -2, 42), (10, -44, 44), 7.0, 8.6), cap(p, (0, -2, 42), (0, -44, 44), 6.6, 8.2), 6), 5)
    a = np.arctan2(p[..., 0], p[..., 2] - 34); return np.maximum(d + .55 * np.sin(a * 13 + p[..., 1] * .05) * rampa(p[..., 1], -4, -26) + .22 * np.sin(p[..., 0] * .7 + p[..., 2] * .35), -(p[..., 1] + 45))
HUES = ['columna', 'cuello', 'brazoI', 'codoI', 'munecaI', 'brazoD', 'codoD', 'munecaD', 'cadera', 'musloI', 'rodillaI', 'pieI', 'musloD', 'rodillaD', 'pieD']
def pesos_jersey(v):
    w = np.zeros((len(v), 15)); q = par(v); t = (q - HOM) @ DB; lat = q[:, 0] - (HX - 1.0) + (q[:, 1] + 19) * -.10; b = rampa(lat, -3.4, 3.4) * rampa(jer_brazo(q), 5.0, 1.2); c = rampa(t, B1 - 4.2, B1 + 4.2)
    for s, i in ((1, 2), (-1, 5)): m = (v[:, 0] * s > 0); w[m, i] = (b * (1 - c))[m]; w[m, i + 1] = (b * c)[m]
    k = rampa(estira(v[:, 1]), -60, -72); w[:, 0] = (1 - b) * (1 - k); w[:, 8] = (1 - b) * k; return w
def jer_brazo(q): return une(cap(q, HOM, COD, RB[0], RB[1]), cap(q, COD, MUN, RB[1], RB[2]), .8)
def pesos_pantalon(v):
    w = np.zeros((len(v), 15)); a = rampa(v[:, 1], CAD[1] + 5, CAD[1] - 7); c = rampa(v[:, 1], ROD[1] + 5, ROD[1] - 5); m = rampa(v[:, 0], -1.2, 1.2)
    for f, i in ((m, 9), (1 - m, 12)): w[:, i] = f * a * (1 - c); w[:, i + 1] = f * a * c
    w[:, 8] = 1 - a; return w
def cuatro(w): i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); x = np.round(x / x.sum(1, keepdims=True) * 255); x[:, 0] += 255 - x.sum(1); return i, x
VEC = [piel, jersey, pelo] + (([barba] if BARBA else []) + ([camisa2] if CHAQUETA else []))
binario, partes = [], []
def mete(a, t): b = np.ascontiguousarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); i = sum(map(len, binario)); binario.append(b); return i
def parte(nombre, v, f, n, col, hueso, mat, defs=(), pesos=None, col2=None):
    p = dict(nombre=nombre, n=len(v), i=len(f) * 3, hueso=hueso, **mat, pos=mete(v / 100, '<f4'), nor=mete(np.round(n * 127), 'i1') , col=mete(np.clip(np.sqrt(np.clip(np.broadcast_to(col, v.shape), 0, 1)) * 255, 0, 255), 'u1'), ind=mete(f, '<u4'), defs=[])
    if col2 is not None: p['col2'] = mete(np.clip(np.sqrt(np.clip(col2, 0, 1)) * 255, 0, 255), 'u1')   # segunda cara: la misma piel descansada
    if pesos is not None: i, x = cuatro(pesos(v)); p['hue'] = mete(i, 'u1'); p['pes'] = mete(x, 'u1')
    b0 = nor_malla(v, f)
    for d in defs:
        w = DEF[d](v); dv = w - v; m = np.abs(dv).max()
        if m < 1e-3: continue
        n2 = n + nor_malla(w, f) - b0; n2 /= np.maximum(L(n2), 1e-6)[:, None]; e = m / 100 / 32000
        p['defs'].append(dict(nombre=d, escala=e, pos=mete(np.round(dv / 100 / e), '<i2'), nor=mete(np.round((n2 - n) * 63), 'i1')))
    partes.append(p); print(nombre, len(v), 'puntos', [d['nombre'] for d in p['defs']], flush=True)
def pieza(nombre, f, lo, hi, paso, meta, col, hueso, mat, defs=(), ao=True, tapa=None, pesos=None):
    # Para retocar deprisa: PIEZAS=pelo,cejas rehace solo esas y toma las demás de la última vez
    g_ = f'.cache/personajes/{QUIEN}-{nombre}.pkl'; solo = os.environ.get('PIEZAS')
    if solo is not None and nombre not in solo.split(',') and os.path.exists(g_): v, c, n, k = pickle.load(open(g_, 'rb'))
    else:
        v, c = malla(f, lo, hi, paso); v, c = quitar(v, c, tapa(v)) if tapa else (v, c); v, c = simplificar(v, c, meta); v = pulir(f, v); n = normales(f, v); k = col(v) if callable(col) else np.broadcast_to(np.array(col), v.shape)
        if ao: k = k * oclusion(v, n)[:, None] ** np.array([.8, 1.05, 1.15])
        os.makedirs('.cache/personajes', exist_ok=True); pickle.dump((v, c, n, np.array(k)), open(g_, 'wb'))
    k2 = None
    if nombre == 'piel' and 'ojeras' in P: quita_ = {x: P.pop(x) for x in ('ojeras', 'sombra') if x in P}; k2 = color_piel(v); P.update(quita_); k2 = k * k2 / np.maximum(color_piel(v), 1e-4)
    parte(nombre, v, c, n, k, hueso, mat, defs, pesos, k2)
T_ = list(DEF); PEL = np.array(P['pelo'])
pieza('piel', piel, (-10.5, -16, -11), (10.5, 12.5, 12), PASO, 10**9, color_piel, 'cuello', dict(rug=.48, piel=1), T_, tapa=lambda v: (pelo(v) < -.35) | (jersey(v) < -.5) | ((v[:, 2] < 0) & (L(v - V(0, 1, 0)) < 5.5)))
pieza('pelo', pelo, (-13, -9, -14), (13, 14, 10) if PEINADO in ('rizos', 'calva') else (13, 17.5, 12), (.13 if ELAS else .16), 90000 if PEINADO == 'mopa' else 42000, PEL, 'cabeza', dict(rug=dict(rizos=.40, flequillo=.42, melena=.27, mopa=.55).get(PEINADO, .6)))
pieza('cejas', cejas, (-6, 1, 3), (6, 8.5, 9.5), .07 if ELAS else .10, 9000 if ELAS else 5000, PEL * (.75 if QUIEN == 'tomas' else 1), 'cabeza', dict(rug=.6), ('cejas', 'pena') + ELAS_C, False)
if BARBA: pieza('barba', barba, (-9.8, -14.5, -5), (9.8, 5, 11), .14, 40000, PEL, 'cabeza', dict(rug=.65), ('mandibula', 'cerrar', 'redondo', 'ancho', 'sonrisa'))
if CHAQUETA: pieza('camisa', camisa2, (-14, -80, -14), (14, -8, 9), .16 if TRAJE else .30, 60000 if TRAJE == 'mono' else 20000 if TRAJE else 9000, (lambda v: np.where((np.sin(v[:, 1] * 2.1) > .1)[:, None], np.array(P['ropa2']), V(.72, .20, .035))) if TRAJE == 'mono' else P['ropa2'], 'columna', dict(rug=.85, velo=.4))
pieza('ropa', jersey, (-48, -84, -14), (48, -8, 12), .24 if TRAJE else .33, 70000 if TRAJE else 46000, P['ropa'], 'piel', dict(rug=.92, velo=.5, punto=.0085 if N_ else .0065) if not TRAJE else dict(rug=.72 if TRAJE == 'sastre' else .86, velo=.45), pesos=pesos_jersey)
pieza('pantalon', pantalon, (-20, -ALT + 5, -14), (20, CAD[1] + 12, 12), .42, 16000, P.get('pantalon', (.030, .036, .058) if N_ else (.075, .055, .042)), 'piel', dict(rug=.9, velo=.3), pesos=pesos_pantalon, ao=False)
pieza('zapato', zapato, (-6, -9.5, -8), (6, 6, 19), .22, 9000, P.get('zapato', (.20, .022, .018) if N_ else (.11, .05, .028)), 'pie', dict(rug=.35 if N_ else .8, barniz=.4 if N_ else 0, velo=0 if N_ else .5), ao=False)
for f_ in ('relajada', 'abierta') + (('agarre', 'tubo', 'puntero') if ELAS else ()): pieza('mano-' + f_, mano(f_), (-9, -19, -7), (4, 3.5, 11), .15, 14000, color_mano, 'muneca', dict(rug=.5, piel=1), ao=False)
if not N_ or 'falda' in P: pieza('manta', manta, (-26, -46, -14), (26, 12, 60), .5, 18000, P.get('falda', (.085, .028, .036)), 'cadera', dict(rug=.95, velo=.6, punto=.012), ao=False)
if QUIEN == 'vega':                                                                                    # gafas grandes, pestañas, pendientes y botones
    ZG = 8.95; CG, RG = (3.55, .55), (3.25, 3.0)
    def marco(p, r): q = par(p); u, w = (q[..., 0] - CG[0]) / RG[0], (q[..., 1] - CG[1]) / RG[1]; return ((np.abs(u)**2.9 + np.abs(w)**2.9)**(1 / 2.9) - 1) * 3.1, p[..., 2] - ZG + .035 * q[..., 0]**2
    def gafas(p): q = par(p); a, z_ = marco(p, 0); d = np.sqrt(a**2 + (z_ * .9)**2) - .33; d = une(d, curva(q, [V(0, 1.25, ZG + .1), V(.45, 1.15, ZG), V(.75, .8, ZG - .05)], [.27, .27, .27]), .15); return une(d, curva(q, [V(6.75, 1.3, ZG - 1.7), V(7.6, 1.35, ZG - 2.6), V(7.9, 1.2, 3), V(7.6, .8, -1)], [.33, .30, .24, .22]), .2)
    pieza('gafas', gafas, (-9, -4, -2), (9, 5, 10), .11, 16000, (.30, .012, .028), 'cabeza', dict(rug=.16, barniz=1), ao=False)
    def cristal(p): a, z_ = marco(p, 0); return np.maximum(np.maximum(a + .15, np.abs(z_) - .07), -par(p)[..., 0])
    pieza('cristales', cristal, (-8, -4, 5), (8, 5, 10), .12, 5000, (1, 1, 1), 'cabeza', dict(rug=.04, vidrio=1), ao=False)
    def pestanas(p):
        q = par(p); d = None
        for i, l in enumerate(np.linspace(-.72, .98, 9)):
            e = AR0 - G['parpado'] * 1.05 - .30 * l * l + .06 * l; x = l * OR; r0 = math.sqrt(max(.1, (OR + .22)**2 - x * x)); la = .45 + .75 * max(0, l); A_ = V(OX + x, OY + math.sin(e) * r0, OZ + math.cos(e) * r0); B_ = A_ + V(.55 * l * la, .62 * la, .50 * la); c_ = curva(q, [A_, (A_ + B_) / 2 + V(0, -.07, .08), B_], [.14, .10, .03], .05); d = c_ if d is None else np.minimum(d, c_)
        return d
    pieza('pestanas', pestanas, (-7.5, -1, 3), (7.5, 5, 10), .07, 9000, (.004, .004, .005), 'cabeza', dict(rug=.4), ('parpado50', 'parpado100', 'ojazo'), False)
    pieza('pendientes', lambda p: L(par(p) - V(P['ancho'] + 1.2, -2.5, .4)) - .62, (-9, -4, -2), (9, 0, 2), .10, 3000, (.75, .50, .16), 'cabeza', dict(rug=.2, barniz=1), ao=False)
    zt = {y: next(z for z in np.linspace(14, 0, 1401) if jersey(V(1.3, y, z)[None])[0] < 0) for y in (-42.5, -49.5)}; pieza('botones', lambda p: np.min([elip(p, (1.3, y, z + .05), (.95, .95, .34)) for y, z in zt.items()], 0), (0, -54, 0), (3, -38, 14), .10, 3000, (.62, .40, .12), 'columna', dict(rug=.3, barniz=.6), ao=False)
if QUIEN == 'oscar':                                                                                   # auriculares, cremallera y un calcetín de cada color
    def cascos(p):
        q = par(p); r = np.sqrt((p[..., 0] / 9.5)**2 + ((p[..., 1] - 1.6) / 11.9)**2); arco = np.maximum(np.sqrt(((r - 1) * 10.6)**2 + (np.maximum(np.abs(p[..., 2] + .9) - 1.0, 0))**2) - .42, -(p[..., 1] - 1))
        x = q[..., 0] - 8.5; y_, z_ = p[..., 1] - .1, p[..., 2] + .9; rr = np.sqrt((y_ / 1.12)**2 + z_**2); copa = une(np.maximum(rr - 3.1, np.abs(x - .75) - .75) - .25, np.maximum(rr - 2.1, np.abs(x - 1.6) - .4) - .2, .3); alm = np.sqrt((rr - 2.45)**2 + (x + .45)**2) - .85; return np.minimum(une(arco, copa, .5), alm)
    def col_cascos(v): x = np.abs(v[:, 0]) - 8.5; rr = np.sqrt(((v[:, 1] - .1) / 1.12)**2 + (v[:, 2] + .9)**2); c = np.where(((rr < 3.6) & (x > -.05))[:, None], V(.80, .20, .015), V(.022, .022, .028)); return np.where(((rr < 2.2) & (x > 1.55))[:, None], V(.80, .72, .55), c)
    pieza('auriculares', cascos, (-12, -5, -6), (12, 15, 5), .15, 10**9, col_cascos, 'cabeza', dict(rug=.35, barniz=.4), ao=False)
    zz = [(y, next(z for z in np.linspace(14, 0, 1401) if jersey(V(.7, y, z)[None])[0] < 0)) for y in np.linspace(-28.5, CAD[1] + 14, 24)]
    pieza('cremallera', lambda p: np.minimum(np.min([elip(p, (0, y, z - .05), (.42, .55, .30)) for y, z in np.array([(a, b) for a, b in zip(np.linspace(zz[0][0], zz[-1][0], 90), np.interp(np.linspace(zz[0][0], zz[-1][0], 90), [k[0] for k in zz][::-1], [k[1] for k in zz][::-1]))])], 0), elip(p, (0, zz[0][0] - 1.6, zz[0][1] + .35), (.55, 1.5, .22))), (-1.2, CAD[1] + 12, 0), (1.2, -26, 14), .16, 14000, (.62, .44, .16), 'columna', dict(rug=.3, barniz=.5), ao=False)
    LP = (ROD - TOB)[1]
    for l_, c1, c2 in (('I', (.80, .42, .02), (.80, .42, .02)), ('D', (.70, .05, .16), (.78, .72, .62))):
        pieza('calcetin-' + l_, lambda p: np.maximum(cap(p, (0, -LP - 1, -1.2), (0, -LP + 11, -.2), 3.0, 3.35) + .05 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 24), p[..., 1] + LP - 10.5), (-5, -LP - 5, -6), (5, -LP + 12, 5), .2, 6000, lambda v, a=c1, b=c2: np.where((np.sin((v[:, 1] + LP) * 1.9) > 0)[:, None], np.array(a), np.array(b)), 'rodilla', dict(rug=.95, velo=.4, lado=l_), ao=False)
if QUIEN == 'amparo':                                                                                  # pendientes de perla y botones
    per = lambda p: np.minimum(L(par(p) - V(P['ancho'] + 1.05, -2.35, -.2)) - .52, L(par(p) - V(P['ancho'] + .85, -1.75, -.35)) - .24); pieza('pendientes', per, (-9, -4, -2), (9, 0, 2), .10, 3000, (.80, .74, .64), 'cabeza', dict(rug=.18, barniz=1), ao=False)
    zt = {y: next(z for z in np.linspace(14, 0, 1401) if jersey(V(1.5, y, z)[None])[0] < 0) for y in (-36, -44, -52, -60)}; bot = lambda p: np.min([elip(p, (1.5, y, z + .05), (.85, .85, .32)) for y, z in zt.items()], 0); pieza('botones', bot, (0, -62, 0), (3, -34, 14), .10, 3000, (.30, .19, .10), 'columna', dict(rug=.35, barniz=.5), ao=False)
y, z = LS[4][1], LS[4][2]; KB = ANB / 2.25 if ELAS else 1
pieza('dientes', lambda p: np.maximum(np.abs(L(np.stack([p[..., 0] / KB, (p[..., 2] - z + 3.4) * .9], -1)) - 2.35) - .25, np.abs(p[..., 1] - (y + (.02 if FINO else .30))) - .46 * KB) - .1, (-4, y - 2, z - 3.3), (4, y + 1.5, z + 1), .12, 2500, (.62, .58, .50), 'cabeza', dict(rug=.25), ('mueca', 'sonrisa', 'ondas') if ELAS else (), False)
k_ = LI[4]; pieza('lengua', lambda p: elip(p, (0, k_[1] - .15, k_[2] - 2.6), (1.5, .55, 1.9)), (-3, k_[1] - 2, k_[2] - 5), (3, k_[1] + 2, k_[2] + 1), .14, 1500, (.30, .06, .055), 'cabeza', dict(rug=.35), ('mandibula',) + (('bocaza',) if ELAS else ()), False)
a = np.r_[np.linspace(0, .9, 46), np.linspace(.95, math.pi, 30)]; b = np.linspace(0, 2 * math.pi, 65)[:-1]; A, B = np.meshgrid(a, b, indexing='ij'); u = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3); N = len(b)
F = np.array([t for i in range(len(a) - 1) for j in range(N) for t in ((i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N), (i * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N))]); an = A.ravel(); ii = np.array(P['iris'])
ray = (.75 + .5 * (np.sin(B.ravel() * 16) * .5 + .5))[:, None]; co = np.where((an < .235)[:, None], V(.004, .004, .005), np.where((an < .50)[:, None], ii * ray * (.55 + 1.7 * (np.maximum(an - .235, 0) / .27)[:, None]), np.where((an < .555)[:, None], ii * .22, V(.66, .63, .60))))
if ELAS: DEF['pupila'] = pupila
parte('ojo', u * OR * .985, F, u, co, 'ojo', dict(rug=.06, barniz=1), ('pupila',) if ELAS else ())
os.makedirs(SAL, exist_ok=True); datos = b''.join(binario); open(SAL + '/modelo.bin', 'wb').write(datos)
json.dump(dict(nombre=QUIEN.capitalize().replace('Tomas', 'Tomás').replace('Oscar', 'Óscar'), origen='Creado por código: fabricas/personajes/personaje.py', licencia='Propio', modelo='modelo.bin', ojos=[[-OX / 100, OY / 100, OZ / 100], [OX / 100, OY / 100, OZ / 100]], cuello=[0, -.085, -.02], reposo=dict(parpado=P.get('parpado', .26), **P.get('reposo', {})), altura=ALT / 100, tobillo=.085, **(dict(elastico=True, cabezon=P.get('cabezon', 1)) if ELAS else {}),
    huesos=dict(orden=HUES, cuello=[0, -.085, -.02], columna=[0, (CAD[1] + 4) / 100, -.03], cadera=[0, CAD[1] / 100, CAD[2] / 100], hombro=(HOM / 100).tolist(), abre=ABRE, brazo=[B1 / 100, B2 / 100], muslo=[CAD[0] / 100, 0, 0], pierna=[float(-(ROD - CAD)[1]) / 100, float(-(TOB - ROD)[1]) / 100]), partes=partes), open(SAL + '/personaje.json', 'w'), ensure_ascii=False, indent=1)
print('total', round(len(datos) / 1e6, 1), 'MB')
