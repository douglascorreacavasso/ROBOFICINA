# Diagnóstico de inicialização — 17/12/2026

A pesquisa no repositório ROBOFICINA e nas árvores de S3D e Studio-XODO não localizou o núcleo compartilhado. O preflight exige 17 arquivos (módulo Python, 12 JS e 4 arquivos Three.js). Procura núcleo empacotado ou caminho legado, permite configuração explícita via ROBOFICINA_NUCLEO, e informa faltantes sem importar código externo. O iniciador BAT possui alternativas de Python e exibe falhas. Motor 3D aceita ROBOFICINA_MOTOR3D.

Teste da lógica preflight: 4 testes Python unittest em diretórios temporários, todos aprovados (fixtures de presença, não prova de núcleo executável). Não testados BAT, WebView, importação do núcleo real nem instalador. O projeto continua dependente da recuperação do núcleo; não foi criado simulacro de suas funções.

Comandos: `python PROGRAMA/main.py --diagnostico` e `python -m unittest discover -s PROGRAMA/testes -p test_preflight.py`.
