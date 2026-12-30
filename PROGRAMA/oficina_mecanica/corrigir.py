"""Oficina mecânica do ROBOFICINA: confere e corrige um robô sozinho, sem ninguém mexer no desenho dele.
Regra: nada atravessa nada. Cada peça é carcaça, estrutura, mecanismo ou extra; o que gira fica encaixado num eixo, com folga.
O que o corretor sabe fazer, nesta ordem:
 1. muda de lugar placa, bateria, sensor ou motor que está dentro de outra peça (o menor caminho que cabe na casca);
 2. fura placa para parafuso e encurta pino que entra no motor;
 3. esvazia a casca maciça e abre lugar e folga para cada peça, também durante o giro;
 4. põe eixo e mancal na junta que não tem;
 5. prende com pontes impressas o que ficou solto;
 6. limita o giro da junta até onde ela anda sem bater;
 7. confere tudo de novo com o motor ENCAIXE e conta o que não conseguiu.
O lado de fora da casca não muda."""
import unicodedata, base64, itertools, json, os, re, sys, time
import numpy as np
import manifold3d as m3
AQ = os.path.dirname(os.path.abspath(__file__))
for _p in (os.path.join(AQ, '..', 'nucleo', 'motores'),):
    if _p not in sys.path: sys.path.insert(0, _p)
import p_solido as S
import encaixe, paquimetro
from guia_envelope import envelope_local, verifica_promocao, verifica_malha_guia
M = m3.Manifold; PAREDE, FOLGA, NERV = 1.8, .3, 1.6
b2 = lambda s, t: np.frombuffer(base64.b64decode(s), t)
def solido(V, F):
    V = np.asarray(V, float); q, i = np.unique(np.round(V, 3), axis=0, return_inverse=True); F = i.reshape(-1)[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    if len(F) < 4: return None
    try: me = m3.Mesh(q.astype('f4'), F.astype('u4')); me.merge(); s = M(me)
    except Exception: return None
    if s.status() != m3.Error.NoError or s.is_empty(): return None
    return s if s.volume() > 0 else M(m3.Mesh(q.astype('f4'), F[:, ::-1].astype('u4')))
def tapa(V, F):
    """malha com furinhos: fecha cada borda aberta com um leque (a borda de uma malha sempre dá a volta)"""
    q, i = np.unique(np.round(np.asarray(V, float), 3), axis=0, return_inverse=True); F = i.reshape(-1)[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; sal = {}
    for a, b in np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]).tolist():
        if sal.get((b, a), 0) > 0: sal[b, a] -= 1
        else: sal[a, b] = sal.get((a, b), 0) + 1
    vai = {}; [vai.setdefault(a, []).extend([b] * n) for (a, b), n in sal.items() if n]; tot = sum(len(x) for x in vai.values())
    if not tot or tot > .25 * 1.5 * len(F): return None
    novos, pts = [], list(q)
    while vai:
        a = next(iter(vai)); l = [a]
        while True:
            u = l[-1]
            if not vai.get(u): break
            v = vai[u].pop(); vai[u] or vai.pop(u)
            if v in l: k = l.index(v); c = l[k:]; l = l[:k + 1]; pts.append(np.mean([pts[x] for x in c], axis=0)); n = len(pts) - 1; novos += [(c[(j + 1) % len(c)], c[j], n) for j in range(len(c))]
            else: l.append(v)
            if len(l) == 1 and not vai.get(l[0]): break
        vai = {k: v for k, v in vai.items() if v}
    return solido(np.array(pts), np.concatenate([F, np.array(novos, int)]))
FIO = re.compile(r'^(fio|fios|fiação|cabo|cabos|fita|chicote)\b', re.I)
def tri(s): me = s.to_mesh(); return np.asarray(me.vert_properties)[:, :3].astype(float)[np.asarray(me.tri_verts)]
def soma(l): l = [x for x in l if x is not None and not x.is_empty()]; return M.batch_boolean(l, m3.OpType.Add) if l else M()
def afim(m, s): return s.transform(np.asarray(m)[:3])
def giro(j, g):
    e = np.array(j['eixo'], float); e /= np.linalg.norm(e); p = np.array(j['ponto'], float); a = np.radians(g); K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); R = np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K; return np.c_[R, p - R @ p]
def cx(s): b = np.array(s.bounding_box()); return b[:3], b[3:]
def toca(a, b, d=0.): (l, h), (L, H) = cx(a), cx(b); return bool((np.minimum(h, H) - np.maximum(l, L) > -d).all())
def casco(s, c):
    """envoltório convexo com c mm de folga"""
    h = s.hull(); l, u = cx(h); m = (l + u) / 2; k = (u - l + 2 * c) / np.maximum(u - l, .05); return h.translate(-m).scale(k).translate(m)
def folgado(ps, c): return soma([casco(q, c) if q.num_tri() < 6000 else casco(q, c) if q.hull().volume() < 1.25 * q.volume() else engorda(q, c) for p in ps for q in p.decompose()])
def campo(s, h):
    from scipy.ndimage import distance_transform_edt as E
    T = tri(s); l, u = cx(s); o = l - 2 * h; n = np.ceil((u - l) / h).astype(int) + 5; c, z, t = S.colunas(T, h, o[:2] + 1e-4, n[:2]); G = np.zeros((n[0] * n[1], n[2] + 1), np.int32); np.add.at(G, (c, np.clip(np.ceil((z - o[2]) / h).astype(int), 0, n[2])), t); D = (np.cumsum(G, 1)[:, :-1] > 0).reshape(n); return (E(~D) - E(D)) * h, o
def marcha(D, o, h, nivel):
    from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter
    D = np.pad(gaussian_filter(D, .8) - nivel, 1, constant_values=9.)
    if D.min() >= 0: return M()
    D = np.where(np.abs(D) < 1e-4, 1e-4, D); v, f, _, _ = marching_cubes(D, 0, spacing=(h,) * 3); s = solido(v - h + o, f[:, ::-1]); s = s if s else M()
    return s if s.volume() > 0 else M()
