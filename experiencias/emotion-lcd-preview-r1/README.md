# ROBOFICINA ← EMOTION — ponte de prévia LCD R1 experimental

Receita **sintética e autoral, retangular**, validada no formato nativo do LCD e convertida pelo próprio `LCD.svg`. O SVG gerado internamente é rasterizado em um canvas novo (320×240), entregue à função real `pecas.tela` de ROBOFICINA, que cria uma `THREE.CanvasTexture` e um plano com o material. Não converte parâmetros para `Rosto`: esse renderer tem formas e semânticas diferentes. Nenhuma receita legada, robô, catálogo ou personagem é alterado. Não é integração instalada: prévia isolada estática, sem animação, voz, arquivos de Bimo, atuador, firmware, hardware, API externa ou rede remota.

## Dependências e início
Em cópia nova do candidato, tenha checkouts dos próprios projetos nos commits **EMOTION f7a4a4ae20122952bb25200f7a6ca944df56d8a7** e **ROBOFICINA d2450e7a8f93699671725e28f0bc424a1a88e88c**. `prepare_native.py` copia seis fontes específicas verificadas pelo hash Git, incluindo a versão Three.js 160 distribuída pelo próprio projeto (licença MIT preservada na cópia). Sem download automático nem reempacotamento de terceiro.

* `python prepare_native.py --robot /copia/ROBOFICINA --emotion /copia/EMOTION`
* `python serve_preview.py` — abrir o endereço loopback impresso. Interface de exemplo e JSON local, alvo/forma restritos. A tela 3D exige WebGL. **Não homologada neste ambiente**.
* QA Node em uma **nova** cópia, com Node ESM (testado v24.24.0) e dependência facultativa `@napi-rs/canvas@0.1.100` já instalada. `python prepare_native.py --robot /copia/ROBOFICINA --emotion /copia/EMOTION --node`; `node qa_node.mjs`. As imagens/resultados são locais; o teste não sobrescreve um recibo anterior.

## Resultado
25/25 verificações em 0,105651 s, dois exemplos novos e rasterização real Skia. SVG idêntico ao LCD original, igualdade de todos os bytes RGBA contra rasterização separada, cor/camada verificadas, textura e plano Three nativos, rejeições de alvo, forma, campos desconhecidos, valores, links, camadas inválidas, procedência e tamanho. Catálogo preservado e entrada imutável. Não é prova de WebGL, fidelidade fotográfica, expressões físicas nem identificação de rosto. Capturas da textura são PNGs de canvas **offline**, não screenshots de interface. Chromium wrapper presente, binário ausente; Playwright cache ausente; nenhum navegador instalado ou contornado. `proof-node.json` é o recibo agregado de fato executado. Os arquivos `qa*.html/.mjs` e `qa_runner.py` fornecem teste futuro da interface, não uma validação realizada.

A verificação `texture_disposable` registra versão de atualização positiva da textura e retorno sem erro das chamadas de descarte; não mede memória gráfica liberada. O teste futuro de navegador intercepta requisições não locais por tipo e não apresenta um número de rede validado nesta rodada.
