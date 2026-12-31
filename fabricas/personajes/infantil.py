"""Tercera parte de personaje.py, solo para niños: pijama, zapatillas, trenzas y manos con dedos articulados.
Lo ejecuta animable.py y sustituye las piezas de adulto. Centímetros, origen en el centro de la cabeza."""
HOM = V(HX := P['hombro'] - .6, -14.5, -2.9); COD = HOM + DB * B1; MUN = COD + DB * B2; RB = (3.35, 3.0, 2.95); AZ = P.get('solo_brazos')
CAD = V(3.9, -(ALT - P['cadera']), -2.6); ROD = V(4.5, -(ALT - P['rodilla']), -2.2); TOB = V(4.6, -(ALT - 6.0), -3.0); BAJO = CAD[1] - 5.5
def torso(p): return une(elip(p, (0, -20.5, -2.9), (7.0, 9.5, 5.5)), elip(p, (0, -41.5, -2.7), (9.4, 25, 7.5)), 5.0)
def manga(q): return une(cap(q, HOM, COD, RB[0], RB[1]), cap(q, COD, MUN, RB[1], RB[2]), .8)
def arruga_codo(q):
    """La tela se amontona en el codo y sobre el puño."""
    t = (q - HOM) @ DB; a = np.arctan2(q[..., 2] - HOM[2], (q - HOM) @ V(DB[1], -DB[0], 0)); s = .13 * np.sin(t * 1.75 + 1.3 * np.sin(a) + .6) * np.exp(-((t - B1) / 3.6)**2); return s + .16 * np.sin(t * 2.1 + 1.1 * np.cos(a * 1.0 + 1)) * np.exp(-((t - B1 - B2 + 3.4) / 2.6)**2)
def onda(p): a = np.arctan2(p[..., 0], p[..., 2] + 2.8); return pliegues(p * 1.25, .11) * rampa(p[..., 1], -18, -26) - .30 * np.sin(a * 7 + .6 * np.sin(a * 2)) * rampa(p[..., 1], -36, BAJO)
def faldon(p): return torso(p) + onda(p)
def jersey(p):
    q = par(p); t = (q - HOM) @ DB; b = np.maximum(manga(q) + arruga_codo(q), t - (B1 + B2 - .6))
    if AZ: return np.maximum(b, -(t + 3))
    d = une(torso(p), cap(q, (2.6, -12.6, -2.9), HOM, 2.7, RB[0] * .98), 2.6); d = une(d, b, 1.6)
    d = d + onda(p)
    d = np.maximum(d, -(p[..., 1] - BAJO)); return np.maximum(d, -np.maximum(L(np.stack([p[..., 0], (p[..., 2] + 2.4) * 1.0], -1)) - 3.55, -(p[..., 1] + 15)))
def sobre_tela(x, y):                                                                                    # punto de la tela visto de frente
    z = np.linspace(9, -3, 1201); v = jersey(np.stack([np.full_like(z, x), np.full_like(z, y), z], -1)); return z[np.argmax(v < 0)]
def ropa_puno(p): q = par(p); t = (q - HOM) @ DB; T0 = B1 + B2; r_ = L((q - HOM) - t[..., None] * DB); return np.sqrt((np.maximum(np.abs(t - T0 + .2) - .85, 0))**2 + (r_ - RB[2] - .02)**2) - .42 + .05 * np.cos(np.arctan2(q[..., 2] - HOM[2], (q - HOM) @ V(DB[1], -DB[0], 0)) * 22)
def cuello_camisa(p):
    """Cuello redondo de dos hojas que se apoya en los hombros, abierto delante."""
    q = par(p); r_ = L(np.stack([p[..., 0], p[..., 2] + 2.4], -1)); a = np.abs(np.arctan2(p[..., 0], p[..., 2] + 2.4)); s_ = np.sqrt(np.maximum(r_ - 3.2, 0)**2 + np.minimum(p[..., 1] + 11.6, 0)**2); lim_ = 3.9 - 1.5 * np.exp(-(q[..., 0] / 1.15)**2) * (p[..., 2] > -2.4)
    hoja = np.sqrt(np.maximum(np.abs(jersey(p) - .30) - .10, 0)**2 + np.maximum(s_ - lim_ + .22, 0)**2) - .22; pie = np.sqrt(np.maximum(np.abs(p[..., 1] + 11.3) - .75, 0)**2 + (r_ - 3.72)**2) - .30
    return np.maximum(une(hoja, pie, .5), np.where(p[..., 2] > -2.4, .10 + .10 * np.maximum(-11.5 - p[..., 1], 0) - q[..., 0], -9))
