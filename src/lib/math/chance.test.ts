import assert from "node:assert/strict";
import { dropChances, mod, normalizeChances } from "./chance";
import { amostrar, decorateItems, escolherMeme, simular, sliceIndexAt, slicesOf } from "../roulette/engine";
import type { MemeModel, RoletaModel } from "../roulette/types";

function close(actual: number, expected: number, eps = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} != ${expected}`);
}

const pesos = [2, 10, 100, 1000];
const chances = dropChances(pesos);
assert.ok(chances[0] > chances[1] && chances[1] > chances[2] && chances[2] > chances[3]);
const extremos = chances[0] / chances[3];
assert.ok(extremos > 8 && extremos < 30, `curva ainda brusca: ${extremos}`);
const iguaisPesos = dropChances([4, 4, 4]);
assert.equal(iguaisPesos[0], iguaisPesos[1]);
assert.equal(iguaisPesos[1], iguaisPesos[2]);
assert.deepEqual(dropChances([4, 8, 20], 0), [1, 1, 1]);
assert.throws(() => dropChances([0]));

const slices = normalizeChances(chances);
close(
  slices.reduce((sum, slice) => sum + slice.angulo, 0),
  360,
  1e-6,
);
close(
  slices.reduce((sum, slice) => sum + slice.proporcao, 0),
  1,
  1e-9,
);

const memes: MemeModel[] = [
  meme("m1", "Triste", ["triste"]),
  meme("m2", "Riso", ["engraçado", "surpreso"]),
  meme("m3", "Choque", ["surpreso"]),
];

function meme(id: string, titulo: string, tags: string[]): MemeModel {
  return {
    id,
    titulo,
    arquivoUrl: `/${id}.svg`,
    tipoMidia: "IMAGE",
    tags,
    audioUrl: null,
    defaultDurationMs: 700,
    audioDurationMs: null,
  };
}

const roleta: RoletaModel = {
  id: "r1",
  nomeProjeto: "Teste",
  corFundoVideo: "#000",
  corLetraGlobal: "#fff",
  tempoGiroSegundos: 4.5,
  tempoMemeSegundos: 0.7,
  tempoTransicaoSegundos: 0.8,
  tempoFichaFinalSegundos: 4,
  tema: "ANIME",
  modoMusica: "SEM",
  faixaId: null,
  volumeMusica: 0.4,
  fadeInSegundos: 1,
  fadeOutSegundos: 1,
  estiloTick: "MADEIRA",
  volumeTick: 0.55,
  gapTickSegundos: 0.055,
  estiloSelecao: "IMPACTO",
  volumeSelecao: 0.7,
  revelacaoAtiva: false,
  tituloRevelacao: "E o resultado é…",
  promptRevelacao: null,
  tempoRevelacaoSegundos: 4.5,
  categorias: [
    {
      id: "c1",
      titulo: "Raça",
      icone: "🧬",
      corDestaque: "#38bdf8",
      itens: [
        item("humano", "Humano", 2, "triste"),
        item("ciborgue", "Ciborgue", 10, "engraçado"),
        item("dragao", "Dragão", 100, "surpreso"),
        item("sapien", "Sapien Celestial", 1000, "ansioso"),
      ],
    },
    {
      id: "c2",
      titulo: "Classe",
      icone: "⚔️",
      corDestaque: "#f59e0b",
      itens: [item("guerreiro", "Guerreiro", 8, null), item("mago", "Mago", 8, "sem-meme")],
    },
  ],
};

function item(id: string, nome: string, peso: number, memeTag: string | null) {
  return {
    id,
    nome,
    corFundo: "#111",
    corLetra: "#fff",
    tipoLetra: "Inter",
    peso,
    memeTag,
    chance: 0,
    proporcao: 0,
    angulo: 0,
  };
}

roleta.categorias = roleta.categorias.map((categoria) => ({
  ...categoria,
  itens: decorateItems(categoria.itens),
}));

const iguais = roleta.categorias[0].itens;
const folga = iguais[0].proporcao / iguais[iguais.length - 1].proporcao;
assert.ok(folga > 8 && folga < 30, `curva ${folga}`);
for (const item of iguais) close(item.angulo, 360 / iguais.length, 1e-6);
close(iguais.reduce((sum, item) => sum + item.angulo, 0), 360, 1e-6);

const escada = [2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000].map((peso, index) => ({
  id: `p${index}`,
  nome: String(peso),
  corFundo: "#111",
  corLetra: "#fff",
  tipoLetra: "Inter",
  peso,
  memeTag: null,
}));
const plana = decorateItems(escada, 0);
assert.ok(plana.every((item) => Math.abs(item.proporcao - 1 / plana.length) < 1e-9));
const apertada = decorateItems(escada, 100);
assert.ok(Math.max(...apertada.map((item) => item.proporcao)) <= 0.5 + 1e-9);
assert.ok(Math.min(...apertada.map((item) => item.proporcao)) >= 0.0001 - 1e-12);
assert.ok(apertada[0].proporcao > plana[0].proporcao);
assert.ok(apertada.at(-1)!.proporcao < plana.at(-1)!.proporcao);

const sim = simular(roleta, memes, 42);
assert.equal(sim.hits.length, 2);
assert.equal(sim.estimativa.tempoBase, 2 * (4.5 + 0.8) + 4);
assert.equal(sim.estimativa.atributosComTagAtiva, 1);
assert.equal(sim.estimativa.tempoMaximo, sim.estimativa.tempoBase + 0.7);
const memesDisparados = sim.hits.filter((hit) => hit.meme).length;
close(sim.duracaoExata, sim.estimativa.tempoBase + memesDisparados * 0.7, 1e-9);
assert.equal(simular(roleta, memes, 42).hits.map((hit) => hit.item.id).join(), sim.hits.map((hit) => hit.item.id).join());

for (const hit of sim.hits) {
  const local = mod(-hit.toRot, 360);
  const slice = slicesOf(hit.categoria.itens).find((entry) => entry.item.id === hit.item.id)!;
  assert.ok(local >= slice.start - 1e-6 && local < slice.start + slice.span + 1e-6);
  assert.equal(sliceIndexAt(slicesOf(hit.categoria.itens), hit.toRot), slice.index);
}

assert.equal(amostrar(sim, 0).scene, "wheel");
assert.equal(amostrar(sim, sim.duracaoExata - 0.01).scene, "finale");
assert.equal(escolherMeme(null, memes, () => 0), null);
assert.equal(escolherMeme("ansioso", memes, () => 0), null);
assert.equal(escolherMeme("triste", memes, () => 0.2)?.id, "m1");

console.log("math ok", {
  chances,
  duracao: sim.duracaoExata,
  hits: sim.hits.map((hit) => `${hit.categoria.titulo}:${hit.item.nome}:${hit.meme?.titulo ?? "-"}`),
  ticks: sim.ticks.length,
});
