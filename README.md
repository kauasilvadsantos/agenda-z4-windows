# Agenda Z4

Agenda de tarefas para Windows, em grupos, com histórico do que foi concluído. Funciona sem internet e cabe num pen drive: cerca de 3 MB, contra 259 MB da primeira versão, em Electron.

## O que faz

- Grupos para o dia, a semana ou cada área.
- O grupo só sai da tela quando tudo dentro dele foi concluído.
- Histórico por dia, desfazer e cópia de segurança.

## Baixar

Em **Code**, **Download ZIP**, baixe, extraia e abra `windows/Agenda Z4.exe`. Mantenha o `resources.neu` na mesma pasta. O Windows precisa do WebView2, que já vem no Windows 11.

## Como não perde tarefa

- Grava num arquivo temporário e só então troca, guardando o anterior em `.bak`.
- Se o arquivo principal estragar, abre pela cópia e avisa.
- Arquivo editado à mão ou pela metade abre com o que der para aproveitar.

## Como está organizado

```
windows/        o programa pronto
resources/
  nucleo.js     regras, sem tela e sem arquivo
  ponte.js      leitura e gravação no Windows
  app.js        a tela
tests/          testes das regras: node --test
```

Feita em JavaScript puro com [Neutralinojs](https://neutralino.js.org).

---

Kauã Silva Santos
