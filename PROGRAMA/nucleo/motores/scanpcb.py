"""SCANPCB: Lê a foto da placa, segue as trilhas de cobre e monta a lista de ligações, com a confiança de cada uma."""
import math
import numpy as np
from p_util import num, lista, vetor
from p_img import imagem, rotular
CORES = {"preto": 0, "marrom": 1, "vermelho": 2, "laranja": 3, "amarelo": 4, "verde": 5, "azul": 6, "violeta": 7, "cinza": 8, "branco": 9}
MULT = dict(CORES, dourado=-1, prata=-2); TOL = {"marrom": 1, "vermelho": 2, "verde": .5, "azul": .25, "violeta": .1, "dourado": 5, "prata": 10}
E96 = [100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309, 316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976]
def resistor(t):
    """Lê faixas de cor (lista) ou o código impresso: 103, 4R7, 1002, 01C."""
    if isinstance(t, list):
        c = [str(x).strip().lower() for x in t]; n = 3 if len(c) >= 5 else 2
        if len(c) not in (3, 4, 5, 6) or any(x not in CORES for x in c[:n]) or c[n] not in MULT: raise ValueError("faixas de cor inválidas")
        return int("".join(str(CORES[x]) for x in c[:n])) * 10.0 ** MULT[c[n]], TOL.get(c[n + 1], 20) if len(c) > n + 1 else 20
    s = str(t).strip().upper()
    if s in ("0", "00", "000", "0000"): return 0.0, 0
    if "R" in s and s.replace("R", "", 1).isdigit(): return float(s.replace("R", ".", 1) if not s.startswith("R") else "0." + s[1:]), 5
    if len(s) == 3 and s[:2].isdigit() and s[2] in "ZYXABCDEFHRS" and 1 <= int(s[:2]) <= 96: return E96[int(s[:2]) - 1] * {"Z": .001, "Y": .01, "R": .01, "X": .1, "S": .1, "A": 1, "B": 10, "H": 10, "C": 100, "D": 1000, "E": 1e4, "F": 1e5}[s[2]], 1
    if s.isdigit() and len(s) in (3, 4): return float(int(s[:-1]) * 10 ** int(s[-1])), 5 if len(s) == 3 else 1
    raise ValueError(f"código de resistor desconhecido: {t}")
def limpar(m):
    """Tira cisco isolado e fecha furinho de um pixel."""
    p = np.pad(m, 1); v = sum(np.roll(np.roll(p, a, 0), b, 1).astype(int) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b)[1:-1, 1:-1]; return (m & (v >= 2)) | (~m & (v >= 6))
