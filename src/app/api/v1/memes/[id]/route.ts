import { fail, json, options, readJson } from "@/server/http";
import { deleteMeme, memeJson, updateMeme } from "@/server/catalog";
import { memeInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = memeInput.safeParse(await readJson(request));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  try {
    const meme = await updateMeme(id, parsed.data);
    return json({ meme: memeJson(meme) });
  } catch {
    return fail("Meme não encontrado.", 404);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    await deleteMeme(id);
    return json({ ok: true, id });
  } catch {
    return fail("Meme não encontrado.", 404);
  }
}
