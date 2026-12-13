# Homologação incremental — simulação, clonagem e BMO — 13/12/2026

Base original: 43009e3cd8fa94ea267a0d8ed9472eb7833e29bb. Preserve todas as malhas e STL de origem. Não é homologação final.

- 20.000 casos numéricos por rodada, antes/depois: juntas, entradas inválidas, calibração, passo temporal, cancelamento. 15.200 falhas iniciais, zero após ajustes; Ator real com doubles gráficos em V8.
- 100.000 cenários do teste existente do BMO: zero falhas; lógica real com metadados da árvore do GitHub substituindo filesystem. Corrigida contagem que antes limitava o total reportado a 30 falhas.
- Clonagem por imagem: 24 casos sintéticos antes/depois; suporte a fundo transparente, limite de canvas, rejeição de dimensões inválidas, limpeza de referências anteriores e proteção contra carregamento atrasado. Não comprova reconstrução fiel ou o motor 3D externo.
- 14 abas têm handlers no código; 15 robôs registrados no catálogo. Não houve clique, renderização WebGL nem validação física nesta sessão.
- Corrigido acabamento do BMO: textura acompanha a peça e não o espaço global; callbacks de shader preservados quando material clonado no raio-X/destaque. Faceplate mantém flat shading; sem deslocar vértices.

## Superfície
13 peças oficiais lidas e decodificadas, sem índices fora de faixa ou coordenadas inválidas; maior diferença de limites em relação a _medidas.json ~0,0041 mm. Corpo sem arestas abertas ou não manifold no critério usado. Faceplate convertido: 99.935 triângulos, 11 degenerados, 3 invertidos no plano z=27 mm, 30 arestas abertas e 40 não manifold (agrupamento a 0,0001 mm e exclusão de degenerados). Também há problemas nas letras e perna direita. STL de origem: 101.140 faces, 40 degeneradas, 12 duplicadas, 6 arestas abertas, 71 não manifold, 18 incompatibilidades de orientação (coordenadas exatas). Uma tentativa de remoção de 25 faces e inversão de 3 piorou as bordas abertas de 5 para 38 e orientação de 0 para 9, no critério de coordenadas exatas incluindo degenerados antes do reparo. Reparo REPROVADO, não publicado. Não declarar superfície perfeita nem STL pronto para fabricação sem corrigir topologia e comparar visualmente.

## Repetição
```
node PROGRAMA/testes/mesa_simulacao_20mil.mjs
node PROGRAMA/testes/mesa_clonagem.mjs
node PROGRAMA/testes/bmo_100mil_cenarios.mjs
```
Núcleo compartilhado _COMUM/_NUCLEO_ROBOS continua ausente da árvore; testes de interface, física completa, fabricação, voz real e instaladores pendentes. Evidências numéricas no JSON correspondente.

Varredura adicional: sete tolerâncias de 0,0001 a 0,05 mm para soldagem/remoção de faces. Nenhuma fechou a malha; a maior abertura medida por aresta permaneceu em 9,427 mm. A tolerância de 0,05 mm colapsou 4.687 faces. Não aplicar reparo cego. Adicionado `node PROGRAMA/testes/auditar_bmo_superficie.mjs` (retorna código diferente de zero se houver defeitos geométricos segundo o critério; não repara). Entrada de pose pela URL também passa pela validação de juntas.
