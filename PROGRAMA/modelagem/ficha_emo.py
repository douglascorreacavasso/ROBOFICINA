# -*- coding: utf-8 -*-
"""Ficha de design do EMO (Living.AI) — peça por peça, em mm. Escrito pelo Claude em 17/11/2026.

Medidas: ficha FCC/manual (95 × 67 × 118 mm com o fone) + 4 vistas do vídeo do TikTok (quadros v01 q_0005 frente,
q_0012 lado, q_0017 costas 3/4, q_0013 costas) + foto do doug no skate. Correções do doug (17/11):
  - fone de ouvido em curva perfeita, faixa achatada com 2 trechos verde-água;
  - tela embutida, levemente curva, com camada de plástico na frente (contorno sutil) e câmera embutida no topo da tela;
  - perna = coluna presa numa base reta (não é "pezinho"); a base gruda por ímã no skate;
  - skate do EMO original.
Origem: robô em pé, pés em y=0, centro em x=0, frente = +Z.
"""
import sys
from scan3d_ponte import gerar

# ---------------- medidas principais
# 30/11/2026: TODAS tiradas do STL REAL de impressora que o doug achou online (REFERENCIAS\modelos_reais\emo\EMO_doug_20nov_baixado_online.stl,
# modelo miniatura 1:2,3) medindo o próprio arquivo (fatias, caixas, vistas) e multiplicando por S = 2,3 (FCC: 95 x 67 x 118 mm; o real dá
# 91,8 x 67,6 x 122,1 mm com esse fator). Antes eu estimava pelos quadros de vídeo: cabeça pequena demais, pernas curtas e inclinadas,
# fone abaixo do meio, cabeça com cantos "quadrados" e rosto recuado.
S = 2.3
CAB_L, CAB_A, CAB_P, CAB_R = 69.0, 65.1, 63.5, 15.0       # cabeça: caixa quase cúbica (30 x 28,3 x 27,6 u do STL sem o painel), cantos grandes
CAB_Z0 = -2.1                                             # o centro da caixa da cabeça fica 2 mm atrás do centro das pernas (o painel salta na frente)
CAB_Y0 = 43.7                                             # base da cabeça (19 u): as pernas têm ~44 mm, não 33
CAB_C = (0.0, CAB_Y0 + CAB_A / 2, 0.0)
FRENTE = CAB_Z0 + CAB_P / 2                               # z da face da frente da cabeça (o painel salta SLAB_ALT além dela)
VID_L, VID_A, VID_R = 53.4, 45.1, 10.0                    # painel de vidro preto (23,2 x 19,6 u) que SALTA 4,1 mm para fora da cabeça
SLAB_ALT = 4.1
ARO_L, ARO_A, ARO_R = VID_L + 2.4, VID_A + 2.4, VID_R + 1.2   # moldura fina em volta do painel
CY = CAB_C[1]                                             # o painel fica no meio da cabeça
COPA_Y = 80.5                                             # centro das conchas do fone: 35 u = ACIMA do meio da cabeça (76,2), não abaixo
FAIXA_FOLGA, FAIXA_ESP, FAIXA_LARG = 1.1, 3.6, 11.0       # fone: faixa de 4,8 u de largura (11 mm), 1 u de espessura
TOPO_FAIXA = 121.0                                        # topo do arco do fone (53,1 u)
CONCHA_SAI, CONCHA_DISCO, CONCHA_DOMO = 11.3, 15.8, 10.8  # a concha sai 4,9 u da cabeça: disco de D30 e cúpula de D21,6

# pernas (placa em pé com janela) + bloco do pé + sola
PERNA_X, PERNA_W, PERNA_D, PERNA_Z = 13.8, 13.8, 35.0, -2.1
PE_X, PE_L, PE_C, PE_Z = 23.0, 36.8, 39.1, -2.1           # SOLA (placa de baixo): centro x, largura, profundidade
BLOCO_X, BLOCO_L, BLOCO_C = 20.5, 31.3, 35.0              # bloco do pé: mais para fora que a perna
SOLA = 4.6                                                # espessura da sola
PE_TOPO = 20.0                                            # topo do bloco do pé
JANELA_D, JANELA_Z0, JANELA_Z1 = 19.0, 22.5, 37.8      # janela vazada na perna (vista de lado): 9,2 u de profundidade
PLACA_A = SOLA                                            # (compatibilidade com o skate)
BLOCO = (BLOCO_L, PE_TOPO - SOLA, BLOCO_C)
BLOCO_Z = PE_Z
PERNA = (PERNA_W, 22.0, PERNA_D)


