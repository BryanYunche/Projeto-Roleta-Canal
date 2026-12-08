import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import ffmpegStatic from "ffmpeg-static";
import { timelineWav } from "../src/lib/audio/wav";
import { simular } from "../src/lib/roulette/engine";
import { opcoesDoTakeApi, toFaixa, toRoleta, type ApiFaixa, type ApiRoleta, type ApiTake } from "../src/lib/api";
import { opcoesDaQuery, queryDoTake } from "../src/lib/roulette/take";

const args = readArgs(process.argv.slice(2));
const base = args.base ?? "http://localhost:3000";
const token = process.env.ROULETTE_API_TOKEN?.trim() ?? "";

function cabecalhos() {
  return token ? { Authorization: `Bearer ${token}` } : undefined;
}
const id = required(args.id, "--id");
let seed = Number(args.seed ?? "1");
const fps = Number(args.fps ?? "30");
const out = required(args.out, "--out");
// Mesmo formato da query do render-view: --forcar cat:item,... --final /uploads/x.png
// ou --take <id>, que traz seed, escolhas e narração do banco.
let opcoes = opcoesDaQuery((chave) => args[chave]);

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});

async function main() {
const payload = await fetch(`${base}/api/v1/roulettes/${id}`, { headers: cabecalhos() }).then(async (response) => {
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<{ roleta: ApiRoleta; faixas?: ApiFaixa[]; curva_chance?: number }>;
});

if (args.take) {
  const data = await fetch(`${base}/api/v1/takes/${args.take}`, { headers: cabecalhos() }).then(async (response) => {
    if (!response.ok) throw new Error(await response.text());
    return response.json() as Promise<{ take: ApiTake }>;
  });
  seed = data.take.seed;
  opcoes = opcoesDoTakeApi(data.take);
}
if (!Number.isFinite(seed)) throw new Error("Informe --seed ou --take");
const roleta = toRoleta(payload.roleta, payload.curva_chance ?? 50);
const faixas = (payload.faixas ?? []).map(toFaixa);
const sim = simular(roleta, seed, faixas, opcoes);
const frames = Math.max(1, Math.ceil(sim.duracaoExata * fps - 1e-6));
const videoDuration = frames / fps;
const temp = await mkdtemp(path.join(tmpdir(), "forge-"));

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-timer-throttling", "--enable-unsafe-swiftshader", "--disable-gpu-compositing", "--disable-accelerated-2d-canvas"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  if (token) await page.context().addCookies([{ name: "roleta_acesso", value: token, url: base }]);
  await page.goto(`${base}/render-view/${id}?${args.take ? `take=${encodeURIComponent(args.take)}` : queryDoTake(seed, opcoes)}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__forge?.ready === true, undefined, { timeout: 90000 });
  for (let frame = 0; frame < frames; frame++) {
    const time = Math.min(sim.duracaoExata, frame / fps);
    await page.evaluate((value) => window.__forge?.renderFrame(value), time);
    const file = path.join(temp, `f${String(frame).padStart(5, "0")}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 95 });
    if (frame % 24 === 0) console.error(`frame ${frame + 1}/${frames}`);
  }
} finally {
  await browser.close();
}

const wav = path.join(temp, "ticks.wav");
const selections = sim.phases.flatMap((phase) => (phase.kind === "spin" || phase.kind === "revelacao" ? [phase.kind === "spin" ? phase.t1 : phase.t0] : []));
await writeFile(wav, timelineWav(sim.ticks, videoDuration, roleta.estiloTick, roleta.volumeTick, selections, roleta.estiloSelecao, roleta.volumeSelecao));
await mkdir(path.dirname(out), { recursive: true });
await runFfmpeg(muxArgs({
  frames: path.join(temp, "f%05d.jpg"),
  ticks: wav,
  out,
  fps,
  duration: videoDuration,
  bgm: sim.faixa ? publicFile(sim.faixa.arquivoUrl) : null,
  volume: roleta.volumeMusica,
  fadeIn: roleta.fadeInSegundos,
  fadeOut: roleta.fadeOutSegundos,
  falas: sim.falas.flatMap((cue) => {
    const file = cue.fala.audioUrl ? publicFile(cue.fala.audioUrl) : null;
    return file ? [{ file, start: cue.t0 }] : [];
  }),
}));
await rm(temp, { recursive: true, force: true });
console.log(`RESULT ${JSON.stringify({ arquivo: path.resolve(out), frames, fps, duracao: videoDuration })}`);
}

