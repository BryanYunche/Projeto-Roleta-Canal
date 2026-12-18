import assert from "node:assert/strict";
import { decorateItems, simular } from "../../lib/roulette/engine";
import type { RoletaModel } from "../../lib/roulette/types";
import { REGRAS_NARRADOR, ROTEIRO_SCHEMA, esqueletoFalas, falasDoRoteiro, fichaParaNarrador, lerRoteiro, systemDoNarrador } from "./roteiro";
import { textoParaGemini } from "./gemini";
import { filtroDeTom } from "./perfis";
import { amostraDaEmocao, chaveDaFala, envelopeDePcm } from "./voz";

const itens = (nomes: string[]) => decorateItems(nomes.map((nome, i) => ({ id: `${nome}`, nome, descricao: `descrição de ${nome}`, corFundo: "#333", corLetra: "#fff", tipoLetra: "Inter", peso: [2, 50, 300, 1000][i] })));
const roleta: RoletaModel = {
  id: "r", nomeProjeto: "D&D: Ficha", descricao: "Personagem de D&D 5e.", corFundoVideo: "#000", corLetraGlobal: "#fff",
  tempoGiroSegundos: 2, tempoTransicaoSegundos: 0.5, tempoFichaFinalSegundos: 3,
  tema: "RPG", modoMusica: "SEM", faixaId: null, volumeMusica: 0.4, fadeInSegundos: 0.5, fadeOutSegundos: 0.5,
  estiloTick: "MADEIRA", volumeTick: 0.5, gapTickSegundos: 0, estiloSelecao: "IMPACTO", volumeSelecao: 0.7,
  revelacaoAtiva: true, tituloRevelacao: "Seu personagem:", promptRevelacao: null, tempoRevelacaoSegundos: 3,
  categorias: [
    { id: "esp", titulo: "D&D · Espécie", descricao: "a espécie jogável", icone: "🧝", corDestaque: "#fff", itens: itens(["Humano", "Elfo", "Draconato", "Aasimar"]) },
    { id: "cls", titulo: "D&D · Classe", descricao: "a classe", icone: "⚔️", corDestaque: "#fff", itens: itens(["Guerreiro", "Ladino", "Mago", "Bruxo"]) },
  ],
};
const sim = simular(roleta, 1, [], { forcados: { esp: "Aasimar", cls: "Guerreiro" }, imagemFinalUrl: "/x.png" });

// A ficha diz o que saiu, com descrição, chance e se era o mais raro ou o mais comum.
const ficha = fichaParaNarrador(roleta, sim);
assert.match(ficha, /Tema: Personagem de D&D 5e\./);
assert.match(ficha, /Giro 1 de 2 — Espécie \(a espécie jogável\)/);
assert.match(ficha, /Resultado: Aasimar, descrição de Aasimar/);
assert.match(ficha, /era o MAIS RARO da roleta/);
assert.match(ficha, /Giro 2 de 2 — Classe/);
assert.match(ficha, /era o mais comum da roleta/);
assert.match(ficha, /Outras opções da roleta: Humano, Elfo, Draconato/);
assert.match(ficha, /imagem com o resultado final/);
assert.doesNotMatch(ficha, /D&D · Espécie/, "o prefixo do banco não vai para o narrador");

// System: regras fixas primeiro (com cache), personalidade depois.
const system = systemDoNarrador({ nome: "Gorgo", personalidade: "Mestre debochado." });
assert.equal(system[0].text, REGRAS_NARRADOR);
assert.deepEqual(system[0].cache_control, { type: "ephemeral" });
assert.match(system[1].text, /Gorgo[\s\S]*Mestre debochado\./);

// Schema da saída estruturada aceita só as 6 emoções do avatar.
assert.deepEqual(ROTEIRO_SCHEMA.properties.abertura.properties.emocao.enum, ["neutro", "hype", "choque", "rindo", "triste", "suspense"]);
assert.equal(ROTEIRO_SCHEMA.additionalProperties, false);

// Resposta válida vira falas na ordem do vídeo; giros a mais são cortados, a menos é erro.
const fala = (texto: string, emocao = "hype") => ({ texto, emocao });
const resposta = {
  abertura: fala("Bora montar sua ficha!"),
  giros: [
    { antecipacao: fala("Espécie agora...", "suspense"), reacao: fala("AASIMAR?!", "choque") },
    { antecipacao: fala("Classe...", "suspense"), reacao: fala("Guerreiro, clássico.", "rindo") },
    { antecipacao: fala("sobra"), reacao: fala("sobra") },
  ],
  final: fala("Comenta o que você tiraria!", "neutro"),
};
const falas = falasDoRoteiro(lerRoteiro(resposta, 2));
assert.deepEqual(falas.map((f) => `${f.momento}${f.index ?? ""}`), ["abertura", "antecipacao0", "reacao0", "antecipacao1", "reacao1", "final"]);
assert.throws(() => lerRoteiro({ ...resposta, giros: resposta.giros.slice(0, 1) }, 2), /1 giros/);
assert.throws(() => lerRoteiro({ ...resposta, abertura: fala("x", "furioso") }, 2));
assert.deepEqual(esqueletoFalas(2).map((f) => `${f.momento}${f.index ?? ""}`), ["abertura", "antecipacao0", "reacao0", "antecipacao1", "reacao1", "final"]);
assert.equal(esqueletoFalas(2)[0]?.texto, "");

