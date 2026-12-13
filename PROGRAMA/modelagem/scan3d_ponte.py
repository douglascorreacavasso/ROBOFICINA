# -*- coding: utf-8 -*-
"""Ponte da ROBOFICINA com o motor de modelagem do SCAN3D (projeto 34). Escrito pelo Claude em 17/11/2026.

Cada robô tem uma ficha (receitas por peça, em mm, Y para cima, Z para a frente, robô em pé sobre y=0).
Para cada peça sai:
  - web/modelos/<robo>/<peca>.visor.json  (malha para a tela 3D, sem oco, resolução de tela)
  - SAIDA/STL_impressao/<robo>/<peca>.stl  (malha fechada para imprimir; oca quando a ficha manda)
"""
import importlib.util
import json
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
PROGRAMA = os.path.dirname(AQUI)
MOD = r"E:/PROJETOS NERAEL/34 - SCAN3D – visão, rastreio e modelagem 3D/PROGRAMA/scan3d/modelagem.py"
_spec = importlib.util.spec_from_file_location("scan3d_modelagem", MOD)
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)


def gerar(robo, pecas, res_tela=112, res_stl=176, so=None):
    """pecas: {nome: {"passos": [...], "oco": mm ou None, "imprimir": True/False}}"""
    pasta_web = os.path.join(PROGRAMA, "web", "modelos", robo)
    pasta_stl = os.path.join(PROGRAMA, "SAIDA", "STL_impressao", robo)
    os.makedirs(pasta_web, exist_ok=True)
    os.makedirs(pasta_stl, exist_ok=True)
    resumo = {}
    for nome, f in pecas.items():
        if so and nome not in so:
            continue
        t = time.time()
        malha, _ = M.construir({"nome": nome, "passos": f["passos"]}, res=f.get("res_tela", res_tela))
        d = malha.para_visor()
        with open(os.path.join(pasta_web, nome + ".visor.json"), "w", encoding="utf-8") as fh:
            json.dump(d, fh)
        info = {"tela": malha.resumo()}
        if f.get("imprimir", True):
            passos = list(f["passos"]) + ([{"oco": f["oco"]}] if f.get("oco") else [])
            m2, _ = M.construir({"nome": nome, "passos": passos}, res=f.get("res_stl", res_stl))
            m2.salvar_stl(os.path.join(pasta_stl, nome + ".stl")) if hasattr(m2, "salvar_stl") else M.exportar_tudo(m2, pasta_stl, nome, formatos=("stl",))
            info["stl"] = m2.resumo()
        info["s"] = round(time.time() - t, 1)
        resumo[nome] = info
        print(f"{robo}/{nome}: {info['tela']['triangulos']} triângulos na tela"
              + (f", STL {info['stl']['tamanho_mm']} mm fechada={info['stl']['fechada']}" if 'stl' in info else "") + f" ({info['s']} s)", flush=True)
    with open(os.path.join(pasta_web, "_resumo.json"), "w", encoding="utf-8") as fh:
        json.dump(resumo, fh, ensure_ascii=False, indent=1)
    return resumo
