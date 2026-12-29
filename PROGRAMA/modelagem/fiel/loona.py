"""Loona pelas fotos oficiais da KEYi (frente, lado, costas e três quartos) e pela imagem oficial em raio X.
Medida: 21 × 17,2 × 17,2 cm deitada. 1 ponto da foto (800 de lado) = 0,35 mm."""
import sys
from base import *
K = .35; Y = lambda p: (654 - p) * K; Z = lambda p: (400 - p) * K; X = lambda p: p * K
EIXO = (0, Y(488), Z(466)); RF = (59.5, Y(541), Z(221)); RT = (51.5, 29.8, Z(618))
AB = Y(262), Z(363)          # centro da orelha
IN = np.arctan((1097 - 1057) / (418 - 182.)); F0 = np.array([0, Y(300), Z(277)])
def face(P): """coordenadas no plano do rosto: x, altura, fora"""; q = [P[i] - F0[i] for i in range(3)]; return P[0], (q[1] * np.cos(IN) - q[2] * np.sin(IN)), q[1] * np.sin(IN) + q[2] * np.cos(IN)
OV = [(150, 0), (153, 36), (160, 58.5), (172, 77), (190, 91), (210, 99.5), (235, 105), (260, 107.5), (285, 106), (310, 100.5), (330, 92.5), (350, 81), (368, 68), (384, 51), (397, 32), (405, 0)]
def oval(x, v, m=0.): h = np.array([(Y(170 + (p - 150) * 242 / 255) - F0[1]) / np.cos(IN) for p, _ in OV])[::-1]; w = np.array([l * K for _, l in OV])[::-1]; pt = np.r_[np.c_[w, h], np.c_[-w[1:-1], h[1:-1]][::-1]]; return pol2(x, v, liso(pt)) + m
CORPO = [(178, 6, 318, 332, 2), (180.5, 45, 316, 350, 2.1), (185, 65, 316, 368, 2.2), (195, 82, 315, 396, 2.3), (210, 95, 313, 425, 2.3), (235, 105, 309, 458, 2.3), (262, 108.5, 305, 482, 2.3), (290, 109, 301, 498, 2.3), (310, 108, 297, 496, 2.3), (330, 103, 293, 484, 2.3), (350, 95, 290, 473, 2.3), (370, 84, 290, 466, 2.3), (388, 75, 300, 467, 2.3), (403, 71, 322, 475, 2.3), (418, 74, 324, 487, 2.4), (430, 88, 317, 497, 2.7), (445, 106, 311, 507, 3), (470, 112.5, 308, 525, 3.3), (500, 113, 311, 539, 3.3), (520, 111, 322, 538, 3), (532, 88, 336, 520, 3), (543, 50, 355, 500, 2.5), (551, 8, 390, 450, 2)]
def corpo(P):
    f = perfil(P, [(Y(p), w * K, Z(b), Z(a) + (14 if p < 390 else 0), n) for p, w, a, b, n in CORPO]); x, v, o = face(P); f = corta(f, np.where(P[1] > Y(410), o + 10, -9.), 1.2)
    # risco da emenda da cabeça (lado: de cima da orelha até o ombro)
    q = np.array([(308, 378), (340, 397), (375, 410), (412, 417)]); from scipy.interpolate import CubicSpline
    zc = CubicSpline(Y(q[::-1, 0]), Z(q[::-1, 1]))(np.clip(P[1], Y(412), Y(308))); f = tira(f, np.maximum(np.maximum(A(P[2] - zc) - .45, -(f + .7)), np.maximum(P[1] - Y(308), Y(412) - P[1])), .2)
    # sorriso de saídas de ar, fenda, botão e USB-C das costas
    b = P[2] < 0; yc = Y(268) - 7.3 * (1 - np.clip(A(P[0]) / 26.5, 0, 1) ** 2); dente = np.maximum(A(P[1] - yc + 1.2) - 2.6, np.maximum(A(P[0]) - 26.3, 1.1 - A((P[0] + 3.1) % 6.2 - 3.1))); fundo = np.where(b, -(f + 3), 9)
    f = np.maximum(f, -np.maximum(dente, fundo)); f = np.maximum(f, -np.maximum(np.maximum(A(P[0]) - 10.8, A(P[1] - Y(319)) - 1.9), fundo)); r = np.hypot(P[0], P[1] - Y(402)); f = np.maximum(f, -np.maximum(A(r - 5.6) - .4, np.where(b, -(f + 1), 9))); f = np.maximum(f, -np.maximum(canto(A(P[0]) - 4.6, A(P[1] - Y(428)) - 1.7, 1.5), np.where(b, -(f + 6), 9)))
    return f
