# ROBOFICINA — biblioteca eletromecânica aberta (candidata)

Base: ee941f725705e60b80f2eb3ae8e0e214b8a69cba. Não instala nem muda catálogo anterior, perfil ou dados. Abre pela página inicial do programa (link no rodapé) ou diretamente /componentes_eletromecanicos.html no servidor ROBOFICINA.

## Escopo
31 registros legados importados do CATALOGO de oficina_eletrica.js como estimativas, 19 novos: 15 sintéticos de bancada e quatro referências nominais parciais de fabricantes. Contrato roboficina.component.v1: categoria, envelope xyz em mm, massa nullable, portas com posição local nullable, eixo cardinal, interface, diâmetro nominal nullable, certeza e origem. Variantes próprias editáveis, colagem/importação JSON, montagem paramétrica cartesiana, rotação em quartos, ligações nominais, análise de interferência conservadora AABB, massa conhecida vs desconhecida, BOM e assembly JSON. pecaMetadata converte para a camada userData.peca anterior sem declarar imprimível. O visual é projeção isométrica de volumes simplificados em canvas, não CAD sólido/manufaturável; a malha e tolerâncias físicas não estão homologadas. O contrato de braço/BINO pode apontar component_id e port_id; a prova usa servo sintético, não o modelo físico BINO. A referência aérea na tela é somente ilustração autoral sem escala, controladores, pinagem, voo, alcance, carga, navegação, hélices funcionais ou montagem fabricável.

## Fontes primárias
- Pololu 2365: https://www.pololu.com/product/2365/specs (corpo, massa, diâmetro nominal do eixo; comprimento total ambíguo; sem CAD).
- TowerPro SG90: https://towerpro.com.tw/product/sg90-analog/ (massa e envelope nominal; tabela complementar difere, encaixe não validado).
- SKF W 623: https://www.skf.com/ca/en/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-W%20623 (diâmetros e largura; massa desconhecida).
- Arduino Nano: https://docs.arduino.cc/hardware/nano/ (largura/comprimento/massa; altura desconhecida).
Somente fatos nominais e links, não imagens, desenhos, manuais ou CAD de terceiros. Geometrias ilustrativas autorais. Licenças de material de terceiros não presumidas. A classificação manufacturer_partial não significa peça medida.

## Provas
Executar no checkout candidato (Node 24 já disponível): `node PROGRAMA/nucleo/web/prova_componentes.mjs CAMINHO_NOVO_DE_LAUDO.json`. 22/22 provas de catálogo, massa, portas, interferência, incerteza, transmissão ideal, variantes e adaptador de contrato. Edge headless com perfil descartável e servidor loopback temporário: 8/8 cliques/ações de DOM (busca, criação de variante, adicionar, atualização de massa e rejeição por afastamento, canvas); captura real browser-smoke.png. Não é homologação física, não houve hardware ou alteração de produção. O exemplo de motor/engrenagem contém uma sobreposição AABB indicada, não escondida. As caixas desconhecidas não são desenhadas; abstenção é explícita. Sem solver de forças/fluxo/torque.
