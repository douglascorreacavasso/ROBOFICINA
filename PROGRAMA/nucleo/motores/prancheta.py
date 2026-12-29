"""PRANCHETA: Do STL sai o desenho técnico: vistas, linhas escondidas, cotas, furos com diâmetro e corte com hachura, em SVG e DXF."""
import math
import numpy as np
import p_util as U, p_malha as M, p_traco as T, p_vista as P
def _arestas(V, F, ang):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); s = np.sort(E, 1); o = np.lexsort((s[:, 1], s[:, 0])); s = s[o]; f = np.tile(np.arange(len(F)), 3)[o]; n, _ = M.normais(V, F); k = np.flatnonzero((s[:-1] == s[1:]).all(1)); par = np.zeros(len(s), bool); par[k] = par[k + 1] = True
    return s[k], n[f[k]], n[f[k + 1]], (n[f[k]] * n[f[k + 1]]).sum(1) < math.cos(math.radians(ang)), s[~par]
def _circulos(V, ar):
    """voltas fechadas de arestas vivas que formam círculo: furo, boca ou eixo"""
    viz = {}
    for a, b in ar.tolist(): viz.setdefault(a, []).append(b); viz.setdefault(b, []).append(a)
    vis, out = set(), []
    for s in list(viz):
        if s in vis: continue
        c, p = [s], s; vis.add(s); ok = len(viz[s]) == 2
        while True:
            q = [x for x in viz[p] if x not in vis]
            if not q: break
            p = q[0]; vis.add(p); c.append(p); ok &= len(viz[p]) == 2
        if ok and len(c) >= 10:
            q = V[c]; m = q.mean(0); r = np.linalg.norm(q - m, axis=1); _, w, n = np.linalg.svd(q - m)
            if np.ptp(r) < .01 * r.mean() and w[2] < .01 * w[0]: out.append((m, float(r.mean()), n[2]))
    return out
