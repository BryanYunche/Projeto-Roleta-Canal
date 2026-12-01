import assert from "node:assert/strict";
import { decorateItems, simular, sliceIndexAt, slicesOf, textoRevelacao } from "./engine";
import { decodificarPares, opcoesDaQuery, queryDoTake } from "./take";
import type { CategoriaModel, RoletaModel } from "./types";

function categoria(id: string, titulo: string, nomes: string[]): CategoriaModel {
  return {
    id,
    titulo,
    descricao: "",
    icone: "•",
    corDestaque: "#fff",
    itens: decorateItems(nomes.map((nome, index) => ({ id: `${id}-${index}`, nome, corFundo: "#333", corLetra: "#fff", tipoLetra: "Inter", peso: 2 + index * 40 }))),
  };
}

const roleta: RoletaModel = {
  id: "selecao",
  nomeProjeto: "Seleção Natural",
  descricao: "",
  corFundoVideo: "#000",
  corLetraGlobal: "#fff",
  tempoGiroSegundos: 1,
  tempoTransicaoSegundos: 0.2,
  tempoFichaFinalSegundos: 1,
  tema: "TOON",
  modoMusica: "SEM",
  faixaId: null,
  volumeMusica: 0.4,
  fadeInSegundos: 0.5,
  fadeOutSegundos: 0.5,
  estiloTick: "MADEIRA",
  volumeTick: 0.5,
  gapTickSegundos: 0,
  estiloSelecao: "IMPACTO",
  volumeSelecao: 0.7,
  revelacaoAtiva: true,
  tituloRevelacao: "Nasceu:",
  promptRevelacao: "Foto realista de um animal do {habitat} que come {Dieta}",
  tempoRevelacaoSegundos: 3,
  categorias: [
    categoria("hab", "Habitat", ["Deserto", "Oceano", "Floresta", "Tundra"]),
    categoria("die", "Dieta", ["Plantas", "Carne", "Insetos", "Pedras"]),
    categoria("tam", "Tamanho", ["Minúsculo", "Médio", "Gigante"]),
  ],
};

// Mesma seed, mesma ficha: é o que garante que o MP4 sai igual à prévia.
for (const seed of [1, 42, 99999]) {
  const a = simular(roleta, seed);
  const b = simular(roleta, seed);
  assert.deepEqual(a.hits.map((hit) => [hit.item.id, hit.toRot]), b.hits.map((hit) => [hit.item.id, hit.toRot]));
}

// Forçar uma roleta não mexe nas outras, para qualquer item escolhido.
for (let seed = 0; seed < 60; seed++) {
  const livre = simular(roleta, seed);
  for (const item of roleta.categorias[0].itens) {
    const take = simular(roleta, seed, [], { forcados: { hab: item.id } });
    assert.equal(take.hits[0].item.id, item.id);
    const slices = slicesOf(roleta.categorias[0].itens);
    assert.equal(slices[sliceIndexAt(slices, take.hits[0].toRot)].item.id, item.id, "a roda para no item forçado");
    assert.equal(take.hits[1].item.id, livre.hits[1].item.id, "Dieta segue sorteada igual");
    assert.equal(take.hits[2].item.id, livre.hits[2].item.id, "Tamanho segue sorteado igual");
  }
}

// Revelação: só com imagem, e soma o tempo configurado ao vídeo.
const semImagem = simular(roleta, 3);
const comImagem = simular(roleta, 3, [], { imagemFinalUrl: "/uploads/bicho.png" });
assert.equal(semImagem.revelacao, null);
assert.deepEqual(comImagem.revelacao, { url: "/uploads/bicho.png", titulo: "Nasceu:" });
assert.ok(Math.abs(comImagem.duracaoExata - semImagem.duracaoExata - 3) < 1e-9);
assert.equal(comImagem.phases.at(-1)?.kind, "revelacao");
assert.equal(simular({ ...roleta, revelacaoAtiva: false }, 3, [], { imagemFinalUrl: "/uploads/bicho.png" }).revelacao, null);

// Prompt: placeholders sem acento/caixa viram os itens; desconhecidos ficam como estão.
const prompt = textoRevelacao(roleta, simular(roleta, 3, [], { forcados: { hab: "hab-1", die: "die-3" } }).hits);
assert.equal(prompt, "Foto realista de um animal do Oceano que come Pedras");
assert.equal(textoRevelacao({ promptRevelacao: "{Cor} {Habitat}" }, [{ categoria: roleta.categorias[0], item: roleta.categorias[0].itens[2] }]), "{Cor} Floresta");

// Query do render-view ida e volta.
const opcoes = { forcados: { hab: "hab-1", die: "die-0" }, imagemFinalUrl: "/uploads/a b.png" };
const query = new URLSearchParams(queryDoTake(77, opcoes));
assert.equal(query.get("seed"), "77");
assert.deepEqual(opcoesDaQuery((chave) => query.get(chave)), opcoes);
assert.deepEqual(decodificarPares(""), {});

// Descrições: prompt automático, prefixo do banco e marcadores novos.
const comDescricao = {
  categoria: { ...roleta.categorias[0], titulo: "Evolução · Habitat", descricao: "onde a espécie vive" },
  item: { ...roleta.categorias[0].itens[1], descricao: "abismo escuro com bioluminescência" },
};
const semDescricao = { categoria: roleta.categorias[2], item: roleta.categorias[2].itens[0] };
assert.equal(
  textoRevelacao({ promptRevelacao: null, descricao: "Evolução a partir da célula." }, [comDescricao, semDescricao]),
  "Evolução a partir da célula.\n- Habitat (onde a espécie vive): Oceano, abismo escuro com bioluminescência\n- Tamanho: Minúsculo",
);
assert.equal(
  textoRevelacao({ promptRevelacao: "{roleta} | {Habitat} = {habitat:descricao} | {Tamanho:descricao} | {Habitat:cor}\n{ficha}", descricao: "Tema" }, [comDescricao, semDescricao]),
  "Tema | Oceano = abismo escuro com bioluminescência | Minúsculo | {Habitat:cor}\n- Habitat (onde a espécie vive): Oceano, abismo escuro com bioluminescência\n- Tamanho: Minúsculo",
);

console.log("take ok");
