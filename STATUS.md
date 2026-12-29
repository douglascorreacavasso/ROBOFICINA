<!-- PLANO-MELHORIAS-2026-12-21 -->
# STATUS — ROBOFICINA

**Status oficial:** ATIVO
**Atualizado em:** 21/12/2026 (plano de melhorias consolidado)

**Prioridade no plano:** Etapa 3

## Checklist (lista fechada — sem feature nova no meio)

- [ ] Frente 1 — fluxo principal: checklist tela a tela do que quebra e corrigir só isso
- [ ] Frente 2 — limpeza de acervo (~15 mil arquivos) só DEPOIS da frente 1
- [ ] Não misturar bug de UI com faxina de repo no mesmo commit

## Por quê

Fecha o produto antes de gastar horas varrendo arquivo.

<!-- EXECUCAO-2026-12-21 -->
## Execução 21/12/2026

- Varredura estática (compilação Python + sintaxe JS): 0 arquivos quebrados. Nenhum código alterado.

<!-- EXECUCAO-2026-12-22 -->
## Execução 28/12/2026 (versão 0.5.0)

- Catálogo com 20 robôs: 4 robôs-aranha novos feitos a partir das fotos e a versão melhorada do azul. BMO 1 é o principal; BMO 2 é a versão alternativa.
- Eilik laranja (DQ07) refeito: arma, ombro e letreiro pela foto; 4 motores internos prováveis.
- Biblioteca: 18 mecanismos com medidas ajustáveis (tentáculo, pegador de dobras, garras, braços, SCARA, delta, Stewart...) e 106 peças de vários tamanhos.
- Placa do zero: escolha de blocos, posição e trilhas automáticas, verificação, Gerber, furação, lista de peças e pinos.h.
- Gerador de robô: cabeça, corpo, braços e base de robôs diferentes, com encaixes, equilíbrio, servo de cada junta, circuito proposto e programa.
- Limites: nenhuma placa foi fabricada; nenhum mecanismo foi impresso; costas e interior dos robôs que as fotos não mostram são estimados. Loona, LOOI, AIBI, WALL-E, moflin, umi, linkiki, kata e pophie ainda não são cópias fiéis.

## Execução 23/12/2026 (versão 0.4.0)

- Eilik branco e Eilik DQ refeitos sobre as fotos: câmera das 3 fotos e formas ajustadas juntas, presas a 133 × 108 mm. Olhos, sorriso, gola, letreiro, ombros, ferramentas e pintura gasta tirados das fotos. Gerador e medidas em `PROGRAMA/modelagem/eilik_fiel/`.
- A cabeça do Eilik agora gira separada do corpo e o braço gira no eixo do ombro. No DQ o curso do braço vai de -6° a 24°: acima disso a parafusadeira bate na cabeça.
- Não dá para conferir pelas fotos: as costas, o fundo da base, o interior e a parte de trás das ferramentas do DQ (só há uma foto dele).

## Execução 23/12/2026 (versão 0.3.0)

- EMO branco e EMO original refeitos sobre as fotos: medidas tiradas de 5 fotos ao mesmo tempo, presas a 95 × 118 × 67 mm. Contorno do modelo a cerca de 1 pixel do contorno da foto (mediana, fotos de 640 pixels). Gerador e medidas em `PROGRAMA/modelagem/emo_fiel/`.
- Tornozelo do EMO agora tomba de lado, como no vídeo; o corpo inclina sobre o pé de apoio e o outro pé sai do chão.
- Skate refeito pela foto, com a ponta levantada.
- Não dá para conferir pelas fotos: o interior, o fundo das solas e as costas vistas de frente.

## Execução 23/12/2026 (versão 0.2.2)

- Revisão da 0.2.1 no Windows, tela por tela.
- A mesa de Circuitos tomava o clique das abas da barra de cima; corrigido. A barra também deixou de ser refeita a cada mudança, o que perdia cliques, e a aba pedida fica marcada enquanto carrega.
- Lados por extenso ("esq."/"dir.") no Corpo e nos Sensores; etiquetas de sensores vizinhos não se cobrem mais; linha do tempo escreve "repete sem parar"; barra de rolagem do Hub no tema; miniaturas carregam todas de uma vez; placa do E-Lab com margem.

## Execução 22/12/2026 (versão 0.2.1)

- Ícone próprio no executável, no instalador e no menu Iniciar.
- Fabricação mostra a lista de peças desde o início, com o andamento da conferência; nome de cada peça em cima dela.
- Mecânica avisa quando o servo não aguenta; lados escritos como (esq.) e (dir.).
- Bancada 3D enquadra a arena inteira em qualquer tamanho de janela.
- Instalador sem o atualizador em PowerShell oculto, acusado pelo Kaspersky. O gerador central ainda o inclui: não publicar Release antes de trocá-lo.

## Execução 22/12/2026 (versão 0.2.0)

- Telas refeitas em `PROGRAMA/web/estudio/` a pedido do Douglas. O código dos robôs, circuitos e oficinas não mudou.
- Conferência: inventário dos 15 robôs idêntico antes e depois; 33 testes antigos em JavaScript com o mesmo resultado; 9 testes em Python passam.
- Detetive da E-Lab: `node PROGRAMA/testes/elab_detetive.mjs` acha 36 de 36 defeitos simulados, com 2,8 medidas em média.
- Falta: abrir e testar no Windows, com placa e multímetro reais.

---
Plano mestre: `DOCUMENTA-O-BASE/PLANO-MELHORIAS-2026-12.md`

## Execução 29/12/2026 (versão 0.6.0)

- 9 réplicas refeitas pelas fotos: Loona, Kata, Pophie, AIBI, LOOI, Umi, Moflin, Linkiki e WALL-E, com o interior provável. Costas, interior e medidas não publicadas são estimados.
- Tela nova Desenho e mecânica: desenho técnico com cotas, corte e DXF; conferência do modelo contra a foto; par de engrenagens, planetária, came e quatro barras. Usa 5 motores novos do MOTRIZ.
- Conferência de frente: Pophie 97 % de coincidência, AIBI 97,4 %, Loona 90 a 96 % conforme o lado.
- Pelo em fios, com raio-X, STL e peso certos.
- Nenhum mecanismo ou engrenagem foi impresso ainda.
