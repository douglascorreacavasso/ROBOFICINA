# EMO igual às fotos (23/12/2026)

- `medidas_emo.json`: medidas em mm, tiradas do ajuste conjunto de 5 fotos do EMO real (4 quadros de `REFERENCIAS/quadros/v01_tiktok_emo` e `fotos_doug/emo_original_skate.png`), presas à largura, à altura e ao fundo da FCC (95 × 118 × 67 mm).
- `gerar_emo_fiel.py <pasta>`: gera as peças `.visor.json` (as que estão em `web/modelos/emo`).
- `gerar_js.py`: grava `web/emo_fiel.js` com as mesmas medidas.
- Diferença entre o contorno do modelo e o das fotos: mediana de cerca de 1 pixel em fotos de 640 pixels de largura.
- O que as fotos não mostram e é proposta nossa: tudo por dentro, a parte de trás vista de frente e o fundo das solas e do skate.
- `modelagem/ficha_emo.py` é a versão antiga da forma. Não rodar por cima destas peças.
