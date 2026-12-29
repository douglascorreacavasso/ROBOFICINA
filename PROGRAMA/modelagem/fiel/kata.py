"""SwitchBot KATA pelas fotos oficiais de frente, lado e costas (3000 px). Altura estimada em 222 mm: a loja não publica a medida no texto da página."""
import sys, json
from base import *
PELO = 3.4
T = [(23, 22, -30, 30, 2.1), (27.4, 43, -48, 47, 2.1), (39.7, 62.5, -68, 63, 2.1), (52, 72, -76, 73, 2.1), (64, 75.5, -77.5, 76, 2.1), (80.7, 75, -76.5, 76, 2.1), (101, 72, -72.5, 72.5, 2.15), (121.7, 67, -67.5, 64, 2.2), (146, 62.5, -62, 57.6, 2.3), (171, 60, -57.6, 54.5, 2.4), (191, 58, -49, 46, 2.5), (203, 52, -37, 30, 2.5), (211, 41, -26, 14, 2.4), (216, 22, -17, 3, 2.2)]
def corpo(P):
    f = perfil(P, T); Q = [A(P[0]), P[1], P[2]]; return une(f, capsula(Q, (39, 186, -4), (43.5, 208, -8.5), 19, 13), 16)
def braco(P): return capsula(P, (50, 122, 3), (98.5, 94.5, 16), 21, 16)      # direito
def masc(P): v = (P[1] - 167) / 29.3; a = 45.6 * (1 - .09 * np.clip(v, -1, 1) - .04); return ((A(P[0] / a) ** 2.5 + A(v) ** 2.5) ** .4 - 1) * 28
OL = (25.8, 171.6); NZ = (0, 166.4); BT = [(0, 66.8, 14.3, 11), (0, 37.9, 13.2, 10)]
def r2(P, c): return np.hypot(P[0] - c[0], P[1] - c[1])
def disco(P, c, R, a, b, q=.5): f = corpo(P); return np.where(P[2] > 0, canto(r2(P, c) - R, np.maximum(f - b, a - f), q), 9.)
def roda(P): q = np.hypot(P[1] - 21, P[2] - 35.7); g = np.arctan2(P[1] - 21, P[2] - 35.7); return canto(q - 21 + .7 * (np.sin(g * 26 + np.sign(P[0] - 44) * 1.2) > .3), A(P[0] - 44) - 7.5, 1.5)
def casa(P):
    d = np.minimum(np.hypot(P[1] - 21.5, P[2] - 35.7) - 25, pol2(P[2], P[1], [(66, 13), (66, 31), (62, 35), (40, 44), (24, 40), (24, 13)]) - 1.5)
    f = canto(d, A(P[0] - 45.6) - 15, 3.2); f = np.maximum(f, -canto(np.hypot(P[1] - 21, P[2] - 35.7) - 22.4, A(P[0] - 44) - 9.3, .5)); return np.maximum(f, 11.5 - P[1] - 6.5 * (A(P[0] - 45.6) > 9.3) * (np.hypot(P[1] - 21.5, P[2] - 35.7) < 25))
def base_(P):
    pan = np.maximum(canto(np.hypot(P[0] / 1.02, P[2] + 6) - 55, A(P[1] - 20) - 7.5, 5), -99); t = np.clip((-P[2] - 40) / 42.5, 0, 1); top = 41 - 8 * t - 13 * t ** 3; rab = canto(np.maximum(A(P[0]) - (31 - 11 * t ** 1.3), A(P[2] + 58) - 25), A(P[1] - (top + 12) / 2) - (top - 12) / 2, 5)
    return une(une(pan, rab, 7), casa([A(P[0]), P[1], P[2]]), 2.5)
