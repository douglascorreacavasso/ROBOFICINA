
# Arena virtual BMO — candidato opt-in v1

Este ramo experimental acrescenta uma ponte passiva à bancada virtual já presente em `PROGRAMA/web/mundo.js`. Não cria outro mundo nem altera a tela inicial, o Windows, a Arena Dungeon, firmware, dispositivos ou instaladores.

- **ROBOFICINA:** a aplicação anfitriã entrega a cena e um `Ator` BMO já montados numa sessão isolada. O operador precisa fornecer opt-in explícito. `bindExistingBmo` usa somente `Ator.expr`, contêiner LCD/`Rosto`, legenda com `textContent`, câmera virtual apontando para o vaso existente e `renderer.render`. Sem áudio real, governança externa, acesso a contas ou dispositivos.
- **HIP:** recebe e avalia JSON passivo; não chama o lançador Dungeon. `toArenaReport` usa um juiz puro injetado. Janela, projeto e ambiente do usuário não são mutados.
- **EMOTION:** lê apenas observações do personagem fictício com a origem fixada. O resultado não é um rótulo de emoção humana, prova de alfabetização emocional ou treino de modelo.

## Contrato

`hip.bmo.scenario.v1` recebe JSON (máximo 32 KiB), seed uint32, limite de ticks (1–600), parede (50 ms–30 s), até 128 ações em ticks crescentes, e referência exata à bancada. Os parâmetros são IDs de expressão/legenda/decoração, não comandos. `walk_virtual` é reservado na gramática, mas retorna `unsupported` neste vínculo: nenhuma locomoção foi ligada. `hip.bmo.observation.v1` devolve estado técnico, face/quadros observados, métricas e proveniência. Rodar a demo requer sessão explicitamente isolada, não basta adicionar uma query string à UI original.

## O que foi testado

22 testes Node de schema, opt-in, restrições, ticks, cancelamento, orçamento e ausência do caminho de locomoção. Em Chrome Headless Shell 151.0.7922.34, 2 replays × 10 checagens em WebGL2 real de software usando `criarMundo`, `Ator` e `Rosto` nativos; o LCD foi montado num suporte de demonstração, não no modelo completo do BMO. Cada execução observou seis ações em oito ticks, juiz HIP 4/4, nenhum pedido externo e mesmo traço normalizado `dfe885f9a7d6a386abce1f6e119194ad58363a22ff805b1a2eca219ee4356884`. O recibo de observação tem SHA256 `0b30ad876e00a217e56da3cddd9f67531b0a28d1aaaaca7f2fdc82068b55e797`, que verifica integridade; **não** é assinatura.

Não foi testada a UI desktop, o modelo completo ou a conexão contínua com EMOTION. O controlador só aceita resultados de uma origem confiável; não autentica resultados que chegam por si mesmos. A seed é metadado reproducível do cenário; não torna físicas ou piscadas da aplicação inteira determinísticas.

Para testes Node: `node PROGRAMA/testes/virtual-bmo-arena.test.mjs`. A fixture browser está em `PROGRAMA/testes/bmo-hip-virtual`: numa pasta de teste isolada, sirva seu HTML/script na raiz junto aos dois módulos candidatos e ao `mundo.js` nativo; servir `PROGRAMA/nucleo/web` em `/nucleo`. Não rode no espaço de trabalho do usuário. Use loopback e intercepte/aborte toda requisição externa. Os ativos existentes Three.js e ROBOFICINA não são duplicados na árvore candidata.

Base auditada ROBOFICINA `0b708874da616b63367a359574e5dc11ab1af4ec`; juiz HIP da branch de Arena real `0e7d8ce80e01b7c7712547c259eaecaa926394c6`.
