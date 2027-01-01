"""Mano izquierda con móvil y el pulgar en varias posturas, para pulsar la pantalla. Parte de mano_movil.py.
Uso: python mano_pulgar.py carpeta_de_salida. Mallas: mano (lo que no se mueve), pulgar_0 (reposo) a pulgar_N (pulsando), manga, cuerpo y pantalla."""
import os
aqui = os.path.dirname(os.path.abspath(__file__)); fuente = open(aqui + '/mano_movil.py').read(); a, b = fuente.split("bpy.ops.wm.read_factory_settings(use_empty=True)\n"); exec(a)
N = 9; REP = np.array(PULGAR[:4]); ALTO = np.array([[-3.6, -6.6, -2.2], [-4.8, -3.6, .1], [-3.4, -1.7, 2.1], [-1.5, .15, 2.5]]); PUL = np.array([[-3.6, -6.6, -2.2], [-4.75, -3.6, -.1], [-3.1, -1.75, 1.6], [-1.15, -.05, .86]])
def pose(k): # primero se levanta y luego baja al botón
    x = REP + (ALTO - REP) * (k / .62) if k < .62 else ALTO + (PUL - ALTO) * ((k - .62) / .38); l = [np.linalg.norm(REP[i + 1] - REP[i]) for i in range(3)]
    for i in range(3): d = x[i + 1] - x[i]; x[i + 1] = x[i] + d / np.linalg.norm(d) * l[i] if i < 2 or k < .9 else x[i + 1]
    return x
bpy.ops.wm.read_factory_settings(use_empty=True); PASO = .09; poses = [pose(i / (N - 1)) for i in range(N)]; radio = PULGAR[4]
exec(b[b.index('def piel(p):'):b.index("v, c = malla(piel")])
def cerca(v): return np.min([np.min([cap(v, x[i], x[i + 1], radio[i], radio[i + 1]) for i in range(3)], 0) for x in poses], 0)
def pinta(v, n):
    u = np.clip(-unas(v) / .05, 0, 1)[:, None]; ao = oclusion(v, n)[:, None]; puntas = np.min([L(v - np.array(d[3])) for d in DEDOS + [PULGAR]] + [L(v - np.array(d[2])) * 1.15 for d in DEDOS + [PULGAR]], 0); rubor = np.clip(1 - puntas / 1.7, 0, 1)[:, None] * .55; base = np.array([.60, .27, .155]); col = base * (1 - rubor) + np.array([.64, .18, .10]) * rubor; col = col * (1 - u) + np.array([.80, .50, .42]) * u; return col * (ao ** np.array([.75, 1.1, 1.25]))
for i, x in enumerate(poses):
    PULGAR = (*x.tolist(), radio); v, c = malla(piel, [-9, -15.5, -8], [7, 5, 4.2], PASO); m = cerca(v)[c].min(1) < 1.0
    for nombre, t in [(f'pulgar_{i}', m)] + ([('mano', ~m)] if i == 0 else []): q = np.unique(c[t]); r = np.zeros(len(v), int); r[q] = np.arange(len(q)); w = v[q]; n = normales(piel, w); objeto(nombre, w, r[c[t]], n, pinta(w, n), 'piel')
    print('pulgar', i, int(m.sum()))
v, c = malla(manga, [-9, -20, -10.5], [3.5, -11, 1], .1); n = normales(manga, v); simplifica(objeto('manga', v, c, n, np.array([.055, .075, .11]) * oclusion(v, n)[:, None], 'tela'), .35)
exec(b[b.index('def liso('):b.index("if '--vista'")]); bpy.ops.export_scene.gltf(filepath=SAL + '/modelo.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
open(SAL + '/objeto.json', 'w').write('{\n  "nombre": "Mano izquierda con móvil y pulgar que pulsa",\n  "origen": "Creado por código: fabricas/objetos/mano_pulgar.py",\n  "licencia": "Propio",\n  "modelo": "modelo.glb",\n  "posturas": %d\n}\n' % N)
