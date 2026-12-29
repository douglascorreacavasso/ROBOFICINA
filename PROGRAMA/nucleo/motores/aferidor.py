"""AFERIDOR: Confere a réplica contra a foto: mostra onde sobra, onde falta, quantos milímetros e qual peça está com a cor errada.
Montado com peças de: silhueta."""
import math
import numpy as np
import p_util as U, p_img as I, p_malha as M, p_traco as T, p_camera as K, p_vista as P
def _lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.95047, 1, 1.08883]; f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
LUG = ["direita", "direita em cima", "em cima", "esquerda em cima", "esquerda", "esquerda embaixo", "embaixo", "direita embaixo"]
def _cor(c): c = c.lstrip("#") if isinstance(c, str) else c; return [int(c[i:i + 2], 16) for i in (0, 2, 4)] if isinstance(c, str) else U.vetor(c, "cor", 3)
def calcular(e, p):
    S = I.cinza(I.imagem(e.get("silhueta"), "silhueta")); S = S > S.max() / 2; H, W = S.shape
    if S.all() or not S.any(): raise ValueError("a silhueta precisa ter objeto (claro) e fundo (0)")
    foto = I.imagem(e["foto"], "foto") if e.get("foto") is not None else None
    if foto is not None and foto.shape[:2] != S.shape: raise ValueError("'foto' e 'silhueta' precisam ter o mesmo tamanho")
    pec = U.lista(e, "pecas", 1, 400); V, F, dono, nomes, cores = [], [], [], [], []; n = 0
    for i, q in enumerate(pec):
        if not isinstance(q, dict): raise ValueError("cada peça precisa ser um objeto")
        v, f = M.ler(q) if "malha" in q or "stl_base64" in q else M.ler({"malha": q}); V.append(np.asarray(v, float)); F.append(np.asarray(f) + n); n += len(v); dono += [i] * len(f); nomes.append(str(q.get("nome", f"peça {i + 1}"))); cores.append(_cor(q["cor"]) if q.get("cor") is not None else None)
    V, F, dono = np.vstack(V), np.vstack(F), np.array(dono); ys, xs = np.nonzero(S); cam = e.get("camera"); vista = e.get("vista", "frente")
    if cam:
        R = U.arr(cam.get("rotacao"), "rotacao", 2); q, d = K.projeta(R, np.array(U.vetor(cam.get("translacao"), "translacao", 3)), U.num(cam, "foco_px", 1, 1e7), W / 2, H / 2, V); tri = np.c_[q, d][F]; mmpx = float(np.median(d) / cam["foco_px"])
    else:
        if isinstance(vista, str) and vista not in P.VISTAS: raise ValueError("'vista' pode ser " + ", ".join(P.VISTAS) + " ou [giro, altura]")
        q = P.eixos(vista if isinstance(vista, str) else tuple(U.vetor(vista, "vista", 2)), V); w, h = np.ptp(q[:, 0]), np.ptp(q[:, 1]); wf, hf = xs.max() + 1 - xs.min(), ys.max() + 1 - ys.min(); k = U.num(e, "px_por_mm", 0, 1e6, 0) or math.sqrt(wf * hf / (w * h)); cx, cy = (xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2; mmpx = 1 / k
        def poe(k, dx, dy): return np.stack([cx + dx + (q[:, 0] - (q[:, 0].min() + q[:, 0].max()) / 2) * k, cy + dy - (q[:, 1] - (q[:, 1].min() + q[:, 1].max()) / 2) * k, -q[:, 2] * k], 1)[F]
        tri = poe(k, 0, 0)
        if e.get("ajustar", True) is not False:
            # procura o encaixe (tamanho e posição) que melhor cobre a foto, em imagem reduzida
            at = [k, 0., 0.]; ps = [.06, wf * .04, hf * .04]
            for alvo, voltas in ((90, 3), (220, 2)):
                r = max(1, int(max(W, H) / alvo)); Sr = S[:H // r * r, :W // r * r].reshape(H // r, r, W // r, r).mean((1, 3)) > .5; nota = lambda k, dx, dy: (lambda A: (A & Sr).sum() / max((A | Sr).sum(), 1))(P.tinta(poe(k, dx, dy) / r, Sr.shape[1], Sr.shape[0])[1] >= 0); b = nota(*at)
                for _ in range(voltas):
                    for c in (0, 1, 2):
                        if c == 0 and e.get("px_por_mm"): continue
                        for s in (1, -1):
                            foi = False
                            while True:
                                t = list(at); t[c] = t[c] * (1 + s * ps[0]) if c == 0 else t[c] + s * ps[c]; v = nota(*t)
                                if v <= b + 1e-9: break
                                at, b, foi = t, v, True
                            if foi: break
                    ps = [x / 2 for x in ps]
            k = at[0]; mmpx = 1 / k; tri = poe(*at)
    Z, D = P.tinta(tri, W, H); A = D >= 0
    # fecha frestas de até 2 px entre peças vizinhas, para a emenda não contar como contorno
    def _cresce(m): q = np.pad(m, 2); return np.any([np.roll(q, (i, j), (0, 1)) for i in (-2, 0, 2) for j in (-2, 0, 2)] + [np.roll(q, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)], 0)
    A = A | ~_cresce(~_cresce(A)[2:-2, 2:-2])[2:-2, 2:-2]
    if not A.any(): raise ValueError("o modelo não aparece na foto: confira a câmera")
    iou = float((A & S).sum() / (A | S).sum()); cs = [T.passo_igual(c, min(max(40, len(c)), 1600)) for c in T.nivel(S) if abs(T.area(c)) > 9]; ca = [c for c in T.nivel(A) if abs(T.area(c)) > 9]; ca = [T.passo_igual(c, min(max(40, len(c)), 1600)) for c in ca]; Cs, Ca = np.vstack(cs), np.vstack(ca); d1 = T.dist(Cs, Ca) * mmpx; d2 = T.dist(Ca, Cs) * mmpx; m0 = Cs.mean(0); tam = max(np.ptp(Cs, axis=0)) * mmpx; lim = U.num(p, "tolerancia_pct", .05, 50, 1.5) / 100 * tam; lug = []
    for C, d, falta in ((Cs, d1, None),):
        x, y = np.clip(C[:, 0].round().astype(int), 0, W - 1), np.clip(C[:, 1].round().astype(int), 0, H - 1); dentro = A[y, x]; ang = np.degrees(np.arctan2(-(C[:, 1] - m0[1]), C[:, 0] - m0[0])) % 360; s = ((ang + 22.5) // 45).astype(int) % 8
        for i in range(8):
            for sobra in (True, False):
                m = (s == i) & (dentro == sobra) & (d > lim)
                if m.sum() >= 3: j = np.flatnonzero(m)[d[m].argmax()]; lug.append({"onde": LUG[i], "problema": "o modelo passa da foto" if sobra else "falta material no modelo", "desvio_mm": round(float(d[m].max()), 2), "ponto_foto": [round(float(v), 1) for v in C[j]], "trecho_pct": round(100 * float(m.sum() / len(C)), 1)})
    lug.sort(key=lambda q: -q["desvio_mm"] * q["trecho_pct"]); inf = []
    for i, nm in enumerate(nomes):
        m = (D >= 0) & (dono[np.maximum(D, 0)] == i); r = {"nome": nm, "aparece_px": int(m.sum()), "fora_da_foto_pct": round(100 * float((m & ~S).sum() / max(m.sum(), 1)), 1)}
        if foto is not None and cores[i] is not None and (m & S).sum() > 8: q = np.median(foto[m & S].astype(float), 0); dE = float(np.linalg.norm(_lab(q) - _lab(cores[i]))); r.update(cor_na_foto="#%02x%02x%02x" % tuple(int(round(v)) for v in q), diferenca_cor=round(dE, 1), cor_errada=dE > 20)
        inf.append(r)
    med = float((d1.mean() + d2.mean()) / 2); nota = max(0., 100 * (1 - med / tam / .05)) * .5 + 50 * iou
    out = {"coincidencia_pct": round(100 * iou, 2), "desvio_medio_mm": round(med, 3), "desvio_maximo_mm": round(float(max(d1.max(), d2.max())), 3), "desvio_medio_pct": round(100 * med / tam, 2), "mm_por_px": round(mmpx, 5), "nota": round(nota, 1), "erros": lug[:12], "pecas": inf, "aprovado": bool(iou >= .97 and med / tam <= .006)}
    if e.get("com_imagem"): im = np.full((H, W, 3), 255, np.uint8); im[A & S] = (190, 200, 210); im[A & ~S] = (230, 60, 50); im[S & ~A] = (40, 110, 230); out["comparacao_png"] = I.png(im)
    return out

from functools import lru_cache
import json as _json
_guardado = lru_cache(maxsize=64)(lambda e, p: calcular(_json.loads(e), _json.loads(p)))
def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return _json.loads(_json.dumps(_guardado(_json.dumps(entrada, sort_keys=True), _json.dumps(parametros or {}, sort_keys=True))))
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
