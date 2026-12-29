"""AIBI Pocket pelas fotos da Living.AI: a de frente com as peças do kit (medidas), a de 3/4 na base e a do colar. Escala: cabeça de 37 mm de largura."""
import sys
from base import *
Y0, YC = 10.8, 44.7
TR = [(0, 9.0, -7, 7, 3.2), (.8, 10.6, -8.7, 8.7, 3.6), (2, 11.8, -9.7, 9.7, 4), (3.2, 12.5, -10.1, 10.1, 4.2), (4.6, 13, -10.4, 10.4, 4.4), (8, 13.35, -10.6, 10.5, 4.4), (18, 13.35, -10.4, 10.3, 4.3), (20.2, 13.1, -10, 9.9, 4.1), (21.5, 12.5, -9.3, 9.2, 3.9), (22.6, 11.2, -8.2, 8.2, 3.6), (23.4, 8.8, -6.2, 6.2, 3.2)]   # contorno lido na foto de frente (29/12, AFERIDOR)
CB = [(-13, 9.5, -4.8, 4.9, 2.8), (-12.3, 12.2, -6.7, 6.8, 3.1), (-10, 14.4, -8.1, 8.2, 3.3), (-4, 16.2, -9.1, 9.1, 3.5), (4, 17.7, -9.5, 9.5, 3.6), (9.5, 18.5, -9.75, 9.75, 3.7), (11.6, 18.4, -9.7, 9.7, 3.7), (12.6, 17.8, -9.2, 9.2, 3.7), (13, 17, -8.6, 8.6, 3.6)]
def torso(P): return perfil([P[0], P[1] - Y0, P[2]], TR)
def cab(P): return perfil([P[0], P[2], P[1] - YC], CB)
def vidro2(P, k=0.): return sup(P[0], P[1] - YC + .1, 16.2 + k, 7.2 + k, 3.7)
def fr(P): return P[2] - (12.9 - .0025 * P[0] ** 2 - .004 * (P[1] - YC) ** 2)
def gota(P, k=0.):          # base em gota: círculo de 43,6 mm com ponta para trás, onde entra o cabo
    x, z = P[0], P[2]; return une(np.hypot(x, z) - 21.7 - k, une(np.hypot(x, z + 21) - 7.8 - k, np.hypot(x, z + 14) - 14.6 - k, 8), 9)
def dock(P):
    f = canto(gota(P), A(P[1] - 5.6) - 5.6, 5.2); f = np.maximum(f, -canto(A(gota(P)) - .12, A(P[1] - 5.8) - .16, .05)); an = np.maximum(A(np.hypot(P[0], P[2]) - 18.3) - 1.1, P[2] * -.6 - A(P[0]) * .8 + 0 - 0)
    r = np.hypot(P[0], P[2]); f = np.maximum(f, -np.maximum(A(r - 18.3) - 1.15, np.maximum(10.4 - P[1], -(P[2] + 9)))); f = np.maximum(f, -np.maximum(A(r - 14) - .18, 10.9 - P[1])); return np.maximum(f, -np.maximum(np.maximum(sup(P[0], P[1] - 5, 4.6, 1.7, 2.6), P[2] + 24), -99))
def braco(P):               # pá chata, mais larga em cima e virada para dentro embaixo
    a, b = np.array([8.7, 31.0]), np.array([6.7, 22.4]); t = np.clip(((P[0] - a[0]) * (b - a)[0] + (P[1] - a[1]) * (b - a)[1]) / ((b - a) @ (b - a)), 0, 1); d = np.hypot(P[0] - a[0] - t * (b - a)[0], P[1] - a[1] - t * (b - a)[1]) - (2.45 - .5 * t)
    return np.where(P[2] > 0, canto(d, np.maximum(torso(P) - 1.35, -torso(P) - 1), .75), 9.)
def pecas():
    g = {}; S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]])); seam = lambda P: np.maximum(A(P[1] - (Y0 + 4.6)) - .13, -torso(P) - .28); ja = lambda P, k=0.: sup(P[0], P[1] - (Y0 + 6.6), 1.75 + k, 1. + k, 3)
    g['corpo'] = (lambda P: np.maximum(np.maximum(torso(P), -seam(P)), -np.maximum(ja(P), 8.6 - P[2])), ((-14.2, 14.2), (10, 35), (-11.5, 11.5)), .22, '#f1f2f4')
    g['janela'] = (lambda P: np.where(P[2] > 0, np.maximum(ja(P, -.05), np.maximum(torso(P) + .1, 8 - P[2])), 9.), ((-2.4, 2.4), (15.5, 19.4), (7, 12)), .15, '#1b1c1f')
    ras = lambda P: np.maximum(A(P[2] + 1.2 + (P[1] - YC) * .04) - .13, -cab(P) - .28)
    g['cabeca'] = (lambda P: np.maximum(np.maximum(cab(P), -ras(P)), -np.maximum(vidro2(P, .12), 11.3 - P[2])), ((-19.2, 19.2), (34, 55.4), (-13.6, 13.6)), .24, '#f1f2f4')
    g['alca'] = (lambda P: np.maximum(canto(sup(P[0], P[2] - 3.4, 7.9 - .3 * (P[1] - 54.6), 5.6 - .25 * (P[1] - 54.6), 5), A(P[1] - 54.6) - 2.8, .8), -.5 - cab(P)), ((-9.6, 9.6), (51, 58), (-4, 10)), .3, '#e3e5e9')
    g['vidro'] = (lambda P: np.maximum(canto(vidro2(P), A(fr(P) + .75) - .75, .4), -np.maximum(np.hypot(P[0], P[1] - YC - 6.55) - 1.25, 12 - P[2])), ((-17, 17), (36, 53), (10.8, 13.4)), .3, '#0d0e10')
    g['camera'] = (lambda P: np.minimum(np.maximum(canto(np.hypot(P[0], P[1] - YC - 6.55) - 1.2, A(P[2] - 12.6) - .7, .3), .55 - np.hypot(P[0], P[1] - YC - 6.55)), np.sqrt(P[0] ** 2 + (P[1] - YC - 6.55) ** 2 + (P[2] - 12.3) ** 2) - .7), ((-1.6, 1.6), (YC + 5, YC + 8), (11.5, 13.7)), .1, '#08080a')
    g['pescoco'] = (lambda P: np.minimum(canto(np.hypot(P[0], P[2]) - 3.1, A(P[1] - 35.2) - 2.6, .3), canto(np.hypot(P[0], P[2]) - 4.3, A(P[1] - 33.9) - .55, .3)), ((-5, 5), (32, 39), (-5, 5)), .2, '#c5c8cd')
    for L, s in (('d', 1), ('e', -1)): g['aba_' + L] = (S(braco, s), ((3.5, 12) if s > 0 else (-12, -3.5), (19, 35), (6, 13)), .22, '#e9ebee')
    g['dock'] = (dock, ((-22.5, 22.5), (-.6, 12), (-31, 22.5)), .32, '#f4f5f7')
    g['dock_anel'] = (lambda P: canto(A(np.hypot(P[0], P[2]) - 18.3) - 1.05, np.maximum(A(P[1] - 10.45) - .55, -(P[2] + 8.8)), .25), ((-20, 20), (9.6, 11.4), (-10, 20)), .3, '#b9bdc4')
    return g
if __name__ == '__main__':
    g = fazer(pecas())
    for n, (s, c) in g.items(): grava(os.path.join(WEB, 'aibi'), n, s, os.path.join(STL, 'aibi'))
    print({n: (s.num_tri(), [round(v, 1) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