def engorda(s, c): h = max(.35, float((s.bounding_box()[3] - s.bounding_box()[0]) / 220)); D, o = campo(s, h); return marcha(np.pad(D, 3, mode='edge') + 0, o - 3 * h, h, c)
def cilindro(p, e, a, b, r, n=40):
    e = np.array(e, float); e /= np.linalg.norm(e); u = np.cross(e, [1, 0, 0] if abs(e[0]) < .9 else [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(e, u); return M.cylinder(b - a, r, r, n).transform(np.c_[u, v, e, np.array(p) + e * a])

def torneado(ms, j, c, h=.4):
    """sólido de revolução com tudo o que as peças ocupam quando dão a volta inteira no eixo, mais a folga c"""
    e = np.array(j['eixo'], float); e /= np.linalg.norm(e); u = np.cross(e, [1, 0, 0] if abs(e[0]) < .9 else [0, 1, 0]); u /= np.linalg.norm(u); B = np.stack([u, np.cross(e, u), e]); T = np.concatenate([tri(m) for m in ms]); T = (T - j['ponto']) @ B.T
    X = S.pontos(T, h * .8); R = float(np.linalg.norm(T[..., :2], axis=-1).max()) + h; z0 = float(T[..., 2].min()) - h; nz, nr = int((T[..., 2].max() - z0) / h) + 3, int(R / h) + 2; G = np.zeros((nr, nz), bool)
    G[(np.linalg.norm(X[:, :2], axis=1) / h).astype(int), ((X[:, 2] - z0) / h).astype(int)] = True
    n = int(np.ceil(2 * R / h)) + 2; o = np.array([-R, -R]) + 1.7e-4; k, z, t = S.colunas(T, h, o, (n, n)); D = np.zeros((n * n, nz + 1), np.int32); np.add.at(D, (k, np.clip(np.ceil((z - z0) / h - .5).astype(int), 0, nz)), t); D = np.cumsum(D, 1)[:, :-1] > 0
    x, y = np.meshgrid(o[0] + np.arange(n) * h, o[1] + np.arange(n) * h, indexing='ij'); rr = (np.hypot(x, y) / h).astype(int).ravel(); np.logical_or.at(G, np.minimum(rr, nr - 1), D)
    ret = []
    for i in range(nr):
        for a, b in corridas(G[i]): ret.append(np.array([[i * h, z0 + a * h], [(i + 1) * h, z0 + a * h], [(i + 1) * h, z0 + b * h], [i * h, z0 + b * h]]))
    s = m3.CrossSection(ret).offset(max(c - h / 2, .02), m3.JoinType.Miter, 2.).simplify(.05); s = s ^ m3.CrossSection([np.array([[0, -1e3], [1e3, -1e3], [1e3, 1e3], [0, 1e3]])]); r = s.revolve(96)
    return r.transform(np.c_[B.T, np.array(j['ponto'], float)])
def usina(P, J, op, est, rel, fala):
    mudou = est['mudou']
    cad = lambda j: ([] if j is None else [j] + cad(J[j]['pai'])); ch = lambda q: cad(q['junta'])
    pf, tor = {}, {}
    def per(q, n):
        if (q['ip'], n) not in pf:
            j = J[n]; w = S.pontos(tri(q['s']), .9) - j['ponto']; e = np.array(j['eixo'], float); t = w @ e; r = np.linalg.norm(w - t[:, None] * e, axis=1); pf[q['ip'], n] = np.unique((np.floor(t).astype(np.int64) + 100000) * 100000 + np.floor(r).astype(np.int64))
        return pf[q['ip'], n]
    def varrido(b, a, mov, f=1.):
        """o que b ocupa visto de a em todo o giro, só onde os dois se encontram"""
        w = None; out = []
        for n in mov:
            y = per(b, n)
            if not np.isin(per(a, n), np.concatenate([y + i + k * 100000 for i in (-1, 0, 1) for k in (-1, 0, 1)])).any() and (b['s'] ^ a['s']).volume() < .3: continue   # um todo dentro do outro também conta
            if J[n]['max'] - J[n]['min'] > 359 and len(mov) == 1:   # volta inteira: o lugar que a peça ocupa é o torno dela
                kt = (b['ip'], n)
                if kt not in tor: tor[kt] = torneado([m for m in b['ms_v']], J[n], .15 if mole(b) else FOLGA)
                t = tor[kt]
                if toca(t, a['s']) and (t ^ a['s']).volume() > .3: out.append(t)
                continue
            if w is None: w = (lambda q: soma([q] + [q.translate(tuple(.15 * k for k in d)) for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]))(soma([m.simplify(.12) for m in b['ms_v']])) if mole(b) else folgado(b['ms_v'], FOLGA); A1 = a['s'].simplify(.1)
            j = J[n]; s = 1 if n in ch(b) else -1; k = int(np.clip((j['max'] - j['min']) / op.get('passo', 5), 2, 60))
            gs = np.r_[0, np.linspace(j['min'] * f, j['max'] * f, k + 1)]; R_ = [np.asarray(giro(j, s * g)) for g in gs]; cb = lambda X: np.array(list(itertools.product(*np.stack(cx(X)).T)))
            def recorte(X, pts):   # só o pedaço que chega a se encontrar: a conta fica dezenas de vezes menor
                l, h = pts.min(0) - 2, pts.max(0) + 2; return X ^ M.cube(tuple(h - l)).translate(tuple(l))
            Cw, Ca = cb(w), cb(A1); A2 = recorte(A1, np.concatenate([Cw @ r[:, :3].T + r[:, 3] for r in R_])); w2 = recorte(w, np.concatenate([(Ca - r[:, 3]) @ r[:, :3] for r in R_]))
            if A2.is_empty() or w2.is_empty(): continue
            for r in R_:
                t = w2.transform(r)
                if toca(t, A2) and (t ^ A2).volume() > .3: out.append(t)
        return soma(out) if out else None
    for q in P: q['ms_v'] = [s for s in q['ms'] if s]; q['v0'] = q['s'].volume()
    oco = est['oco']
    # 1. esvaziar
    for a in P:
        if not (a['mole'] and a['categoria'] == 'casca') or a['nome'] in op.get('macicas', []): continue
        for i, s in enumerate(a['ms']):
            if s is None or s.is_empty(): continue
            l, u = cx(s)
            if (u - l).min() < 7 or s.volume() < 1200: continue
            h = float(np.clip((u - l).max() / 150, .3, .9)); D, o = campo(s, h); w = op.get('parede', PAREDE)
            if D.min() > -w - 1.2: continue
            dentro = marcha(D, o, h, -w).simplify(.06)
            if dentro.is_empty(): continue
            dentro = soma([x for x in dentro.decompose() if x.volume() > 60]); ner = []
            duros = [b for b in P if b is not a and not b['mole'] and toca(b['s'], dentro) and b['s'].volume() > 25] if not dentro.is_empty() else []
            tudo_d = soma([b['s'] for b in duros])
            for b in duros:
                if (b['s'] ^ dentro).volume() < .3 * b['s'].volume(): continue
                L, U = cx(b['s']); t = U - L; eixo = int(np.argmax(t)); mel = None
                for k in range(3):
                    if k == eixo and t[eixo] > 1.3 * np.sort(t)[1]: continue
                    n = [x for x in range(3) if x != k]; n = n[int(np.argmax(t[n]))]
                    for sg in (-1, 1):
                        lo, hi = L - 1.2, U + 1.2
                        if sg < 0: lo[k] = l[k]; 
                        else: hi[k] = u[k]
                        pt = [.5] if t[n] < 9 else [.22, .78]; cs = []
                        for f in pt: a1, b1 = lo.copy(), hi.copy(); c0 = L[n] + t[n] * f; a1[n], b1[n] = c0 - NERV / 2, c0 + NERV / 2; cs.append(M.cube(b1 - a1).translate(a1))
                        c = soma(cs) ^ dentro; v = c.volume() + 6 * (c ^ (tudo_d - b['s'])).volume()
                        if mel is None or v < mel[0]: mel = (v, c)
                if mel: ner.append(mel[1])
            vao = dentro - soma(ner) if ner else dentro; a['ms'][i] = s - vao; a.setdefault('casca_ext', {})[i] = s; oco.add(a['nome']); mudou[a['ip'], a['malhas'][i]['i']] = 1
    fala('cascas')
    def corta(a, corpo):
        for i, s in enumerate(a['ms']):
            if s is None or not toca(s, corpo): continue
            r = s - corpo
            if r.volume() < s.volume() - .02: a['ms'][i] = r; mudou[a['ip'], a['malhas'][i]['i']] = 1
    for q, tb in est['buchas']:   # reforço em volta do eixo, só do lado de dentro da casca
        vivos = [i for i, x in enumerate(q['ms']) if x and not x.is_empty()]
        if not vivos: continue
        i = max(vivos, key=lambda i: (q['ms'][i] ^ tb).volume() * 1e3 + q['ms'][i].volume()); tb = tb ^ q['casca_ext'][i] if i in q.get('casca_ext', {}) else tb; q['ms'][i] = q['ms'][i] + tb; q['s'] = q['s'] + tb; mudou[q['ip'], q['malhas'][i]['i']] = 1
    # 2. folgas
    cor = op['corta'] = {tuple(x) for x in op.get('corta', [])}
    for x, a in enumerate(P):   # coluna no centro de um anel: quem ganha o furo é o anel, senão a coluna perde o pé
        for b in P[x + 1:]:
            if not (a['mole'] and b['mole']) or a['junta'] == b['junta'] or not toca(a['s'], b['s']): continue
            n = a['junta'] if a['junta'] is not None and J[a['junta']]['pai'] == b['junta'] else b['junta'] if b['junta'] is not None and J[b['junta']]['pai'] == a['junta'] else None
            if n is None or J[n]['roda']: continue
            e = np.array(J[n]['eixo'], float); e /= np.linalg.norm(e); m = []
            for q in (a, b): w = q['V'] - J[n]['ponto']; z = w @ e; pr = w - z[:, None] * e; m.append((float(np.linalg.norm(pr, axis=1).max()), float(np.ptp(z)), float(np.linalg.norm((pr.min(0) + pr.max(0)) / 2))))
            for (q, k), (o, l) in (((a, m[0]), (b, m[1])), ((b, m[1]), (a, m[0]))):
                if k[2] < 1 and l[2] < 1 and k[0] < .95 * l[0] and k[1] > 1.5 * l[1] and k[0] < 15:
                    cor.add((o['nome'], q['nome'])); zo = (o['V'] - J[n]['ponto']) @ e; c = cilindro(J[n]['ponto'], e, float(zo.min()) - 1, float(zo.max()) + 1, k[0] + .2, 64)   # furo passante: a coluna apoia na peça de baixo
                    for i, z in enumerate(o['ms']):
                        if z and toca(z, c): o['ms'][i] = z - c; mudou[o['ip'], o['malhas'][i]['i']] = 1
                    o['ms_v'] = [z for z in o['ms'] if z]; o['s'] = soma(o['ms_v']); rel.append(dict(o='abriu furo', peca=o['nome'], outra=q['nome'], quanto='a coluna passa pelo meio'))
    mole = lambda q: q['mole']; mt = {q['ip']: (q, g, hj) for q, g, hj in motores(P, J).values()}; P2 = []
    for q in P:
        if q['ip'] not in mt: P2.append(q); continue
        for k, (l, jt) in enumerate((([i for i in range(len(q['ms'])) if i not in mt[q['ip']][1]], q['junta']), (mt[q['ip']][1], mt[q['ip']][2]))): sv = [q['ms'][i] for i in l if q['ms'][i]]; P2.append(dict(q, ip=(q['ip'], k), junta=jt, ms_v=sv, s=soma(sv)))
    for x in range(len(P)):
        for y in range(len(P2)):
            a, b = P[x], P2[y]
            if a is b or not mole(a): continue
            if mole(b) and (b['v0'], y) > (a['v0'], x) and (a['nome'], b['nome']) not in op.get('corta', []): continue
            if mole(b) and (b['nome'], a['nome']) in op.get('corta', []): continue
            mov = (set(ch(a)) ^ set(ch(b))) - set(a.get('acompanha') or []) - set(b.get('acompanha') or [])
            if not mov and not toca(a['s'], b['s'], .3): continue
            if mov and (a.get('tecido') or b.get('tecido')): corpo = soma(b['ms_v']) if mole(b) else folgado(b['ms_v'], .12)   # tecido cede no giro
            elif mov:
                if mole(b) and any(J[k]['roda'] for k in mov) and not all(J[k]['roda'] for k in mov): continue   # roda não escava perna nem orelha: aí o certo é limitar o giro
                corpo = varrido(b, a, mov)
                if corpo is None: continue
                v = (corpo ^ a['s']).volume()
                teto = max(400, min(.03 * max(a['v0'], 0), 2500), .35 * a['v0'] if any(k in op.get('abre_mais', ()) for k in mov) else 0)
                if v > teto:   # corte grande demais: abre só uma parte do giro, ou só o lugar de repouso, e deixa o resto para o limite
                    corpo = soma([x.translate(t) for x in b['ms_v'] for t in ((0, 0, 0), (.3, 0, 0), (-.3, 0, 0), (0, .3, 0), (0, -.3, 0), (0, 0, .3), (0, 0, -.3))]); v = (corpo ^ a['s']).volume(); lim = max(teto, 1.5 * v)
                    for f in (.6, .35, .15) if not any(J[k]['roda'] for k in mov) else ():
                        c = varrido(b, a, mov, f)
                        if c is not None and (c ^ a['s']).volume() <= lim: corpo = c + corpo; v = (corpo ^ a['s']).volume(); break
                if v > 25 and mole(b) and set(ch(a)) - set(ch(b)) and set(ch(b)) - set(ch(a)) and not any(J[k]['roda'] for k in mov):   # um pé não lasca o outro: se o corte aparece por fora, abre menos e limita o giro
                    def avista(c):
                        X = S.pontos(tri(c), 1.); X = X[:: max(1, len(X) // 300)]; return float((est['ve'](X) > .15).mean()) * c.volume() if len(X) else 0.
                    rep = soma([x.translate(t) for x in b['ms_v'] for t in ((0, 0, 0), (.3, 0, 0), (-.3, 0, 0), (0, .3, 0), (0, -.3, 0), (0, 0, .3), (0, 0, -.3))]); base_v = avista(rep ^ a['s'])
                    if avista(corpo ^ a['s']) > base_v + 25:
                        for f in (.6, .35, .15, 0):
                            c = varrido(b, a, mov, f) if f else rep; c = rep if c is None else c
                            if not f or avista(c ^ a['s']) <= base_v + 25: corpo = c + rep; v = (corpo ^ a['s']).volume(); break
                if mole(b): v > 4 and rel.append(dict(o='abriu folga', peca=a['nome'], outra=b['nome'], quanto=f'{v:.0f} mm³', junta='/'.join(sorted(mov))))
            else: corpo = soma(b['ms_v']) if mole(b) else folgado(b['ms_v'], .12)
            corta(a, corpo); fala(a['nome'], '-', b['nome'])
    est['varrido'] = varrido


def limpa_farelo(P, est, rel):
    mudou, oco = est['mudou'], est['oco']
    # limpa farelo: pedaço solto minúsculo dentro da casca
    for q in P:
        for i, s in enumerate(q['ms']):
            if s is None or (q['ip'], q['malhas'][i]['i']) not in mudou: continue
            t = s.decompose(); mx = max((x.volume() for x in t), default=0); q['ms'][i] = soma([x for x in t if x.volume() > max(.02 * mx, 1.)]).simplify(.02); 
            if q['ms'][i].is_empty() or q['ms'][i].volume() < .15 * (q['malhas'][i].get('v') or q['ms_v'][min(i, len(q['ms_v']) - 1)].volume()) and q['nome'] not in oco: rel.append(dict(o='sobrou pouco', peca=q['nome'], quanto=f"{q['ms'][i].volume():.0f} mm³"))


# ---------------------------------------------------------------- 1. muda de lugar o que não é casca e está dentro de outra peça
def aplica(q, T):
    """move a peça (matriz 4×4 no sistema do robô)"""
    q['V'] = q['V'] @ T[:3, :3].T + T[:3, 3]; q['ms'] = [None if s is None else s.transform(T[:3]) for s in q['ms']]; q['s'] = soma(q['ms']); q['T'] = T @ q.get('T', np.eye(4))
def T_de(R=None, t=(0, 0, 0), c=(0, 0, 0)): M4 = np.eye(4); R = np.eye(3) if R is None else R; c = np.asarray(c, float); M4[:3, :3] = R; M4[:3, 3] = c - R @ c + np.asarray(t, float); return M4
def encher(T, o, n, h):
    """voxels ocupados pelos triângulos T; malha aberta conta pela superfície"""
    c, z, t = S.colunas(T, h, o[:2] + 1.3e-4, n[:2]); G = np.zeros((n[0] * n[1], n[2] + 1), np.int32); np.add.at(G, (c, np.clip(np.ceil((z - o[2]) / h - .5).astype(int), 0, n[2])), t); V = (np.cumsum(G, 1)[:, :-1] > 0).reshape(n)
    k = np.round((S.pontos(T, h) - o) / h).astype(int); k = k[((k >= 0) & (k < n)).all(1)]; V[tuple(k.T)] = True; return V
def largo(pr):
    """0 = achatado, 1 = tão largo quanto alto: aba chata de servo não é eixo"""
    t = [np.ptp(pr @ d) for d in np.linalg.svd(pr - pr.mean(0), full_matrices=False)[2][:2]]; return min(t) / max(max(t), 1e-9)
def anel_no_eixo(q, j, rmax=8):
    """a peça tem um eixo redondo em cima do eixo da junta? (motor ou engrenagem que não pode sair dali)"""
    e = np.array(j['eixo'], float); e /= np.linalg.norm(e); w = q['V'] - j['ponto']; s = w @ e; w = w - s[:, None] * e; r = np.linalg.norm(w, axis=1); m = (r < rmax) & (r > .5)
    if m.sum() < 8: return False
    x = np.cross(e, [1, 0, 0] if abs(e[0]) < .9 else [0, 1, 0]); a = np.floor(np.degrees(np.arctan2(w[m] @ np.cross(e, x), w[m] @ x)) / 45).astype(int)
    for f in (0, .5):
        u, i = np.unique(np.floor(np.c_[s[m], r[m]] / .15 + f).astype(int), axis=0, return_inverse=True); d = np.unique(np.c_[i.reshape(-1), a], axis=0)
        if (np.bincount(d[:, 0]) >= 7).any(): return True
    return False
TRANSM = re.compile(r'^(?!motor|servo|eixo|mancal|cubo do eixo|suporte).*?(catraca|corrente|engrenagem|coroa|polia|esteira|roda|cubo)', re.I | re.S)   # o que gira por dente ou corrente; motor, eixo e mancal não entram mesmo com 'roda' no nome
def alinha_motores(P, J, op, rel):
    """servo desenhado com o corpo no centro da junta: quem tem de ficar no centro é o eixo dele"""
    mot = [q for q in P if q['categoria'] == 'motor' and not TRANSM.search(q['nome']) and not q['aberta'] and len(q['F']) and not q['conjunto'] and q['nome'] not in op['fixas']]; usado = {q['ip'] for q in mot if any(anel_no_eixo(q, j) or giro_do_motor(q, j) for j in J.values())}
    for n, j in J.items():
        perto = lambda q: (lambda z: z.min() < 25 and z.max() > -25)((q['V'] - j['ponto']) @ (np.array(j['eixo'], float) / np.linalg.norm(j['eixo'])))
        if any(q['junta'] in (n, j['pai']) and perto(q) and (anel_no_eixo(q, j) or giro_do_motor(q, j)) for q in mot): continue
        e = np.array(j['eixo'], float); e /= np.linalg.norm(e); mel = None
        for q in mot:
            if q['ip'] in usado or q['junta'] not in (n, j['pai']) or not combina(q, j): continue
            w = q['V'] - j['ponto']; z = w @ e; pontas = (z.min(), z.max())
            for s in q['ms']:
                if s is None or s.is_empty(): continue
                v = np.asarray(s.to_mesh().vert_properties)[:, :3] - j['ponto']; k = v @ e; pr = v - k[:, None] * e; c = (pr.min(0) + pr.max(0)) / 2; r = np.linalg.norm(pr - c, axis=1)
                if len(v) < 16 or not 1.05 < r.max() < 4.5 or np.quantile(r, .1) < .9 * r.max() or largo(pr) < .8 or np.ptp(k) < 1 or min(abs(k.min() - pontas[0]), abs(k.max() - pontas[1])) > 4: continue   # redondo, fino e perto da ponta: é o eixo
                d = float(np.linalg.norm(c))
                if .9 < d < 9 and min(abs(k.min()), abs(k.max())) < 20 and (mel is None or d < mel[0]): mel = (d, q, c)
        if not mel:   # eixo do motor apontando para outro lado: vira o motor inteiro até o eixo dele ficar na linha da junta, virado para a peça que ele move
            alvo = [x['V'] for x in P if x['junta'] == n and x['mole'] and len(x['V'])]
            for q in mot:
                if j['roda'] or not alvo or q['ip'] in usado or q['junta'] not in (n, j['pai']) or not combina(q, j): continue
                meio = (q['V'].min(0) + q['V'].max(0)) / 2
                if np.linalg.norm(np.cross(meio - j['ponto'], e)) > 14 or not perto(q): continue
                achou = None
                for s in q['ms']:
                    if s is None or s.is_empty(): continue
                    v = np.asarray(s.to_mesh().vert_properties)[:, :3]
                    for a in np.eye(3):
                        if abs(a @ e) > .9: continue
                        k = v @ a; pr = v - k[:, None] * a; c = (pr.min(0) + pr.max(0)) / 2; r = np.linalg.norm(pr - c, axis=1); z = q['V'] @ a
                        if len(v) < 16 or not 1.05 < r.max() < 4.5 or np.quantile(r, .1) < .9 * r.max() or largo(pr) < .8 or np.ptp(k) < 1: continue
                        cima, baixo = z.max() - k.max(), k.min() - z.min()
                        if min(cima, baixo) < 3 and (achou is None or min(cima, baixo) < achou[0]): achou = (min(cima, baixo), a if cima < baixo else -a, c + a * k.mean())
                if not achou: continue
                _, a, c = achou; va = np.concatenate(alvo); lado = e if ((va.min(0) + va.max(0)) / 2 - meio) @ e >= 0 else -e; w = np.cross(a, lado); W = np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]]); R = np.eye(3) + W + W @ W * (1 / (1 + a @ lado))
                aplica(q, T_de(R, (0, 0, 0), meio)); c = R @ (c - meio) + meio; d = np.asarray(j['ponto'], float) - c; aplica(q, T_de(t=d - e * (d @ e))); usado.add(q['ip']); rel.append(dict(o='virou o motor para a junta', peca=q['nome'], outra=j.get('rotulo') or n, quanto='o eixo dele apontava para outro lado')); break
        if mel: d, q, c = mel; aplica(q, T_de(t=-c)); usado.add(q['ip']); rel.append(dict(o='centrou o eixo do motor na junta', peca=q['nome'], outra=j.get('rotulo') or n, quanto=f'{d:.1f} mm'))
def move_duros(P, J, op, rel, fala):
    from scipy.signal import fftconvolve
    from scipy.ndimage import binary_fill_holes, binary_erosion, binary_dilation
    cad = lambda j: ([] if j is None else [j] + cad(J[j]['pai'])); ign = op['ignorar']
    duro = [q for q in P if not q['mole'] and len(q['F'])]
    for q in duro: q['preso'] = [n for n in J if anel_no_eixo(q, J[n]) and (q['junta'] == n or q['junta'] == J[n]['pai'])] if q['categoria'] in ('motor', 'mecanica', 'engrenagem') or q['conjunto'] else []
    movel = lambda q: not q.get('fio') and not TRANSM.search(q['nome']) and q['categoria'] in ('eletronica', 'sensor', 'motor', 'energia', 'bateria', 'fixacao', 'tela', 'audio') and not q['preso'] and not q['conjunto'] and q['nome'] not in op['fixas']
    tr = lambda q: S.Tri(q['V'][q['F']])
    def cruza():
        X = {q['ip']: tr(q) for q in duro}; r = []
        for i, a in enumerate(duro):
            for b in duro[i + 1:]:
                if any(x.get('fio') and y['categoria'] in ('motor', 'eletronica', 'sensor') for x, y in ((a, b), (b, a))) or frozenset((a['nome'], b['nome'])) in ign or a['conjunto'] and a['conjunto'] == b['conjunto'] or (cede(a, b) or cede(b, a)) and not (a['preso'] or b['preso']): continue
                c = S.comum(X[a['ip']], X[b['ip']], .5)
                if c and c[1] > .25: r.append((c[0], a, b))
        return sorted(r, key=lambda t: -t[0])
    ja = {}; h = 1.
    for volta in range(3 * len(duro)):
        pr = [t for t in cruza() if ja.get(frozenset((t[1]['ip'], t[2]['ip'])), 0) < 2]
        if not pr: break
        _, a, b = pr[0]; ja[frozenset((a['ip'], b['ip']))] = ja.get(frozenset((a['ip'], b['ip'])), 0) + 1
        vol = lambda q: float(np.prod(np.ptp(q['V'], axis=0))); op2 = sorted([a, b], key=lambda q: (not movel(q), q['categoria'] in ('sensor', 'tela'), vol(q))); feito = False
        dj = op2[0]['junta']; gr = [q for q in P if cad(q['junta']) == cad(dj) and len(q['F'])]; todos = np.concatenate([q['V'] for q in gr]); pad = 6; lo = todos.min(0) - pad; n = np.ceil((np.ptp(todos, axis=0) + 2 * pad) / h).astype(int) + 1
        if np.prod(n) > 2.2e7: h2 = float((np.prod(n) / 2.2e7) ** (1 / 3)) * h; n = np.ceil(n * h / h2).astype(int) + 1
        else: h2 = h
        cas = [q for q in gr if q['mole'] and q['categoria'] == 'casca']; oco = np.zeros(n, bool)
        if cas:
            C = np.zeros(n, bool)
            for q in cas: C |= encher(q['V0'][q['F0']], lo, n, h2)
            C = binary_dilation(C, iterations=2); oco = C.copy()
            for ax in range(3):   # dentro da casca = cercado por ela em cada fatia
                m = np.moveaxis(C, ax, 0); oco |= np.moveaxis(np.stack([binary_fill_holes(x) for x in m]), 0, ax)
            oco = binary_erosion(oco, iterations=2 + int(np.ceil(1.6 / h2)))
        viz = lambda q: [(x, 0.) for x in duro if x is not q and toca(x['s'], q['s'], 3.2) and frozenset((x['nome'], q['nome'])) not in ign and not (x['conjunto'] and x['conjunto'] == q['conjunto'])]
        for q in op2:   # encosta por pouco: escorrega até 3 mm, medindo no sólido
            if q['categoria'] in ('casca', 'mecanica', 'engrenagem', 'parafuso') or TRANSM.search(q['nome']) or q['conjunto']: continue
            vz = [x for x, _ in viz(q)]; ini = sum((x['s'] ^ q['s']).volume() for x in vz); mel = None
            eixos = np.eye(3) if not q['preso'] else [np.array(J[q['preso'][0]]['eixo'], float)]
            for d in np.arange(.5, 3.1, .5):
                for u in eixos:
                    for sg in (1, -1):
                        t = q['s'].translate(tuple(u * d * sg)); v = sum((x['s'] ^ t).volume() for x in vz if toca(x['s'], t))
                        if v < .3 * ini and (mel is None or v < mel[0] - .2): mel = (v, u * d * sg, d)
                if mel and mel[0] < .2: break
            if mel and oco.any():   # sem furar a casca
                fr = [float((~oco[tuple(np.clip(np.round((S.pontos((q['V'] + m)[q['F']], h2) - lo) / h2).astype(int), 0, n - 1).T)]).mean()) for m in (np.zeros(3), mel[1])]
                if fr[1] > max(.12, fr[0] + .06): mel = None
            if mel: feito = True; aplica(q, T_de(t=mel[1])); rel.append(dict(o='mudou de lugar', peca=q['nome'], outra=(b if q is a else a)['nome'], quanto=f'{mel[2]:g} mm')); break
        if feito: continue
        for q in op2:
            if not (movel(q) or q['categoria'] == 'motor' and q['preso'] and not TRANSM.search(q['nome'])): continue
            O = np.zeros(n, bool)
            for x in duro:
                if x is q or cad(x['junta']) != cad(q['junta']) and not (set(cad(x['junta'])) ^ set(cad(q['junta']))): continue
                if cad(x['junta']) == cad(q['junta']): O |= encher(x['V'][x['F']], lo, n, h2)
            for x in duro:   # o que fica parado, visto de quem gira
                mq = [k for k in cad(q['junta']) if k not in cad(x['junta'])]
                if x is q or not mq or any(k not in cad(q['junta']) for k in cad(x['junta'])) or any(J[k]['roda'] for k in mq): continue
                for gs in itertools.product(*[np.linspace(J[k]['min'], J[k]['max'], 9 if len(mq) == 1 else 5) for k in mq]):
                    V = x['V']
                    for k, g in list(zip(mq, gs))[::-1]: V = S.girar(V, J[k]['ponto'], J[k]['eixo'], -g)
                    O |= encher(V[x['F']], lo, n, h2)
            for x in P:   # o que gira por perto também ocupa lugar
                mv = [k for k in cad(x['junta']) if k not in cad(q['junta'])]
                if len(mv) != 1 or not len(x['F']) or J[mv[0]]['roda'] and x['mole']: continue
                j = J[mv[0]]
                for g in np.linspace(j['min'], j['max'], 5 if x['mole'] else 9): O |= encher(S.girar(x['V'], j['ponto'], j['eixo'], g)[x['F']], lo, n, h2)
            c0 = (q['V'].min(0) + q['V'].max(0)) / 2; mel = None; k0 = np.clip(np.round((S.pontos(q['V'][q['F']], h2) - lo) / h2).astype(int), 0, n - 1); fora0 = float((~oco[tuple(k0.T)]).mean()) if oco.any() else 0
            def tenta(R, eixo=None):
                V = (q['V'] - c0) @ R.T + c0; l = np.floor((V.min(0) - lo) / h2).astype(int) - 1; m = np.ceil(np.ptp(V, axis=0) / h2).astype(int) + 4; K = encher(V[q['F']], lo + l * h2, m, h2); K = binary_dilation(K, iterations=1) if h2 >= .8 else K
                if any(x > y for x, y in zip(K.shape, n)): return None
                dentro = oco.any() and np.all(l >= 0) and np.all(l + m <= n) and (K & oco[tuple(slice(a_, a_ + b_) for a_, b_ in zip(l, m))]).sum() > .6 * K.sum()
                ob = (O | ~oco) if dentro else O; F = fftconvolve(ob.astype(np.float32), K[::-1, ::-1, ::-1].astype(np.float32), 'valid'); livre = np.argwhere(F < .5)
                if not len(livre): return None
                d = (livre - l) * h2; c = np.linalg.norm(d, axis=1); i = int(np.argmin(c)); return c[i], d[i], R
            lim = 6 if q['categoria'] in ('sensor', 'tela') else 45
            if q['preso'] and q['categoria'] == 'motor':   # motor com eixo na junta: só pode girar em volta do próprio eixo ou correr ao longo dele
                j = J[q['preso'][0]]; e = np.array(j['eixo'], float); e /= np.linalg.norm(e); p = np.array(j['ponto'], float); cands = []; vz = [x for x in duro if x is not q and frozenset((x['nome'], q['nome'])) not in ign and not (x['conjunto'] and x['conjunto'] == q['conjunto'])]
                def choque(t): return sum((x['s'] ^ t).volume() for x in vz if toca(x['s'], t))
                ini = choque(q['s'])
                for g in range(0, 360, 30):
                    for d in np.r_[np.arange(-14, 14.1, 1.), -.5, .5]:
                        if g or d: t = q['s'].transform(np.c_[giro(dict(eixo=e, ponto=p), g)[:, :3], giro(dict(eixo=e, ponto=p), g)[:, 3] + e * d]); cands.append((choque(t) + abs(d) * .6 + min(g, 360 - g) / 25, g, d))
                for c, g, d in sorted(cands):
                    if c - abs(d) * .6 - min(g, 360 - g) / 25 > .6 * ini: break
                    V = S.girar(q['V'], p, e, g) + e * d; k = np.round((S.pontos(V[q['F']], h2) - lo) / h2).astype(int)
                    if (k < 0).any() or (k >= n).any() or oco.any() and (~oco[tuple(k.T)]).mean() > max(.12, fora0 + .04): continue
                    aplica(q, T_de(giro(dict(eixo=e, ponto=p), g)[:, :3], e * d, p)); rel.append(dict(o='girou o motor no próprio eixo' if g else 'correu o motor no próprio eixo', peca=q['nome'], outra=(b if q is a else a)['nome'], quanto=(f'{g}° e ' if g else '') + f'{abs(d):g} mm')); feito = True; break
            else:
                r = tenta(np.eye(3))
                if r is None or r[0] > 12:
                    for R in (np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1.]]), np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]]), np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0.]])):
                        t = tenta(R)
                        if t and (r is None or t[0] + 8 < r[0]): r = t
                if r and r[0] <= lim and (r[0] > 0 or not np.allclose(r[2], np.eye(3))): aplica(q, T_de(r[2], r[1], c0)); rel.append(dict(o='mudou de lugar', peca=q['nome'], outra=(b if q is a else a)['nome'], quanto=f'{r[0]:.0f} mm' + ('' if np.allclose(r[2], np.eye(3)) else ' e virou 90°'))); feito = True
            if feito: fala('moveu ' + q['nome']); break

