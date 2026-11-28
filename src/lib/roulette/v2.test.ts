import assert from "node:assert/strict";
import { dropChances } from "../math/chance";
import { duracaoMemeSegundos, escolherFaixa, simular } from "./engine";
import type { FaixaModel, MemeModel, RoletaModel } from "./types";
import { decorateItems } from "./engine";

const pesos = [2, 8, 20, 60, 200, 1000];
const chances = dropChances(pesos);
assert.ok(chances[0] > chances[1] && chances[4] > chances[5]);
assert.ok(chances[0] / chances[5] < 30);

const comAudio: MemeModel = {
  id: "com",
  titulo: "Fanfarra",
  arquivoUrl: "/memes/esqueleto-rindo.svg",
  tipoMidia: "IMAGE",
  tags: ["epico"],
  audioUrl: "/audio/meme-fanfarra.wav",
  defaultDurationMs: 3500,
  audioDurationMs: 2200,
};
const semAudio: MemeModel = {
  id: "sem",
  titulo: "Silêncio",
  arquivoUrl: "/memes/gato-triste.svg",
  tipoMidia: "IMAGE",
  tags: ["triste"],
  audioUrl: null,
  defaultDurationMs: 3500,
  audioDurationMs: null,
};
assert.equal(duracaoMemeSegundos(comAudio), 3.5, "áudio curto não encurta o meme");
assert.equal(duracaoMemeSegundos({ ...comAudio, audioDurationMs: 5000 }), 5, "áudio longo estica o meme");
assert.equal(duracaoMemeSegundos(semAudio), 3.5);

const faixas: FaixaModel[] = [
  { id: "a", nome: "Arcana", arquivoUrl: "/audio/bgm-arcana.wav", duracaoSegundos: 6, nativa: true },
  { id: "b", nome: "Astral", arquivoUrl: "/audio/bgm-astral.wav", duracaoSegundos: 6, nativa: true },
];

function roleta(modo: RoletaModel["modoMusica"], faixaId: string | null): RoletaModel {
  return {
    id: "lab",
    nomeProjeto: "Laboratório v2",
    corFundoVideo: "#07060b",
    corLetraGlobal: "#fff",
    tempoGiroSegundos: 1,
    tempoMemeSegundos: 0.7,
    tempoTransicaoSegundos: 0.2,
    tempoFichaFinalSegundos: 1,
    tema: "RPG",
    modoMusica: modo,
    faixaId,
    volumeMusica: 0.4,
    fadeInSegundos: 0.5,
    fadeOutSegundos: 0.5,
    estiloTick: "MADEIRA",
    volumeTick: 0.55,
    gapTickSegundos: 0,
    estiloSelecao: "IMPACTO",
    volumeSelecao: 0.7,
    revelacaoAtiva: false,
    tituloRevelacao: "E o resultado é…",
    promptRevelacao: null,
    tempoRevelacaoSegundos: 4.5,
    categorias: [
      {
        id: "afinidade",
        titulo: "Afinidade",
        icone: "🔮",
        corDestaque: "#e39b45",
        itens: decorateItems(
          ["Pó", "Faísca", "Chama", "Relâmpago", "Eclipse", "Origem"].map((nome, index) => ({
            id: `i${index}`,
            nome,
            corFundo: "#333",
            corLetra: "#fff",
            tipoLetra: "Inter",
            peso: pesos[index],
            memeTag: index === 0 ? "triste" : index === 5 ? "epico" : null,
          })),
        ),
      },
    ],
  };
}

const silencio = simular(roleta("SEM", null), [comAudio, semAudio], 7, faixas);
assert.equal(silencio.faixa, null);
assert.equal(simular(roleta("FIXA", "b"), [comAudio, semAudio], 7, faixas).faixa?.id, "b");
const sorteada = simular(roleta("ALEATORIA", null), [comAudio, semAudio], 7, faixas).faixa?.id;
assert.equal(sorteada, simular(roleta("ALEATORIA", null), [comAudio, semAudio], 7, faixas).faixa?.id);
assert.ok(sorteada === "a" || sorteada === "b");

const hit = silencio.hits[0];
const memeSeconds = hit.meme ? duracaoMemeSegundos(hit.meme) : 0;
assert.equal(silencio.duracaoExata, 1 + memeSeconds + 0.2 + 1);
assert.equal(silencio.hits.length, 1);

console.log("v2 ok", { chances: chances.map((value) => Number(value.toFixed(4))), faixa: sorteada, meme: hit.meme?.titulo ?? null });
