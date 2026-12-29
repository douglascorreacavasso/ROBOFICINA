"""LOOI (versão preta) pelas fotos oficiais: 3/4 de 3840 px, 3/4 da frente e de frente. Medidas da ficha: 98 de largura x 110 de fundo x 110 mm de altura."""
import sys
from base import *
T = 33.                       # altura do tampo
RC = (13.4, 42.4); RR = 13.2  # centro (y, z) e raio dos rolos da frente
def pods(P): return canto(canto(A(P[2]) - 55, A(P[1] - 17.6) - 15.4, 14), A(A(P[0]) - 37.4) - 11.6, 4.5)
def meio(P): return canto(canto(A(P[2] + 2.6) - 51.6, A(P[1] - 18.4) - 14.6, 12.5), A(P[0]) - 47.5, 4)
def casco(P): return np.maximum(une(pods(P), meio(P), 5.5), P[1] - 33.05)
def lado2(P, k=0.): return canto(A(P[2]) - 48.5 - k, A(P[1] - 17.4) - 11.6 - k, 11)
RAS = [(-31, 8.6), (33, 8.6), (38.5, 15.2), (-26, 15.2)]
def pecas():
    g = {}; S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]])); lx = lambda a, b, s: (a, b) if s > 0 else (-b, -a)
    fenda = lambda P, k=0.: canto(A(P[0]) - 25.2 - k, A(P[1] - 17.2) - 5.7 - k, 5.6)
    roda2 = lambda P: np.hypot(P[1] - RC[0], P[2] - RC[1])
    vao = lambda P: np.maximum(np.maximum(roda2(P) - RR - .9, A(A(P[0]) - 36.6) - 8.4), 30 - P[2])
    def corpo(P):
        f = np.maximum(casco(P), -vao(P)); f = np.maximum(f, -np.maximum(fenda(P, .15), 40 - P[2])); return np.maximum(f, -np.maximum(lado2(P), 48.1 - A(P[0])))
    g['corpo'] = (corpo, ((-50, 50), (1, 34), (-56, 56)), .6, '#2b2d32')
    g['frente'] = (lambda P: np.maximum(fenda(P), np.maximum(casco(P) + .35, 41 - P[2])), ((-26, 26), (11, 23.5), (40, 51)), .4, '#07080a')
    g['barra_luz'] = (lambda P: canto(canto(A(P[0]) - 12.6, A(P[1] - 18.2) - .75, .7), np.maximum(casco(P) + .12, -casco(P) - 1.2), .1), ((-13.5, 13.5), (17, 19.5), (44, 51)), .22, '#39b8ff')
    for L, s in (('d', 1), ('e', -1)):
        def rolo(P): a = np.arctan2(P[1] - RC[0], P[2] - RC[1]); return canto(roda2(P) - RR + .42 * (np.cos(a * 46) > .55), A(P[0] - 36.6) - 7.7, 1.1)
        g['rolo_' + L] = (S(rolo, s), (lx(28, 46, s), (0, 27), (28, 56.5)), .33, '#1d1e21')
        ras = lambda P: pol2(P[2], P[1], RAS) - 1.2
        g['painel_' + L] = (S(lambda P: np.maximum(np.maximum(lado2(P, -.18), np.maximum(casco(P) + .3, 46 - P[0])), -np.maximum(ras(P), 47.4 - P[0])), s), (lx(45, 50, s), (5, 30), (-50, 50)), .45, '#4b4e54')
        g['filete_' + L] = (S(lambda P: np.maximum(np.minimum(np.maximum(ras(P) + 1.5, ras(P) - 9), 9), np.maximum(casco(P) + .55, 46.8 - P[0])), s), (lx(46, 50, s), (6, 18), (-34, 41)), .35, '#131417')
    # gola metálica: chapa chanfrada em volta do pescoço que sobe por trás, dos dois lados, até a chapa do celular
    chapa = [(-30, -36), (30, -36), (34, -30), (34, -4), (22, 15), (-22, 15), (-34, -4), (-34, -30)]; furo = [(-19, -14), (19, -14), (19, 3), (12, 9), (-12, 9), (-19, 3)]
    def gola(P):
        h = np.clip(P[1] - T, 0, 40); b = canto(pol2(P[0], P[2], chapa) + 1.1 * np.maximum(h - 1.2, 0), A(P[1] - T - 1.4) - 3, .7)
        u = (P[1] - T) / 31; asa = np.maximum(np.maximum(A(P[0]) - (31 - 7 * np.clip(u, 0, 1)), 16.5 - A(P[0]) - 0 * u), np.maximum(P[2] - (1 - 13 * u), -(P[2] + 33 - 9 * u))); asa = np.maximum(asa, np.maximum(P[1] - (T + 32), T - P[1])); tr = np.maximum(np.maximum(A(P[0]) - (31 - 7 * np.clip(u, 0, 1)), A(P[2] + 26 - 6 * u) - 5), np.maximum(P[1] - (T + 32), T - P[1]))
        f = une(b, np.minimum(asa, tr) + .0, 2.5); return np.maximum(f, -np.maximum(pol2(P[0], P[2], furo) - 2.2, T + .6 - P[1]))
    g['gola'] = (gola, ((-36, 36), (T - 2, T + 33), (-38, 17)), .5, '#7e8187')
    g['pescoco'] = (lambda P: canto(pol2(P[0], P[2], furo) + .4 + .10 * (P[1] - T), A(P[1] - T - 11) - 13, 2.5), ((-21, 21), (T - 3, T + 26), (-18, 12)), .5, '#1a1b1e')
    g['anel_luz'] = (lambda P: canto(A(pol2(P[0], P[2], furo) - .9) - .75, A(P[1] - T - 3.9) - .8, .3), ((-23, 23), (T + 2, T + 6), (-18, 14)), .3, '#7dffb0')
    n = (0, np.sin(np.radians(12)), np.cos(np.radians(12)))
    def disco(P): q = [P[0], P[1] - 78, P[2] + 4]; z = q[1] * n[1] + q[2] * n[2]; v = q[1] * n[2] - q[2] * n[1]; r = np.hypot(q[0], v); return z, v, r
    g['disco_magnetico'] = (lambda P: (lambda z, v, r: np.minimum(canto(r - 28, A(z - 2) - 3, 1.2), canto(np.hypot(P[0] / 1.5, v + 14) - 12, A(z + 4) - 4.5, 2)))(*disco(P)), ((-30, 30), (46, 108), (-26, 10)), .6, '#26282c')
    g['disco_aro'] = (lambda P: (lambda z, v, r: canto(A(r - 25.2) - 2.2, A(z - 5) - .35, .2))(*disco(P)), ((-29, 29), (50, 106), (-9, 9)), .4, '#9aa0a8')
    return g
if __name__ == '__main__':
    g = fazer(pecas())
    for n, (s, c) in g.items(): grava(os.path.join(WEB, 'looi'), n, s, os.path.join(STL, 'looi'))
    print({n: (s.num_tri(), [round(v, 1) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
