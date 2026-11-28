import { fail, json, options } from "@/server/http";
import { saveUpload } from "@/server/memeUpload";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

const IMAGEM = /\.(png|jpe?g|webp|gif|avif)$/i;
const LIMITE = 25 * 1024 * 1024;

/** Recebe a imagem da revelação de um take (multipart com `file`) e devolve a URL pública. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Envie a imagem no campo `file`.");
  if (!IMAGEM.test(file.name) && !file.type.startsWith("image/")) return fail("A revelação aceita PNG, JPG, WEBP, GIF ou AVIF.");
  if (file.size > LIMITE) return fail("Imagem acima de 25 MB.");
  const saved = await saveUpload(file);
  return json({ url: saved.url, tipo: saved.tipo }, 201);
}
