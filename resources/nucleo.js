/* =========================================================================
   AGENDA Z4 — O NÚCLEO
   =========================================================================

   Kauã, 16/09: "quero meio que uma agenda de tarefas... tipo tarefas da
   semana, tarefas do dia, tarefas do painel, vários títulos onde eu
   adiciono tarefas dentro. quero com histórico de tarefas concluídas. e o
   título do grupo onde contém as tarefas só some quando eu concluir tudo."

   Este arquivo é só REGRA — não conhece tela, nem arquivo, nem Electron.
   Existe separado por um motivo: ele roda no teste em Node, sem abrir
   janela nenhuma. Regra que só pode ser testada abrindo o programa é
   regra que não vai ser testada.

   Serve nos dois mundos: `<script src>` no navegador e `require()` no
   Node. É a linha lá embaixo que faz isso.
   ========================================================================= */
(function (raiz) {
  "use strict";

  /* ----------------------------------------------------------------------
     A FORMA DO DADO

     { versao: 1,
       grupos:  [ { id, titulo, criado, tarefas: [ { id, texto, feita,
                                                    criada, concluida } ] } ],
       historico: [ { id, texto, grupo, grupoId, concluida } ] }

     O HISTÓRICO GUARDA O NOME DO GRUPO, não só o id. Se ele renomear ou
     apagar "Tarefas da semana" depois, o histórico continua dizendo de
     onde aquilo veio — senão a linha vira "concluí alguma coisa, em algum
     lugar", que não é histórico, é ruído.
     ---------------------------------------------------------------------- */

  const VERSAO = 1;

  function vazio() {
    return { versao: VERSAO, grupos: [], historico: [] };
  }

  /* ID sem biblioteca: tempo + acaso. Não precisa ser único no mundo,
     precisa ser único nesta agenda. */
  let _seq = 0;
  function novoId() {
    _seq = (_seq + 1) % 100000;
    return Date.now().toString(36) + "-" + _seq.toString(36)
      + "-" + Math.random().toString(36).slice(2, 7);
  }

  /* ----------------------------------------------------------------------
     A REGRA QUE ELE PEDIU, E A ARMADILHA DENTRO DELA

     "o título do grupo só some quando eu concluir tudo"

     A leitura ingênua é `grupo.tarefas.every(t => t.feita)`. E ela tem um
     buraco que aparece no PRIMEIRO segundo de uso: `[].every(...)` é
     TRUE em JavaScript. Um grupo recém-criado, ainda sem nenhuma tarefa,
     seria considerado "tudo concluído" e sumiria da tela no instante em
     que ele terminasse de digitar o nome.

     Então a regra tem duas partes, e a segunda é a que importa:
       · grupo com alguma tarefa pendente FICA
       · grupo VAZIO também FICA — ele não concluiu nada, está esperando
       · grupo que TEVE tarefas e todas foram concluídas some para o
         histórico
     ---------------------------------------------------------------------- */
  function grupoConcluido(g) {
    if (!g || !Array.isArray(g.tarefas)) return false;
    if (g.tarefas.length === 0) return false;   // vazio NÃO é concluído
    return g.tarefas.every(t => t.feita);
  }

  function gruposAtivos(estado) {
    return (estado.grupos || []).filter(g => !grupoConcluido(g));
  }

  function gruposConcluidos(estado) {
    return (estado.grupos || []).filter(grupoConcluido);
  }

  /* ----------------------------------------------------------------------
     AS AÇÕES. Todas devolvem o estado NOVO e não mexem no que receberam —
     é isso que torna o "desfazer" possível e o teste simples.
     ---------------------------------------------------------------------- */

  function criarGrupo(estado, titulo) {
    const t = String(titulo || "").trim();
    if (!t) return estado;                      // título vazio não vira grupo
    const g = { id: novoId(), titulo: t, criado: Date.now(), tarefas: [] };
    return { ...estado, grupos: [...estado.grupos, g] };
  }

  function renomearGrupo(estado, grupoId, titulo) {
    const t = String(titulo || "").trim();
    if (!t) return estado;
    return { ...estado, grupos: estado.grupos.map(g =>
      g.id === grupoId ? { ...g, titulo: t } : g) };
  }

  /* APAGAR O GRUPO NÃO APAGA O HISTÓRICO DELE.
     O que já foi concluído aconteceu; sumir com o registro porque a
     pasta foi apagada é reescrever o passado. O histórico guarda o NOME
     junto justamente para sobreviver a isto. */
  function apagarGrupo(estado, grupoId) {
    return { ...estado, grupos: estado.grupos.filter(g => g.id !== grupoId) };
  }

  function adicionar(estado, grupoId, texto) {
    const t = String(texto || "").trim();
    if (!t) return estado;                      // tarefa vazia não entra
    const nova = { id: novoId(), texto: t, feita: false,
                   criada: Date.now(), concluida: null };
    return { ...estado, grupos: estado.grupos.map(g =>
      g.id === grupoId ? { ...g, tarefas: [...g.tarefas, nova] } : g) };
  }

  function editar(estado, grupoId, tarefaId, texto) {
    const t = String(texto || "").trim();
    if (!t) return estado;
    return { ...estado, grupos: estado.grupos.map(g =>
      g.id !== grupoId ? g : { ...g, tarefas: g.tarefas.map(x =>
        x.id === tarefaId ? { ...x, texto: t } : x) }) };
  }

  function apagar(estado, grupoId, tarefaId) {
    return { ...estado, grupos: estado.grupos.map(g =>
      g.id !== grupoId ? g
        : { ...g, tarefas: g.tarefas.filter(x => x.id !== tarefaId) }) };
  }

  /* CONCLUIR
     A tarefa continua DENTRO do grupo (é isso que faz o grupo saber que
     está inteiro concluído) e ganha uma cópia no histórico. Duas moradas
     de propósito: o grupo precisa dela para contar, o histórico precisa
     dela para sobreviver ao grupo. */
  function concluir(estado, grupoId, tarefaId, agora) {
    const quando = agora || Date.now();
    const g = estado.grupos.find(x => x.id === grupoId);
    if (!g) return estado;
    const t = g.tarefas.find(x => x.id === tarefaId);
    if (!t || t.feita) return estado;           // concluir duas vezes não duplica

    const grupos = estado.grupos.map(gr =>
      gr.id !== grupoId ? gr : { ...gr, tarefas: gr.tarefas.map(x =>
        x.id === tarefaId ? { ...x, feita: true, concluida: quando } : x) });

    const linha = { id: t.id, texto: t.texto, grupo: g.titulo,
                    grupoId: g.id, concluida: quando };
    return { ...estado, grupos, historico: [linha, ...estado.historico] };
  }

  /* DESFAZER — porque clicar errado numa lista acontece o tempo todo, e
     sem isto a única saída seria digitar a tarefa de novo. Ela volta para
     o grupo e SAI do histórico: histórico é do que foi concluído, e ela
     deixou de ser. */
  function desfazer(estado, tarefaId) {
    const grupos = estado.grupos.map(g => ({ ...g, tarefas: g.tarefas.map(x =>
      x.id === tarefaId ? { ...x, feita: false, concluida: null } : x) }));
    return { ...estado, grupos,
             historico: estado.historico.filter(h => h.id !== tarefaId) };
  }

  function limparHistorico(estado) {
    return { ...estado, historico: [] };
  }

  /* ----------------------------------------------------------------------
     LER O ARQUIVO SEM CONFIAR NELE

     O arquivo mora no disco dele e pode voltar meio escrito (queda de
     energia no meio de um save), editado à mão, ou de uma versão futura.
     Em qualquer desses casos o certo é abrir com o que dá para aproveitar
     — nunca abrir vazio fingindo que nunca existiu nada.
     ---------------------------------------------------------------------- */
  function normaliza(bruto) {
    const e = vazio();
    if (!bruto || typeof bruto !== "object") return e;

    e.grupos = (Array.isArray(bruto.grupos) ? bruto.grupos : [])
      .filter(g => g && typeof g === "object")
      .map(g => ({
        id: String(g.id || novoId()),
        titulo: String(g.titulo || "sem título").trim() || "sem título",
        criado: Number(g.criado) || Date.now(),
        tarefas: (Array.isArray(g.tarefas) ? g.tarefas : [])
          .filter(t => t && typeof t === "object" && String(t.texto || "").trim())
          .map(t => ({
            id: String(t.id || novoId()),
            texto: String(t.texto).trim(),
            feita: !!t.feita,
            criada: Number(t.criada) || Date.now(),
            concluida: t.concluida ? Number(t.concluida) : null,
          })),
      }));

    e.historico = (Array.isArray(bruto.historico) ? bruto.historico : [])
      .filter(h => h && typeof h === "object" && String(h.texto || "").trim())
      .map(h => ({
        id: String(h.id || novoId()),
        texto: String(h.texto).trim(),
        grupo: String(h.grupo || "").trim(),
        grupoId: String(h.grupoId || ""),
        concluida: Number(h.concluida) || Date.now(),
      }));
    return e;
  }

  /* ----------------------------------------------------------------------
     CONTAS PARA A TELA
     ---------------------------------------------------------------------- */
  function resumo(estado) {
    const ativos = gruposAtivos(estado);
    let pendentes = 0, feitasNosAtivos = 0;
    for (const g of ativos) {
      for (const t of g.tarefas) { if (t.feita) feitasNosAtivos++; else pendentes++; }
    }
    return {
      grupos: ativos.length,
      pendentes,
      feitasNosAtivos,
      concluidas: estado.historico.length,
      gruposFechados: gruposConcluidos(estado).length,
    };
  }

  const API = { VERSAO, vazio, novoId, grupoConcluido, gruposAtivos,
                gruposConcluidos, criarGrupo, renomearGrupo, apagarGrupo,
                adicionar, editar, apagar, concluir, desfazer,
                limparHistorico, normaliza, resumo };

  /* Node no teste, navegador no programa — o mesmo arquivo. */
  if (typeof module === "object" && module.exports) module.exports = API;
  else raiz.Nucleo = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
