"""Robô-aranha metálico de 8 pernas (a imagem é uma ilustração 3D). Medidas por cam_metal.py na unidade do ajuste (disco de raio 80); ESC dá o tamanho em mm."""
import sys
from comum import *
from azul import curva
ESC = 2.0
HC = (0, 80.5, 4.); RC = 26.5            # cabeça
HIP = (31., 46.); KN = (51.5, 65.5)      # quadril e joelho no plano da perna (raio, altura)


def esf(P, r=RC): return np.sqrt(sum((P[i] - HC[i]) ** 2 for i in range(3))) - r
def faixa2(P, e=0.):
    """contorno da faixa do topo: largura 11, ponta em V na frente; v = ângulo a partir da frente"""
    x, y, z = P; a = np.degrees(np.arctan2(y - HC[1], z - HC[2])); s = np.radians(a - 14) * RC   # comprimento a partir da ponta
    return np.maximum(np.maximum(A(x) - 5.6 - e * .0 + e, (A(x) * .72 - s) * .81 + e), A(a - 80) - 100)
def cabeca(P):
    x, y, z = P; e = esf(P); d = np.maximum(e, -(e + 1.2)); f = np.maximum(faixa2(P), 0 * e - 9)
    d = tira(d, np.maximum(faixa2(P) - .25, -(e + .55)), .1)
    for s in (-1, 1):
        q = (np.hypot((s * x - 19.5) / 6.4, (y - 78) / 18.5) - 1) * 6.4; d = tira(d, np.maximum(np.maximum(A(q) - .16, 84 - y), np.maximum(-z, -(e + .35))), .05)
    d = tira(d, np.maximum(np.maximum(A(x) - .13, y - 87), np.maximum(-z, -(e + .3))), .05)
    return tira(d, cil(P, 'y', (0, 4), 8, 50, 60), .3)
def faixa(P): e = esf(P); return corta(faixa2(P, .1), np.maximum(e - .75, -(e + .5)), .25)
def faixa_borda(P): e = esf(P); f = faixa2(P, .05); return corta(np.maximum(f, -(f + 1.0)), np.maximum(e - 1.15, -(e - .4)), .15)
def marcas(P):
    x, y, z = P; e = esf(P); a = np.degrees(np.arctan2(y - HC[1], z - HC[2])); s = np.radians(a - 14) * RC; k = np.maximum(e - 1.05, -(e - .5)); d = np.full(x.shape, 9.)
    for c in (13.4, 15.5, 17.6): d = np.minimum(d, np.maximum(A(s - c + x * x * .06) - .42, A(x) - 2.7))
    d = np.minimum(d, (np.hypot(x / .85, (s - 9.3) / 1.7) - 1) * .85); d = np.minimum(d, np.maximum(A(s - 4.6 - A(x) * .8) - .28, A(x) - 1.9)); return np.maximum(d, k)
def alca(P):
    x, y, z = P; p = [(-10.4, 100), (-10.0, 103.2), (-5.9, 108.2), (6.1, 108.2), (10.2, 103.2), (10.6, 100)]; f = pol(x, y, p); g = pol(x, y, [(-8.0, 98), (-7.8, 102.6), (-4.9, 106), (5.1, 106), (8, 102.6), (8.2, 98)]); return corta(np.maximum(f, -g), A(z + 7.5) - 2.6, .4)
def corpo(P):
    x, y, z = P; d = elips(P, (0, 39.5, 0), (22.6, 17.2, 24)); d = une(d, cil(P, 'y', (0, 1), 15.5, 44, 53.0, 1.5), 4); d = np.maximum(d, -(d + 1.3)); d = tira(d, np.maximum(A(y - 34.5) - .22, -(elips(P, (0, 39.5, 0), (22.6, 17.2, 24)) + .5)), .05)
    d = tira(d, cil([x, y, z], 'z', (0, 40.2), 11.8, 14, 40, .4), .4)
    for a in AZ:
        t = np.radians(a); u = x * np.sin(t) + z * np.cos(t); v = x * np.cos(t) - z * np.sin(t); d = tira(d, canto(np.hypot(v, y - HIP[1]) - 3.4, 14 - u, .1), .2)
    return tira(d, cil(P, 'y', (0, 1), 9, 48, 60), .3)
AZ = [37, 88, 118, 138, -37, -88, -118, -138]
def pescoco(P):
    d = cil(P, 'y', (0, 1.5), 13.6, 52, 56.8, .6)
    for y in (53.6, 55.2): d = tira(d, np.maximum(A(P[1] - y) - .22, 13.0 - np.hypot(P[0], P[2] - 1.5)), .05)
    return d
