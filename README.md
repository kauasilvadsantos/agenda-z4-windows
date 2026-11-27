# Agenda Z4 para Windows

Agenda desktop para organizar tarefas por grupos, com histórico de conclusão, desfazer e backups locais. Desenvolvida em HTML, CSS e JavaScript, com Neutralinojs e o WebView do Windows.

## Funcionalidades

- Grupos para tarefas do dia, da semana ou de cada área da operação.
- Criação, edição e conclusão de tarefas.
- Histórico de tarefas concluídas, agrupado por dia.
- Desfazer ações e restaurar tarefas do histórico.
- Importação e exportação de cópias e backup automático do arquivo anterior.
- Armazenamento local; não exige banco de dados remoto.

## Executar

No Windows, baixe o repositório, extraia o ZIP e abra `windows/Agenda Z4.exe`. Mantenha `resources.neu` ao lado do executável. A distribuição usa o WebView do Windows e pode precisar do WebView2 instalado.

O programa cria `agenda-z4.json` e seu backup junto ao executável quando a pasta permite escrita. Caso contrário, usa a pasta de dados do usuário e informa isso na interface. Nenhuma tarefa pessoal acompanha esta publicação.

## Código-fonte

- `resources/index.html`: estrutura da interface.
- `resources/estilo.css`: estilos.
- `resources/app.js`: interação da tela.
- `resources/nucleo.js`: regras de grupos, tarefas e histórico.
- `resources/ponte.js`: persistência e integração com as APIs nativas.
- `resources/neutralino.js`: biblioteca cliente Neutralinojs.
- `neutralino.config.json`: configuração do aplicativo, com runtime e cliente 5.5.0.
- `windows/`: distribuição original fornecida, sem dados de uso.

Os arquivos-fonte foram extraídos de `resources.neu` e conferidos com os hashes SHA-256 do próprio pacote. O executável original não foi reconstruído nesta publicação. Os fontes JavaScript foram verificados sintaticamente; o executável não foi aberto durante a preparação.

Desenvolvido por Kauã Silva Santos.
