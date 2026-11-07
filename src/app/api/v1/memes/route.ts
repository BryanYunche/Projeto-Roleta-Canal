import { fail, json, options, readJson } from "@/server/http";
import { createMeme, deleteMeme, listMemes, memeJson, tagCounts } from "@/server/catalog";
import { memeInput } from "@/server/schemas";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET(request: Request) {
  const tag = new URL(request.url).searchParams.get("tag")?.trim().toLowerCase() || undefined;
  const [memes, contagem] = await Promise.all([listMemes(tag), tagCounts()]);
  return json({ memes: memes.map(memeJson), contagem_por_tag: contagem });
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const titulo = String(form.get("titulo") ?? "").trim();
      const tags = String(form.get("tags") ?? "")
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);
      let arquivo = String(form.get("arquivo_url") ?? "").trim();
      let tipo = String(form.get("tipo_midia") ?? "IMAGE").toUpperCase();
      let audio = String(form.get("audio_url") ?? "").trim();
      const audioFile = form.get("audio");
      if (file instanceof File && file.size > 0) {
        const saved = await saveUpload(file);
        arquivo = saved.url;
        tipo = saved.tipo;
      }
      let audioDuration: number | null = null;
      if (audioFile instanceof File && audioFile.size > 0) {
        const saved = await saveUpload(audioFile);
        audio = saved.url;
        const seconds = await probeSeconds(path.join(process.cwd(), "public", saved.url.replace(/^\//, "")));
        audioDuration = seconds == null ? null : Math.round(seconds * 1000);
      }
      const parsed = memeInput.safeParse({
        titulo,
        arquivo_url: arquivo,
        tipo_midia: tipo,
        tags,
        audio_url: audio || null,
        default_duration_ms: Number(form.get("default_duration_ms") ?? 3500),
        audio_duration_ms: audioDuration,
      });
      if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
      const meme = await createMeme(parsed.data);
      return json({ meme: memeJson(meme) }, 201);
    }
    const parsed = memeInput.safeParse(await readJson(request));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
    const meme = await createMeme(parsed.data);
    return json({ meme: memeJson(meme) }, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao criar meme.", 500);
  }
}

export async function DELETE(request: Request) {
  const id = await targetId(request);
  if (!id) return fail("Informe o id do meme.");
  try {
    await deleteMeme(id);
    return json({ ok: true, id });
  } catch {
    return fail("Meme não encontrado.", 404);
  }
}

async function targetId(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("id");
  if (query) return query;
  try {
    const body = (await readJson(request)) as { id?: string };
    return body.id ?? null;
  } catch {
    return null;
  }
}

async function probeSeconds(file: string) {
  const bin = typeof ffmpegStatic === "string" ? ffmpegStatic : "";
  if (!bin) return null;
  const stderr = await new Promise<string>((resolve) => {
    const child = spawn(bin, ["-i", file, "-f", "null", "-"], { stdio: ["ignore", "ignore", "pipe"] });
    let text = "";
    child.stderr.on("data", (chunk) => { text += String(chunk); });
    child.on("close", () => resolve(text));
  });
  const match = /Duration:\s(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(stderr);
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

async function saveUpload(file: File) {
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
