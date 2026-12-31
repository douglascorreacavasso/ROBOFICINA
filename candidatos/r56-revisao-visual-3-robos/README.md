# R56 — Revisão visual de três robôs (candidata)

## Escopo
Três estudos digitais civis articulados para as identidades já usadas na instalação local:
- `cao_azul_grande`: filhote azul, focinho curto, orelhas pendentes, olhos âmbar, tronco segmentado, quatro patas com dedos (não as esferas do estudo antigo).
- `bailarina_22`: humanoide metálica esguia sem saia, com juntas visíveis e quatro poses virtuais.
- `aranha_azul_pro`: conserva as seis pernas curvas da versão original e usa cintura inclinável, tronco humanoide de proporções compactas, duas pinças e cabeça menor. Sem armamentos.

As referências originais fornecidas pelo usuário não são publicadas. As geometrias são interpretações digitais, não réplicas exatas certificadas por metrologia. Vistas ocultas, escala física, carga, estabilidade, tolerância, acionamentos e eletrônica continuam pendentes. Posição neutra da bailarina mede 220 mm de altura; elevar os membros pode ampliar o envelope.

## Proteção da instalação
O código instalado no computador usado no teste tem alterações de outra frente que ainda não constam neste checkout remoto. Por isso, **este PR acrescenta uma caixa candidata**, não substitui arquivos da aplicação e não altera dados de projetos, documentos, STLs, grafo ou catálogo. O preparador exige quatro SHA-256 de preimagem e cinco hashes de saída. Em conflito, recusa em vez de sobrescrever. Os arquivos antigos continuam preservados. O candidato não utiliza as correções geométricas indexadas ou circuitos/STLs antigos como se fossem da nova anatomia.

`python prepare_overlay.py --installed-web <pasta-web-real-verificada> --output <pasta-nova-isolada>`

O preparador só gera arquivos novos em uma pasta separada. Não instala nem autoriza fabricação.

## Provas locais
Teste real em Chromium/Edge com o frontend do ROBOFICINA instalado, módulos nativos de construção, WebGL e sobreposição candidata; servidor HTTP isolado para carregar os arquivos reais, API de escrita bloqueada. Captura de 1440×1000 pelo renderer do programa, fundo/câmera de estúdio aplicados apenas para a foto de prova. As referências privadas e renders não são publicados nesta branch.

- 3/3 modelos, 12 poses em conjunto, geometria finita, zero erros JavaScript registrados.
- 166 peças e 22 juntas no cão, 120 peças e 20 juntas na bailarina, 122 peças e 20 juntas na aranha.
- 36 componentes das seis pernas da aranha: igualdade numérica exata de todos os vértices position contra a construção original instalada; nenhum redesenho da perna.
- Nenhuma peça da revisão apresentada como imprimível; sem fabricação ou simulação de cargas.
- O aceite de aparência pertence ao usuário. Nada foi instalado nem mesclado.

