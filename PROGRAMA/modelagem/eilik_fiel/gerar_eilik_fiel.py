"""Gera as peças do Eilik (branco e DQ) a partir das medidas tiradas das 3 fotos (ver medidas_eilik.json e LEIA-ME.md).
Eixos em mm: X para a direita de quem olha o rosto, Y para cima (mesa = 0), Z para a frente.
Uso: python gerar_eilik_fiel.py <pasta de saída> branco|dq"""
import base64, json, os, sys
import numpy as np
import manifold3d as m3
from scipy.interpolate import PchipInterpolator as Curva

M = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medidas_eilik.json'), encoding='utf-8'))
N = 180
T = np.linspace(0, 2 * np.pi, N, endpoint=False)
ESP = 1.8   # parede das cascas


def loft(aneis, fechado=False):
    """Liga anéis de mesmo tamanho; tampa as pontas ou fecha em volta."""
    A = np.array(aneis, float); k, n = A.shape[:2]
    v = [A.reshape(-1, 3)]; f = []; j = np.arange(n); jn = (j + 1) % n
    for i in range(k if fechado else k - 1):
        a, b = i * n, ((i + 1) % k) * n
        f += [np.c_[a + j, a + jn, b + jn], np.c_[a + j, b + jn, b + j]]
    if not fechado:
        base = k * n; v.append(np.array([A[0].mean(0), A[-1].mean(0)]))
        f += [np.c_[jn, j, np.full(n, base)], np.c_[(k - 1) * n + j, (k - 1) * n + jn, np.full(n, base + 1)]]
    v, f = np.concatenate(v), np.concatenate(f); t = v[f]
    if np.einsum('ij,ij->i', t[:, 0], np.cross(t[:, 1], t[:, 2])).sum() < 0: f = f[:, ::-1]
    return solido(v, f)


def solido(v, f):
    m = m3.Mesh(np.asarray(v, np.float32), np.asarray(f, np.uint32)); m.merge()
    s = m3.Manifold(m)
    assert s.status() == m3.Error.NoError, s.status()
    return s


def torno(perfil, n=N):
    """Peça redonda em volta do eixo Y; perfil = [(raio, y)...], de baixo para cima."""
    f = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return loft([np.c_[max(r, 1e-3) * np.sin(f), np.full(n, y), max(r, 1e-3) * np.cos(f)] for r, y in perfil])


def extrudar(pts, eixo, a, b):
    """Extruda um contorno 2D ao longo de um eixo: x -> pts (z, y); y -> pts (x, z); z -> pts (x, y)."""
    p = np.asarray(pts, float)
    def anel(t):
        c = np.full(len(p), t)
        return {'x': np.c_[c, p[:, 1], p[:, 0]], 'y': np.c_[p[:, 0], c, p[:, 1]], 'z': np.c_[p[:, 0], p[:, 1], c]}[eixo]
    if np.sum(p[:, 0] * np.roll(p[:, 1], -1) - p[:, 1] * np.roll(p[:, 0], -1)) < 0: p = p[::-1]
    s = m3.CrossSection([p[:, :2]]).extrude(abs(b - a))   # malha limpa mesmo com contorno côncavo
    me = s.to_mesh(); V = np.asarray(me.vert_properties)[:, :3].astype(float); F = np.asarray(me.tri_verts)
    u, w, t = V[:, 0], V[:, 1], V[:, 2] + min(a, b)
    Q = {'x': np.c_[t, w, u], 'y': np.c_[u, t, w], 'z': np.c_[u, w, t]}[eixo]
    if eixo != 'z': F = F[:, ::-1]
    return solido(Q, F)


# ---------------------------------------------------------------- cabeça
def pol(c, f=T): return sum(a * np.cos(k * f) for k, a in enumerate(c))
def contorno(c, y, f=T, rec=0.0):
    r = pol(c, f) - rec
    return np.c_[r * np.sin(f), y + r * np.cos(f)]
def zmeio(y): return M['zc'] + M['kc'] * (y - M['yh'])
def zrosto(y): return M['zf'] + M['kf'] * (y - M['yv'])


