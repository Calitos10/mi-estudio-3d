"""Paco, el pato. Cuerpo de una sola pieza (tronco, cola, cuello y cabeza), alas, patas, pico y párpados, con sus pesos para moverlo.
Uso: .cache/blender/bin/python fabricas/cumple/paco.py   -> biblioteca/personajes/paco"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from malla import *
from piezas import gorro
SAL = os.path.join(os.path.dirname(__file__), '../../biblioteca/personajes/paco'); os.makedirs(SAL, exist_ok=True)
BLANCO, NARANJA = '#fbf8f0', '#f5861c'
# Huesos: cuerpo (gira desde las patas), tres de cuello y la cola. Posición de cada articulación en reposo.
H = {'cuerpo': [0, .13, 0], 'cuello1': [0, .40, .045], 'cuello2': [0, .475, .065], 'cabeza': [0, .545, .085], 'cola': [0, .31, -.19]}; ORDEN = list(H)
CAB = np.array([0, .625, .105]); OJO = np.array([.063, .018, .092]); ROJO = .0365   # centro de la cabeza; ojo y su radio, respecto a ella
def cuerpo(p):
    d = s_elipse(p, (0, .27, -.005), (.205, .190, .225)); d = une_suave(d, s_elipse(p, (0, .285, .085), (.165, .155, .155)), .07)
    d = une_suave(d, s_capsula(p, (0, .34, -.14), (0, .435, -.285), .085, .022), .07); d = une_suave(d, s_capsula(p, (0, .36, .055), (0, .55, .09), .098, .082), .07)
    d = une_suave(d, s_elipse(p, CAB, (.131, .122, .127)), .035); q = p * np.array([1, 1, 1]); q = np.abs(q * [1, 0, 0]) + q * [0, 1, 1]; d = une_suave(d, s_elipse(q, CAB + [.062, -.038, .045], (.066, .058, .064)), .035)
    for k in (-1, 1): d = resta_suave(d, np.linalg.norm(p - (CAB + OJO * [k, 1, 1]), axis=-1) - ROJO * 1.06, .012)
    return d + .0028 * np.sin(p[..., 1] * 62 + 2.2 * np.sin(p[..., 0] * 26)) * suave(.44, .36, p[..., 1]) * suave(.0, .14, p[..., 2])  # capas de pluma en el pecho
def pesos(v):
    y = v[:, 1] + .18 * (v[:, 2] - .07) * suave(.34, .42, v[:, 1]); a, b, c = suave(.375, .435, y), suave(.45, .505, y), suave(.525, .575, y); co = suave(-.15, -.25, v[:, 2]) * suave(.28, .34, v[:, 1]); w = np.stack([(1 - a) * (1 - co), a * (1 - b), a * b * (1 - c), a * b * c, (1 - a) * co], 1); i = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, i, 1); return i, q / q.sum(1, keepdims=True)
def con_pesos(m): i, w = pesos(m.v); m.d['JOINTS_0'] = i; m.d['WEIGHTS_0'] = w; return m

def curva(y): # el ala se ciñe al costado
    h = np.clip((.365 - y - .27) / .19, -.97, .97); return np.maximum(.205 * np.sqrt(1 - h * h) + .003 - .168, .010) - .030 * (1 - suave(-.03, .075, y))
def ala(p):
    """Cuelga hacia -Y desde el hombro; X es el grosor, Z el ancho (+Z delante)."""
    y = -p[..., 1]; u = np.clip(y / .24, 0, 1); p = p.copy(); p[..., 0] -= curva(y); q = p.copy(); q[..., 2] += .05 * u ** 1.6; an = .030 + .058 * np.sin(np.pi * np.clip(u * .80 + .16, 0, 1)); g = .017 * (1 - u * .62); re = np.sqrt(np.clip((y + .045) / .07, .02, 1)); an = an * re; g = g * re; d = np.sqrt((q[..., 0] / g) ** 2 + (q[..., 2] / an) ** 2 + .05) - 1.02; d = d * g * .9
    d = np.maximum(d, -(y + .044)); d = une_suave(d, s_elipse(p, (-.004, -.030, 0), (.014, .048, .046)), .04)
    for k, (z, lo) in enumerate(((.022, .205), (-.016, .245), (-.056, .258), (-.090, .225))): d = une_suave(np.maximum(d, y - .185), s_capsula(p, (0, -.10, z * .35), (0, -lo, z), .016, .0115), .012) if k == 0 else une_suave(d, s_capsula(p, (0, -.10, z * .4), (0, -lo, z), .018, .0115), .010)
    return d
def pelo(m, n, largo, quita=None, baja=(0, -1, -.25)):
    """Plumón: n hebras repartidas por la superficie, peinadas hacia abajo y atrás."""
    t = m.v[m.f]; ar = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); i = rng.choice(len(t), n, p=ar / ar.sum()); r = rng.random((n, 2)); k = r.sum(1) > 1; r[k] = 1 - r[k]; w = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1); P = np.einsum('ij,ijk->ik', w, t[i]); N = np.einsum('ij,ijk->ik', w, m.n[m.f[i]]); N /= np.linalg.norm(N, axis=1, keepdims=True); C = np.einsum('ij,ijk->ik', w, m.c[m.f[i]])
    if quita is not None: s = ~quita(P); P, N, C = P[s], N[s], C[s]
    b = np.array(baja, float); T = b - N * (N @ b)[:, None] + rng.normal(0, .28, P.shape); T -= N * np.einsum('ij,ij->i', N, T)[:, None]; T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-6); L = (largo(P) if callable(largo) else np.full(len(P), largo)) * (.65 + .7 * rng.random(len(P))); return P, N, T, L, C

def pico():
    """Dos piezas: arriba con la punta algo levantada y comisuras caídas; abajo, fina. Coordenadas respecto a la cabeza."""
    def arriba(p):
        z = np.clip((p[..., 2] - .085) / .135, 0, 1); q = p.copy(); q[..., 1] += .020 + .030 * np.sin(z * 2.2) - .020 * z ** 3 + .010 * (q[..., 0] / .06) ** 2; an = .040 + .024 * suave(.1, .8, z); al = .027 * (1 - z) ** .8 + .0095
        d = np.sqrt((q[..., 0] / an) ** 2 + (q[..., 1] / al) ** 2 + ((p[..., 2] - .135) / .092) ** 4 + .03) - 1.01; d = d * al * .8; d = np.maximum(d, -(q[..., 1] + .004) * .9)
        for k in (-1, 1): d = resta_suave(d, s_elipse(q, (k * .0155, .021, .135), (.0042, .008, .0095)), .004)
        return d
    def abajo(p):
        z = np.clip((p[..., 2] - .085) / .135, 0, 1); q = p.copy(); q[..., 1] += .026 + .030 * np.sin(z * 2.2) - .020 * z ** 3 + .010 * (q[..., 0] / .06) ** 2; an = .034 + .019 * suave(.1, .8, z); return (np.sqrt((q[..., 0] / an) ** 2 + (q[..., 1] / .0085) ** 2 + ((p[..., 2] - .130) / .082) ** 4 + .03) - 1.01) * .007
    a = de_campo(arriba, (-.08, -.08, .03), (.08, .05, .25), .0032, NARANJA); b = de_campo(abajo, (-.08, -.08, .03), (.08, .03, .25), .0030, '#dd6c12'); z = suave(.1, .22, a.v[:, 2]); a.c = lin('#ef7a14') * (1 - z)[:, None] + lin('#ff9c33') * z[:, None]; return a, b
def parpado(): # casquete que tapa el ojo; gira sobre X. La abertura mira hacia abajo cuando está cerrado a medias.
    t = np.linspace(0, np.pi / 2, 16); m = torno(np.stack([np.sin(np.pi / 2 - t) * 1.09, np.cos(np.pi / 2 - t) * 1.09], 1), 40, '#eadfce'); m.n = m.v / 1.09; r = tubo([(1.095 * np.sin(a), 0, 1.095 * np.cos(a)) for a in np.linspace(0, 2 * np.pi, 41)], .045, 8, '#cdb9a2', False); m = une(m, r); m.v *= ROJO; return m
def pata():
    """Muslo corto, tobillo y pie palmeado que mira a +Z. Origen en la cadera; el suelo queda en -.13."""
    def f(p):
        d = s_capsula(p, (0, .02, 0), (0, -.10, .004), .0165, .0125); q = p.copy(); fo = np.clip((p[..., 2] + .01) / .125, 0, 1); d = une_suave(d, s_elipse(p, (0, -.114, .004), (.022, .018, .026)), .015)
        red = np.maximum(np.maximum(np.abs(p[..., 0]) - (.012 + .060 * fo), np.abs(p[..., 1] + .124 - .004 * (1 - fo)) - .0045), np.maximum(p[..., 2] - .100 - .012 * np.cos(p[..., 0] * 88), -p[..., 2])); d = une_suave(d, red, .008)
        for x, l in ((-.064, .108), (0, .124), (.064, .108)): d = une_suave(d, s_capsula(p, (0, -.114, .0), (x, -.1215, l), .0125, .0095), .007)
        return une_suave(d, s_capsula(p, (0, -.116, 0), (0, -.121, -.035), .0105, .007), .007)
    m = de_campo(f, (-.09, -.14, -.06), (.09, .05, .15), .0038, NARANJA); m.c *= (.82 + .18 * suave(-.05, .1, m.v[:, 2]))[:, None]; return m

if __name__ == '__main__':
    c = con_pesos(de_campo(cuerpo, (-.25, .05, -.36), (.25, .80, .28), .0078, BLANCO)); a = de_campo(ala, (-.07, -.29, -.16), (.09, .05, .12), .0048, '#fbf4e8'); p1, p2 = pico(); pa, pr = pata(), parpado()
    c.c *= (1 - .16 * suave(.30, .12, c.v[:, 1]))[:, None]
    tapan = [c, p1.copia().mueve(CAB), p2.copia().mueve(CAB)]; sombra([c], tapan, lejos=.10, rayos=36, fuerza=.75)
    for q in (p1, p2): q.mueve(CAB); 
    sombra([p1, p2], tapan, lejos=.07, rayos=36, fuerza=.7)
    for q in (p1, p2): q.mueve(-CAB)
    a.c *= (.84 + .16 * suave(.095, .0, np.abs(a.v[:, 2] + .05 * np.clip(-a.v[:, 1] / .24, 0, 1) ** 1.6)))[:, None] * (.92 + .08 * suave(-.265, -.17, a.v[:, 1]))[:, None]  # el borde, más apagado, separa el ala del cuerpo
    a.d['_ALA'] = suave(-.07, -.16, a.v[:, 1])[:, None]
    def sin_plumon(P): k = P - CAB; oj = np.minimum(*[np.linalg.norm(k - OJO * [s, 1, 1], axis=1) for s in (-1, 1)]); return (oj < ROJO * 1.20) | ((np.abs(k[:, 0]) < .052) & (k[:, 1] < .016) & (k[:, 1] > -.062) & (k[:, 2] > .085)) | ((P[:, 1] < .12) & (np.hypot(np.abs(P[:, 0]) - .075, P[:, 2] - .01) < .03))
    def largo(P): k = P - CAB; oj = np.minimum(*[np.linalg.norm(k - OJO * [s, 1, 1], axis=1) for s in (-1, 1)]); return .0135 + .013 * suave(.42, .34, P[:, 1]) * suave(.02, .16, P[:, 2]) + .020 * suave(-.20, -.29, P[:, 2]) - .0035 * suave(.50, .57, P[:, 1]) - .002 * suave(.08, .04, oj)
    P, N, T, L, C = pelo(c, 120000, largo, sin_plumon); i, w = pesos(P); tira = Malla(P, [[0, 1, 2]], C, N, _T=T, _L=L[:, None], JOINTS_0=i, WEIGHTS_0=w)
    P, N, T, L, C = pelo(a, 22000, lambda P: .0125 - .004 * suave(-.12, -.22, P[:, 1]), None, (0, -1, -.3)); tira2 = Malla(P, [[0, 1, 2]], C, N, _T=T, _L=L[:, None], _ALA=suave(-.07, -.16, P[:, 1])[:, None])
    cono, rem = gorro(48); cono.c *= .98
    glb(os.path.join(SAL, 'modelo.glb'), {'cuerpo': c, 'plumon': tira, 'ala': a, 'plumon_ala': tira2, 'pico_arriba': p1, 'pico_abajo': p2, 'parpado': pr, 'pata': pa, 'gorro': cono, 'remate': rem})
    json.dump({'nombre': 'Paco', 'origen': 'Creado por código: fabricas/cumple/paco.py', 'licencia': 'Propio', 'modelo': 'modelo.glb', 'motor': 'motor/paco.js', 'huesos': {'orden': ORDEN, 'centros': list(H.values())}, 'cabeza': CAB.tolist(), 'ojos': [(OJO * [s, 1, 1]).tolist() for s in (-1, 1)], 'radio_ojo': ROJO, 'hombro': [.178, .372, .050], 'cadera': [.072, .13, .015], 'altura': .75}, open(os.path.join(SAL, 'personaje.json'), 'w'), indent=1, ensure_ascii=False)
