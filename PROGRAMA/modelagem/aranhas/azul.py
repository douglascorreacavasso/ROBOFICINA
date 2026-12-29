"""Robô-aranha azul (brinquedo de 6 pernas), medido na foto do Douglas por cam_azul.py e braco_fit.py.
As contas estão na unidade do ajuste; ESC leva para os 160 mm de altura que ele informou."""
import os, sys
from comum import *
ESC = 160 / 177.4
YP = 95.; XP = 41.3; ZP = 1.7   # pivô do ombro
YH, ZH = 131.9, 38.9            # centro do rosto
LF = 78.                        # comprimento do eixo da perna


def estadio(U, V, w, h, r):
    """retângulo de pontas redondas (o visor da foto)"""
    u, v = A(U) - (w - r), A(V) - (h - r); return np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - r


def curva(P):
    from scipy.interpolate import PchipInterpolator
    f = PchipInterpolator(*P); a, b = P[0][0], P[0][-1]; return lambda y: f(np.clip(y, a, b))


def oco(d, e=1.8): return np.maximum(d, -(d + e))


# ---------------------------------------------------------------- cabeça (quadro da cabeça)
def cab_ext(P):
    x, y, z = P
    t = np.clip((ZH - z) / 38, 0, 1)
    w = 52.0 - 5.2 * t ** 1.5; h = 27.1 + 3.0 * t
    a = canto(estadio(x, y - YH + .3 * t, w, h, h * .93), A(z - 13) - 26.0, 2.0)
    b = elips(P, (0, 130.5, 2), (46.0, 46.9, 43))
    d = une(a, b, 13)
    for s in (-1, 1): d = corta(d, -np.maximum(np.hypot(y - 133, z + 5) - 20.2, 41.2 - s * x), .5)      # encosto dos ouvidos
    return corta(d, 104.6 - y, 3)


def cabeca(P):
    x, y, z = P; d = cab_ext(P)
    d = np.maximum(d, -(d + 1.8))
    d = tira(d, np.maximum(estadio(x, y - YH + .3, 48.6, 23.7, 22), 30 - z), .3)      # abertura do visor
    r = np.hypot(x, z - 7)                                                        # duas emendas redondas do topo
    for r0, yy in ((20.8, 150), (35.5, 145)): d = tira(d, np.maximum(np.maximum(A(r - r0) - .45, yy - y), -(cab_ext(P) + .7)), .1)
    d = tira(d, np.maximum(np.hypot(x + 1, z - 8) - 3.4, 174 - y), .5)              # furo do topo
    for s in (-1, 1): d = tira(d, cil([s * x, y, z], 'x', (133, -5), 6, 36, 60, .3), .2)
    return d


def bloco_topo(P): return caixa(gira(P, 'x', -8, (0, 162, 30)), (-4.9, 161.6, 30.2), (6.2, 4.4, 4.8), .9)
def aro_visor(P):
    x, y, z = P; f = estadio(x, y - YH + .3, 48.3, 23.4, 21.7); return corta(np.maximum(f, -(f + 1.6)), A(z - 34.6) - 2.0, .4)
def moldura(P):
    x, y, z = P; f = estadio(x, y - YH + .3, 46.7, 21.9, 20.2); return corta(np.maximum(f, -(f + .8)), A(z - 34.4) - 2.4, .3)
def vidro(P):
    x, y, z = P; return corta(estadio(x, y - YH + .3, 46.2, 21.4, 19.7), A(z - 34.2) - 1.1, .3)
def ouv_aro(P):
    d = cil(P, 'x', (133, -5), 18.9, 41, 47.6, 1.6); return tira(tira(d, cil(P, 'x', (133, -5), 15.2, 45.0, 60, .3), .3), cil(P, 'x', (133, -5), 6, 30, 60), .2)
def ouv_cone(P):
    x, y, z = P; r = np.hypot(y - 133, z + 5); R = np.interp(x, [44, 47, 51.5, 53.4], [15, 14.6, 11.6, 9.6]); d = corta(corta(r - R, x - 53.7, 1.2), 44.4 - x, .3); return tira(d, np.maximum(A(r - 6.5) - 1.75, 53.0 - x), .1)
def ouv_luz(P):
    r = np.hypot(P[1] - 133, P[2] + 5); return corta(A(r - 6.5) - 1.6, A(P[0] - 53.3) - .55, .2)
