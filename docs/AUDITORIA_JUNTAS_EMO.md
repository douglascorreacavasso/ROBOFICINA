# EMO original — auditoria de juntas e coerência entre visor e exportação (23/12/2026)

## Escopo
Leitura do checkout original de ROBOFICINA, sem alterar malha, arquivos C:, instalação ou configuração. Verificações independentes de geometria e articulação; fabricante Living.AI: [produto EMO](https://living.ai/product/emo/) e [especificações](https://living.ai/emo-specs/). A fotografia/especificações públicas não documentam completamente o interior, eixo mecânico/folgas, diâmetros nem modelos de servos. O rig atual simula 4 servos; o quinto grau de liberdade de cabeça é balanço visual, não alegação de quinto servo físico. Componentes SG90/MG90D e pino Ø3 são representação/proposta do projeto, não peça comprovada do fabricante. Não foram publicados imagens, modelos ou materiais terceiros.

## Causa em camadas e dados medidos
A ficha modelagem/ficha_emo.py e modelagem/fichas/emo_original.json descrevem pernas em caixa 13,8 × 27,7 × 35 mm, centro y32,35 e z−2,1; caixa nominal y18,5..46,2, frente z15,4. Bloco do pé y4,6..20,0, mesma frente z15,4; sola y0..4,6, frente z17,45. Não existe a extensão frontal da placa sobre o bloco até a região do tornozelo. Só 1,5 mm de interseção nominal de volumes AABB perna/bloco em repouso, o que não comprova encaixe entre cascas.

Na interface web, /modelos/emo/*.visor.json aponta para web/modelos/emo, não para a exportação GLB montada. Comparação quantitativa de vértices decodificados, mm (lado D; E espelhado):

| Componente | Visor efetivamente usado na web | Saída visor/GLB |
|---|---|---|
| perna | 32.426 vértices, y18,498..46,205, z−19,602..15,402 | 17.934 vértices, y11,642..41,558, z−9,504..5,504 |
| bloco do pé | 33.388 vértices, y4,599..20,003, z−19,601..15,401 | 21.576 vértices, y−0,208..17,204, z−21,995..25,995 |
| sola | 23.302 vértices, y−0,002..4,609, z−21,652..17,452 | 13.652 vértices, y−0,009..1,612, z−21,818..25,819 |

6/6 blobs visor web vs saída diferentes. GLB montado 24 nós e 24 meshes, posições em m convertidas para mm; acessores de perna/pé/sola coincidem com a saída, não com web. Logo há duas gerações não sincronizadas: ficha atual e visor web coerentes nas caixas principais; GLB corresponde a outra geometria. Regenerar somente o GLB não corrige a interface; atualizar visor com saída antiga sem calibrar pivôs também não corrige.

Rig robos.js: pivô quadril (±13,8;45,7;−2,1) eixo Y; tornozelo (±20,5;12;−2,1) eixo X. Pino representado comprimento22/diâmetro3, linha X alinhada com x±13,8, y12 e z−2,1. Diferença de x6,7 está AO LONGO do eixo X, não erro de coaxialidade perpendicular. Distância radial do pino à AABB de cada perna: 4,9984 mm de vão; interseção axial 13,826 mm. Portanto pino não alcança material da perna; sobreposição com AABB do bloco não comprova furo nem encaixe. Ambos tornozelos reprovados pelo auditor.

Sola web, vértices reais em torno de P2 (eixo X): y mínimo local neutro −0,0022 mm; 18°−5,0345 mm; 30°−7,5788 mm. Com corpo original elevado 6,4 mm no skate, y mínimo mundial na varredura 31 poses (−30..30°, 2°) = −1,17955 mm, interferência com plano y=0. Em relação à altura neutra do pé, afunda ~5,032 mm a 18° e ~7,577 mm a 30°. O skate é filho do grupo e não do corpo; elevar skate e robô juntos não elimina a interferência relativa pé–skate. No cenário de marcha fora do skate, é requisito conferir apoio/altura dinâmica e limites; no original estacionado deve separar estado de carregamento. Não inferir contato real por uma caixa de segurança.

## Limitações da validação já existente
- engenharia.preparaColisao: primeira mesh por peça, OBB, considera apenas acréscimo de >3mm em relação à penetração neutra. Não testa continuidade pino/placa, furo ou curso integral.
- mesa2.verificar: mínimos/máximos isolados, não varre meios ou combinações; atuadorDa seleciona servo por distância (75 mm), não por associação explícita. A quinta junta visual pode ser contada mecanicamente. Não prova 4 servos físicos efetivos.
- mundo.js anima marcha por sinusoide ±18°, translação plana; hook opcional R.apoioMesa existente para outro robô, não configurado no EMO. oficina_fisica usa corpo caixa e tração diferencial, não simulação de contatos de cada pé. fisica_mesa_v5 trata contornos da mesa, não juntas.
- Para implementação: usar SCAN3D/geração coerente de modelo para visor e GLB; validação geométrica do componente comum, SAT/OBB como filtro, contato de malha/origem de pivô e restrições/estabilidade separadamente. CINÉTICA/estudos de movimento e CARRASCO/MOTRIZ são doadores candidatos após validação; aqui não são alegados como integração executada no EMO.

## Módulo novo e resultados
validacao_juntas.mjs recebe dados explícitos e não altera objetos: bounds, pino e suportes, associação de servo às juntas, curva de altura do pé, SAT 2D de retângulos com amostragem. AABB disjunta prova ausência de contato; AABB sobreposta sem furo medido retorna pendente. Se furo declarado, verifica eixo, distância, folga diametral e alcance axial, mas só informa compatibilidade geométrica declarada. Não certifica fabricação. Curva discreta não prova choque contínuo nem estabilidade do andar. test_validacao_juntas.mjs: 12/12 casos aprovados no Node 24 em E:, incluindo pin gap, folga incorreta, quatro servos únicos/junta visual, plano, colisão somente no meio do curso e entrada inválida.

auditar_visor_emo.mjs é auditor somente leitura do conjunto antigo e usa seus pivôs fixos; não é verificador de um novo rig sem substituir pivôs/eixos/offset pelos valores medidos reais do candidato. Rodar o auditor sobre os dois diretórios de visor autorizados reproduz números acima. O modelo original permanece reprovado; correção de malha/pivô conduzida separadamente, seguida de verificação do novo visor/GLB, piso e referências visuais. Nenhum modelo remasterizado foi declarado aprovado por esses testes.

Para reproduzir o módulo (sem assets): node PROGRAMA/testes/test_validacao_juntas.mjs. Para a auditoria original (arquivos de visor no computador autorizado): node PROGRAMA/testes/auditar_visor_emo.mjs <web/modelos/emo> <modelagem/saida_scan3d/emo_original>. O segundo comando apenas lê arquivos específicos e imprime números, não os copia.
