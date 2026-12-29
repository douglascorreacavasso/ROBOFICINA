"""Desenha uma malha numa foto simulada: silhueta, profundidade e qual peça aparece em cada ponto."""
import numpy as np
import p_camera as K
VISTAS = {"frente": (0, 0), "costas": (180, 0), "direita": (-90, 0), "esquerda": (90, 0), "cima": (0, 90), "baixo": (0, -90)}
def _poe(Z, D, p, f, W, H):
    x, y = np.floor(p[:, 0]).astype(int), np.floor(p[:, 1]).astype(int); d = (x >= 0) & (y >= 0) & (x < W) & (y < H); u, z, f = (y * W + x)[d], p[d, 2], f[d]; me = z < Z[u]; u, z, f = u[me], z[me], f[me]; o = np.argsort(-z, kind="stable"); Z[u[o]] = z[o]; D[u[o]] = f[o]
def mancha(tri, W, H):
    """só a silhueta, para comparar rápido; conta com malha fina"""
    return tinta(tri, W, H)[1] >= 0
def tinta(tri, W, H):
    """tri (n,3,3): x, y em pontos da imagem e profundidade (menor = mais perto). Devolve profundidade e índice do triângulo."""
    Z = np.full(W * H, np.inf); D = np.full(W * H, -1); a, b, c = tri[:, 0], tri[:, 1], tri[:, 2]; bb = np.maximum(np.abs(b - a), np.maximum(np.abs(c - a), np.abs(c - b)))[:, :2].max(1); fora = (tri[..., :2].max(1) < 0).any(1) | (tri[..., 0].min(1) > W) | (tri[..., 1].min(1) > H) | ~np.isfinite(tri).all((1, 2)); n = np.where(bb < .7, 0, np.ceil(bb * 1.5).astype(int) + 1)
    q = np.flatnonzero(~fora & (n == 0))   # triângulo menor que um ponto: basta o centro
    if len(q): _poe(Z, D, tri[q].mean(1), q, W, H)
    fora = fora | (n == 0)
    for q in np.flatnonzero(~fora & (n > 24)):
        # triângulo grande: conta de dentro ou fora em cada ponto do retângulo dele
        t = tri[q]; x0, y0 = np.maximum(np.floor(t[:, :2].min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(t[:, :2].max(0)).astype(int), (W, H)); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); de = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
        if abs(de) < 1e-9 or not X.size: continue
        u = ((X - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (Y - t[0, 1])) / de; v = ((t[1, 0] - t[0, 0]) * (Y - t[0, 1]) - (X - t[0, 0]) * (t[1, 1] - t[0, 1])) / de; m = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6)
        if not m.any(): continue
        z = (t[0, 2] + u * (t[1, 2] - t[0, 2]) + v * (t[2, 2] - t[0, 2]))[m]; ix = (Y[m].astype(int)) * W + X[m].astype(int); me = z < Z[ix]; Z[ix[me]] = z[me]; D[ix[me]] = q
    fora = fora | (n > 24)
    for k in np.unique(np.minimum(2 ** np.ceil(np.log2(np.maximum(n, 1))), 4096).astype(int)[~fora]):
        g = np.linspace(0, 1, k + 1); i, j = np.meshgrid(g, g); m = i + j <= 1 + 1e-9; w = np.stack([1 - i[m] - j[m], i[m], j[m]], 1); sel = np.flatnonzero(~fora & (np.minimum(2 ** np.ceil(np.log2(np.maximum(n, 1))), 4096) == k)); bl = max(1, 3_000_000 // len(w))
        for s in range(0, len(sel), bl):
            q = sel[s:s + bl]; _poe(Z, D, np.einsum("kc,ncd->nkd", w, tri[q]).reshape(-1, 3), np.repeat(q, len(w)), W, H)
    return Z.reshape(H, W), D.reshape(H, W)
def eixos(vista, P): gy, gx = VISTAS[vista] if isinstance(vista, str) else vista; return P @ K.giro(gy, gx).T