# ---------------------------------------------------------------- 2. quem cede para quem, entre peças duras
def cede(a, b):
    """a é furada ou encurtada para b passar?"""
    ca, cb = a['categoria'], b['categoria']; na = a['nome'].lower(); pino = lambda q: q['categoria'] in ('mecanica', 'parafuso') and re.search(r'eixo|pino', q['nome'].lower())
    if pino(a): return cb in ('motor', 'eletronica', 'sensor') and not pino(b)
    if b.get('fio') and ca in ('estrutura', 'casca', 'acabamento', 'mecanica'): return True   # passa-fio
    if cb in ('parafuso', 'fixacao') and ca in ('eletronica', 'sensor', 'tela', 'audio', 'estrutura'): return True
    if TRANSM.search(na):   # dente abre lugar para a corrente e para o dente maior; o furo abre para o eixo do motor
        nb = b['nome'].lower(); v = lambda q: q['s'].volume()
        if 'corrente' not in na and ('corrente' in nb or pino(b) or cb == 'motor' and not TRANSM.search(nb) or 'engrenagem' in na and 'engrenagem' in nb and v(a) < v(b)): return True
    return ca in ('eletronica', 'tela') and bool(pino(b))
def corta_duros(P, J, op, est, rel):
    cad = lambda j: ([] if j is None else [j] + cad(J[j]['pai']))
    for a in P:
        if a['mole'] or a['aberta']: continue
        for b in P:
            if b is a or b['mole'] or not cede(a, b) or cad(a['junta']) != cad(b['junta']) and not TRANSM.search(a['nome']) or not toca(a['s'], b['s']) or frozenset((a['nome'], b['nome'])) in op['ignorar']: continue
            if (a['s'] ^ b['s']).volume() < .2: continue
            c = folgado([x for x in b['ms'] if x], .15); antes = a['s'].volume(); 
            for i, s in enumerate(a['ms']):
                if s and toca(s, c): r = s - c; r.volume() < s.volume() - .02 and (a['ms'].__setitem__(i, r), est['mudou'].__setitem__((a['ip'], a['malhas'][i]['i']), 1))
            a['s'] = soma(a['ms']); refaz(a); rel.append(dict(o='abriu furo' if a['categoria'] != 'mecanica' else 'encurtou', peca=a['nome'], outra=b['nome'], quanto=f"{antes - a['s'].volume():.0f} mm³"))