FIN = [(-1, 146), (-2.4, 153.6), (-11.6, 166.2), (-17.0, 166.6), (-25.3, 160), (-23.3, 140), (-14, 136)]
def aleta(P):
    d = corta(pol(P[2], P[1], FIN), A(P[0] - 43.8) - 2.1, .9); return tira(d, corta(capsula([P[0] * 0, P[1], P[2]], (0, 143, -18.2), (0, 154, -19.6), 2.4), 40 - P[0]), .2)
def aleta_luz(P): return np.maximum(capsula([P[0] * 0, P[1], P[2]], (0, 143, -18.2), (0, 154, -19.6), 2.2), A(P[0] - 44.2) - 1.2)


# ---------------------------------------------------------------- tronco (quadro do tronco)
PAINEL = [(-21.6, 73.6), (-21.3, 84.5), (-10.5, 99.0), (10.5, 99.0), (24.5, 87.0), (25.5, 77.5), (21.8, 73.0), (-19, 72.2)]
def tronco_ext(P):
    x, y, z = P; t = np.clip((y - 69) / 36, 0, 1); d = sup(x, z, 39.0 - 5.0 * t, 37.0 - 6.0 * t, 2.35); return corta(d, A(y - 87.5) - 19, 3.0)
def tronco(P):
    x, y, z = P; e = tronco_ext(P); d = np.maximum(e, -(e + 1.8)); d = tira(d, np.maximum(np.maximum(pol(x, y, PAINEL), -z), -(e + 1.1)), .3)
    for s in (-1, 1): d = tira(d, cil([s * x, y, z], 'x', (YP, ZP), 6, 20, 50, .3), .2)
    return tira(tira(d, cil(P, 'y', (0, 0), 9, 100, 112), .3), cil(P, 'y', (0, 0), 28, 60, 71), .3)
def painel(P):
    x, y, z = P; e = tronco_ext(P); p = pol(x, y, PAINEL) + .25; d = np.maximum(np.maximum(p, -z), np.maximum(e - .5, -(e + 1.0)))
    return tira(d, np.maximum(p + 2.4, -(e + .1)), .5)     # borda alta e miolo rebaixado
def pescoco(P): return une(cil(P, 'y', (0, 0), 14, 104.5, 109.5, 1), cil(P, 'y', (0, 0), 8.6, 96, 112, .5), .5)


# ---------------------------------------------------------------- braço (quadro do ombro: origem no pivô, +z para o bico)
def junta_preta(P): return une(cil(P, 'x', (0, 0), 10.6, -7.6, -1.5, .8), cil(P, 'x', (0, 0), 5.6, -14, 5), .4)
def ombro(P):
    x, y, z = P; r = np.hypot(y, z); R = np.interp(x, [-3, 5, 9.6, 12.9], [12.4, 13.2, 12.6, 9.2]); d = corta(corta(r - R, x - 13.1, 1.4), -2.6 - x, 1); d = tira(d, np.maximum(A(r - 6.4) - 2.05, 12.5 - x), .1)
    return tira(d, np.maximum(A(x - 7.6) - .3, 11.9 - r), .1)
def ombro_luz(P): r = np.hypot(P[1], P[2]); return corta(A(r - 6.4) - 1.9, A(P[0] - 12.7) - .6, .2)
XB = -1.5; YB = -12.3    # eixo do canhão no quadro do ombro
def canhao(P):
    x, y, z = P[0] - XB, P[1] - YB, P[2]; r = np.hypot(x, y); R = curva(([-6, -2, 5, 14, 24, 33, 41.7], [6.5, 9.6, 12.6, 14.1, 14.4, 13.6, 12.1]))(z); d = corta(corta(r - R, z - 41.7, .8), -6.5 - z, 3)
    d = tira(d, cil([x, y, z], 'z', (0, 0), 10.2, 33.4, 60, .5), .4)
    for zz in (8.0, 36.6): d = tira(d, np.maximum(A(z - zz) - .3, R - .7 - r), .1)
    d = tira(d, np.maximum(np.hypot(y - 2, z - 15.5) - 2.3, 12.2 - A(x)), .2)          # parafuso do lado
    return d
def bicos(P):
    x, y, z = P[0] - XB, P[1] - YB, P[2]; d = cil([x, y, z], 'z', (0, 0), 9.9, 32.2, 34.6, .4)
    d = np.minimum(d, cil([x, y, z], 'z', (0, 0), 4.0, 33, 38.5, 1.4))
    for k in range(4):
        a = np.pi / 4 + k * np.pi / 2; c = (6.84 * np.cos(a), 6.84 * np.sin(a)); r = np.hypot(x - c[0], y - c[1]); R = np.interp(z, [33, 45.4, 46, 48.0, 48.6, 54], [3.7, 3.7, 3.1, 3.1, 3.3, 2.75])
        d = np.minimum(d, tira(corta(corta(r - R, z - 54, .25), 33 - z), np.maximum(r - 2.05, 47 - z), .15))
    return d


