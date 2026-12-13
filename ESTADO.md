# ROBOFICINA

## Contexto e histórico (22/11/2026)

*Escrito pelo Claude em 22/11/2026 (pedido do doug: cada trabalho na pasta do seu projeto, com contexto e histórico nela). Infraestrutura minha, não aprendizado do Nerael.*

- **Item da lista de domingo:** 33
- **Estado em 21/11 (levantamento):** parcial, aguarda revisão. Oficinas 18/11; botão do Motor 3D 20/11 (18NOV_roboficina_oficinas).
- **Programa:** `E:\PROJETOS\ROBOFICINA\PROGRAMA`
- **Trabalhos do executor ligados a este projeto:** `motor3d_mimetismo_rodada3` (esperando), `roboficina_metades_stl_18nov` (esperando), `roboficina_oficinas_testes_18nov` (esperando), `xodo_estresse_pos_ponte_18nov` (esperando)
- **Relatórios:** `C:\Users\Douglas\Downloads\RELATORIOS_SAIDA_CLAUDE_douglas.cavasso` (pastas com a data e o nome do projeto).

### Histórico (mais novo em cima)
- 13/12 (v2): reforçada a comunicação com Motor 3D local em `criador.js`: cancelamento de consultas obsoletas, limite de 5 min, validação HTTP e da malha, canvas limitado a 2048 px, descarte de material anterior e links restritos à origem local. 20.000 casos sintéticos de validação binária executados no V8 com decodificador de teste, 0 falhas; regressão Node em `PROGRAMA/testes/mesa_visor_ia_20mil.mjs`. Não houve execução do serviço local, WebGL ou reparo geométrico BMO nesta rodada. Commits 170f932, c45f7b1, 505af62.
- 13/12: rodada de simulação/clonagem e auditoria geométrica BMO: 20 mil casos numéricos antes/depois; 100 mil casos existentes do agente; 24 casos de clonagem por imagem antes/depois. Corrigidos limites, cancelamentos, fluxos assíncronos e textura local do BMO. Faceplate com defeitos topológicos; preservado original, tentativa de reparo reprovada. Relatório `documentos/homologacao/bmo_simulacao_20261213.md`.
- 13/12: mesa adversarial determinística de 20.000 casos antes e depois, cinco áreas lógicas; 7.660 falhas iniciais, 0 após correções em quatro módulos; regressão do agente BMO 69/69 no V8. Relatório: `documentos/homologacao/mesa_20mil.md`. Núcleo compartilhado externo e testes visuais/hardware ainda pendentes.
- 02/12: corrigida a queda silenciosa do BMO oficial para o mesmo PNG neutro em emoções sem imagem. Agora os PNG do be-more-agent continuam nos estados que realmente possuem arquivo e as demais emoções usam desenho paramétrico distinto; adicionadas 15 expressões (preocupado, aliviado, chorando, chocado, malicioso, concentrado, sonolento, piscando, cantando, sem graça, esperançoso, assustado, cansado, irritado e admirado). Sintaxe, 69 testes e 100.000 cenários passaram.
- 02/12: criada a bateria determinística `PROGRAMA\testes\bmo_100mil_cenarios.mjs`: 100.000 cenários cobrindo gravação/silêncio, reamostragem, comandos e aliases do agente, PTT, estados/rostos, presença das peças 3D oficiais e contratos declarados de montagem/hardware. Resultado inicial: 100.000 passaram, 0 falharam. É validação de software e arquivos; ensaio elétrico real continua separado.
- 02/12: retomada do feedback mais recente do doug sobre o Bimo/BMO. A placa frontal oficial (`Faceplate_BMO.stl`) agora usa sombreamento plano isolado, preservando a tampa rígida e as arestas sem alterar os demais robôs nem o carregador 3D compartilhado. Backup em `PROGRAMA\web\robos.js.antes_arestas_bimo_20261202`; testes: sintaxe válida e agente BMO 69/69. Relatório em `02DEZ_roboficina_bimo_frente_plana`.
- 01/12: galeria nova `REFERENCIAS\GALERIA_3D_ROBOS.html` (várias fotos do original x robô em 3D que gira, uma página só, 15 robôs); ferramentas `PROGRAMA\web\exportar3d.js` e `REFERENCIAS\gerar_galeria_3d.py`; depois de gerar, rodar `Feedbacks\_montar\padronizar.py`; relatório em `01DEZ_roboficina_galeria_3d`.
- 30/11 (noite): o doug mandou 2 STL reais (EMO.stl e ElectronBot EMO). EMO refeito pelas medidas do EMO.stl (silhueta 3D igual ao real: 74,5% -> 92,7%); busca online dos outros robôs (quase nenhum STL livre); relatório em `30NOV_roboficina_stl_reais`; ferramentas `modelagem\ferramentas\ver_stl.py` e `comparar_com_real.py`; referências em `REFERENCIAS\modelos_reais`.
- 30/11: notas do doug na galeria original x réplica (itens 1,2,3,5,6,7,8 reprovados; 4 revisar) aplicadas: EMO (rosto preto, cabeça redonda, fone, skate, pernas em Y), Eilik (pose, pintura chapada, rindo), DQ (pose, parafusadeira), AIBI (mãos em bolsos, câmera); galeria refeita; fidelidade a re-medir no executor (`roboficina_fidelidade_30nov`); relatório em `30NOV_roboficina_feedback_galeria`.
- 25/11: item 17 do Domingo — contratos da física e do compilador das Oficinas no triângulo (`TRIANGULO.json`, `CONTRATOS\contrato_roboficina_fisica.py` e `..._compilador.py`); VIGIA achou e corrigi giro instável em robô largo e curto e `variavel c = a + b`; relatório em `25NOV_roboficina_triangulo`.
- 22/11: caminhos das fichas do executor atualizados para `E:\PROJETOS\...` depois da reorganização do E: de 21/11.
- 21/11: levantamento da lista de domingo (`21NOV_levantamento_lista_domingo\HISTORICO_DESTA_CONVERSA.md`).

Quem mexer neste projeto: acrescente uma linha no histórico acima (data + o que fez + onde ficou).
