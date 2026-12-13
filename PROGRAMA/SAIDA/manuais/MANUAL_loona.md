# Manual de construção — Loona

Gerado pela ROBOFICINA em 17/11/2026, 06:28:21.

Pet de chão: senta para conversar e carregar; deita para a frente e anda nas 4 rodas. Rosto preto oval (LCD 2,4"), orelhas giratórias, sensor ToF no peito e sensores laterais.

- Medidas: 210 × 172 × 172 mm, 1100 g (ficha KEYi Tech (21 × 17,2 × 17,2 cm deitada, 1,1 kg); forma pelos quadros do v05/v10)
- Fabricante/origem: KEYi Tech

## Lista de materiais (25 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria de lítio | bateria | 7,4 V ~2.500 mAh (proposta; não divulgada) |  |
| 1 | Braço da frente d | casca |  | sim |
| 1 | Braço da frente e | casca |  | sim |
| 1 | Cabeça (capacete) | casca | 92 × 80 × 84 mm | sim |
| 1 | Eixo da orelha d | casca |  | sim |
| 1 | Eixo da orelha e | casca |  | sim |
| 1 | Orelha d (giratória) | casca |  | sim |
| 1 | Orelha e (giratória) | casca |  | sim |
| 1 | Perna de trás d | casca |  | sim |
| 1 | Perna de trás e | casca |  | sim |
| 1 | Tronco (casca) | casca | 64 × 58 × 60 mm | sim |
| 1 | Vidro preto oval do rosto | casca |  |  |
| 1 | IMU (acelerômetro + giroscópio 3 eixos) | eletronica | MPU-6050 ou similar |  |
| 1 | Placa principal (4 núcleos A53 + BPU 5 TOPS) | eletronica | quad-core Cortex-A53 1,5 GHz + BPU dual 5 TOPS |  |
| 1 | Motor da orelha d | motor | motor DC escovado com redução + encoder |  |
| 1 | Motor da orelha e | motor | motor DC escovado com redução + encoder |  |
| 1 | Roda da frente d com motor brushless | motor | Ø54 × 21 mm, motor brushless de rotor externo |  |
| 1 | Roda da frente e com motor brushless | motor | Ø54 × 21 mm, motor brushless de rotor externo |  |
| 1 | Roda de trás d | motor | Ø46 × 18 mm, livre |  |
| 1 | Roda de trás e | motor | Ø46 × 18 mm, livre |  |
| 1 | Câmera RGB 720p | sensor | HD 720p |  |
| 1 | Sensor 3D ToF do peito (distância/obstáculos) | sensor | ToF 3D + microfone |  |
| 1 | Sensor lateral d (infravermelho de borda) | sensor | IR anti-queda |  |
| 1 | Sensor lateral e (infravermelho de borda) | sensor | IR anti-queda |  |
| 1 | Tela LCD do rosto | tela | LCD 2,4" (320×240) atrás do vidro |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Imprimir.** Cabeça, tronco, braços e pernas (PETG ocos), orelhas e eixos; cubos das rodas. Vidro do rosto em acrílico.
2. **Rodas.** Motores brushless de rotor externo nas rodas da frente; rodas de trás livres no eixo traseiro (onde ela gira para deitar).
3. **Tronco.** Bateria, IMU, sensor ToF no peito e sensores IR nas laterais; servo de deitar no eixo traseiro.
4. **Braços.** Braços da frente nos servos dos ombros (levantam as rodas como patas).
5. **Cabeça.** Placa principal, câmera, tela 2,4" atrás do vidro e os dois motores das orelhas giratórias.

## Circuito pino a pino e lógica de estados

```
MCU: Processador quad-core A53 + BPU 5 TOPS (como a Loona) + ESP32-S3 para motores e sensores (proposta)

• LCD 2,4" 320×240 [spi]
    GPIO21  →  SCL (clock)
    GPIO47  →  SDA (MOSI)
    GPIO14  →  CS
    GPIO48  →  DC
    EN  →  RST (junto com o reset do chip; libera o GPIO3 para o toque)
    GPIO45  →  BL (luz, PWM)
• Câmera 720p [dvp]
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
• PCA9685 (16 canais PWM) — 4 servos (endereço 0x40) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
    CH0  →  servo 1 (sinal)
    CH1  →  servo 2 (sinal)
    CH2  →  servo 3 (sinal)
    CH3  →  servo 4 (sinal)
• 2 ESC dos motores brushless das rodas (sinal de servo) [pwm]
    PCA9685 CH4  →  ESC roda esquerda
    PCA9685 CH5  →  ESC roda direita
• IMU MPU-6050 (acelerômetro + giroscópio) (endereço 0x68) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• ES7210 (4 microfones MEMS) (endereço 0x40→0x41) [i2s]
    GPIO40  →  MCLK
    GPIO41  →  SCLK
    GPIO42  →  LRCK
    GPIO39  →  SDOUT
    GPIO1  →  SDA
    GPIO2  →  SCL
• MAX98357A + alto-falante 2 W (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• ADS1115 (ADC 4 canais) — ToF do peito (VL53L5CX por I2C 0x29) + 2 IR laterais + bateria (endereço 0x48) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• USB-C 5 V → carregador TP4056 + proteção DW01 → Li-ion 2S 7,4 V 2.500 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  sentada: conversa, carrega na base
  deitar: servo do eixo traseiro → 4 rodas no chão
  correr: equilíbrio pela IMU; ToF desvia de obstáculos
  perseguir bola: câmera acha a bola → segue
  vigiar: câmera transmitida pelo app
```

## Capacidades (vídeos)

- Deita e corre pela casa sozinha (fonte: v05 3:37)
- Persegue brinquedos (bola) (fonte: v05 3:37)
- Reconhece gestos com a câmera (fonte: v05 3:42)
- Reações de cachorrinho/gatinho carente (fonte: v05 3:47)
- Conversa por voz (fonte: v05 3:52)
- Monitor de segurança: câmera controlada pelo celular (fonte: v05 3:56)
- Segue você com os olhos e inclina a cabeça (fonte: v10 3:04)
- Fica empolgada quando você volta (fonte: v10 3:04)
- Gira as orelhas (fonte: quadros v05)
- Senta na base para carregar (fonte: v05 q_0097)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\loona. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
