# -*- coding: utf-8 -*-
"""ver_stl.py — lê um STL (binário ou texto) e desenha vistas ortográficas/isométricas em PNG (sem programa 3D). Claude, 30/11/2026.
Uso: python ver_stl.py arquivo.stl saida_pasta [--up z|y] [--cor-por-peca]"""
import math, os, re, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


def ler_stl(caminho):
    b = open(caminho, 'rb').read()
    if len(b) >= 84 and 84 + 50 * struct.unpack('<I', b[80:84])[0] == len(b):
        a = np.frombuffer(b[84:], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))
        return a['v'].astype(np.float64)
    vs = re.findall(r'vertex\s+(\S+)\s+(\S+)\s+(\S+)', b.decode('latin1'))
    return np.array(vs, float).reshape(-1, 3, 3)


def pecas(tri):
    r = np.round(tri.reshape(-1, 3), 3)
    u, inv = np.unique(r, axis=0, return_inverse=True)
    f = inv.reshape(-1, 3)
    g = coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(u), len(u)))
    nc, lab = connected_components(g, directed=False)
    return nc, lab[f[:, 0]]


def desenhar(tri, rot, saida, W=700, H=700, cores=None, luz=(0.4, 0.5, 0.8)):
    """rot = matriz 3x3 que leva o modelo ao referencial da câmera (x direita, y para cima, z para a câmera)."""
    v = tri @ rot.T
    mn, mx = v.reshape(-1, 3).min(0), v.reshape(-1, 3).max(0)
    esc = 0.86 * min(W / max(mx[0] - mn[0], 1e-6), H / max(mx[1] - mn[1], 1e-6))
    cx, cy = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2
    n = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    L = np.array(luz) / np.linalg.norm(luz)
    ilum = np.clip(np.abs(n @ L), 0, 1) * 0.75 + 0.25
    prof = v[:, :, 2].mean(1)
    ordem = np.argsort(prof)               # do mais longe para o mais perto
    im = Image.new('RGB', (W, H), (245, 246, 248)); d = ImageDraw.Draw(im)
    for i in ordem:
        if n[i, 2] < -0.0 and False:
            continue
        pts = [((p[0] - cx) * esc + W / 2, H / 2 - (p[1] - cy) * esc) for p in v[i]]
        base = cores[i] if cores is not None else (150, 160, 175)
        k = ilum[i]
        d.polygon(pts, fill=tuple(int(c * k) for c in base))
    im.save(saida)
    return esc


def vistas(tri, pasta, up='z', prefixo='', por_peca=None):
    os.makedirs(pasta, exist_ok=True)
    # normaliza: z para cima
    t = tri.copy()
    if up == 'y':
        t = t[:, :, [0, 2, 1]] * np.array([1, 1, -1])
    rx = lambda a: np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    ry = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    rz = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
    # câmera olhando de -y (frente se a frente do modelo é -y): x direita, z cima, y para longe
    base = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])      # (x, z, -y)
    cores = None
    if por_peca is not None:
        pal = [(200, 120, 120), (110, 150, 210), (120, 190, 130), (210, 190, 100), (170, 130, 200)]
        cores = [pal[int(p) % len(pal)] for p in por_peca]
    out = {}
    for nome, R in {'frente': base, 'tras': base @ rz(math.pi), 'esquerda': base @ rz(-math.pi / 2), 'direita': base @ rz(math.pi / 2),
                    'tres4': rx(-0.35) @ base @ rz(-0.6), 'tres4_tras': rx(-0.35) @ base @ rz(-0.6 + math.pi)}.items():
        out[nome] = os.path.join(pasta, f'{prefixo}{nome}.png'); desenhar(t, R, out[nome], cores=cores)
    cima = np.array([[1, 0, 0], [0, -1, 0], [0, 0, -1]])          # olhando de cima
    out['cima'] = os.path.join(pasta, f'{prefixo}cima.png'); desenhar(t, cima, out['cima'], cores=cores)
    return out


if __name__ == '__main__':
    tri = ler_stl(sys.argv[1]); pasta = sys.argv[2]
    up = sys.argv[sys.argv.index('--up') + 1] if '--up' in sys.argv else 'z'
    nc, lab = pecas(tri)
    print(len(tri), 'triângulos,', nc, 'peça(s) ligada(s)')
    print(vistas(tri, pasta, up, por_peca=lab if '--cor-por-peca' in sys.argv else None))
