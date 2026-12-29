"""Hexápode preto impresso em 3D, 18 servos. Medidas por cam_hexa.py: pé do meio a 100 unidades do centro. ESC tirada do servo MG90S que cabe na coxa (12,2 mm + 2 paredes = 11 unidades)."""
import sys
from comum import *
ESC = 1.4
TOPO = [(16.2, 26.5), (27.9, 0), (16.2, -26.5), (-16.2, -26.5), (-27.9, 0), (-16.2, 26.5)]; ABA = [(20.6, 29.6), (34, 0), (20.6, -29.6), (-20.6, -29.6), (-34, 0), (-20.6, 29.6)]
AZ = [-35, -90, -145, 35, 90, 145]; PIV = 41.5; QD = (55.5, 16.4); JO = (57.2, 50.3)      # pivô do giro, eixo do quadril e do joelho (raio, altura)


def hexa(x, z, k, r=3.0):
    p = [(a + (c - a) * k, b + (d - b) * k) for (a, b), (c, d) in zip(TOPO, ABA)]; q = [(a * (1 - r / np.hypot(a, b) * 1.12), b * (1 - r / np.hypot(a, b) * 1.12)) for a, b in p]; return pol(x, z, q) - r
def capa(P, o=0.):
    x, y, z = P; ks = np.linspace(0, 1, 7); D = np.stack([hexa(x, z, k) for k in ks]); k = np.clip((40 - y) / 17, 0, 1) * 6; i = np.minimum(k.astype(int), 5); f = k - i
    d = np.take_along_axis(D, i[None], 0)[0] * (1 - f) + np.take_along_axis(D, i[None] + 1, 0)[0] * f; return corta(d + o, np.maximum(y - 40 + o, 22.6 - y - o * 9), .9)
def tampa(P):
    x, y, z = P; d = tira(capa(P), capa(P, 1.4), .1); zf = 26.5 + (40 - y) / 17 * 3.1
    for i, h in enumerate([.9, .6, .9, .9, .5, .9, .7, .9, .6, .9, .9, .7]): d = np.minimum(d, np.maximum(np.maximum(A(x + 8.6 - i * 1.42) - .36, A(y - 35.6 - (h - .9) * .9) - 1.9 * h), A(z - zf) - .55))
    return d
def base(P):
    x, y, z = P; d = corta(hexa(x, z, .72, 2.5), np.maximum(y - 23.4, 3 - y), .8); d = tira(d, np.maximum(hexa(x, z, .72, 2.5) + 1.5, 4.6 - y), .1)
    for a in AZ:
        s, k = np.sin(np.radians(a)), np.cos(np.radians(a)); r, t = x * s + z * k, x * k - z * s; c = np.maximum(np.maximum(A(r - 37) - 13.5, A(t) - 5.9), A(y - 14.2) - 8.6); d = np.minimum(d, c); d = tira(d, np.maximum(np.maximum(A(r - 36.7) - 8.4, A(t) - 4.5), 7.4 - y), .1); d = tira(d, np.maximum(np.maximum(A(r - 24) - 3, A(t) - 2.4), A(y - 14) - 2.4), .1); d = tira(d, np.maximum(cil(P, 'y', (0, 0), 1, -1, 0) * 0 - 9, np.maximum(y - 7.4, np.hypot(r - 37, t) - 2.6)), .1)
    for u in (-5.0, 5.0): d = tira(d, caixa(P, (u, 15.6, 28), (3.4, .55, 5), .3), .1)
    return d
def antena(P): return np.minimum(cil(P, 'y', (.2, -22), 1.45, 40, 65.8, 1.2), cil(P, 'y', (.2, -22), 2.3, 39.5, 43, .4))
def giro(P):
    """peça em L do giro: chapa de cima presa no servo do corpo e duas abas que seguram a coxa"""
    t, y, r = P; d = np.maximum(np.maximum(np.minimum(np.hypot(t, r - PIV) - 5.4, np.maximum(A(t) - 5.4, PIV - r)), r - 50), A(y - 32.2) - .95); d = np.minimum(d, caixa(P, (0, 21.5, 49.7), (13.6, 11.4, .7), .4))
    q = [(49.2, 33.0), (59.4, 33.0), (61.1, 31.2), (61.1, 14.6), (57.0, 9.2), (52, 8.8), (49.2, 11.5)]; f = pol(r, y, q)
    for s in (-1, 1): a = np.maximum(f - .3, np.maximum(11.6 - s * t, s * t - np.minimum(13.9, 11.9 + (33.4 - y) * .55))); d = np.minimum(d, a)
    d = tira(d, np.maximum(np.hypot(t, r - PIV) - 1.2, A(y - 32) - 3), .1); return d
