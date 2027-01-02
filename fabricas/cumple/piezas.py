"""Piezas de «El cumple de Paco»: silla, mantel, tarta, servicio, globo, gorro, vela, lápiz, cartel y margarita.
Uso: .cache/blender/bin/python fabricas/cumple/piezas.py [nombre...]   Cada pieza sale en biblioteca/objetos/cumple-<nombre> con una versión para de lejos."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from malla import *
RAIZ = os.path.join(os.path.dirname(__file__), '../..'); PASO, MESA = .62, .55
ROBLE = ['#c98a4e', '#bd7c42', '#d2965a', '#b87940']

def veta(m, eje, k):
    """Coordenadas para dibujar la veta a lo largo de cada tabla, distintas en cada una."""
    o = [eje, (eje + 1) % 3, (eje + 2) % 3]; m.d['_VETA'] = m.v[:, o] + np.array([k * 3.71, k * 1.13, k * 7.77]); return m
def tabla(w, h, d, eje, k, r=.008, **q): return veta(caja(w, h, d, r, 3, ROBLE[k % 4]), eje, k).mueve(**q)

def gorro(n=36, pelos=True, franjas=7):
    """Cono de cartulina a rayas rojas y crema que suben en espiral, con ribete y pompón."""
    al, r = .17, .068; F = 26; n += 1; a = np.arange(n) / (n - 1) * 2 * np.pi; t = np.linspace(0, 1, F); R = r * (1 - t * .965)
    m = rejilla(np.stack([R[:, None] * np.sin(a), (al * t)[:, None] * np.ones(n), R[:, None] * np.cos(a)], -1)); m.n[:n - 1] += 0; u = m.n.reshape(F, n, 3); u[:, 0] = u[:, -1] = (u[:, 0] + u[:, -1]) / 2; m.n = u.reshape(-1, 3) / np.maximum(np.linalg.norm(u.reshape(-1, 3), axis=1, keepdims=True), 1e-9); m.d['_RAYA'] = np.stack([np.repeat(t, n) * franjas, np.tile(a, F) / (2 * np.pi)], 1)
    b = tubo([(r * np.sin(x), .002, r * np.cos(x)) for x in np.linspace(0, 2 * np.pi, n + 1)], .0035, 6, '#ffd23f', False); p = elipsoide(.021, 20, 12, '#ffc21a').mueve((0, al + .006, 0)); return m, une(b, p)

def silla():
    M = []; k = 0
    def pon(*a, **q):
        nonlocal k; k += 1; M.append(tabla(*a, k, **q)); return M[-1]
    as_ = pon(.40, .038, .40, 2, r=.016, t=(0, .365, 0)); h = suave(.9, .2, np.hypot(as_.v[:, 0] / .2, as_.v[:, 2] / .2)) * (as_.v[:, 1] > .37); as_.v[:, 1] -= h * .009  # asiento un poco hundido
    for x in (-.155, .155):
        for z in (-.155, .155):
            k += 1; p = torno([(.001, 0), (.0135, .001), (.0155, .01), (.016, .06), (.0205, .1), (.0165, .125), (.0215, .15), (.0215, .24), (.0175, .29), (.0225, .312), (.0205, .352)], 14, ROBLE[k % 4]); veta(p, 1, k); M.append(p.mueve((x * 1.1, 0, z * 1.1), (-z * 22, 0, x * 22)))
    for z in (-.15, .15): pon(.30, .018, .018, 0, r=.008, t=(0, .15, z * 1.07))
    pon(.018, .018, .30, 2, r=.008, t=(.03, .15, 0))
    def atras(y): return -.178 - .05 * ((y - .36) / .5) ** 1.5 if y > .36 else -.178
    for z in (-.165, .165):
        k += 1; P = [(atras(y), y, z) for y in np.linspace(.34, .86, 16)]; p = tubo(P, np.interp(np.linspace(0, 1, 16), [0, .8, 1], [.019, .0165, .013]), 12, ROBLE[k % 4]); veta(p, 1, k); M.append(p); b = elipsoide(.019, 14, 9, ROBLE[1]).mueve((atras(.87), .872, z)); M.append(veta(b, 1, k))
    for y, al in ((.50, .05), (.62, .05), (.765, .085)):
        k += 1; s = tabla(.016, al, .32, 2, k, r=.007); s.v[:, 0] -= .022 * (1 - (s.v[:, 2] / .16) ** 2); s.v[:, 1] += .012 * (1 - (s.v[:, 2] / .16) ** 2) * (al > .06); M.append(s.mueve((atras(y) + .002, y, 0)))
    # Clavijas: dos tonos más oscuros que se ven de cerca
    for z in (-.165, .165):
        for y in (.50, .62, .765): M.append(veta(elipsoide((.004, .006, .006), 10, 6, '#7a4a22').mueve((atras(y) + .0165, y, z)), 1, 1))
    m = une(M); sombra(m, lejos=.22, rayos=44, fuerza=.85, suelo=0)
    L = [simple(.40, .038, .40, ROBLE[0]).mueve((0, .365, 0))] + [simple(.036, .35, .036, ROBLE[1]).mueve((x, .175, z)) for x in (-.16, .16) for z in (-.16, .16)] + [simple(.032, .52, .032, ROBLE[1]).mueve((-.2, .62, z), (0, 0, 5)) for z in (-.165, .165)] + [simple(.016, al, .32, ROBLE[0]).mueve((atras(y) - .01, y, 0)) for y, al in ((.50, .05), (.62, .05), (.765, .085))]
    l = une(L); sombra(l, lejos=.22, rayos=30, fuerza=.85, suelo=0); return {'madera': m}, {'madera': l}

def faldon(pt, nor, s, caida, filas, color='#fbf7ec'):
    """Tela que cuelga de un borde: pliegues que se abren hacia abajo, con dobladillo."""
    v = np.concatenate([np.linspace(0, .06, 5)[:-1], np.linspace(.06, 1, filas)]); fase = 2 * np.pi * s / PASO; on = np.sin(fase * 4 + .9 * np.sin(fase)) * .62 + .38 * np.sin(fase * 7 + 1.3); r = .016; P = np.zeros((len(v), len(s), 3))
    for i, q in enumerate(v):
        a = min(1, q / .06) * np.pi / 2; fuera = r * np.sin(a) + max(0, q - .03) ** .8 * (.030 + .026 * on); baja = r * (1 - np.cos(a)) + max(0, q - .06) * caida; P[i] = pt + nor * fuera[:, None] + np.array([0, -1, 0]) * baja
    m = rejilla(P, color=color, voltea=False); m = m if np.einsum('ij,ij->i', m.n, np.tile(nor, (len(v), 1))).mean() > 0 else Malla(m.v, m.f[:, ::-1], m.c, -m.n); m.d['_TELA'] = np.stack([np.tile(s, len(v)), np.repeat(v * caida, len(s))], 1); hondo = np.repeat(np.clip(v - .05, 0, 1), len(s)) * (1 - np.tile(on, len(v))) * .5; m.c *= (1 - .34 * np.clip(hondo, 0, 1))[:, None]; return m
def mantel():
    """Un tramo de mesa que encaja con el siguiente, y la cabecera con sus dos esquinas."""
    A, caida = .635, .36
    def tramo(n, f):
        z = np.linspace(0, -PASO, n + 1); l = []
        for sg in (-1, 1):
            o = z if sg > 0 else z[::-1]; m = faldon(np.stack([0 * o + sg * A, 0 * o + MESA, o], 1), np.array([[sg, 0, 0]] * len(o)), -o, caida, f); l.append(m)
        x = np.array([-A, -.5, -.36, -.19, 0, .19, .36, .5, A]); t = rejilla(np.stack([np.stack([x, 0 * x + MESA, 0 * x + q], 1) for q in z]), voltea=False, color='#fbf7ec'); afuera(t, (0, 0, 0), (0, 1, 0)); t.d['_TELA'] = np.stack([t.v[:, 2], t.v[:, 0]], 1); t.c *= (1 - .30 * np.exp(-(np.maximum(0, np.abs(t.v[:, 0]) - .175) / .035)))[:, None]; l.append(t); return une(l)
    m = tramo(48, 14); g = tramo(8, 2)
    # Cabecera: redondea las esquinas
    R = .07; pts, nor, s = [], [], []; c = 0.
    def anade(p, n):
        nonlocal c
        if pts: c += math.dist(pts[-1], p)
        pts.append(p); nor.append(n); s.append(c)
    F = .16  # lo que la mesa sobresale hacia Paco
    for q in np.linspace(0, F - R, 12): anade((A, MESA, q), (1, 0, 0))
    for a in np.linspace(0, np.pi / 2, 16)[1:]: anade((A - R + R * math.cos(a), MESA, F - R + R * math.sin(a)), (math.cos(a), 0, math.sin(a)))
    for q in np.linspace(A - R, -A + R, 92)[1:]: anade((q, MESA, F), (0, 0, 1))
    for a in np.linspace(np.pi / 2, np.pi, 16)[1:]: anade((-A + R + R * math.cos(a), MESA, F - R + R * math.sin(a)), (math.cos(a), 0, math.sin(a)))
    for q in np.linspace(F - R, 0, 12)[1:]: anade((-A, MESA, q), (-1, 0, 0))
    pts, nor, s = map(np.array, (pts, nor, s)); fal = faldon(pts, nor, s * (PASO * round(s[-1] / PASO) / s[-1]), caida, 14); tap = rejilla(np.stack([pts * [1, 1, 0] + [0, 0, 0], pts]), color='#fbf7ec'); tap.v[:len(pts), 2] = np.minimum(0, pts[:, 2]); tap.n[:] = (0, 1, 0); tap.d['_TELA'] = tap.v[:, [2, 0]]
    pata = lambda z: [veta(caja(.06, .5, .06, .006, 2, '#9a6233').mueve((x, .27, z)), 1, 2) for x in (-.5, .5)] + [veta(caja(1.0, .05, .04, .006, 2, '#9a6233').mueve((0, .2, z)), 0, 4)]
    return {'tela': m, 'cabecera': une(fal, tap), 'madera': une(pata(-.31))}, {'tela': g}

def rosa_nata(r, al, k=9, n=40, f=18, vuelta=1.6):
    """Montoncito de nata hecho con boquilla de estrella: surcos que giran al subir."""
    t = np.linspace(0, 1, f); per = np.stack([r * np.sqrt(np.clip(1 - t ** 2.0, 0, 1)) * (1 - .30 * t) * np.where(t < .12, .86 + t * 1.17, 1), al * t ** .92], 1)
    return torno(per, n, '#fffaf0', lambda a, y: 1 + .13 * np.cos(k * (a + vuelta * y / al)) * (1 - .4 * y / al))
def cereza(): 
    c = elipsoide((.023, .0215, .023), 22, 14, '#b30d24'); q = c.v; d = np.hypot(q[:, 0], q[:, 2]); c.v[:, 1] -= .006 * np.exp(-(d / .006) ** 2) * (q[:, 1] > 0); return c, tubo([(0, .013, 0), (.002, .028, .001), (.008, .043, .003), (.018, .054, .004)], .0013, 6, '#5d7a2a')
TA, TH = .165, .17   # media anchura y altura de la tarta
def perfil_tarta(n):
    r = .035; a = np.linspace(0, np.pi / 2, n); der = np.stack([TA - r + r * np.cos(a), TH - r + r * np.sin(a)], 1); return np.vstack([[[TA, 0.0], [TA, .04], [TA, .09]], der, [[.06, TH + .002], [0, TH + .003]], (der[::-1] * [-1, 1]), [[-TA, .09], [-TA, .04], [-TA, 0]]])
def tarta():
    def cuerpo(nz, n):
        z = np.linspace(0, -PASO, nz + 1); p = perfil_tarta(n); P = np.stack([np.stack([p[:, 0], p[:, 1] + MESA, 0 * p[:, 0] + q], 1) for q in z]); m = rejilla(P, voltea=True, color='#f48fb4'); return afuera(m, (0, MESA + .08, 0), (1, 1, 0))
    def choco(nz):
        """Glaseado más oscuro que chorrea por los lados."""
        z = np.linspace(0, -PASO, nz + 1); f = 2 * np.pi * z / PASO; l = []; g = .0045
        for sg in (1, -1):
            lar = .045 + .026 * np.clip(np.sin(f * 5 + .8 * sg) + .55 * np.sin(f * 3 + 2 * sg), -.6, 1.6); filas = []
            for u in np.linspace(0, 1, 16):
                r = .035 + g; L = u * (r * np.pi / 2 + 1.0 * lar); ar = np.minimum(L, r * np.pi / 2) / r; ba = np.maximum(0, L - r * np.pi / 2); gr = g * (1 if u < .93 else 0.0) + .004 * np.exp(-((u - .84) / .1) ** 2); x = TA - .035 + (.035 + gr) * np.sin(ar); y = TH - .035 + (.035 + gr) * np.cos(ar) - ba; filas.append(np.stack([sg * x, y + MESA, z], 1))
            l.append(rejilla(np.stack(filas), voltea=sg < 0, color='#ee5f95'))
        x = np.linspace(-TA + .035, TA - .035, 9); l.append(rejilla(np.stack([np.stack([x, 0 * x + MESA + TH + g, 0 * x + q], 1) for q in z]), color='#ee5f95')); return une([afuera(q, (0, MESA + .05, 0), (1, 1, 0)) for q in l])
    nat = []; n = 8
    for i in range(n):
        z = -(i + .5) * PASO / n
        for sg in (-1, 1): nat += [rosa_nata(.036, .05, 7, 22, 9).mueve((sg * (TA + .012), MESA, z), (0, i * 31, 0)), rosa_nata(.027, .034, 7, 20, 8).mueve((sg * (TA - .042), MESA + TH + .003, z), (0, i * 47, 0))]
    gui, rab = [], []
    for i in (0, 1):
        z = -(i + .5) * PASO / 2; nat.append(rosa_nata(.058, .062, 9, 54, 20).mueve((0, MESA + TH + .003, z), (0, i * 70, 0))); c, r = cereza(); g = (8, 40 + i * 130, 6); gui.append(c.mueve((0, MESA + TH + .073, z), g)); rab.append(r.mueve((0, MESA + TH + .073, z), g))
    b, c, na = cuerpo(8, 7), choco(90), une(nat); rep = [q.copia().mueve((0, 0, d)) for q in (b, na) for d in (-PASO, 0, PASO)]; sombra([b, c, na], rep + gui, lejos=.07, rayos=30, fuerza=.55)
    # Remate redondeado del principio
    a = np.linspace(-np.pi / 2, np.pi / 2, 31); p = perfil_tarta(7); med = p[:len(p) // 2 + 1]; fin = np.stack([np.stack([med[:, 0] * np.sin(q), med[:, 1] + MESA, med[:, 0] * np.cos(q)], 1) for q in a]); re = rejilla(fin, voltea=True, color='#f48fb4'); g = .0045; G = []
    for q in a:
        la = .05 + .024 * np.clip(np.sin(q * 9) + .5 * np.sin(q * 4 + 1), -.6, 1.5); fila = [(0, TH + g)]
        for u in np.linspace(0, 1, 16): L = u * ((.035 + g) * np.pi / 2 + la); ar = min(L, (.035 + g) * np.pi / 2) / (.035 + g); ba = max(0, L - (.035 + g) * np.pi / 2); gr = g * (1 if u < .93 else 0) + .004 * math.exp(-((u - .84) / .1) ** 2); fila.append((TA - .035 + (.035 + gr) * math.sin(ar), TH - .035 + (.035 + gr) * math.cos(ar) - ba))
        fila = np.array(fila); G.append(np.stack([fila[:, 0] * np.sin(q), fila[:, 1] + MESA, fila[:, 0] * np.cos(q)], 1))
    ge = rejilla(np.stack(G), voltea=False, color='#ee5f95'); nn = []
    for q in np.linspace(-np.pi / 2, np.pi / 2, 8)[1:-1]: nn.append(rosa_nata(.036, .05, 7, 22, 9).mueve(((TA + .012) * np.sin(q), MESA, (TA + .012) * np.cos(q)), (0, q * 90, 0))); nn.append(rosa_nata(.027, .034, 7, 20, 8).mueve(((TA - .042) * np.sin(q), MESA + TH + .003, (TA - .042) * np.cos(q)), (0, q * 50, 0)))
    nn = une(nn); sombra([re, ge, nn], lejos=.07, rayos=30, fuerza=.55)
    for m in (re, ge): afuera(m, (0, MESA + .05, 0))
    bl = cuerpo(1, 2); ln = une([rosa_nata(.056, .06, 5, 10, 4).mueve((0, MESA + TH, -(i + .5) * PASO / 2)) for i in (0, 1)] + [rosa_nata(r, al, 4, 5, 3).mueve((sg * x, MESA + y, -(i + .5) * PASO / 8)) for i in range(8) for sg in (-1, 1) for r, al, x, y in ((.035, .045, TA + .012, 0), (.027, .03, TA - .042, TH))]); lg = une([elipsoide(.023, 8, 5, '#b30d24').mueve((0, MESA + TH + .072, -(i + .5) * PASO / 2)) for i in (0, 1)])
    return {'bizcocho': b, 'glaseado': c, 'nata': na, 'guinda': une(gui), 'rabo': une(rab), 'fin_bizcocho': re, 'fin_glaseado': ge, 'fin_nata': nn}, {'glaseado': bl, 'nata': ln, 'guinda': lg}

def servicio():
    """Plato, vaso con pajita y servilleta. El comensal está en +X y la mesa en -X."""
    pl = torno([(.001, .004), (.05, .004), (.056, .0015), (.06, .004), (.098, .0155), (.101, .0175), (.0985, .0188), (.062, .008), (.055, .0065), (.001, .0065)], 44, '#ffffff'); r = np.hypot(pl.v[:, 0], pl.v[:, 2]); pl.c = np.where(((r > .084) & (r < .095))[:, None], lin('#2aa79d'), lin('#fdfbf5'))
    va = torno([(.001, 0), (.026, 0), (.028, .003), (.035, .088), (.0345, .09), (.0335, .088), (.0265, .006), (.001, .005)], 32, '#35b6ac').mueve((-.03, 0, .165)); paj = tubo([(.0, .008, .0), (.012, .10, .006), (.016, .128, .008), (.032, .142, .014)], .0034, 10, '#ffffff').mueve((-.03, 0, .165)); s = (np.arange(len(paj.v)) // 10); paj.c = np.where((paj.v[:, 1] * 60 % 1 < .5)[:, None], lin('#e5332e'), lin('#ffffff'))
    se = caja(.085, .006, .085, .003, 2, '#ffcf3a').mueve((.02, .004, -.165), (0, 12, 0)); m = [pl, va, paj, se]; sombra(m, lejos=.05, rayos=30, fuerza=.6, suelo=0)
    lj = [torno([(.06, .003), (.1, .017), (.001, .008)], 10, '#f4fbf8'), torno([(.027, 0), (.035, .09), (.001, .088)], 7, '#35b6ac').mueve((-.03, 0, .165))]; return {'porcelana': pl, 'vidrio': va, 'papel': une(paj, se)}, {'porcelana': une(lj)}

def globo():
    def g(n, f):
        t = np.linspace(0, 1, f); a = np.pi * t; r = .15 * np.sin(a) ** .92 * (1 - .16 * np.cos(a)) * np.where(t < .08, .9, 1); y = -.19 * np.cos(a) * (1 + .05 * np.cos(a)); r[0] = .006; return torno(np.stack([np.maximum(r, .0004), y], 1), n, '#ffffff').mueve((0, .2, 0))
    c = g(44, 32); nu = torno([(.005, .004), (.0065, -.003), (.0045, -.007), (.011, -.017), (.0125, -.019), (.004, -.012)], 16, '#ffffff'); h = suave(.0, .09, c.v[:, 1]); c.c *= (.62 + .38 * h)[:, None]; nu.c *= .6
    return {'goma': une(c, nu)}, {'goma': g(10, 8)}
def vela():
    t = np.linspace(0, 1, 40); m = torno(np.stack([np.r_[.0001, np.full(38, .0085), .0001], np.r_[0, np.linspace(0, .1, 38), .0995]], 1), 20); k = (np.repeat(t, 20) * 5 + np.tile(np.arange(20) / 20, 40)) % 1; m.c = np.where((k < .5)[:, None], lin('#ffffff'), lin('#f0507e')); return {'cera': m, 'mecha': tubo([(0, .098, 0), (.0005, .106, 0), (.002, .112, 0)], .0011, 6, '#2a211c')}, None
def lapiz():
    """Apunta hacia +Z; el origen queda donde lo muerde el pico."""
    a = np.arange(6) / 6 * 2 * np.pi; cu = lambda z0, z1, r0, r1, c, n=6: rejilla(np.stack([np.stack([r * np.cos(np.arange(n) / n * 6.28319), r * np.sin(np.arange(n) / n * 6.28319), np.full(n, z)], 1) for z, r in ((z0, r0), (z1, r1))]), True, c); R = .0075
    pz = [cu(-.10, .085, R, R, '#f7b71d'), cu(.085, .108, R, .0026, '#e9c08c', 24), cu(.108, .118, .0026, .0002, '#26262b', 24), cu(-.114, -.10, R * 1.04, R * 1.04, '#c9ced0', 24), cu(-.128, -.114, R * .96, R * .96, '#e8778f', 24), cu(-.1281, -.128, .0001, R * .96, '#e8778f', 24)]
    for p in pz: p.n = p.normales()
    return {'lacado': une(pz)}, None
def cartel():
    """Cartulina con agujeros y cordel; el texto se pinta aparte sobre la malla «hoja», que mira a +Z."""
    w, h = .235, .135; c = caja(w, h, .005, .0024, 3, '#fff6df'); q = np.array([[-w / 2 + .007, -h / 2 + .007], [w / 2 - .007, -h / 2 + .007], [w / 2 - .007, h / 2 - .007], [-w / 2 + .007, h / 2 - .007]]); ho = Malla(np.c_[q, np.full(4, .00265)], [[0, 1, 2], [0, 2, 3]], '#ffffff', TEXCOORD_0=np.array([[0, 1], [1, 1], [1, 0], [0, 0.]]))
    co = une([tubo([(x, h / 2 - .016, .0045), (x, h / 2 - .006, .006), (x * 1.0, h / 2 + .01, .003), (x * .985, h / 2 + .032, -.006), (x * .98, h / 2 + .045, -.022)], .0019, 8, '#c8a36a') for x in (-.095, .095)] + [torno([(.0035, 0), (.006, .0006), (.006, .0012), (.0035, .0014)], 18, '#d9a441').mueve((x, h / 2 - .016, .0025), (90, 0, 0)) for x in (-.095, .095)]); return {'papel': c, 'hoja': ho, 'cordel': co}, None
def margarita():
    l = []; 
    for i in range(13):
        a = i / 13 * 2 * np.pi; u = np.linspace(0, 1, 6); w = .0052 * np.sin(np.pi * np.clip(u * .86 + .1, 0, 1)) ** .7; y = .004 * np.sin(u * 2.6) - .003 * u ** 2; x = .005 + .019 * u; P = np.stack([np.stack([x, y, s * w], 1) for s in (-1, -.4, .4, 1)]); p = rejilla(P, color='#ffffff'); p.n = p.n * np.where(p.n[:, 1:2] < 0, -1, 1); l.append(p.mueve((0, .11 + .001 * (i % 2), 0), (0, a * 57.3, 0)))
    c = elipsoide((.0068, .0045, .0068), 14, 8, '#ffc31f').mueve((0, .112, 0)); t = tubo([(0, 0, 0), (.003, .05, .002), (0, .11, 0)], .0011, 5, '#4f8a2c'); return {'petalos': une(l, c, t)}, {'petalos': une(elipsoide((.022, .004, .022), 7, 3, '#ffffff').mueve((0, .11, 0)), elipsoide((.008, .006, .008), 5, 3, '#ffc31f').mueve((0, .113, 0)))}
def arbol():
    """Árbol redondo para las colinas."""
    def f(p): d = s_elipse(p, (0, 3.3, 0), (1.6, 1.5, 1.6)); [d := une_suave(d, s_elipse(p, c, (r, r * .9, r)), .35) for c, r in (((1.0, 2.7, .5), 1.0), ((-1.0, 2.8, .3), 1.05), ((.1, 2.6, -1.0), 1.05), ((-.3, 4.2, .3), 1.05), ((.5, 2.6, 1.0), .95))]; return d + .10 * np.sin(p[..., 0] * 5) * np.sin(p[..., 1] * 5.5) * np.sin(p[..., 2] * 5.2)
    c = de_campo(f, (-3, .6, -3), (3, 6, 3), .32, '#4d8a2b'); c.c *= (.45 + .55 * suave(1.6, 4.8, c.v[:, 1]))[:, None]; t = torno([(.28, -1), (.2, .4), (.16, 2.4)], 8, '#6b4a2e'); return {'copa': une(c, t)}, None
def gorro_suelto(): c, p = gorro(); l = torno([(.068, 0), (.003, .17)], 8, '#e8574c'); return {'carton': c, 'remate': p}, {'carton': une(l, elipsoide(.021, 6, 4, '#ffc21a').mueve((0, .176, 0)))}

PIEZAS = {'silla': silla, 'mantel': mantel, 'tarta': tarta, 'servicio': servicio, 'globo': globo, 'gorro': gorro_suelto, 'vela': vela, 'lapiz': lapiz, 'cartel': cartel, 'margarita': margarita, 'arbol': arbol}
if __name__ == '__main__':
    for n in sys.argv[1:] or PIEZAS:
        cerca, lejos = PIEZAS[n](); d = os.path.join(RAIZ, 'biblioteca/objetos', 'cumple-' + n); os.makedirs(d, exist_ok=True); glb(os.path.join(d, 'modelo.glb'), cerca)
        if lejos: glb(os.path.join(d, 'lejos.glb'), lejos)
        json.dump({'nombre': 'cumple-' + n, 'origen': 'Creado por código: fabricas/cumple/piezas.py ' + n, 'licencia': 'Propio', 'modelo': 'modelo.glb', **({'lejos': 'lejos.glb'} if lejos else {}), 'pradera': True}, open(os.path.join(d, 'objeto.json'), 'w'), indent=1, ensure_ascii=False)
