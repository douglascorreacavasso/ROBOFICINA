"""CAME: Desenha o came que levanta e abaixa na hora certa, sem tranco e sem travar, e já escolhe o menor tamanho que funciona."""
import math
import numpy as np
import p_util as U, p_malha as M, p_traco as T
LEI = {"cicloidal": lambda u: (u - np.sin(2 * np.pi * u) / (2 * np.pi), 1 - np.cos(2 * np.pi * u), 2 * np.pi * np.sin(2 * np.pi * u)), "polinomio345": lambda u: (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5, 30 * u ** 2 - 60 * u ** 3 + 30 * u ** 4, 60 * u - 180 * u ** 2 + 120 * u ** 3), "harmonico": lambda u: ((1 - np.cos(np.pi * u)) / 2, np.pi / 2 * np.sin(np.pi * u), np.pi ** 2 / 2 * np.cos(np.pi * u))}
def calcular(e, p):
    tr = U.lista(e, "trechos", 1, 40); rb = U.num(e, "raio_base_mm", 0, 1e4, 0); rr = U.num(e, "raio_rolete_mm", 0, 1e3, 3); esp = U.num(e, "largura_mm", .1, 500, 6); furo = U.num(e, "furo_mm", 0, 1e3, 0); rpm = U.num(e, "rpm", 0, 1e5, 60); lim = U.num(p, "pressao_maxima", 10, 60, 30); lei = e.get("lei", "cicloidal"); n = U.num(p, "pontos", 90, 3600, 720, True); av = []
    if lei not in LEI: raise ValueError("'lei' pode ser " + ", ".join(LEI))
    if any(not isinstance(t, dict) for t in tr): raise ValueError("cada trecho precisa ter 'graus' e 'ate_mm'")
    g = [U.num(t, "graus", .5, 360) for t in tr]; h = [U.num(t, "ate_mm", 0, 1e4) for t in tr]
    if abs(sum(g) - 360) > .01: raise ValueError(f"os trechos somam {sum(g):g}° e precisam somar 360°")
    th = np.arange(n) / n * 360; s, v, a = np.zeros(n), np.zeros(n), np.zeros(n); ini, ant = 0., h[-1]
    for gi, hi in zip(g, h): m = (th >= ini - 1e-9) & (th < ini + gi - 1e-9); q, w, z = LEI[lei]((th[m] - ini) / gi); b = math.radians(gi); s[m], v[m], a[m] = ant + (hi - ant) * q, (hi - ant) * w / b, (hi - ant) * z / b ** 2; ini += gi; ant = hi
    def geo(rb):
        R = rb + rr + s; pr = np.degrees(np.arctan2(np.abs(v), R)); cur = (R * R + v * v) ** 1.5 / np.where(np.abs(k := R * R + 2 * v * v - R * a) < 1e-12, 1e-12, k); return R, float(pr.max()), cur
    def bom(rb): R, pr, c = geo(rb); conv = c[c > 0]; return pr <= lim and (not len(conv) or conv.min() > 1.15 * rr) and rb > furo / 2 * 1.3 + 1e-9 * (furo == 0)
    if not rb:
        lo, hi = 1e-3, 1.; 
        while not bom(hi):
            hi *= 1.5
            if hi > 1e5: raise ValueError("não há raio que atenda: aumente os graus do trecho")
        for _ in range(50): m = (lo + hi) / 2; lo, hi = (lo, m) if bom(m) else (m, hi)
        rb = math.ceil(hi * 10) / 10
    R, pr, cur = geo(rb); t = np.radians(th); P = np.c_[R * np.cos(t), R * np.sin(t)]; dP = np.c_[v * np.cos(t) - R * np.sin(t), v * np.sin(t) + R * np.cos(t)]; N = np.c_[-dP[:, 1], dP[:, 0]] / np.hypot(*dP.T)[:, None]; C = P + N * rr; conv = cur[cur > 0]; bico = bool(len(conv) and conv.min() <= rr); conf = np.abs(T.dist(P[::5], T.passo_igual(C, 7200)) - rr).max() if rr and not bico else 0.; w = rpm * 2 * math.pi / 60
    if pr > lim: av.append(f"Ângulo de pressão de {pr:.1f}°: o seguidor trava de lado. Aumente o raio base ou os graus da subida.")
    if bico: av.append("O rolete é grande demais: come a ponta do came. Use rolete menor.")
    if furo and rb <= furo / 2: raise ValueError("o furo é maior que o came")
    V, F = T.prisma(C, 0, esp, furo / 2 or None); sv = " ".join(f"{x:.3f},{-y:.3f}" for x, y in C); L = float(np.abs(C).max()) * 1.08
    return {"raio_base_mm": round(rb, 3), "curso_mm": round(float(np.ptp(s)), 4), "pressao_maxima_graus": round(pr, 3), "curvatura_minima_mm": round(float(conv.min()) if len(conv) else 0, 3), "velocidade_maxima_mm_s": round(float(np.abs(v).max() * w), 3), "aceleracao_maxima_mm_s2": round(float(np.abs(a).max() * w * w), 2), "erro_conferencia_mm": round(float(conf), 4), "aprovado": not av, "subida": [[round(float(x), 2), round(float(y), 4)] for x, y in zip(th[::max(1, n // 72)], s[::max(1, n // 72)])], "contorno": np.round(C[::2], 4).tolist(), "stl_base64": M.stl(V, F), "fechada": bool(M.fechada(F)), "dxf": T.dxf([("P", "CORTE", C.tolist())] + ([("C", "FURO", 0, 0, furo / 2)] if furo else [])), "svg": f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-L:.2f} {-L:.2f} {2 * L:.2f} {2 * L:.2f}"><polygon fill="#cfd8dc" stroke="#111" stroke-width="{L / 150:.3f}" points="{sv}"/><circle r="{furo / 2 or L / 60:.3f}" fill="#fff" stroke="#111" stroke-width="{L / 200:.3f}"/></svg>', "avisos": av}

from functools import lru_cache
import json as _json
_guardado = lru_cache(maxsize=64)(lambda e, p: calcular(_json.loads(e), _json.loads(p)))
def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return _json.loads(_json.dumps(_guardado(_json.dumps(entrada, sort_keys=True), _json.dumps(parametros or {}, sort_keys=True))))
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
