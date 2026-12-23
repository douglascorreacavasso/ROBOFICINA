"""Gera as peças do EMO a partir das medidas tiradas das fotos (ajuste conjunto de 5 vistas, ver medidas_emo.json).
Eixos em mm: X para a direita de quem olha o rosto, Y para cima (chão = 0), Z para a frente. Uso: python gerar_emo_fiel.py <pasta de saída>"""
import base64, json, os, sys
import numpy as np

M = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medidas_emo.json'), encoding='utf-8'))
N = 160
T = np.linspace(0, 2 * np.pi, N, endpoint=False)


def superelipse(a, b, n):
    """Contorno arredondado com pontos bem distribuídos pelo comprimento."""
    t = np.linspace(0, 2 * np.pi, 4000)
    c, s = np.cos(t), np.sin(t)
    p = np.c_[a * np.sign(c) * abs(c) ** (2 / n), b * np.sign(s) * abs(s) ** (2 / n)]
    return espalhar(p)


def retangulo(x0, x1, y0, y1, r):
    """Retângulo de cantos redondos, sempre com N pontos (o mesmo índice cai no mesmo lugar em anéis vizinhos)."""
    r = min(r, (x1 - x0) / 2 - 1e-3, (y1 - y0) / 2 - 1e-3)
    k = N // 4
    pts = []
    for i, (cx, cy) in enumerate([(x1 - r, y1 - r), (x0 + r, y1 - r), (x0 + r, y0 + r), (x1 - r, y0 + r)]):
        a = np.linspace(i * np.pi / 2, (i + 1) * np.pi / 2, k)
        pts.append(np.c_[cx + r * np.cos(a), cy + r * np.sin(a)])
    return np.concatenate(pts)


def espalhar(p):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    q = np.linspace(0, d[-1], N, endpoint=False)
    return np.c_[np.interp(q, d, p[:, 0]), np.interp(q, d, p[:, 1])]


def loft(aneis, fechado=False):
    """aneis: lista de vetores Nx3. Liga os anéis; tampa as pontas, ou fecha em volta (fechado=True)."""
    A = np.array(aneis, float)
    k, n = A.shape[:2]
    v = [A.reshape(-1, 3)]
    f = []
    j = np.arange(n)
    jn = (j + 1) % n
    for i in range(k if fechado else k - 1):
        a, b = i * n, ((i + 1) % k) * n
        f += [np.c_[a + j, a + jn, b + jn], np.c_[a + j, b + jn, b + j]]
    if not fechado:
        base = k * n
        v.append(np.array([A[0].mean(0), A[-1].mean(0)]))
        f += [np.c_[jn, j, np.full(n, base)], np.c_[(k - 1) * n + j, (k - 1) * n + jn, np.full(n, base + 1)]]
    v, f = np.concatenate(v), np.concatenate(f)
    t = v[f]
    if np.einsum('ij,ij->i', t[:, 0], np.cross(t[:, 1], t[:, 2])).sum() < 0:
        f = f[:, ::-1]
    return v, f


def juntar(*ms):
    o, V, F = 0, [], []
    for v, f in ms:
        V.append(v); F.append(f + o); o += len(v)
    return np.concatenate(V), np.concatenate(F)


def em_z(c, z, cy=0):
    return np.c_[c[:, 0], c[:, 1] + cy, np.full(len(c), z)]


def em_x(r, x, cy, cz):
    return np.c_[np.full(N, x), cy + r * np.sin(T), cz + r * np.cos(T)]


def arco(a, b, k, forma=np.sin):
    """k valores de a até b em quarto de círculo (para bordas redondas)."""
    return a + (b - a) * forma(np.linspace(0, np.pi / 2, k))


