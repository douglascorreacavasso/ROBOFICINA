# -*- coding: utf-8 -*-
"""Ficha de design do BMO (versão do Bren Poly, vídeos 7/8/9) — peça por peça, em mm. Claude, 17/11/2026.

Correções do doug (17/11): carcaça grande com a TAMPA (frente) de encaixe por ímã; olhos ABERTOS; letras "BMO" em relevo
por FORA da lateral (no meu Blender tinham ficado dentro); o doug quer a versão dele com bracinhos e perninhas de verdade
(com servo) para andar — então as pernas e braços aqui já têm eixo de servo.
Medidas: tela Freenove 5" (121 × 76 mm) na janela; caixa 150 × 190 × 66 mm + tampa 10 mm (proporção do quadro v07 q_0253).
"""
import json
import math
import os
from PIL import Image, ImageDraw, ImageFont
from ficha_emo import caixa, cil, ret_png, extr

AQUI = os.path.dirname(os.path.abspath(__file__))
PX = 10.0
L, A, P = 150.0, 190.0, 66.0
Z0 = -6.0                         # centro da caixa
FRENTE = Z0 + P / 2               # 27
TAMPA = 10.0
JAN = (116, 70, 134)              # janela da tela: largura, altura, centro y


def esf(c, r, esc=(1, 1, 1), op=None):
    d = {"forma": "esfera", "centro": list(c), "raio": r, "escala": list(esc)}
    if op: d["op"] = op
    return d


def cadeia(pts, raios, suave=5.0, passo=2.5):
    """tubo orgânico: esferas bem juntinhas ao longo dos pontos (interpola posição e raio)."""
    dens = []
    for (a, ra), (b, rb) in zip(zip(pts, raios), zip(pts[1:], raios[1:])):
        dist = math.dist(a, b); n = max(2, int(dist / passo))
        for k in range(n):
            t = k / n
            dens.append(([a[i] + (b[i] - a[i]) * t for i in range(3)], ra + (rb - ra) * t))
    dens.append((list(pts[-1]), raios[-1]))
    pts, raios = [d[0] for d in dens], [d[1] for d in dens]
    out = []
    for i, (p, r) in enumerate(zip(pts, raios)):
        e = esf(p, r)
        if i: e = {**e, "op": "juntar_suave", "suave": suave}
        out.append(e)
    return out


def letras_png():
    pasta = os.path.join(AQUI, "mascaras"); os.makedirs(pasta, exist_ok=True)
    W, H = 34.0, 96.0
    im = Image.new("L", (int(W * PX), int(H * PX)), 255); d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype(r"C:\Windows\Fonts\ariblk.ttf", int(27 * PX))
    except OSError:
        f = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", int(27 * PX))
    for i, ch in enumerate("BMO"):
        bb = d.textbbox((0, 0), ch, font=f)
        d.text(((W * PX - (bb[2] - bb[0])) / 2 - bb[0], (4 + i * 30) * PX - bb[1]), ch, font=f, fill=0)
    c = os.path.join(pasta, "bmo_letras.png"); im.save(c)
    return c, W


