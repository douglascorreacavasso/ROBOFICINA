"""Ferramentas comuns dos robôs-aranha: formas por distância com sinal (SDF), malha fechada e gravação para o visor e STL.
Eixos em mm: X para a direita de quem olha o robô, Y para cima (mesa = 0), Z para a frente."""
import base64, json, os
import numpy as np
import manifold3d as m3
from skimage.measure import marching_cubes

A = np.abs


def canto(d, e, k): return np.minimum(np.maximum(d + k, e + k), 0) + np.hypot(np.maximum(d + k, 0), np.maximum(e + k, 0)) - k
def une(a, b, k=.6): h = np.maximum(k - A(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def tira(a, b, k=.4): return -une(-a, b, k)
def corta(a, b, k=.5): return -une(-a, -b, k)


def caixa(P, c, h, q=.5):
    u = [A(P[i] - c[i]) - (h[i] - q) for i in range(3)]
    return np.sqrt(sum(np.maximum(p, 0) ** 2 for p in u)) + np.minimum(np.maximum(np.maximum(u[0], u[1]), u[2]), 0) - q


def cil(P, eixo, c, r, a, b, q=.5):
    """cilindro (ou oval, com r=(ru, rv)) ao longo de um eixo, de a até b"""
    i = 'xyz'.index(eixo); j, k = [x for x in range(3) if x != i]; ru, rv = r if np.ndim(r) else (r, r); m = np.minimum(ru, rv)
    return canto((np.hypot((P[j] - c[0]) / ru, (P[k] - c[1]) / rv) - 1) * m, A(P[i] - (a + b) / 2) - (b - a) / 2, q)


def elips(P, c, r):
    u = np.sqrt(sum(((P[i] - c[i]) / r[i]) ** 2 for i in range(3))); v = np.sqrt(sum(((P[i] - c[i]) / r[i] ** 2) ** 2 for i in range(3)))
    return u * (u - 1) / np.maximum(v, 1e-4)


def sup(U, V, w, h, n):
    """superelipse 2D (retângulo de cantos redondos); sinal exato, distância aproximada"""
    a, b = A(U) / w, A(V) / h; f = (a ** n + b ** n) ** (1 / n); return (f - 1) * np.minimum(w, h)


def pol(U, V, p):
    p = np.array(p, float); d = np.full(U.shape, 1e9); s = np.ones(U.shape)
    for a, b in zip(p, np.roll(p, 1, 0)):
        e = b - a; w = (U - a[0], V - a[1]); t = np.clip((w[0] * e[0] + w[1] * e[1]) / (e @ e), 0, 1)
        d = np.minimum(d, (w[0] - e[0] * t) ** 2 + (w[1] - e[1] * t) ** 2); c = np.stack([V >= a[1], V < b[1], e[0] * w[1] > e[1] * w[0]])
        s = np.where(c.all(0) | (~c).all(0), -s, s)
    return s * np.sqrt(d)


def capsula(P, a, b, r1, r2=None):
    a, b = np.array(a, float), np.array(b, float); e = b - a; t = np.clip(sum((P[i] - a[i]) * e[i] for i in range(3)) / (e @ e), 0, 1)
    return np.sqrt(sum((P[i] - a[i] - e[i] * t) ** 2 for i in range(3))) - (r1 + ((r1 if r2 is None else r2) - r1) * t)


def gira(P, eixo, g, c=(0, 0, 0)):
    """coordenadas do ponto num quadro girado de g graus em volta de c"""
    i = 'xyz'.index(eixo); j, k = (i + 1) % 3, (i + 2) % 3; a = np.radians(g); Q = [p - q for p, q in zip(P, c)]; R = list(Q)
    R[j] = Q[j] * np.cos(a) + Q[k] * np.sin(a); R[k] = -Q[j] * np.sin(a) + Q[k] * np.cos(a); return [p + q for p, q in zip(R, c)]


def malha(f, lim, h=.5, tol=.03):
    """lim = ((x0,x1),(y0,y1),(z0,z1)); devolve um sólido fechado. Se duas quinas se tocam num ponto só, desloca a grade e tenta de novo."""
    for t in range(8):
        k = h * (1 + .013 * t); e = [np.arange(a - (2 + .31 * t) * k, b + 2.5 * k, k) for a, b in lim]; D = f(np.meshgrid(*e, indexing='ij')).astype('f4')
        D = np.pad(np.where(A(D) < 1e-5, 1e-5, D), 1, constant_values=2 * k); v, q, _, _ = marching_cubes(D, 0, spacing=(k,) * 3); v = v - k + [a[0] for a in e]
        p = v[q]; vol = np.einsum('ij,ij->i', p[:, 0], np.cross(p[:, 1], p[:, 2])).sum(); q = q if vol > 0 else q[:, ::-1]
        try: s = m3.Manifold(m3.Mesh(v.astype('f4'), q.astype('u4')))
        except Exception: continue
        if s.status() == m3.Error.NoError: return s.simplify(tol)
    raise ValueError('malha aberta')


def visor(s, quina=38):
    """vértices separados nas quinas, para o visor mostrar aresta viva e curva lisa"""
    me = s.to_mesh(); V = np.asarray(me.vert_properties)[:, :3].astype(float); F = np.asarray(me.tri_verts).astype(int); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    ar = np.linalg.norm(n, axis=1); n = n / np.maximum(ar, 1e-12)[:, None]; viz = [[] for _ in V]
    for i, f in enumerate(F):
        for c in range(3): viz[f[c]].append((i, c))
    novo, G, lim = [], F.copy(), np.cos(np.radians(quina))
    for v, l in enumerate(viz):
        grupos = []
        for i, c in sorted(l, key=lambda q: -ar[q[0]]):
            for g in grupos:
                if n[i] @ g[0] > lim: G[i, c] = g[1]; break
            else: grupos.append((n[i], len(novo))); G[i, c] = len(novo); novo.append(V[v])
    return np.array(novo), G


def grava(pasta, nome, s, stl=None, escala=1.):
    os.makedirs(pasta, exist_ok=True); s = s.scale((escala,) * 3); v, f = visor(s)
    json.dump({'nome': nome, 'n_vertices': len(v), 'n_triangulos': len(f), 'posicoes': base64.b64encode(v.astype('<f4').tobytes()).decode(), 'indices': base64.b64encode(f.astype('<u4').tobytes()).decode()}, open(os.path.join(pasta, nome + '.visor.json'), 'w'))
    if stl:
        os.makedirs(stl, exist_ok=True); me = s.to_mesh(); V = np.asarray(me.vert_properties)[:, :3]; F = np.asarray(me.tri_verts); t = V[F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
        a = np.zeros(len(F), np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')])); a['n'] = n; a['v'] = t
        open(os.path.join(stl, nome + '.stl'), 'wb').write(b'ROBOFICINA'.ljust(80) + np.uint32(len(F)).tobytes() + a.tobytes())
    return s
