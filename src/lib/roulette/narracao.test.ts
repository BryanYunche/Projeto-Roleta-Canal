import assert from "node:assert/strict";
import { amostrar, assinaturaTake, decorateItems, duracaoFalaSegundos, simular } from "./engine";
import type { FalaNarracao, Narracao, RoletaModel } from "./types";

const itens = decorateItems(Array.from({ length: 4 }, (_, i) => ({ id: `i${i}`, nome: `V${i}`, corFundo: "#333", corLetra: "#fff", tipoLetra: "Inter", peso: [2, 20, 200, 1000][i] })));
const roleta: RoletaModel = {
  id: "r", nomeProjeto: "Teste", descricao: "", corFundoVideo: "#000", corLetraGlobal: "#fff",
  tempoGiroSegundos: 2, tempoTransicaoSegundos: 0.5, tempoFichaFinalSegundos: 3,
  tema: "RPG", modoMusica: "SEM", faixaId: null, volumeMusica: 0.4, fadeInSegundos: 0.5, fadeOutSegundos: 0.5,
  estiloTick: "MADEIRA", volumeTick: 0.5, gapTickSegundos: 0, estiloSelecao: "IMPACTO", volumeSelecao: 0.7,
  revelacaoAtiva: false, tituloRevelacao: "", promptRevelacao: null, tempoRevelacaoSegundos: 3,
  categorias: ["a", "b"].map((id) => ({ id, titulo: id, descricao: "", icone: "•", corDestaque: "#fff", itens })),
};

const fala = (momento: FalaNarracao["momento"], segundos: number, index?: number): FalaNarracao => ({
  momento, index, texto: `${momento} ${index ?? ""}`, emocao: momento === "reacao" ? "choque" : "hype", duracaoMs: segundos * 1000, envelope: [0.1, 0.9, 0.5],
});
const narracao: Narracao = {
  narradorId: "n",
  assinatura: "x",
  falas: [fala("abertura", 1.5), fala("antecipacao", 3, 0), fala("reacao", 2, 0), fala("antecipacao", 1, 1), fala("reacao", 1.2, 1), fala("final", 4)],
};

const base = simular(roleta, 5);
const sim = simular(roleta, 5, [], { narracao });

// A narração não muda os resultados.
assert.deepEqual(sim.hits.map((hit) => hit.item.id), base.hits.map((hit) => hit.item.id));
const fase = (kind: string, index?: number) => sim.phases.find((phase) => phase.kind === kind && (index === undefined || ("index" in phase && phase.index === index)))!;
// Abertura: duração do áudio + respiro, antes do 1º giro.
assert.ok(Math.abs(fase("abertura").t1 - 1.8) < 1e-9);
assert.equal(fase("spin", 0).t0, fase("abertura").t1);
// Antecipação mais longa que o giro estica o giro; mais curta mantém o tempo da roleta.
assert.ok(Math.abs(fase("spin", 0).t1 - fase("spin", 0).t0 - 3.15) < 1e-9);
assert.ok(Math.abs(fase("spin", 1).t1 - fase("spin", 1).t0 - 2) < 1e-9);
// Reação logo depois do giro, com o tempo da voz.
assert.equal(fase("fala", 0).t0, fase("spin", 0).t1);
assert.ok(Math.abs(fase("fala", 0).t1 - fase("fala", 0).t0 - 2.3) < 1e-9);
// Ficha estica para caber a fala final.
assert.ok(fase("finale").t1 - fase("finale").t0 >= 4 + 0.3);
assert.equal(sim.duracaoExata, fase("finale").t1);
assert.equal(sim.falas.length, 6);

// Amostra: legenda, volume do envelope e humor do avatar.
const dentro = amostrar(sim, 0.06);
assert.equal(dentro.scene, "wheel");
assert.equal(dentro.fala?.texto, "abertura ");
assert.equal(dentro.fala?.volume, 0.9);
assert.equal(dentro.humor, "hype");
const reacao = amostrar(sim, fase("fala", 0).t0 + 0.5);
assert.equal(reacao.fala?.emocao, "choque");
assert.equal(reacao.humor, "choque");
// Depois da fala, a legenda some mas o humor fica.
const depois = amostrar(sim, fase("hold", 0).t0 + 0.1);
assert.equal(depois.fala, null);
assert.equal(depois.humor, "choque");
assert.equal(amostrar(sim, fase("finale").t0 + 0.5).scene, "finale");
assert.equal(amostrar(sim, fase("finale").t0 + 0.5).fala?.texto, "final ");

// Fala sem áudio vira legenda com duração estimada.
assert.ok(duracaoFalaSegundos({ texto: "um dois três quatro cinco", duracaoMs: null }) > 2);
assert.equal(duracaoFalaSegundos({ texto: "x", duracaoMs: 2500 }), 2.5);

// Assinatura do take muda quando muda o resultado escolhido, não com a ordem das chaves.
assert.equal(assinaturaTake(1, { forcados: { a: "1", b: "2" } }), assinaturaTake(1, { forcados: { b: "2", a: "1" } }));
assert.notEqual(assinaturaTake(1, { forcados: { a: "1" } }), assinaturaTake(1, { forcados: { a: "2" } }));
assert.notEqual(assinaturaTake(1, {}), assinaturaTake(2, {}));

console.log("narração ok", { duracao: sim.duracaoExata.toFixed(2) });
