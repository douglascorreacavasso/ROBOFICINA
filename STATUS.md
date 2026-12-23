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
