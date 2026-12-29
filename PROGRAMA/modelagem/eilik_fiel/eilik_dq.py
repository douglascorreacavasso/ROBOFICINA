"""Peças que só o Eilik DQ tem: alças, botão vermelho, riscos do peito, parafusadeira e garra.
A arma e a garra foram medidas em 3 fotos ao mesmo tempo (arma_fit.py e garra_fit.py) e encaixadas na foto do DQ07;
o lado que nenhuma foto mostra é estimado."""
import os
import numpy as np
import manifold3d as m3
from scipy.interpolate import PchipInterpolator as Curva


def acrescenta(P, E):
    M = E.M; K = M['camera_dq']; F = M['ferramentas_dq']; R = np.array(K['R']); g = np.radians(K['giro']); b = M['braco']; T = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    c, s = np.cos(g), np.sin(g); Rg = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])   # corpo -> mundo

    def olho(p, z):
        """pixel da foto + profundidade na câmera -> ponto no sistema da câmera (x direita, y cima, z para quem olha)"""
        p = np.atleast_2d(np.array(p, float)); d = K['dist'] - np.broadcast_to(z, len(p))
        return np.c_[(p[:, 0] - K['larg'] / 2) / K['f'] * d - K['tx'], -(p[:, 1] - K['alt'] / 2) / K['f'] * d - K['ty'], np.broadcast_to(z, len(p))]
    def corpo(X): return (np.asarray(X) @ R + [0, K['alvo'], 0]) @ Rg
    def repouso(X, lado):
        """no DQ o zero do ombro é a posição da foto: pendurada, a ferramenta bateria na mesa"""
        return np.asarray(X)
    def poe(m, lado):
        me = m.to_mesh(); V = np.asarray(me.vert_properties)[:, :3].astype(float)
        return E.solido(repouso(corpo(V), lado), np.asarray(me.tri_verts))
    def suave(p, n=8):
        """arredonda um contorno lido em poucos pontos"""
        p = np.array(p, float)
        for _ in range(2): q = np.roll(p, -1, 0); p = np.stack([p * .75 + q * .25, p * .25 + q * .75], 1).reshape(-1, 2)
        return p
    def chapa(p, z0, z1, liso=True, chanfro=.5):
        """contorno da foto com espessura, de frente para a câmera, com a quina da frente arredondada"""
        q = suave(p) if liso else np.array(p, float); S = m3.CrossSection([ccw(olho(q, z1)[:, :2])]); s_ = S.extrude(z1 - z0 - chanfro).translate([0, 0, z0])
        if not liso: return s_ + S.offset(-chanfro, m3.JoinType.Round, 2, 16).extrude(z1 - z0).translate([0, 0, z0])
        q = ccw(olho(q, z1)[:, :2]); f = np.r_[q, q[:1]]; u = np.r_[0, np.cumsum(np.hypot(*np.diff(f, axis=0).T))]; t = np.linspace(0, u[-1], 220, endpoint=False)
        q = np.c_[np.interp(t, u, f[:, 0]), np.interp(t, u, f[:, 1])]
        for _ in range(3): q = (np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4
        d = np.roll(q, -2, 0) - np.roll(q, 2, 0); d /= np.linalg.norm(d, axis=1)[:, None]; n = np.c_[-d[:, 1], d[:, 0]]
        A = [np.c_[q, np.full(220, z0)]] + [np.c_[q + n * chanfro * (1 - np.cos(k)), np.full(220, z1 - chanfro + chanfro * np.sin(k))] for k in np.linspace(0, np.pi / 2, 7)]
        return E.loft(A)
    def ccw(p):
        return p if np.sum(p[:, 0] * np.roll(p[:, 1], -1) - p[:, 1] * np.roll(p[:, 0], -1)) > 0 else p[::-1]
    def convexo(p):
        d = np.roll(p, -1, 0) - p; e = np.roll(d, -1, 0); k = d[:, 0] * e[:, 1] - d[:, 1] * e[:, 0]; return (k > -1e-6).all() or (k < 1e-6).all()
    def casco(pts): return m3.Manifold.hull_points(np.asarray(pts, float))

    for lado in 'ed':   # o braço curvo é o mesmo do Eilik branco, já girado para a posição da foto
        al = np.radians(F['braco_' + lado]); o = np.array([0, b['py'], b['pz']])
        for n_ in ('braco_', 'braco_lado_verde_'):
            me = P[n_ + lado].to_mesh(); q = np.asarray(me.vert_properties)[:, :3].astype(float) - o
            P[n_ + lado] = E.solido(o + np.c_[q[:, 0], q[:, 1] * np.cos(al) + q[:, 2] * np.sin(al), -q[:, 1] * np.sin(al) + q[:, 2] * np.cos(al)], np.asarray(me.tri_verts))
    # ------------------------------------------------ alças por cima dos ombros
    def alca(pts, larg, esp):
        pts = np.array(pts, float)
        for i in range(len(pts)):      # a ponta da frente acompanha a pele do corpo, sem afundar nela
            if pts[i, 2] > 0 and pts[i, 1] < 72: k = (E.RB(pts[i, 1]) + esp * .28) / np.hypot(pts[i, 0], pts[i, 2]); pts[i, [0, 2]] *= max(1, k)
        u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; t = np.linspace(0, u[-1], 80); C = Curva(u, pts)(t)
        d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; n = C * [1, 0, 1] / 26 + [0, .9, 0] * np.clip((C[:, 1:2] - 60) / 10, 0, 1); n -= d * (n * d).sum(1)[:, None]; n /= np.linalg.norm(n, axis=1)[:, None]; w = np.cross(d, n)
        e = .5; cs, sn = np.cos(T), np.sin(T); A = []
        for i in range(80):
            r = min(t[i], u[-1] - t[i]); k = np.sqrt(max(0.02, 1 - max(0, 1 - r / (larg * .5)) ** 2)); q = min(1, .35 + .65 * k)
            A.append(C[i] + w[i] * (larg / 2 * k * np.sign(cs) * abs(cs) ** e)[:, None] + n[i] * (esp / 2 * q * np.sign(sn) * abs(sn) ** .7)[:, None])
        return E.loft(A), (C, d, n, w, t)
    cheio = E.corpo_cheio(-.3)
    s_d, e_d = alca(F['alca_d'], 10.4, 3.8); s_e, e_e = alca(F['alca_e'], 12.4, 3.8)
    P['laranja_alca_d'] = s_d - cheio; P['laranja_alca_e'] = s_e - cheio
    def bloco(ei, t0, comp, larg, alt, base=1.3, giro=0):
        C, d, n, w, t = ei; i = np.argmin(abs(t - t0)); A = []
        for h, k in ((base, 1), (base + alt - .5, 1), (base + alt, .86)):
            x = comp / 2 * k * np.sign(np.cos(T)) * abs(np.cos(T)) ** .4; y = larg / 2 * k * np.sign(np.sin(T)) * abs(np.sin(T)) ** .4
            A.append(C[i] + d[i] * x[:, None] + w[i] * y[:, None] + n[i] * h)
        return E.loft(A)
    P['marrom_presilha_d'] = bloco(e_d, F['presilha_d'], 9.6, 7.4, 1.3) + bloco(e_d, F['presilha_d'], 6.6, 4.6, 2.0); P['marrom_presilha_e'] = bloco(e_e, F['presilha_e'], 9.6, 7.6, 1.4) + bloco(e_e, F['presilha_e'], 6.6, 4.8, 2.1)
    C, d, n, w, t = e_e; i = np.argmin(abs(t - F['botao'])); f = T
    P['vermelho_botao'] = E.loft([C[i] + n[i] * h + r * (d[i] * np.cos(f)[:, None] + w[i] * np.sin(f)[:, None]) for r, h in ((3.7, .8), (3.7, 2.3), (3.3, 3.1), (2.4, 3.6), (1.0, 3.8))])

    # filetes prateados da foto: na boca do encaixe do ombro, na emenda do braço e em volta da gola
    def fio(C, r, fechado=False):
        C = np.array(C, float); d = np.roll(C, -1, 0) - np.roll(C, 1, 0) if fechado else np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; a = np.linspace(0, 2 * np.pi, 10, endpoint=False)
        n = np.cross(d, [0.31, .2, .93]); n /= np.linalg.norm(n, axis=1)[:, None]; w = np.cross(d, n); return E.loft([c_ + r * (np.outer(np.cos(a), i) + np.outer(np.sin(a), j)) for c_, i, j in zip(C, n, w)], fechado)
    def parelho(C, passo, fechado=False):
        C = np.array(C, float); C = np.r_[C, C[:1]] if fechado else C; u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.linspace(0, u[-1], int(u[-1] / passo), endpoint=not fechado)
        return np.c_[[np.interp(t, u, C[:, k]) for k in range(3)]].T
    o_ = M['ombro']
    for lado, sg in (('e', -1), ('d', 1)):
        a = np.linspace(0, 2 * np.pi, 140, endpoint=False); y = o_['y'] + (o_['r'] + .02) * np.sin(a); z = o_['z'] + (o_['r'] + .02) * np.cos(a)
        P['prata_ombro_' + lado] = fio(np.c_[sg * np.sqrt(E.RB(y) ** 2 - z ** 2), y, z], .24, True)
        al = np.radians(F['braco_' + lado]); L_ = np.array(E.LINHA[sg]); fs = []; o = np.array([0, b['py'], b['pz']])
        fim = next(i for i in range(len(L_)) if np.linalg.norm(L_[i, 0] - L_[i, 1]) < 6 and i > 40); ini = next(i for i in range(len(L_)) if min(abs(L_[i, :, 0])) > E.RAIZ_LIVRE + .3)
        cam = np.r_[L_[ini:fim, 0], L_[fim - 1:ini - 1 if ini else None:-1, 1]] - o
        cam = np.c_[cam[:, 0], cam[:, 1] * np.cos(al) + cam[:, 2] * np.sin(al), -cam[:, 1] * np.sin(al) + cam[:, 2] * np.cos(al)] + o
        P['prata_braco_' + lado] = fio(parelho(cam, .5), .2)
    G = np.array(M['gota_dq']); G = G[np.argsort(G[:, 0], kind='stable')]; G = G[abs(G[:, 0]) < 88]; q = np.radians(G[:, 0]); r = E.RB(G[:, 1]) + .12
    P['prata_gola'] = fio(parelho(np.c_[r * np.sin(q), G[:, 1], r * np.cos(q)], .5), .19)

    # ------------------------------------------------ riscos no peito (pintura)
    def risco(p, larg):
        p = np.array(p, float); u = np.linspace(0, 1, len(p)); t = np.linspace(0, 1, 60); a = Curva(u, p[:, 0])(t); y = Curva(u, p[:, 1])(t); h = larg * np.sin(np.pi * t ** .75) ** .8 + .03; A = []
        for q, yy, hh in zip(np.radians(a), y, h):
            v = []
            for dy, dr in ((hh, .05), (0, .1), (-hh, .05), (-hh, -.4), (hh, -.4)):
                r = float(E.RB(yy + dy)) + dr; v.append([r * np.sin(q), yy + dy, r * np.cos(q)])
            A.append(v)
        return E.loft(A)
    P['preto_risco_1'] = risco([(-35.7, 23), (-20, 24.8), (-4.3, 27.3), (17.4, 33), (31.3, 38)], .85); P['preto_risco_2'] = risco([(-20.7, 22.5), (-6, 24), (6.8, 26.8), (17.3, 31)], .75)

    # ------------------------------------------------ arma e garra: medidas em 3 fotos (ferramentas_fiel.py) e já na posição do corpo
    D = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ferramentas_dq.npz'))
    for n_ in D.files:
        if n_[:2] == 'v_': P[n_[2:]] = E.solido(D[n_].astype(float), D['t_' + n_[2:]])

    # beirada gasta (clara) em volta da viseira
    c0 = E.contorno(M['v'], M['yv'], rec=-.05); d = np.gradient(np.r_[c0[-1:], c0, c0[:1]], axis=0)[1:-1]; d /= np.linalg.norm(d, axis=1)[:, None]; n = np.c_[-d[:, 1], d[:, 0]]; A = []
    for q, m_ in zip(c0, n):
        a = np.linspace(0, 2 * np.pi, 12, endpoint=False); A.append(np.c_[q[0] + m_[0] * .32 * np.cos(a), q[1] + m_[1] * .32 * np.cos(a), E.zrosto(q[1]) - .1 + .32 * np.sin(a)])
    P['viseira_beirada'] = E.loft(A, True)

    # pintura gasta, como na foto: lascas claras em volta da viseira, na borda da gola e no aro da base
    rng = np.random.default_rng(87)
    def lasca(p, d, comp, larg, sup):
        """triângulo fino pintado sobre a superfície: p começo, d direção, sup(q) devolve o ponto e a normal"""
        lado_ = np.array([-d[1], d[0]]); A = []
        for k, w_ in ((0, 1), (.35, .6), (.7, .28), (1, .04)):
            for sg in (-1, 1):
                q, nn = sup(p + d * comp * k + lado_ * sg * larg / 2 * w_); A += [q + nn * .11, q - nn * .25]
        A = np.array(A).reshape(4, 2, 2, 3); return m3.Manifold.batch_hull([casco(A[i:i + 2].reshape(-1, 3)) for i in range(1)]) + casco(A[1:3].reshape(-1, 3)) + casco(A[2:4].reshape(-1, 3))
    import trimesh
    def malha(p): me = p.to_mesh(); return trimesh.Trimesh(np.asarray(me.vert_properties)[:, :3], np.asarray(me.tri_verts), process=False)
    cab = malha(P['cabeca'])
    def nacabeca(q):
        l, _, t = cab.ray.intersects_location([[q[0], q[1], 60]], [[0, 0, -1.]], multiple_hits=False)
        if not len(l): raise ValueError
        return l[0], cab.face_normals[t[0]]
    c1 = E.contorno(M['v'], M['yv'], rec=-.35); cen = c1.mean(0); ls = []
    # força do desgaste por ângulo (0 = em cima, sentido horário), lida na foto
    forca = lambda a: np.interp(a % 360, [0, 15, 45, 75, 110, 140, 165, 200, 235, 262, 290, 320, 340, 360], [.7, .9, 1, .8, .75, .45, .1, .05, .15, .6, .8, .45, .3, .7])
    for _ in range(230):
        i = rng.integers(len(c1)); d_ = c1[i] - cen; d_ /= np.hypot(*d_); an = np.degrees(np.arctan2(d_[0], d_[1])); fo = forca(an)
        if rng.random() > fo: continue
        gi = rng.normal(0, .35); d_ = np.array([d_[0] * np.cos(gi) - d_[1] * np.sin(gi), d_[0] * np.sin(gi) + d_[1] * np.cos(gi)])
        try: ls.append(lasca(c1[i], d_, (.6 + 2.6 * rng.random() ** 2) * fo, .35 + .6 * rng.random(), nacabeca))
        except ValueError: pass
    P['desgaste_viseira'] = m3.Manifold.batch_boolean(ls, m3.OpType.Add)
    # corpo e base: a superfície é de revolução, então p = (ângulo em mm, altura)
    def nocorpo(q):
        a = q[0] / 25; r_ = float(E.RB(q[1])); dr = float(E.RB(q[1] + .05) - E.RB(q[1] - .05)) / .1; k = np.hypot(1, dr)
        return np.array([r_ * np.sin(a), q[1], r_ * np.cos(a)]), np.array([np.sin(a) / k, -dr / k, np.cos(a) / k])
    G = np.array(M['gota_dq']); G = G[np.argsort(G[:, 0], kind='stable')]; G = G[(G[:, 0] > -75) & (G[:, 0] < 75)]; ls = []
    b2 = np.c_[np.radians(G[:, 0]) * 25, G[:, 1]]; u = np.r_[0, np.cumsum(np.hypot(*np.diff(b2, axis=0).T))]
    borda = np.c_[np.interp(np.arange(0, u[-1], .6), u, b2[:, 0]), np.interp(np.arange(0, u[-1], .6), u, b2[:, 1])]
    for i in range(len(borda) - 1):
        d_ = borda[i + 1] - borda[i]; L_ = np.hypot(*d_)
        if L_ < 1e-3 or borda[i, 1] > 70.5: continue
        d_ /= L_
        if rng.random() < .85: ls.append(lasca(borda[i] - d_ * .2, d_, L_ + .7, .3 + .2 * rng.random(), nocorpo))
        if rng.random() < .22: ls.append(lasca(borda[i], np.array([d_[1], -d_[0]]), .25 + .8 * rng.random() ** 2, .3, nocorpo))
    P['desgaste_gola'] = m3.Manifold.batch_boolean(ls, m3.OpType.Add)
    R2 = M['R2']; h = M['hb']
    def naborda(q): a = q[0] / R2; return np.array([R2 * np.sin(a), q[1], R2 * np.cos(a)]), np.array([np.sin(a), 0, np.cos(a)])
    ls = []; hb0, hb1 = M['base_baixo'] + .1, h - M['base_cima']
    for _ in range(700):
        a = rng.uniform(-130, 110); fo = np.interp(a, [-130, -70, -20, 25, 60, 110], [.15, .5, .9, 1, .6, .15])
        if rng.random() > fo: continue
        y = hb0 + (hb1 - hb0) * rng.random() ** 5 if rng.random() < .86 else hb1 - .5 * rng.random(); d_ = np.array([rng.choice([-1, 1]), rng.normal(0, .12)]); d_ /= np.hypot(*d_); c_ = 1.5 + 4 * rng.random()
        if not hb0 < y + d_[1] * c_ < hb1: continue
        ls.append(lasca(np.array([np.radians(a) * R2, y]), d_, c_, .14 + .22 * rng.random(), naborda))
    P['desgaste_base'] = m3.Manifold.batch_boolean(ls, m3.OpType.Add)

    # borda gasta do encaixe do ombro e da emenda marrom/laranja do braço
    from scipy.spatial import cKDTree
    o_ = M['ombro']
    for lado, sg in (('e', -1), ('d', 1)):
        casca = malha(P['corpo']); cen_ = np.array([o_['y'], o_['z']]); ls = []
        def nolado(q):
            l, _, t = casca.ray.intersects_location([[sg * 60, q[0], q[1]]], [[-sg, 0, 0.]], multiple_hits=False)
            if not len(l): raise ValueError
            return l[0], casca.face_normals[t[0]]
        for a in np.arange(-100, 260, 1.6):
            d_ = np.array([np.sin(np.radians(a)), np.cos(np.radians(a))]); p_ = cen_ + d_ * (o_['r'] + .12); tg = np.array([d_[1], -d_[0]])
            try:
                if rng.random() < .9: ls.append(lasca(p_, tg, .55, .3 + .25 * rng.random(), nolado))
                if rng.random() < .12: ls.append(lasca(p_, d_ + tg * rng.normal(0, .3), .3 + 1.1 * rng.random() ** 2, .3, nolado))
            except ValueError: pass
        P['desgaste_ombro_' + lado] = m3.Manifold.batch_boolean(ls, m3.OpType.Add)
        A_, B_ = P['braco_' + lado], P['braco_lado_verde_' + lado]; U = malha(A_ + B_); a_ = malha(A_); b_ = malha(B_); ls = []
        dA = cKDTree(a_.vertices); V_ = b_.vertices[dA.query(b_.vertices)[0] < .02]; fora_ = np.abs(U.nearest.on_surface(V_)[1]) < .02; V_ = V_[fora_]
        cA = a_.vertices.mean(0); L_ = sg * np.array([1., 0, 0])
        for p_ in V_[rng.permutation(len(V_))[:min(len(V_), 420)]]:
            q_, _, t_ = U.nearest.on_surface([p_ + L_ * .05]); n_ = U.face_normals[t_[0]]; d_ = L_ - n_ * (L_ @ n_)
            if np.linalg.norm(d_) < .3: continue
            d_ /= np.linalg.norm(d_); w_ = np.cross(n_, d_); c_ = .35 + 3.4 * rng.random() ** 3; d_ = d_ + w_ * rng.normal(0, .3); g_ = .25 + .3 * rng.random(); A = []
            for h in (-.3, .09): A += [p_ - d_ * .25 + w_ * g_ + n_ * h, p_ - d_ * .25 - w_ * g_ + n_ * h, p_ + d_ * c_ + n_ * (h - c_ ** 2 / 16)]
            ls.append(casco(A))
        P['desgaste_braco_' + lado] = m3.Manifold.batch_boolean(ls, m3.OpType.Add)
