import { COOKIE_ACESSO, segredoIgual, tokenDeAcesso } from "@/server/acesso";
import { fail, json, options, readJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

/** Grava a chave da VPS num cookie para o navegador chamar a API. */
export async function POST(request: Request) {
  const token = tokenDeAcesso();
  if (!token) return json({ ok: true, exigida: false });
  const body = (await readJson(request).catch(() => ({}))) as { chave?: string };
  if (!segredoIgual(String(body.chave ?? ""), token)) return fail("Chave recusada.", 401);
  const response = json({ ok: true, exigida: true });
  response.cookies.set(COOKIE_ACESSO, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return response;
}
