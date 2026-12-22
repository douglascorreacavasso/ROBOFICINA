# Studio V1.1 — Arena virtual e Fabricação experimental

Abra /inspecao-v1/ em servidor local do ROBOFICINA (a rota /nucleo deve ser a nativa). Em Visão Geral, 6 Arena 3D e 7 Fabricação abrem páginas candidatas isoladas. A entrada padrão e a base original não mudam.

| Superfície | Implementado / verificado | Não alegado |
|---|---|---|
| M6 | Mundo, controles OrbitControls, Ator e Rosto nativos; opt-in e parada; LCD isolado para BMO/Brux | Corpo completo, marcha, juntas, física corporal, GEP, percepção do ator |
| Câmera | Alterações do alvo da vista do espectador com recibo de antes/depois | O olhar e a oclusão do ponto de vista do ator são explicitamente sem suporte |
| Telemetria | Estado, variante, expressão observada, draw calls e alvos da câmera; recibo JSON apenas de sessão WebGL executada | Energia, torque, fidelidade física, desempenho garantido, treinamento |
| Fabricação | Leito simulado e exportação local de fixture autoral, validação topológica e bloqueios de layout | Exportar modelos originais, fatiar, enviar a impressora ou homologar fabricação real |
| Manutenção | Dois novos diretórios independentes, módulos originais somente leitura | Alteração de main, Windows, instalador, áudio, dispositivo ou firmware |

Ponte V1.1 derivada do candidato auditado ff3391972214ea6ce43bdf98991cf9436770e8de. Recibos de V1 continuam históricos e não autenticam estes novos eventos. O hash externo do JSON é de integridade, não assinatura.
