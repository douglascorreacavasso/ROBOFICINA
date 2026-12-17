# ROBOFICINA — Oficina digital de robótica e eletrônica
**Ficha técnica 35 | Plano de finalização V1 | 17/12/2026**  
Idealização e desenvolvimento: Douglas Corrêa Cavasso.  
Repositório oficial: https://github.com/douglascorreacavasso/ROBOFICINA  
Base auditada: 75bf523101515659337e21320014549a56f1e6a1 (15/12/2026).  
Estado: aplicativo existente, desenvolvimento e homologação em andamento; não é release de produção.

## 1. Objetivo e escopo
Oficina desktop de robótica que reúne réplica visual, criação de robôs, montagem mecânica, eletrônica, firmware, física, comportamento, emoções, voz, aprendizado, integração XODÓ e preparação para fabricação. Preservar a interface existente, ícone próprio, estilo vidro escuro, catálogo e modelos originais. Priorizar Windows local/offline, instalador único e atualização sem perda de dados; outros SO somente após testes próprios. Não reconstruir o produto do zero.
## 2. Inventário observado
Árvore de 3.880 entradas (inclui diretórios), 14 abas, quatro suboficinas, 15 robôs, 625 arquivos em modelagem, 529 em saída, 1.960 em referências, 27 arquivos de testes internos. Ícone e manual Word presentes. Nenhum release ou run de Actions localizado na base. README/index estavam desatualizados em relação ao aplicativo. Material técnico recuperado na origem: 15.244 arquivos íntegros de 15.246 registrados, dois incompletos; completude do arquivo original e redistribuição não certificadas.
## 3. Abas e critérios
| Aba | Aceite |
|---|---|
| Capacidades | Todas as ações dos 15 modelos executadas e confrontadas com referência |
| Conversa | Texto, voz, cancelamento, erros, memória, offline |
| Emoções | Estados, expressões, transições e sincronização |
| Peças | Dimensões, componentes, materiais, BOM e procedência |
| Montagem | Encaixes, vista explodida, tolerâncias, sem interferência |
| Juntas | Pivôs, limites, torque, transmissão e colisão contínua |
| Mesa com vários | Identidades separadas, interação, colisões, desempenho |
| Do XODÓ | Migração de ficha, vocabulário português, memória, troca de corpo |
| Criar robô | Réplica, imagem e do zero; desfazer/refazer, projetos versionados |
| Circuito | Redes e pinos, barramentos, alimentação, ERC, limites declarados |
| Oficinas | Montagem Arduino, hardware, programação, bancada/controle remoto |
| Impressão 3D | Malhas validadas, escala, exportação e fatiamento |
| Aprendizado | GEP opcional, memória local durável, recuperação |
| Ajuda | Manual, modo aula, tutorial e documentação sincronizada |
## 4. Catálogo
EMO Go Home, EMO original, Eilik branco, Eilik DQ, AIBI Pocket, Loona, LOOI, BMO Bren Poly, Mini WALL-E, BMO portátil Brux, Casio Moflin, Ortomi Umi, Linkiki, KATA Friends e Pophie. Cada modelo: seis vistas, 360°, medidas, comparação original/réplica, lista de peças, articulações, capacidades, montagem e procedência. Circuitos de produtos comerciais são propostas, não esquemas oficiais. Licenças de código e modelos são distintas; BMO carcaça não comercial segundo documentação local. Não distribuir material sem autorização.
## 5. Arquitetura e dependências
PROGRAMA/main.py e BAT dependem de _COMUM/_NUCLEO_ROBOS ausente no repositório. Web importa /nucleo/; Motor 3D e GEP possuem caminhos fixos E:. Recuperar núcleo autorizado ou implementar contratos equivalentes com testes de regressão, empacotar dependências e configurar caminhos; falha deve ser visível e integração opcional deve degradar de modo explícito. Não simular sucesso. Modelo canônico com UUID de projeto, indivíduo e peça; unidades mm/SI explícitas, versões, migração, backup atômico. Separar malha visual, colisão e fabricação; grafo de juntas, eletrônica, estados e firmware. Integrações XODÓ, GEP, Motor 3D por adaptadores versionados; segurança de APIs locais, câmera e microfone opt-in.
## 6. Fluxo funcional
Catálogo / imagem / criação do zero → geometria e materiais → montagem e juntas → circuito → firmware → co-simulação e sensores → comportamento / XODÓ / GEP → validação → (reprovação: corrigir) ou fabricação STL/PCB/BOM → bancada física segura → relatório. Simulação offline como padrão; flash e acionamento físico somente com autorização, limites, watchdog e parada segura.
## 7. Pendências BMO documentadas
Faceplate: 30 arestas abertas, 40 não manifold, 11 degeneradas, três faces invertidas no critério do relatório; letras e perna direita com defeitos. Reparos anteriores reprovados; manter originais intactos e variantes separadas. Braços reduzidos a ±35° experimental; pernas interferem mesmo em neutro, pinos verticais Ø5 mm e folga nominal zero; pivô X experimental não equivale ao encaixe original. Suporte 9/9, bucha 18/18, retenção 18/18, placa/gabarito 12/12 verificações CAD relatadas; candidato de quadril 186 poses sem cruzamentos transversais detectados, não certificação de folga, percurso contínuo, carga ou montagem. Selecionar servo comercial, acoplamento, torque, tolerâncias, retenção, resistência e estabilidade; testar fatiador e impressão.
## 8. Defeitos reproduzidos na auditoria de 17/12
Agente BMO: texto sem pontuação não falado; JSON dividido/indentado não reconhecido; execução após cancelamento; captura recursiva; memória operacional sem limite; fila residual após erro; divisão de frases parcial. Ponte XODÓ: filtro perde acentos/maiúsculas (frases não suportadas); identidade por modelo pode sobrescrever estados. Circuitos: detector aceita conflito SPI/I2C, endereço duplicado e GPIO99 no cenário sintético; consulta desconhecida indistinguível de ausência de conflito. Criador: negações de rodas/base/cabeça incorretas, tamanho de roda altera cabeça; validador de malha aceita índices repetidos, colinearidade e magnitude extrema. Persistência: segundo ator substituído sem gravar, falhas de save silenciosas e colisão de nomes de receitas. Testes isolados, não ensaio de interface.
## 9. Eletrônica, física e mimetismo
AVR8js 0.21.1 MIT: 22/68 arquivos importados, adaptador UnoDigital com 6/6 testes registrados, não integrado à interface; GPIO digital somente. Consolidar com núcleo anterior, importar demais arquivos necessários com licença, compilação reproduzível, PWM/temporizadores, ADC e modelos de alimentação; Arduino CLI opcional com isolamento. Co-simulação com relógio comum, sensores e feedback; física de contato, massa, inércia, atrito, torque, estabilidade e colisão; confrontar casos analíticos. Mimetismo: imagens multivista, calibração/escala explícita, segmentação, profundidade, peças e incerteza; preservar referências. Integrações propostas, não comprovadas: CIS, OTA, OCROTA, VOTRA, MRC, Studio Games, CINÉTICA, MATERIA, PRÁXIS, ÂNIMA, CERBERUS, conforme disponibilidade e contratos.
## 10. Segurança e publicação
Perfil WebView rastreado no repositório público contém nomes de bancos de login/sessão/cookies; conteúdo não examinado. Bloquear novas inclusões, avaliar exposição, rotacionar credenciais se necessário e coordenar retirada do histórico separadamente; não reescrever histórico ou apagar dados sem autorização. Auditoria de licenças, dependências, segredos e ativos. Não confundir ignore com remoção do histórico. Instalador único MSI/EXE, assinatura quando disponível, atualização/rollback, SHA-256, logs, instalação limpa e preservação de projetos. PTSA: README e index de download na raiz, release e documentação, prints reais de cada aba, autor e contato conforme fonte autorizada.
## 11. Plano de execução e aceite
| Rodada | Entrega | Aceite |
|---|---|---|
| 01 P0 | Segurança e núcleo | nenhuma dependência obrigatória ausente; riscos registrados |
| 02 P0 | Inicialização e interface | 14/14 abas e 4/4 oficinas com teste real |
| 03 P0 | Defeitos internos | regressões antes/depois, sem perda de comportamento aprovado |
| 04 P0 | BMO | topologia reparada, percurso validado, protótipo mecânico |
| 05 P1 | Catálogo | 15/15 modelos digitais com evidências |
| 06 P1 | Criador/mimetismo | fotos reais, escala, edição, projetos salvos/reabertos |
| 07 P1 | Eletrônica/firmware | conflitos detectados; firmware virtual conduz sensores/motores |
| 08 P1 | Física | colisão, estabilidade e controle validados |
| 09 P1 | XODÓ/GEP | identidade única, memória preservada e offline |
| 10 P1 | Fabricação | BOM, STL/PCB, tolerâncias e fatiador; ensaio físico separado |
| 11 P2 | Biblioteca e ensino | catálogo com licença, tutorial e documentação |
| 12 P0 | Distribuição | instalador único, atualização/rollback, CI e relatório final |
## 12. Evidências e limitações
Resultados históricos: 69 testes agente, 100.000 cenários BMO, 20.000 mesa adversarial, 20.000 simulação numérica, 600 contornos, 24 clonagem e 6 Arduino; não somar como independentes. Sem nova execução integral de Windows/WebGL, firmware físico, impressão, voz real ou hardware nesta auditoria. Rodadas futuras devem registrar versões, semente, antes/depois, falhas, regressão, logs e imagens reais; aprovação de software distinta de fabricação. Referências: ESTADO.md, DESENHO.md, documentos/PROJETO.md, documentos/IMPORTACAO.md e documentos/homologacao/ no repositório oficial.

