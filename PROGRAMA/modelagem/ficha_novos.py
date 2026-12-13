# -*- coding: utf-8 -*-
"""Fichas dos robôs que faltavam (vídeo 10 "10 Best Budget-Friendly AI Pet Robots" e vídeo 9 do Brux). Claude, 17/11/2026.

Casio Moflin, Ortomi Umi, Linkiki, SwitchBot KATA Friends, Pophie: formas pelos quadros do v10 (q_0016–0040, q_0112–0132,
q_0156–0172, q_0176–0192, q_0216–0232). São vídeos de propaganda (sem medida), então os tamanhos são estimativas pela mão
e pelos objetos ao lado (marcados como estimativa). O pelo (Moflin, Linkiki, KATA, Pophie) é feito na tela por camadas de pelo.
BMO portátil do Brux (v09): mesma ideia do BMO, mas caixa funda (mini PC i7 dentro), tela quase quadrada, alto-falante e ventilação.
"""
import json
import math
import os
from ficha_emo import caixa, cil, ret_png, extr

AQUI = os.path.dirname(os.path.abspath(__file__))


def esf(c, r, esc=(1, 1, 1), op=None):
    d = {"forma": "esfera", "centro": list(c), "raio": r, "escala": list(esc)}
    if op: d["op"] = op
    return d


def suave(d, s=4.0):
    return {**d, "op": "juntar_suave", "suave": s}


ROBOS = {}
# ---- Casio Moflin: FEIJÃO de pelo cinza-claro (porquinho-da-índia), sem tela; olhinhos pretos com pálpebra clara nas laterais da cabeça.
# 01/12/2026: medidas OFICIAIS da Casio (site casio.com/moflin: 130 x 90 x 180 mm, ~260 g); antes eu tinha uma bola de 94 x 91 x 120 mm.
ROBOS["moflin"] = {"nome": "Casio Moflin", "pecas": {
    "corpo": {"oco": 2.0, "passos": [esf((0, 45, -6), 90, (0.72, 0.50, 0.95)),
                                     suave(esf((0, 52, 62), 38, (0.98, 0.9, 1.0)), 22),
                                     {**caixa((0, -2, 0), (260, 10, 300)), "op": "cortar"}]},
    "aro_e": {"imprimir": False, "passos": [esf((-27, 58, 86), 6.2, (1, 1, 0.45))]},
    "aro_d": {"imprimir": False, "passos": [esf((27, 58, 86), 6.2, (1, 1, 0.45))]},
    "olho_e": {"imprimir": False, "passos": [esf((-27, 58, 88.8), 2.6, (1, 1, 0.6))]},
    "olho_d": {"imprimir": False, "passos": [esf((27, 58, 88.8), 2.6, (1, 1, 0.6))]}},
    "cores": {"corpo": "#d8d4cc", "aro": "#cfd6cf", "olho": "#0b0b0d"}}
# ---- Ortomi Umi: caixinha azul com tela (olhos ovais vazados), cantos bem redondos, base; ~80 × 60 × 58 mm
ROBOS["ortomi_umi"] = {"nome": "Ortomi Umi", "pecas": {
    # 01/12: foto = aparelho BAIXO (80 x 46 x 52 mm), tela larga ocupando quase toda a frente e duas ABAS curvas para cima nos cantos de trás (sem antena)
    "corpo": {"oco": 1.6, "passos": [caixa((0, 24, 0), (80, 40, 52), 14),
                                     extr(ret_png("umi_tela2", 62, 30, 8), (0, 26, 26), 3.0, 0.4, op="cortar")]},
    "tela_vidro": {"imprimir": False, "passos": [extr(ret_png("umi_tela2_v", 61.6, 29.6, 7.8), (0, 26, 24.9), 1.6, 0.6)]},
    "base": {"passos": [caixa((0, 2.5, -2), (72, 5, 46), 3)]},
    "aleta_e": {"passos": [caixa((-35, 47, -15), (7, 18, 22), 3.0, rot=(-14, 0, 10))]},
    "aleta_d": {"passos": [caixa((35, 47, -15), (7, 18, 22), 3.0, rot=(-14, 0, -10))]}},
    "cores": {"corpo": "#4cb6d8", "tela_vidro": "#06080b", "base": "#3a8fb0", "aleta": "#4cb6d8"}}
