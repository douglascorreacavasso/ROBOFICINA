# R51 — Estudos externos de robótica

Candidato incremental baseado na estação PR8. Não instala nem substitui projetos anteriores. Tela livre **Estudos**, com 19 fichas consultivas: 15 referências novas, incluindo seis aspiradores, e quatro quadrúpedes documentais. Apenas fatos e links públicos; nenhuma malha, imagem, ZIP, caminho privado ou modelo de terceiro redistribuído.

O inventário privado usa `roboficina.estudos/1`, guarda somente metadados no slot `estudos_roboticos_v1` e precisa ser registrado explicitamente. Os originais permanecem na origem; ID/hash repetido é idempotente, conflito não sobrescreve. STL binário é inspecionado com tamanho, vértices finitos, SHA-256 e limites. STL não tem unidade garantida; unidade não confirmada bloqueia abertura em CAD. Prévia até 1 milhão de triângulos; geometria maior permanece apenas inventariada. A entrada de estudo no importador exige confirmação e mantém fabricação não homologada, sem articulações/atuadores presumidos.

A ficha de desafio `roboficina.desafio-mecanico/1` fornece fontes, lacunas, propostas e consumidores MOTRIZ, CAIN e Fábricas de Regras, Fórmulas, Receitas e Metacognição. Não faz dispatch, não promove motor e não autoriza fabricação. Cão e gato permanecem estudos independentes; modelos estáticos não são robôs funcionais.

## Testes

`node PROGRAMA/web/estudio/test_estudos.mjs`: 24/24 testes isolados sob Node 24. Validação da tela nativa e merge local são condições próprias de promoção; não confundir com prova física ou licença de redistribuição. Merge com PRs paralelos apenas por âncoras verificadas, preservar Acervo e Estação.

