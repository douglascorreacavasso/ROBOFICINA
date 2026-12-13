# Mesa adversarial — 13/12/2026

Base: f9f4ead66701113c7949559ba3bb35999f57476a. Encontrado programa existente em PROGRAMA/web com 14 abas, não reconstruir. Cinco mesas lógicas determinísticas, 4.000 casos por mesa, 20.000 por rodada; duas rodadas (antes/depois). Não são agentes independentes nem 20.000 correções de código.

- voz_reamostragem: antes 3000 OK, 1000 falhas; depois 4000 OK, 0 falhas.
- agente_comandos: antes 3340 OK, 660 falhas; depois 4000 OK, 0 falhas.
- ponte_xodo: antes 1000 OK, 3000 falhas; depois 4000 OK, 0 falhas.
- circuitos: antes 3000 OK, 1000 falhas; depois 4000 OK, 0 falhas.
- criador: antes 2000 OK, 2000 falhas; depois 4000 OK, 0 falhas.

Correções: aliases herdados, sentenças Unicode, reamostragem de tamanho exato com limite, fallback de robô dentro do catálogo, contagens de personalidade não negativas, vocabulário reservado e repetido, consulta a circuitos por chave própria, negação de acessórios no criador. Limite de reamostragem: 1 milhão de amostras por chamada, rejeição retorna lista vazia. Repetição: node PROGRAMA/testes/mesa_20mil.mjs. Evidência JSON ao lado.

Pendências: revisão das demais abas e integração visual; o programa importa /nucleo/ e depende do _COMUM/_NUCLEO_ROBOS fora da árvore encontrada. Não testados nesta rodada: janela WebView, física, modelos 3D, exportação STL, compilador, firmware, hardware, voz real, salvamento, aprendizado, instalação e navegação. Encontrados 211 arquivos do perfil WebView em PROGRAMA/DADOS/webview/ (incluindo nomes de bancos de sessão/login); não foram abertos nem replicados. Revisar exposição e retirar do versionamento/histórico por procedimento separado. Nenhuma exclusão nesta rodada.

Regressão adicional: os 69 testes existentes em `PROGRAMA/testes/bmo_agente_teste.mjs` passaram em V8 isolado, com importação e saída de processo adaptadas. Adicionado padrão de exclusão do perfil WebView ao .gitignore; os arquivos já rastreados continuam presentes, inclusive no histórico, e o ignore sozinho não elimina exposição.
