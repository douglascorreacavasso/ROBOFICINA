# Planejamento de passada e contraprovas

Esta camada é consultiva. Não controla o robô, não executa fornecedores nem incorpora memórias externas. A ficha do cão continua distinta da ficha do gato. O contato é planejado e ideal, não medido; IK e apoio são provas matemáticas amostradas, não ensaio físico.

Abordagens: deslocar o corpo com patas plantadas, considerar centro de massa e casco de apoio, elevar uma pata por vez no passo lento, resolver duas rotações sagitais mais eixo lateral (3R). Um trote diagonal apenas tem pares de contato e não passa a condição **quase-estática** desta revisão; não se conclui que um trote dinâmico seja impossível. Aplicar procedimento a uma cadeia de dois eixos paralelos é bloqueado explicitamente; a alternativa 3R constitui proposta separada de engenharia.

Fonte primária adicional para conhecimento específico canino: [Positioning of pivot points in quadrupedal locomotion: limbs global dynamics in four different dog breeds](https://pmc.ncbi.nlm.nih.gov/articles/PMC10360120/). Não foram reutilizados dados, figuras ou código; dimensões dos testes são sintéticas. Referência de gatos: [estudo de passos e postura felina](https://pmc.ncbi.nlm.nih.gov/articles/PMC4644224/).

Rotas:
- `/api/oficina/biomecanica`: consultar catálogo e cálculos.
- `/api/oficina/replanejamento`: `entrada = {desafio:{schema:"roboficina.desafio-mecanico/1",id:"fixture"},modelo:{perfil,...}}`. O retorno inclui as propostas, motivo de bloqueio, contatos previstos, ângulos e resíduo FK. Não aciona nenhum provedor ou mecanismo.
- Para os testes: `cd PROGRAMA; python -B test_planejador_apoio.py; python -B test_biomecanica.py`.

Não instalar automaticamente. Validar curso, interferência em movimento, torque, massa, atrito, contatos e estabilidade dinâmica antes de avançar.
