"""KIRCHHOFF: Simula circuitos analógicos inteiros: tensão, corrente e calor em cada peça, no tempo e por frequência, e acha curto."""
import math, re
import numpy as np
from p_util import num, lista
VT = .025852
PRE = {"p": 1e-12, "n": 1e-9, "u": 1e-6, "µ": 1e-6, "m": 1e-3, "k": 1e3, "K": 1e3, "M": 1e6, "G": 1e9, "R": 1, "": 1}
def valor(v, nome):
    """Aceita 4700, '4,7k', '4k7', '100n', '10uF'."""
    if isinstance(v, bool): v = None
    if isinstance(v, (int, float)) and math.isfinite(v): return float(v)
    if isinstance(v, str):
        t = v.strip().replace(",", ".").replace("Ω", "").replace("ohm", "").replace(" ", ""); m = re.fullmatch(r"(-?\d+)([pnuµmkKMGR])(\d+)[FHVA]?", t)
        if m: return float(m[1] + "." + m[3]) * PRE[m[2]]
        m = re.fullmatch(r"(-?[\d.]+(?:e-?\d+)?)([pnuµmkKMGR]?)[FHVA]?", t)
        if m: return float(m[1]) * PRE[m[2]]
    raise ValueError(f"{nome}: valor inválido ({v!r})")
LED = {"vermelho": (1.8, .02), "amarelo": (2.0, .02), "verde": (2.1, .02), "azul": (3.0, .02), "branco": (3.0, .02), "branco_potencia": (3.2, .15)}
DIODO = {"1N4007": (.7, .01, 1.8), "1N4148": (.62, .005, 1.75), "1N5819": (.28, .1, 1.05), "comum": (.7, .01, 1.8)}
BJT = {"BC547": (200, 6e-14), "BC337": (250, 4e-14), "2N2222": (200, 1e-14), "TIP120": (1000, 1e-13), "comum": (100, 1e-14)}
MOS = {"2N7000": (2.1, .1), "IRLZ44N": (1.7, 40.0), "AO3400": (1.0, 25.0), "comum": (2.0, .5)}
TIPOS = {"resistor": 2, "capacitor": 2, "indutor": 2, "fonte": 2, "corrente": 2, "diodo": 2, "led": 2, "zener": 2, "chave": 2, "npn": 3, "pnp": 3, "nmos": 3, "pmos": 3, "regulador": 3, "opamp": 3}
def ler(ps):
    out, nomes = [], set()
    for k, c in enumerate(ps):
        if not isinstance(c, dict) or c.get("tipo") not in TIPOS: raise ValueError(f"peça {k + 1}: tipo desconhecido; conheço {', '.join(TIPOS)}")
        t = c["tipo"]; n = str(c.get("nome") or f"{t}{k + 1}"); nos = c.get("nos") or ([c.get("de"), c.get("para")] if TIPOS[t] == 2 else None)
        if n in nomes: raise ValueError(f"nome repetido: {n}")
        if not isinstance(nos, list) or len(nos) != TIPOS[t] or any(x is None for x in nos): raise ValueError(f"{n}: 'nos' precisa ter {TIPOS[t]} pontos" + {"npn": " (coletor, base, emissor)", "pnp": " (coletor, base, emissor)", "nmos": " (dreno, porta, fonte)", "pmos": " (dreno, porta, fonte)", "regulador": " (entrada, saída, terra)", "opamp": " (entrada +, entrada -, saída)"}.get(t, ""))
        d = dict(c, nome=n, nos=[str(x) for x in nos]); nomes.add(n); m = c.get("modelo", "comum")
        if t in ("resistor", "capacitor", "indutor"):
            d["v"] = valor(c.get("valor"), n)
            if d["v"] <= 0: raise ValueError(f"{n}: valor precisa ser maior que zero")
        elif t in ("fonte", "corrente"): d["v"] = valor(c.get("valor"), n); d["ac"] = num(c, "amplitude", 0, 1e6, 0); d["hz"] = num(c, "frequencia_hz", 0, 1e9, 0); d["onda"] = c.get("onda", "seno")
        elif t == "chave": d["v"] = 0.01 if c.get("fechada", True) else 1e9
        elif t == "led":
            cor = c.get("cor", "vermelho")
            if cor not in LED: raise ValueError(f"{n}: cor desconhecida ({', '.join(LED)})")
            v, i = LED[cor]; d["is"], d["nvt"] = _sat(num(c, "queda_v", .1, 100, v), i, 2.0 * max(1, v / 2))
        elif t in ("diodo", "zener"):
            v, i, q = DIODO.get(m if t == "diodo" else "comum", (0, 0, 0))
            if not v: raise ValueError(f"{n}: modelo desconhecido ({', '.join(DIODO)})")
            d["is"], d["nvt"] = _sat(v, i, q)
            if t == "zener": d["vz"] = num(c, "tensao_v", .5, 500)
        elif t in ("npn", "pnp"):
            if m not in BJT: raise ValueError(f"{n}: modelo desconhecido ({', '.join(BJT)})")
            d["b"], d["is"] = num(c, "ganho", 1, 1e5, BJT[m][0]), BJT[m][1]
        elif t in ("nmos", "pmos"):
            if m not in MOS: raise ValueError(f"{n}: modelo desconhecido ({', '.join(MOS)})")
            d["vt"], d["k"] = num(c, "limiar_v", 0, 20, MOS[m][0]), num(c, "k", 1e-6, 1e4, MOS[m][1])
        elif t == "regulador": d["v"] = num(c, "tensao_v", .1, 100, 5); d["queda"] = num(c, "queda_v", 0, 10, 2 if d["v"] > 4 else 1.1)
        out.append(d)
    if not any("0" in c["nos"] for c in out): raise ValueError("falta o terra: algum ponto precisa se chamar 0")
    return out