def cabeca_cheia(rec=0.0, n=30):
    H = contorno(M['h'], M['yh'], rec=rec); W = contorno(M['v'], M['yv'], rec=rec * .4); A, B = [], []
    c = np.array([0, M['yt']])
    for t in np.linspace(0, 1, n):
        a = t * np.pi / 2; k = np.cos(a) ** (2 / M['e1']); q = np.sin(a) ** (2 / M['e1']); xy = W + (H - W) * k
        zf = zrosto(xy[:, 1]) - rec * .6; zm = zmeio(xy[:, 1]); A.append(np.c_[xy, zm + (zf - zm) * q])
    for t in np.linspace(0, 1, n)[1:-1]:
        a = t * np.pi / 2; k = np.cos(a) ** (2 / M['e2']); q = np.sin(a) ** (2 / M['e2']); xy = c + (H - c) * k
        zm = zmeio(xy[:, 1]); B.append(np.c_[xy, zm + (M['zb'] + rec - zm) * q])
    return loft(A[::-1] + B)


# linha onde o capacete termina atrás (medida na foto dos dois Eiliks)
EM = Curva([60, 80, 95, 108, 112, 117, 121, 126, 134, 145], [-4, -5, -6.5, -8, -10, -13, -19, -29, -44, -60])
def corte_emenda(d=0.0, frente=True):
    y = np.linspace(62, 143, 90); z = EM(y) + d
    p = np.r_[np.c_[z, y], [[60 if frente else -90, 143], [60 if frente else -90, 62]]]
    return extrudar(p, 'x', -60, 60)


def bocal(rec, z0, z1):
    """Prisma com o contorno da viseira."""
    return extrudar(contorno(M['v'], M['yv'], rec=rec), 'z', z0, z1)


def capacete():
    s = cabeca_cheia() - cabeca_cheia(ESP)
    s = s ^ corte_emenda()
    s = s - bocal(0.15, -5, 40) - torno([(4.2, 60), (4.2, 80)])
    return s


def costas_cabeca():
    s = (cabeca_cheia(0.7) - cabeca_cheia(0.7 + ESP)) ^ corte_emenda(0.6, False)
    return s


def viseira():
    an = []
    def anel(rec, d, k=0):
        c = contorno(M['v'], M['yv'], rec=0.2); o = np.array([0, M['yv']]); c = o + (c - o) * rec
        return np.c_[c, zrosto(c[:, 1]) + d]
    b = M['bojo']
    an += [anel(.02, -2), anel(.6, -2), anel(1, -2), anel(1, -0.55)]
    for t in np.linspace(.985, .02, 26): an.append(anel(t, -0.35 + b * (1 - t ** 2.4)))
    return loft(an)


def topete():
    e = M['topete']; p = np.c_[e['a'] * np.cos(T), e['z'] + e['b'] * np.sin(T)]
    return (cabeca_cheia(-0.35) - cabeca_cheia(0.0)) ^ extrudar(p, 'y', 110, 145)


def orelha(s):
    """Concha aberta para a frente: aba clara fina e o fundo escuro separado."""
    o = M['orelha']
    def anel(z, x, m, d=0.0):
        t = np.linspace(-1, 1, 60); y = o['y'] + m * t; b = 27 + (x - 27) * (np.cos(t * np.pi / 2) ** o['forma'])
        c = np.r_[np.c_[b, y], np.c_[np.full(40, 20.0), np.linspace(y[-1], y[0], 40)]]; return np.c_[s * c[:, 0], c[:, 1], np.full(100, z + d)]
    z = o['z']; X = o['fora']; m = o['meia']
    an = [anel(z, X - .25, m - .25), anel(z - .35, X, m)]
    for t in np.linspace(0, 1, 12)[1:]:
        k = np.sqrt(max(0, 1 - t ** 2.2)); an.append(anel(z - .35 - o['fundo'] * t, 29 + (X - 29) * (.25 + .75 * k), m * (.55 + .45 * k)))
    fora = loft(an)
    return fora


def orelhas(s):
    o = M['orelha']; c = orelha(s)
    def dentro(z0, z1, k0, k1):
        an = []
        for z, k in ((z0, k0), (z1, k1)):
            t = np.linspace(-1, 1, 60); y = o['y'] + o['meia_dentro'] * k * t; b = 27 + (o['dentro'] * 1 - 27) * (np.cos(t * np.pi / 2) ** o['forma']) * k
            an.append(np.r_[np.c_[s * b, y, np.full(60, z)], np.c_[np.full(40, s * 20.0), np.linspace(y[-1], y[0], 40), np.full(40, z)]])
        return loft(an)
    casca = c - dentro(3, o['z'] - 4.0, 1.12, .84) - cabeca_cheia(0.0)
    fundo = (c ^ dentro(o['z'] - 2.6, o['z'] - 5.2, .93, .8)) - cabeca_cheia(0.0)
    return maior(casca), maior(fundo)


