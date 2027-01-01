# Catálogo: referências complementares R1

Um cartão principal para cada projeto/modelo explicitamente relacionado a referências complementares. Nenhum arquivo é removido, nenhuma malha é misturada, nenhum status de fabricação é alterado. A referência original e o documento continuam acessíveis por botões internos do cartão, com métricas separadas; o usuário pode abrir a referência original pela operação nativa. Doador físico independente não é ocultado nem tratado como equivalente.

A relação `complementoDe`, `papelCatalogo: 'referencia_complementar'` e opcional `tipoReferencia: 'captura_virtual'` (a relação nativa `alternativaDe` igual ao mesmo principal permite seleção pela Visão Geral) é declarada em fonte/catálogo nativo verificado, não inferida por nome ou semelhança visual. Relação inválida/ausente, identidade ambígua ou cadeia/ciclo ficam visíveis e sinalizadas para resolução. A busca por termos exclusivos da referência encontra o principal; filtros técnicos aplicam-se só ao principal, não somam métricas da referência.

## Integração candidata
Quatro arquivos de runtime na versão local compatível: catálogo nativo com **somente** relações explícitas aprovadas; Hub com cinco âncoras de projeção/contagem/busca/painel; novo módulo `catalogo-complementos.mjs`; Visão Geral com apenas a condição de rótulo `Referência complementar` para o novo papel, preservando o rótulo existente das alternativas normais. O transformador `patch_host.py` é puro, exige SHA-256 do arquivo completo e recusa drift, não grava arquivos. O mapa local autorizado não está publicado. Não substituir a fonte instalada a partir deste PR e não copiar a fonte privada do host para Git. A versão candidata anterior do Hub permanece compatível com o mesmo transformador, sem sobreposição da lógica do acervo. A prova de inspeção visual deve ocorrer em execução nativa autorizada após revisão de versões.

## Testes
- `node --test test-public.mjs` (13)
- `python -B -m unittest -v test_patch` (8)
- `node test-browser.mjs` em Chromium real do CI; o host do teste é sintético, sem dados de projeto. As capturas do CI incluem a abertura da relação pela visão geral sintética, não uma tela do PC.
- O teste isolado prévio com Hub real pinado (não publicado) e respostas sintéticas é adicional; não significa que o PC tenha sido atualizado.

Escopo: candidato, sem alteração de DADOS, motores, geometria, referências externas/licenças, fotos, IDs reais ou instalação.
