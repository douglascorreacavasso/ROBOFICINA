# Manual de construção — BMO portátil (Brux, mini PC i7)

Gerado pela ROBOFICINA em 17/11/2026, 06:28:36.

Mesma ideia do BMO, mas com mini PC (Intel i7-1280P, Iris Xe, 32 GB, tela 1200×980 90 Hz, bateria 5,4 Ah) para jogar; controle no lugar dos botões.

- Medidas: 150 × 128 × 180 mm, 1400 g (quadros do v09 + ficha do vídeo (i7-1280P, 32 GB, 1200×980))
- Fabricante/origem: Brux (vídeo 9)
- Licença do original: código MIT; caixa e STL originais CC BY-NC-SA 4.0 (só uso não comercial)

## Lista de materiais (41 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria 5,4 Ah | bateria | 3 células, com placa de proteção (v09) |  |
| 1 | Botão redondo verde | casca |  | sim |
| 1 | Botão triângulo azul | casca |  | sim |
| 1 | Botão vermelho grande | casca |  | sim |
| 1 | Braço direito (com eixo de servo) | casca |  | sim |
| 1 | Braço esquerdo (com eixo de servo) | casca |  | sim |
| 1 | Caixa principal (corpo) | casca | 150 × 180 × 128 mm (funda: mini PC dentro) | sim |
| 1 | Direcional amarelo (D-pad) | casca |  | sim |
| 1 | Letras "BMO" em relevo (lateral direita) | casca |  | sim |
| 1 | Perna direita (com eixo de servo) | casca |  | sim |
| 1 | Perna esquerda (com eixo de servo) | casca |  | sim |
| 1 | Tampa da frente (encaixe por 16 ímãs) | casca | 141,6 × 181,6 × 10 mm | sim |
| 1 | Tampa traseira deslizante (troca por suporte de bateria) | casca |  | sim |
| 1 | Alto-falante | eletronica | ligado na saída de som da placa |  |
| 1 | Conversor de tensão (volt converter) | eletronica | step-down para a tela e botões (v09 q_0048) |  |
| 1 | Cooler do processador (ventoinha) | eletronica | ventoinha 5 V do mini PC |  |
| 1 | LED verde | eletronica | LED 3 mm |  |
| 1 | Placa dos botões (controle USB) | eletronica | Arduino Pro Micro como controle HID |  |
| 1 | Placa-mãe de mini PC Intel i7-1280P + Iris Xe, 32 GB | eletronica | 14 núcleos até 4,8 GHz (v09 0:20) |  |
| 1 | Portas USB da frente | eletronica | extensão USB (porta 3 do Pi dividida em 2) |  |
| 16 | Ímã de neodímio 5×2 mm | fixacao | N52, Ø5 × 2 mm |  |
| 1 | Servo do ombro d | motor | MG90S metálico |  |
| 1 | Servo do ombro e | motor | MG90S metálico |  |
| 1 | Servo do quadril d | motor | MG996R (aguenta o peso de 780 g) |  |
| 1 | Servo do quadril e | motor | MG996R (aguenta o peso de 780 g) |  |
| 1 | Tela 1200×980 90 Hz (rosto e jogos) | tela | IPS ~5" quase quadrada, eDP |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Peças.** Placa de mini PC i7-1280P (32 GB, SSD NVMe), tela 1200×980 90 Hz, bateria 5,4 Ah com proteção, conversor de tensão, alto-falante, placa de botões.
2. **Desenho.** Caixa funda (150 × 180 × 128 mm) para caber a placa com o cooler; janela de tela quase quadrada na tampa da frente.
3. **Imprimir.** Caixa, tampa da frente, botões, braços e pernas (SAIDA\STL_impressao\bmo_brux); lixe, primer e tinta verde-água.
4. **Ligar.** Tela no conector eDP da placa; botões viram controle USB (Pro Micro); bateria → carregador USB-C PD → entrada DC da placa; conversor para 5 V.
5. **Fechar.** Tampa da frente presa por 16 ímãs; ventilação na lateral alinhada com o cooler.

## Circuito pino a pino e lógica de estados

```
MCU: Placa de notebook Intel i7-1280P + Iris Xe, 32 GB DDR4 (projeto do Brux)

• Tela 1200×980 90 Hz [dsi]
    eDP  →  cabo flat eDP
• Placa de botões (Arduino Pro Micro como controle) [usb]
    USB  →  controle HID
• Bateria 5,4 Ah + carregador USB-C PD [pot]
    DC-IN  →  20 V PD
• SSD NVMe Crucial [usb]
    M.2  →  PCIe

Alimentação: bateria 5,4 Ah com carregador USB-C PD de 65 W ligado na entrada DC da placa do notebook.

Lógica (estados):
  ligar: Windows/SteamOS
  jogar: botões viram controle; joystick externo
  rosto: imagem do BMO quando ocioso
```

## Capacidades (vídeos)

- Joga videogame de verdade (PC i7) (fonte: v09 1:40)
- Botões e direcional como controle (fonte: v09 1:10)
- Rosto do BMO na tela (fonte: v09 1:20)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\bmo_brux. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