def orelha(P, g=30.8):
    """lâmina: grossa na raiz, fina na ponta; direita"""
    c, s = np.cos(np.radians(g)), np.sin(np.radians(g)); a, b = -(P[2] - AB[1]) * c + (P[1] - AB[0]) * s, (P[2] - AB[1]) * s + (P[1] - AB[0]) * c
    t = [(-41, 0), (-38, 16), (-28, 30), (-10, 39.5), (15, 41), (60, 39.5), (95, 37), (130, 31), (156, 24), (170, 13), (176, 0)]; pt = np.array(t) * K; d = pol2(a, b, liso(np.r_[pt, (pt * [1, -1])[1:-1][::-1]])); xe = 52.6 - .15 * np.clip(a, 0, 60) - .04 * np.clip(-a, 0, 20) ** 2; xi = 40.2 - .01 * np.clip(a, 0, 60) + .1 * np.clip(-a, 0, 20); return np.maximum(canto(d, A(P[0] - (xe + xi) / 2) - (xe - xi) / 2, 2.4), -99), a, d
PERNA = [(265, 601), (228, 585), (199, 545), (188, 512), (196, 494), (225, 474), (300, 446), (380, 424), (430, 408), (468, 409), (500, 431), (560, 474), (612, 507), (640, 535), (658, 563), (661, 579), (650, 599), (628, 612), (600, 613), (560, 603), (500, 584), (440, 575), (400, 575), (330, 586)]
PAIN = [(236, 513), (262, 492), (300, 474), (360, 453), (408, 439), (424, 441), (430, 456), (429, 490), (420, 520), (402, 541), (360, 552), (300, 564), (272, 567), (258, 556)]
def perna(P):
    d = pol2(P[2], P[1], liso(np.array([(Z(a), Y(b)) for a, b in PERNA]))); s = P[2]; xe = 84 - .0035 * (P[1] - 57) ** 2 - .0012 * (s - 15) ** 2; xi = np.where(d < 99, 70.5, 0) - 0
    casca = canto(d, np.maximum(P[0] - xe, xi - P[0]), 2.2); topo = np.maximum(canto(np.hypot(P[2] - EIXO[2] - 7, (P[1] - EIXO[1] - 2)) - 26, np.maximum(39.6 - P[0], P[0] - 76), 2), P[1] - (Y(400) - .37 * (75 - P[0])))   # ombro que liga no corpo
    eixo_f = cil(P, 'x', (RF[1], RF[2]), 24, 60, 73, 1.5); eixo_t = cil(P, 'x', (RT[1], RT[2]), 15, 62, 73, 1); f = une(une(casca, topo, 5), une(eixo_f, eixo_t, .1), 1.5)
    return f
def roda(P, c, R, r, L, vazada):
    q = np.hypot(P[1] - c[1], P[2] - c[2]); ac = L / 2 / r; pneu = np.maximum(toro(P, 'x', c, R - r, r, ac), (R - r * 1.55) - q); return pneu
def miolo(P, c, R, r, L, tras=False):
    q = np.hypot(P[1] - c[1], P[2] - c[2]); ri = R - r * 1.25; x = P[0] - c[0]; aro = canto(np.maximum(q - ri, (ri - 5.5) - q), A(x) - L * .36, 1); disco = canto(q - ri + 1, A(x + L * .3) - 1.6, .8); cubo = canto(q - 9, A(x + L * .12) - L * .3, 1); return np.minimum(np.minimum(aro, disco), cubo)
