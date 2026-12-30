// Referências documentais; sem ativos de terceiros.
export const REFERENCIAS=[
  {
    "id": "moodimos",
    "nome": "MoodiMOS",
    "grupo": "Companheiro de mesa",
    "origem": "autor shredermann-hash",
    "fontes": [
      "https://www.instructables.com/MoodiMOS-Build-an-Expressive-Desk-Robot-With-Optio",
      "https://github.com/shredermann-hash/MoodiMOS/tree/main/english",
      "https://github.com/shredermann-hash/MoodiMOS/blob/main/english/cad/MoodiMOS_Robot/stl/dimensions.json",
      "https://github.com/shredermann-hash/MoodiMOS/blob/main/english/MoodiMOS_Wiring_torso_head.svg",
      "https://github.com/shredermann-hash/MoodiMOS/blob/main/english/VALIDATION.md"
    ],
    "licenca": "CC BY-NC-SA 4.0 declarada pelo autor; não redistribuir nesta integração.",
    "geometria": "23 STL no upstream; envelope nominal 315,8 mm, torso 82 × 120,5 × 48 mm; aro da cabeça Ø86, vidro Ø75, envelope Ø92 mm. Não afirmar impressão ou montagem validada.",
    "mecanica": "Robô de mesa, sem locomoção motorizada comprovada. Braços/pernas fixos colados; membros removíveis magnéticos; cabeça fixa com pogo de 5 contatos.",
    "eletrica": "2 ESP32-S3; telas 2,1 e 3,5 polegadas; câmera, radar, toque e áudio; USB, sem bateria documentada. IA no Mac opcional.",
    "lacunas": [
      "Compatibilidade de revisão dos arquivos e circuito.",
      "Verificação física do novo torso.",
      "Não adicionar articulações sem documentação."
    ],
    "desafios": [
      "Interface expressiva/telas e sensores",
      "Verificar conectores de cabeça e montagem modular"
    ]
  },
  {
    "id": "wall-e-xjaagrav",
    "nome": "Wall-E com controle remoto",
    "grupo": "Móvel de esteiras",
    "origem": "xJaagrav / Instructables",
    "fontes": [
      "https://www.instructables.com/Remote-Control-3D-Printed-Wall-E",
      "https://grabcad.com/library/wall-e-82",
      "https://content.instructables.com/F3L/7OL7/MEBUQ34K/F3L7OL7MEBUQ34K.png"
    ],
    "licenca": "Não confirmada; aparência e arquivos de terceiros não redistribuídos.",
    "geometria": "Corpo PETG e esteiras TPU95A documentados. CAD de referência; escala e encaixes não verificados.",
    "mecanica": "Duas esteiras acionadas por dois DC TT 3–6 V, direção diferencial. Movimentação de braços e cabeça não comprovada.",
    "eletrica": "XIAO ESP32-C3, L298N, alimentação 2×18650 (7,4 V nominal), controle por telefone.",
    "lacunas": [
      "Corrente de partida, torque e geometria de suporte.",
      "Limites do driver e proteção da bateria.",
      "BOM por peça e montagem física não validadas."
    ],
    "desafios": [
      "Simular esteiras diferenciais com evidência",
      "Dimensionar transmissão e energia"
    ]
  },
  {
    "id": "xgo-bd",
    "nome": "XGO-BD (referência bípede civil)",
    "grupo": "Bípede",
    "origem": "LuwuDynamics / XGO documentação oficial",
    "fontes": [
      "https://makerworld.com/pt/models/3972601-xgo-bdgun-mini-bipedal-explorer-for-embodied-ai#profileId-4634316",
      "https://github.com/LuwuDynamics/xgobd_hardware",
      "https://wiki.xgorobot.com/xgo/kb/xgo-bd/bd-specifications",
      "https://wiki.xgorobot.com/xgo/kb/xgo-bd/bd-bom",
      "https://wiki.xgorobot.com/xgo/kb/xgo-bd/bd-assembly",
      "https://wiki.xgorobot.com/xgo/kb/xgo-bd/bd-resources"
    ],
    "licenca": "Hardware CC BY-NC-SA 4.0. Correspondência exata da revisão MakerWorld não verificada.",
    "geometria": "Família oficial V2: 935,9 g e 37 peças/32 tipos documentados. Importar apenas geometria civil comprovada, sem acessórios armados.",
    "mecanica": "Família V2 documenta 15 HD1910M (5 por perna, 4 cabeça/pescoço, 1 mandíbula); posição de eixos, montagem e cinemática da revisão anexada não homologadas.",
    "eletrica": "Arduino UNO Q (Linux + STM32), IMU, câmera, ToF, bateria 2S 3500 mAh na versão oficial.",
    "lacunas": [
      "Correspondência arquivo/revisão: pendente; não atribuir a lista oficial ao STL recebido automaticamente.",
      "Dimensões, folgas, equilíbrio e carga dos servos não aferidos.",
      "Recusar componentes de arma ou acessórios de ataque."
    ],
    "desafios": [
      "Equilíbrio bípede, apoio e limites de juntas",
      "Integração civil de sensores"
    ]
  },
  {
    "id": "quadbot-4",
    "nome": "QuadBot-4",
    "grupo": "Quadrúpede",
    "origem": "hassledzebra / QuadBot-4",
    "fontes": [
      "https://makerworld.com/pt/models/3654629-quadbot-4-robot-dog-tricks-with-4-mg90s-servos?from=search#profileId-4193586",
      "https://github.com/hassledzebra/quadbot-4",
      "https://github.com/hassledzebra/quadbot-4/blob/main/docs/QuadBot-4_Assembly_Guide.pdf",
      "https://github.com/hassledzebra/quadbot-4/tree/main/firmware/quadbot_r4wifi_robot"
    ],
    "licenca": "Firmware/CAD/tools MIT declarados; STL/3MF CC BY-NC-SA 4.0. Nenhum ativo republicado.",
    "geometria": "Chassi 172 mm; impressão PLA+TPU95A, 118 g indicado, sem medição física independente.",
    "mecanica": "4 MG90S (um eixo por perna). Posturas/truques documentados; autor não confirma marcha confiável. Não aplicar como marcha comprovada ao Cão Azul Grande.",
    "eletrica": "Arduino UNO R4 WiFi; consultar guia e firmware para pinagem e alimentação, não reproduzidos.",
    "lacunas": [
      "Eixo, batentes, força dos pés e estabilidade sob carga.",
      "Marcha não confiável; validar trajetória e contato no CAD/simulação.",
      "Não confundir comandos de posição com controle de força."
    ],
    "desafios": [
      "Revisão do Cão Azul Grande: compare topologia, torque e equilíbrio sem substituir original",
      "Controlador de postura e separação gait/controle"
    ]
  },
  {
    "id": "mao-695466",
    "nome": "Mão mecânica exoesqueleto",
    "grupo": "Referência de mão / dedos",
    "origem": "MakerWorld (modelo 695466)",
    "fontes": [
      "https://makerworld.com/pt/models/695466-mechanical-hand-exoskeleton-armor-with-finger-claw#profileId-624417"
    ],
    "licenca": "Indício de Standard Digital File License, uso privado; fonte bloqueada, termos exatos a confirmar. Não redistribuir.",
    "geometria": "Referência ornamental/exoesqueleto passivo; forma não comprova esquema cinemático.",
    "mecanica": "Não há atuadores nem articulações motorizadas confirmados.",
    "eletrica": "Sem circuito comprovado.",
    "lacunas": [
      "Revisão, autor e licença dos arquivos.",
      "Par de movimento real, retorno elástico, folgas e eixos.",
      "Separar estudo passivo de hipótese de tendões robotizados."
    ],
    "desafios": [
      "Estudo de encaixe/peças passivas e opção tendões/retorno passivo",
      "Não montar motor a partir da aparência"
    ]
  },
  {
    "id": "future-robot",
    "nome": "Future Robot",
    "grupo": "Humanoide / referência",
    "origem": "MakerWorld (modelo 2175805)",
    "fontes": [
      "https://makerworld.com/pt/models/2175805-future-robot#profileId-2360544"
    ],
    "licenca": "Página bloqueada; licença e revisão não confirmadas.",
    "geometria": "Título/URL confirmado pelo fornecimento do usuário. Geometria identificável apenas após inspeção do arquivo.",
    "mecanica": "Nenhum eixo, servo ou movimento verificado.",
    "eletrica": "Nenhum circuito confirmado.",
    "lacunas": [
      "Documentação de montagem, materiais e peças reais.",
      "Mecanismo e acionamento ausentes ou não verificados.",
      "Distinguir carcaça e estrutura portante."
    ],
    "desafios": [
      "Identificar volumes, articulações propostas e testes antes de afirmar funcionamento"
    ]
  },
  {
    "id": "rns-spi",
    "nome": "3DP RNS Spi V1.0",
    "grupo": "Aranha / referência",
    "origem": "MakerWorld (modelo 149628)",
    "fontes": [
      "https://makerworld.com/pt/models/149628-3dp-rns-spi_v1-0#profileId-163290"
    ],
    "licenca": "Página bloqueada; licença e revisão não confirmadas.",
    "geometria": "Modelo indicado pelo usuário; detalhes do autor e arquivo não conferidos.",
    "mecanica": "Sem número de pernas/eixos/atuadores documentado nesta triagem.",
    "eletrica": "Sem dados confirmados.",
    "lacunas": [
      "Documentação, inventário, escala e materiais.",
      "Mecanismo real e pose de montagem.",
      "Propor acionamento somente em projeto separado."
    ],
    "desafios": [
      "Comparar estratégia de locomoção com estudo Aranha Normal sem copiar mecânica desconhecida"
    ]
  },
  {
    "id": "cyberduck",
    "nome": "CyberDuck",
    "grupo": "Bípede / referência",
    "origem": "MakerWorld (modelo 3943047)",
    "fontes": [
      "https://makerworld.com/pt/models/3943047-cyberduck-walking-duck-robot-for-cyberbrick#profileId-4590191"
    ],
    "licenca": "Página bloqueada; licença e revisão não confirmadas.",
    "geometria": "Título menciona CyberBrick; especificações do modelo não confirmadas.",
    "mecanica": "Não inferir eixos, motores ou marcha a partir do nome walking duck.",
    "eletrica": "BOM/circuito CyberBrick não verificados.",
    "lacunas": [
      "Revisão dos arquivos, CAD e documentação de montagem.",
      "Carga, torque, contato, cinemática e bateria.",
      "Documentar diferenças entre módulo e estrutura."
    ],
    "desafios": [
      "Identificar interfaces mecânicas, postura e limites de movimento"
    ]
  },
  {
    "id": "xgo-duck",
    "nome": "XGO-Duck",
    "grupo": "Bípede",
    "origem": "LuwuDynamics",
    "fontes": [
      "https://makerworld.com/pt/models/3357821-xgo-duck-build-your-own-robot-duck#profileId-3817248",
      "https://github.com/LuwuDynamics/xgoduck_hardware/blob/master/BOM.md",
      "https://github.com/LuwuDynamics/xgoduck_runtime_arduino",
      "https://github.com/LuwuDynamics/xgoduck_rl"
    ],
    "licenca": "Hardware CC BY-NC-SA 4.0; runtime e RL requerem revisão própria.",
    "geometria": "Família oficial; não confundir a revisão V6 recebida com V2/V5 da documentação.",
    "mecanica": "Família documenta 15 servos (10 pernas, 4 cabeça, 1 boca), 14 alvos de política de controle mais boca.",
    "eletrica": "Arduino UNO Q + expansão V1.1, IMU, alimentação 2S (8,4 V máxima), conforme BOM oficial.",
    "lacunas": [
      "Verificar revisão, orientação e unidades de cada STL V6.",
      "Montagem, balanceamento e controle em hardware não testados.",
      "Licenças do software/treinamento a confirmar."
    ],
    "desafios": [
      "Cinemática de patas e equilíbrio",
      "Separar geometria, atuadores e política RL"
    ]
  },
  {
    "id": "pupper",
    "nome": "Stanford Pupper",
    "grupo": "Quadrúpede",
    "origem": "Catálogo de projetos abertos (PR6, referência já existente)",
    "fontes": [
      "https://github.com/stanfordroboticsclub/Pupper",
      "https://github.com/stanfordroboticsclub/StanfordQuadruped",
      "https://github.com/stanfordroboticsclub/Pupper-Raspi-PDB"
    ],
    "imagens": [
      "https://live.staticflickr.com/65535/49614690753_78edca83bc_4k.jpg"
    ],
    "licenca": "Licença do acervo de documentação/CAD ainda a conferir",
    "geometria": "Referência prévia catalogada, sem importação física nesta etapa.",
    "mecanica": "Código: https://github.com/stanfordroboticsclub/StanfordQuadruped ; placa: https://github.com/stanfordroboticsclub/Pupper-Raspi-PDB . V1 legado.",
    "eletrica": "Detalhes originais disponíveis conforme: manual, BOM, referência CAD, montagem, documentação elétrica, código separado. Conferir a revisão.",
    "lacunas": [
      "Conferir arquivos e direitos antes de transformar em projeto.",
      "Não confundir documentação pública com fabricação validada."
    ],
    "desafios": [
      "Comparar métodos de movimento e estabilidade com Cão Azul Grande"
    ]
  },
  {
    "id": "solo",
    "nome": "Solo8/Solo12 e Bolt",
    "grupo": "Quadrúpede",
    "origem": "Catálogo de projetos abertos (PR6, referência já existente)",
    "fontes": [
      "https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware"
    ],
    "imagens": [
      "https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/general/images/nav_solo_8_v2.png",
      "https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/general/images/nav_solo_12_v1.png"
    ],
    "licenca": "BSD-3-Clause no repositório de hardware; conferir software associado",
    "geometria": "Referência prévia catalogada, sem importação física nesta etapa.",
    "mecanica": "Pernas, articulações, módulos, documentação e componentes reais; inclui bípedes e dedos.",
    "eletrica": "Detalhes originais disponíveis conforme: CAD, STL, BOM por módulo, eletrônica, cabos, montagem por etapa, referências de software. Conferir a revisão.",
    "lacunas": [
      "Conferir arquivos e direitos antes de transformar em projeto.",
      "Não confundir documentação pública com fabricação validada."
    ],
    "desafios": [
      "Comparar métodos de movimento e estabilidade com Cão Azul Grande"
    ]
  },
  {
    "id": "barkour",
    "nome": "Barkour",
    "grupo": "Quadrúpede",
    "origem": "Catálogo de projetos abertos (PR6, referência já existente)",
    "fontes": [
      "https://github.com/google-deepmind/barkour_robot"
    ],
    "imagens": [
      "https://github.com/google-deepmind/barkour_robot/blob/main/docs/images/readme/barkour_flock.png"
    ],
    "licenca": "Apache-2.0 software; CC-BY-NC-4.0 demais materiais",
    "geometria": "Referência prévia catalogada, sem importação física nesta etapa.",
    "mecanica": "Referência de engenharia; não incorporar material não comercial em distribuição de uso indefinido.",
    "eletrica": "Detalhes originais disponíveis conforme: CAD, PCBA, montagem, esquemas, firmware, software de controle. Conferir a revisão.",
    "lacunas": [
      "Conferir arquivos e direitos antes de transformar em projeto.",
      "Não confundir documentação pública com fabricação validada."
    ],
    "desafios": [
      "Comparar métodos de movimento e estabilidade com Cão Azul Grande"
    ]
  },
  {
    "id": "opencat",
    "nome": "OpenCat",
    "grupo": "Quadrúpede",
    "origem": "Catálogo de projetos abertos (PR6, referência já existente)",
    "fontes": [
      "https://github.com/PetoiCamp/OpenCat-Quadruped-Robot"
    ],
    "imagens": [
      "https://github.com/PetoiCamp/NonCodeFiles/blob/master/gif/walk.gif?raw=true"
    ],
    "licenca": "MIT observado no arquivo OpenCat.ino; verificar restante",
    "geometria": "Referência prévia catalogada, sem importação física nesta etapa.",
    "mecanica": "Ótimo para lógica de marcha; CAD/BOM completo não confirmado.",
    "eletrica": "Detalhes originais disponíveis conforme: código Arduino, comportamentos, firmware. Conferir a revisão.",
    "lacunas": [
      "Conferir arquivos e direitos antes de transformar em projeto.",
      "Não confundir documentação pública com fabricação validada."
    ],
    "desafios": [
      "Comparar métodos de movimento e estabilidade com Cão Azul Grande"
    ]
  },
  {
    "id": "vacuum-instructables",
    "nome": "Build Your Own Vacuum Robot",
    "grupo": "Aspirador",
    "origem": "Instructables",
    "fontes": [
      "https://www.instructables.com/Build-Your-Own-Vacuum-Robot/"
    ],
    "licenca": "Licença dos ativos não confirmada; apenas fatos e links.",
    "geometria": "Tutorial em 20 etapas; coletor e filtro de tecido antes da turbina; rodas 42 × 19 mm e caster esfera.",
    "mecanica": "Dois micromotores 6 V 298:1; blower 12 V.",
    "eletrica": "Arduino Uno, L298, IRF520, 2 Sharp GP2Y0A41SK0F (4–30 cm), LiPo 3S 1300 mAh.",
    "lacunas": [
      "Sem dock, SLAM ou cliff comprovados; compatibilidade elétrica e risco de bateria demandam validação."
    ],
    "desafios": [
      "Separar tração, turbina e filtragem; testar navegação sem hardware."
    ]
  },
  {
    "id": "vacuum-textocad",
    "nome": "TextoCAD — chassi aspirador",
    "grupo": "Aspirador",
    "origem": "TextoCAD",
    "fontes": [
      "https://textocad.com/gallery/robot-vacuum-chassis-assembly"
    ],
    "licenca": "Licença específica pendente.",
    "geometria": "CAD B-rep paramétrico: Ø300 × 70 mm nominal, parede 3 mm, fundo 6 mm; coletor bruto 100 × 80 × 50 mm; filtro 60 × 50 × 10 mm.",
    "mecanica": "Chassi CAD, não aspirador funcional.",
    "eletrica": "Eletrônica e atuação não comprovadas.",
    "lacunas": [
      "Verificar tolerâncias, montagem, sucção, tração e autorização de uso."
    ],
    "desafios": [
      "Parametrização de chassi; interfaces de módulo."
    ]
  },
  {
    "id": "vacuum-thingiverse",
    "nome": "DIY Robot Vacuum (Lery)",
    "grupo": "Aspirador",
    "origem": "Thingiverse; índice secundário",
    "fontes": [
      "https://www.thingiverse.com/thing:4548362/files",
      "https://polyzon.org/model/thingiverse/tv-4548362"
    ],
    "licenca": "Licença primária não confirmada; página primária indisponível.",
    "geometria": "Índice secundário relata quatro rolamentos Ø16/5, eixo dianteiro 3 × 40 mm, pneus flexíveis.",
    "mecanica": "Índice relata turbina BLDC e dois NEMA17, suporte alternativo DC, filtro tipo saco; não verificado fisicamente.",
    "eletrica": "Firmware e sensores não confirmados.",
    "lacunas": [
      "Consultar fonte primária, circuito, licença e desempenho; dock não confirmado."
    ],
    "desafios": [
      "Comparar propostas de atuadores sem presumir equivalência."
    ]
  },
  {
    "id": "vacuum-panda",
    "nome": "PANDA — The Ultimate Cleaning Robot",
    "grupo": "Aspirador",
    "origem": "Instructables",
    "fontes": [
      "https://www.instructables.com/PANDA-THE-ULTIMATE-CLEANING-ROBOT/"
    ],
    "licenca": "Licença dos ativos não confirmada.",
    "geometria": "Coletor removível, janela acrílica; caster esfera.",
    "mecanica": "Dois motores 135 RPM; motor 1000 RPM compartilhado entre rolo e varredores; ventilador DC 3 V/relé.",
    "eletrica": "Uno/L298, ultrassom, dois sensores cliff, 6 AA + 2 AAA; firmware Ultra_tracking2.ino citado na etapa 15.",
    "lacunas": [
      "Divergência A0/A1 na documentação; dock e operação física próprios não comprovados."
    ],
    "desafios": [
      "Acoplamento entre escovas; segurança de cliff e teste de falhas."
    ]
  },
  {
    "id": "vacuum-oomwoo",
    "nome": "OOMWOO",
    "grupo": "Aspirador",
    "origem": "makerspet/oomwoo",
    "fontes": [
      "https://github.com/makerspet/oomwoo",
      "https://github.com/makerspet/oomwoo/blob/main/docs/ARCHITECTURE.md",
      "https://github.com/makerspet/oomwoo/blob/main/BOM.md"
    ],
    "licenca": "Apache-2.0 declarada no repositório; não incluir arquivos de terceiros.",
    "geometria": "Arquitetura modular e BOM em validação; autor declara ainda não montável.",
    "mecanica": "Tração diferencial planejada; filtro candidato 110 × 48 × 22 mm; dock proposto, não validado.",
    "eletrica": "ROS2/Gazebo, CM4/5, MCU CH32V307/CH32L103, LiDAR SLAM/Nav2; encoders, bumper, cliff, wheel-drop, corrente e watchdog planejados.",
    "lacunas": [
      "Aguardando montagem, sistema de segurança, bateria/BMS e dock comprovados."
    ],
    "desafios": [
      "Simulação de controle e segurança; equivalência entre Gazebo e físico."
    ]
  },
  {
    "id": "vacuum-alieksieiev",
    "nome": "Vacuum cleaner",
    "grupo": "Aspirador",
    "origem": "AlieksieievYurii/vacuum-cleaner",
    "fontes": [
      "https://github.com/AlieksieievYurii/vacuum-cleaner"
    ],
    "licenca": "Licença não confirmada; apenas documentação factual.",
    "geometria": "Ø385 × 99 mm, PLA, 3 kg, autonomia relatada ~30 min.",
    "mecanica": "Duas escovas laterais e uma principal.",
    "eletrica": "Arduino Mega, Nano para energia, Raspberry Pi Zero W, aplicativo Android.",
    "lacunas": [
      "Licença, desempenho, dock e SLAM não confirmados."
    ],
    "desafios": [
      "Arquitetura de energia e controle; interface módulo de limpeza."
    ]
  }
];
