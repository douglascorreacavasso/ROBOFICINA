# Eilik (branco e DQ) refeito pelas fotos

- Fotos: `REFERENCIAS/fotos_doug/eilik_branco.png`, `eilik_dq_laranja.png` e `eilik_dupla_rindo.png`.
- As três câmeras e as formas (cabeça, viseira, corpo, base, braço) foram ajustadas juntas sobre os contornos das fotos. Escala: 133 mm de altura e 108 mm de largura, da ficha da Energize Lab.
- `medidas_eilik.json`: resultado do ajuste. `gerar_eilik_fiel.py <saída> branco|dq [pasta STL]`: gera as peças (fechadas, em mm). `eilik_dq.py`: peças só do DQ. `gerar_js.py`: medidas usadas pelo programa.
- Conferido nas fotos: contorno da cabeça, viseira, corpo, base, gola e o mesmo braço nas 4 posições visíveis. O sensor da barriga fica na frente exata do corpo; a cabeça gira separada do corpo (na foto branca ela olha para a frente com o corpo virado 21°).
- Estimado, porque nenhuma foto mostra: costas do corpo e da cabeça, fundo da base, interior e a parte de trás das ferramentas do DQ (só há uma foto dele). O desgaste da tinta do DQ foi refeito como lascas claras nas mesmas regiões da foto (viseira, borda da gola e aro da base), não risco por risco; as letrinhas do motor são ilegíveis na foto e viraram um bloco de traços.
- `montado.py`: junta as peças num STL só, para conferência.
- Precisa de numpy, scipy e manifold3d.
