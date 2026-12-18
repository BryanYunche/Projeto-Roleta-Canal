/**
 * Ferramentas do estúdio para o MCP (stdio local ou POST /api/mcp na VPS).
 * As chamadas vão para a API HTTP, então o mesmo código serve o computador e a VPS.
 * Cobre o que a interface faz: catálogo, narrador, take, serviços, mídia e relatório.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const credenciais = {
  type: "string",
  enum: ["claude", "voz", "imagem", "ANTHROPIC_API_KEY", "GEMINI_API_KEY", "GEMINI_IMAGEM_API_KEY"],
  description: "claude = roteiro, voz = Gemini TTS, imagem = Gemini da revelação",
};

export const tools = [
  { name: "studio_report", description: "Relatório do estúdio: quantos vídeos, roletas, takes, narradores, atributos e o estado das chaves (só o final, nunca a chave inteira).", inputSchema: { type: "object", properties: {} } },
  { name: "health", description: "Diz se a API do estúdio está no ar.", inputSchema: { type: "object", properties: {} } },
  { name: "list_services", description: "Painel de Serviços: chaves salvas (só os 4 últimos caracteres), interruptores e se Kokoro, voz local e emoção estão no ar.", inputSchema: { type: "object", properties: {} } },
  { name: "save_credential", description: "Grava uma chave no .env do estúdio (conectar o Claude, a voz Gemini ou a imagem). A resposta não devolve a chave.", inputSchema: { type: "object", properties: { nome: credenciais, valor: { type: "string", description: "A chave em si" } }, required: ["nome", "valor"] } },
  { name: "delete_credential", description: "Apaga a chave salva (desconectar aquele serviço). O estúdio deixa de chamar a nuvem com ela.", inputSchema: { type: "object", properties: { nome: credenciais }, required: ["nome"] } },
  { name: "test_connection", description: "Testa se a chave salva é aceita, sem gerar roteiro, áudio ou imagem.", inputSchema: { type: "object", properties: { alvo: { type: "string", enum: ["roteiro", "voz", "imagem", "claude", "gemini"] } }, required: ["alvo"] } },
  { name: "set_services", description: "Liga ou desliga o roteiro por IA e a voz na nuvem. voz_nuvem false desconecta o Gemini e volta a voz para esta máquina.", inputSchema: { type: "object", properties: { roteiro_ia: { type: "boolean" }, voz_nuvem: { type: "boolean" } } } },
  { name: "get_settings", description: "Lê a curva da sorte (0 a 100), a mesma da aba Atributos.", inputSchema: { type: "object", properties: {} } },
  { name: "update_settings", description: "Muda a curva da sorte de 0 (tudo igual) a 100 (comuns ainda mais comuns).", inputSchema: { type: "object", properties: { curva_chance: { type: "number" } }, required: ["curva_chance"] } },
  { name: "list_attributes", description: "Lista categorias de atributos com chances calculadas.", inputSchema: { type: "object", properties: { id: { type: "string", description: "Se vier, devolve só essa categoria" } } } },
  { name: "create_attribute", description: "Cria uma categoria e seus itens. Cada item aceita `descricao` (como ele é visualmente), usada no prompt de IA.", inputSchema: { type: "object", properties: { titulo: { type: "string" }, descricao: { type: "string" }, icone: { type: "string" }, cor_destaque: { type: "string" }, itens: { type: "array" } }, required: ["titulo", "icone", "cor_destaque", "itens"] } },
  { name: "update_attribute", description: "Atualiza uma categoria e substitui a lista de itens.", inputSchema: { type: "object", properties: { id: { type: "string" }, titulo: { type: "string" }, icone: { type: "string" }, cor_destaque: { type: "string" }, itens: { type: "array" } }, required: ["id", "titulo", "icone", "cor_destaque", "itens"] } },
  { name: "delete_attribute", description: "Remove uma categoria.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "list_tracks", description: "Lista o catálogo de músicas.", inputSchema: { type: "object", properties: {} } },
  { name: "create_track", description: "Cadastra uma faixa por URL.", inputSchema: { type: "object", properties: { nome: { type: "string" }, arquivo_url: { type: "string" }, duracao_segundos: { type: "number" }, nativa: { type: "boolean" } }, required: ["nome", "arquivo_url", "duracao_segundos"] } },
  { name: "delete_track", description: "Remove uma faixa.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "list_roulettes", description: "Lista as roletas e a duração estimada.", inputSchema: { type: "object", properties: {} } },
  { name: "get_roulette", description: "Abre uma roleta com categorias, narrador, faixas e a curva atual.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "create_roulette", description: "Cria uma roleta com categorias ordenadas. motor de voz fica no narrador, não aqui.", inputSchema: { type: "object", properties: { nome_projeto: { type: "string" }, descricao: { type: "string" }, categoria_ids: { type: "array", items: { type: "string" } }, narrador_id: { type: "string" }, cor_fundo_video: { type: "string" }, cor_letra_global: { type: "string" }, tempo_giro_segundos: { type: "number" }, tema: { type: "string", enum: ["RPG", "ANIME", "MITOLOGIA", "TOON", "Y2K"] }, modo_musica: { type: "string", enum: ["FIXA", "ALEATORIA", "SEM"] }, faixa_id: { type: "string" }, volume_musica: { type: "number" }, fade_in_segundos: { type: "number" }, fade_out_segundos: { type: "number" } }, required: ["nome_projeto", "categoria_ids"] } },
  { name: "update_roulette", description: "Atualiza uma roleta. Mande os mesmos campos de create_roulette, com o id.", inputSchema: { type: "object", properties: { id: { type: "string" }, nome_projeto: { type: "string" }, descricao: { type: "string" }, categoria_ids: { type: "array", items: { type: "string" } }, narrador_id: { type: ["string", "null"] } }, required: ["id", "nome_projeto", "categoria_ids"] } },
  { name: "delete_roulette", description: "Remove uma roleta e os takes dela.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "simulate_roulette", description: "Sorteia a ficha e a duração exata. A mesma seed + escolhas gera o mesmo vídeo no render.", inputSchema: { type: "object", properties: { id: { type: "string" }, seed: { type: "number" }, forcados: { type: "object", additionalProperties: { type: "string" }, description: "categoria_id -> item_id que deve sair" }, imagem_final_url: { type: "string" } }, required: ["id"] } },
  { name: "list_narrators", description: "Lista os narradores. O motor kokoro usa voz pronta em português.", inputSchema: { type: "object", properties: {} } },
  { name: "get_narrator", description: "Lê um narrador.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "narrator_status", description: "Diz se a voz local, o Kokoro, a emoção e as chaves do Claude e do Gemini estão prontos.", inputSchema: { type: "object", properties: {} } },
  { name: "create_narrator", description: "Cria um narrador. motor_voz: auto, kokoro, gemini ou emocao. No Kokoro, voz_kokoro é pf_dora, pm_alex ou pm_santa.", inputSchema: { type: "object", properties: { nome: { type: "string" }, personalidade: { type: "string" }, motor_voz: { type: "string", enum: ["auto", "kokoro", "gemini", "emocao"] }, voz_kokoro: { type: "string" }, voz_gemini: { type: "string" }, voz_ref_url: { type: "string" }, voz_ref_texto: { type: "string" }, avatar: { type: "object" }, modelo3d_url: { type: "string" }, vozes: { type: "object" } }, required: ["nome", "personalidade"] } },
  { name: "update_narrator", description: "Substitui os dados de um narrador. Mande o objeto completo, como no salvar da aba Narrador.", inputSchema: { type: "object", properties: { id: { type: "string" }, nome: { type: "string" }, personalidade: { type: "string" }, motor_voz: { type: "string" }, voz_kokoro: { type: "string" }, voz_gemini: { type: "string" } }, required: ["id", "nome", "personalidade"] } },
  { name: "delete_narrator", description: "Remove um narrador.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "test_narrator", description: "Gera uma frase de teste com a voz atual do narrador (Kokoro, Gemini, clone ou padrão).", inputSchema: { type: "object", properties: { id: { type: "string" }, texto: { type: "string" }, emocao: { type: "string", enum: ["neutro", "hype", "choque", "rindo", "triste", "suspense"] } }, required: ["id"] } },
  { name: "list_takes", description: "Lista os takes salvos. Com roulette_id, só os daquela roleta. Diz se já tem roteiro e áudio.", inputSchema: { type: "object", properties: { roulette_id: { type: "string" } } } },
  { name: "get_take", description: "Lê um take: seed, escolhas, imagem e falas.", inputSchema: { type: "object", properties: { take_id: { type: "string" } }, required: ["take_id"] } },
  { name: "create_take", description: "Salva um take de uma roleta (seed e escolhas) para gerar narração.", inputSchema: { type: "object", properties: { roulette_id: { type: "string" }, seed: { type: "number" }, forcados: { type: "object" }, imagem_final_url: { type: "string" }, narracao: { type: "object" } }, required: ["roulette_id", "seed"] } },
  { name: "update_take", description: "Atualiza seed, escolhas, imagem e falas de um take. Use para editar o roteiro na mão quando a IA estiver desligada.", inputSchema: { type: "object", properties: { take_id: { type: "string" }, seed: { type: "number" }, forcados: { type: "object" }, imagem_final_url: { type: "string" }, narracao: { type: "object" } }, required: ["take_id", "seed"] } },
  { name: "delete_take", description: "Apaga um take salvo.", inputSchema: { type: "object", properties: { take_id: { type: "string" } }, required: ["take_id"] } },
  { name: "draft_take_script", description: "Abre o roteiro vazio do take (abertura, antecipação e reação de cada giro, final) para você ou a IA escreverem à mão, sem chamar o Claude.", inputSchema: { type: "object", properties: { take_id: { type: "string" }, narrador_id: { type: "string" } }, required: ["take_id"] } },
  { name: "set_take_narration", description: "Grava as falas do take à mão, sem Claude. Cada fala: momento (abertura|antecipacao|reacao|final), index do giro (obrigatório em antecipacao/reacao), texto e emocao (neutro|hype|choque|rindo|triste|suspense).", inputSchema: { type: "object", properties: { take_id: { type: "string" }, narrador_id: { type: "string" }, falas: { type: "array", items: { type: "object", properties: { momento: { type: "string" }, index: { type: "number" }, texto: { type: "string" }, emocao: { type: "string" } }, required: ["momento", "texto", "emocao"] } } }, required: ["take_id", "falas"] } },
  { name: "write_take_script", description: "O Claude escreve as falas do narrador. Com refazer e falas, reescreve só uma fala. Para escrever sem IA, use draft_take_script e set_take_narration.", inputSchema: { type: "object", properties: { take_id: { type: "string" }, narrador_id: { type: "string" }, refazer: { type: "object" }, falas: { type: "array" } }, required: ["take_id"] } },
  { name: "generate_voices", description: "Gera o áudio das falas de um take. Pode demorar. Devolve o progresso e o erro, se a voz falhar.", inputSchema: { type: "object", properties: { take_id: { type: "string" } }, required: ["take_id"] } },
  { name: "render_roulette", description: "Renderiza o MP4 1080x1920 e devolve a URL de download. Use take_id para gravar um take salvo com narração.", inputSchema: { type: "object", properties: { id: { type: "string" }, take_id: { type: "string" }, seed: { type: "number" }, fps: { type: "number" }, forcados: { type: "object" }, imagem_final_url: { type: "string" } }, required: ["id"] } },
  { name: "upload_file", description: "Envia imagem, áudio de voz ou modelo .vrm. Passe arquivo_b64 e nome, ou caminho de um arquivo nesta máquina.", inputSchema: { type: "object", properties: { nome: { type: "string" }, arquivo_b64: { type: "string" }, caminho: { type: "string", description: "Arquivo local, lido por quem roda o MCP" }, tipo: { type: "string", enum: ["imagem", "audio", "vrm"] } }, required: ["nome"] } },
  { name: "list_videos", description: "Lista os MP4 já gravados, com URL para baixar e para reproduzir.", inputSchema: { type: "object", properties: {} } },
  { name: "list_media", description: "Lista vídeos, áudios da narração, imagens e avatares, com tamanho e URL.", inputSchema: { type: "object", properties: {} } },
  { name: "download_media", description: "Baixa um vídeo (nome .mp4), um arquivo de uploads (caminho, ex. narracao/abc.mp3) ou uma url /api/.... Com destino, grava o arquivo na máquina que roda o MCP.", inputSchema: { type: "object", properties: { nome: { type: "string" }, caminho: { type: "string" }, url: { type: "string" }, destino: { type: "string", description: "Pasta ou arquivo onde salvar" }, incluir_base64: { type: "boolean", description: "Só para arquivos pequenos, até 2 MB" } } } },
  { name: "delete_video", description: "Apaga um MP4 da galeria pelo nome do arquivo.", inputSchema: { type: "object", properties: { nome: { type: "string" } }, required: ["nome"] } },
  { name: "delete_media", description: "Apaga um MP4 (nome) ou um arquivo de uploads (caminho relativo, ex. narracao/abc.mp3).", inputSchema: { type: "object", properties: { nome: { type: "string" }, caminho: { type: "string" } } } },
];

export type ChamadaMcp = {
  /** Base que a ferramenta usa para falar com a API (dentro do contêiner, 127.0.0.1). */
  interna: string;
  /** Base que volta nas URLs de download para quem chamou (o endereço público da VPS). */
  publica: string;
  headers?: Record<string, string>;
};

