import { tokenDeAcesso } from "@/server/acesso";
import { options } from "@/server/http";
import { responderMcp, tools } from "@/server/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 3600;
export function OPTIONS() { return options(); }

/**
 * MCP por HTTP, para o Cursor ou o Claude apontarem para a VPS.
 * POST com JSON-RPC. A chave, se existir, vai no header Authorization: Bearer.
 */
export async function POST(request: Request) {
  const message = (await request.json().catch(() => null)) as { id?: number | string; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } } | null;
  if (!message?.method) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Pedido inválido." } }, { status: 400 });
  if (message.id === undefined) return new Response(null, { status: 202 });
  const origem = new URL(request.url).origin;
  const token = tokenDeAcesso();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const result = await responderMcp(message, {
      interna: (process.env["ROULETTE_INTERNAL_URL"] || origem).replace(/\/$/, ""),
      publica: origem,
      headers,
    });
    return Response.json({ jsonrpc: "2.0", id: message.id, result });
  } catch (error) {
    return Response.json({ jsonrpc: "2.0", id: message.id, error: { code: -32000, message: error instanceof Error ? error.message : "erro" } });
  }
}

export function GET() {
  return Response.json({
    nome: "rouletteforge",
    mcp: "/api/mcp",
    ferramentas: tools.map((ferramenta) => ferramenta.name),
    uso: "No Cursor, cadastre a URL desta rota e, se a VPS tiver ROULETTE_API_TOKEN, o header Authorization: Bearer.",
  });
}
