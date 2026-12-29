"""LOOI (versão preta) pelas fotos oficiais: 3/4 de 3840 px, de frente, a base SEM o celular (loja oficial) e quadros de lado e de costas dos vídeos oficiais. Medidas da ficha: 98 de largura x 110 de fundo x 110 mm de altura."""
import sys
from base import *
T = 33.                       # altura do tampo
RC = (13.4, 42.4); RR = 13.2  # centro (y, z) e raio dos rolos da frente
def pods(P): return canto(canto(A(P[2]) - 55, A(P[1] - 17.6) - 15.4, 14), A(A(P[0]) - 37.4) - 11.6, 4.5)
def meio(P): return canto(canto(A(P[2] + 2.6) - 51.6, A(P[1] - 18.4) - 14.6, 12.5), A(P[0]) - 47.5, 4)
def casco(P): return np.maximum(une(pods(P), meio(P), 5.5), P[1] - 33.05)
def lado2(P, k=0.): return canto(A(P[2]) - 48.5 - k, A(P[1] - 17.4) - 11.6 - k, 11)
RAS = [(-31, 8.6), (33, 8.6), (38.5, 15.2), (-26, 15.2)]
RT = (13.4, -42.4)            # rolos de trás, iguais aos da frente (vistos de costas no vídeo)
TORRE = [(32.9, 32, -39, 15.5, 4.2), (38, 31.4, -38.6, 14.4, 4.2), (46, 30, -37.6, 12.4, 4), (54, 28.2, -36.4, 9, 3.8), (60, 26.8, -35.4, 5, 3.6), (65, 24.8, -34, .5, 3.4), (68.5, 21, -31, -4.5, 3.2), (70.6, 14.5, -27, -9, 3)]
def torre(P): return perfil(P, TORRE)
E1 = (50., -10.); INC = np.radians(12); N = (np.sin(INC), np.cos(INC)); FACE = (91., 9.5); E2 = (FACE[0] - N[0] * 9.4, FACE[1] - N[1] * 9.4)   # eixo do braço, centro da face do prato, eixo do prato
HEX = [(-8, 58.5), (-29.5, 58.5), (-35.5, 50), (-36, 41.5), (-31.5, 37), (-1, 37), (1, 39.5)]
PRATO = [(-15, 27), (15, 27), (21, 23.5), (27.6, 9.5), (39, 6.6), (40.5, 4.5), (40.5, -6), (38.5, -8.6), (27.6, -12), (22.5, -21), (15, -26.5), (-15, -26.5), (-22.5, -21), (-27.6, -12), (-38.5, -8.6), (-40.5, -6), (-40.5, 4.5), (-39, 6.6), (-27.6, 9.5), (-21, 23.5)]
def disco(P): q = P[1] - FACE[0], P[2] - FACE[1]; return P[0], q[0] * N[1] - q[1] * N[0], q[0] * N[0] + q[1] * N[1]      # no plano do prato: x, altura, fora
def cx2(P, c): return np.hypot(P[1] - c[0], P[2] - c[1])
def pecas():
    g = {}; S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]])); lx = lambda a, b, s: (a, b) if s > 0 else (-b, -a)
    fenda = lambda P, k=0.: canto(A(P[0]) - 25.2 - k, A(P[1] - 17.2) - 5.7 - k, 5.6)
    vao = lambda P, c: np.maximum(np.maximum(cx2(P, c) - RR - .9, A(A(P[0]) - 36.6) - 8.4), 30 - A(P[2]))
    usb = lambda P: canto(A(P[0]) - 4.5, A(P[1] - 19.5) - 1.6, 1.5)
    def corpo(P):
        f = np.maximum(casco(P), -np.minimum(vao(P, RC), vao(P, RT))); f = np.maximum(f, -np.maximum(np.maximum(fenda(P, .1), 40 - P[2]), -casco(P) - 2.3)); f = np.maximum(f, -np.maximum(lado2(P), 44.6 - A(P[0]) + .32 * np.maximum(lado2(P) + 5, 0)))
        f = np.maximum(f, -np.maximum(usb(P), P[2] + 44)); f = np.maximum(f, -np.maximum(canto(A(P[0]) - 1.6, A(P[1] - 25.4) - .5, .4), P[2] + 49)); return np.maximum(f, -np.maximum(np.minimum(canto(np.hypot(P[0] - 16, P[2] - 42) - 2.6, P[1] - 8, .2), canto(np.hypot(P[0] + 16, P[2] - 42) - 2.6, P[1] - 8, .2)), -9))
    g['corpo'] = (corpo, ((-50, 50), (1, 34), (-56, 56)), .6, '#2b2d32')
    g['frente'] = (lambda P: np.maximum(fenda(P), np.maximum(np.maximum(casco(P) + .35, -casco(P) - 2.25), 41 - P[2])), ((-26, 26), (10, 24), (40, 54)), .4, '#07080a')
    g['barra_luz'] = (lambda P: canto(canto(A(P[0]) - 12.6, A(P[1] - 18.2) - .75, .7), np.maximum(casco(P) + .12, -casco(P) - 1.2), .1), ((-13.5, 13.5), (17, 19.5), (44, 54)), .22, '#39b8ff')
    g['usb'] = (lambda P: np.maximum(np.maximum(usb(P) + .06, -usb(P) - .9), A(P[2] + 48.6) - 4), ((-6, 6), (17, 22), (-54, -43)), .25, '#8d9299')
    for L, s in (('d', 1), ('e', -1)):
        for n, c in (('', RC), ('t', RT)):
            def rolo(P, c=c): a = np.arctan2(P[1] - c[0], P[2] - c[1]); return canto(cx2(P, c) - RR + .42 * (np.cos(a * 46) > .55), A(P[0] - 36.6) - 7.7, 1.1)
            z = (28, 57) if n == '' else (-57, -28)
            g[f'rolo{n}_{L}'] = (S(lambda P, r=rolo, c=c: np.maximum(r(P), 9.6 - cx2(P, c)), s), (lx(28, 46, s), (0, 27), z), .33, '#1d1e21')
            g[f'cubo{n}_{L}'] = (S(lambda P, c=c: np.maximum(canto(cx2(P, c) - 9.55, A(P[0] - 36.6) - 7, .4), 1.62 - cx2(P, c)), s), (lx(28, 46, s), (3, 24), (c[1] - 11, c[1] + 11)), .33, '#3a3d43')
        ras = lambda P: pol2(P[2], P[1], RAS) - 1.2
        g['painel_' + L] = (S(lambda P: np.maximum(np.maximum(np.maximum(lado2(P, -1.7), np.maximum(44.62 - P[0], P[0] - 45.7 - .22 * (np.sin((P[2] + P[1] * .7) * 2.1) > .1))), -99), -ras(P) + .1), s), (lx(43.5, 47.5, s), (3, 32), (-50, 50)), .4, '#4b4e54')
        g['filete_' + L] = (S(lambda P: np.maximum(np.maximum(ras(P), np.maximum(casco(P) + 1.4, 44.62 - P[0])), -np.minimum(np.maximum(A(P[1] - 9.6) - .35, A(P[2] - 1) - 22), np.minimum(np.hypot(P[1] - 11.6, P[2] + 25) - 1, np.hypot(P[1] - 11.6, P[2] - 31) - 1)) - 0 * P[0]), s), (lx(44, 50, s), (4, 20), (-36, 43)), .33, '#131417')
    hx = lambda P: pol2(P[2], P[1], HEX) - 1.; lados = lambda P: np.maximum(hx(P), 23.5 - A(P[0]))
    def tor(P):
        f = torre(P); f = tira(f, np.maximum(A(P[1] - 59.5 - .06 * (P[2] + 20)) - .25, -(f + .8)) + np.where(P[2] < -6, 0, 9), .15)
        cos = canto(A(P[0]) - 21, A(P[1] - 48) - 8.3, 3); return np.where(P[2] < -20, np.maximum(f, -np.maximum(A(cos) - .22, -(f + .7))), f)
    g['torre'] = (tor, ((-34, 34), (32, 73), (-41, 18)), .5, '#26282c')
    faixa = lambda P: np.minimum(np.maximum(P[1] - 38.6, 34.95 - P[1]), np.maximum(np.maximum(hx(P) - 2.6, 21.5 - A(P[0])), 34.95 - P[1]))
    g['gola'] = (lambda P: np.maximum(np.maximum(np.maximum(torre(P) - 1.5 + .12 * np.maximum(P[1] - 36, 0) * (hx(P) > 2.7), -torre(P)), faixa(P)), -lados(P)), ((-36, 36), (34, 64), (-43, 20)), .36, '#7e8187')
    g['painel01'] = (lambda P: np.maximum(np.maximum(torre(P) - .9, -torre(P)), lados(P) + .06), ((-35, 35), (34, 61), (-40, 5)), .36, '#b9bcc2')
    g['anel_luz'] = (lambda P: np.maximum(np.maximum(np.maximum(torre(P) - .9, -torre(P)), np.maximum(33.07 - P[1], P[1] - 34.9)), -4 - P[2]), ((-35, 35), (32.5, 35.5), (-5, 18)), .3, '#7dffb0')
    g['pinos_costas'] = (lambda P: np.maximum(canto(np.maximum(A(A(P[0]) - 15) - 1.2, A(P[1] - 48) - 3.8), torre(P) - 1.8, .7), -torre(P)), ((-18, 18), (43, 53), (-42, -34)), .3, '#8d9096')
    # braço: cubo no eixo da torre, haste afinada e cubo pequeno no eixo do prato
    e, f = np.array(E1), np.array(E2); C = np.linalg.norm(f - e); d = (f - e) / C
    def braco(P):
        t = (P[1] - e[0]) * d[0] + (P[2] - e[1]) * d[1]; v = (P[1] - e[0]) * d[1] - (P[2] - e[1]) * d[0]; h = canto(canto(A(v) - (6.4 - .055 * t), A(P[0]) - 6.4 + .045 * t, 1.6), np.maximum(-t, t - C), .5)
        return np.minimum(np.minimum(cil(P, 'x', E1, 8, -7, 7, .8), cil(P, 'x', E2, 4.6, -4.6, 4.6, .6)), h)
    g['braco'] = (braco, ((-9, 9), (40, 97), (-20, 12)), .38, '#33363b')
    pr = lambda x, v: pol2(x, v, liso(np.array(PRATO, float), 300, 4))
    def prato(P):
        x, v, o = disco(P); d2 = pr(x, v); tr = canto(np.maximum(d2 + 2.6 + .55 * np.maximum(-o - 4.6, 0) ** 1.5, np.hypot(x / 1.05, v) - 27.5), np.maximum(-o - 11.4, o + 3), 1.6); f = np.minimum(canto(d2, np.maximum(o, -o - 4.8), 1.3), tr)
        f = np.maximum(f, -np.maximum(A(np.hypot(x, v) - 23.6) - .2, -o - .3)); f = np.maximum(f, -canto(canto(A(x - 33) - 4.6, A(v + .6) - 2.4, 1.2), -o - 1.1, .2))
        jan = np.maximum(np.maximum(A(x) - 7.9, -o - 14 + 0 * v), np.maximum(o + 3.6, A(v) - 11.5)); f = np.maximum(f, -jan); or_ = np.maximum(cil(P, 'x', E2, 4.6, -9.5, 9.5, .3), 4.95 - A(P[0])); return np.maximum(np.minimum(f, np.minimum(or_, np.maximum(np.maximum(A(A(P[0]) - 6.6) - 1.65, A(v) - 4.2), np.maximum(o + 3, -o - 9.4)))), o)
    g['prato'] = (prato, ((-42, 42), (60, 121), (-14, 20)), .5, '#26282c')
    g['marca_prato'] = (lambda P: (lambda x, v, o: canto(canto(A(x - 33) - 3, A(v + .6) - .45, .2), A(o + .95) - .13, .05))(*disco(P)), ((29, 37), (88, 93), (4, 14)), .16, '#e08a2a')
    return g
if __name__ == '__main__':
    g = fazer(pecas())
    for n, (s, c) in g.items(): grava(os.path.join(WEB, 'looi'), n, s, os.path.join(STL, 'looi'))
    print({n: (s.num_tri(), [round(v, 1) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')}); print('E2', E2)
