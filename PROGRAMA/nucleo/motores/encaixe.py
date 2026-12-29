import math
import numpy as np
import p_util as U, p_malha as M, p_solido as S
CL = {"carcaca": "carcaça", "carcaça": "carcaça", "casca": "carcaça", "estrutura": "estrutura", "mecanismo": "mecanismo", "extra": "extra"}
def sem_chao(J, pecas):
    """nenhuma peça parada e duas juntas na mesma linha (pernas e corpo no eixo dos ombros): a parte maior vira o chão das outras. J: nome -> (pai, ponto, eixo); pecas: (junta, volume)"""
    topo = [n for n, j in J.items() if j[0] is None]; vol = {n: sum(v for j, v in pecas if j == n) for n in topo}
    if any(j is None for j, _ in pecas): return None
    u = lambda v: np.array(v, float) / np.linalg.norm(v); linha = lambda a, b: abs(u(J[a][2]) @ u(J[b][2])) > .9999 and np.linalg.norm(np.cross(np.array(J[a][1], float) - J[b][1], u(J[b][2]))) < .5
    bons = [n for n in topo if vol[n] > 0 and any(m != n and vol[m] > 0 and linha(n, m) for m in topo)]
    return max(bons, key=lambda n: vol[n]) if bons else None
def calcular(e, p):
    pec = U.lista(e, "pecas", 1, 400); J = {}; tol = U.num(p, "tolerancia_mm", .02, 5, .25); h = U.num(p, "passo_mm", .1, 5, .5); fol = U.num(p, "folga_maxima_mm", .05, 5, 1.2); na = U.num(p, "angulos", 2, 60, 5, True); encosto = U.num(p, "encosto_mm", .02, 5, .5)
    for i, j in enumerate(e.get("juntas") or []):
        if not isinstance(j, dict) or not j.get("nome"): raise ValueError("cada junta precisa de nome, ponto e eixo")
        x = np.array(U.vetor(j.get("eixo"), "eixo", 3))
        if np.linalg.norm(x) < 1e-9: raise ValueError(f"junta {j['nome']}: o eixo não pode ser zero")
        J[str(j["nome"])] = dict(p=np.array(U.vetor(j.get("ponto"), "ponto", 3)), e=x / np.linalg.norm(x), lo=U.num(j, "min", -3600, 3600, -180), hi=U.num(j, "max", -3600, 3600, 180), pai=j.get("pai"), roda=j.get("roda") is True, motor=j.get("motor"))
    for n, j in J.items():
        if j["pai"] is not None and j["pai"] not in J: raise ValueError(f"junta {n}: o pai '{j['pai']}' não existe")
        v, a = {n}, j["pai"]
        while a is not None:
            if a in v: raise ValueError(f"junta {n}: os pais dão a volta e chegam nela mesma")
            v.add(a); a = J[a]["pai"]
    P = []
    for i, q in enumerate(pec):
        if not isinstance(q, dict): raise ValueError("cada peça precisa ser um objeto")
        v, f = M.ler(q) if "malha" in q or "stl_base64" in q else M.ler({"malha": q}); c = CL.get(str(q.get("classe", "carcaca")).lower())
        if c is None: raise ValueError("'classe' pode ser carcaca, estrutura, mecanismo ou extra")
        j = q.get("junta")
        if j is not None and j not in J: raise ValueError(f"a junta '{j}' não existe")
        v = np.asarray(v, float); f = np.asarray(f); T = S.Tri(v[f]); P.append(dict(V=v, F=f, X=T, nome=str(q.get("nome", f"peça {i + 1}")), classe=c, j=j, T=T.T, lo=T.lo, hi=T.hi, grupo=q.get("conjunto"), eng=q.get("engrena") is True, tec=q.get("tecido") is True, aco=set(map(str, q.get("acompanha") or []))))
    chao = sem_chao({n: (j["pai"], j["p"], j["e"]) for n, j in J.items()}, [(q["j"], float(np.prod(q["hi"] - q["lo"]))) for q in P])
    if chao is not None:
        c = J.pop(chao); irmas = [n for n, j in J.items() if j["pai"] is None]
        for q in P: q["j"] = None if q["j"] == chao else q["j"]
        for n, j in J.items():
            if n in irmas and abs(j["e"] @ c["e"]) > .9999 and not j["roda"]: a, b = sorted((-c["lo"] * np.sign(j["e"] @ c["e"]), -c["hi"] * np.sign(j["e"] @ c["e"]))); j["lo"], j["hi"] = min(j["lo"], a), max(j["hi"], b)
            if j["pai"] == chao: j["pai"] = None
    def cadeia(j):
        r = []
        while j is not None: r.append(j); j = J[j]["pai"]
        return r
    ign = {frozenset(map(str, x)) for x in e.get("ignorar") or []}; prob = []; feito = {}; arr = lambda v: [round(float(x), 2) for x in v]
    def testa(A, B):
        if ((np.minimum(A.hi, B.hi) - np.maximum(A.lo, B.lo)) <= tol / 2).any(): return None
        r = S.comum(A, B, h); return r if r and r[1] > tol else None
    n = len(P); parado = set()
    for a in range(n):
        for b in range(a + 1, n):
            A, B = P[a], P[b]
            if frozenset((A["nome"], B["nome"])) in ign or A["grupo"] is not None and A["grupo"] == B["grupo"]: continue
            r = testa(A["X"], B["X"])
            if r and (A["tec"] or B["tec"]) and r[1] <= .6: parado.add((a, b)); continue   # fio e tecido amassam meio milímetro onde encostam
            if r: parado.add((a, b)); prob.append(dict(tipo="atravessa", pecas=[A["nome"], B["nome"]], entra_mm=round(r[1], 2), volume_mm3=round(r[0], 1), ponto=arr(r[2]), junta=None, angulo=0))
    PT = [None] * n; pt = lambda i: PT[i] if PT[i] is not None else PT.__setitem__(i, S.pontos(P[i]["T"])) or PT[i]; juntas = []
    for nome, j in J.items():
        prim = {}; G = [i for i in range(n) if nome in cadeia(P[i]["j"])]; O = [i for i in range(n) if i not in G]; pres = {}
        inteiro = j["hi"] - j["lo"] > 359.9; perfil = {}; livres = {True: float(j["lo"]), False: float(j["hi"])}
        def per(i):
            # raio e altura em volta do eixo: se os perfis não se cruzam, as duas peças nunca se tocam em giro nenhum
            if i not in perfil: w = pt(i) - j["p"]; s = w @ j["e"]; r = np.linalg.norm(w - s[:, None] * j["e"], axis=1); perfil[i] = np.unique((np.floor(s).astype(np.int64) + 100000) * 100000 + np.floor(r).astype(np.int64))
            return perfil[i]
        for a in G:
            q = P[a]["V"] - j["p"]; s = q @ j["e"]; R = np.linalg.norm(q - s[:, None] * j["e"], axis=1).max(); s0, s1 = s.min(), s.max(); al = []
            for b in O:
                k = (min(a, b), max(a, b))
                if frozenset((P[a]["nome"], P[b]["nome"])) in ign or k in parado: continue
                if P[a]["tec"] or P[b]["tec"] or nome in P[a]["aco"] or nome in P[b]["aco"]: continue   # pelo, tecido e fio cedem, e barra paralela anda junto: valem só na posição de repouso
                if j["roda"] and P[a]["eng"] and P[b]["eng"]: continue   # dentes e correntes giram juntos: valem só na posição de repouso
                c = np.array([[(P[b]["lo"], P[b]["hi"])[i >> d & 1][d] for d in range(3)] for i in range(8)]) - j["p"]; t = c @ j["e"]
                if t.max() < s0 + tol / 2 or t.min() > s1 - tol / 2 or np.linalg.norm(np.maximum(np.maximum(P[b]["lo"] - j["p"], j["p"] - P[b]["hi"]), 0)) > math.hypot(R, max(abs(s0), abs(s1))): continue
                x = per(a); y = per(b); viz = np.concatenate([y + d + f * 100000 for d in (-1, 0, 1) for f in (-1, 0, 1)])
                if np.isin(x, viz).any(): al.append((k, b))
            if not al: continue
            m = int(min(max(na, math.ceil(math.radians(j["hi"] - j["lo"]) * R / 3)), 72))
            ang = np.linspace(0, 360, m, endpoint=False) + 1.7 if inteiro else np.unique([x for x in [*np.linspace(j["lo"], j["hi"], m), -4., -2., -1., 0., 1., 2., 4.] if j["lo"] <= x <= j["hi"]])   # perto do repouso mede de grau em grau: é o que diz até onde gira livre
            for g in ang:
                X = S.Tri(S.girar(P[a]["V"], j["p"], j["e"], g)[P[a]["F"]])
                for k, b in al:
                    r = testa(X, P[b]["X"])
                    if r and not inteiro: livres[g < 0] = (max if g < 0 else min)(livres[g < 0], float(max((x for x in ang if x < g), default=g) if g > 0 else min((x for x in ang if x > g), default=g) if g < 0 else 0))
                    if r and abs(g) < abs(prim.get(k, 999.)): prim[k] = float(g)
                    if r and r[1] > pres.get(k, (0,))[0]: pres[k] = (r[1], r[0], r[2], g)
        for (a, b), r in pres.items(): prob.append(dict(tipo="bate ao girar", pecas=[P[a]["nome"], P[b]["nome"]], entra_mm=round(r[0], 2), volume_mm3=round(r[1], 1), ponto=arr(r[2]), junta=nome, angulo=round(float(r[3]), 1), desde=round(prim[a, b], 1)))
        livre = None if inteiro else [round(min(livres[True], 0.), 1), round(max(livres[False], 0.), 1)]
        mel = None
        for a in G:
            if P[a]["j"] != nome or P[a]["classe"] == "extra": continue
            for b in O:
                if P[b]["classe"] == "extra" or (np.maximum(P[a]["lo"], P[b]["lo"]) - np.minimum(P[a]["hi"], P[b]["hi"]) > fol).any(): continue
                m = S.mancal(pt(a), pt(b), j["p"], j["e"], fol)
                if m and (mel is None or m[2] > mel[0][2]): mel = (m, a, b)
        nm = next((i for i in range(n) if P[i]["nome"] == j["motor"]), None) if j["motor"] else None
        if nm is not None:   # o eixo é o do próprio motor
            ot = next((i for i in range(n) if P[i]["grupo"] != P[nm]["grupo"] or P[i]["grupo"] is None and i != nm and P[i]["j"] == nome), nm); juntas.append(dict(nome=nome, gira=not any(nome == x["junta"] for x in prob), pino=P[nm]["nome"], furo=P[ot]["nome"], diametro_mm=0, folga_diametral_mm=0, apoio_mm=0, livre_graus=livre, por_motor=True))
        elif mel: m, a, b = mel; pin, fur = (a, b) if m[0] == 0 else (b, a); juntas.append(dict(nome=nome, gira=not any(nome == x["junta"] for x in prob), pino=P[pin]["nome"], furo=P[fur]["nome"], diametro_mm=round(2 * m[3], 2), folga_diametral_mm=round(2 * max(m[1], 0), 2), apoio_mm=round(m[2], 1), livre_graus=livre))
        else:
            juntas.append(dict(nome=nome, gira=False, pino=None, furo=None, diametro_mm=0, folga_diametral_mm=0, apoio_mm=0, livre_graus=livre))
            if G: prob.append(dict(tipo="sem eixo", pecas=[P[i]["nome"] for i in G if P[i]["j"] == nome][:4], entra_mm=0, volume_mm3=0, ponto=arr(j["p"]), junta=nome, angulo=0))
    if chao is not None:
        l = [x for x in juntas if x["nome"] in irmas]
        if l: juntas.append(dict(max(l, key=lambda x: x["apoio_mm"]), nome=chao, gira=all(x["gira"] for x in l), livre_graus=None))
    # nada pode flutuar: toda peça encosta em alguém e a corrente chega no maior pedaço
    tq = {}
    def toque(a, b):
        if (a, b) not in tq: tq[a, b] = S.perto(pt(a), pt(b), encosto, (P[a]["lo"], P[a]["hi"]), (P[b]["lo"], P[b]["hi"]))
        return tq[a, b]
    if n > 1:
        pai = list(range(n))
        def raiz(i):
            while pai[i] != i: pai[i] = pai[pai[i]]; i = pai[i]
            return i
        for x in juntas:
            if x["pino"]: a, b = [next(i for i in range(n) if P[i]["nome"] == x[k]) for k in ("pino", "furo")]; pai[raiz(a)] = raiz(b)
        for a in range(n):
            for b in range(a + 1, n):
                if raiz(a) != raiz(b) and ((a, b) in parado or not (np.maximum(P[a]["lo"], P[b]["lo"]) - np.minimum(P[a]["hi"], P[b]["hi"]) > encosto).any() and toque(a, b)): pai[raiz(a)] = raiz(b)
        # o que se move junto precisa estar preso entre si: mancal que só encosta no eixo dos outros não segura nada
        pj = list(range(n))
        def rj(i):
            while pj[i] != i: pj[i] = pj[pj[i]]; i = pj[i]
            return i
        for a in range(n):
            for b in range(a + 1, n):
                if P[a]["j"] == P[b]["j"] and rj(a) != rj(b) and ((a, b) in parado or not (np.maximum(P[a]["lo"], P[b]["lo"]) - np.minimum(P[a]["hi"], P[b]["hi"]) > encosto).any() and toque(a, b)): pj[rj(a)] = rj(b)
        porj = {}; [porj.setdefault(P[i]["j"], {}).setdefault(rj(i), []).append(i) for i in range(n) if P[i]["classe"] != "extra" and not P[i]["aco"]]; so = []
        for c in porj.values():
            if len(c) > 1: gs = sorted(c.values(), key=lambda g: -sum(float(np.prod(P[i]["hi"] - P[i]["lo"])) for i in g)); so += gs[1:]
        gr = {}; [gr.setdefault(raiz(i), []).append(i) for i in range(n)]; mai = max(gr.values(), key=lambda g: sum(float(np.prod(P[i]["hi"] - P[i]["lo"])) for i in g))
        for g in gr.values():
            if g is not mai and any(P[i]["classe"] != "extra" for i in g) and not any(set(s) & set(g) for s in so): prob.append(dict(tipo="solta", pecas=[P[i]["nome"] for i in g][:6], entra_mm=0, volume_mm3=0, ponto=arr((P[g[0]]["lo"] + P[g[0]]["hi"]) / 2), junta=None, angulo=0))
    if n > 1: prob += [dict(tipo="solta", pecas=[P[i]["nome"] for i in g][:6], entra_mm=0, volume_mm3=0, ponto=arr((P[g[0]]["lo"] + P[g[0]]["hi"]) / 2), junta=P[g[0]]["j"], angulo=0) for g in so]
    prob.sort(key=lambda x: (x["tipo"], -x["entra_mm"])); cont = {t: sum(x["tipo"] == t for x in prob) for t in ("atravessa", "bate ao girar", "sem eixo", "solta")}
    return dict(aprovado=not prob, problemas=prob[:300], total=cont, juntas=juntas, pecas_total=n, por_classe={c: sum(x["classe"] == c for x in P) for c in ("carcaça", "estrutura", "mecanismo", "extra")}, resumo="Nada atravessa nada, tudo gira no eixo e nada está solto." if not prob else "; ".join(f"{v} {k}" for k, v in cont.items() if v))