def tapeta(p): q = par(p); return np.maximum(np.maximum(jersey(p) - .20, q[..., 0] - .95), np.maximum(-(p[..., 2] - .3), np.maximum(p[..., 1] + 12.2, -(p[..., 1] - BAJO + .10)))) - .05
def ribete_bajo(p): return np.sqrt(np.maximum(np.abs(faldon(p)) - .06, 0)**2 + np.maximum(np.abs(p[..., 1] - BAJO - .5) - .42, 0)**2) - .24
BOL = (4.1, -23.0, 1.95, 2.2)                                                                             # bolsillo: centro y medio ancho y alto, en su pecho izquierdo
def bolsillo(p):
    x, y = p[..., 0] - BOL[0], p[..., 1] - BOL[1]; c = np.maximum(np.abs(x) - BOL[2], np.abs(y) - BOL[3]); c = np.maximum(c, (np.abs(x) - y - BOL[2] - BOL[3] + .9) * .7071); return np.maximum(np.maximum(jersey(p) - .34, c), -(p[..., 2] - .5)) - .08
def ribete_bolsillo(p): return np.maximum(np.maximum(jersey(p) - .55, np.maximum(np.abs(p[..., 0] - BOL[0]) - BOL[2] - .06, np.abs(p[..., 1] - BOL[1] - BOL[3] + .25) - .34)), -(p[..., 2] - .5)) - .06
def pantalon(p):
    q = par(p); d = une(elip(p, (0, CAD[1] + 1.5, -2.8), (7.0, 7.5, 5.9)), une(cap(q, CAD, ROD, 4.1, 3.6), cap(q, ROD, TOB + V(0, 1.6, 0), 3.7, 3.55), 1.0), 1.6)
    y = p[..., 1]; return np.maximum(d + pliegues(p * 1.3, .10) + .17 * np.sin(y * 1.9 + np.sin(p[..., 0] * 1.1 + p[..., 2])) * np.exp(-((y - TOB[1] - 3.6) / 2.2)**2) + .10 * np.sin(y * 1.8 + p[..., 2]) * np.exp(-((y - ROD[1]) / 3)**2), -(y - TOB[1] - .9))
def ribete_pierna(p): q = par(p) - V(TOB[0], TOB[1] + 1.35, TOB[2]); return np.sqrt(np.maximum(np.abs(q[..., 1]) - .6, 0)**2 + (L(np.stack([q[..., 0], q[..., 2]], -1)) - 3.6)**2) - .38
def zapato(p):                                                                                          # zapatilla de casa: origen en el tobillo, suela en y = -6
    d = une(elip(p, (0, -3.6, 6.6), (3.55, 2.75, 4.7)), elip(p, (0, -3.3, -.2), (2.95, 3.0, 3.6)), 2.4); return np.maximum(quita(np.maximum(d, -(p[..., 1] + 5.3)), elip(p, (0, 1.0, .1), (2.35, 3.6, 3.0)), .5) , -(p[..., 1] + 5.3))
def suela(p): return np.maximum(une(elip(p, (0, -5.4, 6.7), (3.95, 3.0, 5.05)), elip(p, (0, -5.4, -.3), (3.35, 3.0, 4.0)), 2.4), np.abs(p[..., 1] + 5.45) - .42) - .10
def ribete_zapato(p):                                                                                    # borde mullido de la boca de la zapatilla
    a = np.arctan2(p[..., 0], p[..., 2] - .1); r_ = L(np.stack([p[..., 0] / 2.55, (p[..., 2] - .1) / 3.2], -1)); h = -1.35 - .35 * np.cos(a) ; return np.sqrt(((r_ - 1) * 2.7)**2 + (p[..., 1] - h)**2) - .52 + .07 * np.sin(a * 17) * np.sin(p[..., 1] * 6)
def pesos_jersey(v):
    w = np.zeros((len(v), 15)); q = par(v); t = (q - HOM) @ DB; b = rampa(torso(q) - manga(q), -1.7, 1.9) * rampa(t, -3.2, 3.4); c = rampa(t, B1 - 3.2, B1 + 3.2)
    if AZ: b = np.ones(len(v))
    for s, i in ((1, 2), (-1, 5)): m = v[:, 0] * s > 0; w[m, i] = (b * (1 - c))[m]; w[m, i + 1] = (b * c)[m]
    k = rampa(v[:, 1], CAD[1] + 7, CAD[1] - 1); w[:, 0] = (1 - b) * (1 - k); w[:, 8] = (1 - b) * k; return w