function required(value: string | undefined, flag: string) {
  if (!value) throw new Error(`Informe ${flag}`);
  return value;
}

function readArgs(list: string[]) {
  const out: Record<string, string> = {};
  for (let i = 0; i < list.length; i += 2) out[list[i].replace(/^--/, "")] = list[i + 1];
  return out;
}

function publicFile(url: string) {
  if (!url.startsWith("/")) return null;
  const file = path.join(process.cwd(), "public", url.replace(/^\//, ""));
  return existsSync(file) ? file : null;
}

function muxArgs(input: {
  frames: string;
  ticks: string;
  out: string;
  fps: number;
  duration: number;
  bgm: string | null;
  volume: number;
  fadeIn: number;
  fadeOut: number;
  falas: { file: string; start: number }[];
}) {
  const args = ["-y", "-framerate", String(input.fps), "-i", input.frames, "-i", input.ticks];
  const chains: string[] = [];
  if (input.bgm) {
    args.push("-stream_loop", "-1", "-i", input.bgm);
    const fadeOut = Math.min(input.fadeOut, input.duration);
    const fadeStart = Math.max(0, input.duration - fadeOut);
    chains.push(`[2:a]volume=${input.volume},afade=t=in:st=0:d=${Math.max(0.01, input.fadeIn)},afade=t=out:st=${fadeStart.toFixed(3)}:d=${Math.max(0.01, fadeOut)},atrim=0:${input.duration.toFixed(3)},asetpts=PTS-STARTPTS[bgm]`);
  }
  // Voz do narrador: cada fala no seu instante, somadas numa trilha só.
  input.falas.forEach((fala, index) => {
    args.push("-i", fala.file);
    const inputIndex = 2 + (input.bgm ? 1 : 0) + index;
    const delay = Math.round(fala.start * 1000);
    chains.push(`[${inputIndex}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${delay}|${delay},apad,atrim=0:${input.duration.toFixed(3)}[f${index}]`);
  });
  const temVoz = input.falas.length > 0;
  if (temVoz) {
    const fontes = input.falas.map((_, index) => `[f${index}]`).join("");
    chains.push(input.falas.length === 1 ? `${fontes}anull[vozbruta]` : `${fontes}amix=inputs=${input.falas.length}:duration=first:normalize=0[vozbruta]`);
    if (input.bgm) {
      // A música abaixa sozinha enquanto o narrador fala (ducking).
      chains.push("[vozbruta]asplit=2[voz][vozsc]");
      chains.push("[bgm][vozsc]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=450:makeup=1[bgmduck]");
    } else {
      chains.push("[vozbruta]anull[voz]");
    }
  }
  const graph = chains.length === 0
    ? "[1:a]anull[a]"
    : `${chains.join(";")};${namedMix(input.bgm != null, temVoz)}`;
  args.push(
    "-filter_complex", graph,
    "-map", "0:v",
    "-map", "[a]",
    "-t", input.duration.toFixed(3),
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "16",
    "-pix_fmt", "yuv420p",
    "-r", String(input.fps),
    "-c:a", "aac",
    "-b:a", "160k",
    "-movflags", "+faststart",
    input.out,
  );
  return args;
}

function namedMix(hasBgm: boolean, temVoz: boolean) {
  const sources = ["[1:a]"];
  if (hasBgm) sources.push(temVoz ? "[bgmduck]" : "[bgm]");
  if (temVoz) sources.push("[voz]");
  return `${sources.join("")}amix=inputs=${sources.length}:duration=first:normalize=0:dropout_transition=0[a]`;
}

function runFfmpeg(args: string[]) {
  const bin = typeof ffmpegStatic === "string" ? ffmpegStatic : "";
  if (!bin) throw new Error("O binário do FFmpeg não está disponível.");
  return new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-2000) || `ffmpeg saiu com código ${code}`));
    });
  });
}
