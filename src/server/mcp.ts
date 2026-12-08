/**
 * Ferramentas do estúdio para o MCP (stdio local ou POST /api/mcp na VPS).
 * As chamadas vão para a API HTTP, então o mesmo código serve o computador e a VPS.
 */

export const tools = [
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
  { name: "generate_voices", description: "Gera o áudio das falas de um take. Pode demorar. Devolve o progresso e o erro, se a voz falhar.", inputSchema: { type: "object", properties: { take_id: { type: "string" } }, required: ["take_id"] } },
  { name: "render_roulette", description: "Renderiza o MP4 1080x1920 e devolve o caminho do arquivo e a URL de download. Use a seed e as escolhas de um simulate para gravar exatamente aquele take, ou take_id para um take salvo com narração.", inputSchema: { type: "object", properties: { id: { type: "string" }, take_id: { type: "string" }, seed: { type: "number" }, fps: { type: "number" }, forcados: { type: "object", additionalProperties: { type: "string" }, description: "categoria_id -> item_id que deve sair" }, imagem_final_url: { type: "string", description: "Imagem da revelação final (ex.: /uploads/x.png)" } }, required: ["id"] } },
  { name: "list_videos", description: "Lista os MP4 já gravados na VPS, com URL para baixar e para reproduzir.", inputSchema: { type: "object", properties: {} } },
  { name: "delete_video", description: "Apaga um MP4 da galeria pelo nome do arquivo.", inputSchema: { type: "object", properties: { nome: { type: "string" } }, required: ["nome"] } },
];

export type ChamadaMcp = {
  /** Base que a ferramenta usa para falar com a API (dentro do contêiner, 127.0.0.1). */
  interna: string;
  /** Base que volta nas URLs de download para quem chamou (o endereço público da VPS). */
  publica: string;
  headers?: Record<string, string>;
};

export async function callTool(name: string, args: Record<string, unknown>, chamada: ChamadaMcp) {
  switch (name) {
    case "list_attributes":
      return get(chamada, "/api/v1/attributes");
    case "create_attribute":
      return send(chamada, "/api/v1/attributes", "POST", args);
    case "update_attribute":
      return send(chamada, `/api/v1/attributes/${args.id}`, "PUT", args);
    case "delete_attribute":
      return send(chamada, `/api/v1/attributes/${args.id}`, "DELETE");
    case "list_tracks":
      return get(chamada, "/api/v1/tracks");
    case "create_track":
      return send(chamada, "/api/v1/tracks", "POST", args);
    case "delete_track":
      return send(chamada, `/api/v1/tracks?id=${encodeURIComponent(String(args.id))}`, "DELETE");
    case "list_roulettes":
      return get(chamada, "/api/v1/roulettes");
    case "create_roulette":
      return send(chamada, "/api/v1/roulettes", "POST", args);
    case "update_roulette":
      return send(chamada, `/api/v1/roulettes/${args.id}`, "PUT", args);
    case "delete_roulette":
      return send(chamada, `/api/v1/roulettes/${args.id}`, "DELETE");
    case "simulate_roulette":
      return send(chamada, `/api/v1/roulettes/${args.id}/simulate`, "POST", { seed: args.seed, forcados: args.forcados, imagem_final_url: args.imagem_final_url });
    case "list_narrators":
      return get(chamada, "/api/v1/narrators");
    case "create_take":
      return send(chamada, `/api/v1/roulettes/${args.roulette_id}/takes`, "POST", { seed: args.seed, forcados: args.forcados });
    case "write_take_script":
      return send(chamada, `/api/v1/takes/${args.take_id}/script`, "POST", { narrador_id: args.narrador_id });
    case "generate_voices":
      return lerProgresso(chamada, `/api/v1/takes/${args.take_id}/voices`);
    case "render_roulette":
      return absolutos(chamada, await send(chamada, `/api/v1/roulettes/${args.id}/render`, "POST", { take_id: args.take_id, seed: args.seed, fps: args.fps ?? 30, forcados: args.forcados, imagem_final_url: args.imagem_final_url }));
    case "list_videos":
      return absolutos(chamada, await get(chamada, "/api/v1/videos"));
    case "delete_video":
      return send(chamada, `/api/v1/videos/${encodeURIComponent(String(args.nome))}`, "DELETE");
    default:
      throw new Error(`Tool desconhecida: ${name}`);
  }
}

export async function responderMcp(message: { id?: number | string; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } }, chamada: ChamadaMcp) {
  if (message.method === "initialize") {
    return {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "rouletteforge", version: "3.1.0" },
    };
  }
  if (message.method === "tools/list") return { tools };
  if (message.method === "ping") return {};
  if (message.method === "tools/call") {
    const result = await callTool(message.params?.name ?? "", message.params?.arguments ?? {}, chamada);
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
  throw new Error(`Método não suportado: ${message.method ?? ""}`);
}

function absolutos(chamada: ChamadaMcp, data: unknown) {
  return JSON.parse(JSON.stringify(data).replaceAll('"/api/', `"${chamada.publica}/api/`)) as unknown;
}

async function get(chamada: ChamadaMcp, pathname: string) {
  const response = await fetch(chamada.interna + pathname, { headers: chamada.headers });
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}

async function send(chamada: ChamadaMcp, pathname: string, method: string, body?: unknown) {
  const headers = { ...(chamada.headers ?? {}) };
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(chamada.interna + pathname, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}

async function lerProgresso(chamada: ChamadaMcp, pathname: string) {
  const headers = { ...(chamada.headers ?? {}), Accept: "application/x-ndjson" };
  const response = await fetch(chamada.interna + pathname, { method: "POST", headers });
  const texto = await response.text();
  if (!response.ok) throw new Error(texto.slice(0, 500) || `Erro ${response.status}`);
  const eventos = texto.split("\n").filter((linha) => linha.trim()).map((linha) => JSON.parse(linha) as { error?: string });
  const erro = eventos.find((evento) => evento.error);
  if (erro?.error) throw new Error(erro.error);
  return eventos.at(-1) ?? { ok: true };
}
