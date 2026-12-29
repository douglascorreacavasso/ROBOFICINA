# Motores de cálculo (Bancada E-Lab e Desenho e mecânica)

Cópia dos motores feitos na fábrica MOTRIZ (versão 0.1.0 de cada um). Para atualizar, troque o arquivo inteiro.

Diferença: `kirchhoff.py` tem uma partida amortecida no modo "tempo" (três passos de dt/4). Sem ela, um capacitor que carrega por um diodo mostrava uma sobretensão que não existe. Avisado ao MOTRIZ em 22/12/2026.

| arquivo | motor | o que faz |
|---|---|---|
| kirchhoff.py | KIRCHHOFF | tensão, corrente e calor em cada peça |
| testpilot.py | TESTPILOT | escolhe a próxima medida e aponta a peça com defeito |
| scanpcb.py | SCANPCB | segue as trilhas de cobre na foto |
| prancheta.py | PRANCHETA | desenho técnico com vistas, cotas, corte e DXF |
| aferidor.py | AFERIDOR | compara o modelo com a foto e aponta onde sobra ou falta |
| engrenar.py | ENGRENAR | par de engrenagens e planetária, com teste de choque entre dentes |
| biela.py | BIELA | quatro barras que passam pelo caminho pedido |
| came.py | CAME | perfil de came pela lei de movimento |
| p_*.py | peças comuns | usadas por todos |

Precisam do numpy, que já vem no instalador. A rota é `/api/motor` em `nucleo_app.py`.
O detetive e o leitor de foto foram provados com defeitos e fotos simulados, ainda não com placas reais.
As engrenagens, os cames e as barras foram conferidos por conta e simulação; nenhum foi impresso ainda.