# ---------------------------------------------------------------- cabeça
def cabeca():
    c = M['cabeca']
    zs = np.unique(np.r_[c['tras'] + (c['meio'] - c['tras']) * (1 - np.cos(np.linspace(0, np.pi / 2, 60))), np.linspace(c['meio'], c['frente'], 40)])
    e = c['emenda']
    zs = np.sort(np.r_[zs[abs(zs - e) > 0.9], e - 0.7, e - 0.24, e - 0.2, e + 0.2, e + 0.24, e + 0.7])
    an = []
    for z in zs:
        d = (c['meio'] - z) / (c['meio'] - c['tras']) if z < c['meio'] else (z - c['meio']) / (c['fim'] - c['meio'])
        m = c['m_tras'] if z < c['meio'] else c['m_frente']
        s = max(1 - min(d, 1) ** m, 1e-6) ** (1 / m)
        # do meio para a frente, a seção vai virando a do aro, para a casca e o aro ficarem rentes como na foto
        q = np.clip((z - c['meio']) / (c['frente'] - c['meio']), 0, 1) ** 2
        r = M['aro']; sf = max(1 - ((c['frente'] - c['meio']) / (c['fim'] - c['meio'])) ** c['m_frente'], 1e-6) ** (1 / c['m_frente'])
        A = c['a'] * s * (1 + q * ((r['a'] + 0.06) / (c['a'] * sf) - 1)); B = c['b'] * s * (1 + q * ((r['b'] + 0.06) / (c['b'] * sf) - 1))
        if abs(z - e) < 0.21:
            A -= 0.45; B -= 0.45
        an.append(em_z(superelipse(A, B, c['n'] + q * (r['n'] - c['n'])), z, c['y'] + q * (r['y'] - c['y'])))
    # casca oca, aberta na frente, onde o aro encaixa
    g = M['parede']['casca']
    dentro = []
    for q in an[3:]:
        m = q.mean(0); ex = np.ptp(q[:, 0]) / 2; ey = np.ptp(q[:, 1]) / 2
        if min(ex, ey) > g + 1:
            dentro.append(np.c_[m[0] + (q[:, 0] - m[0]) * (ex - g) / ex, m[1] + (q[:, 1] - m[1]) * (ey - g) / ey, q[:, 2]])
    dentro = [q for q in dentro if q[0, 2] > c['tras'] + g]
    # a emenda é só por fora
    dentro = [q for q in dentro if abs(q[0, 2] - e) > 0.21]
    return loft(an + dentro[::-1])


def aro():
    r = M['aro']
    ext, inn, h = (r['a'], r['b'], r['n']), (r['ia'], r['ib'], r['in']), r['z']
    def an(t, z, rec=0):
        return em_z(superelipse(ext[0] + (inn[0] - ext[0]) * t - rec, ext[1] + (inn[1] - ext[1]) * t - rec, ext[2] + (inn[2] - ext[2]) * t), z, r['y'])
    f = M['cabeca']['frente']; alto = h + 0.75 - f
    # começa rente à casca e fecha em curva suave até a janela
    fr = [an(0, f - 3, 1.95), an(0, f + 0.02, 1.95), an(0, f + 0.02)] + [an(0.93 * np.sin(q), f + 0.12 + (alto - 0.12) * (1 - (1 - np.sin(q)) ** 1.25)) for q in np.linspace(0, np.pi / 2, 15)] + [an(0.985, h + 0.62), an(1, h + 0.35), an(1, h - 3)] + ([an(0, h - 3, 3.2)] if h - 3 > f - 3 else [])
    return loft(fr, True)


def vidro():
    r = M['aro']; g = M['vidro']
    an = [em_z(superelipse(r['ia'] - 0.15, r['ib'] - 0.15, r['in']), r['z'] - 2.5, r['y'])]
    for q in np.linspace(0, 1, 14)[:-1]:
        s = np.cos(q * np.pi / 2) if q > 0 else 1
        z = r['z'] + 0.2 + (g['topo'] - r['z'] - 0.2) * (1 - s ** 2) ** 0.8
        an.append(em_z(superelipse((r['ia'] - 0.15) * s, (r['ib'] - 0.15) * s, r['in']), z, r['y']))
    return loft(an)


def z_vidro(x, y):
    """Altura do vidro no ponto (x, y): serve para apoiar a tela, a câmera e o recorte dela."""
    r = M['aro']; g = M['vidro']
    s = ((abs(x) / (r['ia'] - 0.15)) ** r['in'] + (abs(y - r['y']) / (r['ib'] - 0.15)) ** r['in']) ** (1 / r['in'])
    s = np.clip(s, 0, 1)
    return r['z'] + 0.2 + (g['topo'] - r['z'] - 0.2) * (1 - s ** 2) ** 0.8


