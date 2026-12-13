# Manual de construção — BMO (caseiro do Bren Poly)

Gerado pela ROBOFICINA em 17/11/2026, 06:28:29.

Caixa verde-água impressa em 3D com tampa da frente presa por 16 ímãs, Raspberry Pi 5, tela 5", câmera, microfone e alto-falante USB, botões de videogame (placa própria com Feather 32u4). Nesta versão: braços e pernas com servo.

- Medidas: 150 × 82 × 190 mm, 780 g (tela Freenove 5" (121×76 mm) + proporção dos quadros do v07)
- Fabricante/origem: Bren Poly (projeto aberto)
- Licença do original: código MIT; caixa e STL originais CC BY-NC-SA 4.0 (só uso não comercial)

## Lista de materiais (52 peças)

| Qtd | Peça | Categoria | Especificação | Impressa |
|---|---|---|---|---|
| 1 | Bateria de lítio | bateria | 3,7 V (célula 18650/21700 no UPS) |  |
| 1 | Botão redondo verde | casca |  | sim |
| 1 | Botão triângulo azul | casca |  | sim |
| 1 | Botão vermelho grande | casca |  | sim |
| 1 | Braço direito (com eixo de servo) | casca |  | sim |
| 1 | Braço esquerdo (com eixo de servo) | casca |  | sim |
| 1 | Caixa principal (corpo) | casca | 150 × 190 × 66 mm | sim |
| 1 | Direcional amarelo (D-pad) | casca |  | sim |
| 1 | Letras "BMO" em relevo (lateral direita) | casca |  | sim |
| 1 | Perna direita (com eixo de servo) | casca |  | sim |
| 1 | Perna esquerda (com eixo de servo) | casca |  | sim |
| 1 | Tampa da frente (encaixe por 16 ímãs) | casca | 141,6 × 181,6 × 10 mm | sim |
| 1 | Tampa traseira deslizante (troca por suporte de bateria) | casca |  | sim |
| 1 | Adafruit Feather 32u4 Basic Proto (vira teclado USB) | eletronica | ATmega32u4: botões viram teclas |  |
| 1 | Alto-falante USB | eletronica | mini USB 2.0 |  |
| 1 | Geekworm X1203 (UPS 5 V) | eletronica | mantém o Pi ligado na bateria |  |
| 1 | LED verde | eletronica | LED 3 mm |  |
| 1 | Pimoroni NVMe Base Duo + SSD | eletronica | 2 portas M.2 (SSD + acelerador de IA) |  |
| 1 | Placa dos botões (KiCad, 7 chaves 6 mm) | eletronica | PCB própria, parafusos M2,5 com porca |  |
| 1 | Portas USB da frente | eletronica | extensão USB (porta 3 do Pi dividida em 2) |  |
| 1 | Raspberry Pi 5 (16 GB) com cooler ativo | eletronica | BCM2712 4×A76 2,4 GHz, 16 GB |  |
| 16 | Ímã de neodímio 5×2 mm | fixacao | N52, Ø5 × 2 mm |  |
| 1 | Servo do ombro d | motor | MG90S metálico |  |
| 1 | Servo do ombro e | motor | MG90S metálico |  |
| 1 | Servo do quadril d | motor | MG996R (aguenta o peso de 780 g) |  |
| 1 | Servo do quadril e | motor | MG996R (aguenta o peso de 780 g) |  |
| 4 | Parafuso M2.5×10 cabeça Phillips | parafuso | M2.5 × 10 mm, aço inox |  |
| 4 | Porca sextavada M2.5 | parafuso | M2.5, aço |  |
| 1 | Câmera Raspberry Pi v2 | sensor | Sony IMX219 8 MP |  |
| 1 | Microfone USB | sensor | mini USB |  |
| 1 | Tela Freenove 5" (rosto) | tela | IPS 5" 800×480, toque, DSI |  |

Itens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.

## Passo a passo

1. **Medir e desenhar.** Meça tela, câmera e portas; desenhe a placa de botões no KiCad e a caixa no Blender (o próprio modelo 3D da PCB serve de referência).
2. **Imprimir e pintar.** Imprima caixa, frente, braços, pernas, botões e tampa; lixe, aplique massa e primer, lixe fino, pinte de verde-água e passe verniz fosco.
3. **Pi e acessórios.** Raspberry Pi 5 com NVMe Base Duo (SSD) e UPS X1203 + bateria; microfone e alto-falante USB nas portas do Pi.
4. **Tela e câmera.** Tela Freenove 5" (cabo DSI) atrás da janela da frente; câmera v2 no furo de cima.
5. **Botões.** Feather 32u4 encaixado na placa de botões; 7 chaves de 6 mm; placa presa com parafusos e porcas.
6. **Frente.** Cole os 16 ímãs (5×2 mm) na caixa e na frente: a frente fecha por ímã.
7. **Tampa.** Tampa traseira deslizante (dá para trocar por um suporte de bateria).
8. **Braços e pernas.** Encaixe braços e pernas pelos pinos (dá para trocar de pose).

## Circuito pino a pino e lógica de estados

```
MCU: Raspberry Pi 5 16 GB (projeto do Bren Poly)

• Tela Freenove 5" 800×480 (toque) [dsi]
    DSI1  →  cabo flat DSI
    5V/GND (pino 2/6)  →  alimentação
    I2C toque  →  pelo flat
• Câmera Raspberry Pi v2 (IMX219) [dsi]
    CSI0  →  cabo flat CSI
• Microfone USB [usb]
    USB2 porta 1  →  mic
• Alto-falante USB [usb]
    USB2 porta 2  →  alto-falante
• Hub/extensão → 2 portas USB da frente [usb]
    USB3 porta 1  →  hub
• Feather 32u4 na placa de botões (teclado USB; pinos sugeridos) [usb]
    USB3 porta 2  →  micro-USB do Feather
    D5  →  cima
    D6  →  baixo
    D9  →  esquerda
    D10  →  direita
    D11  →  triângulo azul
    D12  →  verde
    D13  →  vermelho (gravar voz / Enter)
• Pimoroni NVMe Base Duo (SSD + acelerador) [usb]
    PCIe FPC  →  cabo PCIe
• Geekworm X1203 (UPS 5 V) [pot]
    pogo pins 5V/GND  →  alimenta o Pi
    GPIO2 (SDA)  →  SDA — nível da bateria (I2C 0x36)
    GPIO3 (SCL)  →  SCL — nível da bateria
• Servos dos braços e pernas (versão do doug) via PCA9685 (endereço 0x40) [i2c]
    GPIO2 (SDA)  →  SDA
    GPIO3 (SCL)  →  SCL
    CH0  →  ombro E
    CH1  →  ombro D
    CH2  →  quadril E (MG996R)
    CH3  →  quadril D (MG996R)

Alimentação: X1203 dá 5 V/5 A ao Pi 5 pelos pinos de mola; os servos dos braços e pernas usam um regulador 5 V/3 A separado (UBEC) ligado na bateria, com terra comum ao Pi e capacitor de 1000 µF no PCA9685.

Lógica (estados):
  aquecer: carrega os modelos na memória (warmup)
  esperando: Open Wake Word ouve "Ei, BMO" ou botão vermelho
  ouvindo: grava e transcreve (Whisper)
  pensando: modelo decide: responder ou usar ferramenta (foto/pesquisa); frases de espera
  falando: voz Piper (BMO afinado) + rosto falando
  erro: rosto de erro + som de erro
```

## Capacidades (vídeos)

- Acorda com "Ei, BMO" (palavra de despertar) ou com o botão (fonte: v07 7:15)
- Rosto diferente em cada estado: esperando, ouvindo, pensando, falando (fonte: v07 7:15; README)
- Frases curtas de espera sorteadas ("Já vou", "Deixa eu ver") (fonte: v07 11:40)
- Conversa e responde (no original, Gemma local; aqui o grafo do programa) (fonte: v07 9:00)
- Escreve um poeminha (fonte: v07 19:20)
- "O que você vê?": tira foto e descreve (fonte: v07 20:30)
- Pesquisa notícias (no original, DuckDuckGo; aqui só sem internet) (fonte: v07 20:00)
- Botões funcionam como controle de videogame (fonte: v07 21:20)
- Joga videogame (fonte: v07 21:30; v09)
- Braços e pernas (com servo nesta versão) (fonte: v07 5:30 + pedido do doug)
- Andar mexendo pernas e braços (versão do doug) (fonte: pedido do doug 17/11)
- Voz própria afinada (Piper treinado com 500 frases) (fonte: v08 1:22)

## Impressão 3D

Peças ocas prontas (feitas pelo SCAN3D): PROGRAMA\SAIDA\STL_impressao\bmo. Também dá para exportar pela aba Impressão 3D. PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.
