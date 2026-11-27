/* =========================================================================
   AGENDA Z4 — a tela
   =========================================================================
   Só desenha e escuta clique. Toda regra vem do Nucleo, e é lá que o teste
   bate. Aqui a única coisa que precisa de cuidado é não perder o que ele
   escreveu: salva a cada mudança, e diz quando não conseguiu salvar.
   ========================================================================= */
(function () {
  "use strict";
  const N = window.Nucleo;
  const el = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  let E = N.vazio();
  let CAMINHO = "";
  let desfazerPendente = null;

  /* --------------------------------------------------------------------
     SALVAR — e GRITAR quando não der.
     Um erro de gravação silencioso é a pior coisa que este programa pode
     fazer: ele continua anotando a tarde inteira numa tela que parece
     funcionar, e perde tudo ao fechar.
     -------------------------------------------------------------------- */
  let salvando = false, pedido = false;
  async function salvar() {
    if (salvando) { pedido = true; return; }
    salvando = true;
    try {
      const r = await window.Z4.salvar(E);
      if (!r || !r.ok) {
        avisa("⚠️ NÃO consegui salvar: " + ((r && r.erro) || "erro desconhecido"), 9000);
      } else if (r.caminho) {
        CAMINHO = r.caminho;
        el("caminho").textContent = r.caminho;
      }
    } catch (e) {
      avisa("⚠️ NÃO consegui salvar: " + String(e && e.message || e), 9000);
    }
    salvando = false;
    if (pedido) { pedido = false; salvar(); }
  }

  function muda(novo) { E = novo; pinta(); salvar(); }

  /* --------------------------------------------------------------------
     O AVISO, com desfazer quando faz sentido
     -------------------------------------------------------------------- */
  let relogioToast = null;
  function avisa(txt, ms, desfaz) {
    const t = el("toast");
    t.innerHTML = esc(txt) + (desfaz ? ' <button id="btDesfazer">desfazer</button>' : "");
    t.classList.add("on");
    if (desfaz) {
      desfazerPendente = desfaz;
      el("btDesfazer").onclick = () => {
        const f = desfazerPendente; desfazerPendente = null;
        t.classList.remove("on");
        if (f) f();
      };
    }
    clearTimeout(relogioToast);
    relogioToast = setTimeout(() => {
      t.classList.remove("on"); desfazerPendente = null;
    }, ms || 3200);
  }

  /* --------------------------------------------------------------------
     DESENHAR
     -------------------------------------------------------------------- */
  function pinta() {
    const r = N.resumo(E);
    el("nTarefas").textContent = r.pendentes;
    el("nHist").textContent = r.concluidas;
    el("conta").innerHTML = r.pendentes
      ? `<b>${r.pendentes}</b> para fazer · ${r.grupos} grupo(s)`
      : (r.concluidas ? "tudo em dia 🎉" : "");
    pintaGrupos();
    pintaHistorico();
  }

  function pintaGrupos() {
    const ativos = N.gruposAtivos(E);
    const caixa = el("grupos");

    if (!ativos.length) {
      caixa.innerHTML = "";
      /* DOIS VAZIOS DIFERENTES, e a diferença importa.
         "você ainda não criou nada" e "você concluiu tudo" se parecem na
         tela e querem dizer coisas opostas. */
      el("vazioTarefas").innerHTML = E.historico.length
        ? `<div class="vazio"><div class="ic">🎉</div>
             <h3>Tudo concluído</h3>
             <p>Nenhum grupo com tarefa pendente. O que você terminou está
                em <b>Concluídas</b> — e o grupo volta a aparecer aqui no
                minuto em que você criar uma tarefa nova nele.</p></div>`
        : `<div class="vazio"><div class="ic">📋</div>
             <h3>Comece criando um grupo</h3>
             <p>Um grupo é um título com tarefas dentro: <b>Tarefas da
                semana</b>, <b>Tarefas do dia</b>, <b>Painel</b>. Ele fica
                na tela enquanto tiver alguma tarefa pendente e só sai
                quando você concluir todas.</p></div>`;
      return;
    }
    el("vazioTarefas").innerHTML = "";

    caixa.innerHTML = ativos.map(g => {
      const total = g.tarefas.length;
      const feitas = g.tarefas.filter(t => t.feita).length;
      const pct = total ? Math.round(feitas / total * 100) : 0;
      const falta = total - feitas;
      return `<article class="grupo" data-g="${esc(g.id)}">
        <div class="grupo-topo">
          <h2 class="sel">${esc(g.titulo)}</h2>
          ${total ? `<span class="prog${falta === 1 ? " perto" : ""}">${
            feitas}/${total}</span>` : ""}
          <button class="icone" data-acao="renomear" title="renomear o grupo">✏️</button>
          <button class="icone perigo" data-acao="apagar-grupo"
                  title="apagar o grupo">🗑️</button>
        </div>
        <div class="barra"><i data-pct="${pct}"></i></div>
        <ul class="tarefas">${g.tarefas.map(t => `
          <li class="tarefa${t.feita ? " feita" : ""}" data-t="${esc(t.id)}">
            <button class="marca-cx" data-acao="marcar"
                    title="${t.feita ? "desfazer" : "concluir"}"></button>
            <span class="txt sel">${esc(t.texto)}</span>
            <span class="acoes">
              <button class="icone" data-acao="editar" title="editar">✏️</button>
              <button class="icone perigo" data-acao="apagar" title="apagar">✕</button>
            </span>
          </li>`).join("")}</ul>
        <div class="add">
          <input class="campo" data-campo="${esc(g.id)}" maxlength="200"
                 placeholder="${total ? "Outra tarefa…" : "Primeira tarefa deste grupo…"}">
          <button class="bt" data-acao="add">Adicionar</button>
        </div>
      </article>`;
    }).join("");

    /* A LARGURA DA BARRA VAI POR AQUI, E NÃO POR style="" NO HTML.
       ------------------------------------------------------------------
       Eu tinha escrito `<i style="width:${pct}%">`. O programa tem uma
       Content-Security-Policy que não permite estilo embutido no HTML —
       então o atributo era DESCARTADO, o <i> voltava para `width: auto`
       e, sendo `display:block`, esticava até 100%.

       Resultado na tela: um grupo 0/3 com a barra de progresso CHEIA.
       Barra que diz "pronto" num grupo onde nada foi feito é pior que não
       ter barra — e ela não deu erro nenhum, só mentiu em silêncio.

       Escrever pelo CSSOM (`el.style.width = ...`) não passa pela CSP:
       ela governa o que vem no HTML, não o que o script atribui depois. */
    for (const i of caixa.querySelectorAll(".barra i")) {
      i.style.width = (Number(i.dataset.pct) || 0) + "%";
    }
  }

  function diaDe(ms) {
    const d = new Date(ms);
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const ontem = new Date(hoje); ontem.setDate(ontem.getDate() - 1);
    const so = new Date(d); so.setHours(0, 0, 0, 0);
    if (+so === +hoje) return "Hoje";
    if (+so === +ontem) return "Ontem";
    return d.toLocaleDateString("pt-BR",
      { weekday: "long", day: "2-digit", month: "long" });
  }
  const hora = ms => new Date(ms)
    .toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  function pintaHistorico() {
    const caixa = el("historico");
    if (!E.historico.length) {
      caixa.innerHTML = `<div class="vazio"><div class="ic">🗂️</div>
        <h3>Nada concluído ainda</h3>
        <p>O que você marcar como feito aparece aqui, com o grupo de onde
           veio e a hora. Fica guardado mesmo que você apague o grupo
           depois.</p></div>`;
      return;
    }
    /* AGRUPADO POR DIA, do mais recente para o mais antigo. Uma lista
       corrida de 200 linhas não responde "o que eu fiz ontem?", que é a
       pergunta que se faz a um histórico. */
    const dias = [];
    for (const h of E.historico) {
      const nome = diaDe(h.concluida);
      let d = dias.find(x => x.nome === nome);
      if (!d) { d = { nome, itens: [] }; dias.push(d); }
      d.itens.push(h);
    }
    caixa.innerHTML = dias.map(d => `
      <div class="dia">
        <h3>${esc(d.nome)} · ${d.itens.length}</h3>
        <div class="hist">${d.itens.map(h => `
          <div class="hlinha" data-h="${esc(h.id)}">
            <span class="ok">✓</span>
            <span class="txt sel">${esc(h.texto)}</span>
            ${h.grupo ? `<span class="de" title="${esc(h.grupo)}">${esc(h.grupo)}</span>` : ""}
            <span class="hora">${esc(hora(h.concluida))}</span>
            <span class="acoes">
              <button class="icone" data-acao="voltar"
                      title="devolver para o grupo">↩︎</button>
            </span>
          </div>`).join("")}</div>
      </div>`).join("")
      + `<div class="limpar-linha"><button class="mini" id="btLimpar">
           limpar o histórico</button></div>`;

    el("btLimpar").onclick = () => {
      /* LIMPAR É PERDER. Não pergunto "tem certeza?" com um modal que
         todo mundo aceita no automático: eu limpo e deixo o desfazer na
         mão, por alguns segundos. É mais honesto e mais rápido. */
      const antes = E;
      muda(N.limparHistorico(E));
      avisa(`histórico limpo (${antes.historico.length} item(ns))`, 8000,
            () => muda(antes));
    };
  }

  /* --------------------------------------------------------------------
     OS CLIQUES — delegados, porque a lista é redesenhada o tempo todo e
     um listener por item vazaria a cada repintada.
     -------------------------------------------------------------------- */
  el("grupos").addEventListener("click", ev => {
    const bt = ev.target.closest("[data-acao]");
    if (!bt) return;
    const art = bt.closest(".grupo");
    const gid = art && art.dataset.g;
    const li = bt.closest(".tarefa");
    const tid = li && li.dataset.t;
    const acao = bt.dataset.acao;

    if (acao === "add") {
      const campo = art.querySelector("[data-campo]");
      const txt = campo.value.trim();
      if (!txt) { campo.focus(); return; }
      campo.value = "";
      muda(N.adicionar(E, gid, txt));
      /* O FOCO VOLTA PARA O CAMPO. Anotar tarefa é coisa em rajada: se o
         cursor sair, ele tem que clicar de novo para a segunda. */
      const dps = document.querySelector(`[data-campo="${CSS.escape(gid)}"]`);
      if (dps) dps.focus();
      return;
    }
    if (acao === "marcar") {
      const g = E.grupos.find(x => x.id === gid);
      const t = g && g.tarefas.find(x => x.id === tid);
      if (!t) return;
      if (t.feita) { muda(N.desfazer(E, tid)); return; }
      const antes = E;
      muda(N.concluir(E, gid, tid));
      const g2 = N.gruposConcluidos(E).find(x => x.id === gid);
      avisa(g2 ? `"${g.titulo}" concluído — foi para Concluídas` : "feito ✓",
            g2 ? 6000 : 3200, () => muda(antes));
      return;
    }
    if (acao === "editar") {
      const g = E.grupos.find(x => x.id === gid);
      const t = g && g.tarefas.find(x => x.id === tid);
      if (!t) return;
      const novo = prompt("Editar a tarefa:", t.texto);
      if (novo === null) return;
      muda(N.editar(E, gid, tid, novo));
      return;
    }
    if (acao === "apagar") {
      const antes = E;
      muda(N.apagar(E, gid, tid));
      avisa("tarefa apagada", 6000, () => muda(antes));
      return;
    }
    if (acao === "renomear") {
      const g = E.grupos.find(x => x.id === gid);
      if (!g) return;
      const novo = prompt("Novo nome do grupo:", g.titulo);
      if (novo === null) return;
      muda(N.renomearGrupo(E, gid, novo));
      return;
    }
    if (acao === "apagar-grupo") {
      const g = E.grupos.find(x => x.id === gid);
      if (!g) return;
      const antes = E;
      muda(N.apagarGrupo(E, gid));
      avisa(`"${g.titulo}" apagado (${g.tarefas.length} tarefa(s))`, 8000,
            () => muda(antes));
      return;
    }
  });

  /* Enter no campo da tarefa adiciona — é o jeito que a mão espera. */
  el("grupos").addEventListener("keydown", ev => {
    if (ev.key !== "Enter") return;
    const campo = ev.target.closest("[data-campo]");
    if (!campo) return;
    ev.preventDefault();
    const art = campo.closest(".grupo");
    art.querySelector('[data-acao="add"]').click();
  });

  el("historico").addEventListener("click", ev => {
    const bt = ev.target.closest('[data-acao="voltar"]');
    if (!bt) return;
    const id = bt.closest(".hlinha").dataset.h;
    const h = E.historico.find(x => x.id === id);
    muda(N.desfazer(E, id));
    /* SE O GRUPO JÁ NÃO EXISTE, a tarefa não tem para onde voltar. Dizer
       isso é melhor que ela sumir do histórico e não reaparecer em lugar
       nenhum — que seria apagá-la fingindo que devolveu. */
    const achou = E.grupos.some(g => g.tarefas.some(t => t.id === id));
    avisa(achou ? `"${h.texto}" voltou para ${h.grupo || "o grupo"}`
                : `o grupo "${h.grupo}" não existe mais — a tarefa saiu do `
                  + `histórico e não tinha para onde voltar`,
          achou ? 3200 : 8000);
  });

  function criarGrupo() {
    const campo = el("novoGrupo");
    const t = campo.value.trim();
    if (!t) { campo.focus(); return; }
    campo.value = "";
    muda(N.criarGrupo(E, t));
    /* O campo da PRIMEIRA tarefa do grupo novo já ganha o cursor: criar
       um grupo é sempre o primeiro passo de anotar alguma coisa nele. */
    const novo = N.gruposAtivos(E).slice(-1)[0];
    if (novo) {
      const c = document.querySelector(`[data-campo="${CSS.escape(novo.id)}"]`);
      if (c) c.focus();
    }
  }
  el("btGrupo").onclick = criarGrupo;
  el("novoGrupo").addEventListener("keydown", ev => {
    if (ev.key === "Enter") { ev.preventDefault(); criarGrupo(); }
  });

  /* --------------------------------------------------------------------
     ABAS
     -------------------------------------------------------------------- */
  function aba(qual) {
    const t = qual === "tarefas";
    el("abaTarefas").classList.toggle("on", t);
    el("abaHistorico").classList.toggle("on", !t);
    el("telaTarefas").classList.toggle("on", t);
    el("telaHistorico").classList.toggle("on", !t);
  }
  el("abaTarefas").onclick = () => aba("tarefas");
  el("abaHistorico").onclick = () => aba("historico");

  /* --------------------------------------------------------------------
     RODAPÉ
     -------------------------------------------------------------------- */
  el("caminho").onclick = () => window.Z4.abrirPasta();
  el("btExportar").onclick = async () => {
    const r = await window.Z4.exportar(E);
    if (r && r.ok) avisa("cópia salva em " + r.caminho, 6000);
    else if (r && !r.cancelado) avisa("⚠️ " + (r.erro || "não deu para salvar"), 7000);
  };
  el("btImportar").onclick = async () => {
    const r = await window.Z4.importar();
    if (!r || !r.ok) {
      if (r && !r.cancelado) avisa("⚠️ " + (r.erro || "não deu para ler"), 7000);
      return;
    }
    const antes = E;
    const novo = N.normaliza(r.dados);
    muda(novo);
    avisa(`importado: ${novo.grupos.length} grupo(s) e `
          + `${novo.historico.length} concluída(s) — isso SUBSTITUIU o que `
          + `estava aqui`, 10000, () => muda(antes));
  };

  /* --------------------------------------------------------------------
     ABRIR
     -------------------------------------------------------------------- */
  (async function comeca() {
    let r = null;
    try { r = await window.Z4.carregar(); }
    catch (e) { r = { dados: null, erro: String(e && e.message || e) }; }

    E = N.normaliza(r && r.dados);
    CAMINHO = (r && r.caminho) || "";
    el("caminho").textContent = CAMINHO;

    /* O RODAPÉ DIZ ONDE O ARQUIVO ESTÁ, sempre. Arquivo de dados que
       ninguém sabe onde está é backup que ninguém faz. E quando ele NÃO
       foi para o lado do .exe, isso vira aviso — porque aí a pasta não
       viaja junto se ele copiar o programa. */
    if (r && r.aoLado === false) {
      el("ondeAviso").textContent = "dados fora da pasta do programa ·";
    }
    if (r && r.doBackup) {
      avisa("o arquivo principal estava ilegível — abri pelo backup (.bak)", 10000);
    } else if (r && r.erro) {
      avisa("⚠️ não consegui ler o arquivo de dados: " + r.erro
            + " — comecei vazio, NÃO salve por cima antes de conferir", 15000);
    }
    pinta();
    el("novoGrupo").focus();
  })();
})();