def recorte_camera():
    """Meia-lua preta no alto do vidro, onde fica a câmera."""
    r = M['aro']; c = M['camera']
    topo = r['y'] + r['ib'] - 0.3
    R = c['recorte']
    a = np.linspace(np.pi, 2 * np.pi, N // 2)
    ex = np.c_[R * np.cos(a), topo + R * 0.95 * np.sin(a)]
    rt = np.c_[np.linspace(R, -R, N - N // 2), np.full(N - N // 2, topo)]
    p = np.concatenate([ex, rt]); m = p.mean(0)
    an = []
    for s, d in ((1, -1.0), (1, 0.12), (0.9, 0.2), (0.5, 0.22)):
        q = m + (p - m) * s
        an.append(np.c_[q, np.array([z_vidro(x, y) for x, y in q]) + d])
    return loft(an)


def lente():
    c = M['camera']; y = c['y']; z = float(z_vidro(0, y)) + 0.15
    return loft([np.c_[r * np.cos(T), y + r * np.sin(T), np.full(N, z + d)] for r, d in ((c['lente'], 0), (c['lente'], 0.25), (c['lente'] * 0.8, 0.45), (c['lente'] * 0.4, 0.6))])


# ---------------------------------------------------------------- fone
def torneado(perfil, s, cy, cz):
    """perfil: lista de (raio, distância do centro da cabeça)."""
    return loft([em_x(r, s * x, cy, cz) for r, x in perfil])


def concha(s):
    f = M['fone']; y, z = f['y'], f['z']; x0 = f['x_aro']; R = f['r_led']
    b = lambda r, x0, x1, k=0.7: [(r - k, x0), (r - k * 0.3, x0 + k * 0.3), (r, x0 + k), (r, x1 - k), (r - k * 0.3, x1 - k * 0.3), (r - k, x1)]
    p = b(R + 0.3, x0 - 1.5, x0 + 2.6) + [(R - 0.6, x0 + 2.65), (R - 0.6, x0 + 3.5)] + b(R - 0.15, x0 + 3.55, x0 + 6.4, 0.7) + [(R - 1.5, x0 + 6.45), (R - 1.5, x0 + 6.8)]
    # tampa em domo: larga junto ao aro e fechando até o disco
    rt, rd, xf = f['r_tampa'], f['r_disco'] + 0.1, f['x_face']; xd = x0 + 7.4
    p += [(rt - 0.5, x0 + 6.85), (rt, xd)] + [(rd + (rt - rd) * np.cos(a), xd + (xf - xd) * np.sin(a)) for a in np.linspace(0, np.pi / 2, 14)[1:-1]] + [(rd + 0.25, xf), (rd, xf - 0.05), (rd - 0.05, xf - 0.7), (2, xf - 0.7)]
    return torneado(p, s, y, z)


def anel_prata(s):
    f = M['fone']; x = f['x_aro']; r = f['r_aro']
    return loft([em_x(q, s * d, f['y'], f['z']) for q, d in ((r - 0.6, x - 4), (r, x - 1.4), (r - 0.1, x - 0.5), (r - 0.5, x), (r - 1.2, x + 0.3), (r - 2.4, x + 0.35), (r - 3.4, x + 0.1), (r - 3.4, x - 4))], True)


def anel_led(s):
    f = M['fone']; x = f['x_aro'] + 3.08; r = f['r_led'] - 0.3
    return loft([em_x(r + 0.42 * np.cos(a), s * (x + 0.42 * np.sin(a)), f['y'], f['z']) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)], True)


def disco(s):
    f = M['fone']; x = f['x_face']; r, i = f['r_disco'], f['r_furo']
    return loft([em_x(q, s * d, f['y'], f['z']) for q, d in ((r, x - 1), (r, x - 0.15), (r - 0.2, x), (i + 0.2, x), (i, x - 0.15), (i, x - 1))], True)


def miolo(s):
    f = M['fone']; x = f['x_face'] - 0.45; i = f['r_furo'] - 0.05
    return torneado([(i, x - 0.6), (i, x), (i * 0.75, x - 0.12), (i * 0.4, x - 0.2)], s, f['y'], f['z'])


def curva_arco(k=900):
    a = M['arco']
    t = np.linspace(0, np.pi, k)
    c, s = np.cos(t), np.sin(t)
    p = np.c_[a['a'] * np.sign(c) * abs(c) ** (2 / a['n']), a['y'] + a['b'] * s ** (2 / a['n'])]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    q = np.linspace(0, d[-1], 420)
    p = np.c_[np.interp(q, d, p[:, 0]), np.interp(q, d, p[:, 1])]
    g = np.gradient(p, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]
    return p, np.c_[g[:, 1], -g[:, 0]]            # pontos e normal para fora


def faixa(sel, folga=0.0):
    """Faixa achatada do arco: larga em cima, alarga ao entrar na concha."""
    a = M['arco']; f = M['fone']
    p, nn = curva_arco()
    if nn[len(nn) // 2, 1] < 0: nn = -nn
    an = []
    for i in np.flatnonzero(sel(p)):
        y = p[i, 1]
        w = a['larg'] / 2 + folga
        # em colher: abre em curva e continua no domo da tampa até a beira do disco, sem degrau
        rd, rt = f['r_disco'] + 0.1, f['r_tampa']; u = y - f['y']
        q = np.clip((rd + 13 - u) / 13.0, 0, 1); q = q * q * (3 - 2 * q)
        w = w + (np.sqrt(rt ** 2 - rd ** 2) + 0.2 - w) * q ** 1.1
        e = a['esp'] + folga
        c = retangulo(-w, w, -e, folga, min(0.9, e / 2)); c = espalhar(np.r_[c, c[:1]])
        r = np.clip((np.hypot(c[:, 0], rd) - rd) / (rt - rd), 0, 1)
        cai = (f['x_face'] - f['x_aro'] - 7.4) * (1 - np.sqrt(1 - r ** 2))
        c[:, 1] += q * ((f['x_face'] - 0.06 + 0.3 * np.clip((u - rd) / 5, 0, 1) - abs(p[i, 0])) - cai)
        an.append(np.c_[p[i, 0] + nn[i, 0] * c[:, 1], p[i, 1] + nn[i, 1] * c[:, 1], a['z'] + c[:, 0]])
    # anel extra colado na ponta: a tampa da ponta não escurece a borda no programa
    for k, ordem, dy in ((0, 0, 1), (-1, len(an) + 1, 1)):
        ponta = an[k].copy(); ponta[:, 1] -= 0.03 * dy; ponta[:, 0] -= np.sign(ponta[:, 0]) * 0.02; an.insert(ordem, ponta)
    return loft(an)


def arco_fone():
    f = M['fone']
    return faixa(lambda p: p[:, 1] >= f['y'] + f['r_disco'] + 0.15)


def faixa_verde(s):
    a = M['arco']
    return faixa(lambda p: (p[:, 0] * s >= a['verde0']) & (p[:, 0] * s <= a['verde1']) & (p[:, 1] > a['y'] + 20), 0.12)


# ---------------------------------------------------------------- pernas e pés
def perna(s):
    """Arco que abraça o pé: placa da frente e de trás com ponta redonda, ligadas embaixo da cabeça. Friso fino na placa da frente."""
    p = M['perna']; x, w, e = p['x'], p['larg'] / 2, p['esp']; zf, zt, y1, yc = p['frente'], p['tras'], p['topo'], p['ponta']
    ms = []
    # perfil em U visto de lado, varrido de ponta a ponta: cada seção é um retângulo de cantos redondos
    R = p['raio']
    ys = np.r_[yc - w + w * (1 - np.cos(np.linspace(0, np.pi / 2, 26)))[1:], np.linspace(yc, y1 - R, 24)[1:]]
    cam = [(zf - e / 2, y, 0.0) for y in ys]
    for t in np.linspace(0, np.pi / 2, 22)[1:]:
        cam.append((zf - R + (R - e / 2) * np.cos(t), y1 - R + (R - e / 2) * np.sin(t), t))
    cam += [(z, y1 - e / 2, np.pi / 2) for z in np.linspace(zf - R, zt + R, 16)[1:]]
    for t in np.linspace(np.pi / 2, np.pi, 22)[1:]:
        cam.append((zt + R + (R - e / 2) * np.cos(t), y1 - R + (R - e / 2) * np.sin(t), t))
    cam += [(zt + e / 2, y, np.pi) for y in ys[::-1][1:]]
    an = []
    for z, y, t in cam:
        lw = w if y >= yc else np.sqrt(max(w * w - (yc - y) ** 2, 0.02))
        c = retangulo(-lw, lw, -e / 2, e / 2, 0.75)
        nz, ny = np.cos(t), np.sin(t)
        an.append(np.c_[s * x + c[:, 0], y + ny * c[:, 1], z + nz * c[:, 1]])
    return loft(an)


def friso(s):
    """Linha fina que contorna a placa da frente (em peça à parte, um pouco afundada na cor escura)."""
    p = M['perna']; w = p['larg'] / 2 - 1.15; z = p['frente'] + 0.03; x = s * p['x']; yt = p['topo'] - p['raio'] - 0.5; yc = p['ponta']
    a = np.linspace(np.pi, 2 * np.pi, 60)
    lin = np.concatenate([np.c_[np.full(20, -w), np.linspace(yt, yc, 20)], np.c_[w * np.cos(a), yc + w * np.sin(a)][1:-1], np.c_[np.full(20, w), np.linspace(yc, yt, 20)]])
    g = np.gradient(lin, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]; nn = np.c_[g[:, 1], -g[:, 0]]
    q = np.linspace(0, 2 * np.pi, 8, endpoint=False)
    return loft([np.c_[x + l[0] + n[0] * 0.17 * np.cos(q), l[1] + n[1] * 0.17 * np.cos(q), z + 0.06 * np.sin(q)] for l, n in zip(lin, nn)])


def led_pe(s):
    p = M['perna']; z = p['frente']
    return loft([em_z(retangulo(s * p['x'] - w, s * p['x'] + w, p['led'] - h, p['led'] + h, w), z + d) for w, h, d in ((0.75, 1.75, -0.5), (0.75, 1.75, 0.05), (0.55, 1.55, 0.12))])


def em_y(c, y):
    return np.c_[c[:, 0], np.full(len(c), y), c[:, 1]]


def pe(s):
    q = M['pe']; b = M['bloco']
    lad = lambda i, o: (i, o) if s > 0 else (-o, -i)
    an = []
    # por dentro: vão do servo do tornozelo, aberto embaixo (a sola fecha)
    g = M['parede']['pe']; topo = b['topo'] - g - 0.3
    for r_, y in ((9, topo), (4, topo), (1.2, topo - 0.4), (0, topo - 1.6), (0, q['aba']), (0, q['sola'])):
        x0, x1 = lad(b['dentro'] + g + 0.6 + r_, b['fora'] - g - b['saida'] - r_); an.append(em_y(retangulo(x0, x1, b['tras'] + g + r_, b['frente'] - g - r_, max(b['raio_v'] - g, 1)), y))
    def aba(rec, y):
        x0, x1 = lad(q['dentro'] + rec, q['fora'] - rec); an.append(em_y(retangulo(x0, x1, q['tras'] + rec, q['frente'] - rec, q['raio'] - rec), y))
    aba(1.0, q['sola']); aba(0.1, q['sola'] + 0.05); aba(0, q['sola'] + 0.6)
    ha = q['aba']
    for t in np.linspace(0, np.pi / 2, 9): aba(2.0 * (1 - np.cos(t)), ha - 2.0 + 2.0 * np.sin(t))
    # degrau fininho e o bloco com cantos bem redondos
    def bl(rec, y, r):
        k = (y - ha) / (b['topo'] - ha) * b['saida']
        x0, x1 = lad(b['dentro'] + rec + k * 0.6, b['fora'] - rec - k); an.append(em_y(retangulo(x0, x1, b['tras'] + rec + k * 0.5, b['frente'] - rec - k * 0.5, r), y))
    r = b['raio']; rv = b['raio_v']
    bl(-1.3, ha + 0.02, rv + 1); bl(-1.2, ha + 0.45, rv + 1); bl(-0.7, ha + 0.75, rv + .6); bl(-0.2, ha + 1.1, rv + .2); bl(0, ha + 1.7, rv)
    for y in np.linspace(ha + 2.2, b['topo'] - r - 0.6, 8): bl(0, y, rv)
    for t in np.linspace(0, np.pi / 2, 14): bl(r * (1 - np.cos(t)), b['topo'] - 0.6 - r + r * np.sin(t), rv)
    for rec, d in ((r + 3, 0.28), (r + 6, 0.48), (r + 9, 0.58)): bl(rec, b['topo'] - 0.6 + d, max(rv - (rec - r) * .3, 1))
    return loft(an)


def sola(s):
    q = M['pe']
    an = []
    for rec, y in ((1.6, 0), (0.7, 0.12), (0.15, 0.6), (0, 1.1), (0, q['sola'] - 0.15), (0.25, q['sola']), (1.0, q['sola'] + 0.03)):
        x0, x1 = (q['dentro'] + rec, q['fora'] - rec) if s > 0 else (-q['fora'] + rec, -q['dentro'] - rec)
        an.append(em_y(retangulo(x0, x1, q['tras'] + rec, q['frente'] - rec, q['raio'] - rec), y))
    return loft(an)


def microfones():
    """Quatro furos no alto da cabeça (peças escuras rentes à casca)."""
    m = M['microfones']; c = M['cabeca']; ms = []
    for sx in (-1, 1):
        for z in (m['z_frente'], m['z_tras']):
            d = (c['meio'] - z) / (c['meio'] - c['tras']) if z < c['meio'] else (z - c['meio']) / (c['fim'] - c['meio']); e = c['m_tras'] if z < c['meio'] else c['m_frente']
            k = (1 - d ** e) ** (1 / e); y = c['y'] + c['b'] * k * (1 - (m['x'] / (c['a'] * k)) ** c['n']) ** (1 / c['n'])
            ms.append(loft([np.c_[sx * m['x'] + r * np.cos(T), np.full(N, y + h), z + r * np.sin(T)] for r, h in ((m['r'], -1.5), (m['r'], 0.1), (m['r'] * .6, 0.12))]))
    return juntar(*ms)


# ---------------------------------------------------------------- skate de carga (foto emo_original_skate.png)
def borda_skate(rec, dy, n=None):
    """Contorno do skate visto de cima, com a ponta de um lado subindo."""
    k = M['skate']; a = (k['x1'] - k['x0']) / 2 - rec
    # a ponta que sobe é mais redonda que a outra
    t = np.linspace(0, 2 * np.pi, 4000); C, S = np.cos(t), np.sin(t); e = 2 / (n or np.where(C < 0, k['n_ponta'], k['n']))
    c = espalhar(np.c_[a * np.sign(C) * abs(C) ** e, (k['meia_larg'] - rec) * np.sign(S) * abs(S) ** e])
    X = (k['x0'] + k['x1']) / 2 + c[:, 0]
    y = k['topo'] + dy + k['sobe'] * np.maximum(0, (k['x_dobra'] - X) / (k['x_dobra'] - k['x0'])) ** k['curva']
    return np.c_[X, y, k['z'] + c[:, 1]]


def skate_tabua():
    k = M['skate']; h = k['friso']
    an = [borda_skate(r, d) for r, d in ((30, 0), (20, 0), (10, 0), (1.6, 0), (1.45, -0.25), (1.45, -h + 0.4), (1.8, -h + 0.1))]
    corpo = lambda r, d: np.clip(borda_skate(r, 0, 3.2) * [1, 0, 1], [-66 + (r - 4), -99, -99], [59 - (r - 4), 99, 99]) + [0, d, 0]
    # o corpo de baixo é reto no fundo e acompanha a tábua em cima
    top = borda_skate(4, -h); k0 = corpo(4, 0); xc = (k['x0'] + k['x1']) / 2
    sobe = k['topo'] - h + 0.5 * k['sobe'] * np.maximum(0, (k['x_dobra'] - k0[:, 0]) / (k['x_dobra'] - k['x0'])) ** k['curva']
    an += [np.c_[k0[:, 0], sobe - 0.1, k0[:, 2]]]
    for r, d in ((4.4, 0.35), (5.2, 0.75), (6.3, 0.94), (7.6, 1.0), (20, 1.0), (30, 1.0)):
        q = corpo(r, 0); an.append(np.c_[q[:, 0], sobe * (1 - d) + k['fundo'] * d, q[:, 2]])
    return loft(an)


def skate_borda():
    h = M['skate']['friso']
    return loft([borda_skate(r, d) for r, d in ((1.5, -0.3), (1.35, 0.05), (0.9, 0.16), (0.35, 0), (0.03, -0.5), (0, -h * 0.5), (0.1, -h + 0.5), (0.5, -h + 0.1), (1.0, -h), (1.5, -h + 0.2))], True)


def skate_almofadas():
    q = M['pe']; k = M['skate']
    return juntar(*[loft([em_y(retangulo(min(s * 9, s * 42), max(s * 9, s * 42), -26, 21, 6), k['topo'] + d) for d in (-1.6, -0.35)]) for s in (-1, 1)])


PECAS = {'skate_tabua': skate_tabua, 'skate_borda': skate_borda, 'skate_almofadas': skate_almofadas, 'cabeca_casca': cabeca, 'aro_prateado': aro, 'vidro_frontal': vidro, 'camera_recorte': recorte_camera, 'camera_lente': lente, 'microfones': microfones,
         'fone_arco': arco_fone, 'fone_faixas_verdes': lambda: faixa_verde(-1), 'fone_faixas_verdes_2': lambda: faixa_verde(1)}
for L, s in (('e', -1), ('d', 1)):
    for n, fn in (('fone_concha', concha), ('fone_aro_prata', anel_prata), ('fone_anel_led', anel_led), ('fone_disco', disco), ('fone_miolo', miolo), ('perna', perna), ('perna_friso', friso), ('pe_led', led_pe), ('pe_base', pe), ('pe_sola', sola)):
        PECAS[f'{n}_{L}'] = lambda fn=fn, s=s: fn(s)


def preparar_visor(v, f):
    """Elimina somente colapsos de arestas IDENTICAS na precisao do visor.
    Sem tolerancia espacial, deslocamento de vertices, simplificacao ou fusao
    entre componentes que apenas coincidam. Falha se a superficie restante
    deixar de ser fechada e orientavel. O formato de exportacao permanece f4/u4.
    """
    v = np.ascontiguousarray(v, dtype='<f4')
    f = np.ascontiguousarray(f, dtype='<u4')
    if (v.ndim != 2 or v.shape[1] != 3 or f.ndim != 2 or f.shape[1] != 3
            or not len(v) or not len(f) or not np.isfinite(v).all()
            or int(f.max()) >= len(v)):
        raise ValueError('malha invalida')
    # O problema nasce de aneis coincidentes ou extremos repetidos no contorno.
    # Identificar apenas arestas colapsadas que pertencem a um triangulo.
    edges = np.concatenate((f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]))
    same = np.all(v[edges[:, 0]] == v[edges[:, 1]], axis=1)
    if not np.any(same):
        return v, f
    parent = np.arange(len(v), dtype=np.int64)

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b in edges[same]:
        a, b = root(int(a)), root(int(b))
        if a != b:
            parent[max(a, b)] = min(a, b)
    mapped = np.array([root(i) for i in range(len(v))])
    idx = mapped[f]
    keep = ((idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2])
            & (idx[:, 2] != idx[:, 0]))
    # Todos descartados devem ser colapsos exatos, nunca laminas finas.
    removed = v[f[~keep]]
    if len(removed) and np.any(np.cross(removed[:, 1] - removed[:, 0],
                                        removed[:, 2] - removed[:, 0]) != 0):
        raise ValueError('colapso modificaria superficie')
    sel = np.unique(mapped)
    new_v = v[sel]
    remap = np.full(len(v), -1, dtype=np.int64)
    remap[sel] = np.arange(len(sel))
    new_f = remap[idx[keep]].astype('<u4')
    if not len(new_f) or len(new_v) < 4:
        raise ValueError('colapso eliminaria malha')
    tri = new_v[new_f].astype(np.float64)
    if np.any(np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0],
                                     tri[:, 2] - tri[:, 0]), axis=1) < 2e-10):
        raise ValueError('degeneracao remanescente: revisar anel')
    oriented = np.concatenate((new_f[:, [0, 1]], new_f[:, [1, 2]], new_f[:, [2, 0]]))
    _, inv, count = np.unique(np.sort(oriented, axis=1), axis=0,
                              return_inverse=True, return_counts=True)
    balance = np.bincount(inv, weights=np.where(oriented[:, 0] < oriented[:, 1], 1, -1))
    if np.any(count != 2) or np.any(balance != 0):
        raise ValueError('colapso abriu buracos ou alterou orientacao')
    if not np.array_equal(new_v[new_f], v[f[keep]]):
        raise ValueError('colapso alterou triangulos nao degenerados')
    return new_v, new_f


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for nome, fn in PECAS.items():
        v, f = preparar_visor(*fn())
        json.dump({'nome': nome, 'n_vertices': len(v), 'n_triangulos': len(f), 'posicoes': base64.b64encode(v.astype('<f4').tobytes()).decode(), 'indices': base64.b64encode(f.astype('<u4').tobytes()).decode()}, open(os.path.join(out, nome + '.visor.json'), 'w'))
        print(f'{nome:22} {len(v):6} vértices  X {v[:,0].min():6.1f} {v[:,0].max():6.1f}  Y {v[:,1].min():6.1f} {v[:,1].max():6.1f}  Z {v[:,2].min():6.1f} {v[:,2].max():6.1f}')
