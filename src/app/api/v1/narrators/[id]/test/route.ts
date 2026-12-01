import { fail, json, options, readJson } from "@/server/http";
import { EMOCOES } from "@/lib/roulette/types";
import { getNarrador } from "@/server/narradores";
import { VozIndisponivel, falar } from "@/server/narrador/voz";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

/** Gera uma frase de teste com a voz do narrador. */
export async function POST(request: Request, ctx: Ctx) {
  const narrador = await getNarrador((await ctx.params).id);
  if (!narrador) return fail("Narrador não encontrado.", 404);
  const body = (await readJson(request).catch(() => ({}))) as { texto?: string; emocao?: string };
  const texto = String(body.texto ?? "").trim() || `Oi, eu sou ${narrador.nome}. Bora girar essa roleta e ver no que dá?`;
  try {
    return json(await falar(texto, EMOCOES.find((emocao) => emocao === body.emocao) ?? "neutro", narrador));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao gerar a voz.", error instanceof VozIndisponivel ? 503 : 500);
  }
}
