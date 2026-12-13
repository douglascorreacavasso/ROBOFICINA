# Manual de construção — Mini WALL-E (HVT Lab)

Gerado pela ROBOFICINA em 17/11/2026, 06:28:32.

Estrutura de tubo de latão 1,5 mm soldada, esteiras de corrente de fidget spinner, 2 motores com engrenagens, XIAO ESP32-S3 Sense, tela TFT 1,54".

- Medidas: 62 × 66 × 66 mm, 95 g (esboço do vídeo (travessas de 3,2 cm, altura ~6 cm) + proporção dos quadros)
- Fabricante/origem: HVT Lab / huyvector.org

## Lista de materiais (22 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Pilha de lítio 3,7 V (deitada no alto, entra pelo lado) | bateria | Li-ion 10440 ~350 mAh (uma só, como no vídeo q_0181) |  |
| 1 | Estrutura de tubo de latão (2 hexágonos + 8 travessas de 3,2 cm) | casca | molde A4 em tamanho real (huyvector.org) |  |
| 1 | Haste de latão da câmera | casca |  |  |
| 1 | Alto-falante ultrafino 20×14 mm | eletronica | 8 Ω 1 W |  |
| 1 | Amplificador MAX98357A (I2S) | eletronica | 3 W classe D |  |
| 1 | Chave liga/desliga | eletronica | chave deslizante SS12D00 |  |
| 1 | Driver de motor mini L298N | eletronica | ponte H dupla, 1,5 A |  |
| 1 | Fiação de fio de latão 1 mm (terra soldado na estrutura) | eletronica | fio de latão nu 1 mm |  |
| 1 | Módulo de carga (power bank, saída 5 V) | eletronica | TP4056 + boost 5 V |  |
| 1 | Seeed XIAO ESP32-S3 Sense | eletronica | ESP32-S3, 8 MB PSRAM, microfone embutido |  |
| 2 | Engrenagem 12 dentes módulo 0.5 | engrenagem | m=0.5, z=12, Ø7.0 mm, 3 mm |  |
| 2 | Engrenagem 24 dentes módulo 0.5 | engrenagem | m=0.5, z=24, Ø13.0 mm, 3 mm |  |
| 1 | Corrente d (corrente de rolos do fidget spinner) | motor | corrente de bicicleta em miniatura, dourada, em volta de 2 catracas |  |
| 1 | Corrente e (corrente de rolos do fidget spinner) | motor | corrente de bicicleta em miniatura, dourada, em volta de 2 catracas |  |
| 2 | Motor N20 com redução (68 RPM) | motor | 3–6 V, 68 RPM, eixo D 3 mm |  |
| 1 | Eixo da esteira d (tubo de latão 4 mm) | parafuso | 2 pedaços de tubo 4 mm soldados |  |
| 1 | Eixo da esteira e (tubo de latão 4 mm) | parafuso | 2 pedaços de tubo 4 mm soldados |  |
| 1 | Câmera OV3660 (da XIAO Sense) | sensor | 3 MP, virada para a frente e um pouco para cima, na altura dos olhos |  |
| 1 | Tela TFT 1,54" (rosto + legenda) | tela | TFT 1,54" 240×240 ST7789 (PCB recortada) |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Molde.** Imprima o molde A4 em tamanho real e dobre o tubo de latão 1,5 mm por cima das linhas. Faça 2 hexágonos iguais.
2. **Soldar a estrutura.** Corte 8 pedaços de 3,2 cm; solde 7 nas dobras de um hexágono, junte o outro lado e solde a última no topo (fluxo antes).
3. **Esteiras.** Desmonte o fidget spinner de corrente; estanhe a barra do eixo e solde 2 pedaços de tubo de 4 mm (espelhado do outro lado).
4. **Motores.** Alargue o furo da engrenagem grande e cole no eixo do motor; solde (ou cole) os 2 motores na estrutura.
5. **Tela + placa.** Separe a tela da PCB sem danificar o flat, recorte a PCB, monte a XIAO atrás da tela, o alto-falante atrás e empilhe como hambúrguer; solde o terra primeiro, incline a tela para cima.
6. **Firmware.** Ligue no computador e grave o firmware pelo instalador (huyvector.github.io/wall-e-ai-installer); configure Wi-Fi, idioma, voz e personalidade.
7. **Energia.** Módulo de carga com saída 5 V ligado à XIAO por uma chave; 2 baterias tipo AAA em paralelo.
8. **Câmera e esteiras.** Câmera inclinada para cima na altura dos olhos, moldura de latão; por último encaixe as esteiras.

## Circuito pino a pino e lógica de estados

```
MCU: Seeed XIAO ESP32-S3 Sense (câmera OV3660 e microfone já na placa) — projeto do HVT Lab

• TFT 1,54" ST7789 240×240 (PCB recortada) [spi]
    D8 (GPIO7)  →  SCL
    D10 (GPIO9)  →  SDA
    D7 (GPIO44)  →  CS
    D6 (GPIO43)  →  DC
    3V3  →  RST (preso no 3V3)
    3V3  →  BL
• MAX98357A + alto-falante 20×14 mm [i2s]
    D0 (GPIO1)  →  BCLK
    D1 (GPIO2)  →  LRC
    D2 (GPIO3)  →  DIN
• Mini L298N (2 motores N20 das esteiras) [pwm]
    D3 (GPIO4)  →  IN1
    D4 (GPIO5)  →  IN2
    D5 (GPIO6)  →  IN3
    D9 (GPIO8)  →  IN4
• Módulo de carga (TP4056 + 5 V) → chave → 5V da XIAO; 1 pilha 3,7 V [pot]
    5V  →  saída 5 V pela chave
    GND  →  terra = estrutura de latão

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  configurar: modo Wi-Fi do firmware: idioma, voz, personalidade
  ouvir: microfone da XIAO → servidor de IA do firmware
  agir: comandos de fala viram movimentos (vir, girar, dançar)
  olhar: foto pela câmera → descrição
  dormir: "vá dormir" → suspensão
```

## Capacidades (vídeos)

- "Venha aqui": vai até você (fonte: v06 0:10)
- Acena para todo mundo (fonte: v06 0:20)
- Dança: gira para a esquerda e direita, passinho para frente e para trás (fonte: v06 12:40)
- Vai para a frente e gira (fonte: v06 12:55)
- "Olhe para mim": tira foto e descreve o que vê (fonte: v06 0:40; 13:10)
- Conta piada (pergunta antes se a pessoa quer) (fonte: v06 1:10)
- Diz o tempo e a sensação térmica (fonte: v06 1:40)
- Fala qualquer idioma (aqui: português com jeito brasileiro) (fonte: v06 0:25)
- "Afaste-se e vá dormir": modo de suspensão (fonte: v06 13:30)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): nenhuma (estrutura de fio de latão). Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
