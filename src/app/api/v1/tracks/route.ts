import { fail, json, options, readJson } from "@/server/http";
import { createFaixa, deleteFaixa, faixaJson, listFaixas } from "@/server/catalog";
import { trackInput } from "@/server/schemas";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET() {
  const faixas = await listFaixas();
  return json({ faixas: faixas.map(faixaJson) });
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      let arquivo = String(form.get("arquivo_url") ?? "").trim();
      let duracao = Number(form.get("duracao_segundos") ?? 0);
      if (file instanceof File && file.size > 0) {
        const saved = await saveUpload(file);
        arquivo = saved;
        duracao = (await probeSeconds(path.join(process.cwd(), "public", saved.replace(/^\//, "")))) ?? duracao;
      }
      const parsed = trackInput.safeParse({
        nome: String(form.get("nome") ?? ""),
        arquivo_url: arquivo,
        duracao_segundos: duracao,
        nativa: String(form.get("nativa") ?? "") === "true",
      });
      if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
      const faixa = await createFaixa(parsed.data);
      return json({ faixa: faixaJson(faixa) }, 201);
    }
    const parsed = trackInput.safeParse(await readJson(request));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
    const faixa = await createFaixa(parsed.data);
    return json({ faixa: faixaJson(faixa) }, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao cadastrar a faixa.", 500);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return fail("Informe o id da faixa.");
  try {
    await deleteFaixa(id);
    return json({ ok: true, id });
  } catch {
    return fail("Faixa não encontrada.", 404);
  }
}

async function saveUpload(file: File) {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "faixa.wav";
  const name = `${Date.now()}-${safe}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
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
