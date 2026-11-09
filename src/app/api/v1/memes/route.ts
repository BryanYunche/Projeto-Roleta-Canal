import { fail, json, options, readJson } from "@/server/http";
import { createMeme, deleteMeme, listMemes, memeJson, tagCounts } from "@/server/catalog";
import { parseMemeRequest } from "@/server/memeUpload";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET(request: Request) {
  const tag = new URL(request.url).searchParams.get("tag")?.trim().toLowerCase() || undefined;
  const [memes, contagem] = await Promise.all([listMemes(tag), tagCounts()]);
  return json({ memes: memes.map(memeJson), contagem_por_tag: contagem });
}

export async function POST(request: Request) {
  try {
    const parsed = await parseMemeRequest(request);
    if (!parsed.ok) return fail(parsed.error);
    const meme = await createMeme(parsed.data);
    return json({ meme: memeJson(meme) }, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao criar meme.", 500);
  }
}

export async function DELETE(request: Request) {
  const id = await targetId(request);
  if (!id) return fail("Informe o id do meme.");
  try {
    await deleteMeme(id);
    return json({ ok: true, id });
  } catch {
    return fail("Meme não encontrado.", 404);
  }
}

async function targetId(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("id");
  if (query) return query;
  try {
    const body = (await readJson(request)) as { id?: string };
    return body.id ?? null;
  } catch {
    return null;
  }
}