def _sat(v, i, n): return i / (math.exp(v / (n * VT)) - 1), n * VT
def _exp(u):
    if u > 60: return math.exp(60) * (1 + u - 60), math.exp(60)
    e = math.exp(max(u, -200)); return e, e
class Circuito:
    """Análise nodal modificada com Newton. Peças não lineares entram pelas derivadas; subida gradual da fonte quando Newton não fecha."""
    def __init__(s, cs):
        s.cs = cs; s.nos = sorted({p for c in cs for p in c["nos"]} - {"0"}); s.ix = {n: i for i, n in enumerate(s.nos)}; s.ram = [c["nome"] for c in cs if c["tipo"] in ("fonte", "indutor", "regulador", "opamp")]; s.N = len(s.nos); s.M = s.N + len(s.ram); s.rx = {n: s.N + i for i, n in enumerate(s.ram)}; s.x = np.zeros(s.M); s.j = None
    def juncao(s, k, v, nv, i0):
        """Limita o salto de cada junção entre duas voltas do Newton (a exponencial não estoura) e lineariza em torno do valor limitado."""
        if s.j is None: return _exp(v / nv)
        a = s.j.get(k, 0.0); cr = nv * math.log(nv / (1.41421 * i0)); w = v
        if v > cr and abs(v - a) > 2 * nv: q = 1 + (v - a) / nv; w = (a + nv * math.log(q) if q > 0 else cr) if a > 0 else nv * math.log(v / nv)
        s.j[k] = w; s.pior = max(s.pior, abs(w - v)); E, d = _exp(w / nv); return E + d * (v - w) / nv, d
    def v(s, x, n): return 0.0 if n == "0" else x[s.ix[n]]
    def fonte(s, c, t):
        if t is None or not c["hz"]: return c["v"]
        f = c["hz"] * t % 1; return c["v"] + c["ac"] * (math.sin(2 * math.pi * f) if c["onda"] == "seno" else (1 if f < .5 else -1))
    def montar(s, x, esc=1.0, t=None, dt=None, est=None, trap=False, gmin=1e-12):
        J, F, I = np.zeros((s.M, s.M)), np.zeros(s.M), {}; ix = s.ix
        for i in range(s.N): J[i, i] += gmin; F[i] += gmin * x[i]
        def corre(a, b, i, ders):
            for no, sg in ((a, 1), (b, -1)):
                if no != "0":
                    r = ix[no]; F[r] += sg * i
                    for q, g in ders:
                        if q != "0": J[r, ix[q]] += sg * g
        for c in s.cs:
            tp, ns, nm = c["tipo"], c["nos"], c["nome"]; vs = [s.v(x, n) for n in ns]
            if tp in ("resistor", "chave"): g = 1 / c["v"]; i = g * (vs[0] - vs[1]); corre(ns[0], ns[1], i, ((ns[0], g), (ns[1], -g)))
            elif tp == "capacitor":
                i = 0.0
                if dt: g = c["v"] / dt * (2 if trap else 1); i = g * (vs[0] - vs[1] - est[nm][0]) - (est[nm][1] if trap else 0); corre(ns[0], ns[1], i, ((ns[0], g), (ns[1], -g)))
            elif tp == "corrente": i = s.fonte(c, t) * esc; corre(ns[0], ns[1], i, ())
            elif tp in ("diodo", "led", "zener"):
                vd = vs[0] - vs[1]; e, d = s.juncao(nm, vd, c["nvt"], c["is"]); i = c["is"] * (e - 1); g = c["is"] * d / c["nvt"]
                if tp == "zener": e, d = s.juncao(nm + 'z', -vd - c["vz"], VT, 5e-3); i -= 5e-3 * e; g += 5e-3 * d / VT
                corre(ns[0], ns[1], i, ((ns[0], g), (ns[1], -g)))
            elif tp in ("npn", "pnp"):
                p = 1 if tp == "npn" else -1; C, B, E = ns; vbe, vbc = p * (vs[1] - vs[2]), p * (vs[1] - vs[0]); e1, d1 = s.juncao(nm + 'e', vbe, VT, c["is"]); e2, d2 = s.juncao(nm + 'c', vbc, VT, c["is"]); Is, b = c["is"], c["b"]; gf, gr = Is * d1 / VT, Is * d2 / VT; ic = Is * (e1 - e2) - Is * (e2 - 1) / 2; ib = Is * (e1 - 1) / b + Is * (e2 - 1) / 2; dc = (gf, -1.5 * gr); db = (gf / b, gr / 2)
                corre(C, E, p * ic, ((B, dc[0] + dc[1]), (E, -dc[0]), (C, -dc[1]))); corre(B, E, p * ib, ((B, db[0] + db[1]), (E, -db[0]), (C, -db[1]))); i = p * ic; I[nm + ":base"] = p * ib
            elif tp in ("nmos", "pmos"):
                p = 1 if tp == "nmos" else -1; D, G, S = ns; vgs, vds = p * (vs[1] - vs[2]), p * (vs[0] - vs[2]); inv = vds < 0
                if inv: vgs, vds = vgs - vds, -vds
                o = vgs - c["vt"]; k = c["k"]
                if o <= 0: i0, gm, gd = 0.0, 0.0, 0.0
                elif vds < o: i0, gm, gd = k * (o * vds - vds * vds / 2), k * vds, k * (o - vds)
                else: i0, gm, gd = k * o * o / 2, k * o, 0.0
                gd += 1e-9; i0 += 1e-9 * vds
                if inv: i = -p * i0; corre(D, S, i, ((G, -gm), (D, gm + gd), (S, -gd)))
                else: i = p * i0; corre(D, S, i, ((G, gm), (D, gd), (S, -gm - gd)))
                # todo MOSFET de verdade tem um diodo interno da fonte para o dreno
                ub, w = p * (vs[2] - vs[0]), 1e-14; ex, dx = s.juncao(nm, ub, VT, w); ib = w * (ex - 1); gb = w * dx / VT; corre(S, D, p * ib, ((S, gb), (D, -gb))); i -= p * ib
            else:
                k = s.rx[nm]; i = x[k]
                if tp in ("fonte", "indutor"):
                    corre(ns[0], ns[1], i, ())
                    for q, sg in ((ns[0], 1), (ns[1], -1)):
                        if q != "0": J[ix[q], k] += sg; J[k, ix[q]] += sg
                    F[k] = vs[0] - vs[1]
                    if tp == "fonte": F[k] -= s.fonte(c, t) * esc
                    elif dt: g = c["v"] / dt * (2 if trap else 1); F[k] -= g * (i - est[nm][1]) - (est[nm][0] if trap else 0); J[k, k] -= g
                elif tp == "regulador":
                    a, b, r = ns; corre(a, b, i, ())  # a corrente que sai é a que entra
                    for q, sg in ((a, 1), (b, -1)):
                        if q != "0": J[ix[q], k] += sg
                    ent = vs[0] - vs[2] - c["queda"]; al = c["v"]; h = .02; u = ent - al; rz = math.sqrt(u * u + h * h); alvo = (ent + al - rz) / 2; dv = (1 - u / rz) / 2
                    if alvo < 0: alvo, dv = 0.0, 0.0
                    F[k] = vs[1] - vs[2] - alvo
                    for q, w in ((b, 1), (r, -1 + dv), (a, -dv)):
                        if q != "0": J[k, ix[q]] += w
                else:
                    a, b, o = ns
                    if o != "0": F[ix[o]] += i; J[ix[o], k] += 1
                    lo, hi = c.get("min_v", 0), c.get("max_v", 5); m, h = (lo + hi) / 2, (hi - lo) / 2; u = 1e5 * (vs[0] - vs[1]) / h; th = math.tanh(max(-50, min(50, u))); F[k] = vs[2] - m - h * th; d = 1e5 * (1 - th * th)
                    for q, w in ((o, 1), (a, -d), (b, d)):
                        if q != "0": J[k, ix[q]] += w
            I[nm] = i
        return J, F, I
    def newton(s, x, **k):
        s.j = {}
        try: return s._newton(x, k)
        finally: s.j = None
    def _newton(s, x, k):
        for v in range(200):
            s.pior = 0.0; J, F, I = s.montar(x, **k)
            try: d = np.linalg.solve(J, -F)
            except np.linalg.LinAlgError: return None, None
            if not np.isfinite(d).all(): return None, None
            m = np.abs(d[:s.N]).max() if s.N else 0; lim = 5.0 if v < 60 else 1.0 if v < 120 else .2; x = x + d * (min(1, lim / m) if m > lim else 1)
            if m < 1e-9 and s.pior < 1e-9 and np.abs(F[:s.N]).max(initial=0) < 1e-9: return x, I
        return None, None
    def assentar(s, t=None):
        """Pseudo-tempo: cada ponto ganha um capacitor imaginário e o circuito assenta sozinho, como na bancada."""
        x, h = np.zeros(s.M), 1e-4
        for _ in range(4000):
            y = x.copy(); ok = False
            for _ in range(25):
                J, F, _i = s.montar(y, t=t)
                for i in range(s.N): J[i, i] += 1 / h * 1e-3; F[i] += 1e-3 / h * (y[i] - x[i])
                try: d = np.linalg.solve(J, -F)
                except np.linalg.LinAlgError: break
                m = np.abs(d[:s.N]).max(initial=0); y = y + d * (min(1, .5 / m) if m > .5 else 1)
                if m < 1e-8: ok = True; break
            if ok:
                m = np.abs(y - x).max(initial=0); x = y; h *= 1.6
                if h > 1e7 or (m < 1e-9 and h > 1): return s.newton(x, t=t)
            else:
                h /= 5
                if h < 1e-14: break
        return None, None
    def parado(s, t=None):
        x, I = s.newton(s.x.copy(), t=t)
        if x is None:
            x = np.zeros(s.M)
            for g in (1e-3, 1e-5, 1e-7, 1e-9, 1e-12):
                y, I = s.newton(x, t=t, gmin=g)
                if y is None: break
                x = y
            else: y = x
            if y is None: y, I = s.assentar(t); x = y
            if y is None:
                x = np.zeros(s.M); e, p = 0.0, .1
                while e < 1:
                    y, I = s.newton(x, esc=min(1, e + p), t=t)
                    if y is None:
                        p /= 2
                        if p < 1e-4: raise ValueError("o circuito não fecha: há fontes em conflito, curto entre fontes ou ponto solto")
                    else: x = y; e = min(1, e + p); p *= 1.5
        if np.abs(x[:s.N]).max(initial=0) > 1e7 or np.abs(x[s.N:]).max(initial=0) > 1e7: raise ValueError("o circuito não fecha: fontes em curto ou ponto solto com corrente entrando")
        s.x = x; return x, I
    def ac(s, hz, nome):
        """Resposta em frequência: derivadas no ponto de operação, com 1 V na fonte escolhida."""
        J = s.montar(s.x)[0].astype(complex); w = 2j * math.pi * hz
        for c in s.cs:
            if c["tipo"] == "capacitor":
                a, b = c["nos"]
                for p, q, g in ((a, a, 1), (b, b, 1), (a, b, -1), (b, a, -1)):
                    if p != "0" and q != "0": J[s.ix[p], s.ix[q]] += g * w * c["v"]
            elif c["tipo"] == "indutor": k = s.rx[c["nome"]]; J[k, k] -= w * c["v"]
        z = np.zeros(s.M, complex); z[s.rx[nome]] = 1; return np.linalg.solve(J, z)
