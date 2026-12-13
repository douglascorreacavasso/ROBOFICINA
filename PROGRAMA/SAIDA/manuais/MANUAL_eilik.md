# Manual de construção — Eilik

Gerado pela ROBOFICINA em 17/11/2026, 06:28:10.

Corpinho em forma de ovo sobre base redonda, cabeça com viseira oval e tela OLED 128×64, dois bracinhos curvos que giram no ombro; 4 servos EM3 (cintura, tronco e braços).

- Medidas: 108 × 105 × 133 mm, 230 g (ficha Energize Lab (108×105×133 mm, 230 g); forma pela foto do doug)
- Fabricante/origem: Energize Lab

## Lista de materiais (25 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria LiPo | bateria | 3,7 V 450 mAh (~1,5 h de uso) |  |
| 1 | Base redonda (carrega pelo USB-C) | casca | Ø109 × 7 mm | sim |
| 1 | Bracinho curvo direito | casca | 34 mm, banana achatada | sim |
| 1 | Bracinho curvo esquerdo | casca | 34 mm, banana achatada | sim |
| 1 | Cabeça (capacete) | casca | 59 × 53 × 55 mm | sim |
| 1 | Corpo (casca em forma de ovo) | casca | Ø56 × 61 mm | sim |
| 1 | Gola verde-água com a gota do peito | casca |  | sim |
| 1 | Lado de dentro verde-água do bracinho d | casca |  | sim |
| 1 | Lado de dentro verde-água do bracinho e | casca |  | sim |
| 1 | Miolo da orelha d | casca |  | sim |
| 1 | Miolo da orelha e | casca |  | sim |
| 1 | Orelha D (disco) | casca |  | sim |
| 1 | Orelha E (disco) | casca |  | sim |
| 1 | Topete verde-água | casca |  | sim |
| 1 | Viseira preta oval (acrílico curvo) | casca |  |  |
| 1 | Alto-falante 3 W | eletronica | 3 W |  |
| 1 | Placa principal (MCU, modelo não divulgado) | eletronica | proposta ROBOFICINA: ESP32-S3 (Wi-Fi + Bluetooth) |  |
| 1 | Servo da cintura | motor | servo EM3 (proposta: MG90S) |  |
| 1 | Servo do braço d | motor | servo EM3 com embreagem de sobrecarga (proposta: SG90 com embreagem) |  |
| 1 | Servo do braço e | motor | servo EM3 com embreagem de sobrecarga (proposta: SG90 com embreagem) |  |
| 1 | Servo do tronco | motor | servo EM3 (proposta: MG90S) |  |
| 1 | Sensor de toque da barriga | sensor | pad capacitivo + TTP223 |  |
| 1 | Sensor de toque das costas | sensor | pad capacitivo + TTP223 |  |
| 1 | Sensor infravermelho (pontinho da barriga) | sensor | IR de presença |  |
| 1 | Tela OLED do rosto (atrás da viseira) | tela | OLED 1,54" 128×64 (SSD1309) |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Imprimir.** Base, corpo, gola, cabeça, topete, orelhas e bracinhos (ocos 1,6 mm onde marcado). Viseira em acrílico termoformado.
2. **Servos.** Servo da cintura preso na base (eixo para cima); servo do tronco acima dele; um servo em cada ombro (os bracinhos só giram ali).
3. **Eletrônica.** Bateria 450 mAh nas costas, placa principal na frente, pads de toque por dentro da barriga e das costas, alto-falante embaixo, IR no pontinho da barriga.
4. **Bracinhos.** Encaixe cada bracinho curvo no eixo do servo do ombro.
5. **Cabeça.** Tela OLED atrás da viseira; pad de toque no topo; orelhas nos lados.
6. **Fechar.** Encaixe a cabeça no tronco e a gola por cima.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3-WROOM-1 N8 (proposta; placa do Eilik não divulgada)

• OLED 1,54" SSD1309 128×64 (I2C) (endereço 0x3C) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• PCA9685 (16 canais PWM) — 4 servos (endereço 0x40) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
    CH0  →  servo 1 (sinal)
    CH1  →  servo 2 (sinal)
    CH2  →  servo 3 (sinal)
    CH3  →  servo 4 (sinal)
• Toque capacitivo nativo (cabeça, barriga, costas) [gpio]
    GPIO3  →  T3 cabeça
    GPIO14  →  T14 barriga
    GPIO12  →  T12 costas
• IMU MPU-6050 (acelerômetro + giroscópio) (endereço 0x68) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• MAX98357A + alto-falante 3 W (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• ADS1115 (ADC 4 canais) — IR de presença + tensão da bateria (endereço 0x48) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo 3,7 V 450 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  ocioso: piscar, olhar; humor do dia sorteado
  toque: cabeça → feliz; barriga → cócegas; costas → relaxa
  sacudir: IMU > 2 g → bravo
  levantar: IMU sem apoio → medo de altura
  dois Eiliks: conversa por BLE e briga/conversa
  tédio: brinca sozinho
```

## Capacidades (vídeos)

- Carinho na cabeça: fica feliz (fonte: v05 7:01)
- Toque na barriga: cócegas (fonte: v05 7:01)
- Toque nas costas: relaxa (fonte: v05 7:01)
- Fica bravo se for sacudido (fonte: v05 7:10)
- Morre de medo de altura quando tirado da mesa (fonte: v05 7:10)
- Dois Eiliks conversam e brigam sozinhos (fonte: v05 7:15; v10 1:25)
- Gargalhada (olhinhos fechados e boca aberta) (fonte: foto do doug)
- Dança (fonte: v10 1:25)
- Minijogos (fonte: v10 1:25)
- Parado, ele se entretém sozinho (fonte: v10 1:25)
- Dias bons e dias ranzinzas (humor muda) (fonte: v05 7:05; v10)
- Fica atento quando alguém fala perto (fonte: v10 1:25)
- Dormir (fonte: loja Energize Lab)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\eilik_branco. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