def maior(s):
    d = s.decompose()
    return max(d, key=lambda q: q.volume()) if len(d) > 1 else s


# ---------------------------------------------------------------- corpo, base e pescoço
YK = M['yb0'] + (M['yb1'] - M['yb0']) * np.array(M['YB'])
RB = Curva(YK, M['rb'])
def corpo_cheio(rec=0.0):
    y = M['yb0'] + (M['yb1'] - M['yb0']) * (1 - np.cos(np.linspace(0, np.pi, 90))) / 2
    r = RB(y); dy, dr = np.gradient(y), np.gradient(r); n = np.hypot(dy, dr)
    return torno([(max(.1, a - rec * c / d), b + rec * e / d) for a, b, c, e, d in zip(r, y, dy, dr, n)][(3 if rec else 0):(-3 if rec else None)])


# encaixe redondo do ombro, medido na borda verde das fotos: círculo visto de lado, com o fundo inclinado
def fundo_ombro(y): o = M['ombro']; return o['x'] + o['inclina'] * (y - o['y'])
def fora_do_ombro(s, d=0.0, r=0.0):
    o = M['ombro']; y = np.array([30.0, 90.0]); x = fundo_ombro(y) + d
    p = extrudar(np.r_[np.c_[s * x, y], [[s * 60, 90], [s * 60, 30]]], 'z', -40, 40)
    return p ^ extrudar(np.c_[o['z'] + (o['r'] + r) * np.cos(T), o['y'] + (o['r'] + r) * np.sin(T)], 'x', s * 5, s * 60)


DQ = [False]; LINHA = {}
def corpo():
    s = corpo_cheio() - corpo_cheio(ESP)
    for k in (-1, 1): s = s - fora_do_ombro(k, -1.4)
    if DQ[0]:
        for k in (-1, 1): s = s - extrudar(np.c_[M['ombro']['z'] + M['ombro']['r'] * np.cos(T), M['ombro']['y'] + M['ombro']['r'] * np.sin(T)], 'x', k * 17, k * 60)
    for i in M.get('internos', {}).values():      # rebaixo para os servos e a eletrônica, que encostam na parede
        if isinstance(i, dict) and i['c'][1] < 72: s = s - m3.Manifold.cube([q + .5 for q in i['t']], True).rotate([i['giro'], 0, 0]).translate(i['c']).__xor__(corpo_cheio(1.0))
    return s - torno([(7.5, 60), (7.5, 80)]) - torno([(8, 0), (8, 9)])


def cava_dq(s):
    """encaixe do ombro do DQ, lido na foto: aro marrom saliente que acompanha a pele, canal fundo e escuro, e o cubo do eixo no meio"""
    b = M['braco']; o = M['ombro']; f = np.linspace(0, 2 * np.pi, 96, endpoint=False); cil = lambda y, z, r, a, c: extrudar(np.c_[z + r * np.cos(T), y + r * np.sin(T)], 'x', s * a, s * c)
    pele = lambda r: (lambda y, z: np.c_[s * np.sqrt(np.maximum(RB(y) ** 2 - z ** 2, 1)), y, z])(o['y'] + r * np.sin(f), o['z'] + r * np.cos(f))
    r0 = o['r'] - 2.7; an = [np.c_[np.full(96, s * 19.0), o['y'] + k * np.sin(f), o['z'] + k * np.cos(f)] for k in (.1, r0 - 1.2)]
    an.append(np.c_[np.full(96, s * 19.9), o['y'] + (r0 - .3) * np.sin(f), o['z'] + (r0 - .3) * np.cos(f)])
    for r, d in ((r0, -1.0), (r0 + .35, -.35), (r0 + 1.0, .1)): q = pele(r); q[:, 0] += s * d; an.append(q)   # beirada arredondada
    q = pele(r0 + 1.0); q[:, 0] = s * 50; an.append(q)
    cubo = cil(b['py'], b['pz'], 5.0, 17, 24.2) - cil(b['py'], b['pz'], 5.6, 23.4, 26) + cil(b['py'], b['pz'], 4.5, 17, 24.2)
    p = (corpo_cheio(-.12) ^ cil(o['y'], o['z'], o['r'] - .05, 17.5, 60)) - (loft(an) - cubo) - cil(b['py'], b['pz'], 7.8, 24.2, 60) - cil(b['py'], b['pz'], 3.45, 10, 40)
    for i in M.get('internos', {}).values():
        if isinstance(i, dict) and i['t'][1] > 28: p = p - m3.Manifold.cube([q + .4 for q in i['t']], True).translate(i['c'])
    return maior(p)


