# -*- coding: utf-8 -*-
"""Divide as peças ocas dos robôs em METADES de montar, com encaixe de verdade. Claude, 18/11/2026 (infraestrutura).

Para cada peça imprimível e oca (fichas\\*.json) sai, em SAIDA\\STL_metades\\<robo>\\:
  <peca>__A.stl  e  <peca>__B.stl   (A: face do corte na mesa; B: cúpula na mesa e o lábio para cima; o eixo de corte vira o Z)
  <peca>__metades.json              (plano do corte, parafusos, folga, medidas, testes)
Encaixes (tudo medido em mm, tudo no próprio campo de distância do SCAN3D, sem malha emendada):
  - ressalto-e-ranhura (lábio) na metade da espessura da parede, com folga de 0,25 mm de cada lado;
  - até 4 torres de parafuso (autorroscante M2,5: furo-guia de 2,0 mm na metade A, furo passante de 3,0 mm na B),
    espalhadas pelo contorno do corte (ponto mais distante de cada anterior), coladas por dentro na parede.
Peças maciças ou pequenas (menor lado < 16 mm) ficam inteiras e o motivo vai no .json.
Uso: python dividir_pecas.py <robo|todos> [--res 176] [--so peca1,peca2] [--saida PASTA]
"""
import argparse
import importlib.util
import json
import math
import os
import sys
import time

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PROGRAMA = os.path.dirname(AQUI)
MOD = r"E:/PROJETOS NERAEL/34 - SCAN3D – visão, rastreio e modelagem 3D/PROGRAMA/scan3d/modelagem.py"
_spec = importlib.util.spec_from_file_location("scan3d_modelagem_div", MOD)
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)

FOLGA = 0.25          # mm de cada lado entre lábio e ranhura
TAM_MIN = 16.0        # menor lado (mm) abaixo do qual não divide
LABIO_ALT = 2.4       # mm de altura do lábio
TORRE_R = 3.2         # raio da torre do parafuso
TORRE_ALT = 6.0
FURO_GUIA_R = 1.0     # A: furo-guia (M2,5 autorroscante)
FURO_PASSA_R = 1.5    # B: furo passante
MAX_PARAFUSOS = 4


def campo_solido(passos, res):
    """Campo de distância da peça SEM o oco (igual ao construir() do SCAN3D, mas devolvendo a grade)."""
    p2 = [p for p in passos if "oco" not in p]
    mn, mx = M._caixa_receita(p2)
    g = M.Grade(mn, mx, res=res)
    P = g.pontos()
    campo = None
    for p in p2:
        if p.get("espelhar") == "x":
            if campo is not None:
                campo = M.espelhar_x(campo)
            continue
        d = M._forma(P, p)
        op = p.get("op", "juntar")
        if campo is None:
            campo = d if op in ("juntar", "juntar_suave") else None
            continue
        if op == "cortar":
            campo = M.cortar(campo, d)
        elif op == "intersecao":
            campo = M.intersecao(campo, d)
        elif op == "juntar_suave":
            campo = M.juntar(campo, d, float(p.get("suave", 2.0)))
        else:
            campo = M.juntar(campo, d)
    if campo is None:
        raise ValueError("nenhuma forma")
    return campo.astype(np.float32), g, P


def escolher_eixo(ext):
    """Corta pelo meio de frente/trás (Z) quando a peça tem fundo; senão esquerda/direita (X)."""
    return 2 if ext[2] >= 20.0 else 0


