# ROBOFICINA
**Oficina digital de robótica e eletrônica | Digital robotics and electronics workshop**

Idealização e desenvolvimento: Douglas Corrêa Cavasso.

## PT-BR
Objetivo: conceber, montar, programar, simular e validar robôs, da estrutura mecânica às placas e ao firmware, com biblioteca extensível e modo aula. O foco é robótica; S3D é uma bancada tecnológica de escopo geral.

**Versão 0.2.0 (22/12/2026): telas refeitas.** Hub de Projetos, Visão Geral do Robô, seis mesas (Corpo, Mecânica, Sensores, Circuitos, Programação e Bancada 3D), Fabricação e a Bancada E-Lab, que serve para qualquer eletrônica: desenhar um circuito ou marcar a foto de uma placa, simular e achar o defeito com poucas medidas de multímetro. Os 15 robôs e as 4 oficinas continuam no programa.

Limites conhecidos: as contas de esforço são estimativas, não elementos finitos; a colisão usa caixas; o envio à placa é pelo arquivo .ino, sem gravação direta por USB; o leitor de trilhas pede que você marque os componentes; o detetive e o leitor foram testados só com defeitos e fotos simulados.

**Situação do acervo:** O primeiro acervo contém referências visuais; o segundo, MATERIAL_BASE, contém código de terceiros, CAD, circuitos e firmware. Foram recuperados e verificados 15.244 arquivos, com dois incompletos e completude global não certificada. O núcleo vai junto em PROGRAMA/nucleo; o adaptador AVR novo não está integrado à interface. O acervo original fica separado do código; seus direitos de redistribuição devem ser verificados antes de publicação pública.

- [Plano de finalização e auditoria integral](documentos/FINALIZACAO_20261217.md)
- [Página de apresentação](index.html)
- [Importação incremental e teste da oficina Arduino](documentos/IMPORTACAO.md)
- [Inventário do acervo](biblioteca/README.md)
- [Manifesto técnico MATERIAL_BASE](biblioteca/material_base/manifesto.json)
- [Verificador local do catálogo](scripts/verificar_material_base.py)
- [Pesquisa, arquitetura e roteiro de desenvolvimento](documentos/PROJETO.md)

Sem instalador ou simulação integral homologada nesta etapa. A compatibilidade de Windows, Linux e macOS é meta, não certificação.

## EN
Goal: a local robotics workshop combining mechanical assembly, electronics, firmware, simulation and guided learning. The initial source is a visual reference collection; the second archive includes third-party source code, CAD and firmware. 15,244 files were recovered and verified, two are incomplete. First digital AVR adapter tested locally; an existing desktop UI requires a shared external core; the new AVR adapter is not integrated into it. The repository documents the foundation and planned features; no validated installer or simulator is available yet. Third-party media redistribution requires provenance and license review.