def cava(s):
    if DQ[0]: return cava_dq(s)
    b = M['braco']; x0 = fundo_ombro(b['py']); o = M['ombro']
    # nas fotos o encaixe é um disco que sobe até a borda, sem degrau: o vão é um cone em volta da raiz do braço
    f = np.linspace(0, 2 * np.pi, 80, endpoint=False); an = []
    for k in (0, .33, .66, 1, 1.6):
        r = 4.4 + k * (o['r'] - 4.4); cy, cz = b['py'] + k * (o['y'] - b['py']), b['pz'] + k * (o['z'] - b['pz']); y = cy + r * np.sin(f); an.append(np.c_[s * (fundo_ombro(y) + 5 * k ** 1.4), y, cz + r * np.cos(f)])
    vao = loft(an); rp = 9.2 if AFINA[0] == 1 else 7.8; prato = extrudar(np.c_[b['pz'] + rp * np.cos(T), b['py'] + rp * np.sin(T)], 'x', s * 23.8, s * 50); p = maior((corpo_cheio(0.3) ^ fora_do_ombro(s, -2.6, 0.4)) - vao - prato)
    for i in M.get('internos', {}).values():
        if isinstance(i, dict) and i['t'][1] > 28: p = p - (m3.Manifold.cube([q + .4 for q in i['t']], True).translate(i['c']) - fora_do_ombro(s, -.8, 3))
    return p - extrudar(np.c_[b['pz'] + 3.45 * np.cos(T), b['py'] + 3.45 * np.sin(T)], 'x', s * (x0 - 9), s * (x0 + 9))


def gola(var):
    q = np.array(M['gota_' + var]); q = q[np.argsort(q[:, 0], kind='stable')]
    a = np.arange(-180, 180, 0.4); u, i = np.unique(np.round(q[:, 0], 1), return_index=True); h = q[i, 1]
    y = np.interp(a, np.r_[-180, u, 180], np.r_[71.3, h, 71.3]); k = np.array([1, 2, 3, 2, 1]) / 9.; y = np.convolve(np.r_[y[-2:], y, y[:2]], k, 'valid')
    ys = np.linspace(66, M['yb1'], 800); topo = float(ys[RB(ys) > 9.6].max()); e = 0.22; an = []
    for g_, yy in zip(np.radians(a), y):
        L = yy + (topo - yy) * np.linspace(0, 1, 26); r = RB(L)
        dr = np.array([(RB(q + .02) - RB(q - .02)) / .04 for q in L]); nn = np.sqrt(1 + dr ** 2); k = np.minimum(e, .06 + np.arange(26) * .08)
        p = np.r_[np.c_[r + k / nn, L - k * dr / nn], np.c_[r[::-1] - .3, L[::-1] - .05]]
        an.append(np.c_[p[:, 0] * np.sin(g_), p[:, 1], p[:, 0] * np.cos(g_)])
    return loft(an, True)


def base(var):
    R = M['R'] if var == 'branco' else M['R2']; h = M['hb']; a, b = M['base_baixo'], M['base_cima']; p = []
    p += [(1, 0), (R - a - 1, 0)] + [(R - a * (1 - np.sin(t)), a * .8 * (1 - np.cos(t))) for t in np.linspace(0, np.pi / 2, 10)]
    p += [(R - b * (1 - np.cos(t)), h - b + b * np.sin(t)) for t in np.linspace(0, np.pi / 2, 12)] + [(R - b - 3, h + .02), (1, h + .02)]
    s = torno(p); usb = M['usb']; g_ = np.radians(usb['graus']); c, q = np.cos(g_), np.sin(g_)
    w, hh = usb['larg'] / 2, usb['alt'] / 2
    f = np.linspace(0, 2 * np.pi, 60, endpoint=False); e = .5
    o = np.c_[w * np.sign(np.cos(f)) * abs(np.cos(f)) ** e, usb['y'] + hh * np.sign(np.sin(f)) * abs(np.sin(f)) ** e]
    an = [np.c_[(R + d) * q + o[:, 0] * c, o[:, 1], (R + d) * c - o[:, 0] * q] for d in (-4, usb['sai'])]
    s = s + loft(an)
    o2 = o * [.62, 1]; o2[:, 1] = usb['y'] + (o[:, 1] - usb['y']) * .5
    return s - loft([np.c_[(R + d) * q + o2[:, 0] * c, o2[:, 1], (R + d) * c - o2[:, 0] * q] for d in (usb['sai'] - 2.5, usb['sai'] + 1)])


