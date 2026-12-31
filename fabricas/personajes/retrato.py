"""Retratos en dibujo: cabezas medidas sobre una foto. Lo ejecuta personaje.py en dos fases (FASE 1: cara; FASE 2: pelo, cejas y ropa).
Medidas en cm con la separación de ojos fija en 6,3: así se copian directamente las proporciones de una foto de frente."""
if FASE == 1:
    C_ = P['cara']; OX, OY, OZ, OR = 3.15, .9, C_.get('oz', 5.15), P['ojo']; BY = C_['boca']; ANB = C_['ancho_boca']
    def craneo(p):
        q = par(p); q[..., 0] = np.sqrt(q[..., 0]**2 + .5) - .35 * np.exp(-q[..., 0]); a = 1.9 * G['mand']; c = C_
        d = elip(p, (0, 3.6, -1.6), (c['sien'], 8.2, 8.9))
        d = une(d, elip(p, (0, -.9, .5), (c['pomulo'], 7.4, 6.6)), 2.6)                                   # cara media
        g, m = V(*c['quijada']), V(*c['barbilla']); g = g + V(0, -.5 * a, 0); m = m + V(0, -a, -.25 * a); rq, rb = c['r_quijada'], c['r_barbilla']
        d = une(d, curva(q, [V(c['pomulo'] - 2.6, -1.2, .2), g, (g + m) / 2 + V(c.get('carne', .25), -.1, .1), V(m[0], m[1] + .25, m[2] - .5)], [2.4, rq, (rq + rb) / 2, rb], .5), 2.2)      # mandíbula, sin escalón
        d = une(d, L((q - V(0, m[1] + .1, m[2])) * V(.8, 1, 1)) - rb * .92, 1.8)
        d = une(d, elip(p, (0, BY + .1 - a * .3, 3.5), (4.0, 3.2, 3.55)), 2.2)                                      # zona de la boca
        d = une(d, L(q - V(*c['mejilla'])) - c['r_mejilla'], 2.6)
        d = quita(d, elip(q, (3.3, 1.0, 8.35), (2.35, 1.65, 1.55)), 1.5)                                            # cuencas
        d = une(d, cap(q, (1.3, 2.75, 6.55), (4.7, 2.75, 5.1), .75, .62), 1.4)                                  # arco de las cejas
        return d
    def nariz_r(p):
        n = P['nariz']; q = par(p); y, z = n['y'], n['z']; r = n['punta']
        d = une(cap(p, (0, 2.0, n['raiz']), (0, y + 1.0, z - .75), n['puente'], n['puente'] * 1.12), L((p - V(0, y + .15, z - r)) * V(.92, 1.05, 1)) - r, .8)
        d = une(d, elip(q, (n['ancho'] - n['ala'] * .85, y - .05, z - 1.75), (n['ala'], n['ala'] * .88, n['ala'] * 1.25)), .5)
        d = une(d, elip(p, (0, y - .42, z - 1.35), (.42, .5, .9)), .4)
        return quita(d, elip(q, (n['ancho'] * .47, y - .80, z - 1.35), (.42, .30, .62)), .28)
    def oreja_r(p):
        o = C_.get('oreja', 1.0); q = par(p) - V(C_['sien'] + .25, -.4, -1.4); q[..., 0] -= .10 * np.maximum(q[..., 1], -1); c, s = math.cos(.62), math.sin(.62); q = np.stack([q[..., 0] * c + q[..., 2] * s, q[..., 1], -q[..., 0] * s + q[..., 2] * c], -1) / o
        d = une(elip(q, (0, .55, 0), (.55, 1.95, 1.45)), elip(q, (0, -1.7, .35), (.5, 1.05, .85)), .7); d = quita(d, elip(q, (.62, .35, .15), (.5, 1.35, .88)), .30)
        d = une(d, elip(q, (.25, .1, -.15), (.22, .85, .42)), .3)
        if 'punta' in C_: d = une(d, curva(q, [(0, 1.0, -.2), (.5, 2.6, -.9), (1.1, 1.2 + C_['punta'], -1.9)], [1.0, .72, .12], .5), .7)      # oreja de duende
        return d * o
    P['ancho'] = C_['sien']
    def hueco_r(p):
        if G['abre'] < .05: return p[..., 0] * 0 + 9
        cy, cz, h = (LS[4][1] + LI[4][1]) / 2, (LS[4][2] + LI[4][2]) / 2, (LS[4][1] - LI[4][1]) / 2 * .62; q = p.copy(); q[..., 1] -= G['comisura'] * 1.2 * np.minimum((p[..., 0] / ANB)**2, 1.4); return elip(q, (0, cy, cz - 1.0), (ANB * .86, max(h, .12), 3.2))
    def dientes_f(p):
        R_ = ANB * 1.06; y, z = LS[4][1], LS[4][2]; return np.maximum(np.abs(L(np.stack([p[..., 0], (p[..., 2] - z + R_ + .52) * .95], -1)) - R_) - .22, np.abs(p[..., 1] - (y - .02 - .06 * G['comisura'])) - P.get('diente', .62) + .02 * np.abs(np.sin(p[..., 0] * 2.6))) - .08
