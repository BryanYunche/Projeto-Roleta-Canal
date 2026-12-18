import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { lerInterruptores, salvarInterruptor } from "@/server/ajustes";
import { lerValor } from "@/server/envArquivo";
import { VOZ_EMOCAO_URL, VOZ_KOKORO_URL, VOZ_URL, kokoroDisponivel, vozDisponivel, vozEmocaoDisponivel } from "@/server/narrador/voz";

const ARQUIVO_ENV = path.join(process.cwd(), ".env");

export const CHAVES_SERVICO = ["ANTHROPIC_API_KEY", "GEMINI_API_KEY", "GEMINI_IMAGEM_API_KEY"] as const;
export type ChaveServico = (typeof CHAVES_SERVICO)[number];

/** Troca ou apaga uma linha NOME= no texto do .env, sem mexer nas outras. */
export function aplicarLinha(texto: string, nome: string, valor: string) {
  const linhas = texto.split(/\r?\n/);
  const prefixo = `${nome}=`;
  const sem = linhas.filter((linha) => !linha.startsWith(prefixo));
  if (!valor) {
    while (sem.length > 0 && sem[sem.length - 1] === "") sem.pop();
    return sem.length ? `${sem.join("\n")}\n` : "";
  }
  const corpo = sem.join("\n").replace(/\n*$/, "");
  const linha = `${nome}=${JSON.stringify(valor)}`;
  return `${corpo ? `${corpo}\n` : ""}${linha}\n`;
}

function fimDaChave(valor: string | undefined) {
  const limpo = valor?.trim() ?? "";
  if (limpo.length < 4) return null;
  return limpo.slice(-4);
}

async function lerChaves() {
  let texto = "";
  try {
    texto = await readFile(ARQUIVO_ENV, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const chaves = {
    ANTHROPIC_API_KEY: lerValor(texto, "ANTHROPIC_API_KEY") || process.env["ANTHROPIC_API_KEY"]?.trim() || "",
    GEMINI_API_KEY: lerValor(texto, "GEMINI_API_KEY") || process.env["GEMINI_API_KEY"]?.trim() || "",
    GEMINI_IMAGEM_API_KEY: lerValor(texto, "GEMINI_IMAGEM_API_KEY") || process.env["GEMINI_IMAGEM_API_KEY"]?.trim() || "",
  };
  for (const nome of CHAVES_SERVICO) {
    if (chaves[nome]) process.env[nome] = chaves[nome];
  }
  return chaves;
}

export { salvarInterruptor };

export async function gravarChave(nome: ChaveServico, valor: string) {
  const limpo = valor.trim();
  if (limpo.length > 500) throw new Error("A chave passou de 500 caracteres.");
  let texto = "";
  try {
    texto = await readFile(ARQUIVO_ENV, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  await writeFile(ARQUIVO_ENV, aplicarLinha(texto, nome, limpo));
  if (limpo) process.env[nome] = limpo;
  else delete process.env[nome];
}

export async function painelServicos() {
  const [interruptores, voz, emocao, kokoro, chaves] = await Promise.all([lerInterruptores(), vozDisponivel(), vozEmocaoDisponivel(), kokoroDisponivel(), lerChaves()]);
  const claude = chaves.ANTHROPIC_API_KEY;
  const gemini = chaves.GEMINI_API_KEY;
  const imagem = chaves.GEMINI_IMAGEM_API_KEY;
  return {
    roteiro: {
      provedor: "Claude",
      ligada: interruptores.roteiroIa,
      chave_definida: claude.length > 0,
      chave_fim: fimDaChave(claude),
    },
    voz: {
      local_no_ar: Boolean(voz),
      local_url: VOZ_URL,
      emocao_no_ar: emocao,
      emocao_url: VOZ_EMOCAO_URL,
      kokoro_no_ar: Boolean(kokoro),
      kokoro_url: VOZ_KOKORO_URL,
      nuvem_ligada: interruptores.vozNuvem,
      chave_definida: gemini.length > 0,
      chave_fim: fimDaChave(gemini),
    },
    imagem: {
      provedor: "Gemini",
      chave_definida: imagem.length > 0,
      chave_fim: fimDaChave(imagem),
    },
    ciclo: {
      provedor: null as string | null,
      local: true,
      url: process.env.ROULETTE_API_URL || "http://localhost:3000",
    },
  };
}

export type AlvoTeste = "roteiro" | "voz" | "imagem";

/** Confere se a chave salva é aceita, sem gerar roteiro, áudio ou imagem. */
export async function testarConexao(alvo: AlvoTeste): Promise<{ ok: boolean; mensagem: string }> {
  const chaves = await lerChaves();
  if (alvo === "roteiro") return testarAnthropic(chaves.ANTHROPIC_API_KEY);
  if (alvo === "voz") return testarGemini(chaves.GEMINI_API_KEY, "voz");
  return testarGemini(chaves.GEMINI_IMAGEM_API_KEY, "imagem");
}

async function testarAnthropic(chave: string) {
  if (!chave) return { ok: false, mensagem: "Nenhuma chave salva." };
  try {
    const response = await fetch("https://api.anthropic.com/v1/models", {
      headers: { "x-api-key": chave, "anthropic-version": "2023-06-01" },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return { ok: true, mensagem: "Conexão ok. O Claude aceitou a chave." };
    return { ok: false, mensagem: mensagemHttp("Claude", response.status, await response.text()) };
  } catch {
    return { ok: false, mensagem: "Não cheguei ao Claude. Confira a internet e tente de novo." };
  }
}

async function testarGemini(chave: string, uso: "voz" | "imagem") {
  if (!chave) return { ok: false, mensagem: "Nenhuma chave salva." };
  const onde = uso === "voz" ? "voz" : "imagem";
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
      headers: { "x-goog-api-key": chave },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return { ok: true, mensagem: `Conexão ok. O Gemini aceitou a chave da ${onde}.` };
    return { ok: false, mensagem: mensagemHttp("Gemini", response.status, await response.text()) };
  } catch {
    return { ok: false, mensagem: "Não cheguei ao Gemini. Confira a internet e tente de novo." };
  }
}

function mensagemHttp(provedor: string, status: number, corpo: string) {
  if (status === 401 || status === 403) return `A chave do ${provedor} foi recusada.`;
  if (status === 429) return `O ${provedor} respondeu, mas a cota desta chave acabou por enquanto.`;
  const detalhe = /"message":\s*"((?:[^"\\]|\\.)*)"/.exec(corpo)?.[1] ?? "";
  return detalhe ? `O ${provedor} respondeu com erro ${status}: ${detalhe.slice(0, 160)}` : `O ${provedor} respondeu com erro ${status}.`;
}
