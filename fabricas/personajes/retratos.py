"""Datos de los personajes hechos a partir de una foto: medidas de la cara, peinado y ropa. Lo lee personaje.py."""
def peinar_galan():                                                                 # corto, liso, con el flequillo peinado hacia un lado
    global FLUJO
    COR = V(1.2, 11.2, -4.6)                                                        # remolino
    def FLUJO(p):
        d = p - COR; d /= max(L(d), 1e-6); k = rampa(p[2], -1.5, 4.5); return d * (1 - .45 * k) + V(-.95, -.28, .25) * k * .9
    for i, e in enumerate(direcciones(900)):
        if e[1] < -.45: continue
        p = CEN + e * RAD
        if fuera(cuero(p, .4) + V(0, -.5, 0)): continue
        delante = rampa(p[2], 0, 6); arriba = rampa(p[1], 3, 10); mechon(p, 3.0 + 3.2 * max(delante, arriba) + .8 * rnd.random(), lambda p0, t, a=.35 + .85 * arriba + .35 * delante, b=rnd.random(): .25 + (a + .35 * b) * math.sin(math.pi * min(1, .12 + .74 * t)), .34 + .14 * rnd.random())
def peinar_rubio():                                                                 # más largo arriba, levantado y echado a un lado; corto en los lados
    global FLUJO
    def FLUJO(p):
        k = rampa(p[1], 5.0, 8.5); return V(-1.0, .10 - .12 * (p[0] < -3), .62 * rampa(p[2], -4, 3) - .1) * k + V(-.05 * p[0], -1, -.35) * (1 - k)
    for i, e in enumerate(direcciones(900)):
        if e[1] < -.45: continue
        p = CEN + e * RAD
        if fuera(cuero(p, .4) + V(0, -.4, 0)): continue
        arriba = rampa(p[1], 5.5, 8.8); delante = rampa(p[2], -2, 5); b = rnd.random()
        mechon(p, 2.0 + arriba * (4.2 + 1.2 * delante) + .8 * b, lambda p0, t, a=.10 + arriba * (1.25 + 1.0 * delante), b=b: .15 + a * (.55 + .5 * b) * math.sin(math.pi * min(1, .18 + .62 * t)) + a * .25, .27 + .15 * arriba + .10 * b, (3.2, .22 * arriba), 6 * b)
def peinar_rizos():                                                                 # mucho volumen, rizos sueltos que caen sobre la frente
    global FLUJO
    COR = V(.8, 11.6, -3.6)
    def FLUJO(p): d = p - COR; c = L(d); return d / max(c, 1e-6) * min(1, c / 5) + V(-.30, -.40, .25) + .75 * np.sin(p * 1.5 + V(1, 3, 5))
    for i, e in enumerate(direcciones(1050)):
        if e[1] < -.42: continue
        p = CEN + e * RAD
        if fuera(cuero(p, .4) + V(0, -.3, 0)): continue
        arriba = rampa(p[1], 1.5, 7.5); b, c = rnd.random(), rnd.random()
        mechon(p, 2.8 + 2.6 * arriba + 1.6 * b, lambda p0, t, a=arriba, b=b: -.2 + (.7 + .9 * a) * (.3 + 1.0 * b) * math.sin(math.pi * min(1, .15 + .66 * t)), .40 + .26 * c, (6.5 + 4 * c, .26 + .30 * b), 6.28 * c, .06)
