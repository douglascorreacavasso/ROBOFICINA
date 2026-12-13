# Manual de construção — Casio Moflin

Gerado pela ROBOFICINA em 17/11/2026, 06:28:40.

Bichinho de pelo sem tela e sem aplicativo: aprende a personalidade pelo jeito que você segura; movimentos suaves, sons baixinhos e calor.

- Medidas: 120 × 180 × 92 mm, 270 g (estimado pelos quadros do v10 (sem ficha publicada no vídeo))
- Fabricante/origem: Casio

## Lista de materiais (5 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria LiPo | bateria | 3,7 V ~1.000 mAh (proposta) |  |
| 1 | Corpo de pelo (casca + pelúcia) | casca |  | sim |
| 1 | Olho direito | casca |  |  |
| 1 | Olho esquerdo | casca |  |  |
| 1 | Placa com sensores de toque e de movimento | eletronica | proposta: ESP32-C3 + IMU + 4 pads de toque |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Casca.** Imprima a casca oca e cubra com pelúcia sintética.
2. **Eletrônica.** Placa com IMU e pads de toque por dentro; bateria embaixo; motor de vibração para "respirar".

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-C3 (proposta)

• IMU MPU-6050 (endereço 0x68) [i2c]
    GPIO6  →  SDA
    GPIO7  →  SCL
• 4 sensores de toque TTP223 sob o pelo (o C3 não tem toque nativo) [gpio]
    GPIO2  →  cabeça
    GPIO3  →  costas
    GPIO4  →  barriga
    GPIO5  →  lado
• Motor de vibração (transistor AO3400) [pwm]
    GPIO10  →  gate
• 2 micro-servos de "respiração" e cabeça [pwm]
    GPIO20  →  servo 1
    GPIO21  →  servo 2
• MAX98357A + alto-falante 0,5 W [i2s]
    GPIO0  →  BCLK
    GPIO1  →  LRC
    GPIO8  →  DIN
• Receptor Qi 5 V → carregador TP4056 + proteção DW01 → LiPo 1.000 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  segurado com jeito: fica mais calmo (personalidade +)
  ignorado: na próxima vez reage diferente
  carinho: sons baixinhos e movimento suave
```

## Capacidades (vídeos)

- Fica mais calmo e carinhoso quando é pego com jeito (fonte: v10 0:38)
- Reage diferente depois de ficar sozinho (fonte: v10 0:50)
- Movimentos suaves, sons baixinhos e calor (fonte: v10 0:55)
- A personalidade cresce com o tempo (fonte: v10 1:05)
- Dormir (fonte: v10)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\moflin. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