def caixa(c, t, r=0.0, op=None, rot=None):
    d = {"forma": "caixa", "centro": list(c), "tamanho": list(t), "raio_canto": r}
    if op: d["op"] = op
    if rot: d["rot"] = list(rot)
    return d


def cil(c, raio, alt, rot=None, op=None, rc=0.0):
    d = {"forma": "cilindro", "centro": list(c), "raio": raio, "altura": alt, "raio_canto": rc}
    if rot: d["rot"] = list(rot)
    if op: d["op"] = op
    return d


def esf(c, raio, op=None, escala=None):
    d = {"forma": "esfera", "centro": list(c), "raio": raio}
    if op: d["op"] = op
    if escala: d["escala"] = list(escala)
    return d


def toro(c, R, r, rot=None, op=None):
    d = {"forma": "toro", "centro": list(c), "raio_maior": R, "raio_menor": r}
    if rot: d["rot"] = list(rot)
    if op: d["op"] = op
    return d


def ret_png(nome, w, h, r, furo=None, circulos=(), cortes_circ=(), px=10.0, margem=4.0):
    """Desenho 2D (mm) de retângulo arredondado, com furo arredondado opcional, círculos somados e cortados.
    Devolve (caminho_png, largura_mm). O centro da imagem é o centro do retângulo."""
    import os
    from PIL import Image, ImageDraw
    pasta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mascaras")
    os.makedirs(pasta, exist_ok=True)
    W, H = w + 2 * margem, h + 2 * margem
    im = Image.new("L", (int(round(W * px)), int(round(H * px))), 255)
    dr = ImageDraw.Draw(im)
    cx, cy = W / 2, H / 2
    def box(ww, hh, rr, cor):
        dr.rounded_rectangle([(cx - ww / 2) * px, (cy - hh / 2) * px, (cx + ww / 2) * px, (cy + hh / 2) * px], radius=rr * px, fill=cor)
    box(w, h, r, 0)
    if furo:
        box(furo[0], furo[1], furo[2], 255)
    for (x, y, rr) in circulos:          # y para cima
        dr.ellipse([(cx + x - rr) * px, (cy - y - rr) * px, (cx + x + rr) * px, (cy - y + rr) * px], fill=0)
    for (x, y, rr) in cortes_circ:
        dr.ellipse([(cx + x - rr) * px, (cy - y - rr) * px, (cx + x + rr) * px, (cy - y + rr) * px], fill=255)
    caminho = os.path.join(pasta, nome + ".png")
    im.save(caminho)
    return caminho, W


def extr(png_w, centro, prof, raio_borda=0.6, op=None, plano="frente"):
    png, W = png_w
    d = {"forma": "extrudar", "png": png, "largura": W, "profundidade": prof, "centro": list(centro), "plano": plano, "raio_borda": raio_borda}
    if op: d["op"] = op
    return d


