"""ENGRENAR: Engrenagens que encaixam de verdade: par reto ou planetária, com dente certo, folga, força no dente, STL e DXF."""
import math
import numpy as np
import p_util as U, p_malha as M, p_traco as T
inv = lambda a: math.tan(a) - a
def dente(z, m, al, x, jogo=0., n=24, topo=1., pe=1.25, interna=False):
    """Contorno da engrenagem gerado pela cremalheira: evolvente no flanco e trocoide na raiz (sai certo até com poucos dentes)."""
    r = m * z / 2; rb = r * math.cos(al); ra = r + m * (topo + x); rf = r - m * (pe - x); meio = math.pi / 2 / z + 2 * x * math.tan(al) / z - jogo / 2 / r / 2; rr = np.linspace(max(rb, rf), ra, n); ph = np.arccos(np.clip(rb / rr, -1, 1)); th = meio + inv(al) - (np.tan(ph) - ph)
    if th[-1] < 0: k = th > 0; rr, th = rr[k], th[k]
    if not interna:
        # raiz: caminho da ponta da cremalheira rolando sobre o círculo primitivo
        h = m * (pe - x); hb = max(math.pi * m / 4 - pe * m * math.tan(al), 0); u = np.linspace(-1.9, 1.9, 400) * math.sqrt(m * r); X, Y = hb + u, r - h; R = np.hypot(X, Y); A = np.arctan2(X, Y) - u / r; passo = math.pi / z; raios = np.linspace(rf, rr[-1], 3 * n); q = np.full(len(raios), np.inf)
        for i, a in enumerate(raios):
            k = np.flatnonzero((R[:-1] - a) * (R[1:] - a) <= 0)
            if len(k): t = (a - R[k]) / np.where(R[k + 1] == R[k], 1, R[k + 1] - R[k]); q[i] = (passo - np.maximum(A[k] + t * (A[k + 1] - A[k]), 0)).min()
        ev = np.where(raios >= rr[0], np.interp(raios, rr, th), np.inf); f = np.minimum(ev, q); f = np.where(np.isfinite(f), f, th[0]); f = np.minimum(f, passo); rr, th = raios, np.maximum(f, 0)
    c = []
    for i in range(z):
        a = 2 * math.pi * i / z; c += [np.c_[rr * np.cos(a - th), rr * np.sin(a - th)], np.c_[rr[::-1] * np.cos(a + th[::-1]), rr[::-1] * np.sin(a + th[::-1])]]
    p = np.vstack(c); return p[np.hypot(*(p - np.roll(p, 1, 0)).T) > 1e-7], dict(primitivo=2 * r, externo=2 * ra, raiz=2 * rf, base=2 * rb)
def choque(A, B, d, z1, z2, passos=12):
    """gira o par e mede o maior mergulho de um dente no outro (mm)"""
    pior = 0.
    def polar(P): a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(*P.T); o = np.argsort(a); return a[o], r[o]
    def dentro(P, Q, gq):
        # quanto P entra no contorno Q (estrelado), medido no ângulo
        r = np.hypot(*P.T); m = r <= np.hypot(*Q.T).max(); P, r = P[m], r[m]
        if not len(P): return 0.
        a = (np.arctan2(P[:, 1], P[:, 0]) - gq + math.pi) % (2 * math.pi) - math.pi; qa, qr = polar(Q); lim = np.interp(a, np.r_[qa[-1] - 2 * math.pi, qa, qa[0] + 2 * math.pi], np.r_[qr[-1], qr, qr[0]]); k = lim > r + 1e-9
        if not k.any(): return 0.
        g = np.array([math.cos(gq), math.sin(gq)]); Q2 = np.c_[Q[:, 0] * g[0] - Q[:, 1] * g[1], Q[:, 0] * g[1] + Q[:, 1] * g[0]]; Q2 = Q2[np.hypot(*(Q2 - P[k].mean(0)).T) < np.ptp(Q[:, 0]) / 3]; a, b = Q2, np.roll(Q2, -1, 0); ok = np.hypot(*(b - a).T) < np.ptp(Q[:, 0]) / 8; a, b = a[ok], b[ok]; w = P[k][:, None] - a[None]; ab = b - a; t = np.clip((w * ab).sum(-1) / np.maximum((ab ** 2).sum(-1), 1e-18), 0, 1); return float(np.sqrt(((w - ab * t[..., None]) ** 2).sum(-1).min(1)).max())
    for s in range(passos):
        g1 = 2 * math.pi / z1 * s / passos; g2 = math.pi - g1 * z1 / z2 + (math.pi / z2); c, s_ = math.cos(g1), math.sin(g1); A1 = np.c_[A[:, 0] * c - A[:, 1] * s_, A[:, 0] * s_ + A[:, 1] * c]; c, s_ = math.cos(g2), math.sin(g2); B1 = np.c_[B[:, 0] * c - B[:, 1] * s_ + d, B[:, 0] * s_ + B[:, 1] * c]; pior = max(pior, dentro(A1 - [d, 0], B, g2), dentro(B1, A, g1))
    return pior
