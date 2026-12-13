# -*- coding: utf-8 -*-
"""Ficha de design da Loona (KEYi Tech) — peça por peça, em mm, na pose SENTADA (em pé, como nas fotos 9 e 10). Claude, 17/11/2026.

Correção do doug (17/11): não é carrinho de 4 rodas. Pelos quadros (v05 q_0069, q_0073, q_0097; v10): cabeça em capacete
com rosto preto oval, orelhas compridas que GIRAM na base, tronco curto, rodas grandes na ponta dos "braços" da frente e
rodas menores nas pernas de trás; para andar ela deita para a frente (4 rodas no chão); para carregar senta na base.
Sensor na frente do peito (ToF/som) e sensores nas laterais perto das rodas. Medida da ficha: 21 × 17,2 × 17,2 cm deitada.
"""
import json
import math
import os
from PIL import Image, ImageDraw
from ficha_emo import caixa, cil


def esf(c, r, esc=(1, 1, 1), op=None):
    d = {"forma": "esfera", "centro": list(c), "raio": r, "escala": list(esc)}
    if op: d["op"] = op
    return d

AQUI = os.path.dirname(os.path.abspath(__file__))
PX = 10.0
CAB_C, CAB_R, CAB_E = (0.0, 128.0, 4.0), 45.0, (1.0, 0.86, 0.92)
TRONCO_C = (0.0, 74.0, -6.0)


def png(nome, desenhar, w, h):
    pasta = os.path.join(AQUI, "mascaras"); os.makedirs(pasta, exist_ok=True)
    im = Image.new("L", (int(w * PX), int(h * PX)), 255); desenhar(ImageDraw.Draw(im), w, h)
    c = os.path.join(pasta, nome + ".png"); im.save(c); return c


def cadeia(pontos, raios, esc=(1, 1, 1), suave=4.0):
    passos = []
    for i, (p, r) in enumerate(zip(pontos, raios)):
        e = esf(p, r, esc)
        if i: e = {**e, "op": "juntar_suave", "suave": suave}
        passos.append(e)
    return passos


