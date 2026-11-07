import { fail, json, options, readJson } from "@/server/http";
import { categoriaJson, deleteCategoria, updateCategoria } from "@/server/catalog";
import { categoriaInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = categoriaInput.safeParse(await readJson(request));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  try {
    const categoria = await updateCategoria(id, parsed.data);
    return json({ atributo: categoriaJson(categoria!) });
  } catch {
    return fail("Categoria não encontrada.", 404);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    await deleteCategoria(id);
    return json({ ok: true, id });
  } catch {
    return fail("Categoria não encontrada.", 404);
  }
}
