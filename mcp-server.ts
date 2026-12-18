/**
 * Servidor MCP (stdio) e CLI do RouletteForge.
 *
 * Protocolo:
 *   npx tsx mcp-server.ts
 *
 * De longe, aponte para a VPS:
 *   ROULETTE_API_URL=http://SEU_VPS:3000 ROULETTE_API_TOKEN=chave npx tsx mcp-server.ts
 *
 * Linha de comando:
 *   npx tsx mcp-server.ts --call list_videos
 *   npx tsx mcp-server.ts --call simulate_roulette '{"id":"..."}'
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { lerValor } from "./src/server/envArquivo.ts";
import { callTool, responderMcp } from "./src/server/mcp.ts";

const raiz = path.dirname(fileURLToPath(import.meta.url));
try {
  const texto = readFileSync(path.join(raiz, ".env"), "utf8");
  for (const nome of ["ROULETTE_API_URL", "ROULETTE_API_TOKEN"]) {
    if (process.env[nome]?.trim()) continue;
    const valor = lerValor(texto, nome);
    if (valor) process.env[nome] = valor;
  }
} catch {
  // Sem .env, o padrão é o estúdio nesta máquina.
}

const base = (process.env.ROULETTE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const token = process.env.ROULETTE_API_TOKEN?.trim() ?? "";

function chamada() {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return { interna: base, publica: base, headers };
}

const callFlag = process.argv.indexOf("--call");
if (callFlag !== -1) {
  const name = process.argv[callFlag + 1];
  const raw = process.argv[callFlag + 2] ?? "{}";
  callTool(name, JSON.parse(raw) as Record<string, unknown>, chamada())
    .then((result) => {
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((error: Error) => {
      console.error(error.message);
      process.exit(1);
    });
} else {
  serveStdio();
}

function serveStdio() {
  let buffer = Buffer.alloc(0);
  process.stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (true) {
      const text = buffer.toString("utf8");
      if (text.startsWith("{") && !text.includes("Content-Length")) {
        const end = text.indexOf("\n");
        if (end === -1) return;
        const line = text.slice(0, end);
        buffer = Buffer.from(text.slice(end + 1));
        void handle(JSON.parse(line));
        continue;
      }
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const header = buffer.slice(0, headerEnd).toString("utf8");
      const match = /Content-Length:\s*(\d+)/i.exec(header);
      if (!match) return;
      const length = Number(match[1]);
      const start = headerEnd + 4;
      if (buffer.length < start + length) return;
      const body = buffer.slice(start, start + length).toString("utf8");
      buffer = buffer.slice(start + length);
      void handle(JSON.parse(body));
    }
  });
  createInterface({ input: process.stdin });
}

async function handle(message: { id?: number; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } }) {
  if (!message.method || message.id === undefined) return;
  try {
    reply(message.id, await responderMcp(message, chamada()));
  } catch (error) {
    errorReply(message.id, error instanceof Error ? error.message : "erro");
  }
}

function reply(id: number, result: unknown) {
  sendMessage({ jsonrpc: "2.0", id, result });
}

function errorReply(id: number, message: string) {
  sendMessage({ jsonrpc: "2.0", id, error: { code: -32000, message } });
}

function sendMessage(payload: unknown) {
  const json = JSON.stringify(payload);
  process.stdout.write(`Content-Length: ${Buffer.byteLength(json)}\r\n\r\n${json}`);
}
