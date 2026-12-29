"""Sólidos por colunas (dexel) em numpy: o que ocupa o mesmo lugar, quanto entra um no outro e quem é eixo de quem."""
import numpy as np
def colunas(T, h, o, n):
    """T = triângulos (m,3,3); grade em x,y com passo h, origem o e tamanho n -> (coluna, z, sentido) de cada travessia"""
    a, b, c = T[:, 0], T[:, 1], T[:, 2]; ar = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); k = np.abs(ar) > 1e-9; a, b, c, ar = a[k], b[k], c[k], ar[k]
    if not len(a): return np.zeros(0, int), np.zeros(0), np.zeros(0, int)
    lo = np.ceil((np.minimum(np.minimum(a, b), c)[:, :2] - o) / h).astype(int); hi = np.floor((np.maximum(np.maximum(a, b), c)[:, :2] - o) / h).astype(int); lo = np.maximum(lo, 0); hi = np.minimum(hi, np.array(n) - 1)
    d = np.maximum(hi - lo + 1, 0); q = d[:, 0] * d[:, 1]; C, Z, S = [], [], []; fim = np.cumsum(q); ini = 0
    while ini < len(q):
        j = max(ini + 1, int(np.searchsorted(fim, (fim[ini - 1] if ini else 0) + 3_000_000))); t = np.repeat(np.arange(ini, j), q[ini:j])
        if len(t):
            r = np.arange(len(t)) - np.repeat(np.r_[0, np.cumsum(q[ini:j])[:-1]], q[ini:j]); ix, iy = lo[t, 0] + r // d[t, 1], lo[t, 1] + r % d[t, 1]; x, y = o[0] + ix * h, o[1] + iy * h
            u = ((b[t, 0] - a[t, 0]) * (y - a[t, 1]) - (b[t, 1] - a[t, 1]) * (x - a[t, 0])) / ar[t]; v = ((c[t, 0] - b[t, 0]) * (y - b[t, 1]) - (c[t, 1] - b[t, 1]) * (x - b[t, 0])) / ar[t]; w = 1 - u - v; m = (u >= 0) & (v >= 0) & (w > 0); t = t[m]
            C.append(ix[m] * n[1] + iy[m]); Z.append(v[m] * a[t, 2] + w[m] * b[t, 2] + u[m] * c[t, 2]); S.append(np.where(ar[t] < 0, 1, -1))
        ini = j
    return (np.concatenate(C), np.concatenate(Z), np.concatenate(S)) if C else (np.zeros(0, int), np.zeros(0), np.zeros(0, int))
class Tri:
    """triângulos com as caixas já calculadas"""
    def __init__(s, T): s.T = T; s.mn = np.minimum(np.minimum(T[:, 0], T[:, 1]), T[:, 2]); s.mx = np.maximum(np.maximum(T[:, 0], T[:, 1]), T[:, 2]); s.lo, s.hi = s.mn.min(0), s.mx.max(0)