# ---- Linkiki: bola de pelo verde-água com orelhinhas de gato e olhos que brilham; ~95 mm
ROBOS["linkiki"] = {"nome": "Linkiki", "pecas": {
    "corpo": {"oco": 2.0, "passos": [esf((0, 38, 0), 52, (1.1, 0.78, 0.95)),
                                     suave({"forma": "cone", "centro": [-34, 76, -2], "raio_base": 12, "raio_topo": 2, "altura": 18, "rot": [0, 0, 24]}, 5),
                                     suave({"forma": "cone", "centro": [34, 76, -2], "raio_base": 12, "raio_topo": 2, "altura": 18, "rot": [0, 0, -24]}, 5),
                                     {**caixa((0, -2, 0), (200, 6, 200)), "op": "cortar"}]},
    # 01/12: foto = mais larga que alta (~114 x 82 mm), olhos redondos com anel (brilho branco), orelhinhas nos cantos de cima
    "olho_e": {"imprimir": False, "passos": [esf((-22, 38, 43), 9.5, (1, 1, 0.5))]},
    "olho_d": {"imprimir": False, "passos": [esf((22, 38, 43), 9.5, (1, 1, 0.5))]}},
    "cores": {"corpo": "#5fd6c0", "olho": "#e9dcff"}}
# ---- SwitchBot KATA Friends (refeito 17/11 pelos quadros q_0176–0194): NÃO é gatinho sentado. É um ovo alto de pelo branco
# com orelhinhas arredondadas no topo, máscara cinza no rosto, 2 olhos de tela azuis, narizinho preto (câmera) e base com rodas.
# ~160 × 145 × 235 mm (estimado: altura do joelho da moça sentada no chão, quadro q_0184).
ROBOS["kata"] = {"nome": "SwitchBot KATA Friends", "pecas": {
    "corpo": {"oco": 2.0, "passos": [esf((0, 120, 0), 100, (0.86, 0.97, 0.75)),
                                     suave(esf((-56, 198, 0), 22, (1.0, 1.15, 0.7)), 12),
                                     suave(esf((56, 198, 0), 22, (1.0, 1.15, 0.7)), 12),
                                     {**caixa((0, 14, 0), (300, 24, 300)), "op": "cortar"}]},
    "mascara": {"imprimir": False, "passos": [esf((0, 134, 62), 52, (1.3, 1.1, 0.30))]},
    "olho_e": {"imprimir": False, "passos": [esf((-32, 150, 75), 9.5, (1, 1, 0.35))]},
    "olho_d": {"imprimir": False, "passos": [esf((32, 150, 75), 9.5, (1, 1, 0.35))]},
    "pupila_e": {"imprimir": False, "passos": [esf((-32, 150, 77.5), 4.4, (1, 1, 0.3))]},
    "pupila_d": {"imprimir": False, "passos": [esf((32, 150, 77.5), 4.4, (1, 1, 0.3))]},
    "nariz": {"imprimir": False, "passos": [esf((0, 128, 77.5), 3.2, (1.2, 1, 0.6))]},
    "base_rodas": {"oco": 1.6, "passos": [caixa((0, 26, 0), (96, 8, 84), 4)]},
    "roda_e": {"passos": [cil((-47, 13, 8), 13, 12, rot=(0, 0, 90), rc=3)]},
    "roda_d": {"passos": [cil((47, 13, 8), 13, 12, rot=(0, 0, 90), rc=3)]},
    "roda_boba": {"passos": [esf((0, 6, -34), 6)]}},
    "cores": {"corpo": "#f3f1ee", "mascara": "#6b6d72", "olho": "#5ab4ff", "pupila": "#0d1a2e", "nariz": "#141418",
              "base_rodas": "#8a8d93", "roda": "#6f7277"}}
