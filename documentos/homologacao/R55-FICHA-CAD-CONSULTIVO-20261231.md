# R55 — Ficha técnica declarativa de estudos CAD

Base: PR #17 (1f512ba1d336a97ff749a5dbe517da3564a6186e), cumulativa R54. Nenhum modelo aprovado substituído. Não foram encontrados os ativos privados necessários para reproduzir a bailarina e o cachorro; esta revisão não finge entregar seus projetos.

1. A rota nativa `/api/oficina/mecanismos` produz uma ficha determinística a partir dos próprios envelopes: peças/centro/dimensões e rotação; juntas/pai/pivô/eixo/curso e vínculos de peças e filhas, em mm e graus. O recibo existente passa a cobrir integralmente a ficha.
2. A bancada Estudos > Laboratório mecânico apresenta as tabelas e exporta a ficha JSON sob ação explícita. Trocar família limpa o resultado antigo e desativa os downloads até gerar o novo.
3. A validação declarativa rejeita números não finitos, dimensões não positivas, eixos não unitários, pivôs/centros malformados, rotações incompatíveis, tipos ou DOF divergentes, ciclos e pose inicial fora do curso. Isso não prova colisão, carga, fabricação, movimento real ou eletrônica.
4. Materiais, fixação e acionadores desconhecidos aparecem como “não especificado”; lacunas não desaparecem por um teste numérico. A fabricação permanece bloqueada.

O teste de contrato percorre as quatro famílias existentes e casos negativos, sem banco ou acionamento. Testes do produto/serviço local não são homologação física.

Evidência 31/12: 11 métodos unittest passaram na nuvem (7 regressões, 4 novos; subcasos de quatro famílias, 15 entradas inválidas e quatro chamadas pelo handler HTTP nativo), sintaxe do componente JavaScript válida. Navegador/empacotamento Windows não homologados. Nenhum banco ou porta de hardware foi aberto.
