"""AIBI Pocket pelas fotos da Living.AI: a de frente com as peças do kit (medidas), a de 3/4 na base e a do colar. Escala: cabeça de 37 mm de largura."""
import sys
from base import *
Y0, YC, ZF = 10.8, 46.3, 4.7   # chão do corpo, meio da cabeça na altura, quanto a cabeça fica à frente do pescoço
# lado e costas: foto oficial de três vistas (forum da Living.AI, tópico 9707); frente: foto do kit
TR = [(0, 9.0, -5.2, 4.2, 3.0), (.8, 10.6, -6.1, 5.3, 3.3), (2, 11.8, -6.6, 6.5, 3.6), (3.6, 12.6, -7.1, 7.35, 3.8), (6, 13.1, -7.3, 8.25, 3.9), (9.9, 13.35, -7.55, 8.7, 3.9), (12.9, 13.35, -7.6, 8.6, 3.9), (18.7, 13.35, -7.5, 7.75, 3.8), (21, 12.9, -7.4, 7.2, 3.7), (22.5, 11.9, -7.0, 6.5, 3.5), (23.4, 10.3, -6.2, 5.4, 3.2), (24, 8.2, -4.9, 4, 3)]
CB = [(-8.2, 10.8, -3.2, 3.6, 2.8), (-7.6, 13.4, -5.2, 5.0, 3.1), (-5.5, 15.4, -6.9, 6.5, 3.3), (-2.5, 16.5, -7.8, 7.3, 3.4), (3, 17.6, -8.8, 8.3, 3.5), (9, 18.3, -9.7, 9.3, 3.6), (13.5, 18.5, -10.1, 10.1, 3.7), (16.2, 18.4, -10.05, 10.2, 3.7), (17.3, 17.8, -9.4, 9.7, 3.7), (17.7, 17, -8.7, 9, 3.6)]
def torso(P): return perfil([P[0], P[1] - Y0, P[2]], TR)
def cab(P): return perfil([P[0], P[2], P[1] - YC], CB)
def vidro2(P, k=0.): return sup(P[0], P[1] - YC + .1, 16.2 + k, 7.5 + k, 3.7)
def fr(P): return P[2] - ZF - (13.3 - .0025 * P[0] ** 2 - .004 * (P[1] - YC) ** 2)
def gota(P, k=0.):          # base em gota: círculo de 43,6 mm com ponta para trás, onde entra o cabo
    x, z = P[0], P[2]; return une(np.hypot(x, z) - 21.7 - k, une(np.hypot(x, z + 21) - 7.8 - k, np.hypot(x, z + 14) - 14.6 - k, 8), 9)
def dock(P):
    f = canto(gota(P), A(P[1] - 5.6) - 5.6, 5.2); f = np.maximum(f, -canto(A(gota(P)) - .2, A(P[1] - 5.8) - .22, .05)); an = np.maximum(A(np.hypot(P[0], P[2]) - 18.3) - 1.1, P[2] * -.6 - A(P[0]) * .8 + 0 - 0)
    r = np.hypot(P[0], P[2]); f = np.maximum(f, -np.maximum(A(r - 18.3) - 1.15, np.maximum(10.4 - P[1], -(P[2] + 9)))); f = np.maximum(f, -np.maximum(A(r - 14) - .28, 10.9 - P[1])); return np.maximum(f, -np.maximum(np.maximum(sup(P[0], P[1] - 5, 4.6, 1.7, 2.6), P[2] + 24), -99))
GANCHO = [(6.4, 22.7), (8.7, 22.6), (10.4, 21), (11.75, 17.9), (12.4, 14.5), (12.45, 11.8), (11.8, 10.6), (10.2, 10.35), (10.02, 11.6), (9.65, 12.4), (9.65, 13.6), (9.95, 14.2), (9.75, 16.4), (9.5, 17.5), (8.9, 17.85), (6.4, 17.85)]   # de lado: raiz no ombro, curva para fora, vão de 1,5 mm e dentinho que segura o pano
def frente(x, y):            # de frente: barra de 4 mm, cantos macios, abrindo para cima
    a, b = np.array([8.35, 22.3]), np.array([5.35, 10.2]); L = np.hypot(*(b - a)); e = (b - a) / L; t = (x - a[0]) * e[0] + (y - a[1]) * e[1]; v = (x - a[0]) * e[1] - (y - a[1]) * e[0]; return canto(A(v) - 2.05 + .02 * t, A(t - L / 2) - L / 2, 1.5)
