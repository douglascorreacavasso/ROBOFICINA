# Baselines de todos os 15
Complemento de MATRIZ-15.md. O lote 6 executou comparação de seis restantes sem deformar:
- Eilik DQ, cabeça rígida: 88,531% IoU.
- LOOI sem celular: 75,983%.
- Ortomi Umi: 55,416%.
- Linkiki: 89,007%.
- KATA: 77,458%, topo ocluso por mão; sem validação de escala.
- BMO ativo de terceiro: 75,129%, somente leitura.
Única vista não permite homologação nem reconstrução multivista. Recibo inclui erros de contorno, excesso/falta e concordância entre motores. Mini WALL-E HVT Lab possui geometria procedural real: 326 meshes, 309371 vértices, 108082 triângulos, caixa exportada 52,5×70,654×61,134 mm. Duas vistas do vídeo original local: IoU 64,759% e 69,271%. A estrutura vazada exige métrica de contorno e máscaras de partes, sem confundir exterior aproximado com sólidos. Site do autor [Huy Vector](https://www.huyvector.org/robots-kinetic/wall-e-ai); o próprio código da ROBOFICINA atribui ao HVT Lab. Receita do export: Node 24, importador local (ROBO_NUCLEO apontando para PROGRAMA/nucleo/web), URL file:// do loader em Windows, executar walle-proc.mjs com PROGRAMA/web/robos.js e novo JSON privado de saída. Em seguida walle_audit.py com --geometry, --roboficina, --engines, --config (lista privada das vistas: path relativo a REFERENCIAS, roi, polygon e yaw/pitch) e --out novo. Nenhuma foto privada ou malha publicada.
Resultado 15/15 baselines reais, 8 estudos de alteração: quatro rejeições visuais, três estudos dimensionais sem holdout e um aprovado exclusivamente no critério visual (BMO Brux), sem homologação industrial ou instalação.
