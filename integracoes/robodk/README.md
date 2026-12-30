## Acervo de referências RoboDK

O importador valida SHA-256 e tamanho, deduplica por hash, cria fichas consultáveis e registra fatos técnicos via GrafoAprendizado nativo. Não copia modelos para GitHub. A API oficial RoboDK é opcional; estados são `lido`, `falha` e `pendente`. Leitura não equivale a CAD de fabricação ou BOM/firmware. Não executa programas nem aciona equipamento.

Teste com estado isolado: 91 fichas, 6 esteiras, 534 arestas/eventos na primeira amostra (7 leituras oficiais). Roundtrip de estado e idempotência passaram. Edge headless usando servidor HTTP nativo: filtro Conveyor exibiu 6, Todos 91. O leitor RoboDK trabalha em modo simulação, em sessões separadas; falhas são mantidas como falhas.

A tela `acervo_robodk.js` exporta `abrir`; registre em TELAS/LIVRES como `acervo` e adicione navegação. O slot é `acervo_robodk`, independente de projetos. Execute `ingestao_nativa.py --root <diretorio-do-acervo> --app <candidato-isolado> --nucleo <nucleo-do-roboficina>`. Use o manifesto local `CATALOGO-ROBODK-20261230.json` e o checkpoint de leitura opcional. Não distribua arquivos/modelos de terceiros sem permissão expressa.

Ajuda: correia 2m/4,5m, conjunto 2m, correia larga 2m, roletes 2m e Niryo. Estações de esteira e sensores são referências; geração paramétrica deve ser implementada e validada separadamente antes de uso físico.
