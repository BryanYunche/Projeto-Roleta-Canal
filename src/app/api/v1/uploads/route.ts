import { spawn } from "node:child_process";
import { unlink } from "node:fs/promises";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";
import { fail, json, options } from "@/server/http";
import { saveUpload } from "@/server/upload";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

const IMAGEM = /\.(png|jpe?g|webp|gif|avif)$/i;
const AUDIO = /\.(wav|mp3|m4a|ogg|oga|webm|flac|aac|opus)$/i;
const LIMITE = 25 * 1024 * 1024;
const LIMITE_VRM = 60 * 1024 * 1024;

/**
 * Recebe a imagem da revelação ou do avatar (multipart com `file`) e devolve a URL pública.
 * Com `tipo=vrm`, recebe o modelo do avatar 3D (até 60 MB).
 * Com `tipo=audio` (voz de referência do narrador), converte para WAV mono 24 kHz, que o servidor de voz lê direto.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Envie o arquivo no campo `file`.");
  if (form?.get("tipo") === "vrm") {
    if (!/\.vrm$/i.test(file.name)) return fail("O avatar 3D precisa ser um arquivo .vrm.");
    if (file.size > LIMITE_VRM) return fail("Modelo acima de 60 MB.");
    // Um VRM é um GLB: começa com a assinatura "glTF".
    if (Buffer.from(await file.slice(0, 4).arrayBuffer()).toString("latin1") !== "glTF") return fail("Esse arquivo não é um modelo VRM válido.");
    const saved = await saveUpload(file);
    return json({ url: saved.url, tipo: "VRM" }, 201);
  }
  if (file.size > LIMITE) return fail("Arquivo acima de 25 MB.");
  if (form?.get("tipo") === "audio") {
    if (!AUDIO.test(file.name) && !file.type.startsWith("audio/")) return fail("A voz aceita WAV, MP3, M4A, OGG, WEBM ou FLAC.");
    const saved = await saveUpload(file);
    const origem = path.join(process.cwd(), "public", saved.url.replace(/^\//, ""));
    const destino = origem.replace(/\.[^.]+$/, "") + "-voz.wav";
    try {
      await converter(origem, destino);
    } catch (error) {
      return fail(`Não deu para ler esse áudio: ${error instanceof Error ? error.message.slice(-200) : ""}`);
    } finally {
      if (origem !== destino) await unlink(origem).catch(() => undefined);
    }
    return json({ url: `/uploads/${path.basename(destino)}`, tipo: "AUDIO" }, 201);
  }
  if (!IMAGEM.test(file.name) && !file.type.startsWith("image/")) return fail("Envie uma imagem PNG, JPG, WEBP, GIF ou AVIF.");
  const saved = await saveUpload(file);
  return json({ url: saved.url, tipo: saved.tipo }, 201);
}

function converter(origem: string, destino: string) {
  const bin = typeof ffmpegStatic === "string" ? ffmpegStatic : "";
  return new Promise<void>((resolve, reject) => {
    const child = spawn(bin, ["-y", "-hide_banner", "-loglevel", "error", "-i", origem, "-ac", "1", "-ar", "24000", "-af", "loudnorm=I=-18:TP=-2", destino], { stdio: ["ignore", "ignore", "pipe"] });
    let erro = "";
    child.stderr.on("data", (chunk) => { erro += String(chunk); });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(erro))));
  });
}
