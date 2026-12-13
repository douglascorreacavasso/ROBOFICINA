# 33 - ROBOFICINA – clones 3D dos robozinhos

*Pasta criada pelo Claude em 16/11/2026 a pedido do doug. Nome escolhido pelo Claude (robô + oficina).*

**Estado:** versão 2.1 (18/11/2026): 15 robôs, formas novas feitas pelo SCAN3D com nota de fidelidade medida, aba Circuito (pino a pino + lógica de estados), STL ocas **e em metades com encaixe**, paleta suave, **aba Oficinas (Montagem, Programação e Bancada com Arduino simulado e física)**. Ver "O que ainda falta".

## Pedido do doug (resumido sem mudar o sentido)
- 16/11: separar em 3 programas: **14 EMOTION** continua (expressões, falas, personalidade); **32 XODÓ** (Tamagotchi); **33 ROBOFICINA** (este).
- ROBOFICINA = corpo robótico: clonar em 3D **cada robozinho dos vídeos em todos os detalhes** (placas tipo Arduino, circuitos, motores, parafusos, porcas, engrenagens, impressão 3D), com falas, emoções e **cada capacidade citada nos vídeos**, igual e melhorada. Manual passo a passo e arquivo para impressora 3D.
- 16/11 19:21: todo programa de criação tem os **3 modos do CIS**: clone por imagem, réplica e do zero.
- 17/11 02:14: crítica item a item da galeria (16 itens): "replicar o design do modelo exato", não "só a ideia"; criar um programa só para rastrear os formatos (virou o 34 SCAN3D).
- 17/11 02:15: "só aceito quando terminar tudo… 100% fiel e 100% de sentido. A estrutura interna dele, lógica, circuitos, conexões, tudo".

