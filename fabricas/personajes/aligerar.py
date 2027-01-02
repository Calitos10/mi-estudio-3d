"""Versión ligera de un personaje, para grupos: junta los puntos que caen en la misma celda y deja la boca ya cerrada.
Uso: python aligerar.py <carpeta del personaje> <carpeta de salida> [celda en metros, .0045]. Conserva mandíbula y párpados."""
import json, os, sys
import numpy as np
O, D = sys.argv[1], sys.argv[2]; paso = float(sys.argv[3]) if len(sys.argv) > 3 else .0045; DEJA = ('mandibula', 'parpado50', 'parpado100')
J = json.load(open(O + '/personaje.json')); B = open(O + '/' + J['modelo'], 'rb').read(); sale = bytearray(); antes = ahora = 0
def mete(a):
    while len(sale) % 4: sale.append(0)
    p = len(sale); sale.extend(np.ascontiguousarray(a).tobytes()); return p
for p in J['partes']:
    n = p['n']; lee = lambda off, t, k: np.frombuffer(B, t, n * k, off).reshape(n, k); P = lee(p['pos'], '<f4', 3).copy(); N = lee(p['nor'], 'i1', 3); C = lee(p['col'], 'u1', 3); I = np.frombuffer(B, '<u4', p['i'], p['ind']).reshape(-1, 3)
    fino = paso * {'ojo': .35, 'cejas': .5, 'bigote': .6, 'pendientes': .4}.get(p['nombre'], .8 if p['nombre'] == 'piel' else 1)
    for f in p['defs']:
        if f['nombre'] == 'cerrar': P += (lee(f['pos'], '<i2', 3) * f['escala']).astype('f4')
    _, idx, inv = np.unique(np.round(P / fino).astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv[I]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = np.unique(T, axis=0); antes += len(I); ahora += len(T)
    q = {**p, 'n': len(idx), 'i': int(T.size), 'pos': mete(P[idx]), 'nor': mete(N[idx]), 'col': mete(C[idx]), 'ind': mete(T.astype('<u4'))}
    if p.get('hue') is not None: q['hue'] = mete(lee(p['hue'], 'u1', 4)[idx]); q['pes'] = mete(lee(p['pes'], 'u1', 4)[idx])
    q['defs'] = [{**f, 'pos': mete(lee(f['pos'], '<i2', 3)[idx]), 'nor': mete(lee(f['nor'], 'i1', 3)[idx])} for f in p['defs'] if f['nombre'] in DEJA]; p.clear(); p.update(q)
os.makedirs(D, exist_ok=True); open(D + '/modelo.bin', 'wb').write(sale); J['modelo'] = 'modelo.bin'; J['origen'] += ' y aligerar.py'; json.dump(J, open(D + '/personaje.json', 'w'), ensure_ascii=False, indent=1); print(os.path.basename(D), antes, '->', ahora, 'triángulos,', len(sale) // 1024, 'KB')
