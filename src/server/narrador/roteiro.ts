import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { formatPeso, tituloCurto } from "@/lib/roulette/engine";
import { raridadePorPeso } from "@/lib/roulette/raridade";
import { EMOCOES, type FalaNarracao, type NarradorModel, type RoletaModel, type Simulation } from "@/lib/roulette/types";

/** Modelo que escreve as falas do narrador. */
export const MODELO_ROTEIRO = "claude-opus-5-5";

const falaSchema = {
  type: "object",
  additionalProperties: false,
  required: ["texto", "emocao"],
  properties: {
    texto: { type: "string", description: "O que o narrador fala, exatamente como deve ser dito em voz alta." },
    emocao: { type: "string", enum: [...EMOCOES], description: "Expressão do avatar durante a fala." },
  },
} as const;

/** JSON schema da saída estruturada: abertura, uma antecipação e uma reação por roleta, e o fechamento. */
export const ROTEIRO_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["abertura", "giros", "final"],
  properties: {
    abertura: falaSchema,
    giros: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["antecipacao", "reacao"],
        properties: { antecipacao: falaSchema, reacao: falaSchema },
      },
    },
    final: falaSchema,
  },
} as const;

const falaZod = z.object({ texto: z.string().trim().min(1).max(400), emocao: z.enum(EMOCOES) });
const roteiroZod = z.object({
  abertura: falaZod,
  giros: z.array(z.object({ antecipacao: falaZod, reacao: falaZod })),
  final: falaZod,
});
export type RoteiroBruto = z.infer<typeof roteiroZod>;

/** Regras fixas do narrador de shorts. Ficam primeiro no system prompt para o cache funcionar. */
export const REGRAS_NARRADOR = `Você é o narrador e "reactor" de vídeos curtos verticais (TikTok, Reels, Shorts) de roletas.
O vídeo mostra uma roleta girando por vez; cada giro sorteia um atributo e, no fim, aparece uma ficha com tudo o que saiu.
Você escreve as falas que serão lidas por uma voz sintética e mostradas como legenda.

Objetivo: prender a atenção, divertir e criar antecipação, como alguém assistindo junto e reagindo de verdade.

Regras de escrita:
- Português do Brasil falado, informal, natural de dizer em voz alta. Nada de emoji, hashtag, asterisco, parênteses ou lista.
- Escreva como se fala: números por extenso quando soarem melhor, sem abreviações. Risadas e gritos podem ir no texto ("HAHAHA", "NÃÃÃO").
- Abertura: até 14 palavras. É o gancho dos primeiros 2 segundos; apresente o desafio sem contar nenhum resultado.
- Antecipação (toca enquanto a roleta gira): até 10 palavras. NUNCA revele o resultado que vai sair. Crie expectativa com o que já saiu, com o que está em jogo ou com o medo de cair o pior.
- Reação (logo depois de parar): de 4 a 16 palavras. Reaja ao resultado com a sua personalidade. A intensidade acompanha a raridade: comum pede deboche ou decepção, raro pede choque, o mais raro de todos pede explosão.
- Use o contexto: faça callbacks a resultados anteriores, combinações engraçadas ou absurdas, e uma piada recorrente se couber. Cada fala deve ser diferente das outras; não repita bordões em sequência.
- Final (enquanto a ficha aparece): até 18 palavras. Resuma o que virou em uma frase marcante e termine pedindo para o público comentar (o que tirariam, se aceitariam, qual atributo mudariam).
- Não imite pessoas reais, não use bordões de pessoas reais, nada de ofensa, preconceito ou conteúdo impróprio para menores.
- A emoção de cada fala é uma de: neutro, hype, choque, rindo, triste, suspense. Ela define a voz e o rosto do avatar, então varie e use a que o resultado pede: raro pede choque ou hype, azar pede triste, absurdo pede rindo. Antecipações tendem a "suspense".
- O texto precisa soar como a emoção: choque com interjeição e frase curta ("Não! Mentira!"), rindo com a risada escrita no começo ("Ha ha ha!"), triste com pausa e reticências ("Ah, não..."), suspense com frase que para no ar, hype com exclamação.

Devolva exatamente uma antecipação e uma reação para cada giro, na ordem dos giros.`;