def pecas():
    P = {}
    cx, cy, cz = CAB_C
    # ---- casca da cabeça: caixa de cantos grandes (o real é quase um cubo arredondado); furinhos dos microfones
    furos = []
    for x in (-12, 12):
        furos.append(cil((x, CAB_Y0 + CAB_A - 0.5, -6), 0.6, 4, op="cortar"))                  # topo
    for z in (-14, 8):
        for lado in (-1, 1):
            furos.append(cil((lado * (CAB_L / 2 - 0.5), cy + 14, z), 0.6, 4, rot=(0, 0, 90), op="cortar"))   # laterais
    P["cabeca_casca"] = {"oco": 1.8, "passos": [
        caixa((0, CAB_C[1], CAB_Z0), (CAB_L, CAB_A, CAB_P), CAB_R),
        *furos,
        cil((0, CAB_Y0 + 1, CAB_Z0), 9, 6, op="cortar"),                                                # passagem dos cabos
    ]}
    # ---- painel de vidro preto que salta da frente (curvo), moldura fina e o pontinho da câmera
    gota = (0, VID_A / 2 - 4.5, 4.4)
    P["aro_prateado"] = {"passos": [
        extr(ret_png("emo_aro", ARO_L, ARO_A, ARO_R, furo=(VID_L - 0.3, VID_A - 0.3, VID_R - 0.15)), (0, CY, FRENTE + 0.3), 1.8, 0.4),
    ]}
    R_CURVA = 900.0                                         # o painel real é quase plano
    P["vidro_frontal"] = {"imprimir": False, "passos": [
        extr(ret_png("emo_vidro", VID_L, VID_A, VID_R), (0, CY, FRENTE + (SLAB_ALT - 1.0) / 2), SLAB_ALT + 1.0, 1.4),
        {**esf((0, CY, FRENTE + SLAB_ALT - R_CURVA), R_CURVA), "op": "intersecao"},
    ]}
    P["camera_lente"] = {"imprimir": False, "passos": [cil((0, CY + gota[1], FRENTE + SLAB_ALT - 0.4), 1.0, 1.0, rot=(90, 0, 0), rc=0.3)]}
    # ---- fone: faixa achatada (superelipse) do alto das conchas por cima da cabeça; desenho -> extrusão
    import os, numpy as np
    from PIL import Image, ImageDraw
    pasta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mascaras")
    os.makedirs(pasta, exist_ok=True)
    PX = 10.0
    W_MM, H_MM = 110.0, 110.0
    cxp, cyp = W_MM / 2, H_MM / 2
    a_med = CAB_L / 2 + FAIXA_FOLGA + FAIXA_ESP / 2 + 0.4
    topo = TOPO_FAIXA
    b_med = topo - COPA_Y
    n = 3.2
    def ponto(t, dlt):
        x = np.sign(np.cos(t)) * abs(np.cos(t)) ** (2 / n) * (a_med + dlt)
        y = abs(np.sin(t)) ** (2 / n) * (b_med + dlt) + COPA_Y
        return x, y
    def mascara(nome, t0, t1):
        im = Image.new("L", (int(W_MM * PX), int(H_MM * PX)), 255)
        dr = ImageDraw.Draw(im)
        ts = np.linspace(t0, t1, 400)
        fora = [ponto(t, FAIXA_ESP / 2) for t in ts]
        dentro = [ponto(t, -FAIXA_ESP / 2) for t in ts[::-1]]
        poly = [((x + cxp) * PX, (cyp - (y - CAB_C[1])) * PX) for x, y in fora + dentro]
        dr.polygon(poly, fill=0)
        caminho = os.path.join(pasta, nome + ".png")
        im.save(caminho)
        return caminho
    P["fone_arco"] = {"passos": [{"forma": "extrudar", "png": mascara("emo_fone_arco", 0.18, np.pi - 0.18), "largura": W_MM, "profundidade": FAIXA_LARG,
                                   "centro": [0, CAB_C[1], -1.1], "plano": "frente", "raio_borda": 1.0}]}
    for i, (t0, t1) in enumerate(((0.78, 1.02), (np.pi - 1.02, np.pi - 0.78))):
        P["fone_faixas_verdes" + ("" if i == 0 else "_2")] = {"passos": [{"forma": "extrudar", "png": mascara(f"emo_fone_verde_{i}", t0, t1), "largura": W_MM,
                                   "profundidade": FAIXA_LARG + 0.5, "centro": [0, CAB_C[1], -1.1], "plano": "frente", "raio_borda": 1.0}]}
    # ---- conchas: DISCO de D30 (aro) encostado na cabeça + CÚPULA de D21,6 que sai 11,3 mm; anel de LED na cúpula
    for lado, L in ((-1, "e"), (1, "d")):
        x0 = lado * (CAB_L / 2)
        P[f"fone_concha_{L}"] = {"passos": [
            cil((x0 + lado * 2.0, COPA_Y, -1.1), CONCHA_DISCO, 4.0, rot=(0, 0, 90), rc=1.4),                          # disco / aro
            esf((x0 + lado * 2.0, COPA_Y, -1.1), CONCHA_DOMO, escala=((CONCHA_SAI - 2.0) / CONCHA_DOMO, 1.0, 1.0)),    # cúpula (sai CONCHA_SAI no total)
        ]}
        P[f"fone_anel_led_{L}"] = {"imprimir": False, "passos": [
            toro((x0 + lado * (CONCHA_SAI - 1.2), COPA_Y, -1.1), 8.4, 1.3, rot=(0, 0, 90))]}
        P[f"fone_miolo_{L}"] = {"passos": [cil((x0 + lado * (CONCHA_SAI - 1.0), COPA_Y, -1.1), 6.0, 1.2, rot=(0, 0, 90), rc=0.5)]}
    # ---- pernas: PLACA em pé com JANELA vazada (vista de lado parece um arco), do bloco do pé até dentro da cabeça
    for lado, L in ((-1, "e"), (1, "d")):
        P[f"perna_{L}"] = {"passos": [
            caixa((lado * PERNA_X, (PE_TOPO - 1.0 + CAB_Y0 + 2.0) / 2, PERNA_Z), (PERNA_W, CAB_Y0 + 3.0 - (PE_TOPO - 1.0), PERNA_D), 2.2),
            {**caixa((lado * PERNA_X, (JANELA_Z0 + JANELA_Z1) / 2, PERNA_Z), (PERNA_W + 4.0, JANELA_Z1 - JANELA_Z0, JANELA_D), 1.2), "op": "cortar"},
        ]}
        # bloco do pé (mais largo que a perna e deslocado para fora) + sola (placa de baixo, ainda maior)
        P[f"pe_base_{L}"] = {"oco": 1.6, "passos": [
            caixa((lado * BLOCO_X, SOLA + (PE_TOPO - SOLA) / 2, PE_Z), (BLOCO_L, PE_TOPO - SOLA, BLOCO_C), 4.6),
        ]}
        P[f"pe_sola_{L}"] = {"passos": [caixa((lado * PE_X, SOLA / 2, PE_Z), (PE_L, SOLA, PE_C), 1.6)]}
        P[f"pe_led_{L}"] = {"imprimir": False, "passos": [
            {"forma": "capsula", "a": [lado * BLOCO_X, SOLA + 6.0, PE_Z + BLOCO_C / 2 - 0.2], "b": [lado * BLOCO_X, SOLA + 8.0, PE_Z + BLOCO_C / 2 - 0.2], "raio": 0.6}]}
    # ---- skate de carga (EMO original): tábua em forma de estádio, borda prateada, 2 almofadas com ímã
    SK_L, SK_C, SK_E = 150.0, 64.0, 6.0
    # 30/11 (doug reprovou o item 3): o skate tem uma PRÉ-CAMADA MENOR embaixo (placa estreita), a tábua em cima com a borda prateada
    # na altura da junção, e as duas PONTAS CURVAS PARA CIMA; antes era uma pastilha reta de uma área só.
    SK_P = 2.4                                            # espessura da pré-camada de baixo
    SKB_L, SKB_C = SK_L - 20.0, SK_C - 16.0               # pré-camada: menor em comprimento e largura
    esp_t = SK_E + 1.2 - SK_P                             # espessura da tábua (do topo da pré-camada até a face de cima, que fica a SK_E+1.2)
    P["skate_tabua"] = {"passos": [
        caixa((0, SK_P / 2, 0), (SKB_L - SKB_C, SK_P, SKB_C), 1.2),                                  # pré-camada (estádio menor)
        cil((-(SKB_L - SKB_C) / 2, SK_P / 2, 0), SKB_C / 2, SK_P, rc=1.2),
        cil(((SKB_L - SKB_C) / 2, SK_P / 2, 0), SKB_C / 2, SK_P, rc=1.2),
        caixa((0, SK_P + esp_t / 2, 0), (SK_L - SK_C, esp_t, SK_C), 2.4),                            # tábua
        cil((-(SK_L - SK_C) / 2, SK_P + esp_t / 2, 0), SK_C / 2, esp_t, rc=2.4),
        cil(((SK_L - SK_C) / 2, SK_P + esp_t / 2, 0), SK_C / 2, esp_t, rc=2.4),
        caixa((-(SK_L / 2 - 15.0), SK_E + 1.0, 0), (24.0, 2.6, SK_C - 14.0), 1.6, rot=(0, 0, -11)),   # ponta de trás levantada
        caixa(((SK_L / 2 - 15.0), SK_E + 1.0, 0), (24.0, 2.6, SK_C - 14.0), 1.6, rot=(0, 0, 11)),     # ponta da frente levantada
        caixa((-PE_X, SK_E + 1.2, PE_Z), (PE_L + 1.2, 1.6, PE_C + 1.2), 3.6, op="cortar"),
        caixa((PE_X, SK_E + 1.2, PE_Z), (PE_L + 1.2, 1.6, PE_C + 1.2), 3.6, op="cortar"),
    ]}
    P["skate_borda"] = {"passos": [                        # faixa prateada em volta da tábua, na altura da junção com a pré-camada
        caixa((0, SK_P + 0.9, 0), (SK_L - SK_C + 2, 1.8, SK_C + 2), 0.8),
        cil((-(SK_L - SK_C) / 2, SK_P + 0.9, 0), SK_C / 2 + 1, 1.8, rc=0.8),
        cil(((SK_L - SK_C) / 2, SK_P + 0.9, 0), SK_C / 2 + 1, 1.8, rc=0.8),
        caixa((0, SK_P + 0.9, 0), (SK_L, 2.0, SK_C - 4), 0, op="cortar"),
    ]}
    P["skate_almofadas"] = {"imprimir": False, "passos": [
        caixa((-PE_X, SK_E + 0.6, PE_Z), (PE_L, 0.8, PE_C), 3.4),
        caixa((PE_X, SK_E + 0.6, PE_Z), (PE_L, 0.8, PE_C), 3.4),
    ]}
    return P