def comum(A, B, h=.4):
    """parte ocupada pelos dois: volume (mm³), grossura (mm, a menor das três direções) e centro"""
    lo = np.maximum(A.lo, B.lo); hi = np.minimum(A.hi, B.hi)
    if (hi - lo <= 0).any(): return None
    h = max(h, float((np.prod(hi - lo) / 4e6) ** (1 / 3))); h = min(h, max(float((hi - lo).min()) / 3, .05), ) if (hi - lo).min() < 3 * h else h
    o = lo[:2] + h * np.array([.4371, .5619]); n = (int((hi[0] - o[0]) // h) + 1, int((hi[1] - o[1]) // h) + 1)
    if min(n) < 1: return None
    E = []
    for i, q in enumerate((A, B)):
        k = (q.mx[:, 0] >= lo[0]) & (q.mx[:, 1] >= lo[1]) & (q.mn[:, 0] <= hi[0]) & (q.mn[:, 1] <= hi[1]); c, z, s = colunas(q.T[k], h, o, n); E.append((c, z, s, np.full(len(c), i)))
    c, z, s, q = (np.concatenate(x) for x in zip(*E))
    if not len(c): return None
    r = np.lexsort((z, c)); c, z, s, q = c[r], z[r], s[r], q[r]; nova = np.r_[True, c[1:] != c[:-1]]; ini = np.maximum.accumulate(np.where(nova, np.arange(len(c)), 0))
    def soma(v): t = np.cumsum(v); return t - (t[ini] - v[ini])
    # o comum nunca passa das caixas das duas: coluna de malha aberta é cortada ali
    a, b = soma(np.where(q == 0, s, 0)), soma(np.where(q == 1, s, 0)); d = np.r_[z[1:] - z[:-1], 0]; f = np.minimum(z + d, hi[2]); z = np.maximum(z, lo[2]); d = f - z; m = (a > 0) & (b > 0) & np.r_[~nova[1:], False] & (d > 1e-6)
    if not m.any(): return None
    c, z, d = c[m], z[m], d[m]; vol = float(d.sum() * h * h); x, y = o[0] + c // n[1] * h, o[1] + c % n[1] * h; ce = np.array([(x * d).sum(), (y * d).sum(), ((z + d / 2) * d).sum()]) / d.sum()
    # grossura: quantas vezes dá para descascar a região comum
    nz = int((z + d).max() // h) - int(z.min() // h) + 2; z0 = z.min(); 
    if n[0] * n[1] * nz > 3e7: return vol, float(np.median(d)), ce
    G = np.zeros((n[0] + 2, n[1] + 2, nz + 3), np.int32); i, j = c // n[1] + 1, c % n[1] + 1; k0 = np.ceil((z - z0) / h).astype(int); k1 = np.floor((z + d - z0) / h).astype(int); np.add.at(G, (i, j, k0 + 1), 1); np.add.at(G, (i, j, np.maximum(k1, k0 - 1) + 2), -1); V = np.cumsum(G, 2) > 0
    e = 0
    while V.any() and e < 60: V[1:-1, 1:-1, 1:-1] = V[1:-1, 1:-1, 1:-1] & V[:-2, 1:-1, 1:-1] & V[2:, 1:-1, 1:-1] & V[1:-1, :-2, 1:-1] & V[1:-1, 2:, 1:-1] & V[1:-1, 1:-1, :-2] & V[1:-1, 1:-1, 2:]; V[[0, -1]] = False; V[:, [0, -1]] = False; V[:, :, [0, -1]] = False; e += 1
    return vol, float(min((2 * e - 1) * h if e else min(h, float(d.max())) / 2, d.max())), ce
def pontos(T, p=.8, teto=150000):
    """pontos espalhados na superfície, no máximo p mm um do outro"""
    L = np.max(np.linalg.norm(T - np.roll(T, 1, 1), axis=2), 1); ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; p = max(p, float((ar.sum() / teto) ** .5)); n = np.clip(np.ceil(L / p).astype(int), 1, 400); R = [T.reshape(-1, 3)]
    for k in np.unique(n):
        if k == 1: R.append(T[n == 1].mean(1)); continue
        i, j = np.meshgrid(np.arange(k + 1), np.arange(k + 1), indexing="ij"); m = i + j <= k; u, v = i[m] / k, j[m] / k; t = T[n == k]
        for q in range(0, len(t), 4000): s = t[q:q + 4000]; R.append((s[:, None, 0] * (1 - u - v)[None, :, None] + s[:, None, 1] * u[None, :, None] + s[:, None, 2] * v[None, :, None]).reshape(-1, 3))
    return np.concatenate(R)
def recorta(A, lo, hi):
    """só os pontos dentro da caixa, um eixo de cada vez: descarta cedo quem está longe"""
    for k in np.argsort(hi - lo): A = A[(A[:, k] >= lo[k]) & (A[:, k] <= hi[k])]
    return A
def perto(A, B, d, ca=None, cb=None):
    """algum ponto de A fica a d mm ou menos de B? ca e cb são as caixas, se já forem conhecidas"""
    ca, cb = ca or (A.min(0), A.max(0)), cb or (B.min(0), B.max(0)); lo, hi = np.maximum(ca[0], cb[0]) - d, np.minimum(ca[1], cb[1]) + d
    if (hi < lo).any(): return False
    A, B = recorta(A, lo, hi), recorta(B, lo, hi)
    if not len(A) or not len(B): return False
    ch = lambda q: (q[:, 0] * 4_000_003 + q[:, 1]) * 4_000_003 + q[:, 2]; ka, kb = np.floor((A - lo) / d).astype(np.int64), np.floor((B - lo) / d).astype(np.int64); o = np.argsort(ch(kb)); B, cb = B[o], ch(kb)[o]
    for i in range(-1, 2):
        for j in range(-1, 2):
            for k in range(-1, 2):
                c = ch(ka + [i, j, k]); e, f = np.searchsorted(cb, c), np.searchsorted(cb, c, "right"); m = f > e
                if not m.any(): continue
                q = np.repeat(np.flatnonzero(m), np.minimum(f - e, 40)[m]); r = np.arange(len(q)) - np.repeat(np.r_[0, np.cumsum(np.minimum(f - e, 40)[m])[:-1]], np.minimum(f - e, 40)[m])
                if (((A[q] - B[e[q] + r]) ** 2).sum(1) <= d * d).any(): return True
    return False
def girar(T, p, e, g):
    e = np.asarray(e, float); e = e / np.linalg.norm(e); a = np.radians(g); q = T - p; return p + q * np.cos(a) + np.cross(e, q) * np.sin(a) + (q @ e)[..., None] * e * (1 - np.cos(a))
def _faixas(P, p, e, passo, lim):
    e = np.asarray(e, float); e = e / np.linalg.norm(e); q = P - p; s = q @ e; w = q - s[:, None] * e; u = np.cross(e, [1, 0, 0] if abs(e[0]) < .9 else [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(e, u); x, y = w @ u, w @ v; r = np.hypot(x, y); m = r < lim; return np.floor(s[m] / passo).astype(int), r[m], ((np.arctan2(y, x)[m] + np.pi) / (2 * np.pi) * 24).astype(int) % 24
def mancal(PA, PB, p, e, folga=1.2, passo=.5, lim=60):
    """um gira no outro? procura faixas do eixo em que uma peça é o pino e a outra dá a volta nela. Devolve (quem é o pino, folga no raio, comprimento, raio)"""
    fa, fb = _faixas(PA, p, e, passo, lim), _faixas(PB, p, e, passo, lim)
    if not len(fa[0]) or not len(fb[0]): return None
    s0 = min(fa[0].min(), fb[0].min()); n = max(fa[0].max(), fb[0].max()) - s0 + 1; mel = None
    for quem, (P, F) in enumerate(((fa, fb), (fb, fa))):
        i, r, t = P; i = i - s0; j, R, T2 = F; j = j - s0
        # degraus: o pino pode ter mais de um diâmetro na mesma faixa; usa cada volta completa do furo
        H = np.full((n, 24), np.inf); np.minimum.at(H, (j, T2), R); fur = H.min(1); 
        G = np.full((n, 24), -1.); m = r < fur[i] + .15; np.maximum.at(G, (i[m], t[m]), r[m]); pin = G.max(1); ok = np.isfinite(fur) & (pin > .4) & ((G > pin[:, None] - .35).sum(1) >= 17) & ((H < fur[:, None] + .35).sum(1) >= 15); g = fur - pin; ok &= (g <= folga) & (g > -.16)
        if ok.any():
            v = (int(quem), float(np.median(g[ok])), float(ok.sum() * passo), float(np.median(pin[ok])))
            if mel is None or v[2] > mel[2]: mel = v
    return mel
