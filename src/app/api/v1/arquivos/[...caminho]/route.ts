import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { fail, options } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

const RAIZ = path.join(process.cwd(), "public", "uploads");
const TIPOS: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".webm": "audio/webm",
  ".ogg": "audio/ogg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".vrm": "model/gltf-binary",
};

type Ctx = { params: Promise<{ caminho: string[] }> };

/** Entrega um arquivo gravado em public/uploads depois que o servidor já subiu. */
export async function GET(_request: Request, ctx: Ctx) {
  const partes = (await ctx.params).caminho ?? [];
  if (partes.length === 0 || partes.some((parte) => parte === ".." || parte.includes("/") || parte.includes("\\"))) {
    return fail("Arquivo inválido.", 400);
  }
  const full = path.resolve(RAIZ, ...partes);
  if (full !== RAIZ && !full.startsWith(`${RAIZ}${path.sep}`)) return fail("Arquivo inválido.", 400);
  try {
    const info = await stat(full);
    if (!info.isFile()) return fail("Arquivo não encontrado.", 404);
    const stream = createReadStream(full);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: {
        "Content-Type": TIPOS[path.extname(full).toLowerCase()] ?? "application/octet-stream",
        "Content-Length": String(info.size),
        "Cache-Control": "no-cache",
      },
    });
  } catch {
    return fail("Arquivo não encontrado.", 404);
  }
}
