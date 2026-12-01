import { fail, json, options, readJson } from "@/server/http";
import { deleteNarrador, getNarrador, narradorJson, updateNarrador } from "@/server/narradores";
import { narradorInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const narrador = await getNarrador((await ctx.params).id);
  return narrador ? json({ narrador: narradorJson(narrador) }) : fail("Narrador não encontrado.", 404);
}

export async function PUT(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = narradorInput.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  if (!(await getNarrador(id))) return fail("Narrador não encontrado.", 404);
  return json({ narrador: narradorJson(await updateNarrador(id, parsed.data)) });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!(await getNarrador(id))) return fail("Narrador não encontrado.", 404);
  await deleteNarrador(id);
  return json({ ok: true });
}
