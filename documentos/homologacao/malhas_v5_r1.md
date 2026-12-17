# ROBOFICINA V5 R1 — relatório de malhas por modelo

Auditoria real de 26 arquivos visor, 451.802 triângulos de entrada: 23 candidatos sem defeitos topológicos nos critérios, 3 com pendências. 13/13 visores oficiais BMO e uma amostra de cada uma das 13 outras pastas. Existem 167 visores no inventário, não todos auditados. Não é certificação de fabricação.
| Modelo/pasta | Peças examinadas | Topologia sem pendência | Observação |
|---|---:|---:|---|
| bmo_oficial | 13 | 10 | letras_bmo.visor.json, perna_d.visor.json, placa_frente.visor.json |
| aibi | 1 | 1 | Escopo das peças examinadas |
| bmo | 1 | 1 | Escopo das peças examinadas |
| bmo_brux | 1 | 1 | Escopo das peças examinadas |
| eilik_branco | 1 | 1 | Escopo das peças examinadas |
| eilik_dq | 1 | 1 | Escopo das peças examinadas |
| emo | 1 | 1 | Escopo das peças examinadas |
| kata | 1 | 1 | Escopo das peças examinadas |
| linkiki | 1 | 1 | Escopo das peças examinadas |
| looi | 1 | 1 | Escopo das peças examinadas |
| loona | 1 | 1 | Escopo das peças examinadas |
| moflin | 1 | 1 | Escopo das peças examinadas |
| ortomi_umi | 1 | 1 | Escopo das peças examinadas |
| pophie | 1 | 1 | Escopo das peças examinadas |
| EMO original | — | — | Compartilha pasta emo; não é teste independente |
| WALL-E | 0 | 0 | Malha procedural não localizada como visor; captura necessária |

Removidos em candidatos em memória: 11 degenerados e 15 duplicados. A perna direita BMO tem variante diagnóstica publicada em PROGRAMA/modelagem/experimental/v5_reparo/bmo_oficial/perna_d.visor.json, sem substituir o original; continua não manifold. Letras e frente permanecem reprovadas. A frente teve 11 degeneradas e 14 duplicadas removidas no candidato calculado; permanecem 38 arestas abertas, 24 arestas não manifold e 31 vértices não manifold. O relatório de arestas antes já usa as faces limpas de duplicidades/degeneração, portanto não é diretamente comparável ao auditor anterior que as contava de outro modo.

Algoritmo: grade de 0,0001 mm, deduplicação, winding por adjacência, verificação de fans de vértices, orientação por volume de componentes fechados, identificação de bordas e loops. Fechamento de loop triangular pequeno (perímetro <=2 mm) é opcional, testado sinteticamente, NÃO aplicado aos modelos reais. Cavidades, autointerseções, normais de renderização, espessura, precisão dimensional e fatiamento exigem inspeção; não homologa peças. Sem mudança nos modelos originais nem no fluxo de exportação oficial. A variante é geométrica, sem UV/cores preservados. 
Reprodução: node PROGRAMA/testes/malha_topologia_v5.mjs (8/8 casos sintéticos); node PROGRAMA/testes/auditar_malhas_v5.mjs --candidatos=PROGRAMA/modelagem/experimental/v5_reparo_local. Use uma pasta de saída nova. O CLI percorre todos os visores de um clone local.
Relatórios por arquivo: malhas_v5_r1_bmo_a.json, malhas_v5_r1_bmo_b.json, malhas_v5_r1_catalogo_a.json, malhas_v5_r1_catalogo_b.json.