// Envelope de volume: normalizado pelo pico, um valor a cada 50 ms.
const taxa = 8000;
const pcm = Buffer.alloc(2 * taxa); // 1 s
for (let i = 0; i < taxa; i++) pcm.writeInt16LE(i < taxa / 2 ? 1000 : 8000, i * 2);
const envelope = envelopeDePcm(pcm, taxa);
assert.equal(envelope.length, 20);
assert.equal(envelope[19], 1);
assert.ok(envelope[0] > 0.1 && envelope[0] < 0.2);
// Cache: mesma fala e voz, mesma chave; texto diferente, chave diferente.
const voz = { vozRefUrl: "/v.wav", vozRefTexto: "oi" };
assert.equal(chaveDaFala("Olá ", "neutro", voz), chaveDaFala("Olá", "neutro", voz));
assert.notEqual(chaveDaFala("Olá", "neutro", voz), chaveDaFala("Oi", "neutro", voz));

// Sem gravação vale a voz padrão; gravar a própria voz muda a chave, então as falas são refeitas.
const padrao = { vozRefUrl: null, vozRefTexto: null };
assert.equal(chaveDaFala("Olá", "neutro", padrao), chaveDaFala("Olá", "neutro", { ...padrao, vozRefTexto: "transcrição sem áudio" }));
assert.notEqual(chaveDaFala("Olá", "neutro", padrao), chaveDaFala("Olá", "neutro", voz));

// Voz com emoção: a amostra da emoção vale primeiro, depois a neutra, depois a gravação principal.
const gravado = { motorVoz: "emocao" as const, vozRefUrl: "/ref.wav", vozRefTexto: "oi", vozes: { neutro: { url: "/n.wav", texto: "" }, rindo: { url: "/r.wav", texto: "" } } };
assert.equal(amostraDaEmocao("rindo", gravado)?.url, "/r.wav");
assert.equal(amostraDaEmocao("choque", gravado)?.url, "/n.wav");
assert.equal(amostraDaEmocao("choque", { ...gravado, vozes: {} })?.url, "/ref.wav");
assert.equal(amostraDaEmocao("choque", { motorVoz: "emocao", vozRefUrl: null, vozRefTexto: null, vozes: {} }), null);
// Trocar a emoção refaz a fala só no motor com emoção.
assert.notEqual(chaveDaFala("Olá", "rindo", gravado), chaveDaFala("Olá", "triste", gravado));
assert.equal(chaveDaFala("Olá", "rindo", padrao), chaveDaFala("Olá", "triste", padrao));
// Tom sobe sem mudar a velocidade além do pedido; perfil neutro não mexe no áudio.
assert.equal(filtroDeTom({ tom: 0, ritmo: 1 }, 24000), "");
assert.equal(filtroDeTom({ tom: 12, ritmo: 1 }, 24000), "asetrate=48000,aresample=24000,atempo=0.5000");

// Gemini: som da emoção no começo, risada escrita vira som, e o roteiro não injeta comandos < >.
assert.equal(textoParaGemini("Não acredito!", "choque"), "<gasp> Não acredito!");
assert.equal(textoParaGemini("Ha ha ha! Essa foi boa!", "rindo"), "<laugh> Essa foi boa!");
assert.equal(textoParaGemini("HAHAHA!", "rindo"), "<laugh> HAHAHA!");
assert.equal(textoParaGemini("Olha <scream> isso", "neutro"), "Olha scream isso");
const gem = { motorVoz: "gemini" as const, vozGemini: "Puck", vozRefUrl: null, vozRefTexto: null, vozes: {} };
assert.notEqual(chaveDaFala("Olá", "rindo", gem), chaveDaFala("Olá", "triste", gem));
assert.notEqual(chaveDaFala("Olá", "rindo", gem), chaveDaFala("Olá", "rindo", { ...gem, vozGemini: "Fenrir" }));
const kokoro = { motorVoz: "kokoro" as const, vozKokoro: "pf_dora", vozRefUrl: null, vozRefTexto: null, vozes: {} };
assert.equal(chaveDaFala("Olá", "rindo", kokoro), chaveDaFala("Olá", "triste", kokoro));
assert.notEqual(chaveDaFala("Olá", "rindo", kokoro), chaveDaFala("Olá", "rindo", { ...kokoro, vozKokoro: "pm_alex" }));

console.log("roteiro ok");
