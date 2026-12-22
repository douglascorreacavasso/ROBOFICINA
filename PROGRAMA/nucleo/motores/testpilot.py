"""TESTPILOT: Detetive de defeito: diz onde encostar o multímetro, lê a sua resposta e vai direto à peça queimada com o mínimo de medidas.
Montado com peças de: kirchhoff."""
import json, math
from functools import lru_cache
import numpy as np
from p_util import num, lista
import p_kirchhoff as K
# quanto cada tipo costuma falhar, relativo (experiência de bancada, editável em 'chance')
CHANCE = {"capacitor": 3.0, "led": 2.5, "regulador": 2.0, "nmos": 2.0, "pmos": 2.0, "npn": 1.5, "pnp": 1.5, "diodo": 1.5, "zener": 1.5, "chave": 1.5, "opamp": 1.0, "resistor": .7, "indutor": .5}
def defeitos(c):
    """Defeitos possíveis de uma peça: (nome, peças que entram no lugar)."""
    n, t, q = c["nome"], c["tipo"], c["nos"]; R = lambda a, b, v, s="": {"tipo": "resistor", "nome": n + s, "nos": [a, b], "v": v}; ab, cu = 1e9, .05
    if t in ("resistor", "indutor", "diodo", "led", "zener"): return [("aberto", [R(*q, ab)])] + ([("em curto", [R(*q, cu)])] if t != "indutor" else []) + ([("com o valor alterado", [dict(c, v=c["v"] * 5)])] if t == "resistor" else [])
    if t == "capacitor": return [("em curto", [R(*q, cu)]), ("vazando", [c, R(*q, 1000, "_fuga")])]
    if t == "chave": return [("não fecha", [R(*q, ab)])] if c["v"] < 1 else [("travada fechada", [R(*q, cu)])]
    if t in ("npn", "pnp", "nmos", "pmos"): return [("aberto", [R(q[0], q[2], ab)]), ("em curto entre " + ("coletor e emissor" if t[1:] == "pn" or t[1:] == "np" else "dreno e fonte"), [c, R(q[0], q[2], cu, "_curto")])]
    if t == "regulador": return [("sem saída", [R(q[1], q[2], ab)]), ("em curto da entrada para a saída", [R(q[0], q[1], cu)])]
    return [("sem saída", [R(q[2], "0", 100)])] if t == "opamp" else []
def ligar(cs):
    """Dá 0,2 ohm a cada fonte: em curto, a fonte real cai em vez de a conta estourar."""
    out = []
    for c in cs:
        if c["tipo"] == "fonte": m = "_i" + c["nome"]; out += [dict(c, nos=[m, c["nos"][1]]), {"tipo": "resistor", "nome": "_r" + c["nome"], "nos": [m, c["nos"][0]], "v": .2}]
        else: out.append(c)
    return out
def tensoes(cs, nos, ini=None):
    s = K.Circuito(ligar(cs)); s.x = s.x if ini is None or len(ini) != s.M else ini.copy()
    try: x, _ = s.parado()
    except ValueError: return None, None
    return np.array([s.v(x, n) if n in s.ix else 0.0 for n in nos]), x
def modelar(cs, nos, chance, duplos):
    """Simula a placa boa e a placa com cada defeito. Defeitos que dão as mesmas tensões ficam no mesmo grupo: tensão não separa, só medindo a peça."""
    H = [((), "sem defeito", cs, None)]
    for i, c in enumerate(cs):
        for nm, sub in defeitos(c): H.append(((c["nome"],), nm, cs[:i] + sub + cs[i + 1:], None))
    if duplos:
        s1 = [h for h in H[1:]]; H += [(a[0] + b[0], a[1] + " + " + b[1], [z for z in a[2] if z["nome"].split("_")[0] != b[0][0]] + [z for z in b[2] if z["nome"].split("_")[0] == b[0][0]], None) for k, a in enumerate(s1) for b in s1[k + 1:] if a[0] != b[0]]
    V, out, pr, S = [], [], [], []; x0 = None
    for pec, nm, q, _ in H:
        v, x = tensoes(q, nos, x0)
        if v is None: continue
        if x0 is None: x0 = x
        w = 1.0
        for z in pec: t = next(c["tipo"] for c in cs if c["nome"] == z); w *= .02 * float(chance.get(z, chance.get(t, CHANCE.get(t, 1)))) / max(1, len(defeitos(next(c for c in cs if c["nome"] == z))))
        sg = (.02 + .01 * np.abs(v)) ** 2  # erro do multímetro
        for i, c in enumerate(q):
            if c["tipo"] == "resistor" and .1 < c["v"] < 1e8:  # quanto cada resistor de 5% mexe em cada ponto
                y, _ = tensoes(q[:i] + [dict(c, v=c["v"] * 1.04)] + q[i + 1:], nos, x)
                if y is not None: sg = sg + (y - v) ** 2
            elif c["tipo"] in ("diodo", "led", "zener", "npn", "pnp"): sg = sg + (.02 * (np.abs(v) > .05)) ** 2
        V.append(v); S.append(np.sqrt(sg)); out.append((pec, nm)); pr.append(w)
    return out, np.array(V), np.array(pr), np.array(S)
