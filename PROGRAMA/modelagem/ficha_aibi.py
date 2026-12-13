# -*- coding: utf-8 -*-
"""Ficha de design do AIBI Pocket (Living.AI) — peça por peça, em mm. Claude, 17/11/2026.

Formas pelos quadros do v04 (unboxing, vistas de frente e 3/4) e v05 q_0065 (fundo branco). Cabeça = "TVzinha"
larga e arredondada com vidro preto quase inteiro na frente e a câmera num ressalto no topo; pescoço fino atrás
(gira e inclina); corpo = caixinha tipo estojo de fone com duas abas na frente (como capuz) e USB-C embaixo;
base redonda (dock) com faixa azul. Origem: base em y=0, frente = +Z.
"""
import json
import os
from ficha_emo import ret_png, extr, caixa, cil, esf

AQUI = os.path.dirname(os.path.abspath(__file__))
DOCK_R, DOCK_A = 23.0, 9.5
CORPO = (27.0, 24.0, 22.0)
CORPO_Y0 = DOCK_A - 1.0
CAB = (36.5, 21.0, 30.0)
CAB_C = (0.0, CORPO_Y0 + CORPO[1] + 3.2 + CAB[1] / 2, 2.0)


def pecas():
    P = {}
    P["dock"] = {"oco": 1.6, "passos": [cil((0, DOCK_A / 2, 0), DOCK_R, DOCK_A, rc=3.6),
                                       cil((0, DOCK_A, 0), 14.5, 1.6, op="cortar")]}
    P["dock_faixa_azul"] = {"imprimir": False, "passos": [cil((0, DOCK_A * 0.55, 0), DOCK_R + 0.25, 1.1, rc=0.3),
                                                          cil((0, DOCK_A * 0.55, 0), DOCK_R - 1.0, 2.0, op="cortar")]}
    cy = CORPO_Y0 + CORPO[1] / 2
    P["corpo"] = {"oco": 1.4, "passos": [
        caixa((0, cy, 0), CORPO, 7.5),
        # 30/11 (doug reprovou o item 8): as "mãos" do AIBI são dois RECORTES fundos (bolsos com a forma de mão) na frente do corpo, não placas
        # coladas por fora; o miolo do bolso tem uma "palma" um pouco mais alta que o fundo, mas sempre abaixo da superfície.
        *[caixa((lado * 6.8, cy + 1.0, CORPO[2] / 2), (9.4, 17.0, 3.4), 3.6, op="cortar") for lado in (-1, 1)],
        caixa((0, cy - 2, CORPO[2] / 2), (1.2, CORPO[1] - 6, 3.0), 0.4, op="cortar"),         # risco do meio
        caixa((0, CORPO_Y0 + 3.2, CORPO[2] / 2), (6.0, 2.0, 3.0), 0.8, op="cortar"),          # USB-C
    ]}
    for lado, L in ((-1, "e"), (1, "d")):                                                      # abas da frente (capuz)
        P[f"aba_{L}"] = {"passos": [
            caixa((lado * 6.8, cy + 1.0, CORPO[2] / 2 - 1.5), (7.6, 14.6, 1.6), 3.0)]}            # palma dentro do bolso (abaixo da superfície)
    P["usb_c"] = {"imprimir": False, "passos": [caixa((0, CORPO_Y0 + 3.2, CORPO[2] / 2 - 0.6), (5.4, 1.6, 2.0), 0.6)]}
    P["pescoco"] = {"passos": [cil((0, CORPO_Y0 + CORPO[1] + 1.6, -5.0), 3.8, 5.0, rc=1.0)]}
    P["cabeca"] = {"oco": 1.4, "passos": [
        caixa(CAB_C, CAB, 8.0),
        extr(ret_png("aibi_vidro_rebaixo", CAB[0] - 4.0, CAB[1] - 3.5, 5.2), (0, CAB_C[1] - 0.4, CAB_C[2] + CAB[2] / 2), 1.6, 0.2, op="cortar"),
    ]}
    P["vidro"] = {"imprimir": False, "passos": [extr(ret_png("aibi_vidro", CAB[0] - 4.2, CAB[1] - 3.7, 5.0), (0, CAB_C[1] - 0.4, CAB_C[2] + CAB[2] / 2 - 0.5), 1.4, 0.4)]}
    P["camera"] = {"imprimir": False, "passos": [cil((0, CAB_C[1] + CAB[1] / 2 - 1.3, CAB_C[2] + CAB[2] / 2 - 0.3), 0.9, 1.0, rot=(90, 0, 0), rc=0.3)]}
    return P


CORES = {"dock": "#f3f4f6", "dock_faixa_azul": "#8fc7f0", "corpo": "#f4f5f7", "aba": "#eceef1", "usb_c": "#1a1a1a", "pescoco": "#dcdfe4",
         "cabeca": "#f4f5f7", "vidro": "#07090c", "camera": "#050505"}
Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/"
VISTAS = [{"nome": "v05_fundo_branco", "imagem": Q + "quadros/v05_top5_pets/q_0065.jpg", "yaw": -25, "pitch": 8, "buscar_angulo": 25, "caixa": [370, 40, 220, 300]},
          {"nome": "v04_frente", "imagem": Q + "quadros/v04_aibi_vs_emo_ru/q_0062.jpg", "yaw": 0, "pitch": 10, "buscar_angulo": 20, "caixa": [180, 60, 280, 300]}]


def ficha_json():
    lista = []
    for nome, f in pecas().items():
        chave = next((k for k in sorted(CORES, key=len, reverse=True) if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": "casca", "cor": CORES.get(chave, "#888888"), "passos": f["passos"], "imprimir": imp, "res": 128})
    d = {"robo": "aibi", "nome": "AIBI Pocket", "pecas": lista, "vistas": VISTAS}
    c = os.path.join(AQUI, "fichas", "aibi.json"); json.dump(d, open(c, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return c


if __name__ == "__main__":
    print(ficha_json())
