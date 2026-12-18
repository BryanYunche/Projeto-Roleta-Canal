import { fail, json, options, readJson } from "@/server/http";
import { getRoleta } from "@/server/catalog";
import { createTake, listTakes, takeJson } from "@/server/narradores";
import { takeSalvoInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!(await getRoleta(id))) return fail("Roleta não encontrada.", 404);
  const takes = await listTakes(id);
  return json({ takes: takes.map(takeJson) });
}

/** Salva um take (seed + escolhas) para gerar narração ou gravar depois. */
export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = takeSalvoInput.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  if (!(await getRoleta(id))) return fail("Roleta não encontrada.", 404);
  return json({ take: takeJson(await createTake(id, parsed.data)) }, 201);
}
