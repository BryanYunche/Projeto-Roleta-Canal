import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { fail, json, options } from "@/server/http";
import { apagarVideo, nomeDeVideo, PASTA_VIDEOS } from "@/server/videos";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ filename: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const { filename } = await ctx.params;
  if (!nomeDeVideo(filename)) return fail("Arquivo inválido.");
  const inline = new URL(request.url).searchParams.get("inline") === "1";
  const full = path.join(PASTA_VIDEOS, filename);
  try {
    const info = await stat(full);
    const stream = createReadStream(full);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(info.size),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      },
    });
  } catch {
    return fail("Vídeo não encontrado.", 404);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { filename } = await ctx.params;
  if (!nomeDeVideo(filename)) return fail("Arquivo inválido.");
  try {
    await apagarVideo(filename);
    return json({ ok: true });
  } catch {
    return fail("Vídeo não encontrado.", 404);
  }
}