def refaz(q):
    """V e F a partir dos sólidos de agora"""
    V, F, n = [], [], 0
    for s in q['ms']:
        if s and not s.is_empty(): me = s.to_mesh(); v = np.asarray(me.vert_properties)[:, :3].astype(float); V.append(v); F.append(np.asarray(me.tri_verts).astype(int) + n); n += len(v)
    q['V'], q['F'] = (np.concatenate(V), np.concatenate(F)) if V else (np.zeros((0, 3)), np.zeros((0, 3), int))

# ---------------------------------------------------------------- 4. eixo e mancal onde a junta não tem
def ao_longo(ps, j, r, passo=.25):
    """faixas ao longo do eixo em que o disco de raio r está todo dentro das peças (ou encosta nelas, para as duras)"""
    e = np.array(j['eixo'], float); e /= np.linalg.norm(e); u = np.cross(e, [1, 0, 0] if abs(e[0]) < .9 else [0, 1, 0]); u /= np.linalg.norm(u); B = np.stack([u, np.cross(e, u), e]); g = np.r_[[(0, 0)], [(r * np.cos(a), r * np.sin(a)) for a in np.arange(0, 6.28, np.pi / 4)]]
    s = np.arange(-80, 80, passo) + passo / 2; C = np.zeros((len(ps), len(g), len(s)), bool)
    for k, q in enumerate(ps):
        T = (q['V'][q['F']] - j['ponto']) @ B.T
        for i, (x, y) in enumerate(g):
            c, z, t = S.colunas(T, 1., np.array([x + 1.7e-4, y + 2.3e-4]), (1, 1))
            if len(z): o = np.argsort(z); w = np.cumsum(t[o]); C[k, i] = (np.r_[0, w][np.searchsorted(z[o], s)] > 0)
    return s, C
def corridas(m):
    d = np.diff(np.r_[0, m.astype(int), 0]); return list(zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)))
def olho(P):
    """devolve a função que diz o quanto um ponto aparece por fora (0 escondido, 1 à vista): solta raios para 98 lados no desenho original"""
    Q = [q for q in P if q['ip'] >= 0 and not q.get('nova') and len(q['F'])]; V = np.concatenate([q['V0'] for q in Q]); lo, up = V.min(0), V.max(0); h = max(.8, float((up - lo).max()) / 150); lo = lo - 2 * h; n = np.ceil((up - lo) / h).astype(int) + 3; G = np.zeros(n, bool)
    for q in Q: k = ((S.pontos(q['V0'][q['F0']], h * .7) - lo) / h).astype(int); G[tuple(np.clip(k, 0, n - 1).T)] = True
    D = np.array([d for d in itertools.product((-2, -1, 0, 1, 2), repeat=3) if max(map(abs, d)) == 2], float); D /= np.linalg.norm(D, axis=1)[:, None]; T = np.arange(2.2 * h, float(np.linalg.norm(up - lo)) + 2 * h, .8 * h)
    def ve(X):
        X = np.atleast_2d(X); out = []
        for x in X:
            k = ((x + D[:, None] * T[:, None] - lo) / h).astype(int); f = ((k < 0) | (k >= n)).any(2); k = np.clip(k, 0, n - 1); b = G[tuple(np.moveaxis(k, 2, 0))] & ~f; out.append(1 - b.any(1).mean())
        return np.array(out)
    return ve
PARTES = [re.compile(x) for x in ('braco|bracinho|cotovelo', 'perna|quadril|coxa|joelho|pata', 'cabeca|pescoco', 'cintura|tronco', 'orelha', r'tornozelo|\bpes?\b')]
def combina(q, j):
    """o motor dos braços não vira motor da cabeça só porque está perto: vale o que o nome diz"""
    p = lambda t: {i for i, r in enumerate(PARTES) if r.search(''.join(c for c in unicodedata.normalize('NFD', str(t).lower()) if not unicodedata.combining(c)).replace('_', ' '))}
    a, b = p(q['nome']), p(f"{j.get('nome')} {j.get('rotulo')}"); return not a or not b or bool(a & b)
def giro_do_motor(q, j):
    """malhas do motor que giram com a junta (eixo e braço do servo): o eixo é redondo, fino, centrado na linha da junta e fica numa ponta"""
    if q['aberta'] or len(q['ms']) < 2 or not len(q['F']) or not combina(q, j): return None
    e = np.array(j['eixo'], float); e /= np.linalg.norm(e); z = (q['V'] - j['ponto']) @ e; za, zb = z.min(), z.max()
    if za > 25 or zb < -25: return None   # motor da outra ponta da mesma linha
    d = []
    for i, s in enumerate(q['ms']):
        if s is None or s.is_empty(): continue
        v = np.asarray(s.to_mesh().vert_properties)[:, :3] - j['ponto']; k = v @ e; pr = v - k[:, None] * e; c = (pr.min(0) + pr.max(0)) / 2; r = np.linalg.norm(pr - c, axis=1); d.append((i, float(k.min()), float(k.max()), float(np.linalg.norm(c)), float(r.max()), len(v) >= 16 and np.quantile(r, .1) > .9 * r.max() and largo(pr) > .8))
    for i, k0, k1, c, r, red in d:
        if not red or c > .9 or not 1.05 < r < 4.5: continue
        sg = 1 if zb - k1 < k0 - za else -1; ponta = zb if sg > 0 else za
        if (ponta - k1 if sg > 0 else k0 - ponta) > 4: continue
        base = k0 if sg > 0 else k1; g = [x[0] for x in d if (x[1] >= base - .2 if sg > 0 else x[2] <= base + .2)]
        if len(g) < len(d): return dict(malhas=g, ponta=float(ponta), sg=sg)
    return None
def motores(P, J):
    """junta -> (motor, malhas que giram, junta em que elas andam), só quando a peça movida encosta no eixo dele"""
    from scipy.spatial import cKDTree
    out = {}
    for n, j in J.items():
        if j['roda']: continue
        e = np.array(j['eixo'], float); e /= np.linalg.norm(e)
        for q in P:
            if q['categoria'] != 'motor' or q['junta'] not in (n, j['pai']) or TRANSM.search(q['nome']): continue
            g = giro_do_motor(q, j)
            if not g: continue
            hj = n if q['junta'] == j['pai'] else j['pai']; s = soma([q['ms'][i] for i in g['malhas']]); X = S.pontos(tri(s), .4); K = cKDTree(X)
            for x in P:
                if x is q or x['junta'] != hj or not len(x['F']) or (x['classe'] or x['categoria']) in ('extra', 'acabamento') or 'eixo' in x: continue
                if (np.maximum(x['V'].min(0), X.min(0)) - np.minimum(x['V'].max(0), X.max(0)) > .6).any(): continue
                if any(m is not None and not m.is_empty() and (m ^ s).volume() > .5 for m in x['ms']) or K.query(S.pontos(x['V'][x['F']], .5), distance_upper_bound=.6)[0].min() < .6: out[n] = (q, g['malhas'], hj); break
            if n in out: break
    return out
