"""Malha 3D em numpy puro: campo de distância vira malha sempre fechada (tetraedros marchantes), medidas, corte e STL."""
import base64, struct
import numpy as np
CUBO = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]])
TETS = np.array([[0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7], [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]])
def de_campo(F, minimo, passo):
    """F < 0 é dentro. Cada aresta cortada vira um vértice só, então a malha nunca sai com fresta."""
    F = np.pad(np.asarray(F, float), 1, constant_values=abs(passo) * 10); F = np.where(np.abs(F) < passo * 1e-6, passo * 1e-6, F); nx, ny, nz = F.shape; idx = lambda c: (c[..., 0] * ny + c[..., 1]) * nz + c[..., 2]; f = F.ravel(); D = F < 0
    viva = np.zeros((nx - 1, ny - 1, nz - 1), int)
    for a, b, c in CUBO: viva += D[a:nx - 1 + a, b:ny - 1 + b, c:nz - 1 + c]
    cel = np.argwhere((viva > 0) & (viva < 8))
    if not len(cel): return np.zeros((0, 3)), np.zeros((0, 3), int)
    T = idx(cel[:, None, :] + CUBO[None])[:, TETS].reshape(-1, 4); dn = f[T] < 0; n = dn.sum(1); tr = []
    o = np.argsort(~dn, axis=1, kind="stable"); S = np.take_along_axis(T, o, 1)
    a = S[n == 1]; tr.append(np.stack([a[:, [0, 1]], a[:, [0, 2]], a[:, [0, 3]]], 1)); a = S[n == 3]; tr.append(np.stack([a[:, [3, 0]], a[:, [3, 1]], a[:, [3, 2]]], 1)); a = S[n == 2]; q = [a[:, [0, 2]], a[:, [0, 3]], a[:, [1, 3]], a[:, [1, 2]]]; tr += [np.stack([q[0], q[1], q[2]], 1), np.stack([q[0], q[2], q[3]], 1)]
    E = np.sort(np.concatenate(tr), axis=2); N = nx * ny * nz; u, inv = np.unique(E[..., 0].astype(np.int64) * N + E[..., 1], return_inverse=True); faces = inv.reshape(-1, 3); a, b = u // N, u % N; t = f[a] / (f[a] - f[b]); co = lambda i: np.stack([i // (ny * nz), i // nz % ny, i % nz], 1).astype(float); V = co(a) + (co(b) - co(a)) * t[:, None]
    # lado de fora: a normal aponta para onde o campo cresce
    c = V[faces]; nrm = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); m = c.mean(1); g = np.stack(np.gradient(F), -1); i = np.minimum(np.round(m).astype(int), np.array(F.shape) - 1); s = (nrm * g[i[:, 0], i[:, 1], i[:, 2]]).sum(1) < 0; faces[s] = faces[s][:, ::-1]
    return orientar((V - 1) * passo + np.asarray(minimo, float), faces)
def orientar(V, F):
    """Faz todas as faces vizinhas concordarem e vira cada pedaço para fora."""
    F = F.copy(); nF = len(F); E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); k = np.sort(E, 1); chave = k[:, 0].astype(np.int64) * (len(V) + 1) + k[:, 1]; o = np.argsort(chave, kind="stable"); ch = chave[o]; par = np.flatnonzero(ch[:-1] == ch[1:]); i, j = o[par], o[par + 1]; mesmo = E[i, 0] == E[j, 0]; fi, fj = i % nF, j % nF
    if mesmo.any():
        viz = [[] for _ in range(nF)]
        for a, b, m in zip(fi.tolist(), fj.tolist(), mesmo.tolist()): viz[a].append((b, m)); viz[b].append((a, m))
        vira = [None] * nF
        for s in range(nF):
            if vira[s] is None:
                vira[s] = False; p = [s]
                while p:
                    a = p.pop()
                    for b, m in viz[a]:
                        if vira[b] is None: vira[b] = vira[a] ^ m; p.append(b)
        v = np.array(vira, bool); F[v] = F[v][:, ::-1]
    L = pedacos(V, F); c = V[F]; vol = np.bincount(L, np.einsum("ij,ij->i", c[:, 0], np.cross(c[:, 1], c[:, 2])) / 6)
    for k in np.flatnonzero(vol < 0):
        # um pedaço negativo pode ser oco de outro: só vira se não estiver dentro de um maior
        q = V[F[L == k][0]].mean(0)
        if not any(dentro(V, F[L == m], q) for m in range(len(vol)) if m != k and abs(vol[m]) > abs(vol[k])): F[L == k] = F[L == k][:, ::-1]
    return V, F
def pedacos(V, F):
    p = np.arange(len(V))
    while True:
        m = p[F].min(1); q = p.copy(); np.minimum.at(q, F.ravel(), np.repeat(m, 3)); q = q[q]
        if (q == p).all(): break
        p = q
    return np.unique(p[F[:, 0]], return_inverse=True)[1].reshape(-1)
def dentro(V, F, q):
    """Conta quantas faces um raio cruza."""
    d = np.array([.5377, .3141, .7823]); a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; e1, e2 = b - a, c - a; h = np.cross(d, e2); det = (e1 * h).sum(1); ok = np.abs(det) > 1e-14; i = 1 / np.where(ok, det, 1); s = q - a; u = i * (s * h).sum(1); r = np.cross(s, e1); w = i * (r @ d); t = i * (e2 * r).sum(1); return int((ok & (u >= 0) & (w >= 0) & (u + w <= 1) & (t > 1e-9)).sum()) % 2 == 1