def pe_escuro(): return torno([(1, M['hb'] - 1), (9.4, M['hb'] - 1), (9.4, M['yb0'] + .6), (1, M['yb0'] + .6)])
def pescoco(): return torno([(1, M['yb1'] - 2), (9.0, M['yb1'] - 2), (9.0, 74.6), (4, 74.6), (4, 77), (1, 77)])
def sensor():
    y = M['sensor_y']; r = float(RB(y)); f = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    return loft([np.c_[.75 * np.cos(f), y + .75 * np.sin(f), np.full(40, r + d)] for d in (-1.2, .06)])


# ---------------------------------------------------------------- braço curvo (gira no ombro, eixo X)
RAIZ_LIVRE = 24.7
AFINA = [1.0, 1.0]   # no DQ o lado de dentro do braço é mais fino e deixa ver o encaixe do ombro
def braco(s, parte, ns=70):
    b = M['braco']; L = b['L']; u = np.linspace(0, 1, 800); th = np.radians(Curva([0, .35, .7, 1], b['th'])(u))
    P = np.c_[np.r_[0, np.cumsum(np.cos(th[:-1]))], np.r_[0, np.cumsum(np.sin(th[:-1]))]] * L / 799
    t = np.r_[np.linspace(0, .8, 50), .8 + .2 * np.sin(np.linspace(0, np.pi / 2, 30))[1:]]; c = np.c_[np.interp(t, u, P[:, 0]), np.interp(t, u, P[:, 1])]; q = np.interp(t, u, th)
    n = np.c_[np.sin(q), -np.cos(q)]; r = 6 / L; cap = np.sqrt(np.clip(1 - np.clip((t - (1 - 2.2 * r)) / (2.2 * r), 0, 1) ** 2, 1e-4, 1)); kk = [0, .25, .5, .75, 1]
    W = Curva(kk, b['w'])(t) * cap; E = Curva(kk, b['t'])(t) * cap; off = np.interp(t, [0, 1], [b['sm'], b['sm1']]) * .5; off = np.maximum(off, .93 - t / .24)
    an = []
    for i in range(len(t)):
        a0 = np.arcsin(min(off[i], .93)); ps = np.linspace(a0, np.pi - a0, 60) if parte == 'fora' else np.linspace(np.pi - a0, 2 * np.pi + a0, 60)
        sn, cs = np.sin(ps), np.cos(ps)
        # por fora bem redondo; por dentro mais chato, com quina na emenda, como na foto
        k = E[i] * np.where(sn > off[i], sn, off[i] + (sn - off[i]) * np.interp(t[i], [0, .12, .3, .55, 1], [1, .9, AFINA[0], AFINA[1], .8]))
        x = c[i, 0] + n[i, 0] * k; y = c[i, 1] + n[i, 1] * k; w = W[i] * cs
        if parte == 'fora': LINHA.setdefault(s, []).append([[s * (b['raiz'] - 1.2 + x[j]), b['py'] - y[j], b['pz'] + w[j]] for j in (0, -1)])
        corda = np.linspace(0, 1, 22)[1:-1, None]; p = np.c_[x, y, w]; p = np.r_[p, p[-1] + (p[0] - p[-1]) * corda]
        an.append(np.c_[s * (b['raiz'] - 1.2 + p[:, 0]), b['py'] - p[:, 1], b['pz'] + p[:, 2]])
    return loft(an)


