import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";
import type { MarcaBoca } from "@/lib/avatar/boca";
import type { AmostraVoz, Emocao, FalaNarracao, NarradorModel } from "@/lib/roulette/types";
import { VOZ_GEMINI_PADRAO } from "@/lib/presets/vozesGemini";
import { VOZ_KOKORO_PADRAO } from "@/lib/presets/vozesKokoro";
import { lerInterruptores } from "@/server/ajustes";
import { ATUACAO_GEMINI, MODELO_GEMINI, falarGemini } from "@/server/narrador/gemini";
import { PERFIS_VOZ, filtroDeTom } from "@/server/narrador/perfis";

/** Servidor de voz (scripts/voz). Pode ser local (Docker, CPU) ou um GPU remoto. */
export const VOZ_URL = process.env.VOZ_URL || "http://127.0.0.1:8765";
/** Voz com emoção (scripts/voz-emocao, Chatterbox pt-BR). */
export const VOZ_EMOCAO_URL = process.env.VOZ_EMOCAO_URL || "http://127.0.0.1:8766";
/** Voz pronta em português (scripts/voz-kokoro, Kokoro-82M). */
export const VOZ_KOKORO_URL = process.env.VOZ_KOKORO_URL || "http://127.0.0.1:8767";
const PASSO_ENVELOPE_MS = 50;

export class VozIndisponivel extends Error {}

function bin() {
  const value = typeof ffmpegStatic === "string" ? ffmpegStatic : "";
  if (!value) throw new Error("O binário do FFmpeg não está disponível.");
  return value;
}

function ffmpeg(args: string[], entrada?: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    const child = spawn(bin(), args, { stdio: ["pipe", "pipe", "pipe"] });
    const saida: Buffer[] = [];
    let erro = "";
    child.stdout.on("data", (chunk: Buffer) => saida.push(chunk));
    child.stderr.on("data", (chunk) => { erro += String(chunk); });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(Buffer.concat(saida)) : reject(new Error(erro.slice(-1500)))));
    if (entrada) child.stdin.end(entrada);
    else child.stdin.end();
  });
}