def poe_eixos(P, J, op, est, rel, antes):
    ve = est['ve'] = olho(P); mt = motores(P, J)
    from scipy.spatial import cKDTree
    cad = lambda j: ([] if j is None else [j] + cad(J[j]['pai'])); novos = []; nuv = {}
    pts = lambda q: nuv.setdefault(q['ip'], S.pontos(q['V'][q['F']], .8))
    for nome, j in J.items():
        G = [q for q in P if nome in cad(q['junta']) and len(q['F'])]; O = [q for q in P if nome not in cad(q['junta']) and len(q['F'])]
        if not G or not O: continue
        ok = any(x['nome'] == nome and x['pino'] and x['apoio_mm'] >= 1 for x in antes['juntas']) and nome not in op.get('perdeu_eixo', ())
        if ok: continue
        e = np.array(j['eixo'], float); e /= np.linalg.norm(e); pai = J[nome]['pai']; pinos = []
        for q in P:
            if q['mole'] or q['junta'] not in (nome, pai) or not (q['categoria'] in ('mecanica', 'parafuso') and re.search('eixo|pino', q['nome'], re.I) or q['categoria'] == 'motor' and q['junta'] == pai): continue
            if anel_no_eixo(q, j): w = q['V'] - j['ponto']; z = w @ e; rr = np.linalg.norm(w - z[:, None] * e, axis=1); pinos.append((q, z, rr))
        if any(q['junta'] == pai and any(x['junta'] == nome and TRANSM.search(x['nome']) for x in G) for q, *_ in pinos): continue   # engrenagem direto no eixo do motor
        if nome in mt: rel.append(dict(o='usa o eixo do motor', peca=mt[nome][0]['nome'], quanto=j.get('rotulo') or nome)); continue
        sv = next(((q, g) for q in P if q['categoria'] == 'motor' and q['junta'] in (nome, pai) and not TRANSM.search(q['nome']) for g in [giro_do_motor(q, j)] if g), None)
        if sv:   # o eixo do motor já está na linha da junta, só não chega na peça: um prato no eixo dele faz a ligação
            q, g = sv; hj = nome if q['junta'] == pai else pai; e = np.array(j['eixo'], float); e /= np.linalg.norm(e); z = g['ponta'] + .05 * g['sg']; disco = lambda c, r=4.2: cilindro(j['ponto'], e, *sorted((z, z + c * g['sg'])), r)
            bate = lambda c: any(x is not q and not x['mole'] and x['categoria'] != 'parafuso' and any(x['ms']) and toca(x['s'], c) and (x['s'] ^ c).volume() > .5 for x in P)
            alvo = [x for x in P if x['mole'] and x['junta'] == hj and any(x['ms'])]; comp = next((float(c) for c in np.arange(1.8, 8.1, .4) if any(toca(x['s'], disco(c)) and (x['s'] ^ disco(c)).volume() > 1 for x in alvo)), 1.8)
            comp = comp if not bate(disco(comp)) else 1.8
            if alvo and not bate(disco(comp)): c = disco(comp); x = dict(ip=950 + len(P), nome=f"Prato do servo: {j.get('rotulo') or nome}", categoria='estrutura', classe='estrutura', conjunto=None, imprimivel=True, junta=hj, malhas=[dict(i=0)], ms=[c], s=c, mole=True, aberta=0, nova=True); refaz(x); x['V0'] = x['V']; P.append(x); rel.append(dict(o='pôs prato no motor', peca=q['nome'], outra=j.get('rotulo') or nome, quanto=f'{comp:.1f} mm')); continue
        pinos = [t for t in pinos if t[0]['junta'] == nome and t[0]['categoria'] != 'motor']
        if pinos:
            q, z, rr = pinos[0]; rp = float(rr.max()); X = [(x, S.pontos(x['V'][x['F']], .8)) for x in P if x is not q and len(x['F'])]; mel = None
            for lg, t in [(lg, t) for lg in (1.5, 1.) for t in np.arange(z.min() + lg + .1, z.max() - lg, .4)]:
                if lg < 1.5 and mel: break
                c = np.array(j['ponto']) + e * t; perto, dist = False, 99.
                for x, pv in X:
                    w = pv - c; zz = np.abs(w @ e); r_ = np.linalg.norm(w - (w @ e)[:, None] * e, axis=1); no = (zz < lg + .1) & (r_ < rp + (2.3 if lg > 1 else 1.7))
                    if no.any(): perto = True; break
                    if pai in ([x['junta']] if x['junta'] == pai else []): dist = min(dist, float(np.linalg.norm(w, axis=1).min()))
                if not perto: dist += 60 * float(ve(c)[0])
                if not perto and (mel is None or dist < mel[0]): mel = (dist, t, lg)
            if mel: _, t, lg = mel; c = cilindro(j['ponto'], e, t - lg, t + lg, rp + (2.2 if lg > 1 else 1.6)); q = dict(ip=950 + len(P), nome=f"Mancal do eixo: {j.get('rotulo') or nome}", categoria='estrutura', classe='estrutura', conjunto=None, imprimivel=True, junta=pai, malhas=[dict(i=0)], ms=[c], s=c, mole=True, aberta=0, nova=True); refaz(q); q['V0'] = q['V']; P.append(q); rel.append(dict(o='pôs mancal', peca=q['nome'], quanto='no eixo que já existe')); continue
        Gm = [q for q in G if q['junta'] == nome and q['mole']]; pai = J[nome]['pai']; Om = [q for q in O if q['mole'] and q['junta'] == pai] or [q for q in O if q['mole']]
        tam = min((float(np.sort(np.ptp(q['V'], axis=0))[1]) for q in Gm), default=20.); r = 1.5 if tam > 13 else 1. if tam > 7 else .75
        if not Gm or not Om: rel.append(dict(o='não conseguiu', peca=nome, quanto='a junta não tem peça impressa dos dois lados para segurar um eixo')); continue
        Gd, Od = [q for q in G if not q['mole']], [q for q in O if not q['mole'] and q['categoria'] != 'acabamento']
        s, cg = ao_longo(Gm, j, r + .8); _, co = ao_longo(Om, j, r + .8); fg, fo = cg.all(1).any(0), co.all(1).any(0); _, dg = ao_longo(Gd, j, r + .3) if Gd else (0, np.zeros((1, 1, len(s)), bool)); _, do = ao_longo(Od, j, r + .3) if Od else (0, np.zeros((1, 1, len(s)), bool)); dur = dg.any((0, 1)) | do.any((0, 1))
        fg &= ~dur; so_o = fo & ~fg & ~dur; so_g = fg & ~fo; ambos = fg & fo; mel = None
        # onde os dois se sobrepõem o corretor vai abrir lugar para a peça que gira: vale como dela
        rg, ro = [c for c in corridas(so_g | ambos) if (c[1] - c[0]) * .25 >= 1.5], [c for c in corridas(so_o) if (c[1] - c[0]) * .25 >= .9]
        for a in rg:
            for b in ro:
                g = max(b[0] - a[1], a[0] - b[1], 0); ini, fim = min(a[1], b[1]), max(a[0], b[0])
                if dur[ini:fim].any(): continue
                c = g * .25 + 3 / min((b[1] - b[0]) * .25, 6) + 2 / min((a[1] - a[0]) * .25, 6)
                if mel is None or c < mel[0]: mel = (c, a, b)
        e = np.array(j['eixo'], float); e /= np.linalg.norm(e); S_ = lambda i: s[0] - .125 + i * .25
        def tubo(q, a, b): est['buchas'].append((q, cilindro(j['ponto'], e, a, b, r + 2.1)))
        if op.get('evita', {}).get(nome): mel = None
        if mel:
            op.setdefault('lugar_eixo', {})[nome] = float(s[mel[2][0]]); _, a, b = mel; cima = b[0] >= a[1] or (b[0] + b[1]) > (a[0] + a[1])
            if cima: z0, z1 = max(S_(a[0]) + .6, S_(a[1]) - 8), min(S_(b[1]), S_(b[0]) + 8); mg, mo = (z0 - .8, S_(a[1])), (S_(b[0]), max(z1, S_(b[0]) + 3))
            else: z0, z1 = max(S_(b[0]), S_(b[1]) - 8), min(S_(a[1]) - .6, S_(a[0]) + 8); mg, mo = (S_(a[0]), z1 + .8), (min(z0, S_(b[1]) - 3), S_(b[1]))
            qg = Gm[int(np.argmax(cg[:, :, a[0]:a[1]].sum((1, 2))))]; qo = Om[int(np.argmax(co[:, :, b[0]:b[1]].sum((1, 2))))]
            if qg['categoria'] == 'casca': tubo(qg, *mg)
            if qo['categoria'] == 'casca': tubo(qo, *mo)
        elif op.get('evita', {}).get(nome) and guia_redonda(P, J, nome, Gm, Om, op, rel): continue
        else:   # não há peça dos dois lados na linha do eixo: faz um cubo na peça que gira e um mancal na outra, ligados por ponte
            livre = ~dur; cen = (np.concatenate([q['V'] for q in Gm]) - j['ponto']) @ e; lados = []; oca = lambda q: q['categoria'] == 'casca' and float(np.ptp(q['V'], axis=0).min()) > 14 and q['s'].volume() > 1200; (fg2, KG2), (fo2, KO2) = ((ao_longo([q for q in ps if not oca(q)], j, r + .8)[1].all(1).any(0) if not all(map(oca, ps)) else np.zeros(len(s), bool), cKDTree(np.concatenate([pts(q) for q in ps if oca(q)])) if any(map(oca, ps)) else None) for ps in (Gm, Om)); KG, KO = (cKDTree(np.concatenate([pts(q) for q in ps])) for ps in (Gm, Om))
            for a, b in corridas(livre):
                if (b - a) * .25 < 7.5: continue
                t = np.arange(S_(a) + 3.7, S_(b) - 3.7, 1.)
                if not len(t): continue
                lin = lambda k, d: np.minimum(k.query(np.array(j['ponto']) + e * (t + d)[:, None])[0], 60); base_ = np.abs(t - np.median(cen)) * .1
                for g in (1, -1): lados += list(zip(base_ + lin(KG, -1.9 * g) + lin(KO, 1.9 * g), t, [g] * len(t), lin(KG2, 1.9 * g) if KG2 else 99 + 0 * t, lin(KO2, -1.9 * g) if KO2 else 99 + 0 * t))
            ff = lambda m, a, b: bool(m[(s > a) & (s < b)].any()); lados = [(c + (60 if ff(fg if lg < 5.8 else fg2, *((t + .3, t + 3.6) if g > 0 else (t - 3.6, t - .3))) else 0) + (60 if ff(fo if lo_ < 5.8 else fo2, *((t - 3.6, t - .3) if g > 0 else (t + .3, t + 3.6))) else 0), t, g) for c, t, g, lg, lo_ in lados]   # lugar que a casca oca deixa livre não conta como ocupado
            lados = [x for x in lados if all(abs(x[1] - v) > 6 for v in op.get('evita', {}).get(nome, ()))]
            if not lados: rel.append(dict(o='não conseguiu', peca=nome, quanto='não há lugar livre na linha do eixo')); continue
            lados = sorted(lados)[:160]; vs = ve(np.array([np.array(j['ponto']) + e * t for _, t, _ in lados])); lados = [(c + 80 * float(v), t, g) for (c, t, g), v in zip(lados, vs)]   # de preferência onde não aparece por fora
            _, t, sg = min(lados); op.setdefault('lugar_eixo', {})[nome] = float(t); z0, z1 = t - 3.4, t + 3.4; ig = (t - 3.6, t - .3) if sg > 0 else (t + .3, t + 3.6); io = (t + .3, t + 3.6) if sg > 0 else (t - 3.6, t - .3)
            for ps, (a, b), jt, nm in ((Gm, ig, nome, 'Cubo'), (Om, io, pai, 'Mancal')):   # a ponte até o resto sai na hora de prender, desviando do que houver no caminho
                c = cilindro(j['ponto'], e, a, b, r + 2.1); q = dict(ip=950 + len(P), nome=f"{nm} do eixo: {j.get('rotulo') or nome}", categoria='estrutura', classe='estrutura', conjunto=None, imprimivel=True, junta=jt, malhas=[dict(i=0)], ms=[c], s=c, mole=True, aberta=0, nova=True); refaz(q); q['V0'] = q['V']; P.append(q)
        cil = cilindro(j['ponto'], e, z0, z1, r); q = dict(ip=-1 - len(novos), nome=f"Eixo de aço Ø{2 * r:g} mm: {j.get('rotulo') or nome}", categoria='mecanica', classe='mecanismo', conjunto=None, imprimivel=False, junta=nome, malhas=[dict(i=0)], ms=[cil], s=cil, mole=False, aberta=0); refaz(q); q['V0'] = q['V']; q['eixo'] = dict(junta=nome, de=round(z0, 3), ate=round(z1, 3), r=r, preso='dentro', nome=q['nome']); novos.append(q); rel.append(dict(o='pôs eixo', peca=q['nome'], quanto=f'{z1 - z0:.0f} mm')); P.append(q)

def guia_redonda(P, J, nome, Gm, Om, op, rel):
    """não cabe eixo no meio (há pilha ou motor ali): um anel gira dentro do outro, em volta do que ocupa o centro"""
    from scipy.spatial import cKDTree
    j = J[nome]; p, e = np.array(j['ponto'], float), np.array(j['eixo'], float); e /= np.linalg.norm(e); pai = j['pai']; H = 4.
    def rz(q): w = S.pontos(q['V'][q['F']], .7) - p; z = w @ e; return z, np.linalg.norm(w - z[:, None] * e, axis=1)
    duro = [rz(q) for q in P if not q['mole'] and len(q['F']) and q['categoria'] != 'cabo']; Z, R = (np.concatenate(x) for x in zip(*duro)) if duro else (np.zeros(0), np.zeros(0))
    zg, rg = (np.concatenate(x) for x in zip(*map(rz, Gm))); zo, ro = (np.concatenate(x) for x in zip(*map(rz, Om))); KG, KO = cKDTree(np.c_[zg, rg]), cKDTree(np.c_[zo, ro]); mel = None
    envelope = envelope_local(j, (Gm, Om))
    if envelope is None:
        rel.append(dict(o='não conseguiu', peca=nome, quanto='guia sem envelope local verificável; manter junta pendente'))
        return False
    r_lim, z0, z1 = envelope
    for r in np.arange(3.5, min(float(rg.max()), float(ro.max()), r_lim) + 1e-6, .5):
        for z in np.arange(max(zo.min(), zg.min(), z0), min(zo.max(), zg.max(), z1) - H + 1e-6, .5):
            if len(Z) and ((Z > z - .4) & (Z < z + H + .4) & (R > r - 2.1) & (R < r + 2.3)).any(): continue
            dg = float(KG.query([[z + H / 2, r - .8]])[0][0])
            do = float(KO.query([[z + H / 2, r + 1.1]])[0][0])
            if max(dg, do) > 2.: continue  # contato local verificável dos dois lados
            c = dg + do + .05 * r  # preferir a menor solução que cabe
            if mel is None or c < mel[0]: mel = (c, r, z)
    if mel is None: return False
    _, r, z = mel; tubo = lambda a, b: cilindro(p, e, z, z + H, b, 72) - cilindro(p, e, z - 1, z + H + 1, a, 72)
    aneis = ((tubo(r - 1.7, r), nome, 'Anel de giro'), (tubo(r + .2, r + 2.), pai, 'Guia do anel'))
    # Conferência volumétrica real antes de modificar P: não cortar eletrônica
    # ou motores para acomodar uma guia que sequer cabe na articulação.
    for c, jt, _ in aneis:
        if c.is_empty() or any(not q['mole'] and q['categoria'] != 'cabo' and q['s'] and toca(q['s'],c) and (q['s'] ^ c).volume() > .5 for q in P):
            return False
    for c, jt, nm in aneis:
        q = dict(ip=950 + len(P), nome=f"{nm}: {j.get('rotulo') or nome}", categoria='estrutura', classe='estrutura', conjunto=None, imprimivel=True, junta=jt, malhas=[dict(i=0)], ms=[c], s=c, mole=True, aberta=0, nova=True); refaz(q); q['V0'] = q['V']; q['verifica_guia'] = dict(ponto=p.tolist(), eixo=e.tolist(), r_externo=float(r_lim+2.), z0=float(z0), z1=float(z1)); P.append(q)
    rel.append(dict(o='pôs guia redonda', peca=j.get('rotulo') or nome, quanto=f'Ø{2 * r:.0f} mm: no centro não cabe eixo')); return True