# ---- Pophie: cabeça de pelo branco com orelhas de gato e olhos de tela grandes (anime), corpo de joão-bobo rosa; ~120 mm
# 01/12/2026: medidas OFICIAIS da Keyi (keyirobot.com, 130 x 145 x 155 mm, 865 g; a ordem largura/altura/profundidade não vem clara, uso 130 de largura,
# 155 de altura e 145 de fundo) em vez de 92 x 120 mm; rosto = máscara cinza-clara com olhos FECHADOS (foto q_0220), não olhos de tela roxos abertos.
ROBOS["pophie"] = {"nome": "Pophie", "pecas": {
    "corpo_rosa": {"oco": 1.8, "passos": [esf((0, 52, 0), 58, (1.0, 0.85, 0.98)), {**caixa((0, -2, 0), (300, 10, 300)), "op": "cortar"}]},
    "cabeca": {"oco": 2.0, "passos": [esf((0, 104, 3), 63, (1.0, 0.78, 0.97)),
                                      suave({"forma": "cone", "centro": [-42, 144, -3], "raio_base": 17, "raio_topo": 4, "altura": 28, "rot": [0, 0, 24]}, 7),
                                      suave({"forma": "cone", "centro": [42, 144, -3], "raio_base": 17, "raio_topo": 4, "altura": 28, "rot": [0, 0, -24]}, 7)]},
    "coracao": {"imprimir": False, "passos": [extr((r"E:/PROJETOS/ROBOFICINA/PROGRAMA/modelagem/mascaras/pophie_coracao.png", 30.0), (0, 40, 56), 6.0, 0.5)]},
    "mascara": {"imprimir": False, "passos": [esf((0, 104, 56), 40, (1.18, 0.82, 0.30))]},
    "olho_tela_e": {"imprimir": False, "passos": [esf((-24, 108, 66), 12, (1, 0.14, 0.4))]},
    "olho_tela_d": {"imprimir": False, "passos": [esf((24, 108, 66), 12, (1, 0.14, 0.4))]},
    "nariz": {"imprimir": False, "passos": [esf((0, 96, 69), 3.2, (1.3, 0.9, 0.6))]}},
    "cores": {"corpo_rosa": "#f4a7bd", "cabeca": "#f6f4f2", "coracao": "#ffffff", "mascara": "#e6e9ee", "olho_tela": "#59647a", "nariz": "#6a5a60"}}

Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/quadros/v10_top10_pets/"
VISTAS = {"moflin": [{"nome": "v10_moflin", "imagem": Q + "q_0032.jpg", "yaw": -20, "pitch": 10, "buscar_angulo": 35, "caixa": [130, 30, 280, 270]}],
          "ortomi_umi": [{"nome": "v10_umi", "imagem": Q + "q_0124.jpg", "yaw": -10, "pitch": 10, "buscar_angulo": 25, "caixa": [380, 110, 200, 150]}],
          "linkiki": [{"nome": "v10_linkiki", "imagem": Q + "q_0156.jpg", "yaw": 0, "pitch": 5, "buscar_angulo": 20, "caixa": [110, 40, 400, 300]}],
          "kata": [{"nome": "v10_kata_chao", "imagem": Q + "q_0184.jpg", "yaw": 70, "pitch": 5, "buscar_angulo": 40, "caixa": [195, 118, 110, 128], "ponto": [248, 175]}],
          "pophie": [{"nome": "v10_pophie", "imagem": Q + "q_0220.jpg", "yaw": 0, "pitch": 10, "buscar_angulo": 20, "caixa": [200, 40, 260, 300]}]}


def ficha_json(robo):
    R = ROBOS[robo]; lista = []
    for nome, f in R["pecas"].items():
        chave = next((k for k in sorted(R["cores"], key=len, reverse=True) if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": "casca", "cor": R["cores"].get(chave, "#888888"), "passos": f["passos"], "imprimir": imp, "res": 112})
    d = {"robo": robo, "nome": R["nome"], "pecas": lista, "vistas": VISTAS[robo]}
    c = os.path.join(AQUI, "fichas", robo + ".json"); json.dump(d, open(c, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return c


if __name__ == "__main__":
    for r in ROBOS:
        print(ficha_json(r))
