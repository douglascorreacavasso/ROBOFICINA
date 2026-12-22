# ROBOFICINA · Mesas de inspeção M1–M3
A camada em `inspecao-mesas-v1` é somente leitura. A referência visual veio
dos briefings de redesenho em 22/12/2026; páginas originais, modelos,
bancos e firmware permanecem intactos.

## Contrato de entrada
- Hub/Visão Geral: `../inspecao-v1/?id=<id>`.
- Mesa: `index.html?id=<id>&mesa=1|2|3`, resolução via `projectSummary`.
- Sem malha atestada, abstenção; fixture acessível de forma explícita em
  cada página e identificada sempre como **não é o robô do catálogo**.
- A única malha vinculada nesta rodada é a casca existente BMO em
  `../modelos/bmo_oficial/corpo.visor.json`. Seu campo `fonte` atribui
  o modelo a Bren Poly / Printables 1582055 (CC BY-NC informada pelo ativo).
  Esta camada não duplica ou redistribui a malha. BMO do catálogo não é
  confirmação de identidade/arquivo do Bimo pedido posteriormente.
- A interface desenha uma projeção amostrada. As contagens/envelope
  derivam do conjunto inteiro, não da amostra. O motor nativo
  `malha_topologia_v5.js` calcula diagnóstico em memória, mas a interface
  só apresenta indicadores da entrada (`antes`) e não salva reparo.
  A medida do envelope é em unidades do ativo, sem calibração física.
- M2 e M3 não recebem eixos, juntas, sensores ou medidas atestadas do
  catálogo. Na fixture RF-LAB são diagramas declarados, não cálculo
  de cinemática, estabilidade, colisão, torque, cobertura ou leitura real.
  Nenhuma conexão com hardware, câmera, firmware ou motor novo.

## Testar
`python -B proof.py --root <raiz-web> --browser <Chromium> --evidence <saída-isolada>`.

Chromium 151.0.7922.34: M1 verificou o ativo original
(61.731 vértices, 97.326 triângulos, 0 arestas abertas, 0 arestas
não-manifold, 0 degeneradas, 1 componente no diagnóstico inicial);
M2/M3 controlaram apenas as camadas de fixture. Nenhuma escrita/rede
externa ou erro JS; móvel 390 px emulado, não dispositivo físico.