def peinar_ondas():                                                                 # melena larga con raya a un lado, que cae por detrás de los hombros
    fin_ = H_.get('largo', -22)
    for i, e in enumerate(direcciones(520)):
        if e[1] < -.30: continue
        p = CEN + e * RAD
        if fuera(cuero(p, .4) + V(0, -.3, 0)): continue
        a0 = math.atan2(p[0] - 1.6 * rampa(p[1], 5, 10), p[2] + 1.6); s = 1 if a0 >= 0 else -1; b, c = rnd.random(), rnd.random(); a1 = s * max(abs(a0), 1.42 + .35 * b); y1 = fin_ + 4.5 * b + 2.5 * abs(math.cos(a1)); fa = 2.2 * a1 + 1.2 * c; pts = []
        for y in np.linspace(p[1], y1, max(6, int((p[1] - y1) / 1.5))):
            k = rampa(y, p[1], min(p[1] - .5, 3.6)); a = a0 + (a1 - a0) * k; baja = rampa(y, 1, -7); r = math.sqrt(max(.02, 1 - ((y - CEN[1]) / 8.9)**2)) if y > 1 else .95; h = .75 + 1.1 * b * rampa(p[1] - y, 0, 6); rx, rz = (7.25 + h) * r * (1 - baja) + (7.4 + 1.3 * b + .10 * -min(y, 0)) * baja, (8.9 + h) * r * (1 - baja) + (7.6 + 1.2 * b) * baja
            o = 1.05 * math.sin(-y * .50 + fa) * rampa(p[1] - y, 1, 8); pts.append(V(rx * math.sin(a + o * .11), y, -1.6 + rz * math.cos(a + o * .11) + o * .5))
        if len(pts) > 3: k = len(pts); r = .62 + .36 * c; LOCKS.append((pts, [max(.12, r * math.sin(math.pi * (.14 + .80 * j / (k - 1)))**.6) for j in range(k)]))