def dividir(passos, oco, res=176, nome="peca"):
    """Devolve (malha_A, malha_B, info) ou (None, None, info) se ficar inteira."""
    info = {"nome": nome, "oco_mm": oco}
    mn, mx = M._caixa_receita([p for p in passos if "oco" not in p])
    ext = np.asarray(mx) - np.asarray(mn)
    info["tamanho_mm"] = [round(float(x), 1) for x in ext]
    if not oco or float(oco) <= 0:
        info["inteira"] = "peça maciça (sem oco na ficha): nada para encaixar"
        return None, None, info
    if float(ext.min()) < TAM_MIN:
        info["inteira"] = f"menor lado {ext.min():.1f} mm < {TAM_MIN:.0f} mm"
        return None, None, info
    t = float(oco)
    if t < 1.2:
        info["inteira"] = f"parede de {t} mm fina demais para lábio"
        return None, None, info
    solido, g, P = campo_solido(passos, res)
    # corte no meio da caixa REAL da peça (a grade tem folga)
    dentro = solido < 0
    if not dentro.any():
        info["inteira"] = "sólido vazio"
        return None, None, info
    ext_r = [float(P[e][dentro].max() - P[e][dentro].min()) for e in (0, 1, 2)]
    eixo = escolher_eixo(ext_r)
    W = P[eixo]
    wd = W[dentro]
    zc = float((wd.min() + wd.max()) / 2.0)                 # meio da peça REAL (a caixa da receita é folgada em peças giradas)
    ext_real = [float(P[e][dentro].max() - P[e][dentro].min()) for e in (0, 1, 2)]
    info["tamanho_real_mm"] = [round(x, 1) for x in ext_real]
    if min(ext_real) < TAM_MIN:
        info["inteira"] = f"menor lado real {min(ext_real):.1f} mm < {TAM_MIN:.0f} mm"
        return None, None, info
    parede = M.casca(solido, t)
    meio_A = (zc - W).astype(np.float32)        # negativo onde W >= zc  (lado +)
    meio_B = (W - zc).astype(np.float32)        # negativo onde W <= zc  (lado -)
    # lábio: faixa interna da parede (de -t a -t/2), altura LABIO_ALT
    # interna = dentro da parede (d entre -t e 0) E no lado de dentro (d < -t/2)
    dentro_parede = parede
    lado_dentro = (solido + t / 2.0).astype(np.float32)             # negativo quando d < -t/2
    labio_base = M.intersecao(dentro_parede, lado_dentro)
    # ranhura = lábio inflado pela folga (parede de A recebe o corte)
    lado_dentro_f = (solido + t / 2.0 - FOLGA).astype(np.float32)
    ranhura_base = np.maximum(M.casca(solido, t + FOLGA), lado_dentro_f)
    alt_B = (np.maximum(zc - W, W - (zc + LABIO_ALT))).astype(np.float32)           # laje do lábio (para o lado + do corte)
    alt_A = (np.maximum(zc - W, W - (zc + LABIO_ALT + FOLGA))).astype(np.float32)
    labio = M.intersecao(labio_base, alt_B)
    ranhura = M.intersecao(ranhura_base, alt_A)
    # parafusos: fatia do corte
    ia = int(round((zc - (g.minimo[eixo])) / g.passo))
    ia = max(0, min(g.forma[eixo] - 1, ia))
    sl = [slice(None)] * 3
    sl[eixo] = ia
    d_sl = solido[tuple(sl)]
    eixos_uv = [e for e in (0, 1, 2) if e != eixo]
    U = P[eixos_uv[0]][tuple(sl)]
    V = P[eixos_uv[1]][tuple(sl)]
    # centro da torre: 1,8 mm para dentro da face interna da parede
    alvo = -t - 1.8
    cand = np.argwhere((d_sl <= alvo + 0.35) & (d_sl >= alvo - 0.35))
    furos = []
    if len(cand):
        pts = np.stack([U[tuple(cand.T)], V[tuple(cand.T)]], axis=1)
        # primeiro ponto: o de menor U+V; depois sempre o mais distante dos já escolhidos
        idx = [int(np.argmin(pts[:, 0] + pts[:, 1]))]
        while len(idx) < MAX_PARAFUSOS:
            dist = np.min(np.linalg.norm(pts[:, None, :] - pts[idx][None, :, :], axis=2), axis=1)
            j = int(np.argmax(dist))
            if dist[j] < 3 * TORRE_R:
                break
            idx.append(j)
        furos = [(float(pts[i, 0]), float(pts[i, 1])) for i in idx]
    info["parafusos"] = len(furos)
    info["eixo_corte"] = "XYZ"[eixo]
    info["plano_corte_mm"] = round(zc, 2)
    info["lábio"] = {"altura_mm": LABIO_ALT, "folga_mm": FOLGA}
    # torres
    torre_A = np.full_like(solido, 1e3)
    torre_B = np.full_like(solido, 1e3)
    furo_A = np.full_like(solido, 1e3)
    furo_B = np.full_like(solido, 1e3)
    for (u, v) in furos:
        torre_A = M.juntar(torre_A, _cilindro_eixo(P, eixo, u, v, zc, zc + TORRE_ALT, TORRE_R))
        torre_B = M.juntar(torre_B, _cilindro_eixo(P, eixo, u, v, zc - TORRE_ALT, zc, TORRE_R))
        furo_A = M.juntar(furo_A, _cilindro_eixo(P, eixo, u, v, zc - 0.1, zc + TORRE_ALT - 0.8, FURO_GUIA_R))
        furo_B = M.juntar(furo_B, _cilindro_eixo(P, eixo, u, v, zc - TORRE_ALT - 0.1, zc + 0.1, FURO_PASSA_R))
    # montar A (lado +): parede ∩ meio_A, + torres (dentro do sólido), - ranhura, - furos
    A = M.intersecao(parede, meio_A)
    A = M.juntar(A, M.intersecao(M.intersecao(torre_A, solido), meio_A) if len(furos) else A)
    A = M.cortar(A, ranhura)
    A = M.cortar(A, furo_A)
    # B (lado -): parede ∩ meio_B + torres + lábio - furos
    B = M.intersecao(parede, meio_B)
    B = M.juntar(B, M.intersecao(M.intersecao(torre_B, solido), meio_B) if len(furos) else B)
    B = M.juntar(B, labio)
    B = M.cortar(B, furo_B)
    mA = _malha(g, A, nome + "_A")
    mB = _malha(g, B, nome + "_B")
    if len(mA.f) == 0 or len(mB.f) == 0:
        info["inteira"] = "divisão deu metade vazia"
        return None, None, info
    # posição de impressão: face do corte na mesa (Z=0), crescendo para cima
    mA = _orientar(mA, eixo)
    mB = _orientar(mB, eixo)
    info["A"] = mA.resumo()
    info["B"] = mB.resumo()
    # prova de encaixe: lábio de B não pode invadir material de A (e deve ficar dentro da ranhura)
    invasao = float(((labio < 0) & (A < 0)).sum()) * g.passo ** 3
    sobra = float(((labio < 0) & ~(ranhura < 0)).sum()) * g.passo ** 3
    info["teste_encaixe"] = {"invasao_mm3": round(invasao, 3), "labio_fora_da_ranhura_mm3": round(sobra, 3)}
    return mA, mB, info


