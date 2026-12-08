import { spawn } from "node:child_process";
import path from "node:path";
import { fail, json, options, readJson } from "@/server/http";
import { fichaJson, getRoleta, listFaixas, opcoesDoTake } from "@/server/catalog";
import { renderInput } from "@/server/schemas";
import { getTake } from "@/server/narradores";
import { codificarPares } from "@/lib/roulette/take";
import type { OpcoesTake } from "@/lib/roulette/types";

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
  const faixas = await listFaixas();
  const take = parsed.data.take_id ? await getTake(parsed.data.take_id) : null;
  if (parsed.data.take_id && (!take || take.roletaId !== id)) return fail("Take não encontrado para esta roleta.", 404);
  const seed = take?.seed ?? parsed.data.seed ?? Math.floor(Math.random() * 1_000_000_000);
  const opcoes = take ? take.opcoes : opcoesDoTake(parsed.data);
  const extras = take ? ["--take", take.id] : argsDoTake(opcoes);
  let ficha;
  try {
    ficha = fichaJson(roleta, seed, faixas, opcoes);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao preparar a roleta.");
  }

  const origin = (process.env["ROULETTE_INTERNAL_URL"] || new URL(request.url).origin).replace(/\/$/, "");
  const filename = `${slug(roleta.nomeProjeto)}-${seed}${extras.length ? `-${Date.now().toString(36)}` : ""}.mp4`;
  const arquivo = path.join(process.cwd(), "output", "videos", filename);
  const payload = {
    arquivo,
    download_url: `/api/v1/videos/${filename}`,
    fps: parsed.data.fps,
    ficha,
  };
  const stream = (request.headers.get("accept") ?? "").includes("application/x-ndjson");
  if (!stream) {
    try {
      const reported = await runRenderer(origin, id, seed, parsed.data.fps, arquivo, extras);
      return json({ ...payload, arquivo: reported?.arquivo ?? arquivo, frames: reported?.frames ?? null });
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Falha na renderização.", 500);
    }
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      const send = (event: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      send({ progress: 0.08, label: "Abrindo o quadro 9:16" });
      runRenderer(origin, id, seed, parsed.data.fps, arquivo, extras, (frame, total) => {
        send({ progress: Math.min(0.96, 0.08 + (frame / total) * 0.88), label: `Quadro ${frame} de ${total}`, frame, total });
      }).then((reported) => {
        send({ ...payload, arquivo: reported?.arquivo ?? arquivo, frames: reported?.frames ?? null, progress: 1, label: "Vídeo pronto" });
        controller.close();
      }).catch((error: unknown) => {
        send({ error: error instanceof Error ? error.message : "Falha na renderização." });
        controller.close();
      });
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" } });
}

function slug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "roleta";
}

/** Repassa as escolhas do take ao script de render, que monta a mesma query do render-view. */
function argsDoTake(opcoes: OpcoesTake) {
  const args: string[] = [];
  const forcar = codificarPares(opcoes.forcados);
  if (forcar) args.push("--forcar", forcar);
  if (opcoes.imagemFinalUrl) args.push("--final", opcoes.imagemFinalUrl);
  return args;
}

function runRenderer(origin: string, id: string, seed: number, fps: number, arquivo: string, extras: string[], onFrame?: (frame: number, total: number) => void) {
  const cli = path.join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs");
  const args = ["--base", origin, "--id", id, "--seed", String(seed), "--fps", String(fps), "--out", arquivo, ...extras];
  return new Promise<{ arquivo: string; frames: number; fps: number } | null>((resolve, reject) => {
    const env = { ...process.env };
    const child = spawn(process.execPath, [cli, "scripts/render-video.ts", ...args], {
      cwd: process.cwd(),
      env,
    });
    let stdout = "";
    let stderr = "";
    let pending = "";
    child.stdout.on("data", (chunk) => { stdout += String(chunk); });
    child.stderr.on("data", (chunk) => {
      const text = String(chunk);
      stderr += text;
      pending = (pending + text).slice(-400);
      const matches = [...pending.matchAll(/frame (\d+)\/(\d+)/g)];
      const last = matches.at(-1);
      if (last) onFrame?.(Number(last[1]), Number(last[2]));
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error((stderr || stdout || `Renderização encerrou com código ${code}`).slice(-4000)));
        return;
      }
      const line = stdout.trim().split("\n").filter((row) => row.startsWith("RESULT ")).at(-1);
      resolve(line ? JSON.parse(line.slice(7)) as { arquivo: string; frames: number; fps: number } : null);
    });
  });
}
