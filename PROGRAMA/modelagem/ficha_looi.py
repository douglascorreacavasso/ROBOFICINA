# -*- coding: utf-8 -*-
"""Ficha de design do LOOI (TangibleFuture) — peça por peça, em mm. Claude, 17/11/2026.

Correção do doug (17/11): o celular encaixa numa PLATAFORMA atrás (torre + disco magnético inclinado que mexe), não grudado
como TV; a base é um tanquinho com esteiras modernas e barra de luz azul; detalhe azul em subcamada na torre.
Formas pelos quadros v05 q_0037 (produto, fundo branco), q_0013 (frente) e q_0021 (lado). Ficha: 110 × 98 × 110 mm, 385 g.
"""
import json
import os
from ficha_emo import caixa, cil, ret_png, extr

AQUI = os.path.dirname(os.path.abspath(__file__))
BASE_A = 34.0
TORRE_C = (0.0, BASE_A + 15.0, -14.0)
DISCO_C = (0.0, BASE_A + 44.0, -4.0)
INCL = -12.0                       # disco quase em pé, virado para a frente (quadros q_0013 e q_0021: o celular fica quase vertical; com -32 parecia TV deitada)


def pecas():
    P = {}
    P["base"] = {"oco": 1.8, "passos": [
        caixa((0, BASE_A / 2 + 2, 0), (58, BASE_A - 2, 80), 9),
        extr(ret_png("looi_fenda_luz", 34, 6, 3), (0, 15, 40), 6, 0.5, op="cortar")]}       # fenda da barra de luz
    P["barra_luz"] = {"imprimir": False, "passos": [caixa((0, 15, 38.2), (30, 2.4, 1.6), 1.0)]}
    for lado, L in ((-1, "e"), (1, "d")):
        x = lado * 39.0
        P[f"esteira_{L}"] = {"passos": [                                                    # borracha da esteira (cápsula de lado)
            caixa((x, 17, 0), (19, 34, 52), 3.5),
            cil((x, 17, 26), 17, 19, rot=(0, 0, 90), rc=3.5),
            cil((x, 17, -26), 17, 19, rot=(0, 0, 90), rc=3.5)]}
        P[f"esteira_tampa_{L}"] = {"passos": [                                              # faixa cinza de fora (moderna)
            caixa((x + lado * 9.8, 17, 0), (1.6, 22, 52), 0.6),
            cil((x + lado * 9.8, 17, 26), 11, 1.6, rot=(0, 0, 90)),
            cil((x + lado * 9.8, 17, -26), 11, 1.6, rot=(0, 0, 90)),
            {**caixa((x + lado * 9.8, 17, 0), (4, 8, 60), 1.0), "op": "cortar"}]}           # rasgo do meio
    P["torre"] = {"oco": 1.8, "passos": [
        caixa(TORRE_C, (50, 36, 44), 12),
        caixa((0, BASE_A + 30, -8), (44, 14, 34), 10, rot=(INCL, 0, 0))]}
    P["torre_azul"] = {"imprimir": False, "passos": [
        caixa((0, BASE_A + 6, -14), (50.5, 1.4, 44.5), 12.2),
        {**caixa((0, BASE_A + 6, -14), (48.6, 3, 42.6), 11.2), "op": "cortar"}]}
    P["disco_magnetico"] = {"passos": [cil(DISCO_C, 32.0, 10.0, rot=(90 + INCL, 0, 0), rc=3.0)]}
    P["disco_aro"] = {"imprimir": False, "passos": [
        {"forma": "toro", "centro": [0, DISCO_C[1] + 4.2 * 0.53, DISCO_C[2] + 4.2 * 0.85], "raio_maior": 27.0, "raio_menor": 0.7, "rot": [90 + INCL, 0, 0]}]}
    return P


CORES = {"base": "#3a3d43", "barra_luz": "#5ab8ff", "esteira": "#1d1f23", "esteira_tampa": "#8c9198", "torre": "#3f4249",
         "torre_azul": "#3a8be0", "disco_magnetico": "#33363c", "disco_aro": "#9aa0a8"}
Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/"
VISTAS = [{"nome": "v05_produto", "imagem": Q + "quadros/v05_top5_pets/q_0037.jpg", "yaw": -40, "pitch": 20, "buscar_angulo": 30, "caixa": [30, 60, 280, 290]}]


def ficha_json():
    lista = []
    for nome, f in pecas().items():
        chave = next((k for k in sorted(CORES, key=len, reverse=True) if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": "casca", "cor": CORES.get(chave, "#888888"), "passos": f["passos"], "imprimir": imp, "res": 112})
    d = {"robo": "looi", "nome": "LOOI", "pecas": lista, "vistas": VISTAS}
    c = os.path.join(AQUI, "fichas", "looi.json"); json.dump(d, open(c, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return c


if __name__ == "__main__":
    print(ficha_json())
