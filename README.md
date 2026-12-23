# Agenda Z4

[![Testes](https://github.com/kauasilvadsantos/agenda-z4-windows/actions/workflows/testes.yml/badge.svg)](https://github.com/kauasilvadsantos/agenda-z4-windows/actions/workflows/testes.yml)

Agenda de tarefas para Windows, em grupos, com histórico do que foi concluído. Funciona sem internet e cabe num pen drive: cerca de 3 MB, contra 259 MB da primeira versão, feita em Electron.

![Tarefas em grupos, com o progresso de cada um](docs/tarefas.png)

**Nesta página:** [o que faz](#o-que-faz) · [baixar e usar](#baixar-e-usar) · [não perder tarefa](#como-não-perde-tarefa) · [decisões](#decisões) · [organização](#organização-do-código) · [testes](#testes)

## O que faz

- Grupos para o dia, a semana ou cada área, com barra de progresso.
- O grupo só sai da tela quando tudo dentro dele foi concluído. Grupo vazio fica.
- Histórico por dia, com a hora e o grupo de cada tarefa.
- Desfazer ao concluir ou apagar.
- Exportar e importar uma cópia.
- O rodapé mostra onde o arquivo está. Um clique abre a pasta.

![Histórico do que foi concluído, por dia](docs/historico.png)

## Baixar e usar

1. Clique em **Code**, **Download ZIP** e extraia.
2. Abra `windows/Agenda Z4.exe`. Mantenha o `resources.neu` na mesma pasta.

Precisa do WebView2, que já vem no Windows 11.

As tarefas ficam em `agenda-z4.json`, ao lado do programa: copie a pasta para um pen drive e elas vão junto. Se a pasta não aceitar gravação, o arquivo vai para a pasta de dados do usuário, e o rodapé avisa.

## Como não perde tarefa

| Se acontecer | O que a agenda faz |
| --- | --- |
| Cair a energia no meio da gravação | Grava num arquivo temporário e só então troca, guardando o anterior em `.bak` |
| O arquivo principal estragar | Abre pela cópia e avisa |
| Alguém editar o arquivo à mão | Aproveita o que estiver certo, em vez de abrir vazia |
| Não conseguir salvar | Mostra o erro na tela |

## Decisões

**Trocar o Electron pelo Neutralinojs.** O Electron leva um navegador inteiro dentro. O Neutralinojs usa o que já vem no Windows. As regras, a tela e o estilo não mudaram: só `ponte.js`, que lê e grava o arquivo.

**Lista vazia não é lista concluída.** Em JavaScript, `[].every(...)` devolve verdadeiro. Sem cuidado, um grupo recém-criado sumiria na mesma hora. Há um teste só para isso.

**O histórico guarda o nome do grupo.** Assim ele continua fazendo sentido se o grupo for renomeado ou apagado.

## Organização do código

```
windows/          o programa pronto
resources/
  nucleo.js       regras, sem tela e sem arquivo
  ponte.js        leitura e gravação no Windows
  app.js          a tela
  estilo.css
tests/            testes das regras
neutralino.config.json
```

## Testes

```bash
node --test
```

Precisa de Node 22, sem instalar pacotes. Rodam no GitHub a cada envio.

---

Desenvolvido por [Kauã Silva Santos](https://kauasilvadsantos.github.io/portfolio/#agenda) em JavaScript puro, com [Neutralinojs](https://neutralino.js.org)

[Portfólio](https://kauasilvadsantos.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/kau%C3%A3-santos-730109321/) · [Outros projetos](https://github.com/kauasilvadsantos)