function arquivoPublico(url: string) {
  return path.join(process.cwd(), "public", url.replace(/^\//, ""));
}

export async function vozDisponivel() {
  try {
    const response = await fetch(`${VOZ_URL}/saude`, { signal: AbortSignal.timeout(3000) });
    return response.ok ? ((await response.json()) as { ok: boolean; modelo: string; dispositivo: string }) : null;
  } catch {
    return null;
  }
}

export async function vozEmocaoDisponivel() {
  try {
    return (await fetch(`${VOZ_EMOCAO_URL}/saude`, { signal: AbortSignal.timeout(3000) })).ok;
  } catch {
    return false;
  }
}

export async function kokoroDisponivel() {
  try {
    const response = await fetch(`${VOZ_KOKORO_URL}/saude`, { signal: AbortSignal.timeout(3000) });
    return response.ok ? ((await response.json()) as { ok: boolean; modelo: string; dispositivo: string; vozes?: string[] }) : null;
  } catch {
    return null;
  }
}

/** Volume a cada 50 ms (0 a 1, normalizado pelo pico) a partir de PCM 16 bits mono. */
export function envelopeDePcm(pcm: Buffer, taxa: number) {
  const amostrasPorPasso = Math.max(1, Math.round((taxa * PASSO_ENVELOPE_MS) / 1000));
  const total = Math.floor(pcm.length / 2);
  const valores: number[] = [];
  for (let inicio = 0; inicio < total; inicio += amostrasPorPasso) {
    let soma = 0;
    const fim = Math.min(total, inicio + amostrasPorPasso);
    for (let i = inicio; i < fim; i++) {
      const amostra = pcm.readInt16LE(i * 2) / 32768;
      soma += amostra * amostra;
    }
    valores.push(Math.sqrt(soma / Math.max(1, fim - inicio)));
  }
  const pico = Math.max(...valores, 1e-6);
  return valores.map((valor) => Math.round(Math.min(1, valor / pico) * 100) / 100);
}

/** Voz usada quando o narrador não tem gravação (Piper, no mesmo servidor de voz). */
const VOZ_PADRAO = "padrao:pt_BR-cadu-medium";

type VozNarrador = Pick<NarradorModel, "vozRefUrl" | "vozRefTexto" | "motorVoz" | "vozGemini" | "vozKokoro" | "vozes">;

/** Amostra de voz da emoção: a gravada para ela, senão a neutra, senão a gravação principal. */
export function amostraDaEmocao(emocao: Emocao, narrador: VozNarrador): AmostraVoz | null {
  const amostra = narrador.vozes?.[emocao] ?? narrador.vozes?.neutro;
  if (amostra) return amostra;
  return narrador.vozRefUrl ? { url: narrador.vozRefUrl, texto: narrador.vozRefTexto ?? "" } : null;
}

/** Chave do cache: a mesma fala com a mesma voz (e, no motor com emoção, a mesma emoção) não é gerada de novo. */
export function chaveDaFala(texto: string, emocao: Emocao, narrador: VozNarrador) {
  const voz =
    narrador.motorVoz === "kokoro"
      ? `kokoro-fluido-v1\n${narrador.vozKokoro ?? VOZ_KOKORO_PADRAO}`
      : narrador.motorVoz === "emocao"
        ? `emocao\n${amostraDaEmocao(emocao, narrador)?.url ?? "embutida"}\n${JSON.stringify(PERFIS_VOZ[emocao])}`
        : narrador.motorVoz === "gemini"
          ? `gemini\n${MODELO_GEMINI}\n${narrador.vozGemini ?? VOZ_GEMINI_PADRAO}\n${JSON.stringify(ATUACAO_GEMINI[emocao])}`
          : narrador.vozRefUrl
            ? `${narrador.vozRefUrl}\n${narrador.vozRefTexto}`
            : VOZ_PADRAO;
  return createHash("sha1").update(`${voz}\n${texto.trim()}`).digest("hex").slice(0, 20);
}

/** Onde fica o áudio desta fala com a voz atual do narrador. Muda quando o texto, a emoção ou a voz mudam. */
export function urlDaFala(texto: string, emocao: Emocao, narrador: VozNarrador) {
  return `/uploads/narracao/${chaveDaFala(texto, emocao, narrador)}.mp3`;
}

async function pedirVoz(base: string, corpo: object, comando: string) {
  let response: Response;
  try {
    response = await fetch(`${base}/falar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(20 * 60 * 1000),
    });
  } catch {
    throw new VozIndisponivel(`O servidor de voz não respondeu em ${base}. Suba com \`${comando}\`.`);
  }
  if (!response.ok) {
    const erro = (await response.json().catch(() => ({}))) as { erro?: string };
    throw new Error(erro.erro || `Servidor de voz respondeu ${response.status}.`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** Formas de boca do áudio (Rhubarb). Sem o servidor, a boca do avatar abre pelo volume. */
async function bocaDoAudio(mp3: Buffer): Promise<MarcaBoca[] | null> {
  try {
    const response = await fetch(`${VOZ_URL}/boca`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio_b64: mp3.toString("base64") }),
      signal: AbortSignal.timeout(5 * 60 * 1000),
    });
    return response.ok ? ((await response.json()) as { boca: MarcaBoca[] }).boca : null;
  } catch {
    return null;
  }
}

/**
 * Gera (ou reaproveita do cache) o áudio de uma fala com a voz do narrador,
 * ou com a voz padrão se ele não tiver gravação.
 * Devolve a URL do MP3 normalizado, a duração, o envelope de volume e a boca do avatar.
 */
export async function falar(texto: string, emocao: Emocao, narrador: NarradorModel): Promise<Pick<FalaNarracao, "audioUrl" | "duracaoMs" | "envelope" | "boca">> {
  const comEmocao = narrador.motorVoz === "emocao";
  const kokoro = narrador.motorVoz === "kokoro";
  // Gemini ligado cobre o motor Gemini e também o “sem emoção” sem gravação própria.
  // Kokoro é local e não cai na nuvem.
  const nuvem = (await lerInterruptores()).vozNuvem;
  const geminiLigado = nuvem && !comEmocao && !kokoro && (narrador.motorVoz === "gemini" || !narrador.vozRefUrl);
  const efetivo = geminiLigado ? { ...narrador, motorVoz: "gemini" as const } : narrador.motorVoz === "gemini" ? { ...narrador, motorVoz: "auto" as const } : narrador;
  if (!kokoro && efetivo.motorVoz !== "gemini" && !comEmocao && efetivo.vozRefUrl && !efetivo.vozRefTexto) throw new Error("Falta a transcrição do áudio de referência do narrador.");
  const dir = path.join(process.cwd(), "public", "uploads", "narracao");
  await mkdir(dir, { recursive: true });
  const chave = chaveDaFala(texto, emocao, efetivo);
  const mp3 = path.join(dir, `${chave}.mp3`);
  const meta = path.join(dir, `${chave}.json`);
  const url = urlDaFala(texto, emocao, efetivo);
  if (existsSync(mp3) && existsSync(meta)) {
    const salvo = JSON.parse(await readFile(meta, "utf8")) as { duracaoMs: number; envelope: number[]; boca?: MarcaBoca[] | null };
    if (salvo.boca) return { audioUrl: url, ...salvo };
    // Áudio de antes do avatar 3D: só falta a boca.
    const boca = await bocaDoAudio(await readFile(mp3));
    if (boca) await writeFile(meta, JSON.stringify({ ...salvo, boca }));
    return { audioUrl: url, ...salvo, boca };
  }

  let wav: Buffer;
  let tom = "";
  if (kokoro) {
    wav = await pedirVoz(VOZ_KOKORO_URL, { texto, voz: narrador.vozKokoro ?? VOZ_KOKORO_PADRAO }, "npm run voz:kokoro");
  } else if (geminiLigado) {
    wav = await falarGemini(texto, emocao, narrador.vozGemini ?? VOZ_GEMINI_PADRAO);
  } else if (comEmocao) {
    const amostra = amostraDaEmocao(emocao, narrador);
    const perfil = PERFIS_VOZ[emocao];
    wav = await pedirVoz(
      VOZ_EMOCAO_URL,
      { texto, ref_audio_b64: amostra ? (await readFile(arquivoPublico(amostra.url))).toString("base64") : "", exaggeration: perfil.exaggeration, cfg_weight: perfil.cfg_weight },
      "npm run voz:emocao",
    );
    tom = filtroDeTom(perfil, 24000);
  } else {
    const ref = narrador.vozRefUrl ? await readFile(arquivoPublico(narrador.vozRefUrl)) : null;
    wav = await pedirVoz(VOZ_URL, ref ? { texto, ref_audio_b64: ref.toString("base64"), ref_texto: narrador.vozRefTexto, idioma: "Portuguese" } : { texto }, "npm run voz");
  }

  // MP3 com volume padronizado para a voz ficar no mesmo nível em todas as falas.
  const filtros = [tom, "loudnorm=I=-15:TP=-1.5:LRA=9"].filter(Boolean).join(",");
  const final = await ffmpeg(["-hide_banner", "-loglevel", "error", "-i", "pipe:0", "-af", filtros, "-ar", "44100", "-ac", "2", "-c:a", "libmp3lame", "-q:a", "3", "-f", "mp3", "pipe:1"], wav);
  await writeFile(mp3, final);
  const taxa = 8000;
  const pcm = await ffmpeg(["-hide_banner", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", String(taxa), "-f", "s16le", "pipe:1"]);
  const duracaoMs = Math.round((pcm.length / 2 / taxa) * 1000);
  const envelope = envelopeDePcm(pcm, taxa);
  const boca = await bocaDoAudio(final);
  await writeFile(meta, JSON.stringify({ duracaoMs, envelope, boca }));
  return { audioUrl: url, duracaoMs, envelope, boca };
}