def veros(V, S, lido):
    """Chance de ler aquele valor: tolerância das peças e do multímetro, com cauda para leitura mal feita."""
    return np.exp(-.5 * ((V - lido) / S) ** 2) / S * .05 + 1e-3
def H_(p): p = p[p > 1e-15]; return float(-(p * np.log2(p)).sum())
def ganho(V, S, P):
    """Quanta dúvida cada ponto tira, em bits: junta defeitos que dariam a mesma leitura."""
    G = []
    for j in range(V.shape[1]):
        o = np.argsort(V[:, j]); v, p, z = V[o, j], P[o], S[o, j]; cort = np.flatnonzero(np.diff(v) > 2 * (z[1:] + z[:-1])) + 1; g = np.array([z.sum() for z in np.split(p, cort)]); G.append(H_(g))
    return np.array(G)
@lru_cache(maxsize=16)
def guardado(k): bru, ch, dup = json.loads(k); cs = K.ler(bru); return modelar(cs, sorted({n for c in cs for n in c["nos"]} - {"0"}), ch, dup)
def ohms_fora(c, defeito):
    """O que o multímetro lê na peça solta, boa e com defeito."""
    t = c["tipo"]
    if t in ("resistor", "indutor"): b = c["v"] if t == "resistor" else 1.0; return "resistência", b, math.inf if defeito == "aberto" else .05 if defeito == "em curto" else b * 5
    if t in ("diodo", "led", "zener"): return "teste de diodo", {"led": 1.8}.get(t, .6), math.inf if defeito == "aberto" else 0.0
    return "continuidade", math.inf, 0.0 if "curto" in defeito or defeito == "vazando" else math.inf
