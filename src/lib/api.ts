import { decorateItems } from "@/lib/roulette/engine";
import type { CategoriaModel, EstiloSelecao, EstiloTick, FaixaModel, MemeModel, RoletaModel, ThemeId, ModoMusica } from "@/lib/roulette/types";

export type ApiMeme = {
  id: string;
  titulo: string;
  arquivo_url: string;
  tipo_midia: MemeModel["tipoMidia"];
  tags: string[];
  audio_url?: string | null;
  default_duration_ms?: number;
  audio_duration_ms?: number | null;
};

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
  itens: {
    id: string;
    nome: string;
    cor_fundo: string;
    cor_letra: string;
    tipo_letra: string;
    peso: number;
    meme_tag: string | null;
    chance_percent: number;
    angulo: number;
  }[];
};

export type ApiRoleta = {
  id: string;
  nome_projeto: string;
  cor_fundo_video: string;
  cor_letra_global: string;
  tempo_giro_segundos: number;
  tempo_meme_segundos: number;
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
  revelacao_ativa?: boolean;
  titulo_revelacao?: string;
  prompt_revelacao?: string | null;
  tempo_revelacao_segundos?: number;
  categorias: ApiCategoria[];
  duracao_estimada: {
    atributos: number;
    atributos_com_tag_ativa: number;
    tempo_base_segundos: number;
    tempo_maximo_segundos: number;
  };
};

export function toMeme(meme: ApiMeme): MemeModel {
  return {
    id: meme.id,
    titulo: meme.titulo,
    arquivoUrl: meme.arquivo_url,
    tipoMidia: meme.tipo_midia,
    tags: meme.tags,
    audioUrl: meme.audio_url ?? null,
    defaultDurationMs: meme.default_duration_ms ?? 3500,
    audioDurationMs: meme.audio_duration_ms ?? null,
  };
}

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
    icone: categoria.icone,
    corDestaque: categoria.cor_destaque,
    itens: decorateItems(
      categoria.itens.map((item) => ({
        id: item.id,
        nome: item.nome,
        corFundo: item.cor_fundo,
        corLetra: item.cor_letra,
        tipoLetra: item.tipo_letra,
        peso: item.peso,
        memeTag: item.meme_tag,
      })),
      curva,
    ),
  };
}

export function toRoleta(roleta: ApiRoleta, curva = 50): RoletaModel {
  return {
    id: roleta.id,
    nomeProjeto: roleta.nome_projeto,
    corFundoVideo: roleta.cor_fundo_video,
    corLetraGlobal: roleta.cor_letra_global,
    tempoGiroSegundos: roleta.tempo_giro_segundos,
    tempoMemeSegundos: roleta.tempo_meme_segundos,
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
