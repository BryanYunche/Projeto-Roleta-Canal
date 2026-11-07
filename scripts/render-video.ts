import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import ffmpegStatic from "ffmpeg-static";
import { timelineWav } from "../src/lib/audio/wav";
import { simular } from "../src/lib/roulette/engine";
import { toMeme, toRoleta, type ApiMeme, type ApiRoleta } from "../src/lib/api";

const args = readArgs(process.argv.slice(2));
const base = args.base ?? "http://localhost:3000";
const id = required(args.id, "--id");
const seed = Number(required(args.seed, "--seed"));
const fps = Number(args.fps ?? "30");
const out = required(args.out, "--out");

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});

async function main() {
const payload = await fetch(`${base}/api/v1/roulettes/${id}`).then(async (response) => {
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<{ roleta: ApiRoleta; memes: ApiMeme[] }>;
});

const roleta = toRoleta(payload.roleta);
const memes = payload.memes.map(toMeme);
const sim = simular(roleta, memes, seed);
const frames = Math.max(1, Math.ceil(sim.duracaoExata * fps - 1e-6));
const videoDuration = frames / fps;
const temp = await mkdtemp(path.join(tmpdir(), "forge-"));

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-timer-throttling"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/render-view/${id}?seed=${seed}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__forge?.ready === true, undefined, { timeout: 30000 });
  for (let frame = 0; frame < frames; frame++) {
    const time = Math.min(sim.duracaoExata, frame / fps);
    await page.evaluate((value) => window.__forge?.renderFrame(value), time);
    const file = path.join(temp, `f${String(frame).padStart(5, "0")}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 78 });
    if (frame % 24 === 0) console.error(`frame ${frame + 1}/${frames}`);
  }
} finally {
  await browser.close();
}

const wav = path.join(temp, "ticks.wav");
await writeFile(wav, timelineWav(sim.ticks, videoDuration));
await mkdir(path.dirname(out), { recursive: true });
await runFfmpeg([
  "-y",
  "-framerate", String(fps),
  "-i", path.join(temp, "f%05d.jpg"),
  "-i", wav,
  "-t", videoDuration.toFixed(3),
  "-c:v", "libx264",
  "-pix_fmt", "yuv420p",
  "-r", String(fps),
  "-c:a", "aac",
  "-b:a", "160k",
  "-movflags", "+faststart",
  out,
]);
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