## Onde está
| O quê | Caminho |
|---|---|
| Programa | `E:\PROJETOS NERAEL\33 - ROBOFICINA – clones 3D dos robozinhos\PROGRAMA\` (abrir com `ROBOFICINA.bat` ou o atalho da Área de Trabalho) |
| Base comum (janela, servidor, rosto, emoções, voz, conversa, peças, grafo) | `E:\PROJETOS NERAEL\_NUCLEO_ROBOS\` (usada também pelo XODÓ) |
| Fichas de forma (receitas em mm, peça por peça) | `...\PROGRAMA\modelagem\ficha_*.py` → `fichas\*.json` |
| Malhas da tela 3D | `...\PROGRAMA\web\modelos\<robô>\*.visor.json` (geradas pelo SCAN3D) |
| STL ocas para imprimir | `...\PROGRAMA\SAIDA\STL_impressao\<robô>\` |
| Manuais (materiais, circuito, passo a passo) | `...\PROGRAMA\SAIDA\manuais\MANUAL_<robô>.md` |
| Medição de fidelidade | `...\PROGRAMA\modelagem\saida_scan3d\<robô>\fidelidade.json` + `vista_*_sobreposicao.png` |
| Galeria original × réplica | `...\REFERENCIAS\GALERIA_ORIGINAL_X_REPLICA.html` (refazer: `python gerar_galeria.py`) |
| Aprendizado (grafo, formato do cérebro) | `E:\NERAEL_GEP\roboficina.gep.sqlite` (contrato GEP V1) |
| Testes | `E:\PROJETOS NERAEL\_NUCLEO_ROBOS\testes\` e `...\PROGRAMA\SAIDA\testes\capacidades.json` |

## Os 15 robôs
| Robô | De onde veio a forma | Interior / circuito (aba Circuito) |
|---|---|---|
| EMO Go Home (branco) e EMO original (com skate) | v02, TikTok, fotos do doug; medidas FCC 95×67×118 mm | ESP32-S3 N16R8 (proposta): tela ST7789 curva atrás do vidro, câmera OV2640 na gota, PCA9685 com 4 servos, 4 microfones ES7210, MAX98357A, toque, 2 sensores de borda IR, 26 LEDs, Qi → bateria 603450 |
| Eilik branco e Eilik DQ (laranja) | fotos do doug, v05; ficha 108×105×133 mm | ESP32-S3 (proposta): OLED SSD1309 1,54", PCA9685 com 4 servos, 3 toques, IMU, alto-falante 3 W, 450 mAh. DQ: furadeira e espátula nas mãos |
| AIBI Pocket | v04, v05 | ESP32-S3 (proposta): tela 1,3", câmera no ressalto, 2 servos, IMU, LEDs |
| Loona | v05, v10; ficha 210×172×172 mm | A53 + BPU 5 TOPS + ESP32-S3 (proposta): LCD 2,4", ToF no peito, 2 IR laterais, 2 ESC das rodas brushless, orelhas que giram, inclina para carregar |
| LOOI | v05; ficha 110×98×110 mm | ESP32-C3 (proposta) + o celular: DRV8833 nas esteiras, servo da plataforma, faixa azul de LEDs, bobina Qi 10 W |
| BMO caseiro (Bren Poly) | v07, v08 | Raspberry Pi 5 16 GB, tela Freenove 5" DSI, câmera v2 CSI, mic/alto-falante USB, Feather 32u4 (botões viram teclado), NVMe Base Duo, UPS X1203; versão do doug com servos nos braços e pernas |
| BMO portátil do Brux | v09 | placa de mini PC i7-1280P 32 GB, tela 1200×980 eDP, bateria 5,4 Ah, conversor de tensão, botões como controle USB; caixa funda 150×180×128 mm |
| Mini WALL-E (HVT Lab) | v06 | XIAO ESP32-S3 Sense (câmera e mic na placa), TFT 1,54" ST7789, MAX98357A, mini L298N + 2 N20, 1 pilha 3,7 V, estrutura de fio de latão |
| Casio Moflin, Ortomi Umi, Linkiki, SwitchBot KATA Friends, Pophie | v10 (quadros de propaganda, medidas estimadas) | ESP32-S3 ou C3 (proposta) com toque, IMU, som; KATA com câmera no nariz, 2 olhos de tela e rodas; Pophie com 2 telas redondas |

Interior dos robôs comerciais: o fabricante não publica placa nem esquema; o circuito é a **proposta ROBOFICINA** para construir igual (escrito assim na tela e no manual). Os caseiros (BMO, WALL-E) seguem as peças do autor.

## Oficinas (18/11/2026) — aba "Oficinas" do programa
Três oficinas que o doug pediu, usando o material baixado em MATERIAL_BASE. Código de verdade em `E:\PROJETOS NERAEL\_NUCLEO_ROBOS\web\oficina_*.js` (roda no Node e no navegador, testado no Node) e telas em `PROGRAMA\web\oficinas.js` e `oficina_interior.js`.
| Oficina | O que faz | De onde vem |
|---|---|---|
| 1 · Montagem | escolhe o pino de cada peça (2 motores com ponte H, 2 sensores de borda, distância, para-choque, LED, buzzer, servo); conferência automática (pino repetido, PWM sem PWM, servo fora de D9/D10, analógico em digital); diz se Uno, Nano ou Pro Mini cabe no robô; esquema SVG; no 3D mostra o Arduino, as peças e os fios dentro do robô (raio-X) | `oficina_robo.js`, `oficina_interior.js` |
| 2 · Programação | linguagem em português (ligar, pwm, servo, esperar, se/senao, repetir, enquanto, variáveis, Serial) vira assembly AVR e depois código de máquina; erros em português com a linha; 7 exemplos | `oficina_compilador.js`, `oficina_exemplos.js`, montador do avr8js |
| 3 · Bancada | o código de máquina roda no ATmega328P simulado (16 MHz) dentro do robô; os pinos mexem nos motores; o mundo manda os sensores de volta; mesa de 1,10 × 0,64 m com queda de 738 mm, paredes, caixas, bolinha; monitor Serial, pinos ao vivo, eventos | `oficina_avr.js` (avr8js), `oficina_fisica.js` |
- Simulador de Arduino: **avr8js** (wokwi, MIT) do MATERIAL_BASE, convertido para JavaScript com `_NUCLEO_ROBOS\ferramentas\vendor_avr8js.mjs` (usa só o próprio Node; não executou nada do repositório) → `_NUCLEO_ROBOS\web\vendor\avr8js\`.
- Física: própria (corpos rígidos em planta com altura, atrito, impulso, queda da mesa, motores de 1ª ordem, sensores por raio). O Rapier do MATERIAL_BASE precisa de WebAssembly compilado, que não veio no download.
- O robô 3D é movido pelo corpo físico; as rodas, as pernas e a cabeça seguem a bancada. Robôs que não andam (Eilik, BMO, AIBI…) usam a bancada para sensores, servo, LED e Serial.
- O chip é o ATmega328P. Os robôs comerciais usam ESP32 (aba Circuito): a oficina é para construir com Arduino igual ao do BMO caseiro e dos tutoriais.
- Testes (Node): `_NUCLEO_ROBOS\testes\oficina_avr_teste.mjs` (8), `oficina_fisica_teste.mjs` (24), `oficina_compilador_teste.mjs` (21), `oficina_bancada_teste.mjs` (14), `oficina_exemplos_teste.mjs` (28) e a bancada de ataque `oficina_estresse_200.mjs` (403 cenários).
- Achado pelo teste: o exemplo "aceleração suave" caía da mesa porque o laço de rampa ficava 1 s sem olhar os sensores; foi reescrito para olhar a cada volta.

## STL em metades (18/11/2026)
`PROGRAMA\modelagem\dividir_pecas.py` corta cada peça oca em duas metades com **lábio e ranhura** (folga de 0,25 mm) e até **4 torres de parafuso** autorroscante M2,5 (furo-guia de 2 mm em A, passante de 3 mm em B). Sai em `PROGRAMA\SAIDA\STL_metades\<robô>\<peça>__A.stl` e `__B.stl` (+ `__metades.json` com medidas e prova de encaixe); peças maciças ou menores que 16 mm ficam inteiras e o motivo vai no .json. A metade A fica com a face do corte na mesa; B fica com a cúpula na mesa e o lábio para cima. Roda no executor (ficha `roboficina_metades_stl_18nov`, volta sozinha depois de reiniciar o PC). `FIM.txt` na pasta marca o fim.

## Arquitetura
```
_NUCLEO_ROBOS (comum)                         ROBOFICINA/PROGRAMA/web
  nucleo_app.py  janela Windows (pywebview)     robos.js     os 15 robôs peça por peça (malhas do SCAN3D, juntas, sensores,
                 servidor 127.0.0.1                          capacidades, passos)
                 estado .json + .bak            circuitos.js placa, ligações pino a pino, lógica de estados, conferência de pinos
                 grafo GEP num fio só           mundo.js     mesa 3D + "ator" (marcha, rodas, esteira, borda, inclinar, LEDs)
  web/rosto.js   10 estilos, 40 expressões      acoes.js     cada capacidade dos vídeos (≈80 ações)
  web/emocao.js  PAD + impulsos + personalid.   criador.js   Criar robô: réplica / clone por imagem / do zero
  web/voz.js     voz pt-BR do Windows + bipes   app.js       abas: capacidades, conversa, emoções, peças, montagem, juntas,
  web/conversa.js intenções, contas, ensinar                 mesa com vários, criar, circuito, impressão 3D, aprendizado, ajuda
  web/aprendizado.js episódios e notas (GEP)
  web/pecas.js   parafusos, porcas, engrenagens, servos, N20, placas, baterias, esteiras, corrente de rolos, pelúcia,
                 carregar malha .visor.json