def pesos_pantalon(v):
    w = np.zeros((len(v), 15)); a = rampa(v[:, 1], CAD[1] + 3, CAD[1] - 5); c = rampa(v[:, 1], ROD[1] + 3.4, ROD[1] - 3.4); m = rampa(v[:, 0], -.8, .8)
    for f, i in ((m, 9), (1 - m, 12)): w[:, i] = f * a * (1 - c); w[:, i + 1] = f * a * c
    w[:, 8] = 1 - a; return w
def lunares(paso):
    """Reparte lunares con separación pareja sobre la tela y da la distancia al más cercano."""
    def f(v):
        g = np.random.default_rng(3); c = v[g.permutation(len(v))[:16000]]; d = np.full(len(c), 99.); i = 0; el = []
        while True:
            el.append(c[i]); d = np.minimum(d, L(c - c[i])); i = int(np.argmax(d))
            if d[i] < paso: break
        r_ = np.full(len(v), 9.)
        for e in el: r_ = np.minimum(r_, L(v - e))
        return r_
    return f
# ---- Trenza: origen en la raíz, cae hacia -Y; la otra es su espejo ----
LT = 14.0; VT = 2.6
def pts_trenza(k, n=64):
    t = np.linspace(0, 1, n); th = 2 * math.pi * (VT * t + k / 3); a = (1.02 + .42 * np.sin(math.pi * np.minimum(1, t * 1.25))) * (1 - .30 * t**3); return np.stack([a * np.sin(th), -LT * t, .62 * a * np.sin(2 * th)], -1), .55 + .62 * np.sin(math.pi * np.clip(t * .92 + .10, 0, 1))**.6
def trenza(p):
    d = np.full(p.shape[:-1], 9.); f_ = d.shape; d = d.reshape(-1); P_ = p.reshape(-1, 3); m = np.flatnonzero((L(P_[:, ::2]) < 3.6) & (P_[:, 1] > -LT - 6)); Q = P_[m]; D_ = d[m]
    for k in range(3): pt, rr = pts_trenza(k); D_ = np.minimum(D_, mecha(Q, pt, rr, 3, .05))
    for a in np.linspace(0, 2 * math.pi, 7)[:-1]:                                                         # punta deshilachada bajo la goma
        u = V(math.cos(a), 0, math.sin(a)); D_ = np.minimum(D_, mecha(Q, [V(0, -LT + .4, 0) + u * .35, V(0, -LT - 1.2, 0) + u * .95, V(0, -LT - 2.8, 0) + u * 1.05, V(.1, -LT - 4.6 + .5 * math.sin(a * 3), .1) + u * .45], [.55, .74, .55, .05], 3, .10))
    d[m] = une(D_, elip(Q, (0, .2, 0), (1.9, 1.7, 1.6)), .4); return d.reshape(f_)
def goma(p): y = p[..., 1] + LT - .05; a = np.arctan2(p[..., 0], p[..., 2]); return np.sqrt((L(p[..., ::2]) - .98)**2 + (np.maximum(np.abs(y) - .35, 0))**2) - .46 + .06 * np.cos(a * 11 + y * 3)
# ---- Mano derecha del personaje en x > 0, con la palma hacia -X, los dedos hacia -Y y el pulgar hacia +Z ----
GD = P['dedo']; DEDOS = []
for i, (z, l) in enumerate(((2.45, 5.9), (.82, 6.5), (-.80, 6.1), (-2.30, 4.9))):
    p_ = V(-.15, -6.9 + .28 * abs(i - 1), z); ab = z / 2.45 * .10; d_ = V(0, -math.cos(ab), math.sin(ab)); j = [p_]
    for f in (.44, .31, .25): j.append(j[-1] + d_ * l * f)
    DEDOS.append(dict(j=j, r=[.94 * GD, .86 * GD, .78 * GD, .62 * GD], eje=np.cross(d_, V(-1, 0, 0)), base=V(-.05, -4.6, z * .85)))
