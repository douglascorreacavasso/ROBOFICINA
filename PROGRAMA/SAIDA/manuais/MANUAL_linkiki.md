# Manual de construção — Linkiki

Gerado pela ROBOFICINA em 17/11/2026, 06:28:47.

Bolinha de pelo verde-água com orelhinhas e olhos que brilham; lembra das conversas e continua de onde parou.

- Medidas: 95 × 90 × 108 mm, 200 g (estimado pelos quadros do v10)
- Fabricante/origem: Linke.ai

## Lista de materiais (4 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Corpo de pelo com orelhas | casca |  | sim |
| 1 | Olho luminoso D | casca |  |  |
| 1 | Olho luminoso E | casca |  |  |
| 1 | Placa com microfone e memória | eletronica | proposta: ESP32-S3 + 8 MB PSRAM + microfone |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Casca.** Casca oca coberta de pelúcia verde-água; olhos de acrílico com LED atrás.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3 + 8 MB PSRAM (proposta)

• Microfone MEMS INMP441 (I2S) [i2s]
    GPIO41  →  SCK
    GPIO42  →  WS
    GPIO39  →  SD
• MAX98357A + alto-falante 1 W (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• 2 LEDs WS2812-2020 [gpio]
    GPIO46  →  DIN
• Toque capacitivo nativo (pelo) [gpio]
    GPIO3  →  T3 cabeça
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo 800 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  conversa: guarda o assunto na memória
  voltar: retoma de onde parou
```

## Capacidades (vídeos)

- Lembra o que você contou e continua a conversa (fonte: v10 5:08)
- Conversa (fonte: v10 5:15)
- Carinho (fonte: v10)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\linkiki. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
