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
