import { fail, json, options } from "@/server/http";
import { apagarMidia, listarMidias } from "@/server/midias";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

export async function GET() {
  try {
    const midias = await listarMidias();
    const bytes = midias.reduce((soma, midia) => soma + midia.bytes, 0);
    return json({
      total: midias.length,
      bytes,
      videos: midias.filter((midia) => midia.tipo === "video").length,
      audios: midias.filter((midia) => midia.tipo === "audio").length,
      midias,
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao listar as mídias.", 500);
  }
}

export async function DELETE(request: Request) {
  const caminho = new URL(request.url).searchParams.get("caminho")?.trim() ?? "";
  if (!caminho) return fail("Informe o caminho da mídia.");
  try {
    return json(await apagarMidia(caminho));
  } catch {
    return fail("Mídia não encontrada.", 404);
  }
}
