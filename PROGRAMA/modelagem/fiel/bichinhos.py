"""Ortomi Umi, Linkiki e Casio Moflin. Só existem fotos pequenas (quadros do vídeo v10 e uma foto do Umi na grama): as medidas são estimadas, menos as do Moflin, publicadas pela Casio."""
import sys
from base import *
S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]]))
lx = lambda a, b, s: (a, b) if s > 0 else (-b, -a)
# ---------------------------------------------------------------- Umi: caixa azul com a frente inclinada e duas orelhas móveis atrás
def umi():
    inc = np.tan(np.radians(9.5)); zf = lambda P: P[2] - (31 - (P[1] - 6) * inc)
    def cx(P): return canto(canto(canto(A(P[0]) - 40, A(P[1] - 29.5) - 29.5, 9), zf(P), 7), -(P[2] + 31), 8)
    v2 = lambda P, k=0.: canto(A(P[0]) - 36.8 - k, A(P[1] - 32.8) - 22.6 - k, 7.5)
    def orelha(P):          # pá: larga e redonda em cima, estreita em baixo
        a, b = np.array([54.0, -17.5]), np.array([30.0, -14.5]); d = b - a; t = np.clip(((P[1] - a[0]) * d[0] + (P[2] - a[1]) * d[1]) / (d @ d), 0, 1); r = np.hypot(P[1] - a[0] - t * d[0], P[2] - a[1] - t * d[1]) - (15 - 4.6 * t); return canto(r, A(P[0] - 37.4) - 3.7, 2.6)
    g = {}
    g['corpo'] = (lambda P: np.maximum(np.maximum(np.maximum(cx(P), -np.maximum(v2(P, .1), -zf(P) - 1.6)), -np.minimum(orelha([A(P[0]), P[1], P[2]]) - .55, 9)), -np.maximum(A(P[0]) - .12, np.maximum(58.7 - P[1], P[2] - 20))), ((-41, 41), (-.6, 60), (-32, 32)), .55, '#4fb9d6')
    g['tela_vidro'] = (lambda P: canto(v2(P), np.maximum(zf(P) - 1.3 + .0009 * P[0] ** 2, -zf(P) - 1.5), 1.6), ((-38, 38), (9, 57), (18, 34)), .5, '#06080d')
    for L, s in (('d', 1), ('e', -1)): g['aleta_' + L] = (S(orelha, s), (lx(33, 42, s), (17, 71), (-35, 0)), .45, '#57c0dc')
    g['base'] = (lambda P: canto(canto(A(P[0]) - 34, A(P[2]) - 25, 6), A(P[1] - .6) - 1.2, .4), ((-35, 35), (-1, 3), (-26, 26)), .5, '#2b2d30')
    return g
# ---------------------------------------------------------------- Linkiki: bola de pelo comprido, orelhas lisas e dois olhos que acendem
PK = 6.5
TK = [(2, 24, -24, 24, 2.1), (6, 37, -36, 36, 2.2), (14, 45, -43, 43, 2.25), (28, 49, -47, 46, 2.3), (42, 48, -46, 44, 2.3), (56, 43, -41, 38, 2.25), (67, 33, -31, 28, 2.15), (74, 20, -19, 17, 2.1), (77, 8, -8, 7, 2)]
def pk(P): return perfil(P, TK) + PK
def linkiki():
    OL = (16.4, 32.4); g = {}; r = lambda P: np.hypot(P[0] - OL[0], P[1] - OL[1]); fr = lambda P, a, b, R, q=.6: np.where(P[2] > 0, canto(r(P) - R, np.maximum(pk(P) - b, -pk(P) - a), q), 9.)
    g['corpo'] = (pk, ((-52, 52), (0, 80), (-50, 50)), 1.4, '#63d9bd', .1)
    for L, s in (('d', 1), ('e', -1)):
        g['olho_' + L] = (S(lambda P: fr(P, 2, 4.6, 9.4, 2.2), s), (lx(4, 29, s), (20, 45), (20, 52)), .45, '#ffffff'); g['olho_aro_' + L] = (S(lambda P: np.maximum(fr(P, 3, 4.4, 12.4, 1.4), -fr(P, 1.9, 9, 9.7, .3)), s), (lx(3, 31, s), (17, 48), (18, 52)), .45, '#57d8b4')
        def ore(P): u, v = P[0] - 31.5, P[1] - 66; return canto(pol2(u, v, [(-12, -12), (8.5, -12), (7.4, 9.2), (6.0, 10.2)]) - 4.6, A(P[2] + 1.5 + .0 * v) - 5.2 + .12 * np.clip(v, 0, 20), 3)
        g['orelha_' + L] = (S(ore, s), (lx(18, 46, s), (52, 84), (-9, 6)), .5, '#4fdcab')
    return g
# ---------------------------------------------------------------- Moflin: 130 x 90 x 180 mm com o pelo; cabeça e corpo num volume só
PM = 11.
TM = [(-88, 14, 26, 50, 2), (-82, 33, 14, 66, 2.05), (-70, 48, 6, 78, 2.1), (-50, 60, 2, 87, 2.15), (-25, 65, 1, 90, 2.2), (0, 64, 1, 89, 2.2), (22, 59, 1.5, 85, 2.15), (40, 56, 2, 83, 2.15), (56, 54, 3, 82, 2.15), (70, 47, 8, 76, 2.1), (81, 34, 17, 66, 2.05), (88, 15, 30, 52, 2)]
def pm(P): return perfil([P[0], P[2], P[1]], TM) + PM
def moflin():
    g = {'corpo': (pm, ((-66, 66), (0, 92), (-92, 92)), 2., '#b9b8b4', .12)}; c = (29.5, 47.)
    z = np.linspace(20, 90, 7001); zz = z[np.argmin(A(pm([np.full(7001, c[0]), np.full(7001, c[1]), z])))]; e = 1.; q = lambda a, b, d: pm([np.array([a]), np.array([b]), np.array([d])])[0]; n = np.array([q(c[0] + e, c[1], zz) - q(c[0] - e, c[1], zz), q(c[0], c[1] + e, zz) - q(c[0], c[1] - e, zz), q(c[0], c[1], zz + e) - q(c[0], c[1], zz - e)]); n[2] *= 1.7; n /= np.linalg.norm(n)   # o olho olha um pouco mais para a frente que a pele
    def loc(P): d = [P[0] - c[0], P[1] - c[1], P[2] - zz]; h = sum(d[i] * n[i] for i in range(3)); return h, np.sqrt(np.maximum(sum(d[i] ** 2 for i in range(3)) - h * h, 0)), d
    print('olho moflin z', round(float(zz), 1), n.round(2))
    for L, s in (('d', 1), ('e', -1)):
        lim = (lx(15, 45, s), (32, 62), (40, 88))
        def aro(P): h, r, d = loc(P); h = h + 6.5; return np.maximum(np.hypot(r, h * 1.15) - 9.2, np.maximum(-h - 3, -(np.hypot(r, (h - 7.2)) - 5.3)))
        g['aro_' + L] = (S(aro, s), lim, .4, '#a9a8a6'); g['olho_' + L] = (S(lambda P: np.hypot(loc(P)[1], loc(P)[0] + .6) - 5., s), lim, .35, '#08080a')
    return g
if __name__ == '__main__':
    for id, f in (('ortomi_umi', umi), ('linkiki', linkiki), ('moflin', moflin)):
        g = fazer(f())
        for n, (s, c) in g.items(): grava(os.path.join(WEB, id), n, s, os.path.join(STL, id))
        print(id, {n: (s.num_tri(), [round(v, 1) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