def pecas():
    P = {}
    P["cabeca"] = {"oco": 2.0, "passos": [caixa(CAB_C, (92, 80, 84), 34),
                                         {**caixa((0, CAB_C[1] - 46, CAB_C[2]), (60, 20, 60), 8), "op": "cortar"}]}
    oval = png("loona_rosto", lambda d, w, h: d.ellipse([2 * PX, 2 * PX, (w - 2) * PX, (h - 2) * PX], fill=0), 74.0, 62.0)
    P["rosto_vidro"] = {"imprimir": False, "passos": [caixa(CAB_C, (93.6, 81.6, 85.6), 34.8),
        {"forma": "extrudar", "png": oval, "largura": 74.0, "profundidade": 60.0, "centro": [0, CAB_C[1] + 1, CAB_C[2] + 30], "plano": "frente", "op": "intersecao"},
        {**caixa(CAB_C, (89, 77, 81), 32.5), "op": "cortar"}]}
    for lado, L in ((-1, "e"), (1, "d")):
        base = (lado * 30.0, CAB_C[1] + 35.0, CAB_C[2] - 8.0)
        P[f"orelha_{L}"] = {"passos": cadeia([base, (lado * 33, base[1] + 8, base[2] - 2), (lado * 37, base[1] + 16, base[2] - 3), (lado * 40, base[1] + 23, base[2] - 4)],
                                              [9.5, 10.5, 8.6, 4.8], (1.0, 1.0, 0.42), 5.0)}   # 01/12: folha curta e larga como na foto (era fina e comprida)
        P[f"orelha_base_{L}"] = {"passos": [cil(base, 7.0, 6.0, rc=1.5)]}          # eixo que gira
    P["tronco"] = {"oco": 2.0, "passos": [
        caixa(TRONCO_C, (64, 58, 60), 22),
        {**esf((0, 96, -2), 30, (1.0, 0.6, 0.9)), "op": "juntar_suave", "suave": 8.0}]}    # pescoço que some na cabeça
    P["sensor_frente"] = {"imprimir": False, "passos": [esf((0, 80, 23.0), 7.0, (1.3, 0.8, 0.45))]}
    for lado, L in ((-1, "e"), (1, "d")):
        P[f"sensor_lado_{L}"] = {"imprimir": False, "passos": [cil((lado * 31.5, 64, -6), 4.0, 2.0, rot=(0, 0, 90), rc=0.6)]}
        # braço da frente: ombro -> cotovelo -> roda grande
        om, co, ro = (lado * 33, 88, 0), (lado * 40, 70, 14), (lado * 45, 50, 20)
        P[f"braco_{L}"] = {"oco": 1.8, "passos": cadeia([om, co, (lado * 43, 58, 18)], [11, 10, 10.5], (0.9, 1, 1), 6.0)}
        P[f"roda_frente_{L}"] = {"passos": [cil(ro, 27.0, 21.0, rot=(0, 0, 90), rc=6.0),
                                            {**cil((ro[0] + lado * 10.6, ro[1], ro[2]), 13.0, 3, rot=(0, 0, 90)), "op": "cortar"}]}
        P[f"cubo_frente_{L}"] = {"passos": [cil((ro[0] + lado * 8.2, ro[1], ro[2]), 13.0, 3.6, rot=(0, 0, 90), rc=1.2)]}
        # perna de trás curta + roda menor
        qa, rb = (lado * 25, 50, -22), (lado * 31, 23, -30)
        P[f"perna_{L}"] = {"oco": 1.8, "passos": cadeia([qa, (lado * 28, 36, -26)], [12, 10.5], (0.9, 1, 1), 6.0)}
        P[f"roda_tras_{L}"] = {"passos": [cil(rb, 23.0, 18.0, rot=(0, 0, 90), rc=5.0),
                                           {**cil((rb[0] + lado * 9.0, rb[1], rb[2]), 11.0, 3, rot=(0, 0, 90)), "op": "cortar"}]}
        P[f"cubo_tras_{L}"] = {"passos": [cil((rb[0] + lado * 7.0, rb[1], rb[2]), 11.0, 3.2, rot=(0, 0, 90), rc=1.0)]}
    return P


CORES = {"cabeca": "#e7e9ec", "rosto_vidro": "#06070a", "orelha": "#e7e9ec", "orelha_base": "#a9aeb5", "tronco": "#e2e4e8",
         "sensor_frente": "#15171b", "sensor_lado": "#15171b", "braco": "#d9dce0", "roda_frente": "#4a4d53", "cubo_frente": "#b7bcc3",
         "perna": "#d9dce0", "roda_tras": "#4a4d53", "cubo_tras": "#b7bcc3"}
Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/"
VISTAS = [{"nome": "v05_carregando", "imagem": Q + "quadros/v05_top5_pets/q_0097.jpg", "yaw": -35, "pitch": 10, "buscar_angulo": 30, "caixa": [30, 60, 300, 260]},
          {"nome": "v05_sentada", "imagem": Q + "quadros/v05_top5_pets/q_0069.jpg", "yaw": -30, "pitch": 5, "buscar_angulo": 35, "caixa": [280, 40, 270, 290]}]


def ficha_json():
    lista = []
    for nome, f in pecas().items():
        chave = next((k for k in sorted(CORES, key=len, reverse=True) if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": "casca", "cor": CORES.get(chave, "#888888"), "passos": f["passos"], "imprimir": imp, "res": 128 if nome in ("cabeca", "tronco") else 96})
    d = {"robo": "loona", "nome": "Loona", "pecas": lista, "vistas": VISTAS}
    c = os.path.join(AQUI, "fichas", "loona.json"); json.dump(d, open(c, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return c


if __name__ == "__main__":
    print(ficha_json())
