import { json, options } from "@/server/http";
import { listTakes } from "@/server/narradores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

/** Lista os takes salvos. Com roleta_id, só os daquela roleta. */
export async function GET(request: Request) {
  const roletaId = new URL(request.url).searchParams.get("roleta_id")?.trim() || undefined;
  const takes = await listTakes(roletaId);
  return json({
    total: takes.length,
    takes: takes.map((take) => ({
      id: take.id,
      roleta_id: take.roletaId,
      seed: take.seed,
      tem_narracao: Boolean(take.narracao),
      falas: take.narracao?.falas.length ?? 0,
      audios: take.narracao?.falas.filter((fala) => fala.audioUrl).length ?? 0,
    })),
  });
}
