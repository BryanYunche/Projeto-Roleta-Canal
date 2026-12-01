import { fail, json, options, readJson } from "@/server/http";
import { createNarrador, listNarradores, narradorJson } from "@/server/narradores";
import { narradorInput } from "@/server/schemas";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET() {
  const narradores = await listNarradores();
  return json({ narradores: narradores.map(narradorJson) });
}

export async function POST(request: Request) {
  const parsed = narradorInput.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  return json({ narrador: narradorJson(await createNarrador(parsed.data)) }, 201);
}
