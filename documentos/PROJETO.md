# ROBOFICINA — documento consolidado
Idealização e desenvolvimento: Douglas Corrêa Cavasso.
Atualização: 13/12/2026 — fundação, sem versão executável homologada.

## 1. Objetivo e fronteira
Oficina local especializada em projetar, montar, programar e simular robôs completos, inclusive mecanismos biomiméticos. Permitir criar peças e placas do zero, importar módulos de terceiros e montar por encaixes mecânicos e elétricos. S3D permanece generalista; compartilhar formatos e interfaces, não duplicar aplicativos inteiros.

## 2. Pesquisa comparativa
Referências técnicas externas, não dependências instaladas nem parcerias. Verificação de licenças por versão e recurso antes de incorporar código ou modelos.

| Referência | Capacidade a estudar | Aplicação proposta |
|---|---|---|
| [Webots](https://www.cyberbotics.com/doc/guide/sensors) | Sensores e módulos PROTO | Editor de encaixes, sensores, exemplos e tutoriais |
| [MuJoCo](https://mujoco.readthedocs.io/en/stable/overview.html) | Contatos, juntas, atuadores e tendões | Primeiro candidato a motor de dinâmica local, mãos e locomoção |
| [Gazebo](https://gazebosim.org/libs/sim/) | Ambiente, sensores com ruído e física | Adaptador futuro para navegação e validação ROS |
| [ROS 2 Control](https://control.ros.org/master/doc/simulators/simulators.html) | Interface para controle simulado | Contrato comum de atuadores, sensores e controladores |
| [MoveIt](https://moveit.ai/documentation/concepts/) | Cinemática, planejamento e colisões | Braços, garras, trajetórias |
| [Isaac Sim](https://docs.isaacsim.omniverse.nvidia.com/latest/) | Simulação de percepção e integração ROS | Opcional, condicionado a GPU, memória e licença |
| [Tinkercad Circuits](https://www.tinkercad.com/circuits) | Arrastar e ligar circuitos | Referência de experiência de montagem |
| [Wokwi](https://docs.wokwi.com/getting-started/supported-hardware) | Simulação de MCUs e periféricos suportados | Emulação por placa; não prometer suporte universal |
| [KiCad](https://docs.kicad.org/10.0/en/introduction/introduction.html) | Esquemático, PCB, simulação, renderização | Importar/exportar símbolos, footprints, netlist e layout |
| [Arduino CLI](https://docs.arduino.cc/arduino-cli/) | Detecção, compilação e envio de firmware | Adaptador para placas suportadas, upload explícito |
| [Onshape-to-robot](https://onshape-to-robot.readthedocs.io/en/latest/) | CAD para URDF/SDF/MJCF | Exportação de modelos e parâmetros de juntas |
| [Poppy](https://docs.poppy-project.org/en/getting-started/) | Robôs 3D imprimíveis, BOM | Projetos modulares e didáticos |
| [InMoov](https://inmoov.fr/inmoov-hand/) | Mão robótica fabricável | Estudo de mãos articuladas e tendões |
| [ODRI](https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware) | Quadrúpedes e atuadores abertos | Referências mecânicas e documentação de montagem |

Estudo comparativo acadêmico: [Evaluating Simulation Platforms for Modular Mobile Robotic Systems](https://www.mdpi.com/2075-1702/14/6/666). Escolher motor a partir de testes próprios, não apenas da lista de recursos.

## 3. Biblioteca derivada do acervo
2.296 arquivos de mídia, 325 na categoria prioritária. Ver inventário. Classificação de pastas não demonstra que imagens representam mecanismos válidos.
Prioridade de curadoria: braços/mãos (79), pernas (88), robôs (67), braço em FOCO (19), mini robô (10), animais (14), esteiras (9), drones (9), outros conceitos da pasta principal. Categorias adicionais: 720 em ROBO, 413 criativos, animais, insetos, ovo, sol/lua, Arduino. Extrair frames dos 7 vídeos somente com proveniência e licença. Metadados: id, origem, caminho, hash, autor, licença, classe, subclasse, escala, dimensões, material, juntas, acionamento, confiança, evidências, estado de validação. Não inferir dimensões invisíveis; distinguir conceito, modelo parametrizado e projeto fabricável.

## 4. Arquitetura proposta
- Núcleo: projeto versionado, UUIDs, unidades SI, grafo de componentes e conexões, histórico undo/redo, autosave e migração.
- Mecânica: corpos, malhas visual/colisão separadas, massa, centro de gravidade, inércia, juntas fixas/revolutas/prismáticas, limites, atrito, folgas, transmissão, encaixes com posição/orientação e tolerância; STL/OBJ/STEP conforme adaptador, URDF/MJCF/SDF para simulação.
- Eletrônica: grafo de redes, pinagem, barramentos, tensões, polaridade, corrente máxima, conectores, modelos SPICE. Placas editáveis, biblioteca de componentes com datasheet e encapsulamento, ERC e DRC. Componentes sem modelo ficam explicitamente não simuláveis.
- Controle: editor de firmware/blocos, estado e eventos, PID, configuração de sensores e atuadores; ponte de co-simulação temporal com passos sincronizados, eventos elétricos e telemetria. Compilação isolada, sem flash automático.
- Física: interface única de motor, começar com um backend e comparar casos analíticos, não empilhar motores sem finalidade. Simulação de contato, estabilidade, cinemática direta/inversa, torque, bateria e energia estimados com parâmetros fornecidos; limites explicitados.
- Bancada: viewport 3D, árvore de montagem, biblioteca, propriedades, esquema eletrônico, cronograma e gráficos; câmera livre, medidas reais, snap, duplicação, espelhamento, vista explodida, seleção múltipla.
- Produção: BOM, custo informado pelo usuário, instruções de montagem, exportação CAD/PCB e lista de ferramentas; distinguir protótipo de peça homologada.
- Hardware: USB/serial com detecção, simulação offline por padrão, autorização de gravação, limites de corrente/velocidade, watchdog, parada de emergência e perda de comunicação segura. Primeiras experiências com baixa energia e hardware isolado.
- Aula: trilha da eletrônica básica a robôs articulados, exercícios que utilizam o mesmo motor do editor, ajuda contextual, PT-BR/EN.

## 5. Roteiro priorizado e critérios de aceite
| Fase | Entrega | Critério de aceite |
|---|---|---|
| P0 | Catálogo, procedência, contrato de dados e base do projeto | 2.296 registros reconciliados, arquivos originais preservados, licença separada |
| P1 | Editor mecânico e biblioteca mínima | Rodas, chassi, junta, braço e motor montáveis, salvamento/recarga sem perda, desfazer/refazer |
| P2 | Física local | Queda livre, pêndulo, carrinho e braço comparados a casos de referência; colisões, limites e repetibilidade |
| P3 | Eletrônica | LED, resistor, fonte, sensor, motor/driver, placas e circuitos próprios; casos de curto e incompatibilidade detectados |
| P4 | Firmware/co-simulação | Controle de motor e sensor altera o modelo mecânico; tempo e unidades consistentes; placas não suportadas indicadas |
| P5 | Biomimética | Mão, bípede, quadrúpede e inseto; validar alcance, colisão, equilíbrio e torque; sem misturar desenho com engenharia |
| P6 | Fabricação e hardware | BOM, exportação, compatibilidade dimensional, teste seguro de conexão e controle de bancada |
| P7 | Distribuição e ensino | Instaladores nativos, atualização/rollback, logs, testes reais por SO, capturas reais, página e documentação bilíngue |

## 6. Homologação / histórico
13/12/2026: leitura integral e hash SHA-256 de 2.296 arquivos; 0 erros de leitura/tamanho, 0 hashes duplicados. Inventário agregado publicado. Revisão visual individual, identificação de licenças, implementação dos motores, compilação, instaladores, testes de UI, hardware e compatibilidade: NÃO TESTADOS. Sem liberação executável. A mídia original não foi publicada. Não há evidência de integração S3D nesta versão.

## 7. Segunda importação — MATERIAL_BASE (13/12/2026)

O acervo técnico é diferente do primeiro RAR visual. A tentativa de leitura contínua encontrou CRC/truncamento, mas a recuperação por volumes seguida de comparação de tamanho e CRC32 com os cabeçalhos identificou 15.246 registros, dos quais 15.244 íntegros e dois incompletos. Volume íntegro recuperado: 1.308.467.289 bytes. Não se certifica a completude global do RAR. Arquivos incompletos: calcTrim.mp4 (BMO) e Schematic_Sesame-Distro-Board-V3_2026-05-30.png (Sesame). Ver [manifesto técnico](../biblioteca/material_base/manifesto.json).
A pasta contém snapshots de terceiros, não uma aplicação ROBOFICINA pronta. O índice original exige licença livre, isolamento de copyleft e ausência de modelos de IA incorporados. Manter essa regra; não executar scripts ou firmware importados antes de revisão. O catálogo registra 24 projetos upstream com SHA derivado do diretório, mais referências BMO/WALL-E, guias e modelos; hpy666666/xiaozhi-esp32-pet consta no índice, mas não foi localizado. Não publicar cópias integrais sem auditoria de licenças, dependências, segredos e binários. Referências comerciais não equivalem a projetos abertos.

| Oficina | Material íntegro encontrado | Melhoria proposta |
|---|---:|---|
| Mundo simulado / CAD | 5.299 | Replicad para CAD dimensional, JSCAD para peças paramétricas, URDF loaders para importação e Rapier para interação; MuJoCo para validação física quando exigida |
| Arduino | 3.763 | AVR8js + elementos Wokwi + adaptador de periféricos; Arduino CLI para compilação e seleção de placas; SimulIDE/simavr como referências separadas sujeitas à licença |
| Robôs completos | 3.019 | Templates com BOM, montagem, firmware, vínculos de juntas, variantes e testes; Mimo, Desk Robot, Otto, WALL-E, Peeqo, Sesame |
| Programação e fala | 1.966 | Máquina de estados, olhos, emoções, áudio, voz, sensores e comandos; Xiaozhi, Irisoled, RoboEyes, Pixel Pal |
| Modelos 3D reais | 1.124 | Indexar STEP/STL/SLDPRT/3MF, normalizar unidades, criar pontos de encaixe e preservar origem |
| BMO Brenpoly | 61 | Oficina de rosto/expressões, áudio, botões, carcaça e integração opcional com IA local; Be More Agent como referência MIT |
| Guias e documentos | 12 | Modo aula, instruções e links de origem; revisar direitos antes de reproduzir conteúdo |

### Prioridade de implementação
1. Modelo canônico de projeto com peças, articulações, pinos, redes, sensores, firmware e estados; catálogo e proveniência. Separar dependências de terceiros, não copiar código copyleft para núcleo sem decisão de licença.
2. Montagem 3D com encaixes, medidas em mm, limites de junta, importação de STL/STEP e visualização de URDF. Primeiro teste: chassi + servo + braço, gravação e recarga idênticas.
3. Bancada eletrônica: Arduino Uno como primeiro alvo; AVR8js executa o código de máquina AVR, não todo circuito. Implementar modelos de GPIO, PWM, LED, botão, servo, sensor e alimentação. Wokwi-elements é visual. Suporte a outras placas via adaptadores, sem simulação fictícia.
4. Co-simulação: firmware virtual controla servo mecânico; leituras do ambiente retornam ao pino/sensor; relógio virtual comum, eventos e logs, execução passo a passo. Validar com LED piscando e servo seguindo comando PWM.
5. Oficina de personalidades: editor de olhos, face, sprites, animações e expressão; estados inativo, ouvindo, pensando, falando e erro. BMO e Mimo inspiram modelos; não copiar marcas ou personagens como ativos licenciados sem permissão. Voz local opcional, microfone/câmera opt-in; sem modelos de IA embutidos.
6. Biblioteca de robôs completos: iniciar com mini robô de mesa e chassi de rodas; avançar a esteiras, bípede e quadrúpede, com validação de massa, torque, colisão, energia e estabilidade. Aplicar templates de origem livre somente após auditoria.
7. Fabricação: BOM, medidas, exportação CAD/PCB, integração futura MESA 3D. Conexão USB/serial e hardware só após autorização explícita, parada segura e limites de movimento.

Fontes externas de conferência: [AVR8js](https://github.com/wokwi/avr8js), [Replicad](https://replicad.pages.dev/docs/use-as-a-library/), [MuJoCo](https://mujoco.readthedocs.io/en/stable/modeling.html). Não houve compilação dos motores, análise de vulnerabilidades integral nem teste de hardware.
Verificação local realizada: [scripts/verificar_material_base.py](../scripts/verificar_material_base.py) (Python 3.11+), conferência SHA-256 dos 15.246 registros do CSV final: 15.244 OK, 2 incompletos, zero ausentes, divergentes ou caminhos inseguros. Resultado de integridade do acervo, não homologação do software. O CSV individual e os arquivos originais não foram transferidos integralmente ao GitHub pelo conector; catálogo agregado e verificador publicados.

## 8. Primeira integração executável — 13/12/2026
Importados 22 arquivos originais AVR8js 0.21.1 com licença MIT e equivalência de hash verificada; o adaptador próprio UnoDigital executa palavras AVR, lê GPIO e limita execução. Compilação TypeScript local e 6/6 testes após correção da fronteira de memória de programa. Ver [relatório de importação](IMPORTACAO.md). Ainda não há interface gráfica, integração com física, firmware compilado via Arduino CLI ou instaladores. Restantes 46 arquivos do snapshot e demais acervos pendentes; não confundir referência registrada com arquivo publicado.
