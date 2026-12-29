"""Versão melhorada do robô-aranha azul: mesmas pernas; da cintura para cima um corpo de robozinho (desenho ROBOFICINA)."""
import sys
from azul import *
H = 66.


def larg(t): return 34 - 30 * t + 90 * t ** 2 - 62 * t ** 3      # cintura fina, peito largo (a mesma conta está em robos_aranha.js)


def tronco_ext(P):
    x, y, z = P; t = np.clip((y - 69) / H, 0, 1); w = larg(t); return corta(sup(x, z, w, w * .86, 2.35), A(y - 102.2) - 33.4, 3.5)
PAIN = [(x * .92, 101 + (y - 85.5) * 1.32) for x, y in [(-22, 73.6), (-21.6, 84.5), (-11, 99), (11, 99), (21.6, 84.5), (22, 73.6), (19, 72.2), (-19, 72.2)]]
def tronco(P):
    x, y, z = P; e = tronco_ext(P); d = np.maximum(e, -(e + 1.8)); d = tira(d, np.maximum(np.maximum(pol(x, y, PAIN), -z), -(e + 1.1)), .3)
    for s in (-1, 1): d = tira(d, cil([s * x, y, z], 'x', (125, ZP), 6, 18, 50, .3), .2)
    d = tira(tira(d, cil(P, 'y', (0, 0), 9, 130, 142), .3), cil(P, 'y', (0, 0), 24, 60, 71), .3)
    for k in range(5): d = tira(d, np.maximum(caixa(P, (0, 84 + 4.5 * k, -30), (11, 1.1, 8), .9), z + 0), .2)      # grade do alto-falante e do ar, atrás
    return d
def painel(P):
    x, y, z = P; e = tronco_ext(P); p = pol(x, y, PAIN) + .25; return tira(np.maximum(np.maximum(p, -z), np.maximum(e - .5, -(e + 1.0))), np.maximum(p + 2.4, -(e + .1)), .5)
def pesc(P): return pescoco([P[0], P[1] - 30, P[2]])
def braco(P):
    x, y, z = P; d = capsula(P, (XB, -9, 0), (XB, -36, 0), 8.2, 7.2); d = tira(d, np.maximum(A(y + 15) - .35, 7.2 - np.hypot(x - XB, z)), .1)
    return tira(d, cil(P, 'x', (-38, 0), 9.6, -20, 20), .2)
def cotovelo(P): return une(cil(P, 'x', (-38, 0), 8.6, XB - 7.5, XB + 7.5, 1), cil(P, 'x', (-38, 0), 5, XB - 9, XB + 9, .6), .3)
def chassi12(P):
    """chassi com lugar para 6 servos deitados em estrela"""
    x, y, z = P; r = np.hypot(x, z); d = corta(r - 37, A(y - 55.2) - 1.6, .4)
    d = np.minimum(d, tira(corta(r - np.interp(y, [20, 23, 28], [45, 49.5, 50.5]), A(y - 23.6) - 2.6, .8), np.maximum(r - 47.5, 23.4 - y), .4))
    for k in range(6):
        a = np.radians(30 + 60 * k); b = a + np.radians(30); u = x * np.sin(a) + z * np.cos(a); v = x * np.cos(a) - z * np.sin(a)
        d = np.minimum(d, np.maximum(caixa((v, y, u), (0, 55.0, 41), (6.3, 3.2, 6.5), .7), u - 47)); d = np.minimum(d, canto(np.hypot(x - 34 * np.sin(b), z - 34 * np.cos(b)) - 2.6, A(y - 39) - 16.5, .3))
    return d


PECAS = {'tronco': (tronco, C_(38, 67, 137, -34, 34), .4), 'painel': (painel, C_(23, 82, 121, 12, 35), .3), 'pescoco': (pesc, C_(15, 125, 143, -15, 15), .4), 'braco': (braco, ((-11, 8), (-36, 1), (-9, 9)), .35),
         'cotovelo': (cotovelo, ((-11, 8), (-47, -29), (-9, 9)), .35), 'chassi': (chassi12, C_(52, 19, 59, -52, 52), .5)}
if __name__ == '__main__':
    for n, (f, lim, h) in PECAS.items():
        s = malha(f, lim, h)
        if n in ('braco', 'cotovelo'): grava(sys.argv[1], n + '_e', s.mirror((1, 0, 0)), sys.argv[2], ESC); s = grava(sys.argv[1], n + '_d', s, sys.argv[2], ESC)
        else: s = grava(sys.argv[1], n, s, sys.argv[2], ESC)
        print(n, len(s.decompose()), s.num_tri(), round(s.volume() / 1000, 2), 'cm3')