def soquete(P): return tira(cil(P, 'z', (0, 40.2), 11.6, 13, 24.6, .8), cil(P, 'z', (0, 40.2), 9.3, 19, 40, .3), .3)
def lente(P): Q = gira(P, 'x', -9, (0, 40.2, 20)); d = cil(Q, 'z', (0, 40), 8.8, 16, 28.5, 1.4); return tira(d, cil(Q, 'z', (0, 40), 7.4, 27.0, 40, .3), .3)
def lente_vidro(P): Q = gira(P, 'x', -9, (0, 40.2, 20)); return cil(Q, 'z', (0, 40), 7.3, 25, 27.9, .5)
def lente_luz(P): Q = gira(P, 'x', -9, (0, 40.2, 20)); return corta(elips(Q, (0, 40, 26.4), (4.6, 4.6, 2.6)), 27.5 - Q[2], .1)
def dorso(P):
    x, y, z = P; Q = gira(P, 'x', 12, (0, 52, -22)); d = caixa(Q, (0, 52, -23.5), (17, 9.5, 5.0), 2.2)
    for i in range(3): d = tira(d, caixa(Q, (0, 45.5 + 6 * i, -29), (12.5, 1.9, 1.4), .5), .2)
    for s in (-1, 1): d = tira(d, caixa(Q, (s * 17.4, 51.5, -23.5), (1.2, 5.5, 3), .5), .2)
    return tira(d, elips(P, (0, 39.5, 0), (22.9, 17.5, 24.3)), .2)
def antena(P): return caixa(P, (0, 87.3, -2), (2.7, 7.6, 2.1), .7)
def haste(P): return np.minimum(capsula(P, (0, 80, -2), (0, 55, -2), 1.05), np.minimum(capsula(P, (0, 55, -2), (-7.5, 50.5, -4), 1.05), canto(np.hypot(P[0], P[2] + 2) - 1.7, A(P[1] - 78.6) - 1.4, .3)))
def fio_e(P):
    r = 1.05 + .28 * np.sin(P[1] * 4.2); return np.minimum(capsula(P, (0, 80, -2), (2.6, 66, -2), 0) - r, np.minimum(capsula(P, (2.6, 66, -2), (4.6, 56, -3.4), 0) - r, capsula(P, (4.6, 56, -3.4), (11, 49.5, -5), 1.1)))
def luzes(P, n):
    d = np.full(P[0].shape, 9.)
    for i in range(n): d = np.minimum(d, elips(P, (0, 92.6 - i * (3.9 if n == 4 else 5.0), .1), (1.35, 1.35, .75)))
    return d
# ---- perna no plano (z = raio, y = altura)
def _seg(P, a, b):
    """coordenada ao longo do trecho a->b (0..L) e as duas de fora do eixo"""
    x, y, z = P; e = np.array(b, float) - a; L = np.hypot(*e); e /= L; r, h = z - a[0], y - a[1]; return r * e[0] + h * e[1], x, -r * e[1] + h * e[0], L
def quadril(P): return np.minimum(elips(P, (0, HIP[1], HIP[0] - 3.2), (5.2, 5.2, 5.2)), cil([P[0], P[1], P[2]], 'z', (0, HIP[1]), 3.2, 17, 29, .4))
def femur(P):
    t, u, v, L = _seg(P, (HIP[0], HIP[1]), KN); w = np.interp(t, [-3, 5, L * .6, L], [5.0, 5.9, 5.0, 4.3]); h = w * .82
    d = corta((np.hypot(u / h, v / w) - 1) * h, np.maximum(-3.5 - t, t - L), .9); d = une(d, cil(P, 'x', (KN[1], KN[0]), 4.5, -3.6, 3.6, .7), 1.0); return tira(d, np.maximum(A(t - L * .32) - .2, h - .55 - np.hypot(u, v * h / w)), .05)
def pino(P):
    d = cil(P, 'x', (KN[1], KN[0]), 3.3, -5.4, 5.4, .5); return tira(d, np.maximum(np.hypot(P[1] - KN[1], P[2] - KN[0]) - 2.5, 4.9 - A(P[0])), .1)
def parafuso_ouro(P): return np.maximum(elips([A(P[0]), P[1], P[2]], (4.7, KN[1], KN[0]), (1.1, 1.9, 1.9)), 4.6 - A(P[0]))
BF = (63.6, 47.5)
def bulbo(P):
    t, u, v, L = _seg(P, KN, BF); w = curva(([-4.6, -3, 0, 4, 8, 13, 18, 21.5, 24], [1.5, 3.8, 5.2, 6.0, 6.6, 7.2, 6.6, 5.0, 2.2]))(t); d = corta(np.hypot(u, v) - w, np.maximum(-4.8 - t, t - 24), .8)
    d = tira(d, np.maximum(A(t - 8.6) - .3, 5.9 - np.hypot(u, v)), .1); d = tira(d, np.maximum(np.maximum(cil(P, 'x', (KN[1], KN[0]), 5.0, -4, 4, .3), 0 * t - 9), t - 5.2), .3)
    return d
def capa(P): return elips(P, (0, BF[1] - 1.0, BF[0] + 4.6), (4.3, 5.0, 3.4))      # tampa redonda da frente do joelho de baixo
TA, TB = (62.2, 50), (69.9, 18.4)
def canela(P):
    t, u, v, L = _seg(P, TA, TB); f = np.clip(t / L, 0, 1); w = 4.6 - 1.7 * f; h = 4.4 - 1.6 * f; d = corta(np.maximum(A(u) - w, np.maximum(A(v) - h, (A(u) / w + A(v) / h - 1.55) * w * .7)), np.maximum(-1 - t, t - L), .35)
    return tira(d, np.maximum(np.maximum(A(u) - .22, 5 - t), h - .5 - v), .05)
