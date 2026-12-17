# ROBOFICINA V5 — Rodada 1/5
**Estado:** código publicado na main, homologação parcial. Base inicial 080613bd6135393348cc15270566ce95ab8c3adf.

## Segurança
211 blobs WebView (15.631.147 bytes) retirados da árvore por commit normal d50a4952bd3a4ffade6722e09652fa18485ab825, .gitignore preservado, 3.486 blobs alheios ao perfil intactos na operação. 121 commits pré-retirada continham o perfil; relatório exato de arquivos e commits em seguranca_v5_r1.md. Scanner local de segredos testado em fixture, não no histórico real. Sem force-push, sem reescrita, sem leitura de cookies ou credenciais. O histórico continua público; revogar sessões/rotacionar credenciais potencialmente expostas e revisar clones/forks/caches. Fazer backup privado do perfil antes de atualizar clone que o rastreava.

## Matriz 01–12
| Nº | Frente | Estado V5 R1 |
|---|---|---|
| 01 | Documentação/estabilização | Implementado; segurança atual tratada, histórico pendente de aprovação |
| 02 | Circuitos | Parcial; 11/11 teste anterior, sem homologação elétrica |
| 03 | Criador | Parcial; regressões lógicas passam, edição independente e mimetismo pendentes |
| 04 | Malhas | Parcial; 26 peças reais auditadas, 23 candidatas sem defeitos no escopo, 3 BMO pendentes |
| 05 | Mecânica/articulações BMO | Pendente; montagem e colisões reais de juntas |
| 06 | Núcleo compartilhado | Bloqueado; faltam arquivos obrigatórios e backend |
| 07 | Física/colisões | Implementação básica na mesa visual; bancada AVR, física 3D e hardware não homologados |
| 08 | Identidade/XODÓ | Implementado no frontend e contrato de estado; backend/reinício real e GEP individual pendentes |
| 09 | Catálogo 15 robôs | Parcial; relatório por modelo, sem teste integral |
| 10 | Quatro oficinas | Parcial; co-simulação dependente do núcleo |
| 11 | Instalador/atualização Windows | Pendente |
| 12 | Homologação e entrega | Pendente |

## Evidências
- Identidade UUID, nome editável, escolha/criação de indivíduo por modelo do catálogo, personalidade, snapshot de conversa/emocao, histórico do agente, origem XODÓ e mudança de corpo: 12/12. Legado 8/8. Fichas V1 sem id_xodo usam nome do arquivo; renomear cria nova identidade. API existente mantém V1 e campo identidades V2. Estado confirmado pela resposta API, não escrita em disco verificada. GEP continua compartilhado, backend e persistência entre reinícios reais não testados.
- BMO: 81/81, resposta acumulada, frases completas, decimais e memória individual; mediana 1.402 ms antes e 0 ms observados depois (3 pares, resolução de 1 ms; sem voz física). Retiradas esperas artificiais de 900+500 ms, não inferência real. 
- Malhas: 8/8 sintéticos, 26 visores efetivamente examinados (13 oficiais BMO, 13 amostras), 23 aprovados somente no critério topológico; 3 BMO não aprovados. Ver malhas_v5_r1.md.
- Física: 10/10 dirigidos + 10.000 trajetórias determinísticas + 2/2 integração Ator com doubles. Discos conservadores, detecção ao longo do segmento, borda, vaso, outro robô, arrasto, spawn, atrito/restituição da bola. Não altera mundo AVR nem simula contato de juntas.
- Regressões: 20.000 adversarial, 20.000 visor IA, 20.000 movimento e 20.000 simulação numérica, todas sem falha; 8/8 estado V1 já incluídos acima. Total de 90.121 aprovações nas baterias de software desta rodada, sem contar repetição das mesmas baterias nem as 26 malhas reais e 3 assertions do scanner sintético.
- Testes executados em V8 isolado com imports/doubles e Python fixture; DNS impede clone local real. Não testados Windows, WebView/WebGL, persistência do backend, áudio/voz física, câmera física, firmware/hardware, impressão ou instalador.

## Rodada 2/5
Recuperar núcleo autorizado; validar as 14 abas e 4 oficinas; concluir análise de todos os 167 visores e extrair WALL-E procedural; tratar três peças BMO reprovadas sem trocar originais, validar tolerâncias e movimentos. Testar persistência real e origem estável no XODÓ; aplicar as proteções de colisão à bancada física virtual apenas após recuperar seu núcleo. Revisar histórico com scanner em clone privado, sem reescrita não aprovada.
