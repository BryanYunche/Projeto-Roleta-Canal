import { fail, json, options, readJson } from "@/server/http";
import { lerCurvaChance, salvarCurvaChance } from "@/server/catalog";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET() {
  return json({ curva_chance: await lerCurvaChance() });
}

export async function PUT(request: Request) {
  const body = await readJson(request);
  const valor = typeof body === "object" && body && "curva_chance" in body ? Number((body as { curva_chance?: unknown }).curva_chance) : NaN;
  if (!Number.isFinite(valor)) return fail("Informe a curva de chance entre 0 e 100.");
  return json({ curva_chance: await salvarCurvaChance(valor) });
}