# conjunto só com peças compradas (sem nada impresso): a oficina desenha um suporte
def esqueleto(P, J, est, rel):
    ip = 900
    for jt in [None] + list(J):
        G = [q for q in P if q['junta'] == jt and q['ip'] >= 0]
        if any(q['mole'] for q in G) or jt and J[jt]['roda']: continue
        if not G:
            if not any(J[k]['pai'] == jt for k in J) or jt is None: continue
            c, t = np.array(J[jt]['ponto'], float), np.array([9., 9., 9.])   # junta só de passagem: um cubo que leva os dois eixos
            pt = next((x for x in (giro_do_motor(q, J[jt]) for q in P if q['categoria'] == 'motor' and q['junta'] == J[jt]['pai'] and len(q['F'])) if x), None)
            if pt: e = np.array(J[jt]['eixo'], float); c = c + e / np.linalg.norm(e) * (pt['ponta'] + 2. * pt['sg'])   # na ponta do motor que faz esse giro
        else:
            D = [q for q in G if q['categoria'] not in ('casca', 'acabamento')]
            if not D: continue
            g = max(D, key=lambda q: float(np.prod(np.ptp(q['V'], axis=0)))); lo, hi = g['V'].min(0), g['V'].max(0); cen = np.mean([(q['V'].min(0) + q['V'].max(0)) / 2 for q in D], axis=0); k = int(np.argmax(np.abs(cen - (lo + hi) / 2) / (hi - lo + 1))); t = np.clip((hi - lo) * .7, 5, 40); t[k] = 2.4; c = (lo + hi) / 2; sg = 1 if cen[k] >= c[k] else -1; c[k] = (hi[k] + 1.25) if sg > 0 else (lo[k] - 1.25)
        s = M.cube(t, True).translate(c); outros = [q for q in P if not q['mole'] and q['junta'] == jt and any(q['ms']) and toca(q['s'], s)]
        if outros: s = s - folgado([x for q in outros for x in q['ms'] if x], .1)
        if s.is_empty() or s.volume() < 20: continue
        q = dict(ip=ip, nome='Suporte interno' + (f": {J[jt].get('rotulo') or jt}" if jt else ''), categoria='estrutura', classe='estrutura', conjunto=None, imprimivel=True, junta=jt, malhas=[dict(i=0)], ms=[s], s=s, mole=True, aberta=0, nova=True); refaz(q); q['V0'] = q['V']; P.append(q); ip += 1; rel.append(dict(o='desenhou', peca=q['nome'], quanto='suporte impresso'))

# ---------------------------------------------------------------- 5. pontes para o que ficou solto
def cheio(guarda, q, h, k=None, j=None, g=0.):
    """casas da grade ocupadas pela peça (girada ou não), contadas uma vez só e guardadas"""
    c = (q['ip'], id(q['V']), h, k, round(g, 3), j and (j['min'], j['max']))
    if c not in guarda:
        T = q['V'] if k is None else S.girar(q['V'], j['ponto'], j['eixo'], g); o = np.floor(T.min(0) / h).astype(int) - 1; n = np.ceil(T.max(0) / h).astype(int) - o + 2; guarda[c] = (q['V'], (np.argwhere(encher(T[q['F']], o * h, n, h)) + o).astype(np.int32))
    return guarda[c][1]