P.update({
 # LEO: cara ancha y suave, cejas rectas y bajas, nariz de punta ancha, labios gruesos.
 'galan': dict(piel=(.58, .305, .190), rubor=(.64, .215, .145), labio=(.36, .070, .062), iris=(.075, .035, .018), pelo=(.012, .0065, .005), tela='chaqueta', ropa=(.016, .016, .019), ropa2=(.085, .095, .045),
   cara=dict(sien=7.25, pomulo=7.3, quijada=(4.95, -5.4, .9), barbilla=(1.45, -8.8, 4.35), r_quijada=2.15, r_barbilla=2.5, carne=.50, mejilla=(4.2, -2.9, 3.5), r_mejilla=2.35, boca=-6.2, ancho_boca=2.45), nariz=dict(y=-2.65, z=8.9, raiz=6.75, puente=.72, punta=1.15, ancho=1.95, ala=.78),
   cejas=dict(x=(1.45, 5.35), y=(2.45, 2.68, 2.82, 2.25)), ceja=.50, color_ceja=(.040, .022, .015), labios=.70, ojo=1.88, cuello=3.9, hombro=12.6, parpado=.15, pestana=(.03, .018, .014), 
   pelos=dict(peinar=peinar_galan, linea=((-7.5, -5, -2, 1, 3.5, 6, 7.5), (4.0, 4.5, 5.1, 5.9, 6.1, 5.3, 3.6)), patilla=.7, base=.45, copa=.62, raiz=1.0, claro=(.032, .017, .012)),
   chaqueta=True, bufanda='suelta', color_bufanda=(.40, .315, .235), an=.95, alto=140, estira=.93, grueso=1.16, cadera=70, rodilla=38.5, brazos=(25, 22), mano=1.08, dedo=1.08, pantalon=(.018, .026, .050), zapato=(.70, .68, .64)),
 # RUBIO: cara larga, mandíbula marcada, nariz fina y recta, sonrisa ancha, gafas redondas.
 'rubio': dict(piel=(.70, .415, .305), rubor=(.72, .25, .19), labio=(.46, .115, .095), iris=(.10, .085, .055), pelo=(.190, .108, .048), tela='felpa', ropa=(.52, .52, .53), ropa2=(.02, .03, .07),
   cara=dict(sien=7.15, pomulo=6.95, quijada=(4.75, -5.5, .5), barbilla=(1.3, -9.0, 4.4), r_quijada=1.95, r_barbilla=2.1, mejilla=(4.2, -2.4, 3.7), r_mejilla=2.25, boca=-5.75, ancho_boca=3.35), nariz=dict(y=-2.75, z=9.35, raiz=6.95, puente=.56, punta=.92, ancho=1.65, ala=.62),
   cejas=dict(x=(1.45, 5.4), y=(2.75, 2.95, 3.1, 2.55)), ceja=.43, labios=.50, ojo=1.82, cuello=3.8, hombro=12.4, parpado=.14, pestana=(.12, .07, .045), color_ceja=(.085, .045, .022),
   pelos=dict(peinar=peinar_rubio, linea=((-7.5, -5.5, -3, 0, 3, 5, 6.2, 7.5), (4.2, 5.4, 6.4, 7.0, 7.2, 6.6, 5.0, 3.4)), tope=lambda a, b: a[1] > 6.6 and b[1] < 3.6 + 2.6 * abs(math.sin(a[2] * 37 + a[0] * 11)) and abs(b[0]) > 4.4, patilla=1.2, base=.34, copa=.70, raiz=.5, claro=(.60, .395, .20)),
   bufanda='vuelta', color_bufanda=(.012, .020, .052), capucha=True, diente=.80, gafas=dict(z=8.45, r=2.84), an=.95, alto=145, estira=.96, grueso=1.12, cadera=73.5, rodilla=40, brazos=(25.5, 22.5), mano=1.08, dedo=1.05, pantalon=(.050, .075, .130), zapato=(.70, .68, .64)),
 # RIZOS: cara ovalada y larga, nariz recta y larga, labio de abajo lleno, lunar en la barbilla.
 'rizos': dict(piel=(.70, .425, .325), rubor=(.72, .26, .21), labio=(.46, .062, .070), iris=(.085, .042, .020), pelo=(.011, .0065, .005), tela='algodon', manga=13, ropa=(.040, .040, .036), ropa2=(.1, .1, .1),
   cara=dict(sien=7.0, pomulo=6.95, quijada=(4.2, -5.4, .6), barbilla=(.9, -8.95, 4.3), r_quijada=2.0, r_barbilla=2.2, mejilla=(4.0, -2.8, 3.5), r_mejilla=2.3, boca=-6.2, ancho_boca=2.45), nariz=dict(y=-3.35, z=9.2, raiz=7.15, puente=.66, punta=.98, ancho=1.62, ala=.62),
   cejas=dict(x=(1.35, 5.45), y=(2.6, 2.82, 3.08, 2.5)), ceja=.52, color_ceja=(.030, .016, .011), labios=.62, ojo=1.86, cuello=3.7, hombro=12.4, parpado=.17, pestana=(.03, .018, .014), lunar=(-.2, -8.75, .22),
   pelos=dict(peinar=peinar_rizos, linea=((-7.5, -5.5, -3.5, -1, 1.5, 4, 6, 7.5), (1.8, 2.9, 3.2, 3.6, 4.4, 4.5, 3.9, 2.4)), patilla=.2, base=1.5, copa=1.9, raiz=1.1, claro=(.024, .012, .009), une=.07),
   escote=True, collar=True, an=.95, alto=143, estira=.94, grueso=1.14, cadera=72.5, rodilla=39.5, brazos=(25.5, 22.5), mano=1.08, dedo=1.05, pantalon=(.022, .024, .030), zapato=(.07, .07, .08)),
 # DUENDE de Nochevieja: cabezón, barba blanca larga, orejas de punta, esmoquin dorado y chistera.
 'duende': dict(piel=(.66, .34, .235), rubor=(.74, .17, .11), labio=(.46, .13, .10), iris=(.05, .16, .30), pelo=(.52, .50, .47), tela='lame', ropa=(.92, .56, .13), ropa2=(.78, .77, .74),
   cara=dict(sien=7.3, pomulo=7.5, quijada=(4.6, -5.0, .8), barbilla=(1.2, -7.6, 4.1), r_quijada=2.3, r_barbilla=2.4, carne=.5, mejilla=(4.2, -2.2, 4.0), r_mejilla=2.6, boca=-5.5, ancho_boca=2.7, oreja=1.12, punta=3.4), nariz=dict(y=-2.5, z=10.0, raiz=6.9, puente=.78, punta=1.62, ancho=2.3, ala=.92),
   cejas=dict(x=(1.2, 5.6), y=(2.7, 3.3, 3.7, 3.1)), ceja=.78, color_ceja=(.60, .58, .55), labios=.50, ojo=1.84, cuello=3.9, hombro=12.0, parpado=.12, pestana=(.12, .07, .05), grano=.3, barba=True, chistera=True, pajarita=(.012, .012, .014),
   pelos=dict(peinar=peinar_galan, linea=((-7.5, -5, -2, 1, 3.5, 6, 7.5), (4.0, 5.2, 6.4, 6.8, 6.6, 5.6, 3.6)), patilla=-2.0, base=.55, copa=.3, raiz=1.0, claro=(.80, .78, .74)),
   chaqueta=True, an=1.0, alto=94, estira=.78, grueso=1.38, cadera=31, rodilla=19.5, brazos=(17, 15), mano=1.22, dedo=1.2, pantalon=(.012, .012, .014), zapato=(.02, .02, .022)),
 # VERA: pelirroja, melena larga ondulada, vestido verde de lentejuelas.
 'vera': dict(piel=(.72, .44, .34), rubor=(.76, .26, .20), labio=(.50, .035, .045), iris=(.06, .17, .09), pelo=(.115, .026, .010), tela='lentejuelas', ropa=(.010, .150, .085), ropa2=(.1, .1, .1), vestido=dict(largo=44, vuelo=1.25, piernas=(.045, .035, .035)),
   cara=dict(sien=6.9, pomulo=6.75, quijada=(3.7, -5.0, .8), barbilla=(.5, -8.1, 4.3), r_quijada=1.9, r_barbilla=1.75, mejilla=(4.0, -2.0, 3.8), r_mejilla=2.4, boca=-5.35, ancho_boca=2.35), nariz=dict(y=-2.3, z=8.45, raiz=6.75, puente=.50, punta=.80, ancho=1.32, ala=.50),
   cejas=dict(x=(1.5, 5.3), y=(3.1, 3.6, 3.8, 3.05)), ceja=.27, color_ceja=(.085, .024, .012), labios=.66, ojo=2.05, cuello=2.95, hombro=9.6, parpado=.06, pestana=(.010, .006, .006), pendientes=1,
   grano=.25, pelos=dict(peinar=peinar_ondas, largo=-18.5, linea=((-7.5, -5.5, -3, 0, 2, 4, 6, 7.5), (3.0, 5.0, 6.4, 7.3, 7.6, 6.9, 5.0, 3.0)), patilla=-1.0, base=.45, copa=.65, raiz=.6, claro=(.36, .095, .030)),
   escote=True, an=.84, alto=141, estira=.90, grueso=1.0, cadera=74, rodilla=40, brazos=(24.5, 22), mano=.92, dedo=.95, zapato=(.55, .36, .10)),
 # ALMA: morena de piel oscura, rizos con mucho volumen, vestido granate con brillo y aros dorados.
 'alma': dict(piel=(.235, .098, .052), rubor=(.36, .08, .05), labio=(.34, .030, .040), iris=(.045, .020, .010), pelo=(.010, .006, .005), tela='lentejuelas', ropa=(.270, .012, .050), ropa2=(.1, .1, .1), manga=11, vestido=dict(largo=40, vuelo=1.5, piernas=(.235, .098, .052)),
   cara=dict(sien=6.9, pomulo=6.85, quijada=(3.9, -5.0, .8), barbilla=(.6, -8.0, 4.2), r_quijada=1.95, r_barbilla=1.85, mejilla=(4.05, -2.1, 3.8), r_mejilla=2.4, boca=-5.35, ancho_boca=2.5), nariz=dict(y=-2.3, z=8.5, raiz=6.6, puente=.60, punta=.92, ancho=1.62, ala=.62),
   cejas=dict(x=(1.5, 5.3), y=(3.1, 3.55, 3.75, 3.0)), ceja=.30, color_ceja=(.016, .009, .007), labios=.76, ojo=2.03, cuello=2.95, hombro=9.8, parpado=.06, pestana=(.006, .004, .004), pendientes=2,
   pelos=dict(peinar=peinar_rizos, linea=((-7.5, -5.5, -3.5, -1, 1.5, 4, 6, 7.5), (1.4, 4.6, 5.8, 6.4, 6.4, 5.8, 4.4, 1.4)), patilla=-2.6, base=2.1, copa=2.0, raiz=.6, claro=(.045, .022, .015), une=.07),
   escote=True, an=.84, alto=144, estira=.91, grueso=1.02, cadera=75.5, rodilla=41, brazos=(25, 22.5), mano=.92, dedo=.95, zapato=(.60, .42, .12)),
})