pt_ = [V(-.35, -1.9, 2.0), V(-.75, -3.7, 4.0), V(-.95, -5.4, 5.35), V(-1.05, -6.9, 6.2)]; d_ = pt_[3] - pt_[1]; d_ /= np.linalg.norm(d_); m_ = V(-.75, -.25, -.75); m_ -= d_ * (m_ @ d_); m_ /= np.linalg.norm(m_); DEDOS.append(dict(j=pt_, r=[1.30 * GD, 1.05 * GD, .90 * GD, .66 * GD], eje=np.cross(d_, m_), base=V(-.2, -1.6, 1.4)))
def dedo(p, k): D = DEDOS[k]; return curva(p, [D['base']] + D['j'] if k < 4 else D['j'], ([.95 * GD] if k < 4 else []) + D['r'], .10)
def mano_nino(p):
    p = p / KM; d = elip(p, (0, -4.3, 0), (1.45, 4.0, 3.35)); d = une(d, cap(p, (0, 1.8, -.1), (0, -2.4, 0), 1.62, 1.85), 1.4); d = une(d, elip(p, (-.75, -3.6, 1.9), (1.15, 2.2, 1.4)), .8); d = quita(d, L(p - V(-3.0, -4.6, -.3)) - 1.75, .9)
    dd = [dedo(p, k) for k in range(5)]; r_ = np.sort(np.stack(dd[:4], -1), -1); d = une(d, r_[..., 0], .38); d = une(d, dd[4], .65)
    for k in range(5):                                                                                    # uñas y pliegues de los nudillos
        D = DEDOS[k]; e = D['j'][3]; u = (D['j'][3] - D['j'][2]); u /= np.linalg.norm(u); n_ = V(1, 0, 0) if k < 4 else -np.cross(np.cross(u, np.cross(D['eje'], u)), u); n_ = np.cross(u, D['eje']) * -1; n_ /= np.linalg.norm(n_); l_ = np.cross(u, n_)
        q = p - (e - u * .05 + n_ * D['r'][3] * .72); q = np.stack([q @ l_, q @ u, q @ n_], -1); d = une(d, elip(q, (0, 0, 0), (.44 * GD, .62 * GD, .20)), .06)
        for j_ in (1, 2): q = p - (D['j'][j_] + n_ * D['r'][j_]); q = np.stack([q @ l_, q @ u, q @ n_], -1); d = quita(d, elip(q, (0, 0, 0), (.62 * GD, .06, .10)), .14)
    return d * KM
def color_mano_nino(v):
    c = np.broadcast_to(np.array(P['piel']), v.shape).copy(); w = v / KM; r_ = np.zeros(len(v)); u_ = np.zeros(len(v))
    for D in DEDOS:
        r_ = np.maximum(r_, np.exp(-(L(w - D['j'][3]) / 1.0)**2)); u = D['j'][3] - D['j'][2]; u /= np.linalg.norm(u); n_ = -np.cross(u, D['eje']); n_ /= np.linalg.norm(n_); l_ = np.cross(u, n_); q = w - (D['j'][3] - u * .05 + n_ * D['r'][3] * .72)
        u_ = np.maximum(u_, rampa(L(np.stack([q @ l_ / (.46 * GD), q @ u / (.64 * GD)], -1)), 1.04, .90) * (q @ n_ > -.12))
        for j_ in (1, 2): r_ = np.maximum(r_, .55 * np.exp(-(L(w - D['j'][j_] - n_ * D['r'][j_]) / .55)**2))
    c += (np.array(P['rubor']) - c) * (.42 * r_)[:, None]; return c + (V(.82, .52, .42) - c) * (.75 * u_)[:, None]
def pesos_mano(v):
    """16 huesos: la palma y tres por dedo."""
    w = v / KM; d = np.stack([dedo(w, k) for k in range(5)], -1); k = np.argmin(d, -1); W = np.zeros((len(v), 16))
    s = np.exp(-np.maximum(d - d.min(-1, keepdims=True), 0) / .16); s /= s.sum(-1, keepdims=True)
    for i, D in enumerate(DEDOS):
        a = []
        for j_ in range(3): u = D['j'][j_ + 1] - D['j'][j_]; u = u / np.linalg.norm(u); u0 = u if j_ == 0 else D['j'][j_] - D['j'][j_ - 1]; u0 = u0 / np.linalg.norm(u0); u = (u + u0); u /= np.linalg.norm(u); a.append(rampa((w - D['j'][j_]) @ u, -.62, .62))
        a[1] = np.minimum(a[0], a[1]); a[2] = np.minimum(a[1], a[2]); W[:, 1 + i * 3] += s[:, i] * (a[0] - a[1]); W[:, 2 + i * 3] += s[:, i] * (a[1] - a[2]); W[:, 3 + i * 3] += s[:, i] * a[2]
    W[:, 0] = np.maximum(1 - W.sum(1), 0); return W