def braco(P): y = P[1] - Y0; return np.maximum(canto(pol2(P[2], y, liso(np.array(GANCHO), 240, .02), .1), frente(P[0], y), .8), -torso(P))
ET = 31.5                     # altura do eixo que inclina a cabeça
def pecas():
    g = {}; S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]])); y = lambda P: P[1] - Y0; ja = lambda P, k=0.: sup(P[0], y(P) - 8.1, 1.75 + k, 1. + k, 3)
    pe = lambda P: y(P) - 5.1 + 1.5 * np.clip((np.maximum(A(P[0]) / 13, A(P[2] - .6) / 7.6) - .72) / .2, 0, 1)       # tampa cinza de baixo, com as pontas caídas
    seam = lambda P: np.maximum(np.maximum(A(P[2] + .8) - .12, -torso(P) - .28), 5 - y(P))
    cos = lambda P: np.maximum(np.minimum(np.minimum(sup(A(P[0]) - 5.4, y(P) - 9.8, 1.2, 1.85, 4), np.hypot(A(P[0]) - 1.7, y(P) - 12.3) - .32), 9), np.maximum(P[2], -torso(P) - 1))
    g['corpo'] = (lambda P: np.maximum(np.maximum(np.maximum(torso(P), -seam(P)), -np.maximum(ja(P), 6 - P[2])), np.maximum(-cos(P), -pe(P) + .06)), ((-14.2, 14.2), (13, 36), (-8.6, 9.6)), .2, '#f1f2f4')
    g['pe'] = (lambda P: np.maximum(torso(P), pe(P) + .02), ((-14.2, 14.2), (10, 17), (-8.6, 9.6)), .22, '#d9dbe2')
    g['contatos'] = (lambda P: np.maximum(np.maximum(sup(A(P[0]) - 5.4, y(P) - 9.8, 1.17, 1.82, 4), P[2]), np.maximum(torso(P) + .12, -torso(P) - .95)), ((-7.2, 7.2), (17.5, 24), (-9, -5)), .15, '#55575b')
    g['janela'] = (lambda P: np.where(P[2] > 0, np.maximum(ja(P, -.05), np.maximum(torso(P) + .1, -torso(P) - 1.6)), 9.), ((-2.4, 2.4), (17, 21), (6, 10)), .14, '#1b1c1f')
    ras = lambda P: np.maximum(A(P[1] - YC - .95 - 0.03 * P[2]) - .2, -cab(P) - .35); ran = lambda P: canto(A(P[2] - 14.4) - .8, A(P[1] - YC - 1.6) - .16, .05)
    fur = lambda P: np.maximum(np.hypot(A(A(P[0]) - 1.7) - .85, P[1] - YC - 2.8) - .3, P[2] + 5)
    # a boca do pescoço: fenda aberta para trás, por onde o pescoço passa quando a cabeça inclina
    boca = lambda P: np.maximum(np.maximum(np.hypot(P[0], np.maximum(P[1] - Y0 - ET - .2, 0)) - 3.35, P[2] - 3.3), -99)
    g['cabeca'] = (lambda P: np.maximum(np.maximum(np.maximum(np.maximum(cab(P), -ras(P)), -np.maximum(vidro2(P, .12), 16.2 - P[2])), -np.maximum(ran(P), -cab(P) - .6)), -np.minimum(np.maximum(fur(P), -cab(P) - 1), boca(P))), ((-19.2, 19.2), (34, 58), (-8.8, 18.3)), .24, '#f1f2f4')
    al = lambda P: P[1] - YC - 9.9 - .05 * (P[2] - 11)
    g['alca'] = (lambda P: np.maximum(canto(sup(P[0], P[2] - 11, 7.9 - .3 * al(P), 4.6 - .3 * al(P), 5), A(al(P)) - 2.1, .8), .02 - cab(P)), ((-9.6, 9.6), (53, 60), (4, 17)), .24, '#e3e5e9')
    cz = ZF + 13.0; cy = YC + 6.85
    g['vidro'] = (lambda P: np.maximum(canto(vidro2(P), A(fr(P) + .75) - .75, .4), -np.maximum(np.hypot(P[0], P[1] - cy) - 1.25, 12 - P[2])), ((-17, 17), (37, 55), (15, 18.6)), .3, '#0d0e10')
    g['camera'] = (lambda P: np.minimum(np.maximum(canto(np.hypot(P[0], P[1] - cy) - 1.2, A(P[2] - cz) - .7, .3), .55 - np.hypot(P[0], P[1] - cy)), np.sqrt(P[0] ** 2 + (P[1] - cy) ** 2 + (P[2] - cz + .3) ** 2) - .7), ((-1.6, 1.6), (cy - 2, cy + 2), (cz - 1, cz + 1)), .1, '#08080a')
    g['pescoco'] = (lambda P: np.minimum(np.minimum(canto(np.hypot(P[0], P[2]) - 2.85, A(P[1] - Y0 - 26) - 5.5, .2), canto(np.hypot(P[0], P[2]) - 4.1, A(P[1] - Y0 - 21) - .5, .2)), cil(P, 'x', (Y0 + ET, 0), 2.85, -2.85, 2.85, .3)), ((-5, 5), (29, 47), (-5, 5)), .18, '#c5c8cd')
    for L, s in (('d', 1), ('e', -1)): g['aba_' + L] = (S(braco, s), ((3, 12) if s > 0 else (-12, -3), (19, 35), (5, 13.5)), .18, '#e3e4e9')
    do = lambda P: np.maximum(dock(P), -np.maximum(canto(A(P[0]) - 5.8, A(P[1] - 5) - 3.3, 3.2), P[2] + 27.6))
    g['dock'] = (do, ((-22.5, 22.5), (-.6, 12), (-31, 22.5)), .26, '#f4f5f7')
    g['dock_usb'] = (lambda P: np.maximum(np.maximum(sup(P[0], P[1] - 5, 4.5, 1.6, 2.6), -sup(P[0], P[1] - 5, 4.5, 1.6, 2.6) - .6), A(P[2] + 25.6) - 1.9), ((-6, 6), (2.5, 7.5), (-28, -23)), .2, '#8f949b')
    g['dock_anel'] = (lambda P: canto(A(np.hypot(P[0], P[2]) - 18.3) - 1.05, np.maximum(A(P[1] - 10.45) - .55, -(P[2] + 8.8)), .25), ((-20, 20), (9.6, 11.4), (-10, 20)), .3, '#b9bdc4')
    return g
if __name__ == '__main__':
    g = fazer(pecas())
    for n, (s, c) in g.items(): grava(os.path.join(WEB, 'aibi'), n, s, os.path.join(STL, 'aibi'))
    print({n: (s.num_tri(), [round(v, 1) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
