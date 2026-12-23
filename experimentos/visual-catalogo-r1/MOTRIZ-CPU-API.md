# Integração candidata MOTRIZ → ROBOFICINA: silhueta de câmera fixa
A API real `audit_v2.compare(base,can,ref,cam,render,raster_backend="motriz_cpu")` aceita a variante NumPy derivada do teste MOTRIZ L2-15. A chamada sem argumento permanece CV2. Não alterar o padrão, CLI, instalação, modelos ou dados do usuário.
- Fonte consumidor original blob Git `de7a5da27e5a9bf0e4eb4a921a4799f628b4045f`.
- Fonte MOTRIZ CPU L2-15 commit `8a7aaa3e247597efb1358555efd4eaaf9c971b22`, motor SHA256 `6d0cd5c24a9085ec6d8ed20f09c55edaa27b1c1119597ac6cee9d9e816493abc`.
- Métrica de contornos SCAN3D, SHA256 `f5d980c3fe1c41afd1f90556d169385dc036c944b43028eb0a70b31daa046ae9`.
- Projeção fixa comum, quantização 1/4 px, união de triângulos, limitação de trabalho; sem reaproveitar auto-fit da bancada MOTRIZ. O downstream de comparação mantém OpenCV.

## Resultado A/B
Cinco geometrias geradas independentemente (retângulos, L, múltiplas partes e recorte em borda), nenhuma fotografia ou modelo de terceiros. O ranking candidato>baseline permaneceu em 5/5; default CV2 mudou em zero casos; duplicatas idempotentes e entradas inválidas rejeitadas. Porém o gate pré-declarado de equivalência **reprovou**: concordância mínima 0,91890 < 0,94, divergência máxima de IoU 0,07019 > 0,05. CPU obteve IoU analítica 0,98981 na fixture multicomponente vs CV2 0,91962, indicando convenção distinta de cobertura, não prova de fidelidade superior a robôs reais. CPU não foi mais rápido. Não intercambiável, não aprovado para aplicação automática. Repetição sem ajuste reproduz os resultados.
## Reproduzir
Com numpy e cv2 previamente disponíveis, em pasta de testes independente e com fontes autorais acessíveis:
```sh
python test_motriz_silhouette_api.py --baseline SOURCE/audit_baseline.py --scan-render SOURCE/render.py --out RECEIPT_NOVO.json
```
O teste exige exatamente o blob original (obtenha a versão Git anterior de audit_v2.py como audit_baseline.py) e SHA da função de métrica SCAN3D. Não baixa dependências/modelos, não usa hardware. A CLI de auditoria visual original continua sem mudança. Sem homologação integral.
