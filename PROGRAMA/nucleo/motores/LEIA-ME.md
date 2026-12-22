# Motores de cálculo da Bancada E-Lab

Cópia dos motores feitos na fábrica MOTRIZ (versão 0.1.0 de cada um). Para atualizar, troque o arquivo inteiro.

Diferença: `kirchhoff.py` tem uma partida amortecida no modo "tempo" (três passos de dt/4). Sem ela, um capacitor que carrega por um diodo mostrava uma sobretensão que não existe. Avisado ao MOTRIZ em 22/12/2026.

| arquivo | motor | o que faz |
|---|---|---|
| kirchhoff.py | KIRCHHOFF | tensão, corrente e calor em cada peça |
| testpilot.py | TESTPILOT | escolhe a próxima medida e aponta a peça com defeito |
| scanpcb.py | SCANPCB | segue as trilhas de cobre na foto |
| p_*.py | peças comuns | usadas pelos três |

Precisam do numpy, que já vem no instalador. A rota é `/api/motor` em `nucleo_app.py`.
O detetive e o leitor de foto foram provados com defeitos e fotos simulados, ainda não com placas reais.
