import { fail, json, options, readJson } from "@/server/http";
import { createRoleta, deleteRoleta, faixaJson, getRoleta, lerCurvaChance, listFaixas, listRoletas, roletaJson, updateRoleta } from "@/server/catalog";
import { roletaInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const [faixas, curva] = await Promise.all([listFaixas(), lerCurvaChance()]);
  if (id) {
    const roleta = await getRoleta(id);
    if (!roleta) return fail("Roleta não encontrada.", 404);
    return json({ roleta: roletaJson(roleta), faixas: faixas.map(faixaJson), curva_chance: curva });
  }
  const rows = await listRoletas();
  return json({
    roletas: rows.map(roletaJson),
  });
}

export async function POST(request: Request) {
  const parsed = roletaInput.safeParse(await readJson(request));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  try {
    const roleta = await createRoleta(parsed.data);
    return json({ roleta: roletaJson(roleta!) }, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao criar roleta.");
  }
}

export async function PUT(request: Request) {
  const body = await readJson(request);
  const parsed = roletaInput.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  const id = parsed.data.id;
  if (!id) return fail("Informe o id da roleta.");
  try {
    const roleta = await updateRoleta(id, parsed.data);
    return json({ roleta: roletaJson(roleta!) });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Roleta não encontrada.", 404);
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
  if (!id) return fail("Informe o id da roleta.");
  try {
    await deleteRoleta(id);
    return json({ ok: true, id });
  } catch {
    return fail("Roleta não encontrada.", 404);
  }
}
