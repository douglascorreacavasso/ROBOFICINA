"""Pophie (versão branca e rosa) pela foto oficial de frente (1200 px) e pela de cima com os olhos fechados. Medida publicada: 130 x 145 x 155 mm."""
import sys, math
from base import *
PELO = 2.4
T = [(9, 29, -30, 30, 2), (14, 39.5, -42, 42, 2), (22, 48, -50, 50, 2), (32, 55.5, -57, 57, 2), (45, 60.5, -61, 61, 2), (58, 62, -61, 61, 2), (72, 64.5, -60, 59, 2.05), (86, 66.8, -58, 57, 2.1), (98, 65.5, -55, 54, 2.15), (110, 61, -50, 50, 2.2), (121, 55.8, -44, 43, 2.3), (132, 48.5, -35, 33, 2.4), (141, 36, -24, 20, 2.4), (147, 20, -12, 8, 2.2)]   # larguras acertadas em 29/12 pelo AFERIDOR (o capuz abre até os bracinhos)
def pele(P):
    Q = [A(P[0]), P[1], P[2]]; f = perfil(P, T); f = une(f, elips(Q, (35.6, 137, 27), (19, 20.5, 17)), 13)
    e = np.hypot(np.maximum(el(P, FC, 45.5, 33.4), -99), P[2] - 39 - 9 * np.clip(1 - (P[0] / 50) ** 2, 0, 1)) - 9; return une(f, e, 16)
def braco(P): return capsula(P, (54, 82, 6), (64, 66, 12), 14.5, 13.5)
FC = (0, 90); OL = (20.2, 91.5); NZ = (0, 80)
def el(P, c, a, b): u = np.hypot((P[0] - c[0]) / a, (P[1] - c[1]) / b); return (u - 1) * min(a, b)
def placa(P): return canto(el(P, FC, 42.5, 30.3), A(rosto(P) + 6) - 7, 1.4)
def rosto(P): return np.hypot(np.hypot(P[0] * .86, (P[1] - 90) * .98), (P[2] - 2) * .95) - 51.5            # superfície lisa da placa do rosto
def pecas():
    g = {}; frente = lambda P: P[2] > 0; S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]])); lim = ((-71, 71), (6, 160), (-64, 64)); div = lambda P: P[1] - (55.5 + 4.5 * (P[0] / 60) ** 2)
    abre = lambda P: np.where(frente(P), -el(P, FC, 42.6, 30.4), -9.)
    lua = lambda P, k=0.: np.maximum(np.hypot(P[0] / 1.0, (P[1] - 39.5) * 1.05) - 20 - k, P[1] - 37.4 - k)
    g['capuz'] = (lambda P: np.maximum(np.maximum(pele(P) + PELO, abre(P)), -div(P) - 1.2), lim, 1.4, '#f7f4f0', .1)
    g['barriga'] = (lambda P: np.maximum(np.maximum(pele(P) + PELO, div(P)), np.where(frente(P), -lua(P, .3), -9)), lim, 1.4, '#ef9fb1', .1)
    g['lua'] = (lambda P: np.where(frente(P), canto(lua(P), np.maximum(pele(P) + .6, -pele(P) - 6), 1.), 9.), ((-22, 22), (16, 40), (30, 64)), .6, '#ffffff')
    g['rosto'] = (lambda P: np.where(frente(P), np.maximum(placa(P), -np.minimum(np.hypot(A(P[0]) - OL[0], P[1] - OL[1]) - 12.9, 99)), 9.), ((-45, 45), (57, 123), (20, 62)), .7, '#ece7e1')
    g['nariz'] = (lambda P: np.where(frente(P), canto(el(P, NZ, 5, 3.7), A(rosto(P) - 1.5) - 1.9, 1.3), 9.), ((-7, 7), (74, 86), (50, 64)), .35, '#141214')
    for L, s in (('d', 1), ('e', -1)):
        a = lambda P: canto(A(np.hypot(P[0] - OL[0], P[1] - OL[1]) - 13.2) - .9, A(rosto(P) - 1.2) - 1.3, .7)
        g['aro_' + L] = (S(lambda P: np.where(frente(P), a(P), 9.), s), ((5, 36) if s > 0 else (-36, -5), (76, 107), (40, 64)), .4, '#f2eee9')
        g['braco_' + L] = (S(lambda P: braco(P) + PELO, s), ((36, 80) if s > 0 else (-80, -36), (50, 98), (-10, 28)), 1.1, '#f7f4f0', .08)
        def ore(P): return canto(pol2(P[0], P[1], [(28.4, 137.4), (45, 126.4), (44.8, 131.5), (43, 137.6), (38.5, 141.6), (34, 140.8)]) - 1.2, A(pele(P) + 2) - 1.8, .6)   # contorno lido na foto
        g['orelha_' + L] = (S(lambda P, f=ore: np.where(P[2] > 32, f(P), 9.), s), ((22, 52) if s > 0 else (-52, -22), (116, 150), (6, 52)), .5, '#ea8fa0', .04)
    g['base'] = (lambda P: canto(np.hypot(P[0], P[2]) - suave(P[1], [0, 4, 15], [35.5, 37.6, 38.2]), A(P[1] - 7.6) - 7.4, 2), ((-41, 41), (-1, 17), (-41, 41)), .6, '#e9e2d8')
    return g
if __name__ == '__main__':
    p = pecas(); g = fazer(p)
    for n, (s, c) in g.items(): grava(os.path.join(WEB, 'pophie'), n, s, os.path.join(STL, 'pophie'))
    print({n: (s.num_tri(), [round(v) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
