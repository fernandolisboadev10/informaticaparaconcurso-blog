---
title: "Lixeira do Windows para concursos: Delete, Shift + Delete e restauração"
seoTitle: "Lixeira do Windows para concursos: Delete e restauração"
description: "Entenda quando um arquivo vai para a Lixeira do Windows, o que muda com Shift + Delete e como restaurar itens. Treine com 8 questões comentadas."
category: "Arquivos"
date: 2026-12-18T16:02:00-03:00
readingTime: "6 min"
image: "./images/lixeira-do-windows-para-concursos.webp"
imageAlt: "Ilustração de um documento sendo restaurado de uma lixeira digital na tela de um notebook, com um pendrive ao lado"
tags: ["Windows", "Lixeira", "Explorador de Arquivos", "OneDrive", "Noções de Informática"]
related:
  - informatica-concursos-gerenciamento-arquivos-pastas
  - windows-10-para-concursos
  - simulado-arquivos
  - backup-seguranca-da-informacao
---

Você apagou `relatorio.docx` da pasta Documentos. Ainda dá para recuperar pela Lixeira? No **Explorador de Arquivos do Windows**, em uma unidade local com a Lixeira habilitada, **Delete** normalmente envia o arquivo para a Lixeira. **Shift + Delete** exclui o item sem passar por ela. Para acertar quando o enunciado muda o cenário, observe também **onde o arquivo estava** e **se ele ainda aparece na Lixeira**. [Atalhos do Explorador de Arquivos na Microsoft](https://support.microsoft.com/pt-br/accessibility/windows/keyboard-shortcuts-in-windows)

[Ir direto às 8 questões interativas](#questoes).

## Para onde vai o arquivo excluído?

| Situação | Onde procurar o arquivo |
| --- | --- |
| `Delete` em uma unidade local, com a Lixeira habilitada e o item dentro do limite | Na Lixeira do Windows |
| `Shift + Delete` no Explorador de Arquivos | O item pula a Lixeira. Procure uma cópia no backup. |
| `Excluir` em um item que já está na Lixeira | O item sai da Lixeira. Procure uma cópia no backup. |
| Arquivo somente online, excluído do OneDrive | Na Lixeira do OneDrive na web |

O destino também depende da unidade. Em um **pendrive típico** ou em um **compartilhamento de rede**, a exclusão pelo Explorador geralmente pula a Lixeira do computador. Em rede, pode haver uma lixeira ou um backup no próprio servidor. Leia com atenção itens que afirmam que a tecla `Delete` envia **qualquer** arquivo para a Lixeira, em qualquer dispositivo. [Recuperação de arquivos no Windows](https://support.microsoft.com/pt-br/windows/experience/backup-recovery/windows-file-recovery)

## Como restaurar um arquivo da Lixeira do Windows

Imagine que `relatorio.docx` estava em `C:\Documentos\Provas`. Se ele ainda estiver na Lixeira, abra-a, clique com o botão direito no arquivo e escolha **Restaurar**. O Windows devolve o item à **pasta de origem**, que nesse exemplo é `C:\Documentos\Provas`. Se houver dois arquivos com o mesmo nome, consulte a coluna **Local original** para identificar qual deles você quer recuperar. [Como restaurar pela Lixeira do Windows](https://support.microsoft.com/pt-br/onedrive/restore-your-onedrive-files)

**Restaurar** é o comando para devolver um item que está na Lixeira. **Esvaziar Lixeira** remove todos os itens que ela contém. Se você quer remover apenas um, selecione esse item dentro da Lixeira e use **Excluir**.

## Por que Delete às vezes pula a Lixeira?

A Lixeira tem um **limite de armazenamento**, configurável para as unidades que oferecem esse recurso. Se um arquivo exceder o limite, o Windows pode avisar que ele é grande demais para a Lixeira e oferecer a exclusão direta. Também é possível configurar uma unidade para remover os arquivos imediatamente. Para conferir essas opções, abra as **Propriedades** da Lixeira.

Há ainda a limpeza automática. O **Sensor de Armazenamento** pode remover itens da Lixeira conforme a configuração. Por isso, um enunciado que atribua a todos os arquivos locais um prazo fixo de permanência precisa indicar de onde vem essa regra. [Sensor de Armazenamento no Windows](https://support.microsoft.com/pt-br/windows/experience/storage-filemanagement/free-up-drive-space-in-windows)

## Lixeira do Windows e Lixeira do OneDrive

Se você apagar um arquivo **somente online** do OneDrive, identificado pelo ícone de nuvem, procure-o na **Lixeira do OneDrive na web**, usando a conta em que o arquivo estava. O item somente online não aparece na Lixeira local do Windows. A Microsoft diferencia ainda a ação **Liberar espaço**, que remove a cópia local e mantém o arquivo na nuvem. A ação **Excluir** sobre o item sincronizado também o exclui do OneDrive. [Arquivos Sob Demanda no OneDrive](https://support.microsoft.com/pt-br/onedrive/save-disk-space-with-onedrive-files-on-demand-for-windows)

## Exclusão definitiva impede qualquer recuperação?

Em uma questão sobre **Shift + Delete**, “excluir permanentemente” descreve o caminho da exclusão no Explorador. O arquivo não estará disponível para restauração pela Lixeira. Ainda pode existir uma cópia em um [backup](/backup-seguranca-da-informacao/). Em alguns casos, é possível tentar recuperar dados da unidade com uma ferramenta própria, como o Windows File Recovery. A recuperação depende do estado do armazenamento e pode falhar se os dados já tiverem sido sobrescritos. [Windows File Recovery](https://support.microsoft.com/pt-br/windows/experience/backup-recovery/windows-file-recovery)

## Como a FGV cobrou a Lixeira

Na prova de **Agente Administrativo de Niterói**, a FGV partiu de uma exclusão comum no Windows 10 e perguntou qual atalho removeria o arquivo sem mantê-lo na Lixeira. A resposta era **Shift + Delete**. Na prova de **Agente de Serviços Sociais de Canaã dos Carajás**, a banca incluiu o mesmo atalho em uma sequência de afirmações sobre a Lixeira do Windows 11. O detalhe decisivo nas duas provas era o destino do arquivo depois da exclusão. [Prova de Niterói, tipo 3, questão 26](https://conhecimento.fgv.br/sites/default/files/concursos/agente-administrativonm001-tipo-3.pdf#page=6) · [Prova de Canaã dos Carajás, tipo 1](https://conhecimento.fgv.br/sites/default/files/concursos/agente-de-servicos-sociaiscnm108-tipo-1.pdf#page=6)

As **8 questões autorais** abaixo separam situações que costumam parecer iguais. Ao responder, identifique a ação, a unidade de origem e a lixeira que poderia guardar o item. Para revisar outros atalhos, veja o [guia de organização de arquivos e pastas](/informatica-concursos-gerenciamento-arquivos-pastas/) e o [simulado de Arquivos](/simulado-arquivos/).