const CAMPOS_CHAVE: Record<string, string> = {
  claude: "anthropic_api_key",
  roteiro: "anthropic_api_key",
  ANTHROPIC_API_KEY: "anthropic_api_key",
  anthropic_api_key: "anthropic_api_key",
  voz: "gemini_api_key",
  gemini: "gemini_api_key",
  GEMINI_API_KEY: "gemini_api_key",
  gemini_api_key: "gemini_api_key",
  imagem: "gemini_imagem_api_key",
  GEMINI_IMAGEM_API_KEY: "gemini_imagem_api_key",
  gemini_imagem_api_key: "gemini_imagem_api_key",
};

export async function callTool(name: string, args: Record<string, unknown>, chamada: ChamadaMcp) {
  switch (name) {
    case "studio_report":
      return relatorio(chamada);
    case "health":
      return get(chamada, "/api/v1/saude");
    case "list_services":
      return get(chamada, "/api/v1/servicos");
    case "save_credential":
      return send(chamada, "/api/v1/servicos", "PUT", { [campoChave(args.nome)]: String(args.valor ?? "") });
    case "delete_credential":
      return send(chamada, "/api/v1/servicos", "PUT", { [campoChave(args.nome)]: "" });
    case "test_connection":
      return send(chamada, "/api/v1/servicos/teste", "POST", { alvo: alvoTeste(args.alvo) });
    case "set_services":
      return send(chamada, "/api/v1/servicos", "PUT", sem(args, []));
    case "get_settings":
      return get(chamada, "/api/v1/settings");
    case "update_settings":
      return send(chamada, "/api/v1/settings", "PUT", { curva_chance: args.curva_chance });
    case "list_attributes":
      return get(chamada, args.id ? `/api/v1/attributes?id=${encodeURIComponent(String(args.id))}` : "/api/v1/attributes");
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
    case "get_roulette":
      return get(chamada, `/api/v1/roulettes/${args.id}`);
    case "create_roulette":
      return send(chamada, "/api/v1/roulettes", "POST", args);
    case "update_roulette":
      return send(chamada, `/api/v1/roulettes/${args.id}`, "PUT", args);
    case "delete_roulette":
      return send(chamada, `/api/v1/roulettes/${args.id}`, "DELETE");
    case "simulate_roulette":
      return send(chamada, `/api/v1/roulettes/${args.id}/simulate`, "POST", sem(args, ["id"]));
    case "list_narrators":
      return get(chamada, "/api/v1/narrators");
    case "get_narrator":
      return get(chamada, `/api/v1/narrators/${args.id}`);
    case "narrator_status":
      return get(chamada, "/api/v1/narrators/status");
    case "create_narrator":
      return send(chamada, "/api/v1/narrators", "POST", args);
    case "update_narrator":
      return send(chamada, `/api/v1/narrators/${args.id}`, "PUT", sem(args, ["id"]));
    case "delete_narrator":
      return send(chamada, `/api/v1/narrators/${args.id}`, "DELETE");
    case "test_narrator":
      return absolutos(chamada, await send(chamada, `/api/v1/narrators/${args.id}/test`, "POST", { texto: args.texto, emocao: args.emocao }));
    case "list_takes":
      return get(chamada, args.roulette_id ? `/api/v1/takes?roleta_id=${encodeURIComponent(String(args.roulette_id))}` : "/api/v1/takes");
    case "get_take":
      return get(chamada, `/api/v1/takes/${args.take_id}`);
    case "create_take":
      return send(chamada, `/api/v1/roulettes/${args.roulette_id}/takes`, "POST", sem(args, ["roulette_id"]));
    case "update_take":
      return send(chamada, `/api/v1/takes/${args.take_id}`, "PUT", sem(args, ["take_id"]));
    case "delete_take":
      return send(chamada, `/api/v1/takes/${args.take_id}`, "DELETE");
    case "draft_take_script":
      return send(chamada, `/api/v1/takes/${args.take_id}/script`, "POST", { modo: "esqueleto", narrador_id: args.narrador_id });
    case "set_take_narration":
      return send(chamada, `/api/v1/takes/${args.take_id}/script`, "POST", { modo: "manual", narrador_id: args.narrador_id, falas: args.falas });
    case "write_take_script":
      return send(chamada, `/api/v1/takes/${args.take_id}/script`, "POST", sem(args, ["take_id"]));
    case "generate_voices":
      return lerProgresso(chamada, `/api/v1/takes/${args.take_id}/voices`);
    case "render_roulette":
      return absolutos(chamada, await send(chamada, `/api/v1/roulettes/${args.id}/render`, "POST", { take_id: args.take_id, seed: args.seed, fps: args.fps ?? 30, forcados: args.forcados, imagem_final_url: args.imagem_final_url }));
    case "upload_file":
      return absolutos(chamada, await enviarArquivo(chamada, args));
    case "list_videos":
      return absolutos(chamada, await get(chamada, "/api/v1/videos"));
    case "list_media":
      return absolutos(chamada, await get(chamada, "/api/v1/midias"));
    case "download_media":
      return baixarMidia(chamada, args);
    case "delete_video":
      return send(chamada, `/api/v1/videos/${encodeURIComponent(String(args.nome))}`, "DELETE");
    case "delete_media":
      return send(chamada, `/api/v1/midias?caminho=${encodeURIComponent(String(args.caminho || args.nome || ""))}`, "DELETE");
    default:
      throw new Error(`Tool desconhecida: ${name}`);
  }
}

