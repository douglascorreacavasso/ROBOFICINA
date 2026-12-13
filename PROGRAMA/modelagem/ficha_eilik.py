# -*- coding: utf-8 -*-
"""Ficha de design do Eilik (Energize Lab) e do Eilik DQ (Desert Quester) — peça por peça, em mm. Claude, 17/11/2026.

Medidas: ficha Energize Lab (108 × 105 × 133 mm, 230 g) + foto do doug (Eilik branco de frente, medido em pixels:
cabeça 58 × 53, corpo 56 × 61, base Ø109) + foto dos dois Eiliks rindo + foto do Eilik DQ laranja.
Correções do doug (17/11): corpo em forma de ovo diferente do que eu tinha feito; rosto (viseira) grande e oval;
braços = 2 bracinhos CURVOS presos no corpo que só giram na base (sobem e descem); DQ com parafusadeira numa mão e
espátula na outra. Origem: base em y=0, frente = +Z.
"""
import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scan3d_ponte import gerar

AQUI = os.path.dirname(os.path.abspath(__file__))
PX = 10.0
BASE_R, BASE_A = 54.5, 7.0
CORPO_Y0, CORPO_A = BASE_A, 61.0
CAB_C = (0.0, CORPO_Y0 + CORPO_A + 24.0, 1.0)
CAB_R, CAB_ESC = 29.4, (1.0, 0.9, 0.94)
OMBRO_Y = CORPO_Y0 + 50.0
OMBRO_X = 25.5


def png(nome, desenhar, w_mm, h_mm):
    pasta = os.path.join(AQUI, "mascaras"); os.makedirs(pasta, exist_ok=True)
    im = Image.new("L", (int(w_mm * PX), int(h_mm * PX)), 255)
    desenhar(ImageDraw.Draw(im), w_mm, h_mm)
    c = os.path.join(pasta, nome + ".png"); im.save(c)
    return c


def esf(c, r, esc=(1, 1, 1), op=None):
    d = {"forma": "esfera", "centro": list(c), "raio": r, "escala": list(esc)}
    if op: d["op"] = op
    return d


def cil(c, r, a, rot=None, op=None, rc=0.0):
    d = {"forma": "cilindro", "centro": list(c), "raio": r, "altura": a, "raio_canto": rc}
    if rot: d["rot"] = list(rot)
    if op: d["op"] = op
    return d


def caixa(c, t, r=0.0, op=None, rot=None):
    d = {"forma": "caixa", "centro": list(c), "tamanho": list(t), "raio_canto": r}
    if op: d["op"] = op
    if rot: d["rot"] = list(rot)
    return d


PERFIL_OVO = [[0.0, 0.0], [16.0, 0.4], [22.5, 2.8], [26.6, 8.5], [28.2, 17.0], [28.0, 25.0], [26.4, 35.0], [23.2, 44.0], [18.6, 51.5], [12.5, 57.5], [6.0, 60.4], [0.0, 61.0]]


def corpo_ovo(delta=0.0, y0=CORPO_Y0):
    perfil = [[max(0.0, r + delta if r > 0 else 0.0), y + y0 - (delta if y < 1 else -delta if y > 60 else 0)] for r, y in PERFIL_OVO]
    return {"forma": "torno", "perfil": perfil, "centro": [0, 0, 0]}


def bracinho_png(nome, largura, comprimento, curva):
    """bracinho curvo (crescente) visto de frente, ombro em cima; devolve (png, largura_mm_img)."""
    W, H = largura + curva + 8, comprimento + 8
    def d(dr, w, h):
        pts_fora, pts_dentro = [], []
        for i in range(41):
            t = i / 40.0
            y = 4 + t * comprimento
            arco = curva * math.sin(t * math.pi * 0.9)          # barriga do bracinho
            larg = largura * (0.55 + 0.45 * math.sin(min(1, t * 1.15) * math.pi * 0.75))
            x = 4 + arco
            pts_fora.append(((x + larg) * PX, y * PX)); pts_dentro.append((x * PX, y * PX))
        dr.polygon(pts_fora + pts_dentro[::-1], fill=0)
    return png(nome, d, W, H), W, H


