import { COOKIE_ACESSO, senhaDeAcesso, segredoIgual, tokenDeAcesso, usuarioDeAcesso } from "@/server/acesso";
import { fail, json, options, readJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

/** Entra com usuário e senha, ou com a chave antiga, e grava o cookie do navegador. */
export async function POST(request: Request) {
  const token = tokenDeAcesso();
  const usuario = usuarioDeAcesso();
  const senha = senhaDeAcesso();
  if (!token && !usuario) return json({ ok: true, exigida: false });
  const body = (await readJson(request).catch(() => ({}))) as { usuario?: string; senha?: string; chave?: string };
  const porLogin = Boolean(usuario && senha && segredoIgual(String(body.usuario ?? ""), usuario) && segredoIgual(String(body.senha ?? ""), senha));
  const porChave = Boolean(token && segredoIgual(String(body.chave ?? ""), token));
  if (!porLogin && !porChave) return fail("Usuário ou senha recusados.", 401);
  if (!token) return fail("Falta ROULETTE_API_TOKEN no servidor.", 500);
  const response = json({ ok: true, exigida: true });
  response.cookies.set(COOKIE_ACESSO, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return response;
}
