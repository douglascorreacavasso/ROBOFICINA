# Limites da leitura RoboDK

Todas as referências foram tentadas de forma isolada, em modo simulação (sem comando de movimento/execução de programas). A API oficial `AddFile()` retornou perda de conexão para as 21 listadas: WinError 10053 ou `The connection with RoboDK was lost while waiting for a reply`. A causa interna não está confirmada; todos os `.rdk` e alguns `.rdka` foram afetados. A documentação oficial também oferece `FileSet()`; o teste local de `Conveying`, em instância privada e sem fechar as estações existentes, retornou a mesma perda de conexão. Não inferimos licença, incompatibilidade, falha de modelo nem geometria inexistente. Não será tentado acesso alternativo a porta ocupada nem contorno de licença.

Fonte: https://robodk.com/doc/en/PythonAPI/robodk.html e https://robodk.com/doc/en/RoboDK-API-Command-Line-Options.html

## Pendências técnicas
- ABB YuMi IRB 14000 Dual-Arm
- Alt-Bionics Robotic Hand
- Additive Manufacturing and Machining ABB
- Conveying and Material Handling Delta
- Assembly and Palletizing ABB Fanuc Operator
- Calibration and Inspection UR5e
- Dispensing UR5e
- Polishing and Sanding Flexiv
- Painting and Spraying ABB
- Welding Fanuc ARC Mate
- Material Handling and Weighing UR5e
- Mixed Applications ABB
- Mixed Applications Multiple Robots
- Curve Following and Taping UR10e
- Conveyor Belt Assembly (2m)
- Conveying
- Conveying #02
- Conveying #03
- Conveying #04
- Conveying and Dispensing Estun
- Haas UMC-500

As 21 fichas continuam no catálogo com hash confirmado, metadados oficiais e estado de leitura `falha`. Nenhum BOM, firmware ou CAD de fabricação foi inferido. Nenhum arquivo binário proprietário acompanha este repositório.