def pecas(variante="branco"):
    dq = variante == "dq"
    P = {}
    P["base"] = {"oco": 1.6, "passos": [cil((0, BASE_A / 2, 0), BASE_R, BASE_A, rc=2.6),
                                       cil((0, BASE_A, 0), 30.0, 1.2, op="cortar")]}            # encaixe raso do corpo
    P["corpo"] = {"oco": 1.6, "passos": [corpo_ovo()]}
    # 30/11 (doug reprovou os itens 5 e 7): na foto a gola/babador verde-água é uma PINTURA CHAPADA no corpo (gola em volta do pescoço e uma gota
    # escorrendo pelo peito, do lado esquerdo de quem olha), sem relevo; eu tinha posto uma gola alta e um pingente no peito que não existem.
    # Agora é uma película de 1 mm colada na pele do ovo, só na região da pintura (região = soma de formas; depois intersecao com a pele).
    if dq:   # DQ: alças marrons chatas sobre os ombros e o peito
        regiao = [{"forma": "capsula", "a": [-9, CORPO_Y0 + 58.5, 18], "b": [-23, CORPO_Y0 + 47, 11], "raio": 4.2},
                  {"forma": "capsula", "a": [9, CORPO_Y0 + 58.5, 18], "b": [23, CORPO_Y0 + 47, 11], "raio": 4.2, "op": "juntar"},
                  {"forma": "capsula", "a": [-9, CORPO_Y0 + 56, 22], "b": [-12, CORPO_Y0 + 38, 25.5], "raio": 3.2, "op": "juntar"}]
    else:    # branco: colar chapado em volta do pescoço + gota no lado esquerdo do peito
        regiao = [caixa((0, CORPO_Y0 + 52.5, 0), (80, 11, 80)),         # colar só até a base da cabeça (o topo do ovo fica escondido)
                  {"forma": "capsula", "a": [-12, CORPO_Y0 + 51, 22], "b": [-17, CORPO_Y0 + 34, 23.5], "raio": 6.0, "op": "juntar_suave", "suave": 3.0},
                  {**esf((-17.5, CORPO_Y0 + 32.5, 23.0), 7.4, (1, 1, 0.8)), "op": "juntar_suave", "suave": 2.5}]
    P["gola"] = {"imprimir": False, "passos": regiao + [{**corpo_ovo(1.0), "op": "intersecao"}, {**corpo_ovo(0.0), "op": "cortar"}]}
    # cabeça (capacete redondo), viseira oval grande, topete, orelhas
    P["cabeca"] = {"oco": 1.6, "passos": [esf(CAB_C, CAB_R, CAB_ESC),
                                         cil((0, CAB_C[1] - 26.5, 0), 9.0, 6, op="cortar")]}     # pescoço
    elipse = png("eilik_viseira", lambda dr, w, h: dr.ellipse([3 * PX, 3 * PX, (w - 3) * PX, (h - 3) * PX], fill=0), 50.0, 39.0)
    P["viseira"] = {"imprimir": False, "passos": [
        esf(CAB_C, CAB_R + 0.6, CAB_ESC),
        {"forma": "extrudar", "png": elipse, "largura": 50.0, "profundidade": 40.0, "centro": [0, CAB_C[1] - 2.0, CAB_C[2] + 22.0], "plano": "frente", "op": "intersecao"},
        {**esf(CAB_C, CAB_R - 1.2, CAB_ESC), "op": "cortar"}]}
    topete = png("eilik_topete", lambda dr, w, h: dr.rounded_rectangle([2 * PX, 2 * PX, (w - 2) * PX, (h - 2) * PX], radius=6 * PX, fill=0), 26.0, 18.0)
    P["topete"] = {"passos": [
        esf(CAB_C, CAB_R + 1.0, CAB_ESC),
        {"forma": "extrudar", "png": topete, "largura": 26.0, "profundidade": 40.0, "centro": [0, CAB_C[1] + 22, CAB_C[2] - 1.0], "plano": "topo", "op": "intersecao"},
        {**esf(CAB_C, CAB_R - 1.0, CAB_ESC), "op": "cortar"}]}
    for lado, L in ((-1, "e"), (1, "d")):
        x = lado * (CAB_R - 1.5)
        P[f"orelha_{L}"] = {"passos": [cil((x, CAB_C[1] + 1, CAB_C[2] - 2), 9.6, 5.0, rot=(0, 0, 90), rc=1.8),
                                      cil((x + lado * 2.4, CAB_C[1] + 1, CAB_C[2] - 2), 6.4, 1.2, rot=(0, 0, 90), op="cortar")]}
        P[f"orelha_miolo_{L}"] = {"passos": [cil((x + lado * 2.0, CAB_C[1] + 1, CAB_C[2] - 2), 6.2, 0.8, rot=(0, 0, 90), rc=0.3)]}
    # bracinhos curvos: giram só na base (ombro). Desenho visto de frente -> inflado (almofadado)
    for lado, L in ((-1, "e"), (1, "d")):
        if dq:
            continue
        passos = []
        n = 9
        for i in range(n):
            t = i / (n - 1)
            x = lado * (19.5 + 10.5 * math.sin(t * math.pi * 0.72))
            y = OMBRO_Y + 4.0 - 34.0 * t
            z = 5.0 + 3.0 * t
            r = 3.4 + 3.4 * math.sin(min(1.0, t * 1.25) * math.pi * 0.62)
            e = esf((x, y, z), r, (1.0, 1.0, 0.72))
            if i:
                e = {**e, "op": "juntar_suave", "suave": 3.2}
            passos.append(e)
        P[f"braco_{L}"] = {"passos": passos}
        dentro = []
        for i in range(2, n):
            t = i / (n - 1)
            x = lado * (18.7 + 10.5 * math.sin(t * math.pi * 0.72))
            y = OMBRO_Y + 4.0 - 34.0 * t
            r = 2.6 + 3.0 * math.sin(min(1.0, t * 1.25) * math.pi * 0.62)
            e = esf((x, y, 5.0 + 3.0 * t), r, (1.0, 1.0, 0.8))
            if i > 2:
                e = {**e, "op": "juntar_suave", "suave": 2.8}
            dentro.append(e)
        P[f"braco_lado_verde_{L}"] = {"passos": dentro + [{**caixa((lado * (OMBRO_X + 30), OMBRO_Y - 20, 5), (50, 80, 40)), "op": "cortar"}]}
    if dq:
        laranja = None
        for lado, L in ((-1, "e"), (1, "d")):
            # como na foto: ombro na lateral, braço desce um pouco e o antebraço vem para a FRENTE segurando a ferramenta
            x0 = lado * 27.0
            yo = OMBRO_Y + 2
            passos = [cil((x0, yo, 2), 6.5, 12.0, rot=(0, 0, 90), rc=1.8),                    # junta do ombro
                      caixa((lado * 30.0, yo - 9, 5), (11, 16, 11), 3.0, rot=(-20, 0, 0)),     # braço
                      cil((lado * 30.0, yo - 17, 8), 5.0, 12.0, rot=(0, 0, 90), rc=1.4)]      # cotovelo
            if lado < 0:   # parafusadeira GRANDE (como na foto: longa e grossa, apontando para a frente e para cima)
                passos += [caixa((lado * 30.0, yo - 15, 22), (17, 17, 32), 4.0, rot=(12, 0, 0)),    # corpo da ferramenta
                           cil((lado * 30.0, yo - 12, 40), 6.5, 9, rot=(102, 0, 0), rc=1.6),        # mandril
                           cil((lado * 30.0, yo - 10.5, 48), 2.2, 10, rot=(102, 0, 0)),             # broca
                           caixa((lado * 30.0, yo - 27, 17), (10, 16, 10), 2.4)]                    # cabo
            else:          # espátula (garra) apontando para a frente e para baixo
                passos += [caixa((lado * 30.0, yo - 22, 16), (12, 11, 18), 3.0, rot=(-25, 0, 0)),
                           caixa((lado * 31.0, yo - 30, 28), (15, 2.4, 14), 1.0, rot=(-30, 0, 0)),
                           caixa((lado * 31.0, yo - 25, 27), (15, 2.4, 10), 1.0, rot=(-5, 0, 0))]
            P[f"braco_mecanico_{L}"] = {"passos": passos}
        P["botao_vermelho"] = {"passos": [cil((-13, CORPO_Y0 + 44, 23.5), 3.2, 3.0, rot=(70, 0, -20), rc=1.0)]}
        P["arranhao"] = {"imprimir": False, "passos": [
            {"forma": "capsula", "a": [-10, CORPO_Y0 + 22, 26.4], "b": [8, CORPO_Y0 + 14, 26.6], "raio": 0.9}]}
    return P