def tudo():
    g = {}; lim = lambda *a: a
    g['corpo'] = (corpo, ((-41, 41), (34, 168), (-51, 38)), .75, '#e9ebee')
    def aro(P): x, v, o = face(P); return extruda(oval(x, v), o, (-10.3, 0), 1.4)
    def vid(P): x, v, o = face(P); return extruda(oval(x, v, 2.6), o - .0011 * 0, (-2, .5 + 0), .5)
    g['aro_rosto'] = (lambda P: np.maximum(aro(P), -vid([P[0], P[1], P[2]]) ), ((-40, 40), (84, 180), (18, 62)), .6, '#b9bcc0')
    g['vidro_rosto'] = (vid, ((-38, 38), (86, 178), (26, 62)), .6, '#050506')
    for L, s in (('d', 1), ('e', -1)):
        E = lambda f, s=s: (lambda P: f([P[0] * s, P[1], P[2]])); lx = lambda a, b: (a, b) if s > 0 else (-b, -a)
        def base(P): o, a, d = orelha(P); return o, a, d
        ponta = lambda a: a - (33.5 + 0)
        anel = lambda P: canto(A(np.hypot(P[1] - AB[0], P[2] - AB[1]) - 6.7) - .55, A(P[0] - 52.3) - .8, .2)
        g['orelha_' + L] = (E(lambda P: np.maximum(np.maximum(base(P)[0], ponta(base(P)[1]) - 0 * P[0]), -anel(P))), (lx(38, 56), (100, 175), (-55, 32)), .55, '#b4b7bb')
        g['orelha_ponta_' + L] = (E(lambda P: np.maximum(base(P)[0], .12 - ponta(base(P)[1]))), (lx(38, 56), (125, 182), (-60, 10)), .55, '#ffffff')
        g['orelha_anel_' + L] = (E(anel), (lx(50, 56), (128, 148), (2, 24)), .3, '#ffffff')
        g['orelha_eixo_' + L] = (E(lambda P: cil(P, 'x', AB, 8, 33, 44, .8)), (lx(30, 46), (124, 150), (0, 26)), .6, '#8f9296')
        pain = lambda P: pol2(P[2], P[1], liso(np.array([(Z(a), Y(b)) for a, b in PAIN]))); fr = lambda P: canto(pain(P), 74 - P[0], .4)
        bot = lambda P: canto(np.hypot(np.maximum(A((P[2] - Z(363)) * .97 + (P[1] - Y(494)) * -.24) - 5.6, 0), (P[1] - Y(494)) * .97 + (P[2] - Z(363)) * .24) - 3.2, np.maximum(P[0] - 87.4, 70 - P[0]), .9)
        g['perna_' + L] = (E(lambda P: np.maximum(perna(P), -np.maximum(pain(P) - .25, 79.4 - P[0] - 0 * P[1]))), (lx(38, 86), (12, 86), (-94, 78)), .75, '#b4b7bb')
        g['painel_' + L] = (E(lambda P: np.maximum(np.maximum(canto(pain(P), np.maximum(76 - P[0], P[0] - (84.6 - .0035 * (P[1] - 57) ** 2 - .0012 * (P[2] - 15) ** 2)), .5), 76 - P[0]), -bot(P))), (lx(74, 86), (28, 78), (-14, 62)), .55, '#f6f7f8')
        g['sensor_lado_' + L] = (E(bot), (lx(68, 88), (46, 66), (2, 24)), .4, '#17181b')
        for n, c, R, r, W in (('frente', RF, 39.6, 12.6, 24.5), ('tras', RT, 29.8, 9.8, 26.5)):
            cx = lx(c[0] - 22, c[0] + 16), (c[1] - R - 2, c[1] + R + 2), (c[2] - R - 2, c[2] + R + 2)
            g[f'pneu_{n}_{L}'] = (E(lambda P, k=(c, R, r, W): roda(P, *k, 1)), cx, .8, '#a9acb0'); g[f'miolo_{n}_{L}'] = (E(lambda P, k=(c, R, r, W, n == 'tras'): miolo(P, *k)), cx, .7, '#c6c9cc')
    return fazer(g)
if __name__ == '__main__':
    g = tudo(); F = '/home/user/w/ref2/loona/00%d.'; import glob; al = lambda a: a[..., 3] > 200
    if 'grava' in sys.argv:
        for n, (s, c) in g.items(): grava(os.path.join(WEB, 'loona'), n, s, os.path.join(STL, 'loona'))
    print({n: (s.num_tri(), [round(v, 1) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