def pecas(var):
    if var == 'dq': AFINA[:] = [.5, .5]; DQ[0] = True
    P = {'base': base(var), 'pe_escuro': pe_escuro(), 'corpo': corpo(), 'gola': gola(var), 'pescoco': pescoco(), 'sensor': sensor(), 'cabeca': capacete(), 'costas_cabeca': costas_cabeca(), 'viseira': viseira(), 'topete': topete()}
    for L, s in (('e', -1), ('d', 1)):
        P['orelha_' + L], P['orelha_miolo_' + L] = orelhas(s)
        P['cava_' + L] = cava(s)
        b = M['braco']; livre = extrudar(np.array([[-60, -60], [60, -60], [60, 130], [-60, 130]], float), 'x', s * RAIZ_LIVRE, s * 90)   # a raiz do braço fica solta do corpo, presa só pelo eixo
        eixo = extrudar(np.c_[b['pz'] + 3.2 * np.cos(T), b['py'] + 3.2 * np.sin(T)], 'x', s * 19.5, s * (RAIZ_LIVRE + 2.5))
        P['braco_' + L] = maior(braco(s, 'fora') ^ livre); P['braco_lado_verde_' + L] = maior((braco(s, 'dentro') ^ livre) + (eixo - braco(s, 'fora')))
    if var == 'dq':
        import eilik_dq
        eilik_dq.acrescenta(P, sys.modules[__name__])
    return P


def quinas(v, f, graus=38):
    """Separa os vértices nas quinas, para o programa sombrear liso só onde a peça é curva (a forma não muda)."""
    t = v[f]; nf = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); A = np.linalg.norm(nf, axis=1); nf /= A[:, None] + 1e-20; lim = np.cos(np.radians(graus))
    viz = [[] for _ in v]
    for i, q in enumerate(f):
        for c in range(3): viz[q[c]].append((i, c))
    V = []; F = f.copy()
    for k, l in enumerate(viz):
        grupos = []
        for i, c in l:
            for g in grupos:
                if any(nf[i] @ nf[j] > lim for j, _ in g): g.append((i, c)); break
            else: grupos.append([(i, c)])
        mudou = True
        while mudou and len(grupos) > 1:
            mudou = False
            for a in range(len(grupos)):
                for b in range(a + 1, len(grupos)):
                    if any(nf[i] @ nf[j] > lim for i, _ in grupos[a] for j, _ in grupos[b]): grupos[a] += grupos.pop(b); mudou = True; break
                if mudou: break
        for g in grupos:
            V.append(v[k])
            for i, c in g: F[i, c] = len(V) - 1
    return np.array(V), F


def grava(P, out, stl=None):
    os.makedirs(out, exist_ok=True); res = {}
    for nome, s in P.items():
        m = s.to_mesh(); v = np.asarray(m.vert_properties)[:, :3].astype(float); f = np.asarray(m.tri_verts)
        vs, fs = quinas(v, f); lo, hi = v.min(0), v.max(0); res[nome] = {'min': lo.round(2).tolist(), 'max': hi.round(2).tolist(), 'volume_cm3': round(s.volume() / 1000, 2), 'estanque': True}
        json.dump({'nome': nome, 'n_vertices': len(vs), 'n_triangulos': len(fs), 'posicoes': base64.b64encode(vs.astype('<f4').tobytes()).decode(), 'indices': base64.b64encode(fs.astype('<u4').tobytes()).decode()}, open(os.path.join(out, nome + '.visor.json'), 'w'))
        print(f'{nome:22} {len(v):6} v {len(s.decompose())} corpo(s) X {lo[0]:6.1f} {hi[0]:6.1f}  Y {lo[1]:6.1f} {hi[1]:6.1f}  Z {lo[2]:6.1f} {hi[2]:6.1f}  {s.volume()/1000:6.2f} cm³')
        res[nome] = {'tela': {'vertices': len(vs), 'triangulos': len(fs), 'volume_mm3': round(s.volume(), 1), 'tamanho_mm': (hi - lo).round(2).tolist(), 'fechada': True}}
        if stl and not any(k in nome for k in ('desgaste', 'preto_', 'beirada')):   # pintura não se imprime
            os.makedirs(stl, exist_ok=True); t = v[f][:, :, [0, 2, 1]].astype('<f4'); t[:, :, 1] *= -1
            n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
            d = np.zeros(len(t), dtype=[('n', '<f4', 3), ('t', '<f4', (3, 3)), ('a', '<u2')]); d['n'] = n; d['t'] = t
            open(os.path.join(stl, nome + '.stl'), 'wb').write(b'\0' * 80 + np.uint32(len(t)).tobytes() + d.tobytes())
    json.dump(res, open(os.path.join(out, '_resumo.json'), 'w'), ensure_ascii=False)
    return res


if __name__ == '__main__':
    var = sys.argv[2]; res = grava(pecas(var), sys.argv[1], sys.argv[3] if len(sys.argv) > 3 else None)
    print('ok', len(res))