modelagem/ ficha_*.py → scan3d_ponte.py (motor SDF do 34 SCAN3D) → web/modelos + SAIDA/STL_impressao
```
- 3D híbrido: placa de vídeo pelo WebGL; sem placa cai sozinho para o processador (modo leve).
- Sem modelo baixado e sem internet: fala pela voz do Windows; respostas das intenções, do que o doug ensina e dos pesos aprendidos.
- Conforto visual: paleta suave (sem neon nem brilho forte) e botão **A+** com 3 tamanhos de letra.

## Os 3 modos (regra do doug)
1. **Réplica**: os 15 robôs dos vídeos.
2. **Clone por imagem**: foto, print ou esboço → contorno, proporção, área da tela e cores → monta o robô → ajustes por pergunta.
3. **Do zero**: perguntas + pedidos escritos ("quero rodas", "cabeça maior") com retorno na hora; "👍 Ficou bom" guarda a receita no grafo e em `SAIDA\criados\`.

## Fidelidade medida (SCAN3D, contorno igual na melhor posição)
EMO original 83,1% (skate) e 75–80% (TikTok) · Eilik 84,8% · Eilik DQ 79,5% · AIBI 76,4% · Loona 62,6% · LOOI 82,3% (antes de pôr o celular em pé) · BMO 83,9% · BMO do Brux 76,6% · KATA 72,1% · Linkiki 74,3% · Umi 71,3% · Pophie 87,1% · Moflin 44,6%.
As notas baixas vêm, em parte, da foto: no Moflin e no KATA a mão da pessoa entra no recorte; no Loona sentada o recorte pega o fundo. A sobreposição de cada caso está na galeria.

## Testes (18/11, versão 2)
- Estresse da lógica comum (emoções, conversa, contas, rostos) com o XODÓ: **206/206**.
- Bancada de ataque contra os 2 servidores: **76/76**.
- Capacidades dos 15 robôs no programa: ver `SAIDA\testes\capacidades.json` e o relatório.
- Conferência automática de pinos: nenhum pino da placa usado por duas peças nos 15 circuitos.

## O que ainda falta (honesto)
- **100% idêntico ainda não**: a média medida fica perto de 75%; os robôs de pelo (Moflin, Linkiki, KATA, Pophie) e o Loona são os mais distantes.
- STL: as metades com lábio e parafusos já saem (ver acima); falta o doug imprimir um teste para conferir a folga de 0,25 mm na impressora dele. Para o BMO existem os arquivos oficiais do autor no Printables (uso não comercial).
- Firmware das placas **ESP32** propostas (aba Circuito) ainda não existe; as oficinas simulam o ATmega328P (Arduino). Montagem física: fase seguinte.
- Fios dentro do 3D: agora aparecem no raio-X da Bancada com a fiação da Montagem (Arduino); o circuito ESP32 de cada robô continua só em esquema e tabela na aba Circuito.
- Falta ferramenta de desenho estilo CAD dentro do programa (o MATERIAL_BASE tem replicad e OpenJSCAD, que precisam de WebAssembly/compilação) e o aprendizado das oficinas pelo grafo além dos episódios de compilação, bancada e queda.

## Aprendizado de regras, fórmulas e receitas (18/11/2026, regra do doug)

A ROBOFICINA minera o que faz e testa: PROGRAMA\web\oficina_minerador.js grava no grafo próprio (contrato GEP V1, E:\NERAEL_GEP\roboficina.gep.sqlite) nós **regra** (erro de programa → correção; sem sensor de borda cai; placa travou), **fórmula** (8 fórmulas do simulador e das metades; o contrato não tem tipo `formula`, então vai como regra com nome `formula_*` e camada `formulas`) e **receita** (fiação conferida, programa que funcionou na bancada, receita das metades de STL). Dispara ao compilar, ao conferir a fiação, ao cair da mesa e aos 8 s de bancada; tudo origem simulacao_propria, sem duplicar, para entrar de uma vez no Nerael. Testado em grafo de teste: 0 recusas.

## Oficinas em 07/12/2026: 4 partes (pedido do doug: mesa de hardware e controle remoto)
1 Montagem · 2 **Hardware** (`web\oficina_hardware_ui.js` + `_NUCLEO_ROBOS\web\oficina_eletrica.js`: catálogo de peças reais, "funcionaria na vida real?", mesa de solda, lista de compras, velocidade do circuito) · 3 Programação · 4 **Bancada e controle remoto** (receptor de 4 canais em A1–A4, exemplo `controle_remoto`, botões e teclado; `perfilDoRobo(R, projeto)` usa a velocidade calculada). Testes: `oficina_eletrica_teste.mjs` (90) e `oficina_controle_teste.mjs` (24).
Ainda falta do pedido de 07/12: mesa do Arduino visual com fios, placa de circuito em 3D, simulador de mecanismos tipo AutoCAD, criador com blocos prontos e troca de estrutura dentro de uma carcaça, nova medição dos robôs feitos por foto.
