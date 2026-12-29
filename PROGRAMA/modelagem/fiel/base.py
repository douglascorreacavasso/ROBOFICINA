"""Réplicas pelas fotos oficiais: formas por perfil (frente + lado), gravação e conferência com o motor AFERIDOR do MOTRIZ."""
import os, sys
import numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(AQ, '..', 'aranhas'), os.environ.get('MOTRIZ_SRC', os.path.join(AQ, '..', '..', 'nucleo', 'motores'))]
from comum import *
WEB = os.path.join(AQ, '..', '..', 'web', 'modelos'); STL = os.path.join(AQ, '..', '..', 'SAIDA', 'STL_impressao')
A = np.abs


def suave(y, ys, vs):
    """interpola os pontos medidos com curva lisa e sem ondular"""
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(ys, vs)(np.clip(y, ys[0], ys[-1]))


def perfil(P, t, eixo=1):
    """corpo liso: em cada altura (y, meia largura, z de trás, z da frente, forma[, centro x]). eixo=2 usa z como altura."""
    t = np.array(sorted(t), float); y = P[1]; a = np.maximum(suave(y, t[:, 0], t[:, 1]), .05); z0, z1 = suave(y, t[:, 0], t[:, 2]), suave(y, t[:, 0], t[:, 3]); b = np.maximum((z1 - z0) / 2, .05); n = suave(y, t[:, 0], t[:, 4]); cx = suave(y, t[:, 0], t[:, 5]) if t.shape[1] > 5 else 0
    u, v = A(P[0] - cx) / a, A(P[2] - (z0 + z1) / 2) / b; r = (u ** n + v ** n) ** (1 / n); d = (r - 1) * np.minimum(a, b)
    return np.maximum(d, np.maximum(y - t[-1, 0], t[0, 0] - y))


def toro(P, eixo, c, R, r, achata=1.):
    i = 'xyz'.index(eixo); j, k = [x for x in range(3) if x != i]; Q = [P[q] - c[q] for q in range(3)]; return (np.hypot(np.hypot(Q[j], Q[k]) - R, Q[i] / achata) - r) * min(1, achata)


def extruda(d2, h, e, q=.6):
    """d2 = distância no plano; h = coordenada na direção da espessura; e = (de, até)"""
    return canto(d2, A(h - (e[0] + e[1]) / 2) - (e[1] - e[0]) / 2, q)


def mascara(arq, lado=600):
    from PIL import Image
    im = Image.open(arq).convert('RGBA'); a = np.asarray(im.resize((lado, round(lado * im.height / im.width))))
    return a


def conferir(nome, pecas, vistas, saida='/tmp/fx'):
    """pecas {nome: (sólido, cor)}; vistas [(arquivo da foto, função da máscara, vista)] -> relatório do AFERIDOR"""
    import aferidor, base64
    P = [];
    for n, (s, c) in pecas.items():
        me = s.to_mesh(); P.append({'nome': n, 'vertices': np.asarray(me.vert_properties)[:, :3].tolist(), 'faces': np.asarray(me.tri_verts).astype(int).tolist(), 'cor': c})
    for foto, fm, vista in vistas:
        a = mascara(foto); S = fm(a); r = aferidor.calcular({'silhueta': (S * 255).astype(int).tolist(), 'pecas': P, 'vista': vista, 'com_imagem': True}, {}); open(f'{saida}/af_{nome}_{vista}.png', 'wb').write(base64.b64decode(r['comparacao_png']))
        print(f"{nome} {vista}: coincide {r['coincidencia_pct']}%  desvio médio {r['desvio_medio_mm']} mm, máximo {r['desvio_maximo_mm']} mm")
        for q in r['erros'][:7]: print('   ', q['onde'], '|', q['problema'], q['desvio_mm'], 'mm em', q['ponto_foto'], q['trecho_pct'], '%')


_g2 = {}
def liso(p, n=240, s=1.2):
    from scipy.interpolate import splprep, splev
    t, _ = splprep(np.r_[p, p[:1]].T, s=s, per=1); return np.stack(splev(np.linspace(0, 1, n, endpoint=False), t), 1)


def pol2(U, V, p, h=.3, chave=None):
    """distância ao polígono (com sinal) lida de uma tabela: muito mais rápida que ponto a ponto"""
    from scipy.ndimage import map_coordinates
    p = np.asarray(p, float); k = p.tobytes()
    if k not in _g2: lo, hi = p.min(0) - 14, p.max(0) + 14; x, y = np.arange(lo[0], hi[0], h), np.arange(lo[1], hi[1], h); _g2[k] = lo, pol(*np.meshgrid(x, y, indexing='ij'), p), (len(x), len(y))
    lo, D, n = _g2[k]; u, v = np.broadcast_arrays((U - lo[0]) / h, (V - lo[1]) / h); r = map_coordinates(D, [u, v], order=1, mode='nearest'); return r + h * np.hypot(u - np.clip(u, 0, n[0] - 1), v - np.clip(v, 0, n[1] - 1))


def _um(a):
    f, lim, h, tol = _FAZ[a]; me = malha(f, lim, h, tol).to_mesh(); return a, np.asarray(me.vert_properties)[:, :3].copy(), np.asarray(me.tri_verts).copy()


def fazer(pecas, so=None):
    """{nome: (função, limites, passo, cor[, tolerância])} -> {nome: (sólido, cor)}, em paralelo"""
    global _FAZ
    import multiprocessing as mp
    _FAZ = {n: (*p[:3], p[4] if len(p) > 4 else .03) for n, p in pecas.items() if not so or n in so}
    with mp.get_context('fork').Pool(min(8, os.cpu_count())) as po: r = po.map(_um, list(_FAZ), chunksize=1)
    return {n: (m3.Manifold(m3.Mesh(v.astype('f4'), f.astype('u4'))), pecas[n][3]) for n, v, f in r}


def limpa(S, sombra=None):
    """maior mancha, sem buraco"""
    from scipy import ndimage as N
    l, n = N.label(N.binary_opening(S, iterations=2)); k = np.bincount(l.ravel())[1:].argmax() + 1; return N.binary_fill_holes(l == k)
