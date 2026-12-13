# Manual de construção — LOOI

Gerado pela ROBOFICINA em 17/11/2026, 06:28:25.

Base tipo tanquinho com esteiras; atrás, uma torre com disco magnético inclinado (MagSafe + carga 10 W) onde o celular encaixa e vira rosto, câmera e cérebro.

- Medidas: 110 × 98 × 110 mm, 385 g (ficha (110 × 98 × 110 mm, 385 g, bateria 6.000 mAh); forma pelos quadros do v05)
- Fabricante/origem: TangibleFuture

## Lista de materiais (16 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria LiPo | bateria | 6.000 mAh (também carrega o celular sem fio 10 W) |  |
| 1 | Chassi do tanquinho | casca | 58 × 32 × 80 mm | sim |
| 1 | Faixa azul da torre (subcamada) | casca | acabamento azul |  |
| 1 | Tampa cinza da esteira d | casca |  | sim |
| 1 | Tampa cinza da esteira e | casca |  | sim |
| 1 | Torre traseira (plataforma do celular) | casca |  | sim |
| 1 | Barra de luz frontal | eletronica | LED azul com difusor |  |
| 1 | Celular (o rosto e o cérebro do LOOI) | eletronica | iOS 17+ / Android 12+, o seu celular |  |
| 1 | Disco magnético (MagSafe) com bobina de carga | eletronica | ímãs em anel + bobina Qi 10 W |  |
| 1 | Placa de controle (motores + Bluetooth) | eletronica | proposta: ESP32-C3 + driver DRV8833 |  |
| 1 | Esteira d (borracha) | motor | esteira de borracha sobre 2 rodas, motor N20 dentro |  |
| 1 | Esteira e (borracha) | motor | esteira de borracha sobre 2 rodas, motor N20 dentro |  |
| 2 | Motor N20 com redução (120 RPM) | motor | 3–6 V, 120 RPM, eixo D 3 mm |  |
| 1 | Servo da plataforma | motor | micro servo metálico (proposta: MG90S) |  |
| 1 | Tela do celular | tela | a tela do seu celular |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Imprimir.** Chassi, torre e tampas das esteiras (PETG). Esteiras de borracha prontas (ou TPU 85A).
2. **Motores.** Dois motores N20 com rodas dentro das esteiras; driver na placa de controle.
3. **Bateria.** Bateria 6.000 mAh no fundo do chassi.
4. **Plataforma.** Servo na torre; disco magnético com bobina Qi no eixo (inclina para a frente e para trás).
5. **Celular.** Encoste o celular no disco (ímã) e abra o aplicativo do rosto.

## Circuito pino a pino e lógica de estados

```
MCU: ESP32-C3 (proposta) + o celular (rosto, câmera e IA pelo app)

• DRV8833 (2 motores N20 das esteiras) [pwm]
    GPIO2  →  AIN1
    GPIO3  →  AIN2
    GPIO4  →  BIN1
    GPIO5  →  BIN2
• Servo SG90 da inclinação do suporte [pwm]
    GPIO10  →  sinal
• 8 LEDs WS2812 (faixa azul de baixo) [gpio]
    GPIO8  →  DIN
• Bobina Qi 10 W transmissora (carrega o celular) [pot]
    5V  →  TX Qi
    GND  →  terra
• USB-C 5 V → carregador TP4056 + proteção DW01 → LiPo 6.000 mAh [pot]
    3V3  →  regulador AP2112K-3.3 (saída)
    GND  →  terra comum

Alimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.

Lógica (estados):
  celular conectado: app via BLE manda: mover, inclinar, cor da luz
  seguir: câmera do celular acha o rosto → esteiras seguem
  relógio: parado, mostra a hora
  carregar: carga sem fio do celular sempre ligada
```

## Capacidades (vídeos)

- O celular vira o rosto com emoções (fonte: v05 0:35)
- Conversa (no original, ChatGPT só em inglês; aqui em português) (fonte: v05 0:45 (melhoria))
- Segue o movimento e repara quando você chega perto (fonte: v10 4:26)
- Inclina a plataforma do celular (acena com a cabeça) (fonte: quadros v05)
- Relógio de mesa (fonte: v05 1:01)
- Jogos (fonte: v05 1:01)
- Base carrega o celular sem fio (10 W) (fonte: v05 1:01)
- Memória da rotina (fonte: v05 0:56)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\looi. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
