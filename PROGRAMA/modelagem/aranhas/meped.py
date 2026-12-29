"""mePed v2 de madeira (chapas de 3 mm cortadas a laser). Medidas em mm por cam_meped.py; a lógica das peças segue o projeto aberto mePed v2 (8 micro servos, pernas em paralelogramo)."""
import sys
import numpy as np
from manifold3d import CrossSection as CS, Manifold, JoinType
from comum import grava
E = 3.0
def circ(x, y, r): return CS.circle(r, 40).translate((x, y))
def ret(x0, y0, x1, y1, r=0): s = CS.square((x1 - x0 - 2 * r, y1 - y0 - 2 * r)).translate((x0 + r, y0 + r)); return s.offset(r, JoinType.Round, 2, 32) if r else s
def casco(*f): return CS.batch_hull(list(f))
def barra(a, b, r): return casco(circ(*a, r), circ(*b, r))
def furos(f, L):
    for x, y, r in L: f = f - circ(x, y, r)
    return f
def frisos(f, L):
    for x, y, w, h in L: f = f - ret(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    return f
P = 58.2; RB, YB, YA = 20.56, 45.6, 62.7; LK = 56.49; T0 = .82; RT = RB + LK * np.cos(T0)


def corpo(de_cima):
    f = ret(-26, -47, 26, 47, 4)
    for sx in (-1, 1):
        for sz in (-1, 1): f = f + casco(circ(sx * P, sz * P, 10.5), circ(sx * 22, sz * 30, 13))
    for sx in (-1, 1):
        for sz in (-1, 1):
            if de_cima: a = np.degrees(np.arctan2(sz, sx)); f = f - ret(-17.2, -6.2, 6.2, 6.2).rotate(a).translate((sx * P, sz * P)); f = f + (circ(sx * P, sz * P, 12.5) - ret(-17.2, -6.2, 6.2, 6.2).rotate(a).translate((sx * P, sz * P)) - circ(sx * P, sz * P, 6.3))
            else: f = furos(f, [(sx * P, sz * P, 1.6)])
            f = furos(f, [(sx * 34, sz * 37, 1.6)])
    f = frisos(f, [(x, s * 44.5, 11, 3) for x in (-13, 13) for s in (-1, 1)] + [(s * 22.5, z, 3, 11) for z in (-20, 0, 20) for s in (-1, 1)]); return furos(f, [(0, 44.5, 1.6), (0, -44.5, 1.6)] + [(sx * 18, sz * 26, 1.6) for sx in (-1, 1) for sz in (-1, 1)])
def parede(c): f = ret(-21, 39, 21, 59.6) + ret(-18.5, 36, -7.5, 62.6) + ret(7.5, 36, 18.5, 62.6); return frisos(furos(f, [(0, 45.2, 1.6), (0, 53.4, 1.6)]), [(0, 41, 3, 4), (0, 57.6, 3, 4)])
def modulo(de_cima):
    f = casco(circ(-19, -4, 9), circ(-19, 4, 9), circ(4, -7, 9), circ(4, 7, 9)) + ret(-10, -17, 33, 9, 3); f = furos(f, [(-22, 0, 1.6), (28.5, 5.5, 1.6), (28.5, -13.5, 1.6)]); f = frisos(f, [(17, -6.5, 12, 3), (17, 3.6, 12, 3), (6, -10.5, 8, 2.6)])
    return furos(f, [(0, 0, 2.6), (-7, 0, .9), (-10, 0, .9), (-13, 0, .9)]) if de_cima else furos(f, [(0, 0, 1.6)])
def lateral():
    f = ret(11, 34, 33, 73, 1) + ret(11, 31, 23, 76); f = f - ret(RB - 17.2, YB - 6.3, RB + 6.2, YB + 6.3); return furos(f, [(RB, YA, 1.6), (RB + 8.8, YB, 1.0), (28, 68, 1.6), (15, 68, 1.6), (15, 57, 1.6)])
def lateral2(): f = ret(11, 34, 33, 73, 1) + ret(11, 31, 23, 76); return furos(f, [(RB, YA, 1.6), (RB, YB, 5.6), (28, 68, 1.6), (15, 68, 1.6)])
def bra(n): f = barra((0, 0), (LK * np.cos(T0), LK * np.sin(T0)), 4.95); f = furos(f, [(LK * np.cos(T0), LK * np.sin(T0), 1.6)]); return furos(f, [(0, 0, 1.6)] if n else [(0, 0, 1.2)] + [(k * np.cos(T0), k * np.sin(T0), .8) for k in (6, 9, 12)])
def canela():
    yt = YA + LK * np.sin(T0); f = casco(circ(RT, yt, 6), circ(RT, yt - 17.1, 6), circ(RT + 1.2, 25, 5.4)) + casco(circ(RT + 1.2, 25, 5.4), ret(RT - 4.2, 0, RT + 6, 1)); return furos(f, [(RT, yt, 1.6), (RT, yt - 17.1, 1.6)])
def apoio_sensor(): return frisos(ret(-7, 62.6, 7, 104, 2), [(0, 72, 3, 8)])


# nome: (desenho, plano, posição do meio da espessura). 'y' = chapa deitada (x,z); 'z' = de pé de frente (x,y); 'r' = de pé no plano da perna (raio, altura), vira (t, y, r)
PECAS = {'corpo_cima': (corpo(True), 'y', 61.1), 'corpo_baixo': (corpo(False), 'y', 37.5), 'parede': (parede(0), 'z', 44.5), 'modulo_cima': (modulo(True), 'ry', 74.5), 'modulo_baixo': (modulo(False), 'ry', 32.5), 'lateral': (lateral(), 'r', -6.5), 'lateral_2': (lateral2(), 'r', .3), 'biela_baixo': (bra(0), 'r', 4.5), 'biela_cima': (bra(1), 'r', 4.5), 'canela': (canela(), 'r', 1.35), 'suporte_sensor': (apoio_sensor(), 'z', 47.6)}
def chapa(cs, plano, c, esp):
    s = Manifold.extrude(cs, esp).translate((0, 0, -esp / 2))
    if plano == 'y': s = s.rotate((90, 0, 0)).mirror((0, 0, 1)).mirror((0, 1, 0)) if 0 else s.transform(np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0]], float)); return s.translate((0, c, 0))
    if plano == 'z': return s.translate((0, 0, c))
    if plano == 'r': return s.transform(np.array([[0, 0, 1, 0], [0, 1, 0, 0], [-1, 0, 0, 0]], float) if 0 else np.array([[0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 0, 0]], float)).translate((c, 0, 0))
    return s.transform(np.array([[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0]], float)).translate((0, c, 0))
if __name__ == '__main__':
    for n, (cs, pl, c) in PECAS.items():
        s = chapa(cs, pl, c, E); s = grava(sys.argv[1], n, s, sys.argv[2]); a = (cs.offset(.1, JoinType.Miter) - cs.offset(-.22, JoinType.Miter)); q = grava(sys.argv[1], n + '_borda', chapa(a, pl, c, E - .5)); print(n, len(s.decompose()), s.num_tri(), round(s.volume() / 1000, 2), 'cm3')
        # desenho para corte a laser
        import os; L = [k for k in cs.to_polygons()]; os.makedirs(sys.argv[2], exist_ok=True); open(os.path.join(sys.argv[2], n + '.dxf'), 'w').write('0\nSECTION\n2\nENTITIES\n' + ''.join('0\nLWPOLYLINE\n8\ncorte\n90\n%d\n70\n1\n' % len(k) + ''.join('10\n%.3f\n20\n%.3f\n' % (u, v) for u, v in k) for k in L) + '0\nENDSEC\n0\nEOF\n')
