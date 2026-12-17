# Persistência — 17/12/2026

8/8 casos aprovados em V8 isolado. Dois lugares persistentes por modelo: principal preserva chave V1; secundário usa prefixo próprio. Estado do segundo robô capturado antes da troca; snapshots independentes; gravações serializadas, leitura falha bloqueia sobrescrita e UI sinaliza estado. Não é identidade global XODÓ. Não há confirmação de escrita durável sem contrato do núcleo externo, backup atômico, recuperação de disco, flush confiável ao fechar ou teste de WebView. A leitura bloqueada exige reiniciar com núcleo disponível; não elimina perda de dados entre gravações.

Repetição: node PROGRAMA/testes/mesa_estado_robos.mjs