def rota(P, J, a, b, h=1., guarda=None):
    """caminho mais curto entre duas peças sem encostar em mais nada, nem no que gira"""
    from scipy.ndimage import binary_dilation
    from skimage.graph import MCP_Geometric
    cad = lambda j: ([] if j is None else [j] + cad(J[j]['pai'])); lo = np.minimum(a['V'].min(0), b['V'].min(0)) - 15; hi = np.maximum(a['V'].max(0), b['V'].max(0)) + 15; h = float(np.ceil(max(h, float((np.prod(hi - lo) / 4e6) ** (1 / 3))) * 20) / 20); guarda = {} if guarda is None else guarda; base = np.floor(lo / h).astype(int); lo = base * h; n = np.ceil((hi - lo) / h).astype(int) + 1; O = np.zeros(n, bool); meu = cad(a['junta'])
    def marca(G, x): x = x - base; x = x[((x >= 0) & (x < n)).all(1)]; G[tuple(x.T)] = True
    for q in P:
        if not len(q['F']): continue
        mv = [k for k in cad(q['junta']) if k not in meu]; mv2 = [k for k in meu if k not in cad(q['junta'])]
        if q is not a and q is not b: marca(O, cheio(guarda, q, h))
        for k in mv[-1:] + mv2[:1]:
            j = J[k]
            if j['roda'] and q['mole']: continue
            for g in np.linspace(j['min'], j['max'], 7): marca(O, cheio(guarda, q, h, k, j, g if k in mv else -g))
    O0 = O; O = binary_dilation(O, iterations=int(np.ceil(1.6 / h))); fora = np.ones(n, bool); cas = [q for q in P if q['mole'] and q['categoria'] == 'casca' and cad(q['junta']) == meu]
    A, B = np.zeros(n, bool), np.zeros(n, bool); marca(A, cheio(guarda, a, h)); marca(B, cheio(guarda, b, h)); O &= ~((A | B) & ~O0); cust = np.where(O, -1., 1.); cust[(A | B) & ~O] = .3; ini, fim = np.argwhere(A & ~O), np.argwhere(B & ~O)   # dentro das duas pontas pode andar
    if not len(ini) or not len(fim): return None
    m = MCP_Geometric(cust); C, _ = m.find_costs(ini[:: max(1, len(ini) // 4000)], fim[:: max(1, len(fim) // 4000)]); v = C[tuple(fim.T)]; k = int(np.argmin(v))
    if not np.isfinite(v[k]) or v[k] * h > 160: return None
    p = np.array(m.traceback(tuple(fim[k])), float) * h + lo; keep = [0]   # estica a linha: só guarda as quinas
    while keep[-1] < len(p) - 1:
        i = keep[-1]; j = len(p) - 1
        while j > i + 1:
            t = np.linspace(0, 1, int(np.linalg.norm(p[j] - p[i]) / h * 2) + 2)[:, None]; x = np.round((p[i] + (p[j] - p[i]) * t - lo) / h).astype(int)
            if not O[tuple(x.T)].any(): break
            j -= 1
        keep.append(j)
    p = p[keep]; bola = lambda c: M.sphere(1.25, 14).translate(c); return soma([M.batch_hull([bola(p[i]), bola(p[i + 1])]) for i in range(len(p) - 1)]) if len(p) > 1 else bola(p[0])
def prende(P, J, op, est, rel):
    from scipy.spatial import cKDTree
    kt = {}; gd = {}; mt = {q['ip']: (g, hj) for q, g, hj in motores(P, J).values()}; P2 = []
    for q in P:   # do motor, o corpo se prende de um lado e o eixo do outro: contam separados
        if q['ip'] not in mt or q['mole'] or any(x is None for x in q['ms']): P2.append(q); continue
        g, hj = mt[q['ip']]
        for k, (l, jt) in enumerate((([i for i in range(len(q['ms'])) if i not in g], q['junta']), (sorted(g), hj))):
            ms = [q['ms'][i] for i in l if not q['ms'][i].is_empty()]
            if ms: x = dict(q, ip=(q['ip'], k), junta=jt, ms=ms, s=soma(ms)); refaz(x); P2.append(x)
    P = P2
    def nuvem(q):
        if q['ip'] not in kt: X = S.pontos(q['V'][q['F']], .7); kt[q['ip']] = (X, cKDTree(X))
        return kt[q['ip']]
    def juntas_(a, b):
        l, u = np.maximum(a['V'].min(0), b['V'].min(0)) - .45, np.minimum(a['V'].max(0), b['V'].max(0)) + .45
        if (u < l).any(): return False
        A, B = nuvem(a), nuvem(b); (A, B) = (A, B) if len(A[0]) > len(B[0]) else (B, A); X = B[0]; X = X[((X >= l) & (X <= u)).all(1)]
        return len(X) > 0 and bool(np.isfinite(A[1].query(X, distance_upper_bound=.45)[0]).any())
    def amostra(q, n=2500): X = nuvem(q)[0]; return X[:: max(1, len(X) // n)]
    def vao(a, b): return float(np.linalg.norm(np.maximum(0, np.maximum(a['V'].min(0), b['V'].min(0)) - np.minimum(a['V'].max(0), b['V'].max(0)))))
    def solta(q): return (q['classe'] or q['categoria']) not in ('extra', 'acabamento')
    for jt in {q['junta'] for q in P}:
        G = [q for q in P if q['junta'] == jt and len(q['F'])]; pai = list(range(len(G)))
        def raiz(i):
            while pai[i] != i: i = pai[i]
            return i
        for x in range(len(G)):
            for y in range(x + 1, len(G)):
                if raiz(x) != raiz(y) and juntas_(G[x], G[y]): pai[raiz(x)] = raiz(y)
        cj = {}; [cj.setdefault(raiz(i), []).append(G[i]) for i in range(len(G))]; cj = sorted(cj.values(), key=lambda c: (not any(q['mole'] for q in c), -sum(float(np.prod(np.ptp(q['V'], axis=0))) for q in c)))
        for c in cj[1:]:
            if not any(solta(q) for q in c): continue
            base = [q for q in cj[0] if q['mole']]; alvo = c
            if not base: base = [q for q in c if q['mole']]; alvo = cj[0]
            if not base: rel.append(dict(o='não conseguiu', peca=c[0]['nome'], quanto='solta e sem peça impressa por perto')); continue
            cand = []
            for _, a, b in sorted(((vao(a, b), a, b) for a in alvo for b in base), key=lambda t: t[0])[:12]:
                X = amostra(a); dd, ii = nuvem(b)[1].query(X); o = np.argsort(dd); o = np.unique(np.r_[o[:12], o[::max(1, len(o) // 60)]]); cand += [(dd[k], a, b, X[k], nuvem(b)[0][ii[k]]) for k in o]
            cand = sorted(cand, key=lambda t: t[0])[:400]; vs = est['ve'](np.array([(t[3] + t[4]) / 2 for t in cand])); cand = [t for _, _, t in sorted(((t[0] + 25 * float(v), i, t) for i, (t, v) in enumerate(zip(cand, vs))), key=lambda t: t[:2])]; fez = []; per = {}
            for dd, a, b, pa, pb in cand[:260]:
                if len(fez) == 2: break
                if fez and min(np.linalg.norm(pa - f) for f in fez) < 5: continue
                v = pa - pb; L = np.linalg.norm(v); v = v / L if L > .05 else np.array([0, 1., 0]); t = cilindro(pb, v, -1.1, L + .6, 1.2, 12); outros = [q for q in P if q is not a and q is not b and toca(q['s'], t, .3)]
                if any(nuvem(q)[1].query(pb + v * np.arange(0, L + .6, .5)[:, None], distance_upper_bound=1.45)[0].min() < 1.4 for q in outros if len(q['F'])): continue
                fa = [x for x in a['ms'] if x and not x.is_empty()]; t = t - (folgado(fa, .1) if not a['mole'] else M()); t = max(t.decompose(), key=lambda x: x.volume(), default=None)
                if t is None: continue
                vivos = [i for i in range(len(b['ms'])) if b['ms'][i] and not b['ms'][i].is_empty()]; i = max(vivos, key=lambda i: (b['ms'][i] ^ t).volume())
                if L > .5 and (b['ms'][i] ^ t).volume() < .02: continue
                b['ms'][i] = b['ms'][i] + t; est['mudou'][b['ip'], b['malhas'][i]['i']] = 1; b['s'] = soma(b['ms']); fez.append(pa)
            if not fez:
                for a in sorted(alvo, key=lambda q: (not q['mole'], -float(np.prod(np.ptp(q['V'], axis=0)))))[:3]:
                    for b in sorted(base, key=lambda q: vao(q, a))[:3]:
                        t = rota(P, J, a, b, guarda=gd)
                        if t is None: continue
                        t = t - soma([folgado([x for x in q['ms'] if x and not x.is_empty()], .15) for q in P if q is not b and (q is not a or not a['mole']) and any(q['ms']) and toca(q['s'], t, .3)]); vivos = [i for i in range(len(b['ms'])) if b['ms'][i] and not b['ms'][i].is_empty()]; i = max(vivos, key=lambda i: (b['ms'][i] ^ t).volume()); ts = [x for x in t.decompose() if (x ^ b['ms'][i]).volume() > .3]
                        if not ts: continue
                        b['ms'][i] = b['ms'][i] + soma(ts); est['mudou'][b['ip'], b['malhas'][i]['i']] = 1; b['s'] = soma(b['ms']); refaz(b); kt.pop(b['ip'], None); fez = [0]; break
                    if fez: break
            rel.append(dict(o='prendeu', peca=', '.join(q['nome'] for q in c)[:120], quanto=f'{len(fez)} ponte' + 's' * (len(fez) > 1)) if fez else dict(o='não conseguiu', peca=c[0]['nome'], quanto='solta e sem caminho livre para uma ponte'))
    for q in P: refaz(q) if q['mole'] else None

# ---------------------------------------------------------------- conferir
CLASSE = {'motor': 'mecanismo', 'mecanica': 'mecanismo', 'casca': 'carcaca', 'acabamento': 'extra'}
def medidas(P):
    """peça comprada comparada com a peça real (PAQUÍMETRO): só as que estão fora da medida"""
    ps = []
    for q in P:
        if q['imprimivel'] or q.get('nova') or 'eixo' in q or not len(q['V']): continue
        V = q['V0']; g = np.radians(np.arange(0, 90, 5)); X = [np.ptp(np.c_[V[:, a] * np.cos(t) + V[:, b] * np.sin(t), V[:, b] * np.cos(t) - V[:, a] * np.sin(t), V[:, c]], axis=0) for a, b, c in ((0, 2, 1), (0, 1, 2), (1, 2, 0)) for t in g]; ps.append(dict(nome=q['nome'], medidas_mm=min(X, key=lambda m: float(np.prod(m))).tolist()))
    return [dict(nome=x['nome'], tipo=x['tipo'], medida=x['medidas_mm'], real=x.get('real_mm'), desvio=x['desvio_mm']) for x in paquimetro.calcular(dict(pecas=ps), {})['pecas'] if x['certo'] is False] if ps else []
def conferir(P, J, ignorar):
    ps, vis, dono, JJ, ig2 = [], {}, [], {n: dict(j) for n, j in J.items()}, []; mt = {}
    for n, (q, g, hj) in motores(P, J).items(): mt.setdefault(q['ip'], (n, g, hj))
    for q in P:
        if not len(q['F']): continue
        n = q['nome']; vis[n] = vis.get(n, 0) + 1; n += f' #{vis[n]}' if vis[n] > 1 else ''
        d = dict(nome=n, vertices=q['V'], faces=q['F'], classe=q['classe'] or CLASSE.get(q['categoria'], 'estrutura'), junta=q['junta'], conjunto=q['conjunto'], tecido=bool(q.get('tecido') or 'pintura' in q['nome'].lower()), acompanha=q.get('acompanha') or [], engrena=bool(TRANSM.search(q['nome'])) or q['categoria'] == 'motor' and any(j['roda'] and j['pai'] == q['junta'] and anel_no_eixo(q, j) for j in J.values()))
        if q['ip'] in mt:   # o eixo e o braço do servo andam com a peça que ele move
            k, g, hj = mt[q['ip']]; vf = [x.to_mesh() for i, x in enumerate(q['ms']) if x and not x.is_empty() and i in g]; vc = [x.to_mesh() for i, x in enumerate(q['ms']) if x and not x.is_empty() and i not in g]
            junta_ = lambda l: (np.concatenate([np.asarray(m.vert_properties)[:, :3] for m in l]).astype(float), np.concatenate([np.asarray(m.tri_verts).astype(int) + o for m, o in zip(l, np.cumsum([0] + [len(m.vert_properties) for m in l]))]))
            V, F = junta_(vf); ps.append(dict(d, nome='Eixo de saída: ' + n, vertices=V, faces=F, junta=hj)); dono.append(q); d['vertices'], d['faces'] = junta_(vc); ig2.append(['Eixo de saída: ' + n, n]); JJ[k]['motor'] = n
        ps.append(d); dono.append(q)
    lig = [[a['nome'], b['nome']] for a, q in zip(ps, dono) if q.get('fio') for b, r in zip(ps, dono) if r['categoria'] in ('motor', 'eletronica', 'sensor')]   # o fio entra no motor e na placa: é a ligação
    r = encaixe.calcular(dict(pecas=ps, juntas=list(JJ.values()), ignorar=[list(x) for x in ignorar] + lig + ig2), {}); r['medidas'] = medidas(P); return r
def le(d, op=None):
    op = dict(op or {}); op['ignorar'] = {frozenset(map(str, x)) for x in d.get('ignorar') or []}; op.setdefault('fixas', [])
    J = {j['nome']: dict(j) for j in d['juntas']}; P = []; rel = []
    for q in d['pecas']:
        q = dict(q); V, F = b2(q.pop('v'), '<f4').reshape(-1, 3).astype(float), b2(q.pop('f'), '<u4').reshape(-1, 3).astype(int); q['V'], q['F'], q['V0'], q['F0'] = V, F, V, F; q['ms'] = []; nv = nf = 0
        for m in q['malhas']: mm = solido(V[nv:nv + m['nv']], F[nf:nf + m['nf']] - nv); q['ms'].append(mm if mm or q['categoria'] == 'tela' else tapa(V[nv:nv + m['nv']], F[nf:nf + m['nf']] - nv)); nv += m['nv']; nf += m['nf']
        if all(q['ms']) and len(F) > 6000 and not op.get('inteira'):   # malha fina demais para a conta: 0,04 mm a menos de detalhe e muito menos triângulo (a peça que não for cortada fica com a malha original)
            q['ms'] = [x.simplify(.04) if x.num_tri() > 3000 else x for x in q['ms']]; refaz(q)
        if FIO.search(q['nome']): q['tecido'] = q['fio'] = True
        if re.search('skate', q['nome'], re.I): q['tecido'] = q['apoio'] = True   # apoio de que o robô desce para andar: vale só com ele parado
        q['aberta'] = sum(s is None for s in q['ms']); q['s'] = soma(q['ms']); q['mole'] = (q['categoria'] == 'casca' or bool(q['imprimivel'])) and not q['aberta'] and q['nome'] not in op['fixas']; P.append(q)
    ch = encaixe.sem_chao({n: (j['pai'], j['ponto'], j['eixo']) for n, j in J.items()}, [(q['junta'], float(np.prod(np.ptp(q['V'], axis=0)))) for q in P if len(q['F'])]); op['chao'] = ch
    if ch is not None:   # sem peça parada: a maior parte do robô vira o chão, e o giro das outras é contado a partir dela
        c = J.pop(ch); u = lambda k: np.array(k['eixo'], float) / np.linalg.norm(k['eixo']); op['c_chao'] = c; op['irmas'] = {}
        for q in P: q['junta'] = None if q['junta'] == ch else q['junta']
        for n, j in J.items():
            if j['pai'] is None and abs(u(j) @ u(c)) > .9999 and not j['roda']: sg = float(np.sign(u(j) @ u(c))); op['irmas'][n] = (j['min'], j['max'], sg); j['min'], j['max'] = min(j['min'], -c['min'] * sg, -c['max'] * sg), max(j['max'], -c['min'] * sg, -c['max'] * sg)
            if j['pai'] == ch: j['pai'] = None
    return P, J, op, rel
def volta_chao(r, op):
    """devolve o chão ao nome que ele tem no desenho"""
    ch = op.get('chao')
    if ch is None: return r
    for l in ('novas', 'eixos'):
        for x in r[l]: x['junta'] = ch if x.get('junta') is None else x['junta']
    for n, (a, b, sg) in op['irmas'].items():
        if n in r['limites']:
            lo, hi = r['limites'][n]; r['limites'][n] = [max(lo, a), min(hi, b)]; c = op['c_chao']; k = r['limites'].get(ch) or [c['min'], c['max']]; x, y = sorted((-lo * sg, -hi * sg)); r['limites'][ch] = [max(k[0], x), min(k[1], y)]
            if r['limites'][n] == [a, b]: del r['limites'][n]
    if r['limites'].get(ch) == [op['c_chao']['min'], op['c_chao']['max']]: del r['limites'][ch]
    for k in ('antes', 'depois'):
        l = [x for x in r[k]['juntas'] if x['nome'] in op['irmas']]
        if l and not any(x['nome'] == ch for x in r[k]['juntas']): r[k]['juntas'].append(dict(max(l, key=lambda x: x['apoio_mm']), nome=ch, gira=all(x['gira'] for x in l), livre_graus=None))
        for x in r[k]['problemas']: x['junta'] = ch if x['tipo'] == 'solta' and x['junta'] is None else x['junta']
    return r
def acerta_rodas(P, J, op, rel):
    novas = []
    for q in P:   # servo que está dentro do corpo mas foi desenhado girando com o braço ou a perna: o corpo dele fica parado e só o eixo gira
        n = q['junta']
        if q['categoria'] != 'motor' or n is None or J[n]['roda'] or J[n]['pai'] is not None or any(j['pai'] == n for j in J.values()) or not len(q['V']): continue
        dentro = lambda j: max([float(np.all((q['V'] > x['V'].min(0)) & (q['V'] < x['V'].max(0)), axis=1).mean()) for x in P if x['junta'] == j and x['categoria'] == 'casca' and len(x['V'])] or [0])
        if dentro(None) > .5 and dentro(n) < .6: q['junta'] = None; q['T'] = np.eye(4); q['parou'] = True; rel.append(dict(o='prendeu no corpo', peca=q['nome'], quanto='o servo girava junto; agora só o eixo dele gira'))
    for n, j in list(J.items()):
        if not j['roda']: continue
        e = np.array(j['eixo'], float); e /= np.linalg.norm(e); G = [q for q in P if q['junta'] == n and len(q['V'])]; gr = {}
        for q in G:
            if q['categoria'] == 'motor' and re.match('motor', q['nome'], re.I) or re.match('corrente|esteira|correia', q['nome'], re.I): q['junta'] = j['pai']; q['T'] = np.eye(4); q['parou'] = True; rel.append(dict(o='tirou do giro da roda', peca=q['nome'], quanto='fica parado no corpo')); continue
            c = (q['V'].min(0) + q['V'].max(0)) / 2 - j['ponto']; c = c - e * (c @ e)
            if np.linalg.norm(c) > .8 and (TRANSM.search(q['nome']) or q['categoria'] in ('parafuso', 'mecanica', 'engrenagem')): gr.setdefault(tuple(np.round(c / 1.).astype(int)), []).append((q, c))
        for l in gr.values():
            m = f"{n}_{len(novas)}"; pt = np.array(j['ponto'], float) + np.mean([c for _, c in l], axis=0); J[m] = dict(j, nome=m, ponto=pt.tolist(), rotulo='roda'); novas.append(dict(nome=m, de=n, ponto=pt.round(4).tolist(), pecas=[q['ip'] for q, _ in l]))
            for q, _ in l: q['junta'] = m
            rel.append(dict(o='deu eixo próprio', peca=', '.join(q['nome'] for q, _ in l)[:110], quanto='girava em volta do ponto errado'))
        if not any(q['junta'] == n for q in P): del J[n]
    for a, b in itertools.combinations([k for k in novas], 2):   # duas rodas dentadas no mesmo plano, com os eixos perto demais: é erro de medida do desenho
        R_ = lambda k: [q for q in P if q['ip'] in k['pecas'] and re.search('catraca|polia|coroa', q['nome'], re.I)]; A, B = R_(a), R_(b)
        if not A or not B: continue
        e = np.array(J[a['nome']]['eixo'], float); u = np.array(b['ponto']) - a['ponto']; u = u - e * (u @ e); d = float(np.linalg.norm(u)); ra, rb = (max(float(np.linalg.norm((q['V'] - k['ponto']) - np.outer((q['V'] - k['ponto']) @ e, e), axis=1).max()) for q in l) for l, k in ((A, a), (B, b))); ea, eb = A[0]['V'] @ e, B[0]['V'] @ e
        if min(ea.max(), eb.max()) > max(ea.min(), eb.min()) and .5 < d < ra + rb - .5: op.setdefault('avisos', []).append(f"{A[0]['nome']} e {B[0]['nome']} não cabem: os eixos estão a {d:.0f} mm e elas têm {2 * ra:.0f} e {2 * rb:.0f} mm de diâmetro. Precisa de {ra + rb + .5:.0f} mm entre os eixos (corrente mais comprida) ou de rodas de até {d - .5:.0f} mm.")
    op['novas_juntas'] = novas
def gastas(P, v0, op):
    """peça que perdeu material demais para caber: o encaixe fechou, mas a medida do desenho está errada, e isso tem de ser dito"""
    for q in P:
        a = v0.get(q['ip'])
        if not a or q['mole'] or re.search(r'^(eixo|pino)|pintura|filete|friso|marca|letreiro', q['nome'].lower()) or q['categoria'] == 'acabamento': continue   # casca escavada por dentro e pino encurtado são serviço normal
        p = 1 - soma(q['ms']).volume() / a; dente = TRANSM.search(q['nome'].lower())
        if p > (.12 if dente else .25): op.setdefault('avisos', []).append(f"{q['nome']} perdeu {100 * p:.0f}% do material para caber: " + ('os dentes não engrenam assim, falta acertar a distância entre os eixos.' if dente else 'falta espaço no desenho para ela.'))
def corrigir(d, op=None, fala=lambda *_: None):
    """d = robô exportado pelo programa. Devolve o que trocar (malhas, lugares, eixos, limites) e o relato."""
    fala('Conferindo como está'); ped = dict(op or {}); P, J, op, rel = le(d, op); J0 = {n: (j['min'], j['max']) for n, j in J.items()}; antes = ped.get('antes') or conferir(P, J, op['ignorar']); acerta_rodas(P, J, op, rel); lim = {}; ult = None
    fala('Mudando de lugar o que está dentro de outra peça'); alinha_motores(P, J, op, rel); move_duros(P, J, op, rel, fala)
    est = dict(mudou={}, oco=set(), buchas=[]); v0 = {q['ip']: v for q in P if q['ip'] >= 0 and not q.get('nova') and (v := soma(q['ms']).volume()) > 1}; corta_duros(P, J, op, est, rel)
    esqueleto(P, J, est, rel); fala('Pondo eixo nas juntas que não têm'); poe_eixos(P, J, op, est, rel, antes)
    fala('Abrindo lugar e folga'); base = [(q, list(q['ms'])) for q in P]; usina(P, J, op, est, rel, lambda *_: None)
    for q in P: q['s'] = soma(q['ms'])
    limpa_farelo(P, est, rel)
    for q in P:
        if q['mole']: q['s'] = soma(q['ms']); refaz(q)
    fala('Prendendo o que ficou solto'); prende(P, J, op, est, rel)
    preso = {n: v for n, v in op.get('lugar_eixo', {}).items() if any(x['o'] == 'não conseguiu' and re.search('^(Mancal|Cubo) do eixo|^Eixo de aço', x['peca']) and x['peca'].endswith(f": {J[n].get('rotulo') or n}") for x in rel)}
    if preso and ped.get('tentou', 0) < 3:
        fala('Um apoio do eixo ficou sem caminho: tentando em outro lugar da mesma linha'); ev = {k: list(v) for k, v in ped.get('evita', {}).items()}
        for n, v in preso.items(): ev.setdefault(n, []).append(v)
        return corrigir(d, dict(ped, antes=antes, evita=ev, tentou=ped.get('tentou', 0) + 1), fala)
    for volta in range(5):
        fala('Conferindo de novo' if not volta else 'Acertando o giro das juntas'); r = conferir(P, J, op['ignorar'])
        perdeu = {x['junta'] for x in r['problemas'] if x['tipo'] == 'sem eixo'} - set(ped.get('perdeu_eixo', ())) if not volta else ()
        if perdeu: fala('A folga tirou o apoio de uma junta: refazendo com eixo de verdade'); return corrigir(d, dict(ped, antes=antes, perdeu_eixo=sorted(perdeu | set(ped.get('perdeu_eixo', ())))), fala)
        mexeu = retoca(P, J, r, op, est, rel); solto = any(x['tipo'] == 'solta' for x in r['problemas']) and volta < 4; mexeu = mexeu or solto; prende(P, J, op, est, rel) if solto else None; ruim = {x['junta'] for x in r['problemas'] if x['tipo'] == 'bate ao girar' and (x['volume_mm3'] > 40 or volta >= 2 or not x.get('raspou'))}
        for x in r['juntas']:
            j = J[x['nome']]
            if x['nome'] not in ruim or not x.get('livre_graus') or j['roda']: continue
            a, b = x['livre_graus']; a, b = min(max(a, j['min']), 0), max(min(b, j['max']), 0)
            if b - a < 1 or a <= j['min'] + .01 and b >= j['max'] - .01: continue
            rel.append(dict(o='limitou o giro', peca=j.get('rotulo') or x['nome'], quanto=f"{a:.0f}° a {b:.0f}° (era {j['min']:.0f}° a {j['max']:.0f}°)")); j['min'], j['max'] = a, b; lim[x['nome']] = [round(a, 1), round(b, 1)]; mexeu = True
        if not mexeu: break
    if lim: r = reabre(P, J, J0, op, lim, rel, r, fala, est)
    preso = [n for n in lim if not J[n]['roda'] and J[n]['max'] - J[n]['min'] < .25 * (J0[n][1] - J0[n][0])]
    if preso and not ped.get('abre_mais'):   # quase não gira: vale cavar mais a peça impressa que segura, desde que o resultado não piore
        fala('Uma junta quase não gira: abrindo mais espaço nela'); novo = corrigir(d, dict(ped, antes=antes, abre_mais=preso), fala); g = lambda l: sum(l[n][1] - l[n][0] if n in l else J0[n][1] - J0[n][0] for n in preso)
        if len(novo['depois']['problemas']) <= len(r['problemas']) and g(novo['limites']) > g(lim) + 1: return novo
    gastas(P, v0, op); mov = {str(q['ip']): dict(nome=q['nome'], m=np.round(q['T'], 5).ravel().tolist(), **({'solta': True} if q.get('parou') else {})) for q in P if 'T' in q}
    guias_reprovadas=[]
    for q in P:
        if 'verifica_guia' not in q: continue
        malha=soma(q['ms'])
        if not malha or malha.is_empty() or not verifica_malha_guia(np.asarray(malha.to_mesh().vert_properties)[:,:3],**q['verifica_guia']):
            guias_reprovadas.append(q['nome'])
    if guias_reprovadas: op.setdefault('avisos',[]).append('Guia deformada após usinagem/fixação; revisão não aplicável: '+', '.join(guias_reprovadas))
    return volta_chao(dict(guia_verificacao=dict(versao=2, reprovada=bool(guias_reprovadas), pecas=guias_reprovadas), trocas=trocas(P, est['mudou']), mudancas=mov, novas=[dict(n=q['nome'], junta=q['junta'], **quant(soma(q['ms']))) for q in P if q.get('nova') and not soma(q['ms']).is_empty()], eixos=[q['eixo'] for q in P if 'eixo' in q], limites=lim, juntas=op['novas_juntas'], avisos=op.get('avisos', []), relato=rel, antes=resumo(antes), depois=resumo(r)), op)
def reabre(P, J, J0, op, lim, rel, r, fala, est=None):
    """o giro foi limitado enquanto ainda havia peça no caminho: com tudo no lugar, mede de novo e devolve o que ficou livre"""
    fala('Medindo quanto cada junta gira'); velho = {n: (J[n]['min'], J[n]['max']) for n in lim}
    for n in lim: J[n]['min'], J[n]['max'] = J0[n]
    aberto = conferir(P, J, op['ignorar']); segura = {}
    for x in sorted((x for x in aberto['problemas'] if x['tipo'] == 'bate ao girar' and x['junta'] in velho), key=lambda x: abs(x.get('desde', x['angulo']))): segura.setdefault(x['junta'], []).append(' com '.join(x['pecas']) + f" a {x.get('desde', x['angulo']):.0f}° ({x['volume_mm3']:.0f} mm³)")
    livre = {x['nome']: x.get('livre_graus') for x in aberto['juntas']}; c = lambda x: float(np.trunc(x * 10) / 10)
    for n, (a, b) in velho.items(): l, h = livre.get(n) or (a, b); (lo, hi) = J0[n]; J[n]['min'], J[n]['max'] = min(a, c(max(lo, l + (.5 if l > lo + .01 else 0)))), max(b, c(min(hi, h - (.5 if h < hi - .01 else 0))))
    antes = {x['junta'] for x in r['problemas'] if x['tipo'] == 'bate ao girar'}
    for volta in range(7):   # raspão de até 40 mm³ é aparado; se ainda encosta no fim do curso, recua um pouco e confere de novo; só no último caso volta ao limite antigo
        nova = conferir(P, J, op['ignorar']); pior = {}
        for x in nova['problemas']:
            if x['tipo'] == 'bate ao girar' and x['junta'] not in antes and x['junta'] in velho: pior.setdefault(x['junta'], []).append(x['angulo'])
        if not pior: break
        if est and volta < 3 and retoca(P, J, dict(problemas=[x for x in nova['problemas'] if x['junta'] in pior]), op, est, rel): continue
        for n, ang in pior.items():
            j, (a, b) = J[n], velho[n]
            if volta >= 5: j['min'], j['max'] = a, b; continue
            if min(ang) < 0: j['min'] = min(a, c(max(j['min'], max(g for g in ang if g < 0)) * .85))
            if max(ang) > 0: j['max'] = max(b, c(min(j['max'], min(g for g in ang if g > 0)) * .85))
    rel[:] = [x for x in rel if x['o'] != 'limitou o giro']
    for n in list(lim):
        (a, b), (lo, hi), nm = (J[n]['min'], J[n]['max']), J0[n], J[n].get('rotulo') or n
        if a <= lo + .01 and b >= hi - .01: del lim[n]; continue
        lim[n] = [round(a, 1), round(b, 1)]; rel.append(dict(o='limitou o giro', peca=nm, outra='; '.join(segura.get(n, [])[:3]), quanto=f'{a:.0f}° a {b:.0f}° (era {lo:.0f}° a {hi:.0f}°)'))
        if b - a < .4 * (hi - lo): op.setdefault('avisos', []).append(f'{nm}: gira só de {a:.0f}° a {b:.0f}°; no desenho era de {lo:.0f}° a {hi:.0f}°')
    return nova
def retoca(P, J, r, op, est, rel):
    """raspa só o lugar em que uma peça impressa ainda encosta: até 40 mm³ de cada vez"""
    N, vis = {}, {}; fez = False; cad = lambda j: ([] if j is None else [j] + cad(J[j]['pai']))
    for q in P:
        if len(q['F']): n = q['nome']; vis[n] = vis.get(n, 0) + 1; N[n + (f' #{vis[n]}' if vis[n] > 1 else '')] = q
    for x in r['problemas']:
        if x['tipo'] not in ('atravessa', 'bate ao girar') or x['volume_mm3'] > 40: continue
        a, b = (N.get(n) for n in x['pecas'])
        if a is None or b is None: continue
        if not b['mole'] or a['mole'] and a['s'].volume() > b['s'].volume(): a, b = b, a
        if not b['mole']: continue
        fa = [s for s in a['ms'] if s and not s.is_empty()]
        if not fa and x['tipo'] == 'atravessa' and len(a['F']):   # fio de malha aberta: abre a passagem em volta dele
            X = S.pontos(a['V'][a['F']], .6); X = X[np.linalg.norm(X - np.array(x['ponto']), axis=1) < 8]; fa = [soma([M.sphere(.6, 10).translate(tuple(p)) for p in X[:: max(1, len(X) // 250)]])] if len(X) else []
        if not fa: continue
        c = soma([soma(fa).translate(t) for t in ((0, 0, 0), (.3, 0, 0), (-.3, 0, 0), (0, .3, 0), (0, -.3, 0), (0, 0, .3), (0, 0, -.3))]) if a['mole'] else folgado(fa, .3); g = [0.]
        if x['junta']: k = J[x['junta']]; sg = 1 if x['junta'] in cad(a['junta']) else -1; g = [np.clip(x['angulo'] + d, k['min'], k['max']) * sg for d in (-6, -3, 0, 3, 6)] if not k['roda'] else list(np.arange(0, 360, 6)); c = soma([c.transform(giro(k, y)) for y in g])
        for i, s in enumerate(b['ms']):
            if s and not s.is_empty() and (s ^ c).volume() > .01: b['ms'][i] = s - c; est['mudou'][b['ip'], b['malhas'][i]['i']] = 1; fez = True; x['raspou'] = 1
        b['s'] = soma(b['ms']); refaz(b)
    return fez
def resumo(r): return {k: r[k] for k in ('aprovado', 'problemas', 'total', 'juntas', 'pecas_total', 'por_classe', 'resumo', 'medidas')}
def visor(s, quina=38):
    """vértices separados nas quinas, para mostrar aresta viva e curva lisa"""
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
def quant(s): e = lambda a, t: base64.b64encode(a.astype(t).tobytes()).decode(); v, f = visor(s); l = v.min(0); g = max(float((v.max(0) - l).max()), 1e-6) / 65535; return dict(o=l.round(5).tolist(), g=g, v=e(np.round((v - l) / g), '<u2'), i=e(f, '<u2' if len(v) < 65536 else '<u4'), l=len(v) >= 65536)
def trocas(P, mudou):
    """posições em 16 bits (erro menor que 0,003 mm) para o arquivo ficar pequeno"""
    e = lambda a, t: base64.b64encode(a.astype(t).tobytes()).decode(); out = []
    for q in P:
        if q['ip'] < 0 or q.get('nova'): continue
        for k, m in enumerate(q['malhas']):
            if (q['ip'], m['i']) not in mudou: continue
            s = q['ms'][k]; s = s.transform(np.linalg.inv(q['T'])[:3]) if 'T' in q and s else s; v, f = visor(s) if s and not s.is_empty() else (np.zeros((1, 3)), np.zeros((0, 3), int)); T = np.array(m['inv']).reshape(4, 4).T; v = v @ T[:3, :3].T + T[:3, 3]; f = f[:, ::-1] if m['neg'] else f; l = v.min(0); g = max(float((v.max(0) - l).max()), 1e-6) / 65535
            out.append(dict(p=q['ip'], n=q['nome'], m=m['i'], o=l.round(5).tolist(), g=g, v=e(np.round((v - l) / g), '<u2'), i=e(f, '<u2' if len(v) < 65536 else '<u4'), l=len(v) >= 65536))
    return out
def um(a):
    ent, sai, i = a; t = time.time(); r = corrigir(json.load(open(f'{ent}/{i}.json')), fala=lambda x: os.environ.get('FALA') and print(i, round(time.time() - t), x, flush=True)); json.dump(r, open(f'{sai}/{i}.json', 'w'), ensure_ascii=False); return i, r, time.time() - t
if __name__ == '__main__':
    if sys.argv[1] in ('--corrigir', '--conferir'):   # chamado pela tela
        d = json.load(open(sys.argv[2], encoding='utf-8')); passo = lambda x: print('PASSO', x, flush=True)
        if sys.argv[1] == '--corrigir': r = corrigir(d, fala=passo)
        else: passo('Conferindo'); P, J, op, _ = le(d, dict(inteira=True)); r = resumo(conferir(P, J, op['ignorar']))
        with open(sys.argv[3] + '.novo', 'w', encoding='utf-8') as f: json.dump(r, f, ensure_ascii=False)
        sys.exit(0)
    from multiprocessing import Pool   # corrigir.py <pasta dos exportados> <pasta de saída> robô [robô...]
    with Pool(min(4, len(sys.argv) - 3)) as po:
        for i, r, t in po.imap_unordered(um, [(sys.argv[1], sys.argv[2], i) for i in sys.argv[3:]], 1):
            print(f"\n== {i} {t:.0f}s | antes: {r['antes']['resumo']} | depois: {r['depois']['resumo']}", flush=True)
            for x in r['relato']: print('   ', x['o'], '|', x['peca'], '|', x.get('outra', ''), '|', x.get('quanto', ''))
            for x in r['depois']['problemas']: print('   !', x['tipo'], ' × '.join(x['pecas']), x['entra_mm'], x['volume_mm3'], x['ponto'], x['junta'] or '', x['angulo'] or '')
            for x in r['depois']['juntas']: x['gira'] or print('   J', x)
