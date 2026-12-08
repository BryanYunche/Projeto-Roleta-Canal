import { fail, json, options } from "@/server/http";
import { listarVideos } from "@/server/videos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

/** Lista os MP4 gravados em output/videos, do mais novo ao mais antigo. */
export async function GET() {
  try {
    return json({ videos: await listarVideos() });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao listar os vídeos.", 500);
  }
}
