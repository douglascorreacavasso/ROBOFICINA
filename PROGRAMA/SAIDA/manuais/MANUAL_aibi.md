# Manual de construção — AIBI Pocket

Gerado pela ROBOFICINA em 17/11/2026, 06:28:18.

Bichinho de bolso: cabeça-tela que gira e inclina (câmera no ressalto do topo), corpinho com abas e ímã para prender na roupa, base de carga redonda.

- Medidas: 37 × 30 × 64 mm, 46 g (≈ caixa de fósforos; 46 g (guia Keyi); forma pelos quadros do v04 e v05)
- Fabricante/origem: Living.AI

## Lista de materiais (16 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria LiPo | bateria | 3,7 V ~300 mAh (não divulgada; 2–4 h) |  |
| 1 | Aba da frente D (capuz) | casca |  | sim |
| 1 | Aba da frente E (capuz) | casca |  | sim |
| 1 | Base de carga (dock) | casca | Ø46 × 9,5 mm | sim |
| 1 | Cabeça (TVzinha) | casca | 36,5 × 21 × 30 mm | sim |
| 1 | Corpo (estojo) | casca | 27 × 24 × 22 mm | sim |
| 1 | Pescoço giratório | casca |  | sim |
| 1 | Vidro preto da frente | casca |  |  |
| 1 | Faixa de luz da base | eletronica | LED RGB com difusor |  |
| 1 | Placa principal | eletronica | não divulgada; proposta: ESP32-S3 mini + radar 24 GHz |  |
| 1 | Porta USB-C | eletronica | carga 5 V |  |
| 1 | Ímã de neodímio 8×2 mm | fixacao | N52, Ø8 × 2 mm |  |
| 2 | Motor N20 com redução (30 RPM) | motor | 3–6 V, 30 RPM, eixo D 3 mm |  |
| 1 | Câmera de reconhecimento facial (no ressalto) | sensor | câmera no topo (gira com a cabeça) |  |
| 1 | Tela do rosto | tela | tela colorida ~1,3" (proposta: ST7789 240×135) |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Imprimir.** Dock, corpo, abas, pescoço e cabeça (bico 0,2 mm, camada 0,08 mm: peças pequenas). Vidro em acrílico.
2. **Corpo.** Bateria, ímã nas costas e motor do giro dentro do corpo; USB-C embaixo da frente; abas coladas.
3. **Cabeça.** Motor de inclinação, placa principal, câmera no ressalto do topo e a tela atrás do vidro.
4. **Juntar.** Encaixe a cabeça no pescoço giratório.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3-MINI-1 N8R2 (proposta)

• Tela 1,3" ST7789 240×135 [spi]
    GPIO21  →  SCL (clock)
    GPIO47  →  SDA (MOSI)
    GPIO14  →  CS
    GPIO48  →  DC
    EN  →  RST (junto com o reset do chip; libera o GPIO3 para o toque)
    GPIO45  →  BL (luz, PWM)
• Câmera OV2640 no ressalto (gira com a cabeça) [dvp]
    GPIO15  →  XCLK
    GPIO4  →  SIOD
    GPIO5  →  SIOC
    GPIO11  →  D0
    GPIO9  →  D1
    GPIO8  →  D2
    GPIO10  →  D3
    GPIO12  →  D4
    GPIO18  →  D5
    GPIO17  →  D6
    GPIO16  →  D7
    GPIO6  →  VSYNC
    GPIO7  →  HREF
    GPIO13  →  PCLK
• PCA9685 (16 canais PWM) — 2 servos (endereço 0x40) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
    CH0  →  servo 1 (sinal)
    CH1  →  servo 2 (sinal)
• Microfone MEMS INMP441 (I2S) [i2s]
    GPIO41  →  SCK
    GPIO42  →  WS
    GPIO39  →  SD
• MAX98357A + alto-falante 0,5 W (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• Toque capacitivo nativo (cabeça) [gpio]
    GPIO3  →  T3 cabeça
• IMU MPU-6050 (acelerômetro + giroscópio) (endereço 0x68) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• 12 LEDs WS2812-2020 [gpio]
    GPIO46  →  DIN
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo ~300 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  bolso: detecta o ímã/pocket → modo passeio, conta passos (IMU)
  toque duplo: raios/fogo
  sacudir: arco-íris
  de cabeça para baixo: reclama
  moedas: 100 passos = 1 moeda → comida/acessório
```

## Capacidades (vídeos)

- Acorda com carinho na cabeça (fonte: v04 1:10)
- Muitas reações ao toque na cabeça (fonte: v04 1:15)
- Toque duplo: fica irritado e solta raios/bolas de fogo (fonte: v04 1:20)
- Sacudido com força: vomita arco-íris (fonte: v04 1:25)
- De cabeça para baixo: reclama (fonte: v04 1:30)
- Diz a hora (fonte: v04 2:10)
- Diz o tempo (fonte: v04 2:05)
- Timer (fonte: v04 2:15)
- Tira foto (fonte: v04 2:20)
- Canta e dança (gira) (fonte: v04 2:40; v03 7:38)
- Passeio no bolso: olha tudo ao redor, conta passos (fonte: v04 3:00)
- Passos viram moedas e moedas compram comida (donut 2, estrela 1) (fonte: v04 4:00; 10:40)
- Fantasias: roupão de mago e orelhas de coelho (animação de coelho) (fonte: v04 5:30)
- Acende e apaga a luminária-estrela (fonte: v04 6:20)
- Lê cartas de tarô (fonte: v04 4:50)
- Briga com o EMO, faz as pazes e dançam juntos (fonte: v04 7:00)
- Despertador e lembrete de remédio (fonte: v05 2:26)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\aibi. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