## 13. Progresso efetivo — segunda rodada de 17/12/2026
| Frente | Resultado verificado | Commit |
|---|---|---|
| Circuitos | 3/11 antes; 11/11 depois; catálogo com 15 entradas sem conflito de sinal detectado no escopo estático | 5b5da405 |
| Criador e visor 3D | 9/20 antes; 20/20 depois; regressão lógica de 20.000 casos, zero falhas | 73a13557 |
| Persistência | 8/8 testes isolados; slots principal/secundário separados, cópias e gravação serial | 8a3748e6 |
| Preflight | 4/4 testes Python com arquivos de presença; caminho configurável e diagnóstico | 49f5e248 |

Relatórios em documentos/homologacao: circuitos_20261217.md, criador_20261217.md, estado_robos_20261217.md, preflight_20261217.md. O núcleo real continua ausente do GitHub e não foi recuperado nos repositórios S3D e Studio-XODO. Para prosseguir à execução integral é indispensável o núcleo original autorizado, incluindo seus módulos, dependências, licenças e backend. O preflight não substitui o núcleo, nem certifica sua versão. A reparação CAD do BMO, testes WebView, eletrônica e firmware integrados, impressão, hardware, dados WebView já versionados, licenças, instalador, atualização e rollback continuam pendentes. A persistência por slots não equivale a identidade global. Não há release final.

