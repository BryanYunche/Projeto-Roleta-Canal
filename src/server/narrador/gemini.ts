import type { Emocao } from "@/lib/roulette/types";
import { lerChaveArquivo } from "@/server/envArquivo";

/** Voz com atuação do Google: recebe um estilo por fala e sons como risada e suspiro. */
export const MODELO_GEMINI = "gemini-3.8-flash-tts";
const GEMINI_URL = process.env.GEMINI_URL || "https://generativelanguage.googleapis.com";
const TENTATIVAS = 5;

export type AtuacaoGemini = { estilo: string; som: string };

/** Direção de cada emoção. Em inglês, como a documentação recomenda, mesmo com a fala em português. */
export const ATUACAO_GEMINI: Record<Emocao, AtuacaoGemini> = {
  neutro: { estilo: "friendly and natural, like a relaxed YouTube host, Brazilian Portuguese", som: "" },
  hype: { estilo: "extremely excited and energetic, smiling, loud, fast pace, celebrating, Brazilian Portuguese", som: "" },
  choque: { estilo: "shocked and in total disbelief, high pitch, almost shouting, breathless, Brazilian Portuguese", som: "<gasp>" },
  rindo: { estilo: "laughing while speaking, amused and playful, barely holding the laughter, Brazilian Portuguese", som: "<laugh>" },
  triste: { estilo: "sad and disappointed, slow, low and quiet, voice almost breaking, Brazilian Portuguese", som: "<sigh>" },
  suspense: { estilo: "tense and mysterious, slow, half-whispering, building suspense, Brazilian Portuguese", som: "" },
};

/** Texto falado: o som da emoção entra no começo e substitui a risada escrita. A legenda continua com o texto original. */
export function textoParaGemini(texto: string, emocao: Emocao) {
  // Sinais < > são comandos de som para o modelo; no roteiro, só os nossos valem.
  let limpo = texto.replace(/[<>]/g, "").trim();
  if (emocao === "rindo") limpo = limpo.replace(/^(?:[mM][uU])?(?:(?:h[aeiáéí]+|k{2,}|rs)[\s,.!-]*){2,}/i, "").trim() || limpo;
  const { som } = ATUACAO_GEMINI[emocao];
  return som ? `${som} ${limpo}` : limpo;
}

type Passo = { type?: string; content?: { type?: string; data?: string }[] };

function esperaPedida(response: Response, corpo: string) {
  const cabecalho = Number(response.headers.get("retry-after"));
  if (cabecalho > 0) return cabecalho;
  const noCorpo = /"retryDelay":\s*"(\d+(?:\.\d+)?)s"/.exec(corpo) ?? /retry in (\d+(?:\.\d+)?)s/i.exec(corpo);
  return noCorpo ? Number(noCorpo[1]) : null;
}

/** Gera uma fala e devolve o WAV. Espera e tenta de novo no limite por minuto e em falhas passageiras. */
export async function falarGemini(texto: string, emocao: Emocao, voz: string): Promise<Buffer> {
  const chave = await lerChaveArquivo("GEMINI_API_KEY");
  if (!chave) throw new Error("Falta a chave do Gemini: salve a GEMINI_API_KEY em Serviços.");
  const pedido = JSON.stringify({
    model: MODELO_GEMINI,
    // O padrão da API é guardar as interações; aqui não há por quê.
    store: false,
    input: [{ type: "user_input", content: [{ type: "text", text: textoParaGemini(texto, emocao), annotations: [{ type: "speech_metadata", style: ATUACAO_GEMINI[emocao].estilo }] }] }],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice: voz }] },
  });
  for (let tentativa = 1; ; tentativa++) {
    let response: Response;
    try {
      response = await fetch(`${GEMINI_URL}/v1beta/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: pedido,
        signal: AbortSignal.timeout(120_000),
      });
    } catch {
      if (tentativa < TENTATIVAS) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * tentativa));
        continue;
      }
      throw new Error("Não consegui falar com o Gemini. Confira a internet e tente de novo.");
    }
    if (response.ok) {
      const json = (await response.json()) as { steps?: Passo[] };
      const audio = (json.steps ?? []).filter((passo) => passo.type === "model_output").flatMap((passo) => passo.content ?? []).filter((parte) => parte.type === "audio" && parte.data).at(-1);
      if (!audio?.data) throw new Error("O Gemini não devolveu áudio para essa fala. Tente reescrevê-la.");
      return Buffer.from(audio.data, "base64");
    }
    const corpo = await response.text();
    const espera = esperaPedida(response, corpo);
    const limite = response.status === 429;
    // Espera longa é cota do dia: avisar é melhor que travar. O que já foi gerado fica salvo.
    if (limite && espera !== null && espera > 90) throw new Error("A cota do Gemini acabou por enquanto. As falas prontas ficaram salvas; clique em Atualizar vozes mais tarde.");
    if ((limite || response.status >= 500) && tentativa < TENTATIVAS) {
      await new Promise((resolve) => setTimeout(resolve, (espera ?? (limite ? 15 : 2) * tentativa) * 1000 + 250));
      continue;
    }
    if (limite) throw new Error("Limite do Gemini atingido. As falas prontas ficaram salvas; clique em Atualizar vozes mais tarde.");
    const detalhe = /"message":\s*"((?:[^"\\]|\\.)*)"/.exec(corpo)?.[1] ?? "";
    if (response.status === 401 || response.status === 403 || /api key/i.test(detalhe)) throw new Error("A chave do Gemini foi recusada. Confira a GEMINI_API_KEY em Serviços.");
    throw new Error(`O Gemini respondeu com erro ${response.status}: ${detalhe.slice(0, 200)}`);
  }
}