def fmt(v): return "aberto (OL)" if v == math.inf else f"{v:.3g}"
def calcular(e, p):
    bru = lista(e, "pecas", 2, 60); cs = K.ler(bru); med = e.get("medidas") or []
    if not isinstance(med, list): raise ValueError("'medidas' precisa ser uma lista")
    if not any(c["tipo"] == "fonte" for c in cs): raise ValueError("falta a fonte que alimenta a placa")
    nos = sorted({n for c in cs for n in c["nos"]} - {"0"}); fora = set(map(str, e.get("sem_acesso") or [])); ch = e.get("chance") or {}; dup = bool(e.get("mais_de_um_defeito")) and len(cs) <= 14; H, V, P, S = guardado(json.dumps([bru, ch, dup], sort_keys=True)); P = P.copy(); bom = V[0]; P[0] = .02 * float(p.get("placa_talvez_boa", 1)); P = P / P.sum(); usados, ruins, pecas_ok = set(), [], {}
    for m in med:
        if not isinstance(m, dict): raise ValueError("cada medida precisa ser um objeto")
        if m.get("peca") is not None:
            n = str(m["peca"]); c = next((c for c in cs if c["nome"] == n), None)
            if c is None: raise ValueError(f"não existe a peça {n}")
            if not isinstance(m.get("boa"), bool): raise ValueError(f"{n}: diga em 'boa' se a peça mediu certo (true ou false)")
            pecas_ok[n] = m["boa"]; P = np.array([q * ((.02 if n in h[0] else 1) if m["boa"] else (1 if n in h[0] else .02)) for h, q in zip(H, P)])
        else:
            n = str(m.get("ponto")); lido = num(m, "volts", -1e4, 1e4)
            if n not in nos: raise ValueError(f"não existe o ponto {n}")
            j = nos.index(n); usados.add(n); P = P * veros(V[:, j], S[:, j], lido)
            if abs(lido - bom[j]) > 3 * float(S[0, j]): ruins.append({"ponto": n, "medido_v": round(lido, 3), "esperado_v": round(float(bom[j]), 3)})
        P = P / P.sum()
    por = {}
    for h, q in zip(H, P):
        for n in h[0]: por[n] = por.get(n, 0) + q
    rank = sorted(((n, q) for n, q in por.items()), key=lambda t: -t[1]); k = int(np.argmax(P)); pb = float(P[0]); certo = float(p.get("certeza", .9)); sus = [{"peca": n, "chance_pct": round(float(q) * 100, 1), "defeito": max(((h[1], x) for h, x in zip(H, P) if h[0] == (n,)), key=lambda t: t[1], default=("junto com outra", 0))[0]} for n, q in rank[:5] if q > .01]
    # encerra quando a certeza basta: antes disso escolhe a medida que mais tira dúvida
    fim = None; prox = None
    if med:
        if pb >= certo: fim = {"placa_boa": True, "trocar": []}
        elif rank and P[k] > pb and all(por[n] >= certo and (pecas_ok.get(n) is False or por[n] >= .9995) for n in H[k][0]): fim = {"placa_boa": False, "trocar": [{"peca": n, "defeito": H[k][1]} for n in H[k][0]] if len(H[k][0]) == 1 else [{"peca": n, "defeito": d} for n, d in zip(H[k][0], H[k][1].split(" + "))]}
    if not fim:
        G = ganho(V, S, P); G = np.array([-1 if n in fora or n in usados else g * (1.15 if not med and any(c["tipo"] == "fonte" and n in c["nos"] for c in cs) else 1) for n, g in zip(nos, G)]); j = int(np.argmax(G)); livre = [(n, q) for n, q in rank if n not in pecas_ok]; gp = [(n, H_(np.array([min(q, 1), max(0, 1 - q)]))) for n, q in livre]; b = max(gp, key=lambda t: t[1], default=(None, -1))
        conf = next((n for n in H[k][0] if por[n] >= certo and n not in pecas_ok), None) if P[k] > pb else None
        if conf: b = (conf, 9)
        if G[j] >= max(.05, .6 * b[1]):
            v = float(bom[j]); alto = max(abs(float(V[:, j].max())), abs(v)); esc = next((s for s in (2, 20, 200, 1000) if alto < s), 1000)
            prox = {"o_que": "tensão", "ponto": nos[j], "modo": f"tensão contínua (DC V), escala de {esc} V", "placa": "ligada", "preta": "no terra (0)", "vermelha": f"no ponto {nos[j]}, junto de " + ", ".join(c["nome"] for c in cs if nos[j] in c["nos"]), "esperado_v": round(v, 3), "tolerancia_v": round(float(3 * S[0, j]), 3), "tira_de_duvida_pct": round(100 * float(min(1, G[j] / max(H_(P), 1e-9))), 0)}
        elif b[0] is not None:
            c = next(c for c in cs if c["nome"] == b[0]); d = next((s["defeito"] for s in sus if s["peca"] == b[0]), "aberto"); modo, bo, ru = ohms_fora(c, d)
            prox = {"o_que": "peça", "peca": b[0], "modo": modo, "placa": "desligada, com uma perna da peça solta", "esperado": f"peça boa: {fmt(bo)}; com defeito: {fmt(ru)}", "motivo": "confirmar o suspeito antes de trocar" if conf else "as tensões já não separam os suspeitos"}
        else: fim = {"placa_boa": None, "trocar": [], "motivo": "as medidas não batem com nenhum defeito que conheço; confira se o desenho do circuito está certo"}
    r = {"terminou": bool(fim), "suspeitos": sus, "chance_de_estar_boa_pct": round(pb * 100, 1), "proximo": prox, "pontos_fora_do_esperado": ruins, "medidas_feitas": len(med), "pontos_no_total": len(nos), "tensoes_esperadas_v": {n: round(float(v), 3) + 0.0 for n, v in zip(nos, bom)}}
    if fim:
        r["laudo"] = fim
        if fim["trocar"]:
            d = np.abs(V[k] - bom) / S[0]; j = int(np.argmax(d)); fim["depois_da_troca"] = {"meça": f"tensão no ponto {nos[j]}", "tem_que_dar_v": round(float(bom[j]), 3), "tolerancia_v": round(float(3 * S[0, j]), 3)}
            feitos = [m for m in med if m.get("ponto") is not None]; est = [str(m["ponto"]) for m in feitos if abs(float(m["volts"]) - V[k][nos.index(str(m["ponto"]))]) > 4 * S[k][nos.index(str(m["ponto"]))]]
            fim["sobrou_duvida"] = f"{', '.join(est)} não bate só com esse defeito: depois da troca, rode de novo com 'mais_de_um_defeito'" if est else "as outras medidas batem com esse defeito só"
    if any(abs(c.get("v", 0)) > 50 for c in cs if c["tipo"] == "fonte"): r["perigo"] = "acima de 50 V: não meça com a placa ligada sem experiência e isolamento"
    return r

from functools import lru_cache
import json as _json
_guardado = lru_cache(maxsize=64)(lambda e, p: calcular(_json.loads(e), _json.loads(p)))
def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return _json.loads(_json.dumps(_guardado(_json.dumps(entrada, sort_keys=True), _json.dumps(parametros or {}, sort_keys=True))))
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