def volume(V, F): c = V[F] - V.mean(0); return float(np.einsum("ij,ij->i", c[:, 0], np.cross(c[:, 1], c[:, 2])).sum() / 6)
def normais(V, F): c = V[F]; n = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); a = np.linalg.norm(n, axis=1); return n / np.maximum(a, 1e-300)[:, None], a / 2
def bordas(F):
    """Arestas com uma face só (furo) e com mais de duas (defeito)."""
    e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); return u[c == 1], u[c > 2]
def fechada(F): a, b = bordas(F); return len(F) > 0 and not len(a) and not len(b)
def centro(V, F): c = V[F]; o = V.mean(0); d = c - o; v = np.einsum("ij,ij->i", d[:, 0], np.cross(d[:, 1], d[:, 2])) / 6; return o + (v[:, None] * d.sum(1) / 4).sum(0) / v.sum()
def stl(V, F, nome=b"MOTRIZ"):
    n, _ = normais(V, F); d = np.zeros(len(F), dtype=[("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")]); d["n"], d["v"] = n, V[F]; return base64.b64encode(nome.ljust(80)[:80] + struct.pack("<I", len(F)) + d.tobytes()).decode()
def ler_stl(b):
    """STL binário ou de texto -> vértices soldados e faces."""
    if len(b) >= 84 and len(b) == 84 + 50 * struct.unpack("<I", b[80:84])[0]: t = np.frombuffer(b[84:], dtype=[("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])["v"].astype(float).reshape(-1, 3)
    else:
        t = [list(map(float, l.split()[1:4])) for l in b.decode("latin-1").splitlines() if l.strip().startswith("vertex")]
        if not t or len(t) % 3: raise ValueError("o STL está incompleto")
        t = np.array(t)
    return soldar(t, np.arange(len(t)).reshape(-1, 3))
def soldar(V, F, tol=None):
    tol = tol or max(1e-9, float(np.ptp(V, axis=0).max()) * 1e-6); k = np.round(V / tol).astype(np.int64); u, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return V[i], inv.reshape(-1)[F]
def ler(e, chave="malha"):
    """Aceita {'vertices', 'faces'} ou {'stl': base64}."""
    m = e.get(chave)
    if not isinstance(m, dict): raise ValueError(f"'{chave}' precisa ter 'vertices' e 'faces', ou 'stl' em base64")
    if m.get("stl") is not None:
        if not isinstance(m["stl"], str): raise ValueError("'stl' precisa ser texto em base64")
        return ler_stl(base64.b64decode(m["stl"]))
    try: V, F = np.array(m["vertices"], float), np.array(m["faces"])
    except (KeyError, ValueError, TypeError): raise ValueError(f"'{chave}' precisa ter 'vertices' e 'faces'")
    if V.ndim != 2 or V.shape[1] != 3 or F.ndim != 2 or F.shape[1] != 3 or F.dtype.kind not in "iu" or not len(F) or F.min() < 0 or F.max() >= len(V) or not np.isfinite(V).all() or len(F) > 400000: raise ValueError(f"'{chave}' tem vértices ou faces inválidos")
    return V, F.astype(int)
def caixa(c, t):
    c, t = np.array(c, float), np.array(t, float) / 2; V = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * t + c; return V, np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])
def cortar(V, F, z):
    """Contornos da malha fechada na altura z, já emendados em voltas."""
    h = V[:, 2] - z; h = np.where(h == 0, 1e-9, h); s = h[F] > 0; k = s.sum(1); at = F[(k > 0) & (k < 3)]; prox = {}; pt = {}
    for a, b, c in at.tolist():
        cr = []
        for p, q in ((a, b), (b, c), (c, a)):
            if (h[p] > 0) != (h[q] > 0):
                e = (p, q) if p < q else (q, p); cr.append((e, h[p] > 0))
                if e not in pt: t = h[e[0]] / (h[e[0]] - h[e[1]]); pt[e] = (V[e[0]] + (V[e[1]] - V[e[0]]) * t)[:2]
        i, j = (cr[0][0], cr[1][0]) if cr[0][1] else (cr[1][0], cr[0][0]); prox[i] = j
    out = []
    while prox:
        i, j = prox.popitem(); v = [i]
        while j in prox: v.append(j); j = prox.pop(j)
        if len(v) > 2: out.append(np.array([pt[e] for e in v]))
    return out
def area2d(p): x, y = p[:, 0], p[:, 1]; return float((x * np.roll(y, -1) - y * np.roll(x, -1)).sum() / 2)
def raios(V, F, O, D, bloco=2_000_000):
    """Primeira batida de cada raio (distância; inf se não bate) e a face."""
    a, e1, e2 = V[F[:, 0]], V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; dist, face = np.full(len(O), np.inf), np.full(len(O), -1); p = max(1, bloco // max(1, len(F)))
    for i in range(0, len(O), p):
        o, d = O[i:i + p, None], D[i:i + p, None]; h = np.cross(d, e2[None]); det = (e1[None] * h).sum(-1); ok = np.abs(det) > 1e-12; iv = 1 / np.where(ok, det, 1); s = o - a[None]; u = iv * (s * h).sum(-1); r = np.cross(s, e1[None]); w = iv * (d * r).sum(-1); t = iv * (e2[None] * r).sum(-1); t = np.where(ok & (u >= -1e-9) & (w >= -1e-9) & (u + w <= 1 + 1e-9) & (t > 1e-6), t, np.inf); k = t.argmin(1); dist[i:i + p] = t[np.arange(len(k)), k]; face[i:i + p] = np.where(np.isfinite(dist[i:i + p]), k, -1)
    return dist, face
