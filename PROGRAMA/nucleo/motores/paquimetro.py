import re
import numpy as np
import p_util as U, p_malha as M
# medidas nominais em mm: (nome, como aparece escrito, lista de medidas aceitas: corpo, corpo com abas, corpo com eixo)
C = [
("Servo SG90", r"sg ?-?90", [(22.7, 11.8, 22.7), (32.2, 11.8, 22.7), (32.2, 11.8, 29), (22.7, 11.8, 29), (32.2, 11.8, 31), (22.7, 11.8, 31)]),
("Servo MG90S", r"mg ?-?90", [(22.8, 12.2, 22.8), (32.5, 12.2, 22.8), (32.5, 12.2, 28.5), (22.8, 12.2, 28.5), (32.5, 12.2, 32)]),
("Servo MG996R", r"mg ?-?99[56]", [(40.7, 19.7, 37), (54, 19.7, 37), (54, 19.7, 42.9), (40.7, 19.7, 42.9)]),
("Servo EM3", r"\bem3\b", [(28.5, 12, 20)]),
("Motor N20 com redução", r"\bn20\b", [(24, 12, 10), (26, 12, 10), (34, 12, 10), (36, 12, 10)]),
("Motor de passo 28BYJ-48", r"28byj", [(28, 28, 19), (42, 28, 19), (42, 31, 19), (42, 31, 28)]),
("Motor de passo NEMA 17", r"nema ?17", [(42.3, 42.3, 40), (42.3, 42.3, 34), (42.3, 42.3, 48), (42.3, 42.3, 62)]),
("Rolamento 623", r"\b623(zz|-?2rs)?\b", [(10, 10, 4)]), ("Rolamento 624", r"\b624(zz|-?2rs)?\b", [(13, 13, 5)]), ("Rolamento 625", r"\b625(zz|-?2rs)?\b", [(16, 16, 5)]), ("Rolamento 688", r"\b688(zz|-?2rs)?\b", [(16, 16, 5), (16, 16, 4)]), ("Rolamento 608", r"\b608(zz|-?2rs)?\b", [(22, 22, 7)]), ("Rolamento MR63", r"\bmr ?63", [(6, 6, 2.5), (6, 6, 2)]),
("Pilha AA", r"pilhas? aa\b", [(50.5, 14.5, 14.5)]), ("Pilha AAA", r"(pilhas?|baterias?).{0,8}\baaa\b", [(44.5, 10.5, 10.5)]), ("Bateria 18650", r"18650", [(65.2, 18.4, 18.4), (69, 18.5, 18.5)]), ("Bateria 14500", r"14500", [(50, 14.2, 14.2)]),
("Arduino Uno", r"arduino uno|\buno r3", [(68.6, 53.4, 0), (74.9, 53.4, 0)]), ("Arduino Nano", r"arduino nano", [(45, 18, 0)]), ("Arduino Mega", r"arduino mega", [(101.5, 53.3, 0)]), ("ESP32 DevKit", r"esp32.{0,4}dev|devkit", [(54.4, 27.9, 0), (51.5, 28.5, 0), (48.2, 25.5, 0)]), ("Seeed XIAO", r"\bxiao\b", [(21, 17.8, 0), (22.5, 17.8, 0)]), ("Raspberry Pi Zero", r"pi zero", [(65, 30, 0)]), ("Raspberry Pi 4", r"raspberry pi ?[34]", [(85, 56, 0)]), ("Feather", r"\bfeather\b", [(51, 23, 0)]),
("Tela OLED 0,96 pol.", r"oled.{0,12}0[,.]96|0[,.]96.{0,12}oled", [(27.5, 27.8, 0)]), ("Sensor HC-SR04", r"hc-?sr04", [(45, 20, 0)]),
]
PAR = {1.6: 3, 1.7: 3, 2: 3.8, 2.5: 4.5, 3: 5.5, 4: 7, 5: 8.5, 6: 10}   # rosca: maior cabeça comum
def _mede(q):
    if q.get("medidas_mm") is not None: m = np.array(U.vetor(q["medidas_mm"], "medidas_mm", 3), float)
    else: v, _ = M.ler(q) if "vertices" in q or "stl_base64" in q else M.ler(q.get("malha") or {}); m = np.ptp(np.asarray(v, float), axis=0)
    if (m < 0).any() or not m.any(): raise ValueError("medida precisa ser positiva")
    return np.sort(m)[::-1]
def _erro(m, r):
    r = np.sort(np.array(r, float))[::-1]; k = r > 0; d = m - r; d[~k] = 0; return d   # 0 = placa, espessura livre
def calcular(e, p):
    pec = U.lista(e, "pecas", 1, 2000); tol = U.num(p, "tolerancia_mm", .05, 20, 1.5); pct = U.num(p, "tolerancia_pct", 0, 50, 4.); out = []
    for i, q in enumerate(pec):
        if not isinstance(q, dict): raise ValueError("cada peça precisa ser um objeto")
        n = str(q.get("nome") or f"peça {i + 1}"); m = _mede(q); arr = lambda v: [round(float(x), 2) for x in v]
        f = re.search(r"\bm ?(\d(?:[.,]\d)?) ?[x×] ?(\d+(?:[.,]\d+)?)", n, re.I); achou = None if re.match(r"\s*(\d+ |c[âa]mera|antena|suporte|fio|cabo|tampa|base )", n, re.I) else next((c for c in C if re.search(c[1], n, re.I)), None); r = dict(nome=n, medidas_mm=arr(m))
        if f and re.search("paraf|pino|haste", n, re.I):
            d, L = (float(x.replace(",", ".")) for x in f.groups()); cab = PAR.get(d, d * 1.9); alt = m[0] - L; ok = -tol <= alt <= d * 1.2 + tol and d - .3 <= m[2] and m[1] <= cab + tol; r.update(tipo=f"parafuso M{d:g} × {L:g}", situacao="igual à peça real" if ok else "medida errada", desvio_mm=arr([max(alt - d * 1.2, 0) if alt > 0 else alt, 0, max(m[1] - cab, 0) or min(m[2] - d, 0)]), certo=bool(ok), por="nome")
        elif achou:
            d = min((_erro(m, x) for x in achou[2]), key=lambda v: float(np.abs(v).max())); ok = bool((np.abs(d) <= np.maximum(tol, m * pct / 100)).all()); r.update(tipo=achou[0], situacao="igual à peça real" if ok else "medida errada", desvio_mm=arr(d), real_mm=arr(np.maximum(m - d, 0)), certo=ok, por="nome")
        else:
            c = sorted(((float(np.abs(_erro(m, x)).max()), c[0], _erro(m, x)) for c in C for x in c[2] if x[2] > 0), key=lambda t: t[0])[0]; perto = c[0] <= max(.6 * tol, .02 * m[0]); r.update(tipo=c[1] if perto else None, situacao="parecida com uma peça real" if perto else "sem peça real para comparar", desvio_mm=arr(c[2]) if perto else None, certo=None, por="medida" if perto else None)
        out.append(r)
    ruins = [r for r in out if r["certo"] is False]; com = [r for r in out if r["certo"] is not None]
    return dict(aprovado=not ruins, pecas=out, comparadas=len(com), erradas=len(ruins), resumo=("Nenhuma peça comprada reconhecida pelo nome." if not com else f"{len(com) - len(ruins)} de {len(com)} peças compradas têm a medida real.") + (" Conferir: " + ", ".join(r["nome"] for r in ruins[:6]) + "." if ruins else ""))