def calcular(e, p):
    V, F = M.ler(e); V, F = M.soldar(V, F, max(1e-9, float(np.ptp(V, axis=0).max()) * 1e-5)); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; lo, hi = V.min(0), V.max(0); V = V - (lo + hi) / 2; L = hi - lo; ar, n1, n2, viva, solta = _arestas(V, F, U.num(p, "angulo_aresta", 1, 90, 25)); res = U.num(p, "resolucao", 100, 1600, 500, True); vs = e.get("vistas") or ["frente", "cima", "esquerda"]
    if not isinstance(vs, list) or any(v not in P.VISTAS for v in vs): raise ValueError("'vistas' aceita " + ", ".join(P.VISTAS))
    g = max(L.max() * .22, 1.); hx, hy, hz = L / 2; pos = {"frente": (0, 0), "cima": (0, -(hy + g + hz)), "baixo": (0, hy + g + hz), "esquerda": (hx + g + hz, 0), "direita": (-(hx + g + hz), 0), "costas": (hx + 2 * g + 2 * hz + hx, 0)}; circ = _circulos(V, ar[viva]); ent, sv, cont = [], [], {}; tx = max(L.max() * .03, .5)
    def linha(c, a, b): ent.append(("L", c, *map(float, a), *map(float, b))); sv.append((c, a, b))
    def cota(a, b, desl, eixo, val):
        # cota paralela ao eixo, afastada da peça
        a, b = np.array(a, float), np.array(b, float); d = np.zeros(2); d[1 - eixo] = desl; A, B = a + d, b + d; linha("COTA", a, A + d * .12); linha("COTA", b, B + d * .12); linha("COTA", A, B); u = (B - A) / max(np.hypot(*(B - A)), 1e-9); w = np.array([-u[1], u[0]]); s = tx * .6
        for q, z in ((A, 1), (B, -1)):
            for h in (.3, -.3): linha("COTA", q, q + u * s * z + w * s * h)
        m = (A + B) / 2 + (np.array([0, tx * .3]) if eixo == 0 else np.array([-tx * .3, 0])); ent.append(("T", "COTA", float(m[0]), float(m[1]), tx, val)); sv.append(("TXT", m, val, eixo))
    fm = lambda v: f"{v:.2f}".rstrip("0").rstrip("."); med = {}
    for v in vs:
        q = P.eixos(v, V); w, h = np.ptp(q[:, 0]), np.ptp(q[:, 1]); k = (res - 6) / max(w, h, 1e-9); W, H = int(w * k) + 7, int(h * k) + 7; tri = np.stack([(q[:, 0] + w / 2) * k + 3, (h / 2 - q[:, 1]) * k + 3, -q[:, 2] * k], 1)[F]; Z, _ = P.tinta(tri, W, H); R = np.stack([P.eixos(v, x)[:, 2] for x in (n1, n2)], 1); sil = R[:, 0] * R[:, 1] < 0; e2 = np.vstack([ar[viva | sil], solta]); a, b = q[e2[:, 0]], q[e2[:, 1]]; o = np.array(pos[v]); vis_n = esc_n = 0; feito = set()
        for A, B in zip(a, b):
            n = max(2, int(np.hypot(*(B - A)[:2]) * k / 3) + 1)
            if np.hypot(*(B - A)[:2]) * k < .5: continue
            ch = tuple(sorted([tuple(np.round(A[:2] * k).astype(int).tolist()), tuple(np.round(B[:2] * k).astype(int).tolist())])); t = np.linspace(0, 1, n + 1); m = A + (B - A) * ((t[:-1] + t[1:]) / 2)[:, None]; x, y, z = (m[:, 0] + w / 2) * k + 3, (h / 2 - m[:, 1]) * k + 3, -m[:, 2] * k; ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
            # aparece se algum ponto vizinho da imagem não tem nada na frente (a linha fica na beirada da peça)
            Zv = np.max([Z[np.clip(iy + j, 0, H - 1), np.clip(ix + i, 0, W - 1)] for i in (-2, 0, 2) for j in (-2, 0, 2)], 0); ve = z <= Zv + 2.5
            i = 0
            while i < n:
                j = i
                while j < n and ve[j] == ve[i]: j += 1
                c = "VISIVEL" if ve[i] else "OCULTA"; kk = (ch, i, j, c)
                if kk not in feito: feito.add(kk); linha(c, o + A[:2] + (B - A)[:2] * t[i], o + A[:2] + (B - A)[:2] * t[j]); vis_n += ve[i]; esc_n += not ve[i]
                i = j
        for m, r, n in circ:
            nn = P.eixos(v, n[None])[0]
            if abs(nn[2]) > .999:
                c = o + P.eixos(v, m[None])[0, :2]
                if ("c", *np.round(c, 2).tolist(), round(r, 2)) in feito: continue
                feito.add(("c", *np.round(c, 2).tolist(), round(r, 2))); s = r * 1.2; linha("EIXO", c - [s, 0], c + [s, 0]); linha("EIXO", c - [0, s], c + [0, s]); u = np.array([.7071, .7071]); f = c + u * (r + tx * 1.5); linha("COTA", c + u * r, f); ent.append(("T", "COTA", float(f[0]), float(f[1]), tx, "%%c" + fm(2 * r))); sv.append(("TXT", f, "Ø" + fm(2 * r), 0))
        cont[v] = {"linhas_visiveis": int(vis_n), "linhas_ocultas": int(esc_n)}; med[v] = [round(float(w), 3), round(float(h), 3)]
        cota(o + [-w / 2, -h / 2], o + [w / 2, -h / 2], -g * .42, 0, fm(w)); cota(o + [-w / 2, -h / 2], o + [-w / 2, h / 2], -g * .42, 1, fm(h))
    corte = None
    if e.get("corte_em") is not None:
        # corte em plano x = valor, visto de lado, com hachura
        x0 = U.num(e, "corte_em", -1e6, 1e6) - (lo[0] + hi[0]) / 2; q = np.stack([-V[:, 2], V[:, 1], V[:, 0]], 1); L2 = [np.asarray(c)[:, :2] for c in M.cortar(q, F, x0 + 1e-7 * L.max())]
        if not L2: raise ValueError("o corte não passa pela peça")
        o = np.array([-(hx + g + hz) if "direita" not in vs else -(hx + 2 * g + 3 * hz), 0]); area = 0
        for c in L2:
            area += T.area(c)
            for a, b in zip(c, np.roll(c, -1, 0)): linha("VISIVEL", o + a, o + b)
        R2 = np.array([[1, 1], [-1, 1]]) / math.sqrt(2); C = [c @ R2.T for c in L2]; A_ = np.vstack([np.c_[c, np.roll(c, -1, 0)] for c in C]); pas = max(L.max() / 45, .3)
        for y in np.arange(A_[:, 1].min() + pas / 2, A_[:, 1].max(), pas):
            m = (A_[:, 1] > y) != (A_[:, 3] > y); s = A_[m]; xs = np.sort(s[:, 0] + (y - s[:, 1]) / (s[:, 3] - s[:, 1]) * (s[:, 2] - s[:, 0]))
            for a, b in zip(xs[::2], xs[1::2]): linha("HACHURA", o + np.array([a, y]) @ R2, o + np.array([b, y]) @ R2)
        corte = {"area_mm2": round(abs(area), 3), "contornos": len(L2)}
    X = np.array([p_ for s in sv if s[0] != "TXT" for p_ in s[1:3]]); x0, y0 = X.min(0) - g * .5; x1, y1 = X.max(0) + g * .5; est = {"VISIVEL": f'stroke="#111" stroke-width="{L.max() / 180:.4f}"', "OCULTA": f'stroke="#666" stroke-width="{L.max() / 380:.4f}" stroke-dasharray="{L.max() / 60:.3f} {L.max() / 90:.3f}"', "COTA": f'stroke="#1565c0" stroke-width="{L.max() / 500:.4f}"', "EIXO": f'stroke="#c62828" stroke-width="{L.max() / 500:.4f}" stroke-dasharray="{L.max() / 25:.3f} {L.max() / 100:.3f} {L.max() / 100:.3f} {L.max() / 100:.3f}"', "HACHURA": f'stroke="#888" stroke-width="{L.max() / 600:.4f}"'}
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.3f} {-y1:.3f} {x1 - x0:.3f} {y1 - y0:.3f}"><rect x="{x0:.3f}" y="{-y1:.3f}" width="100%" height="100%" fill="#fff"/>' + "".join(f'<path fill="none" {st} d="{"".join(f"M{s[1][0]:.3f} {-s[1][1]:.3f}L{s[2][0]:.3f} {-s[2][1]:.3f}" for s in sv if s[0] == c)}"/>' for c, st in est.items()) + "".join(f'<text x="{s[1][0]:.3f}" y="{-s[1][1]:.3f}" font-family="Arial" font-size="{tx * 1.3:.3f}" fill="#1565c0" text-anchor="middle"' + (f' transform="rotate(-90 {s[1][0]:.3f} {-s[1][1]:.3f})"' if s[3] else "") + f">{s[2]}</text>" for s in sv if s[0] == "TXT") + "</svg>"
    return {"medidas_mm": [round(float(v), 3) for v in L], "vistas": cont, "medidas_por_vista": med, "furos_e_circulos": [{"centro": [round(float(x), 3) for x in m + (lo + hi) / 2], "diametro": round(2 * r, 3), "eixo": [round(abs(float(x)), 3) for x in n]} for m, r, n in circ], "corte": corte, "svg": svg, "dxf": T.dxf(ent), "diedro": "primeiro (ABNT)"}

from functools import lru_cache
import json as _json
_guardado = lru_cache(maxsize=64)(lambda e, p: calcular(_json.loads(e), _json.loads(p)))
def executar(entrada, parametros=None):
    if not isinstance(entrada, dict): return {"erro": "entrada precisa ser um objeto"}
    try: return _json.loads(_json.dumps(_guardado(_json.dumps(entrada, sort_keys=True), _json.dumps(parametros or {}, sort_keys=True))))
    except Exception as x: return {"erro": f"{type(x).__name__}: {x}"}
