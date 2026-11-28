import assert from "node:assert/strict";
import { decorateItems, simular, sliceIndexAt, slicesOf, textoRevelacao } from "./engine";
import { decodificarPares, opcoesDaQuery, queryDoTake } from "./take";
import type { CategoriaModel, MemeModel, RoletaModel } from "./types";

function categoria(id: string, titulo: string, nomes: string[], tag: string | null = null): CategoriaModel {
  return {
    id,
    titulo,
    icone: "•",
    corDestaque: "#fff",
    itens: decorateItems(nomes.map((nome, index) => ({ id: `${id}-${index}`, nome, corFundo: "#333", corLetra: "#fff", tipoLetra: "Inter", peso: 2 + index * 40, memeTag: index === 1 ? tag : null }))),
  };
}

const roleta: RoletaModel = {
  id: "selecao",
  nomeProjeto: "Seleção Natural",
  corFundoVideo: "#000",
  corLetraGlobal: "#fff",
  tempoGiroSegundos: 1,
  tempoMemeSegundos: 0.7,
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
    categoria("hab", "Habitat", ["Deserto", "Oceano", "Floresta", "Tundra"], "uau"),
    categoria("die", "Dieta", ["Plantas", "Carne", "Insetos", "Pedras"], "uau"),
    categoria("tam", "Tamanho", ["Minúsculo", "Médio", "Gigante"]),
  ],
};
const memes: MemeModel[] = ["a", "b", "c"].map((id) => ({ id, titulo: id, arquivoUrl: `/m/${id}.gif`, tipoMidia: "GIF", tags: ["uau"], audioUrl: null, defaultDurationMs: 1000, audioDurationMs: null }));

// Mesma seed, mesma ficha: é o que garante que o MP4 sai igual à prévia.
for (const seed of [1, 42, 99999]) {
  const a = simular(roleta, memes, seed);
  const b = simular(roleta, memes, seed);
  assert.deepEqual(a.hits.map((hit) => [hit.item.id, hit.meme?.id, hit.toRot]), b.hits.map((hit) => [hit.item.id, hit.meme?.id, hit.toRot]));
}

// Forçar uma roleta não mexe nas outras, para qualquer item escolhido.
for (let seed = 0; seed < 60; seed++) {
  const livre = simular(roleta, memes, seed);
  for (const item of roleta.categorias[0].itens) {
    const take = simular(roleta, memes, seed, [], { forcados: { hab: item.id } });
    assert.equal(take.hits[0].item.id, item.id);
    const slices = slicesOf(roleta.categorias[0].itens);
    assert.equal(slices[sliceIndexAt(slices, take.hits[0].toRot)].item.id, item.id, "a roda para no item forçado");
    assert.equal(take.hits[1].item.id, livre.hits[1].item.id, "Dieta segue sorteada igual");
    assert.equal(take.hits[2].item.id, livre.hits[2].item.id, "Tamanho segue sorteado igual");
    assert.equal(take.hits[1].meme?.id, livre.hits[1].meme?.id, "meme das outras roletas não muda");
  }
}

// Meme fixado vale mesmo quando o sorteio daria outro.
const memeFixo = simular(roleta, memes, 5, [], { forcados: { hab: "hab-1" }, memesForcados: { hab: "c" } });
assert.equal(memeFixo.hits[0].meme?.id, "c");

// Revelação: só com imagem, e soma o tempo configurado ao vídeo.
const semImagem = simular(roleta, memes, 3);
const comImagem = simular(roleta, memes, 3, [], { imagemFinalUrl: "/uploads/bicho.png" });
assert.equal(semImagem.revelacao, null);
assert.deepEqual(comImagem.revelacao, { url: "/uploads/bicho.png", titulo: "Nasceu:" });
assert.ok(Math.abs(comImagem.duracaoExata - semImagem.duracaoExata - 3) < 1e-9);
assert.equal(comImagem.phases.at(-1)?.kind, "revelacao");
assert.equal(simular({ ...roleta, revelacaoAtiva: false }, memes, 3, [], { imagemFinalUrl: "/uploads/bicho.png" }).revelacao, null);

// Prompt: placeholders sem acento/caixa viram os itens; desconhecidos ficam como estão.
const prompt = textoRevelacao(roleta, simular(roleta, memes, 3, [], { forcados: { hab: "hab-1", die: "die-3" } }).hits);
assert.equal(prompt, "Foto realista de um animal do Oceano que come Pedras");
assert.equal(textoRevelacao({ promptRevelacao: "{Cor} {Habitat}" }, [{ categoria: roleta.categorias[0], item: roleta.categorias[0].itens[2] }]), "{Cor} Floresta");

// Query do render-view ida e volta.
const opcoes = { forcados: { hab: "hab-1", die: "die-0" }, memesForcados: { hab: "c" }, imagemFinalUrl: "/uploads/a b.png" };
const query = new URLSearchParams(queryDoTake(77, opcoes));
assert.equal(query.get("seed"), "77");
assert.deepEqual(opcoesDaQuery((chave) => query.get(chave)), opcoes);
assert.deepEqual(decodificarPares(""), {});

console.log("take ok");
