# Manual de construção — Pophie

Gerado pela ROBOFICINA em 17/11/2026, 06:28:55.

"Forma de vida de IA": cabeça de pelo com olhos de tela grandes estilo anime e corpo de joão-bobo rosa; responde ao toque e no tempo certo da conversa.

- Medidas: 95 × 85 × 120 mm, 300 g (estimado pelos quadros do v10)
- Fabricante/origem: Pophie

## Lista de materiais (6 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Cabeça de pelo com orelhas | casca |  | sim |
| 1 | Corpo de joão-bobo (rosa) | casca |  | sim |
| 1 | Narizinho | casca |  |  |
| 1 | Olho de tela D | casca |  |  |
| 1 | Olho de tela E | casca |  |  |
| 1 | Placa com 2 telas redondas | eletronica | proposta: ESP32-S3 + 2 × GC9A01 1,28" |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Corpo.** Corpo rosa oco com chumbinho embaixo (joão-bobo).
2. **Cabeça.** Casca de pelúcia; 2 telas redondas nos olhos; servo de giro no pescoço.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3 (proposta)

• 2 telas redondas GC9A01 1,28" (olhos) [spi]
    GPIO21  →  SCL
    GPIO47  →  SDA
    GPIO14  →  CS olho E
    GPIO13  →  CS olho D
    GPIO48  →  DC
    EN  →  RST (os dois)
    GPIO45  →  BL
• Microfone MEMS INMP441 (I2S) [i2s]
    GPIO41  →  SCK
    GPIO42  →  WS
    GPIO39  →  SD
• MAX98357A + alto-falante 1 W (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• Servo SG90 (cabeça) [pwm]
    GPIO4  →  sinal
• Toque capacitivo nativo (cabeça) [gpio]
    GPIO3  →  T3 cabeça
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo 1.000 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  toque: responde
  conversa: espera sua vez de falar
  tempo: personalidade vai se formando
```

## Capacidades (vídeos)

- Responde ao toque (fonte: v10 7:15)
- Conversa no tempo certo (fonte: v10 7:20)
- Vai ficando "mais ela mesma" com o tempo (fonte: v10 7:25)
- Balança como joão-bobo (fonte: quadros v10)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\pophie. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