def coxa(P):
    t, y, r = P; e = .8; q = [(50.6, 9.5), (53, 5.6), (57.6, 5.6), (61.0, 9.8), (61.0, 53.4), (59.6, 56.2), (52.2, 56.2), (50.6, 54.6)]; d = corta(pol(r, y, q), A(t) - 11.1, .5)
    for c, k in ((QD[1], -1), (JO[1], 1)): d = tira(d, caixa(P, (0, c - k * (3.2 if k > 0 else 2.3), 55.8), (10.0, 8.4, 4.45), .2), .1)
    d = tira(d, caixa(P, (0, 57, 55.8), (8.4, 6.5, 4.45), .3), .2); d = tira(d, caixa(P, (0, 33, 55.8), (3.4, 7, 2.6), .4), .1)
    for c in (QD[1], JO[1]): d = tira(d, np.maximum(np.hypot(r - 55.8, y - c) - 3.2, A(t) - 20), .1)
    return d
def disco_j(P): return np.minimum(cil(P, 'x', (JO[1], JO[0]), 6.2, 11.5, 12.4, .3), cil(P, 'x', (JO[1], JO[0]), 6.2, -12.4, -11.5, .3))
LADO = [(50.6, 49.8), (51.2, 53.4), (53.6, 56.2), (57, 57.2), (61.2, 56.2), (67, 52.8), (73, 47.4), (80, 38.9), (87.3, 30.3), (93.5, 20.6), (97.9, 10.4), (100.8, 1.6), (99.8, .15), (97.1, .15), (96.4, 4), (93.8, 9.6), (89, 16.2), (83.3, 23.2), (77.5, 30.2), (72.4, 36.6), (66.5, 38.9), (60.4, 41.8), (55.4, 43.4), (52, 46)]
def tibia(P):
    t, y, r = P; w = np.interp(r, [71.0, 73, 76, 80, 83, 101], [13.9, 12.6, 8.8, 5.2, 4.4, 4.2]); d = corta(pol(r, y, LADO) - .1, (A(t) - w) * .75, .55)
    d = tira(d, np.maximum(A(t) - 12.45, r - np.where(A(t) < 9, 69.4, 69.4 - (A(t) - 9) * .9)), .3)
    for s in (-1, 1): d = tira(d, np.maximum(np.maximum(pol(r, y, LADO) + 1.7, 82 - r), 3.6 - s * t), .1)
    for dy, dr in ((2.6, -1.3), (-2.5, 1.5)): d = tira(d, np.maximum(np.hypot(y - JO[1] - dy, r - JO[0] - dr) - .8, 0 * r - 9), .05)
    return d
def parafusos(P, L, x0, x1, ra=.95):
    d = np.full(P[0].shape, 9.)
    for y, r in L:
        for s in (-1, 1): f = cil([s * P[0], P[1], P[2]], 'x', (y, r), ra, x0, x1, .25); d = np.minimum(d, tira(f, np.maximum(np.hypot(P[1] - y, P[2] - r) - .42, x1 - .5 - s * P[0]), .05))
    return d
def par_joelho(P): return parafusos(P, [(JO[1] + 2.6, JO[0] - 1.3), (JO[1] - 2.5, JO[0] + 1.5)], 13.3, 14.5)
def par_quadril(P): return parafusos(P, [(QD[1] + 3, QD[0]), (QD[1] - 3, QD[0])], 13.4, 14.7)
def par_giro(P):
    t, y, r = P; d = np.full(t.shape, 9.)
    for q in (38.7, 44.2): d = np.minimum(d, tira(cil(P, 'y', (0, q), .95, 33, 33.9, .25), np.maximum(np.hypot(t, r - q) - .42, 33.4 - y), .05))
    return np.minimum(d, cil(P, 'y', (0, PIV), 1.5, 33, 33.5, .1))


PECAS = {'tampa': (tampa, ((-35.5, 35.5), (22, 41), (-31.5, 31.5)), .35), 'base': (base, ((-51.5, 51.5), (2.5, 30), (-47, 47)), .45), 'antena': (antena, ((-3, 3), (39, 67), (-25, -19)), .2),
         'giro': (giro, ((-15.5, 15.5), (7, 34), (35.5, 63)), .3), 'coxa': (coxa, ((-12, 12), (5, 62), (50, 62)), .3), 'disco_j': (disco_j, ((-13, 13), (43.5, 57), (50.5, 64)), .25), 'tibia': (tibia, ((-14.5, 14.5), (-.3, 58.5), (50, 102)), .3),
         'par_joelho': (par_joelho, ((-15, 15), (46, 55), (54, 61)), .14), 'par_quadril': (par_quadril, ((-16, 16), (12, 21), (54, 57)), .14), 'par_giro': (par_giro, ((-2, 2), (32.5, 34.3), (37, 46)), .13)}
if __name__ == '__main__':
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else PECAS):
        f, lim, h = PECAS[n]; s = grava(sys.argv[1], n, malha(f, lim, h, .02), sys.argv[2], ESC); print(n, len(s.decompose()), s.num_tri(), round(s.volume() / 1000, 2), 'cm3')
