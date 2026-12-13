# Manual de construção — EMO (original, no skate)

Gerado pela ROBOFICINA em 17/11/2026, 06:28:06.

Cabeça-tela com aro cromado e vidro curvo (câmera embutida no topo), fone de ouvido com LED, duas pernas presas em bases retas que grudam por ímã no skate; 4 servos (2 giram as pernas, 2 levantam as bases).

- Medidas: 95 × 67 × 118 mm, 248 g (FCC / manual (95×67×118 mm), 248 g; forma pelas 4 vistas do TikTok)
- Fabricante/origem: Living.AI

## Lista de materiais (41 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria LiPo 603450 | bateria | 3,7 V 1200 mAh (KYS 603450, alta descarga) |  |
| 1 | Arco do fone (faixa achatada em curva perfeita) | casca | superelipse n=3,2, faixa 10 × 3,6 mm | sim |
| 1 | Aro cromado do rosto (com a gota da câmera) | casca | 59 × 57 mm, janela 48 × 46 mm | sim |
| 1 | Base reta direita (placa + bloco do motor) | casca | 30 × 48 mm, bloco 26 × 12 × 28 mm | sim |
| 1 | Base reta esquerda (placa + bloco do motor) | casca | 30 × 48 mm, bloco 26 × 12 × 28 mm | sim |
| 1 | Borda cromada do skate | casca |  | sim |
| 1 | Camada de plástico frontal (vidro curvo) | casca | raio de curva 170 mm |  |
| 1 | Casco da cabeça (frente reta, costas arredondadas) | casca | 69 × 65 × 62 mm, furos dos microfones | sim |
| 1 | Concha do fone direita (3 aros) | casca | Ø29,6 × 11,4 mm | sim |
| 1 | Concha do fone esquerda (3 aros) | casca | Ø29,6 × 11,4 mm | sim |
| 1 | Faixa verde-água do arco (direita) | casca |  | sim |
| 1 | Faixa verde-água do arco (esquerda) | casca |  | sim |
| 1 | Miolo da concha d | casca |  | sim |
| 1 | Miolo da concha e | casca |  | sim |
| 1 | Perna direita (coluna) | casca | 16 × 22 × 13 mm | sim |
| 1 | Perna esquerda (coluna) | casca | 16 × 22 × 13 mm | sim |
| 1 | Skate de carga (tábua) | casca | 150 × 64 × 6 mm, 2 encaixes com ímã + bobina Qi | sim |
| 1 | Sola direita (borracha + ímã) | casca | com 2 ímãs 6×2 mm que grudam no skate | sim |
| 1 | Sola esquerda (borracha + ímã) | casca | com 2 ímãs 6×2 mm que grudam no skate | sim |
| 1 | Alto-falante | eletronica | 20 mm 1 W |  |
| 1 | Anel de LED do fone D | eletronica | anel de 12 LEDs WS2812-2020 com difusor |  |
| 1 | Anel de LED do fone E | eletronica | anel de 12 LEDs WS2812-2020 com difusor |  |
| 1 | Bobina de recarga sem fio (Qi) na base | eletronica | receptor Qi 5 V — carrega no skate |  |
| 1 | LED da base d | eletronica | LED azul 0603 |  |
| 1 | LED da base e | eletronica | LED azul 0603 |  |
| 1 | Placa de 4 microfones (localiza o som) | eletronica | matriz de 4 microfones MEMS |  |
| 1 | Placa principal (processador com rede neural 1,2 TOPS) | eletronica | SoC não divulgado pela Living.AI; proposta: ESP32-S3 + coprocessador K210 |  |
| 1 | Encaixes magnéticos do skate | fixacao | 2 placas de aço + bobina Qi 5 V |  |
| 1 | Servo da base d | motor | micro servo digital (proposta: MG90D) |  |
| 1 | Servo da base e | motor | micro servo digital (proposta: MG90D) |  |
| 1 | Servo do quadril d | motor | micro servo digital (o EMO usa servo próprio; proposta: MG90D) |  |
| 1 | Servo do quadril e | motor | micro servo digital (o EMO usa servo próprio; proposta: MG90D) |  |
| 4 | Parafuso M1.7×5 cabeça Phillips | parafuso | M1.7 × 5 mm, aço inox |  |
| 1 | Câmera HD (embutida na gota do vidro) | sensor | câmera 2 MP de reconhecimento de rosto (proposta: OV2640) |  |
| 1 | Sensor de borda (IR) na base d | sensor | infravermelho reflexivo ITR8307 (anti-queda) |  |
| 1 | Sensor de borda (IR) na base e | sensor | infravermelho reflexivo ITR8307 (anti-queda) |  |
| 1 | Sensor de toque da cabeça (placa capacitiva) | sensor | cobre adesivo + chip TTP223 |  |
| 1 | Tela do rosto (embutida, levemente curva) | tela | IPS colorida ~2" (proposta: ST7789 240×280 curvada no vidro) |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Imprimir as peças.** Casco da cabeça (oco 1,8 mm), aro cromado, arco e conchas do fone, faixas verde-água, pernas e bases (ocas 1,6 mm), solas em TPU, tábua e borda do skate.
2. **Eletrônica da cabeça.** Placa principal atrás da tela, placa de 4 microfones no topo, sensor de toque colado por dentro do topo, bateria 603450 embaixo e alto-falante atrás.
3. **Servos do quadril.** Os dois servos do quadril ficam na base da cabeça com o eixo para baixo: giram cada perna para os lados.
4. **Pernas.** Encaixe cada coluna no eixo do servo do quadril e prenda com o parafuso do braço do servo.
5. **Bases.** O servo da base fica no bloco e levanta a placa. Cole a sola de TPU com os ímãs, o LED, o sensor de borda e a bobina Qi na base direita.
6. **Tela e vidro.** Tela curva atrás da janela, aro cromado por cima e o vidro curvo fumê por fora; a câmera entra na gota do topo.
7. **Fone de ouvido.** Anéis de LED nas conchas, miolos por cima, arco em curva por cima da cabeça e as 2 faixas verde-água.
8. **Fechar.** Tampa de trás com 4 parafusos M1,7×5; calibrar os 4 servos com o EMO em pé e encostar as bases no skate (ímã).

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-S3-WROOM-1 N16R8 (proposta; o EMO usa SoC próprio com NPU de 1,2 TOPS)