if __name__ == "__main__":
    so = sys.argv[1:] or None
    gerar("emo", pecas(), so=so)


# ---------------------------------------------------------------- ficha no formato do SCAN3D (com cores e vistas)
CORES = {
    "original": {"camera_lente": "#050608", "cabeca_casca": "#2b2e36", "aro_prateado": "#a9adb3", "vidro_frontal": "#0b0d10", "fone_arco": "#3c3478",
                 "fone_faixas_verdes": "#74d9cf", "fone_faixas_verdes_2": "#74d9cf", "fone_concha": "#3c3478", "fone_anel_led": "#5ee0d6",
                 "fone_miolo": "#2d2a52", "perna": "#2b2e36", "pe_base": "#30333b", "pe_sola": "#4b3fb0", "pe_led": "#5a6cff",
                 "skate_tabua": "#3b3e46", "skate_borda": "#b8bcc2", "skate_almofadas": "#2f3138"},
    "gohome": {"camera_lente": "#050608", "cabeca_casca": "#eef1f4", "aro_prateado": "#c9cdd2", "vidro_frontal": "#0b0d10", "fone_arco": "#e8ecf0",
               "fone_faixas_verdes": "#9ee6f0", "fone_faixas_verdes_2": "#9ee6f0", "fone_concha": "#e8ecf0", "fone_anel_led": "#5ee0d6",
               "fone_miolo": "#dfe4ea", "perna": "#eef1f4", "pe_base": "#eef1f4", "pe_sola": "#bfe9f2", "pe_led": "#5ee0d6",
               "skate_tabua": "#3b3e46", "skate_borda": "#b8bcc2", "skate_almofadas": "#5a4fd0"},
}
CAMADA = {"camera_lente": "câmera", "vidro_frontal": "camada de plástico frontal", "aro_prateado": "aro cromado", "fone_anel_led": "luz", "pe_led": "luz"}
Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/"
VISTAS = {
    "original": [
        {"nome": "foto_skate_doug", "imagem": Q + "fotos_doug/emo_original_skate.png", "yaw": 25, "pitch": 15, "buscar_angulo": 25},
        {"nome": "tiktok_frente", "imagem": Q + "fotos_doug/emo_tiktok.png", "yaw": 0, "pitch": 10, "buscar_angulo": 15},
        {"nome": "tiktok_lado_costas", "imagem": Q + "quadros/v01_tiktok_emo/q_0012.jpg", "yaw": 140, "pitch": 30, "buscar_angulo": 30},
        {"nome": "tiktok_costas_34", "imagem": Q + "quadros/v01_tiktok_emo/q_0017.jpg", "yaw": 200, "pitch": 30, "buscar_angulo": 30},
    ],
    "gohome": [
        {"nome": "gohome_frente", "imagem": Q + "quadros/v02_emo_gohome/q_0111.jpg", "yaw": 0, "pitch": 12, "buscar_angulo": 20},
        {"nome": "gohome_34", "imagem": Q + "quadros/v02_emo_gohome/q_0126.jpg", "yaw": -40, "pitch": 15, "buscar_angulo": 25},
    ],
}


def ficha_json(variante="original", com_skate=True):
    import json, os
    P = pecas()
    lista = []
    for nome, f in P.items():
        if nome.startswith("skate") and not com_skate:
            continue
        chave = next((k for k in CORES[variante] if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": CAMADA.get(chave, "casca"), "cor": CORES[variante].get(chave, "#888888"),
                      "passos": f["passos"], "imprimir": imp, "res": 160 if nome in ("cabeca_casca", "aro_prateado") else 112})
    d = {"robo": "emo_" + variante, "nome": "EMO " + ("original" if variante == "original" else "Go Home"), "pecas": lista, "vistas": VISTAS[variante]}
    pasta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fichas")
    os.makedirs(pasta, exist_ok=True)
    caminho = os.path.join(pasta, f"emo_{variante}.json")
    with open(caminho, "w", encoding="utf-8") as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1)
    return caminho
