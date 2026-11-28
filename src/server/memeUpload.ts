import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";
import { memeInput } from "./schemas";
import { readJson } from "./http";

type ParsedMeme = { ok: true; data: ReturnType<typeof memeInput.parse> } | { ok: false; error: string };

/**
 * Lê o corpo de um POST ou PUT de meme. Aceita JSON ou multipart (com `file` e `audio` opcionais).
 * Sem arquivo novo, vale a URL enviada, então editar só o título ou as tags mantém a mídia.
 * Quando o áudio é um arquivo local sem duração informada, a duração é medida com o FFmpeg.
 */
export async function parseMemeRequest(request: Request): Promise<ParsedMeme> {
  const contentType = request.headers.get("content-type") ?? "";
  let raw: Record<string, unknown>;
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    const audioFile = form.get("audio");
    let arquivo = String(form.get("arquivo_url") ?? "").trim();
    let tipo = String(form.get("tipo_midia") ?? "IMAGE").toUpperCase();
    let audio = String(form.get("audio_url") ?? "").trim();
    if (file instanceof File && file.size > 0) {
      const saved = await saveUpload(file);
      arquivo = saved.url;
      tipo = saved.tipo;
    }
    if (audioFile instanceof File && audioFile.size > 0) audio = (await saveUpload(audioFile)).url;
    const duracaoAudio = form.get("audio_duration_ms");
    raw = {
      titulo: String(form.get("titulo") ?? "").trim(),
      arquivo_url: arquivo,
      tipo_midia: tipo,
      tags: String(form.get("tags") ?? "")
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
      audio_url: audio || null,
      default_duration_ms: Number(form.get("default_duration_ms") ?? 3500),
      audio_duration_ms: audioFile instanceof File && audioFile.size > 0 ? null : duracaoAudio ? Number(duracaoAudio) : null,
    };
  } else {
    raw = (await readJson(request)) as Record<string, unknown>;
  }
  const parsed = memeInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Payload inválido." };
  const data = parsed.data;
  if (!data.audio_url) data.audio_duration_ms = null;
  else if (!data.audio_duration_ms && data.audio_url.startsWith("/")) {
    const seconds = await probeSeconds(path.join(process.cwd(), "public", data.audio_url.replace(/^\//, "")));
    data.audio_duration_ms = seconds == null ? null : Math.round(seconds * 1000);
  }
  return { ok: true, data };
}

async function probeSeconds(file: string) {
  const bin = typeof ffmpegStatic === "string" ? ffmpegStatic : "";
  if (!bin) return null;
  const stderr = await new Promise<string>((resolve) => {
    const child = spawn(bin, ["-i", file, "-f", "null", "-"], { stdio: ["ignore", "ignore", "pipe"] });
    let text = "";
    child.stderr.on("data", (chunk) => { text += String(chunk); });
    child.on("close", () => resolve(text));
    child.on("error", () => resolve(""));
  });
  const match = /Duration:\s(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(stderr);
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

export async function saveUpload(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "meme";
  const name = `${Date.now()}-${safe}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  const ext = path.extname(name).toLowerCase();
  const tipo = ext === ".gif" ? "GIF" : ext === ".mp4" || ext === ".webm" ? "VIDEO" : "IMAGE";
  return { url: `/uploads/${name}`, tipo };
}