def pecas():
    g = {}; cx = ((-78, 78), (20, 222), (-80, 78)); S = lambda f, s: (lambda P: f([P[0] * s, P[1], P[2]])); lx = lambda a, b, s: (a, b) if s > 0 else (-b, -a)
    fur = lambda P: np.maximum(corpo(P) + PELO, -np.minimum(np.minimum(r2([A(P[0]), P[1]], OL) - 9.5, r2(P, NZ) - 5), 99) * (P[2] > 0) - 99 * (P[2] <= 0))
    g['corpo'] = (lambda P: np.maximum(corpo(P) + PELO, np.where(P[2] > 0, -masc(P), -9)), cx, 1.5, '#f4f2ee', .12); g['mascara'] = (lambda P: np.maximum(np.maximum(corpo(P) + PELO, masc(P)), 12 - P[2]), ((-52, 52), (130, 204), (8, 62)), 1.2, '#a3968c', .08)
    for i, (x, y, R, r) in enumerate(BT, 1): g[f'aro_{i}'] = (lambda P, k=(x, y, R, r): np.maximum(disco(P, k[:2], k[2], -6, 1.6, 1.4), -disco(P, k[:2], k[3], -1.5, 9)), ((-17, 17), (y - 17, y + 17), (30, 82)), .5, '#a59e99'); g[f'lente_{i}'] = (lambda P, k=(x, y, R, r): disco(P, k[:2], k[3] - .1, -5, .1), ((-17, 17), (y - 17, y + 17), (30, 82)), .5, '#141312')
    g['nariz'] = (lambda P: np.minimum(np.maximum(disco(P, NZ, 5.9, -4, 3, 2), -disco(P, NZ, 3.2, 1.8, 9, .3)), disco(P, NZ, 2, 0, 2.4)), ((-8, 8), (158, 175), (40, 62)), .35, '#1c1917')
    for L, s in (('d', 1), ('e', -1)):
        g['braco_' + L] = (S(lambda P: braco(P) + PELO, s), (lx(24, 118, s), (72, 148), (-24, 38)), 1.4, '#f4f2ee', .1)
        g['olho_aro_' + L] = (S(lambda P: np.maximum(disco(P, OL, 11.9, -5, 1.8, 1.5), -disco(P, OL, 9.2, -.8, 9, .4)), s), (lx(12, 40, s), (157, 186), (25, 62)), .4, '#c9c0b8'); g['roda_' + L] = (S(roda, s), (lx(35, 53, s), (0, 43), (13, 58)), .55, '#4b4744')
    g['base'] = (base_, ((-62, 62), (6, 46), (-85, 70)), .8, '#99918c'); g['rodinha'] = (lambda P: np.minimum(cil(P, 'x', (8, -62), 8, -3.5, 3.5, 1), canto(np.maximum(A(P[0]) - 6, A(P[2] + 58) - 7), A(P[1] - 13) - 3, 1)), ((-8, 8), (0, 18), (-72, -48)), .5, '#4b4744')
    g['contato'] = (lambda P: canto(np.hypot(P[0] / 1.9, P[2] + 58) - 5.5, A(P[1] - 38.6) - 1.4, .5), ((-12, 12), (36, 41), (-65, -51)), .4, '#17181a'); return g
if __name__ == '__main__':
    p = pecas(); g = fazer(p)
    if 'grava' in sys.argv:
        for n, (s, c) in g.items(): grava(os.path.join(WEB, 'kata'), n, s, os.path.join(STL, 'kata'))
    print({n: (s.num_tri(), [round(v) for v in s.bounding_box()]) for n, (s, c) in g.items() if not n.endswith('_e')})
    e = 1e-2
    for c in (OL,):
        z = np.linspace(20, 70, 5001); f = corpo([np.full(5001, c[0]), np.full(5001, c[1]), z]); zz = z[np.argmin(A(f))]; n = [corpo([np.array([[c[0] + e * (i == 0)]]), np.array([[c[1] + e * (i == 1)]]), np.array([[zz + e * (i == 2)]])])[0, 0] - corpo([np.array([[c[0]]]), np.array([[c[1]]]), np.array([[zz]])])[0, 0] for i in range(3)]; n = np.array(n) / np.linalg.norm(n); print('olho', c, round(float(zz), 2), n.round(4).tolist())
    if "so" in sys.argv: sys.exit()
    # para conferir, usa o contorno com o pelo
    q = {n: v for n, v in p.items() if n not in ('corpo', 'mascara', 'braco_d', 'braco_e')}; pele = fazer({'corpo': (corpo, ((-78, 78), (20, 226), (-80, 78)), 2, '#f4f2ee', .1), 'braco_d': (braco, ((24, 120), (70, 150), (-26, 40)), 2, '#f4f2ee', .1), 'braco_e': (lambda P: braco([-P[0], P[1], P[2]]), ((-120, -24), (70, 150), (-26, 40)), 2, '#f4f2ee', .1)}); al = lambda a: a[..., :3].min(-1) < 226
    conferir('kata', {**{n: g[n] for n in q}, **pele}, [('/home/user/w/ref2/kata/%03d.%s' % (i, x), lambda a: limpa(a[..., :3].astype(int).min(-1) < 205), v) for i, x, v in ((8, 'jpeg', 'direita'), (7, 'jpeg', 'costas'))])
