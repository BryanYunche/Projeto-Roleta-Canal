/**
 * Servidor MCP (stdio) e CLI do RouletteForge.
 *
 * Protocolo:
 *   npx tsx mcp-server.ts
 *
 * Linha de comando:
 *   ROULETTE_API_URL=http://localhost:3000 npx tsx mcp-server.ts --call list_roulettes
 *   npx tsx mcp-server.ts --call simulate_roulette '{"id":"..."}'
 */
import { createInterface } from "node:readline";

const base = process.env.ROULETTE_API_URL ?? "http://localhost:3000";

const tools = [
  { name: "list_attributes", description: "Lista categorias de atributos com chances calculadas.", inputSchema: { type: "object", properties: {} } },
  { name: "create_attribute", description: "Cria uma categoria e seus itens. Cada item aceita `descricao` (como ele é visualmente), usada no prompt de IA.", inputSchema: { type: "object", properties: { titulo: { type: "string" }, descricao: { type: "string", description: "O que o atributo define" }, icone: { type: "string" }, cor_destaque: { type: "string" }, itens: { type: "array" } }, required: ["titulo", "icone", "cor_destaque", "itens"] } },
  { name: "update_attribute", description: "Atualiza uma categoria e substitui a lista de itens.", inputSchema: { type: "object", properties: { id: { type: "string" }, titulo: { type: "string" }, icone: { type: "string" }, cor_destaque: { type: "string" }, itens: { type: "array" } }, required: ["id", "titulo", "icone", "cor_destaque", "itens"] } },
  { name: "delete_attribute", description: "Remove uma categoria.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "list_tracks", description: "Lista o catálogo de músicas.", inputSchema: { type: "object", properties: {} } },
  { name: "create_track", description: "Cadastra uma faixa por URL.", inputSchema: { type: "object", properties: { nome: { type: "string" }, arquivo_url: { type: "string" }, duracao_segundos: { type: "number" }, nativa: { type: "boolean" } }, required: ["nome", "arquivo_url", "duracao_segundos"] } },
  { name: "delete_track", description: "Remove uma faixa.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "list_roulettes", description: "Lista as roletas e a duração estimada.", inputSchema: { type: "object", properties: {} } },
  { name: "create_roulette", description: "Cria uma roleta com categorias ordenadas.", inputSchema: { type: "object", properties: { nome_projeto: { type: "string" }, descricao: { type: "string", description: "Tema e contexto da roleta (ex.: D&D 5e, fantasia medieval de mesa)" }, categoria_ids: { type: "array", items: { type: "string" } }, cor_fundo_video: { type: "string" }, cor_letra_global: { type: "string" }, tempo_giro_segundos: { type: "number" }, tema: { type: "string", enum: ["RPG", "ANIME", "MITOLOGIA", "TOON", "Y2K"] }, modo_musica: { type: "string", enum: ["FIXA", "ALEATORIA", "SEM"] }, faixa_id: { type: "string" }, volume_musica: { type: "number" }, fade_in_segundos: { type: "number" }, fade_out_segundos: { type: "number" } }, required: ["nome_projeto", "categoria_ids"] } },
  { name: "update_roulette", description: "Atualiza uma roleta.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "delete_roulette", description: "Remove uma roleta.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "simulate_roulette", description: "Sorteia a ficha e a duração exata. A mesma seed + escolhas gera o mesmo vídeo no render.", inputSchema: { type: "object", properties: { id: { type: "string" }, seed: { type: "number" }, forcados: { type: "object", additionalProperties: { type: "string" }, description: "categoria_id -> item_id que deve sair" }, imagem_final_url: { type: "string", description: "Imagem da revelação final (ex.: /uploads/x.png)" } }, required: ["id"] } },
  { name: "list_narrators", description: "Lista os narradores (personagens que reagem ao take com voz e avatar).", inputSchema: { type: "object", properties: {} } },
  { name: "create_take", description: "Salva um take de uma roleta (seed e escolhas) para gerar narração.", inputSchema: { type: "object", properties: { roulette_id: { type: "string" }, seed: { type: "number" }, forcados: { type: "object" } }, required: ["roulette_id", "seed"] } },
  { name: "write_take_script", description: "O Claude escreve as falas do narrador para um take salvo.", inputSchema: { type: "object", properties: { take_id: { type: "string" }, narrador_id: { type: "string" } }, required: ["take_id"] } },
  { name: "render_roulette", description: "Renderiza o MP4 1080x1920 e devolve o caminho do arquivo. Use a seed e as escolhas de um simulate para gravar exatamente aquele take, ou take_id para um take salvo com narração.", inputSchema: { type: "object", properties: { id: { type: "string" }, take_id: { type: "string" }, seed: { type: "number" }, fps: { type: "number" }, forcados: { type: "object", additionalProperties: { type: "string" }, description: "categoria_id -> item_id que deve sair" }, imagem_final_url: { type: "string", description: "Imagem da revelação final (ex.: /uploads/x.png)" } }, required: ["id"] } },
];

async function callTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "list_attributes":
      return get("/api/v1/attributes");
    case "create_attribute":
      return send("/api/v1/attributes", "POST", args);
    case "update_attribute":
      return send(`/api/v1/attributes/${args.id}`, "PUT", args);
    case "delete_attribute":
      return send(`/api/v1/attributes/${args.id}`, "DELETE");
    case "list_tracks":
      return get("/api/v1/tracks");
    case "create_track":
      return send("/api/v1/tracks", "POST", args);
    case "delete_track":
      return send(`/api/v1/tracks?id=${encodeURIComponent(String(args.id))}`, "DELETE");
    case "list_roulettes":
      return get("/api/v1/roulettes");
    case "create_roulette":
      return send("/api/v1/roulettes", "POST", args);
    case "update_roulette":
      return send(`/api/v1/roulettes/${args.id}`, "PUT", args);
    case "delete_roulette":
      return send(`/api/v1/roulettes/${args.id}`, "DELETE");
    case "simulate_roulette":
      return send(`/api/v1/roulettes/${args.id}/simulate`, "POST", { seed: args.seed, forcados: args.forcados, imagem_final_url: args.imagem_final_url });
    case "list_narrators":
      return get("/api/v1/narrators");
    case "create_take":
      return send(`/api/v1/roulettes/${args.roulette_id}/takes`, "POST", { seed: args.seed, forcados: args.forcados });
    case "write_take_script":
      return send(`/api/v1/takes/${args.take_id}/script`, "POST", { narrador_id: args.narrador_id });
    case "render_roulette":
      return send(`/api/v1/roulettes/${args.id}/render`, "POST", { take_id: args.take_id, seed: args.seed, fps: args.fps ?? 30, forcados: args.forcados, imagem_final_url: args.imagem_final_url });
    default:
      throw new Error(`Tool desconhecida: ${name}`);
  }
}

async function get(pathname: string) {
  const response = await fetch(base + pathname);
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}

async function send(pathname: string, method: string, body?: unknown) {
  const response = await fetch(base + pathname, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}

const callFlag = process.argv.indexOf("--call");
if (callFlag !== -1) {
  const name = process.argv[callFlag + 1];
  const raw = process.argv[callFlag + 2] ?? "{}";
  callTool(name, JSON.parse(raw) as Record<string, unknown>)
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
    if (message.method === "initialize") {
      reply(message.id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "rouletteforge", version: "1.0.0" },
      });
      return;
    }
    if (message.method === "tools/list") {
      reply(message.id, { tools });
      return;
    }
    if (message.method === "tools/call") {
      const result = await callTool(message.params?.name ?? "", message.params?.arguments ?? {});
      reply(message.id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
      return;
    }
    reply(message.id, { tools: [] });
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