# ---------------------------------------------------------------- base
def anel_base(P):
    x, y, z = P; r = np.hypot(x, z); d = corta(r - 40.2, A(y - 64.1) - 5.3, 1.5); return tira(d, np.maximum(r - 37.6, y - 67.4), .3)
def luz_base(P): r = np.hypot(P[0], P[2]); return corta(A(r - 34.6) - 2.6, A(P[1] - 57.9) - 1.0, .4)
def chassi(P):
    x, y, z = P; r = np.hypot(x, z); d = np.minimum(corta(r - 31, A(y - 55.2) - 1.6, .4), tira(cil(P, 'y', (0, 0), 16, 28, 56, .8), cil(P, 'y', (0, 0), 14.2, 20, 53.6, .3), .2))   # placa de cima e caixa do motor
    d = np.minimum(d, tira(corta(r - np.interp(y, [21, 24, 29], [27, 32.5, 34]), A(y - 25.4) - 3.6, .8), np.maximum(r - 30, 25.4 - y), .4))
    for k in range(6):
        a = np.radians(30 + 60 * k); u = x * np.sin(a) + z * np.cos(a); v = x * np.cos(a) - z * np.sin(a)
        d = np.minimum(d, caixa((v, y, u), (0, 55.0, 38), (6.3, 3.2, 9.5), .7)); d = np.minimum(d, caixa((v, y, u), (0, 47, 32), (4.6, 7.5, 3.0), .6))
        d = np.minimum(d, cil((v, y, u), 'y', (0, 27.5), 1.9, 24, 55)); d = np.minimum(d, cil((v, y, u), 'y', (0, 27.5), 3.0, 27, 31.5, .3))
    return d


# ---------------------------------------------------------------- perna (quadro da perna: +z para fora, x de lado)
FORA = ([-3, 5, 12, 20.7, 27.2, 34, 42.5, 50, 55.4, 59.2, 62.2, 63.4], [71.5, 76.3, 78.4, 79.5, 79.3, 78, 75.3, 71.8, 68.8, 63.4, 55, 47])
DENT = ([-3, 1, 5, 12, 18, 27, 40, 50, 60], [68.6, 65, 62.4, 58.6, 56.6, 54.4, 51.3, 47.2, 46.4])
LARG = ([-3, 0, 4, 10, 20, 32, 46, 54, 59, 62], [2.2, 6.0, 9.0, 11.6, 13.3, 14.0, 13.4, 11.8, 9.2, 5.0])
def perna_ext(P):
    x, y, z = P; o = curva(FORA)(y); i = curva(DENT)(y); w = curva(LARG)(y)
    d = corta(z - o, i - z, .8); d = corta(d, A(x) - w, 2.0); d = corta(d, (z - o) * .5 + (A(x) - w) * .87 + 1.7, 1.0)      # chanfro largo dos lados
    d = corta(d, y - 63.2 + A(x) ** 2.2 * .022, 7); return corta(d, -.0 - y, 1.0)
def _coxa(P): x, y, z = P; return 20.9 + (z - 70) * .20 - y                 # corte entre coxa e pé (inclinado como na foto)
def coxa(P):
    x, y, z = P; e = perna_ext(P); d = corta(e, _coxa(P), .3); d = tira(d, np.maximum(e + 1.8, _coxa(P) + 2), .3)
    d = tira(d, caixa(P, (0, 40, 46), (8.0, 30, 11), .5), .3)                    # aberta por dentro para o braço da perna
    return tira(d, np.maximum(np.maximum(escudo(x, y), 60 - z), -(e + .45)), .05)
ESC2 = [(-5.9, 55.0), (5.9, 55.0), (7.4, 43), (2.2, 30.5), (-2.2, 30.5), (-7.4, 43)]
def escudo(x, y): f = pol(x, y, ESC2) - .5; return np.maximum(f, -(f + 2.5))
def coxa_marca(P): x, y, z = P; e = perna_ext(P); return np.maximum(np.maximum(escudo(x, y) + .05, 60 - z), np.maximum(e + .02, -(e + .8)))
def pe(P):
    x, y, z = P; e = perna_ext(P); d = np.maximum(e, .9 - _coxa(P)); d = np.maximum(d, 4.6 + (z - 70) * -.12 - y)
    for y0 in (14.6, 8.6):
        f = A((y - y0) - (A(x) * .62 - 2.6)) - .42; d = tira(d, np.maximum(np.maximum(np.maximum(f, A(x) - 6.2), 60 - z), -(e + .55)), .1)
    return d
