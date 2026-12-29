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
- Instalador sem o atualizador em PowerShell oculto, acusado pelo Kaspersky. Desde a 0.7.0 a Release é montada pelo gerador deste repositório (`ferramentas_instalador`), que não o inclui; o gerador central não é mais usado aqui.

## Execução 22/12/2026 (versão 0.2.0)

- Telas refeitas em `PROGRAMA/web/estudio/` a pedido do Douglas. O código dos robôs, circuitos e oficinas não mudou.
- Conferência: inventário dos 15 robôs idêntico antes e depois; 33 testes antigos em JavaScript com o mesmo resultado; 9 testes em Python passam.
- Detetive da E-Lab: `node PROGRAMA/testes/elab_detetive.mjs` acha 36 de 36 defeitos simulados, com 2,8 medidas em média.
- Falta: abrir e testar no Windows, com placa e multímetro reais.

---
Plano mestre: `DOCUMENTA-O-BASE/PLANO-MELHORIAS-2026-12.md`

## Execução 29/12/2026 (versão 0.7.0)

- Publicação: `.github/workflows/instalador.yml` constrói, instala por cima de uma versão anterior, abre, confere os documentos, confere que não sobrou atualizador e desinstala, tudo no Windows do GitHub. Só publica na `main`.
- Corretor: põe prato no eixo do motor que não alcança a peça, tenta outro lugar quando o apoio fica sem caminho, faz guia redonda quando o centro está ocupado, abre mais espaço na junta que quase não gira e escreve qual peça segura cada junta.
- Projeto próprio (robô do Gerador): GIFs, circuitos com fios e Word provados de ponta a ponta; liberados ao concluir a etapa 4.
- Em aberto: aranha azul com 1 peça solta (anel do giro da cabeça); aranha azul melhorada e aranha de metal ainda sem correção aplicada; WALL-E com rodas dentadas a 12 mm uma da outra e Ø23 (redesenhar); interior dos robôs é provável, nada foi impresso.

- Oficina mecânica: o próprio programa confere e corrige cada robô (`PROGRAMA/oficina_mecanica/corrigir.py`). Abre folga, põe eixo e mancal, muda placa e motor de lugar, prende o que está solto e limita o giro que bate. Se uma medida do desenho for impossível, avisa em vez de esconder.
- Motores ENCAIXE (nada atravessa nada, tudo gira num eixo, nada solto) e PAQUÍMETRO (peça desenhada comparada com a peça real), os mesmos do MOTRIZ.
- FIAÇÃO (`oficina_mecanica/fiacao.py`): cada cabo sai da placa e termina na superfície da peça, passa pelos eixos das juntas e marca onde a parede precisa de furo.
- Ficha: imagem por fora, em camadas, circuitos com fios, lógica de programação e GIF com a corrente passando. Botão "Fazer as imagens e o GIF" na Oficina; sai em `SAIDA/fichas`.
- Movimentos (`web/estudio/movimentos.js`): um GIF com cada motor sozinho (em laranja, o que ele leva) e outro com os motores juntos. O robô é assentado no chão pelo peso das peças em cada quadro, e o programa procura até onde dá para ir sem tombar. Roda sem motor aparece como "gira solta".
- Documento do robô em Word (`oficina_mecanica/documento.py` e `web/estudio/documento.js`): fotos, camadas, circuitos, 3 GIFs, peças, cabos, programa e conferência. Em projeto próprio só libera depois de "Concluir etapa de circuitos" e trava de novo se o circuito mudar. Sai em `SAIDA/documentos`; os do catálogo vêm prontos em `PROGRAMA/web/documentos` e abrem pelo ícone no cartão do Hub.
- Loona: conferido na loja da KEYi que são 2 motores de roda e 4 no corpo e nas orelhas. Roda da frente sem motor; um motor de ombro por perna.
- Limites: placas, peças internas e lógica dos robôs comerciais são proposta, porque os fabricantes não publicam. Dentes, fios e tecido são conferidos só parados. Nada foi impresso nem montado.
- Testes: `PROGRAMA/testes/test_oficina_mecanica.py` e `PROGRAMA/testes/test_documento.py`.

## Execução 29/12/2026 (versão 0.6.0)

- 9 réplicas refeitas pelas fotos: Loona, Kata, Pophie, AIBI, LOOI, Umi, Moflin, Linkiki e WALL-E, com o interior provável. Costas, interior e medidas não publicadas são estimados.
- Tela nova Desenho e mecânica: desenho técnico com cotas, corte e DXF; conferência do modelo contra a foto; par de engrenagens, planetária, came e quatro barras. Usa 5 motores novos do MOTRIZ.
- Conferência de frente: Pophie 97 % de coincidência, AIBI 97,4 %, Loona 90 a 96 % conforme o lado.
- Pelo em fios, com raio-X, STL e peso certos.
- Nenhum mecanismo ou engrenagem foi impresso ainda.
