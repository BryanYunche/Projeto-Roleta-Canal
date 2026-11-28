import { fail, json, options, readJson } from "@/server/http";
import { fichaJson, getRoleta, listFaixas, listMemes, opcoesDoTake } from "@/server/catalog";
import { simulateInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = simulateInput.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  const roleta = await getRoleta(id);
  if (!roleta) return fail("Roleta não encontrada.", 404);
  const [memes, faixas] = await Promise.all([listMemes(), listFaixas()]);
  const seed = parsed.data.seed ?? Math.floor(Math.random() * 1_000_000_000);
  try {
    return json({ roleta_id: id, ficha: fichaJson(roleta, memes, seed, faixas, opcoesDoTake(parsed.data)) });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha na simulação.");
  }
}