def cobre(a, ref=None, tol=None):
    """Separa a trilha do fundo. Com amostras do usuário usa a distância de cor; sem elas, corta o brilho pelo método de Otsu."""
    if ref: d = [np.linalg.norm(a - np.array(vetor(ref.get(k), k, 3)), axis=2) for k in ("trilha", "fundo")]; m = d[0] < d[1]; dv = np.abs(d[0] - d[1]) / (d[0] + d[1] + 1e-9); return m, dv
    f = a.astype(float); q = np.pad(f, ((1, 1), (1, 1), (0, 0)), mode="edge"); f = sum(q[1 + i:q.shape[0] - 1 + i, 1 + j:q.shape[1] - 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9; so = f.sum(2) + 30; best = None
    # brilho engana na sombra; a proporção entre as cores não. Fica o canal que separa melhor em dois grupos
    for nome, g in (("brilho", f @ np.array([.299, .587, .114])), ("vermelho", 255 * f[..., 0] / so), ("verde", 255 * (1 - f[..., 1] / so)), ("azul", 255 * (1 - f[..., 2] / so))):
        lo, hi = np.percentile(g, [.5, 99.5])
        if hi - lo < (12 if nome == "brilho" else 8): continue
        z = np.clip((g - lo) / (hi - lo) * 255, 0, 255); h = np.bincount(z.astype(int).ravel(), minlength=256).astype(float); w = np.cumsum(h); s = np.cumsum(h * np.arange(256)); T, S = w[-1], s[-1]
        with np.errstate(all="ignore"): v = np.nan_to_num((S * w / T - s) ** 2 / (w * (T - w)))
        i = np.flatnonzero(v >= v.max() * (1 - 1e-9)); c = float(i.mean()); sep = float(v.max() / max(z.var(), 1e-9))
        if best is None or sep > best[0] + .02: best = (sep, z > c, np.minimum(1, np.abs(z - c) / 64))
    if best is None or best[0] < .5: raise ValueError("a foto não tem contraste entre trilha e placa; marque uma amostra de cada em 'cores'")
    return best[1], best[2]
def calcular(e, p):
    a = imagem(e.get("foto"), "foto"); H, W, _ = a.shape
    if e.get("espelhar"): a = a[:, ::-1]
    m, conf = cobre(a, e.get("cores")); m = limpar(m); L, n = rotular(m, True); tam = np.bincount(L.ravel(), minlength=n + 1); mn = int(p.get("menor_ilha_px", 12)); raio = int(p.get("busca_px", 4)); pecas, uso, duv, sai = [], {}, [], []
    # pontes finas: apaga uma camada da trilha e vê se ela se parte
    q = np.pad(m, 1); er = (q & np.roll(q, 1, 0) & np.roll(q, -1, 0) & np.roll(q, 1, 1) & np.roll(q, -1, 1))[1:-1, 1:-1]; Le, ne = rotular(er, True); te = np.bincount(Le.ravel(), minlength=ne + 1); partes = {}
    if ne:
        for r, z in {(int(x), int(y)) for x, y in zip(L[er], Le[er])}: partes.setdefault(r, []).append(te[z])
    finas = {r for r, t in partes.items() if sum(x >= 8 for x in t) > 1}
    for i, c in enumerate(lista(e, "pecas", 1, 500)):
        if not isinstance(c, dict) or not isinstance(c.get("pernas"), list) or not c["pernas"]: raise ValueError(f"peça {i + 1}: marque as 'pernas' na foto")
        nm = str(c.get("nome") or f"?{i + 1}"); nos, cf = [], []
        for k, q in enumerate(c["pernas"]):
            x, y = vetor(q, "pernas", 2)
            if e.get("espelhar"): x = W - 1 - x
            if not (0 <= x < W and 0 <= y < H): raise ValueError(f"{nm}: perna fora da foto")
            y0, x0 = max(0, int(y) - raio), max(0, int(x) - raio); j = L[y0:int(y) + raio + 1, x0:int(x) + raio + 1]; ys, xs = np.nonzero(j); ys, xs = ys[tam[j[ys, xs]] >= mn], xs[tam[j[ys, xs]] >= mn]
            if not len(ys): nos.append(None); cf.append(0.0); duv.append(f"{nm}, perna {k + 1}: não achei cobre perto; confirme com o multímetro em continuidade"); continue
            d = np.hypot(ys + y0 - y, xs + x0 - x); u = int(np.argmin(d)); r = int(j[ys[u], xs[u]]); vol = {int(v) for v in np.unique(j) if v and tam[v] >= mn}; f = float(np.clip(conf[L == r].mean() * 2, 0, 1)) * max(.3, 1 - d[u] / (raio * 2))
            if len(vol) > 1: f *= .5; duv.append(f"{nm}, perna {k + 1}: há {len(vol)} trilhas muito perto; confirme qual é")
            if r in finas: f *= .6
            nos.append(r); cf.append(round(float(f), 3)); uso.setdefault(r, []).append((nm, k + 1))
        val, orig = c.get("valor"), "digitado" if c.get("valor") is not None else None
        if c.get("tipo") == "resistor" and val is None and c.get("codigo") is not None: v, _t = resistor(c["codigo"]); val, orig = v, "lido do código"
        pecas.append(dict({k: v for k, v in c.items() if k not in ("pernas", "codigo")}, nome=nm, tipo=c.get("tipo"), _nos=nos, confianca=float(min(cf)))); sai += [] if orig or c.get("tipo") not in ("resistor", "capacitor", "indutor") else [f"{nm}: falta o valor"]
        if c.get("tipo") is None: sai.append(f"{nm}: diga que peça é")
        if val is not None: pecas[-1]["valor"] = val; pecas[-1]["valor_veio_de"] = orig
    gnd = None
    if e.get("terra"): x, y = vetor(e["terra"], "terra", 2); x = W - 1 - x if e.get("espelhar") else x; gnd = int(L[min(H - 1, max(0, int(y))), min(W - 1, max(0, int(x)))]) or None; sai += [] if gnd else ["o ponto de terra não caiu em cima de uma trilha"]
    else: sai.append("marque o terra")
    nome = {r: "0" if r == gnd else f"n{i + 1}" for i, r in enumerate(sorted(uso))}
    for c in pecas: c["nos"] = [nome.get(r) for r in c.pop("_nos")]
    for r in finas & set(uso): duv.append(f"{nome[r]}: há um trecho muito fino; pode ser trilha rompida ou ponte de solda")
    sol = [f"{nome[r]} só tem {u[0][0]} ligado" for r, u in uso.items() if len(u) == 1]
    return {"pecas": pecas, "ligacoes": {nome[r]: [f"{a}:{b}" for a, b in u] for r, u in sorted(uso.items())}, "trilhas": int((tam[1:] >= mn).sum()), "confirmar": duv, "falta_dizer": sai, "pontas_soltas": sol, "pronto_para_simular": not sai and all(None not in c["nos"] for c in pecas)}

def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return calcular(entrada, parametros or {})
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