def anel_pe(P): t, u, v, L = _seg(P, (69.8, 19), (70.2, 13.6)); return corta(np.hypot(u, v) - (2.1 + .35 * (A(t - 2.7) < .8)), A(t - L / 2) - L / 2, .25)
def cobre(P): t, u, v, L = _seg(P, (70.15, 14.4), (70.4, 2.0)); return corta(np.hypot(u, v) - curva(([0, 2, 5, 9, 12.4], [2.45, 2.75, 2.8, 2.2, 1.25]))(t), A(t - L / 2) - L / 2, .3)
def bico(P): return capsula(P, (0, 2.4, 70.4), (0, 1.15, 70.4), 1.25, 1.1)
def apoio_tras(P): return np.minimum(capsula(P, (0, 26, -14), (0, 14, -21.5), 2.3, 1.9), capsula(P, (0, 13, -22.0), (0, 1.3, -23), 2.5, 1.2))
def disco(P):
    r = np.hypot(P[0], P[2]); d = corta(r - 80, A(P[1] + 3.6) - 3.6, 1.2); d = np.minimum(d, corta(r - 79, A(P[1] + 8) - 5, .2)); return np.minimum(d, tira(corta(r - 85.4, A(P[1] + 9.3) - 3.5, .6), np.maximum(r - 82.6, -9 - P[1]), .3))


def disco_torno():
    from manifold3d import CrossSection
    p = [(0, 0), (79.2, 0), (79.8, -.25), (80, -.8), (80, -6), (79.4, -6.6), (79.4, -8.9), (82.6, -8.9), (82.6, -6.4), (83.1, -5.8), (84.8, -5.8), (85.4, -6.4), (85.4, -12.2), (84.8, -12.8), (0, -12.8)]
    return CrossSection([p[::-1]]).revolve(256).rotate((-90, 0, 0))


def C(x, y, z): return ((x if np.ndim(x) else (-x, x)), y, z)
PECAS = {'cabeca': (cabeca, C(27.5, (53, 108), (-23.5, 31.5)), .3), 'faixa': (faixa, C(6.2, (85, 109), (-23, 32)), .2), 'faixa_borda': (faixa_borda, C(6.2, (84, 109), (-24, 33)), .16), 'marcas': (marcas, C(3.2, (87, 107), (14, 32)), .13), 'alca': (alca, C(11.2, (99.5, 109), (-10.5, -4.5)), .25),
         'corpo': (corpo, C(23.5, (21, 55), (-25, 25)), .3), 'pescoco': (pescoco, C(14, (51, 58), (-13, 16)), .3), 'soquete': (soquete, C(12, (28, 53), (12, 26)), .25), 'lente': (lente, C(10, (26, 50), (14, 32)), .25), 'lente_vidro': (lente_vidro, C(8, (27, 48), (22, 31)), .25), 'lente_luz': (lente_luz, C(5, (30, 45), (24, 32)), .15), 'dorso': (dorso, C(18, (38, 66), (-34, -12)), .3),
         'antena': (antena, C(3, (79, 96), (-5, 1)), .2), 'haste': (haste, C((-9.5, 2.2), (48, 82), (-6, 0)), .2), 'fio': (fio_e, C((-2, 13), (47, 82), (-7, 1)), .2), 'luzes3': (lambda P: luzes(P, 3), C(1.6, (80, 95), (-1, 1.2)), .12), 'luzes4': (lambda P: luzes(P, 4), C(1.6, (79, 95), (-1, 1.2)), .12),
         'quadril': (quadril, C(6, (40, 52), (16, 34)), .3), 'femur': (femur, C(6, (39, 72), (26, 57)), .25), 'pino': (pino, C(6, (61.5, 70), (47.5, 56)), .2), 'ouro': (parafuso_ouro, C(6, (63, 68), (49, 54)), .15), 'bulbo': (bulbo, C(8, (40, 73), (45, 73)), .25), 'capa': (capa, C(5, (41, 52), (64, 72.5)), .2), 'canela': (canela, C(5.5, (17, 53), (57, 75)), .25), 'anel_pe': (anel_pe, C(3, (13, 20), (66, 73)), .15), 'cobre': (cobre, C(3.2, (1.5, 15), (67, 74)), .2), 'bico': (bico, C(1.6, (-.2, 4), (69, 72)), .15),
         'apoio': (apoio_tras, C(3, (-.2, 29), (-26, -11)), .25), 'disco': (disco, C(86, (-13.5, .5), (-86, 86)), .6)}
if __name__ == '__main__':
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else PECAS):
        f, lim, h = PECAS[n]; m = disco_torno() if n == 'disco' else malha(f, lim, h, .02); m = max(m.decompose(), key=lambda q: q.volume()) if n == 'cabeca' else m; s = grava(sys.argv[1], n, m, sys.argv[2], ESC); print(n, len(s.decompose()), s.num_tri(), round(s.volume() / 1000, 2), 'cm3')
