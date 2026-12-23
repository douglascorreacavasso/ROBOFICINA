# Checklist de release manual (proposta, não workflow ativo)

- Origem: checkout oficial na revisão Git selecionada e confirmada, dependências com hashes aprovados e inventário SBOM; avaliar o pacote privado V1.4 quando sua leitura autorizada estiver disponível.
- A CI deve partir de um runner limpo, dependências pré-provisionadas e versões fixadas; não chamar o gerador universal antigo nem baixar/rodar ferramentas no computador do usuário. Nenhuma ação de publicação nessa rodada.
- Preparar payload com launcher e Python legítimos, sem privilégios extras e sem atualizador legado, somente arquivos revisados; produzir manifesto com nomes relativos e SHA-256 por arquivo. Obter aprovação autenticada do digest do manifesto antes de gerar o Inno.
- Gerar source `.iss` com lista explícita de arquivos. Rever o texto e revalidar manifesto imediatamente antes da compilação com Inno Setup já disponível. Compilar somente em sandbox Windows separado. Validar launcher, ícone, versão, upgrade em ambiente limpo, downgrade, rollback, logs, remoção, preservação do acervo, ausência de run/scheduled tasks e de acesso à rede inesperado. Não instalar sobre o computador do usuário durante esse teste. Revisar assinaturas/confiabilidade e obter pinos por meio independente autenticado, preferencialmente assinatura com certificado/chave confiável já estabelecida.
- A prova de integridade é independente do antivírus. Só depois de homologação, revisão da detecção e confirmação do usuário considerar a distribuição final. Se o antivírus sinalizar o artefato, parar e investigar: não restaurar, excluir do AV, ignorar alerta ou tentar ofuscar.
- O instalador anterior pode ter deixado tarefa agendada e dados. Não faça upgrade direto desta fonte até existir estratégia de migração/homologação que preserve os dados e confirme ausência do atualizador antigo, sem manipular proteção.

## Interface dos dois scripts

`verificar_atualizacao.py --help` e `gerar_iss_manual.py --help` documentam parâmetros. O primeiro só compara bytes locais com SHA/commit confiáveis e retorna recibo, nunca executa. O segundo só escreve uma fonte nova (não sobrescreve) após validação de manifesto. Os hashes de fixture não são pinos de produção. Não foi disponibilizado qualquer .exe.

Teste de regressão: `python -m unittest -v test_manual.py` (somente biblioteca padrão).
