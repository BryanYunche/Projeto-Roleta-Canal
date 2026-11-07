import { fail, json, options, readJson } from "@/server/http";
import { categoriaJson, createCategoria, deleteCategoria, getCategoria, listCategorias, updateCategoria } from "@/server/catalog";
import { categoriaInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    const categoria = await getCategoria(id);
    if (!categoria) return fail("Categoria não encontrada.", 404);
    return json({ atributo: categoriaJson(categoria) });
  }
  const categorias = await listCategorias();
  return json({ atributos: categorias.map(categoriaJson) });
}

export async function POST(request: Request) {
  const parsed = categoriaInput.safeParse(await readJson(request));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  const categoria = await createCategoria(parsed.data);
  return json({ atributo: categoriaJson(categoria!) }, 201);
}

export async function PUT(request: Request) {
  const body = await readJson(request);
  const parsed = categoriaInput.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  const id = parsed.data.id ?? (typeof body === "object" && body && "id" in body ? String((body as { id?: string }).id ?? "") : "");
  if (!id) return fail("Informe o id da categoria.");
  try {
    const categoria = await updateCategoria(id, parsed.data);
    return json({ atributo: categoriaJson(categoria!) });
  } catch {
    return fail("Categoria não encontrada.", 404);
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  let id = url.searchParams.get("id");
  if (!id) {
    try {
      const body = (await readJson(request)) as { id?: string };
      id = body.id ?? null;
    } catch {
      id = null;
    }
  }
  if (!id) return fail("Informe o id da categoria.");
  try {
    await deleteCategoria(id);
    return json({ ok: true, id });
  } catch {
    return fail("Categoria não encontrada.", 404);
  }
}