def achar_curto(cs):
    """Refaz a conta com 1 ohm dentro de cada fonte: se fechar, as peças que levam quase toda a corrente são o caminho do curto."""
    q = []
    for c in cs:
        if c["tipo"] == "fonte": m = "_" + c["nome"]; q += [dict(c, nos=[m, c["nos"][1]]), {"tipo": "resistor", "nome": "_r" + c["nome"], "nos": [m, c["nos"][0]], "v": 1.0}]
        else: q.append(c)
    try: x, I = Circuito(q).parado()
    except ValueError: return None
    m = max([abs(I[c["nome"]]) for c in cs if c["tipo"] == "fonte"] or [0]); return [c["nome"] for c in cs if c["tipo"] != "fonte" and abs(I[c["nome"]]) > .3 * m or abs(I.get(c["nome"] + ":base", 0)) > .3 * m] if m > .5 else None
def potencia(s, x, I):
    out = {}
    for c in s.cs:
        vs = [s.v(x, n) for n in c["nos"]]; i = I[c["nome"]]; t = c["tipo"]
        out[c["nome"]] = (vs[0] - vs[1]) * i if TIPOS[t] == 2 else (vs[0] - vs[2]) * i + (vs[1] - vs[2]) * I.get(c["nome"] + ":base", 0) if t in ("npn", "pnp", "nmos", "pmos") else (vs[0] - vs[1]) * i if t == "regulador" else vs[2] * i
    return out
