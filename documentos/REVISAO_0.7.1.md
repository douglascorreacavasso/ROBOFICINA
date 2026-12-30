# ROBOFICINA 0.7.1 — revisão candidata

Esta revisão preserva as alterações locais de código, modelos paramétricos de correção/fiação e teste de recarga, sem publicar documentos Word modificados com mídia cuja redistribuição não foi verificada. Os documentos permanecem no ambiente local; versões previamente públicas não foram excluídas. Créditos e restrições dos componentes de terceiros permanecem aplicáveis, inclusive às derivações. Não implica homologação física.

## Aranha azul normal
Um único motor movimenta as pernas, conforme a desmontagem relatada pelo proprietário. A relação com o movimento dos braços, rota da transmissão, relação de engrenagens e geometria das peças não estão comprovadas. A animação de trios e o disco de cames são hipóteses visuais da versão anterior, **não** um mecanismo reconstruído validado. As geometrias são preservadas temporariamente até obter referências físicas. Não usar essas hipóteses como instrução de montagem.

## Plano de engenharia reutilizável
1. Modelar topologia de transmissão com eixos, engrenagens, bielas, cames, articulações e relações; vincular provas às peças observadas. ENGRENAR/BIELA/CAME já disponíveis no núcleo.
2. Para cabos e polias, especificar pontos de ancoragem, guias, raio, comprimento livre, excursão, folga, tensão e elasticidade, com pares antagonistas e forças explicitamente parametrizadas. Cabos puxam, não empurram. Não inferir topologia sem evidência.
3. Motor independente para MOTRIZ: schema versionado, cálculo geométrico/estático em unidades SI, diagnóstico de folga, limites e travamento, resultados verificáveis e testes sintéticos; robô como consumidor, sem acionar hardware.
4. Comparar a cinemática com observações de movimento real antes de marcar um mecanismo homologado.
