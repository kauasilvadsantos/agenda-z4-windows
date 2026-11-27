/* =========================================================================
   AGENDA Z4 — a ponte (versão Neutralino)
   =========================================================================

   O programa nasceu em Electron e ficou com 259 MB, porque Electron leva
   um Chromium inteiro dentro. Neutralino usa o WebView que já vem no
   Windows (o mesmo do Edge), e o programa cai para ~3 MB.

   O que muda entre as duas versões é SÓ ESTE ARQUIVO. O núcleo
   (nucleo.js), a tela (app.js) e o estilo são os mesmos bytes — então o
   que o teste do Electron já provou sobre eles continua valendo.

   Este arquivo expõe exatamente a mesma `window.Z4` que o preload do
   Electron expunha: carregar, salvar, exportar, importar, abrirPasta.
   ========================================================================= */
(function () {
  "use strict";

  const NOME = "agenda-z4.json";

  /* ONDE O ARQUIVO MORA.
     NL_PATH é a pasta do executável. O arquivo fica AO LADO dele para ele
     poder copiar a pasta inteira para um pen drive e levar as tarefas
     junto. Se essa pasta for somente leitura (dentro de "Arquivos de
     Programas", por exemplo), a gravação falha — e aí caímos para a pasta
     de dados do usuário, avisando no rodapé. */
  let PASTA = null;
  let AO_LADO = true;

  async function pasta() {
    if (PASTA) return PASTA;
    const aoLado = window.NL_PATH || ".";
    try {
      const teste = aoLado + "/.z4-escrita-teste";
      await Neutralino.filesystem.writeFile(teste, "x");
      await Neutralino.filesystem.remove(teste);
      PASTA = aoLado; AO_LADO = true;
      return PASTA;
    } catch (_) {
      try {
        const dados = await Neutralino.os.getPath("data");
        const meu = dados + "/AgendaZ4";
        try { await Neutralino.filesystem.createDirectory(meu); } catch (__) {}
        PASTA = meu; AO_LADO = false;
        return PASTA;
      } catch (__) {
        PASTA = aoLado; AO_LADO = true;
        return PASTA;
      }
    }
  }

  const arquivo = async () => (await pasta()) + "/" + NOME;

  async function existe(caminho) {
    try { await Neutralino.filesystem.getStats(caminho); return true; }
    catch (_) { return false; }
  }

  window.Z4 = {
    /* LER, E NUNCA COMEÇAR VAZIO SEM DIZER POR QUÊ.
       Se o arquivo principal estiver ilegível, tenta o .bak antes de
       desistir; e quando desiste, devolve o MOTIVO, para a tela poder
       dizer "não consegui ler" em vez de mostrar uma agenda vazia — que
       se lê como "você nunca anotou nada". */
    async carregar() {
      const alvo = await arquivo();
      let ultimoErro = "";
      for (const caminho of [alvo, alvo + ".bak"]) {
        try {
          if (!(await existe(caminho))) continue;
          const txt = await Neutralino.filesystem.readFile(caminho);
          if (!txt || !txt.trim()) continue;
          return { dados: JSON.parse(txt), caminho: alvo,
                   doBackup: caminho !== alvo, aoLado: AO_LADO };
        } catch (e) { ultimoErro = String(e && e.message || e); }
      }
      return { dados: null, caminho: alvo, aoLado: AO_LADO, erro: ultimoErro };
    },

    /* GRAVAR SEM PODER PERDER.
       Escrever direto por cima do arquivo bom é a forma clássica de
       perder tudo: se a energia cair no meio, sobra um arquivo pela
       metade e o original já foi. Então: guarda o anterior como .bak,
       escreve num .tmp e só então troca. */
    async salvar(dados) {
      try {
        const alvo = await arquivo();
        const txt = JSON.stringify(dados, null, 2);
        if (await existe(alvo)) {
          try { await Neutralino.filesystem.copy(alvo, alvo + ".bak"); } catch (_) {}
        }
        const tmp = alvo + ".tmp";
        await Neutralino.filesystem.writeFile(tmp, txt);
        try { await Neutralino.filesystem.remove(alvo); } catch (_) {}
        await Neutralino.filesystem.move(tmp, alvo);
        return { ok: true, caminho: alvo };
      } catch (e) {
        return { ok: false, erro: String(e && e.message || e) };
      }
    },

    async exportar(dados) {
      try {
        const d = new Date();
        const sugerido = "agenda-z4-" + d.toISOString().slice(0, 10) + ".json";
        const caminho = await Neutralino.os.showSaveDialog(
          "Salvar uma cópia da agenda",
          { defaultPath: sugerido, filters: [{ name: "JSON", extensions: ["json"] }] });
        if (!caminho) return { ok: false, cancelado: true };
        await Neutralino.filesystem.writeFile(caminho,
          JSON.stringify(dados, null, 2));
        return { ok: true, caminho };
      } catch (e) { return { ok: false, erro: String(e && e.message || e) }; }
    },

    async importar() {
      try {
        const r = await Neutralino.os.showOpenDialog(
          "Abrir uma cópia da agenda",
          { multiSelections: false,
            filters: [{ name: "JSON", extensions: ["json"] }] });
        const caminho = Array.isArray(r) ? r[0] : r;
        if (!caminho) return { ok: false, cancelado: true };
        const txt = await Neutralino.filesystem.readFile(caminho);
        return { ok: true, dados: JSON.parse(txt) };
      } catch (e) { return { ok: false, erro: String(e && e.message || e) }; }
    },

    async abrirPasta() {
      try { await Neutralino.os.open(await pasta()); return { ok: true }; }
      catch (e) { return { ok: false, erro: String(e && e.message || e) }; }
    },
  };

  /* Fechar a janela fecha o programa. Sem isto o processo fica vivo em
     segundo plano, e o próximo duplo clique abre uma segunda janela em
     cima do mesmo arquivo — duas janelas escrevendo no mesmo lugar é o
     jeito mais fácil de perder tarefa. */
  Neutralino.init();
  Neutralino.events.on("windowClose", () => Neutralino.app.exit());
})();
