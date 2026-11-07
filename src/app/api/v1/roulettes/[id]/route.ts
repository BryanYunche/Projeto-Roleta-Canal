import { fail, json, options, readJson } from "@/server/http";
import { deleteRoleta, getRoleta, listMemes, roletaJson, updateRoleta } from "@/server/catalog";
import { roletaInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const roleta = await getRoleta(id);
  if (!roleta) return fail("Roleta não encontrada.", 404);
  const memes = await listMemes();
  return json({
    roleta: roletaJson(roleta, memes),
    memes: memes.map((meme) => ({
      id: meme.id,
      titulo: meme.titulo,
      arquivo_url: meme.arquivoUrl,
      tipo_midia: meme.tipoMidia,
      tags: meme.tags,
    })),
  });
}

export async function PUT(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = roletaInput.safeParse(await readJson(request));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  try {
    const roleta = await updateRoleta(id, parsed.data);
    const memes = await listMemes();
    return json({ roleta: roletaJson(roleta!, memes) });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Roleta não encontrada.", 404);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    await deleteRoleta(id);
    return json({ ok: true, id });
  } catch {
    return fail("Roleta não encontrada.", 404);
  }
}
