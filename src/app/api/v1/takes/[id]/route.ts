import { fail, json, options, readJson } from "@/server/http";
import { deleteTake, getTake, takeJson, updateTake } from "@/server/narradores";
import { takeSalvoInput } from "@/server/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const take = await getTake((await ctx.params).id);
  return take ? json({ take: takeJson(take) }) : fail("Take não encontrado.", 404);
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!(await getTake(id))) return fail("Take não encontrado.", 404);
  await deleteTake(id);
  return json({ ok: true });
}

export async function PUT(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = takeSalvoInput.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  if (!(await getTake(id))) return fail("Take não encontrado.", 404);
  return json({ take: takeJson(await updateTake(id, parsed.data)) });
}