def ponta(P):
    x, y, z = P; e = perna_ext(P) + .12; d = np.maximum(e, y - (4.5 + (z - 70) * -.12)); return tira(d, luz_pe(P) - .05, .05)
def luz_pe(P): x, y, z = P; return np.maximum(np.maximum(sup(x, y - 2.6, 3.6, 1.9, 4), 66 - z), perna_ext(P) - .1)
def braco_perna(P):
    """alavanca preta que liga a base à perna"""
    x, y, z = P; d = caixa(P, (0, 55.2, 50), (5.2, 2.0, 7.5), .6); d = np.minimum(d, cil([x, y, z], 'y', (0, 45), 4.6, 57, 60.4, .5)); return np.minimum(d, caixa(P, (0, 40, 54), (4.4, 15, 2.6), .6))


C_ = lambda x, y0, y1, z0, z1: ((-x, x), (y0, y1), (z0, z1))
PECAS = {   # nome: (função, limites, passo)
    'cabeca': (cabeca, C_(54, 103, 179, -47, 41), .36), 'bloco_topo': (bloco_topo, ((-12, 3), (155, 168), (23, 36)), .3), 'aro_visor': (aro_visor, C_(50, 106, 157, 31, 38), .35), 'moldura': (moldura, C_(48, 108, 155, 31, 38), .35), 'vidro': (vidro, C_(48, 108, 155, 32, 36), .4),
    'ouvido_aro': (ouv_aro, ((40, 49), (113, 153), (-25, 15)), .35), 'ouvido_cone': (ouv_cone, ((43, 55), (117, 149), (-21, 11)), .35), 'ouvido_luz': (ouv_luz, ((52, 55), (124, 142), (-14, 4)), .25), 'aleta': (aleta, ((41, 47), (134, 168), (-27, 1)), .35), 'aleta_luz': (aleta_luz, ((42.5, 46), (139, 158), (-23, -14)), .25),
    'tronco': (tronco, C_(41, 67, 108, -39, 39), .4), 'painel': (painel, C_(27, 71, 100, 20, 40), .3), 'pescoco': (pescoco, C_(15, 95, 113, -15, 15), .4),
    'junta_ombro': (junta_preta, ((-15, 6), (-11, 11), (-11, 11)), .35), 'ombro': (ombro, ((-4, 14), (-14, 14), (-14, 14)), .35), 'ombro_luz': (ombro_luz, ((11.5, 14), (-9, 9), (-9, 9)), .25), 'canhao': (canhao, ((-17, 14), (-28, 3.5), (-8, 43)), .3), 'bicos': (bicos, ((-12, 9), (-23, -2), (31, 55)), .25),
    'anel_base': (anel_base, C_(41, 58, 70, -41, 41), .45), 'luz_base': (luz_base, C_(38, 56, 60, -38, 38), .4), 'chassi': (chassi, C_(49, 21, 59, -49, 49), .5),
    'coxa': (coxa, C_(15, 17, 64, 44, 81), .3), 'coxa_marca': (coxa_marca, C_(9.5, 28, 57.5, 64, 81), .2), 'pe': (pe, C_(14, 2, 24, 53, 81), .35), 'ponta': (ponta, C_(11, -1, 7, 58, 79), .3), 'luz_pe': (luz_pe, C_(5, 0, 6, 65, 79), .2), 'braco_perna': (braco_perna, C_(6, 24, 62, 39, 60), .4),
}
ESPELHA = ('ouvido_aro', 'ouvido_cone', 'ouvido_luz', 'aleta', 'aleta_luz', 'junta_ombro', 'ombro', 'ombro_luz', 'canhao', 'bicos')
if __name__ == '__main__':
    out, stl = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else None); so = sys.argv[3].split(',') if len(sys.argv) > 3 else PECAS
    for n in so:
        f, lim, h = PECAS[n]; s = malha(f, lim, h); s = grava(out, n, s, stl, ESC) if n not in ESPELHA else (grava(out, n + '_e', s.mirror((1, 0, 0)), stl, ESC), grava(out, n + '_d', s, stl, ESC))[1]; print(n, len(s.decompose()), s.num_tri(), round(s.volume() / 1000, 2), 'cm3')
