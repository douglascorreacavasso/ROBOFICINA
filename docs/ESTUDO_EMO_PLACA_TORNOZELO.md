# EMO original: estudo geométrico de pernas, placa frontal e tornozelo

**Candidato parcial, não homologado no aplicativo ou no robô físico.** Não substitui a malha oficial. A referência externa visual mostra placa frontal descendendo sobre o pé, mas não fornece dimensões internas nem eixo mecânico certificado. Referências públicas: https://living.ai/product/emo/ e https://living.ai/emo-specs/. Foto local apenas inspecionada, não distribuída.

## Antes / depois

- Visor original: perna começa em Y=18,498 mm; pino anterior Y=12/Z=-2,1, raio 1,5; vão radial mínimo de 4,9984 mm. Original tem placa curta e abertura lateral.
- Candidato autoral: placa desce a Y=8 mm, frente Z=17,8 mm, largura 13,8 mm. Pivô proposto (não medido OEM) em X=±13,8/Y=12/Z=11. Pino geométrico Ø3 mm e furo Ø3,4 mm. Duas orelhas externas à coluna com folga axial lateral de 0,5 mm; comprimento proposto 31,3 mm.
- Curso discreto local: 121 posições por lado em ±30°, incremento 0,5°. A placa movida permanece acima de 6,5359 mm; recorte central do apoio vai até 6 mm, margem 0,5359 mm. As orelhas ficam separadas da coluna em X durante rotação em X. A base é uma montagem de prismas e anéis fechados (não união booleana nem STL de fabricação).
- Pé candidato sem compensação: ao girar ±30° em torno do novo pivô, mínimo Y=-14,7173 mm; portanto não resolveria o piso simplesmente trocando o pivô. O módulo de apoio calcula somente o deslocamento do robô sobre plano fixo, preservando skate. 242 avaliações individuais de pés confirmam o cálculo. Movimento combinado, centro de massa, aderência, torque e resposta dinâmica não foram homologados; não usar a correção como prova de marcha real. No skate, permanecer neutro até que contato físico seja modelado.
- Quatro servos representados por vínculos exclusivos e uma junta visual independente. Sem fabricação interna suposta.

## Geração e reprodução

Dependências locais Python/NumPy e Node. Pillow é opcional apenas para a comparação de projeções.

Em uma pasta de trabalho **isolada**, executar:
```
python -B PROGRAMA/modelagem/experimental/gerar_pernas_emo.py saida
```
A rotina de teste Python espera a subpasta `saida` ao lado dos scripts em uma cópia isolada; nela executar `python -B gerar_pernas_emo.py saida` e `python -B test_pernas_emo.py`. Executar a auditoria JS no diretório de trabalho correspondente: `node PROGRAMA/web/estudio/test_apoio_emo_candidato.mjs saida`.

Saídas: 8 malhas (espelhamento e pinos de estudo), visor na codificação base64 float32/uint32 usada pela aplicação, STL de visualização em milímetros e GLB em metros, manifestos SHA-256 e rig proposto. Todas as representações derivam de uma receita única, não de exportações divergentes. O teste verifica equivalência triângulo a triângulo. Projeções comparativas frontais/laterais de malha real local: `python -B comparar_visores.py <pasta_dos_visores_originais> <comparacao_local.png>`. Não incluir os originais ou projeções em publicação.

Resultados executados no Windows: 10/10 testes Python; verificador independente JS confirmou quatro servos, dois pinos de geometria declarada compatível e 242 avaliações no plano fixo. A inspeção visual confirma extensão frontal, mas o contorno continua poligonal aproximado e a aparência não está homologada. Nenhuma substituição de arquivos originais, instalação ou publicação de assets. Próximo gate: integração em cópia do software, ajuste visual com vistas múltiplas e malhas suavizadas, validação de contato combinado e avaliação física por usuário.