def pecas():
    P_ = {}
    P_["caixa"] = {"oco": 2.0, "passos": [
        caixa((0, A / 2, Z0), (L, A, P), 10.0),
        caixa((0, A / 2, FRENTE), (L - 8, A - 8, 6), 4.0, op="cortar"),                         # boca onde a tampa encaixa
        *[caixa((-L / 2, 150, -24 + i * 9), (4, 34, 4.4), 1.4, op="cortar") for i in range(5)],    # ventilação (lado esquerdo)
        *[cil((-L / 2, 62 + (i % 3) * 6, -18 + (i // 3) * 6), 1.3, 4, rot=(0, 0, 90), op="cortar") for i in range(9)],  # furos do alto-falante
        caixa((0, 100, Z0 - P / 2), (82, 72, 6), 3.0, op="cortar"),                              # abertura da tampa traseira
    ]}
    png_l, wl = letras_png()
    P_["letras_bmo"] = {"passos": [{"forma": "extrudar", "png": png_l, "largura": wl, "profundidade": 2.4, "centro": [L / 2 + 0.9, 120, Z0 + 6], "plano": "lado", "raio_borda": 0.4}]}
    # tampa da frente (face plate) com janela da tela e furos dos botões; presa por 16 ímãs
    zt = FRENTE - 3.0 + TAMPA / 2
    P_["tampa_frente"] = {"oco": 1.8, "passos": [
        caixa((0, A / 2, zt), (L - 8.4, A - 8.4, TAMPA), 4.0),
        extr(ret_png("bmo_janela_%d" % JAN[0], JAN[0], JAN[1], 6), (0, JAN[2], zt + TAMPA / 2), 6, 0.6, op="cortar"),
        caixa((-4, 88, zt + TAMPA / 2), (72, 6, 5), 1.6, op="cortar"),                          # fenda de cartucho
        cil((46, 88, zt + TAMPA / 2), 3.8, 5, rot=(90, 0, 0), op="cortar"),
        caixa((-38, 56, zt + TAMPA / 2), (30, 10.5, 6), 2.0, op="cortar"), caixa((-38, 56, zt + TAMPA / 2), (10.5, 30, 6), 2.0, op="cortar"),
        cil((22, 63, zt + TAMPA / 2), 9.5, 6, rot=(90, 0, 0), op="cortar"),
        cil((48, 56, zt + TAMPA / 2), 6.5, 6, rot=(90, 0, 0), op="cortar"),
        cil((32, 32, zt + TAMPA / 2), 12.2, 6, rot=(90, 0, 0), op="cortar"),
        caixa((-46, 18, zt + TAMPA / 2), (15, 7.5, 6), 1.0, op="cortar"), caixa((-26, 18, zt + TAMPA / 2), (15, 7.5, 6), 1.0, op="cortar"),
        cil((0, 178, zt + TAMPA / 2), 2.2, 6, rot=(90, 0, 0), op="cortar"),                     # câmera
    ]}
    zb = zt + TAMPA / 2 + 1.2
    P_["botao_dpad"] = {"passos": [caixa((-38, 56, zb), (28, 9, 6), 2.0), caixa((-38, 56, zb), (9, 28, 6), 2.0)]}
    tri = Image.new("L", (240, 240), 255); ImageDraw.Draw(tri).polygon([(120, 20), (220, 200), (20, 200)], fill=0)
    cam_tri = os.path.join(AQUI, "mascaras", "bmo_triangulo.png"); tri.save(cam_tri)
    P_["botao_triangulo"] = {"passos": [{"forma": "extrudar", "png": cam_tri, "largura": 17.0, "profundidade": 6.0, "centro": [22, 63, zb], "plano": "frente", "raio_borda": 1.0}]}
    P_["botao_verde"] = {"passos": [cil((48, 56, zb), 5.6, 6, rot=(90, 0, 0), rc=1.6)]}
    P_["botao_vermelho"] = {"passos": [cil((32, 32, zb), 11.2, 6, rot=(90, 0, 0), rc=2.4)]}
    P_["led_verde"] = {"imprimir": False, "passos": [cil((46, 88, zt + 2), 3.6, 3, rot=(90, 0, 0), rc=1.0)]}
    P_["portas_usb"] = {"imprimir": False, "passos": [caixa((-46, 18, zt), (14, 6.5, 8), 0.8), caixa((-26, 18, zt), (14, 6.5, 8), 0.8)]}
    P_["tampa_traseira"] = {"passos": [caixa((0, 100, Z0 - P / 2 + 1.6), (80, 70, 3.2), 3.0)]}
    # braços e pernas com eixo de servo (versão que anda, pedida pelo doug)
    for lado, Ls in ((-1, "e"), (1, "d")):
        om = (lado * (L / 2 + 3), 96, -4)
        P_[f"braco_{Ls}"] = {"passos": cadeia([om, (lado * (L / 2 + 13), 82, 0), (lado * (L / 2 + 18), 52, 6), (lado * (L / 2 + 21), 26, 12)], [8.4, 7.4, 7.2, 7.6], 6.0)
                              + [{"forma": "cone", "centro": [lado * (L / 2 + 22), 17, 14], "raio_base": 11.0, "raio_topo": 7.0, "altura": 9, "op": "juntar_suave", "suave": 3.0}]}
        q = (lado * 34, 4, 18)
        P_[f"perna_{Ls}"] = {"passos": cadeia([(lado * 34, 14, 10), (lado * 36, 8, 30), (lado * 38, 6, 50)], [8.6, 8.2, 8.2], 6.0)
                             + [esf((lado * 39, 6.5, 62), 13.5, (0.9, 0.55, 1.4), op="juntar_suave") | {"suave": 4.0}]}
    return P_


CORES = {"caixa": "#4cc8b2", "letras_bmo": "#1d3b35", "tampa_frente": "#52cdb8", "botao_dpad": "#f2d33a", "botao_triangulo": "#2f6fd8",
         "botao_verde": "#2fae4a", "botao_vermelho": "#d8343e", "led_verde": "#2f7a46", "portas_usb": "#18191b", "tampa_traseira": "#4cc8b2",
         "braco": "#4cc8b2", "perna": "#4cc8b2"}
Q = "E:/PROJETOS NERAEL/33 - ROBOFICINA – clones 3D dos robozinhos/REFERENCIAS/"
VISTAS = [{"nome": "v07_mesa", "imagem": Q + "quadros/v07_bmo_build/q_0253.jpg", "yaw": -25, "pitch": 5, "buscar_angulo": 25, "caixa": [180, 40, 290, 300]}]


def variante(v):
    """'bren' = BMO do Bren Poly (v07/v08); 'brux' = BMO portátil do Brux (v09): caixa funda (mini PC i7 dentro)
    e tela quase quadrada (1200 × 980). A frente fica no mesmo lugar; a caixa cresce para trás."""
    global L, A, P, Z0, FRENTE, JAN
    if v == "brux":
        L, A, P = 150.0, 180.0, 128.0
        JAN = (100, 82, 128)
    else:
        L, A, P = 150.0, 190.0, 66.0
        JAN = (116, 70, 134)
    Z0 = 27.0 - P / 2
    FRENTE = Z0 + P / 2


def ficha_json(v="bren"):
    variante(v)
    lista = []
    for nome, f in pecas().items():
        chave = next((k for k in sorted(CORES, key=len, reverse=True) if nome == k or nome.startswith(k + "_")), nome)
        imp = False if f.get("imprimir") is False else ({"oco": f["oco"]} if f.get("oco") else True)
        lista.append({"nome": nome, "camada": "casca", "cor": CORES.get(chave, "#888888"), "passos": f["passos"], "imprimir": imp,
                      "res": 160 if nome in ("caixa", "tampa_frente") else 112})
    robo = "bmo" if v == "bren" else "bmo_brux"
    vistas = VISTAS if v == "bren" else [{"nome": "v09_frente", "imagem": Q + "quadros/v09_bmo_handheld/q_0058.jpg", "yaw": 0, "pitch": 5, "buscar_angulo": 25},
                                         {"nome": "v09_lado", "imagem": Q + "quadros/v09_bmo_handheld/q_0053.jpg", "yaw": -55, "pitch": 10, "buscar_angulo": 30, "caixa": [190, 0, 270, 300], "ponto": [320, 150]}]
    d = {"robo": robo, "nome": "BMO (Bren Poly) com pernas e braços" if v == "bren" else "BMO portátil do Brux (mini PC)", "pecas": lista, "vistas": vistas}
    c = os.path.join(AQUI, "fichas", robo + ".json"); json.dump(d, open(c, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return c


if __name__ == "__main__":
    print(ficha_json("bren"))
    print(ficha_json("brux"))