function porcentagem(valor: number) {
  const pct = valor * 100;
  return pct >= 10 ? `${Math.round(pct)}%` : `${pct.toFixed(1).replace(".", ",")}%`;
}

/** Ficha do take para o narrador: ordem, descrições, chance e quão raro foi cada resultado. */
export function fichaParaNarrador(roleta: RoletaModel, sim: Simulation) {
  const total = sim.hits.length;
  const linhas = sim.hits.map((hit, index) => {
    const itens = hit.categoria.itens;
    const posicao = itens.findIndex((item) => item.id === hit.item.id);
    const maisRaros = itens.length - 1 - posicao;
    const raridade = raridadePorPeso(hit.item.peso);
    const titulo = tituloCurto(hit.categoria.titulo);
    const partes = [
      `Giro ${index + 1} de ${total} — ${titulo}${hit.categoria.descricao ? ` (${hit.categoria.descricao})` : ""}`,
      `  Resultado: ${hit.item.nome}${hit.item.descricao ? `, ${hit.item.descricao}` : ""}`,
      `  Chance de sair: ${porcentagem(hit.item.proporcao)} · raridade ${raridade} · ${maisRaros === 0 ? "era o MAIS RARO da roleta" : posicao === 0 ? "era o mais comum da roleta" : `havia ${maisRaros} opção(ões) mais rara(s)`} · ${itens.length} opções no total`,
      `  Outras opções da roleta: ${itens.filter((item) => item.id !== hit.item.id).map((item) => item.nome).join(", ")}`,
    ];
    return partes.join("\n");
  });
  return [
    `Roleta: ${roleta.nomeProjeto}`,
    roleta.descricao ? `Tema: ${roleta.descricao}` : null,
    "",
    ...linhas,
    "",
    `Fim: rank ${sim.rank}, poder total ${formatPeso(sim.poderTotal)}.`,
    sim.revelacao ? `Depois da ficha aparece uma imagem com o resultado final (título "${sim.revelacao.titulo}").` : null,
  ]
    .filter((linha): linha is string => linha !== null)
    .join("\n");
}

export function systemDoNarrador(narrador: Pick<NarradorModel, "nome" | "personalidade">): Anthropic.Beta.BetaTextBlockParam[] {
  return [
    { type: "text", text: REGRAS_NARRADOR, cache_control: { type: "ephemeral" } },
    { type: "text", text: `Sua personagem se chama ${narrador.nome}.\n\n${narrador.personalidade}` },
  ];
}

/** Valida a resposta e acerta a quantidade de giros (sobra é cortada, falta vira erro). */
export function lerRoteiro(json: unknown, giros: number): RoteiroBruto {
  const roteiro = roteiroZod.parse(json);
  if (roteiro.giros.length < giros) throw new Error(`O roteiro veio com ${roteiro.giros.length} giros, mas o take tem ${giros}.`);
  return { ...roteiro, giros: roteiro.giros.slice(0, giros) };
}

export function falasDoRoteiro(roteiro: RoteiroBruto): FalaNarracao[] {
  return [
    { momento: "abertura", ...roteiro.abertura },
    ...roteiro.giros.flatMap((giro, index) => [
      { momento: "antecipacao" as const, index, ...giro.antecipacao },
      { momento: "reacao" as const, index, ...giro.reacao },
    ]),
    { momento: "final", ...roteiro.final },
  ];
}

/** Esqueleto vazio do take: abertura, antecipação e reação por giro, e o final. Para escrever à mão. */
export function esqueletoFalas(giros: number): FalaNarracao[] {
  const n = Math.max(0, Math.floor(giros));
  return [
    { momento: "abertura", texto: "", emocao: "neutro" },
    ...Array.from({ length: n }, (_, index) => [
      { momento: "antecipacao" as const, index, texto: "", emocao: "suspense" as const },
      { momento: "reacao" as const, index, texto: "", emocao: "neutro" as const },
    ]).flat(),
    { momento: "final", texto: "", emocao: "neutro" },
  ];
}