export async function responderMcp(message: { id?: number | string; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } }, chamada: ChamadaMcp) {
  if (message.method === "initialize") {
    return {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "rouletteforge", version: "3.2.0" },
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

function campoChave(nome: unknown) {
  const campo = CAMPOS_CHAVE[String(nome ?? "")];
  if (!campo) throw new Error("Serviço desconhecido. Use claude, voz ou imagem.");
  return campo;
}

function alvoTeste(alvo: unknown) {
  const texto = String(alvo ?? "");
  if (texto === "claude") return "roteiro";
  if (texto === "gemini") return "voz";
  if (texto === "roteiro" || texto === "voz" || texto === "imagem") return texto;
  throw new Error("Alvo desconhecido. Use roteiro, voz ou imagem.");
}

function sem(args: Record<string, unknown>, tirar: string[]) {
  const copia = { ...args };
  for (const chave of tirar) delete copia[chave];
  return copia;
}

function absolutos(chamada: ChamadaMcp, data: unknown) {
  return JSON.parse(JSON.stringify(data).replaceAll('"/api/', `"${chamada.publica}/api/`)) as unknown;
}

async function relatorio(chamada: ChamadaMcp) {
  const [roulettes, videos, attributes, narrators, takes, services, settings] = await Promise.all([
    get(chamada, "/api/v1/roulettes") as Promise<{ roletas?: { id: string; nome_projeto: string }[] }>,
    get(chamada, "/api/v1/videos") as Promise<{ videos?: { nome: string; bytes: number }[] }>,
    get(chamada, "/api/v1/attributes") as Promise<{ atributos?: unknown[] }>,
    get(chamada, "/api/v1/narrators") as Promise<{ narradores?: { id: string; nome: string; motor_voz?: string }[] }>,
    get(chamada, "/api/v1/takes") as Promise<{ total?: number; takes?: unknown[] }>,
    get(chamada, "/api/v1/servicos"),
    get(chamada, "/api/v1/settings"),
  ]);
  const listaVideos = videos.videos ?? [];
  return {
    resumo: {
      roletas: roulettes.roletas?.length ?? 0,
      videos: listaVideos.length,
      bytes_videos: listaVideos.reduce((soma, video) => soma + (video.bytes ?? 0), 0),
      atributos: attributes.atributos?.length ?? 0,
      narradores: narrators.narradores?.length ?? 0,
      takes: takes.total ?? takes.takes?.length ?? 0,
    },
    roletas: (roulettes.roletas ?? []).map((roleta) => ({ id: roleta.id, nome: roleta.nome_projeto })),
    narradores: (narrators.narradores ?? []).map((narrador) => ({ id: narrador.id, nome: narrador.nome, motor_voz: narrador.motor_voz ?? "auto" })),
    videos: listaVideos,
    takes: takes.takes ?? [],
    servicos: services,
    curva_chance: (settings as { curva_chance?: number }).curva_chance,
  };
}

async function get(chamada: ChamadaMcp, pathname: string) {
  const response = await fetch(chamada.interna + pathname, { headers: chamada.headers });
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}

async function send(chamada: ChamadaMcp, pathname: string, method: string, body?: unknown) {
  const headers = { ...(chamada.headers ?? {}) };
  if (body && method !== "GET") headers["Content-Type"] = "application/json";
  const response = await fetch(chamada.interna + pathname, {
    method,
    headers,
    body: body && method !== "DELETE" ? JSON.stringify(body) : undefined,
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

function caminhoDaMidia(args: Record<string, unknown>) {
  const bruto = String(args.url || args.caminho || args.nome || "").trim();
  if (!bruto) throw new Error("Informe nome, caminho ou url.");
  if (bruto.startsWith("http://") || bruto.startsWith("https://")) {
    throw new Error("Passe o caminho da API (/api/v1/videos/arquivo.mp4 ou narracao/fala.mp3), não uma URL de outro site.");
  }
  if (bruto.startsWith("/api/")) return bruto.split("?")[0] ?? bruto;
  if (bruto.startsWith("/uploads/")) {
    const resto = bruto.slice("/uploads/".length);
    return `/api/v1/arquivos/${resto.split("/").map(encodeURIComponent).join("/")}`;
  }
  if (bruto.endsWith(".mp4") && !bruto.includes("/")) return `/api/v1/videos/${encodeURIComponent(bruto)}`;
  return `/api/v1/arquivos/${bruto.replace(/^\//, "").split("/").map(encodeURIComponent).join("/")}`;
}

async function baixarMidia(chamada: ChamadaMcp, args: Record<string, unknown>) {
  const pathname = caminhoDaMidia(args);
  const response = await fetch(chamada.interna + pathname, { headers: chamada.headers });
  if (!response.ok) throw new Error(`Não baixei ${pathname} (${response.status}).`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const nome = decodeURIComponent(pathname.split("/").pop() || "midia");
  let salvoEm: string | null = null;
  if (args.destino) {
    const pedido = path.resolve(String(args.destino));
    const destino = path.extname(pedido) ? pedido : path.join(pedido, nome);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, bytes);
    salvoEm = destino;
  }
  const publico = `${chamada.publica}${pathname}`;
  const corpo: Record<string, unknown> = { nome, bytes: bytes.length, download_url: publico, salvo_em: salvoEm };
  if (args.incluir_base64) {
    if (bytes.length > 2_000_000) throw new Error("Arquivo acima de 2 MB. Use destino para gravar no disco, sem base64.");
    corpo.arquivo_b64 = bytes.toString("base64");
  }
  return corpo;
}

async function enviarArquivo(chamada: ChamadaMcp, args: Record<string, unknown>) {
  const nome = String(args.nome || "arquivo").trim();
  let bytes: Buffer;
  if (typeof args.arquivo_b64 === "string" && args.arquivo_b64) {
    bytes = Buffer.from(args.arquivo_b64, "base64");
  } else if (typeof args.caminho === "string" && args.caminho) {
    const { readFile } = await import("node:fs/promises");
    bytes = await readFile(path.resolve(args.caminho));
  } else {
    throw new Error("Informe arquivo_b64 ou caminho.");
  }
  if (bytes.length === 0) throw new Error("Arquivo vazio.");
  const tipo = args.tipo === "audio" || args.tipo === "vrm" ? String(args.tipo) : "";
  const file = new File([new Uint8Array(bytes)], nome);
  const form = new FormData();
  form.set("file", file);
  if (tipo) form.set("tipo", tipo);
  const response = await fetch(chamada.interna + "/api/v1/uploads", { method: "POST", headers: chamada.headers, body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}
