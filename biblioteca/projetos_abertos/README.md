# Catálogo de projetos robóticos externos — 30/12/2026

Catálogo incremental para futuras importações de projetos robóticos civis, educacionais e de pesquisa; não representa arquivos importados, modelos validados ou execução física.

**16 projetos identificados**, não importados. A evidência é documental; a completude e a construção real ainda precisam de validação. Dados estruturados no [JSON](catalogo.json).

## Braços

| Projeto | Dados encontrados | Licença preliminar | Prioridade |
|---|---|---|---|
| [BCN3D Moveo](https://github.com/BCN3D/BCN3D-Moveo) | CAD editável; STL; BOM; manual de montagem; firmware Marlin | MIT no índice; firmware e dependências exigem licença própria | Alta |
| [MOTUS](https://github.com/ELISAVADevelopmentLab/MOTUS) | CAD editável; STL; BOM; manual de montagem; firmware Arduino | MIT no índice; conferir arquivos de terceiros | Alta |
| [Thor](https://github.com/AngelLM/Thor) | FreeCAD; STL; documentação de montagem; eletrônica; firmware; software de controle | CC-BY-SA-4.0 declarada; conferir subcomponentes | Alta |
| [PAROL6](https://github.com/Source-Robotics/PAROL6-Desktop-robot-arm) | STL; BOM; montagem; modelos; firmware; código de teste | CERN-OHL-S-2.0 hardware; GPL-3.0 firmware; bibliotecas próprias | Alta |
| [SO-100/SO-101](https://github.com/TheRobotStudio/SO-ARM100) | STEP; STL; BOM; instruções de montagem; simulação; software | Apache-2.0 no índice; conferir dependências | Alta |
| [Faze4](https://github.com/Source-Robotics/Faze4-Robotic-arm) | montagem; modelos; esquemas; ROS/Matlab; placa de distribuição | Conferir licença por arquivo antes de importar | Média |

- **BCN3D Moveo:** Detalhamento de conjunto e manual; conferir esquemas elétricos.
- **MOTUS:** Braço de seis eixos; conferir esquemas elétricos.
- **Thor:** Projeto de CAD e documentação de eletrônica.
- **PAROL6:** Referência de juntas, transmissão e documentação de montagem.
- **SO-100/SO-101:** Integração com LeRobot; montagem em documentação vinculada.
- **Faze4:** Transmissão e cabeamento interno; projeto experimental.

## Quadrúpedes

| Projeto | Dados encontrados | Licença preliminar | Prioridade |
|---|---|---|---|
| [Stanford Pupper](https://github.com/stanfordroboticsclub/Pupper) | manual; BOM; referência CAD; montagem; documentação elétrica; código separado | Licença do acervo de documentação/CAD ainda a conferir | Alta |
| [Solo8/Solo12 e Bolt](https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware) | CAD; STL; BOM por módulo; eletrônica; cabos; montagem por etapa; referências de software | BSD-3-Clause no repositório de hardware; conferir software associado | Alta |
| [Barkour](https://github.com/google-deepmind/barkour_robot) | CAD; PCBA; montagem; esquemas; firmware; software de controle | Apache-2.0 software; CC-BY-NC-4.0 demais materiais | Consulta |
| [OpenCat](https://github.com/PetoiCamp/OpenCat-Quadruped-Robot) | código Arduino; comportamentos; firmware | MIT observado no arquivo OpenCat.ino; verificar restante | Parcial |

- **Stanford Pupper:** Código: https://github.com/stanfordroboticsclub/StanfordQuadruped ; placa: https://github.com/stanfordroboticsclub/Pupper-Raspi-PDB . V1 legado.
- **Solo8/Solo12 e Bolt:** Pernas, articulações, módulos, documentação e componentes reais; inclui bípedes e dedos.
- **Barkour:** Referência de engenharia; não incorporar material não comercial em distribuição de uso indefinido.
- **OpenCat:** Ótimo para lógica de marcha; CAD/BOM completo não confirmado.

## Bípedes

| Projeto | Dados encontrados | Licença preliminar | Prioridade |
|---|---|---|---|
| [Otto DIY](https://github.com/Open-Hardware-Leaders/OttoDIY) | 3D; arquivos de impressão; manual; código Arduino; bibliotecas | GPL-3.0 software; CERN OHL v2 hardware (variante a verificar); CC-BY-SA-4.0 documentação | Alta |

- **Otto DIY:** Já existe OttoDIYLib no manifesto anterior; verificar se peças/documentos acrescentam conteúdo sem duplicar.

## Humanoides

| Projeto | Dados encontrados | Licença preliminar | Prioridade |
|---|---|---|---|
| [Asimov 1](https://github.com/asimovinc/asimov-1) | CAD mecânico; CAD elétrico; BOM; manual; simulação; software embarcado | CERN-OHL-S-2.0 hardware; GPL-2.0 software indicados | Alta |

- **Asimov 1:** Referência de detalhamento humanoide e separação de subsistemas; não homologado fisicamente pelo Roboficina.

## Robôs móveis

| Projeto | Dados encontrados | Licença preliminar | Prioridade |
|---|---|---|---|
| [TurtleBot3 / OpenCR](https://github.com/ROBOTIS-GIT/docs) | documentação; referência CAD; eletrônica; firmware; software ROS | Licenças por subprojeto; verificar individualmente | Alta |
| [OpenMobileRoboticManipulator](https://github.com/MilosRasic98/OpenMobileRoboticManipulator) | CAD; desenhos de montagem; software Python; firmware descrito | GPL-3.0 no índice; conferir subcomponentes | Média |

- **TurtleBot3 / OpenCR:** Placa: https://github.com/ROBOTIS-GIT/OpenCR-Hardware ; referência de projeto modular móvel.
- **OpenMobileRoboticManipulator:** Modelo móvel com manipulador; confirmar disponibilidade real do firmware e BOM.

## Microdrones educacionais

| Projeto | Dados encontrados | Licença preliminar | Prioridade |
|---|---|---|---|
| [Crazyflie 2.1](https://github.com/bitcraze/hardware) | documentação de hardware; montagem; firmware em repositório separado | Licença de hardware pendente; firmware apresenta divergência GPL/LGPL no README e índice, verificar LICENSE de cada versão | Consulta |
| [ESP-Drone](https://github.com/espressif/esp-drone) | hardware; esquemas; documentação; firmware; interfaces de controle | GPL-3.0 no núcleo; conferir licenças de cada componente | Consulta |

- **Crazyflie 2.1:** Projeto civil de bancada: https://github.com/bitcraze/crazyflie-firmware . Não presumir CAD completo nem integrar firmware antes da auditoria.
- **ESP-Drone:** Microdrone STEAM; verificar BOM mecânico e arquivos CAD; não considerar conjunto integral confirmado.

## Regras para integrar

1. Registrar commit/tag, autor e licença para cada componente; preservar atribuição e SHA-256.
2. Separar CAD editável, malha de visualização, BOM, documentação de montagem, esquema e PCB, firmware e código de alto nível, modelo de simulação e provas.
3. Identificar lacunas explicitamente; nenhum arquivo descrito pelo README equivale a verificação de fabricação.
4. Deduplicar contra MATERIAL_BASE e biblioteca interna por proveniência e hashes.
5. Testar em ambiente isolado, sem executar firmware nem acionar dispositivo físico por padrão; importar apenas conteúdo licenciado e validado.
6. Gerar no Roboficina documentos com peças numeradas, dimensões, juntas, trajetórias demonstráveis, diagramas, lógica e código, distinguindo simulações de validação física.

## Referências funcionais de simulação e desenvolvimento

- [RoboDK](https://robodk.com/pt/): Cinemática e simulação offline.
- [UR Studio](https://www.universal-robots.com/br/produtos/ur-studio/): Alcance virtual e ciclos.
- [stemOS](https://docs.stemos.com.br/books/do-zero-a-um-robo): Fluxo didático de eletrônica e programação.

Nenhuma dependência externa ou código de terceiros foi incorporado neste levantamento. O manifesto de origem permanece íntegro.
