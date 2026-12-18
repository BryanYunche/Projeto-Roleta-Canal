import { decorateItems } from "@/lib/roulette/engine";
import type { AmostraVoz, CategoriaModel, Emocao, EstiloSelecao, EstiloTick, FaixaModel, MotorVoz, Narracao, NarradorModel, OpcoesTake, RoletaModel, ThemeId, ModoMusica } from "@/lib/roulette/types";

export type ApiNarrador = {
  id: string;
  nome: string;
  personalidade: string;
  voz_ref_url: string | null;
  voz_ref_texto: string | null;
  avatar: Partial<Record<Emocao, string>>;
  modelo3d_url?: string | null;
  motor_voz?: MotorVoz;
  voz_gemini?: string;
  voz_kokoro?: string;
  vozes?: Partial<Record<Emocao, AmostraVoz>>;
};

export function toNarrador(narrador: ApiNarrador): NarradorModel {
  return {
    id: narrador.id,
    nome: narrador.nome,
    personalidade: narrador.personalidade,
    vozRefUrl: narrador.voz_ref_url,
    vozRefTexto: narrador.voz_ref_texto,
    avatar: narrador.avatar ?? {},
    modelo3dUrl: narrador.modelo3d_url ?? null,
    motorVoz: narrador.motor_voz ?? "auto",
    vozGemini: narrador.voz_gemini,
    vozKokoro: narrador.voz_kokoro,
    vozes: narrador.vozes ?? {},
  };
}

export type ApiTake = {
  id: string;
  roleta_id: string;
  seed: number;
  opcoes: { forcados: Record<string, string>; imagem_final_url: string | null };
  narracao: Narracao | null;
};

/** Opções do motor a partir de um take salvo. */
export function opcoesDoTakeApi(take: ApiTake): OpcoesTake {
  return {
    forcados: take.opcoes.forcados,
    imagemFinalUrl: take.opcoes.imagem_final_url,
    narracao: take.narracao,
  };
}

export type ApiFaixa = {
  id: string;
  nome: string;
  arquivo_url: string;
  duracao_segundos: number;
  nativa: boolean;
};

export type ApiCategoria = {
  id: string;
  titulo: string;
  icone: string;
  cor_destaque: string;
  descricao?: string;
  itens: {
    id: string;
    nome: string;
    descricao?: string;
    cor_fundo: string;
    cor_letra: string;
    tipo_letra: string;
    peso: number;
    chance_percent: number;
    angulo: number;
  }[];
};

export type ApiRoleta = {
  id: string;
  nome_projeto: string;
  descricao?: string;
  cor_fundo_video: string;
  cor_letra_global: string;
  tempo_giro_segundos: number;
  tempo_transicao_segundos: number;
  tempo_ficha_final_segundos: number;
  tema?: ThemeId;
  modo_musica?: ModoMusica;
  faixa_id?: string | null;
  volume_musica?: number;
  fade_in_segundos?: number;
  fade_out_segundos?: number;
  estilo_tick?: EstiloTick;
  volume_tick?: number;
  gap_tick_segundos?: number;
  estilo_selecao?: EstiloSelecao;
  volume_selecao?: number;
  narrador_id?: string | null;
  narrador?: ApiNarrador | null;
  revelacao_ativa?: boolean;
  titulo_revelacao?: string;
  prompt_revelacao?: string | null;
  tempo_revelacao_segundos?: number;
  categorias: ApiCategoria[];
  duracao_estimada: {
    atributos: number;
    tempo_base_segundos: number;
    tempo_maximo_segundos: number;
  };
};

export function toFaixa(faixa: ApiFaixa): FaixaModel {
  return {
    id: faixa.id,
    nome: faixa.nome,
    arquivoUrl: faixa.arquivo_url,
    duracaoSegundos: faixa.duracao_segundos,
    nativa: faixa.nativa,
  };
}

export function toCategoria(categoria: ApiCategoria, curva = 50): CategoriaModel {
  return {
    id: categoria.id,
    titulo: categoria.titulo,
    descricao: categoria.descricao ?? "",
    icone: categoria.icone,
    corDestaque: categoria.cor_destaque,
    itens: decorateItems(
      categoria.itens.map((item) => ({
        id: item.id,
        nome: item.nome,
        descricao: item.descricao ?? "",
        corFundo: item.cor_fundo,
        corLetra: item.cor_letra,
        tipoLetra: item.tipo_letra,
        peso: item.peso,
      })),
      curva,
    ),
  };
}

export function toRoleta(roleta: ApiRoleta, curva = 50): RoletaModel {
  return {
    id: roleta.id,
    nomeProjeto: roleta.nome_projeto,
    descricao: roleta.descricao ?? "",
    corFundoVideo: roleta.cor_fundo_video,
    corLetraGlobal: roleta.cor_letra_global,
    tempoGiroSegundos: roleta.tempo_giro_segundos,
    tempoTransicaoSegundos: roleta.tempo_transicao_segundos,
    tempoFichaFinalSegundos: roleta.tempo_ficha_final_segundos,
    tema: roleta.tema ?? "ANIME",
    modoMusica: roleta.modo_musica ?? "SEM",
    faixaId: roleta.faixa_id ?? null,
    volumeMusica: roleta.volume_musica ?? 0.45,
    fadeInSegundos: roleta.fade_in_segundos ?? 1.2,
    fadeOutSegundos: roleta.fade_out_segundos ?? 1.4,
    estiloTick: roleta.estilo_tick ?? "MADEIRA",
    volumeTick: roleta.volume_tick ?? 0.55,
    gapTickSegundos: roleta.gap_tick_segundos ?? 0.055,
    estiloSelecao: roleta.estilo_selecao ?? "IMPACTO",
    volumeSelecao: roleta.volume_selecao ?? 0.7,
    narrador: roleta.narrador ? toNarrador(roleta.narrador) : null,
    revelacaoAtiva: roleta.revelacao_ativa ?? false,
    tituloRevelacao: roleta.titulo_revelacao ?? "E o resultado é…",
    promptRevelacao: roleta.prompt_revelacao ?? null,
    tempoRevelacaoSegundos: roleta.tempo_revelacao_segundos ?? 4.5,
    categorias: roleta.categorias.map((categoria) => toCategoria(categoria, curva)),
  };
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!(init?.body instanceof FormData) && !headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(path, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Erro ${response.status}`);
  return data;
}
