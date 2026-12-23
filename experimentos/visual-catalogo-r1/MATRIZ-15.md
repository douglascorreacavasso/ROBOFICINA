# Matriz 15 robôs — auditoria de carcaças, lotes 1–5

Todos inventariados a partir do catálogo real. Só BMO Brux passou o limiar de ganho de IoU em duas vistas; três candidatos dimensionais melhoraram caixa porém não têm teste visual independente. Nenhum está homologado para instalação/fabricação. As fotos e modelos ficam privados no disco E, sem distribuição.

|ID|Malhas / refs locais|Resultado|Próximo passo e fonte|
|---|---:|---|---|
|emo|24 / 2|Pernas rejeitadas, IoU 77,995→76,758%; 77,128→76,658%|Nova geometria localizada de pernas e pés; frente/lado neutros sem skate, [Living.AI](https://living.ai/product/emo/)|
|emo_original|24 / 4|Melhorou 73,790→74,329%; 87,253→87,636%; abaixo do gate na segunda vista|Vista lateral neutra calibrada, visor e pernas, [Living.AI](https://living.ai/product/emo/)|
|eilik|14 / 2|Caixa dimensional candidata 108×133×105 mm (X/Y/Z); duas fotos locais duplicadas|Foto lateral genuína e braços em pose neutra, [Energize Lab](https://www.energizelab.com/eilik/)|
|eilik_dq|14 / 1|Inventário; mesma caixa local do Eilik, especificação DQ separada não confirmada|Frente/lado e dimensões para variante, [fabricante](https://store.energizelab.com/products/eilik-dq)|
|aibi|10 / 2|Cabeça -15%: fit 78,847→88,651%; holdout 86,356→85,221%; rejeitada|Fotos cabeças frontal/lateral sem dock, [Living.AI](https://living.ai/product/aibi-pocket/)|
|loona|22 / 2|Cabeça rígida +15%: fit 68,455→73,404%; holdout 67,283→67,049%; rejeitada|Pose neutra sem dock. OEM 8,3 L×6,8 W×6,8 H pol; incompatível com caixa local de ~111×192×100 mm, não corrigir globalmente, [KEYi](https://keyirobot.com/products/petbot)|
|looi|10 / 1|Inventário; local 99,28×109,77×86,03 mm|Foto base sem telefone, lateral, posição suporte. Fabricante 110×98×110 mm com ordem de eixos ambígua, [LOOI](https://looirobot.com/products/looi-robot)|
|bmo|13 / 1|Viewer ativo de terceiro CC BY-NC, sem modificação|Separar autoria/licença e verificar ficha divergente, não copiar/republicar.|
|walle|0 / 0|Viewer procedural; sem ficha de malha|Renderizar geometria procedural própria, referências autorizadas e sem cópia de modelo de terceiro.|
|bmo_brux|14 / 2|**Candidato visual aprovado** IoU 79,173→85,039% e 81,063→85,245%|Avaliar medidas e juntas após ajuste largura carcaça rígida; sem homologação ou publicação de IP/personagem, somente método e dados agregados.|
|moflin|5 / 1|Candidato caixa dimensional 130×90×180 mm; erro anterior 0,423/2,968/13,116 mm → 0|Frente e lado sem cama, observar pelúcia e juntas, [CASIO](https://support.casio.com/global/en/moflin/manual/PE-M10_en/JEAWSYzhcohyhc.html)|
|ortomi_umi|6 / 1|Local 80×71,5×52,9 mm; OEM lista 4,7×4,9×3,2 cm (ou 4,0 cm em página alternativa), não escalar sem confirmar variante/eixos|Frente e perfil das orelhas, [Ortomi](https://ortomi.com/product/umi/)|
|linkiki|3 / 1|Inventário; caixa local 114,38×83,50×98,79 mm|Fabricante crowdfunding identificado, sem dimensão validada; foto neutra frente/lado, [Linkiki](https://www.kickstarter.com/projects/lqq/linkiki-your-ai-companion-that-truly-knows-youai-pet)|
|kata|11 / 1|Local 171,98×223,26×154,41 mm; OEM 400×370×270 mm (X/Y/Z), discrepância incompatível com limite de deformação|Confirmar que Noa/Niko e escala representam mesma entidade; redefinir geometria, [SwitchBot](https://support.switch-bot.com/hc/en-us/articles/38038996629015-What-Are-the-Dimensions-of-SwitchBot-KATA-Friends)|
|pophie|7 / 1|Candidato caixa dimensional 145×155×130; erros 18,997/0,068/0,972 mm → 0|Foto sem dock, frente e perfil; pelúcia, articulação, [Pophie](https://pophie.com/support/faq)|

Prova: receipt.json + lot2–lot5-receipt.json. Lotes de ajuste visual usam fotos existentes de procedência limitada, sem copiar imagens de web. As páginas oficiais fundamentam apenas identidade e medidas explicitadas, não foram convertidas em uma comparação pixel a pixel. Profundidade não calibrada: 100% desconhecida. Os IDs EMO compartilham pasta de 24 malhas; soma 177 entradas, não peças distintas. O protótipo não publica geometrias, não instala, não atualiza viewer ativo, não gera STL para fabricação.