else:
    H_ = P['pelos']; CEN = V(0, 3.6, -1.6); RAD = V(C_['sien'], 8.2, 8.9); LOCKS = []
    if P.get('surcos'):                                                                       # sonrisa marcada a los lados de la boca
        piel0 = piel
        def piel(p): return quita(piel0(p), curva(par(p), [sobre(P['nariz']['ancho'] + .55, P['nariz']['y'] + .3, .10), sobre(ANB + .75, BY + 1.3, .10), sobre(ANB + 1.15, BY - .5, .10)], [.04, .08, .03]), P['surcos'])
    def cuero(p, alto=0):                                                                               # punto del cuero cabelludo en la dirección de p, a cierta altura
        e = (p - CEN) / (RAD + alto); return CEN + e / max(L(e), 1e-6) * (RAD + alto)
    def linea(x): return np.interp(x, H_['linea'][0], H_['linea'][1])                                    # hasta dónde baja el pelo en la frente
    def fuera(p): return p[1] < (linea(p[0]) if p[2] > 2.2 else np.interp(p[2], (-6.5, -3.4, -2.2, .6, 2.2), (-6.2, -4.6, H_['patilla'] + 2.4, H_['patilla'], linea(p[0]) if p[2] > 1.6 else H_['patilla'])))
    def mechon(p0, largo, alza, r, onda=0, fase=0, punta=.10):
        """Sigue la corriente del pelo desde p0. alza: cuánto se separa de la cabeza en su punto medio; onda: rizo."""
        n = 9; p = cuero(p0, .45); pts, D = [], None; paso = largo / (n - 1)
        for i in range(n):
            t = i / (n - 1); nor_ = (p - CEN) / RAD**2; nor_ /= L(nor_); f = FLUJO(p) ; f = f - nor_ * (f @ nor_); f /= max(L(f), 1e-6); D = f if D is None else D * .45 + f * .55; D /= L(D); lado = np.cross(nor_, D)
            h = alza(p0, t) + H_.get('base', .5) + H_.get('copa', .5) * rampa(p[1], 3, 9) - .45; q = p + nor_ * h
            if onda: q = q + (lado * math.sin(t * onda[0] + fase) + nor_ * .8 * math.cos(t * onda[0] + fase)) * onda[1] * min(1, .35 + t * 1.6)
            pts.append(q); s = cuero(p + D * paso, .45)
            if (fuera(s) or tope(p0, s)) and i > 1: break
            p = s
        k = len(pts)
        if k < 3: return
        A_ = np.array(pts); u = np.linspace(0, k - 1, (k - 1) * (3 if onda else 2) + 1); i0 = np.clip(u.astype(int), 0, k - 2); f = (u - i0)[:, None]; g = np.gradient(A_, axis=0); h0, h1 = A_[i0], A_[i0 + 1]      # curva suave por los puntos
        S_ = h0 * (2 * f**3 - 3 * f**2 + 1) + g[i0] * (f**3 - 2 * f**2 + f) + h1 * (3 * f**2 - 2 * f**3) + g[i0 + 1] * (f**3 - f**2); m = len(S_)
        LOCKS.append((list(S_), [max(punta, r * math.sin(math.pi * (.16 + .80 * i / (m - 1)))**.75) for i in range(m)]))
    tope = H_.get('tope', lambda a, b: False); H_['peinar']()
    def pelo(p):
        y, z = p[..., 1], p[..., 2]; frente_ = np.interp(p[..., 0], H_['linea'][0], H_['linea'][1]) + H_.get('raiz', 1.2)                 # la base nace más arriba que las puntas
        baja = np.interp(z, (-7, -4.2, -2.6, .3, 2.6, 4.2), (-6.5, -5.2, H_['patilla'] + 2.6, H_['patilla'], 3.2, 20)); borde = np.where(z > 2.6, np.minimum(y - np.minimum(baja, frente_), 9), y - baja); borde = np.where(z > 4.2, y - frente_, borde)
        grano = .05 * np.sin(p[..., 0] * 7 + y * 2.3 + 1.4 * np.sin(z * 1.1)) * np.sin(z * 5.5 + y * 1.7) + .035 * np.sin(y * 3 + z * 9)
        d = craneo(p) - (H_.get('base', .5) + H_.get('copa', .5) * rampa(y, 3, 9)) * rampa(borde, -.1, 1.1) + 1.6 * rampa(-borde, 0, .4) + P.get('grano', 1) * grano * rampa(borde, 0, .6)
        forma = d.shape; P_ = p.reshape(-1, 3); orden = np.argsort(P_[:, 1]); Q_ = P_[orden]; Y_ = Q_[:, 1]; D_ = d.reshape(-1)[orden]                                # ordenados por altura: cada mechón solo mira su franja
        for (pts, r), lo, hi in zip(LOCKS, CAJ[0], CAJ[1]):
            i, j = np.searchsorted(Y_, lo[1]), np.searchsorted(Y_, hi[1])
            if j <= i: continue
            t = Q_[i:j]; m = i + np.nonzero((t[:, 0] > lo[0]) & (t[:, 0] < hi[0]) & (t[:, 2] > lo[2]) & (t[:, 2] < hi[2]))[0]
            if len(m): D_[m] = une(D_[m], curva(Q_[m], pts, r, .02), H_.get('une', .08))
        d = np.empty(len(D_)); d[orden] = D_; d = d.reshape(forma)
        if 'largo' in H_: w_ = np.arctan2(p[..., 0], p[..., 2] + 1.6); d = d + (.13 * np.sin(w_ * 30 + 1.8 * np.sin(y * .45 + 2 * w_)) + .06 * np.sin(w_ * 71 + 2.6 * np.sin(y * .4))) * rampa(borde, 0, 1)      # hebras de la melena
        if P.get('chistera'): d = np.maximum(d, (p - CH) @ EJ + .5)                                    # el pelo no atraviesa el sombrero
        return np.maximum(d, -(craneo(p) + .8))
    CAJ = [np.array([np.min(x[0], 0) - .95 for x in LOCKS]), np.array([np.max(x[0], 0) + .95 for x in LOCKS])]
    TONO = rnd.random(len(LOCKS))
    def color_pelo(v):                                                                                 # cada mechón tiene su tono; el fondo queda oscuro
        a, b = np.array(P['pelo']), np.array(H_['claro']); cerca, k = np.full(len(v), 9.), np.full(len(v), .1)
        for i, (pts, r) in enumerate(LOCKS):
            A_ = np.array(pts); m = np.nonzero(((v > A_.min(0) - 1) & (v < A_.max(0) + 1)).all(-1))[0]
            if len(m): x = curva(v[m], pts, r, .02); g = x < cerca[m]; cerca[m[g]] = x[g]; k[m[g]] = TONO[i]
        fib = .5 + .5 * np.sin(v[:, 0] * 6 + v[:, 1] * 5 + v[:, 2] * 4); return a + (b - a) * ((.15 + .85 * k) * (.75 + .25 * fib))[:, None]
    def ceja_pts(s):
        r = []
        for t in np.linspace(0, 1, 7): x = np.interp(t, (0, 1), P['cejas']['x']); y = np.interp(t, (0, .35, .7, 1), P['cejas']['y']) + G['ceja'] * .75 + G['frunce'] * (1 - t)**1.5; r.append(sobre(x, y, .02))
        return r
    CEJ = ceja_pts(1)
    def cejas(p):
        q = par(p); c = P['ceja']; pelillo = .012 * np.sin(q[..., 0] * 17 - q[..., 1] * 7 + 2 * np.sin(q[..., 0] * 3)); d = np.minimum(curva(q, CEJ, [c * k for k in (.62, .92, 1.0, .95, .78, .5, .12)], .5), 9)
        return d + pelillo
    COMPL = []                                                                                      # (nombre, forma, desde, hasta, paso, color, hueso, material)
    def anillo(p, c, rx, rz, r, cae=0, ry=None):                                                     # rosco alrededor del cuello; cae: baja por delante
        x, y, z = p[..., 0] - c[0], p[..., 1] - c[1], p[..., 2] - c[2]; a = np.arctan2(x / rx, z / rz); k = np.sqrt((x / rx)**2 + (z / rz)**2); dr = (k - 1) * np.sqrt((rx * np.sin(a))**2 + (rz * np.cos(a))**2); return np.sqrt(dr**2 + ((y + cae * np.cos(a)) * r / (ry or r))**2) - r, a
    if P.get('bufanda') == 'suelta':                                                                  # cuelga a los dos lados, abierta
        def bufanda(p):
            q = par(p); ej = [(.01, -12.2, -8.3), (3.6, -12.6, -7.2), (5.9, -13.6, -3.4), (5.9, -15.9, 1.8), (5.0, -20.5, 6.6), (4.6, -28, 8.6), (4.7, -38, 8.3), (4.8, -47, 7.6)]; w = p.copy(); w[..., 0] = np.abs(p[..., 0]) + .35 * np.sin(p[..., 1] * .33 + (p[..., 0] > 0)) * rampa(p[..., 1], -16, -24)
            d = curva(w, ej, [2.0, 2.05, 2.1, 2.2, 2.35, 2.4, 2.45, 2.5], .3); return d + .16 * np.sin(w[..., 0] * 3.1 + w[..., 2] * 2.2 + .7 * np.sin(p[..., 1] * .5)) + .05 * np.sin(p[..., 1] * 5 + w[..., 0]) * (p[..., 1] < -44)
        COMPL.append(('bufanda', bufanda, (-10, -51, -12), (10, -9, 13), .26, P['color_bufanda'], 'columna', dict(rug=.95, velo=.7)))
    if P.get('bufanda') == 'vuelta':                                                                  # dos vueltas al cuello
        def bufanda(p):
            d1, a1 = anillo(p, (0, -12.6, -2.0), 5.0, 5.3, 1.75, .9); d2, a2 = anillo(p, (.2, -14.6, -1.7), 6.1, 6.6, 1.95, 1.1); d1 = d1 + .17 * np.sin(a1 * 4 + p[..., 1] * 3.2 + np.sin(a1 * 3)); d2 = d2 + .19 * np.sin(-a2 * 3 + p[..., 1] * 2.7 + 1.3 * np.sin(a2 * 2 + 1)); d = une(d1, d2, .25)
            cola = curva(p, [(-2.2, -15.6, 5.2), (-3.0, -19, 7.2), (-3.5, -26, 8.6), (-3.6, -33, 8.7)], [1.7, 2.1, 2.3, 2.4], .3) + .16 * np.sin(p[..., 0] * 3 + .6 * np.sin(p[..., 1] * .5)); return une(d, cola, .4)
        COMPL.append(('bufanda', bufanda, (-10, -37, -12), (10, -8, 13), .26, P['color_bufanda'], 'columna', dict(rug=.95, velo=.7)))
    if P.get('capucha'):
        def capucha(p):
            q = par(p); d = curva(q, [(.01, -12.5, -11.2), (5.0, -12.8, -10.2), (8.6, -14.6, -5.6), (8.0, -16.4, .4), (5.4, -17.6, 4.2)], [3.1, 3.0, 2.7, 2.2, 1.7], 1.0); d = quita(d, curva(q, [(.01, -9.6, -9.2), (4.4, -10, -8.2), (7.0, -11.6, -4)], [1.7, 1.6, 1.1], .8), .8); return d + .10 * np.sin(q[..., 0] * 1.4 + p[..., 1] * 1.1)
        def cordones(p): return curva(par(p), [(2.3, -20.0, 6.4), (2.6, -24, 7.9), (2.5, -29, 8.6), (2.8, -34, 8.8)], [.30, .30, .30, .42], .1)
        COMPL += [('capucha', capucha, (-13, -23, -16), (13, -7, 9), .26, P['ropa'], 'columna', dict(rug=.92, velo=.5)), ('cordones', cordones, (-5, -36, 4), (5, -18, 12), .16, (.62, .62, .62), 'columna', dict(rug=.8))]
    if P.get('collar'):                                                                               # perlas con cuentas de colores
        n = 44; CU = [((a := 2 * math.pi * i / n), V(5.15 * math.sin(a), -12.9 - 1.75 * math.cos(a) - .15 * math.cos(2 * a), -2.1 + 5.35 * math.cos(a)))[1] for i in range(n)]; RC = [.40 if i % 7 in (2, 3, 5) else .47 for i in range(n)]
        TC = [(.78, .74, .68), (.78, .74, .68), (.10, .22, .62), (.62, .05, .06), (.78, .74, .68), (.08, .42, .36), (.78, .74, .68), (.78, .74, .68), (.32, .12, .50), (.80, .78, .74), (.70, .12, .10), (.78, .74, .68), (.78, .74, .68)]
        def collar(p): return np.min([L(p - c) - r for c, r in zip(CU, RC)], 0)
        def color_collar(v): i = np.argmin([L(v - c) for c in CU], 0); return np.array(TC)[i % len(TC)]
        COMPL.append(('collar', collar, (-6.5, -17, -9), (6.5, -9, 5), .10, color_collar, 'columna', dict(rug=.16, barniz=1)))
    if P.get('barba'):                                                                               # barba larga de duende: baja hasta el pecho en mechones
        BARBA = [1]
        def barba(p):
            q = par(p); x, y = q[..., 0], p[..., 1]; o = np.sin(p[..., 0] * 2.1 + 1.6 * np.sin(y * .45 + p[..., 0] * .3)); f = np.sin(p[..., 0] * 5.2 + 2.2 * np.sin(y * .5)) + .5 * np.sin(p[..., 0] * 11 + y)
            borde = np.minimum(-1.6 - .10 * x - y + 2.6 * rampa(x, 5.6, 7.4), p[..., 2] + 1.2); lados = craneo(p) - (1.15 - .85 * rampa(x, 4.6, 7.0)) * rampa(borde, -.1, 2.2) + 1.6 * rampa(-borde, 0, .5)
            d = une(lados, elip(p, (0, -9.6, 4.6), (5.6, 4.6, 3.6)), 1.6); d = une(d, curva(p, [(0, -11, 4.6), (0, -14, 5.6), (.3, -17.2, 6.2)], [4.0, 2.7, .4], 1.2), 2.0); d = d + .20 * o + .07 * f
            d = quita(d, elip(p, (0, BY - .1, 7.5), (ANB + .75, 1.9, 4.5)), .7)
            for k in (0, 1): d = une(d, curva(q, [sobre(.35, BY + 1.75, .55), sobre(2.0, BY + 1.45, .85), sobre(3.8, BY + .2, .65), sobre(5.0, BY + .9, .7)], [.62, .85, .66, .14], .4) + .05 * f, .22)
            return np.maximum(d, -(craneo(p) + .9))
    if P.get('pajarita'):
        def pajarita(p): q = par(p); d = une(elip(q, (2.9, -18.6, 8.6), (2.6, 1.9, 1.0)), L(p - V(0, -18.6, 9.1)) - 1.0, .35); return d + .10 * np.sin(q[..., 1] * 3.4)
        COMPL.append(('pajarita', pajarita, (-6, -21.5, 5), (6, -15.5, 12), .12, P['pajarita'], 'columna', dict(rug=.35, velo=.5)))
    if P.get('chistera'):
        EJ = V(-.16, .97, -.10); EJ /= L(EJ); CH = V(.2, 8.3, -.9)
        def chistera(p): q = p - CH; h = q @ EJ; r = np.sqrt(np.maximum(L(q)**2 - h**2, 0)); cop = np.maximum(r - (7.1 - .05 * h + .022 * h**2), np.abs(h - 4.6) - 4.9) - .25; ala = np.maximum(r - 10.4, np.abs(h - .0035 * r**2) - .22) - .20; return une(cop, ala, .5)
        def color_chistera(v): h = (v - CH) @ EJ; return np.where(((h > .75) & (h < 2.5))[:, None], V(.012, .012, .014), np.array(P['ropa']))
        COMPL.append(('chistera', chistera, (-12.5, 4, -13.5), (12.5, 21, 12), .20, color_chistera, 'cabeza', dict(rug=.35, brilla=1)))
    if P.get('pendientes'):
        PX, PY, PZ = C_['sien'] + .55, -3.0, -.8
        def pendientes(p):
            q = par(p) - V(PX, PY, PZ)
            if P['pendientes'] == 1: return np.minimum(curva(q, [(0, .3, 0), (0, -2.6, 0)], [.10, .10]), L(q - V(0, -3.0, 0)) - .52)
            return np.sqrt((np.sqrt((q[..., 1] + 1.7)**2 + q[..., 2]**2) - 1.9)**2 + q[..., 0]**2) - .17
        COMPL.append(('pendientes', pendientes, (-9, -7.5, -4), (9, -2, 2.5), .09, (.85, .55, .16), 'cabeza', dict(rug=.16, barniz=1)))
    if P.get('gafas'):
        GZ, GR_ = P['gafas']['z'], P['gafas']['r']
        def gafas(p):
            q = par(p); x, y = q[..., 0] - OX - .10, q[..., 1] - OY + .42; z = q[..., 2] - GZ + .035 * np.maximum(q[..., 0], 0)**2; a = np.maximum(np.abs(x) * .985, 0); k = np.sqrt(x**2 + (y * np.where(y > 0, 1.12, 1.0))**2) - GR_
            ar = np.sqrt(k**2 + (z * .8)**2) - (.21 + .10 * rampa(y, .3, 2.2)); pu = curva(q, [(0, OY + .75, GZ + .12), (.45, OY + .62, GZ + .02), (OX - GR_ + .25, OY + .15, GZ - .1)], [.24, .25, .24], .1)
            pa = curva(q, [(OX + GR_ - .1, OY + .85, GZ - 1.15), (C_['sien'] + .30, OY + 1.05, GZ - 2.2), (C_['sien'] + .55, OY + .9, 1.0), (C_['sien'] + .45, OY + .1, -2.2)], [.27, .26, .22, .2], .1); return np.minimum(np.minimum(ar, pu), pa)
        COMPL.append(('gafas', gafas, (-9, -3.5, -4), (9, 5.5, GZ + 1.5), .10, (.018, .011, .008), 'cabeza', dict(rug=.16, barniz=1)))
