# -*- coding: utf-8 -*-
"""comparar_com_real.py — mede o quanto a réplica se parece com um MODELO 3D REAL (STL de impressora achado online). Claude, 30/11/2026.
Põe os dois no mesmo referencial (mm, y para cima, frente = +z, centro da cabeça em x = 0 e z = 0, pés em y = 0), escala o real por um
fator único e compara as SILHUETAS nas 3 vistas (frente, lado, cima) por IoU (interseção ÷ união), mais as caixas e as fatias.
Uso: python comparar_com_real.py <emo|...> [--escala 2.3] [--saida pasta]
"""
import json
import os
import sys
import glob
import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
PROG = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, AQUI)
from ver_stl import ler_stl  # noqa: E402

PX = 6.0   # pixels por mm


def tri_real_emo(caminho, esc):
    t = ler_stl(caminho)                                          # x, y (profundidade, frente = -y), z (cima)
    X = (t[:, :, 0] - 15.5) * esc
    Y = t[:, :, 2] * esc
    Z = -(t[:, :, 1] + 3.2) * esc
    return np.stack([X, Y, Z], axis=2)


def tri_replica(pasta, excluir=('montado', 'skate')):
    todos = []
    for f in sorted(glob.glob(os.path.join(pasta, '*.stl'))):
        if any(k in os.path.basename(f) for k in excluir):
            continue
        todos.append(ler_stl(f))
    # peças que não se imprimem (vidro do rosto) só existem como malha da tela: entram na comparação também
    import base64
    pv = os.path.join(PROG, 'web', 'modelos', os.path.basename(pasta), 'vidro_frontal.visor.json')
    if os.path.exists(pv):
        d = json.load(open(pv, encoding='utf-8'))
        pos = np.frombuffer(base64.b64decode(d['posicoes']), np.float32).reshape(-1, 3).astype(np.float64)
        idx = np.frombuffer(base64.b64decode(d['indices']), np.uint32 if len(base64.b64decode(d['indices'])) == d['n_triangulos'] * 12 else np.uint16).reshape(-1, 3)
        todos.append(pos[idx])
    return np.concatenate(todos, axis=0)


def mascara(tri, eixos, caixa, w=1200, h=1200):
    """eixos = (i, j): colunas de tri usadas como (horizontal, vertical); vertical cresce para cima."""
    (x0, x1), (y0, y1) = caixa
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)
    sx, sy = w / (x1 - x0), h / (y1 - y0)
    for t in tri:
        pts = [((p[eixos[0]] - x0) * sx, h - (p[eixos[1]] - y0) * sy) for p in t]
        d.polygon(pts, fill=255)
    return np.array(im) > 0


def iou(a, b):
    u = (a | b).sum()
    return float((a & b).sum() / u) if u else 0.0


def comparar(real, rep, saida=None):
    v = np.concatenate([real.reshape(-1, 3), rep.reshape(-1, 3)])
    mn, mx = v.min(0) - 4, v.max(0) + 4
    res = {}
    for nome, ei in (('frente', (0, 1)), ('lado', (2, 1)), ('cima', (0, 2))):
        cx = ((mn[ei[0]], mx[ei[0]]), (mn[ei[1]], mx[ei[1]]))
        a, b = mascara(real, ei, cx), mascara(rep, ei, cx)
        res[nome] = round(100 * iou(a, b), 1)
        if saida:
            os.makedirs(saida, exist_ok=True)
            im = np.zeros(a.shape + (3,), np.uint8)
            im[a & b] = (120, 120, 120); im[a & ~b] = (230, 80, 80); im[~a & b] = (70, 120, 230); im[~(a | b)] = (250, 250, 250)
            Image.fromarray(im).resize((600, 600)).save(os.path.join(saida, f'sobreposicao_{nome}.png'))
    res['media'] = round(sum(res.values()) / 3, 1)
    rb, pb = real.reshape(-1, 3), rep.reshape(-1, 3)
    res['caixa_real_mm'] = [round(x, 1) for x in (rb.max(0) - rb.min(0))]
    res['caixa_replica_mm'] = [round(x, 1) for x in (pb.max(0) - pb.min(0))]
    return res


if __name__ == '__main__':
    robo = sys.argv[1] if len(sys.argv) > 1 else 'emo'
    esc = float(sys.argv[sys.argv.index('--escala') + 1]) if '--escala' in sys.argv else 2.3
    saida = sys.argv[sys.argv.index('--saida') + 1] if '--saida' in sys.argv else None
    real = tri_real_emo(os.path.join(os.path.dirname(PROG), 'REFERENCIAS', 'modelos_reais', 'emo', 'EMO_doug_20nov_baixado_online.stl'), esc)
    rep = tri_replica(os.path.join(PROG, 'SAIDA', 'STL_impressao', 'emo'))
    # alinha a réplica: pés em y = 0 (já) e centro da cabeça em x = 0, z = 0 (já, pela ficha)
    r = comparar(real, rep, saida)
    print(json.dumps(r, ensure_ascii=False))