def r_(v, n=4): return round(float(v), n) + 0.0
def calcular(e, p):
    cs = ler(lista(e, "pecas", 1, 300)); s = Circuito(cs); mo = e.get("modo", "dc"); W = float(p.get("resistor_watts", .25))
    if mo not in ("dc", "tempo", "frequencia", "tolerancia"): raise ValueError("'modo' precisa ser dc, tempo, frequencia ou tolerancia")
    try: x, I = s.parado()
    except ValueError:
        k = achar_curto(cs)
        if not k: raise
        return {"seguro": False, "curto_por": k, "avisos": ["curto: a corrente da fonte passa direto por " + ", ".join(k)]}
    P = potencia(s, x, I); av = []
    for c in cs:
        w = abs(P[c["nome"]]); lim = num(c, "watts", 1e-3, 1e9, W if c["tipo"] == "resistor" else {"led": .1, "diodo": 1, "zener": .5, "npn": .5, "pnp": .5, "nmos": .35, "pmos": .35, "regulador": 1.5}.get(c["tipo"], 1e9))
        if w > lim: av.append(f"{c['nome']}: {w:.2f} W numa peça de {lim:g} W, risco de queima")
    out = {"tensoes_v": {n: r_(s.v(x, n)) for n in s.nos}, "correntes_ma": {k: r_(v * 1000) for k, v in I.items()}, "potencias_mw": {k: r_(v * 1000, 3) for k, v in P.items()}, "avisos": av, "seguro": not av}
    if mo == "tempo":
        T = num(e, "tempo_s", 1e-12, 1e6); n = num(e, "passos", 10, 20000, 500, True); dt = T / n; est = {}; cur = []; tr = False; ini = e.get("partir_do_zero", True); s.x = np.zeros(s.M) if ini else x; ex = {q: [math.inf, -math.inf] for q in s.nos}
        for c in cs:
            if c["tipo"] in ("capacitor", "indutor"): v0 = 0 if ini else s.v(x, c["nos"][0]) - s.v(x, c["nos"][1]); est[c["nome"]] = (num(c, "inicio", -1e6, 1e6, v0), 0.0 if ini or c["tipo"] == "capacitor" else I[c["nome"]])
        def guarda(y, J):
            for c in cs:
                if c["nome"] in est: est[c["nome"]] = (s.v(y, c["nos"][0]) - s.v(y, c["nos"][1]), J[c["nome"]])
        for j in range(1, 4):  # partida amortecida: sem isto o pico de carga do capacitor vira uma sobretensão que não existe
            y, J = s.newton(s.x.copy(), t=j * dt / 4, dt=dt / 4, est=est, trap=False)
            if y is None: break
            s.x = y; guarda(y, J)
        for k in range(1, n + 1):
            y, J = s.newton(s.x.copy(), t=k * dt, dt=dt if k > 1 else dt / 4, est=est, trap=tr)
            if y is None: y, J = s.newton(np.zeros(s.M), t=k * dt, dt=dt, est=est, trap=False)
            if y is None: raise ValueError(f"a simulação travou em {k * dt:g} s; aumente 'passos'")
            s.x = y; tr = True
            guarda(y, J)
            for q in s.nos: u = s.v(y, q); ex[q][0] = min(ex[q][0], u); ex[q][1] = max(ex[q][1], u)
            if k % max(1, n // 100) == 0: cur.append([r_(k * dt, 9), {q: r_(s.v(y, q)) for q in s.nos}])
        out.update(tensoes_v={q: r_(s.v(s.x, q)) for q in s.nos}, correntes_ma={k: r_(v * 1000) for k, v in J.items()}, curva=cur, minimo_e_maximo={q: [r_(a), r_(b)] for q, (a, b) in ex.items()}); out.pop("potencias_mw")
    elif mo == "frequencia":
        f = e.get("fonte") or next((c["nome"] for c in cs if c["tipo"] == "fonte"), None); sai = str(e.get("saida"))
        if f not in s.rx or sai not in s.ix: raise ValueError("diga a 'fonte' que entra e o ponto de 'saida'")
        a, b = num(e, "de_hz", 1e-6, 1e12, 1), num(e, "ate_hz", 1e-6, 1e12, 1e6); fs = np.logspace(math.log10(a), math.log10(b), 61); H = [s.ac(h, f)[s.ix[sai]] for h in fs]; db = [20 * math.log10(max(abs(h), 1e-15)) for h in H]; k = int(np.argmax(db)); alvo = db[k] - 20 * math.log10(math.sqrt(2)); g = lambda lf: 20 * math.log10(max(abs(s.ac(10 ** lf, f)[s.ix[sai]]), 1e-15)) - alvo; cor = []
        for i in range(60):
            if (db[i] - alvo) * (db[i + 1] - alvo) < 0:
                lo, hi = math.log10(fs[i]), math.log10(fs[i + 1]); sl = g(lo) > 0
                for _ in range(50):
                    m = (lo + hi) / 2
                    if (g(m) > 0) == sl: lo = m
                    else: hi = m
                cor.append(r_(10 ** lo, 3))
        out.update(cortes_hz=cor, ganho_maximo_db=r_(db[k], 3), curva=[[r_(h, 4), r_(d, 3), r_(math.degrees(np.angle(z)), 2)] for h, d, z in zip(fs, db, H)])
    elif mo == "tolerancia":
        rng = np.random.default_rng(int(p.get("semente", 1))); L = {n: [] for n in s.nos}; tp = {"resistor": 5, "capacitor": 20, "indutor": 10}
        for _ in range(int(p.get("sorteios", 100))):
            q = [dict(c, v=c["v"] * (1 + rng.uniform(-1, 1) * num(c, "tolerancia_pct", 0, 90, tp[c["tipo"]]) / 100)) if c["tipo"] in tp else c for c in cs]; z = Circuito(q); z.x = x.copy(); y, _ = z.parado()
            for n in s.nos: L[n].append(z.v(y, n))
        out["faixa_v"] = {n: [r_(min(v)), r_(max(v))] for n, v in L.items()}
    return out

from functools import lru_cache
import json as _json
_guardado = lru_cache(maxsize=64)(lambda e, p: calcular(_json.loads(e), _json.loads(p)))
def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return _json.loads(_json.dumps(_guardado(_json.dumps(entrada, sort_keys=True), _json.dumps(parametros or {}, sort_keys=True))))
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
