import { z } from "zod";
import { fail, json, options, readJson } from "@/server/http";
import { salvarNarracao, takeJson } from "@/server/narradores";
import { lerInterruptores } from "@/server/ajustes";
import { ErroHttp, contextoDoTake } from "@/server/narrador/contexto";
import { escreverRoteiro, reescreverFala } from "@/server/narrador/roteiro";
import { falaInput } from "@/server/schemas";
import type { FalaNarracao } from "@/lib/roulette/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

const corpo = z.object({
  narrador_id: z.string().min(1).nullable().optional(),
  /** Reescreve só uma fala; as outras vêm em `falas`. */
  refazer: z.object({ momento: z.enum(["abertura", "antecipacao", "reacao", "final"]), index: z.number().int().min(0).optional() }).optional(),
  falas: z.array(falaInput).optional(),
});

/** Escreve (ou reescreve uma fala de) o roteiro do narrador para o take, com o Claude. */
export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = corpo.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  if (!(await lerInterruptores()).roteiroIa) return fail("O roteiro por IA está desligado em Serviços. Escreva as falas neste take.");
  try {
    const { roleta, narrador, sim, assinatura } = await contextoDoTake(id, parsed.data.narrador_id);
    let falas: FalaNarracao[];
    if (parsed.data.refazer) {
      const atuais = (parsed.data.falas ?? []) as FalaNarracao[];
      const nova = await reescreverFala(roleta, sim, narrador, atuais, parsed.data.refazer);
      falas = atuais.map((fala) => (fala.momento === nova.momento && fala.index === nova.index ? nova : fala));
    } else {
      falas = await escreverRoteiro(roleta, sim, narrador);
    }
    const take = await salvarNarracao(id, { narradorId: narrador.id, assinatura, falas });
    return json({ take: takeJson(take) });
  } catch (error) {
    if (error instanceof ErroHttp) return fail(error.message, error.status);
    return fail(error instanceof Error ? error.message : "Falha ao escrever o roteiro.", 502);
  }
}
