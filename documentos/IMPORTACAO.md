# Importação incremental — oficina Arduino
13/12/2026. Snapshot AVR8js 0.21.1, upstream wokwi/avr8js, commit bee6f0a94e0e27786f6bc21aee3c775849fb50fd, licença MIT preservada. Os primeiros quatro lotes contêm 20 arquivos originais (18 fontes TypeScript, LICENSE e tsconfig); este lote acrescenta README e package.json originais, adaptador próprio e testes. 22 de 68 arquivos do snapshot transferidos, mais arquivos próprios. Os hashes Git foram calculados sobre o material extraído e comparados com os blobs upstream e a árvore de destino. Não se declara importação integral do acervo.

## Executar teste de desenvolvimento
Node.js e TypeScript já instalados em ambiente de desenvolvimento:
```
tsc -p terceiros/avr8js/tsconfig.json --module commonjs --outDir terceiros/avr8js/dist/cjs --sourceMap false --declaration false
node --test testes/uno-digital.test.cjs
```
Não é instalador de usuário final. Não executar scripts de instalação de terceiros sem revisão.

## Resultados
Compilação TypeScript local bem-sucedida. Testes Node.js: primeira execução 5/6; detectada volta do PC ao início devido ao tamanho reduzido da memória de programa. Correção: memória flash virtual de 16.384 palavras, com limite de execução na região carregada. Segunda execução 6/6. Casos: saída D13, entrada D2, limite de loop e tempo virtual, fim da região carregada, validação de entradas, rejeição de estímulo externo em pino de saída. A simulação é digital e isolada; não implementa eletrônica analógica, temporizadores no adaptador, compilação de sketches, conexão física ou interface gráfica. Testes upstream completos e validação por SO pendentes.

## Próximos lotes
Restantes AVR8js (46 arquivos), Wokwi Elements, CAD, URDF, física e robôs. Separar cada upstream e manter licenças, comparar hashes, excluir credenciais e ativos sem permissão e registrar exceções. O material de origem possui 15.244 arquivos verificados, além do acervo visual anterior; duas entradas RAR incompletas e completude global não certificada. Mídia e binários grandes não serão convertidos em texto ou publicados sem licença. Não há mecanismo de publicação em segundo plano.