def calcular(e, p):
    m = U.num(e, "modulo", .05, 100); z1 = U.num(e, "dentes_motor", 5, 400, inteiro=True); esp = U.num(e, "largura_mm", .1, 1000, 5); al = math.radians(U.num(p, "angulo_pressao", 14, 30, 20)); jogo = U.num(p, "folga_mm", 0, 2, .1); f1, f2 = U.num(e, "furo_motor_mm", 0, 1e4, 0), U.num(e, "furo_movida_mm", 0, 1e4, 0); zmin = 2 / math.sin(al) ** 2; av = []
    pec = lambda P, nome, furo: {"nome": nome, "stl_base64": M.stl(*T.prisma(P, 0, esp, furo or None)), "dxf": T.dxf([("P", "CORTE", P.tolist())] + ([("C", "FURO", 0, 0, furo / 2)] if furo else []))}
    torque = U.num(e, "torque_motor_nmm", 0, 1e9, 0)
    if e.get("dentes_anel") is not None or e.get("dentes_planeta") is not None:
        zp = U.num(e, "dentes_planeta", 5, 400, inteiro=True); zr = z1 + 2 * zp; n = U.num(e, "planetas", 2, 12, 3, True)
        if e.get("dentes_anel") is not None and U.num(e, "dentes_anel", 10, 1000, inteiro=True) != zr: raise ValueError(f"o anel precisa ter sol + 2 × planeta = {zr} dentes")
        monta = (z1 + zr) % n == 0; cabe = (z1 + zp) * math.sin(math.pi / n) > zp + 2; S, ds = dente(z1, m, al, 0, jogo); Pn, dp = dente(zp, m, al, 0, jogo); An, da = dente(zr, m, al, 0, -jogo, topo=1.25, pe=.9, interna=True); red = 1 + zr / z1
        if not monta: av.append(f"Com {n} planetas a montagem não fecha: sol + anel ({z1 + zr}) precisa dividir por {n}.")
        if not cabe: av.append("Os planetas batem um no outro: use menos planetas.")
        if min(z1, zp) < zmin: av.append(f"Menos de {math.ceil(zmin)} dentes: a raiz fica fina (rebaixo).")
        ext = da["externo"] + 5 * m; k = len(An); ang = np.arctan2(An[:, 1], An[:, 0]); fora = np.c_[np.cos(ang), np.sin(ang)] * ext / 2; i = np.arange(k); j = (i + 1) % k; V = np.vstack([np.c_[c, np.full(k, z)] for z in (0, esp) for c in (fora, An)]); q = lambda *s: [np.stack([s[0], s[1], s[2]], 1), np.stack([s[0], s[2], s[3]], 1)]; A, B, C, D = i, k + i, 2 * k + i, 3 * k + i; a, b, c, d = j, k + j, 2 * k + j, 3 * k + j; F = np.vstack(q(A, a, c, C) + q(b, B, D, d) + q(C, c, d, D) + q(a, A, B, b))
        return {"tipo": "planetária", "reducao": round(red, 5), "dentes_anel": zr, "distancia_centros_mm": round(m * (z1 + zp) / 2, 4), "diametros_sol_mm": {x: round(y, 3) for x, y in ds.items()}, "diametros_planeta_mm": {x: round(y, 3) for x, y in dp.items()}, "diametro_total_mm": round(ext, 3), "monta": bool(monta and cabe), "torque_saida_nmm": round(torque * red * .9, 2), "pecas": [pec(S, "sol", f1), pec(Pn, f"planeta (faça {n})", f2), {"nome": "anel", "stl_base64": M.stl(V, F), "dxf": T.dxf([("P", "CORTE", An.tolist()), ("C", "CORTE", 0, 0, ext / 2)])}], "aprovada": bool(monta and cabe), "avisos": av}
    z2 = U.num(e, "dentes_movida", 5, 1000, inteiro=True); x1 = max(0., (zmin - z1) / zmin) if e.get("corrigir", True) is not False else 0.; x2 = max(0., (zmin - z2) / zmin) if e.get("corrigir", True) is not False else 0.; x1, x2 = (x1 if x1 > .02 else 0.), (x2 if x2 > .02 else 0.)
    # distância de centros com correção: resolve a evolvente do ângulo de trabalho
    alvo = inv(al) + 2 * (x1 + x2) * math.tan(al) / (z1 + z2); a = al
    for _ in range(60): a -= (inv(a) - alvo) / math.tan(a) ** 2
    d = m * (z1 + z2) / 2 * math.cos(al) / math.cos(a); enc = (z1 + z2) / 2 * (math.cos(al) / math.cos(a) - 1); top = 1 - (x1 + x2 - enc); A, da = dente(z1, m, al, x1, jogo, topo=top); B, db = dente(z2, m, al, x2, jogo, topo=top); ra, rb, r1, r2 = da["externo"] / 2, db["externo"] / 2, da["base"] / 2, db["base"] / 2; cont = (math.sqrt(ra ** 2 - r1 ** 2) + math.sqrt(rb ** 2 - r2 ** 2) - d * math.sin(a)) / (math.pi * m * math.cos(al)); ch = choque(A, B, d, z1, z2)
    if cont < 1.2: av.append("Contato curto: os dentes trocam aos trancos. Aumente os dentes.")
    if ch > max(.02, .02 * m): av.append(f"Os dentes se atravessam {ch:.3f} mm ao girar.")
    if m < .5: av.append("Módulo abaixo de 0,5: bico de 0,4 mm não imprime bem este dente.")
    if x1 or x2: av.append(f"Correção de perfil aplicada (x = {x1:.2f} e {x2:.2f}) para não afinar a raiz.")
    F_ = 2 * torque / da["primitivo"]; Y = .484 - 2.87 / z1 if z1 > 9 else .17; sig = F_ / (esp * m * max(Y, .1))
    return {"tipo": "par reto", "reducao": round(z2 / z1, 5), "distancia_centros_mm": round(d, 4), "diametros_motor_mm": {k: round(v, 3) for k, v in da.items()}, "diametros_movida_mm": {k: round(v, 3) for k, v in db.items()}, "correcao": [round(x1, 4), round(x2, 4)], "contato": round(cont, 3), "choque_mm": round(ch, 4), "folga_mm": jogo, "torque_saida_nmm": round(torque * z2 / z1 * .95, 2), "tensao_dente_mpa": round(sig, 3), "aguenta_pla": bool(sig < 15), "pecas": [pec(A, "motor", f1), pec(B, "movida", f2)], "aprovada": bool(cont >= 1.2 and ch <= max(.02, .02 * m)), "avisos": av}

from functools import lru_cache
import json as _json
_guardado = lru_cache(maxsize=64)(lambda e, p: calcular(_json.loads(e), _json.loads(p)))
def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return _json.loads(_json.dumps(_guardado(_json.dumps(entrada, sort_keys=True), _json.dumps(parametros or {}, sort_keys=True))))
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
