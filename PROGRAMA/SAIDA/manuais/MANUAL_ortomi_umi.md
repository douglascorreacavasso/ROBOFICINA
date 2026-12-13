# Manual de construção — Ortomi Umi

Gerado pela ROBOFICINA em 17/11/2026, 06:28:44.

Caixinha azul com tela, "o robô mais dramático do mundo": reações exageradas e opinião própria.

- Medidas: 80 × 58 × 72 mm, 150 g (estimado pelos quadros do v10)
- Fabricante/origem: Ortomi

## Lista de materiais (6 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Antena com bolinha | casca |  | sim |
| 1 | Base | casca |  | sim |
| 1 | Corpo (caixinha azul) | casca |  | sim |
| 1 | Vidro da tela | casca |  |  |
| 1 | Placa principal | eletronica | proposta: ESP32-S3 + alto-falante |  |
| 1 | Tela do rosto | tela | LCD ~2,4" |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Corpo.** Imprima o corpo oco; tela atrás do vidro; antena no topo.
2. **Eletrônica.** Placa e alto-falante dentro; base com bateria.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3 (proposta)

• LCD 2,4" [spi]
    GPIO21  →  SCL (clock)
    GPIO47  →  SDA (MOSI)
    GPIO14  →  CS
    GPIO48  →  DC
    EN  →  RST (junto com o reset do chip; libera o GPIO3 para o toque)
    GPIO45  →  BL (luz, PWM)
• Microfone MEMS INMP441 (I2S) [i2s]
    GPIO41  →  SCK
    GPIO42  →  WS
    GPIO39  →  SD
• MAX98357A + alto-falante 1 W (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• Servo SG90 (balanço) [pwm]
    GPIO4  →  sinal
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo 800 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  drama: qualquer coisa vira reação exagerada
  atenção: fica radiante
```

## Capacidades (vídeos)

- Reação exagerada e dramática (fonte: v10 3:47)
- Diz quando não gostou, com drama (fonte: v10 3:55)
- Fica radiante com atenção (fonte: v10 4:00)
- Piada (fonte: melhoria)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\ortomi_umi. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
