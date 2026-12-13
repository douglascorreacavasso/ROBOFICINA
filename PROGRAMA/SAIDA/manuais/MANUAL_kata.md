# Manual de construção — SwitchBot KATA Friends

Gerado pela ROBOFICINA em 17/11/2026, 06:28:51.

Bichinho de pelo branco em forma de ovo, sobre rodas: máscara cinza com olhos de tela azuis e câmera no nariz. Muda com o tempo: no começo é curioso e tímido, depois aprende a rotina e fica mais próximo.

- Medidas: 156 × 144 × 225 mm, 900 g (estimado pelos quadros do v10 (altura do joelho da moça sentada no chão))
- Fabricante/origem: SwitchBot

## Lista de materiais (14 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria LiPo | bateria | 3,7 V ~2.000 mAh (proposta) |  |
| 1 | Base com rodas | casca |  | sim |
| 1 | Corpo de pelo (ovo com orelhinhas) | casca |  | sim |
| 1 | Máscara cinza do rosto (pelo curto) | casca |  |  |
| 1 | Pupila D | casca |  |  |
| 1 | Pupila E | casca |  |  |
| 1 | Roda direita | casca |  | sim |
| 1 | Roda esquerda | casca |  | sim |
| 1 | Placa principal | eletronica | proposta: ESP32-S3 + câmera + IMU |  |
| 1 | Ponte H dos motores das rodas | eletronica | DRV8833 + 2 motores N20 |  |
| 1 | Rodinha boba (atrás) | mecanica | esfera de 16 mm |  |
| 1 | Narizinho (lente da câmera) | sensor | câmera OV2640 atrás do nariz |  |
| 1 | Olho de tela D (azul) | tela | tela redonda GC9A01 (proposta) |  |
| 1 | Olho de tela E (azul) | tela | tela redonda GC9A01 (proposta) |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Base.** Imprima a base, coloque os 2 motores N20 com as rodas de TPU e a rodinha boba atrás.
2. **Casca.** Casca oca do ovo coberta de pelúcia branca; máscara de pelúcia cinza curta no rosto.
3. **Olhos e nariz.** 2 telas redondas atrás de lentes; câmera atrás do nariz preto.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3-WROOM-1 N16R8 (proposta; a SwitchBot não publica a placa)

• Câmera OV2640 atrás do nariz [dvp]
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
• 2 telas redondas GC9A01 1,28" (olhos azuis) [spi]
    GPIO21  →  SCL
    GPIO47  →  SDA
    GPIO14  →  CS olho E
    GPIO3  →  CS olho D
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
• IMU MPU-6050 (acelerômetro + giroscópio) (endereço 0x68) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• PCA9685 → DRV8833 (2 motores N20 das rodas) (endereço 0x40) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
    CH0  →  AIN1
    CH1  →  AIN2
    CH2  →  BIN1
    CH3  →  BIN2
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo 3,7 V 2.000 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  semana 1: curioso e tímido: olha de longe, chega devagar
  rotina: aprende os horários da casa e vai até a pessoa
  carinho: olhos fecham contentes; chega mais perto
  depois: fica mais próximo e brincalhão
  bateria baixa: volta para a base
```

## Capacidades (vídeos)

- Muda com o passar das semanas (tímido → próximo) (fonte: v10 5:50)
- Aprende sua rotina (fonte: v10 6:00)
- Carinho na cabeça (fonte: v10 q_0184)
- Anda pela casa sobre rodas (fonte: v10 q_0182)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\kata. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