## 14. ROBOFICINA V5 — Rodada 1/5 (17/12/2026)

**Estado:** código publicado na main, homologação parcial. Base inicial 080613bd6135393348cc15270566ce95ab8c3adf.

### Segurança
211 blobs WebView (15.631.147 bytes) retirados da árvore por commit normal d50a4952bd3a4ffade6722e09652fa18485ab825, .gitignore preservado, 3.486 blobs alheios ao perfil intactos na operação. 121 commits pré-retirada continham o perfil; relatório exato de arquivos e commits em seguranca_v5_r1.md. Scanner local de segredos testado em fixture, não no histórico real. Sem force-push, sem reescrita, sem leitura de cookies ou credenciais. O histórico continua público; revogar sessões/rotacionar credenciais potencialmente expostas e revisar clones/forks/caches. Fazer backup privado do perfil antes de atualizar clone que o rastreava.

### Matriz 01–12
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

### Evidências
- Identidade UUID, nome editável, escolha/criação de indivíduo por modelo do catálogo, personalidade, snapshot de conversa/emocao, histórico do agente, origem XODÓ e mudança de corpo: 12/12. Legado 8/8. Fichas V1 sem id_xodo usam nome do arquivo; renomear cria nova identidade. API existente mantém V1 e campo identidades V2. Estado confirmado pela resposta API, não escrita em disco verificada. GEP continua compartilhado, backend e persistência entre reinícios reais não testados.
- BMO: 81/81, resposta acumulada, frases completas, decimais e memória individual; mediana 1.402 ms antes e 0 ms observados depois (3 pares, resolução de 1 ms; sem voz física). Retiradas esperas artificiais de 900+500 ms, não inferência real. 
- Malhas: 8/8 sintéticos, 26 visores efetivamente examinados (13 oficiais BMO, 13 amostras), 23 aprovados somente no critério topológico; 3 BMO não aprovados. Ver malhas_v5_r1.md.
- Física: 10/10 dirigidos + 10.000 trajetórias determinísticas + 2/2 integração Ator com doubles. Discos conservadores, detecção ao longo do segmento, borda, vaso, outro robô, arrasto, spawn, atrito/restituição da bola. Não altera mundo AVR nem simula contato de juntas.
- Regressões: 20.000 adversarial, 20.000 visor IA, 20.000 movimento e 20.000 simulação numérica, todas sem falha; 8/8 estado V1 já incluídos acima. Total de 90.121 aprovações nas baterias de software desta rodada, sem contar repetição das mesmas baterias nem as 26 malhas reais e 3 assertions do scanner sintético.
- Testes executados em V8 isolado com imports/doubles e Python fixture; DNS impede clone local real. Não testados Windows, WebView/WebGL, persistência do backend, áudio/voz física, câmera física, firmware/hardware, impressão ou instalador.

### Rodada 2/5
Recuperar núcleo autorizado; validar as 14 abas e 4 oficinas; concluir análise de todos os 167 visores e extrair WALL-E procedural; tratar três peças BMO reprovadas sem trocar originais, validar tolerâncias e movimentos. Testar persistência real e origem estável no XODÓ; aplicar as proteções de colisão à bancada física virtual apenas após recuperar seu núcleo. Revisar histórico com scanner em clone privado, sem reescrita não aprovada.

