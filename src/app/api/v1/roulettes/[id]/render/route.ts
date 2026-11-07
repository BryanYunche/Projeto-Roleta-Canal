import { spawn } from "node:child_process";
import path from "node:path";
import { fail, json, options, readJson } from "@/server/http";
import { fichaJson, getRoleta, listFaixas, listMemes } from "@/server/catalog";
import { renderInput } from "@/server/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = renderInput.safeParse(await readJson(request).catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Payload inválido.");
  const roleta = await getRoleta(id);
  if (!roleta) return fail("Roleta não encontrada.", 404);
  const [memes, faixas] = await Promise.all([listMemes(), listFaixas()]);
  const seed = parsed.data.seed ?? Math.floor(Math.random() * 1_000_000_000);
  let ficha;
  try {
    ficha = fichaJson(roleta, memes, seed, faixas);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao preparar a roleta.");
  }

  const origin = new URL(request.url).origin;
  const filename = `${slug(roleta.nomeProjeto)}-${seed}.mp4`;
  const arquivo = path.join(process.cwd(), "output", "videos", filename);
  try {
    const { stdout } = await runRenderer([
      "--base", origin,
      "--id", id,
      "--seed", String(seed),
      "--fps", String(parsed.data.fps),
      "--out", arquivo,
    ]);
    const line = stdout.trim().split("\n").filter((row) => row.startsWith("RESULT ")).at(-1);
    const reported = line ? (JSON.parse(line.slice(7)) as { arquivo: string; frames: number; fps: number }) : null;
    return json({
      arquivo: reported?.arquivo ?? arquivo,
      download_url: `/api/v1/videos/${filename}`,
      fps: parsed.data.fps,
      frames: reported?.frames ?? null,
      ficha,
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha na renderização.", 500);
  }
}

function slug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "roleta";
}

function runRenderer(args: string[]) {
  const cli = path.join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs");
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(process.execPath, [cli, "scripts/render-video.ts", ...args], {
      cwd: process.cwd(),
      env: process.env,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += String(chunk); });
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error((stderr || stdout || `Renderização encerrou com código ${code}`).slice(-4000)));
    });
  });
}
