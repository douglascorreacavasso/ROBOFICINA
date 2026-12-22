# ROBOFICINA: fila experimental de revisão de encaixes civis

Piloto isolado para encaixes passivos de brinquedos de mesa, caixas, bandejas, porta-cartões e organizadores. Não recebe malha, executa simulação, modifica desenho, controla equipamento ou autoriza montagem. A interface normal, os verificadores e o instalador não são modificados.

## Executar na raiz do clone

```sh
python PROGRAMA/triagem_civil.py triagem experiencias/triagem-civil-v1/medicao-exemplo.json
python PROGRAMA/testes/test_triagem_civil.py -v
python PROGRAMA/testes/test_triagem_civil.py --benchmark
```

Para ajustar localmente um modelo, forneça JSON com pelo menos 30 observações do formato de `revisao-exemplo.json`, com pelo menos cinco de cada classe, registradas depois de revisão ou medição da interferência, não previsões:

```sh
python PROGRAMA/triagem_civil.py ajustar observacoes.json > modelo-local.json
python PROGRAMA/triagem_civil.py triagem experiencias/triagem-civil-v1/medicao-exemplo.json --modelo-experimental modelo-local.json
```

Sem a opção, vale o método determinístico. O modelo não pontua medidas fora das faixas do ajuste, modelos incompatíveis ou interferência nominal; nesses casos volta à referência. A ausência de interferência nominal não garante encaixe. Folga, incerteza e rugosidade são medidas em mm. A referência usa a CDF normal da margem depois de descontar a rugosidade. O ajuste logístico recalibra as mesmas medidas com feedback binário, não usa família/material como característica e não é neural.

## Grafo e dados

`registrar-gep` é opt-in: recebe uma única revisão confirmada e usa `FioGEP.pedir` do núcleo existente. Cria episódio no grafo separado `ROBOFICINA-CIVIL`, com apenas família/material permitidos e o resultado observado, sem medidas, nomes livres, geometria ou arquivos de projeto. Não executa ajuste nem ativação automática. Nesta execução Linux, o núcleo real retornou **contrato GEP local indisponível**; a gravação persistente não foi validada. O arquivo de observações local é necessário para ajustar e não é enviado ao grafo. O exemplo é sintético e não deve ser lançado no grafo de uso. Para rollback, omita `--modelo-experimental`; sem apontar para o CLI, o produto não muda.

## Evidência

600 rótulos sintéticos de treino, com três famílias e materiais. A reserva por gerador tem 400 observações com quatro outras famílias e dois materiais inéditos. Os nomes dos materiais somente definem grupos; o simulador não é uma validação das propriedades físicas desses materiais. Para treino e primeiro gerador, o consumo efetivo de folga simula rugosidade amortecida mais um deslocamento constante. A contraprova independente usa consumo nominal da rugosidade, mantendo as famílias totalmente fora do treino.

- Reserva com desvio: recall nos 25% priorizados 82,56% → 84,88%, Brier 0,07218 → 0,06795 (menor é melhor), 40 abstenções em 400.
- Contraprova nominal: recall igual em 77,19%, Brier piorou 0,06890 → 0,07452, 56 abstenções em 400.
- Sem validação de CAD real, banco GEP do Windows, tolerâncias de manufatura ou melhoria geral; manter laboratorial, desativado por padrão. Consultar `resultado.json`, `testes.log` e `gep.log`.