CORES = {"branco": {"base": "#f2f3f4", "corpo": "#f4f5f6", "gola": "#73d6c6", "cabeca": "#f4f5f6", "viseira": "#07090c",
                    "topete": "#73d6c6", "orelha": "#c9ced3", "orelha_miolo": "#f4f5f6", "braco": "#f4f5f6", "braco_lado_verde": "#73d6c6"},
         "dq": {"base": "#3b2a20", "corpo": "#f0a020", "gola": "#5a3a26", "cabeca": "#f0a020", "viseira": "#07090c", "topete": "#5a3a26",
                "orelha": "#e09018", "orelha_miolo": "#5a3a26", "braco_mecanico": "#f0a020", "botao_vermelho": "#d02020", "arranhao": "#4a2a16"}}
Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/"
VISTAS = {"branco": [{"nome": "foto_doug_frente", "imagem": Q + "fotos_doug/eilik_branco.png", "yaw": 0, "pitch": 5, "buscar_angulo": 15},
                     {"nome": "v05_34", "imagem": Q + "quadros/v05_top5_pets/q_0161.jpg", "yaw": 15, "pitch": 5, "buscar_angulo": 20, "caixa": [90, 70, 250, 285]}],
          "dq": [{"nome": "foto_doug_dq", "imagem": Q + "fotos_doug/eilik_dq_laranja.png", "yaw": -20, "pitch": 10, "buscar_angulo": 25}]}


def ficha_json(variante="branco"):
    import json
    lista = []
    for nome, f in pecas(variante).items():
        chave = next((k for k in sorted(CORES[variante], key=len, reverse=True) if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": "casca", "cor": CORES[variante].get(chave, "#888888"), "passos": f["passos"], "imprimir": imp,
                      "res": 150 if nome in ("corpo", "cabeca", "gola") else 112})
    d = {"robo": "eilik_" + variante, "nome": "Eilik " + variante, "pecas": lista, "vistas": VISTAS[variante]}
    c = os.path.join(AQUI, "fichas", f"eilik_{variante}.json"); os.makedirs(os.path.dirname(c), exist_ok=True)
    json.dump(d, open(c, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return c


if __name__ == "__main__":
    print(ficha_json("branco")); print(ficha_json("dq"))