def exportar_nino():
    R_, B_ = P['ropa2'], P.get('boton'); tela = dict(rug=.95, velo=.55, tejido=1); lun = dict(tela, lunar=[.86, .80, .66], radio=.70)
    if AZ:
        pieza('ropa', jersey, (-34, -48, -9), (34, -8, 5), .26, 26000, P['ropa'], 'piel', tela, pesos=pesos_jersey, ao=False)
    else:
        pieza('ropa', jersey, (-32, BAJO - 1, -12), (32, -8, 7), .26, 60000, P['ropa'], 'piel', lun, pesos=pesos_jersey, dib=lunares(1.95), tapa=lambda v: (L(np.stack([v[:, 0], v[:, 2] + 2.4], -1)) < 3.5) & (v[:, 1] < -16.5) & (v[:, 1] > -18) & False)
        pieza('cuello', cuello_camisa, (-9, -17, -11), (9, -9, 6.5), .14, 22000, R_, 'columna', tela)
        pieza('tapeta', tapeta, (-1.4, BAJO - .5, -1), (1.4, -11.5, 7), .16, 9000, R_, 'piel', tela, pesos=pesos_jersey, ao=False)
        pieza('ribete', ribete_bajo, (-11, BAJO - .8, -12), (11, BAJO + 1.8, 7), .22, 9000, R_, 'piel', tela, pesos=pesos_jersey, ao=False)
        pieza('bolsillo', bolsillo, (1.4, -26.5, 0), (6.8, -20, 5), .11, 9000, P['ropa'], 'columna', lun, dib=lunares(1.95))
        pieza('ribete-bolsillo', ribete_bolsillo, (1.4, -22.5, 0), (6.8, -19.8, 5), .12, 3000, R_, 'columna', tela, ao=False)
        yb = [-15.6, -21.9, -28.2, -34.5, -40.8]; zb = [sobre_tela(0, y_) for y_ in yb]
        def bot(p):
            d = np.full(p.shape[:-1], 9.)
            for y_, z_ in zip(yb, zb): b_ = np.maximum(L(p[..., :2] - V(0, y_)) - .72, np.abs(p[..., 2] - z_ - .38) - .16) - .10; b_ = quita(b_, L(p[..., :2] - V(0, y_)) - .42 + 9 * (p[..., 2] < z_ + .46), .05); ag = np.min([L(p[..., :2] - V(sx * .17, y_ + sy * .17)) for sx in (-1, 1) for sy in (-1, 1)], 0) - .085; d = np.minimum(d, np.maximum(b_, -ag))
            return d
        pieza('botones', bot, (-1.2, -45, -1), (1.2, -14, 7), .055, 16000, B_, 'columna', dict(rug=.3, barniz=.6), ao=False)
        pieza('pantalon', pantalon, (-12, -ALT + 5, -11), (12, CAD[1] + 9, 7), .26, 26000, P['ropa'], 'piel', lun, pesos=pesos_pantalon, dib=lunares(1.95), ao=False)
        pieza('ribete-pierna', ribete_pierna, (-10, TOB[1] - .5, -9), (10, TOB[1] + 3, 3), .16, 8000, R_, 'piel', tela, pesos=pesos_pantalon, ao=False)
        for n_, L_ in (('zapato', 'I'), ('zapato2', 'D')): pieza('zapatilla-' + L_, zapato, (-5, -6, -5), (5, 1.6, 12.5), .15, 11000, P[n_], 'pie', dict(rug=.92, velo=.9, tejido=1, lado=L_), ao=False)
        pieza('suela', suela, (-5, -6.4, -5.5), (5, -4.6, 13), .16, 5000, (.62, .54, .40), 'pie', dict(rug=.85), ao=False)
        pieza('borde-zapatilla', ribete_zapato, (-4, -3.4, -5), (4, .6, 5), .13, 7000, (.74, .66, .52), 'pie', dict(rug=1., velo=.9), ao=False)
        CT = dict(largo=(LT + 4.6) / 100, en=[P['ancho'] / 100 - .001, -.026, -.030], giro=[-15, 0, 24])
        pieza('trenza', trenza, (-4, -LT - 5.4, -4), (4, 2.6, 4), .11, 44000, np.array(P['pelo']), 'trenza', dict(rug=.46), ao=False, alisa=5); pieza('goma', goma, (-2, -LT - 1.6, -2), (2, -LT + 1.6, 2), .09, 5000, (.020, .20, .045), 'trenza', dict(rug=.8, velo=.6), ao=False); EXTRA['trenza'] = CT
    pieza('puno', ropa_puno, (-34, -48, -9), (34, -26, 5), .18, 9000, R_, 'piel', tela, pesos=pesos_jersey, ao=False)
    pieza('mano', mano_nino, (-4, -12, -4.5), (3, 2, 7), .10, 22000, color_mano_nino, 'mano', dict(rug=.5, piel=1), ao=False, pesos=pesos_mano)
    EXTRA['dedos'] = [dict(juntas=[(x * KM / 100).tolist() for x in D['j'][:3]], eje=(D['eje'] / np.linalg.norm(D['eje'])).tolist()) for D in DEDOS]
    if AZ: escribir()
