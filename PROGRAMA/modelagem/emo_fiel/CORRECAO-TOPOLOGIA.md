# EMO — candidato de correção topológica (23/12/2026)

Base pública 80ab95fd9833847548f9dd2157376bd0fc16f7fc (ROBOFICINA 0.3.0). Este ramo corrige **somente quatro malhas de visualização** e o gerador que as exporta; os arquivos de fabricação STL não foram alterados nem homologados. Não instalar ou promover automaticamente. A precisão fotográfica/geométrica real continua dependente de referências independentes e medidas rastreáveis.

## Causa: anéis coincidentes ou extremos repetidos

A exportação float32 tinha arestas com vértices de coordenadas idênticas, mas índices diversos. As contagens de incidência fechadas não evidenciavam os triângulos sem área. O reparo registra apenas arestas colapsadas exatas; une seus índices, preserva ordem dos restantes e elimina somente as faces que colapsam. Não há tolerância de distância, movimentação de vértices nem solda global de componentes. Rejeita reparo se deixar arestas abertas, não-manifold, winding incoerente ou faces degeneradas remanescentes.

|Peça|Triângulos degenerados antes|Depois|
|---|---:|---:|
|cabeca_casca|640|0|
|camera_recorte|16|0|
|pe_base_d|320|0|
|pe_base_e|320|0|
|**Total**|**1296**|**0**|

QA Windows, Python 3.14.6, NumPy 2.5.5, OpenCV 4.14.0 e SciPy 1.18.0: 32/32 peças verificadas; 28 malhas não afetadas com arrays idênticos, 4 malhas corrigidas com todos os triângulos não degenerados exatamente iguais. Componentes conectados, característica de Euler, bounds, fechamento e orientação preservados. Área e volume assinado iguais dentro de rtol=1e-11, atol=1e-9. Seis projeções rasterizadas por peça (24 em total) invariantes pixel a pixel. Reparo idempotente; contraprovas: índice inválido rejeitado e coordenadas vizinhas não soldadas. Comparação também gerou todas as 32 peças no próprio gerador corrigido, tolerância numérica de reexecução de 0,0001 mm. Dados por peça em emo-topology-receipt.json.

## Reproduzir

Em uma cópia isolada do repositório que contenha o commit base:

    cd PROGRAMA/modelagem/emo_fiel
    python -B test_emo_topology.py --repo <checkout-do-repositorio> --out <pasta-nova-de-QA>

O ensaio lê os blobs da base no Git, gera apenas saídas de QA na pasta nova e não usa produção, fotos privadas ou hardware. Requer NumPy, SciPy e OpenCV. Os dados métricos são de geometria digital, não de um objeto físico.

## Limites e integração

- Não demonstra fidelidade OEM, interior, folgas, espessura, sensores físicos, marcha, resistência mecânica ou segurança para fabricação. O STL histórico deve ter uma auditoria e eventual regeneração própria; este ramo não o substitui.
- A versão 0.3.0 do EMO relatava ajuste de cinco fotos, mediana de cerca de um pixel; ainda não há holdout físico/calibrado independente desta auditoria.
- Candidatos de catálogo visual e SoftLab divergem do ancestral ee941f7; não foram auto-integrados. Os resultados visuais antigos do EMO precisam revalidação com a malha nova.