def _cilindro_eixo(P, eixo, u, v, w0, w1, raio):
    eix = [e for e in (0, 1, 2) if e != eixo]
    du = P[eix[0]] - u
    dv = P[eix[1]] - v
    W = P[eixo]
    d_rad = np.sqrt(du * du + dv * dv) - raio
    return np.maximum(d_rad, np.maximum(w0 - W, W - w1)).astype(np.float32)


def _malha(g, campo, nome):
    g2 = g.copia_vazia()
    g2.valores = campo.astype(np.float32)
    return M.malha_de_grade(g2, suavizar=3, nome=nome)


def _orientar(m, eixo):
    """O eixo de corte vira o "para cima" (Z) da impressora por rotação própria (sem espelhar).
    A (lado +): a face do corte fica na mesa. B (lado -): a face do corte (com o lábio) fica para cima, cúpula na mesa."""
    v = m.v.astype(np.float64)
    if eixo == 2:
        novo = v
    elif eixo == 0:
        novo = np.stack([v[:, 1], v[:, 2], v[:, 0]], axis=1)     # permutação cíclica = rotação própria
    else:
        novo = np.stack([v[:, 2], v[:, 0], v[:, 1]], axis=1)
    m2 = M.Malha(novo.astype(np.float32), m.f.copy(), nome=m.nome)
    if m2.volume() < 0:
        m2.f = m2.f[:, ::-1].copy()
    mn = m2.v.min(0)
    m2.v = (m2.v - mn).astype(np.float32)
    return m2


def processar_robo(ficha_json, saida, res, so=None):
    d = json.load(open(ficha_json, encoding="utf-8"))
    robo = d["robo"]
    pasta = os.path.join(saida, robo)
    os.makedirs(pasta, exist_ok=True)
    relatorio = []
    for pc in d["pecas"]:
        nome = pc["nome"]
        imp = pc.get("imprimir")
        if so and nome not in so:
            continue
        if imp is False:
            continue
        oco = imp.get("oco") if isinstance(imp, dict) else None
        t0 = time.time()
        mA = mB = None
        info = {}
        # às vezes a grade de uma resolução deixa um "beliscão" (aresta usada por 4 triângulos): tenta resoluções vizinhas até as 2 metades fecharem
        for extra in (0, 8, 16, 24):
            try:
                mA, mB, info = dividir(pc["passos"], oco, res=min(256, res + extra), nome=f"{robo}_{nome}")
            except Exception as e:  # uma peça ruim não derruba as outras
                info = {"nome": nome, "erro": f"{type(e).__name__}: {e}"}
                mA = mB = None
                break
            if mA is None or (info["A"]["fechada"] and info["B"]["fechada"]):
                break
        if mA is not None:
            info["resolucao_usada"] = min(256, res + extra)
            info["tentativas_de_fechar"] = extra // 8 + 1
        info["robo"] = robo
        if mA is not None:
            info["arquivos"] = {
                "A": mA.salvar_stl(os.path.join(pasta, f"{nome}__A.stl")),
                "B": mB.salvar_stl(os.path.join(pasta, f"{nome}__B.stl"))}
        info["s"] = round(time.time() - t0, 1)
        json.dump(info, open(os.path.join(pasta, f"{nome}__metades.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        relatorio.append(info)
        txt = "INTEIRA (" + info["inteira"] + ")" if "inteira" in info else ("ERRO " + info["erro"] if "erro" in info else
              f"A/B ok, {info['parafusos']} parafusos, encaixe {info['teste_encaixe']}")
        print(f"{robo}/{nome}: {txt} [{info['s']} s]", flush=True)
    json.dump(relatorio, open(os.path.join(pasta, "_resumo_metades.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return relatorio


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("robo")
    ap.add_argument("--res", type=int, default=176)
    ap.add_argument("--so", default="")
    ap.add_argument("--saida", default=os.path.join(PROGRAMA, "SAIDA", "STL_metades"))
    a = ap.parse_args()
    fichas = os.path.join(AQUI, "fichas")
    nomes = sorted(f[:-5] for f in os.listdir(fichas) if f.endswith(".json"))
    alvo = nomes if a.robo == "todos" else [a.robo]
    for n in alvo:
        processar_robo(os.path.join(fichas, n + ".json"), a.saida, a.res, [s for s in a.so.split(",") if s] or None)
    if a.robo == "todos" and not a.so:
        with open(os.path.join(a.saida, "FIM.txt"), "w", encoding="utf-8") as fh:
            fh.write(time.strftime("%d/%m/%Y %H:%M:%S") + " — metades de todos os robôs geradas" + chr(10))
