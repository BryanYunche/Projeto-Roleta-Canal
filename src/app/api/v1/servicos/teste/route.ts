import { fail, json, options, readJson } from "@/server/http";
import { testarConexao, type AlvoTeste } from "@/server/servicos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

const ALVOS = ["roteiro", "voz", "imagem"] as const;

export async function POST(request: Request) {
  const body = await readJson(request).catch(() => null);
  const alvo = body && typeof body === "object" && "alvo" in body ? (body as { alvo?: unknown }).alvo : null;
  if (!ALVOS.includes(alvo as AlvoTeste)) return fail("Escolha roteiro, voz ou imagem.");
  return json(await testarConexao(alvo as AlvoTeste));
}