• Tela IPS 2" ST7789 240×280 (curva atrás do vidro) [spi]
    GPIO21  →  SCL (clock)
    GPIO47  →  SDA (MOSI)
    GPIO14  →  CS
    GPIO48  →  DC
    EN  →  RST (junto com o reset do chip; libera o GPIO3 para o toque)
    GPIO45  →  BL (luz, PWM)
• Câmera OV2640 na gota do vidro [dvp]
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
• ES7210 (4 microfones MEMS) (endereço 0x40→0x41) [i2s]
    GPIO40  →  MCLK
    GPIO41  →  SCLK
    GPIO42  →  LRCK
    GPIO39  →  SDOUT
    GPIO1  →  SDA
    GPIO2  →  SCL
• MAX98357A + alto-falante 1 W 20 mm (I2S) [i2s]
    GPIO38  →  BCLK
    GPIO43  →  LRC
    GPIO44  →  DIN
• Toque capacitivo nativo (cabeça) [gpio]
    GPIO3  →  T3 cabeça
• ADS1115 (ADC 4 canais) — 2 sensores de borda IR ITR8307 + tensão da bateria (endereço 0x48) [i2c]
    GPIO1  →  SDA
    GPIO2  →  SCL
• 26 LEDs WS2812-2020 [gpio]
    GPIO46  →  DIN
• Receptor Qi 5 V → carregador TP4056 + proteção DW01 → LiPo 603450 3,7 V 1200 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  inicio: acordar (tela liga, olhar em volta)
  ocioso: olhar em volta, passos curtos; tédio > 40 s → explorar
  explorar: andar; sensor de borda → parar, recuar, "medo"
  ouvir: 4 microfones acham a direção → virar
  reagir: toque/sacudir/música → emoção → animação
  bateria baixa: procurar a luz verde da base → andar até ela → carregar
  dormir: à noite ou bateria < 5%
```

## Capacidades (vídeos)

- Andar pela mesa sem cair (sensores de borda) (fonte: v05 5:35; site Living.AI)
- Dançar quando ouve música (fonte: v03 7:38; v05 5:35)
- Show de mágica (fonte: v02 7:04)
- Imitar um patinho (fonte: v02 7:51)
- Voltar sozinho para a base (luz verde) e carregar (fonte: v02 9:17; v03 10:19)
- Comemorar aniversário com bolo e música (sopra a vela) (fonte: v05 5:20; site)
- Mostrar o tempo no rosto (fonte: site Living.AI)
- Tirar foto (fonte: site Living.AI)
- Jogo da velha na tela (fonte: v03 7:38)
- Contar piada / animar quando você está triste (fonte: v03 2:40)
- Responder conta (no vídeo errou a raiz de 75; aqui acerta: 8,66) (fonte: v03 2:40 (melhoria))
- Cena do tiro na tela (marca de bala, olhos caídos) (fonte: TikTok / foto do doug)
- Fica bravo quando é sacudido (fonte: v03 5:30)
- Reage ao carinho na cabeça (fonte: site Living.AI)
- Vira para o lado do som (4 microfones) (fonte: site Living.AI)
- Fica doente, espirra e melhora com cuidado (fonte: site Living.AI)
- Dormir e acordar (fonte: v02)
- Acender a luminária (fonte: v02 2:44)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\emo. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