function textoDaResposta(response: Anthropic.Beta.BetaMessage) {
  if (response.stop_reason === "refusal") throw new Error("O Claude recusou escrever esse roteiro. Tente mudar a personalidade do narrador ou os textos da roleta.");
  if (response.stop_reason === "max_tokens") throw new Error("O roteiro foi cortado no meio (limite de tokens). Tente de novo.");
  const texto = response.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  if (!texto) throw new Error("O Claude não devolveu texto.");
  return JSON.parse(texto) as unknown;
}

async function pedir(system: Anthropic.Beta.BetaTextBlockParam[], pedido: string, schema: object) {
  try {
    return await chamar(system, pedido, schema);
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) throw new Error("A chave do Claude foi recusada. Confira ANTHROPIC_API_KEY no .env e reinicie o estúdio.");
    if (error instanceof Anthropic.RateLimitError) throw new Error("Limite de uso do Claude atingido. Espere um pouco e tente de novo.");
    if (error instanceof Anthropic.APIError) throw new Error(`O Claude respondeu com erro ${error.status ?? ""}: ${error.message}`);
    if (error instanceof Error && /authentication method/i.test(error.message)) {
      throw new Error("Falta a chave do Claude: coloque ANTHROPIC_API_KEY no .env (ou rode `ant auth login`) e reinicie o estúdio.");
    }
    throw error;
  }
}

function chamar(system: Anthropic.Beta.BetaTextBlockParam[], pedido: string, schema: object) {
  const client = new Anthropic();
  return client.beta.messages.create({
    model: MODELO_ROTEIRO,
    max_tokens: 16000,
    // Se o modelo recusar, a API refaz o pedido no modelo de reserva recomendado.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    system,
    messages: [{ role: "user", content: pedido }],
  } as Anthropic.Beta.MessageCreateParamsNonStreaming);
}

/** Escreve todas as falas do take. */
export async function escreverRoteiro(roleta: RoletaModel, sim: Simulation, narrador: NarradorModel) {
  const pedido = `${fichaParaNarrador(roleta, sim)}\n\nEscreva o roteiro deste take: a abertura, uma antecipação e uma reação para cada um dos ${sim.hits.length} giros, e o final.`;
  const response = await pedir(systemDoNarrador(narrador), pedido, ROTEIRO_SCHEMA);
  return falasDoRoteiro(lerRoteiro(textoDaResposta(response), sim.hits.length));
}

const MOMENTO_LEGIVEL: Record<FalaNarracao["momento"], string> = {
  abertura: "a abertura",
  antecipacao: "a antecipação",
  reacao: "a reação",
  final: "o final",
};

/** Reescreve uma fala só, mantendo o resto do roteiro como contexto. */
export async function reescreverFala(roleta: RoletaModel, sim: Simulation, narrador: NarradorModel, falas: FalaNarracao[], alvo: Pick<FalaNarracao, "momento" | "index">) {
  const atual = falas.find((fala) => fala.momento === alvo.momento && fala.index === alvo.index);
  const roteiro = falas
    .map((fala) => `${fala === atual ? ">>> " : ""}[${fala.momento}${fala.index !== undefined ? ` giro ${fala.index + 1}` : ""}] (${fala.emocao}) ${fala.texto}`)
    .join("\n");
  const onde = `${MOMENTO_LEGIVEL[alvo.momento]}${alvo.index !== undefined ? ` do giro ${alvo.index + 1}` : ""}`;
  const pedido = `${fichaParaNarrador(roleta, sim)}\n\nRoteiro atual:\n${roteiro}\n\nReescreva só ${onde} (marcada com >>>) de um jeito diferente e melhor, seguindo as regras. Devolva só essa fala.`;
  const response = await pedir(systemDoNarrador(narrador), pedido, falaSchema);
  const nova = falaZod.parse(textoDaResposta(response));
  return { ...(atual ?? { momento: alvo.momento, index: alvo.index }), ...nova, audioUrl: null, duracaoMs: null, envelope: null, boca: null } as FalaNarracao;
}
