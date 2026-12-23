const test = require("node:test");
const assert = require("node:assert/strict");
const N = require("../resources/nucleo.js");

const comTarefas = (...textos) => {
  let e = N.criarGrupo(N.vazio(), "Semana");
  for (const t of textos) e = N.adicionar(e, e.grupos[0].id, t);
  return e;
};

test("grupo novo e vazio continua na tela", () => {
  assert.equal(N.gruposAtivos(N.criarGrupo(N.vazio(), "Hoje")).length, 1);
});

test("grupo só sai quando tudo foi concluído", () => {
  let e = comTarefas("a", "b"); const g = e.grupos[0].id; const [a, b] = e.grupos[0].tarefas;
  e = N.concluir(e, g, a.id); assert.equal(N.gruposAtivos(e).length, 1);
  e = N.concluir(e, g, b.id); assert.equal(N.gruposAtivos(e).length, 0);
  assert.equal(e.historico.length, 2);
});

test("concluir duas vezes não duplica o histórico, e desfazer tira de lá", () => {
  let e = comTarefas("a"); const g = e.grupos[0].id, t = e.grupos[0].tarefas[0].id;
  e = N.concluir(N.concluir(e, g, t), g, t); assert.equal(e.historico.length, 1);
  e = N.desfazer(e, t); assert.equal(e.historico.length, 0); assert.equal(e.grupos[0].tarefas[0].feita, false);
});

test("o histórico sobrevive ao grupo apagado", () => {
  let e = comTarefas("a"); const g = e.grupos[0].id;
  e = N.apagarGrupo(N.concluir(e, g, e.grupos[0].tarefas[0].id), g);
  assert.equal(e.historico[0].grupo, "Semana");
});

test("arquivo estragado abre com o que dá para aproveitar", () => {
  const e = N.normaliza({ grupos: [null, { titulo: "Ok", tarefas: [{ texto: " x " }, {}, 3] }], historico: "?" });
  assert.deepEqual([e.grupos.length, e.grupos[0].tarefas.length, e.grupos[0].tarefas[0].texto], [1, 1, "x"]);
  assert.deepEqual(N.normaliza(null), N.vazio());
});
